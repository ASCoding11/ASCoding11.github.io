# Bed Battles

`e63334287a3deaa3/bunkfall/` · [All notes](../../README.md)

Bed Battles (formerly Bunkfall; Back Room), an original team bed-defence game on floating sky islands for 1 to 8
players (the page, plus `pix.js`, `sleepers.js`, `isles.js` and `gear.js` for everything you see (each starts with a
list of what it offers), the site's three.js r187 build `/lib/three/r187/three.min.js` with `../autores.js`, the
model maker `../modelkit.js`, `../netsmooth.js` for other players, Web Audio, rooms under `rooms/bf-<code>` through
the game relay (`bf` is in `RELAY_PREFIXES` in `netrelay-config.js`; it has **no way back to Firebase**: the
database's rules refuse its entry and its `m/<round>` blocks and beds, so with the relay off joining says "The database refused the room"), same project
and rules as the other Back Room games; invite links go through the home page as `#bf-<code>`; Party and Online know
it as `bf`). The name, the pajama-and-nightcap sleepers, the islands, items and sounds are all our own; nothing
comes from any other block game. The page starts with a six-line style brief (bright daytime sky, grassy islands on
dirt and grey rock, everything in blocks and pixel art, moonstone accent; each team pairs a colour with a quilt
pattern and an icon: Coral stripes/circle, Lagoon dots/triangle, Marigold checks/square, Iris zigzag/diamond).

**World:** a 112 × 40 × 112 block grid (`WX`/`WY`/`WZ`, standing level `GY` 18, build limit `BUILD_TOP`), built the
same way in every browser by `buildWorld()`: four team islands (radius 7) at the edges, four small moonstone islands
between them and a middle island with a two-step hill. Each team island has its bed (two cells,
`TEAMS[t].bed`/`bed2`), its forge at the back and its stall at the side. Island blocks can't be broken; only blocks
players placed (`placedM`) and beds can. Blocks are drawn as 16 × 16-column chunks with hidden faces removed and
corner shading baked into vertex colours (`buildChunk`, rebuilt only for changed chunks, at most three a frame; the
plants on a chunk, `IS.detail`, are only redone when an island block itself changes), over one atlas of 16 × 16
pixel-art tiles painted in code at load (`paintTiles`, our own drawings in the usual block-game style: every tile is
a full field of mottled pixels in four to six natural tones from `TEX` (grass, dirt, grey stone, oak-brown planks,
red brick with grey mortar, near-black basalt, green leaves, bark), mixed by `mottle` from per-pixel randomness and
2 × 2 clumps, with structure drawn on top (the grass fringe on dirt, plank seams and grain, brick courses, log
rings, faint wool curls on team felt, the moonstone gem block); each tile sits in a 32 px cell with a wrapped 8 px
border so mipmaps don't bleed; `TILE_FACE` picks the top, side and bottom tile per block, sides stand upright; drawn
with nearest filtering up close; `BCOL`, used for break and dig particles, takes its colours from `TEX` too).
`IS.blockMat` softens the outer edges of each block and draws a fine seam between blocks players placed, from three
small numbers per corner (`edge`, `cell`, `kind`) that `buildChunk` writes. The sky and UI use `PAL`. The page runs
without colour management (hex colours are used as they are) and the atlas goes in as painted; the plain atlas
(`tileURL`) is what the block icons use.

**Look:** everything is blocks and pixel art at 16 pixels to a block; nothing is round or smooth. `pix.js` (`PK`) is
the shared maker: plain boxes with a picture painted on each side (`box`, sized in pixels), crossed cut-out pictures
for plants (`cross`), sprites made one pixel thick (`slab`) and the same sprites as icons (`svg`). All those
pictures go into one 512 × 2048 canvas (`PK.tex`) with one material (`PK.mat`), so a whole sleeper, or a whole
island's furniture, is one draw call; pictures with the same `key` are stored once, and a match uses a little under
half of the canvas (it fills with new faces: 276 different players came to 1,294 of its 2,048 rows, and past the end
pictures would start to overwrite each other, so watch that when adding a lot of art). `gear.js` (`GR`) holds the 16
× 16 item sprites (blades, picks and axes in four tiers, shears, bow, pillow, bun, ember, seed, arrow, vest), used
for both the item in the hand and its picture in the hotbar and shop (`GR.icon`, through `ITEM_SVG`; `blockSvg`
still draws the block icons); held blocks are small cubes wearing their tiles (`cubeGeo`). The bow's two-piece
string bends into a V as `pull` rises, with the second hand on it in first person. `sleepers.js`
(`SL.avatar(team, id)`) makes the people as one skinned mesh of boxes with six bones (body, head, arms, legs): the
id picks skin, hair and face, the team picks the pajama cloth, cap and the patch on the back, `armor(1–3)` puts on a
quilted vest, steel or moonstone plates, and `hurt(true)` tints the figure red. A figure stays inside the size it
always had (0.98 across the arms, 1.79 tall; a hit lands inside a box 0.84 wide and 1.85 tall). `isles.js` (`IS`) is
the world around the blocks: the blue sky with a square sun, square clouds and a sea of cloud below (instanced
cubes), far islands with mills, balloons, grass and flowers, the beds, and `furniture(gens)`, which merges each home
island's market stall (with a sheep behind the counter), forge pad and banner into one mesh. The sun's shadows
(Pretty only) are redrawn only when something moved or changed (`IS.relight`). On a tall, narrow phone screen the
first-person hand moves in and up so the held item shows above the hotbar instead of off the edge.

**Two looks:** Pretty has the sun's shadows, more clouds, plants and far islands; Fast (and every touch screen) has
no shadows and fewer of them (`HI` is false; it is chosen as the page opens, so after changing Graphics the shapes
follow on the next visit). A computer that `../autores.js` had to take down to 60% resolution or less gets the Fast
look from its next visit (`bunkfall:light`) until Graphics is chosen again in Settings. A full Duos match is about
90 draw calls and 75,000 triangles.

**Movement** (constants at the top of the second script, `physStep`): walk 4.6 blocks/s (`WALK`), sprint 6.1
(`SPRINT`: hold or tap R, or double-tap forward; pushing the touch stick all the way forward; it lasts until you
stop going forward, sneak, hit someone or run into a wall), sneak 1.6 (`SNEAK`: hold Shift, or the touch Sneak
toggle) with the eye lowered (`EYE_SNEAK`); while sneaking on the ground you can lean out over an edge but never
step off it (`supported`), which is what makes bridging safe. Jumps are about 1.3 blocks (`JUMP`, `GRAV`), with a
short grace after leaving a ledge (`COYOTE`) and a buffered press (`JUMP_BUF`); holding jump keeps jumping. Ground
acceleration is quick (`ACC_GROUND`); in the air you keep your momentum (a sprint jump adds `SPRINT_JUMP` and
carries it) and steer gently. Falling more than 3.5 blocks hurts on landing (`fallHurt`, credited to whoever hit you
last within 10 s), and dropping below `VOID_Y` is a knockout. Bots move at `BOT_SPEED` (a little faster when
chasing).

**Building:** Place puts the block on the face you're looking at within 4.5 blocks (`REACH`, `placeCell`), never
inside a player (`cellFree`); looking steeply down, a block that would only make a step in front of your feet gives
way to the bridging help (`assistCell`: under your feet, the cell your feet lean out over, ahead, then behind). Held
Place repeats every 0.065 s (`PLACE_CD`), and when there's nowhere to put the block yet it tries again almost at
once, so bridging keeps up with your feet. Break times are per block and per tool (`HARD`, `breakTime`): felt 0.75 s
by hand (shears ×5, a blade ×1.5), planks 2.2 s (axe tiers `AXE_MULT`), clay bricks 3.4 s and basalt 14 s (pick
tiers `PICK_MULT`), beds 1.4 s with anything; the tool must be in your hand.

**Combat** (click-speed style, constants at the top of the second script): every click swings at once, inside the
mouse or touch handler itself (`clickSwing`), so even 15–20 clicks a second all count (`ATK_CD` 0.02 s is only a
floor; clicks that land inside it queue in `clickQ` while someone is in reach) and holding Hit swings every 0.1 s
(`HOLD_CD`); after a sword hit or an arrow a player can't be hurt again for 0.42 s (`HURT_S`), so timing the next
click is what counts (the attacker's computer also remembers this in `iframeT`, so swings at someone still reeling
don't show hits). A hit halves the target's own speed and pops them up and back (`KB` 6.6, `KBY` 6.6: about 3.1
blocks back and 0.75 up); a hit while falling is a critical hit (×1.5, `CRIT`, with sparks); a sprinting hit knocks
1.45× as far (`KB_SPRINT`, about 5 blocks) and slows the attacker, and that bonus only comes back once you let go of
forward and press it again (a W-tap; pressing forward again within 0.45 s of letting go keeps the sprint) or after
`WTAP_S` (`wtapT`). Every swing is one arc (`SWING` 0.2 s, `swingAnim`; a new click restarts it only once the last
swing is past halfway, so fast clicking doesn't make the arm twitch): in first person the hand sweeps in toward the
crosshair as the item tips forward; other players' arms come up and chop across while the figure turns into the
blow. Breaking a block shows ten stages of pixel cracks spreading from the middle (`crack`, one canvas strip and a
texture offset), chips of the block's own tile colours fly off the face you dig (`debris`, colours from `BPIX`), and
a broken block bursts into little cubes that land on whatever is below them, for blocks other players break too. Hit
players flash red and lean back, and your own view tips away from a blow (`tiltT`, off with screen shake). Someone
knocked out is still thrown by the blow, falls over backwards (`dieT`, `DIE_S` 0.8 s, drawn by `drawEnt`) and goes
up in a puff (`poof`); waking up has one too (`wakeFx`). Arrows stay in the block they hit for 12 s or until it
breaks (`stuck`, 24 at most). Feet sound like the ground they're on and kick up chips when running (`stepFx`,
nothing while sneaking), so you can hear someone coming; a drop kicks up more (`landFx`). In first person a new item
dips and comes up (`fpUp`) and a bun is lifted to the mouth (`eatT`; it still heals at once). An enemy who is
sneaking has no name tag through walls. Switch camera (V) goes from your own eyes to behind to in front (`G.third`
0, 1, 2); squeezed against a wall it leaves your own figure out (`G.camNear`). The feather pillow does 1 damage
(`PILLOW_D`) but knocks 1.5× as far (`PILLOW_KB`). The bow: hold Place to draw (full in `BOW_FULL` 0.9 s, the bar
under the crosshair; you walk at 45 % meanwhile), let go to shoot; an arrow flies at 14–42 blocks/s by draw
(`ARROW_V`) under `ARROW_G`, does 1.5–6.5 (`ARROW_D`, a full draw counts as critical) and knocks a little; the
shooter's computer decides what it hit (`stepProjs`, in three small steps a frame) and plays a ding.

**Rules:** HP 20, regeneration after 4 s untouched; blades (Stick, Flint, Steel, Moon: `BLADE_D`), armour
(`ARMOR_R`), picks, axes and shears are kept when knocked out, blocks, tools and currency are dropped to whoever
knocked you out. Forges: copper every second (up to 48 waiting) and silver every 6 s (up to 10) on each team island,
moonstone every 30 s on the small islands and every 20 s on the hill; what waits on a forge is counted per player
from the match clock (`genTick`, `pendingFor`), so nothing is shared or sent. You see it as items lying on the forge
(`updDrops`, yours only): each new one pops up out of the forge, falls, bounces once and lies on the pad bobbing and
turning, up to `DROP_SHOW` of each kind (one instanced mesh per currency for all forges); walk onto the forge and
they fly into you, and one label over each forge gives the full counts. The items are `IS.coins` in `isles.js`:
copper and silver ingots built from little cubes (one face, one flat colour, so they read as pixel art) and the
moonstone as the HUD's 16 × 16 pixel gem made two voxels thick; the HUD and shop draw the same pictures (`CUR_PIX`,
`pixSvg`). Shop (`SHOP`): Felt ×16 (team-coloured), Planks, Clay bricks, Basalt, three tiers of blade, armour, pick
and axe, Shears, Ember (thrown; bursts, blasts people back and breaks felt and planks near it), Bridge seed (thrown;
lays up to 22 felt along its path), Honey bun (+8 HP), Bow + 8 arrows, Arrows ×8 and the Feather pillow (bow and
pillow are lost when knocked out; `owned` in `SHOP` stops buying a second), and three team upgrades (Faster forge,
Sharp blades +1, Healing glade). Respawn 5 s after a knockout while your bed stands; afterwards a knockout is final.
Alone, the match clock (`nowMs`) stands still while paused. The stall doesn't open over the pause screen (`openShop`). At 9:00 (`BELL_S`) the morning bell breaks every bed. Last team with anyone left wins; if more than one is still in
at sunrise, 12:00 (`SUN_S`, with a warning a minute before), the host ends the match with `sunriseWinner()`: most
sleepers not out, then knockouts + finals × 2 + beds × 3, and a draw if that's tied too (the round record gets
`why: 'sun'`). Bridging works the block-game way (sneak to the edge, look down at the side of the block you stand
on, place, step back) or, with a thumb, by looking down past your feet and holding Place (`assistCell`).

