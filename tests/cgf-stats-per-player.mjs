// Statistiky ze skórkaret (cgfStats) mají mít jeden záznam na hráče, i když hráč
// během let přestoupil do jiného klubu a změnilo se mu registrační číslo ČGF.
import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';

const getJSON = async u => JSON.parse(fs.readFileSync(u, 'utf8'));
const ids = fs.readdirSync('data/imports').filter(f => /^\d+\.json$/.test(f)).map(f => f.replace('.json', ''));
const slug = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const regKey = r => String(r || '').replace(/^0+/, '');
const ctx = { window: {}, console };
vm.runInNewContext(fs.readFileSync('docs/js/members.js', 'utf8'), ctx);
const K = ctx.window.KunstersMembers.install({
  getJSON, slug, regKey,
  IDX: async () => ({ tournaments: ids.map(tournamentId => ({ tournamentId })) }),
  tUrl: id => 'data/imports/' + id + '.json',
});
const cs = await K.cgfStats();
const stats = [...new Set(Object.values(cs))].filter(s => s.rounds);
const names = stats.map(s => s.name);
const dup = names.filter((n, i) => names.indexOf(n) !== i);
assert.deepEqual(dup, [], 'hráči se ve statistikách skórkaret opakují: ' + dup.join(', '));
// Plaček má skórkarty pod dvěma registračními čísly; obě vedou na stejný záznam.
assert.equal(cs['1005739'], cs['18002663']);
console.log('cgfStats: ' + stats.length + ' hráčů, každý jednou');
