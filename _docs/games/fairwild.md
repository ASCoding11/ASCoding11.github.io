# Golf Tour

`e63334287a3deaa3/fairwild/` · [All notes](../../README.md)

Golf Tour (formerly Fairwild; Back Room), a full-length golf game: solo rounds, tournaments and match play against
computer golfers, up to 8 on one device, or online matches for up to 8 (the page and its looks in `locker.js`,
three.js r187 from `/lib/three/r187/` with `../autores.js`, Web Audio; Firebase only for stats.js and online matches
under the prefix `gt`). It is not mini golf and is kept clearly apart from Putt Putt: real par 3, 4 and 5 lengths, a
14-club bag (`CLUBS`: carry in metres, launch angle, spin, back-swing time) and five original 18-hole courses, all
par 72, in `COURSES`: Saltmere Links (coastal links, firm and windy; style `links`), Pinecrown (mountain forest,
thinner air so the ball flies further; `mountain`), Redrock Canyon (desert, where the deep rough is open desert;
`desert`), Gullcrest Bluffs (fairways along the top of sea cliffs between wind-bent cypress, with a shingled lodge
on the headland behind the 9th and 18th greens; `coast`) and Peachwood Glen (rolling parkland between tall pines,
with azalea beds, dogwood, white sand and ponds; `park`). Names, hole lists, courses and art are ours: Gullcrest and
Peachwood take their setting from clifftop resort golf and pine-and-azalea parkland in general, and copy no real
course's holes, pars, names or buildings. Keep it that way.

**Holes are generated, not stored:** `genHole(course, n)` builds each hole from a seed (`course.seed` and the hole
number, mulberry32), so a hole is the same every time it is played. Each `COURSES` hole is `[par, length, flags]`
(flags ask for a dogleg, water, a creek, a forced carry and so on). The hole is a centre line with rounded doglegs;
`H.h(x,z)` (height) and `H.surf(x,z)` (one of the `SURF` types: out of bounds, tee, fairway, rough, deep rough,
bunker, green, fringe, water; the deep rough is named per course, `deep`) are analytic functions of it, and the
painted ground texture, the terrain mesh (fine near the hole, coarse out to 1.5 km), the mini-map and the physics
all use the same functions, so what you see is what the ball hits. Changing a seed, a hole's flags or the shape code
changes the course for everyone, and an in-progress saved round would then resume on a different hole, so treat them
like saved data.

