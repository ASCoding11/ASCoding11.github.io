# Shell Crackers

`e63334287a3deaa3/shell-crackers/` · [All notes](../../README.md)

Shell Crackers (Back Room), a first-person egg shooter with a free-for-all and a capture-the-flag mode (Three.js,
Firebase Realtime Database rooms under `rooms/sc-…`, same project and rules as Rumble Karts). It runs on the site's
own three.js r187 (`/lib/three/r187/three.min.js` with its r128 layer, see `lib/three/README.md`; `../autores.js`
still loads right after it) instead of r128 from cdnjs, and looks as it did on r128; the one change in the page is
that see-through double-sided materials are drawn in one pass, as r128 drew them (r187 draws them twice). Pretty
only, all of it switched by `gfx` (`applyGfx` recompiles and calls `vmLook` and `fogLook`): the blocks' shader
(`blockTint`, its cache key follows `gfx`) varies big flat faces by ±15% in soft world-space patches and puts a
two-tone 1 m grid (±3.5%) on the tops of grass, sand, snow and dirt, fading out with distance (by `fwidth`) so it
never shimmers; the corner shading baked into the blocks is a little darker (`AO`); sun shadows have softer edges
(`sun.shadow.radius` 2.5); the map's haze starts at 20 m and ends at 70% of its `fogFar` (`fogLook`); and effects
use two pools of soft round sprites (`glowPuffs`, added on top, and `smokePuffs`, `puffPool`), each one draw call
and hidden while empty, with their own random numbers (`prand`) so bots and spread draw the same numbers as before:
the yolk bomb is a white flash, a yolk-orange fireball and a cream cloud instead of the solid sphere (which Fast
keeps), shots kick up dust from blocks and yolk and shell from eggs, other eggs' muzzle flashes glow, and your own
flash has a soft glow behind it (`fl.userData.glow`). The gun in your hands takes half of each map's sky and ground
light colours and most of its sun colour (`vmHemi`, `vmSun`, set when the map loads), and on Pretty has less flat
fill, a stronger key and a light from above and ahead on its top edges (`vmRim`). Maps are block worlds (72 × 72 m;
blocks are 1 m wide and 0.5 m tall, so stairs are rows of half-metre steps) built by the functions in `MAPS`
(`buildFarm`, `buildFactory`, `buildTown`, `buildFreezer`, `buildSands`, `buildHeights`) from the tools above them:
`fill`/`clear`, `building` (walls, floors, windows, doors, flat or gabled roofs), `stairs`, `stairsDown`, `tunnel`,
and small props. The ground is 3 m thick so tunnels fit under it, and every call is also placed turned 180° about
the centre so both halves match. There are six maps: Farmstead, Yolk Works and Eggsburg, and three newer ones, each
with its own idea.

**Deep Freeze** is the tight indoor one: a cold store with a loading dock at each end, three lanes between them
(corridor, freezer hall, corridor), a catwalk cross over the hall and a control room above each corridor; the snowy
yard round it is scenery nobody can reach, and it has no small arena because it is already small.

**Sunny Side Sands** is the open one: a fort at each end of a straight road, a 2 m deep dry wash across the middle
(a plank bridge you can walk under, four ramps each side), a rock mesa on each side, ruins and an oasis.

**Hardboil Heights** is the one with height: a three-tier hill (1.5, 3 and 4.5 m) with stairs on every face, two
ground-level tunnels through it that cross in a chamber under the summit (a pillar stops a shot straight through), a
hut at each end and two watchtowers. Their blocks (`SAND`, `SNOW`, `ICE`, `PANEL` and so on) are tints of textures
the older maps already use, so they add no draw calls; they are cheaper to draw than the older maps (about 9,000 to
12,000 triangles of blocks against 11,500 to 22,500, and the same 45 to 60 draw calls in a bots match). A map can
ask for more fill light with `hemiI`/`ambI` in its `MAPS` entry (Deep Freeze does, being indoors). Practice and the
menu pick a map at random from all six; a room's first match is random and each next match takes the next map in
turn (below for rooms with an older copy of the game in them). Bots path over a navigation graph of every spot an
egg can stand; a bot that stops making progress hops, drops its path and plans again (it used to keep its old path,
so one knocked off a ramp walked at the wall under its next waypoint). The Training range (menu button under
Practice) is its own map, `buildRange` with `RANGE_MAP`, kept out of `MAPS` so it never comes up in practice or
online rotation: bullseye boards at 10/20/30/45/55 m, balloons that pop and come back, and unarmed dummies
(`DUMMY_ROUTES`) that strafe or patrol and respawn after being cracked. Every gun is on keys 1–5 (6 is the pistol)
and T resets the stats; the number keys stay fixed there, while T is the rebindable "Reset training stats" action in
the Controls panel (`keybinds.js`) and the Pistol and Swap keys work on the range too. Magazines still need
reloading but never run out, yolk bombs refill, and it has no clock, no rating and no database writes; its hit,
accuracy and headshot counts live only in the open tab (`Range` in the page). On touch screens it adds a button for
each gun and a Reset button (`#tTrain`) to the usual touch controls. Ranked rating: Elo from each match's finishing
order, multiplied by 1.25^(real opponents − 1) (×1 for one real opponent, capped at ×3; bots-only practice ×0.4;
first 10 matches move faster; leaving an online match after 45 s counts as last place, given as the page closes; `pageGone` keeps the rating from
before it and the time played with the tab's score, and `takeBack` puts it back when the same tab returns to the same
match, so a reload costs nothing and the match is rated once, at its end). Ratings are stored at
`rooms/sc-ratings/players/<uid>`, which the existing rules allow; each player's own browser writes their rating (never before
the saved one has been read, `rankRead`; a guest's comes along at Google sign-in, `an`), so
it isn't cheat-proof.

