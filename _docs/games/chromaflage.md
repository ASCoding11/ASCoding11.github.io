# Chromaflage

`e63334287a3deaa3/chromaflage/` · [All notes](../../README.md)

Chromaflage (Back Room), paint-yourself hide and seek for up to 8 players (Three.js, Firebase Realtime Database
rooms under `rooms/cf-…`, same project and rules as Rumble Karts; Quick match uses `rooms/cf-pub-1` to `cf-pub-4`;
invite links go through the home page as `#cf-<code>`). Hiders paint their own bodies in a paint studio (brush, an
eyedropper that reads the true colour of whatever surface you click, fill, undo, glossiness) and pose to hide
(crouch under tables, lie under beds, flatten, or stick to a wall with G or the Stick button and slide up, down and
along it at any height, upright or sideways, until they jump to let go); seekers tag them with a blaster that fires
a shot every 0.18 s (`FIRE_GAP`) for as long as the mouse button or the touch Tag button is held, with no reload
pause: a miss costs one of 10 ink (`INK_MAX`), a hit costs nothing, and ink trickles back all the time at one shot
every 2.5 s (`INK_REGEN`), so a seeker can keep firing at a hider who jumps about but blind spraying soon runs the
tank dry and then gets a shot every 2.5 s. Fire rate and ink live only on the seeker's computer, which also decides
hits (a ray against the hiders as it draws them) and sends a tag claim (`tg`) for the host to check, so changing
them needs no change to the room data. Modes: Classic and Infection. Like Showdown, everything travels through each
player's own node at `rooms/cf-<code>/players/<uid>`, because the shared rules expect `n, c, x, z, h, ts` there and
refuse other paths (such as `events`) for new prefixes: position and pose (`y, po, fl, p`, and `wl`: 0, or 1 to 4
for the way the wall a hider is stuck to faces, with `y` its height), body (`s` shape, `sz` size, `rf` glossiness),
paint (`pv` version and `pd`, the 256 × 256 body texture as a WebP data URL, or JPEG where the browser can't make
WebP, re-sent at most every 1.2 s and only when it changed, so late joiners read it straight from the node; the game
relay takes 4 KB in one message and a detailed pattern is 10 to 20 KB, so `pd` is a smaller or rougher copy that fits
(`Paint.encodeIn`, `PD_MAX`), and once the brush has rested for 2.5 s the whole picture follows in pieces, `f0`, `f1`…
with their count in `fn`, each marked with the `pv` it belongs to: a page puts them together when all of one version
are there, and a page from before the pieces keeps showing `pd`), the last shot (`sh`), squeak (`ta`) and tag claim
(`tg`). The host (newest host number `he`, else whoever has been in the room longest) publishes the round as JSON in
its own `rs` and checks tag claims loosely; if it leaves, the next player carries on from the last round it saw. A
page the server has stopped answering for 5 s, or that has just woken up, neither makes itself host nor runs the
round until it has been answered again for 1.5 s (`Net.sure`), so somebody coming back never pulls the room into an
old round. The page doesn't leave the room itself when it closes: `netrelay.js` says goodbye, and joins again if the
browser shows the page again (Back and Forward), which then counts as out of touch. The running scores `sc` and `tn` keep at most 12 people, those in the room first (`keepFew`), so `rs`
always fits in one message.
Anything read from another player's node is untrusted (any player can make itself host with a high `he`):
`sanitizeRS` rebuilds a received round state field by field (known phases, numbers clamped, player ids checked and
lists capped, settings through `cleanSet`), `remoteTarget` keeps positions inside the map and angles finite, and
scores are shown as numbers, so keep new round-state fields going through `sanitizeRS` and escape anything put in
`innerHTML`. A tab in the background gets no animation frames, so a 1 s timer keeps its node's `ts` fresh and, for
the host, keeps the round ticking. Bodies are modelled about 1.7 units tall and drawn at `BODY` (0.64) times their
size setting, so Normal is about 1.08 m. The Doll is a soft, rounded figure (a big round head on a short neck, a
plump body, thick arms ending in mittens with a thumb, thick legs ending in soft shoes, two small eyes), each part
turned on a lathe (`latheGeo`, `dollParts`) with the texture spread evenly up the profile; the ends of the arms and
legs are then pulled into hands and feet (`bent`), which moves points but never the texture's layout; the Block is a
slim slab. Each body shape has a 256 × 256 texture atlas where every texel knows its 3D spot on the body, so brushes
paint by distance in 3D (`atlasOf`, `Paint`). Keep each part's region of the atlas (the `rect` passed to `latheGeo`)
when reshaping a body, or saved and synced paint jobs land on the wrong parts; the Doll was reshaped inside the same
regions, so paint saved before that lands on roughly the same places. Maps are axis-aligned boxes plus round props,
built by `buildManor` (Hollyhock Manor: 48 × 38 m, a party night in a country house, with an 8 m grand hall whose
staircase climbs to a gallery, ten rooms under 4.2 m ceilings), `buildMuseum` (Marlowe Museum: 58 × 50 m, a 7 m
lobby, a top-lit grand gallery with free-standing walls, six galleries, a gift shop, a café and the storeroom)
`buildRyokan` (Kirinoya Inn: 50 × 40 m, a Japanese inn round a glass-roofed garden courtyard, with four tatami guest
rooms, a banquet hall, a tea room, a futon store, the hot-spring bath, the kitchen and a games lounge), and six
everyday places: `buildSchool` (Birchwood High: 44 × 32 m, a locker-lined corridor, two classrooms, a science lab, a
library, an art room, the staff room, toilets and the PE store), `buildOffice` (Larkspur & Co: 48 × 34 m, a
reception, an open-plan floor of desk pods, a meeting room, the manager's office, a kitchenette, a server room, a
store, a lounge and toilets), `buildMarket` (Greenleaf Market: 50 × 36 m, a 4.2 m supermarket floor of aisles,
produce tables, chillers, freezer islands, a bakery, a deli and six checkouts, a café, the bakery kitchen, a
stockroom with pallet racking and a forklift, the staff room, an office, toilets and a cold room), `buildHotel`
(Hotel Bellamy: 48 × 36 m, a marble lobby with columns, a piano and a reception desk, a bar with a pool table, a
restaurant, and off a carpeted corridor five guest rooms, each with a bathroom whose bath you can climb into, plus
housekeeping and the laundry), `buildLeisure` (Riverside Leisure Centre: 50 × 38 m, a 7 m sports hall with
bleachers, hoops and a climbing wall, a gym, a dance studio, the reception and café, two changing rooms with lockers
and showers, first aid, the equipment store, an office and the plant room) and `buildFlats` (Maple Court: 46 × 31 m,
four flats off a landing, each with a living room and kitchen, a bedroom, a children's room with bunk beds, a study,
a hall and a bathroom, plus the residents' laundry and the bike and bin store; the north flats are the south ones
mirrored by `flat()`). The everyday maps share painters, `everydayMats` and the `everyday` furniture (desks, office
and school chairs, lockers, gondola shelving, counters, divans and bunk beds, bathroom pieces, gym kit, bleachers,
trolleys, pallets). Walls, floors and ceilings come from `kit`: `wallX`/`wallZ` build a wall as two half-thick
slabs, one per room, each reaching 1 cm past the centre line so the two overlap and leave no seam to slip into, each
from a side spec (`w` wallpaper, `lo` and `lh` lower panelling, `h` height, `base`, `rail`, `crown`, `casing`), with
door openings and their casings; `win`, `pic`, `flat` and `sconce` hang windows (an evening view), framed pictures,
signs and wall lights, and `ag` places furniture with its back to a wall. Wall slabs are marked `wall`, and trims,
pictures and curtains are not solid, so a hider can still stick to the wall behind them. The `Builder` helpers are
`box`, `at` for turned furniture, `prop` for round things from the shared `geo()` cache (baked with the boxes into
one mesh per material, so a map is about one draw call per material), `ceil` for ceilings drawn from below only so
the menu's view from above looks into the rooms, `spot` for places bots hide under tables, beds and the inn's futon
cupboard, and `lamp` for point lights, of which only six spread-out ones are used, three on the Fast setting; the
furniture helpers are in `furn` (tables, round tables with cloths, chairs, benches, sofas, beds, a grand piano, a
fireplace, plants and palms, lamps and chandeliers, washing lines, curtains you can walk into, vending machines,
plinths and mannequins, which make good decoys). The bots only walk the floor: the manor's gallery and the inn's
raised entrance step are for players. Each map gives `spawns`, a `seek` start and an `attract` spot for the menu's
doll. Boxes marked `soft` (cloth and leaves) block the view and the seeker bot's line of sight but not the blaster's
pellets. The boxes are also the colliders, the bots' navigation grid, line of sight and the surfaces the eyedropper
and bots sample; they are filed in a 2 m grid (`buildGrid`, `solidsIn`, `rayMap`) so rays and collisions stay quick.
Every pattern is drawn on a canvas by the `P` painters (damask and striped wallpapers, wood panelling, marble,
tatami, shoji and fusuma, rugs, portraits, landscapes and modern paintings, and so on), from a fixed seed so all
players get the same map. Every room must keep a ceiling.

