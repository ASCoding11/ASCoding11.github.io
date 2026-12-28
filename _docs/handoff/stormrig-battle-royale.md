# Handoff: Stormrig and Battle Royale (28 December 2026)

Work stopped because an owner asked for it. Don't pick it up again until an owner says so.
Branch: `claude/dazzling-archimedes-vr1z9z`. No pull request is open from it.

## Done, merged and live

- Battle Royale: the last round was #2294 (Medkit lid opens, smoother swap from the sights, longer reach on slopes).
- Stormrig (admin preview): the last round was #2284. The save changes, up to best chapter times (#1900), are in too.

## Half done

1. **Stormrig arms and hits round.** On this branch, already joined with main at `4ef7a9f11`. Looks only, no save changes.
   - The flying suit's arms no longer snap going into or out of fast flight, or flick after a landing slide. The heavy
     suit's knee caps stay on the knee. A man hit in the back folds forward.
   - Files: `js/bird.js`, `js/suit.js`, `js/chars.js`, the game's test, `DESIGN.md` and its notes.
   - Passed on the joined version: syntax, and unit tests (315 pass, 0 fail).
   - The full game test passed (64 tests) before joining with main. On the joined version it was stopped partway, so it
     has no result. No test is known to fail.
   - Before and after pictures of the arms, knees and back hit look right. The landing slide pictures and Low graphics
     were not looked at.
2. **Battle Royale bot pickup.** Changes online play, so it needs an owner's yes. Not on this branch as code: it is
   `battle-royale-bot-pickup.patch` next to this file (8 commits, made on `38b4f0b3a`; needs `git am -3`, which was tried on this branch
   and went in cleanly, while a plain `git apply` fails).
   - Bot team-mates come for a knocked-down player from any distance or floor. No new messages or stored data. The host
     needs the new page.
   - It was reviewed and six faults were fixed. The full game test (35) passed and a pickup was seen in two browser
     windows, all on an older version of the game. It has not been tested on the newest one.

## Waiting on the owner

Should the bot pickup change be merged into Battle Royale for everyone, once it passes its tests on the newest version?

## Next, in order

1. Stormrig round: merge newest main, run `node _tests/run.mjs stormrig --workers=1` (about 15 minutes), look at the landing
   slide and at Low graphics, copy the bot pickup patch
   somewhere safe (it exists only here), delete this `_docs/handoff/` folder, open the pull request with the label `no-news`, merge when green.
   If the `news` check fails because the label came a moment late, merge newest main and push once more.
2. Bot pickup, only after a yes: own branch from main, `git am -3` the patch, full Battle Royale test, two windows in one
   unranked room, then its own pull request.
3. Stormrig weak points: forearms still turn 13 to 15 degrees a frame going into flight, calves pop in the landing slide,
   arms are still partly down when leaving flight, the Stoker's stance with the lance, gunboats have no visible gunner.
4. Battle Royale weak points: the right fist is close to the face while the Medkit is open, the hand falls short about 1 m
   down a ramp, the rifle stays upright when picking up beside a wall.

Not confirmed: older two-window test scripts played ranked, so the live ratings may hold test entries named "One" and "Two".
Nothing was deleted. Ask an owner before removing anything there.

## Read first

`CLAUDE.md`, `_docs/games/stormrig.md`, `e63334287a3deaa3/stormrig/DESIGN.md`, `_docs/games/drop-zone.md`. Stormrig stays
admin only. Tests are at computer size only for now. Ask before merging anything that changes online play, accounts or saved progress.
