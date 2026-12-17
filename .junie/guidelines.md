# Last Hit Rush — Junie guidelines

Booth mini-game for Cloud9 × JetBrains "Sky's The Limit 2026", Event Mini Game
category. 75-second, mouse/touch-only canvas game: click a sky-creep when its
HP bar is inside the gold zone for a PERFECT last hit; shielded creeps are
decoys that must not be clicked.

## Project layout
- `index.html` — entry page, full-viewport 16:9 canvas.
- `src/logic.js` — pure game logic (phases, gold zone, scoring, combo, rank,
  leaderboard, session state). No DOM. UMD wrapper so Node tests can require it.
- `src/game.js` — canvas rendering, input, attract/score screens, particles.
- `test/logic.test.js` — Node built-in test runner (`node --test`).

## Rules for changes
- Zero dependencies. No build step. The game must run from static files.
- All art is procedural canvas drawing. Original sky theme only — never add
  Riot/League of Legends or Cloud9 assets, names, or likenesses.
- Session stays 75 seconds; tempo rises at 25s and 50s (speed up, gold zone
  narrows, more decoys). Keep the whole loop under 3 minutes including the
  score screen, and keep reset between players instant and total — booth
  queues depend on it. The 10-session reset test must keep passing.
- Mouse/touch only for gameplay; keyboard is a convenience for initials only.
- English UI text (event judges). No tutorial screens — the attract screen
  one-liner is the whole instruction.
- Scoring changes go in `src/logic.js` with a matching test in
  `test/logic.test.js`. Rendering changes stay in `src/game.js`.
- Leaderboard is localStorage-only (`lhr-board`), top 8, and must degrade
  silently when storage is unavailable.

## Run / test
- Play: `npm start` then open http://localhost:8321 (or open index.html).
- Test: `npm test`.
