// Pokrytí dat z ČGF pro stránku Metodika: kolik turnajů, skórkaret a jamek KUNSTERS
// je doloženo importem z ČGF, kolik chybí a kolik je celkem (podle data/seasons),
// a kolik doložených jamek je škrtnutých (včetně jamek po odstoupení).
//   node scripts/build-coverage.js _site/data/cgf-coverage.json
import fs from 'node:fs/promises';
import { tournamentEntries } from './kunsters-tournament.js';

const out = process.argv[2];
if (!out) throw new Error('Použití: node scripts/build-coverage.js VÝSTUP.json');
const readJson = async path => JSON.parse(await fs.readFile(path, 'utf8'));
const membership = await readJson('data/members.json');
const years = (await fs.readdir('data/seasons')).map(f => /^(\d{4})\.json$/.exec(f)?.[1]).filter(Boolean).map(Number).sort();

const rows = [];
for (const year of years) {
  const season = await readJson(`data/seasons/${year}.json`);
  const row = { year, tournaments: 0, tournamentsCgf: 0, scorecards: 0, scorecardsCgf: 0, holesPickedUpCgf: 0 };
  for (const t of season.tournaments) {
    const played = season.players.filter(p => p.results.some(r => r.no === t.no && r.played)).length;
    if (!played) continue;
    row.tournaments++;
    row.scorecards += played;
    const cgfId = t.cgfId ?? t.cgfTournamentId;
    const imp = cgfId ? await readJson(`data/imports/${cgfId}.json`).catch(() => null) : null;
    const cards = imp ? tournamentEntries(season, imp, membership).entries : [];
    if (cards.length) row.tournamentsCgf++;
    row.scorecardsCgf += cards.length;
    row.holesPickedUpCgf += cards.reduce((a, c) => a + c.pickedUpHoles, 0);
  }
  rows.push(row);
}
await fs.writeFile(out, JSON.stringify({ generatedAt: new Date().toISOString(), years: rows }, null, 1));
console.log('cgf-coverage.json:', rows.length, 'sezón');
