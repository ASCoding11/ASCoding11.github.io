# Boostball

`e63334287a3deaa3/boostball/` · [All notes](../../README.md)

Boostball (Back Room), rocket-car soccer like Rocket League, 1v1 to 3v3 with bots (Three.js, Firebase Realtime
Database rooms under `rooms/bb-…`, public lobbies `bb-pub-1…6`, same project and rules as Rumble Karts; invite links
`#bb-<code>`). It runs on the site's own three.js r187 (`/lib/three/r187/three.min.js` with its r128 layer, see
`lib/three/README.md`; `../autores.js` still loads right after it) instead of r128 from cdnjs, and looks as it did
on r128 because of four small things in the page: `r128Shading` near the top puts back r128's lighting sums for the
Pretty materials (no energy-conserving dimming of diffuse light and no fill light from the reflection cube) and
draws see-through double-sided materials in one pass as r128 did, the bloom's frame copy is an RGBA texture and
makes texture unit 0 active first (r187 has no RGB format and otherwise copied into the wrong texture after a busy
frame), and the fine grass's grain map (Pretty) is now tiled 24 × 30 times over the pitch, which r128 never did (it
ignored the map's own repeat and stretched it once), so the turf shows a grain around the cars. The crowd texture is
drawn in blocks of similar colours (each block between two aisles, darker toward the back rows) rather than fans of
random bright colours, which read as TV static from the pitch. The pitch texture (`drawField`, every setting, same
size) has mowing stripes about 20% apart in a slightly yellower green than before (the bluish stadium light made the
old one teal), an oval pool of floodlight that is brightest in the middle third and falls off to the walls and
corners, softer team tints at the two ends and lines at 95% white; Turkey Week keeps its own colours and the old
pool. Pretty only: the blob under each car and the ball is a contact shadow (darker and wider while it is on the
ground, gone by about two units up; the real sun shadow still does the rest); the bloom puts the bright parts into a
half-size target with a small blur (a tight glow) and shrinks that again for the wide, faint glow at quarter size,
so it is two more half-size passes than before and the threshold is a little higher; each floodlight has a wide
faint halo (four more sprites, four draw calls); and the night haze (`scene.fog`, set in `lookSync`) is lighter and
starts at 190 instead of 240 so the far stand sits back. The paint and the reflection cube are as before. Car and
ball physics follow Rocket League's numbers (from RocketSim) scaled by `UU`; braking and coasting are `BRAKE_ACC` /
`COAST_ACC`. Cars have their own, heavier gravity, `CAR_GRAV` (1.25 × the ball's `GRAV`, which the ball keeps, so
ball flight and bounces are unchanged), so they hang in the air less and come down with some weight; the jump's kick
and hold are raised by `JUMP_K` (1.1), so a full jump still reaches about 95% of its old height but lands about 13%
sooner, and boosting straight up still out-pulls car gravity (net 6.25 against 9.5 u/s² before; jump plus boost
reaches crossbar height in 1.21 s instead of 1.14 s). Every car use of gravity goes through `CAR_GRAV`: the air, the
pull along walls and ramps, the sticky-force test, and the guess at other players' cars between updates
(`updateRemotes`). A car's own recoil from the ball is worked out as if it were a quarter heavier (`CAR_HEFT`; what
the ball gets, so every shot, is unchanged), soft car bumps push a little less (`BUMP_SOFT`), the car that was hit
is pushed harder than the one that did the hitting (`BUMP_HIT` 1.2 and `BUMP_RAM` 0.8 times the usual push, by how
much of the closing speed was the other car's; a head-on bump is the plain push for both), every bump is worked out
from the speeds the cars had before any bump that step (`c.bv`, set in `physStep`), so you and a bot on the same
computer each get your share whichever is handled first, cars bump when their hitboxes touch (`carTouch`, December
2026: the same box the ball meets, where before it was a ball 2.3 across round each car's middle, which bumped cars
passing with a gap between them and let a nose sink into a tail or a corner first; of the box faces the cars have
only just met on, the one met last is the one hit, so a full-speed head-on is pushed back along the cars and never
over the roof, and a corner that clips by less than `CAR_CLIP` slides off sideways; a demolition is still judged
middle to middle; against bots `wrecks()` judges both cars at once by their speeds before the bump, so a rival can take
you out and a head-on at top speed puts both out, while online each player's own car is judged as before), online a bump of `BUMP_NET` or more on someone else's car is also sent to them as a `bump` event
on the room's `events` list (`{v, a, n, r, h, ts}`: the car hit, the car that hit it, the way to push, the closing
speed, how much of it was the hitter's, and when on the room's clock) so the car that was hit is shoved even when
its own screen never showed the two cars touch (`netBump`; `c.bT` keeps each pair to one push per hit: two within
`BUMP_SAME` ms are the same hit seen twice; an older page ignores the event), and a car landing on its body on the
floor bounces off at `BODY_BOUNCE.floor` (.08, was .25) so it no longer skips. Landings show a drawn-only suspension
squash (`SQ_*`, other players' cars too), a thud that grows with the landing speed, and for your own hard landings a
small camera dip (scaled by Camera shake, off under reduced motion). Older cached pages still play with newer ones:
each page runs its own car, and the gravity difference only changes the guess at a remote car between updates (55 ms
apart), by centimetres. A ball resting on the roof can be carried (soft car–ball contacts have friction and a
gentler extra push: `CB_*` and `PUSH*` constants; hard hits are unchanged). The match lives in
`rooms/bb-<code>/round` (score, clock, last goal; `tc` is the team colour pair, which the host sets), players in
`players/<uid>`, touches and pads in short-lived `events`. A goal plays a fireball in the scoring team's colour on
every client (one Points cloud, fewer puffs on touch screens). Settings → Team colours picks blue/orange,
green/purple, red/teal, yellow/violet or pink/cyan (each pair checked under simulated colour blindness); online
everyone sees the host's pick. Settings and garage are saved only in the browser under `boostball-` keys (`teams`,
`marker`, `gfx`, `name`, `body`, `accent`, …; `kit` only with the garage switch on, see Kit below).

**The controls tip and the countdown (December 2026):** while the tip of the first seconds is up, `#hud` has the class
`tip` (`setHint`), and on touch screens `#banner` (3, 2, 1, GO!) moves clear of it: above the tip on a phone held
upright, under it on one held sideways. Without the tip the banner sits where it always did.

**Leaving the app on a phone (December 2026):** in solo play, going out of the app opens the pause menu, so a call never costs
a game. Online play never pauses. While paused against bots `nowMs()` stands still, so the scoreboard does too.

**Look:** since December 2026 the three public cars and every wheel come from the shared car maker
(`../modelkit.js`, then `../carkit.js`, loaded after `autores.js`; `MK.linear=false`, because this page's colours go
straight to the screen). Comet, Viper and Brick are rounded shapes built in the page by `loft()` (since 24 December
2026, instead of `MK.car`): a row in `BODY_SHAPES` with `low`, `cab` and `roof` gives the cross-sections of the
painted body, the glass and the roof, `wing` or `bar` the extras, `wheels` says where the wheels are drawn, and
`carParts(body, gloss)` builds it once and keeps it in `SHARED_G` (which the dispose code skips): one shape per
material (paint, accent, glass, trim, headlights, tail lights), so the team colour, the accent and the decals still
go on as separate materials and a car is about 11,700 triangles with its wheels. `panel` puts an accent patch on the
painted roof (Brick). Every body, public or hidden, has a boost nozzle: `jet` is its height and the z of its back
end, and the flame, its glow, the plain trail and the kit's trails all start there (`m.jet` on a built car).

**What keeps the cars right** (gone over body by body in December 2026; `tests/cars.js` measures all of it): the
wheel from `../carkit.js` comes with the rim and dark parts of its -x face wound inside out, so the page mirrors the
good half onto it (`bothFaces`; other games that use `MK.wheel` still have the fault). The team's paint has to
outweigh the accent colour from every side, or a violet car with yellow accents reads as the yellow team, so roof
accents are panels, not whole roofs. The boost covers what is behind it instead of adding light to it, because added
over the bright pitch every team's boost came out white: the flame (`flameGeo`) and its glow are ordinary
transparent colour, and the last argument of `emit` (`cover`) does the same for the trail's particles, which share one
draw with the additive ones (the alpha sent is minus for cover). The cars' light glows are tested against the depth
.6 nearer (`glowNear`) so a bumper or the ground does not cut them in a straight line; a body with two tail lamps
gives how far out they are as the sixth number of `glow` and gets one low wide glow over both. Bodies with mudguards
show only `give` (a quarter) of the landing squash, or the tyres come up through them. The front wheels turn .4 rad
at most when drawn; further, and the body shows through them. Other players' front wheels turn too, worked out from
how fast the car is turning (`c.tw`) and its speed, the other way round in reverse. Skid marks and their smoke start
under the body's own rear wheels. Two flat parts must not end at the same height or depth where both can be seen: at
least .005 apart, or they flicker.

**Hidden garage:** twelve more bodies are finished but not offered yet: Boulder (lifted truck), Glide (aero coupe),
Pip (little hatch), Sliver (wedge), Growler (long-bonnet coupe), Bounce (open buggy), Gravel (rally hatch), Hauler
(pickup), Loaf (minibus), Needle (open-wheel racer), Flare (hot rod) and Rhino (plated truck), ids 3 to 14 in
`BODIES` and `BODY_SHAPES`. They show only while `garageOn()` is true: the account signed in is one of the site's
captains (`../captains.js`, see below), or, for testing, the page is opened with `?garage=1` on localhost or in an
automated browser (remembered in sessionStorage for that browser tab, `?garage=0` forgets it; on the live site the
address does nothing). A captain's answer arrives a moment after the page loads and goes away if they sign out
(`garageSync` redraws the picker and puts the saved hidden body and kit on or takes them off). Then the picker lists
all fifteen with small pictures drawn from the real models (`drawThumbs`, by the preview's own renderer, one body a
frame), a hidden choice is saved as `boostball-gbody` beside `body` (which only ever holds a public body, so with
the switch off, or on an older cached page, the last public choice is used), and bots pick from all fifteen. Without
the switch the picker, the saved choice, the bots and what is sent are as before.

**The one line that makes them public for everyone is `const GARAGE_PUBLIC=false;`: change it to `true`.** They are
looks only: nothing in the physics reads `body`, so every body has the one hitbox, weight and handling. Some stand a
little outside the box, about as far as the first three do (those reach 1.25 to 1.29 forward, up to 1.37 back with
their rocket nozzle, 0.94 to 0.96 sideways with their wheels and up to 0.80 up): Rhino's ram and Boulder's bull bar
reach 1.36 to 1.39, Needle's front wing 1.37, the big tyres 1.0 sideways, Loaf's roof rails 0.86 up (nothing is taller);
Needle's body is much lower and narrower than the box (its wheels and wings fill the corners).
Online a body travels as its id (`bd` in the player node, and in the host's `bh` row for bots): a new page draws any
id it knows whatever its own switch says, an id it does not know draws as Comet (`bodyId`), and a page from before
this change draws ids above 2 as Brick. So add new bodies at the end and never reorder them. A garage body is a row
in `BODY_SHAPES` with `make(k)`, which builds it from the kit in `carKit`: `k.loft` (the same lofts; `lin:1` gives
flat panels with soft creases), `k.patch` (a thin skin on a loft's surface, for windows, stripes, bands and flames),
`k.box`, `k.cyl`, `k.tube` (cages, bull bars), `k.arch` (mudguards), in the materials `k.B` paint, `k.G` glass,
`k.A` accent, `k.H` and `k.T` lights, or a plain colour number for trim (all trim is one vertex-coloured material,
so a body is at most six meshes however many colours it has, the same as the first three); `wheels` gives each
wheel's place, size and width (drawing only), `glow` where the light glows sit on Pretty and `jet` its boost nozzle. To add one: a row at
the end of `BODY_SHAPES`, a name at the same place in `BODIES`, keep it within about 0.86 wide and 1.3 long from the
middle, and check its cost against the other garage bodies (16 to 18 draw calls and about 9,300 to 11,500 triangles
each, the four wheels included).

**Kit (hidden):** decals, boost trails, goal explosions and a few extras are finished but not offered yet: 62
decals, 49 boost trails, 42 goal explosions (numbers 1 to 21 and 23 to 43; 22 is Carbon Star, 44 is Cloudburst, 45
is Event Horizon and 46 is Herman, the four exclusive gifts), 36 antenna toppers, 12 roof hats, 5 sets of wheels and
4 engine sounds; the second wave in late November 2026 added the sports, pirate, suit and robot ones (Team Hoops,
Varsity, Pinstripe Suit, Tuxedo, Circuit Board, Robot Plating and Jolly Oars decals; Gold Coins, Sea Spray, Circuit
Sparks, Ticker Tape and Camera Flashes trails; Ticker Tape Parade, Treasure Chest and Floodlights goals; soccer
ball, basketball, baseball, anchor, robot head and parrot toppers; pirate tricorn, fedora, football helmet,
captain's cap, robot dome and ref cap hats; Black Chrome wheels), all made from the existing sprite sheet and
shapes, so they cost what the first ones do. The third wave (also late November 2026) added decals 39 to 62 (sports
numbers, stitches and pitch lines, pinstriping, paws and leopard spots, waves, a treasure map, an eye patch, a
tracksuit and chain, a suit and tie, hazard stripes, synthwave, argyle and a title belt), trails 33 to 49 (green and
violet flames, an afterburner, sports balls, cannon smoke, gems, paper planes, spare parts, pizza, a comet tail,
blossoms, ghosts, pixel fire, ice, pucks and Fire and Ice, whose two strands twist round each other: `helix` in
TRAILS), goal explosions 26 to 43 and toppers 13 to 36 (sports kit, a tricorn whose three walls arch up between the
points, an eye-patch flag, hats in miniature, food, a saucer and more); the trails' new pictures are cells 36 to 48
of the sprite sheet. Four of the new goal explosions are big: Stadium Wave (about 1,900 crowd cards on both tiers of
the bowl flip to the scorer's team colour in a wave that rolls twice round the whole stadium, with four floodlight
beams sweeping the pitch and a pulse in the team colour running down it; the cards are one mesh of quads moved in
its vertex shader), Tidal Wave (a wall of water rolls about 60 units out over the pitch and crashes; one bent
plane), Light Dragon (a dragon with a horned head and open jaws, beating wings and a tail fan loops over the goal
end and dives back in; its body is one tube whose rings are moved along the flight path each frame) and Disco Floor
(most of the scoring half lights up in tiles from one additive plane); the rest stay near the goal mouth. They never
flash the screen; with the browser's reduced-motion setting they do not shake the camera and the big ones fade in
place instead of sweeping. Like the others, everything they draw is made the first time it is needed and kept hidden
under the stage (Kraken, Piano Keys and Red Carpet use instanced meshes), so playing them again allocates nothing;
the scene, geometries and shader programs measured the same after twenty more goals. A decal costs no draw call and
a topper one (as before), and a goal explosion adds up to 6 draw calls while it plays. Each is a Boostball item in
`../cosmetics.js` (name, rarity, price, packs; see that file below) and is drawn by `kit.js` beside the page, which
is fetched only when something needs it, so today's players never download it: the page itself gained only the hooks
(`KIT`, which stays null until then) and one deferred `<script>` for `cosmetics.js`, which it asks whether cosmetics
are switched on.

**What shows under each switch:** with both off (everyone today) nothing at all: no pickers, a saved kit is ignored,
nothing more is sent and the bots are plain. With the garage switch on (a captain's account, `GARAGE_PUBLIC`, or
`?garage=1` on localhost) a Kit section under the accent colours lists every item, all free to wear, saved as
`boostball-kit` (`{decal, trail, goal, topper, hat, wheels, engine}` item ids). With the cosmetics switch on
(`ENABLED` in `cosmetics.js`, or `?cosmetics=1` on localhost or in an automated browser) the same section shows with
the items you do not own greyed out: you wear what your locker owns (bought in `shop/` in the Boostball packs, and
also pickable in its Locker tab), the choice is saved in that locker, and the twelve hidden bodies stay hidden
unless the garage switch is on too. With either switch on the bots this browser runs wear random kits. Whatever its
own switches say, a page draws the kit of any car that arrives wearing one (fetching `kit.js` then), exactly as it
does bodies. There is no third switch: to open it to everyone, flip one of those two.

**How it works:** a car's kit is six item numbers (`c.kit`: decal, trail, goal explosion, topper, hat, wheels; 0 for
none) and nothing in the physics reads it; the engine sound is its driver's alone. A decal is one picture per car,
painted in code (`DECALS`: a side, a top, a front and a rear panel drawn in car units over the team colour, which
always stays the base; they get the team's own darker and lighter shades and the accent colour) and wrapped onto the
paint by where each triangle is and which way it faces, so it fits all fifteen bodies; the taxi, police cruiser and
ice cream truck are made-up liveries with no words and no real emblems. A boost trail replaces the flame with
sprites from one shared pool (`Sprites`: little pictures cut from one sheet drawn in code), 48 a car at most and
fewer on Fast and on phones; trails keep most of the car's speed so they sit close behind it, where its own driver
can see them. A goal explosion (`GOALS`) plays in the goal mouth in place of the fireball when its owner scores
(`goalExplosion(p,team,by)`; an own goal, or a scorer without one, gets the fireball): sprites plus a few models
welded from simple shapes (the saucer, the shark, the foot, the letters), 2.2 to 3 seconds long, and it is cleared
when the kickoff is set up, so it cannot outlast the 3.5 s pause after a goal. Nothing in one pops out of sight: the
stage (`Stage` in `kit.js`) shrinks every model away over the last 0.22 s of the explosion (`EXIT`, `shrink`) and
fades any sprites still in the air over 0.3 s before it stops (`FADE`, `Sprites.dim`), whatever the explosion's own
`step` does, so a new explosion gets a clean exit for free. Two models must never share a name
(`S.model(name, make)` keeps them by name for the whole visit; goal 32's floor is `discoFloor` because goal 11 owns
`disco`). The garage's preview shows the decal on the turning car, the trail behind the car while the Boost trail
tab is open, and the goal explosion in a small goal mouth when Preview is pressed.

**Exclusive gifts (Carbon Star, Cloudburst, Event Horizon, Herman, Sandworm and Doomfire):** six goal explosions are
each made for one player or for the site's two owners: Carbon Star (goal 22, `carbon-star.js`) for Carbon,
Cloudburst (goal 44, `cloudburst.js`, see below) for Grey, Event Horizon (goal 45, `event-horizon.js`, see below)
for Khoren, Herman (goal 46, `herman.js`, see below) for Shaw, and Sandworm (goal 47, `sandworm.js`) and Doomfire
(goal 48, `doomfire.js`), both made for the Captains (see below). In the page they are rows of one table, `GIFTS`
near the top (item id, goal number, name, owner, file, test switch, on/off key and the Locker's text), and every
gift function works from it (`giftOk`, `giftScorer`, `withGift`, `giftLoad`, `giftStop`, the Locker); to add
another, add a row, an item and a `GIFTS` entry in `../captains.js` and a file that offers
`play`/`update`/`stop`/`warm`/`Preview`. What follows was written for Carbon Star and holds for all four, with each
gift's own goal number, file, switch and key.

**Carbon Star:** Carbon's Google account is his entry in `../captains.js`'s `GIFTS` table; the captains may wear it
too (`CAPTAIN_GIFTS`), and nobody else is offered it. It is Boostball goal item 22 in `../cosmetics.js`, marked
`give: 'exclusive'` (in no pack or chest, never sold or gifted on, left out of the shop's Locker), and `GOALS[22]`
in `kit.js` is only a placeholder `{gift: ...}` that lets the captains' Kit list it, labelled "made for Carbon" (a
Stage never plays it, and bots never get it). It is drawn by `carbon-star.js` beside the page, fetched only when it
can be needed: the account signed in here has it, or a car in the room arrives wearing it.

**Who sees what:** a gift's owner gets a **Locker** button under the accent colours (`giftLocker()`, only while the
Kit is not shown to them) that opens a screen listing the gifts that account has under Goal explosions (for Carbon,
Grey, Khoren or Shaw, just their own), each with "Made for <owner>.", its own On/Off and its own Replay, above one
preview picture (its own small renderer, made when the screen opens and thrown away when it closes; it shows the
gift last replayed, at first the one worn). On/Off is saved per gift: Carbon Star as `boostball-gift`, Cloudburst as
`boostball-gift-cloudburst`, Event Horizon as `boostball-gift-event-horizon`, Herman as `boostball-gift-herman`,
each on until its owner turns it off; only one is worn in the goal slot at a time, so turning one On turns the
account's others Off, and if two were left on the first in `GIFTS` is worn. A captain picks any of them in the Kit
like any other goal explosion (labelled "made for Carbon", "made for Grey", "made for Khoren" or "made for Shaw",
`giftFor`), and its Preview plays in the garage picture (`giftPreview(id)`/`giftFrame`); everyone else sees nothing
new. For testing only, `?carbonstar=1`, `?cloudburst=1`, `?eventhorizon=1`, `?herman=1`, `?sandworm=1` or
`?doomfire=1` (or several) on localhost or in an automated browser shows the Locker with that gift.

**Online:** it travels like any goal explosion, as goal number 22 in the kit (`kt`, e.g. `'0.0.22'`), but a page
draws it only when the scorer's account has it (`giftScorer(car, gift)`: for your own car, the account signed in
here; for another player's car, the account id its room node is keyed by, checked with `gift(item, uid)`, after
`giftsReady()` has fetched `miles.js` if a captain may need checking; never a bot), whatever the player's data
claims; otherwise the scorer gets the plain fireball. A page from before this change knows no goal 22 and plays the
fireball, with no errors (checked in a private room on the real database with four pages: Carbon's stand-in, another
player, a page from before and a player sending a forged Carbon Star kit, whose goals showed the fireball everywhere
but on the forger's own page).

**What it looks like** (our own design): a dying star flares in the goal mouth with long thin rays and collapses
(0.6 s); a ripple races out from the goal, reaching the far goal 0.48 s after the goal and the back of the far
stands at 0.97 s, and behind it everything the camera can see is space: the pitch is a faint teal honeycomb lattice
(carbon's own pattern) over the void, with the centre circle and halfway line and slow ember swells moving out from
the goal; the walls, goals, stands, light towers and pads are thin glowing outlines; the sky is a slowly turning
indigo nebula full of stars with a red-amber carbon star in a sooty shell high over the scoring goal; the cars and
the ball are white glowing outlines with a little star dust behind them. It holds through the celebration and
cross-fades back 0.8 s before the countdown, or before the final whistle after an overtime or last-second winner
(`CSAPI.holdLeft()`); free play holds 3.4 s. The kickoff, the end of the match and leaving to the menu also stop it,
and a second goal while it plays starts it again. A soft boom, a deep swell and a quiet shimmer are made in code.
There is never a full-screen flash or a strobe; with the browser's reduced-motion setting there is no flare burst
and no ripple, only a cross-fade into space and back. On Fast and on phones (`low`) the sky has fewer layers (three
octaves of cloud instead of four, one layer of stars instead of two, no second cloud layer) and half the star dust.

**How it is drawn:** the arena's own objects are never changed. `MAP` (everything in the scene once the stadium is
built, plus the pads) is copied once into stand-ins: each solid part gets a mesh sharing its geometry, painted with
the sky seen through it (so it hides what is behind it and lines up with the sky), small solid parts (posts, pads)
get a glowing rim instead, every hard edge of the map is one merged line set (`EdgesGeometry`), and thin parts (the
glass walls, nets, glows, field lines) are hidden as the ripple passes them. Once the ripple has covered everything,
the arena itself is hidden, the stand-ins draw as opaque and the shadow map stops updating, so a frame costs less
than a normal one. The cars' and the ball's meshes have their material swapped for one outline material while it
lasts and put back afterwards; their blob shadows, the skid marks and the normal particles are hidden. The
stand-ins, the line set, the star dust pool and the six shaders are made once (the shaders are compiled a moment
after `carbon-star.js` loads, so a goal does not stall) and kept for the visit; after a goal they leave the scene,
and nothing else is left behind (the scene, the map's visibility, the materials and the shadow setting are as
before, checked after every test goal). Its cost, measured on the software-drawn test machine (1366 × 768, practice
3v3 on Pretty, the player's camera): a normal frame was 249 draw calls and 73,700 triangles; while the ripple
crosses, 156 to 264 (the arena and the stand-ins are both drawn, but thin parts and shadows drop out); while it
holds, 76 calls and 20,000 triangles; after it, 244 and 73,400 (the bots had moved). On Fast: 173, then 70, then 165.
The map makes 105 stand-ins, 23 thin parts and one line set of 4,508 edges; its update is about a hundredth of a
millisecond of script a frame. The real cost is the sky shader, drawn once over the whole screen, which is why Fast
and phones get fewer layers; frame times on the test machine are software-drawn and mean little.

**Cloudburst (the second exclusive gift, made for Grey):** goal item 44 in `../cosmetics.js` (`bb-goal-cloudburst`,
`give: 'exclusive'`), `GOALS[44]` in `kit.js` is the same kind of `{gift: ...}` placeholder, Grey's Google account
(`BtkRkTczScP1uXgZN3c1rpEf3Bk1`) is the entry for Grey in `../captains.js` `GIFTS`, and it is in `CAPTAIN_GIFTS`. It
is drawn by `cloudburst.js`, fetched only when it can be needed, exactly as Carbon Star is.

**What it looks like** (our own design): a slate storm cloud boils up over the goal that was scored in and a
downpour hammers into the goal (an oval curtain of falling streaks, about 2,400 raindrops that fall in the vertex
shader, and splashes where they land); the goal fills and overflows, and a sheet of water surges out of the goal
mouth with a foaming crest, spreading over 1.5 s across most of the width of that end (wall to wall near the goal,
the front reaching 48 units onto the pitch in the stretched distance the effect uses, about halfway to the centre
circle), rippling under the rain and running outward; it holds, then drains away into puddles (the hollows near the
goal last) from 1.35 s before the countdown and is gone 0.15 s before it (`holdLeft()`, as Carbon Star; free play
holds 3.4 s). Cars on the water throw spray, more the faster they go. A soft thunder roll and the hiss of the rain
are made in code. There is no flash and no strobe: the only lightning is two soft glows inside the cloud; with
reduced motion there is no lightning, no crest and no camera shake. On Fast and on phones (`low`) there are 40% of
the raindrops, about half the splashes, one layer of cloud and of rain curtain, and simpler ripples.

**The push:** cars on the water are carried gently away from the goal along the flood. `current(pos, out)` gives the
flow at a point (up to 8 units a second where the water is deep and the first wave adds up to 5 more at its front,
against a car's top speed of about 46), from the time since the effect started and where the goal was scored only,
never the graphics setting. In `physStep` the page applies it (`floodFx`/`floodPush`) only to the cars it runs
itself (your own car, and the bots on the host; other players' cars arrive through the room as usual, pushed on
their own pages), only while Cloudburst is playing on this page (so only for a scorer `giftScorer` accepts; a forged
kit gets the fireball and no push), only in the celebration phase (or free play: cars are not frozen after a goal,
only in the countdown), and only to a car on its wheels on the floor (`onGround`, floor normal, ride height; not on
walls or in the air). It moves the position, like the floor moving under the car, so the tyres' sideways grip does
not cancel it, and `stepCar` then keeps the car on the surface and off the walls. The push is kept in `c.drift` and
added to the speed sent to the room (`v`, and the bots' `bh` speeds), so other pages carry the car on smoothly
rather than seeing it slide off its projected line. It stops when the water has drained, and `giftStop()` (the
kickoff in `setupKickoff`, `endMatch`, leaving to the menu, `clearFx`) stops it at once, so it can never touch the
next kickoff. Tested with two pages in one private room on the real database: both played it, each pushed its own
car about 7 units outward, each saw the other's car glide over the water with no jumps, and both were back on their
kickoff spots for the countdown.

**Cost:** the water (one 72 × 64 grid), two cloud layers, two curtain walls, the rain (one mesh) and the splashes
(one `Points` of 1,600, each written once when thrown, only that part of the buffer sent) are made once with the
effect and kept; the six shaders are compiled 0.4 s after `cloudburst.js` loads, no light is added, so a goal
compiles nothing (the program count is the same before and during it). On the touch test it added 5 draw calls and
about 11,000 triangles while it played, and its update is about a hundredth of a millisecond of script a frame.

**Event Horizon (the third exclusive gift, made for Khoren):** goal item 45 in `../cosmetics.js`
(`bb-goal-event-horizon`, `give: 'exclusive'`), `GOALS[45]` in `kit.js` is the same kind of `{gift: ...}`
placeholder, Khoren Andrews' Google account (`N4WbRdSacAYzaIZkH4r1GLfO0Hv1`) is his entry in `../captains.js`
`GIFTS`, and it is in `CAPTAIN_GIFTS`. It is drawn by `event-horizon.js`, fetched only when it can be needed,
exactly as Carbon Star and Cloudburst; it is looks only (no push).

**What it looks like** (our own design): a bright ring bursts out of the goal that was scored in and races across
the pitch, up the walls, over the ceiling and into both goals (the far end of the arena is reached about 0.8 s after
the goal and everything by 1.1 s); behind it the whole arena is a galactic grid: a deep-space surface with drifting
violet and teal nebula, twinkling stars and neon grid lines every 6 units (brighter just behind the ring, and lit up
round each car and the ball, with a soft shade right under them), the centre circle and halfway line drawn in light,
and the goals turned into slowly swirling portals. Soft pulses run out along the grid while it holds; from 0.97 s
before the countdown the ring rolls back into the goal (the far end first) and it is gone 0.12 s before it
(`holdLeft()`, as the others; free play holds 3.4 s). A soft swell, a rising shimmer and a hanging chord are made in
code, and a falling sigh as it rolls back. There is no flash and no strobe; with reduced motion there is no ring and
no pulses: the arena fades gently into the grid and back (an ordered dither, so nothing has to be drawn see-through)
and the stars hardly twinkle. On Fast and on phones (`low`) the nebula has fewer layers and there is one layer of
stars instead of two.

**How it is drawn:** the arena's own objects and materials are never changed. `SURF` in the page lists the surfaces
it covers (`shell`: the pitch, the ramps, the walls, the ramp ends beside the goals and the goal floors; `nets`: the
goals' nets), and `GIFTAPI` also lends `OCT` (the ceiling's outline), `AH`, `BR` and `allCars()`. Each surface gets
a stand-in mesh that shares its geometry and sits exactly on it, and the open ceiling gets one flat cover; they are
opaque, drawn a hair in front of the real surface (polygon offset, nearer than the floor but behind the skid marks
and shadows), and throw away every pixel the ring has not reached, so the arena shows through there untouched.
Afterwards the group just leaves the scene, so there is nothing to put back whatever the graphics setting did
meanwhile (checked: every map object's visibility and material were the same before and after a goal during which
Graphics was switched to Fast and back). The stand-ins, the ceiling and the two materials (one shader) are made once
and kept; the shader is compiled 0.4 s after the file loads (`warm()`), no light is added and an update allocates
nothing, so a goal compiles nothing (35 programs before, during and after on Pretty, 25 on phones). `giftStop()`
stops it at the kickoff, at the end of the match, when leaving to the menu and in `clearFx`, and a second goal while
it plays starts it again.

**Cost**, on the software-drawn test machine (practice 3v3): while it plays it adds up to 15 draw calls (14
stand-ins and the ceiling) and draws the covered surfaces twice; since it hides the stands and the sky behind it, a
frame from the player's camera was about 130 draw calls and 53,500 triangles against about 250 and 73,000 before the
goal (Pretty), and 63 against about 175 on Fast. The real cost is the one fragment shader over most of the screen,
which is why Fast and phones get fewer layers. Tested with two pages in one private room on the real database: both
played it for the scorer whose account has it, the other page saw the scorer's car drive smoothly through it, and
both were back to the normal arena for the countdown.

**Herman (the fourth exclusive gift, made for Shaw):** goal item 46 in `../cosmetics.js` (`bb-goal-herman`,
`give: 'exclusive'`), `GOALS[46]` in `kit.js` the same kind of `{gift: ...}` placeholder (`botKit` never picks a
gift, nor a number the list does not know), Shaw McGrath's Google account (`WqBfkaHnXRRbeaY6kXj8AKkUjtN2`) is his
entry in `../captains.js` `GIFTS`, and it is in `CAPTAIN_GIFTS`. Shaw agreed to it, to his photo being used and to
the name. It is drawn by `herman.js`, fetched only when it can be needed, exactly as the others, and `herman.js`
itself fetches the one picture it uses, `herman-face.webp` beside it (512 × 598, about 37 KB: a cut-out of his face
alone on a transparent oval; never put the full photo in the repo), so a page that can't need the gift never
downloads the face.

**What it looks like** (our own design): a burst of fire and sparks blows out of the goal mouth toward the pitch,
with a soft orange glow in the mouth (no full-screen flash, no light added); 0.22 s later the word HERMAN, in big
plain bold white letters with a dark outline and a faint warm glow, pops out of the goal (it grows past its size and
settles back over 0.55 s) and hangs low in front of the goal mouth like a name under a picture; from 0.62 s his face
flies out of the goal with one turn and settles in mid-air in front of the crossbar over the word, and just hangs
there, chilling (a gentle bob, a slow sway and a little breathing in size) with flames licking up around its edge
from just behind it, a warm flickering glow behind it and a warm rim on its edge. Both stay low, under the GOAL!
banner, always face the camera and, seen from a camera close by, are kept to a share of the screen (the face at most
about a third of its height). Everything fades out 0.7 s before the countdown (or the final whistle, `holdLeft()`,
as Carbon Star; free play holds 3.4 s) and is gone 0.15 s before it. A soft whoomph, a pop, a whoosh and a little
crackle are made in code. With reduced motion there is no camera shake, no turn and no overshoot, and the bob and
sway are smaller; on Fast and on phones (`low`) there are 45% of the flames. Looks only: there is no push.

**Cost:** one `Points` pool of 640 flames and sparks (each written once when thrown, moved in the vertex shader;
only the part written since the last frame drawn is sent) and four camera-facing cards (the word, the face, the glow
behind it and the burst's glow), all one shared 1 × 1 plane; the word is a 1024 × 256 canvas drawn once when the
file loads. The four shaders are compiled, and the word and the face sent to the graphics card, 0.4 s after
`herman.js` loads (`warm()`, with `renderer.initTexture`), no light is added and nothing is allocated per frame, so
a goal compiles and uploads nothing (the program and texture counts are the same before and during it, on a laptop
and on phones). The Locker's and the Kit's previews share the two pictures and never dispose of them. Tested in a
private room on the real database with three pages: the scorer (with `?herman=1`), a page standing in for Shaw's
account (`__captains.gift`) that saw Herman, and a page without it that saw the scorer's goal as the plain fireball;
locally, a forged 46 on a remote car without the gift plays the fireball, and the same car with the gift plays
Herman.

**Sandworm and Doomfire (the fifth and sixth exclusive gifts, made for the Captains):** goal items 47
(`bb-goal-sandworm`) and 48 (`bb-goal-doomfire`) in `../cosmetics.js`, both `give: 'exclusive'`, `GOALS[47]` and
`GOALS[48]` in `kit.js` the same kind of `{gift: ...}` placeholder. They are made for the site's two owners
themselves (Nico and Arjun, every account in `miles.js`'s `OWNERS`), so they have no entry in `../captains.js`
`GIFTS`, only in `CAPTAIN_GIFTS`: `gift(item)` is true for a captain signed in here and `gift(item, uid)` for a
captain's account in the room (after `giftsReady()`), and for nobody else, so everyone else sees nothing new. Their
owner label is "the Captains" ("made for the Captains" in the Kit, "Made for the Captains." in the Locker); on/off
keys `boostball-gift-sandworm` and `boostball-gift-doomfire`; test switches `?sandworm=1` and `?doomfire=1`. Since
the captains always have the Kit open, they pick either in the Kit's Goal explosion tab like any other (Preview
plays it in the garage picture); the Locker (with On/Off and Replay for each) is what a test switch shows, and what
an owner would see if the Kit were ever closed to captains. Each is drawn by its own file, fetched only when it can
be needed, exactly as the others, and both are looks only (no push).

**Sandworm, what it looks like** (our own design, an original creature): a sandstorm rolls across that end of the
arena from one side (walls of blowing dust behind the goal and along both side walls, about 2,400 puffs and grains
of sand blowing through the air and swirling round the worm, and a dusty orange tint over the picture, darker toward
the sky and lighter far from the storm); the wind lifts the ball (a stand-in: the real one is hidden after a goal)
out of the net and swirls it up in front of the goal; the sand in front of the goal spills over the grass, ripples
and bulges, and at 0.72 s a giant sandworm bursts out of it in a spray of sand, beside the goal rather than in front
of the GOAL! banner (the side further from the middle of the picture, nearer the middle on a narrow screen such as a
phone held upright, and 45 units from the camera where there is room), rears up, opens a three-lobed round mouth
lined with five rings of teeth (92 in all), lunges, snatches the ball and swallows it (a bulge runs down its
throat), rears once more and dives back under the sand nearer the goal (about 2 to 2.6 s); then the storm clears. A
storm roar and hiss, a deep rumble, the burst, the worm's roar, a gulp and the dive are made in code.

**Doomfire, what it looks like** (our own design): everything is emerald green and iron. A black storm cloud gathers
over that end of the arena and the sky darkens to a deep green; a ring of glowing green runes (circles, ticks and
made-up rune strokes only: no stars or other symbols) burns itself into the pitch in front of the goal; at 0.38 s
green lightning cracks down into the middle of it and at 0.45 s a blast of green fire erupts (a fireball, a
shockwave racing out over the pitch, glowing green cracks opening in the ground with a scorch, a column of green
fire and dark smoke and green embers drifting up); then a sorcerer king rises turning out of the fire (0.6 to 1.1
s). He is a real figure, not a picture (redone in December 2026; the first one was a flat card and looked it): a
towering hooded shape in dark emerald robes with a tattered, fluttering hem and a band of glowing runes, an iron
crown and iron spikes on his shoulders, two burning green eyes in the dark of his hood (no face and no mask) and
green fire for fists. He turns to face the camera, lifts both arms to the storm (1 to 1.4 s), lightning forks down
into both fists (1.42 s), he draws back and throws his arms down at the pitch (1.6 to 1.76 s): a second shockwave
races out, the cracks flare and a ring of fire pillars leaps up round the runes, starting in front of him. One more
bolt strikes (2.1 s) and he burns away from the ground up in green embers (2.2 to 2.9 s). Every pose weight eases in
and out and the burn is a moving line, so nothing snaps. A summoning hum, thunder for each bolt, the blast, his
rise, the slam, the roar of the fire and crackling embers are made in code.

**Timing (both):** they hold until the countdown or the final whistle (`holdLeft()`), fading out from 0.85 s
(Sandworm) or 0.7 s (Doomfire) before it and gone 0.15 s before it; free play holds 3.4 s. Their story is about 3 s
long: when less time is left (an overtime or last-second winner leaves about 2.6 s), the whole story is played
faster to fit (`ts`), and with less than 2.2 s (Sandworm) or 1.8 s (Doomfire) the scorer gets the plain fireball.
There is no full-screen flash and no strobe: the lightning lights only the cloud and the bolts. With reduced motion
there is no camera shake, the sand swirls more gently, and Doomfire has only the first bolt, which fades without
flickering. On Fast and on phones (`low`) there is 40% of the blowing sand, 45% of the thrown sand, flames, embers
and smoke, and simpler dust, cloud and cracks.

**How they are drawn and cost:** everything is made once with the effect and kept, and an update allocates nothing.
Sandworm: the worm is one open tube (30 × 64) bent along a curve in the vertex shader (its inside is the throat),
the teeth one merged mesh placed round the mouth in the vertex shader, the sand one 80 × 80 grid, the three dust
walls one mesh, the blowing sand one `Points` moved entirely in the vertex shader, the thrown sand one `Points` pool
of 520 (each written once when thrown), plus the stand-in ball and the tint: 8 draw calls. Doomfire: the ground
(runes, cracks, scorch and shockwave in one shader on one quad), the cloud, three lightning bolts (one mesh, written
only when one strikes), fire (1,600) and smoke (260) pools, three camera-facing cards (the blast's glow, the
strikes' glow and the tint) and the sorcerer king: six meshes (robe, head and two arms in two parts each) that share
one opaque shader (`VS_FIG`/`FS_FIG`) and four shapes built once for every effect and preview (`FIG`: about 2,700
vertices; each vertex is marked with what it is and how much it glows, `aM`), 14 draw calls. His arms are aimed each
frame from four poses (`POSE`: rest, raise, wind, slam), his fists' places feed the fire and the lightning (`HAND`),
he is turned toward the camera and kept to a share of the picture when `play()` starts (`S.yaw`, `S.fs`), and the
amount of sand or fire is fixed for the whole effect (`S.low`), so it never thins out halfway. Sandworm's spine runs
through its keyframes on a curve that knows how far apart in time they are (`KM` in `spineAt`), so the worm never
changes speed in one frame at a keyframe; the ball is handed from the swirl to the mouth gradually and shrinks away
down the throat, and the swallowed bulge swells in and smooths away (`uGulpA`). The shaders are compiled 0.4 s after
each file loads (`warm()`) and no light is added, so a goal compiles nothing (the program count was the same before,
during and after, on a laptop and on phones) and three goals in a row left the geometry and texture counts
unchanged. On the software-drawn test machine (1366 × 768, practice 3v3, Pretty) a whole game step took about 0.3 to
1 ms of script while either played, against a similar figure without. Tested with three pages in one private room on
the real database: the scorer (with the test switch), a page standing in for a page that knows the scorer's account
has the gift (`__captains.gift`), which played it too, and a page without that, which saw the plain fireball;
locally, `giftScorer` accepted both owners' account ids and turned away Shaw's, a Vice Captain's and a bot.

**Cost:** a decal adds no draw call (a 3v3 frame on Pretty is 287 calls and 82,792 triangles with or without six
decals): it is one 512 × 512 texture (256 on Fast and on phones), shared by cars that look the same and freed with
the last of them, and the paint's triangles are stored unshared so each can sit in its own panel. Every trail and
goal-explosion sprite in the arena together is one more draw call (one `Points` object of 1,104 sprites at most,
hidden while none is alive; six trails took about a hundredth of a millisecond a frame of script on the test
machine). A goal explosion adds its models while it plays, one to three meshes for most and eight for the disco
ball; a set piece's models are built the first time it plays, which used to be a one-off pause of a few tens of
milliseconds on the slow, software-drawn test machine (see **No stall on the first goal** below).

**No stall on the first goal (December 2026):** compiling a shader ahead of time (`renderer.compile`) is not enough,
because the graphics card still finishes the job the first time the shader really draws, and that was a stalled
frame at the start of every explosion's first play (145 ms for the plain fireball and 180 to 375 ms for the gifts
against 60 ms for an ordinary frame on the software-drawn test machine at 640 × 360; afterwards the first frame
costs the same as any other). So everything a goal can show is drawn once before it is needed, into a single pixel:
`warmDraw(obj, scene, camera, renderer)` in the page (lent to the kit and the gifts as `G.warmDraw`) shows every
part of the object, draws the scene with the scissor set to one pixel in a corner and puts everything back. The page
does it for the fireball 1.5 s after it loads; each gift's `warm()` does it after `compile`; and for kit explosions
`kitWarm()` (twice a second from `step`) finds every car in the match wearing one that has not been drawn yet and,
outside live play where it can wait up to 3 s for that, calls `KIT.warmGoal(no, team)`, which plays that explosion
silently (no sound, shake or flash: `S.mute`) to just before its end on the arena's stage, draws it into the pixel
and stops it. One explosion a call, never while a goal is playing (`warmGoal` returns false and it is tried again),
and each is done once a visit per team colour (`KIT.warmed`). A topper or a hat is one more mesh on the car that
wears it (the two share one, and it is drawn again for the shadow on Pretty); other wheels cost nothing.

**Fairness:** looks only: the hitbox, the physics and the ball are untouched. A goal explosion only plays while the
ball is out of play, stays near the goal it was scored in and is gone before the countdown. No trail can hide the
ball: its sprites are small (the largest solid ones, the ducks, toast and bats, are about 1.5 across against the
ball's 3.65; smoke rings grow to about 2.4 but are hollow), a car has 48 at most and none lasts much over a second.
Measured by driving a boosting car straight across the line from a watching camera to the ball, 4 units in front of
the ball, and comparing every frame drawn with and without the trail: the worst single frame changed 14% of the
ball's disc (hearts, popcorn, ducks and toast; most trails stay under 10%), and no frame came near half. A decal
keeps the team readable: measured over all ten team colours, between 55% (Ice Cream Truck, whose roof and upper
sides are cream) and 100% of a decal's side and top panels stay the team colour or a shade of it; the next lowest
are Honeycomb, Graffiti Drips and Donut Sprinkles at about 70%.

**Online:** your kit travels as `kt` in your player node (`'5.18.15'`, written only when you wear something, so a
node without a kit is what it always was) and a bot's as six more numbers at the end of its `bh` row. A new page
reads up to 255 in each place and draws nothing for a number it does not know; a page from before this ignores both
and draws the plain car, flame and fireball (checked in a private room on the real database with three pages: kit
on, switches off, old page). The room accepted the new field as it is: no rule, config or path was changed.

**To add an item:** add its painter, trail row, set piece, topper, hat, wheel or engine at the END of its list in
`kit.js` and an item with the same number in `cosmetics.js` (and put it in a pack); never reorder either list,
because the number is what is saved and sent. The stadium is swept around a rounded rectangle outside the arena by
`ring()` in `buildArena`: two tiers of drawn crowd, LED boards with made-up sponsor names, and a roof with a strip
of lights under its edge. On Pretty graphics (`glossOn()`: not on Fast, and not on touch screens) the paint is a
clear-coated `MeshPhysicalMaterial`, trim, glass and the ball are `MeshStandardMaterial`s, and all reflect
`stadiumEnv()`, a 128 px cube map drawn in code; the sun moves nearly overhead and casts real shadows of the cars
and ball onto the pitch (one 2048 × 3072 shadow map over the whole field, only cars and the ball drawn into it; the
old blob shadows fade to a faint contact shadow); and soft glows (`glowSprite`) sit on the floodlights, head and
tail lights and the boost. Pretty also adds bloom and a colour grade (`bloom`, drawn by `drawScene()` after the
scene): the finished frame is copied to a texture, its brightest parts are shrunk to a quarter size and blurred, and
a last pass redraws the frame with that glow added, a light sharpen (each pixel plus its difference from the average
of its four neighbours, clamped to ±0.1 so bright edges get no halo, times `sh` = 0.3; about 20% more edge detail),
slightly more colour and contrast and darker corners, so floodlights, goal frames, boost and the goal fireball glow
(the three scene lights are hemisphere 0.78, sun 0.59 and fill 0.24, about 5% below the 0.82, 0.62 and 0.25 they had
until December 2026: that trim is every setting, the sharpen is Pretty on computers only, because it lives in the
bloom pass); the pitch switches to a per-pixel-lit material with a grass-grain normal map (`fineFloor()`), and faint
beams fall from the floodlights; the scene is still drawn once straight to the screen, the HTML HUD never glows, and
if the copy ever fails the bloom turns itself off for the visit. On every setting the pitch texture has mowing bands
and a pool of floodlight fading to the corners, and the sky has stars (a fixed `Points` cloud). Pretty protects the
frame rate by itself: `fxWatch()` (called from `drawScene()`) steps `fxTier` down when frames stay over 24 ms for 3
s after `autores.js` has already lowered the resolution to 0.7 or less, from 2 (everything) to 1 (no bloom or grade)
to 0 (also no real shadows or fine grass; paint, reflections and glows stay). It never steps back up during a visit,
and picking Pretty again in Settings starts from 2. `lookSync()` switches all of that when the setting changes, and
`glossOn()` is part of each car's `meshKey` and the garage's key, so changing Graphics rebuilds the cars. On Fast
and on phones the same bodies are drawn with the flat Lambert materials, blob shadows and no glows. Nothing about
the look is sent to other players. Bots: practice offers Rookie, Pro and All-Star (`DIFF`); online, the host's
browser runs Pro bots in the empty seats. A party launch (party.js's room `p` + 6 characters, `isPartyRoom`) is
people only: the room's first round is made with `bo: 0`, later rounds keep it, and a host in a party room adds no
bots even if an older page made the round with `bo: 1`; the menu shows Bots fill in locked to No bots with "No bots
in party games" while the room box holds a party code (the saved choice is kept for other rooms). A party of one
plays alone in the arena until someone joins. Bots drive with the same controls and car as players (`botThink` only
sets the car's inputs) and see the ball a reaction time late (`react`); the levels differ only in the numbers in
`DIFF`: reaction, noise, aim, steering, top speed on the throttle, how much they boost, flips (`flip`), going up for a
ball (`up`, `reach`), aerials, pad use, `cover` (how readily one alone drops back instead of diving in), `neat` (how
much it cares to be lined up), `think`, and high balls: `high`, how often a bot reads one, and `late`, how far off its
jump can be. **Rewritten in December 2026, the same brain for practice and for online rooms (Pro there, run by the host).** They
think in the physics ticks (`botsTick`, 60 times a second, a fresh look at the ball's path 30 times a second), not once a frame, so they play the same on a slow
phone. How it works: (1) `takeLook` works out the ball's path for 4 s and how soon every car could get to it
(`ballTime`, `driveTime`, from tables made with the real car). (2) On each team whoever can get there first from the
right side goes (`claim`), the next covers behind it and the last stays deeper; a bot leaves the ball to a person who
is on the way to it. (3) The one that goes picks a spot on the path (`planHit`): for each moment it drives the run-in
in its head (`runIn`, with the car's turning circle and speeds) and takes the best of soon, straight, hard, before the
other side, and never sending it toward its own goal. It steers for a point back along the line of the hit (`leadIn`),
goes round the ball when on the wrong side, and in the last half second goes by its real speed (`lastMetres`), which
is what makes it hit a rolling ball in the middle. (4) `think` (All-Star): before a flip it tries it on a copy of the
car and the ball it sees (`tryShot`) and waits or drives through if that is better. (5) `throughMouth` keeps cars off
the goal posts, where the old ones got stuck for up to half a minute a match. They shoot toward the post away from a
defender, clear out to the side from in front of their own net, pick up pads on the way back when short, and get
themselves unstuck. Over about 60 matches a pairing, each level wins about three in four against the one below, alone
or in teams; Rookie is easier than it was and All-Star much harder. A high ball dropping into their own net (`highBall`: it passes over 6 up on its way in) they meet in
the air (Dec 2026): `savePlan` picks where on the ball's path, the bot gets to the goal side of that spot, waits,
and jumps or double-jumps in time (`riseTime`, from the car's real jump), with boost only to put a miss right; the
best placed bot goes, the next covers a later point and a third plays on. Before a change to the bots, watch a couple
of hundred matches per level with `tests/watch.js` (`SET` tries other numbers): single results swing a lot. `tests/bots.js` checks the levels' order, own goals, packs,
empty goals, cars that get stuck, open goals and that no bot reacts before its reaction time. Each match the bots get random names from `BOT_NAMES` (no two alike, never a
human player's name in the room; the host gives a bot a new name if someone joins with its name). Online the host
sends each bot's name as its position in `BOT_NAMES` (in its `bh` row), so add new names at the end and don't
reorder or remove any. The game loop runs from animation frames; when they stall (the tab is hidden) a 250 ms timer
keeps `step` ticking in 100 ms slices without drawing, so a hidden host's bots, ball and node keep going (browsers
run that timer about once a second in a hidden tab, so others then get its updates once a second) instead of
freezing until the room picks a new host.

**Head-on clashes** (`clash`, December 2026): two cars that hit the ball from opposite sides within 0.13 s used to fire it
at the roof at any speed, because the pushes away cancelled and the lift of each added up. The ball now leaves with
at most 8 to 17 of upward speed (4 to 13 high), by how hard they met; sideways nothing changed. Online every
player's page works out its own touches, so against someone on an older page the ball can still go up from their side.

**Screen and sound** (`tests/screen.js`, on computer sizes). Name tags are placed nearest car first, and each keeps clear
of the ball and of the tags already placed: near ones move up a line, far ones are left out. A ball only a few pixels wide
gets a small marker over it (`#ballMark`). Tag sizes are measured only when their words change, never every frame. The last
ten seconds are red and tick. The Volume slider in the pause menu (computers only) is the same `boostball-vol` setting.
All sound goes through `mix`, a limiter and `master` (your Volume); goal effects are handed `mix` as their `master`. `sfx`
puts anything with a place on its side of the screen (`sideOf`) and shifts repeated sounds a little (`VARIED`), so pass a
position whenever there is one. `nearCar` plays the nearest other car's engine and boost. The crowd (`cheer`) answers goals,
saves and shots and rises as the ball flies at a goal. A 3v3 measures about -24 LUFS at the starting volume, peaks under
-5 dB. Going to another tab silences the game and pauses it against bots (online never pauses). Boost trails, supersonic
sparks and drift smoke are so many a second along the car's path (`BOOST_PUFFS`, `SPARKS`), not so many a frame, so they
look the same on a slow and a fast screen.

**Camera** (`updateCamera`; `tests/camera.js` drives four matches and measures every frame). It is kept inside the arena
at all times (`collideArena`), shake and landing dip included. In ball cam `keepCar` turns the look up or down so your
car is on the screen at the bottom and the ball at the top, clear of the score, and with the ball nearly overhead the
camera also moves back (`camFar`): before, a phone held sideways lost your own car under a high ball. While you are
out after a demolition it stays by the spot, a little higher, and watches the ball (it used to fly out through the
back wall); waiting for a place, it looks from above your own goal. A new start (kickoff, respawn) is a cut
(`camSnap`), not a flight across the pitch. In or beside a goal the camera can be inside the
arena and still have the post between it and your car, so `seeCar` slides it toward the line straight out of the goal, just
far enough to see the car, and never faster than `CAM_GLIDE` when both are by a goal, or it would jump round the post.
`tests/camera.js` drives a car round all four posts for that: a random match gets there too
seldom, and one lucky match passed while about one in seven had the fault.

**Controls:** jump presses are kept with their time (`jumpEdge`) and played back tick by tick (`jumpTick`), so two quick
taps make a flip even when both fall between two frames; everything else is read once a frame (`readInput`). On touch,
Cam and Pause act on the touch itself, because a phone sends no click for a second finger while the first holds the
stick: keep that for any new button used while driving. A thumb can slide from one of Boost, Jump and Drift to another;
`::before` gives the stick and the buttons a wider edge than they show; the first 12% of the stick counts as none.
`tests/touch.js` checks the layout on ten screens and plays with two fingers; `tests/driving.js` checks the taps, that
the same moves come out the same at 20 to 144 frames a second, landings (a tilted car is drawn as high as the turning
body needs, so no wheel dips under the ground) and that the ball never sticks, leaves or gains speed.

**Smoothness:** the physics runs in fixed 1/120 s ticks and each frame is drawn part-way between the last two ticks
(`tweenMark` / `tweenIn` / `tweenOut` around `stepVisuals`, by `acc/H_STEP`), because a frame is rarely a whole
number of ticks long (two, give or take one, at 60 Hz; one or none at 144 Hz; two or three on a laptop at 45 frames
a second), and drawing straight from the last tick made your car and the ball move unevenly even at a full frame
rate. Only the drawing uses the in-between values (your car, the bots this page runs, and the ball; other players'
cars are already moved every frame by `updateRemotes`): the physics, what is sent to other players and what the bots
see are unchanged, so keep any new drawing code inside `stepVisuals` and any new game logic outside it. Each car is
welded into a few meshes when it is built (`joinMeshes` in `buildCarModel`: one mesh per material for the body,
three per wheel) instead of about 42, since every mesh is a separate draw call and is drawn again for the shadow on
Pretty; add new fixed body parts before the `joinMeshes` call and they are welded in too, and give anything that
moves by itself (like the wheels and the boost flame) its own mesh after it. In automated browsers only
(`navigator.webdriver`), `window.__bb` exposes the game for tests. Other players' cars (`updateRemotes`) are carried
on from their last update along the curve they were turning on (`tw`, the turn rate worked out from successive
updates), for up to 0.4 s when an update is late; the drawn car moves at its own speed and closes the gap to that
estimate no faster than `CORR_V`, so a late update makes it glide rather than jump. A host running no bots sends no
`bh`, and everyone then drops the bots it ran before.

**Online on a bad line, and people coming and going (December 2026):** paths, fields and formats are as they were, so
pages from before play in the same room; everything below is worked out on each page.
- **One clock:** `.info/serverTimeOffset` is timed while the page is still loading and came out up to 0.36 s wrong,
  differently for each player. `Net.askTime` asks again from inside the match with a tiny event (`type: 'clk'`, `m: -1`,
  which every page skips; removed at once) that comes back with the server's time: six times after coming in, then
  every 10 s. The quickest trip counts, and a correction is eased in inside `Net.now()`: the room's time never goes
  back, because what the bots remember of the ball (`PATH`) goes by it.
- **Coming in** (`settle`, the first `SETTLE` ms only): people who press Play in the same moment (a party launch does)
  all find the room empty, so the last ones in on a team two or more bigger change sides, a car on someone else's
  kickoff spot takes a free one (`freeSpot`; the host's bots too), and anyone past the room's size is sent back to the
  menu ("That room is full…") or, from Quick match, to another lobby. Someone who has used Switch team is never moved, nor
  the friend they joined (`ch` in their player node, the time they pressed it; older pages ignore it). The window starts when the match
  is first known, because a slow line can take seconds to get that far.
- **Goals wait for the line:** `Net.alive()` is false when the server has not answered this page for 1.5 s. A goal seen
  then waits, with the ball held in the net (`heldV` keeps its speed for the banner), until it answers; if someone else has
  had the ball since, it never happened.
- **Away for more than `LOST` (3 s without an answer)**, and for up to a second after coming back, a page's own touches are
  private (`Net.private`): they are not sent, the room's ball goes before them (`newerTouch`), and no goal counts. If nobody
  else has had the ball by then, it is still theirs. The host that takes the ball over stamps it later than anything the
  quiet page can have sent. So nobody comes back with a ball, or a goal, that only their screen had.
- **Someone goes quiet** (a dead phone; closing the page is seen at once): after `QUIET_BALL` (3.5 s) the host runs the
  ball on, after `QUIET_HOST` (4 s) there is a new host with the same bots, and after 9 s the car goes, as before.
- **Back again:** a page that missed a kickoff sets it up when it returns (`missedKickoff`; the ball used to stay
  invisible until the next goal, also for someone who came in while the menu's own match had just scored), updates older
  than the last one are dropped (a dropped line delivers them all at once, in no order) unless they go on coming for half
  a second, which is a clock that was put right, your own node being cleared up
  after a reload doesn't take your car, and after 3 s without the server you are told so.
- **An empty room:** the relay can close a room and open it again with nothing in it. The host puts the match back as its
  page has it (`Net.putBack`), or goals would never count again.
- **Coming in after the final whistle** counts as neither a win nor a loss (`Net.played`: the match this page saw being
  played). Two touches in the same millisecond go to the lower uid on every page (`newerTouch`).

**Testing online:** `node e63334287a3deaa3/boostball/tests/online.js` from the repo root plays all of that with real pages
in one room (about five minutes; name a test to run just that one; `soak 6 phone 60` plays a match on a bad phone line and
prints how far apart the screens are). It never touches the live relay or Firebase: `tests/fakenet.js` stands in for both
(`NET=firebase` for the second), with lines that are slow, uneven, stall, drop and die, and the top of that file says where
it is a guess at the real server. `tests/onlinekit.js` opens the pages, records what each one shows and compares them.
`OLD=<folder>` puts a page from an older copy of the site in the room as well.

**Turkey Week** (`../events.js`, November 15 to 26, 2026): the ball is drawn as a pumpkin (`drawPumpkin` paints the
ball texture, plus a stem on the ball mesh) and the pitch in autumn grass colours (`drawField`). The ball's physics
and the room data are unchanged. The game reads the one Turkey Week switch on the Back Room page (see `events.js`
below) once, when it loads; it has no button of its own.

**Score** (`points()`): goal 100, assist 50, save 50, demolition 25, shot on goal 10 (was 20) and 2 for every touch
of the ball (`stats.t`; the same car again within 0.6 s is one touch), so a player who is in the play scores without
a goal or a save; the end-of-match table has a Touches column. Touches travel in their own fields beside the stats
(`tch` for a player, `bth` for the host's bots), because a page from before them reads `st` as exactly five numbers;
such a page still shows the old score (no touch points, 20 a shot) until it reloads. It has Spanish
(`boostball/es.js`, through `../lang.js`; EN | ES switch under Settings): menus, settings, controls, match calls,
feed, results, pause and the Kit; team colour names are translated where messages are put together (`TN()`), only on
screen (the room still sends ids and names, never translated text), and the cosmetics' own names and descriptions
come from `../cosmetics.js` and stay English. The two rows of menu buttons under Length
wrap when their words don't fit (`.solo2 .btn` is never narrower than its words): Spanish is longer than English.

**Leaving a ranked match early** (search for `ffKeep`): leaving an online match that is under way (after the first
kickoff, before the final whistle, and only once you've been in the room 30 s) while your team is losing or tied
counts as a loss in Elo (`../elo.js`) against the other team, and each player on the other team gets a win against
you. Your own page keeps `boostball-forfeit` (`{ id, uid, opp, at }`, the match's own Elo id) in localStorage while
you're at stake, about once a second and on `pagehide`, and clears it when your team goes ahead or the match ends;
Leave / Menu reports it straight away, and after a closed tab or reload it is reported the next time Boostball opens
(within 7 days, skipped if another account is signed in). The other team's pages notice the player's node go
(`onRemoteLeft`, or 9 s without updates) and report the win once that player hasn't come back for 20 s, so a short
Wi-Fi drop that reconnects doesn't count. Leaving while your team is ahead changes nothing. Like all Elo it is
self-reported, so it isn't cheat-proof (clearing site data skips your own loss, but not the other team's win).

**Joining a match you're already losing:** if the match was under way with your team behind when you joined (worked
out in `joinRoom` from the round it reads, kept in `lateDown` as `{ key, team }`, nothing saved), losing it costs no
Elo: `endMatch` doesn't report the loss and the end screen says so ("You joined while your team was losing, so this
loss costs you no Elo.", only when the match would have been rated), and leaving it isn't a forfeit. A win from
there is rated as usual. It covers that match only (the next match in the room is rated normally), not a tie at the
moment you joined, and only while you stay on the team you were put on. The other team's pages are unchanged: they
still rate their win against everyone on your team.

**Ranked wins (December 2026):** an online match with one player on Ranked and another on Unranked is ranked for
both. Every player sends their own choice in their player node (`rk: 1` when Ranked, nothing when Unranked, so a
page from before this counts as unranked and nothing changes against it), and a match with anyone else in it who
chose Ranked (`othersRanked`: real players only, bots have no say) is ranked for everyone in it, whatever their own
switch says: `rankSync` tells `../stats.js` (`BackRoomRanked.match`), so goals and wins count and the switch shows
Ranked for as long, the feed says "Ranked match: another player chose Ranked" once to a player on Unranked, and
every rating report passes `ranked: true` (the final whistle, your own forfeit, whose saved record keeps it as `rk`,
and a win against an opponent who left, by what that opponent had chosen). With everyone on Unranked nothing counts,
as before, and back on the menu the switch shows the player's own choice again. Checked with two pages in one
private room on the real database (Ranked and Unranked: both rated, the Unranked page told once; both Unranked:
neither rated; one flips to Ranked mid-room: the other follows within a second).

**The first picture (`warmUp`, December 2026):** drawing the arena for the first time makes about 40 graphics
programs, which froze the menu for up to a second on a slow laptop; while `cold`, nothing is drawn and a few
materials are made ready each frame instead (`SLICE` ms of it), the garage's car first, or in the background where
the browser can. Pressing Play ends it early. `AutoRes.hold` keeps those busy frames from lowering the resolution.

- **On your own** (`boostball/solo.js`, loaded just before the game; Dec 2026): training, the tutorial and the
  season against bots. It gets what it needs from `SOLOAPI` in the page and never touches the physics: it places the
  car and the ball, holds the ball (`ballHold`: 1 = car and ball wait until the player's first input, 2 = the ball
  hangs until it is touched) and watches (`SOLO.tick`, `touch`, `goal`). If the file doesn't load, its buttons are
  hidden and the rest works. Nothing in it runs online.
  - **Training**: `DRILLS`, four kinds (striker, goalkeeper, aerial, wall) × three levels × five shots. A shot is
    where the ball starts, its speed, and where the car starts, so every attempt is identical; `secs` is the time
    limit. 100 points on the first try, then 60, 40 and 20; a skipped shot is 0; one, two or three stars at 100, 300
    and 450. Runs inside free play with one tank of boost per attempt. R (or the panel's button, or the D-pad)
    resets, N skips. When changing a shot, check that it can be made: all 60 were, with a scripted driver.
  - **Tutorial** (`TOUR`): seven steps, each done by doing it, worded for keys (as the player has bound them), a
    gamepad (Xbox or PlayStation names) or touch, whichever was used last (`inputKind()`). The strip on the menu
    offers it only to a browser that has never played, and not on an invite link; the button is always there.
  - **Season**: a league of six made-up clubs (yours and five from `CLUBS`), then semi-finals and a final for the
    top four. You meet the clubs from weakest to strongest; `POWER` and `levels()` turn a club's strength into which
    of the three ordinary bot levels it fields, so bots are never changed for it. The other games of each round are
    worked out from the clubs' strength (`play()`). Leaving a match leaves it unplayed. Three leagues; winning a cup
    suggests the next one.
  - **Saved** in this browser: `boostball-training` (`{v:1,best:{'striker-1':420}}`), `boostball-tour` (`no` or
    `done`), `boostball-season` (described above `LEAGUES` in the file; anything unreadable starts a new season) and
    `boostball-len`.
- **Goal replays** (search for `RP_BEFORE`, December 2026; matches against bots only, `rpOk`): while the ball is in play every
  other physics tick is written into one ring buffer (`rpWrite`, six seconds, no memory made per frame): the ball, and each
  car's place, turn, boost and demolition. About 2.2 s after a goal (`rpDue`; later while a goal effect is still running) the
  picture dips to black and the last seconds before it are shown from behind the shot (`else if(RP.on)` in `updateCamera`),
  slowed down for the last half second, with the scorer and the shot's speed in `#rpTag`. Jump (`A` on a pad) skips it; a jump
  held since before it, or the one that closed the pause menu, does not. `rpIn` and `rpOut` put the recorded places into the
  cars and the ball only while a frame is drawn, so nothing of the match itself changes. `R.ko` is pushed on while it runs, so
  the clock and the kickoff wait; a goal that wins at 0:00 or in overtime is shown before the final whistle. Online, free play,
  training and the tutorial have none. It is drawn by the game and has nothing to do with `../replay.js`, which films clips.
  Tests: the three rules on it in `_tests/games/boostball.mjs`, and `tests/camera.js` measures its camera.
- **Match length and overtime**: against bots a match is two, three or five minutes (`boostball-len`, five unless
  changed), and level at 0:00 the ball is played until it lands, then overtime starts with a new kickoff. Online
  matches stay at four minutes and go straight on into overtime, because a room can hold a page from before this: it
  would cut a longer clock to four minutes (`sanitizeRound`) and not know about the kickoff. Against bots every goal
  also counts as a shot; online keeps the old count, where a ball walked over the line may not.
- **Gamepads**: `padPoll()` reads the pad once a frame for both the match and the menus (`padMenu`: stick or D-pad
  to the nearest button, A, B back, Start resume). A button still down when a menu closes is ignored until it is let
  go. In a match the D-pad is the four quick chats; in free play and training up resets and right skips.
- **Draw calls**: the 34 pads are three meshes and six orbs (`padTops`: a used small pad darkens its own stretch of
  the vertex colours), and an ordinary wheel is one mesh (`wheelOne`); kit wheels keep their three parts, each with
  its own material.

**Touch layout of the match screen:** `#feed` (goals, saves, quick chat) goes down the left under the pause button on
touch, three rows at most (two on a very short screen), because on the right it lay over the score, the clock and the
boost dial; computers keep it top right. On a sideways phone (`max-height:420px`) the boost dial sits in the top right
corner and shrinks with the height (`calc(100% - 242px)`), so the Boost button never covers the number. Upright, the
"Waiting for players" line wraps below the hint, and in the results table the MVP tag may drop to a second line.

**Keys that never stick.** A Mac doesn't send the `keyup` of a letter or arrow pressed while Cmd is down, so letting go of Cmd lets go of
every held key too (`letGoKeys` in `index.html`), the same as leaving the window does.
