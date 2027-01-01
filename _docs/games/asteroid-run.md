# Asteroid Run

`e63334287a3deaa3/asteroid-run/` · [All notes](../../README.md)

Asteroid Run (Back Room), a fast single-player runner through tunnels of tiles floating in space (Three.js, no
Firebase except stats.js). It is still one strong colour per zone, set in `THEMES` (special tiles have their own
colours in `TCOL`), but everything in it is a solid shape since December 2026, drawn by three files beside the page.
`tiles.js`: bevelled slabs with rock underneath and a face for each zone (panels, rollers, frost, rubble, circuits
and so on, in one canvas picture), cracked tiles in five pieces that drop one by one, ice with cracks inside it,
belts and speed strips that move, ramps, goo with bubbles, lamps and Spool's woven bridges. `runners.js`: the eight
runners as models with moving arms and legs, each carrying the last spark on its back (a lantern, a crack, a
firefly's tail, an engine), and their pictures for the menu. `space.js`: turning crystals, the finish gate, stars, a
cloud and a planet for each zone, and drifting rocks. Holes show space behind. The tiles are lit in their own
shader, in the tile's own frame and never from a direction in the world, so a wall looks exactly the same once it
turns into the floor: keep it that way. You run forward on your own and only sidestep and jump; running off the side
of the floor takes you up the wall and gravity turns with you, so the wall becomes the floor (the main trick: a wall
is often the way round a hole). A soft dark spot under the runner shows where it will land (none over a hole).
Everything that isn't drawing is the `AR` module between `// ==CORE==` and `// ==/CORE==`, with no DOM or Three.js
in it, so a test can run it on its own: the runners (`CHARS`), tile types (`T`), the levels (`LEVELS`), the zones
and side tunnels (`ZONES`, `SIDES`, which also build the map `MAP` and `PRED`), the endless tunnel (`buildEndless`,
`extendEndless`, `ENDZ`), the fixed 1/120 s physics step (`step`), the camera (`camStep`) and the checking bot
(`plan`, `runBot`).

**Jumping**: by default a tap is a small hop (about 1 m high, 4 rows long) and holding jump makes it bigger,
smoothly, up to the runner's full jump once held for about a quarter of a second; letting go early only makes
gravity firmer, so nothing drops suddenly. `jumpArc` works out the take-off speed and the two gravities from the
running speed so the full jump is always exactly `jl` long and `jh` high (10.5 m, 7 tiles, and 2.5 m for most
runners; Moppet 12.5 m and 3.3 m) and a tap is `TAP` (0.4) of the height. The Settings option Jump: Always full
(`asteroid-run:set` `fixed`) makes every jump the full one, whatever the hold. A jump still works for `COYOTE` s
after running off an edge, a press up to `JBUF` s before landing jumps on landing, landing just short of a tile
still steps you up onto it, and in a narrow tunnel the far wall is a ceiling you bump into (`headroom`). Speed rises
by a tenth from the start to the end of each level (`speedAt`); Endless goes from 1x to 1.5x over its first 2 km
(`endlessSpeed`).

**Runners** (each with one fixed full jump; `free`: how it unlocks for nothing, `cost`: crystals to unlock it
straight away): Pip (all-rounder, free), Brick (heavy: cracked tiles never give way; 6 levels), Vex (fastest,
slippery; clear the Frostbelt side tunnel), Moppet (biggest jump; 18 levels), Twitch (quickest sidestep and a double
jump; clear Comet Tail), Wisp (hold jump on the way down to float for up to `GLIDE_T` s; clear Deep Hush), Clink
(crystal magnet; 30 levels) and Spool (the Ability key or button lays a glowing bridge over the holes ahead for
`BRIDGE_T` s, recharging in `BRIDGE_CD` s; 42 levels).

**Tiles** (`T`): normal, cracked (they hold while you keep running but give way 0.3 s after you step on, almost at
once if you land on one, and visibly fall away), ice, conveyors left/right/forward/back, ramps (a launch 1.6 times
as long and 1.3 times as high, always the full jump; a lime wedge with arrows running up it), sticky goo, speed
strips (1.3 times the speed for 1.5 s, and the view widens), glow tiles (always lit) and Spool's bridges (`W.br`,
never in the rows). Dark rows (`W.dk`, from `D1`/`D0` in a level) are drawn almost black except from just behind the
runner to `LIT` (14) rows ahead, so the next tiles are always visible.

