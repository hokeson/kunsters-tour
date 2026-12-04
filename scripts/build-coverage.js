// Pokrytí dat z ČGF pro stránku Metodika: kolik turnajů, skórkaret a jamek KUNSTERS
// je doloženo importem z ČGF, kolik chybí a kolik je celkem (podle data/seasons),
// a kolik doložených jamek je škrtnutých (včetně jamek po odstoupení). „Cgf“ = doloženo skórkartou
// (turnaj jen tehdy, když má skórkartu každý hráč sezóny, který ho odehrál; „Partial“ = jen někteří);
// „Club“ = z toho skórkarty, které na ČGF nejsou veřejné a poslal je klub (import má sourcePdfs).
// requests: turnaje vyžádané od klubů (data/club-requests.json) se stavem.
// totals: souhrn pro úvodní stránku – výsledky, pary, birdie, eagle… ze sezón KUNSTERS
// a rozložení jamek ze skórkaret ČGF (jen hráči sezóny, bez hostů).
//   node scripts/build-coverage.js _site/data/cgf-coverage.json
import fs from 'node:fs/promises';
import { tournamentEntries } from './kunsters-tournament.js';

const out = process.argv[2];
if (!out) throw new Error('Použití: node scripts/build-coverage.js VÝSTUP.json');
const readJson = async path => JSON.parse(await fs.readFile(path, 'utf8'));
const membership = await readJson('data/members.json');
const years = (await fs.readdir('data/seasons')).map(f => /^(\d{4})\.json$/.exec(f)?.[1]).filter(Boolean).map(Number).sort();

const rows = [];
const totals = { results: 0, pars: 0, birdies: 0, eagles: 0, albatrosses: 0, holesInOne: 0, holesCgf: 0, bogeys: 0, doubles: 0, worse: 0, pickedUp: 0, eagleNames: [] };
for (const year of years) {
  const season = await readJson(`data/seasons/${year}.json`);
  const row = { year, tournaments: 0, tournamentsCgf: 0, tournamentsClub: 0, tournamentsPartial: 0, scorecards: 0, scorecardsCgf: 0, scorecardsClub: 0, holesPickedUpCgf: 0 };
  for (const t of season.tournaments) {
    const results = season.players.flatMap(p => p.results.filter(r => r.no === t.no && r.played));
    const played = results.length;
    if (!played) continue;
    totals.results += played;
    for (const r of results) for (const k of ['pars', 'birdies', 'eagles', 'albatrosses', 'holesInOne']) totals[k] += r[k] ?? 0;
    // Jména hráčů s eaglem pro úvodní stránku (jméno z members.json, aby se nemuselo stahovat ~50 importů).
    for (const p of season.players) if (p.results.some(r => r.no === t.no && r.played && r.eagles)) {
      const name = membership.members.find(m => (m.cgfNumbers ?? []).includes(p.reg))?.name ?? p.name;
      if (!totals.eagleNames.includes(name)) totals.eagleNames.push(name);
    }
    row.tournaments++;
    row.scorecards += played;
    const cgfId = t.cgfId ?? t.cgfTournamentId;
    const imp = cgfId ? await readJson(`data/imports/${cgfId}.json`).catch(() => null) : null;
    const cards = imp ? tournamentEntries(season, imp, membership).entries : [];
    const complete = cards.length >= played;
    if (complete) row.tournamentsCgf++;
    else if (cards.length) row.tournamentsPartial++;
    row.scorecardsCgf += cards.length;
    if (cards.length && imp.sourcePdfs) { if (complete) row.tournamentsClub++; row.scorecardsClub += cards.length; }
    row.holesPickedUpCgf += cards.reduce((a, c) => a + c.pickedUpHoles, 0);
    for (const h of cards.flatMap(c => c.holes)) {
      totals.holesCgf++;
      if (h.pickedUp) totals.pickedUp++;
      else if (h.relativeToPar === 1) totals.bogeys++;
      else if (h.relativeToPar === 2) totals.doubles++;
      else if (h.relativeToPar >= 3) totals.worse++;
    }
  }
  if (!row.tournaments) continue; // sezóna, která se ještě nehrála (kalendář)
  rows.push(row);
}
const requests = [];
for (const r of (await readJson('data/club-requests.json')).requests) {
  const t = (await readJson(`data/seasons/${r.year}.json`)).tournaments.find(x => x.no === r.no);
  requests.push({ ...r, name: t?.name ?? '', date: t?.date ?? '' });
}
await fs.writeFile(out, JSON.stringify({ generatedAt: new Date().toISOString(), years: rows, totals, requests }, null, 1));
console.log('cgf-coverage.json:', rows.length, 'sezón');
