# Escapade

`e63334287a3deaa3/escapade/` · [All notes](../../README.md)

Escapade (Back Room), a 3D escape-room obby (Three.js, Firebase Realtime Database rooms under `rooms/er-…`, same
project and rules as Rumble Karts; Quick match uses `rooms/er-pub-1` to `er-pub-4`; invite links go through the home
page as `#er-<code>`; rooms hold up to 12).

**The look is blocky on purpose:** box people and plain, hard-edged blocks. Owner decision, December 2026: smooth
escapers and furniture were tried and taken out again, so don't refine the models. **Worlds:** six worlds of eight
levels (48), each level a themed set of rooms with one way out, harder world by world. World 1, Breakout (Detention,
Lab Rats, Hot Kitchen, Toy Box, Down the Drain, The Vault, Orbit Station, The Warden), is built into `index.html`,
unchanged. World 2, Lost and Found (Overdue (a library), Clockwork (a clock tower), Cold Feet (an ice cave), Lost
Temple, Mirror Manor (a haunted house), Stage Fright (a theatre), Gale Point (a lighthouse in a storm) and After
Hours (a museum, the world's finale)), is `escapade/worlds/w2.js`; its first five were levels 9–13 before worlds
came, with the same ids. World 3, Deep Down (Cave-In (an old mine), Deep End (a flooded cave), Off the Rails (an
underground railway), High Water (a pump station), Fish Tank (an aquarium), Crystal Clear (a crystal cavern), Hull
Breach (a sunken ship) and Hot Core (a volcano, the world's finale)), is `escapade/worlds/w3.js`; it added water you
swim in (jump strokes up; an Air bar while your head is under), minecarts on rails (`rail`), water and lava that
rise (`rise`, started by a flag or a trigger zone) and dark rooms you need the lantern for (`B.dark`, item `lamp`).
World 4, Full Power (Assembly Line (a toy factory), Sorting Day (a recycling plant), Spin Cycle (a power station),
Growing Pains (a greenhouse), Hot Swap (a data centre), Night Shift (an observatory), Spare Parts (a robot lab) and
Meltdown (a power plant, the finale)), is `escapade/worlds/w4.js`; it added belts and fans a lever turns round
(`rev`), pressure plates you stand on (`B.hold`), presses and piston walls that crush (`B.crusher`, `B.press`) and
red, green and yellow keycards with their doors (`B.cardDoor`). World 5, Sky High (Hot Air (a balloon festival), Big
Top (a flying circus), Thunderclap (a skyscraper in a storm), Sky Deck (a revolving restaurant), Zeppelin (an
airship), Cloud Keep (a castle in the clouds), Orbiter (a satellite) and Eye of the Storm (a weather station in a
hurricane, the finale)), is `escapade/worlds/w5.js`; it added updrafts (`B.lift`), cannons you fire yourself from
(`B.cannon`, a `{w5: 'cannon'}` button), lightning on a timer with rods that power gates (`B.bolt`), groups of parts
that turn a step at a press (`B.turning`, `B.turnBtn`, `B.align`) and the `clouds` scenery. World 6, The Last Door
(One Way Home (a labyrinth with one-way flaps), Sun and Sand (a pyramid), Siege Works (a fortress), Dragon's Wake (a
dragon's keep), Borrowed Time (a vault of clocks), Upside Dream (a dream), Long Climb (a climb over a molten sea)
and The Last Door (the Keeper, a three-phase boss, and the end of the game)), is `escapade/worlds/w6.js`; it added
one-way flaps (`oneway: [nx, nz]`, `B.oneway`), rings of fire you jump (shape `ring`, move `pulse`, `B.ring`) and
the shadow (`B.shadow` zones: a chaser that walks your own path a few seconds behind you); escaping its last level
shows "You beat Escapade!". Each of Worlds 3–6 keeps its shared code in its own marked blocks in `index.html`
(`// ---- World <n> core additions ----` inside the CORE, `// ---- World <n> drawing additions ----` outside it)
with one-line hooks ending `// W<n> hook`; each does nothing unless a level uses it, and `worlds/README.md` section
13 lists every helper. Worlds 3–6 are `needs: 3` (`CORE_VER` 3). Each world after the first is its own file,
`worlds/w<n>.js`, loaded only when it's needed (picked in the menus, the level an online room is playing, or the
next world when you reach a world's last level), so the page stays small; a world file only describes levels
(`Escapade.world({n, needs, levels})`), and every shared helper, puzzle part and the bot live in `index.html`.

**`escapade/worlds/README.md` is the guide for building a world**: the API, every helper and puzzle with its
parameters, seeds, checkpoints, stars, the bot route, the tests a level must pass, a performance budget, a
difficulty guide and the mechanics already used. The `WORLDS` list in `index.html` (one line per world: name,
colour, blurb and its eight level ids) is what the menus show before a file loads and what progress counts by.
`CORE_VER` goes up when the page gains something world files can use; a file says which one it needs, and a page too
old for it (or one that can't load it) shows an "Update needed, reload" notice instead of breaking. Everything that
isn't drawing lives between the `// ==CORE==` and `// ==/CORE==` markers: movement (`PHYS`, `simStep`, Spire's
numbers: jump 3.37, 3.67 with the ledge pop, run 7.5, fixed 120 Hz step, so the frame rate never changes the
physics), parts (upright boxes and cylinders, filed in a 6 × 6 xz grid for collision; moving by `line`, `spin` or
`orbit`; timed, crumbling, lethal, bouncy, conveyors, ladders, low-gravity zones; and for levels 9–13: `ice`
(slippery: you speed up and stop slowly, `PHYS.ICE_ACC`/`ICE_DEC`), the move types `swing` (a pendulum: platforms
and blades that stay level, hanging `len` below a pivot) and `roll` (one way at a steady speed, then round again:
the temple's boulder), ladders (trusses) that move and carry you while you hang on (stick off = hang, stick into it =
climb), `tp` portals (`[x, y, z, yaw]`: where they send you; put the arrival point a little above the floor), zones
`cold` (you freeze after `PHYS.COLD` seconds in it, shown as a Warmth bar) and `warm` (a fire thaws you), and
`slide` crates (one shove and they slide until something stops them); and for World 2's last three: zones `wind`
(`wind: [vx, vz]`, blows you along on the ground and in the air, in gusts when `timed`; white streaks show it,
fainter just before a gust; the bot leans into it), the lever button `{toggle}` (flips a flag on and off, for
scenery that swaps with `onIf`/`offIf`) and `B.all(flags, set)` (a flag that comes on once all of its flags are: the
museum's vault), plus level options `sea` (a molten sea to the horizon instead of the lawn) and `msgs`/`unlock` (a
level's own feed messages and Unlocked! banners)), the puzzle parts and `logicStep`/`useBtn`/`tryCode`, the level
library (`LEVELS`, each with a `par` target time and a `build` that also writes the checking bot's route) and the
bot; it has no DOM or Three.js in it, so a Node test can run it on its own.

**Puzzles are flags** in the level's state `W.st.f`: a part with `door: 'flag'` is solid until the flag is on (a
number means "on until that time": timed gates); `onIf`/`offIf` make a part exist only while a flag is on/off (the
space bridge, the Warden's arms); `lock: 'item'` opens a door when you come near carrying the item; `item` parts are
pickups (`key`, `card`, `fuse`, `gem`); `btn` parts are used with E / the USE button: `{set}` (a button),
`{timed, dur}` (a valve), `{seq, sym}` (recipe buttons, pressed in the order `W.seqs[g].order`), `{pad}` (a keypad;
the code is `W.codes[k]`, four digits from the level's seed), `{need, then}` (a fuse box), `{dial, key, n}` (turns
one hand of the clock: `W.dials[g]` holds the target time, from the seed; all of a group's dials on target sets its
flag), `{mirror}` (turns a mirror a quarter; `beamTrace` follows the moonbeam in `W.beams[g]` across the floor, and
the beam reaching its target sets the flag); `plate` parts latch a pushed crate (`push`, kept inside `lim`, pushed
along one axis at a time) and set their flag; `step` parts (`{seq, sym}`, the temple's stones) count when you land
on them, in the order `W.seqs[g].order` (the mural shows it). The library's code is `W.codes.lib`, its digits shown
on four coloured books in the order `W.books.lib`; the manor's right mirror is the colour `W.rose` (from the seed,
like every other clue). Walls are 10 tall (22 in the low-gravity bay) so nothing standable gets you over them. Each
level keeps the puzzle in its own copy for every player: there are no shared doors, so nobody can open or block
anything for anyone else.

**Stars**, saved in this browser under `escapade:prof`
(`{best: {levelId: seconds}, st: {levelId: bits}, esc, deaths}`; bits 1 escaped, 2 beat `par`, 4 found the gem; the
gem counts once found in any escaped run), by level id as always, so saves from before worlds came load as they were
(8 escaped shows World 1 done and World 2 open; 13 shows World 2's first five done). The menus: Play carries on from
the first level you haven't escaped; Worlds shows a card per world (name, stars of 24, how many escaped, locked or
coming soon), then that world's eight levels. A level opens when you escape the one before it in its world; a world
opens when you escape the last level of the one before it (or any of its own levels, say online). The menu counts
escapes of 48 and stars of 144. Death (touching anything red and glowing, or falling) respawns you at your last
checkpoint after 0.6 s; what you found and opened stays, crates not on their plate go home, crumbled tiles come back
and timed gates shut (`softReset`). On your own the clock stops while paused or while the keypad is open.

**Speed on a computer (December 2026):** the menu comes first; the level behind it is built one frame later
(`firstWorld`), then its shaders are asked for a few at a time (`warmStep`), and only then drawn. Play or a room pressed
early doesn't wait (`needWorld` covers a room joined before the level stands). Soft shadows read the shadow picture four
times a dot instead of sixteen (the same blend; WebGL 2). The ground and scenery are drawn after the level, then the sky
last (`BEHIND`, sky `renderOrder` 1), so hidden dots aren't worked out: a new solid thing must not have `renderOrder`
above the sky's. Snow, space and sea scenery are made the first time a level needs them. A paused solo game is drawn
twice and then left (`stillN`; set it to 0 after anything that must show while paused), with `AutoRes` held meanwhile.
Shader error checks are on only on localhost, and the music has no timer on a hidden page.

**Leaving the app on a phone (December 2026):** in solo play, going out of the app opens the pause menu, so a call never costs
a game. Online play never pauses.

**Online**: each player writes only their own node `rooms/er-<code>/players/<uid>`: `n, c, x, z, h, ts` as the
shared rules require, plus `y`, `a` (animation), `j` (join time), `rr` (the round you're playing), `f` (your finish,
`round:ms:server time`) and, from the room's leader only, `lr`/`ll`/`lt` (round number, level, start time). The
leader is the live player who joined first (`Net.leader`); everyone else follows the leader's round, loading that
level with a seed made from the round (so codes and recipes match for everyone) and running moving parts from `lt`,
so all players see the same moving platforms. Late arrivals' own clocks start when they arrive. When everyone in the
room is out (6 s later), or two minutes after the first escape, the leader starts the next level; the leader can
also pick a level from the pause menu. If the leader leaves, the next one carries on with the same round. A page that is itself cut off (no signal, or the phone locked) can tell: `Net.ok` is
the send time of its last write the server answered, and everyone else is judged as of then (`Net.asOf`), so it
doesn't take the others for gone, and if it was away longer than the others wait it comes back as the newest one
in the room (a new `j`), so the leader they have now stays the leader. Other
players are drawn with `../netsmooth.js` and only while they're in your round. Every value read from another node is
checked (`onNode`). Each node also has `v`, its page's `CORE_VER`. The leader can pick any level in the worlds and
levels it has opened itself (pause menu, Pick the room's level); everyone else loads that level's world file when
they see the round (the round starts 4.5 s later, and a late loader's clock starts when it arrives), and a page that
doesn't know the level shows the update notice. Pages from before worlds came (no `v`) only know levels 1–8 and
simply don't follow a later level: the room list says they need to reload and the leader's feed names them. Keys are
rebindable through `keybinds.js` (`keybinds:escapade`, actions `forward`, `back`, `left`, `right`, `jump`, `use`,
`shiftLock`, `view`, `zoomIn`, `zoomOut`, `reset`). Controllers (`PAD`, through [controls.js](../site/controls.md)): sticks run and look, A or RT
jumps, X uses, Y first or third person, View back to the checkpoint, a click on the right stick is Shift lock, LB and RB zoom; on a keypad
the stick moves over the keys, and the use prompt names the button. Touch: stick, JUMP, USE (green when something can be used), drag
to look, pinch to zoom; shown only on touch screens. Other saved settings: `escapade:` `name`, `color`, `room`,
`sens`, `invY`, `vol`, `mus`, `gfx`, `view`, `zoom`, `slock`. Leaderboards hooks: `BackRoomStats.add('escapes', 1)`,
`max('cleared', n)` (levels escaped, up to 48), `max('stars', n)` (up to 144), `min('total', seconds)` (World 1's
best total: the sum of its eight best times once they all have one, as before worlds came, so totals already on the
board still compare; the menu calls it "World 1 total") and `min('total-w<n>', seconds)` for each later world
(`total-w2` … `total-w6` are in `stats.js`'s `LOWER`; the board has a row for each world). Ads follow the `AD_SLOT`
pattern (empty). A test hook (`window.__er`, with `advance`, `frames`, `autopilot`, `depth`, `ensureWorld`) exists
only when `navigator.webdriver` is set.

**When changing a level**, keep the route in its `build` working and re-run the bot on it at several start times,
and check that every puzzle door is still needed: with one door kept shut and all the others open, running, jumping
and running jumps from everywhere reachable must not reach the exit (the checks used for this branch ran exactly
that on all eight levels; levels 9–13 were checked the same way, with the search keeping the whole player state so
rides on moving ladders count, and with each portal taken away in turn: the manor's right mirror and its last mirror
are needed; World 2's last three too, with levers as part of the search: the theatre can't be crossed with its
levers left either way, and its stage door, the lighthouse's beacon and the museum's vault and exit doors are all
needed). Worlds 3–6 were checked the same way: the bot from the spawn and from every checkpoint at several seeds and
start times, the search with each gate shut in turn (extended to swim, ride carts, carry keys and turn the turning
rooms), random runners for clipping, draw calls, phones and an online room; the merged page still plays Worlds 1 and
2 exactly as before (same parts, codes and bot runs). The checking bot has route steps for the new things: `ladder`
(a plan saying wait, grab, hang or climb), `dial`, `tp`, `kick` (a sliding crate) and `steps` (stepping stones, by
way of a hub platform).

**Spanish:** it loads `../lang.js` and its own words for the page and all six worlds in `escapade/es.js` (a new
level's signs and messages need their Spanish added there, or they show in English); level and world names and the
EXIT sign stay English. Every canvas made by `cvs()` passes its text through `TX()` while the language is Spanish,
so the world files need no changes, and compass dials show N E S O. The puzzles are codes, colours, clocks and
pictures, not English words, so none is English-only. EN | ES switch next to Controls.

**Wardrobe (captains only for now):** `escapade/wardrobe.js`, fetched together with `../outfits.js` (the blocky
outfits shared with Spire and Turbo Trail) only when `wardrobeOn()` is true (`WARDROBE_PUBLIC = false` is the one
line that opens it to everyone; until then a captain through `../captains.js`, or `?wardrobe=1` on localhost or in
an automated browser) or when an escaper in the room wears a kit (then only those two files, to draw them), adds a
Wardrobe button under your name and colour on the menu: the same 33 outfits as Spire, made in the escaper's own
colour, and 4 celebrations (what bursts out when you escape a level, or another escaper in your round does, instead
of the usual confetti). They are Escapade's `outfit` and `cheer` items in `cosmetics.js` (game `escapade`, prefix
`ec`; in no pack, free for captains to wear). Saved as `escapade:wardrobe` (`{o, c}`, item numbers, 0 for none);
online it is one optional field in the player's own node, `wk` (`"o.c"`), sent only while something is worn; older
pages ignore it (`onNode` checks it like every other field), and a page that doesn't know a number draws the plain
escaper and the usual confetti. An outfit is five vertex-coloured meshes on the escaper's own pivots (fewer draw
calls than the plain escaper's eleven), so the hit box, speed and jump are unchanged, and what the page attaches to
the escaper (the lantern's glow) is left as it is. Everyone else's page only adds `captains.js`, as every hidden
wardrobe does.

**Colour dots on a phone (December 2026):** the ten dots share one row at any width (a grid), and a tap up to 12 px above or
below a dot counts.
