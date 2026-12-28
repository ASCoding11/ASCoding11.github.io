# Handoff: automatic tests for every game

Stopped by the owner on 28 December 2026 to save usage. Don't pick it up again until an owner says so. This file lives only on the branch
`claude/intelligent-pasteur-ly47p0`, on top of main `13f96f29fc`. There is no pull request for it, and nothing here should be merged as it is.

## Read first

1. `CLAUDE.md`, then `_docs/site/tests.md` (how the tests work) and `_docs/site/test-bugs.md` (faults found, worst first).
2. `_docs/site/handoff-tests/tools/brief.md`: how new rules are written and proved.

## Done and merged

- All 111 games have the shared test and rules of their own: 1,759 rules on main. The last pull request was #2293.
- Runs: `node _tests/run.mjs <games>`, or `--changed` for what a branch touches. Computer size only; phone tests are for later (owner decision).
- Found faults are fixed or listed in `_docs/site/test-bugs.md`.

## Half done, on this branch

- **Commit 1, Overdrop (`rollaway`), Scout Report, Teamsheet, Thereabouts.** 17 new rules. Every proof passed, and so did five other sets of
  random numbers. Scout Report, Teamsheet and Thereabouts also passed ten runs. Overdrop's ten runs were cut off.
- **Two faults found in Overdrop**, held under `known` in its test but not yet in `test-bugs.md`: (1) pass your best and leave with Quit, Restart,
  R or by closing the page, and the new best is lost; (2) a Daily drop that ends after midnight counts as the best on the next day's course.
  `handoff-tests/tools/overdrop-fix-draft.mjs` prints a first draft of the fix. It isn't reviewed. It changes how a best is saved.
- **Commit 2, Kartwheel.** Four rules written, one of them online. Never run by the coordinator, no proofs yet.
- Not begun: Thunderwake, Backrooms 1v1, Bunkfall.
- The luck check with six sets of random numbers on Stormrig was stopped before its end, and Threeline's hadn't begun. Both passed one normal run.
- No test is known to fail.

## Thirteen fixes, ready but not merged

In `handoff-tests/held/`: a patch and a pull request text each. All thirteen fit main `13f96f29fc`. They wait because they change when saved
progress is written or thrown away, or how online play scores. Merge only the ones an owner names, one pull request each.

| Patch | Game | What it fixes |
|---|---|---|
| `roadhop-daily` | Road Rascals | the best of the daily course is lost when you leave |
| `starhop-best` | Starhop (secret) | a new best is lost when the page closes |
| `spire-prizes` | Spire | the first full finish pays too little, and a world prize pays again and again; an automatic merge was refused, so this needs an owner's own yes |
| `rimshot-best` | Rimshot | a Shootout best is lost when you leave early |
| `deepword-days` | Deepword | an old tab deletes today's dive |
| `frontline-fall` | WWII: Frontline | a fall isn't counted after Quit and Continue |
| `karts-late` | Rumble Karts (secret) | a shot after time is up still scores online |
| `patchwork-best` | Patchwork Tower | a best is lost when you leave in the middle of a floor |
| `flickerwood-best` | Flickerwood | a best is lost when you leave |
| `nearword-on` | Nearword, Warmer | Play unlimited throws away the Unlimited word you had begun; no `/code-review` yet |
| `tidewick-best` | Tidewick | a best is lost when you leave |
| `statduel-best` | Stat Duel | a miss can be undone by opening the page again |
| `powderflip-best` | Powder Flip | a best is lost when you leave |

To put one on: `python3 _docs/site/handoff-tests/tools/putheld.py <worktree> <name>` (it also takes the row off the bug list), then run that game's
tests and proofs again. `held/phone-kartwheel.patch` is a phone fix and waits for the phone work.

## Next, in order

1. The fixes an owner says yes to.
2. Overdrop: ten runs, both faults on the bug list, then merge commit 1 as tests only (`no-news`).
3. Kartwheel: run the rules, write the proofs, ten runs, merge.
4. New rules for the games with the fewest: `node _docs/site/handoff-tests/tools/count.mjs <repo folder>`. Leave Slide Squad, Keyed Up and Lokop
   (#2151) and Grand Burglary (#1191, #980) while those are open. Leave Surf to the chat that owns its test.
5. When a game changes on main, run its tests again. `tools/stale.mjs <repo folder> <games>` finds proofs that no longer fit the code (`| 0 |`).

## Waiting for an owner

1. Which of the thirteen fixes may be merged?
2. May `CLAUDE.md` get a line telling chats to run `node _tests/run.mjs --changed` before they merge?
3. May the tests run by themselves on every pull request? The draft is `tools/game-tests.yml`. It only reports and blocks nothing.
4. Cloudflare: set Browser Cache TTL to "Respect Existing Headers"? This is the first row of the bug list.
5. Meant that way, or faults? Backrooms Escape: at zero sanity the creature hunts and almond water doesn't stop it. Halfsky: leaving a run from
   the pause isn't recorded. Abyssal: you can leave the daily dive halfway and start again with the same prompts.