**Loading and speed (December 2026):** the menu is up before any map is. What must not break:

- **Maps are built a step at a time.** The `build…` functions and `Builder.finish` are generators, and each `yield` is a
  place to stop. `prepare(i)` starts a map, `work(ms)` (from `step`) carries on with it, `whenReady(i, fn)` calls back
  when it is built and `loadMap(i)` puts it up now, finishing whatever is left at once. Every `r()` call, box and object
  comes in the same order as before; keep it that way (no `yield` may decide anything). A practice button pressed early
  says "Getting the map ready…" and starts when it is. `warm` draws a new map's meshes into a tiny off-screen picture, a few at a time,
  before it is shown. The menu's bodies are then made one a picture (`startAttract`).
- **Shadows** (see SHADOWS in the code): a map's shadows are drawn once and kept in their own picture; each shadow
  redraw only puts back the places where bodies were (`mend`) and draws the bodies and their gear again. Set
  `still.ok = false` if anything changes in the map's shadows or the sun. It leans on how three.js r128 draws shadows.
  A browser without WebGL 2 draws everything every time, as before.
- **Lamps out of reach are skipped** by a one-line change to three.js's light shader at load. They added nothing to the
  pixel, so what hiders and seekers see is the same; check the change if three.js is ever updated.
- **Time:** `frame` counts up to 0.15 s a picture and `step` works through it in steps of at most 0.05 s (`tick`), so
  the game keeps its speed down to about 7 pictures a second (it used to slow down under 20). Positions are still sent
  at most once a picture.
