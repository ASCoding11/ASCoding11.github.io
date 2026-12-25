# Backrooms Escape

`e63334287a3deaa3/backrooms-escape/` · [All notes](../../README.md)

Backrooms Escape (Back Room, Horror section), a single-player first-person horror game in Level 0 of the Backrooms
(three.js r187 with its r128 layer from `/lib/three/r187/three.min.js`, then `../autores.js`, then the game's own
`make.js`, `rooms.js`, `entity.js` and `things.js`, which make everything you see; Web Audio; no Firebase, nothing online).
Everything (the rooms, the entity, the props, the sounds) is drawn or synthesised in code, and nothing is taken from
any particular Backrooms game; the style brief is the comment at the top of the script.

**Goal:** find five tapes, then reach the EXIT door, which unlocks once all five are found. **Map:** a new one every
run (`generate(seed)`): a 22 × 22 grid of 4 m cells (`N`, `C`), walls on the cell edges (`Ew`/`Sw`: 1 wall, 2
doorway 1.5 m wide with a lintel, 0 open), made as a maze from the start cell (so every cell can be reached), then
loops, then ten open rooms with square pillars. Each cell has one ceiling panel (working, dead or flickering; about
12% dead and 9% flickering) and seven dark zones of dead panels.

**The rooms and their light** (`rooms.js`, December 2026): there are no three.js lights. `BE.LIGHT` is a piece of
shader every material shares: two 22 × 22 textures hold how bright each cell's panel is, its walls, doorways and
pillars, and each pixel adds up the panel over it and the ones round it (cut off by doorways and pillars), the
bounce off the walls, darker corners, and the flashlight. `BE.U.uDim` sinks it all a little as the entity comes
near. The solids come from `wallSeg` in `index.html` as before; `ROOMS.wall` and `ROOMS.casing` only draw them.
`BE.rooms(...).finish` then dresses the level (leaf-striped wallpaper that is stained, mouldy and peeling, carpet
with damp patches, ceiling tiles with leaks and gaps, light fittings, skirting, door casings, sockets, switches,
vents, stopped clocks, fallen tiles) with its own random numbers, so a seed still gives the same maze and the same
places for everything in play. The shape of the rooms is drawn once without colour first, so only the nearest wall
is lit. A level's shapes go straight into number lists that grow (`Nums`, `Squares`: the small things sorted into 16 m
squares, so what is behind you isn't drawn), and `flush` only works out again the cells whose light changed and the ones
next to them. `BE.torch` is the flashlight's 1024 px shadow map (High on computers only; Low also drops the surface
relief). Fog from 3.5 to 29 m. The exit is on the outer wall of the border cell farthest from the start on foot, the
tapes are spread out by farthest-point picking, six almond waters (+40 sanity) are scattered, and the entity starts
at least 12 cells away on foot. Checked on 150 seeds: every tape and the exit reachable, nothing inside a wall, the
entity never closer than 25 m at the start.

**Getting ready** (December 2026: on a slow phone the menu used to be dead for 15 s, then Enter froze it for 5 more).
The menu's words and buttons work at once; the rooms fade in behind it when they are made (`body.ready`).
- `make.js` makes the slow things: the pictures (`paper`, `board`, `noise`, and the carpet in two halves, `carpet` its
  colours and `pile` its relief) and the skins (`hand`, `head`, `jaw`, `body`). A small script in the `<head>` starts three
  workers on them (`BRWORK`) before anything else has loaded; each takes the next one on the list when it is done. No workers, or one that dies or says nothing for 15 s: `BRMAKE.help(ms)` makes the rest on the page in small
  steps, and `BRMAKE.now(job)` makes one on the spot. It must stay one plain file that knows nothing of three.js or the
  page. Its order of random numbers is the look: change it and every picture changes.
- `gettingReady()` in `index.html` is one list of small steps, 10 ms a frame (40 ms once Enter is pressed): the shaders are
  asked for, the plain things are made (`BE.later` in `things.js`), the first level is built (`runSteps`, which stops at
  each `yield`; `newRun` is the same without stopping), the pictures are put on, every shader draws once two dots large
  (`warming`), and the canvas is shown when the graphics card has caught up (`fenceSync`). A stand-in shape needs the same
  points as the real one (`normal` above all), or three.js builds a second shader for it.
- Enter pressed early shows "Loading…" (`wanted`) and the run starts by itself. The level behind the menu is the one you play.
- The skins may come after the start: `wearSkin` puts on one a frame, your hand stays down until it has one, no glimpse
  comes before the entity is whole (`entWhole`), and `growEnt` finishes it on the spot if it could be seen. The Locker
  asks for everything at once (`finishNow`).