**Water and greens:** after the ponds are laid out, `genHole` slides any pond lobe that reaches the green (and
shrinks it if sliding 16 m is not enough) until its bank (`pondQ` 1.45) stays outside the green, its fringe and 5 m
of grass, then moves any pin spot within 2.5 m of sand or water in towards the middle of the green. Both draw no
random numbers, so every other part of a hole is unchanged; only the holes whose pond ran into the green (Peachwood
Glen 3 most of all, where the front of the green sloped into the water and a pin stood at its edge) changed. Rough
also runs all the way round each green (`H.grA`/`H.grW`, painted and in `surf`) instead of stopping in a straight
line where the centre line ends; trees are still placed from the surface without it (`surf(x, z, 1)`), so they stand
where they always have. Each pond is one water mesh (a grid carrying `pondQ` in `uv.x`, faded and cut off in the
shader), not a disc per lobe: overlapping discs in one plane flickered in blocks. Trees and grass tufts are
instanced; the far ring of hills, mountains or mesas is one mesh. The first three courses' holes must keep
generating exactly as they do (a saved round resumes on them): new styles get their own branches in `genHole`, and
anything added to an old style (Redrock's extra palo verde and scrub) draws from a separate random stream after the
original loop. The coast style adds `H.seaSide`/`H.seaDist` (the cliff edge; beyond it the surface is water, played
as a water hazard) and `H.lodge`.

**The look:** each course has its own hour in `LOOK` (Saltmere a gold late afternoon by the sea, Pinecrown a clear
mountain morning, Redrock the last hour before sunset): sky colours, sun and sky light, haze (`atm`) and the ground
palette. The picture is tone mapped (ACES), so the painted ground texture is an sRGB texture and colours written as
numbers for vertex colours are light values. One model of the air does all the distance: `atmo(shader)` replaces the
built-in fog on a material (`hazy(material)` for plain ones) with haze that thins with height and is warm towards
the sun, worked out per vertex; the sky shader and the water use the same colours (`ATMO`, `SKY_GLSL`), so land, sea
and sky meet without an edge. There is no `scene.fog`. `setCourseLook` puts the sun low and to one side of the line
of play, from the hole's seed, so it only changes the picture. The ground shader (in `buildTerrain`) draws the
mowing itself from a small mask texture that `paintSurface` paints beside the colour texture (red fairway, green
putting surface, blue tee): a diamond cross-cut on fairways and straight stripes on greens and tees, sharp at any
distance; it also adds sandstone bands on mesa cliffs, wet sand and a moving foam line on the beach, and on High
slow cloud shadows. Close to the camera it works in the ground itself from two small tiling textures made at load:
`GRASS` (blades of turf, as a normal and a brightness) and `GRAIN` (sand with ripples, gravel, pine straw), fading
out by about 95 m, with a coarser copy to about 330 m. A second mask from `paintSurface` (`mask2`: red sand, green
mown rough) and `uWild` (what the deep rough is made of on that course) say which goes where. `paintSurface` also
gives every bunker a turf lip, shade under the edge nearest the sun and a bright far face. So the mini-map, which is
drawn from the colour texture, has no stripes. To stay quick the ground shader skips what cannot be seen: past 95 m
it reads only the coarser grass and grain, past 330 m none, the fine noise stops by 170 m, and the broad noise
(`vTer.x`) and the cloud shadows (`vTer.y`) are worked out per vertex. Past the painted area the ground (`farColor`)
starts as the same deep-rough colours, mottled the same way, and only turns into the far country's forest, meadow or
desert a few hundred metres out; the painted texture fades into it along a ragged line. The turf colours in `LOOK`
are toned down once at load (a little greyer and warmer) so they read as real grass, not neon.

**Plants:** every plant is built in code from a few helpers (`limb`, `column` for ribbed cactus stems, `crown` = a
small leafy heart wrapped in `leafCards`, `skirt` for conifer boughs, `blades`, `stone`) and drawn with one shared
material, `plantMat`, whose texture is a leaf atlas painted on a canvas at load (`paintLeaves`, ten cells: broad
leaves, pine needle tufts, twigs, cypress sprays, a fir bough, blossom, lobed oak leaves, a fern frond, a pampas
plume, an open flower head). A second small tiling texture (`BARK`: furrowed bark, pine plates, smooth aspen bark
with eyes, leaf mass) gives trunks, cactus ribs and rock their surface and bump, picked per vertex by the `bk`
attribute. Trunks are curved and tapered with a root flare, forks and limbs that reach every leaf lump; shade where
parts touch is baked into the vertex colours; and the vertex shader sways everything in the wind (`skyU.uTime`),
more with height, with a flutter on the leaf cards (the shadow pass does not sway). Cards are cut out by the atlas
(alpha test, alpha-to-coverage on computers), lit the same on both faces, and get a little sunlight through the leaf
from behind; solid parts (trunks, cactus, rocks) carry uv (-1, -1), which the shader reads as "no texture".
`MODELS[name](lod)` makes each plant at four levels of detail (`lodGeo`), and `lodPlants` picks a level for every
plant from its distance to the camera (`DIST` in `buildTrees`: trees, bushes and ground cover each have their own
ranges, shorter on Low), with a margin so a plant on a boundary does not flicker. It runs from
`scene.onBeforeRender`: wrap that handler if you need it too, never replace it. It also leaves out every plant
outside the camera's view (a sphere per plant, `G.rad`, against the view frustum), and runs again whenever the
camera has moved 1.5 m or turned; on the one frame the shadow map is redrawn it keeps every plant, so each one's
shadow is in the map whichever way the camera later turns. `buildTrees` returns one group of instanced meshes, with
every level of every model made while the hole loads (making one mid-shot was a visible hitch). Past the painted
ground it adds the country round the hole (more of the course's own trees, scrub and rocks, thinning out over about
320 m, gathered in stands with clearings): looks only, out of bounds, with no collisions or real shadows, from their
own random stream, so the hole is unchanged. Plants stand on the drawn ground (`groundOf`), which is coarse far out.
`genHole` still only places collision types (`TREE_COL`: 0 fir, 1 broadleaf, 2 bush, 3 saguaro, 4 desert shrub, 5
rock, 6 cypress, 7 azalea, 8 tall pine, 9 dogwood, 10 palo verde); `FLORA[style][type]` lists the models that can
stand in for a type on each course (picked by position, so a hole always looks the same), and every model stays
inside its type's collision shape. `DECOR[style]` is ground cover with no collision (bunch grass, ferns, heather,
pebbles, small scrub), scattered by `buildTrees` over the deep rough near the hole. The sky shader takes `LOOK.sky`
(`uSkyFx`: dusk colouring, high streaks, a cloud bank on the horizon, glow round the sun). `buildLodge` builds
Gullcrest's hotel (shingle walls and roof with normal maps, a stone plinth and terrace, chimneys, framed windows
with lit panes, dormers, verandas, a porch and lanterns). `buildFittings(H)` adds what stands round a hole, merged
into a few meshes with bevelled edges and baked shade: a wooden tee sign painted on a canvas (hole, par, length, a
sketch of the hole, the course name), a bench, ball washer and bin behind the markers, a rake beside each bunker
that has clear rough next to it, and 100/150/200 posts at the fairway edge on par 4s and 5s. Everything is placed
off the tee, fairway, green, sand and water and has no collision. Tee markers have their own shape on each course;
the pin has a striped foot and a cloth flag that ripples with `GS.wind` and carries the hole number; the cup is a
recessed white liner; the ball has a dimple normal map and sits on a lathe-turned wooden peg. The tee is a rounded
box on a collar of mown rough that runs into the rough band (`H.surf` calls the collar rough, so it plays as it
looks; it lies inside the tee chute, where no tree stands, so no hole's trees changed). Distances on the sign and
posts are painted when the hole is built, so a metres/yards switch shows on them from the next hole. `paintSurface`
paints a patch of shade under every tree, and on Low, where the shadow map is off, their long shadows too.
`buildRing` builds the far country: snow peaks behind forested foothills, mesas, buttes and a far wall, or farmland
hills with islands and a lighthouse out to sea. Its rings are closer together near the hole (`ringsOf`, fewer on
Low), and `RELIEF` tilts the light by the slope of a height read from the detail texture, so peaks show ridges and
mesa walls show worn columns. Do not use `dFdx`/`dFdy` bump on it: at that distance it breaks into square noise. The
golfer is a jointed figure of 18 rigid pieces posed in code, each lofted from rings of points with its shade baked
into the vertex colours: a polo with collar, placket and folds, belt, creased trousers, saddle shoes, a face with
eyes, brows, ears and hair, a six-panel cap, hands closed round the grip with a glove on the lead hand, and a
driver, a cavity-back iron and a mallet putter. One material and one small array texture (knit, twill, skin,
leather, creases) give the cloth its weave, with vertex colours as the tint, a rim of sky light and a sheen on
steel. Phones build a lighter copy. `golferPose(a, kind)` sets the whole body and club for swing angle `a` (0 at
address and impact, negative in the back-swing, positive in the follow-through; `kind` is `wood`, `iron` or
`putter`), and `golferOutfit(shirt, trousers, cap)` recolours it per course (`LOOK.kit`). The hands are one wrapped
surface for the four fingers (a ridge per finger, the index reaching furthest round the grip) with the thumb along
the top, not four separate tubes.

**The golfer on screen** is one of the site's photo-real people (`person.js`, body `golf` and head `stubble` from
`../peoplekit/`, `../../site/peoplekit.md`); the jointed figure above is still built and posed, and is what shows if the files
can't be had. The face loads half-size; opening the Wardrobe or the Locker calls `golfer.userData.close()`, which fetches the
full-size one. `person.js` wraps `golfer.userData.pose`: after each pose it puts the person's hips, chest, head, knees and feet
where the pieces are, closes both hands round the plain club's grip (finger shapes worked out once) and reaches the arms to
them, then moves the replaced pieces to layer 1, which no camera draws. Hats, clubs and most Locker add-ons are still the
figure's own pieces (the head ones ride on the person's head, a little bigger). Wardrobe's tops, the glove and the Locker's
painted outfits are drawn by a shader on the person, found by where a point is on the resting figure; `golfer.userData.suit`
(set in `locker.js`) hands it the outfit's pictures, sleeve length and bare legs. On an outfit with long
trousers the cloth goes on down to the shoe (the pictures stop at a sock); on shorts and knickerbockers (`gpLeg`: 6, 11 and 12)
the trouser legs below the knee are drawn in to a calf. The palette entries are used as they are, so
course kits, Wardrobe and local-match colours need nothing extra. Hair under a hat is drawn in (not under a visor). Its ground
shadow is a skinned copy in `gShadow`. While he stands over the ball he breathes slightly. There is one man golfer and no
walking animation: he is placed at the ball.

