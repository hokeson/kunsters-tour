import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const season = JSON.parse(await readFile(new URL('../data/seasons/2025.json', import.meta.url), 'utf8'));

assert.equal(season.year, 2025);
assert.equal(season.tournaments.length, 9);

const expectedCgfIds = new Map([
  [2, 1300142340],
  [3, 1300142795],
  [4, 1300140869],
  [5, 1300142404],
  [6, 1300144561],
  [7, 1300144934],
  [8, 1300145196],
  [9, 1300145197],
]);

for (const tournament of season.tournaments) {
  if (expectedCgfIds.has(tournament.no)) {
    assert.equal(tournament.cgfId, expectedCgfIds.get(tournament.no), `Wrong CGF ID for tournament ${tournament.no}`);
  }
}

for (const player of season.players) {
  const seen = new Set();
  for (const result of player.results) {
    assert.ok(Number.isInteger(result.no) && result.no >= 1 && result.no <= 9, `${player.name}: invalid tournament number`);
    assert.ok(!seen.has(result.no), `${player.name}: duplicate result for tournament ${result.no}`);
    seen.add(result.no);
    assert.equal(result.no, season.tournaments.find(t => t.no === result.no)?.no, `${player.name}: result is not mapped by tournament.no`);
    if (result.played && result.strokesNote === 'x') {
      assert.equal(result.strokes, null, `${player.name}, tournament ${result.no}: pickup requires strokes: null`);
    }
  }
}

function result(name, no) {
  const player = season.players.find(p => p.name === name);
  assert.ok(player, `Missing player ${name}`);
  const value = player.results.find(r => r.no === no);
  assert.ok(value, `Missing result ${name}, tournament ${no}`);
  return value;
}

const kracik5 = result('Kracík Marek', 5);
assert.equal(kracik5.strokes, null);
assert.equal(kracik5.strokesNote, 'x');
assert.equal(kracik5.stb, 34);
assert.equal(kracik5.total, 12);
assert.equal(kracik5.place, 6);

for (const name of ['Temr Honza', 'Hruška Petr']) {
  const most = result(name, 4);
  assert.equal(most.strokes, null, `${name}, Most: confirmed pickup requires strokes: null`);
  assert.equal(most.strokesNote, 'x');
}

const opatrny9 = result('Opatrný Tomáš', 9);
assert.equal(opatrny9.stb, 35);
assert.equal(opatrny9.eagles, 1);

console.log('2025 season data integrity checks passed');
