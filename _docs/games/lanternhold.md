# Tower Defense

`e63334287a3deaa3/lanternhold/` · [All notes](../../README.md)

Tower Defense (formerly Lanternhold; Back Room), a co-op tower defense game for 1 to 4 players (three.js r128 with
`../autores.js`; the rules, HUD and online play are in `index.html`, the models in `pieces.js` and `island.js`, made
with the shape tools in `../chromaflage/shapes.js`; `../netsmooth.js` for teammates' pointers, Web Audio, Firebase
Realtime Database rooms under `rooms/lh-<code>`, same project and rules as Rumble Karts; invite links go through the
home page as `#lh-<code>`; no Quick match, rooms hold up to 4). The name, the Gloom, the towers, the maps, the art
and the sounds are all our own. The Gloom walks a road across an island (a 20 × 12 grid of 2 m tiles, `GW`/`GH`/`T`)
to the lantern; each one that gets there costs lives (`lv` in `EN`: 1, 2 for Shellbacks and Splitblobs, 15 for the
boss). Towers go on grass tiles only (not road, scenery or the lantern).

**Rules** are plain data and pure functions near the top of the script, the same in every browser, so a client can
work out wave previews and enemy health without asking: `MAPS` (Meadow Bend, one long road; Twin Fords, two roads
that meet; Whorl Garden, a spiral, whose flyers come from their own pink gate, `fly`, so they don't skip almost the
whole map), `DIFFS` (Easy, Normal, Hard: health factor, lives 30/20/12, starting gold 720/620/540, bounty factor and
seconds between waves), `EN` (Gloomling; Skitter, fast; Shellback, armour 7 taken off every hit, at least a quarter
always goes through; Duskmoth, flies straight at the lantern; Splitblob, splits into three Bloblets; Mender, heals
the Gloom near it 5% a second; Gloomwarden, the boss on every 10th wave, armoured, slow, and calls two Skitters
every 5 s), `TW` (Bolt Spire, quick single shots, two at once at level 3; Thumper, lobbed blasts that hurt groups,
ground only; Frost Bell, rings out to slow and chip everything near it, bosses half as much; Spark Coil,
lightning that jumps between enemies; Sky Lance, flyers only, splash on nearby flyers; Sun Lens, a long beam that
ignores armour), each with three levels (`lv`: range, damage, seconds between shots and the upgrade's cost) and a
target mode (First, Last, Strong, Close). Selling gives back 70% of what went into the tower (`SELL`).
`waveDef(w, map)` builds wave w from a seeded random pool (new kinds join at waves 2, 4, 5, 6 and 8, and the wave a
kind first appears always has a group of it), `hpScale` makes them tougher each wave and faster still after wave 30.
Survive 30 waves (`CAMPAIGN`) to win; then Keep going is endless mode. Gold: every kill's bounty and every wave's
bonus (25 + 5 a wave) is split evenly between the players (`income`), each player spends their own share, and the
team list has +50 to give gold to a teammate. Sending a wave before its countdown ends pays 2 gold per second left.
Speed 1×, 2× or 3× (`sp`, anyone can change it). Only whoever built a tower can sell it (anyone can once they've
left); anyone can upgrade or retarget it. `simStep(S, dt)` runs the game at a fixed 30 steps a second in solo,
behind the menu (a demo game, `attract`) and on the online host; `act(S, uid, a)` applies one action (`b` build, `u`
upgrade, `s` sell, `m` target mode, `w` send the wave, `f` speed, `g` give gold, `c` continue into endless) and
returns '' or what went wrong.

**Online:** each player writes only their own node `rooms/lh-<code>/players/<uid>`: `n` name, `c` colour, `x`/`z`
where their pointer is on the board (drawn on the others' screens as a ring and a name tag from a short history,
NetSmooth), `h` (always 0), `ts` (server time), `j` (when they joined), and `ac`, their last 10 actions as JSON,
each with a rising number `i` and the game number `g`. The host is whoever has the highest `he` with a published
state, else whoever joined first (`Net.elect`); it runs the game, takes each player's new actions (`takeActs`, at
most once each, by `i`, and only for the current game), and publishes the whole state as JSON in its own node's `rs`
about 5 times a second, or once a second between waves while nothing changes (`encodeRS`: phase, wave, lives, gold
per player, towers, enemies, Thumper shells in the air and the last shots, so clients can draw them). The relay takes
4 KB in one message, so `packRS` keeps `rs` under 3.4 KB: a big game puts every tower and the enemies nearest the
lantern there (`x: 1`, and tower owners as places in the list `ow`) and the rest in a second field, `rx`, which
belongs to the `rs` with the same `ts`. A page from before `rx` plays on without those last few enemies. Clients rebuild the game from it (`decodeRS`, which checks every
value) and move the Gloom on between snapshots from its speed, easing towards the host's numbers. If the host
leaves, the next player picks up the last snapshot and carries on (`he` goes up by one), with its own actions the old
host hadn't answered yet. A page that is itself cut off (no signal, or the phone locked) can tell: `Net.ok` is
the send time of its last write the server answered, and everyone else is judged as of then (`Net.asOf`), so it
doesn't take the others for gone, never makes itself the
host and comes back to the game the others are playing. A tab in the background
keeps the host's game running once a second. The host picks the map and difficulty in the room's lobby and presses
Start; anyone joining later gets a share of gold (the average, at most 250). Nodes are removed on leave and
onDisconnect.