**Wardrobe** (title screen): `golferWear(hat, top, topColour)` swaps what is worn. Hats are `cap`, `visor`,
`bucket`, `flat` or `none` (no hat and the visor show `hairTop`, hair over the crown); tops are `polo`, `qzip`
(quarter-zip), `wind` (windbreaker), `vest` (sweater vest) or `jacket` (a blazer, the champion's green jacket look:
our own generic design, no club names or logos). Each is its own piece posed with its body part (`FOL`), so only the
one worn is drawn; the long-sleeved tops add sleeves over the arms, and the quarter-zip and windbreaker hide the
polo collar (`poloCollar`). The top's colour is palette entry `JKT` (`JTRIM` a darker shade for lapels and trim,
`CREST` the gold of the buttons and crest). `dressGolfer(lpCol)` puts on the chosen look (`wardLook()`): `fit`
`course` is the course's own kit with a cap and a polo (the default, so nothing changes for players who never open
Wardrobe), one of `WARD_FITS` is a ready-made look, and `custom` is the player's own (hat, hat colour, top, top
colour, shirt, trousers from `WARD_HATS`, `WARD_TOPS` and `WARD_COL`). In a local match the top (the polo, or what
is over it) takes each player's colour (`lpDress`). Saved in the browser as `fairwild:wardrobe`
`{ v: 1, fit, hat, hatC, top, topC, shirt, trou }`. While it is open the camera circles the golfer on the tee
(`GS.mode` `ward`), beside the card on wide screens and above it on phones. The shadow is the same pieces laid flat
on the ground away from the sun (`updateGolferShadow`, with the stencil buffer so limbs do not darken each other),
because one shadow map covers the whole hole and is too coarse for a figure. A soft vignette is a CSS layer (`#vig`)
over the canvas.

