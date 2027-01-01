# Longspur

`e63334287a3deaa3/longspur/` · [All notes](../../README.md)

Longspur (Back Room, open to everyone since January 2027): a single-player open-world Western made for an owner's ask
for a realistic game in that genre: you step off the train in the town of Longspur, are handed a horse, and ride for
Sheriff Brandt against the Kell gang across the Cinder basin. Its card is in the Shooters section, its own address is
ascoding11.com/longspur and its public page is `play/longspur/`. The preview gate is still at the top of `index.html`,
switched off: setting `window.LS_PREVIEW` to true closes the game again to anyone without the `longspur:preview` flag.

**Everything is invented and must stay so**: the town, the basin and its places (Halloran Ranch, Pewter Mine, Hollow
Rock, Dry Wells, Cinder Bridge, Kettle Trestle, four camps), the people, the gang, the story, the HUD and every
line; nothing may borrow a name, place, character, map, meter design or wording from an existing Western game (the
note at the top of `js/core.js` says the same). No blood: people and animals fall in a puff of dust.

**What is in it:** a 4 km square of land made in code when the page opens (mesas, prairie, a river, pine hills, a
salt pan, a railway with a bridge and a trestle; about two seconds), a day and night that take 30 minutes, a town
with shops, a ranch, a mine, a hideout and camps; walking, running and crouching in motion capture, and a horse with
four gaits, its own stamina and a whistle; a revolver, a repeater and a shotgun fired over the shoulder, with
**Steady** (Q while aiming: time slows while its meter lasts); townsfolk, riders on the trails, and wildlife to hunt
and skin (the animals are `js/animals.js`, **a copy of Long Hunt's** `animals.js` with the same builders, so a fix
to one is worth copying to the other).

**Story** (`js/story.js`): five jobs taken from the Sheriff in order, each a list of stages: *A Horse and a Hat*
(fetch your horse, shoot six bottles), *Night Brands* (rustlers at the ranch), *Paymaster* (ride guard on the pay
coach to the mine through three ambushes; pays the shotgun), *Hollow Rock* (clear the hideout, take the strongbox)
and *The Last Kell* (the gang rides on the town at dusk). After them the Sheriff hands out **posters** (a named
outlaw and their men at one of the four camps) for as long as you like. Shops (`story.shop(id)`: general store,
saloon, hotel, gunsmith, doctor, blacksmith, livery, the depot and Dry Wells station, camp fires) sell rounds,
tonics, the repeater, horseshoes, a bed until morning and a train ride between the two stations, and buy meat and
pelts. Going down costs a tenth of your cash and wakes you at the doctor's three hours later; the job in hand can be
taken up again.

**Storage:** one localStorage key, `longspur:v1` (cash, health, where you and your horse stand, the hour and day,
how far the story has gone, guns, rounds, the saddlebag, which hints were shown, and settings: look speed, invert,
graphics, sound, music, camera shake, hold-to-aim); it is saved every 25 seconds when no fight is on, when a job
ends, at a shop, on Save and leave and when the tab is hidden or closed. `mend` in `core.js` puts a part of a damaged save
that isn't a number (or a part) back to a new player's and keeps the rest, so a new field that is neither needs a line there. Language is the Back Room's shared
`backroom:lang`; every line is in `es.js` (`#app` has `data-noi18n`, the game translates itself with `LS.t`). No
Firebase, nothing online, no ads, no files from outside the site except the two Google fonts (Rye, Zilla Slab). It
opens with the shared loading screen (`../loadscreen.js`, set up at the top of `<body>`: its picture is `load.webp`,
a rider at dusk taken in the game, and its three stages, Shaping the land, Raising the town and Saddling up, are
named in `js/main.js`), and loads the shop inside the game (`gameshop.js`; its button goes after Settings on the
title, and the game gives it its Spanish word because `#app` is `data-noi18n`); it has no looks of its own to win
yet.

**Built** on three.js r187 from `/lib/three/r187/` (the r128 layer), then `../autores.js`, `../modelkit.js`,
`../scenery.js` and the four `../motionkit/` scripts; every shape, texture and sound is made in code, except the
people's bodies and faces, which are files in `assets/people/` (see **The people** below) (Web Audio: guns with
distance and an echo, hooves, wind, river, crickets, a camp fire, and a plucked-string tune that code plays). One
namespace, `LS`, one file per system in `js/`, each registering with
`LS.system({ name, order, init, reset, step, frame })`: `core.js` (the loop, events, save, `LS.TUNING` with every
feel number, the style brief), `land.js` (heights, places, trails, colliders), `gfx.js` (renderer, HDR pass, haze,
High/Medium/Low and auto quality), `sky.js`, `terrain.js`, `flora.js`, `trees.js`, `build.js` (every building and
prop), `animals.js`, `motion.js` (how people move), `arms.js` (the three guns as shapes), `people.js` (people's
bodies, faces and clothes), `folk.js` (people and horses as things in the world), `player.js`, `guns.js`, `loose.js`
(barrels, crates and bottles that move), `paths.js` (finding the way), `life.js` (townsfolk, the gang's fighting, wildlife), `story.js`, `hud.js` (HUD, title, pause, how to play, settings, the
paper map, shops, touch controls), `audio.js`, `main.js`. Systems talk through `LS.on` / `LS.emit` and cope with
each other missing.

