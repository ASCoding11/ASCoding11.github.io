# geo-data

`e63334287a3deaa3/geo-data/` · [All notes](../../README.md)

shared files for the four daily geography games (Hotspot, Outline, Unfurl, Overland). No libraries and nothing
loaded from other sites at run time. **`countries.js`** sets `window.GEO_DATA.list`, one row per guessable place
(231): `[id, name, aliases, continent, label lon, label lat, level, area km², neighbours]`. `id` is the ISO 3166
two-letter code in lower case (`xk` Kosovo, `gf` French Guiana); `aliases` are the other names people type,
separated by `|` (UK, USA, Holland, Ivory Coast, Czech Republic, Burma, DRC…); `level` 2 = an answer in every game
(164 sovereign states), 1 = an answer in Unfurl only (30 tiny or scattered island states and microstates, whose
shapes are too small to play with), 0 = guessable but never the answer (territories such as Greenland, Puerto Rico
and Hong Kong, and the disputed or partly recognised Kosovo, Taiwan, Palestine and Western Sahara); `neighbours` are
land borders.

**`shapes.js`** sets `window.GEO_SHAPES`: each place's outline as rings of longitude/latitude in 1/1000 degree,
delta-encoded like the Google polyline format (`Geo.rings(id)` decodes it); ids starting with `_` are only drawn
(Antarctica, the Siachen glacier, and France's and the Netherlands' Caribbean and Indian Ocean islands). Both files
were generated from Natural Earth 1:50m admin-0 countries v5.1.2 (public domain): borders were simplified as a
topology (so neighbours' borders stay identical; small countries keep relatively more detail), islands smaller than
60 km² or 0.04% of a country's land were dropped (the biggest piece of every place is always kept), Northern Cyprus
was merged into Cyprus and Somaliland into Somalia, France's overseas parts were split off (French Guiana became its
own place, so France doesn't border Brazil), and neighbours are countries sharing a border line in that data, plus
Zambia–Botswana (the short Kazungula border the 1:50m map misses). There's no Spain–Morocco border, because Ceuta
and Melilla are too small for the 1:50m map. Regenerating the data is a one-off Node script
(topojson-server/-simplify), not part of the site.

**`flags/`** holds the 194 answer flags as SVG, copied unchanged from flag-icons 7.6.0 (MIT; the licence is in
`flags/LICENSE`), 4:3 versions, 1.3 MB in all but each game loads only the one it needs. **`geo.js`** sets
`window.Geo`: name matching (`norm` ignores case, accents, punctuation, "the" and "St."/"Saint"; `find` matches a
name or alias exactly; `suggest` ranks names starting with the text, then words starting with it, then anywhere in
it), distances (`km` between label points, `bearing` the rhumb-line direction, `borderKm` between the nearest points
of two outlines, 0 for neighbours), the daily choices, the `daily:<slug>` record, the page shell (top bar, How to
play, Stats with countdown, share), the guess box (suggestion chips; Enter takes the highlighted one; on touch
screens an on-screen keyboard and `inputmode="none"`, with an "abc" key to switch to the phone's own keyboard) and
`Geo.Globe`, a canvas globe in orthographic projection (drag to turn, pinch, scroll or +/− to zoom, tap to pick a
country; parts of a country behind the globe are pushed to the rim).

**The phone's own keyboard** (the "abc" key, `sys` in the code): the page's letter keys go, except the way back ("⌨
Game keys"). `fitKeys` keeps the page inside `visualViewport`, because an iPhone slides and shrinks only what you
see, not the page: it sets `--vt`/`--vb` and puts `low` (upright, 420 px or less left) or `tiny` (sideways, 240 px or
less) on the body, and the CSS drops everything but the list, the suggestions and the guess box. The globe comes back when that
keyboard closes.

**`six.js`** is the six-guess game Outline and Unfurl share. **`geo.css`** is the shared look (Deepword's colours
and fonts). **Daily choices:** puzzle #1 is 2026-11-01 (local date). Hotspot and Outline walk through one shuffled
order of the 164 level-2 countries (a new shuffle each time round, Outline 59 places ahead, so they never match on a
day and nothing repeats within 164 days); Unfurl has its own order of the 194 flags and skips ahead if it would
match either. Overland walks through a shuffled list of all 2,920 pairs of level-2 countries joined by land with 3
to 6 countries in between on the shortest route, so a pair doesn't come back for eight years. Changing
`countries.js` (pools or neighbours) changes future daily puzzles, so do it rarely. Every game saves its progress
for the day in `<slug>:day` and whether How to play was seen in `<slug>:seen`. A test hook reads
`window.__GEO_TODAY` (YYYYMMDD) only when `navigator.webdriver` is set. A `Globe` can be given a `skin` (what paints
the sea, the unguessed countries, the lines and anything drawn over them; without one it draws as it always has) and
`resize(w, h, q)`, a size of its own for a picture off the page; only Hotspot's Locker uses either.