**Bots** (`botThink`, Easy/Normal/Hard in `BOTD`): gather at their forge, shop (`botShop`), cover their bed with
felt, then bridge to a neighbour's island by way of the moonstone island between (or to the opposite one by way of
the middle, `planPath`), building straight axis-aligned bridges, dig through to the bed along their line of sight
and break it, fight anyone near the way a player would (sprint in, jump for critical hits and swing on the way down,
time hits to when the target can be hurt again, W-tap after a sprint hit on Normal and Hard (`BOTD` `crit`, `wtap`),
switch to the pillow when there's a drop behind someone (Hard)), buy a bow on Normal and Hard and stop to shoot
anyone 6–27 blocks away they can see who is on a bridge or ledge, above or below them, or too far to chase
(`bowFoe`, aiming with lead, drop and a `baim` wobble in `botAim`, one arrow every `volley` s), and walk home over
their own trail (`ai.trail`); when the team they pick has no bed left they go into `hunt` and bridge to the nearest
enemy still in, wherever it is (`huntTarget`), and Duos guards join in once their own bed is gone; a bot chasing
someone across a gap it can't bridge gives up on them for 10 s (`ai.ign`) instead of standing there; a bot stranded
with no blocks drops into the clouds to wake up at home while its bed stands.

**Who bots fight, and when they don't** (`BB`, a pure block between `// [BOT CHOICES` and `// BOT CHOICES]`, checked by
`node e63334287a3deaa3/bunkfall/tests/bots-check.js`): Easy picks the nearest foe, exactly as before. Normal and Hard
(`botFoe`) prefer whoever they're already fighting, whoever is hitting them, anyone by their own bed and anyone low on
health (only within 14 blocks, where a player sees the health bar too), don't bridge out to someone across a gap who
isn't bothering them (`BB.leave`, `gapTo`; also once the bed they raided is gone), and finish breaking a bed when it will
be done before the foe arrives (`BB.finish`). None of this is sent or saved, so old and new pages can share a room.

