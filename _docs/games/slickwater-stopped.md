# Grand Burglary: handoff, 30 December 2026

Work stopped on 28 December. On 30 December an owner asked for the four things under "In order", and they are done. The rest waits on an owner.

## Read first
1. This file. 2. `slickwater-next.md` (state, traps, what is open). 3. `slickwater.md` (the game and its rules).

## Where it stands
- The rebuild goes into `main` on 30 December with an owner's yes, by pull requests #1191 and #980. Start new work from `main`, on a new branch.
- It stays an admin-only preview: noindex, no Back Room card, not in the sitemap. The preview shows the rebuild; the old game is *The first version* in its menu.
- `main` was merged into the branch on 30 December, three times (last `a4b952ed9`), and the site's tests ran again after each.
- Size on 30 December: `main` about 548 MB, the site with this branch in it about 869 MB (the rooms were packed again that day, 45 MB less with nothing lost: `tools/rooms/packs.py`), and this game 323 MB of it (rooms 88, voices 50, people 37, sound 35, city 34). GitHub Pages' limit is about 1 GB.

- The save code was reviewed on 30 December, before `main`. Two ways of losing progress were found and mended: opening the first version wiped the new game's part of the save, and Quit to title threw away the checkpoint of the job you were in (`tests/keeps-check.js`).

## Done, on the branch, tested at `bd35d1f22`
- All 16 missions replayed and the 210 checks run. Site tests: 315 pass, 0 fail. Long site test: all fine.
- Latest fixes: punching people, release after an arrest, the wanted notice, a hint that stayed too long, dark halos, Mara's jacket, mission 3's touching vans, mission 1's gate when you drive off early.

## People who overlap: finished (30 December)
- The steering round posts (`post()` in `js/peds.js`) is out again. People never walked into the post at the Times Square curb: `fill()` in `js/spots.js` kept putting new people on a place in a line that lies inside it.
- `place()` in `js/spots.js` now leaves out a place where whoever stood there would be inside a post, a car or a wall, and a line that moves up goes past such a place. It measures from the sidewalk (`City.floor`): `W.ground()` gives the top of the post.
- The change in `crowd()` that keeps couples apart stays.

`node tests/play.js tests/overlaps.js` (Low, 640x360), a look, before both changes and now. One run each, and the count varies a good deal between runs:

| Place | Overlapping pairs | People standing in something |
|---|---|---|
| Diamond street | 0.65, now 0.27 | 0.03, now 0.02 |
| Times Square | 1.25, now 0.48 | 1.18, now 0.15 |

## Checks that still fail
view-check, crowd-stays, street-check (14 things), walk-check and spots-play on Low. They fail on the old code too, and none stops a player.

## In order, all done 30 December
1. People who overlap (above). `tests/peds-play.js` fails by chance in about 1 run of 3, on old code too.
2. `main` merged in: 315 site tests pass, 0 fail, and the long site test is all fine.
3. Mission 1 opens with a card that says who Jonah, Walter and the Duchess are (`T.card` in `js/story/skip.js`).
4. The first hour is shorter: the empty middle of the long rides is left out (`K.hop` in `js/story/kit.js`). Mission 1 took the test player 782 s, now 456. Mission 2 up to the barber's chair took about 860 s, now about 530. All plot talk is still heard, and each shortened step was lost once and tried again.

## Waiting on an owner
- The game still uses art made by others from before the rule "everything from scratch in code": people, surface pictures, sounds (sources and licences in `credits/`). It stays until an owner asks for it to be replaced.
- May the voices from an outside voice model stay?
- Answer and close issue #1514?
