# Hunger Trials

`e63334287a3deaa3/hemlock/` · [All notes](../../README.md)

Hunger Trials (formerly Hemlock; **preview, admin page only**: `window.HL_PREVIEW` at the top of its `index.html`
sends anyone without the `hemlock:preview` flag, which the admin page's "Hunger Trials (preview)" button sets, back to
the Back Room before the game loads; localhost always opens it. While it is a preview it has no Back Room card, phone
row, typed address or What's new entry). An original last-one-standing survival game for up to 12 players: contenders
start with nothing in a large forest, loot weapons (fists, knife, sword, axe, spear, bow), forage (some foods are
poisonous, different ones each match; the logbook lists which), climb trees, hide in thick bushes, swim, sleep through
day and night, and survive each other and the forest's eight dangers (lightning storm, steam vents, wildfire, crows, a
hound pack, a gale that brings trees down, a stampede, a flash flood) until one is left, with four supply crates of
good gear coming down in each match to fight over (the first in the first minute, about fifty metres from a person and
well clear of everybody, since after the scramble at the stones people met nobody for a minute or more: `early` in
`js/arena.js`; the first to land has the backpack); there is no blood, hits throw pale streaks and dust; once out, a
"Still standing" list lets you pick who to watch, and the end screen gives your own numbers and the whole match in the
order people went out. Bots come Easy, Normal or Hard (under the solo button and in the lobby; `HK.BOT_SKILL` in
`js/core.js`, and below Normal's lowest skill `AI.gentle` in `js/ai.js` also makes them swing less often and start
fewer fights with people; `HK.LEVELS` sets, for each level, how hard a bot's blow lands on a person, how long before
the same bot can hit them again, how long everyone leaves them alone at the start unless they strike first, how far
off bots pick fights with each other early on, and on Normal and Hard how long they keep out of a person's way unless they come
within a few steps (`fair`), all decided by the page that runs the bots), fight with their stamina in mind, and see
what is in front of them but hear what isn't (a sprint some way off, a crouched step only at their back); everyone's
footsteps are heard where they fall. Your look on the menu shows you on a start stone and lets you pick hair, hair
colour, skin, beard and clothes, and everyone you play with sees you that way. Melee has separate hit and block,
blades really meet, and every weapon has its own swings, guards and footwork.

**Built** on three.js r187 (`/lib/three/r187/`, then `../autores.js` and `../netsmooth.js`) as plain scripts in
`js/` under one namespace `HK`; contenders and animals are skinned bodies modelled in code (`js/body.js`,
`js/fauna.js`) and animated procedurally (`js/rig.js`; the animals' gaits in `js/fauna.js`); gameplay never reads
drawn meshes.

**The look** is all made in code when the page loads, no pictures or models fetched: `js/flora.js` draws one leaf
picture and builds the tree crowns, pine boughs, bushes, grass and ferns from sprays cut out of it (a spray fades
out when it comes between you and the camera: `W.watch`), `js/stones.js` the boulders, the stone ring, the Old Arch
and the Spire, `js/fur.js` the animals' smooth skin and their coat (thin shells drawn only within 15 m,
`HK.Fur.coatDist`), `js/items.js` the weapons, packs and food (each also has a plainer version, name plus `~`, drawn
beyond `HK.Items.nearDist`). On Fast (`G.applyQuality` in `js/main.js`) trees and bushes have fewer, bigger sprays,
grass is thinner, rocks and logs have fewer corners and coats have no shells. On every setting the nearest trees are
drawn first (`nearFirst` in `js/world.js`), so what they hide costs nothing: keep that order, it is much of what
makes the leafy forest affordable without a real graphics card. Trees, rocks, bushes, hit shapes and where
everything stands come from `js/world.js` and `Rig.ANIMALS` as before: change how something looks without touching
those, or players in one room would see different forests. Animals are kept about as bright as they first were by
day and night, so nobody loses sight of a wolfIn English and Spanish: the Back Room's `lang.js` loads in its
`<head>`, then the game's words in `js/es.js`; the EN | ES switch is on its menu and pause screen (as are the
settings), and text the game builds goes through `HK.t()`. The display name is written once, in `index.html`'s
`<title>`; everything else in the game reads it from there.