**Finishing pass:** on computers at High graphics, `drawFrame` draws the scene to the screen as always, copies it
off (`copyFramebufferToTexture`) and `POST` adds a soft glow from the brightest parts (a chain of half-size blurs),
a little sharpening, a small grade (cooler shadows, warmer highlights) and fine grain: the method of WWII:
Frontline's finishing pass, written again here for a picture that is already in screen colour. It works on the
finished picture on purpose: the haze is mixed in screen colour, so drawing the scene into an HDR target changes
every course's look. Phones and Low skip it. `renderer.info.autoReset` is off and `drawFrame` resets the counters,
so they cover the whole frame.

**Leaves and bushes:** only trunks and rocks are solid. A ball that flies or rolls into a canopy or a bush goes
through it, losing a little speed on the way in (6% in leaves, 10% in a bush) and a little more for every metre
inside (`treeHit`).

**Swing and ball:** a three-press meter (start, power, then stop the marker on the white line). The timing error
past a small window (`DIFFS`: Amateur 44 ms, Pro 27 ms, Tour 17 ms, with Tour faster and without the putting dots)
becomes a hook or slice and a pull or push (inside the window a little of it still shows); the lie scales distance
and spin (rough, deep rough, bunker). The whole shot is simulated when the ball is struck (`simulateShot`, 240 Hz:
drag and Magnus lift, spin decay, wind growing with height, per-surface bounce, spin bite, rolling with the green's
slope, tree and pin hits, the cup with lip-outs) and then played back, which is how the TV camera can cut to the
landing area. `launch(club, aim, power, errMs, pure)` turns a swing into the numbers `simulateShot` flies, for
`strike` and for the caddie's look-aheads (`o.est`: coarser steps, no gusts, trees, pin or cup).

