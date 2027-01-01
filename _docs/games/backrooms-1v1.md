# Backrooms 1v1–4v4

`e63334287a3deaa3/backrooms-1v1/` · [All notes](../../README.md)

Backrooms 1v1–4v4 (Back Room; the folder keeps its original `backrooms-1v1` name), a third-person build-fight
shooter in Level 0 of the Backrooms (Three.js). Practice is you against the Entity, a bot that runs only in your
browser. Online rooms hold up to 8 players split into Red and Blue (1v1 to 4v4, uneven teams like 4v3 are allowed
and never filled with bots) in the Firebase Realtime Database under `rooms/br-…` (same project and rules as Rumble
Karts; invite links go through the home page as `#br-<code>`). Quick match waits in `rooms/br-queue/players` and
pairs two people into a `br-q…` room for a 1v1: whoever sees the pair first writes the other's id in its own queue
entry (`to`) and leaves it there for 4 s, so the other always finds it, however slow their line. Each player writes only their own node `players/<uid>`: `n`, `c`,
`x`, `z`, `h` and `ts` always (the shared rules expect that shape), plus height, pitch, health, shield, weapon, a
dead flag, the match `m` and round `rd` the position belongs to, the team picked in the lobby `t`, kills this match
`k`, join time `j`, `mv`, the newest map version the page can build (3), and `ev`, set to 1 by a page that can edit
builds; about 20 times a second during a round (15 in rooms of 5 or more) while something changed, and twice a
second otherwise or while nothing has. The host is the live player who has been in the room longest (the next in
line takes over when they leave; a newcomer only starts judging who the host is once the room's players and round
have loaded, so a slow phone joining mid-match can't take over and reset it) and is the only one who changes
`round`: `{id, ends, seed, ns, ph, pt, to, rn, sr, sb, ro, dd, rw, mw, fm, rz, mv, ed}`, where `id` is the match,
`ph` the phase (`lobby`, `cd` countdown, `fight`, `over`, `end`), `pt` when the phase ends, `to` the rounds to win
(3, 5 or 10, host's choice), `rn` the round, `sr`/`sb` the team scores, `ro` the roster (`uid:r;uid:b`), `dd` who is
out this round, `rw`/`mw` the round and match winners, `fm` a forfeit, `rz` the host's "Randomize teams" draw (each
player then moves themself), `mv` the map version for this match (see below) and `ed` whether builds can be edited
in it (see Editing builds). The host writes with transactions guarded on `id`, `ph` and `rn`, and keeps `ends` at
the time of writing because the rules cap how far ahead it can be. Shots, builds and deaths go through
`events/<push>` (deleted after 5 s): the shooter's rays pass through teammates and the shot lists only the enemies
it hit; the victim applies damage only from someone on the other team of the same match, and reports its own death
naming the last shooter, which gives the kill credit. A hit counts only for what the gun it names can do, from as far
as it reaches and as often as it fires (`hitOk`), and not more than 3 s after it was sent (`at`). A round ends when one
team has nobody left: dead, or silent for 10 s. A team with nobody left in the room (left, or silent for 20 s) forfeits
the match. Leaving from the menu says so (`q`) and counts at once; whoever vanishes without that may only be
reloading and gets 10 s to come back, and finds their place, health and score kept for the tab (`backrooms:here` in
sessionStorage). A host whose own tab has just frozen, or that the server has stopped answering, waits until it has
been answered again for a moment before judging anyone. The page doesn't leave the room itself when it closes: `netrelay.js` says goodbye, and joins again if the
browser shows the page again (Back and Forward), which then counts as out of touch. Players who join mid-match wait in the lobby or watch until the next one, and dead players watch a living
teammate (click, or tap Next on a touch screen, for the next one).

**Leaving the app on a phone (December 2026):** in solo play, going out of the app opens the pause menu, so a call never costs
a game. Online play never pauses.

**Find tags:** once a round's fight has run for 1 minute 30 seconds (`FIND_AT`), every 15 seconds (`FIND_EVERY`) a
name tag shows over every living player for 2 seconds (`FIND_SHOW`), through walls, with how far away they are, so
players who can't find each other can; it pops in white, holds in the team colour and blinks out (a plain fade with
reduced motion), with a soft ping. A tag for someone off the screen is pinned to the nearest edge with an arrow
showing which way to turn. Nothing is sent for this: the clock (`findClock`) is the round's own, online the
server-clock time since the fight began (the round node's `pt`, which is when the countdown ended and is left alone
for the whole fight phase), so every browser flashes at the same moments, and in practice the seconds fought this
round (the tag is the Entity's). Between flashes nothing changes: teammates' tags show all the time, as before, and
an enemy's only while in sight. From ten seconds before the first flash a small chip (`#find`, under the score; on a
phone, under the health bars sideways and in the top right corner upright) counts down to the next one, and the
first flash of a match adds one line to the feed. The tags are the same HTML labels as the ordinary name tags (a
fixed size on screen, so readable far away and not huge up close), so they add no draw calls. An older copy of the
page in the room just never shows them.

