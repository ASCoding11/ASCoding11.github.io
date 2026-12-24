# Grand Burglary: where the rebuild stands (24 December 2026)

Work was stopped on 24 December 2026, about 17:20 UTC, and handed to another account. The game itself is described in
[slickwater.md](slickwater.md) and in `DESIGN.md`, `MANHATTAN.md` and `tools/*/README.md` in the game's folder. This
page says only what is half done, what is left and how the pieces were put together. Delete it when it is used up.

## Where things are

- Lead branch: `claude/peaceful-cori-5rai6h`, pull request 980 (open, label `no-news`, **not ready for `main`**).
- 21 part branches `claude/gb-<part>`: shops, mideast, timessquare, cars, eastside, screens, story, yards, people,
  chelsea, streets, lowereast, downtown, landmarks, villages, light, life, action, rooms, parks, sound. Only the lead
  merges them. Each one's share is in `tools/letters.txt` (sent 24 December,
  16:40 UTC). Other `claude/gb-*` branches are from the first version: ignore them.
- The part branches hold commits that are **not merged into the lead branch yet**. This lists them, with how many each has:
  `for b in $(git branch -r | grep -oE 'origin/claude/gb-(action|cars|chelsea|downtown|eastside|landmarks|life|light|lowereast|mideast|parks|people|rooms|screens|shops|sound|story|streets|timessquare|villages|yards)$'); do echo "$(git rev-list --count origin/claude/peaceful-cori-5rai6h..$b) $b"; done`
- Nothing is live for players. The preview opens only from the admin page.

## Half done: Houston Street over the FDR Drive

In the game the drive still crosses East Houston Street on the ground, with traffic lights. Really the street goes over
it on a platform with a one-way loop and four ramps. Heights are measured and the design is settled; **no line of it is
written**. Before starting, copy `assets/city/roads.json`, `assets/streets/paint.json`, `js/city/worker.js` and
`js/city/drivedata.js`.

Places: x east, z downtown, metres. `s` = metres along the `park` line of `tools/city/drive.py`, `o` = metres to its
right (river side). Heights are above the sea; the drive itself lies at 1.8 to 2.0 there. The game's ground is flat at 0.

- Platform 6.6 to 6.9, s 1129 to 1179, from the city side to about o +21. Corners about (2869.5,3337) (2890,3329.5)
  (2907,3373.5) (2887,3382). An oval pale island (x 2877 to 2896, z 3347 to 3366) with the loop round it: north arc from
  (2898,3345) west to (2868,3350), 5 to 6 m wide; south arc from (2879,3367) to (2898,3357). A tan barrier runs from
  (2868,3336) by (2876,3350) (2881,3362) (2886,3373) to (2888,3382), between the loop and the city-side road.
- SW ramp (southbound entrance), edge at o -9.5: 6.5 (s 1125), 5.9 (1110), 5.1 (1090), 4.4 (1070), 3.8 (1050), 3.4
  (1030), 3.1 (1010). Line (2885,3372) (2908,3455) (2920,3490).
- NW ramp (southbound exit), edge at o -11 to -11.5: 6.3 (s 1185), 5.8 (1200), 4.9 (1220), 4.2 (1240), 3.7 (1260), 3.3
  (1280), 3.2 (1300). Line (2830,3270) to (2868,3340).
- SE ramp (northbound exit), o 13.5 to 23: 6.4 (s 1125), 5.8 (1110), 4.9 (1090), 4.1 (1070), 3.2 (1050), ends about 1045.
  Line (2965,3500) (2950,3460) (2925,3390) (2912,3372).
- NE ramp (northbound entrance), o 11.5 to 19.5: 6.3 (s 1185), 5.5 (1200), 4.5 (1220), 3.5 (1240), 2.6 (1260), ends about
  1275. Line (2895,3332) to about z 3250.
- Houston Street eastbound: 2.2 at x 2690, 2.7 (2728), 3.3 (2767), 3.7 (2786), 4.2 (2806), 4.7 (2825), 5.3 (2844), 6.0
  (2864), 6.4 (2874). Mangin Street: 5.4 at z 3374, 5.0 (3394), 4.2 (3414), 3.2 (3434), 2.4 (3453), 1.8 (3473).

Design: the platform's surface at y 5.1 in the game, slab .9 m thick. Houston rises from x 2783 (y 0) to 5.1 at x 2868;
Mangin Street falls from about 3.75 to 0 at z 3465 to 3475; the ramps reach 0 at s 1040 (SW), 1285 (NW), 1045 (SE), 1275
(NE). Only the street space is lifted (roads, sidewalks, medians, the green triangle); the lots beside it stay at 0 behind
tan concrete retaining walls with a dark red pipe rail. Only the slab between the abutments is a real second level (boxes
with `deck: true`, a mesh from the landmark kit).