**Bots (December 2026).** Between the `BOT CHOICES` markers in the page is `BB`: plain functions with every number in
`BB.T` (who to shoot, when to back off, when to use a reward), tested by `tests/bots-check.js` with node. Around it,
`botThink` runs a short list of priorities each think: back off, fight, look for someone, roam.
- **They know only what a player there could.** `botSense` is what a bot sees (about 150° in front, further round while
  it follows someone, nothing through walls, and anyone within 2.6 m) and hears (a shot within 55 m, running within
  9 m, a little off the true place). `noiseT` on an egg is when it last fired. `botHit` is being hit: it turns
  roughly that way, not exactly. Its own Candler and a flag carrier's marker still show it people behind walls.
- **They remember.** Someone who goes out of sight is looked for where they were last seen for 4, 6 or 8 s (Easy,
  Normal, Hard), then forgotten.
- **They go to a fight.** A shot or a hit is worth checking for 8 s, and a bot on its way up to high ground turns round
  for one (not with a scoped gun). It stays up there 3 to 6 s. Hearing someone in the last 2 s halves its reaction time
  when they appear. These keep matches as busy as when bots saw through walls (about 17 cracks a minute with six).
- **They back off** behind cover when badly cracked or reloading with nothing else to shoot with (rarely on Easy;
  never carrying a flag), for at most 5 s and not again for 10 s. Normal and Hard also swap to the pistol when the
  main gun runs dry and throw yolk bombs at someone behind cover; Easy does neither.
- **Easy must not get harder.** Damage, aim and reaction times in `DIFF` are unchanged. To tune, change `BB.T` only and
  never give back sight through walls.