**How the Entity chooses (December 2026):** practice only; nothing online uses it. It knows what a player in its
place could: someone in front of it (120°, or within 4 m) with a clear line, after its reaction time; shots within
45 m, building within 20 m and running within 12 m, each as a rough spot; and the direction a hit came from. Before
its reaction time is up it only turns towards the spot where you came into view. Walking while aiming is quiet. It
remembers a clue for 12 seconds and knows your starting corner. Its choices, most urgent first (`BB` in `index.html`,
the block `[BOT CHOICES`): break away when badly hurt and losing (Normal once a round, Hard twice), reload round a
corner, fight, search where it last saw you, look into a sound, then sweep parts of the maze it hasn't seen. If nobody
has met for 20 seconds it is told a rough spot, so a round always ends. It shoots builds only where it saw you go.
Easy never retreats, takes cover to reload or shoots through builds. Aim, reaction time, damage and speed (`DIFF`) are as before; turning now takes
time (`BB.TURN`). `node e63334287a3deaa3/backrooms-1v1/tests/bots-check.js` tests the rules: run it after any change.
Measured with a scripted player, old to new: rounds won on Easy 90% to 93%, Normal 28% to about 38%, Hard about the
same; rounds are 10–16% longer.

**Maps:** every round is a new, randomly generated Level 0, in practice and online, on a grid of 4 m cells with
walls on the cell edges and posts on the corners (`layoutV3`, map version 3). Every map is built the same way, so
they all feel like the same place: a 3 × 3 room round each spawn, then rooms of 2 × 2 to 2 × 4 cells dropped at
random until about two fifths of the floor is rooms, and everything else one-cell-wide (4 m) corridor. Every wall is
full height: no low partitions, stray wall slabs, open halls or pillar fields (the most a room gets is one column in
the middle, about one room in three). The rooms and corridor cells are joined into a tree and then given a few loops
(a second or third way into some rooms, the odd extra link between corridors, most dead ends opened onto something),
with three rules: never two openings side by side in one room wall, never four corridor cells open as a square
(corridors stay one cell wide), and never a short piece of wall left standing on its own. Where a room opens onto
something else the opening is a doorway, with a 0.8 m jamb of wall (`JAMB`) each side wherever the wall carries on
past it. Any straight line of more than six cells (`V3_RUN`, 24 m) gets a wall across it near the middle, and the
corridor jogs round it. The lighting is the same everywhere: about one ceiling panel in twelve is dead (the floor
under it a little darker), up to three flicker on their own, and most maps have one or two banks (a room or a
stretch of corridor) that flicker together and dim the walls, floor and ceiling around them; there are no tinted
wallpapers, damp carpets or special rooms. Then each spawn is cleared to an open, lit 3 × 3 area, anything that
can't be reached on foot is opened up, and the layout is checked for fairness (`fairV2`: both teams' spawns about as
far from the middle on foot, the two halves within about a third of each other's cover, no huge detour between the
teams); one that fails is redrawn (about one in four), and if sixteen in a row fail (in practice never), the closest
is made point-symmetric, which is fair by construction but can leave a few open patches along the middle. Checked on
600 generated maps of every size and roster: no low partitions or free-standing wall pieces, no 3 × 3 block of cells
without a wall inside it outside the spawn areas, no straight run longer than six cells, every cell reachable, the
same seed always gives the same map; the longest sightline on a map is 23–53 m (v2: 42–69 m). A v3 map has more
walls, so its collision boxes are joined up along each wall line (`solidsV3`: walls and jambs that touch end to end
become one box, and posts in the middle of a straight run are left out), which leaves fewer boxes than a v2 map
(about 210 against 310) and less work per frame for movement and shots. Size depends on the number of players and a
little chance: 11–13 cells across for a 1v1 (and practice), 12–14 for 3–4 players, 14–15 for 5–6, 15–16 for 7–8. Red
spawns along the west edge and Blue along the east. Online, the layout of round `rn` comes from the match's `seed`
and `rn` (`roundSeed`), and its size from that and the roster size, so every player builds the same rooms without
anything new being sent; a short blackout covers the change between rounds.

