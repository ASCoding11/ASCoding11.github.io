# SoHo's iron fronts, and where the Villages' landmarks stand

- `iron.py` joins the designation report's text (LP-0768) and the commission's open data to our tiles: `iron.json` (kept out of the repo).
- `build.py iron.json` writes `js/city/landmarks/villagedata.js`: `V.IRON`, the groups of iron fronts, and `V.MID`, the exact middle of every building named in a `V.cut(x, z)` of `js/city/landmarks/villages*.js`.

**Run `build.py` again after adding a `V.cut(...)` and every time the city's tiles are made anew**: a landmark leaves out the plain building by its middle, and that middle moves with the tiles. Without it a plain building stands inside ours.