- **No way down.** A few ledges (on Yolk Works' roofs) can be landed on but have no route off in the graph. A bot with
  no route to anywhere walks and jumps straight at a new spot for 3 s (`hopP`, `hopT`) until it drops off.

**Loading and speed (December 2026).** What keeps the game quick on a phone, and what each part relies on:

- *A map is built in small pieces.* `mapWork` is a generator (so are `meshBlocks` and the big parts of `props.js`): each `yield`
  is a place to stop. `startMap(work)` sets it going, `buildSome(ms)` does a few milliseconds a frame, `finishMap()` does all the
  rest at once. The old map stays up until the last piece, which swaps everything in one go. New map code that takes long needs a
  `yield` now and then, and must not use anything another frame could change.
- *The menu's map is the one Practice plays.* It is still a random one of the six each time. `whenMap` starts at once if that map is
  there, else shows the cover (`#loading`, "Setting out the map…") until it is. Play again and Training go the same way. An online
  match still builds its map in one go when the round arrives (`buildMap`), because everybody's spawn shield and clock run by then.
- *Shaders first.* Before the first picture `warm()` asks for every shader (`compileAsync`). `samples` holds an egg, a splat, a yolk
  bomb and a rocket that are never drawn: three.js throws a shader away with the last thing that used it. `chores` makes the guns
  and cracked shells one at a time in quiet frames.
- *The blocks' shadows are drawn once for each map* (`Shade`) and kept in a copy. Every picture puts back the spots where something
  moving threw its shadow last time and draws only what moves. It replaces `renderer.clear()` for the shadow picture, so it depends on
  how three.js clears it: check it after a three.js update. Anything that throws a shadow and moves has to be in the scene, outside
  `mapGroup` and `decoGroup`; anything that changes a block mesh has to set `Shade.fresh=false`. If a device can't copy the shadow
  picture (`Shade.works`), all of it is drawn every time, as before. The copy is 16 MB; Fast gives it and the shadow picture back
  (`shadeDrop`).
- *Only the strips of the map in view are drawn.* `byStrip` puts each block mesh's triangles in order across the map, then again
  along it; `cullStrips` picks the shorter run that covers the view. The index of a block mesh therefore holds everything twice.
- *Nothing is drawn while nothing moves:* 0.4 s into a paused practice match and 5 s into the results (`still`). A touch, a key, a new
  size, a setting or a map being built starts it again (`stir`). A new way to change the picture while paused has to call `stir()`.
- Switching Pretty and Fast makes the other blocks a little at a time (`otherLook`) while the old ones stay up. The soft patches on
  the blocks come from one small texture (`patchTex`) instead of being worked out for every dot. `sh.uniforms.scPatch` is set on Fast
  too: three.js keeps Fast's values when it goes back to a shader it already has.

**Leaving the app on a phone (December 2026):** in solo play, going out of the app opens the pause menu, so a call never costs
a game. Online play never pauses. Practice time (`nowMs()`) leaves out every paused moment, so the match clock really stops.

**Ranked wins (December 2026):** every egg sends its own Ranked | Unranked choice in its player node (`rk: 1` when
Ranked, nothing when Unranked, so a page from before this counts as unranked). Once a real egg that chose Ranked has
been in your online match, the match is ranked for you too whatever your own switch says, and it stays ranked until
the next match starts or you leave (`rankHeld`, so that egg leaving near the end doesn't undo it): `rankSync` calls
`BackRoomRanked.match`, so the rating moves, kills and wins count, the switch shows Ranked and a feed line says why.
With everyone on Unranked nothing counts, as before; capture the flag and the non-Classic rules still never touch
the rating. Online, each egg writes its own `players/<uid>` node about 12 times a second while anything changed
(position, aim, health, shots), twice more right after it stops changing (`Net.wantSend`, so others see it stop at
once instead of carrying it on into the wall or floor it stopped at) and once a second otherwise; other eggs are
dropped after 9 s without an update. A hit on your egg counts only for what the gun it names can do, from as far as it
reaches and as often as it fires (`hitOk`, with room to spare for a slow line), and not more than 3 s after it was sent
(`at` in each event). Your cracks, deaths and Gun Game rung are kept for the tab once a second (`shellcrackers:here` in
sessionStorage), so a reload in the middle of a match carries on with them. The page doesn't leave the room itself when it closes: `netrelay.js` says goodbye, and joins again if the
browser shows the page again (Back and Forward). The match lives in `rooms/sc-<code>/round` (set by a transaction on joining,
replaced when it is 20 s past its end); the last egg to leave the room removes it (`Net.dropRound`, only when no
other egg is in the room and only the match it played), so an unused code doesn't keep a stale node, and `rematch`
starts a fresh match if there is none. The round is the only thing that decides the map: its `map`, and `sm` for a
small arena (below). Every browser keeps the newest value its listener has had from the server (`Net.cur`) and
builds exactly that (`Net.takeRound`, `onMatch`); whoever wrote the round and whoever has left since doesn't matter.
When a party lands together, every browser races to start the round with its own random map; the join and rematch
transactions run with `applyLocally` off so nobody acts on a losing guess, and the join never acts on its own
transaction result, only on what the listener delivers. Joining waits up to 8 s for the round; if it still hasn't
come, the menu says "Waiting for the room's match…" (the old code dropped you onto the menu's random map, where
everyone else was invisible), tries to start the round again after 12 s more and gives up with a message after 15 s
beyond that. Each egg's node also carries the map and arena it has built (`mp`, `ar`), and another egg is only
drawn, hittable or heard while its node carries the same match id (`m`) and, when it says, the same `mp`/`ar` as
yours, so eggs on different rounds or layouts never see or hit each other. With every send (`Net.check`) the browser
rebuilds at once if the map it has built isn't the round's, and if most of the other eggs in the match report a
different layout for 2 s it reads the round again. If the last egg out removes the round while someone it hadn't
seen yet is still in the room, that egg puts the round back (`takeRound`), so a later joiner doesn't start a new one
on another map. Small arenas: an online match that starts with 4 or fewer eggs (`SMALL_MAX`, counted by whoever
starts the round: on joining a room or in `rematch`) has `sm: 1`, and every browser builds that map with its far
wings closed off (`smallArena`, from the map's `small` entry in `MAPS`: the box that stays open, a wall of the map's
own fence round it from the tunnels up, and its own spawns nearer the middle). Outside the box every open block is
`BARRIER`, which eggs can't walk into but which is never drawn and lets shots and sight lines through, so nobody
jumps over the wall from a roof; buildings in the wings stay as scenery. If the room reaches 5 eggs, or an egg on an
older copy of the game (no `ar` in its node) joins, in the first 15 s of a small-arena match (`SMALL_GROW_MS`), the
round is switched to the full map (a transaction that only clears `sm`), so a party arriving one by one isn't stuck
in a small arena; after that the size only changes at the next match. A small arena is only chosen when every egg in
the room sends `ar`. Practice, the training range and rooms of 5 or more always get the whole map, built exactly as
before. Maps and older copies of the game: each egg's node also says how many maps it can build (`mc`); a copy from
before the three newer maps says nothing and counts as 3 (`OLD_MAPS`, `mapsOf`). A new match (joining an empty room,
`rematch`) only picks among the maps every egg in the room can build, so a room with an older copy in it stays on
the first three. If an older copy joins in the first 15 s of a match on a newer map, the match is moved to one of
the first three (a transaction that only changes `map`, like the small arena opening up); after 15 s the match stays
where it is and the older copy, which builds Eggsburg for any map number it doesn't know, is hidden from the others
and they from it (the `mp` rule above) until the next match. Nothing in the round node changed. After changing a
map's `small` box or spawns, check that the console shows no `spawn moved` or `spawn blocked` warning for its small
arena too (`buildMap(i,1)`). Models (December 2026, `models.js` and `props.js` beside the page, both built on
`../chromaflage/shapes.js`): **`models.js`** makes the seven guns with the oven mitts that hold them, the egg's face
and boots, the shell shards and the splats. Each gun has a full version (6,000 to 14,000 triangles, only for the one
in your own hands on Pretty) and a plain one (1,000 to 2,300, in other eggs' hands and on Fast); muzzles and sights
are where they always were. The gun material in your hands holds back over-bright colours so orange doesn't turn
yellow. Boots are hidden in Turkey Week (the turkey has its own feet) and step with the walk.

**`props.js`** (Pretty only) dresses the maps: the map builder tells it what it just made of blocks
(`made(kind, boxes, o)`: trees, palms, cacti, cars, buses, the tractor and tipper, tanks and boulders, buildings,
stairs, the outer wall), and it finds crates, hay, sandbags, containers, lamps, window and door openings, wall tops,
roof steps and open ground by itself in the finished blocks, so a new map gets those for nothing. Blocks drawn as
something else are marked in `PROPS.hid` and left out by `meshBlocks`; the shapes go into the same per-texture lists
as the block faces, so they add triangles (a view from the ground is about 80,000 to 110,000 a frame) but hardly any
draw calls.

**The blocks themselves never change**: walking, shots, sight lines and bots all still use them, so a shape must
fill its blocks to within about 15 cm (thin leaves, lamp arms and rails excepted), or someone hides behind nothing.
A recorded thing that a later wall has cut into stays as blocks (a tree only loses the leaves that are gone). Fast
draws the plain blocks, as before. On Pretty, leaves no longer darken the ground below them in the baked shading;
the tree's real shadow does. Frame cost: hills and trees are merged into four meshes (one per quarter round the map,
so the ones behind you aren't drawn), each cloud into one, each egg's face into one, its boots into one and each gun
into one geometry shared by every egg and the view model (`mergeParts`, colours as vertex colours), and particles
and shell shards are instanced pools (`instPool`), so a busy practice match is about 60 draw calls instead of about 220.
A slow frame is played in steps of at most 1/30 s (`simulate`; only frames longer than `FRAME_CAP`, 0.25 s, lose
time), so a slow laptop no longer plays in slow motion below 20 frames a second. If frames stay under about 30 a
second for 8 s of play even at `autores.js`'s lowest resolution, and the player has never picked a graphics setting,
the game switches itself to Fast (no shadows), says so in the feed and saves that; Pretty in Settings puts it back.
Collision: an egg is a box 0.64 m wide and 1.45 m tall (`PR`, `PH`) against the blocks. Movement goes one axis at a
time in steps under 0.2 m, steps up onto ledges of up to `STEP` (0.6 m) with head room, and falls are capped at 30
m/s (`MAX_FALL`), so normal movement never ends inside a block at any frame rate. If something does put an egg
inside one, `pushOut` moves it out the shortest way that ends clear, passes through no other block and doesn't take
the egg's middle through a wall: sideways, down from under a ceiling, or up only onto a top within a step. (The old
code lifted it half a metre at a time until it was clear, which could launch it up to 12 m onto a roof or out of a
building.) If there is no such way within 1.5 m, `rescue` puts it on the nearest spot an egg can stand. The
webdriver-only test hook (`window.__sc`) exposes the movement code for the collision audit, and
`botMatch(map, bots)` for a bots-only match on a chosen map. Spawns: each map builder places them with `spawn(x,z)`
(mirrored like everything else; an egg hatches facing the middle of the map, or the point given as
`spawn(x,z,y,faceX,faceZ)`, so no spawn looks at a wall a few metres off or straight at a spawn on the other side; a
small arena's `sp` entries take the same five values), and each must be a spot an egg fits (`standV`: something
solid underneath and 1.5 m of air above; the egg's box fits inside that block column). A spawn that a map edit has
blocked is moved to the nearest clear spot on the same level within 3 m, with a console warning (`spawnSpot`),
instead of being lifted onto whatever covers it, and `respawn` never hatches an egg inside a block (it shoves it
clear or uses the nearest standing spot). All current spawns are clear; after changing a map, check that the console
shows no `spawn moved` or `spawn blocked` warning. Other eggs are drawn with `netsmooth.js`, carried on for at most
200 ms (`REMOTE_AHEAD`) when an update is late, and `drawClamp` keeps them in the map and out of blocks (pushed out
the same way as above, and when carried on, no more than half a metre below or a quarter metre above where they were
heading), so nobody is drawn, or shot at, inside a wall or a floor.

**Alone in a public match (December 2026):** after 2 seconds with nobody else in the room (`FILL_WAIT`, `fillTick`), bots join: three in
the small arena, five in a full one, or enough to fill both teams in Capture the flag. They exist only in this browser, and
the match, its clock and its room carry on as before. While `filling` is set, hits, deaths and flags are settled here, as in
practice. **Nothing about the bots may be written to the room**: the score sent is the one from before they came, no crack or
flag event goes out, and time against them doesn't count towards a rated match. The first real player calls `fillEnd`: the bots
go and the real score comes back, a flag this player held from before the bots goes home, and if the results of a match against
bots are up the next match starts at once. Left alone again, the bots return. No bots while the database hasn't answered for 5
seconds (`Net.heard`): a stalled connection sees nobody either, but isn't alone. The line under the clock (`#netline`) says who you are playing.

**Capture the flag** (the menu's mode switch, `gmode`; Quick match, Play in room and Practice all start the mode
picked): two teams, Red and Blue, a flag each. Touch the other team's flag to pick it up and carry it to your own
stand while your own flag is home to score; a dropped flag goes home when one of its own team touches it or after 20
s (`CTF_RETURN_MS`); first to 3 captures (`CTF_CAPS`) wins, or most when the five-minute clock runs out (level is a
draw). Whoever carries a flag moves at 85% speed (`CTF_SLOW`), can't aim down sights or scope, and is marked for
everyone: the flag is drawn above its head, its name tag shows at any distance and the HUD marker follows it. Shots
and yolk bombs don't hurt team-mates (a bomb still hurts whoever threw it). It is unranked: no rating change, and
leaving early costs nothing. Every map has a `ctf` entry in `MAPS`, the block where team 0's flag stands; team 1's
is the same spot turned 180°. `buildMap` paves a 3 × 3 pad in the team's colour there (`ctfBases`), always builds
the whole map (no small arena), gives each team the spawns clearly on its own side (`ctfSpawns`) and lists guard
spots near each stand for bots (`ctfPosts`). The flags and score are one small object, `ctfS` =
`{s:[red,blue], f:[flag,flag]}`, a flag being `{st:0}` at home, `{st:1,by}` carried or `{st:2,x,y,z,t}` dropped;
every change is one of five moves (`take`, `drop`, `ret`, `lost`, `cap`) through `ctfReduce`, which refuses a move
that no longer fits. Practice is 3 v 3 (you and two bots against three, `CTF_BOTS`) and applies the moves directly.
Online there are no bots and no host: a capture-the-flag room is any room whose code starts with `ctf-`
(`rooms/sc-ctf-…`, still under the game's `sc-` rooms; public lobbies are `sc-ctf-pub-1` to `3`; invite links like
`#sc-ctf-yolk-123` work as before), the state lives in that room's match node as `round.ctf` (missing means both
flags home, 0–0, so starting a match is unchanged), and each move is a transaction on the match node by the browser
whose own egg did it (`ctfDo`), or, for a flag whose 20 s are up or whose carrier was cracked or left without its
own browser saying so, by whichever browser notices first (the carrier's last seen spot, after 2.5 s). Nothing
changes on screen until the node's listener delivers the result (`takeRound` → `ctfSync`, which also writes the feed
lines and banners), so two eggs grabbing the same flag can't both get it and the state outlives anyone leaving.
Teams have no lobby: you join the smaller team on the way in (`ctfPick`; your node carries `tm`), other eggs are
drawn in their team's colour, and if one team is two or more bigger for two seconds the egg with the highest id on
it that isn't carrying a flag changes sides and hatches again (`ctfBalance`). Older copies of the game: in a
capture-the-flag room every egg puts the round's id plus a half in its node and its events (`Net.wm`) in place of
the id, and an egg is only drawn, hittable or heard when its match id matches (the rule above), so a copy from
before this mode that opens a `ctf-` room sees nobody, is seen by nobody, and none of its hits or yolk bombs land:
it plays on alone until it leaves. Because the room's name decides the mode, a round that an older copy starts or
restarts there is still played as capture the flag by everyone else. (Two older copies in one such room could fight
each other to 25 cracks and start the next round early, which would reset a capture-the-flag match under way.) Bots
(`ctfBotPlan`, called from `botThink` in place of its usual choice of where to go): each team's first bot guards
(walks between spots near its stand, chases whoever has its flag), the rest attack; a carrier runs home and waits by
the stand while its own flag is away; anyone near a dropped flag goes to it; when both flags are out everyone hunts
the other carrier; they never target team-mates. HUD: the two score boxes become the two teams (yours first) with
captures and that team's flag as home, taken or dropped; a marker for each flag (`#fm0`, `#fm1`) sits over it on
screen or on the edge of the view with an arrow, showing metres away or, for a dropped flag, seconds until it goes
home; a line under the top says when you have a flag. The flags are one mesh each (two draw calls in all), and the
stands are map blocks. On touch nothing new is needed: flags are picked up, returned and captured by touching them.
The test hook adds `ctf` (state, stands, team), `ctfDo`, `ctfReduce`, `setMode` and `ctfBotMatch(map, bots)`.

**Rules** (`GMODES`; separate from the free-for-all / capture-the-flag switch, and work with both): **Classic** (the
game as it was), **Snipers Only** (everyone, bots too, carries only the Sunny-Side: no pistol swap, no yolk bombs),
**Low-Gravity Snipers** (the same at 40% gravity and 1.15× jump speed, about 4.2 m jumps instead of 1.3; yolk bombs
would fall slowly too but nobody has any), **Pistols Only** (only the Cracker, no yolk bombs), **One-Shot** (any gun
or whack cracks in one; yolk bombs and streak rewards hurt as usual, and the streak rewards need 5, 7, 9, 12 and 18
instead of 3, 5, 7, 10 and 15, since cracks come fast) and **Gun Game** (below). The menu's Rules picker (saved in
this browser as `shellcr-rules`, Classic when missing) sets practice and any room match this browser starts. Online
the room's match node carries them: `round.gm` (missing or 0 = Classic, so rounds look exactly as before in Classic)
is copied by `rematch` into the next round, or replaced by `round.ngm`, which only the room's **host** can set, from
the Next match picker on the pause and end cards (everyone else sees it greyed out with the host's name). The host
is the egg that has been in the room longest: each egg's node now carries `jt`, when it joined (`Net.joinT`); an
older copy sends none and is never host. Like capture the flag, a match with other rules adds a quarter to the match
id in nodes and events (`Net.wm`), so an older copy of the game (which would play Classic) neither sees nor hits
anyone there and plays on alone. The mode shows in the start banner, the clock box ("Snipers · 25" for "First to
25"), the pause and end cards, and the feed for a joiner whose own pick differs; on touch screens the Bomb and Swap
buttons hide in the one-gun modes. Only Classic is ranked: every other mode leaves the rating alone (like capture
the flag), says so where the rating is shown, and leaving one early costs nothing; play time and crack stats still
count.

**Map vote** (`Vote`): the end card offers the next map, two of the maps every egg in the room can build other than
the one just played (the same two in every browser, picked from the match id) plus Random. Each click sends a `vote`
event (`{id: match, v: map or -1}`); a newer one from the same egg replaces the older, bots don't vote, and the
buttons show the counts. When the 12 s end screen runs out the host counts the votes and starts the next match on
the winner through `rematch(map)` (the room's match node, so everyone builds it); a tie or no votes picks at random
among the leaders, and Random picks any other map. "Next match now" is the host's only (it ends the vote early); if
the host has gone, every other browser settles it the same way 5 s later and whichever transaction lands first wins.
In practice the vote just picks the Play again map. An older copy in the room ignores votes and still starts the
next match in turn after 12 s, which can beat the host's pick. The test hook adds `GMODES`, `rules`, `Vote`,
`castVote`, `voteDecide` and `setNextRules`.

**Gun Game** (`GMODES[5]`, its `ladder` list): everyone, bots too, starts on the first of ten guns, Cracker, Whisk,
Skillet, Beater, Poacher, Sunny-Side, Whisk, Skillet, Poacher, Sunny-Side, with no pistol swap and no yolk bombs,
and every crack moves the cracker to the next gun at once (`ggSet`; each egg's rung is `e.gg`). A whack counts as a
crack and also sends the whacked egg back one gun (never below the first). The first crack made with the last gun (a
Sunny-Side shot, not a whack) finishes the ladder (`gg` = 10) and ends the match with that egg first; when the clock
runs out first, whoever is furthest up the ladder wins. Standings, the scoreboard and the end card sort by rung,
then cracks, with a Gun column in place of K/D. The HUD's two score boxes show your place ("5/10") with your gun's
name and the top rival's place; the slot chips under the ammo show this gun and the next one ("Last gun: crack to
win" at the end); the clock box says "Gun Game · 10"; and the feed says when anyone reaches the last gun. Streak
rewards are off (they would skip the ladder): none are earned or used, so the Yolk Launcher never replaces a ladder
gun (and if one were ever in hand when the ladder moves, it is dropped for the new gun), and the streak box and
reward button stay hidden; bots climb the same ladder, aim and perch for whatever gun they have, and whack an egg
that comes within reach. Unranked, like the other non-Classic rules. In capture the flag the guns still change with
each crack but you stay on the last one and the flags decide the match. Online, `round.gm` is 5, each egg moves up
its own ladder when the usual `died` event credits it with a crack, moves itself back when it is whacked, and puts
its rung in its own node as `gg` (only in Gun Game; the shared rules accept the extra field); every browser reads
the others' `gg` for the HUD and standings and ends its own match once any egg in the match reports the whole ladder
done, as when the clock runs out. A Gun Game match adds an eighth to the match id instead of a quarter (`Net.wm`): a
copy from before Gun Game reads `gm` 5 as One-Shot, the last rules it knows, and adds a quarter, so it too is kept
apart and plays on alone. The test hook adds `ggSet` and `ggTop`.

**Streak rewards** (the `KS` list in the page): crack 3, 5, 7, 10 and 15 eggs in one life (`e.streak`, which being
cracked resets) and you earn the **Candler** (3), **Quick Hands** (5), **Thick Shell** (7), the **Yolk Launcher**
(10) and **The Big Fry** (15). A reward is held until it is used, even through being cracked, and the held ones are
cleared when a match starts (`ksReset`, from `resetFx`); one of each kind at a time. The reward key (X by default,
the rebindable "Use a streak reward" action in the Controls panel and the menu's key list) uses the oldest one held;
on touch screens a round yellow button named after it (`#tKs`) sits above the move stick while you hold one and are
alive. Being cracked ends any buff running and takes the launcher away (`ksEnd`, from `die`). The HUD (`#ks`, above
the health readout; on touch screens beside the reward button with the phone sideways and above it when upright,
hidden while you're cracked) shows the streak, a pip for each of 3, 5, 7, 10 and 15, and a chip for each reward
running (seconds or rockets left) or held (the first with its key). Cracks made by the Yolk Launcher and The Big Fry
(`rocket` and `fry` in `KS_KILL`) count like any other in the cracks, stats, rating and feed ("Yolk Launcher", "The
Big Fry"), but don't add to the streak, so a reward never earns the next one. Practice and online only: the training
range has none, and nor does the menu's background match. The **Candler** (candling is holding a lamp to an egg)
draws every rival as a glowing orange egg through walls for 3 s (`KS_CANDLE`; a shared no-depth-test copy of the
shell, `setGlow`, so one extra draw call per rival only while it lasts); name tags keep their usual distance, and
the eggs it reveals are told in the feed.

**Quick Hands** makes reloads and weapon swaps 25% faster (`KS_QUICK`, three quarters of the usual time) for 15 s
(`KS_QUICK_T`). **Thick Shell** cuts the damage you take by 15% (`KS_SHELL`) for 12 s (`KS_SHELL_T`): eggs have no
shield or overheal (health is 0 to 100 and comes back on its own), so a damage cut is what fits. The **Yolk
Launcher** is a temporary weapon (`WEAPONS.launcher`, never a loadout; an orange tube with yolk-yellow bands) with 2
rockets (`KS_ROCKETS`) that replaces the gun in your hands; swapping is off while you hold it, it never reloads, and
once both rockets are out, or you're cracked, it goes and you're back on the gun you had (with that gun's ammo as it
was). Each rocket is a big egg that flies straight at 30 m/s (`KS_ROCKET_V`, trailing yolk) until it touches a
block, the edge of the map or an egg, or for 3 s, then bursts like a yolk bomb: up to 100 damage at the centre
falling off to nothing at 4 m (`KS_ROCKET_DMG`, `KS_ROCKET_R`), blocked by walls, 40% to whoever fired it
(`KS_ROCKET_SELF`), team-mates spared in capture the flag.

**The Big Fry** ends the match: a giant frying pan (three meshes, only while it lasts) comes down over the whole map
for 10 s (`KS_FRY`) while the screen darkens, a rising siren sounds every second and a countdown with the caller's
name shows above the crosshair for everyone. Then a white-hot flash cracks every rival of the caller (the other team
in capture the flag), and 1.6 s later the match ends with the caller first in the standings (`fryWin`; in capture
the flag their team wins), whatever the cracks. It lands even if the caller is cracked or leaves, and only one can
run at a time. Its cracks count for stats and the feed as the caller's. Rating: a Big Fry ending is rated like any
other ending, from the end standings with the caller placed first, since getting 15 in a row is the achievement; the
usual rules (bots-only weight, too-late joiners) still apply. Bots earn rewards from their own streaks and use them
a second or two later (the Yolk Launcher once they can see someone to aim at, and they fire it like any gun; a bot's
Candler lets it choose and chase rivals it can't see). Online, using a reward sends a `ks` event on the room's usual
`events` list (`{k:'candle'}`, `{k:'quick'}`, `{k:'shell'}`, `{k:'launcher'}`, `{k:'fry'}`) for the feed line and
The Big Fry's countdown, and each rocket fired is `{k:'rocket',x,y,z,dx,dy,dz}`, which every browser flies; so
nothing is added to the match node and no path or rule changes. The buffs need nothing from other browsers: Thick
Shell is applied by the egg being hit and Quick Hands by its owner. Other browsers see the launcher in your hands
(weapon index 6 in your node's `w`; an older copy draws a Beater). As with yolk bombs, each browser applies a
rocket's damage to its own egg only and sends its own death (`w:'rocket'`). The Big Fry's flash is applied by each
browser to its own egg only, which sends its own death (`w:'fry'`), and each browser then ends its own match (the
host's next match and map vote follow as usual). A browser takes at most one reward of each kind from an egg every 2
s (rockets aren't limited), and ignores kinds it doesn't know, so events from older copies that still have the Egg
Drop and Toaster Sentry (`drop`, `toaster`, `toastx`, and hits on a `<uid>:ts` sentry) do nothing. Older copies of
the game ignore the new events: they don't see the launcher's rockets and aren't hurt by them or the Fry (they play
on until the room's next match starts). The test hook adds `KS`, `useReward`, `creditKill`, `rockets` and `fry`.

**Turkey Week** (`../events.js`, November 15 to 26, 2026): every other egg is drawn as a turkey in a pilgrim hat
(`turkeyKit`, `dressEgg`): a tail fan, wings, beak, wattle, feet and the hat as one shared geometry added to the
egg's body, so one more draw call per egg, and the menu's egg picture wears the same. There is no switch for it in
the game: the one Turkey Week switch on the Back Room page (see `events.js` below) takes it off or puts it back for
that browser, and the game reads it once, when it loads. It is only a look: the egg's hit box and headshot height
and everything sent to the room are unchanged.

**Locker** (`kit.js` beside the page; not public yet): 34 egg types, 17 hats, 20 gun skins and 8 crack effects (egg
types 20 to 34, hats 8 to 17, gun skins 13 to 20 and cracks 6 to 8 were added on 19 Nov: sports balls and kits,
pirates, suits and robots; the pirate egg's eye patch, the tuxedo's bow tie and the tin robot's wind-up key are
merged into the face mesh like a hat, so they add no draw call, and Pirate Gold and Bolts and Springs use a third
instanced pool, for coins, drawn only while one plays), numbered as in `../cosmetics.js` (`'shell-crackers'` in
`GAMES`). Only the site's captains see it: `SC_PUBLIC = false` near the top of the script, and `lockerOn()` asks
`captains.js`'s `may(false, 'locker', 'shellcr-locker')` (`?locker=1` works on localhost or in an automated browser
only); flip `SC_PUBLIC` to open it to everyone. A Locker button under the shell swatches opens a screen with a
turning preview and a tab for each slot; everything is free to wear while the shop is off, saved as `shellcr-kit`
(four base-36 characters: egg type, hat, gun skin, crack effect, each the item's number, 0 for none). For everyone
else `kit.js` is never fetched and the game is as before (the page now also loads `captains.js`; `kitLoad()` fetches the
switched-off `cosmetics.js` just before `kit.js`). Online the same four characters go in the egg's node as `ck`, only when something is worn; older
pages ignore it, and a page that sees one fetches `kit.js` to draw that egg, checking every character against the
catalogue (anything unknown is drawn plain). Looks only: every egg type is the same egg geometry and hit box (hits
come from the egg's position, never from what is drawn), so the ostrich and emu eggs read as big only through their
pattern and colour; none is darker than the Charcoal shell or glows like the spawn shield, and in capture the flag
the shell stays the team colour (hats, gun skins and crack effects still show). Cost: an egg type is another picture
on the egg's own material (a Phong material for the shiny ones), a hat is merged into the face mesh and a gun skin
is a recoloured copy of that gun's one geometry with a few small parts added (below or beside it, never above the
sights; the muzzle point doesn't move), so none adds a draw call; the rotten egg's stink lines are merged too and
its flies are one small mesh (one more draw call, on a rotten egg only). Crack effects play where an egg was
cracked, for everyone who sees it, when the egg that cracked it wears one (bots and training dummies cracked by a
captain too): each lasts under 2 s and stays low, using two instanced pools and two small meshes that are only drawn
while an effect plays, and a 'died' event that arrives after the cracked egg's own node still plays it (`cracked` in
`kit.js`). During Turkey Week an egg wearing a Locker hat gets the turkey kit without the pilgrim hat
(`turkeyKit(true)`). The test hook `window.__kit` adds `sheet(slot)`, a contact sheet of every item drawn by the
real code, plus `wear`, `parse` and `wireOf`.

**Top Cracker:** the player with the most Shell Crackers kills of all time on the Leaderboards (25 or more; a tie
gives it to everyone tied) holds an earned award, a cracked-egg medal on a cream ribbon shown after their tier badge
everywhere badges show, and the game's Kills (all time) board says who holds it (see `miles.js` and `leaderboard.js`
below). Nothing in the game changes: it follows the `kills` count the game already reports through `stats.js`.

**Spanish** (lang.js): the game's own words are in `shell-crackers/es.js` (the Locker's too), text it puts together
goes through `TX()`, HUD parts that change during play are `data-noi18n`, and weapon, map, bot, streak and reward
names stay as they are.

**Phones (December 2026):** the Controls list has two versions, `.tOnly` (the touch buttons) and `.kOnly` (the keys), and
`setTouchUI()` also swaps "Mouse speed" for "Look speed". Held sideways, the feed sits left of Reload and Bomb and the
result's buttons stick to the bottom of the card. `#board` is above the touch buttons while TAB is held. `setMsg()`
scrolls its message into view on touch.

**The scoreboard button on a touch screen (December 2026)** is a small bar chart drawn as SVG, on the button and in the touch controls list.
It said TAB, a key a phone doesn't have.