**Levels**: 57 (indexes never change, since saved progress is keyed by them; the first 32 are the original levels,
lengthened, and 32 on were added later), each 20 to 40 s with any runner, built from a line of pieces (the comment
above `LEVELS` lists them) and a fixed seed, so every player gets the same level. Shapes (`SHAPES`): square,
six-sided, eight-sided, narrow square, wide eight-sided, a thin six-sided pipe, three-sided and five-sided. They're
grouped into ten zones on the main path, each teaching one idea (holes, walls, crumbling tiles, a mixed Junction,
narrow tunnels, conveyors, speed strips, ramps, the dark, and the Core finale), with a fork in most zones (either
level opens what's next) and three harder side tunnels (Frostbelt: ice, Comet Tail, Deep Hush), each of which frees
a runner. The map is a big scrolling picture (drawn top to bottom on a tall phone, where each
zone's name is centred on the path just before its first level, so names never sit on each other or on a level); levels are named by zone and
place (`2-3`) or side tunnel letter (`F2`). The first time a zone is played, Dispatch (the radio voice of the little
story: the quake put the asteroid's lights out and you carry the last spark home) says a line or two (`say`), and
the map can show it again. Falling 2.2 m below the wall (`DEATH_H`) is a fall into space: the camera coasts on over
the hole and looks down at the runner tumbling away for a moment, then you're straight back at the start (tries are
counted, no limit).

**Endless** is seeded per run (the Daily run uses a seed from the date, so everyone gets the same tunnel all day)
and changes zone every `ENDZ_LEN` (360) m, with the zone's colour and hazards (`ENDZ`: holes, crumbling, conveyors,
speed strips and ramps, ice, the dark, everything); crystals come in short lines, and picking them up quickly builds
a streak (every fifth in a streak gives one more crystal). After a fall the score shows at once; Space, Enter, R or
a tap outside the card runs again, and once a run you can spend 15 crystals to carry on from the next solid ring
(`respawn`).

**Crystals**: each level's three once each, plus everything from Endless; spent on runners and on cosmetic trails
(`TRAILS`). After changing a level or the physics, run the bot (`AR.runBot(AR.buildLevel(i), AR.CHARS[k])` in Node,
or `__ar.autopilot(true)` with `__ar.advance(seconds)` in an automated browser, where `window.__ar` exists): every
level should be cleared by every runner, and pieces like a face piece need room before them (see the comment above
`LEVELS`). Drawing: tiles near you (20 rows; 9 on Fast) are full shapes and the rest are plain slabs, one
`InstancedMesh` for each kind (`TILES.begin/put/end`), rebuilt only when you move onto a new row; the sky and planet
are drawn last, behind everything. A frame is about 15 to 18 draw calls and 55,000 to 90,000 triangles. The runner
is drawn in a second pass after everything else (`renderer.clearDepth()` while it is on or above the floor), so it
never sinks into a wall at a corner; its arms and legs are eight bones worked out in the shader. Graphics: Fast
takes away the shine, most of the drifting rocks and the nearby shapes past 9 rows. The shapes come from
`../chromaflage/shapes.js`. On computers a demo runner (the bot) runs the endless tunnel behind the menu; on touch
screens the menu shows a still tunnel. The HUD is three small pills (pause, progress or distance, crystals), a
bridge meter for Spool, and short pop-ups for streaks and close calls (jumping off the very end of a tile, landing
on its edge). Saved in the browser only: `asteroid-run:save` (`{v: 2, lv: {<level index>: {c: crystal bits, t: best
time, n: clears}}, bank: crystals kept from Endless, ch: runner, best: Endless metres, runs, own: runners unlocked
with crystals, spent: crystals spent, trail, trails, bestBy: {runner: Endless metres}, daily: {day, best}, seen:
{zone: 1}}`; a v1 save keeps its levels and crystals, every runner the old rules had unlocked, and its Endless best
for the runner it had picked), `asteroid-run:set` (sound, graphics, touch layout, `fixed`) and keys under
`keybinds:asteroid-run`. Stats hooks: `max('levels', levels cleared)`,
`max('crystals', crystals collected in total)`, `max('distance', metres)` and `max('dist-<runner>', metres)` at the
end of an Endless run, `add('runs', 1)` for each level cleared and each Endless run. Touch: arrow buttons bottom
left and a jump button bottom right (hold it for a bigger jump), Spool's bridge button above it, or (Settings,
Touch: Screen halves) hold either half of the screen to sidestep. The two arrows are one pad: a thumb
can slide from one to the other, and one that lands a little beside them counts. Controllers go through
[controls.js](../site/controls.md) (`PAD`): stick or D-pad to sidestep, A or a trigger to jump, X for the bridge, Y to
restart. Leaving the page pauses; leaving while the runner is falling pauses the next try (`G.wantPause`). Its test is
`_tests/controls/asteroid-run.mjs`.