**Saved in this browser** (localStorage, all `lanternhold:`): `name`, `color`, `map`, `diff`, `gfx` (Pretty, with
shadows, or Fast; Fast is the default on touch screens), `sound`, `room` (the last room code) and
`best:<map id>:<difficulty>`, the best wave held. **stats.js:** `max('wave', waves held)` and `add('bosses', n)`;
the Leaderboards show Most waves held and Gloomwardens beaten.

**Leaving the app on a phone (December 2026):** in solo play, going out of the app opens the pause menu, so a call never costs
a game. Online play never pauses.

**Touch:** `body.touch`, on touch screens: tap a tower button, tap a tile to see the tower there, tap it again to build; or drag
the tower from its button onto the board (`dragTower`): it shows 46 px above the fingertip and is built where the finger lifts,
and back over the buttons nothing is built. Drag to move the board, pinch to zoom, and the finger that stays after a pinch goes on
moving it. The HUD's buttons don't wait for the browser's click, which only comes for the first finger on the glass: `hudF` keeps
every finger, a tower, the speed and the aim count at once (`NOWB`), the rest when the finger lifts on the button. A mouse that
moves or clicks turns the touch layout off again (a laptop with a touch screen), a finger on the board turns it on. The camera fits
the board into the space the HUD leaves (`fitCam`, `measureHud`), and on an upright phone the wave box becomes a row under the top
bar and the dock gets compact.

**Controls.** Controllers go through [controls.js](../site/controls.md) (`PAD`, read at the top of every frame; `padStep`,
`padPress`). The left stick glides a pointer over the board and rests it on a tile when let go, the D-pad steps one tile and
repeats; both go along the screen, whichever way the board is turned (`G.yaw`). It is `G.hover`, the same as the mouse, so
teammates see it too. A builds, picks a tower, or on open grass takes the tower you had last; B lets go; LB and RB choose the
tower, X upgrades, Y changes the aim, View sells, RT sends the wave, LT is the speed, the right stick zooms. The pause menu gets a
Give 50 gold button for each teammate (`#pGive`, only with a controller). Keys: 1 to 6 and F and U go by what is printed on the
key, or by its place where the browser gives no such character; with Ctrl, Cmd or Alt held the game does nothing. The team list
(`renderTeam`) only makes its rows again when somebody comes, goes or changes name, because a +50 button that is replaced between
the press and the release never gets its click. Test: `node _tests/controls.mjs lanternhold`.

**Sideways phones (December 2026):** the note about the tower you picked (`#hint`) sits on the water at the left, not over the
tiles you are told to tap. Under 700 px wide the wave box is a narrow column at the right, and `measureHud()` leaves it out of the
fit there, so the island is about twice as big. Wider ones have it in the gap between the gold and the speed button, counted from the
notch, so it never lies on the gold.

