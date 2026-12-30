# AI Workflow Story — Last Hit Rush

*Best AI-Powered Workflow Story entry for Cloud9 × JetBrains
"Sky's The Limit 2026" (Event Mini Game).*

## The honest setup

I built Last Hit Rush from Indonesia, directing an AI coding assistant
(Muse) from my phone. The game code was authored with that assistant
under my direction — I chose the concept, locked the rules, and approved
every public step. I do **not** claim the early commits were typed inside
an IDE; the README says so plainly, and this story keeps the same line.

What JetBrains tools genuinely did in this build:

- The project was structured for WebStorm + Junie from the first commit
  (`.idea/` run configurations, `.junie/guidelines.md`).
- The hackathon All Products Pack + AI Ultimate licenses were redeemed on
  2026-12-17 (active until 2027-02-17, no payment method added).
- On 2026-12-21 I accepted the JetBrains License Agreement and a real
  Junie CLI session (Junie 26.12.2, authenticated with my JetBrains
  account) worked on the repo.

## The moment Junie earned its place

The game's whole difficulty curve is three tempo phases: every 25 seconds
the creeps speed up and the gold "last hit" window narrows. My existing
tests checked that tempo *rises*, but nothing pinned the exact transition
instants — an off-by-one at 25s/50s/75s would make the booth game feel
unfair in a way players would notice before I did.

So the Junie session was given a narrow, verifiable job: review
`src/logic.js` and the test suite, and add tests for the phase boundaries
themselves. Junie added the boundary test (25s/50s/75s transitions) and
ran the suite: **10/10 passing**. That change is commit `a5f3e31`
("Add tempo phase boundary tests (Junie CLI session)"), followed by
`79f595c` recording the session in the README.

Why this mattered more than another feature: a 75-second booth game lives
or dies on fairness at the seams. The boundary test turned "tempo feels
right" into a checked contract, and it is still in the suite today —
`npm test` passes 10/10, including "tempo changes exactly at phase
boundaries" and the 10-consecutive-session clean-reset test the booth
queue depends on.

## What I rejected, and why

- **Claiming IDE authorship I didn't do.** The submission selects Junie as
  the JetBrains tool used, not WebStorm, because the early commits were
  not typed in the IDE. A workflow story that overclaims is worth less
  than the bonus it chases.
- **A heavier stack.** Zero dependencies, no build step, procedural canvas
  art. AI help is most useful to me when the result stays light enough to
  run anywhere and test in plain Node.

## The workflow in one line

I decide and approve; AI drafts and verifies; every claim in the repo —
licenses, dates, test counts, demo method — is one a judge can check from
the public page, the commit history, and `npm test`.

- Game: https://devpost.com/software/last-hit-rush
- Repo: https://github.com/Abdunajh/last-hit-rush
- Demo (1:37, local harness with programmed clicks, disclosed in-video):
  https://www.youtube.com/watch?v=MQ6tVSy4RkI
