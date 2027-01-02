# Smash Dudes

`e63334287a3deaa3/kerfuffle/` · [All notes](../../README.md)

Smash Dudes (Back Room; it was called Kerfuffle, and the folder, storage keys, room prefix and stats keep that name
so saved settings, keys and Leaderboard numbers carry over), an original platform fighter for 1 to 4 (the genre of
Super Smash Bros: nobody has a health bar, every hit adds to a damage percent, and the higher it is the further the
next hit launches you, until you leave the screen; the fighters, moves, stages, names and art are all our own). One
self-contained `index.html` (Canvas 2D and Web Audio, no libraries, no image files: everything is drawn in code;
fonts Anton and Kanit), `es.js` for its Spanish (lang.js; fighter, move and stage names stay in English),
`preview.jpg`.

**Where things are in the script:** `FEEL` (the numbers that decide how the controls feel: run acceleration,
turning, stopping, air control, jump squat, short hop, coyote frames, how long a pressed button is remembered,
hitstun, parry window, smash charge), stages (`STAGES`: solid blocks `sol`, thin platforms `pl` you can jump up
through and drop down through, the out-of-bounds box `bl`, start places `sp`, sky colours `sky` and rim light
`key2`; a platform with `{ax, per}` slides sideways and `{ay, per}` rises and falls by the match clock, `gm` is the
stage's gravity, `hz:'geyser'` the lava geysers), the shared moves (`BASE`), the eight fighters (`CHARS`), the move
and thrown-thing registries (`MOVES`, `PROJ`, `PROJ_LIST`, so a move or projectile is sent online as a number), then
the simulation (`readInput`, `stepFighter`, `moveStep`, the grab code, `physics`, `tryHits`, `dealHit`, `applyHit`,
`knockOut`, `stepProjs`, `stepHazard`), drawing (backdrops, stage, fighters, effects, HUD), sound, controls,
computer players (`botThink`), the match flow and the online code (`Net`). The game runs at a fixed 60 steps a
second whatever the screen's refresh rate, so move timings (written in frames) are the same for everyone.

**Rules.** A move's hit is `{f: [first, last frame], x, y, r, d damage, a angle, b base launch, g growth}`, plus
optional `out` (away from the attacker), `back`, `re` (hits again every so many frames), `fix` (same launch at any
damage), `grp`, `fz` (freezes the victim for that many frames, then they fly) and `latch` (a rush that stops on the
first person it catches and keeps them in front for the rest of the combo). The launch speed is
`(b + g × 0.29 × the victim's damage after the hit) ÷ (0.5 + 0.5 × their weight)`, hitstun is
`min(58, 6 + 1.2 × launch)` frames, and a fighter is out when they cross `bl` (the top only while still reeling from
a hit). Attack: a three-hit jab (each press during a jab counts, so fast tapping gets all three), a tilt for each
direction, a dash attack when you attack while running, and five air attacks. Smash has its own button (or a flick
of a gamepad's right stick): on the ground it charges while held, for up to a second, up to 1.4× damage, and in the
air it does the air attack that way. Special has four moves by direction: neutral is every fighter's long-range
attack, up is their way back to the stage and leaves them helpless until they land. Shield (hold) shrinks while up
and when hit, and breaking it leaves you dizzy; shielding in the first five frames before a hit lands is a parry
(the attacker freezes). Shield with left or right rolls, with down dodges on the spot, and in the air dodges once
per jump. Grab has its own button (Attack and Shield together, or Attack while shielding, still grab too; in the air
Grab attacks). It reaches a short way in front after 5 frames and goes straight through a shield, but an attack
beats it during that reach, and a miss leaves you open for the rest of its 28 frames (a grab out of a run slides
further and misses for 8 frames longer). Holding someone: Attack or Grab hits them (a pummel), and a direction
throws them: forward (pulled in and shoved), back (swung over your head), up (lifted and launched straight up, for
finishing at high damage) or down (slammed into the floor, low knockback, for following up); after a second and a
half you throw forward anyway. The one held breaks free when their hold time (`grabT`: 70 frames plus 0.6 × their
damage) runs out, sooner by mashing (5 frames a press), and the holder is left open for a moment; a small dial by
the held fighter's head shows the time left. Where the one held is drawn during each throw is `heldPlace`, the catch
and throw effects `grabFx` and `throwFx`. The Super bar under your damage fills as you deal damage (and a little as
you take it); once full, the Super button (or Attack and Special within three frames) does your fighter's Super,
which can cut into the first few frames of another move. A finishing blow in a local match plays in slow motion with
the camera closing in (`cine`). Falling past the corner of a solid block grabs it: from there, up or Jump hops up,
toward the stage climbs, away or down lets go. Lives are 1, 2, 3 or 5, a match lasts four minutes at most (then most
lives, then least damage, wins), and after losing a life you come back on a small platform at the top, safe for a
moment. A safety net (`unstick`) pushes anyone who ends up inside a solid block back out (Blink used to be able to
leave you stuck in the stage).

**Fighters** (each `CHARS` entry: weight `w`, speeds, jumps, size `s`, colours, the element of their effects `fx`,
the moves `sp` as data, `dash`, `sup`, and the six names shown in the menu `sn`): Blaze (fire, all-rounder:
Fireball, Flame Rush, Rising Flame, Eruption, Flying Kick, Super Inferno), Granite (stone, heavy, armoured specials:
Boulder, Haymaker, Stone Rise, Meteor Drop, Shoulder Charge, Super Earthshaker, a quake that hits everyone on the
ground), Zephyr (wind, light, three jumps: Gale Blade, Dart, Updraft, Cyclone, Tornado Kick, Super Tempest), Fang
(shadow, fast: Shadow Star, Pounce, Rising Fang, Shadow Counter that answers a hit from behind, Claw Slide, Super
Phantom Rush), Lumen (light, ranged: Star Orb, Sun Lance, Blink, Rune Trap, Staff Thrust, Super Supernova), Sprocket
(tech, long reach: Gear Toss, Drill Dash, Rotor, Piston Stomp, Wrench Swing, Super Rocket Barrage of homing
rockets), Volt (lightning: Ion Lance, Static Rush, Arc Zip, a Tesla Slither Snake turret that zaps whoever comes
near, Volt Knee, Super Thunderstorm) and Rime (ice: Ice Shards, Glacier Slide, Ice Pillar, Frost Nova that freezes,
Skate Kick, Super Blizzard that freezes everyone near). The internal keys (`pepper`, `brick`, `wisp`, `fang`,
`lumen`, `sprocket`, `volt`, `rime`) are the old ones, so saved picks still point at the same slot. A fighter is a
jointed figure (`pose`, two-bone IK in `ik`, `LOOK` for each fighter's colours, clothes, weapon and head,
`drawFighterBody`, `drawHead`): the hand or foot of the limb a move names (`limb`) reaches to where the move's first
hit is, so a new move only needs its data. Each fighter's clothes and gear are drawn on top of the limbs by
`armDet`, `legDet`, `shoulderDet`, `torsoDetail` and `backExtras` (cuffs, wraps, pads, belts, packs, capes), faces
by `face` and `eyeD`, shoes by `foot`. The finest parts (eye whites, ears, noses, thumbs, laces, wrap lines,
stitching) are drawn only while `QUAL.detail` is on (quality levels 0 and 1, read through `FD`), and the little
floating effects (embers, light motes, frost breath, wind, shadow smoke) only then too, so slow machines that step
quality down draw about what they did before. `shd` remembers the colours `shade` makes, since the fighters ask for
the same ones every frame.

**Stages:** Sky Citadel (three platforms), Neon Harbor (two), Magma Forge (one platform on chains; lava geysers
erupt from the match clock, the first at 8 seconds and then every 12, after a 1.6-second warning glow, so everyone
online sees them together), Frost Peaks (two cliffs with a rope bridge you can drop through), Jungle Ruins (a
platform that rises and falls) and Orbital Station (low gravity, two platforms that circle). Backdrops are layers
drawn once into their own canvases and slid with the camera (`strip`, `drawStrip`).

**Modes.** Against 1 to 3 computer players (Easy, Normal, Hard: reaction time, how often they attack, guard, smash,
use their Super and get back to the stage are in `DIFFS`), two players on one keyboard with 0 to 2 computer players
(hidden on touch screens), and online. The menu shows a fight between four Hard computer players behind it.

**How the computers choose (December 2026).** The sums are in the `[BOT CHOICES` block (`SM`, with the odds for
each level in `SM.T`), and `botThink` uses them, most urgent first: get back to the stage, get out of danger (shots,
geysers, runes, a charged Smash, a Super), use an opening (a missed grab or big swing, a broken shield), finish
someone the next hit would send out, follow up a hit, go out after someone at the edge (Hard; Normal now and then).
Badly hurt ones shoot and shield more. They skip anyone still protected after a knockout, and at most two go for the
same person. They act only on what has been on screen for their level's reaction time, and each chance is rolled once
per event (`botWatch` counts events each step, `botOnce` rolls), never every step. Easy uses only the two target rules, so it plays as before.
Plans end by themselves and are forgotten on a knockout. Nothing about them is sent online or saved. A scripted
player's wins, before and after: 1v1 Easy 93% and 93%, Normal 34% and 26%, Hard 15% and 9%. Check with
`node e63334287a3deaa3/kerfuffle/tests/bots-check.js`.

**Leaving the app on a phone (December 2026):** in solo play, going out of the app opens the pause menu, so a call never costs
a game. Online play never pauses.

**Online** (Firebase Realtime Database, same project as Rumble Karts, rooms `rooms/kf-<code>`, public rooms
`kf-pub-1…4` for Quick match, invite links `#kf-<code>` through the home page; four people to a room; the page
already asks for `NetRelay` if it is loaded, but it does not load the relay files and `kf` is not in
`netrelay-config.js`).Each browser runs its own fighter and writes it to its own node `players/<uid>` about 14 times
a second (after the first time, only the fields that changed): `n` name, `c` the fighter's colour, `x`, `z` and `h` (always 0; with `n`, `c` and `ts` these are the six
fields the shared rooms rules require, and without them every write is refused, so nobody can get into a room), `ch`
fighter, `j` when it joined, `ts`, and during a match `fm` (the match id) and `f`, one short array per fighter it
runs (`pack`: id, position, speed, facing, state, move number and frame, damage, lives, shield, flags (bit 64:
frozen), charge, knockouts, falls, when it went out, a hit counter, damage dealt, Super bar). Other players'
fighters are shown with `../netsmooth.js` from a short history of those updates, and their move's frame is carried
forward from the update's time so attacks animate smoothly.

**Hits:** the attacker's browser spots a hit against where it sees the other fighter and sends an event (`events`,
removed after 5 s, or by the server if the page goes first, `NetKeep.brief`: `h` a hit with its damage, angle and launch numbers and `fz`, `pm` for a pummel, `pr` if it came
from a thrown thing; `g` a grab; `pr` a parry, which freezes the attacker; `p` a thrown thing, by its number in
`PROJ_LIST` with its speed; `x` a thrown thing gone; `ko` a knockout with who gets the credit in `k`, since `by` on
every event is the sender); the victim's own browser applies it (`applyHit`, `applyGrab`), so a shield, parry or
dodge on the victim's screen always counts, and the values are clamped on arrival. An event counts only for a fighter
its sender runs. Events left by a page that closed are removed by the next one to join. A grab waits up to 36 frames for
the one caught to show up as `held` before letting go (the round trip through the database and the smoothing delay),
and someone held is drawn in the holder's hands on every screen (`heldPlace` in `sampleRemote`) rather than a moment
behind them; nothing about grabs changed what is sent, so players on an older copy of the page can still grab and be
grabbed.

