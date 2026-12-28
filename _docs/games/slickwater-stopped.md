# Grand Burglary: stopped 28 December 2026, about 18:00 UTC

An owner asked for all work to stop. Don't pick it up again until an owner says so.

## Read first
1. This file. 2. `slickwater-next.md` (state, traps, what is open). 3. `slickwater.md` (the game and its rules).

## Where it stands
- Branch `claude/ecstatic-allen-1pgd6h`, pull request #1191 (draft), which goes into `claude/peaceful-cori-5rai6h`, pull request #980, which goes into `main`.
- **Nothing of the rebuild is in `main`.** The admin preview still shows the old game.
- `main` was 13 commits ahead of the branch when work stopped. They are not merged in.

## Done, on the branch, tested at `bd35d1f22`
- All 16 missions replayed and the 210 checks run. Site tests: 315 pass, 0 fail. Long site test: all fine.
- Latest fixes: punching people, release after an arrest, the wanted notice, a hint that stayed too long, dark halos, Mara's jacket, mission 3's touching vans, mission 1's gate when you drive off early.

## Half done: people who overlap (`js/peds.js`, the commit after `bd35d1f22`)
Not tested beyond a syntax check and one count with `node tests/play.js tests/overlaps.js` (Low, 640x360, about 2 minutes). A look, before and after:

| Place | Overlapping pairs | People standing in something |
|---|---|---|
| Diamond street | 0.65, now 0.05 | 0.03, now 0.00 |
| Times Square | 1.25, now **1.77 (worse)** | 1.18, now 0.63 |

- Good: the change in `crowd()` that keeps couples apart.
- Unfinished: `post()`, which steers people around posts. Likely cause, not proven: the post at 281.8, 303.9 stands at the curb, so the nearest way out is the road, `go()` refuses that, and people stay in it or bunch up beside it. Try letting them out on the sidewalk side only. If the count doesn't get better than before, take `post()` out and keep `crowd()`.

## Checks that still fail
view-check, crowd-stays, street-check (14 things), walk-check and spots-play on Low. They fail on the old code too, and none stops a player.

## Next, in order
1. Finish or remove `post()`, then run `tests/overlaps.js`, `tests/peds-play.js` (its count fails by chance in about 1 run of 3, on old code too), `tests/people-check.js` and mission 1 to the end.
2. Merge `main` in, run `node --test _tests/*.test.js` and `node _tests/run.mjs slickwater --workers=1`, push.
3. Mission 1 never says who Jonah, Walter and the Duchess are unless you skip the scene: the two lines that start with `!` in `js/story/lines/borrowed-time.js` show only on the skip slide. Show them when the scene is watched too.
4. The first hour is slow: a long drive with phone talk, then a bike ride.

## Waiting on an owner
- Merge #1191 into #980's branch, then #980 into `main`? It replaces the old game in the admin preview. It adds one field to the save (`story.cur.cp`), and still uses surface pictures, sounds and voices made by others.
- May the voices from an outside voice model stay?
- Answer and close issue #1514?
