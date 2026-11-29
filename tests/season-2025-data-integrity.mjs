import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const readJson = async path => JSON.parse(await readFile(new URL(path, import.meta.url), 'utf8'));
const season = await readJson('../data/seasons/2025.json');
const membership = await readJson('../data/members.json');

assert.equal(season.year, 2025);
assert.equal(season.tournaments.length, 9);

const expectedCgfIds = new Map([
  [2, 1300142340], [3, 1300142795], [4, 1300140869], [5, 1300142404],
  [6, 1300144561], [7, 1300144934], [8, 1300145196], [9, 1300145197],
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

const ignoredGolferIds = new Set((membership.ignoredGolferIds ?? []).map(Number));
const memberByGolferId = new Map();
const memberByCgfNumber = new Map();
for (const member of membership.members ?? []) {
  for (const golferId of [member.golferId, ...(member.historicalGolferIds ?? [])]) {
    memberByGolferId.set(Number(golferId), member);
  }
  for (const cgfNumber of member.cgfNumbers ?? []) {
    memberByCgfNumber.set(String(cgfNumber), member);
  }
}
for (const [historicalId, currentId] of Object.entries(membership.aliases ?? {})) {
  const member = memberByGolferId.get(Number(currentId));
  if (member) memberByGolferId.set(Number(historicalId), member);
}

assert.ok(ignoredGolferIds.has(168119), 'Known non-member golferId 168119 must stay ignored');
assert.equal(memberByGolferId.get(181073)?.golferId, 175098, 'Tomáš Kliment historical golferId mapping is broken');

// Historical participation is authoritative for season scoring. A player who is a
// current member can still have participated only as a guest in an older season.
// Arnošt Wagner played Barbora 2025 as a guest and must not be promoted into the
// 2025 KUNSTERS season standings or member-only hole statistics by current membership.
const historicalGuestsByTournament = new Map([
  [3, new Set([2051])], // Arnošt Wagner, Barbora 2025
]);
assert.equal(season.players.some(player => String(player.reg) === '05100928'), false, 'Arnošt Wagner was a 2025 guest, not a season standings player');

const seasonByReg = new Map(season.players.map(player => [String(player.reg), player]));
const checkedPlayedResults = new Set();
let matchedScorecards = 0;

for (const [no, tournamentId] of expectedCgfIds) {
  const imported = await readJson(`../data/imports/${tournamentId}.json`);
  assert.equal(imported.tournamentId, tournamentId, `Import mismatch for tournament ${no}`);

  for (const cgfPlayer of imported.players ?? []) {
    if (ignoredGolferIds.has(Number(cgfPlayer.golferId))) continue;
    if (historicalGuestsByTournament.get(no)?.has(Number(cgfPlayer.golferId))) continue;

    const memberFromGolferId = memberByGolferId.get(Number(cgfPlayer.golferId));
    const memberFromCgfNumber = memberByCgfNumber.get(String(cgfPlayer.memberNumber));
    if (memberFromGolferId && memberFromCgfNumber) {
      assert.equal(memberFromGolferId.golferId, memberFromCgfNumber.golferId, `${cgfPlayer.name}: golferId and memberNumber map to different KUNSTERS members`);
    }
    const member = memberFromGolferId ?? memberFromCgfNumber;
    if (!member) continue;

    const seasonPlayer = (member.cgfNumbers ?? []).map(String).map(reg => seasonByReg.get(reg)).find(Boolean);
    if (!seasonPlayer) continue;

    const result = seasonPlayer.results.find(value => value.no === no);
    assert.ok(result?.played, `${seasonPlayer.name}, tournament ${no}: imported KUNSTERS scorecard is not used by season data`);
    assert.equal(result.stb, cgfPlayer.stbTotal, `${seasonPlayer.name}, tournament ${no}: season STB must equal scorecard netto STB`);

    const holes = cgfPlayer.holes ?? [];
    assert.equal(holes.length, 18, `${seasonPlayer.name}, tournament ${no}: available scorecard must contain 18 holes`);
    assert.equal(holes.reduce((sum, hole) => sum + hole.stb, 0), cgfPlayer.stbTotal, `${seasonPlayer.name}, tournament ${no}: hole STB sum must equal scorecard stbTotal`);

    const hasPickup = holes.some(hole => hole?.pickedUp === true);
    if (hasPickup) {
      assert.equal(result.strokes, null, `${seasonPlayer.name}, tournament ${no}: scorecard pickup requires strokes: null`);
      assert.equal(result.strokesNote, 'x', `${seasonPlayer.name}, tournament ${no}: scorecard pickup requires strokesNote: x`);
    } else if (holes.every(hole => Number.isFinite(hole?.strokes))) {
      assert.equal(result.strokes, holes.reduce((sum, hole) => sum + hole.strokes, 0), `${seasonPlayer.name}, tournament ${no}: season strokes must equal complete scorecard`);
    }

    checkedPlayedResults.add(`${seasonPlayer.reg}:${no}`);
    matchedScorecards += 1;
  }
}

for (const player of season.players) {
  for (const result of player.results) {
    if (result.played && expectedCgfIds.has(result.no)) {
      assert.ok(checkedPlayedResults.has(`${player.reg}:${result.no}`), `${player.name}, tournament ${result.no}: played season result has no matched KUNSTERS scorecard`);
    }
  }
}

function result(name, no) {
  const player = season.players.find(value => value.name === name);
  assert.ok(player, `Missing player ${name}`);
  const value = player.results.find(item => item.no === no);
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
assert.ok(matchedScorecards > 0, 'No KUNSTERS scorecards were matched');

console.log(`2025 season data integrity checks passed for ${matchedScorecards} matched KUNSTERS scorecards`);