- **A paused practice game stops drawing** after a few pictures (half a second, and once effects are over). `fresh()`
  asks for more; call it after changing anything that can be seen while paused. `autores.js` is held then, and while a
  map is being built, so that neither makes it lower the resolution.
- Shader error checks are on only on localhost.

**Alone in a public lobby (December 2026):** Quick match with nobody else there starts a round against bots after 2 seconds (`FILL_WAIT`, `fillTick`), first as a hider; Play again switches sides. It is the practice round (`startPractice`) on this player's computer only, with `G.fill` holding the lobby's own round state. Meanwhile their node in the room still says `lobby` and only its heartbeat moves, so Quick match keeps sending people there and older copies of the game see an ordinary waiting lobby. **Nothing about the bots, and no result, may be written to the room.** The first real player (`onNode`) calls `fillEnd`: the bots go, the lobby comes back, and the shape, size and paint chosen meanwhile are sent. Left alone again, the bots return. They don't come while this player is paused, in the paint studio or not the host, or while the connection is down, and never in a private room.

**Leaving the app on a phone (December 2026):** in solo play, going out of the app opens the pause menu, so a call never costs
a game. Online play never pauses. While paused in practice `now()` stands still, so the clock on screen does too.

**What you see is not the boxes** (December 2026): `shapes.js` (`window.CFShapes(THREE)`, whose top comment lists
everything in it) makes the furniture, mouldings and one-off pieces that are drawn, while the plain boxes stay
exactly as they were for collisions, bot paths, line of sight, the eyedropper and the bots' paint. So a piece of
furniture is a `box` that is solid but not drawn (`ghost` or `skip`) plus the shape drawn in its place, and
`Builder.box` itself gives plain boxes soft edges. A panelled, shelved or drawered front is a relief: `shapes.js`
cuts depth into the same picture that the box wears, from the marks its painter leaves with `rel()` (book rows,
panels, drawers), so what a hider samples is what is on show. Shapes wear the map's own materials with the picture
placed as it was on the box. Keep the boxes and their order when changing a look (saved spots, bots' seeded hiding
places and fairness between players on different settings depend on them), and compare the boxes, navigation grid
and `spots` before and after. There are two levels: full, and a lighter one with fewer rings and flat fronts for
Fast; a computer whose resolution `autores.js` had to drop below 55% gets the lighter shapes from its next map on
(`chroma-light` in localStorage, cleared by choosing Pretty). Shadows are drawn again every other frame
(`shadowTick`; only the bodies, see Loading and speed below). The seeker's goggles, belt of paint tins and blaster are one shared set per body shape (`gearOf`),
and `Avatar.gun` stays the point shots leave from. To add a map, write a `build…` function and add it to `MAPS`,
then check it the way the existing ones were checked: every spawn, the seeker start and every bot `spot` free and
reachable from the seeker start, a ceiling and a floor everywhere, no ray escaping the shell, and no solid furniture
cut into a wall. Bodies collide as their pose's footprint circles against the boxes (`moveEnt`): each move is cut
into steps shorter than the body's radius and anything it runs into pushes it back out the face it came in through
(`pushOut`), so nothing can be crossed in one frame; a box whose top is within a step of the feet (`stepOf`: 0.45 m
standing, half the body's height crouching or lying) is climbed only when there is room to stand on it, otherwise it
is solid (a chair seat over its legs, a bed frame under its quilt); a box whose bottom is within 1 cm of the top of
the head doesn't block, so a body that just fits under a table fits; low furniture is solid down to the floor unless
the gap under it is at least as tall as the smallest lying body (`minGap`, the Petite Block, about 0.15 m:
`Builder.finish` adds an invisible collider under anything lower); a body that finds itself inside something (after
growing, say) moves to the nearest free spot that isn't across a wall (`freeSpot`, `wallBetween`), and a move never
ends on the far side of a wall. The practice seeker bot "sees" by rendering a small view of you with and without you
and comparing the colours (`perceive`, delta E), so better paint really does keep you hidden; it sweeps its gaze up
and down so it can spot hiders high on walls, and furniture blocks its view. It looks four times a second and grows
suspicious the plainer you are. One look at a still hider who stands out plainly (`plain` in `perceptionStep`: over .25
of suspicion from a single look) sends it over to check; anything fainter has to add up to .35 first, as before. Keep
both: without `plain`, a bot whose patrol turned it away after one look forgot an unpainted hider. Once it stands
at a spot it came to check it stays about six seconds, longer only while it has glimpsed you in the last five
(`peerT`, `seenT` in `aiSeeker`); before that it could stare at an empty spot for half a minute. Practice hider bots sometimes hang on
walls or tuck under furniture. Online rooms follow a daily map rotation: `dayMaps` shuffles all the maps with the
day number as the seed (days start at midnight US Eastern standard time, `DAY_SHIFT`) and keeps the first three, and
the map is `dayMaps(now)[floor(now / 15 min) % 3]` (`rotMap`), worked out from the shared server clock (`Net.now`).
The host publishes it as `rs.map` in the lobby and when it starts a round, so a round in progress finishes on its
map and the next round or the lobby moves on; the lobby shows the map now and "Next map in m:ss" with the next map's
name (`rotText`), and the menu names today's three. The host of a private room can still pick a single map instead
of "Daily rotation" (the `map` round setting, -1 for the rotation); Practice has a picker of every map; Quick match
and invite links are unchanged. Nothing is stored online between rounds; your name, body, last paint job and
settings are saved in the browser under `chroma-…`. Parties can launch it (its row in `GAMES` in `party.js`). On
touch screens the page adds `touch` to `body`, and the `body.touch` rules at the end of the stylesheet place the
HUD, the lobby card and the paint studio for phones held upright or sideways (keep them clear of the stick and
buttons when adding HUD pieces). On phones the studio shows its tools above the colour square: a swipe on the square
picks a colour and can't scroll, so anything below it is hard to reach. The Controls lists are swapped for the touch
buttons. The lobby card and the paint studio scroll an inner box (`.lb-body`, `.st-body`)
instead of the card itself, because Chrome can leave a blank patch in the 3D view under a scrolling box with a solid
background. Effects (`splat`, `pellet`, `confetti`, `puff`, all under `fxRoot`) are drawn only on each player's own
computer and are hidden from the practice bot's eyes (`perceive` hides `fxRoot`), so they can be restyled without
changing what can be hidden against: a pellet is a short streak with a pale tail and a small flash at the blaster,
the mark it leaves is one of five splat shapes made once by `splatGeo` (a wobbly blob with lobes and stray drops, in
the same pink and about the same size as a plain round mark) that pops open and throws off a few drops, and a find
adds a gold ring and a sparkle to the confetti. The Fast setting gets fewer drops and less confetti (`fxHigh`). On
the HUD the crosshair kicks on each shot, the FOUND banner, the "Found …" text and the Still hidden number pop when
they change (`hudPop`), the clock turns pink and beats in the last ten seconds of hide or seek time, and the results
card rises into place; all of these are skipped when the device asks for reduced motion. Lighting, shadows, map
colours and patterns, the paint palette and how paint is sampled were deliberately left alone, because in this game
any change to how a surface is lit changes how well a paint job matches it.

**Controllers** go through [controls.js](../site/controls.md) (`PAD`): left stick walks, right stick looks, RT tags (held, it
keeps firing), A jumps or lets go of a wall, B crouches, X lies, LB flattens, RB sticks to a wall, d-pad left and right
turn the body (or change who you watch), up squeaks, down moves into the lobby card (`padX.card`; B leaves it), View is
Ready and Y opens the paint studio. In the studio the left stick moves a dot (`#padDot`, `DOT`) over the whole screen,
slower over your body, and RT or A presses what is under it: your body to paint, or anything in the panel
(`dotDown`, `dotDrag`, `dotUp`). LT takes the colour under the dot, the right stick goes round your body, LB and RB set
the brush size, d-pad up and down zoom, X undoes, Y or B closes.

**Every stroke must end in `endStroke`**: while `G.stroking` is on, paint is not sent to the others. It also runs when a
second finger lands (to zoom) and when the studio shuts with a finger still down, and `closeStudio` clears `SC.ptrs`; a
finger left in there made every later touch count as a pinch, so the brush was dead until the page was loaded again.
The thumb that holds Tag can slide to aim (`lookBy`).

**Turkey Week** (`../events.js`, November 15 to 26, 2026): seekers wear a pilgrim hat as part of their gear; hiders
never do, because a hat would give them away: one shared hat geometry and material from `events.js` (`tkHat`), one
extra draw call each. The game reads the one Turkey Week switch on the Back Room page (see `events.js` below) once,
when it loads (off means no hats are made); it has no button of its own.

**Seeker kit** (hidden: captains only for now; `KIT_PUBLIC = false` and `kitOn()` in `index.html`, and
`?seekerkit=1` turns it on for testing, on localhost or in an automated browser only): seven hats (a detective
deerstalker, a safari hat, a painter's beret, a museum guard cap, a hard hat, an exterminator cap and goggles), four
tools that take the blaster's place in the hand (a magnifying glass, a paint scraper, a spray bottle and a feather
duster), plus, from 19 Nov, twelve more hats (8 to 19: team cap, football helmet, sweatband, referee cap, pirate hat
with an eye patch, fedora, top hat, robot antenna, champion headband, hockey helmet, bowler hat, mascot ears) and
eight more tools (5 to 12: foam finger, pirate hook, walking cane, whistle, tennis racket, hockey stick, spyglass,
robot claw), each still one merged mesh, a paint splash when the wearer catches someone (a ring of see-through
droplets that flies outward and is gone within 0.6 s, and a small SPLAT! above the caught hider's head) and a caught
animation for the hider they catch (it hops and pops along its own up direction, spinning only when it was upright),
all drawn by `kit.js`, which the page fetches only when this player may open the Seeker kit (a button under the body
choices on the menu opens a screen with a model of you as a seeker; pressed while the map is still loading, it opens
as soon as the map is up) or someone in the room wears a kit; for everyone
else it never loads and every hook (`if(CK)`) does nothing. Seekers only: hats and tools are added inside the seeker
gear (`Avatar.gear` and `Avatar.gun`), which the page shows only while a body is a seeker, and the two effects start
only once the host has marked a hider found, are drawn under `fxRoot` for at most 1.2 s and leave no marks, so
nothing changes how a hider looks or how easy a hider is to see while hiding. Shooting is still the camera's ray, so
a tool changes neither reach nor tagging (the pellet still starts at the hand), hats stay low and above the visor,
and your own hat and tool are hidden while the camera is pulled in close to them. A kit is four item numbers, the
`no` of Chromaflage's items in `cosmetics.js` ([hat, tool, splash, caught], 0 for none; `kit.js` keeps its lists in
the same order, so never reorder them), saved as `chroma-kit` and sent in the player's own node as `kt`
(`'3.1.1.0'`, only when something is worn; older pages ignore it, and `kit.js` checks every number and draws the
plain gear for one it does not know). Each hat and tool is one mesh (its pieces merged with vertex colours, one
geometry per item, one shared material); a tool takes the place of the blaster's two pieces (with no tool picked,
the page's own blaster stays) and a hat replaces the Turkey Week hat, so dressing up adds one draw call at most. It
has Spanish: its words are in `chromaflage/es.js` (lang.js; map names and the signs inside the maps stay in
English), with a Language switch in Settings and the pause menu.

**Choice buttons on a touch screen (December 2026):** bots, hide time, rounds and the other rows are 38 px high (`pointer:coarse`); a mouse
keeps 29.
