# Handoff: Groundbreaker and Threeline (updated 30 December 2026)

The list from 28 December is done. All of it is on branch `claude/charming-babbage-oh7js2`, pull request #2327, tested on computer only. An owner decides when it is merged.

## Done
1. Threeline: hands, feet and body no longer jump in one frame while flying.
2. Threeline: feet stay planted while lying down and getting up.
3. Threeline: the front foot goes further out when braking.
4. Threeline: hips move less on the hurl, haymaker and kick. The stomp was never used, so it is gone from both games.
5. Groundbreaker: the clap no longer stands still with the hands together.
6. Both: a move made in code fades under the next one, unused code taken out of `rag.js`. Groundbreaker: no shape left in memory after a level.

The reasons and the numbers are in `_docs/games/groundbreaker.md` and `_docs/games/threeline.md`.

## Not seen
Phone size, a real Mac (the tests run on a computer without a graphics card), Groundbreaker's clap in the air on film, and Dez's and Marlow's automatic dive on screen.

## Found on the way, not fixed
- Threeline chapter 2 makes one shader while you play (`node tests/speed.js 2 computer`). It did before this work too.
- Groundbreaker's `tests/hips.js` fails now and then on the collector (17.8 cm against 16, once in six runs). It has no fixed seed.
- Nothing in Groundbreaker calls `Rag.start`, so the rest of its `js/rag.js` looks unused.
