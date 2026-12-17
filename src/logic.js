// Last Hit Rush — pure game logic (no DOM). Works in browser (window.LHR)
// and Node (module.exports) so scoring/combo/rank/reset are unit-testable.
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.LHR = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const SESSION_SECONDS = 75;

  // Tempo phases: every 25s creeps get faster, gold zone narrows, more decoys.
  const PHASES = [
    { until: 25, speed: 55,  drain: 9,  goldLow: 0.08, goldHigh: 0.30, decoyChance: 0.12, spawnEvery: 1.15 },
    { until: 50, speed: 78,  drain: 12, goldLow: 0.07, goldHigh: 0.24, decoyChance: 0.20, spawnEvery: 0.95 },
    { until: 75, speed: 105, drain: 16, goldLow: 0.06, goldHigh: 0.18, decoyChance: 0.28, spawnEvery: 0.78 },
  ];

  function phaseAt(elapsed) {
    for (const p of PHASES) if (elapsed < p.until) return p;
    return PHASES[PHASES.length - 1];
  }

  // HP is 0..100. Gold zone is a fraction band of max HP.
  function hpFraction(creep) { return Math.max(0, creep.hp / creep.maxHp); }

  function inGoldZone(creep, phase) {
    const f = hpFraction(creep);
    return f >= phase.goldLow && f <= phase.goldHigh;
  }

  // Resolve a click on a creep. Mutates state counters, returns outcome.
  // outcome: 'perfect' | 'early' | 'decoy' | 'dead'
  function clickCreep(state, creep, phase) {
    if (!creep.alive) return 'dead';
    state.clicks++;
    if (creep.decoy) {
      creep.alive = false;
      state.decoysHit++;
      state.gold = Math.max(0, state.gold - 15);
      state.combo = 0;
      return 'decoy';
    }
    if (inGoldZone(creep, phase)) {
      creep.alive = false;
      state.perfects++;
      state.combo++;
      state.bestCombo = Math.max(state.bestCombo, state.combo);
      // Gold: base 20 + combo bonus (capped) + precision bonus near zone centre.
      const f = hpFraction(creep);
      const centre = (phase.goldLow + phase.goldHigh) / 2;
      const half = (phase.goldHigh - phase.goldLow) / 2;
      const precision = half > 0 ? Math.round(10 * (1 - Math.abs(f - centre) / half)) : 0;
      const gained = 20 + Math.min(30, state.combo * 2) + precision;
      state.gold += gained;
      state.lastGain = gained;
      return 'perfect';
    }
    // Too early (HP above zone) — creep survives, combo breaks.
    state.misses++;
    state.combo = 0;
    return 'early';
  }

  // A creep whose HP drains to 0 dies to the tower: a lost last hit.
  function creepDiedToTower(state, creep) {
    if (!creep.alive) return;
    creep.alive = false;
    if (!creep.decoy) { state.lost++; state.combo = 0; }
  }

  function perfectPercent(state) {
    const attempts = state.perfects + state.misses + state.lost;
    return attempts === 0 ? 0 : Math.round((state.perfects / attempts) * 100);
  }

  function rankFor(state) {
    const pct = perfectPercent(state);
    if (state.gold >= 900 && pct >= 55) return 'S';
    if (state.gold >= 600 && pct >= 40) return 'A';
    if (state.gold >= 350) return 'B';
    return 'C';
  }

  function freshState() {
    return {
      gold: 0, combo: 0, bestCombo: 0, perfects: 0, misses: 0, lost: 0,
      decoysHit: 0, clicks: 0, lastGain: 0, elapsed: 0, over: false,
    };
  }

  // Booth leaderboard: keep top 8, sorted by gold desc.
  function addToLeaderboard(board, entry) {
    const next = board.concat([entry]).sort((a, b) => b.gold - a.gold).slice(0, 8);
    return next;
  }

  return {
    SESSION_SECONDS, PHASES, phaseAt, hpFraction, inGoldZone,
    clickCreep, creepDiedToTower, perfectPercent, rankFor,
    freshState, addToLeaderboard,
  };
});
