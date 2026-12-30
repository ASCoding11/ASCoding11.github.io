# Long Hunt

`e63334287a3deaa3/longhunt/` · [All notes](../../README.md)

Long Hunt (Back Room, Shooters section), a single-player long-range hunting game (three.js r187 with its r128 layer,
`../autores.js`, `../modelkit.js`, `../scenery.js`, Web Audio, no Firebase except stats.js). The places, names,
animals' looks, sounds and words are ours.

**How it plays:** the player sits in a hide on a hill, looks about, aims through the scope and fires; nobody walks.
A bullet flies in steps of 1/240 s with gravity and wind (`stepBullet`, `WINDK` metres a second of drift for each
m/s of wind), the rifle is right at `ZERO` = 100 m, and the scope's marks (`drawScope`) are worked out from the same
numbers, so they stay true for every barrel. Sway is two slow waves, cut to a tenth while the breath is held.

**Files:** `js/hunts.js` is plain data (species, the 20 hunts and their goals and stars, Open Season, parts and
prices: change the balance there); `js/world.js` builds a place from a seed (`W.build(hunt, quality)`: height map,
grass, trees, water, sky, weather, the hide, and `W.spots`, the open places an animal can stand and be seen from the
hide); `js/animals.js` makes the 27 animals and 3 birds as skinned models with their poses and hit shapes (heart,
head, neck, body); `js/wild.js` is how they behave (herds graze, walk, look up, flee and stop; wolves go for the
flock, buffalo and bears for the hide); `js/rifle.js` the rifle in your hands with whatever you've fitted;
`js/audio.js` every sound; `js/game.js` the shot, the goals, the stars and money, the bullet camera, input and all
the screens; `es.js` its Spanish.

**Ways round the water** (`survey`, `wayTo`, `round` in `js/wild.js`): once a hunt, in places with a lake or pools, the
land is split into 12 m squares, wet or dry. A frightened land animal picks somewhere it can run to dry, and when water is in
the way it follows a route round it that is worked out once for each destination. Moose and alligators still use the water, and
places without water run exactly as before. An animal that hasn't moved keeps last step's ground height and slope, which
more than pays for the routes.

**Goals** (`goal.type`): `take` n of some kinds, `only` one animal (anything else ends the hunt), `list` several
kinds, `guard` a flock, `rush` (stop them passing the hide), `birds` and `stream` (waves crossing), `open`. Star 1
is finishing; stars 2 and 3 are `s2` and `s3`. Places open at `LH.NEED` stars. A big animal goes down at once from a
heart, lung or head hit and otherwise runs wounded until a second hit; hitting a protected one ends the hunt.

**What keeps it cheap:** trees past `near` metres are pictures of the same trees, tree and hill shade is painted
into one picture over the ground, only animals (and the hide) use the shadow map, whose light follows what you're
looking at, grass is one mesh fanned out from the view and re-aimed for the scope, animals out of view aren't posed,
and with the scope up only its circle is drawn (`setScissor`). About 100 to 140 draw calls and 185,000 to 340,000
triangles from the hide, 30 to 45 and 85,000 to 160,000 through the scope. The ground is the dearest thing to draw,
so its rock texture is read only where there is rock (about a twentieth of the land), and Low reads the ground's
texture fewer times and without sharpening at an angle. Settings has Auto,
Low, Medium and High (`GFX`); Auto starts on Medium for touch screens and computers with four cores or fewer and on
High otherwise, and goes a level lower for the next hunt (`set.slow`) if a hunt ends with `autores.js` already near
half resolution. The loop compares only `requestAnimationFrame` times and never steps backwards: one negative step
breaks the animals' walk for good. A slow frame is stepped in parts of 0.05 s at most (up to 0.15 s in all), so the
hunt runs at the same speed on every screen.