**Run-out, spin and greens:** `spinAt` gives a part swing less spin, so chips run instead of spinning back; `GRIP`
is how much of a lie's spin gets on the ball (rough, sand); `FIRM` is how firm each course is (links most, parkland
least); a fast-rolling ball slows quicker. A driver runs about 24 m on a parkland fairway and 32 m on links, a 7
iron 4 to 10 m on a green, a wedge stops or backs up. Greens run at `DIFFS.stimp` (9, 10 and 11.5 feet by
difficulty, `rollOf`), and the cup only takes a ball that is slow enough for how far off centre it crosses (lip-outs
above that, and the flagstick stops a firm one).

**Rules:** out of bounds is stroke and distance; water asks where to drop (`openRelief('water')`: two club-lengths
from where it crossed, back on the line, or the last spot) unless Settings says Drop for me; Drop (U) calls any
other ball unplayable for one stroke (two club-lengths, back on the line, or the last spot; from sand the first two
stay in the sand, or two strokes takes it out on the line); a drop is never nearer the hole. The most you can take
is 5 over par, or a double bogey in Stableford (`maxStrokes`).

**Caddie and putting read:** `CADDIE()` is `full` (lines the shot up, the default on Amateur), `tips` (advice; Line
it up or V takes it) or `off`; `READ()` is `line` (draws the path), `tips` (slope, break and pace in words), `grid`
(slope dots only, the default on Tour) or `off`. `caddieStart` picks a club and `caddieStep` spends a few
milliseconds a frame correcting it with look-ahead shots until it lands by the pin, or, when the green is out of
reach (`caddieFar`), compares the clubs that leave the best next shot; `CAD.tip` is the answer, the gold mark on the
meter is its power, and `plays` takes the wind (the same shot in still air) and the climb into account. Putts are
read by `puttRead` with a small rolling model (`rollPutt`) on the green's own shape. A test bot that does just what
the caddie says shot 1 over on Pro with 20 ms of timing error and 3% of power error, level par twice with 27 ms and
4%, and 14 over with 35 ms and 5% (one 18-hole round each, so only a rough guide).

**Formats** (`round.fmt`): none is stroke play, `sf` Stableford (`sfPts`), `match` match play (`matchState`,
`matchTxt`: up, down, dormie, 3 & 2), against one computer golfer (`round.opp` `{ n, lv, a, sc, hon, i, h, st, k }`)
or between two players in a local round; `round.mr` holds +1 / 0 / -1 a hole, `fin` marks a match decided early and
`xh` counts extra holes after a halved one. Putts inside 50 cm are conceded in match play, a hole you can no longer
win or halve ends at once, and `given()` also gives short putts in casual rounds when Settings says so (such a round
sets no best score: `round.gim`).

**Computer golfers** are a skill model, not drawn shots (between the `skill model` markers): `cpuHole` draws a score
from the hole's par, length and wind and a standard `a`, the strokes a round worse than a tour player (`FIELDS`:
tour 0, regional 5, club 13.5). Over 15,600 rounds each it gives an average of 71.7 (spread 3.1), 76.7 (3.9) and
85.1 (5.2). The names in `GOLFERS` are made up; keep them that way.

**Tournaments:** `round.tour` `{ v, lv, rounds, rd, n, par, f, me, out, cutAt, win, wonPo }`: 39 computer golfers
and you, over one, two or four rounds of 3, 9 or 18 holes; the field's cards for a round are drawn when it starts
(`tourDraw`) and `tourRows` shows them hole by hole as you play. Over four rounds the top 20 and ties go on after
the second. A tie for first that you are in is played off on the last hole (`round.po`, `playoffHole`) until
somebody wins it. Prizes are XP (`TOUR_XP`). The next round is saved as soon as one ends, so a tournament can be
left between rounds or in the middle of one.

**Practice** (`round.prac`, `PRAC`: range, approach, chip, sand, putt) uses any hole of any course, saves and scores
nothing, and shows carry, total, height, spin and how far offline each ball went; N or the arrow button moves to
another spot.