**Online:** each player writes only `rooms/bf-<code>/players/<uid>` (`n`, `j` join time, `t` team, `x y z h p`,
`hp`, `a` alive, `o` out, `it` held item (an index into `ITEMS`; new items only go on the end), `bl`/`ar` tiers,
`sw` swing counter, `kl`/`fk`/`bd` scores, `sn` 1 sneaking + 2 drawing a bow (the last number of each bot in `bt` is
the same), `rid` match id, `ts`) about 15 times a second while it changes; others are drawn from a short history
(NetSmooth). The host is the live player who joined first (`Net.hostId`); it runs the bots and publishes them as
JSON in its own node's `bt` about 10 times a second, and if it leaves the next player takes them over. A page the
server has stopped answering, or that has just woken up, takes a new `j` and hands the bots back (`Net.check`), so the
one who took over stays the host; `bt` is only read from the host. A player who drops out or reloads and comes back in
the same match has their sleeper back on every screen, with what they carried (`bunkfall:here` in sessionStorage), and
one already out stays out. Whoever goes without `q` (written on leaving from the menu) may only be reloading, so their
team counts as still in for 10 seconds (`G.backT`). The page doesn't leave the room itself when it closes: `netrelay.js` says goodbye, and joins again if the
browser shows the page again (Back and Forward), which then counts as out of touch.
`rooms/bf-<code>/round` holds the lobby settings (`size`, `fill`, `diff`) and then the match (`id`, `st` start time,
`as` uid → team, `bots`, `act` teams in play), and finally `w` and the scores. Everything in a match lives under
`rooms/bf-<code>/m/<match id>/`: `blocks/<x_y_z>` (block type, 0 for broken), `beds/<team>` (`by`),
`up/<team>/<f|s|h>` and `ev/<push>` (hits `h`, with `cr` on a critical hit, knockouts `k`, thrown things and arrows
`p` (`kind` ember, seed or arrow; arrows add `c`, the draw), embers bursting `x`, the bell; each sender removes its
own after 6 s). Only the player hit (or the host, for a bot) applies damage and knockback to itself and reports its
own knockout, which credits the attacker; a hit counts only from the player it names, within reach, and not more than 3 s
after it was sent. The host clears `m` when it starts a new match. Late joiners watch until
the next match.

