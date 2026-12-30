# Blockstorm

`e63334287a3deaa3/blockstorm/` · [All notes](../../README.md)

Blockstorm (Back Room), a blocky first-person shooter by GitHub user **dessyc9** (the original is at
dessyc9.github.io/blockstorm), ported here with their permission. The fight is on the roofs of five sky towers above
an endless city in rain and lightning, joined by eight glass maze bridges; a shove (F) can push someone off the
edge. Free-for-all (most kills when the clock runs out) or capture the flag (Blue vs Red, two flags each, first to 3
captures). Everyone starts a match with the same Common guns and kills unlock the next rarity (`TIER_KILLS`: Rare at
5, Epic 10, Legendary 20, Mythic 30); a storm core on the middle tower gives a full shield and +30% damage for 15 s.
The Shop (all free, new guns every day from a seeded generator) and Loadouts are the original game's and are saved
in this browser only (`blockstorm_profile`); they don't change the guns used in matches. `mendProfile` checks the save as it is read: a part that
can't be read goes back to how a new player has it and the rest stays (one bad part used to leave the menu empty).

**What changed in the port:** the original's online play went through public MQTT relays (HiveMQ and EMQX, with
mqtt.js from jsdelivr), a lobby hub and an "online now" list on those relays, and an owner account (a
password-derived signing key, a crown, a kick button and top-tier guns for the owner). All of that is gone: online
play uses the site's Firebase rooms, names come from the game's own name box (`blockstorm:name`, filled by party.js;
it starts from `ol:name` or `party:name` if there is none), and the Back Room's Online, Party and Playing now panels
do what the hub did. three.js is the original's r160 ES module, now from cdnjs (`three.module.min.js`): a small
module puts it on `window.THREE` as a plain object, then `../autores.js` (deferred, so it runs after that module and
before the game's module) wraps `THREE.WebGLRenderer` as in the other 3D games; moving the game to r128 would have
meant retuning all its lighting and colours.

**Online:** rooms under `rooms/bs-<code>` in the Firebase Realtime Database (same project and rules as the other
games), up to 12 people (`MAX_PLAYERS`), invite links `#bs-<code>`. `netInit()` runs one at a time: the menu loads
Firebase by itself to count the public lobbies, and a Join pressed meanwhile used to load it a second time, which
removed the sign-in part ("firebase.auth is not a function"). Quick match uses the public lobbies `bs-pub-1`
to `4` (free-for-all) and `bs-ctf-pub-1` and `2` (capture the flag), which start by themselves with 9 medium bots,
run 5 minutes and start the next match 12 s after one ends; any other code is a private room where the host picks
the mode and bots (none, medium, hard, extreme) in the lobby and presses Start. A party launch (party.js's room `p` +
6 characters, `isPartyRoom`/`partyRoom`) is players only: the host keeps `bl` at 0 (also when it takes over a room
an older page made), `wantedBots` gives 0 there, and the lobby shows the bots list locked on No bots with "No bots
in party games"; a party of one plays the match alone. The shared rules only let a browser write its own node and
expect `n, c, x, z, h, ts`, so everything is in `players/<uid>`: `n` name, `c` shirt colour, `x y z h p` position,
yaw and pitch, `w` gun slot, `sc` shots fired, `lf` life number, `a` alive, `m` match, `lk` look seed, `j` join
time, `v` format (1), and `ev/e0`…`ev/e31`, a ring of events with a number `i` that only goes up (`h` a hit you
landed, added up per target per update, `sv` a shove, `pj` a launcher shot; from the host `kl` a kill, `hu` you were
hurt, `hm` your hit killed, `kn` knockback, `bo` storm core, `ct`/`nt` feed lines). The host is the live player with
the smallest `j` (a tab that was frozen for 5 s, or that the server has stopped answering for about as long, takes a
new `j` and so goes to the back of the line, and picks nobody until 1.5 s after it is answered again); its browser runs the match exactly as
the original's host did (bots, damage, kills, clock, flags, storm core, gun tiers) and also writes `rs` (the match:
`id`, `st` lobby / play / end, `md` mode, `bl` bot level, `nb` bots, `t0` start and `len` length rather than an end
time, `et` when it ended), `ch` (one row per fighter: id, alive, health, shield, kills, deaths, spawn shield, best
streak, team, tier, storm core, life, and where it last spawned, which is how a client is placed), `bm` (bots' names
and looks), `bt` (bots' positions and shot counts), `cf` (flags and score) and `k` (storm core ready). Players send
their own position about 12 times a second and the host its bots at the same rate; every fighter is drawn from those
time-stamped updates with `netsmooth.js`, and others' shots are drawn from the `sc` counts. Each browser is trusted
for its own position; the host takes a reported hit only for what the gun it names can do, from where it can reach and
as often as it fires (`hitWorth`), and not one sent more than 3 s ago. If the host leaves, the next in line takes over the match
from the last state it heard, and its bots become that browser's to run; people who join mid-match take a bot's
place. Someone who drops out or reloads and comes back in the same match gets their score, team and, if they were
still up, their health back (the host keeps them in `NET.left`). The page doesn't leave the room itself when it closes: `netrelay.js` says goodbye, and joins again if the
browser shows the page again (Back and Forward), which then counts as out of touch.

**Leaderboards:** play time through `stats.js`, and `kills`, `kdkills`, `deaths`, `mkills` (most in a match) and
`wins` (online only, with at least one other real player in the match); the boards are in `leaderboard.js`.

**Controllers** go through [controls.js](../site/controls.md): sticks move and look, RT fires, LT aims while held, A jumps, X reloads, Y swaps, B
shoves, View shows the scores. The controller never catches the mouse (`G.noLock` is true while it is in use), and the look speed follows the
game's own sensitivity setting.

**Touch:** on touch screens a move stick (a thumb that lands up to 26 px beside it counts; one still on it when a match ends does nothing until it moves on a stick that is showing), drag to look, Fire, Jump, Aim, Reload, Swap, Shove, pause and scoreboard
buttons, and the gun slots at the top are tap targets; the health, gun and clock readouts move to the top so nothing
sits under a thumb upright or sideways. The keyboard and mouse controls are the original's. A webdriver-only test
hook is `window.__bs`.

**Bots:** `updateBot` keeps one mind per bot, `ai.mind`: `fight` (target in sight), `look` (goes where it last saw or felt
someone, then looks round), `hide` (hurt or caught reloading, breaks line of sight for a few seconds), `core` (goes for a
ready storm core), `flag` (the capture-the-flag job) and `roam`. A bot being hit turns on the attacker (`botAlert`) but
only learns roughly where an unseen one is. `foe`, `flee` and `core` and their numbers per level (`BB.T`, indexed Medium,
Hard, Extreme) are a pure block between `// [BOT CHOICES` and `// BOT CHOICES]`, checked by
`node e63334287a3deaa3/blockstorm/tests/bots-check.js`; `DIFF` (aim, reaction, turn speed) is separate. Each bot also has
a little nerve and preferred range of its own. Bots avoid backing off a roof and shove more often when it would send
someone off it. `followPath` walks the last step from the nearest path node to the point itself (`direct`), which is what
lets a bot touch a flag. All of this runs only in solo play and on the online host; nothing new is sent or saved.
The path map (`buildNav`) only links two
roof nodes if `segClear` finds no wall between them; keep that, or bots stick on the flag forts and capture the flag
stalls. An attacker fights and roams for a while
after each start (`BB.T.RAID`, seconds, shorter on harder levels) before it goes for a flag, so games aren't one long
flag run; `raidTime` sets it at a spawn, when it stops carrying, and when a new online host takes the bots over. Which
flag job to do is looked at every 1.2 seconds on its own clock (`ai.jobT`), and a bot carrying a flag keeps heading home
while it fights. A bot whose way to a target is over a roof edge takes the path round for a while (`ai.detourT`), or
steps along the edge if there is none, rather than standing there. Defenders standing on their flag post is meant. `__bs` also exposes `BB` and `DIFF`.

**Leaving the app on a phone (December 2026):** in solo play, going out of the app opens the pause menu, so a call never costs
a game. Online play never pauses.

**The look** (rebuilt December 2026 with `../modelkit.js`; looks only: `buildWorld()` still makes every collider,
spawn point and bot path, in the same order from the same seed, so they are exactly where they were): `fighters.js`
(`BSFighters`) builds the fighters and the guns, `skyline.js` (`BSSkyline`) everything you stand on, hide behind or
see in the distance. Colours go straight to the screen (`MK.linear = false`). A fighter is six meshes (body, head,
two arms, two legs that bend at the knee) made from the same look seed as before and as big as the old one (its
outline from the front is within 1%, so nobody is harder or easier to hit). `model.distant(true)` swaps in a plainer
copy past about 15 m, counting a scope's zoom; `model.rest()` puts the hands by the sides for pictures;
`model.redo(look, wear)` rebuilds one for the Locker. A gun keeps its old length and muzzle point. The arena's light
is painted once into a small top-down picture of all five roofs (`glowLine`, `glowSpot`; the shaders read it with
`litAt()`), so every neon tube lights the walls, the floor, the fighters and the gun in your hand without a real
light; a second picture holds shade, puddles and where the rain lands. The wet floor is see-through with an
upside-down copy of the roof under it (`mirrored`), which is how the reflections work; `SKY.tick()` runs every frame
for rain rings, lightning and which copies show. `HI` is the full look. Touch screens, the Fast graphics setting,
and any computer that had to drop to 60% resolution or less on its last visit (`blockstorm_light`, cleared by
choosing Graphics in Settings) get simpler materials. To add a piece to a roof, call its `SKY` function from
`buildWorld()` right next to its `colAdd`, never one without the other.

**Locker** (`locker.js`, November 2026, captains only for now): `BS_PUBLIC` near the top of the game script is the
one switch that opens it to everyone; until then `kitOn()` asks `../captains.js`
(`may(false,'locker','blockstorm-locker')`, test switch `?locker=1`), and `locker.js` (with `../cosmetics.js` for a
captain) is only fetched for a captain or when another player in the room arrives wearing something, so for everyone
else the page loads and plays exactly as before (`captains.js` in the head is the only new script). A Locker button
next to New look opens 16 outfits, 7 hats and 7 gun skins (ids `bs-…` in `../cosmetics.js`), free to wear, saved as
`blockstorm_kit` and sent in the player's node as `ck`, three base-36 characters (outfit, hat, gun skin; each the
item's number, 0 for none); pages from before it ignore `ck`, an unknown number is the fighter's own look, and bots
never wear anything. An outfit is a list of colours, sleeves, gloves, belt, boots and small added pieces (`extra`)
that the fighter's own builder reads, so no mesh is added and they keep their own hair and face; every outfit's
shirt is as light and bright as the plain fighters' (no dark suits in the dark city). A hat is a function that
returns its pieces and takes the place of the fighter's own cap, band or headphones (`hat.hair` says how much hair
shows under it). A gun skin changes only the body, grip and trim of the same gun (`makeGunModel(def, skin)`,
`KIT.gunPal`), so the rarity stripe and glow, the muzzle and the sights stay as they were; it shows on the player's
own gun and on the gun others see. Hits never depend on what is drawn.  **Spanish** (lang.js): its words are in
`blockstorm/es.js` (the menus are rebuilt as HTML and translated by lang.js as they appear); the flag and Storm Core
lines the host sends to the room stay English on the wire and each page shows them in its own language, and gun,
set and bot names stay as they are. The four default loadout names (Starter, Loadout 2 to 4) are shown in Spanish by `loLabel()`, while the saved name stays in English and a name the player typed is never translated.

