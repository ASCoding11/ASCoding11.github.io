# Tumble Trials

`e63334287a3deaa3/tumble-trials/` · [All notes](../../README.md)

Tumble Trials (Back Room), a knockout party show for up to 16 players (Three.js, Firebase Realtime Database rooms
under `rooms/ko-…`, same project and rules as Rumble Karts; Quick match uses `rooms/ko-pub-1` to `ko-pub-4`; invite
links go through the home page as `#ko-<code>`). Every show, online or solo, starts with at least 16 contestants
(`FIELD`): bots take the places players leave, so a room of 3 plays with 13 bots and a solo show is you and 15 bots;
a party launch (party.js's room `p` + 6 characters, `partyRoom`) is the exception: the show is only the party's
people (`set.bots` 0, no `bm`), the lobby's bot line says "No bots in party games", and a party of one gets a
one-round show on their own; the host's Players setting only caps how many people play. A show is two to four rounds
and a final: races (the first few across the line qualify; falling in the slime puts you back at the last
checkpoint), survivals (no respawns; whoever is still up when the clock runs out or when only the qualifying number
are left goes through) and a final for the crown. Two rounds come before the final in a Short show, three in a
Normal one, four in a Long one (one fewer below 10 contestants, which can no longer happen at the start). `planShow`
makes the plan from the show's seed so that shows differ: the order of races and survivals (never three of a kind
running, never all one kind, so a show can open with a survival), how sharply each round cuts the field (each round
gets a random weight, so one show goes 16→13→8→5 and another 16→9→6→4), whether 4, 5 or 6 reach the final, and which
rounds are used; rounds the show before used come last in the draw, so a show only repeats one when it has run out
of fresh ones. A round always sends on the number it promised: if fewer made it (a race that ran out of time, or
several falling in the same moment of a survival), the places left go to whoever got furthest in a race or was
knocked out last in a survival, and never fewer than two go on. `nextRound` follows who actually came through; if
players leaving means no more are left than the final was planned for, the show goes straight to the final rather
than play a round that could knock nobody out. A show can only start with one contestant in practice. Levels are
built in code by the `build` functions in `LEVELS` with the `B` helpers (boxes, cylinders and spheres that are both
the mesh and the collider; the meshes are the hitboxes, so what you see is what hits you): 23 rounds, only ever
added at the end so the number the host sends for a round never changes: Whirligig Way, Teeter Tide, Gatecrash
Gauntlet, Springboard Skyway, Swingset Straits, Piston Parade, Roly-Poly Rise, Log Jam Lane, Sink or Skip, Belt
Bedlam, Blowhard Bridge, Going Up (lifts up a tower, with blocks at the side as the quick way for a good jumper),
Barrel Roll Row (bridges that are turning barrels) and Ferry Frenzy (ferries that shuttle between docks, and two
that meet mid-river) are races; Whirlwind Dish, Gap Rush, Colour Call, Bowled Over and Roller Rink (a roller chases
everyone round a ring, faster all the time; the view turns with you, `L.orbit`) are survivals; Honeycomb Havoc, Last
Spin, High Tide Hill and Crown Dash are finals. Crown Dash is a final marked `dash`: it is played like a race
(`mechOf`: checkpoints, respawns) and the first bean to touch the crown as it dips wins, or whoever got furthest if
the clock runs out; on Whirlwind Dish and Last Spin the low beam (0.08 to 0.58 m up) has to be jumped, and the high
beam's underside (`HIGH_BEAM_Y`, 1.95 m) is well above a standing bean (1.6 m), so you can stand, run or dive under
it but not jump into it; the Warm-up Yard is the lobby and menu backdrop and the Crown Stage the podium.

**Leaving the app on a phone (December 2026):** in solo play, going out of the app opens the pause menu, so a call never costs
a game. Online play never pauses.

**Look (December 2026 clean-up):** every round names a colour mood in `THEMES` (sky, haze, hills, lights, slime);
the slime is one plane per level (`slime()`) whose material fades it into the mood's haze colour between 14 and 150
m from the camera (its own fade in `onBeforeCompile`, nearer than the scene fog), so the horizon has no hard edge;
its canvas texture (`paintSlime`) is deliberately low in contrast and the slime colours are deeper and less
saturated than the decks, so the courses and beans read first. `LIGHT_K` scales every mood's sky light and sun so
lit tops don't clip to flat white; and the floating hoops are gone. Name tags fade with distance (bots by 24 m,
players by 38 m) and when the camera is right on top of a bean. All of this is looks only: nothing here is sent or
saved, and the Graphics setting only switches shadows, rounded edges, how finely things are modelled and resolution.

