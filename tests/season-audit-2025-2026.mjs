import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const readJson = async path => JSON.parse(await readFile(new URL(path, import.meta.url), 'utf8'));
const membership = await readJson('../data/members.json');

const ignoredGolferIds = new Set((membership.ignoredGolferIds ?? []).map(Number));
const memberByGolferId = new Map();
const memberByCgfNumber = new Map();
for (const member of membership.members ?? []) {
  for (const golferId of [member.golferId, ...(member.historicalGolferIds ?? [])]) memberByGolferId.set(Number(golferId), member);
  for (const cgfNumber of member.cgfNumbers ?? []) memberByCgfNumber.set(String(cgfNumber), member);
}
for (const [historicalId, currentId] of Object.entries(membership.aliases ?? {})) {
  const member = memberByGolferId.get(Number(currentId));
  if (member) memberByGolferId.set(Number(historicalId), member);
}

const historicalGuests = new Map([
  ['2025:3', new Set([2051])],
]);

const confirmedNonParticipants = new Map([
  ['2026:5', new Set([39830])],
]);

function countTypes(holes) {
  const counts = { pars: 0, birdies: 0, eagles: 0, hio: 0 };
  for (const hole of holes) {
    const type = String(hole.type ?? '').toUpperCase();
    if (type === 'PAR') counts.pars += 1;
    if (type === 'BIRDIE') counts.birdies += 1;
    if (type === 'EAGLE') counts.eagles += 1;
    if (type === 'HIO' || type === 'HOLE_IN_ONE') counts.hio += 1;
  }
  return counts;
}

async function readImport(tournamentId) {
  try {
    return await readJson(`../data/imports/${tournamentId}.json`);
  } catch (error) {
    if (error?.code === 'ENOENT') return null;
    throw error;
  }
}