**Starting quickly (December 2026):** nobody waits for a land they aren't looking at. `make` in `js/world.js` is a
generator that builds a whole land in some 400 small steps without touching the one on the screen: `W.ahead(hunt,
quality)` says which land comes next, `W.work(ms)` does a bit of it (true once it's whole), and `W.build` finishes it
and swaps it in, or keeps the land that's up when it is the same one. So the title's words come at once and its valley
fades in behind them (`scenery`, `backdropWork`), a hunt's land is made while you read its page (`hunts`, `brief` and
the results page call `W.ahead`), and Start only does what's left, 50 ms at a time so the loading screen keeps moving
(`load`). A new step in `make` must not use `Math.random` where a hunt could notice, and must keep anything it makes in
`dead` or the group so it's freed. The map (`W.topo`) is painted in rows the same way, and the echo in `js/audio.js` is
made just after the first sound. Behind a page of paper and while paused nothing moves and nothing is drawn (`still`;
call `redraw()` after changing something that shows there), animal pictures are drawn on the game's own canvas with a
still copy of the scene over it (`cover`), and `autores.js` is held meanwhile. With `window.__lhStop` set, a hunt still
starts in one go.

**Saved in this browser** (and with a Google account through account-nudge.js): `longhunt:v1` = `{ v: 1, cash,
stars: { a1: [1, 0, 1] }, kit: { barrel: 0-3, … }, took: { species: n }, far: { species: metres }, open: { place:
best }, told: { tip: 1 }, set: { … } }`. `mend` in `game.js` puts a part of a damaged save back to a new player's and keeps
the rest; it knows only numbers, stars and `set.gfx`, so any other kind of field needs a line there.

**Stats** (stats.js): `add('taken')`, `max('far')` for a heart, head or bird shot, `max('open')`, `max('stars')`,
`add('hunts')`. **Controls:** mouse look with pointer lock, right click or F scope, left click or Space fire, Shift
breath, wheel or X and Z zoom, E whistle (animals stop and look), R reload, T heat view (night hunts), P or Esc
pause; touch buttons (`#touch`) on touch screens, laid out for both ways of holding a phone. Controllers go through
[controls.js](../site/controls.md) (`PAD`): right stick looks, LT holds the scope up (whatever the Scope setting says),
B puts it up or down, the left stick or the d-pad zooms, RT fires, LB or LS holds the breath, X reloads, A whistles, Y
is the heat view. A reload lowers the scope, and it comes back only if LT is still held or B had put it up
(`aim.wasOn`). The first hints have their own words for a controller (`PADTIPS`). A test hook
(`window.__lh`) exists only when `navigator.webdriver` is set; `window.__lhStop` stops its loop so a script can call
`step()` and `draw()` itself.

**Looks:** `locker.js` (an IIFE that hangs on `LH.look`) draws every item in `../shop/catalog/longhunt.js` (14 rifle
finishes, 8 scopes, 8 pairs of gloves, 10 blankets, 8 charms, 8 bullet trails and 8 puffs) and opens the game's
Locker (the Locker button in the title menu, from `../lockerkit.js`; captains only while payments are off). The page
asks it six things, all named in the note at the top of `js/game.js`: `hide` when a hide is built (it lays its own
blanket where the game's was), `title` when the title menu is drawn (it puts its button back), `fly` while the
bullet camera follows a bullet, `fall` when an animal goes down (its puff is added to the game's dust), `step` once
a frame and `clear` as a hunt begins. The rifle's part is `R.wear` in `js/rifle.js`: colours in place of `TONES`, a
front lens, and `after(parts)`, which gives the stock, scope and sleeves pictures of their own (painted in
millimetres by `picture()`, mirrored left and right) and hangs the charm; with it null the rifle is built exactly as
before. The animals on a finish or a blanket are this game's own models seen from the side (`cutout`).

**Nothing it draws changes a shot:** the scope's inside and its marks never change, the trail is drawn only in the
bullet camera, and nothing in it calls `Math.random`, so the same seed is the same hunt. Workshop parts still change
the rifle's shape; a finish only covers its wood.

**Recoil spring:** `stepAim()` moves it in steps of a 40th of a second or less. In one long step (a phone under about 21
frames a second) it swung wider and wider and the scope ended up in the sky. Held sideways, the result's buttons (`.res
.go`) stick to the bottom of the screen.
