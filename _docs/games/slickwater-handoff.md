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

## Houston Street over the FDR Drive

Built on 24 December 2026: `js/city/overpass.js` (`RP.Overpass`). The street space climbs to a platform 5.1 m up, with the
loop, its island and four slopes; the ground of the tiles, paint, trees, lamps, lanes and parked cars go up with it, and
the drive runs through underneath. The roads are laid by `tools/city/houston.py`, the drive's walls and paint by
`tools/city/drive.py lanes` (run it after). Test: `tests/overpass-check.js`. Simpler than life: no lines are painted on
the loop itself, and the park paths by the ramps end at the wall.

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
2. ~~Houston Street's overpass~~ (done).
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