**Time and rest.** A frame counts for up to 0.15 s and is played in steps of at most 0.05 s, so a slow phone runs at full
speed. Paused or on the results card the picture is drawn for 0.6 s more and then left alone (`restT`; a resize or a change
of graphics draws it again), `autores.js` is held meanwhile (a page that draws nothing looks fast), and a hidden tab is
silent. Small things (`FAR`: the squares of skirting and casings, tapes, bottles, the door) and the entity's skin aren't drawn
past the end of the fog, where they would be exactly its colour; that goes by depth, as the fog does, not by distance.
Where `autores.js` has gone down to 0.7 or less, the plates lose their blur (`body.slow`) and are a little darker instead.

**The entity** (`entity.js`, December 2026) is about 2.8 m, stooped under the ceiling. Each part is a list of soft
shapes in `make.js` (`limb`, `lump`, some cut away) and `flesh` finds one skin round them, so ribs, spine, knuckles and eye
sockets have no seams; the body is skinned to the bones `index.html` turns (legs, knees and feet, `upper` leaning
from the hip, arms, elbows and hands, neck, head) and the lower jaw (`jaw`) is on a hinge at the back of the mouth
(`MOUTH`), with strands of skin and a dark lining stretched between the two. It is black and wet, so from far off it
is a silhouette; only the face is dead grey, fading to black at its edges. Phones and Low get about half the
triangles. The eyes (`texEye`: yellowing, bloodshot, with a slit pupil) are unlit, so they show in the dark. The jaw never quite shuts (`JAW_SHUT`), works on its own while it wanders, gapes while it
hunts, and opens all the way while it stares (below); with reduced motion it only changes between hanging and
gaping. It is drawn in jerks: its pose and shown position (`EN.rx`, `EN.rz`) only update every 0.05 to 0.3 s,
sometimes holding still for half a second, while the real position (`EN.x`, `EN.z`, used for catching and sight)
moves smoothly; with reduced motion it updates every frame and the head doesn't snap. Its head turns to watch the
player within 18 m, and its eyes (unfogged) show within 13 m or in a chase, otherwise only as a short glint now and
then. It walks the cell grid (breadth-first paths) and wanders, drifting toward the player now and then; footsteps
are noise (`noise(radius)`: running 15 m, walking 5.5 m, crouching 1.8 m, times the difficulty's hearing), and so
are Listen and picking up a tape, which send it to investigate. It sees the player within 21 m in a lit cell or 8 m
in the dark (`brightAt`, from `BR`, which only the rules use now) (25 m while the flashlight is on, less when
crouching), in front of it, with a clear line of sight (`los`), and then stops dead for 0.55 s (`EN.stare`: it turns
its face to you and opens its mouth wide), then chases at 4.35 m/s on Normal (walk 3, run 5.4 for about 6 s of
stamina) until it has lost sight for about 3 s, then searches. It does nothing for the first seconds of a run
(`grace`), and gets a little faster with every tape. Sanity drains slowly, faster in the dark without the flashlight
and fast while looking at it; at zero the entity hunts the player wherever they are.

**The things** (`things.js`): video cassettes with their own labels and reels lit from inside (`BE.PULSE`), bottles
of almond water, a steel fire door with a push bar whose lamp turns from red to green with the sign (`lightExit`),
the flashlight in your right hand (`BE.held`, moved by `holdTorch`: it lags as you turn, rides your steps, sinks
when it is off and drops when you are caught; drawn over everything so it never sinks into a wall) and drifting dust
(not on Low or with reduced motion). A tape's or bottle's glow fades as you reach it, so you can see the thing
itself.

**Dread and scares** (none of them can hurt the player): panels within 4.5 m of it go dark and ones within 13 m
flicker harder the closer it is (steady and dim with reduced motion), the light drops near it; the hum gets louder,
out of tune and clipped (`AU.dist`, `AU.o1`) as it nears, then almost stops within 5 m; a low beating drone
(`AU.dread`) rises within 22 m; within 15 m you hear it breathe (`SFX.breath`, a wet pull in and a rattling breath
out, every 2 to 4 s, every second while it hunts; muffled through walls, softer with Gentler scare) and within 11 m
its jaw clicks now and then (`SFX.clicks`); film-grain static (`#grain`, a 96 px noise tile moved each frame by
`grainUpdate` with `transform`, so it is never painted again) is faint all the time and thickens as it nears and as sanity drops (at most 0.05 and still with
reduced motion); the heartbeat starts at 18 m and the vignette throbs with it (not with reduced motion), and the
view narrows a few degrees. A chase starts with a sting (`SFX.sting`, softer with Gentler scare).

**The glimpse** (`AP`, `apTry`, `apUpdate`): every 35 to 80 s, when the entity is at least 18 m away and not
chasing, an unlit black copy of it with its mouth hanging open (`appG`, copied from the entity in a pose of its own
by `ENT.ghost()`, with its eyes and a faint grey grin) stands 3 to 5 cells down a straight corridor in view; once
seen for about half a second (or when the player gets within 9 m) it vanishes and the panel above it goes out with a
clunk. It costs 5 sanity and has nothing to do with the entity's AI.

**Events** (`randomEvent`, every 15 to 37 s, more often at low sanity, never mid-chase): lights cutting out one by
one down the corridor in view toward the player and stuttering back on (`blackout`, using `LSTART`/`LOFF` per panel
and the play clock `clk`), far muffled footsteps on one side (only when the entity is more than 24 m away), a slam,
whispers passing from one ear to the other, or the hum cutting out for a few seconds. Caught: with Gentler scare or
reduced motion it stands in front of you, you look up at it and the screen fades (no flash, scream or lunge);
otherwise it screams, its head leaves the neck (`scene.attach(head)`; `resetEntPose` puts it back on every `newRun`)
and lunges to 0.35 m from the camera, its face lit up (`ENT.face`, 0 to 0.55) and its jaw unhinging, while the
static thickens, then a hard cut to black, then the results screen.

**Difficulty:** `DIFFS` (Easy, Normal, Nightmare: speed, hearing and grace). **Saved in this browser:**
`bre:settings` (look sensitivity, graphics, gentler scare, difficulty) and `bre:best` (best escape time in seconds
per difficulty). It loads `stats.js` (play time, plus `escapes`, `fastest`, `nightmare` and `tapes`) but not
`elo.js`, since nobody wins against anyone. Touch screens get a move stick on the left, drag to look, and Run,
Crouch, Light, Listen and pause buttons. A test hook (`window.__bre`) exists only when
`navigator.webdriver` is set, and from the moment the first level is there.

**Looks:** `locker.js` draws the game's 44 looks (`shop/catalog/backrooms-escape.js`): 10 flashlights, 10 sleeves, 8
wristwatches that tell your real time, 8 camera filters and 8 keychains that swing from the light as you turn. It is
fetched by `gameshop.js` (`data-looks`) only for someone who may see it, and hooks in through
`window.BackroomsLooks` (`LK` in `index.html`: the scene, `HELD`, `ROOMS`, `lift`, `still`, `tick(dt)`); with
nothing worn the game draws exactly what it drew before. Nothing in the game reads what is worn.

**What a look may not do here:** every coloured beam goes through `even()`, so it is as bright as the plain one
(`uTorC` in `rooms.js`); a filter goes through `grade()` in `rooms.js`, which changes colour and never brightness
(the tapes, the exit and the entity's eyes keep their own colours), and its edge picture (`#lkPane`, under the
vignette, the chase red and everything you read) stays off the middle; and since the game's own flicker and static
mean the entity is near, no look flickers and none makes a sound. Held things are built with the game's own `Kit` in
the hand's own space (`cut` in `BE.held()` is where the flashlight ends and the sleeve starts), and `LK.lift` holds
the hand 2 cm higher while a sleeve or a watch is worn. The Locker's preview is the same hand in a small corridor
that `rooms.js` builds once for it; the running level's light pictures (`tA`, `tB`) are put back straight after.

**Phones (December 2026):** every message has its own band on touch, all in one block at the end of the styles
(`body.touch`): a tape's note under the bars, Listen beside the crosshair, "It sees you" low down, and the big message moves
under the crosshair while a note is showing (`#hud:has(#note.on) #toast`). The bars sit under the tape count on tablets too, and phones under 600 px tall get a smaller Listen. Sideways the start card is packed so Enter is on
the first screen. Check the bands again if a message gets longer.

**Controllers** go through [controls.js](../site/controls.md) (`PAD`): left stick walks, right stick looks, RT runs while held (pressing
the left stick runs until it rests), B crouches, X is the flashlight, A listens. On a computer, clicking away from the window pauses.

**Run on a phone (December 2026)** lasts until the thumb lifts, and sliding that thumb looks around, so you can turn while you run away.
On touch and controllers Run also stands you up; with the keyboard, crouching still wins. Leaving play drops every thumb (`show()`).

**Spanish (December 2026):** `es.js` has the game's words for [lang.js](../site/lang.md), which changes them on the page by itself; the
EN | ES switch is the last line of Settings. A new message needs its line there. The three difficulties are written out in full in each
sentence, because a `{name}` part is copied as it is. `WORDS()` is only for Listen's distance, which changes every frame. The red "Run"
when it sees you is set in `index.html`, since the Run button's word is another one in Spanish. What is written on things in the rooms (EXIT, the door, the tapes' labels, the bottles)
stays in English, so the hints say EXIT too. The round buttons are
only just wide enough for their Spanish words: measure a new one with the real font (Oswald), which the tests don't load.