**Controller:** [controls.js](../site/controls.md) (`PAD`), asked once a frame in `padRead` (A swing, left stick aim, LT fine aim, LB/RB club,
right stick spin, X caddie, Y target view, B drop, RT faster, View card, Menu pause); the menus are the shared script's.

**Storage (localStorage only):** `fairwild:settings` (units, graphics, sound, difficulty, last course and length,
camera, and `caddie`, `read`, `gimme`, `drops`, `speed`, `fly`, `fmt`, `opp`, `rounds`, `field`, all optional),
`fairwild:round` (the round in progress: `v`, course, mode `18`/`f9`/`b9`/`q3`, difficulty, the hole list, index
`i`, `scores`, the current hole's `strokes` and `ball`, and per-hole `winds` and `pins`, saved after every shot so
leaving or closing the tab never loses it; the title screen offers Resume) (newer rounds may also carry `fmt`,
`opp`, `mr`, `xh`, `fin`, `tour`, `po`, `plug` and `gim`, all missing in older ones), `fairwild:best` (best score
per `course:mode`, stroke play only) and `fairwild:tours` (`{ v: 1, played, wins, best }`). Keep these formats
readable by later versions.

**Owners:** the site's two owners (the Captains in `captains.js`, by the Google account signed in on the site) get
owner perks while their Golf Tour switch is on (`BackRoomCaptains.perks('golf')`, the On / Off row at the top of
Upgrades, shown to them only): unlimited XP, where `isCaptain()` makes `xpTxt()` show ∞ and `canPay()` let them buy
without spending, while their saved XP number is left alone, so signing out or switching perks off shows the real
balance again; and a free − / + picker on every upgrade and club set (`setLevel`, plus All max and All stock), which
writes the levels straight into their career, so an owner can play with less power on purpose. The first time an
owner signs in on a browser every level starts maxed (`captainMax`; `fairwild:capMax` marks it done so levels they
lower stay lowered). With the switch off they play on their saved levels with their real XP and normal prices, like
anyone else. It is not a lock, like everything in `captains.js`.

**Upgrades and XP:** finishing a hole earns XP (`XP_HOLE`, plus `XP_SCORE` for par and birdie, `XP_EAGLE`,
`XP_ACE`), finishing a round earns `XP_ROUND[mode]`, and all of it is multiplied by `XP_DIFF` and by `XP_MATCH`
online. XP buys levels in `UPG` (Power: carry; Accuracy: a slower swing meter and a wider sweet spot; Spin control:
what the spin ball does; Recovery: smaller lie penalties) and tiers in `SETS` (woods, irons, wedges, putter: Stock
to Legend, `TIERS`). A level's price is `base × UPG_STEP^level × (1 + owned × UPG_TAX)`, so every upgrade owned
makes the rest dearer: the first few cost one short round each and maxing everything takes about 20,000 XP (a Pro 18
pays about 300). The effects go through `powMul`, `winMul`, `meterMul`, `spinMul` and `recover`, all reading
`LV(id)`, which is 0 in an Even field match. The speed table in `CLUBS` (`c.tab`) reaches 1.56 × full speed so
upgraded power still finds a ball speed; with every level at 0 the game plays exactly as before. Saved in
`fairwild:career` (`{ v: 1, xp, earned, lv: { pow, acc, spin, rec, woods, irons, wedges, putter } }`, localStorage
only, so a player could edit it).

**Buying XP is not switched on:** `XP_PACKS.enabled` is false and `buyXp` does nothing. Until it is true only the
owners see the Get more XP packs (`#packBox`, saying Coming soon); everyone else sees nothing for sale. Selling XP for money must go through the server wallet (`functions/`, like emeralds) with the server
adding the XP, and the career would then need to live on the server too; nothing for that is built yet, and prices
are the owners' call.

