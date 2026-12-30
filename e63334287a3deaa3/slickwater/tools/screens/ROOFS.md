# The adverts on the roofs

`node tools/screens/roofs.js` draws `roofs.html` (twelve painted posters of our own firms, 1024 x 340 each) and saves `assets/screens/roof.webp` (2048 x 2048, about 225 kB). Needs the network for the fonts.
`js/roofads.js` hands them out: `RP.RoofAds.material()` (one for all boards), `RP.RoofAds.uv(i)` and `RP.RoofAds.board(i, width)`. Raise `?v=` there when the sheet changes. Test: `tests/screens/roofads.js`.
