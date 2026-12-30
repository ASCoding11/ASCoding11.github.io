# Rumble Karts

`e63334287a3deaa3/rumble-karts/` · [All notes](../../README.md)

Rumble Karts (Back Room), a 3D kart-battle game for up to 12 players (Three.js, Firebase Realtime Database rooms
under `rooms/<code>` with no prefix, so any invite code without a two-letter game prefix opens it; same project and
rules as the other Back Room games). There is no Quick match: the menu's room code (a random word-number by default,
or an invite's) is the room. Rooms hold up to 12 karts (`MAX_ROOM`): a full code says "Room is full"; the plain code
`lobby` spreads to `lobby-2` … `lobby-6`. Modes: Classic (most wrecks in 3 minutes), Gun Game (level up through all
14 weapons; the ladder is `GG_LADDER`) and Zone. Each player writes only their own node `rooms/<code>/players/<uid>`
(`n, c, x, z, h, s, st, hp, sh, tb, sp, gv, fz, gh, tn, d, sc, sm, sr, ts`), 20 times a second while anything
changes; other karts are drawn from a short history of those updates (`applySnapshot`/`updateRemote`, the same idea
as `netsmooth.js`). There is no host: the round record `rooms/<code>/round` (`{id, ends, st, m, w}`) is written with
transactions by whoever notices it has run out (or that it could never end, `roundOver`), and the round number picks the map, the special drops and the zone
spots. Everything else goes through `rooms/<code>/events/<push>` (removed after 5 s by whoever sent it, or after 20 s by the
first player by id if the sender has gone, `Net.sweep`): shots, throws and hits. The
shooter's computer decides what a rocket, blaster, boomerang, buffalo or tornado hit and sends a `hit` event, but
only the victim's own computer applies damage to its kart and reports the wreck with a `kill` event (which is what
credits the attacker), so no computer can hurt a kart it doesn't own. Practice vs bots runs the same code offline
with `Net.send` looping events straight back. Items come out of ? boxes by the weights in `ITEMS` (`w`, relative
odds; `tier` sets the frame colour and tier 2–3 pickups are announced to the room); epic items drop on the map every
30 s and Arjun's Gandiva with 30 s left. Two named weapons: Nico's Cream Cannon (common, two shots per pickup: a
blob of whipped cream lobbed in a short arc, projectile kind `cream`; a hit event carries `cr`, the seconds of
slow-down; every computer paints goo on the kart named and the victim's own computer takes 15 damage, drops to 55%
top speed for 3 s and splatters its screen for 2.5 s; the goo washes off over about four seconds) and The Angry Whip
(legendary, weight 1, half as common as the Gandiva; one use). The whip is the only weapon with a two-step hit: `wh`
is the wind-up everyone sees (0.4 s telegraph, the target glows red and gets a note; the target's computer counts
the 0.4 s from when the wind-up reaches it, so lag can't shorten the warning), then the target's own computer
decides whether the lasso caught it (alive, no spawn shield or Spikes shield, not a ghost, not already caught, still
within reach of a living attacker) and answers `whh` (caught: every computer lifts that kart from the event's time
stamp for 1.2 s with three cracks, then slams it down, and the target's computer wrecks its own kart with weapon
`whip`, so the attacker gets the wreck like any other; if another computer hears of the wreck before its own lift
has finished, it slams the kart down there and then) or `whm` (missed: the whip cracks at empty air). Bots use both
with the same rules and will Warp or Ghost out of a wind-up if they happen to hold one. A bot only looses
the Gandiva with a clear line to its target, or after holding it for 16 s. Kill-feed text for the two
reads "got creamed by" and "got whipped by". Nothing is stored between sessions except the driver name, paint, last
room, mode and sound setting in the browser; the Leaderboards get play time, wrecks and wins through `stats.js`. On
touch screens it shows a stick and a Fire button; in automated browsers `window.__rumble` exposes the game's objects
for tests.

**Pause (December 2026):** Esc, or the Pause chip (`#bPause`, "Menu" online), opens `#pause` with Resume and Leave match
(`setPause`; `menuUp`). Against the bots it is a real pause (`halted()`): `frame()` draws the same picture and runs no steps,
`holdClock` stops `Net.now()` and the AudioContext is suspended, so the clock, karts, shots, respawn and power-up timers, the
results countdown and the sounds all wait. In an online room nothing stops, even alone: the card opens over the running round,
your own kart gets no input (it rolls to a stop) and can still be hit; what is sent to the room is as before. Esc again
resumes; while the card is up the game takes no keys but Esc and mute, so Tab, Enter and Space work its buttons. Keys and the
stick are let go when it opens and closes, and leaving the match closes it. Game timers must stay on `Net.now()` or `dt`: a
timer on `Date.now()`, `performance.now()` or `setTimeout` would not wait for the pause.

**Leaving the app (December 2026):** `Net.now()` also stands still in practice while the page is hidden and leaves that time
out afterwards: the round's clock carries on where it was (and a paused round stays paused). Online keeps the server's clock.

**How it is drawn** (looks only; none of it is sent to the room): each map's `look` has a `dome` entry that
`buildSky` turns into two unlit meshes, a sky dome (a painted fade from deep sky to haze with clouds and the sun,
which follows the camera) and a ring of far-off hills or mountains (`ridge`: colour, tallest, lowest, and 1 for
jagged peaks); the fog colour is the dome's haze colour (`fogColor`) so the ground fades into the sky. The arena
floor is one tiling texture of four panels, and the markings texture that covers the whole arena also carries a soft
dark edge under every block, pillar, tower and barrier (tint `ao`), painted once when the map is built, so it is
still there when real shadows are switched off on a slow computer. Karts and ? boxes have a flat soft shadow on the
floor as well (`blobTex`: one mesh per kart, one instanced mesh for all boxes, `updateBoxBlobs`).

**Models** (December 2026): karts with their drivers are `MK.kart` from `../carkit.js` (the page loads
`../modelkit.js`, `../carkit.js` and `props.js` after `../autores.js`): two meshes built once and shared by every
kart (`kartParts`: everything in its own colours, and everything in the driver's paint), plus one shared wheel, so a
kart is six meshes; the hit flash and whip glow go through the paint's `emissive`. On computers (`FANCY`) they
reflect a little of each map's sky (`kartEnv`), and `lodKart` swaps a kart more than about 26 m away to the simpler
shapes that touch screens always use. `props.js` (`window.RumbleProps`) makes the crates, steel boxes, walls, flag
tower, pillars, igloos, crystals, furnace, chimneys, pines, bushes, rocks, volcano, ? boxes, rocket, mine,
boomerang, Copper Popper and the buffalo, to the sizes in `OB_BOX` and `OB_CIR`; `setMap` joins everything that
stands still into one mesh for each quarter of the arena. What you hit is still only `OB_BOX` and `OB_CIR`, so a
change in `props.js` never changes the game. The game writes its colours straight to the screen, so `MK.linear` is
false. An ordinary explosion (`explodeFX` with the default colours) also sends a ring along the floor and leaves a
scorch mark for 5 s. On an upright phone the item box and armour bar sit at the bottom right so they clear the
stick.

**On a touch screen** (`body.touch`, looks only): one notice at a time. The big message (`#banner`) hides the hint, the
weapon tip, the zone arrow and the next weapon until it goes, and the tip's time only starts then (`tipT` in
`updateHud`). When a round is over the card sits above the stick and Fire, Leave and Sound move to the bottom left, and
a sideways phone lists the results in two columns. Sideways, the timer sits at 40% so the wreck messages fit between it
and the map, and Leave and Sound are under the map.

**Turkey Week** (`../events.js`, November 15 to 21, 2026): **Turkey Week** (`../events.js`, November 15 to 26,
2026): every kart is drawn as a turkey on wheels (`turkeyParts`, `dressKart`): the usual body (`parts.shellG`) is
hidden and a bird of two shared meshes is shown in its place, with every other tail feather in the driver's paint so
karts are still told apart by colour. There is no button for it in the game: the one Turkey Week switch on the Back
Room page (see `events.js` below) turns it off or on for that browser, and the game reads it once, when it loads. It
is only a look: kart sizes, hits and everything sent to the room are unchanged.

**Garage** (hidden; captains only): drivers, kart bodies, wheels, horns and wreck effects, all drawn in code in
`garage.js` beside the page. There are 30 drivers (toy figures that sit in the seat: Sir Honksalot, Captain Crumb,
Granny Vroom, Bolt, Wasabi, Professor Pickle, DJ Raccoon, Chef Meatball, Yeti Betty, Count Dracoola, Tiny Rex,
Sergeant Sprinkles, Moolissa, Astro Hamster, Cactus Jack, Waddles, Turkey Tom, and from the second wave Striker,
Stretch, Linebacker, Slugger, Ref Reggie, Champ, Rally Bear, Captain Patch, The Boss, Pemberton, Clockwork, Dusty,
Agent Shades), 25 karts (bathtub, shopping cart, lawnmower, hot dog cart, bumper car, giant shoe, banana, rubber
duck, couch, bed, toilet, pumpkin carriage, ice cream truck, rocket sled, cardboard box, rowboat, long sedan, soccer
ball, basketball, grandstand, ice groomer, robo racer, tea trolley, football helmet, boxing ring), 8 wheels, 9 horns
(goose honk, clown horn, air horn, kazoo, bike bell, stadium horn, ship's bell, ref whistle, rally organ;
synthesised with Web Audio) and 8 wreck effects. Every driver and kart has parts in the driver's paint, so players
are still told apart by colour. It is shown only while `garageOn()` is true: `RUMBLE_PUBLIC` (false; flip it to open
the Garage to everyone), a captain signed in (`../captains.js`), or `?garage=1` on localhost or in an automated
browser. For everyone else the page is as before: `garage.js` is not fetched, the menu, saved data and room node are
unchanged. A captain gets a Garage button under the paint swatches (everything free to wear; nothing is bought),
saved in this browser as `rk_cos`. What a kart wears is five numbers, driver, kart, wheels, wreck effect and horn (0
for the usual one), sent as one extra field `ck` in the player's own node (`'3.12.0.2.1'`, only when something is
worn; `cosOf` checks it, and a number this page doesn't know draws the usual one; older pages ignore the field). Any
page that sees a `ck` in the room fetches `garage.js`, so everyone sees a captain's kart. The numbers are the items'
`no` in `../cosmetics.js` (game `rumble-karts`): add new ones at the end and never renumber.

**Looks only, and no extra cost:** a dressed kart is still the usual six meshes; its body and driver are merged into
the same two geometries (vertex colours and the paint), made once per kart-and-driver pair, and a wheel style is one
shared geometry. Hit size (`KART_R`), handling and everything else are unchanged; the tallest pieces (bumper-car
pole, hot-dog umbrella, roof cone) sit at the back so they don't block the driver's own view, and a dressed kart
keeps its own body during Turkey Week.

**Knockout taunts:** when a kart with a Garage driver wrecks someone, every computer plays that driver's 1.6 s taunt
from the `kill` event it already gets (a move such as a flip, a spin or a bow, a speech bubble like "HONK!", and the
kart's horn); only then is the driver drawn on its own (two more meshes) so it can move. A wreck effect replaces the
usual debris of a wrecked kart that wears one (the flash, floor ring and scorch mark stay). A captain with a horn
honks with H (unless H is bound to something) or the Honk button on a touch screen; that sends an `hn` event (once
per 1.2 s; older pages ignore it). In practice the bots wear random Garage looks while the Garage is open to you.
`window.__rumble.GARAGE.shot(cos, view)` draws any combination for contact sheets. It has Spanish
(`rumble-karts/es.js`, through `../lang.js`; EN | ES switch in the menu): menus, modes, weapons and their tips,
banners, the feed, results and the Garage; the banner and objective pointers are translated in the page
(`data-noi18n`), and bot names, map names, weapon names that are invented, drivers' taunts and the brand-like mode
name Gun Game stay as they are.

**Leave on a touch screen (December 2026):** in a match the first tap turns Leave red and says "Tap again" for 3 seconds; only a second
tap leaves. It leaves at once when a round's results are on screen, and always on a computer (Esc pauses instead, see **Pause**);
Leave match on the pause card takes one tap. Sideways, the big message
(`#banner`) is at most the screen's width less 370 px (and less the notch on both sides), and the chips under the map wrap
into rows no wider than 170 px, so the message stays between the stick and the chips; a new chip must not widen that column.
Under 360 px wide the chips are tighter, so the four online ones keep to one row.
`cleanRound` checks the shared round record (whole id, real times, no end later than a round from now) and `hn` holds what
a hit event may do; `bumpRound` starts the next round when the stored end is impossible.
