# Handoff: automatic tests for every game

Stopped by the owner on 28 December 2026 to save usage, picked up again on 30 December. This file lives only on the branch
`claude/intelligent-pasteur-ly47p0`, There is no pull request for it, and nothing here should be merged as it is.

## Read first

1. `CLAUDE.md`, then `_docs/site/tests.md` (how the tests work) and `_docs/site/test-bugs.md` (faults found, worst first).
2. `_docs/site/handoff-tests/tools/brief.md`: how new rules are written and proved.

## Done and merged

- All 111 games have the shared test and rules of their own: 1,759 rules on main. The last pull request was #2293.
- Runs: `node _tests/run.mjs <games>`, or `--changed` for what a branch touches. Computer size only; phone tests are for later (owner decision).
- Found faults are fixed or listed in `_docs/site/test-bugs.md`.

## Half done, on this branch

- Sloped (`rollaway`, was Overdrop), Scout Report, Teamsheet and Thereabouts are merged (#2335), with both Sloped faults on the bug list.
  `handoff-tests/tools/overdrop-fix-draft.mjs` prints a first draft of their fix. It isn't reviewed. It changes how a best is saved.
- New rules and proofs for Kartwheel, Bed Battles (`bunkfall`), Backrooms 1v1 and Thunderwake are written and go to main as tests only.

## Eight of the thirteen fixes, not merged yet

Another chat of the same owner opened a pull request for each of the thirteen on 30 December 2026. Five are merged and their patches are gone from
here: Road Rascals (#2333), Starhop (#2334), Spire (#2332), Rimshot (#2338) and WWII: Frontline (#2337). #2336 fixes the same Frontline fault another
way. The eight below were open when this was written, so look at the pull request first; drop the patch once it is merged. The patches in
`handoff-tests/held/` fit main `d1f8bf1`, where all thirteen together passed their tests and proofs.

| Patch | Pull request | Game | What it fixes |
|---|---|---|---|
| `deepword-days` | #2340 | Deepword | an old tab deletes today's dive |
| `karts-late` | #2339 | Rumble Karts (secret) | a shot after time is up still scores online |
| `patchwork-best` | #2341 | Patchwork Tower | a best is lost when you leave in the middle of a floor |
| `flickerwood-best` | #2344 | Flickerwood | a best is lost when you leave |
| `nearword-on` | #2343 | Nearword, Warmer | Play unlimited throws away the Unlimited word you had begun; no `/code-review` yet |
| `tidewick-best` | #2342 | Tidewick | a best is lost when you leave |
| `statduel-best` | #2345 | Stat Duel | a miss can be undone by opening the page again |
| `powderflip-best` | #2346 | Powder Flip | a best is lost when you leave |

To put one on: `python3 _docs/site/handoff-tests/tools/putheld.py <worktree> <name>` (it also takes the row off the bug list), then run that game's
tests and proofs again. `held/phone-kartwheel.patch` is a phone fix and waits for the phone work.

## Next, in order

1. The fixes an owner says yes to.
2. New rules for the games with the fewest: `node _docs/site/handoff-tests/tools/count.mjs <repo folder>`. Leave Slide Squad, Keyed Up and Lokop
   (#2151) and Grand Burglary (#1191, #980) while those are open. Leave Surf to the chat that owns its test.
3. When a game changes on main, run its tests again. `tools/stale.mjs <repo folder> <games>` finds proofs that no longer fit the code (`| 0 |`).

## Waiting for an owner

1. Which of the eight fixes still open may be merged, and may the draft for Sloped be finished?
2. May `CLAUDE.md` get a line telling chats to run `node _tests/run.mjs --changed` before they merge?
3. May the tests run by themselves on every pull request? The draft is `tools/game-tests.yml`. It only reports and blocks nothing.
4. Cloudflare: set Browser Cache TTL to "Respect Existing Headers"? This is the first row of the bug list.
5. Meant that way, or faults? Backrooms Escape: at zero sanity the creature hunts and almond water doesn't stop it. Halfsky: leaving a run from
   the pause isn't recorded. Abyssal: you can leave the daily dive halfway and start again with the same prompts.
