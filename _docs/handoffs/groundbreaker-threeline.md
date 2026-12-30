# Handoff: Groundbreaker and Threeline (updated 30 December 2026)

The list from 28 December is done and live (pull request #2327), tested on computer only. The two faults found on the way are fixed in the pull request after it.

## Done
1. Threeline: hands, feet and body no longer jump in one frame while flying.
2. Threeline: feet stay planted while lying down and getting up.
3. Threeline: the front foot goes further out when braking.
4. Threeline: hips move less on the hurl, haymaker and kick. The stomp was never used, so it is gone from both games.
5. Groundbreaker: the clap no longer stands still with the hands together.
6. Both: a move made in code fades under the next one, unused code taken out of `rag.js`. Groundbreaker: no shape left in memory after a level.
7. Threeline: chapter 2 no longer makes a shader while you play.
8. Groundbreaker: the collector's foot no longer snaps back to its old place as his blow lands, which is what failed `tests/hips.js` now and then.

The reasons and the numbers are in `_docs/games/groundbreaker.md` and `_docs/games/threeline.md`.

## Not seen
Phone size, a real Mac (the tests run on a computer without a graphics card), Groundbreaker's clap in the air on film, and Dez's and Marlow's automatic dive on screen.

## Found on the way, not fixed
- Nothing in Groundbreaker calls `Rag.start`, so the rest of its `js/rag.js` looks unused.