**Phones (December 2026):** the sniper's black scope is drawn over the HUD, so while it's up `updateCrosshair()` puts
`scoped` on `#hud` and the touch buttons, health bars and gun slots go on top of it (touch only). Under 480 px tall the
start screen drops its headline so Quick match is on the first screen, and the result hides the podium and keeps its
buttons stuck to the bottom of the panel. `setNetMsg()` scrolls its message into view on touch. Ligatures are off for the
whole page, because Pixelify Sans joins fl and fi into something like an A.

**Speed (December 2026):** made for a slow phone (`.claude/scripts/phone-speed/`). What holds it up, and what must not break:

- *Loading.* The arena is built a few milliseconds at a time: `building()`, `buildWorld()`, `buildCity()`, `buildNav()`
  and `SKY.finish()` are generators, every `yield` lets the page draw and answer a tap, and `raise()` runs them. On a
  touch screen the menu comes first (`#menu.wait`, with `load.webp` behind it) and the arena is built behind it; Play,
  Quick match and joining a room wait for it with `arenaUp()`, which brings the loading screen back. Anything new that
  needs the arena has to do the same (`ARENA.up`). On a computer the loading screen stays until everything is ready. The
  random numbers in `buildWorld()` must still be drawn in the same order, or everyone's map changes. Scripts added while
  the page runs get marked `defer` (the observer above `loadScript()`), so a blocked Firebase or Google sign-in script
  doesn't make the loading screen say the game didn't arrive. While a match waits (`ARENA.first`), nothing is drawn
  behind the loading screen and only the pictures of the starting guns are made.
