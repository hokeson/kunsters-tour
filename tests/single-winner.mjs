// Každý turnaj má právě jednoho vítěze a každé místo jen jednoho hráče.
// Shodu STB rozhoduje tie-break z propozic, takže dva hráči na 1. (ani jiném) místě být nemohou.
// Kontroluje sezóny (place), almanach (vítěz turnaje, pořadí výsledků, počty vítězství a pódií)
// i headcovery (tygřík = vítěz turnaje, nic nerozhodnutého).
import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';

const read = f => JSON.parse(fs.readFileSync(f, 'utf8'));
const a = read('data/almanac.json');
const failures = [];
const place = new Map(), winners = new Map();

for (let year = 2017; year <= 2026; year++) {
  const s = read(`data/seasons/${year}.json`);
  for (const t of s.tournaments) {
    const rows = s.players.map(p => ({ name: p.name, r: p.results.find(r => r.no === t.no) })).filter(x => x.r?.played && x.r.place != null);
    if (!rows.length) continue;
    const seen = new Map();
    for (const x of rows) {
      if (seen.has(x.r.place)) failures.push(`${year} #${t.no}: ${x.r.place}. místo má ${seen.get(x.r.place)} i ${x.name}`);
      seen.set(x.r.place, x.name);
      place.set(`${year}:${t.no}:${x.name}`, x.r.place);
    }
    const w = rows.filter(x => x.r.place === 1).map(x => x.name);
    if (w.length !== 1) failures.push(`${year} #${t.no}: vítězů ${w.length} (${w.join(', ')})`);
    winners.set(`${year}:${t.no}`, w[0]);
  }
}

for (const t of a.tournaments) {
  const w = winners.get(`${t.year}:${t.no}`);
  if (t.winner !== w) failures.push(`almanach ${t.year} #${t.no}: vítěz "${t.winner}", sezóna ${w}`);
}
const wins = new Map(), podiums = new Map(), add = (m, k) => m.set(k, (m.get(k) ?? 0) + 1);
for (const r of a.results) {
  const p = place.get(`${r.year}:${r.no}:${r.player}`);
  if (p !== undefined && r.rank !== p) failures.push(`almanach výsledek ${r.year} #${r.no} ${r.player}: pořadí ${r.rank}, sezóna ${p}`);
  if (r.rank === 1) add(wins, `${r.year}:${r.player}`);
  if (r.rank != null && r.rank <= 3) add(podiums, `${r.year}:${r.player}`);
}
const tw = new Map(), tp = new Map();
for (const x of a.playerYears) {
  const k = `${x.year}:${x.player}`;
  if (x.wins !== (wins.get(k) ?? 0) || x.podiums !== (podiums.get(k) ?? 0)) failures.push(`almanach ${k}: vítězství/pódia ${x.wins}/${x.podiums}, z výsledků ${wins.get(k) ?? 0}/${podiums.get(k) ?? 0}`);
  tw.set(x.player, (tw.get(x.player) ?? 0) + x.wins);
  tp.set(x.player, (tp.get(x.player) ?? 0) + x.podiums);
}
for (const p of [...a.players, ...a.top10]) {
  if (p.wins !== (tw.get(p.player) ?? 0) || p.podiums !== (tp.get(p.player) ?? 0)) failures.push(`almanach hráč ${p.player}: vítězství/pódia ${p.wins}/${p.podiums}, součet sezón ${tw.get(p.player) ?? 0}/${tp.get(p.player) ?? 0}`);
}

// Headcovery (od 2023) počítá prohlížeč z almanachu; spustíme stejný kód.
const ctx = { fetch: async u => ({ ok: true, json: async () => read(u) }), console };
ctx.window = ctx;
vm.runInNewContext(fs.readFileSync('docs/headcovers-data.js', 'utf8') + '\n' + fs.readFileSync('docs/headcovers.js', 'utf8'), ctx);
const { events } = await ctx.KunstersHeadcovers.build();
for (const e of events) {
  for (const k of ['tiger', 'pig']) if (!e[k] || e[k].unresolved) failures.push(`headcover ${k} ${e.year} #${e.no}: nerozhodnuto (${e[k]?.tied?.join(', ')})`);
  const w = winners.get(`${e.year}:${e.no}`);
  if (e.tiger?.player && w && e.tiger.player !== w) failures.push(`tygřík ${e.year} #${e.no}: ${e.tiger.player}, vítěz turnaje ${w}`);
}

assert.deepEqual(failures, [], 'Více vítězů nebo nesoulad pořadí:\n' + failures.join('\n'));
console.log(`Jeden vítěz: ${winners.size} turnajů 2017–2026, pořadí bez shod, almanach a headcovery (${events.length}) souhlasí.`);