**Saved in this browser** (localStorage, all `bunkfall:`): `name`, `size`, `diff`, `gfx` (Pretty, or Fast with lower
resolution, fewer particles and simpler shapes; Fast is the default on touch screens), `light` (1 once the computer
proved slow), `sens`, `snd`, `shake`, `room`; changed keys are saved by `../keybinds.js` as `keybinds:bunkfall`
(Settings or Pause, Controls; hidden on touch screens). **stats.js:** `add('wins')`, `add('beds')`, `add('finals')`;
the Leaderboards show Matches won, Beds broken and Final knockouts.

**Touch** (only on touch screens): a stick bottom left (all the way forward sprints), drag anywhere else to look,
Hit (hold to fight or break), Place (hold to build or use the held item), Jump and a Sneak toggle bottom right, a
Shop button when you're at your stall; the hotbar sits between them sideways (wrapping upward, with the resources
moved up under Pause) and above them upright. Automated browsers get a test hook, `window.__bunk` (`startSolo`,
`run(sec)` to fast-forward the match with bots, `give`, `tp`, `look`, `hold`, `key(code, on)` and `tick(n)` to drive
the player a fixed step at a time). A thumb that lands up to 26 px beside the stick still counts.

**Controllers** (`PAD`, through [controls.js](../site/controls.md)): sticks move and look (all the way forward sprints, as on touch), RT hits and breaks, LT
places or uses the held item, A jumps, B turns sneaking on or off, X opens the stall, LB and RB change the item, Y the camera, View the scores
while held. B closes the stall. The stall hint names the key you really use, or the button.

