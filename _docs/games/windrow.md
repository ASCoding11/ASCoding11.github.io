# Leaf Sweep

`e63334287a3deaa3/windrow/` · [All notes](../../README.md)

Leaf Sweep (Back Room; first called Windrow, and the folder, the `WR` name in the code, the save key `windrow:v1`,
`keybinds:windrow` and the stats name keep that), a calm single-player first-person game about clearing autumn
leaves out of five walled gardens, with three other stories set in other places (three.js: the site's own r187
build, `/lib/three/r187/three.min.js` with its r128 layer, then `../autores.js`; no Firebase and no rooms, except
`stats.js` for play time; no ads). The page is `index.html` (markup, styles, HUD and menus) plus plain scripts in
`js/`, loaded in this order: the story files (`story-main.js`, the Walled Gardens written as a plan: every area,
wall, prop, colour and its scenery; then `story-gull.js`, `story-brook.js` and `story-lantern.js`, the three other
stories), the drawing kit (`surfaces.js`, `parts.js`, `plants.js`, `places.js`; see **The look** below), `world.js`
(the engine: it builds whichever story's plan is active, its collision grid and everything that stands still),
`leaves.js` (the leaf simulation and its drawing), `audio.js` (every sound, made in code), `hands.js` (gloves,
sleeves and the motor housing the blower and the vacuum share), `grab.js` (the right hand sweeping leaves up and tipping them into the sack), `models.js` (sack, rake,
blower, finder beams) and
`game.js` (player, tools, money, HUD, menus, saving, the frame loop); `es.js` is its Spanish. Everything is drawn
and textured in code; nothing is downloaded.

**The start.** A new player stands on the doorstep of a garden house in the Front Yard (8 x 7 m of buried lawn with
a stone path, one bin, low walls and a closed gate) with only their hands. It is a sixth area, `WR.AREAS[5]`
(`WR.YARD`), added after the first five so the numbers in older saves keep their meaning; `WR.ORDER` is the order
areas are listed in. Its leaves lie 1.5 times thicker (`dense`), and clearing it to 100% opens the gate to Gatehouse
Court by itself, free. The screen shows a crosshair, the sack and the acorns, and one line of instruction at the
bottom middle (`hintText` in `game.js`: hold to gather; sack full, empty it in the bin, with a bouncing marker over
the bin; spend acorns in the shed; bought the rake; the gate is open), one at a time, each gone when done.
Everything else appears when it first matters (`hudStatic`): percent cleared and the shed after the first sack is
emptied, the tool bar with a second tool and only with tools owned, garden names, the Gardens tab and map, gate
signs and the finder button once the court is open. The shed lists the sack, hands and rake at first and the rest as
they become useful (`shedShows`). `state.seen` remembers which lines have been shown; a save that already has the
court open skips them all. A short card at the start says what the game is and to pick up the leaves at your feet
(`#intro`, gone after the first grab, and never shown with a notification).

**Grabbing:** each click or tap picks up the leaves in a small circle where you look (`GRAB_R` in `game.js`: about
0.2 m across at first, so one to a few leaves; the circle is drawn over the leaves), at most one grab every 0.18 s,
and never more than one for a click or tap however long the button is held. Bigger handfuls (the upgrade id `hands`,
so older levels carry over) widens the circle in four steps, and kneeling (the knee pads) makes it 1.41 times wider,
twice the leaves. Steady hands (`hold`, which kept grabbing while the button was held) was taken out of the shed:
`up.hold` stays in the save but is always 0, and a save that had it gets its 120 acorns back once on loading (with a
notice when play starts).

**What a grab looks like** (`grab.js`, `vm.grab`; December 2026): **one hand picks up, always the right one; the left
keeps hold of the sack.** Arjun turned down a scoop with both hands, and then a sweep with a palm-up scoop, and asked
for the way real people do it. So it follows a recording of a person picking something up (`pickUp` in `motionkit`): the
head goes down and forward with the hand, the hand is on the ground only a moment, and both come up together.
- **You squat down.** `lean` moves the garden's camera (after `movePlayer` has set it) to `NEAR` (1 m) from the circle,
  looking down on it at `DOWN` (62 degrees) or as steeply as you already look, with the circle in the middle of the
  screen; aiming itself is not touched. It never goes through a wall (`free`), stays down while you keep clicking, and
  comes up after, whatever is in hand. This is what makes the arm look right: before, the hand touched leaves nearly 2 m
  away, so the arm had to look 2 m long. On the farthest leaves the eyes move at up to 6 m/s; don't make it quicker.
- **The hand** comes down from above with its fingers spread, rakes back towards you and closes on a clump, comes up (a
  few leaves slip off, copies only), goes into the mouth of the sack, opens there and comes out empty. About 1.5 s for one
  click, in parts (`LONG`, `REACH` to `BACK`). Its poses on the ground turn with the view, so it looks the same however
  steeply you look. The fingers of the open glove are shaped apart (`openGeo` in `hands.js`) and come together as it closes.
- **The arm** (`reachArm` in `hands.js`, `bendArm` in `grab.js`) is one sleeve on a chain of bones, from the cuff round
  the elbow to a shoulder off the picture. Arjun turned down a straight tube ("so weird") and then an arm with an elbow
  that was still far longer than a real one ("way too long", "hyper unnatural"). So `FORE` and `UPPER` are a real arm's
  lengths beside the glove (29 and 30 cm); **never lengthen them**: when the hand is out of reach the shoulder follows. The
  model is the recording seen from the person's own eyes: the forearm comes up short from the bottom of the view, the
  elbow is at or below its edge, and the hand is in line with it (on a tall phone it leaves by the right edge). The wrist
  turns `limit` at most: past that the hand comes round about what it holds. Locker outfits: `parts` in `locker.js` must
  copy `skinIndex` and `skinWeight`, and what an outfit hangs at the wrist lies along the forearm. Check outfits 8, 9 and
  10 (wide cuffs) after any change to the arm.
- **It is only a picture**: which leaves are taken is settled at the click. They lie where they are until the hand comes
  for them and count as it closes, about 0.6 s after a click, a little later (at most 1.2 s) if the hand was at the sack.
  `step` in `leaves.js` draws them in (`vm.grab.target`: `rake`, how far the hand has closed, for how long, and where its
  fingers are), and `onGone` in `game.js` hands each one to `vm.grab.arrive` with where it lay, so it carries on from there
  in its own shape and colour (up to 52, 24 with plain shapes).
- **No click waits for the picture**: while the hand is on the ground another click adds a rake and the clump grows (up to
  `GATHER`), and while it is at the sack it hurries and goes straight back down.

A handful of a few leaves is drawn bigger and brighter (`few`), or you would hardly see it. The glove closes with two morph
targets (`grabber` in `hands.js`); a look that swaps its shape must keep `morphAttributes` (`parts` in `locker.js`). On
a tall phone screen the hands and sack stand farther off and closer together, so that both are in the picture.
`Leaves.coming()` is what is on its way into the sack, so quick clicks can't overfill it. A story's tool still sends
leaves to `ctx.bag` with `X.toBag`.

**Bins:** with anything in the sack, standing within `BIN_R` (3.2 m) of a bin's middle (it is 1.4 m across) shows
the prompt (`#hPrompt`: the Use key, E, and "Empty your sack"; on touch the gold `#tAct` button instead); Use or
that button empties it, and so does a grab when the sack is full. The opening card, then the prompt, then the hint
share one spot in `hud()`: keep them as one if / else if / else, or the prompt and the touch button vanish.

**Rake:** when bought it only pulls; Rake push (`rakePush`, 60) turns it round, and R or the Push/Pull button
switches (`state.rakeMode`). Older saves keep what they had: one that owns the rake gets Rake push, so nobody loses
pushing. A scripted player clicking 2.5 times a second empties its first sack in about 35 to 50 game-seconds, buys
the rake (50) at about 2 to 3 minutes and clears the yard in 5 to 6.5 minutes; it clicks wastefully, so a careful
person may be faster and a new one slower.

**Captains** (`../captains.js`, `BackRoomCaptains.may(false, 'gardens')`, or `?gardens=1` on localhost or in an
automated browser) find every gate open for that visit (in every story), so any garden can be tested at once;
nothing is saved, no acorns or upgrades are given, and the gardens still count as locked in the save.

**The garden** is flat, about 61 x 53 m, on one grid of 0.25 m cells (`WR.CELL`, 248 x 216; the plan in
`story-main.js` is written at full size and every position is then multiplied by `WR.S` = 0.8, so the gardens are
small and the leaves lie thick): `solid` blocks the leaves and `pblock` the player (the same everywhere in the
Walled Gardens; a story can have water only the leaves float on, or a net only the leaves meet), `gtype` is the
surface (lawn, paving, decking, gravel: how far a leaf slides), `inlet` marks mulch-chute cells, `areaOf` says which
garden a cell belongs to. The five big gardens are the first entries of the areas in `story-main.js` (`WR.AREAS` is
the active plan's list) (Gatehouse Court, Orchard Walk, Lily Terrace, Glasshouse Row, Maze Lawn) with their gate
cost, the garden that must be half cleared first, the bonus and the reward for finishing (sprint, kneel, higher
jump, chutes that draw leaves in, a gold rake); bins, chutes, gates, trees, hedges and benches are lists just under
it in the same file, and `WR.buildGrid` in `world.js` turns them into the grid, so moving a prop means editing its
list only. Its last step, `seal()`, proves every leaf can be cleared: with all gates open it finds the cells a
player can stand in, and any free cell with no standing spot within 2 m in a clear line (a slot behind a bench, say)
is made solid, so neither leaves nor feet can get into it (5 cells with the present props; about 18 ms at load).

**Leaves** are real objects, never removed by pointing: each has a place, a speed and a tumble, and leaves the
garden only by being carried to a compost bin in the sack or by reaching a mulch chute. To stay cheap, resting
leaves are asleep and cost nothing; each leaf sits in one grid cell (a linked list per cell), so a tool only visits
the cells it reaches; and leaves do not collide one with another: a cell is a stack (each extra leaf rests 1.4 cm
higher), a cell with 26 leaves turns sliding leaves away (40 for falling ones, about 56 cm) and a leaf near the top
of a stack 5 taller than a neighbour slides off onto it. A leaf never moves more than 0.22 m in a step and its new
place is rounded to what the arrays hold before the wall test, so nothing gets through or into a wall. That is what
makes heaps against walls and rows in front of the rake. `Leaves.blow` is the blower (a cone, whose direction must be 1 long; force falls with
distance and with angle off the middle, 13 rays stop it at walls, leaves low in a heap are sheltered), `rake`
carries the leaves under the head along with it, `scoop` sends the nearest leaves in a ring to the sack (they need a
clear line from the player, except a garden's last 6 leaves, so none can be stranded behind a bench), `kick` is
walking through them and `pull` the Draught grates reward. A leaf is two triangles: a flat card with one of four
leaf shapes (beech, willow, maple, oak, each with its veins and a fold) cut out of it (alpha test) by an atlas drawn
in the page (512 px, 256 with plain shapes), tinted per leaf and, except with plain shapes, lit as if it were folded
along its middle. They are drawn as instanced meshes, one per garden and leaf shape (20 draw calls); each mesh keeps
its leaves in the order of the 4 m tile they started in and only the tiles where something moved are sent to the
graphics card each frame. On top is one see-through 'litter' sheet whose opacity comes from a texture with one pixel
per cell, so cleared ground looks clean about a second after its leaves go.

**How many leaves** is the quality setting, in leaves per square metre of open ground (`WR.QUALITY`): Low 14 (27,600
leaves in the whole garden), Medium 24 (47,300), High 40 (78,800); Medium and High have a real shadow map from the
low sun, drawn once (nothing that casts a shadow moves, except a gate opening), and Low has soft dark patches under
the trees instead. Colours are written as screen colours and lit in linear light (`WR.lin`, sRGB output, ACES tone
mapping), so any new colour or canvas texture must go through `WR.lin` or be marked sRGB. Phones start on Low,
computers on Medium. Measured: with a fully upgraded blower sweeping through leaves the simulation costs 0.4 / 0.5 /
0.8 ms a step (1.4 / 3.0 / 2.8 ms at 4x CPU slowdown), with up to 2,800 leaves awake at once; looking across the
first garden draws about 135k / 351k / 417k triangles in 66 to 89 draw calls (before the December 2026 rebuild of
the models: 103k / 144k / 209k). Not measured: the cost of the cut-out leaves overlapping on a real phone's graphics
chip (the test machines have none). `autores.js` lowers the resolution first; if frames stay slow for 8 s after that
and the player never chose a setting, the game drops one leaf tier itself and says so. An area's leaves are worth
the same in total at every tier (`units`; fewer leaves are each worth more), and the sack and the hands are measured
in quality-free units too (an area's `leaves` number is its size in sack units; `Leaves.fill` is what one leaf
takes), so progress and prices do not depend on the setting. Changing the setting scatters the leaves that are left
again and keeps each garden's percent.

**The look** (rebuilt December 2026: only what is drawn changed; the grid, the leaves, prices and saves were checked
to be the same, old page against new, in every story). `surfaces.js` (`WR.surf`) draws its pictures once on the
graphics card when the page opens, a few a frame while the title is up and only as the driver finishes their shaders
(`more`; pressing Play at once draws the rest in one go): a stack of eighteen tiling surfaces (brick, rubble,
ashlar, slate, planks, bark, cloth, metal, grass, gravel, soil ...), each with a bump, a light-and-dark and a wear
part. One material (`skin`) wears any of them, picked per corner by the vertex attribute `aL`, so a whole garden's
walls and props are still one mesh, and it adds weather by world position (moss, damp feet, stains). It also has the
ground (one material for every kind, with soft edges where grass meets gravel), leaves on cards, the sky, water, and
window glass with a small room behind each pane. `parts.js` is the `Builder` every story draws with (boxes with
eased edges, lathe-turned shapes, pipes, leaf cards); a box or a ball still works from an old story, and its surface
is guessed from its colour unless `B.as('timber')` or the like says. `plants.js` makes trees with real limbs and
crowns of leaf cards, hedges, climbers, grass and flowers; `places.js` walls, piers, roofs, houses, sheds, gates,
bins, nets and the rest. `hands.js` makes the gloves as one smooth skin over soft shapes (padded cream cloth with
green fingertips and palms, a red cuff and a leaf sewn on the back: keep them plain and plump, because an earlier
tan leather pair with knuckles and seams looked like bare, scarred hands), in two poses (open, and closed round a
handle; `hold` puts a closed hand on a handle and leads its sleeve to the elbow).

**Loading and speed (December 2026).** The gloves are the one shape that takes long to work out and is not on the title,
so `hand()` in `hands.js` hands out an empty geometry (with every attribute a glove has, so the shaders built under the
title fit) and `WR.fillHands` fills it: one a timer tick once the title is drawing, all that are left in `resume()`, and
in `locker.js` before it dresses a glove. Anything new that reads a glove's vertices must call `WR.fillHands()` first.
A glove made from another one (`grabber`, which copies the open glove) needs a job of its own after that one's: without
it the picking glove was missing in play, with only its sleeve showing.
Under 20 pictures a second `frame` in `game.js` runs `update` two or three times a picture (0.05 s at most each, 0.15 s
in all), so walking, leaves and the clock keep their speed; at 20 and over nothing is different. While a menu is up over
the game `AutoRes.hold(true)` stops `autores.js` judging the undrawn frames. The litter sheet's texture is sent to the
graphics card only when it changed. `renderer.debug.checkShaderErrors` is on only on localhost.

**Fine or plain:** `WR.fine` is decided once, when the page opens: false on phones and on Low, which get plainer
shapes (about half as many triangles), so a change of graphics shows its shapes the next time the game opens. If a
computer takes the graphics card away and gives it back, `WR.surf.redo` draws the pictures again. The blower shows
wind streaks and lifts and tumbles leaves; landing from a jump throws leaves up and out, with a burst of loose
leaves and a sound when it is a real heap; a rake stroke ends with a thump and a puff of crumbs; emptying the sack
pours leaves into the bin; buying something pulses the HUD; 100% is a warm flash, falling leaves and a fanfare.

**Tools and money.** Hands and sack, a rake (a stroke reaches out lifted, then drags back along the ground, so it
pulls) and a blower (it pushes). Acorns come from leaves: at a bin when the sack is emptied (20% more for a full
sack) or at once at a chute.

**Never stuck:** in every story, once every open garden is 100% clear and no gate that may be opened is affordable
(acorns spent in the shed can leave a player short), the cheapest such gate opens by itself, free, with a line
saying so (`keeper` in `game.js`, checked every 2 s, so a save that is already stuck is let through a moment after
it loads). It was in `story-kit.js` and Millbrook only until December 2026; the Walled Gardens, Gull Point and the
Lantern Fair had none. `UP` in `game.js` is the shed (nine upgrades and their prices) and the arrays under it are
what each level does; the models in `models.js` change with them. The leaf finder (F, or by itself when under 3% of
a garden is left) lights the 8 nearest leaves of the garden you are standing in, and the journal map draws a dot for
every leaf on the ground.

**Stories.** The game can hold more than one story. Each is a plan, `WR.PLANS.<id>`, in its own `js/story-<id>.js`,
loaded before `world.js`; the engine reads only the active plan (`WR.PLAN`) and knows nothing about any one place,
and the original game is the story `main`, which plays, looks and saves exactly as before. Which story runs:
`?story=<id>` in the address if that plan is loaded, else the one last picked (localStorage `windrow:story`), else
`main`. Once more than one story is loaded and the Walled Gardens' Front Yard is clear (or another story has been
played), the title shows the story's name and a Stories button: a list of every story with its premise and progress
(New, a share cleared, or All clear), the one being played marked; picking one remembers it and opens the page again
with `?story=<id>` behind a short cover. A plan gives the grid size, ground types (texture, how far leaves slide),
areas, gates, bins, chutes, trees, hedges, benches, walls, its own solid shapes (for the leaves, the player or both:
water only the leaves cross, with a current that carries them; bridges), the light, fog and sky, the title camera
and its scenery (`draw`). It can add up to two tools of its own (keys 4 and 5, a slot, the touch Use button), shed
upgrades (and hide built-in ones), things to use with the Use key (held ones fill a bar), a line on the HUD, hints,
nets that take leaves until they are full and are emptied by hand, leaves held off the ground until something lets
them go (a tree, a bird), things placed during play that block the leaves, the player or both (a block that would
cut off any ground closes that ground too, so `seal()`'s promise holds), changes of light during play, its own
sounds, and code run every step or when an area is cleared or opened. Every story file only defines its plan and its
Spanish (with `BackRoomLang.add`); `STORIES.md` lists every field and hook, with a tested example.

**Saved data:** the Walled Gardens keep one localStorage key, `windrow:v1` (JSON): `acorns`, `earned`, `up` (upgrade
levels), `unlocked` and `done` (per garden; six entries now, and a save with five is given the yard, open, as the
sixth), `rewards`, `bagUnits` (what is in the sack, per garden) and `bagFill`, `gone` (share of each garden
cleared), `tool`, `tut` (no longer used), `seen` (which instructions have been shown), `pos`, `secs`, `binFill`,
`set` (look speed, volume, quality, flipped look, whether the player chose the quality), and `leaves` with
`leafMul`: for each garden that has been touched, a base64 string of two 16-bit numbers a leaf (centimetres from the
corner of the garden; 65535 = gone; 65534 and a holder number = held off the ground, in other stories), about 250 KB
at Medium and 420 KB at High once every garden has been disturbed; a leaf saved against a wall is stepped back out
of it on loading. An untouched garden saves an empty string and is scattered again from its seed; a garden with no
leaves left saves an empty string too (its `done` and `gone` say it is clear). Every other story saves under
`windrow:v1:<id>` in the same shape, plus `story` (what its own code remembers) and `nets` (what is in each net);
its first save starts from its plan's `start` and takes the settings from `windrow:v1`. A part of a damaged save that isn't what
it should be (a word for a number, a list for a group) starts again as in a new save of that story, and the rest is
kept (`kind`, `take`, `numbers` and `level` in `game.js`; the wind in `story-gull.js`). It saves 8 s after a change,
on pause, and when the tab is hidden or closed. Keys are rebindable (`keybinds:windrow`, shared by every story; keys
4 and 5 for a story's own tools); `autores.js` keeps its own scale; play time counts for every story under
`windrow`. It is not in `account-nudge.js`'s KEYS, so it does not follow a Google account to another device, and it
has no row in `leaderboard.js` or `miles.js`.

**Touch:** `body.touch` is set on the first touch and shows `#touch` (left stick, Use, Jump, Run and Kneel once
earned, a context button for bins and gates, and finder, journal and pause top right); the tool slots at the bottom
(three, or up to five in a story) are tappable on any device; on a phone held upright a bar of four or five moves
left, clear of the Kneel and Lift buttons. Portrait and landscape have their own positions in the style block; a
drag on the view or on the Use button looks around. `WR.test` at the bottom of `game.js` is only for test scripts
(start without a click, step the simulation, hold the tool, a simulation benchmark); nothing in the game calls it.

**Controls.** Controllers go through [controls.js](../site/controls.md) (`PAD` in `js/game.js`, read at the top of every
frame): RT works the tool in hand, LT is its second action (rake push or pull, or a story tool's own), X is E, A jumps,
B kneels, LS runs until the stick is let go, LB and RB change tool, Y is the leaf finder, View the shed. A story's words
name them through `ctx.pad` (`{rt, lt}`, or null without a controller) and `introDo(touch, pad)`, where `{k}` in the
text is RT. `setTouch(true)` goes back from the touch layout to keys and mouse: a W, A, S or D press or a mouse click
does it, so a laptop with a touch screen is not left without its mouse after a tap. The stick has an invisible rim
(`#tStick::before`), so a thumb that lands just beside it still walks. Held keys let go through `Controls.letGo`, and
leaving the page pauses on computers. Test: `node _tests/controls.mjs windrow`.

**Weekly Garden (`js/story-weekly.js`, story id `weekly`):** a new garden every week, the same for every player,
made in code from the week's number (weeks start Monday 00:00 UTC; `WEEK0` in the file is the first Monday counted),
so nobody builds it by hand: a 3 x 2 or 2 x 3 grid of walled plots 11 to 15 m a side, a path through five of them
(the five areas, each gated into the next; clearing the first opens the second free, the rest are bought), a cottage
in the sixth, and per area its ground, leaf colours, name, a bin in a corner, chutes, trees, a bench, sometimes a
hedge, and one pond; one of four lights and a place name from a list of 16 (each once before any repeats). It is
built with `story-kit.js`, which is now loaded right after `story-main.js` so the weekly story is second in the
Stories list. When the page loads with a weekly save (`windrow:v1:weekly`) from another week, that save is removed
first, so every week starts fresh (`story.week` in the save). The HUD chip shows the play time and how long until
the next garden; the time to clear all five areas is kept in localStorage `windrow:weekly` (`{ w, t, n, last }`:
week, seconds, weeks cleared, last week cleared), on this device only, with no leaderboard. `?wk=<n>` on localhost
or in an automated browser plays week n for testing.

**Gull Point (`js/story-gull.js`, story id `gull`):** A lighthouse keeper's garden on a windy headland: Keeper's
Yard (cobbles), Kitchen Garden (gravel, beds, three grates), Signal Lawn (turf, flagstaff, hut, two catch-nets) and
The Lookout (round the lighthouse at the tip), each gate opened free by clearing the garden before it (or bought:
60, 240, 500, once the one before is half clear). The wind comes in gusts (calm, build, hold, fade): a front crosses
the garden at 12 m/s (`GB`, a ring of the gust's strength 20 times a second, read with each cell's delay). Shelter
is a grid worked out once per wind direction (spread over frames while it is calm) and again near a hurdle: for each
cell how open it is and which way the wind runs there, turned along walls. The push on a moving leaf
(`WR.leafHooks.force`) is a lookup and a few sums; leaves are woken a batch a frame near the player (only the top
four of a stack, all of them in the first gust), up to a cap by quality (800 / 1150 / 1600 awake), which comes down
to 45% while moving the leaves takes over 5 ms a frame. The schedule comes from a seed per gust (`makeCycle`); calm
spells shorten and gusts strengthen as more of the point opens; at the Lookout the direction swings every two gusts.
Hurdles (tool 4, upgrade `hurdles`: 3 / 5 / 8 for 80 / 180 / 360) are 2 m panels on the 45-degree grid, placed with
`WR.block` and refused if `WR.strands` finds anything they would shut in. Barometer (`glass`, 45) shows the next
gust. The look moves from day to golden (Signal Lawn done) to dusk (Lookout done); the story ends when the lamp is
lit at the lighthouse door.

**Saved data:** its own save `windrow:v1:gull` (same shape as the main one, plus `nets` and `story`): `story` holds
`v`, the gust count `wk`, the time into the gust `wt`, the gust itself `wc` (`c` calm, `b` build, `h` hold, `f` fade
seconds, `S` strength, `d` direction in degrees, 0 = blowing east), `lk` (the gust the Lookout opened on), `rest`
(calm seconds left after the Signal Lawn), `still` (no more wind), `hs` (hurdles: `[x, z, angle 0..3]`, up to 8; on
loading any that would shut something in are dropped), `lit`, `said` (lines already shown), `pens` and `dir`. Test
hook: `WR.gull` (`wind`, `HS`, `cells`, `field`, `V`, ...).

**Millbrook (`js/story-brook.js`, story id `brook`, save `windrow:v1:brook`):** an old mill's water garden that
reopens at the weekend, in four areas each opened from the last (Mill Yard; Willow Bank, 120 acorns after half the
yard; Lily Ponds, 380 after half the bank; The Weir, 800 after half the ponds), about 11,700 / 20,000 / 33,300
leaves at low / medium / high. Moving water is the conveyor: each area's water runs into its own net (`kind: 'net'`
chutes made from `NETS`, with a live `cap` worked out from `capU` in sack units, 45 / 40 / 110 / 140, so a net holds
the same share at every quality; Deeper nets, 160 / 400 acorns, make that 1.5x / 2x), and a full net blocks so the
leaves raft up behind it until it is emptied at its posts for acorns. The currents are worked out on the grid in
`paintWater` (channels follow smoothed centre lines, faster in the middle and nudged off the banks; ponds use the
shortest way through the water to their net, so every water cell leads to its net) and handed to the engine in
`applyFlow` (`WR.curX`/`curZ`, `WR.flow`). The story's leaf hook (`WR.leafHooks.force`) slows leaves raked or blown
onto the water and queues floating leaves behind a crowded cell (6 a cell, 14 at most) so they raft instead of
stacking; its `tick` wakes leaves held on moving water once their way on is free (an eighth of the water cells every
0.25 s). The Lily Ponds are still (`kind: 1`) until the sluice by the lower pond is opened (a held prompt), then
they drain to the pond net. The story's tool is the long-handled net (upgrade `pole`, 150, tool slot 4: Skim fishes
floating leaves into the sack from the bank, Push shoves them on); the blower is the normal purchase. Saved in
`state.story`: `sluice`, `poleMode`, `raft` (the first leaves have reached the mill net), `full` (bits for nets
already announced as full) and `look` (1 once the ponds are clear: ducks on the ponds; 2 at the end: dusk); what is
in each net is the engine's `state.nets`. `sealKeep` keeps every water cell whose current leads to its net, so the
seal closes no water and no floating leaf is stranded. If every open area is clear and the next gate costs more than
the player has, the keeper opens it, so the story can't soft-lock. Everything is drawn and sounded in code (one
water mesh with one shader: ripples that run with the current, sky colour, foam; willows of swaying strands; the
mill, the wheel that turns with the race and stalls as its net fills, the sluice, bridges, stepping stones, lily
pads, reeds, lanterns, ducks) and its Spanish is in the same file (`BackRoomLang.add`).

**Lantern Night (`js/story-lantern.js`, story id `lantern`, save `windrow:v1:lantern`):** Ashby Green, a made-up
village, on the evening of its lantern walk. Four areas are cleared in order while the light goes: the Churchyard (9
x 9.5 m, the start: one old chestnut, a lych gate, headstones, a chest tomb, a stone cross, lanterns on iron crooks
along the path), Fair Field (15 x 16 m: four stalls packing up under striped awnings, bunting and strings of bulbs
over the aisle, hay bales, pumpkins, a fair organ that plays until the field is clear, a sycamore and a maple), the
Old Orchard (15 x 16 m: seven apple trees with red apples, crates, a ladder, a wheelbarrow) and Bandstand Green (30
x 15 m: four limes round an eight-sided bandstand, park lamps, the finale). Clearing an area opens the next for free
(the churchyard's gate has no price at all); the orchard (160 acorns) and the green (380) can also be opened early
once the area before is half clear, so the order cannot shut anyone out; the walk starts when the last area is
clear, whichever that is, and an area cleared out of order says what is left (`clearSay`). Rewards: the boots
(sprint), the drawing grates, the kneeling mat, then the walk itself. A new save starts with the hands and the rake
(pull and push); the shed adds the **leaf vacuum** (220, once the fair is open), Bigger hopper (140, 380) and
Stronger suction (160, 420), and shows the blower only once the orchard is open.

**Trees still holding leaves.** Fourteen trees each hold a share of their area's leaves from the start (holder 100 +
the tree's number in `TREES`: the chestnut 30% of the churchyard, the sycamore 11% and the maple 9% of the fair,
each apple tree 6% of the orchard, each lime 8% of the green). They count toward the area, and the HUD line
(`widget`) says how many are still up. While the area is open they drift down, 2.5% of the tree's first load a
minute; holding Use for a second by a trunk (the prompt "Shake the chestnut" and so on, `prompts`) brings the rest
down over about 1.4 s with a rustle and a creak, the crown shivering, a small jolt of the view (none with reduced
motion) and, in the orchard, the apples falling. A tree's leaves land only on its "spots": free cells of its own
area under its crown, not a gate or a chute, worked out after `seal()`, so every one is in reach. All 14 crowns are
one mesh of leaf cards; a shader folds them away as their tree empties, so an emptied tree is bare branches.

**Awnings.** Each stall's awning holds 2.5% of the fair's leaves (holders 200 to 203, drawn as their own leaf cards)
until it is tipped: hold Use for 0.6 s at its front edge and it swings down and the leaves slide off into the aisle.

**The vacuum** (key 4, the fourth tool slot and the touch Use button): a narrow cone in front (3, 3.8 or 4.6 m long
with Stronger suction) pulls leaves in at 10, 15 or 22 a second, stopped by walls and props, into its own hopper
(holder 9000: 40, 64 or 96 sack units). The hopper is emptied at any bin and pays as the sack does (with leaves in
the sack, the bin's own prompt empties both); the HUD line shows it, and the hint says when it is full. A hopper
with leaves in it counts toward the area they came from, so an area is not clear until its hopper has been emptied
(the hint says so once the ground is bare).

**The evening** is one value from 0 (golden hour) through 0.5 (blue hour) to 1 (night) that follows how much of the
village is clear, not a clock (there is no time pressure): about 0.22 with the churchyard done, 0.5 after the fair,
0.76 after the orchard, 1 halfway through the green, eased on over a few seconds. It moves the sun down in the
west-south-west and then the moon and stars up, and sets the sky (one small shader: a gradient, the sun's glow, soft
clouds, stars and the moon), fog, exposure, the hemisphere light, the lit windows (three waves, then the church) and
how strong the lamplight is.

**Lamps.** 156 bulbs in named groups (`GROUPS`: the church, each gate, the fair, the orchard, the park lamps, the
bandstand) come on one after another when their area is cleared or their gate opens; which are on is worked out from
the save. Each bulb is an emissive dot with a soft halo sprite (two instanced meshes for all of them); their light
on the ground, walls and props is painted into one 152 x 196 light map (0.25 m a texel, x -26 to 12, z -28 to 21)
that every lit material reads by world position (`onBeforeCompile`), so there is only one real light, the
bandstand's (in the scene from the start at 0, so nothing recompiles when it comes on). The light map has no
shadows: a pool of lamplight shows on both sides of a wall. Except with plain shapes, a surface also reads which way
the map gets brighter and is lit from that side. The shadow map is drawn again only when the sun or moon moves, a
crown thins or an awning tips.

**The lantern walk.** When the last leaf goes, the church bell rings eight times, the lych gate swings open and 24
villagers with lanterns come in from the lane, down the churchyard path, through the fair and round the bandstand,
where a small band plays a waltz written for this story; the hint thanks the player. Sounds, all made in code
(`ctx.Audio`): the fair organ, the bell, the waltz, birds while it is light, an owl and crickets after dark, the
shake, the tipping awning, the vacuum.

**Numbers.** Leaves: Low 11,931, Medium 20,453, High 34,087 (about 42% of the Walled Gardens'); `seal()` closes 1
cell. A scripted player (clicking 2.5 times a second, as for the Walled Gardens) clears it in about 20 / 23 / 26
game-minutes at Low / Medium / High (churchyard 2.5 to 3.5, fair 6 to 7.5, orchard 5 to 6.5, green 6 to 8), plus
about a minute for the walk; a person who knows the Walled Gardens will likely take 30 to 40 minutes (not yet timed
with a person). With the vacuum or a fully upgraded blower at work on the green, the simulation costs 0.43 or 0.63
ms a step at Medium and 0.42 or 0.83 at High (the Walled Gardens' blower: 0.70 and 1.15), measured once in a
software renderer.

**Saved data**: the shared shape under `windrow:v1:lantern`. Leaves held by trees, awnings and the hopper are saved
with the `65534 + holder` marker; everything else (the evening, which lamps are on, bare trees, tipped awnings, what
is in the hopper) is worked out again from the leaves, `done` and `unlocked`, so a reload puts back the same
evening. `story` keeps only `shook` (the first shake has been done, for the hint). Leaves still coming down from a
shake, or sliding off an awning, when the game saves are back up after a reload (shake or tip again).
`WR.PLANS.lantern.peek()` is for test scripts only; nothing in the game calls it.

**Four plain stories (December 2026): 20 more gardens.** `js/story-farm.js` (Hollow Farm, id `farm`),
`js/story-allot.js` (Ferry Street Allotments, `allot`), `js/story-college.js` (Hollin College, `college`) and
`js/story-castle.js` (Ashcombe Castle, `castle`), each five areas and each saved under `windrow:v1:<id>`, add 20
gardens with no mechanics of their own (bins, chutes, gates and the shed, as in the Walled Gardens, starting with
the rake in hand). They get harder in that order: more leaves (Medium: 28,200 / 34,400 / 43,800 / 47,100, the last
the same as the Walled Gardens), more things for leaves to catch on (raised beds, bean rows and sheds; a ring of
cloister pillars on paving where leaves slide far; low box hedges), fewer chutes (the castle's Knot Garden has
none), thicker leaves (`dense` up to 1.5) and dearer gates (the last gate costs 750, 1000, 1300 and 1800 acorns).
Inside each, the first small area opens the second when cleared, the next two need half of the second cleared, and
the fifth needs half of the fourth (half of the Cloister for the Deer Lawn, half of the Knot Garden for the Keep
Terrace). All four are built with `WR.storyKit.plan` from `js/story-kit.js` (loaded just before them), which fills
in the rake start, walls from a plain list (`wallList`), a ring of trees and hills beyond the walls (`ring`), and
Millbrook's rule that a gate opens by itself when every open area is clear and it costs more than the player has, so
none of them can soft-lock. `seal()` closes 0 cells in three of them and 5 in Hollin College. Measured in a software
renderer only; phones start on Low as usual.

**Looks (December 2026):** 46 to win from its drops (12 leaf blowers, 10 rakes, 10 outfits, 8 leaf colours, 6 garden
themes), drawn by `windrow/locker.js` on `../lockerkit.js` and `../lookfx.js`; names and rarities in
`../shop/catalog/windrow.js`. The Locker button shares a row with Settings, so the title card grows no taller.
`locker.js` hooks in from outside through a few things the game leaves for it: `WR.HANDS` (every glove and sleeve),
`vm.body`, `vm.head` and `vm.streaks`, `leaves.tint()` (paints the leaves again from `WR.AREAS[i].pal`),
`WR.onFrame(dt)` and `ctx.redraw()`. A new glove, tool or leaf colour has to go through these or a look won't reach
it. A rake keeps its width and the places of its tines, a blower its pipe length. Leaf colours stay as bright as the
gardens' own, and a theme puts things on the walls only, never on the ground, so no look makes the last leaf easier
or harder to find. Gull Point, the mill and Ashby Green have weather of their own (`OWN_SKY`), so there a theme
brings its decorations and not its light.

**Phones (December 2026), all behind `touchUI` or `body.touch`:** a gate that can only tell you its price never hides a bin
in reach (`findPrompt`), because on touch the one button is the only way to empty the sack. The shed's list keeps the order
it opened with (`shedOrder`) until it is closed, so a second tap in the same place buys the same thing. The journal's tabs,
purse and Close stay on one line at the top while the list scrolls (400 px or less: the purse is an acorn and a number), and
`drawMap` writes the garden names at about 11 px, on two lines when a garden is narrow.