**Host:** the player who has been in the room longest. Their node also carries `hs`, the room's state: `ph`
(`lobby`, `play` or `end`), `mid` match id, `st` stage, `sk` lives, `cpu` and `df` (computer players and their
level), `t0` when the match starts on the server clock (so the countdown, moving platforms and geysers agree
everywhere), `tl` time limit, `ro` the line-up (`[id, fighter, name, owner]`; computer players are run by the host
and sent in the host's `f`), and at the end `win`. The host starts the match from the room screen (in a public room
it starts by itself 10 seconds after the room opens, with one computer player if you are alone), decides when it is
over (one fighter left, or time up; a fighter whose owner has left counts as out, 12 s after they were last heard from
(`Net.near`), and is back in if they come back), shows results for 9 seconds and
returns everyone to the room. If the host leaves, the next longest-standing player takes over with the same `hs`.
A page runs the room only while it is in touch with the database (`Net.inTouch`: something it sent was answered in the
last 4 s), and a host who comes back carries on from the state the others are in, not its own (`lost`, `heard`). **Leave**
writes `bye: 1` just before the entry goes, so nobody waits for that player. Your own lives, damage and score in the match
are kept in `sessionStorage` (`kerfuffle:mine`), so a reload comes back to the same fight. The others' lives and damage
come from their last message (`recallOthers`), so nobody is shown with full lives until they next send. A page the browser puts aside
(`pagehide`) leaves its room; shown again (`pageshow`), it reloads and joins the same room by itself (`kerfuffle:back`,
`goBack`).
Someone who joins during a match watches it and is in the next one. In a party room (`p` + 6 characters, from
party.js) with two or more people, no computer players are added. In a hidden tab the game keeps stepping from a
timer, so a host's computer players and your own fighter don't freeze for everyone else.