**Wardrobe** (hidden: captains only for now): aliens to run as, run trails and tunnel colours, all drawn in code by
`wardrobe.js` beside the page, which the page fetches (with `../cosmetics.js`, for the names:
`GAMES['asteroid-run']`, slots `alien`, `trail` and `tunnel`) only when `wardrobeOn()` is true: `ASTEROID_PUBLIC`
(the one line that opens it to everyone; `false` now), a captain (`../captains.js`), or `?wardrobe=1` on localhost
or in an automated browser (remembered for the tab; `?wardrobe=0` forgets it). For everyone else nothing more is
fetched or shown and the game draws the runner's own model. A captain gets a Wardrobe button in the menu (above
Settings and help) and every item free to wear. The 39 aliens (20 of them added in November 2026: alien athletes
with shirt numbers on the back, two robot aliens, space pirates with eye patches, and aliens in suits, a fedora, a
fur hat and a tuxedo, all on one shared round-headed body, `kid()` in `wardrobe.js`) are still flat pictures: each
is drawn from behind in three frames for the game, and from the front for the Wardrobe; an alien only replaces the
runner's picture, on the same plane at the runner's own size, and the physics never looks at the picture, so the hit
area, speed, jump and ability stay the runner's. The 10 run trails are small flat shapes (stars, drips, bubbles,
hearts, confetti, pixels, snowflakes, petals, sparks, rings) in their own `Points` object (one draw call, only while
any are alive; the shader cuts the shapes out), dropped only while the runner is moving and always slower than it,
so they never go ahead of it; worn, one replaces the crystal trail. The 10 tunnel colours change the plain tiles
only (special tiles, holes, the dark and the sky stay as they are), and `wardrobe.js` checks each colour zone by
zone before using it: a hole must stand out at least as much as in the worst default zone (contrast 4.31 against the
zone's sky), and every special tile that zone uses must be at least 0.15 away from it in OKLab (the default zone
colours go down to 0.099, The Core against goo); a colour that fails gives way to the next in the tunnel's list, and
a zone with none left keeps its own colour (Candy Checker in Drift Docks). `__ar.WR.audit(n)` gives a tunnel's worst
case. Worn items are saved as `asteroid-run:look` (`{a, t, u}`, item numbers from `cosmetics.js`, 0 for none); the
game has no online players, so nothing is sent anywhere.

**Spanish:** it loads `../lang.js` and its own words in `asteroid-run/es.js` (level, zone and runner names stay
English; Dispatch's lines, menus, the map and the Wardrobe are translated); text in the SVG map and canvases goes
through `TX()` (not `T`, which is the tile list here), the runner panel and map are rebuilt on a language change,
and there is an EN | ES switch next to Controls. Wardrobe item names come from `../cosmetics.js` and stay English.

**Trails are slow to earn on purpose** (owner decision, January 2027: playing shouldn't buy looks quickly): 500, 1,500,
3,500 and 9,000 crystals, against about 10 to 12 a minute in Endless. Runners are how you get on in the game, so they keep
their low prices. Crystals spent are stored (`spent`), never worked out from prices, so a price change costs nobody anything.

**The crystal shop is open** since January 1, 2027 (`SHOP_OPEN = true` next to `wallet`): runners and trails can be
bought with crystals from play. Set to `false`, neither can be bought (no "Unlock now" button), runners still unlock
free by playing, what a save owns stays owned, crystals still add up, the 15-crystal carry-on inside a run is
unchanged, and `shopShown()` hides what the shop will sell from everyone but the
owners (`captains.js`): trails a save doesn't own, the Trail heading when none is owned, and the help line about buying.

**Reduced motion (December 2026):** when the device asks for less movement (`prefers-reduced-motion`), the camera doesn't shake, the full-screen flash is off and speed strips don't widen the view (`CALM` in `index.html`; drawing only, read once when the page opens). Everyone else sees the game exactly as before.