- *Shade and light.* The shade picture is worked out dot by dot (`shade()` in `skyline.js`). It was hundreds of blurred
  canvas shadows, four to five seconds on a slow phone.
- *Shaders* are made ready while the arena is built, and everything is drawn once before it counts as standing
  (`drawOnce()`: a few things at a time on a picture of 4 dots, asking `fenceSync` whether the graphics chip is done
  instead of waiting for it). The unseen stand-ins from `FIG.warm()` stay in both scenes, because three.js drops a shader when the last thing using it
  goes. A fighter's legs have a material of their own (`matL`): sharing one between things that bend and things that
  don't makes three.js work out the shader again for every mesh of every frame.
- *Fighters and gun pictures.* `buildNext()` spends a quarter of each frame's time on the other fighters' bodies, nearest
  first, a part at a time (`model.step()`), then on the guns not in the player's hand. Until its body is whole a fighter
  is in the match and only its picture is missing, so one who shoots, or whose spawn protection is over, is finished at
  once: nobody may be hurt by a fighter they can't see. `thumbSrc(def)` gives an `<img data-gun>` an empty picture that fills in
  when its turn comes; during a match only the guns in `#slots` get theirs, and `soonRun()` makes the first tiers'
  pictures and shapes while the menu is up.
- *Every frame.* `frame()` counts up to 0.12 s and plays it in parts of 0.05 s at most, so a slow phone runs at the same
  speed as any other. Rain falls in the vertex shader (`RAIN`, `buildRain()`). Gun shots and steps are mixed once into a
  few takes and replayed (`play()`, `TAKES`). The HUD writes to the page only when something changed (`setText`,
  `setStyle`, `setHTML`). The arena never moves, so `scene.matrixAutoUpdate` is off and `skyline.js` stops working out
  where its parts are; something new that moves there needs its own group in the scene.
- *Paused and hidden.* A paused solo match draws once and then nothing: set `LOOP.still = false` when something changes
  that picture. A hidden page runs a 33 ms timer only while it is in an online match, because everyone in the room plays
  the match the host's browser runs. Call `hiddenClock()` after every change of `NET.mode`, or a hidden host stops the
  match for everyone.

**The scoreboard button on a touch screen (December 2026)** is a small bar chart drawn as SVG. It said TAB, a key a phone doesn't have.