**Models (December 2026, made in code with `../modelkit.js`; looks only, every collider and every moving piece is
exactly where it was):** the contestants are stitched soft toys from `plush.js` (`TumblePlush`: a felt body to the
same `RAD` and `BODY_H` outline, arms, feet, and ears, horns and tails that go with the pattern you picked: plain
has a sprout, stripes a tiger, spots a cow, belly a rabbit, zigzag a dragon, stars antennae; they are one extra mesh
per bean, `B.extra`, hidden under any hat, crown or Closet colour or costume, and open eyes blink in the shader);
the menu's look picker (`drawPreview`) photographs a real one with the game's own renderer. `kit.js` (`TumbleKit`)
makes the arches, posts, hammer arms, lids, bulbs, flags, fans, trophies and honeycomb tiles. Anything that never
moves and can't be touched goes through `trim(shape, x, y, z)` while a round is built and ends up as one mesh, and
`B.shape` sends plain `col:false` posts and beams there by itself; `rig()` is for a painted piece that moves with a
pivot. `isles.js` (`TumbleIsles`) makes what is around a round: floating islands in the mood's own style (`KIT`
there: windmills, palms, sweets, neon towers, hives, crystals, chimneys, mushrooms, lighthouses, disco balls),
hot-air balloons and stands of cheering soft toys (instanced, they jump in the vertex shader), three draw calls in
all. `scenery(seed, x, z)` in a level only asks for it; `surround()` builds it once the round is built and measures
the course and the swing of its machines first, so nothing sits in the way or where the camera goes (stands start 12
m from the edge). Most rounds draw fewer calls than before; triangles went up to about 150,000 on the High setting
(shadows included) and 70,000 on phones. Layouts and timings carry a version, `MAP_V` (2 since the December 2026
course fixes: Crown Dash's step off the barrel and the rail round its crown deck, slower barrels on Barrel Roll Row,
wider drifting platforms and a sky-lane checkpoint on Springboard Skyway, two more checkpoints and slower hammers on
Whirligig Way, stones on Sink or Skip that turn red before they sink, smaller lane gaps and slower logs in the last
two lanes of Log Jam Lane, seesaws on Teeter Tide that tip at most 0.15 rad so the high end can still be climbed, a
wider last bridge on Swingset Straits, quicker lifts on Going Up, bigger Honeycomb Havoc floors in small finals, and
quicker starts to Gap Rush and Roller Rink): the host stamps it on the show state as `mv` (older pages leave it out,
read as 1, and ignore it), and a guest whose host has another version is told once in the feed to refresh, since
their courses would not line up; raise it whenever a change to a round's layout or timing would make two copies of
the page disagree. On Crown Dash a bot that reaches the crown spot waits there for the crown to dip instead of
running on. Every moving obstacle's position is a function of the round clock (seconds since GO, from the server
time offset) and the round's seed, so all players see the same hammers and walls without sending them: a level calls
`vary(seed)` to shift the clock of every moving piece it builds (`Lvl.to`), or adds its own shift where bots read
the timing too (stones, fans, lifts, ferries), and the sweepers take a seeded start angle and direction, so a round
is not the same twice. Who stands where on the start grid is shuffled from the same seed; the seesaws react to
weight, so the host runs them and sends their angles. Each player writes only their own node
`rooms/ko-<code>/players/<uid>`, because the shared rules expect `n, c, x, z, h, ts` there and refuse other paths
for new prefixes: position and motion (`y`, `m`), look (`lk`: face, pattern, pattern colour), `rd` ready, `k` the
round the position belongs to, `fin`/`out` ("show:round:ms" when you cross the line or drop out), `tt` the honeycomb
tiles you touched, `gr`/`fr` grabbing and breaking free. The host (newest host number `he`, else whoever has been in
the room longest, chosen only after the room has loaded) publishes the show as JSON in its own `rs` (phase, plan,
roster, who qualified and who is out, in order; it goes out whole every time, so changes within a round are
coalesced to at most 4 publishes a second, `Net.pubRS`/`flushRS`, while a new phase or round goes straight away; the
shape of `rs` is unchanged), its bots in `bt`, seesaw angles in `sw`, and every touched tile in its `tt`; a tile
vanishes a fixed delay after the earliest touch anyone reported. Guests treat the host's `rs` as untrusted:
`sanitizeRS` rebuilds it field by field (known phases and levels, finite clamped numbers, ids of a safe shape, lists
capped at 32, at most 24,000 characters) and drops it if anything doesn't fit, and names and colours from other
players are escaped or validated before they reach the page. Guests also run the show on the host's clock (they
measure the gap from the `ts` the host writes), and every browser rewrites its `ts` once a second even from a
background tab, so a host who switches tabs isn't taken for gone. Other players and the bots are carried on from
their last update for up to a quarter of a second, counted from when that update was due (`dueAt`: its stamp plus the
usual trip), so one that arrives late doesn't make them stall and jump. The host's browser runs the bots and decides
qualification from the reports, so it isn't cheat-proof; if the host leaves, the next player carries on from the
last show state and takes over the bots from where they were last seen (same traits, speed and checkpoint); a host
that goes quiet without leaving is passed over after 4 s (`HOST_QUIET_MS`). A page that is itself cut off (no signal, or the phone locked) can tell: `Net.ok` is
the send time of its last write the server answered, and everyone else is judged as of then (`Net.asOf`), so it
doesn't take the others for gone, doesn't knock them
out and never makes itself the host: it comes back into the show the others are playing. `set.bots` is still sent (always 1)
because pages from before the bots became permanent read it. A private room starts when everyone in it is ready (one
player alone counts) or the host presses Start show; a public lobby starts 20 s after a second player arrives, or
after 30 s with one. The physics is the game's own: a fixed 60 Hz step, a capsule of three spheres pushed out of
boxes, cylinders and spheres, platforms that carry you, and knockback from the speed of whatever hit you. Bots
follow each race's `path` of nodes and wait at `safe` nodes until the obstacles ahead will miss them; the same brain
is the test autopilot. Node options a level can use: `w` width, `alt` side-by-side lanes a bot picks between, `xs`
bounce pads (the node only counts once the pad has thrown the bot up), `safe` with `len` (how much of the way ahead
has to be clear), `wait` (a test of the clock), `on` with `board` (a spot on a lift or ferry, walked to only while
it can be boarded), `comp` (lean against a belt or a turning barrel), `near` (must be reached, not just passed). A
bot that stops getting nearer its node hops, tries another line, backs off up the course and across, then goes back
a node (`unstick`), and one whose jump will land short dives. Before the drifting platforms on Springboard Skyway
(`ride` nodes) each bot waits at its own place along the ledge (`ai.off`, up to 3 m either side): when they all
waited in the middle, about one in three got shoved off. No two bots are alike: skill comes with the roster,
and nerve (how tight a gap it runs, how long it waits), pace and lane choice come from the show id and the bot's id,
with a good or bad round from the round number (`botTraits`), so whoever takes the bots over works out the same
ones. Keys are rebindable through `keybinds.js` (saved as `keybinds:tumble-trials`). On computers, clicking the game
captures the mouse (Pointer Lock) and moving it turns the camera with no button held; a "Click to look" hint shows
while it isn't captured, and the click that captures it doesn't also grab. Esc, the pause menu, the main menu,
results and podium cards and the Controls panel let go of it (Esc in the online lobby only frees the mouse for the
lobby panel; a second Esc opens the menu). A refused capture (Chrome refuses one within about a second of Esc) is
only counted: after three in a row the hint goes and drag-to-look carries on, but every click still tries again. A
two-finger trackpad scroll (or mouse wheel) also turns and tilts the camera; a pinch is swallowed so the page
doesn't zoom. Sensitivity (Settings and the pause menu) scales mouse, scroll and touch look and is saved as
`tumble-sens`, clamped to 0.2–3 (anything unreadable loads as 1). The camera comes in at once when a wall is between
it and the bean and eases back out; static walls are found with a ray, and moving ones only if marked `camBlock`
(Gap Rush's walls). In a race the count pill also says where you are running (`myPlace`), the intro card lists the
show's running order, and being knocked out says where you finished. On touch screens the page adds `touch` to
`body`: a stick, Jump, Dive and Grab buttons and drag-to-look, hidden while you watch or read a results card
(`noctl`, `cardup`). Name, look, settings, best practice times and stats (shows, crowns, rounds qualified) are saved
in the browser under `tumble-…`; nothing is stored online between shows. Parties can launch it (its row in `GAMES`
in `party.js`). **Controllers** (`PAD`, through [controls.js](../site/controls.md)): sticks run and look, A jumps, X or RB
dives, RT or LT grabs, left and right on the D-pad change who you watch. In the online lobby the bean can run about, so View hands
the sticks to the lobby panel (`padLobby`) and B hands them back. The mouse is not caught while a controller is in use. A test hook (`window.__ko`, with `advance(seconds)`) exists only when `navigator.webdriver` is set.

**Closet (November 2026, hidden: captains only for now):** extra looks worn on top of the look everyone already has:
10 colours, 6 premium colours (gold, chrome, glow in the dark, see-through jelly, a slow rainbow shift, bubblegum
with sprinkles), 9 patterns, 9 pairs of underpants (painted over the lower body as a clean, silly joke; the last
pair is worn on the head instead), 19 hats, 9 face extras (an eye patch, dark shades and sports eye black among
them), 43 costumes (the November 2026 wave added sports kits, pirates with eye patches, suits and mob-boss
costume-party looks, robots, a wizard and a firefighter; a costume may be paint only, so a hat can be worn with it,
and may paint over the face), 10 victory dances (danced instead of the cheer when you qualify from a race or win the
crown), 6 fall screams made with Web Audio (heard as a bean drops towards the slime, quieter far away) and 5
knockout splashes (as well as the slime splash). `CLOSET_PUBLIC = false` and `closetOn()` near the top of the script
(which asks `../captains.js`, with `?closet=1` as the test switch) decide whether a Closet button shows under the
look on the menu card; for everyone else the menu, saved data, node fields and draw calls are as before. Everything
is drawn by `closet.js` beside the page, fetched only when this player may open the Closet or a player in the room
wears a kit; until then `CL` is null and every hook does what it always did. A kit is ten item numbers (the `no` of
Tumble Trials' items in `../cosmetics.js`: colour, premium colour, pattern, underpants, hat, face, costume, dance,
scream, splash), saved as `tumble-kit` and sent in the player's own node as `ck` (`'3.0.5.0.12.0.0.2.1.0'`, written
only while one is worn; `kitOf` checks it strictly, a number `closet.js` doesn't know draws nothing, and older pages
ignore the field); bots never wear one. Looks only: colours, patterns, underpants, face extras and a costume's paint
go on the bean's existing skin canvas; a hat, the head undies or a costume's shape is one merged mesh per item
shared by every bean (one more draw call, and it hides the Turkey Week hat, so none more while that is on; the
propeller beanie, the fishbowl and the astronaut's bubble add one more); a premium colour gives the bean its own
material, and the rainbow repaints its skin five times a second. The collider, size, speed and name tag are
untouched: a costume is drawn around the same body and the face always shows. The Closet hides the menu and stands
your bean in the yard beside its panel (below it when the screen is upright); drag to turn it, and choosing a dance,
scream or splash plays it. The test hook adds `CL`, `closetOn`, `closetLoad`, `kitOf`, `kitStr` and `myKitNow`.

**Turkey Week** (`../events.js`, November 15 to 26, 2026): every bean wears a pilgrim hat (hidden under the winner's
crown): one shared hat geometry and material from `events.js` (`tkHat`), one extra draw call each. The game reads
the one Turkey Week switch on the Back Room page (see `events.js` below) once, when it loads (off means no hats are
made); it has no button of its own.

**Spanish:** it loads `../lang.js` and its own words (and the Closet's) in `tumble-trials/es.js`; round and bot
names stay English, the show's calls, round descriptions, lobby and results are translated. Text drawn or built in
code uses `TRN()` (`TX` is the textures here); the results stamp shows `data-stamp-label` (the stamp's translation)
while `data-stamp` keeps the English value the CSS keys on. Nothing translated is sent to the room. EN | ES switch
in Settings and the pause card.

**Start arch:** `arch(..., clear)` makes it a mesh of its own (the finish arch is baked in with the trim). On an upright
phone it hides while the camera is within 6.5 of it, because from the back rows it covered the bean.
