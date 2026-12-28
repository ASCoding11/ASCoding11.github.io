# Handoff: Groundbreaker and Threeline (28 December 2026)

An owner asked every working chat to stop and leave a handoff. This is where these two games stand. Don't pick the work up until an owner says so.

## Read first
1. `CLAUDE.md`
2. `_docs/games/groundbreaker.md` and `_docs/games/threeline.md`, then each game's `DESIGN.md` (the limits on being original)
3. `.claude/skills/character-animation/SKILL.md`
4. `tests/README.md` in each game's folder

## Done and merged
Everything up to pull request #2292: the faults shared with Stormrig (sound, lost graphics, notch, phone buttons, saved place in #1798), speed, camera, fights and goals, the new Groundbreaker hero and skippable story, and a long run of animation fixes in both games. This chat has no pull request open.

## Half done: Threeline, hands, feet and body jumping in one frame while flying
- Branch `claude/sleepy-hypatia-mn7935`: three commits (last one `81b65d3ad`) on top of main `ea2dcaaa8`, plus this file. Pushed, no pull request, not merged. Main has moved on by 13 commits since.
- Changes `threeline/js/hero.js`, `threeline/js/chars.js`, `threeline/tests/smooth.js`, `threeline/tests/README.md`. Animation only, no saved progress.
- `tests/smooth.js`, 12 flights: before, 6 failed, up to 88 cm and 79 degrees of body turn in one frame. After, 0 failed, worst 42 cm and 25 degrees.
- Speed: chapter 1 still 0.40 ms a frame, chapter 4 went from 1.00 to 1.10 ms.
- Threeline's own computer-size tests and the short list passed, except `feet`: it failed once (Dez never started running), then passed 5 times in a row, and 4 of 4 on main. Cause not proven. The likely one is chance: `tests/feet.js` doesn't seed `Math.random` or clear what the hero is doing first.
- `moves` with `SEED=8` fails the same way on main (Dez's right foot, 17 cm against 15), so it isn't from this work.

To finish it, in order:
1. Seed `tests/feet.js` and clear the hero's state before each turn. Don't loosen its limits.
2. Update "Hands and feet at walls and lines" in `_docs/games/threeline.md`: it still says the whole body can turn in one frame.
3. Look at a film strip of the roll and the jump for Dez, Pip and Marlow. Nobody has looked at one yet.
4. Merge main in, run `feet`, `smooth` and the short list (`node _tests/run.mjs groundbreaker threeline`), open the pull request with the `no-news` label, merge when green.

## Next, one pull request each
1. Threeline: planted feet while lying down.
2. Threeline: the front foot when braking is not far enough out in front.
3. Threeline: hips move too far on the hurl, haymaker, kick and stomp.
4. Groundbreaker: the clap's closed pose stands still for about a third of a second.
5. Tidying the animation code: one shape left in memory after a level, unused code in `rag.js`, and `AP.move` drops code-made moves whole. Check which of the two games each one is in first.

## Waiting on an owner
Whether to finish and merge the Threeline fix above.

## Not seen
Phone size for the latest animation work (testing is on computers only for now), and Dez's and Marlow's automatic dive on screen.
