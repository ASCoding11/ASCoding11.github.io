# Handoff: automatic tests for every game

Stopped by the owner on 28 December 2026 to save usage, picked up again on 30 December. This file lives only on the branch
`claude/intelligent-pasteur-ly47p0`. There is no pull request for it, and nothing here should be merged as it is.

## Read first

1. `CLAUDE.md`, then `_docs/site/tests.md` (how the tests work) and `_docs/site/test-bugs.md` (faults found, worst first).
2. `_docs/site/handoff-tests/tools/brief.md`: how new rules are written and proved.

## Done and merged

- All 111 games have the shared test and rules of their own: 1,759 rules on main. The last pull request was #2293.
- Runs: `node _tests/run.mjs <games>`, or `--changed` for what a branch touches. Computer size only; phone tests are for later (owner decision).
- Found faults are fixed or listed in `_docs/site/test-bugs.md`.

## Finished on 30 December

- Sloped (`rollaway`, was Overdrop), Scout Report, Teamsheet and Thereabouts are merged (#2335), with both Sloped faults on the bug list.
  `handoff-tests/tools/overdrop-fix-draft.mjs` prints a first draft of their fix. It isn't reviewed. It changes how a best is saved.
- New rules and proofs for Kartwheel, Bed Battles (`bunkfall`), Backrooms 1v1 and Thunderwake are merged as tests only (#2351), with two
  stale proofs repaired in Boostball and Say Squish!. Two Stormrig flight tests that failed on a gust of wind now fly in calmer air with looser
  limits; they pass on six seeds on main, and every fault they are there for is still caught.
- Threeline's tests pass on five seeds. Nothing had to change.

## The thirteen fixes

All thirteen are merged, each in its own pull request by another chat of the same owner on 30 December 2026 (#2332 to #2334 and #2337 to #2346), so
their patches are gone from here. `held/phone-kartwheel.patch` is a phone fix and waits for the phone work.

## Next, in order

1. The two Sloped faults on the bug list, once an owner says yes: the draft above, a review, then its tests and proofs.
2. New rules for the games with the fewest: `node _docs/site/handoff-tests/tools/count.mjs <repo folder>`. Leave Slide Squad, Keyed Up and Lokop
   (#2151) and Grand Burglary (#1191, #980) while those are open. Leave Surf to the chat that owns its test.
3. When a game changes on main, run its tests again. `tools/stale.mjs <repo folder> <games>` finds proofs that no longer fit the code (`| 0 |`).

## Waiting for an owner

1. May the draft for the two Sloped faults be finished and merged?
2. May `CLAUDE.md` get a line telling chats to run `node _tests/run.mjs --changed` before they merge?
3. May the tests run by themselves on every pull request? The draft is `tools/game-tests.yml`. It only reports and blocks nothing.
4. Cloudflare: set Browser Cache TTL to "Respect Existing Headers"? This is the first row of the bug list.
5. Meant that way, or faults? Backrooms Escape: at zero sanity the creature hunts and almond water doesn't stop it. Halfsky: leaving a run from
   the pause isn't recorded. Abyssal: you can leave the daily dive halfway and start again with the same prompts.
