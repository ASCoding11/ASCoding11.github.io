# How the advertisements of Times Square are made

`assets/landmarks/ads.webp` is one sheet of 2048 x 2048: 12 wide pictures, 4 big, 8 tall, 8 theatre signs (the grid is at the top of `ads.html`).

1. Fetch the 1k glTF of each scan named in `shots.json` from Poly Haven (`https://api.polyhaven.com/files/<id>`) into `<scans>/<id>/m.gltf` with its files beside it. Look at each for brand names before using it.
2. Web server on the repo's root: `python3 -m http.server 8971`.
3. `node studio.js <scans> <cut>`: product pictures cut out on nothing. The can, phone, scent bottle and pigeon are built in `studio.html`.
4. `OUT=<cut>/ node ../../tests/play.js figures.js`: the silhouettes.
5. `node ads.js <cut> ads.png`, then save it as WebP (quality 86).

`fronts.py` finds the building fronts round the square for `js/city/screens.js`; `theatres.py` the small ones on the side streets.
