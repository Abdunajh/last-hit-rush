# Last Hit Rush

**75 seconds. One click. Perfect timing.**

A booth mini-game built for Cloud9 × JetBrains "Sky's The Limit 2026"
(Event Mini Game). Sky-creeps drift across the screen while their HP drains
under tower fire. Click a creep the moment its HP bar enters the **gold zone**
for a PERFECT last hit — gold, combo, glory. Click too early and your combo
breaks. Click a **shielded** creep and you pay for it. Every 25 seconds the
tempo rises: faster creeps, a narrower gold zone, more decoys.

Last-hitting is the foundational timing skill of MOBA play, but it rarely gets
to be the whole game. Here it is — no tutorial, mouse or touch only, a full
session (attract → play → score) in under three minutes, with instant reset
for the next player in the booth queue.

## How to play

1. Click **CLICK TO PLAY**.
2. Watch each creep's HP bar. The gold band is the last-hit window.
3. Click the creep while its HP is inside the gold band: **PERFECT**,
   +gold (base + combo bonus + precision bonus near the band's centre).
4. Too early: combo breaks, creep survives. HP hits zero first: the tower
   takes it and your combo breaks. Shielded (🛡, red bubble): don't click,
   −15 gold.
5. At 75s: rank S/A/B/C from gold + perfect %, enter 3-letter initials for
   the local booth leaderboard, play again — or walk away and the booth
   auto-resets to the attract screen (which runs an idle auto-demo).

## Run it

Zero dependencies, no build step.

```sh
npm start          # serves on http://localhost:8321
# or simply open index.html in a browser
npm test           # logic tests (Node built-in runner)
```

## What's inside

- `index.html` — entry page, responsive 16:9 canvas.
- `src/logic.js` — pure game logic (tempo phases, gold zone, scoring, combo,
  rank, leaderboard, session reset). No DOM; unit-tested in Node.
- `src/game.js` — procedural canvas art (all sprites drawn in code, original
  sky theme), particles, attract/score screens, mouse/touch input.
- `test/logic.test.js` — scoring/combo/decoy/rank tests plus a 10-consecutive-
  session clean-reset test (booth requirement).
- `.idea/` — WebStorm project configuration with run configurations
  ("Play Last Hit Rush", "Logic Tests") and project code style.
- `.junie/guidelines.md` — project guidelines for JetBrains Junie.

## Built with JetBrains tools

Project structured for WebStorm + Junie from the first commit (`.idea/`,
`.junie/` committed). Honest status: the game code was authored with an AI
coding assistant (Muse) directed by the author. The hackathon trial
licenses (All Products Pack + AI Ultimate) were redeemed on 2026-12-17 and
are active until 2027-02-17. On 2026-12-21 a genuine Junie CLI session
(Junie 26.12.2, authenticated with the author's JetBrains account) reviewed
`src/logic.js` and the test suite, added tempo phase-boundary tests
(25s/50s/75s transitions), and ran `npm test` — 10/10 passing; that change
is the commit "Add tempo phase boundary tests (Junie CLI session)".
No claim is made here that the earlier commits were typed inside the IDE.

## License

MIT — see [LICENSE](LICENSE). All artwork is procedural and original; no
third-party game assets are used.
