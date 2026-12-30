# The adverts of Times Square

`node tools/screens/make.js PICS` draws every advert, wordmark and lit sign and packs them on the sheets `assets/screens/0.webp ...` (2048 x 2048), and
writes `js/city/screens-map.js`, which says where each one lies. Needs the web server at the repo's root and a network (Google Fonts).

Signs that no longer fit on the numbered sheets go on `assets/screens/more.webp`, a strip of at most 384 rows, which screens.js puts under the running words. If they need more than that, they get a numbered sheet of their own.

- `ads.json`: the adverts. `ads`: with a picture, `text`: words only; `c`: colours of the ground, the name, the line under it; `at`: which part of the
  photograph, `reel`: more pictures it cuts to. `signs`: single words on their ground, wide and upright.
- `screens.html`: the drawing itself. A picture not in `DRAW` there is a photograph, `PICS/<id>.jpg` (where they come from: `credits/timessquare.md`).

What is on which screen, and what a new screen needs: the head of `js/city/screens.js`. The headlines that run round the buildings are there too (NEWS),
their Spanish in `js/es/timessquare.js`.

`assets/screens/small.webp` holds all the sheets at a quarter of their size (made by `small.js`, which make.js runs at its end). It loads before the title, so no board is ever grey; the real sheets take its place as they arrive. Raise `?v=` in screens.js when any sheet changes.
