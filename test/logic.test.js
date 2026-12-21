// Logic tests: node --test
const test = require('node:test');
const assert = require('node:assert');
const L = require('../src/logic.js');

function creep(hp, decoy) {
  return { hp, maxHp: 100, decoy: !!decoy, alive: true };
}

test('gold zone boundaries per phase', () => {
  const p1 = L.phaseAt(0);
  assert.equal(L.inGoldZone(creep(30), p1), true);   // top edge
  assert.equal(L.inGoldZone(creep(31), p1), false);  // too early
  assert.equal(L.inGoldZone(creep(8), p1), true);    // bottom edge
  assert.equal(L.inGoldZone(creep(7), p1), false);
  const p3 = L.phaseAt(60);
  assert.equal(L.inGoldZone(creep(18), p3), true);
  assert.equal(L.inGoldZone(creep(25), p3), false);  // zone narrowed
});

test('perfect hit: gold, combo, precision', () => {
  const s = L.freshState();
  const out = L.clickCreep(s, creep(19), L.phaseAt(0)); // near centre 19%
  assert.equal(out, 'perfect');
  assert.equal(s.combo, 1);
  assert.ok(s.gold >= 30, 'base+combo+precision, got ' + s.gold);
});

test('too early breaks combo, creep survives', () => {
  const s = L.freshState(); s.combo = 5;
  const c = creep(80);
  assert.equal(L.clickCreep(s, c, L.phaseAt(0)), 'early');
  assert.equal(s.combo, 0);
  assert.equal(c.alive, true);
  assert.equal(s.misses, 1);
});

test('shielded decoy: penalty, combo break, never negative gold', () => {
  const s = L.freshState(); s.combo = 4; s.gold = 10;
  assert.equal(L.clickCreep(s, creep(19, true), L.phaseAt(0)), 'decoy');
  assert.equal(s.gold, 0);
  assert.equal(s.combo, 0);
  assert.equal(s.decoysHit, 1);
});

test('tower kill counts as lost and breaks combo; decoy death is free', () => {
  const s = L.freshState(); s.combo = 3;
  L.creepDiedToTower(s, creep(0));
  assert.equal(s.lost, 1); assert.equal(s.combo, 0);
  L.creepDiedToTower(s, creep(0, true));
  assert.equal(s.lost, 1);
});

test('rank thresholds', () => {
  const s = L.freshState();
  s.gold = 950; s.perfects = 30; s.misses = 5; s.lost = 5;
  assert.equal(L.rankFor(s), 'S');
  s.gold = 650; s.perfects = 20; s.misses = 10; s.lost = 10;
  assert.equal(L.rankFor(s), 'A');
  s.gold = 400; assert.equal(L.rankFor(s), 'B');
  s.gold = 100; assert.equal(L.rankFor(s), 'C');
  assert.equal(L.perfectPercent(L.freshState()), 0);
});

test('tempo rises every 25 seconds', () => {
  assert.ok(L.phaseAt(30).speed > L.phaseAt(0).speed);
  assert.ok(L.phaseAt(60).speed > L.phaseAt(30).speed);
  assert.ok(L.phaseAt(60).goldHigh < L.phaseAt(0).goldHigh);
  assert.ok(L.phaseAt(60).decoyChance > L.phaseAt(0).decoyChance);
});

test('tempo changes exactly at phase boundaries', () => {
  assert.strictEqual(L.phaseAt(24.999), L.PHASES[0]);
  assert.strictEqual(L.phaseAt(25), L.PHASES[1]);
  assert.strictEqual(L.phaseAt(49.999), L.PHASES[1]);
  assert.strictEqual(L.phaseAt(50), L.PHASES[2]);
  assert.strictEqual(L.phaseAt(74.999), L.PHASES[2]);
  assert.strictEqual(L.phaseAt(75), L.PHASES[2]);
  assert.strictEqual(L.phaseAt(76), L.PHASES[2]);
});

test('leaderboard keeps top 8 sorted', () => {
  let board = [];
  for (let i = 0; i < 12; i++) board = L.addToLeaderboard(board, { name: 'P' + i, gold: i * 100, rank: 'C' });
  assert.equal(board.length, 8);
  assert.equal(board[0].gold, 1100);
  assert.equal(board[7].gold, 400);
});

test('10 consecutive sessions reset cleanly (booth requirement)', () => {
  for (let session = 0; session < 10; session++) {
    const s = L.freshState();
    // simulate a full session of mixed play
    for (let t = 0; t < 75; t += 1) {
      const phase = L.phaseAt(t);
      L.clickCreep(s, creep(phase.goldLow * 100 + 5), phase);       // perfect-ish
      if (t % 7 === 0) L.clickCreep(s, creep(90), phase);             // early
      if (t % 11 === 0) L.clickCreep(s, creep(15, true), phase);      // decoy
      if (t % 5 === 0) L.creepDiedToTower(s, creep(0));               // lost
    }
    assert.ok(s.gold > 0, 'session ' + session + ' scored');
    assert.ok(s.bestCombo >= 1);
    // reset = fresh state, nothing leaks into next player
    const next = L.freshState();
    assert.deepEqual(next, {
      gold: 0, combo: 0, bestCombo: 0, perfects: 0, misses: 0, lost: 0,
      decoysHit: 0, clicks: 0, lastGain: 0, elapsed: 0, over: false,
    });
  }
});