**Older copies of the page** (still open in someone's tab after an update) only know earlier layouts, which are kept
unchanged in the page and checked to build exactly the same walls, pillars and lights for the same seed: the
original maze (`layoutV1`: one per match from `seed`, 12, 14 or 16 cells by room size (`ns`), Red's and Blue's spawn
areas cleared), and the previous random layout (`layoutV2`, map version 2: the floor split into areas furnished in
different ways (twisty corridors, small rooms, open halls with stray wall slabs, pillar fields, office cubicles
behind 1.25 m grey partitions you can see and jump over, solid blocks of wall), joined by doorways or with no wall
at all, each lit its own way, sometimes with a different wallpaper or a special room). Each player's node says which
maps their page can build (`mv`), and the host writes into a new match the newest version every player in the room
has: `mv: 3`, `mv: 2`, or no `mv`, in which case everyone, new pages included, plays the original maze for that
match, so a mixed room always agrees on the walls (an older page that joins in the middle of a newer match only
watches, and may see the wrong walls until the next match). A host on a v2 page writes `mv: 2` at most, and one on a
v1 page never writes `mv`, so the same applies. The collision rules below hold for every layout: automated walks and
jumps into walls, doorway jambs, partitions, big pillars and wall blocks, spawns for every roster shape and shots at
every kind of solid, run on hundreds of generated layouts, found nothing passing through or stuck inside a wall; and
scripted runs and jumps at built walls, floors and ramps from every side, at 60, 30 and 20 frames a second and
thrown at up to 20 m/s, with random building and with the Entity's own code, found nothing inside or through a
build. Builds can't be placed inside a solid block of wall.

**Editing builds:** aim at a wall, floor or ramp your team built (in practice, one you built; never the other team's
or the Entity's) from within 6 m (`EDIT_RANGE`) and press Edit (G, or the Edit touch button): the piece turns into a
grid of tiles, 3 × 3 on a wall and 2 × 2 on a floor or a ramp (a ramp's are its low and high halves, left and
right).

**Edit on release** (a setting, on by default, in the menu under Look sensitivity and on the pause screen, saved as
`br1v1-editOnRelease`; a `br1v1-editRelease` saved by the first version is still read; the Edit key itself is
rebindable in Change keys like any other): hold Edit and the tile under the crosshair is picked at once, every tile
the crosshair then sweeps across is picked too (no need to hold Shoot / place, though it does the same), and letting
go of Edit confirms (`editHold`, `editKeyUp`, `paintTile`). The first tile of a sweep decides whether it opens or
closes tiles. A quick tap of Edit (under 0.25 s, `EDIT_TAP`) that did no more than pick that first tile leaves the
grid open with that tile still picked (so two taps make a one-tile window), the setting-off way: Shoot / place opens
or closes the tile under the crosshair (hold and sweep for several) and Edit again confirms. A longer hold that
changes nothing cancels. Either way Reload resets the piece to whole (the touch button reads Reset) and Aim cancels;
on a touch screen the buttons read Tile, Done, Reset and Cancel while editing, and a finger put down on the grid
picks the tiles it touches instead of turning the view (`editFingerDown`, `screenRay`), so you hold Edit with one
thumb, drag the other over the tiles and let go. While you edit, the line of help names the shape so far (Door,
Window, Arch, Half wall, Narrow ramp…, `edName`) and what to press next; until your first confirmed edit it spells
the whole thing out (`br1v1-editHelp`). The tile under the crosshair is worked out on the grid's own plane, and a
point up to a third of a tile off the edge counts as the edge tile (`edTileAt`, `EDIT_EDGE`), so the bottom row of a
wall you stand against is easy to pick; when the line of sight finds none of your builds, eight lines just around it
are tried (`EDIT_FAN`), so an edge or a seam up close still opens. Your own body is hidden while the grid is up, so
it doesn't cover the tiles. That gives a window, a door, a half wall, an arch, a floor with a corner cut, a
half-width ramp and so on. At least one tile has to stay. Nothing changes until you confirm, and then the new shape
is there at once (it used to land 0.4 s later, `EDIT_T`, now gone); you can't shoot while the grid is up, and a
Shoot / place still held from picking tiles doesn't fire until it's let go (`editLatch`). The build message is the
same as before. A piece's shape is `ed`, one bit per tile cut out (tile (u,v) is bit `v*n+u`; 0 is the whole piece).
The tiles left are joined into as few rectangles as it takes (`edRects`), and each rectangle is one ordinary solid
box, or for a ramp one ordinary ramp sheet with a smaller footprint (`pieceShape`), so there is no second collision
system: movement, `pushOut` / `rampOut` and shots run the same code as for a whole piece, you walk through a door
and shoot through a window because no box is there, and what is left blocks from every side (tiles that come back on
a body move it out, as a new build does). The picture is one mesh made of the same rectangles (`pieceGeo`), so an
edited piece is still one draw call; the grid you see while editing is three, in place of the piece, and only on
your screen. Checked with the game's own movement and shots against the tiles themselves: every one of the 511 wall
shapes both ways round (shots straight and slanted through every tile from both sides, walks at it along its length,
thrown and jumping bodies), all 15 floor shapes and all 15 ramp shapes in all four directions, at 60, 30 and 20
frames a second, and whole pieces compared number for number with the page before editing. Online an edit travels as
the build message for that spot again with `ed` added, the host answers anyone who comes into a round late (`bq`)
with every piece standing, its health, shape and team (`bs`, 70 pieces to a message, because the relay takes 4 KB in
one), and only the team that built a piece may reshape it (a
message from anyone else is ignored). A page from before editing ignores a build for a spot that is taken, so it
would keep the whole piece; to keep a mixed room agreeing on the shapes, every page says in its player node whether
it can edit (`ev`), and the host turns editing on for a match (`ed: 1` in the round node, written like `mv`) only if
every page in the room can: otherwise the Edit key says a player needs to refresh. The Entity does not edit; when a
build stops it, it shoots the part it walked into (`bump`), whatever the shape, and it sees and shoots through
openings only. Keys and mouse buttons can be changed in the Controls panel (`keybinds.js`, saved as
`keybinds:backrooms-1v1`; the Change keys button under Controls in the menu, and Controls on the pause screen):
move, jump, shoot / place, aim (Shift and right click), the three guns, reload, the three build pieces (two keys
each), Edit (G), the arrow keys that look around when the mouse can't be locked, and pause (P; Esc is fixed).
Clicking to watch the next teammate stays on the left mouse button, and the mouse wheel still switches guns. On
touch screens it has a move stick, drag-to-look, Fire/Place, Jump, Aim, Reload, Edit and pause buttons, with the
weapon and build slots as buttons along the top (a thumb up to 26 px beside the stick counts); while you watch, those give way to a Next button, and the lobby,
pause and results screens are plain buttons that fit a phone either way up. Each browser is trusted for its own
health and hits, so it isn't cheat-proof. A test hook (`window.__br`) exists only when `navigator.webdriver` is set
(its `findShift` moves the find-tag clock forward so a test need not wait a minute and a half).

**Controllers** (`PAD`, through [controls.js](../site/controls.md)): RT shoots or places, LT aims while held (and cancels an edit), A jumps, X reloads
(or resets an edit), LB wall, B floor, RB ramp (the same one again goes back to the gun), Y the gun you had, then the next one. D-pad up is Edit: held, the
right stick sweeps the tiles, slower than normal looking, and letting go confirms. A or RT watches the next teammate when you are out. The
hint line and the build slots show the names on the player's own controller. The mouse is never caught while a controller is in use.

**The look is blocky on purpose:** box people, box guns and plain rooms. Owner decision, December 2026: a more
detailed version (rounded suits, fitted-out rooms) was tried for a day and taken out again, so don't refine the
models.

**How it's drawn** (the picture only: nothing here is sent to other players or changes collision, damage or
movement): the scene is lit by a soft overall light plus a warm light from one side and a weak cool one from the
other, so walls facing different ways, and the two sides of a character, come out in different shades. The carpet is
darker than the walls, and its texture repeats once per cell with a pool of light baked into the middle, so the
floor is brightest under each ceiling panel and darkest along the walls. Walls, posts, pillars and doorway jambs
have a dark skirting board, which is part of the same geometry (`joinGeos`, `skirtW`), so each kind is still one
instanced mesh and the collision boxes are unchanged; working ceiling panels have a soft glow round them (one more
instanced mesh). A character's suit is a few meshes, each made of several boxes joined together (`parts`), and each
of the three guns is one shared mesh coloured per corner (`GUN_GEO`; `GUN_TIP` is how far each muzzle is from the
hands), so the detail costs no extra draw calls; every character has a round shadow on the ground under it, which
shrinks during a jump and lies along a ramp. The detail stays inside the outline the plain characters had, so nobody
is drawn bigger than before: the suit's body, legs and head are the same boxes, each gun is squeezed along its
barrel to the length of the plain one it replaced (`gunFit`: rifle 0.78 m, shotgun 0.86 m, sniper 1.18 m), and the
shadow is 1 m across, about the width of the figure (a wider one made characters read as larger). Keep to that if
you add more detail. A shot shows a muzzle flash at the end of the shooter's barrel and kicks the gun back; tracers
are thin glowing beams sized to stay about two pixels wide near and far, and are drawn from the end of the barrel,
though the shot itself still starts at `muzzleOf` as before; where a shot lands there is a flash and three sparks.
The tracers, flashes and sparks come from small pools made once (`pool`; the sparks are one instanced mesh), so
shooting creates no new objects. With the browser's reduced-motion setting on, the muzzle flash, gun kick and sparks
are left out.

**Turkey Week** (`../events.js`, November 15 to 26, 2026): every suit wears a pilgrim hat: one shared hat geometry
and material from `events.js` (`tkHat`), one extra draw call each. The game reads the one Turkey Week switch on the
Back Room page (see `events.js` below) once, when it loads (off means no hats are made); it has no button of its
own.

**Online wins** count once a match: the match last counted is kept as `br1v1-wonMatch` (room, match number and seed), as
opening the page again within the 12-second end screen brings that screen back.

**Locker** (hidden: captains only for now): `locker.js` holds 36 outfits (18 sports kits, 4 robots, 4 pirates with
eye patches, 6 costume-party suits, astronaut, wizard, firefighter and knight), 19 gun skins (7 of them animated:
Gold, Chrome, Neon Pulse, Frostbite, Lava, Galaxy, Rainbow Flow and Circuit Board shine, pulse, flow or twinkle on
one shared clock), 6 build skins, 8 elimination effects and 8 round-win celebrations, all drawn in code; the same
items, by number, are Backrooms' block in `../cosmetics.js` (`backrooms-1v1`, prefix `br`). `BR_PUBLIC = false` near
the top of the page is the one switch that opens it to everyone; until then `lockerOn()` asks `../captains.js`
(`BackRoomCaptains.may(false, 'locker', 'br1v1-locker')`, so `?locker=1` works on localhost or in an automated
browser), and a Locker button and screen appear in the menu only for those players. `locker.js` is fetched only for
them, or when someone in the room wears something; for everyone else it is never loaded, `LK` stays null and the
page draws, sends and saves exactly what it did before. While the shop is off everything is free to wear and what is
worn is saved as `br1v1-kit`. Online it travels in the player's own node as one optional field, `lk` (a letter per
slot and the item's number, e.g. `o12g3c2`: o outfit, g gun skin, b build skin, e elimination, c celebration),
checked strictly; an unknown number draws the default for that slot, and a page from before the Locker ignores the
field and draws the plain suit. Looks only and fair in ranked play: every outfit is built on the plain suit's own
boxes (legs, body, head, sleeves, gloves) with a pack the size of the air tank on its back, so none is drawn
smaller; the main colour is the team colour online (an outfit's own colours only in practice). The test hook's
`__lk.fair()` draws each outfit flat from four sides against the plain suit in both team colours: outline 100–120%
(hats add height), brightness never lower, colour distance from the walls and carpet never more than 0.02 lower, no
more of it close to the wall or carpet colours, at least 40% of it in team colours (the rest is bold white, black,
gold, silver and bright accents, never wall yellow, carpet brown or the other team's colour). Locker items use their
own shared material (`lockerMat`), which adds a little of each item's own colour as light, because the dim yellow
room light turns bright colours muddy; the plain suit and plain guns keep the game's own materials. Gun skins
recolour the same three guns (`GUN_SRC`, cut into stripes or patches, through the same `gunFit`, so length and shape
are unchanged; the sniper's lens stays). Build skins only change the picture on a piece (opaque, the same frame and
brace; each measured at least as far from the walls, carpet and team colours as plywood), and a piece takes its
builder's skin (a late joiner's `bs` copy of the round draws plywood). Elimination effects play where the player
falls (centred on the body), for everyone, when the player who got them wears one, and are over in 1.5 s (the
falling body takes 2.2 s). Celebrations play only while the round is over and the wearer's team won it, and stop as
soon as they move or shoot; they move only the picture. An outfit is fewer draw calls than the plain suit (6–7
against 12) with geometry cached per outfit and team colour; skins and effects add none except two instanced meshes
while an effect plays. During Turkey Week an outfit with its own hat hides the pilgrim hat.

**Spanish** (lang.js): its words are in `backrooms-1v1/es.js`, text it puts together (banners, lobby, help line,
results) goes through `TX()`, HUD parts that change during play are `data-noi18n`, and only team and room keys go
over the network, never words.

**Phones held sideways (December 2026):** under 520 px tall the start screen is two columns, the title and name
(`.m-head`, which is `display:contents` everywhere else) on the left and the ways into a match on the right, and the
result is packed so Rematch and Menu fit. The pause and result screens sit above the gun slots.

**Sideways phones, the top row (December 2026):** up to 900 px wide the health bars are 118 px (they end at 178 px, the score box
starts at 184) and the slot names have no letter spacing, so SHOTGUN fits its 44 px box. Keep both if the row changes.

**Two controls lists (December 2026):** the menu's Controls has one list for a touch screen (`dl.keys.tOnly`, the names on the buttons) and
one for keys (`dl.keys.kbOnly`). When a control changes, change both.