- New module `js/city/lift.js` (`RP.Lift`) with a triangulated height surface made by a tool, 2 to 3 cm exact.
  `js/city/cuts.js` is the model for the grid and for clipping triangles, `js/city/parks/hills.js` for raising things.
- Hooks: ground triangles of the four tiles (10 and 11, 12 and 13) on `tile`, after the cuts; marks the same way, their
  height in the unused second value of `aL` (shader line in `js/city/ground.js`, about 186); a wrapper round `C.floor`;
  `trees.js` 223 to 227, `medians.js`, `gps.js` 133 (constants instead of `C.floor`); `props.js` before
  `P.put('prop ...')` and `t.stLamps`; parked cars in `js/parked.js` `tileIn` (`y: A[i * 6 + 1]`); inner points every 4 m
  and heights `e.Y` on the lifted edges.
- Take care: an edge with `e.Y` counts as a deck elsewhere: `props.js` 90 (`lane()` skips it above 2.5 m), `traffic.js` 65
  (no parking), `police.js` 191, 237, 305.
- Road graph: the drive's nodes 6641, 6642, 5438, 6636 become plain ones without signals; 9459 follows the south arc to
  6643; 9460 and 9468 go (ok -1); 9463, 9448, 5144 follow the north arc from 5869 to 6637 without the drive's nodes; 6635
  keeps its signal; open 6487. New nodes and edges only through `fdrramps.py`. Then empty `OPEN` in `drive.py`.

After any change to the drive run the whole chain, in this order, from the game's folder:
`python3 -B tools/city/fdr.py && node tools/city/climb.js write && python3 -B tools/city/fdrramps.py && python3 -B tools/city/drive.py lanes`.
Then check that edges 8709 and 8733 are still shut, that decks 2 and 10 keep their gaps, 9755 and 2655 their `beside`.
Tests: `node tests/traffic-check.js 2880,3360`, cars-lanes, fdr-check, joints, and pictures from the drive and the street.

## Decided, not yet passed on

- 220 and 381 Park Avenue South and 81 Irving Place: **leave both sides as they are for now.** Chelsea's pieces there are only
  fronts laid over East Side's buildings (`js/city/landmarks/eastsidelofts.js`), and East Side saw them look right together. Its
  three lines may go only once Chelsea draws the whole houses; before that nothing would stand behind the fronts.
- Cars: the two places where cars drove through the drive's walls are mended (f769da1c2); the check counts none.
- Rooms: blue sky shows above the brick wall in the Monarch's backstage passage.
- Rooms, asked by Sound: The Cellar has no applause between songs, because only `cellar.js` knows when a song ends. One line in its
  `next()`, when a song has just ended: `RP.emit('applause', { pos: <middle of the guests>, people: folk.length, room: 'cellar' })`.
  The sound is ready on Sound's branch. A new room that really lies upstairs must be added to `UPSTAIRS` in `js/citysound.js`.

## Left, most important first

1. Merge the part branches, then test (see below). Yards says 18b1f42a6 is ready.
2. Houston Street's overpass (above).
3. Photo check of fronts by address: `tools/photos/byaddress.py` puts 1,866 buildings beside a street photograph. Take in the
   parts' corrections, then `tools/city/fixes.py`, `node tools/city/over.js`, `tools/landmarks/near.js`,
   `tools/city/seenbin.py`, and raise `LOOKS` in `js/city/city.js`. What was judged
   so far is in `tools/photos/checked.txt` on the branches of East Side (271 houses), Villages (144) and Midtown East (127).
4. Speed. Over budget on Medium (900,000 triangles, 300 calls): Times Square, Mulberry and Orchard Street at 20:00, Union Square,
   Tenth Avenue's seats, Washington Square, City Hall Park, Grand Central. On Low: about (1330,4600), Orchard, Mott at Canal.
   Ideas: skip empty roof meshes, one mesh for all near walls and one for all near roofs (about 46 calls), leave out bridges that
   houses hide, make `js/city/beyond.js` lighter, find Union Square's 167,000 triangles without a name.
5. The drive, stage C: footbridges at East 10th, East 6th, Delancey, Corlears Hook, East 51st and 53rd; the East 48th Street
   ramp; sign gantries; concrete road East 25th to 27th; a city-side wall East 51st to 53rd (`('un', 'con', 1, '858:-11 895:-11
   918:-11 965:-11')` in `LINES`). Stage D: the meadow East 38th to 41st, now bare concrete.
6. The raised drive: the Brooklyn Bridge interchange (lines and heights in `tools/lead/ramps/`), the East 34th Street entrance.
   Its deck stays dry in rain, is too pale by day and glows at night.
