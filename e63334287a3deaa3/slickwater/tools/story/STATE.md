# Story: where it stands (24 December 2026)

For whoever takes over. What the story is: `js/story/BIBLE.md`. How talk is written: the top of `js/talk.js`. Delete this page when it is used up.

## What there is

Sixteen missions, 22 side jobs (four bounties, three favours, five strangers, four papers, four races, Paste, Lost Property: `js/story/`), cab fares,
deliveries, car orders, Walter's boxes and postcards, calls and news after missions. Everything in English and Spanish.

## How to test

- `node tests/story-check.js [mission] [-v]`: all missions in a small made-up world, seconds each. It also finds lines too long and missing Spanish.
- `node tests/story-play.js <mission> <step or 0>`: the real game with a test player at the wheel; what it takes is written at its top. `LOOK=1` reports text
  that is cut off, off the screen, on top of other text or without Spanish (names of people and places are reported too: harmless). It prints when it ends.
- The test player drives carefully but badly: it bumps cars, queues in traffic and doesn't run from City Patrol. A lost try is not yet a fault in the mission.

Work stopped on 24 December 2026, about 17:55 UTC, because the owner was nearly out of usage. Nothing is half written; what is half done is this replay.
The branch holds the lead's 1f719d48b, and is 43 commits behind the lead branch: merge that in first, then play everything again.

Played from the start by the test player, on 1f719d48b (FDR Drive on the ground with walls):

- Finished: Borrowed Time, Slow Tail (after two arrests on the drive to Pier 36), Keep It Running, Evidence (with the fifth guard), Dust to Dust, Last Stop,
  Three Stories.
- Shopping List: ran out of time in `hide-truck`, with City Patrol round the truck on the goal. Since then the game says why nothing happens (`K.calm` in
  `js/story/kit.js`) and the test player drives off first (`home` in `tests/story-bot.js`). **Neither has been seen working**: the second run was stopped
  before it said anything. Start here: `MAX=1300 REAL=2200 TOUCH=1 LOOK=1 V=1 node tests/story-play.js shopping-list hide-truck`.
- Stopped in the middle, no result: Golden Gull (had reached `away`), Closing Time (had reached `out`).
- Not started on this version: Safe Deposit, The Quiet Room (both finished one version earlier, on fa6fdfea4), The Viewing, Lunch Rush, Forty-Seven, Wedding Cake.
- Side jobs: 19 of 20 finished, on an earlier version. Lost Property finishes from its start in English, and from `desk` on in Spanish on a phone. Its last
  change (everybody at the end 1.3 m to the side, away from a tree) has only been through `story-check.js`.

## Known and open

- **Race "Everybody" (`race-all`)**: never won by the test player, who loses narrowly. Probably fine for a person; nobody has proved it. The speeds are in
  `js/story/races.js`, the last number of each rival.
- **Lost Property has no voices**: its lines are read. New recordings wait for the owners' decision about "everything from scratch" (`_docs/games/slickwater.md`,
  handoff notes, last point). All other lines have one, made with an outside voice model (`credits/story.md`), about 24 MB a language, more than the 20 MB aimed at.
- **A long truck can't be arrested** (Action's): City Patrol stood round the garbage truck for over a thousand seconds in Shopping List without an arrest. In
  `js/police.js`, `arrest()`, an officer has to be within half the car's width + 1.7 m of its middle, and the cab's door is further away than that. Not changed.
- `js/rooms/`: `not: [...]` in `rob` (Monarch, concourse) and the concourse's whisper have one word each for Paste and Lost Property.
- When Houston Street goes over the FDR: play Borrowed Time, Closing Time, Safe Deposit and The Quiet Room again.
