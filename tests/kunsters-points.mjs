// Regresní test výpočtu KUNSTERS bodů (scripts/kunsters-points.js) proti historickým
// výsledkům v data/seasons/2017–2026: body za turnaj, koeficient, součty sezóny a pořadí.
// U turnajů s importem ČGF navíc počítá body přímo ze skórkaret (scripts/kunsters-tournament.js).
import assert from 'node:assert/strict';
import { readFile, access } from 'node:fs/promises';
import { scoreTournament, resultPoints, seasonTotals, rankSeason } from '../scripts/kunsters-points.js';
import { tournamentEntries } from '../scripts/kunsters-tournament.js';

const readJson = async path => JSON.parse(await readFile(new URL(path, import.meta.url), 'utf8'));
const exists = path => access(new URL(path, import.meta.url)).then(() => true, () => false);
const allRules = await readJson('../data/rules.json');
const membership = await readJson('../data/members.json');

const nameKey = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().split(/\s+/).slice(0, 2).join(' ');
const memberByReg = new Map(), memberByGolferId = new Map(), memberByName = new Map();
for (const m of membership.members) {
  memberByName.set(nameKey(m.name), m);
  for (const reg of m.cgfNumbers ?? []) memberByReg.set(reg, m);
  for (const id of [m.golferId, ...(m.historicalGolferIds ?? [])]) memberByGolferId.set(Number(id), m);
}
for (const [historicalId, currentId] of Object.entries(membership.aliases ?? {})) memberByGolferId.set(Number(historicalId), memberByGolferId.get(Number(currentId)));

// Výsledky, kde historická Excel tabulka nepostupovala podle propozic. Body v datech
// zůstávají podle Excelu; výpočet je správně podle propozic.
const NO_PENALTY = 'Excel neodečetl srážku za nízké STB';
const SCORECARD = 'počet parů opraven podle skórkarty ČGF, body zůstaly podle Excelu';
const excelExceptions = new Map(Object.entries({
  '2017:2:Bauer Michal': 'Excel rozdělil body za 2. a 3. místo napůl (Bauer, Kracík po 22,5)',
  '2017:2:Polák Tomáš': 'Excel nedal Polákovi body za 5. místo',
  '2017:2:Kerzel Jan': 'Excel 52 STB, listina ČGF i skórkarta z TeeTime 43 STB; ponecháno podle Excelu (rozhodnutí 5. 12. 2026)',
  '2018:1:Kracík Marek': 'Excel má 3 pary a 0 birdie, skórkarta ČGF 2 pary a 1 birdie',
  '2018:1:Opatrný Tomáš': 'Excel má 5 parů a 0 birdie, skórkarta ČGF 1 par a 1 birdie',
  '2018:5:Polák Tomáš': 'hrál podle Excelu (STB 0), ale klub jeho skórkartu nedohledal',
  '2019:4:Bauer Michal': 'hrál podle Excelu (25 STB), ale ve výsledcích ČGF není',
  '2019:4:Plaček Michal': 'ze skórkaret 8. místo za 3 body, protože Bauer chybí v ČGF',
  '2019:5:Kerzel Jan': 'Excel seřadil shodu STB 23 Kliment, Majer, Kerzel – Kerzel má podle ČGF nejvyšší HCP',
  '2019:5:Kliment Tomáš': 'Excel seřadil shodu STB 23 Kliment, Majer, Kerzel',
  '2019:5:Majer Josef': 'Excel seřadil shodu STB 23 Kliment, Majer, Kerzel',
  '2019:7:Kracík Marek': 'překlep v Excelu: bonus 13 místo 6 × 2 = 12',
  '2021:4:Bareš Roman': NO_PENALTY + ' (celý rok 2021)',
  '2021:4:Šíp Jan': NO_PENALTY + ' (celý rok 2021; STB 16 podle výsledkové listiny ČGF, Excel měl 21)',
  '2021:5:Hruška Petr': NO_PENALTY + ' (celý rok 2021)',
  '2021:5:Majer Josef': NO_PENALTY + ' (celý rok 2021)',
  '2021:6:Majer Josef': NO_PENALTY + ' (celý rok 2021)',
  '2021:7:Bareš Roman': NO_PENALTY + ' (celý rok 2021)',
  '2022:2:Šíp Jan': 'Excel při shodě STB 34 dal Šípa (HCP 33,6) před Bareše (HCP 42,2), podle HCP by byl Bareš první',
  '2022:2:Bareš Roman': 'Excel při shodě STB 34 dal Šípa (HCP 33,6) před Bareše (HCP 42,2), podle HCP by byl Bareš první',
  '2024:8:Bareš Roman': NO_PENALTY,
  '2025:3:Majer Josef': SCORECARD + ' (Excel 0 parů, skórkarta 3)',
  '2025:6:Hlavatý Jan': NO_PENALTY,
  '2026:5:Temr Honza': SCORECARD + ' (Excel 6 parů, skórkarta 5)',
  '2026:7:Čermák Jan': SCORECARD + ' (Excel 0 parů, skórkarta 1)',
}));

const failures = [];
const usedExceptions = new Set();
const check = (key, ok, message) => {
  if (ok) return;
  if (excelExceptions.has(key)) usedExceptions.add(key);
  else failures.push(`${key}: ${message}`);
};