**Saved in this browser:** `kerfuffle:name` (plain text, the key party.js puts back after a party launch),
`kerfuffle:prefs` (fighter `ch` and player 2's `ch2`, 0 to 7, players `np`, `cpu`, `diff`, `stocks`, `stage` with -1
for random, last `room`), `kerfuffle:stats` (`games`, `wins`, `kos`, `mkos`), `kerfuffle:muted`, and
`keybinds:kerfuffle`.

**Leaderboards** (stats.js, `data-game="kerfuffle"`): `wins` (only online matches with at least one other person in
them), `kos` (knockouts, every mode) and `mkos` (most knockouts in one match). **Controls.** keybinds.js with two
sets of keys: A D W S, Space jump, J attack, I smash, K special, L shield, U grab, O super (also F, R, G, H, E, T),
and for player 2 the arrow keys with , . / ; [ and ' (or Numpad 1 to 6); with one player on the device both sets
work. A key tapped for less than a frame still counts (`latch`). Gamepads use the standard layout (A jump, X attack,
Y or the right stick smash, B special, shoulders shield, left trigger grab, right trigger Super, Start pause); with
two local players the first two gamepads are players 1 and 2. They go through [controls.js](../site/controls.md) (`PAD`): `padInto` reads each
player's own from `PAD.seat`, `padLatch` is what `latch` is for keys, `howHint` names keys or buttons, the shared script does the menus, and
pulling a controller out opens the pause menu (either one with two players; online the fight carries on behind it). On touch screens `#touch` has a stick that appears
under the left thumb and seven buttons (Grab on its own above Shield; Super, Shield, Special in the middle row;
Smash, Jump, Attack below; Super glows when the bar is full); sideways they sit over the bottom corners and the
camera keeps the fight between them (`PADL` and `PADR` in `resize` are what the stick and the Super and Smash
buttons take, safe areas included; `camUpdate` fits the fight into what's left and `CX` moves the middle of the
picture there, so if a button moves inwards change those numbers with it), and upright they get their own strip under the fight (`body.portrait`) and the
camera frames tighter so fighters aren't tiny. On touch the damage panels move to the top of the screen so they
never share space with the buttons, and the camera leaves room for the panels either way. On touch the How to play list leaves out the
keyboard keys (`body.touch .keys`), since each line starts with the name on its button. The pause and sound
buttons carry `data-no-ad-refresh`. `AD_SLOT` is empty (one banner on the menu once it is filled in).

**Speed.** `QUAL` steps quality down by itself when drawing takes more than about 11 ms a frame or frames come
slower than about 50 a second for two seconds: pixel ratio, particle count, background detail, and the backdrop is
drawn at half size and stretched (it's all soft gradients, so it barely shows, and it was most of the cost on slow
machines); phones start one step down.

**Looks** (`kerfuffle/locker.js`, the shared Locker, fetched only for someone who may see it): 68 fighter outfits,
weapon skins, winner's emotes, knockout effects, podiums and avatars, drawn with `look2d.js` through the `LKS` hooks
in `index.html` (all null for everyone else; `LOOK` there is the fighters' own clothes). Looks only: an outfit is
worn by whichever fighter you pick, so it takes their widths, head size, weapon and claws (`FIT[n].look(C)`) and
changes only colours and the drawing of the arms, legs, shoulder, body, back and head, and the damage panel keeps
that fighter's own face so everyone can still tell who you're playing; a weapon skin is exactly as long as the
staff, wrench or blade it stands in for (`REACH`), and a fighter who holds nothing carries it on their back and
never swings it; a knockout effect belongs to whoever gets the credit, always has the plain blast's core in the
colour of the one who went out, and lasts the same 50 steps; an avatar is a small badge by the name on the damage
panel, in the room's list and in the results; a podium and an emote are a picture of the winner on the results card
(`#winPic`, beside the table on a phone held sideways), drawn only when the winner wears one. The first player wears
yours (never Player 2, the computers or the fight behind the menu); online each player's node carries `lk` (the
short code `kit.wire()` makes, 24 characters at most, left out when nothing is worn), so everyone who has the
Locker's file sees everyone's. An emote moves a fighter by a pose of its own (`f.pz`), which nothing in a match
sets. `window.SmashLooks` lends the game's drawing to the Locker (`on(ctx, fn)` draws on another canvas for a
moment). `window.KERFUFFLE` (also `window.SMASHDUDES`) exposes the state for tests, including `sim(cfg, frames)`,
which plays a match between computer players as fast as it can and returns who was knocked out at what damage
(useful when changing a move's numbers), and `tin`, the touch input, which tests can set.

**The notch:** the menu's `.inner` keeps at least the phone's own left margin (`safe-area-inset-left`), as the touch buttons do.

**Fight! is always in sight (January 2027):** its row (`.go`) is a direct child of the menu's `.inner` and `position:sticky`, so it waits at the
bottom of the screen until you have scrolled to its own place under the match settings. Inside a `.group` it would not stick.
