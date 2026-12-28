# Turbo Trail

**Leaving the app on a phone (December 2026):** in solo play, going out of the app opens the pause menu, so a call never costs
a game. Online play never pauses.

`e63334287a3deaa3/turbo-trail/` · [All notes](../../README.md)

Turbo Trail (Back Room), a speedrun obby: 25 short levels (about 6 to 12 seconds each at gold pace) in five worlds
of five, Candy Coast, Neon City, Lava Forge, Frost Peaks and Star Drift, each with its own sky, sea, palette and
scenery (Three.js, Firebase Realtime Database race rooms under `rooms/sr-…`, same project and rules as Rumble Karts;
Quick match uses `rooms/sr-pub-1` to `sr-pub-4`; invite links go through the home page as `#sr-<code>`; rooms hold
up to 12). Everything that isn't drawing lives between the `// ==CORE==` and `// ==/CORE==` markers in the page,
with no DOM or Three.js in it, so a Node script can run it on its own: movement (`PHYS`, `simStep`), parts (upright
boxes and cylinders, optionally moving by `line`, `spin` or `orbit`, blinking (`timed`), crumbling, lethal, a jump
pad (`bounce`), a climbing wall (`wj`), ice, or a zone: `speed` pads, `lowg` low gravity and the `portal`), the
level builder (`Course`), the levels (`WORLDS`, `LEVELS`, `buildLevel`) and the checking bot. Physics is a fixed 120
Hz step with the runner as an upright cylinder (radius 0.42, height 2), so it plays the same at any frame rate (a
slow frame runs several steps; nothing moves more than 0.5 in one step, and the thinnest solid or lethal part is
0.25), and parts are found through an x/z grid of 10 × 10 cells. Running speed is 12.5 with snappy acceleration, a
jump rises 3.24 and carries about 9 at full speed, with 0.12 s of coyote time and a 0.14 s jump buffer; in the air
the stick speeds you up, turns you and brakes you (`airControl`) but never past your take-off speed. Speed pads push
you to 27 along their arrows (the extra speed fades on the ground in about a second and stays in the air), jump pads
throw you 7.8 up, and touching a striped climbing wall in the air lets you jump again off it (up 16.5, 8 away from
the wall, keeping your speed along it; you also slide down it slowly). Levels are written with the `Course` cursor
(`start`, `run`, `gap`, `stones`, `blocks`, `pad`, `bounce`, `bars`, `stairs`, `movers`, `pistons`, `spinner`,
`lasers`, `wallrun`, `chimney`, `crumble`, `blinks`, `slalom`, `lowg`, `orbit`, `drop`, `turn`, `portal`); each
piece also adds the checking bot's route. The bot plays with the real `simStep`: before each jump it simulates the
jump and only takes it if it lands, it hops or waits for hazards, and it pushes off climbing walls; when changing a
level, run the bot over it at several start times (moving parts depend on the clock) and at the top upgrade speed
(`runBot(buildLevel(i), t0, 90, run)`). The medal times in `MEDALS` ([gold, silver, bronze] per level) come from the
bot: gold is its median time over several start times plus 4% and 0.25 s, rounded up to a quarter second, silver is
1.3 × gold and bronze 1.75 × gold, so they need re-working out if a level changes. A level's clock starts with your
first move and a fall, a lethal part or R puts you back at the level's start with the clock reset; in a Full run
(all 25 on one clock, starting with your first move on 1-1) the clock keeps running through falls and T starts the
run over. After each portal the split (your full-run time there against your best run's, or the level time against
your best) shows green when ahead and red when behind. Stars: 1, 2 or 3 for a bronze, silver or gold best; they
unlock speed upgrades (`SPEEDS`: +4%, +8%, +12% at 12, 30 and 50 stars, chosen in the Garage and used online too)
and trails (`TRAILS`, at 3 to 75 stars; a camera-facing ribbon of the last 0.45 s, one draw call). Captains
(`captains.js`) wear every trail without the stars (`capTrails()`, since 17 December 2026); the speed upgrades still
need their stars, as they change race times. Saved only in the browser under `turbotrail:` keys: `name` (a plain
string, which party.js puts back after a party launch), `color`, settings (`sens`, `invY`, `follow`, `ghost`, `vol`,
`mus`, `gfx`, `zoom`, `slock`, `hostC`, `room`), `prog` (`{reached, best: [25 times], run: {t, sp: [25 splits]},
speed, trail, clears, falls, runs}`), `ghost:<level>` (your best run on that level, 20 samples a second as
comma-separated whole tenths of x, y, z and hundredths of the facing, replayed as a see-through runner when Best
ghost is on; the first 35 seconds of a run; one saved before 28 December 2026 runs up to a sixth too fast until it
is beaten) and `awarded` (the last race win counted). Online, like Spire, everything travels through each runner's
own node `rooms/sr-<code>/players/<uid>`, which must always hold `n, c, x, z, h, ts`: also `y`, `a` (animation, 5
while respawning), `l` (which level of the course you're on), `r` (the race the position belongs to), `tr` (trail),
`j` (join time) and `f` (a finish claim, `race:milliseconds`). The host (newest host number `he`, else whoever has
been in the room longest, chosen once the room has loaded) publishes the race as JSON in its own `rs`:
`{id, ph: 'race' | 'inter', t0, cs, nm, fin, ff, ne}`, where `cs` is the course (a random world's five levels, five
from all over, or all 25: the host's Course option in the pause menu, saved as `turbotrail:hostC`), `t0` the server
time it starts (a 5 s countdown), `fin` the finish order `[uid, ms, name]` and `ff` the first finish; the race ends
when everyone live has finished, 30 s after the first finish, or after 45 s a level plus 20 s, then results show for
9 s and the next race starts. Guests clean the host's race before using it (`cleanRS`), so a broken host can't
freeze them. The race clock is the simulation clock, so every runner sees the moving parts in the same places; other
runners are see-through ghosts (with their trails) drawn from a short history of their updates with
`../netsmooth.js`, only while they're on the same level as you, and a list on the right shows everyone's progress.
The host only takes a finish claim that is possible (not later than now, not under half the gold times), but it isn't
cheat-proof. A page that is itself cut off (no signal, or the phone locked) can tell: `Net.ok` is
the send time of its last write the server answered, and everyone else is judged as of then (`Net.asOf`), so it
doesn't take the others for gone, never makes itself the host and comes back into the race the others are running;
a race is told apart by its number and start time together (`G.roundId`). A background tab keeps its node fresh (and, for
the host, the race moving) with a 1 s timer. Camera: behind you, pulled in so it never ends up inside a wall, easing
round to the way you're running while you hold forward (not while strafing, and not for 0.7 s after you turn it
yourself; Settings → Camera: Free turns that off), and a little wider at high speed. On computers clicking the game
captures the mouse (Pointer Lock) to look around; Esc frees it. Keys are rebindable with `keybinds.js`
(`keybinds:turbo-trail`). On touch screens the page adds `touch` to `body`: a run stick, Jump, a restart button, and
drag anywhere else to look; Fast graphics by default. Drawing: parts that never change are merged into one mesh per
look (bevelled edges from a per-face `fe` attribute, as in Spire), moving, blinking and crumbling parts keep their
own meshes, scenery is one mesh per level, the sky one shader and particles one point buffer, so a level is about 20
to 30 draw calls; Pretty graphics adds sun shadows.

**Controllers** (`PAD`, through [controls.js](../site/controls.md)): sticks run and look, A or RT jumps (hold to keep hopping), View restarts the level, a
click on the right stick is Shift lock, LB and RB zoom. The mouse is not caught
while a controller is in use.

**The look is blocky on purpose:** box people and simple shapes. Owner decision, December 2026: smooth runners and
scenery were tried and taken out again, so don't refine the models. (`turbo-trail/props.js` holds the smooth
scenery; only Tumble Trials uses it now, for its islands.) Leaderboards hooks: `BackRoomStats.min('obby', seconds)`
for a finished full run (`obby` is already in stats.js's `LOWER` list; stats are kept per game folder, so it doesn't
mix with Spire's), `max('stars', total)`, `add('levels', 1)` at every portal and `add('wins', 1)` for winning a race
against at least one other runner. Ads follow the `AD_SLOT` pattern (empty). A test hook (`window.__sr`, with
`advance(seconds)`, `autopilot(on)` and `buildLevel`/`runBot`) exists only when `navigator.webdriver` is set.

**The end card** counts gold medals with a line of its own for exactly one ("1 gold medal so far"), in both languages.

**Spanish:** it loads `../lang.js` and its own words in `turbo-trail/es.js` (level names stay English; signs drawn
on canvases use `T()` and follow the language when the level is built), with an EN | ES switch next to Controls in
the menu and pause card.

**Wardrobe (captains only for now):** `turbo-trail/wardrobe.js`, fetched together with `../outfits.js` (the blocky
outfits shared with Spire and Escapade) only when `wardrobeOn()` is true (`WARDROBE_PUBLIC = false` is the one line
that opens it to everyone; until then a captain through `../captains.js`, or `?wardrobe=1` on localhost or in an
automated browser) or when a runner in the race wears a kit (then only those two files, to draw them), adds a
Wardrobe button in the Garage under the trails: the same 33 outfits as Spire, made in the runner's own colour (an
outfit replaces the runner's cap, goggles, backpack and scarf), and 4 celebrations (what bursts out when you finish
a race, a full run or the last level, instead of the usual confetti). They are Turbo Trail's `outfit` and `cheer`
items in `cosmetics.js` (game `turbo-trail`, prefix `tr`; in no pack, free for captains to wear). The Garage's
speeds and trails are not touched. Saved as `turbotrail:wardrobe` (`{o, c}`, item numbers, 0 for none); online it is
one optional field in the runner's own node, `wk` (`"o.c"`), sent only while something is worn; older pages ignore
it, and a page that doesn't know a number draws the plain runner. Other runners stay see-through ghosts in their
outfits (each dressed ghost has its own see-through material, as the plain ones share the page's). An outfit is five
vertex-coloured meshes on the runner's own pivots (one draw call fewer than the plain runner), keeping the runner's
own glow, so the hit box, speed and jump are unchanged. Everyone else's page only adds `captains.js`, as every
hidden wardrobe does.

**Colour dots on a phone (December 2026):** the ten dots share one row at any width (a grid), and a tap up to 12 px above or
below a dot counts.