let tournaments = 0, results = 0, fromScorecards = 0;
for (let year = 2017; year <= 2026; year++) {
  const rules = allRules[year];
  const season = await readJson(`../data/seasons/${year}.json`);
  for (const t of season.tournaments) {
    const cgfId = t.cgfId ?? t.cgfTournamentId;
    const imp = cgfId && await exists(`../data/imports/${cgfId}.json`) ? await readJson(`../data/imports/${cgfId}.json`) : null;
    const entries = [];
    for (const p of season.players) {
      const r = p.results.find(x => x.no === t.no);
      if (!r?.played) continue;
      const member = memberByReg.get(p.reg) ?? memberByName.get(nameKey(p.name));
      const cgf = member && imp?.players.find(x => memberByGolferId.get(Number(x.golferId)) === member);
      entries.push({ name: p.name, stb: r.stb, pars: r.pars, birdies: r.birdies, eagles: r.eagles ?? 0, hcp: cgf?.hcpBefore ?? null, stored: r });
    }
    const { results: calc, ties } = scoreTournament(rules, t.coef, entries);
    tournaments++;
    // Hráče, které tie-break nerozhodne (chybí HCP z ČGF), porovnáme jako skupinu: musí
    // dostat body za stejná místa, jen v pořadí, které z dat nelze určit.
    const tied = new Set(ties.flat());
    const groups = new Map();
    calc.forEach(c => { if (tied.has(c.name)) { const g = groups.get(c.stb) ?? []; g.push(c); groups.set(c.stb, g); } });
    for (const c of calc) {
      results++;
      const key = `${year}:${t.no}:${c.name}`, s = c.stored;
      if (t.coef === 1) check(key, s.bonus === undefined, `bonus ${s.bonus} u turnaje bez koeficientu`);
      else check(key, s.bonus === s.total * t.coef, `bonus ${s.bonus}, čekáno ${s.total} × ${t.coef}`);
      if (!tied.has(c.name)) { check(key, s.total === c.total, `total ${s.total}, výpočet ${c.total} (${c.place}. místo)`); continue; }
      const g = groups.get(c.stb);
      if (g[0] !== c) continue;
      const placeOnly = x => x.stored.total - resultPoints(rules, { ...x, place: Infinity });
      const stored = g.map(placeOnly).sort((a, b) => a - b);
      const expected = g.map(x => rules.placePoints[x.place - 1] ?? 0).sort((a, b) => a - b);
      check(key, JSON.stringify(stored) === JSON.stringify(expected), `shoda STB ${c.stb} (${g.map(x => x.name).join(', ')}) bez HCP: body za místa ${stored}, čekáno ${expected}`);
    }
    // Import jen s výsledkovou listinou (PDF od pořadatele, bez jamek) skórkarty nemá.
    if (imp?.players.some(p => p.holes?.length)) {
      fromScorecards++;
      const fromCards = tournamentEntries(season, imp, membership);
      // Karty, které poslali sami hráči (screenshoty z aplikace TeeTime), má jen část hráčů: ověříme jejich STB, body z karet spočítat nejde.
      if (imp.sourcePdfs?.some(p => p.includes('teetime'))) {
        for (const c of fromCards.entries) check(`${year}:${t.no}:${c.name}`, entries.find(e => e.name === c.name)?.stb === c.stb, `ze skórkarty STB ${c.stb}, v datech jinak`);
        continue;
      }
      const { results: cards } = scoreTournament(rules, t.coef, fromCards.entries);
      check(`${year}:${t.no}`, fromCards.problems.length === 0, `skórkarty: ${fromCards.problems.join('; ')}`);
      for (const e of entries) {
        const card = cards.find(c => c.name === e.name), key = `${year}:${t.no}:${e.name}`;
        check(key, card?.stb === e.stb && card.total === e.stored.total, card ? `ze skórkarty STB ${card.stb}, body ${card.total}; v datech STB ${e.stb}, body ${e.stored.total}` : 'chybí skórkarta ČGF');
      }
      for (const c of cards) check(`${year}:${t.no}:${c.name}`, entries.some(e => e.name === c.name), 'skórkarta ČGF, ale v datech sezóny nehrál');
    }
  }
  const rows = season.players.map(p => {
    return { name: p.name, ...seasonTotals(rules, p.results, p.adjustments), hcp: p.hcpAfter ?? p.hcp, p };
  });
  for (const r of rows) {
    const key = `${year}:season:${r.name}`, num = xs => [...xs].sort((a, b) => b - a).join();
    check(key, r.totalAll === r.p.totalAll, `totalAll ${r.p.totalAll}, výpočet ${r.totalAll}`);
    check(key, r.best === r.p.best, `best ${r.p.best}, výpočet ${r.best}`);
    check(key, num(r.bestPicked) === num(r.p.bestPicked), `bestPicked ${r.p.bestPicked}, výpočet ${r.bestPicked}`);
  }
  const ranked = rankSeason(rules, rows);
  check(`${year}:season`, ranked.ties.length === 0, `nerozhodnutá shoda bodů ${JSON.stringify(ranked.ties)}`);
  for (const r of ranked.results) check(`${year}:season:${r.name}`, r.rank === r.p.rank, `rank ${r.p.rank}, výpočet ${r.rank}`);
}

for (const key of excelExceptions.keys()) if (!usedExceptions.has(key)) failures.push(`${key}: výjimka už není potřeba`);
assert.deepEqual(failures, [], `Výpočet nesedí s historickými daty:\n${failures.join('\n')}`);
console.log(`KUNSTERS body: ${tournaments} turnajů (${fromScorecards} ze skórkaret ČGF), ${results} výsledků 2017–2026 odpovídá výpočtu (výjimky Excelu: ${excelExceptions.size}).`);
