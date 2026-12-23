---
name: city-streaming
description: Add or change the city in Grand Burglary (e63334287a3deaa3/slickwater/): buildings, landmarks, shop fronts, streets, the map's edges, the 256 m tiles and how they stream in. Also for building a map of a real city from public records for another three.js game (see REAL-CITY.md). Use when a building is wrong or missing, a district should look more like itself, tiles pop, memory climbs or draw calls rise.
---

# The city and how it streams

Read `open-world-game` first, then `MANHATTAN.md` and section 3 of `DESIGN.md` in the game's folder. `REAL-CITY.md`, next to this
file, is how the map was made and how to make another one.

## What there is

- 1,100 tiles of 256 m (`assets/city/t/<tx>_<tz>.bin`, format in `tools/city/README.md`): walls, roofs, ground, street things. A
  worker unpacks them, nearest first, two or three at a time. `far.bin` draws every building beyond them, with the same materials.
- Every ordinary wall is one flat rectangle; `js/city/facade.js` works out bays, windows, rooms behind the glass, cornices and
  shop fronts per pixel. A building is a form (44) in a material (85), both picked from the City's records.
- Hand-made buildings (`js/city/landmarks/`) have a shell that is always there (all of them one draw call) and a detail built when
  you come near, a piece a frame. `cut` leaves out the ordinary building in their place.
- Collision comes from the same data, never from what is drawn: `js/city/collide.js`, and `walls.js` for hand-made ones.

## To change something

- **A single building has the wrong material, colour, floors or windows, or a tower is missing:** one line in
  `tools/city/fixes/<part>.json`, then `tools/city/fixes.py`. The tiles are never exported again as a whole: 40 MB in the repo for ever.
- **A building should be itself:** a landmark (`L.add(id, { cut, shell, detail, … })`, the kit is described at the top of
  `landmarks.js`), or for one of a row of old houses a line in a list (`V.ROWS`, `V.BLOCKS`, `V.LOFTS`).
- **Real outlines and heights:** `python3 tools/landmarks/tile.py x z` and `tools/landmarks/sect.py`. Don't guess a footprint.
- **Lanes and paint:** `tools/streets/paint.py`, then always `tools/city/lanes.py`, or cars drive on the sidewalk.
- A file players may have kept gets a new `?v=`.

## Rules that are easy to break

- A thing seen from afar has to be one long piece: pieces under a pixel and a half are left out by themselves.
- Two buildings touch: where you cut one out, its neighbours have no side wall there. Bring yours.
- A tile brings its solids and takes them with it (`RP.City.on('near')`, `on('far')`). Same for whatever you add to it.
- The number of a landmark is one bit of a mask: ids are unique over all files.

## Check before finishing

`tests/bump-check.js` (walls, roofs, bridges, shots, sight), `landmarks-check`, `-twice` (nothing stands inside another), `-each`
(errors, triangles, slowest piece), `-solid`, `-local`, `streets-check`, `shops-check`, `roads-check`. `tests/register.js` counts how many of
the City's protected buildings stand as themselves. Then `tests/tour.js` for the views of your district, and add your own to
`tests/tour.json` (one line each). Compare with the real place from memory or a licensed picture: which building would somebody who
lives there miss first?
