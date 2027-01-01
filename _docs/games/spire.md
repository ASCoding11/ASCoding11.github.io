# Spire

**Leaving the app on a phone (December 2026):** in solo play, going out of the app opens the pause menu, so a call never costs
a game. Online play never pauses.

`e63334287a3deaa3/spire/` · [All notes](../../README.md)

Spire (Back Room), an obby-style parkour race up a tower stacked from random sections (Three.js, Firebase Realtime
Database rooms under `rooms/tw-…`, same project and rules as Rumble Karts; Quick match uses `rooms/tw-pub-1` to
`tw-pub-4`; invite links go through the home page as `#tw-<code>`; rooms hold up to 12).

**The look is blocky on purpose:** box people and plain, hard-edged blocks. Owner decision, December 2026: smooth
climbers and scenery were tried and taken out again, so don't refine the models. Everything that isn't drawing lives
between the `// ==CORE==` and `// ==/CORE==` markers in the page: movement (`PHYS`, `simStep`), parts (upright boxes
and cylinders, each optionally moving by `line`, `spin` or `orbit`, timed, crumbling, lethal, bouncy, a conveyor, a
climbable truss, `ice` (on the ground you speed up at `ICE_ACC` and slow at `ICE_DEC`, so you slide), a launch pad
(`boost`: landing or stepping on it sets your velocity to that vector, and the take-off speed that caps air control
is measured again from it) or a wind zone (`zone: 'wind'` with a `wind` vector, usually timed: while it's on it
carries you like a conveyor, in the air too)), the section library (`MODS`), towers (`buildTower`), the obby
(`buildObby`, `WORLDS`) and the checking bot; it has no DOM or Three.js in it, so a test can run it on its own.
Physics is a fixed 120 Hz step with the player as an upright cylinder; moving parts are placed by time alone, so
every player who shares the round clock sees the same tower. A jump reaches 3.37 (3.67 counting the pop onto a ledge
just above your feet) and you run at 7.5. In the air the stick only nudges you (`airControl`): measured against the
way you're flying, it speeds you up (`AIR_ACC`, but never past your take-off speed, or the walk speed if that was
slower), turns you (`AIR_TURN`) and slows you (`AIR_BRAKE`), so holding back stops a running jump instead of turning
you round, and holding sideways for a whole jump moves you about 2.3; from a standing jump the stick gets the full
`AIR_ACC`. Sections keep the step from one route part to the one after next above 3.67 (a big jump can't skip a
part), keep beams longer than a running jump, and make hazards too tall or too fast to simply hop. When changing a
section, also try running jumps (with the real `simStep`) from each part of its route to every later one, to make
sure none can be skipped. A section can offer a second way through: Fork in the Road has a slow lift and a gold
shortcut (a narrow beam through a laser, a truss and two pillars, with a SHORTCUT sign, from a part's `sign`); its
`build` takes a fourth argument `alt` that routes the bot through the shortcut, and
`verifyModule(id, d, mir, t0, seed, alt)` checks that way too. Each section in `MODS` is built in its own frame: it
starts on the 4 × 4 pad centred at (0, 0, 8) and must end with `B.exit(H)`, its exit pad at (0, H, -8), staying
inside radius 12.5 and above y = 0. Towers are versioned so everyone in a room builds the same one:
`towerPlan(seed, n, easy, v)` with `v` 1 is the original 19 sections in the original order (kept exactly, for a host
on an older copy of the page), and `v` 2 (`TOWER_V`) adds Gust Gaps, Ice Steps, Launch Pads and Fork in the Road
(marked `v: 2` in `MODS`) and climbs steadily: each slot takes the unused section whose difficulty is nearest a
target rising from 1.4 to 4 (with a little chance mixed in), and the tightness `d` rises from about 0.12 to 0.72.
Towers turn every other section 180° and may mirror any, and between sections there is a porch, a truss and a
landing 5.5 higher (`RISE`), more than a jump plus a body (5.37), so nothing you can stand on in one section lets
you reach the next one's low parts. Every section also lists a route for the bot (`B.j`, `B.w`, `B.jon`): before
each jump the bot simulates it with the real `simStep` and only jumps when it lands (in the air it asks for just the
speed that brings it down over the target, `aimAir`, as a player who commits to a jump would), and it waits or hops
past hazards, so a route that completes proves the section can be beaten with the real movement numbers. Each
landing between sections is also checkpoint `k` (`cp` on the part, its spot in `W.cps[k]`). Towers can have
checkpoints (on your own, the Checkpoints switch on the menu, saved as `spire:cpOn`, on by default; online, the
host's Checkpoints option, `cp` in the round): then reaching a landing saves your place (a mint landing, a fanfare
and a mint mark on the height bar), anything lethal or R puts you back on it, and dropping more than 4 below it
counts as a fall and does the same. Without checkpoints, red sends you to the bottom and a fall just lands you
lower, as before. Either way the first time you reach each landing the feed shows your split time, and the
fastest-tower best counts both (a clean run is just as quick either way). Coins float over two spots on each
section's route (the same ones for everyone in a room, picked from the tower's seed): each one you pass through is
one coin, picked up in the physics step. When adding or changing a section, run the bot over it at several
difficulties, mirrored and not, and at several start times, and over whole towers (`verifyModule`, `runBot`; the
page exposes them as `window.__tw` in automated browsers). Online, like Chromaflage, everything travels through each
player's own node at `rooms/tw-<code>/players/<uid>`, which must always hold `n, c, x, z, h, ts`: position and
animation (`y`, `a`), the round the player is in (`r`) and a finish claim (`f`, `round:milliseconds`). The host
(newest host number `he`, else whoever has been in the room longest, chosen only once the room's players have
loaded) publishes the round as JSON in its own `rs`: `{id, seed, ph, t0, dur, n, ez, ff, rf, fin, ne, cp, v}`, where
`seed` builds the tower (with tower version `v`; a round without `v` is version 1 and one without `cp` has no
checkpoints, so a host on an older page still works), `t0` is the server time it starts, `ff`/`rf` mark the first
finish (from then the clock runs at double speed) and `fin` is the finish order. Other players check the round
before using it (`cleanRS`: finite times within a day of now, a finish list of `[uid, ms, name]`, names cleaned), so
a broken host can't freeze their page. The host only takes a finish claim that is possible (not later than now, not
quicker than anyone can climb), but it isn't cheat-proof. If the host leaves, the next player carries on from the
last round it saw. A page that is itself cut off (no signal, or the phone locked) can tell: `Net.ok` is
the send time of its last write the server answered, and everyone else is judged as of then (`Net.asOf`), so it
doesn't take the others for gone, never makes itself the host and comes back into the round the others are playing; a round is told apart by its
number and start time together (`G.roundId`). A tab in the background gets no animation
frames, so a 1 s timer keeps its node's `ts` fresh and, for the host, keeps the round ticking. Nothing about a round
is kept online after it ends. Saved only in the browser, under `spire:` keys: name, colour, hat (`spire:hat`),
checkpoints on your own (`spire:cpOn`), settings, the host's round options (now with `cp`), and a profile
(`spire:profile`: coins, XP, towers climbed, best times, falls, the furthest obby stage, best practice times and the
hats bought with coins, `hats`), `spire:awarded` (the last online round that paid out, so rejoining it doesn't pay
twice) and `spire:climbed` (set after the first truss climb; until then a tip shows at the foot of a truss). The obby
pays each thing once: 3 coins a stage, 20 a world, and 100 (300 XP) at the summit, where later finishes pay 10 (40 XP).
The last stage counts in `obbyBest` only at the summit (`onFinish`), not at the checkpoint before it, or no finish would
ever be the first. Hats
(`HATS`): a cap, party hat, beanie, top hat, crown and traffic cone unlock with your level, and a halo, Viking
helmet, propeller cap and wizard hat cost 500 to 9,000 coins (the menu's Hat row; a locked one says what it needs, or
offers to buy it). Hats are looks only, so they are slow to earn on purpose (owner decision, January 2027; play pays
about 10 to 12 coins a minute). Captains (`captains.js`) wear every hat without the level or the coins (`capHats()`, since 17
December 2026; nothing is added to the profile, and a captain's saved `spire:hat` comes back once the account is
known). Your hat travels online as `k` on your node. In a tower the sky runs on toward sunset as the camera climbs
(`skyAt`); online a place pill beside the clock shows where you are (finishers in order, then everyone else by
height), and the height bar has a strip in each section's colour and a gold ring on the leader. Climbers squash and
stretch as they jump and land, and flying fast (a launch pad, a long fall) brings in speed lines and widens the view
a little. Keys use `keybinds.js` (`keybinds:spire`). V (the `view` action) switches between the camera behind you
and first person, as does scrolling all the way in or out; in first person your body moves to layer 1, which only
the sun's shadow camera sees, so it's hidden but still casts its shadow, and spectating always uses the camera
behind the climber you watch. The choice is saved as `spire:view`. On computers the mouse aims: clicking the game
while playing captures it (Pointer Lock), so moving it turns the camera with no button held (0.0026 radians per
pixel times Sensitivity, pitch kept to the same limits as before), and a crosshair replaces the cursor (a dot in
first person). While aiming in third person the camera sits over your right shoulder and you turn to face where you
aim as you move; Shift lock also keeps you facing it standing still. Esc, the pause menu, results, the Controls
panel, the menus and spectating all let go of the mouse (only Esc and losing it some other way bring up the pause
menu), and a small "Click to aim" shows while it's free during play; you can still move then. If the browser refuses
the lock three times running (Chrome refuses a request within about a second of Esc), the hint goes and the old
drag-to-look carries on, but every click still tries again. Settings and the pause menu have Sensitivity
(`spire:sens`, shared with touch) and Invert Y (`spire:invY`, also for touch, off by default). On touch screens the
page adds `touch` to `body` for a move stick, a Jump button, an eye button for first person, drag to look and pinch
to zoom, with the Controls buttons hidden. Drawing: parts that never change are merged into one mesh per look and
per four sections (vertex colours; the bevelled edges and side shading come from a per-face `fe` attribute that
`boxGeo`/`cylGeo` add), while moving, blinking and crumbling parts and checkpoints keep their own meshes; lethal
parts are unlit neon with a glow. Scenery (hills, trees, mountains, clouds, the obby's islands) is one mesh each,
the sky is one shader, and dust, sparkles and confetti are two point buffers. Graphics Pretty (`spire:gfx` `high`,
the default on computers) adds soft sun shadows that follow you, a second cloud layer and more particles; Fast
(`low`) is the default on phones. Parties can launch it (its row in `GAMES` in `party.js`,
`{ k: 'tw', n: 'Spire', d: 'spire', max: 12, nk: 'spire:name' }`), the Online panel offers room invites to it, and
it's in the feedback box's game list. It was archived for a while (October 2026) and brought back with checkpoints,
the new sections, coins and hats.
On an upright phone the first-time coach (`#coach`) sits under the clock, over the sky, so it never covers the climber or
the next platform; at the top of a tower the label over its name is just "Finished", which fits beside the coins.

**Controllers** (`PAD`, through [controls.js](../site/controls.md)): sticks run and look, A or RT jumps (hold to keep jumping), Y first or third
person, View goes back to the start or checkpoint, a click on the right stick is Shift lock, LB and RB zoom. While you watch
others the stick moves over the buttons on the screen. The first-time tips say it in controller words (`.padonly`), and the
mouse is not caught while a controller is in use.

**Spanish:** it loads `../lang.js` and its own words in `spire/es.js` (sections, worlds, hats and the made-up tower
names, which es.js builds from the two word lists, so keep it in step if those lists change); canvas signs use
`T()`, and there is an EN | ES switch next to Controls in Settings and the pause card.

**Wardrobe (captains only for now):** `spire/wardrobe.js`, fetched together with `../outfits.js` (the blocky outfits
shared with Turbo Trail and Escapade) only when `wardrobeOn()` is true (`WARDROBE_PUBLIC = false` is the one line
that opens it to everyone; until then a captain through `../captains.js`, or `?wardrobe=1` on localhost or in an
automated browser) or when a climber in the room wears a kit (then only those two files, to draw them), adds a
Wardrobe button under the hats on the Climber tab: 33 outfits (17 sports kits made in the climber's own colour, 3
robots, 4 pirates with eye patches, 6 suits and bosses, a wizard, an astronaut and a knight) and 4 celebrations
(what bursts out at checkpoint landings and at the top instead of the usual confetti). They are Spire's `outfit` and
`cheer` items in `cosmetics.js` (game `spire`, prefix `sp`; in no pack, free for captains to wear). Saved as
`spire:wardrobe` (`{o, c}`, item numbers, 0 for none); online it is one optional field in the player's own node,
`wk` (`"o.c"`, e.g. `"21.3"`), sent only while something is worn; older pages ignore it, and a page that doesn't
know a number draws the plain climber and the usual confetti. An outfit is five vertex-coloured meshes on the
climber's own pivots (fewer draw calls than the plain climber's eleven) with pictures from one shared atlas texture,
so the hit box, speed and jump are the game's own; an outfit with its own headgear hides your hat while it is worn.
Everyone else's page only adds `captains.js`, as every hidden wardrobe does.

**The hat shop is open** since January 1, 2027 (`HAT_SHOP_OPEN = true` above `hatMsg`): the four coin hats show to
everyone and can be bought with coins from play. Set to `false`, they can't be bought and only the owners see them (`hatShopShown()`, marked "Soon"; the help line about
buying too), hats already in `profile.hats` stay wearable, level hats still unlock by level, and
coins still add up.

**Colour dots on a phone (December 2026):** the ten dots share one row at any width (a grid), and a tap up to 12 px above or
below a dot counts.

**Reduced motion (December 2026):** when the device asks for less movement (`prefers-reduced-motion`), the flickering speed lines are off and the view doesn't widen when flying fast (`CALM` in `index.html`; drawing only, read once when the page opens). Everyone else sees the game exactly as before.