**Storage:** online matches use the site's Firebase Realtime Database under `rooms/hk-<code>` (two-letter prefix
`hk`); it keeps no saved progress or ratings, only its settings in this browser (`localStorage` `hemlock:settings`,
now including how good the bots are and your look) and, for the Locker, `hemlock:locker`. Each player's room node
also carries `lk`, their look as a short line of numbers; if the database ever turned that field down, joining
retries without it. The state line `st` ends with the match's id, and a match starts by clearing the last one's `np`
(bots and animals), so nothing left over from the match before counts in the next. `js/net.js` checks everything
that comes in: only the match's host starts a match, sends bots or settles pickups, and hits are held to what the
weapon can do and to people within reach. Someone silent for 11 seconds is out of the match; a page that comes back
after that goes to the lobby for the next one, and one merely out of sight keeps going from its timer. Pages from
before these checks can share a room with newer ones. Names go through `/namefilter.js`. The words on the touch
buttons are set smaller when they would not fit their circle (`fitTouch` in `js/ui.js`), and the words across the
middle (countdown, banners) wait out of sight behind the pause screen and touch no button at the start;
`node e63334287a3deaa3/hemlock/tests/phone-check.js` checks these. The same file also checks that `#hud` stays above
`#touch` (or taps on the belt never land), that the Map, Pack and Log never open over each other on a phone, that a
new player's first tips cover nothing, that the logbook can be read to its end with the wheel and arrow keys on a
computer (the mouse is locked, so its buttons can't be clicked), and that forward held from climbing a tree doesn't
walk you off the top.

**Leaving the page (24 December 2026).** A solo match pauses when the page is hidden (a call, another app) and when the
phone takes the graphics away; every finger is dropped with it (`UI.dropTouch`), as iPhones never say they lifted, and he
used to walk on by himself. Online it goes on without you, as before. The graphics given back, the picture carries on
(`webglcontextrestored`, `G.applyQuality`); not back after six seconds of looking at the page, `#glost` offers a Reload.
`phone-check.js away`. The sound comes back from an iPhone's `interrupted` as well as from `suspended`.

**A phone upright with little height** (the browser's bars up; the smallest is 320 by 460): the arrows stand beside the
belt, not in its column, under 545 px the belt is two by two and the other buttons three in a row, and the big words fit
between Duck and Jump. The map's words are drawn as much bigger as the map is shown smaller, never under about 10 px,
and a landmark's name that would lie across another is left out. The Pack button's own tap no longer picks up whatever
slot opens under the finger. `phone-check.js short`.

**Music** (`S.score` in `js/sfx.js`, notes made in code, its own slider: `music` in the settings): calm with rests,
tightening over the last half minute before the fog moves and while it does, a short tune for a win, none on the
menu (`phone-check.js music` measures it).

**The winner at night:** `HK.Sky.winner` moves the one light round to their face while the camera circles them
(`phone-check.js night`); don't add a second light, every material would pay for it. The camera's boom goes through
the tall stones (colliders with `see`: the middle stone, the broken pillars, the Spire), and `W.seeThrough` fades the
one it is behind to a few dots in the leaves' and stones' shader; otherwise the lens was pressed against your head and
your character vanished when your back was to one (`phone-check.js stone`). The Eat key takes what is always safe
first, and wild food only on a second press, since it may be deadly (`eatKey`, `phone-check.js food`). A swing at a
boar, wolf or hound right in front goes down to it (`main.js`; swords and axes used to pass over a boar pressed
against you), and animals' bites do 0.7 as much in a solo match on Easy (`phone-check.js boar`). A boar left alone
charges twice and goes away; a blow brings it back (`phone-check.js early`).

**Food and sleep have a use before you are hungry or tired** (matches usually end first): safe wild food mends 12
health (`WILD_HEAL`; the logbook says which is safe), sleep mends 1 a second (`SLEEP_HEAL`; less after three
quarters of a minute unseen) unless your stomach is empty, and an empty stomach wears you down to 15 and never kills
by itself (`STARVE_FLOOR`); `phone-check.js survive`.

**Personal goals (`js/goals.js`):** eight things that ask for a different match each (win without a bow, stay out of
the starting ring, live from dusk to dawn...), listed on the menu with how far you are. Each gives a title to wear
beside your own name on the menu and the end screen; titles are earned only and never sold. Online the others see it
in the room's list and on the end screen: only the goal's id is sent, as a fourteenth value at the end of `lk`, and
one that is not in `HK.TITLES` is ignored (`phone-check.js titles`). Kept in `localStorage` `hemlock:goals`;
`phone-check.js goals`; the two "top five" goals also want 300 m walked and three things found or used in the match
(`G.over`), so sitting it out earns nothing; titles already earned stay.

**Measuring how hard it is:** `node e63334287a3deaa3/hemlock/tests/play-measure.js duel|stand|match|sleep|idle
[levels] [how many]` plays whole solo matches with a clumsy stand-in for a person, through the real controls and
much faster than real time (`GAME=<folder>` measures another copy of the site, for before and after; `HZ=30` plays
at 30 steps a second). Change the numbers in `HK.LEVELS` with it, not by feel.

**When the host leaves,** the next page takes the bots over (`becomeHost` in `js/net.js`). It only hears that a bot
climbs, not which tree, so `upTree` works that out: a bot on the branches stays there, one on the trunk or between the
two climbs down, and one still on the ground thinks again. Before December 2026 the match froze if a bot was climbing.
`node e63334287a3deaa3/hemlock/tests/handover-check.js [pair] [part]` plays a handover with two pages and a stand-in
database (`GAME`, `GAME2`: the old and new copies of the site; the file's top lists the parts).

**Sitting it out isn't the best plan:** bots look up into the trees now and then and go up after whoever sleeps
there, sleep heals less the longer nobody has come within sight of you (`aloneT`), a place reached without doing
anything is never your best (`M.tookPart`), and once three or fewer are left the fog hurries (`M.hurry` in
`js/match.js`: the host picks the moment, online as `hu` in the match state, and only when every page in the match
has sent the `1` after the match's id in `st` that says it knows how; pages from before it are never shown a
different fog). Second and third place have their own title on the end screen, and your place stays beside the
winner's name. What is said about a danger (the title, the line at the top, the compass) all comes from
`HK.Arena.where`, and the compass's "no fog" mark goes round fires and floods (`HK.Arena.wayRound`);
`phone-check.js fair` and `warn`.

**Crows over whoever stays put:** whoever has not moved ten metres for a minute (Easy 80 seconds, Hard 45; asleep it
counts half) has crows over them, which call the nearest bots that can come, and is told twenty seconds before
(`crows` in `js/match.js`, `call` in `HK.LEVELS`; `phone-check.js crows` and `called`); moving from place to place
keeps hiding fair, and any fight starts the count again. Online only the host counts, for everybody, since it alone
knows what the bots are at: every page tells of blows (`C.fought`), the host warns a guest with the event `cw`, and
it only sends bots to a guest whose page has said it can show that warning (the second `1` after the match's id in
`st`; `phone-check.js stay`). Where the fog will be next nobody is sent, so nobody is warned either.

**A page that stands still** (a slow laptop, a lid shut) must not leave a match with two hosts. `js/net.js` goes by
its own doings, not only by the database's answers, which can queue up and make the line look fine: nothing sent for
11 seconds, and the page takes itself to the lobby (`awake`), since the others give it up at 12, and won't start a
match called while it was away (`backAt`); its own timers late by 3, and it gives everybody else six more seconds
before calling them gone. A silence that begins before the start has 18 seconds more, on every page, because getting
the match ready is the longest wait there is. Should there be two hosts all the same, the one with more
people stays (at the end of `st` every page says whom it takes for the host, as a place in the match's list of players,
and a host how many people it has with it), of two alike the one who took over last (`tk` in the match state), and the
other goes to the lobby, a second and a half after they first hear of each other (`twoHosts`). A page from before this
change never gives way. Someone who fell and went back to the lobby is no longer in the match (`inMatch`) and is never
made its host; `phone-check.js freeze`.

**One Join at a time (December 2026).** `Net.join` queues: only the newest request goes through, and it waits until the one
before it has let go of the line. Join twice joins once, a corrected code wins over the mistyped one, and starting a match
alone drops a Join still on its way (`Net.unjoin`), which used to end that match when it got there.

**Small print the player sees:** at most two messages at a time (`UI.msg`), beside the character rather than over
them; what is said about the player themselves says "You" (`YOU` in `js/match.js`, in both languages: a new way to
die needs a line in `HOW` and one in `YOU`); a button that can do nothing says why; the Eat key trusts what the
logbook has been opened at this match (`M.mine.read`); on a phone held upright the belt stands on end at the left
edge and the camera is further back and less to the side, so the character isn't under the controls;
`phone-check.js small` and `fits`.

**What changes from match to match,** besides which foods are deadly: every match has four kinds of contender
(`M.KINDS`: lurkers wait in bushes, hunters, when fit and armed, go after people by day, and rest by night, crate
keepers make for every supply crate and stay by it, waders keep to the ponds; what they do is in `js/ai.js`, `kind`),
each told by a sign on the body that reads at 15 m (`B.sign` in `js/body.js`: leaves on the shoulders, red paint, a
pale strap, muddy legs; part of the body's own mesh, bots only, never a person; `phone-check.js signs`), named in the
logbook once you have met one, and a wild side of the forest, marked on the map, where three dangers in four and the
supply crates come down (`HK.Arena.isWild`; all but the first crate, which the logbook says). Both are worked out from
the match's seed on every page (`ownWays` in `js/match.js`), and only when the host says it knows them (`nw: 1` in the
match state): with an older host nothing is claimed. `play-measure.js kinds` shows whether the kinds really behave
differently and how long each lasts and how often it wins (keep them within about a third of each other);
`phone-check.js kinds`. New players start on Easy with "Turn to face the nearest foe when you swing" on (settings
saved before keep theirs), a player's bandages go to the far end of the belt first, and matches, wins and best place
are kept on the device in `hemlock:record` (`HK.record` in `js/core.js`; looks only; a match counts once, when you
fall or win, with six or more contenders) and shown on the menu and the end screen (`phone-check.js new`).

**The Locker (`locker.js`, on the shared `lockerkit.js`; its button is on the menu, for the captains only until its
shop opens, or `?locker=1` on localhost)** has 36 looks (`shop/catalog/hemlock.js`: outfits, backpacks, bows and
victory moves; the 8 numbered from 61 were earned by playing until 24 December 2026 and are now in the drops, and
whoever had earned one keeps it), kept in `localStorage` `hemlock:locker`, never in the settings. Looks only: hit
shapes are the joints and never change, and nothing in the rules, the bots or the sounds reads what is worn. All of
Your look stays free. An outfit goes over its clothes and leaves the face, marks, hair, beard, skin, build, scarf or
hood and the contender's colour showing, and headwear too unless the outfit has a hat of its own (Frost Wanderer's
cap and three crowns). Its gear is made from the body's own triangles, lifted a few millimetres and joined into the
body's mesh, so it adds no draw calls. It is made three ways (`CUT` in `locker.js`: far off, on Fast, and on the
other settings), triangles nobody can see under it are left out, and it is made again if the graphics setting
changes; `locker-check.js cost` fails if twelve dressed contenders on Fast are over 1.25 times the plain picture's
triangles at 5 m, 1.1 at 30 m or 6 draw calls, or if one outfit's body is over 1.5 times the plain one (2 on the
other settings); a pack from the Locker shows only while a backpack is carried and fills no more room than the plain
one; bows are the plain bow's size. Because the game is about hiding, no outfit, pack or bow may blend in with the
forest: `locker-check.js contrast` fails if one is nearer to the bushes, grass, bark, rock or water, by day or
night, than the free looks.