**Finding the way** (`js/paths.js`, December 2026): townsfolk and outlaws walk round buildings, fences, rocks and trunks and
step aside for each other, and outlaws on horses ride round them to reach you; before, everyone walked straight at things.
It uses Recast from the shared engine tools (`Engine.pathWorld` in `/lib/engine/engine.js`): squares of 36 m, made only
where someone is walking, about 5 ms each here (the town's are made while the title is up, and those round a gang's posts
when the gang is made, slowly, so a fight doesn't start with a stutter). Horses keep off the porches: yours stops at the edge, and
everyone else's slides along it (`travel` in `folk.js`; before, Kell's riders could stand jammed against a Main Street porch).
`life.js` calls `LS.paths.go`, so anything new that walks should too. Wildlife still steers for itself.

**Loose things** (`js/loose.js`, December 2026): the 22 barrels, 44 crates and 44 bottles are no longer part of the
buildings' meshes. `build.js` lists them in `LS.town.loose`; `loose.js` draws them (one draw call a kind) and, once one is
shot, walked into or ridden into, moves it with Jolt Physics from the engine tools. Bottles break, the six on the story's
fence too. **What stops people and bullets is still `LS.col`**: each barrel and crate owns one collider, which follows it
(`col.move`), and the path squares there are made again when it comes to rest. Nothing is simulated until touched. Where
things end up isn't saved: a new game or Continue puts them back.

Both tools are fetched while the game loads (1.1 MB more to download) but never waited for. If one can't be fetched, people
walk straight at things and barrels stand still, as before; the `world` part of the check covers that.

**Controls:** W A S D, mouse to look, Shift run or gallop, Space crouch, C slow to a walk, E mount, get down, talk,
open and skin, H whistle, right mouse aim, left mouse fire, R reload, Q Steady, 1 2 3 guns, F tonic, M map (click it
to set a waypoint), Esc pause.

**Phones** (shown only on touch screens): drag the left side to move (a small push walks), drag the right side to look, and buttons for
fire (drag it to keep aiming), aim, reload, Steady (shown while aiming), run, crouch, Use (shown when there is
something to use), whistle, tonic, map and pause; tapping the gun plate changes guns. The HUD rearranges itself for
a phone held sideways (bars under the compass, spoken lines at the bottom) and upright; long spoken lines are said
in parts (`parts()` in `hud.js`) so the box stays small.

