// KUNSTERS výsledky jednoho turnaje ze skórkaret importu ČGF.
//
//   node scripts/kunsters-tournament.js --year 2026 --no 9            výpis výpočtu a porovnání s daty sezóny
//   node scripts/kunsters-tournament.js --year 2026 --no 9 --import /tmp/dry-run.json
//   node scripts/kunsters-tournament.js --year 2027 --no 1 --write    zápis do data/seasons/<rok>.json
//
// Do výpočtu vstupují jen hráči ze seznamu hráčů sezóny (členové KUNSTERS v daném roce),
// hosté a ostatní účastníci ČGF ne. --write zapíše jen turnaj, který ještě nemá výsledky,
// a jen když jsou skórkarty všech hráčů kompletní; historické výsledky nikdy nepřepisuje.
import fs from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { countHoles, scoreTournament, seasonTotals, rankSeason } from './kunsters-points.js';

const nameKey = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().split(/\s+/).slice(0, 2).join(' ');

// Najde člena KUNSTERS ze seznamu sezóny pro hráče z importu ČGF.
function seasonPlayerFinder(season, membership) {
  const byGolferId = new Map();
  for (const m of membership.members) for (const id of [m.golferId, ...(m.historicalGolferIds ?? [])]) byGolferId.set(Number(id), m);
  for (const [historicalId, currentId] of Object.entries(membership.aliases ?? {})) byGolferId.set(Number(historicalId), byGolferId.get(Number(currentId)));
  const ignored = new Set((membership.ignoredGolferIds ?? []).map(Number));
  return cgfPlayer => {
    const member = ignored.has(Number(cgfPlayer.golferId)) ? null : byGolferId.get(Number(cgfPlayer.golferId));
    if (!member) return null;
    const player = season.players.find(p => (member.cgfNumbers ?? []).includes(p.reg)) ?? season.players.find(p => nameKey(p.name) === nameKey(member.name));
    return { member, player: player ?? null };
  };
}

// Vstupy výpočtu ze skórkaret. problems = důvody, proč turnaj nelze zapsat automaticky.
export function tournamentEntries(season, imp, membership) {
  const find = seasonPlayerFinder(season, membership);
  const entries = [], skipped = [], problems = [];
  for (const c of imp.players) {
    const found = find(c);
    if (!found) continue;
    const holes = c.holes ?? [];
    if (!found.player) { skipped.push(`${c.name}: člen, ale není v seznamu hráčů sezóny ${season.year} (host?)`); continue; }
    if (!holes.some(h => h.strokes != null)) { skipped.push(`${c.name}: žádná zahraná jamka – nenastoupil`); continue; }
    if (holes.length !== 18 || c.stbTotal == null) { problems.push(`${c.name}: neúplná skórkarta (${holes.length} jamek, stbTotal ${c.stbTotal})`); continue; }
    if (c.hcpBefore == null) problems.push(`${c.name}: chybí HCP před turnajem (potřeba pro shodu STB)`);
    const pickedUp = holes.some(h => h.pickedUp);
    entries.push({
      name: found.player.name, stb: c.stbTotal, hcp: c.hcpBefore,
      strokes: pickedUp ? null : holes.reduce((a, h) => a + h.strokes, 0), strokesNote: pickedUp ? 'x' : null,
      ...countHoles(holes),
      pickedUpHoles: holes.filter(h => h.pickedUp).length,
      holes,
    });
  }
  return { entries, skipped, problems };
}

// Výsledek ve tvaru data/seasons/<rok>.json (eagles/albatrosses/holesInOne jen když nejsou 0).
const seasonResult = (no, r) => {
  const out = { no, played: true, strokes: r.strokes, strokesNote: r.strokesNote, stb: r.stb, pars: r.pars, birdies: r.birdies };
  for (const k of ['eagles', 'albatrosses', 'holesInOne']) if (r[k]) out[k] = r[k];
  out.total = r.total;
  if (r.bonus !== undefined) out.bonus = r.bonus;
  out.place = r.place;
  return out;
};