**Online** what is worn is a thirteenth value at the end of `lk` (`...,o11p5b4v5`: a letter and number for each
kind), sent only by someone wearing something; `HK.lookOf` lets exactly that shape through (`HK.gearOf`,
`js/core.js`), the kit turns unknown numbers to plain, and pages from before it read the first twelve values and
stop. Everyone in the room draws it, captain or not. If the database turns the line down, joining tries without that
value, then without `lk`. Bots are always plain. The game's own calls: `body`, `bow` and `win` in `js/rig.js`,
`dress` in `js/match.js`, `wire` in `js/net.js`. To open the shop, one step: `live: true` in
`shop/catalog/hemlock.js` (then run `shop/tools/server-data.js` and commit what it writes); it counts once payments
are on. To check it: serve the repo on port 8962 (or set `PORT`) and run `node
e63334287a3deaa3/hemlock/tests/locker-check.js [looks|contrast|page|buy|play|wire|room|same|cost]`.

**The controls card (`js/howto.js`)** begins every match, for the keys or for touch: solo the match stands still
behind it until you press Start (or any key), online it lies over the countdown and goes by itself two seconds
before the end, so it holds nobody up. The pause screen and the lobby have a Controls button that opens it again. It
lists what `input()` in `js/main.js` and the touch buttons really do, so change both together; `?test` skips it
(`&card` shows it). Touch or mouse is whichever was used last (`HK.isTouch`, changed by `UI.setTouch` in
`js/ui.js`): a laptop whose screen also takes a finger starts with its mouse, and `HK.phone` (what the page started
as) decides the graphics. While an online match is still being played its host gets Watch and Menu but no Play again
(`Net.mustStay` in `js/net.js`), since going back to the room ends the match for everybody.