**Drawing** (looks only: nothing in the rules, saves or messages reads a shape): `pieces.js` (`LanternPieces`, `K`
in the page) makes the six towers at three levels each, the eight Gloom, and the bolts, lances and cannonballs; its
header has the art brief. A tower is two meshes, what stands still and the head that aims, cached by kind, level,
owner's colour and banner. Each kind of Gloom is one instanced mesh, and its legs, wings and wobble are worked out
in the shader from `ph`, how far along its walk each one is. Glow, roughness and metal are written on the shapes
(`fx`), so one material (`K.mat.solid`) does everything solid. `island.js` (`LanternIsland`, `L` in the page) builds
the island for a map from `W.grid`: the board picture with every cobble drawn, kerbs, sunken ponds, cliffs, the sea,
trees, street lanterns, the Gloom's gates (the moths' own gate on Whorl Garden is pink) and the lantern. Grass and
flowers grow only along the edges of tiles, so they never poke through a tower. The pictures on the tower buttons,
the wave box and the tower panel are taken from the models once each (`picture`). Fast graphics (`K.low`) has its
own plainer models, a cheaper light and no shadows, and changing the setting makes everything again. Health bars,
beams and rings are instanced meshes (their colour buffers are made at full size in `whiteColors`, because three
r128's `setColorAt` sizes the buffer from the mesh's current count); particles and the soft glows round towers and
shots (`shine`) are one Points draw. Automated browsers get a test hook, `window.__lh`. It has Spanish: its words,
tower names and descriptions are in `lanternhold/es.js` (lang.js), with a Language switch on the menu and the pause
screen; map names and the Gloom's names stay English, and nothing translated is sent to the room.

**Speed (computers).** When the page opens, the island is made behind the menu in small steps (`startWorld`: the
generator `L.building` in `island.js`, then `warming`, one shader at a time), which the main loop runs a slice a frame
(`makeStep`). Until it stands, only plain sea colour is drawn and nothing moves (no `tick`); Play solo pressed
meanwhile shows "Building the island…" and starts the game when it is done. A room joined, a map change or a Graphics
change during a game finishes or remakes it at once with the same generator (`needWorld`, `buildWorld`), so there is one
builder. Keep its random numbers in one order, and never `yield` inside a `collect()`. The island is used again for the
game on the same map, so anything a game changes on it has to be put back in `needWorld`. A paused solo game draws
nothing until `fitCam` wipes the picture (`holdStill`, with `AutoRes.hold`); `tick` still runs, and `G.paused` in it is
the one thing that stops the Gloom. Online never pauses. The sea is drawn after
everything solid. Off localhost three.js doesn't check each shader for errors. `__lh.G.simT` counts simulated seconds,
for the speed check; `__lh.settle()` finishes the island at once.

**Wardrobe (hidden: captains only for now).** `LH_PUBLIC = false` and `wardOn()` (captains.js's
`may(false, 'wardrobe', 'lh-wardrobe')`; `?wardrobe=1` for tests on localhost or in an automated browser) decide
whether the menu shows a Wardrobe button under the colour swatches; for everyone else `lanternhold/wardrobe.js` is
never fetched and the game is exactly as before, unless a teammate wears something, in which case it is fetched to
draw them. It has 30 items in four slots, numbered as in `../cosmetics.js` (`lh-…`): 12 tower banners (a small flag
on a pole at the back-left of every tower that player builds, seen by the whole team: sports pennants, a gear, a
pirate flag with an eye-patched skull, a ship's wheel, pinstripes, a crown; baked into the tower's base mesh through
`towerMesh`'s `ban` argument, so a tower is still the same draw calls and its shape, owner band and level gems are
untouched), 9 lanterns (the lantern's stand and cage on the captain's own screen only: `lanternGeo()` is the usual
one, and `world.core.body`'s geometry is swapped; the flame, halo and light stay where they are and the same size),
5 flame colours (the flame's and halo's colour on the captain's own screen only; the point light is not recoloured,
the low-lives flicker and the red flash are kept) and 4 build bursts (in place of the usual puff in `fxBuild` when
that player builds or upgrades, seen by everyone, from the same particle pool). Saved in this browser as
`lanternhold:wardrobe` (`'banner.lantern.flame.burst'`); online, a player's own node carries `cz: 'banner.burst'`
(written with `Net.upd`) only while one of those is worn. Older pages ignore `cz`, `rs` and the actions are
unchanged, and a page draws the usual look for numbers it doesn't know. The test hook `window.__lh` adds `WD` (with
`wear(slot, n)`), `wardOn`, `wdLoad`, `wearOf`, `towerViews`, `towerMesh`, `wx`, `wz` and `world`. Its words and
item names are in `lanternhold/es.js`.

**Phones:** the tower buttons have no room for names, so tapping one puts the tower's name and what it does above the how-to
line (`startPlacing()`), before you pay for it.

**Loudness on a phone (December 2026):** the master gain is .95 on a touch screen and .32 on a computer. At .32 the game was about 9 dB
quieter on a phone speaker than the other games, and it has a sound switch but no volume slider.

**Reduced motion (December 2026):** when the device asks for less movement (`prefers-reduced-motion`), the map doesn't shake and the slow sway behind the menu stops (`CALM` in `index.html`; drawing only, read once when the page opens). Everyone else sees the game exactly as before.