7. Williamsburg Bridge has no lamps from metre 758 to 1684. The Queensboro's upper road has no ramp from the street. The Beekman
   (5 Beekman Street) is missing.
8. Compare with Agent 00X and WWII: Frontline; what is worth carrying over is in `credits/action.md`.
9. Before `main`: Spanish, desktop and phone, credits, renew the pull request's text, delete `old/`, `tools/letters.txt` and
   `tools/lead/`, run `/code-review` (the game has saved progress).

## Reported in the last minutes, not followed up

- Lower East Side: about 75 landmark style names (`S('name', ...)`) are used in two files, and the later one silently wins, so
  some houses may have wrong colours (stP, elG, chP, sgP, weP, fmW, brown, neonR ...). A rule in `tests/list-check.js` would find
  them all.
- Lower East Side: on its branch the test "shells within budget" fails (limit 560,000 triangles). Landmarks pushed a cure
  (704c4b3b0, 555,938): merge that one first, then test again.
- `tools/landmarks/lowereastwhere.py` (Lower East Side's branch) lists street photos by the place they were taken from; useful for
  houses `byaddress.py` has no photograph of.
- People: at night in Times Square white crossings and pale shop fronts still burn out to white beside headlights and shop windows
  (`js/night.js` adds the moving lights without a limit).
- Villages: painted red walls are redder now in the shared `V.WALLS`, so the Lower East Side's houses that use that kit change too:
  look at them once. About 20 houses it saw but did not mend are listed in `tools/landmarks/villages/README.md` on its branch.
- Midtown East and East Side: `byaddress.py` writes "city" under many houses that a landmark draws, and an entry in
  `tools/city/fixes/` does nothing for such a house (269 of East Side's 271). Check who draws a house before correcting it, and
  whether corrections already put there took effect.
- Midtown East: the walk over the Brooklyn Bridge in `landmarks-check` fails now and then by chance: run it again first.
- East Side: 425 Fifth, 10 East 40th and 275 Madison are still wrong; they are in Midtown East's files (`mideast-towers`).
- Story: City Patrol can't arrest a player in the garbage truck (`arrest()` in `js/police.js` measures from the vehicle's middle).
- Streets: its branch mends open water along Fulton Street beside the Memorial, which the lead branch still has. It already raises
  `roads.js` to 34, `WORK` to 22, `paint.json` to 35 and `paving.png` to 6.
- Yards: the new ball field at East 15th Street has no floodlights, and its clay is buff where the real one is orange.

## Not tested on this state

Tested on f769da1c2: smoke, cars-lanes, streets, shops, list-check, cars-rows, traffic at two places. On f090f9660, one commit
earlier: landmarks-check, -each, -twice, timessquare, rooms-museum, fdr-check, villages-solid. Not run on either: parks-check,
cars-posts along the whole drive (one known .31 m brush at (-1394.3,-2028.4)), ramps-check. Never measured on a real graphics
card. Most new things have not been looked at at night, in rain, or on Low. Nobody has listened to the sound.

## For an owner to decide

- The game holds art from before the rule "everything from scratch in code": 77 people models with their clothes and motion,
  about 79 surface pictures, 366 pictures for rooms, 79 recorded sounds, 92 files of synthetic voices (sources in `credits/`).
  Some park outlines and road lines were read off the State's public air photos. It should be settled before this goes to `main`.
- Merging pull request 980 into `main`: not approved, not done.

## Things to know

- Raise a version once per push when its file changed: `VERSION`, `WORK`, `LOOKS` in `js/city/city.js`; `VERSION` in `far.js`,
  `roads.js`, `parks.js`, `shopfront.js`, `js/rooms.js`; `paint.json?v=` in `paint.js`.
- `roads.json` and `paint.json` are never merged by git: `tools/lead/merge/roadsmerge.py`, then `paintrows.py`. After each merge:
  `node tests/list-check.js`, `node tests/cars-rows.js`, and `README.md` in the root must be about 32 KB.
- `tools/lead/` holds the lead's small tools as they were (`merge/`, `houston/`, `drive/`, `ramps/`, `ground/`, `brick/`, `look/`).
  They expect `S` to be a scratch folder and a Python with numpy, scipy, shapely, pyproj, laspy, rasterio and Pillow.
- Not in the repo, made again by the tools: scan tiles and air pictures (fetched), street photographs (never commit them), and the
  three pickles `seenbin.py` needs (`tools/looks/looks.py`). `tools/city/look.py` shows corrections without them; never commit
  its result.
- Google's maps, Street View and 3D buildings must not be copied. City records, the public laser scan and freely licensed
  photographs were used, for looking and measuring only.
- The bridges stay shut in the middle of the East River. Below 59th Street comes first, above Central Park needs less detail.