**Online matches:** Play online joins `rooms/gt-<code>` on the same Firebase Realtime Database and rules as Putt
Putt (`#gt-<code>` invite links open it; `gt` is in the home page's invite list and on the card's Play button). Each
player writes only `rooms/gt-<code>/players/<uid>`: `n, c, x, z, h` (`x, z, h` always 0, for the shared rules),
`ts`, `j` (join time), `lv` (upgrade levels, one base-36 digit each in `UPG_ALL` order), `mi` (the match being
played, 0 in the lobby), `hi` (holes finished), `st`, `sc` (the card, "4,5,3"), `bx, bz` (where the ball lies, for
the mini-map) and from the host `m`, the match as JSON (`{ id, course, mode, diff, even, seed, t }`, checked by
`cleanCfg`). The host is whoever has been in the room longest and picks the course, holes, difficulty and Stats: Own
stats (everyone's upgrades count) or Even field (`round.even`: every level reads 0). Everyone plays the same holes
with the same winds and pins (from `seed`) at their own pace, so late joiners start from hole 1. A match
starts by itself only for players who were in the room when the host started it (its `t` is later than their `j`);
anyone who comes in later, or back after a reload, gets Join the match or Carry on in the room. Nothing moves in
real time (other balls only show where they stopped), so there is no `netsmooth.js`. A live leaderboard (`#lb`,
under the hole card) shows the top four, and the end screen shows the standings; once everyone still in the match has
finished, the winner gets `XP_WIN` (split evenly by a tie for first, which is nobody's win) and everyone gets
`XP_BEAT` per player they beat. A player who finished stays in the standings after leaving, one whose connection is gone
is waited for a minute (`MP.seen`, `GONE_MS`), and one who gave up or left on purpose is out at once. The tab keeps your card for the match
(`fairwild:match` in sessionStorage), so after a reload Carry on in the room takes you back to your hole and shot. A host
who was away takes on a newer match (`t`) started meanwhile. Match rounds are never written to `fairwild:round`, so a saved solo round is kept,
and don't set a best score. Under WebDriver the 3D drawing starves the page's timers in a software renderer, so a
test that signs in should stub `__fw.renderer.render` while it waits.

**Local play (players on one device):** the New round screen has Players on this device (Just me, 2 to 8) with a
name for each (saved as `fairwild:locals`; `SET.players` remembers the count). A local round carries
`local: { ps: [{ n, c, sc, st, b, prev, done }], cur, order, next }` in `fairwild:round`: each player's name,
colour, card, strokes and ball on this hole. Everyone tees off in the order of the honour (the lowest score on the
last hole, ties keep their order), then whoever is farthest from the hole plays. At each hand-over `lpSave`/`lpLoad`
put the player's ball, strokes and card away and take the next player's out, so the rest of the game plays exactly
as for one player; `GS.round.scores` always points at the current player's card (fix that up after reading a saved
round, since JSON makes two copies). Each player's shirt (`lpDress`) and ball on the course (`lpBalls`) and mini-map
dot are in their colour, and `#lb` shows everyone's score. Upgrades count for everyone; only player 1's holes earn
XP. Local rounds set no best score and are never online.

**Speed:** the shadow map is redrawn once per shot (`prepareShot`), never while aiming; on Automatic graphics a
computer still slow (over 30 ms a frame for six seconds of play) after `autores.js` has dropped the resolution is
moved to Low and stays there (`SET.slow`, cleared by picking Automatic again in Settings).

**Starting quickly (December 2026):** the menu comes up before anything 3D exists, and nobody waits for a hole they
aren't about to play. `layHole` is a generator that builds a whole hole in 400 to 700 small steps without touching the
one on the screen. `layAhead` (first thing in every frame) does some milliseconds of it: `wanted()` says which hole comes
next (the one picked in the menus, the saved round's, or the next one in the round), and in a round it works only while
nothing moves, so never during a swing or a ball in the air. `soon(course, hole, fn)` runs `fn` once that hole is ready,
behind the loading screen ("Getting the course ready…", put in Spanish by a small script right after it, because lang.js starts
only once the page is in) if it has to wait; `buildHole` puts it on the screen, and finishes whatever is missing on the
spot (online matches start that way, so their timing is as it was). The title circles whatever hole is there.
When the first hole is ready it only refreshes the title if the title is still up: someone who has opened another screen by
then, or came by an invite link, stays where they are. Rules for
new work in a hole: put a `yield` after every few milliseconds, take what it needs from the `H` it is given and never
from the global `H`, and add what it makes to `H.group`, or `disposeGroup` can't free it.
- The five tiling pictures (`paintDetail`, `paintGrass`, `paintGrain`, `paintLeaves`, `paintBark`) are painted in three
  workers while the page lays the hole, and in steps on the page where a browser can't. The workers get those functions as
  text, so a painter may use only what is listed in `src()`: no THREE, nothing from the page.
- `paintSurface` reads one dot back now and then (`ink`). A canvas only notes what is drawn and paints it all when it is
  read, which used to be one freeze of up to three seconds.
- The next hole's shaders are ready before the old hole lets go of the same ones, so they aren't made again.
- Paused, the picture is drawn for half a second after a touch, a key or a turn of the screen, and then left alone.

**Stats:** `BackRoomStats.add('birdies', 1)` for every hole under par and `add('rounds', 1)` for every finished
round (leaderboard.js); the leaderboard button sits inside the title screen (`data-board-in`).

**Phones:** `body.touch` (set from a coarse pointer or the first touch) shows the Swing button and aim arrows; the
bottom bar wraps in portrait and stays on one row sideways. The line under the meter names keys, so touch hides it and
`meterUI` writes the steps into the line above the meter instead (3 taps, then POWER at the gold mark, then STRIKE on
the white line); a swing nobody finished says "Too late". Upright, `addressCam` tips the view down so the ball stands
clear above the bottom bar. New round, Practice and the end of a round keep their buttons pinned to the bottom of the
panel, the title fits a sideways phone, and How to play has a touch wording (`.tc`) beside the keys (`.kb`). **Looks:** `locker.js` (`window.GolfLooks`) draws every
item in `../shop/catalog/fairwild.js` (15 outfits, 15 balls, 10 club sets, 10 bags and 10 ball trails) and opens the
game's Locker (the Locker button on the title screen, from `../lockerkit.js`; captains only while payments are off).
It builds with the golfer's own shape kit, handed over as `golfer.userData.kit`, and paints cloth, leather and metal
on a copy of the golfer's material, so a look sits in the same light as everything else. The page asks it three
things: `GolfLooks.dress` (an outfit and the clubs in place of the Wardrobe look), `GolfLooks.frame` once a frame
(the ball, its trail, the bag) and `golfer.userData.after`, at the end of every pose, which hangs the made pieces on
the body. Nothing it draws changes a shot: a club look is exactly as long as the plain club with its head in the
same place, every ball is the same size, and the bag is only a picture (it can't be hit, keeps off greens, sand and
water, and never stands where you are aiming). The trail follows the game's own `trailGeo` and hides the white line
while it is worn. Picking anything in Wardrobe takes a won outfit off, and the Wardrobe screen always shows the
plain clothes and clubs. In a local match the looks are player 1's, like XP; everyone else, and every ball lying on
the course, keeps their player's colour. Online matches never show another player's golfer, so nothing about looks
is sent. The game keeps its colours as plain linear numbers (`THREE.ColorManagement` is off), so a new colour goes
through `lin()` or it comes out washed out. The XP packs in the same catalogue file are a separate thing and stay
off until `XP_PACKS.enabled`.

**Testing:** on localhost `?shot=title|tee|green|approach|flora&c=<course>&h=<hole>` opens a fixed scene for
screenshots (`flora` lines up that course's plant models, `&m=<page>`), and under WebDriver `window.__fw` exposes
the state and the simulation; test runs never write the saved round unless the URL has `?save=1`.

**Spanish (December 2026):** the page's words are in `es.js` (loaded in the head after `lang.js`). Fixed text is
translated on the page by `lang.js`; text built in code, `confirm()` dialogs and canvas signs go through `LT()`, and
`say()` or the `backroom:lang` handler redraws it when the language changes. The HUD, the meter line, the caddie and
the banners are `data-noi18n`, so their words must go through `LT()`. Saved and sent values (`TERMS`, match results,
computer golfers' position words, format names) stay in English and are translated only when shown. The game's name,
course names, upgrade tiers, awards and default player names stay in English. The online lobby's line describing
the match is put on the page in pieces (`replaceChildren`), because `lang.js` only knows whole texts. A new line of
text needs its entry in `es.js`.