**On phones nothing may cover the crosshair** (it is the middle of the screen). Upright, the health bar sits under
the items, just above the stick; `buildHotbar` gives the bar the class `many` over 7 items and `most` over 10, which
make the slots smaller, and on a screen under 640 px high the items stay in one row that slides sideways and keeps
the held one in view. News lines are on the left, beside the resource counters. Sideways, the news hides while a big
message is up (both need the same strip), and the start card is laid out in two columns by the order of its children,
so check those `nth-child` rules in the `max-height:500px` block after adding a row to `#sMenu`. How to play opens
with the touch controls on phones and leaves the keys out; computers see it as before.

**Looks:** `locker.js` draws the game's 67 looks (`shop/catalog/bunkfall.js`): 15 outfits, 12 beds, 12 swords, 10
bonks (what a knockout you score looks like), 10 dances and 8 islands. It is fetched by `../gameshop.js`
(`data-looks`) only for someone who may see it, and hooks in through `window.BedLooks` (`LK`, set up empty in
`pix.js`; everything asks it first and draws the plain thing if there is no answer: `dress`, `fist`, `sword`, `ko`,
`dance`, `end`, `tiles`, `grow`, `world`, `tick`); with nothing worn the game draws exactly what it drew before.

**What a look may not hide:** every outfit keeps the team's colour on hat, sleeves and cape and the team's icon on
the back, armour goes on over it, a blade keeps its guard, pommel and cutting edge in the metal of the real one (the
hotbar and the stall always show the real one), a bed stays inside the plain bed's 32 × 16 pixels with a blanket in
the team's colour, and an island only repaints grass, earth, rock, trunk and leaves of a home island and swaps its
flowers. Nothing in the rules knows about them.

**A team's bed and island** are those of the team-mate whose id sorts first among those wearing one, so every screen
picks the same. **Dances** play after the match is over, only when a winner wears one: 4.2 seconds on the winners'
own island (`stageAt` finds a clear spot), then the results; any key or tap skips to them.

**Online** the worn looks travel as one short checked string, `lk`, on the player's node (written on joining, in the
lobby and, when something is worn, with each update). `locker.js` paints on a picture sheet of its own (`LP()`, a
second `BBPix`), so the game's sheet never fills up; `isles.js`'s block sheet gets a taller copy the first time an
island is worn.

**Touch controls** need `touch-action:none` (`#touch *`): without it the browser takes a moving thumb as a scroll, sends
`pointercancel`, and the stick lets go after a fifth of a block.

What the host says about a round (teams, bots, scores) is checked first: `onRound` and `cleanScores`.

**Spanish:** the page's words are in `es.js` (loaded in the head after `lang.js`); text built in code goes through
`LT(en, vars)`. Player and sleeper names, the bed row and the respawn countdown carry `data-noi18n`. The knockout messages are
split by the name tags, so `es.js` holds each piece on its own (" knocked ", "into the clouds"), and a second one ending in
" ·" for a final knockout: a new message needs both. Team names are written out per team, because the parts a `{name}` pattern
catches aren't translated.