**Testing:** `tests/play-check.js` (Playwright; serve the repo, then `BASE=http://127.0.0.1:8977 node
e63334287a3deaa3/longspur/tests/play-check.js [menus] [touch] [story] [world]`) watches the loading screen, clicks through
the menus, shops, going down and Continue, drives the touch controls with real touches at seven screen sizes and
checks that nothing on the HUD overlaps, and has a scripted player finish all five jobs and a poster (it tops the
player's health up, so it shows the jobs can be finished, not that they are fair). In a browser driven by a script
`window.__ls` is the game, `window.__lsStop` set before load stops the page's own loop so the script can step it
with `LS.tick(dt)` and `LS.draw(dt)`, and `LS.skipDraw` skips the picture; `?cam=x,y,z,yaw,pitch`, `?hour=14.5` and
`?only=land,sky` are for screenshots; `tests/map.html` draws the land as a relief map (owners only, behind [tools-gate.js](../site/tools-gate.md)).

**Not checked:** the frame rate on a real graphics card or a school laptop (it starts on High on computers and Low
on phones and steps down by itself; the people are skinned meshes with pictures now, about six draw calls each and
roughly 190 MB of picture memory on High once every body has been on screen, a figure worked out from the picture
sizes and not measured, which nothing here could time; a saddled horse is four draw calls and about 35,500 triangles
up close, 21,300 past 16 m and 5,300 past 52 m, and its pictures about 52 MB more on High, 13 MB on phones, worked
out the same way), whether the motion looks smooth at speed (it was checked in film strips and numbers, not
watched), the sound by ear, and how hard the fights are for a person.

**How people move** (`js/motion.js`): everyone on their own feet moves with the site's motion capture,
`../motionkit/` (the engine scripts, then both packs of moves, about 1.5 MB, fetched under the loading screen;
`../motionkit/CREDITS.md` has the sources, and the Settings screen names them for players, which their licences ask
for). `motion.TEXT` holds eight **character texts** made for this game (Drifter, Townsman, Stout man, Townswoman,
Lawman, Sheriff, Kell rider, Keeping low): paste one into Motion Lab (ascoding11.com/motion-lab) to tune it, and
paste it back. The game still decides where everyone is; a `Mover` gives each person a MotionKit Actor, tells it the
velocity the game moved them at, and copies its pose onto the 17 main joints of the person's body, and its toes
(`motion.put`; the maths is at the top of the file).

**Each person walks, runs and sprints at the speed their own moves cover the ground at** (`a.mo.walk`, `.run`,
`.sprint`: the player's speeds in `player.js` and everyone's in `life.js` come from there, not from `LS.TUNING`),
which is why planted feet do not slide (measured in the game: under half a centimetre at a walk, a jog, a sprint and
a creep). Crouching and taking cover blend to a second Actor with the Keeping low text. A hit plays a captured
flinch or stagger (someone standing is held to the spot while it plays, `stun`; the player only ever flinches above
the hips), and going down is one of four captured falls picked in `Mover.drop` (knees buckling, flat on the back,
thrown by a head shot or a heavy one, and onto the face when shot from behind; two of them start part of the way in,
past a wind-up nobody shot has time for). Footsteps sound on the Actor's `step` events.

**Hand-posed, because nobody captures them:** riding (`MK.pose`, with the legs reached to the stirrups), the arms
over the head of someone taking cover, and holding a gun: the gun is placed on the aim line in front of the right
shoulder and each arm is reached to it with `motion.limb`, the hand turned to the grip, and the fingers closed round
it (`rig.curl`; `HOLD`, `FORE` and the finger lists at the top of `folk.js` say how each hand sits on each gun, and
`rig.hand()` is the point in the curl of the fingers that goes on the middle of the grip). A long gun is shot across
the body with its butt against the shoulder; out of the hand, the revolver shows in its holster. Long skirts are
weighted to the hips, thighs and shins so a walking leg carries the cloth. Bullets are tested against the bones
where they are drawn (`hitShapes`). People further than 70 m are animated every second frame and further than 150 m
every third.

**The people** (`js/people.js`, an owner's ask for people "almost at the level of" the big Western games): everyone
is put together from two files in `assets/people/`, a body (`b_<kind>.glb`: clothes and hands) and a head
(`h_<kind>.glb`: face and hair), cut by `tools/people/` from avatars of the **Microsoft Rocketbox library** (MIT;
the table of who came from which avatar and the licence notice are in the game's `CREDITS.md`, and the Settings
screen names the library for players). All the men stand on one skeleton and all the women on another, so any head
goes on any body: 18 bodies and 18 heads (11 men's faces, 7 women's) give every townsperson and outlaw their own
face. The player (`vest` body, `hunter` head), Sheriff Brandt, the rancher, the foreman, the agent and the gang's
boss are each a fixed body and head, set in their look in `player.js`, `story.js` and `life.js`; everyone else is
dealt from the pools at the top of `people.js` (`nth` in a look deals townsfolk in order, so neighbours never
match). The avatars' modern clothes are bleached by the tool and **dyed by the game** in period colours (two dyes a
body; the masks are in the pictures' spare channels), then worn and dusted in the shader, boots most. What an avatar
cannot bring to the 1880s is **made in code and fitted to each body and head**: five kinds of hat (fitted to the
outline of each skull, with the hair under the crown left out), a bandana over the face or round the neck, a gun
belt with cartridge loops and a holster, a badge, a long skirt. A look
(`{ seed, woman, team, hat, mask, star, holster, shirt, vest, pants, body, head, nth }`) is still the game's own
words for a person; `people.person(look)` turns it into a rig the rest of the game poses exactly as before (the same
17 joints, at rest with the arms hanging), plus two toe joints and thirty finger joints. Each person has three
levels of detail (all of it within 11 m, 42% of the triangles to 36 m, 15% beyond; on phones and on Low only the
player is ever drawn at the first) and the small gear is left off the last.

**Pictures come in two sizes**: phones and the Low setting load the `_s` files (half-size pictures: 3.5 MB to
download instead of 7.1 MB, a quarter of the memory); Medium, and a computer that reports 4 GB or less, loads
full-size faces and the player's body with half-size bodies for everyone else (4.7 MB); `LS.people.pictures` says
which was chosen. To add or change a person, see `tools/people/README.md`; after rebuilding files, bump `VERSION` in
`people.js`.

**The guns** (`js/arms.js`) are made in code: a single-action revolver, a brass-framed lever-action repeater and a
double-barrelled shotgun with outside hammers, generic types of the 1870s and no maker's own design.

**Known limits of the people:** faces do not move (nobody blinks or speaks with their mouth); the clothes are modern
cuts dyed and dressed up, not tailored 1880s patterns (a tie, a necklace and plain shoes show on some); nobody is
stout or bearded by choice any more (the old `stout` and `beard` looks are not honoured); and next to them the other
animals (deer, pronghorn, coyote, cattle, the birds) now look the plainer models they are.

**The horse** (`js/horse.js`, `js/tack.js`, `assets/horse/`) is a sculpted model, not a shape made in code:
`tools/horse/` (its README says how to run it) takes the body of a free model, "HORSE [DRAFT HORSE]" by BlueMesh (CC
BY 4.0; the exact credit and what was changed are in `CREDITS.md`, and the Settings screen names it for players,
which the licence asks), reshapes the heavy draft horse into a riding horse 1.66 m at the withers, gives it a stock
horse's head in place of the draft horse's (`head.py`: a shallower muzzle, a round jaw with the throat tucked up
behind it, a narrower face, longer ears, and eyes brought forward out of their deep sockets with almond lids that
lie on them), binds it to the game's own skeleton of 38 joints, and writes one file, `horse.glb` (780 KB: the body
at 23,900 triangles with two lighter copies at 9,500 and 3,100 for 16 m and 52 m away, a mane, forelock, eyelashes
and tail of hair cards, and four pictures), plus `horse_s.glb` with half-size pictures for phones and the Low
setting. The body's picture holds how light the hair is, not a colour, so **the game colours the coat itself**
(`COATS` in `horse.js`: bay, chestnut, black, palomino and dapple grey, each with its own points, socks, star or
blaze, mane colour and blanket), with a sheen that follows the lie of the hair, bare skin at the muzzle, a dark line
where the lips meet, black-edged eyelids with dark lashes on every coat, horn hooves and a dark wet eye that holds
the sky above the skyline and the ground below it.

**It moves with four real gaits** (`GAIT` in `horse.js`: a four-beat walk, a two-beat trot, a three-beat canter and
a four-beat gallop with a moment off the ground), blended by speed: each hoof is planted and the leg is solved to
reach it, the hoof rolls over its toe to leave the ground, the shoulder blade swings and slides, the pelvis tucks
under at a canter and gallop, the head nods at a walk, the tail streams at speed, and a standing horse breathes,
flicks its ears, swishes its tail and lowers its muzzle to graze.

**It blinks** every few seconds, and rests with its eyes half shut when it lies down: the model carries, for every
point of the lids, how far it turns when the eye shuts, and the points turn about the middle of the eye itself, so a
lid slides over the ball and never cuts through it (`LID` in `horse.js`; this is why each horse has its own copy of
the coat material, sharing everything but how shut its eyes are). A soft dark under each hoof and the belly sets it
on the ground (the sun's shadow is too coarse to draw a leg).

**The tack is made in code and fitted to the body's own measurements** (`tack.js`: a striped blanket, skirts, a
dished seat, cantle, fork and horn, a blanket roll and saddle pockets, a cord cinch on rings and latigos, fenders
and bentwood stirrups, a bridle and reins): the stirrups follow the rider's boots or hang plumb and swing when
empty, the reins stretch from the bit to the horn, where the rider's left hand holds them, and from far off a
lighter saddle is drawn. Wild mustangs are the same horse with no tack. `LS.horse.adopt` makes `LS.A.Rig` hand out
this horse once its file has loaded; if the file fails to load the game carries on with the old horse made in code
(`HB` and `HL` in `js/animals.js`), which is otherwise no longer seen. It was checked in still pictures and film
strips, not watched moving: every gait bare and ridden, all five coats, the three levels of detail at their
distances, phone settings, a fallen horse and the fallback; and the head close up from every side on all five coats,
with the eyes open, half shut and shut, the ears pinned back and turned out, grazing and at a gallop.

**Known limits of the horse:** it does not rear, buck, jump or turn its neck far round, its mane and tail are flat
cards and not strands, the rider sits upright at every speed, its face does not move beyond the ears, jaw and
eyelids (no flaring nostrils, no moving lips), its forelock is a small tuft lying close to the forehead, hard to see
from beside the horse, and from a hand's width away the eyelids' edges are straight-sided and the lashes are flat
cards.

**Site scripts:** `stats.js` counts plays and has `data-board="off"`: there is no leaderboard, so nothing about a save
is ever sent anywhere. Longspur has no rule in `miles.js`, so it earns only the miles every game gives for time
played. `gameshop.js` is the same tag every game with a card has. Its key isn't in `account-nudge.js`, so a save stays
in the one browser and isn't carried by a Google account: adding it changes how saved progress works and waits for an
owner's go-ahead.

**Pictures:** `preview.jpg` and its WebP copies, and the phone thumbnail, are screenshots of the game itself, a rider
on the trail west of town.