// Zapíše výsledky turnaje do sezóny a přepočítá součty a pořadí sezóny.
export function applyToSeason(season, rules, no, results) {
  const byName = new Map(results.map(r => [r.name, r]));
  for (const p of season.players) {
    const i = p.results.findIndex(r => r.no === no);
    const result = byName.has(p.name) ? seasonResult(no, byName.get(p.name)) : { no, played: false };
    if (i >= 0) p.results[i] = result; else p.results.push(result);
    // HCP na začátku sezóny (sloupec „HCP duben“): když ho hráč v seznamu nemá, vezme se HCP před jeho prvním turnajem.
    if (p.hcp == null && byName.has(p.name)) p.hcp = byName.get(p.name).hcp;
    p.results.sort((a, b) => a.no - b.no);
    Object.assign(p, seasonTotals(rules, p.results, p.adjustments));
  }
  const { results: ranked, ties } = rankSeason(rules, season.players.map(p => ({ name: p.name, best: p.best, hcp: p.hcpAfter ?? p.hcp })));
  for (const r of ranked) Object.assign(season.players.find(p => p.name === r.name), { rank: r.rank, bestRank: r.rank });
  season.players.sort((a, b) => a.rank - b.rank);
  season.deductions = Object.fromEntries(season.players.map(p => [p.name, { all: p.totalAll, best: p.best, deduct: p.totalAll - p.best }]));
  return ties;
}

async function main() {
  const arg = name => { const i = process.argv.indexOf(`--${name}`); return i >= 0 ? process.argv[i + 1] : null; };
  const year = Number(arg('year')), no = Number(arg('no')), write = process.argv.includes('--write');
  if (!year || !no) throw new Error('Použití: --year ROK --no ČÍSLO [--import SOUBOR] [--write]');
  const readJson = async path => JSON.parse(await fs.readFile(path, 'utf8'));
  const seasonFile = `data/seasons/${year}.json`;
  const [season, allRules, membership] = await Promise.all([readJson(seasonFile), readJson('data/rules.json'), readJson('data/members.json')]);
  const rules = allRules[year];
  if (!rules?.tie || !rules.counted) throw new Error(`data/rules.json nemá pro rok ${year} úplná pravidla (tie, counted).`);
  const t = season.tournaments.find(x => x.no === no);
  if (!t) throw new Error(`Sezóna ${year} nemá turnaj č. ${no}.`);
  const cgfId = t.cgfId ?? t.cgfTournamentId;
  const imp = await readJson(arg('import') ?? `data/imports/${cgfId}.json`);
  if (Number(imp.tournamentId) !== Number(cgfId)) throw new Error(`Import je turnaj ${imp.tournamentId}, sezóna čeká ${cgfId}.`);

  const { entries, skipped, problems } = tournamentEntries(season, imp, membership);
  const { results, ties } = scoreTournament(rules, t.coef, entries);
  for (const [a, b] of ties) problems.push(`${a} a ${b}: shodné STB a pravidla ${year} pořadí nerozhodnou`);

  console.log(`${year} #${no} ${t.name} (koeficient ${t.coef}, ČGF ${cgfId})`);
  console.table(results.map(r => {
    const stored = season.players.find(p => p.name === r.name)?.results.find(x => x.no === no);
    return { místo: r.place, hráč: r.name, STB: r.stb, HCP: r.hcp, par: r.pars, birdie: r.birdies, eagle: r.eagles, body: r.total, 'po koef.': r.bonus ?? '', 'v datech': stored?.played ? `${stored.place}. ${stored.total}` : '' };
  }));
  for (const s of skipped) console.log(`Přeskočeno: ${s}`);
  for (const p of problems) console.log(`PROBLÉM: ${p}`);
  if (!write) return;

  if (season.players.some(p => p.results.some(r => r.no === no && r.played))) throw new Error(`Turnaj ${year} #${no} už má výsledky – historická data se nepřepisují.`);
  if (problems.length) throw new Error('Výsledky nezapsány: nejdřív je potřeba vyřešit problémy výše.');
  const seasonTies = applyToSeason(season, rules, no, results);
  if (seasonTies.length) console.log(`POZOR: shoda bodů v sezóně, pořadí nerozhodnuto: ${JSON.stringify(seasonTies)}`);
  await fs.writeFile(seasonFile, JSON.stringify(season, null, 2) + '\n');
  console.log(`Zapsáno do ${seasonFile}.`);
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) await main();