async function auditSeason(year) {
  const season = await readJson(`../data/seasons/${year}.json`);
  const seasonByReg = new Map(season.players.map(player => [String(player.reg), player]));
  const checked = new Set();
  const report = [];

  for (const tournament of season.tournaments) {
    const row = {
      year,
      no: tournament.no,
      name: tournament.name,
      tournamentId: tournament.cgfId ?? null,
      importAvailable: false,
      categories: [],
      seasonPlayers: season.players.filter(player => player.results.some(result => result.no === tournament.no && result.played)).length,
      validMemberScorecards: 0,
      guestsOrNonMembers: 0,
      confirmedNonParticipants: 0,
      withdrawnTechnicalScorecards: 0,
      stbMatches: 0,
      pickupMatches: 0,
      completeStrokeMatches: 0,
      issues: [],
    };

    if (!tournament.cgfId) {
      row.issues.push('No CGF tournament ID; historical values left unverified');
      report.push(row);
      continue;
    }

    const imported = await readImport(tournament.cgfId);
    if (!imported) {
      row.issues.push('CGF tournament ID known but import unavailable; historical values left unverified');
      report.push(row);
      continue;
    }
    row.importAvailable = true;
    assert.equal(Number(imported.tournamentId), Number(tournament.cgfId), `${year} #${tournament.no}: import tournamentId mismatch`);
    const categories = new Set([tournament.cgfCategory, ...(tournament.cgfCategories ?? [])].filter(value => value != null).map(Number));

    for (const cgfPlayer of imported.players ?? []) {
      if (cgfPlayer.categoryId != null) categories.add(Number(cgfPlayer.categoryId));
      if (ignoredGolferIds.has(Number(cgfPlayer.golferId))) continue;
      if (historicalGuests.get(`${year}:${tournament.no}`)?.has(Number(cgfPlayer.golferId))) {
        row.guestsOrNonMembers += 1;
        continue;
      }
      if (confirmedNonParticipants.get(`${year}:${tournament.no}`)?.has(Number(cgfPlayer.golferId))) {
        row.confirmedNonParticipants += 1;
        continue;
      }

      const byGolfer = memberByGolferId.get(Number(cgfPlayer.golferId));
      const byNumber = memberByCgfNumber.get(String(cgfPlayer.memberNumber));
      if (byGolfer && byNumber) assert.equal(byGolfer.golferId, byNumber.golferId, `${year} #${tournament.no} ${cgfPlayer.name}: conflicting identity mapping`);
      const member = byGolfer ?? byNumber;
      if (!member) {
        row.guestsOrNonMembers += 1;
        continue;
      }

      const seasonPlayer = (member.cgfNumbers ?? []).map(String).map(reg => seasonByReg.get(reg)).find(Boolean);
      if (!seasonPlayer) {
        row.guestsOrNonMembers += 1;
        continue;
      }
      const result = seasonPlayer.results.find(value => value.no === tournament.no);
      const holes = cgfPlayer.holes ?? [];
      const isWithdrawnTechnicalScorecard = result?.played === false
        && String(result.note ?? '').toLowerCase().includes('odstoupil')
        && Number(cgfPlayer.stbTotal) === 0
        && holes.length === 18
        && holes.every(hole => hole?.pickedUp === true && hole?.strokes == null && Number(hole?.stb ?? 0) === 0);
      if (isWithdrawnTechnicalScorecard) {
        row.withdrawnTechnicalScorecards += 1;
        continue;
      }

      assert.ok(result?.played, `${year} #${tournament.no} ${seasonPlayer.name}: scorecard not used by season`);
      assert.equal(Number(result.stb), Number(cgfPlayer.stbTotal), `${year} #${tournament.no} ${seasonPlayer.name}: STB mismatch`);
      row.stbMatches += 1;

      assert.equal(holes.length, 18, `${year} #${tournament.no} ${seasonPlayer.name}: scorecard must have 18 holes`);
      assert.equal(holes.reduce((sum, hole) => sum + Number(hole.stb ?? 0), 0), Number(cgfPlayer.stbTotal), `${year} #${tournament.no} ${seasonPlayer.name}: hole STB sum mismatch`);

      const hasPickup = holes.some(hole => hole?.pickedUp === true);
      if (hasPickup) {
        assert.equal(result.strokes, null, `${year} #${tournament.no} ${seasonPlayer.name}: pickup requires strokes null`);
        assert.equal(result.strokesNote, 'x', `${year} #${tournament.no} ${seasonPlayer.name}: pickup requires strokesNote x`);
        row.pickupMatches += 1;
      } else {
        assert.ok(holes.every(hole => Number.isFinite(hole?.strokes)), `${year} #${tournament.no} ${seasonPlayer.name}: incomplete non-pickup scorecard`);
        assert.equal(Number(result.strokes), holes.reduce((sum, hole) => sum + hole.strokes, 0), `${year} #${tournament.no} ${seasonPlayer.name}: strokes mismatch`);
        row.completeStrokeMatches += 1;
      }

      const types = countTypes(holes);
      assert.equal(Number(result.pars ?? 0), types.pars, `${year} #${tournament.no} ${seasonPlayer.name}: PAR mismatch`);
      assert.equal(Number(result.birdies ?? 0), types.birdies, `${year} #${tournament.no} ${seasonPlayer.name}: BIRDIE mismatch`);
      assert.equal(Number(result.eagles ?? 0), types.eagles, `${year} #${tournament.no} ${seasonPlayer.name}: EAGLE mismatch`);
      if ('hio' in result || types.hio > 0) assert.equal(Number(result.hio ?? 0), types.hio, `${year} #${tournament.no} ${seasonPlayer.name}: HIO mismatch`);

      checked.add(`${seasonPlayer.reg}:${tournament.no}`);
      row.validMemberScorecards += 1;
    }

    row.categories = [...categories].sort((a, b) => a - b);
    for (const player of season.players) {
      const result = player.results.find(value => value.no === tournament.no);
      if (result?.played) assert.ok(checked.has(`${player.reg}:${tournament.no}`), `${year} #${tournament.no} ${player.name}: played result has no matched member scorecard`);
    }
    report.push(row);
  }

  return report;
}

const reports = [...await auditSeason(2025), ...await auditSeason(2026)];
console.log(JSON.stringify(reports, null, 2));
