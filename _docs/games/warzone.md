# WWII Frontline: Crossroads

`e63334287a3deaa3/warzone/` · [All notes](../../README.md)

WWII Frontline: Crossroads (formerly WWII Frontline: Warzone, and "Warzone" for short in these notes and the code; first built as "WWII: Frontline Versus"; open to everyone since January 2027, as
matches against computer soldiers, with online play off), a separate game made from WWII: Frontline's soldiers,
guns and map: Team Deathmatch for two to eight players (Able and Baker) on Night Drop's hamlet. The host picks the
size in the room, 1v1, 2v2, 3v3 or 4v4 (kept in the host's `players/<uid>.sz`, which the others follow, and
remembered in `localStorage` `ironveil:mpsize`); the room holds twice that many, and the first to 15, 20, 25 or 30
kills wins, or the most after 8 minutes (by the players on the fuller side at the start, not by the room's size; up
to two a side, the sides also come in 65 to 110 m apart instead of about 130, `NEAR` in `js/mp.js`).

**Its folder holds one small page and no game code:** `warzone/index.html` fetches `../ironveil/index.html` and
writes it out under its own address with a `<base>` pointing at the ironveil folder and `window.IV_WZ` set, so
nothing is kept twice; any change to WWII: Frontline's page or files is a change to WWII Frontline: Crossroads too.
With `IV_WZ` that page sets `window.IV_MP`, names itself WWII Frontline: Crossroads, and also loads `/namefilter.js`,
`../netsmooth.js`, `../colyseus.js`, `../netrelay.js`, `../netrelay-config.js` and `js/mp.js`, and shows a lobby
where the campaign has its title (the campaign's menu is not reachable from it).

**Who can open it:** everyone, since January 2027 (`window.WZ_PREVIEW = false` in `ironveil/index.html`; `true` takes it back
to the admin page's preview). It has a card at the end of Shooters, a phone row, a Games page (`play/wwii-frontline-crossroads/`),
typed addresses (`/wwii-frontline-crossroads`, `/crossroads` and `/warzone`) and search engine lines, and the shared page gives it its own
canonical link and description. `/warzone/index.html` at the site's root is a real page, not a made one: it opens the game
from the home page like every other short address, and sends an invite (`/warzone#mo-1234`) or `?map=` straight to the game.
`preview.jpg`, its two webp sizes and the phone thumbnail are real pictures of a match on the crossroads. The Locker still
shows to captains only.

**Online play is off (`window.WZ_ONLINE = false` in `ironveil/index.html`, January 2027, until an owner opens it).** With it
off nothing of the relay loads (`../colyseus.js`, `../netrelay.js`, `../netrelay-config.js`) and nobody is signed in:
`js/mp.js` keeps the room in the page itself (`localRoom()`, a stand-in for the database with the same calls), so the match,
the bots, the clock and the record run the same code either way. Nothing that needs another person shows: no name of a room,
code, invite, Quick match, "no bots" or host label, the address stays clean, and somebody who opens an old invite link is told
that playing with friends is not open yet and can play against computer soldiers. There is no shared ranking (the page's stats tag says
`data-board="off"`); the record is this device's own. To open it, set the flag to `true` and change the words that say there
are only computer soldiers: the card, the phone row, `play/games.json`, the page's description and their Spanish. Tests of
online play switch it on for themselves (`tests/online.js`, loaded before the page); `tests/versus-solo.js` plays as a new
visitor with it off.
It also checks that a match won on kills adds up on the score table: no rows go out after the winning kill, so
`B.scored` in `bots.js` puts a bot's kill in this page's own table at once.

**Rooms** (with online play on) are on the game relay only (prefix `mo` in `netrelay-config.js`; `rooms/mo-<code>`: `players/<uid>` =
`{n, tm, j, sz, ts, rid, k, d, s}` plus `ck` (what he wears), `aw` (his tab is hidden) and `e` (his own last hits,
grenades and falls, numbered); `round` = `{id, st, t0, sc, lim, mv}`, where `mv` is the player moved over when one
side was empty at the start), signed in anonymously to the shared Firebase project like the other online games;
nothing is written to the Firebase database, there is no leaderboard, and the Back Room's invite-link list does not know the prefix (the link goes straight to the game's own
page).

**How it works** (the header of `js/mp.js` has it in full): the map is mission 1's, built by its own file, with none
of its soldiers put out; other players are the campaign's `Soldier` with its thinking replaced, your side in our
uniform in `MO.squad.list` (so the HUD names them, the radar shows them and your rounds pass them by) and the other
side in the enemy's in `MO.enemies.list` (so the gun, the rifle butt and grenades find them), which is how it looks
on every player's screen; positions go out 20 times a second and are drawn with `netsmooth.js`.

**Hits are decided by the one who fired** (his screen tests the round against the other players as it shows them,
and tells the man hit, whose own screen takes the health off and announces the kill), so what looks like a hit is a
hit.

**What is checked:** every page takes a player's hits and falls only from that player's own node, a hit only from a
living man of the other side for no more damage and no faster than his gun gives, a kill only from the man who fell
and once a life, and a change to `round` only if it is a valid next step (the judge writes the right one back).

**What is not:** a changed page can still aim for its player, see through walls or refuse to fall; that needs the
match to run on a server (the `game-server` repo), the planned next step. The first player in a room is the host,
who starts the match; the judge, the oldest player in the match with its tab showing, keeps the score in `round` and
ends it, and every page ends it by itself 4 seconds after time or the limit.

**Staying in the room:** a timer, not the drawing, says you are there, so a hidden tab stays in (a player unheard
for 12 s is not drawn, for 90 s is out), and a page whose line dropped writes its whole entry again when it is back.
Someone who touches nothing for 90 seconds is taken out of a match with others.

**Alone in a match**, four of the campaign's soldiers come at you until somebody joins; practice counts for nothing.
**Quick match** joins the fullest of four open rooms (`mo-pub-1` to `mo-pub-4`, always 4v4), which start by
themselves with two in and keep going; its button is hidden until `QUICK_MATCH` in `js/mp.js` is true, which the
owners decide at the opening, since a changed page there could still aim for its player, see through walls or refuse
to fall. You come back 2.5 seconds after going down, at your own end of the map, and nothing can hurt you for 2.5
seconds or until you fire. (The red arcs that say where a hit came from are hidden while you are down with
`visibility`, never `display`: a browser starts an animation again when something comes back from `display:none`, so up
to three old arcs pointed at nobody at every return. Test: `versus-marks.js`.) As the last minute begins the game says so once
and the clock is red until the end (`hud()` in `js/mp.js`), and when nobody got to the limit the result card opens with
"Time ran out." When a side has a tenth of the limit or less to go (2 or 3 kills, 18 points in Strongpoints) that is said once too, and its number in the score is underlined (`near` in `hud()`). Test for all of it: `versus-bots.js`. Practice has none of it. Esc opens the usual menu without stopping the fight; Tab shows both sides' kills and
deaths. The Difficulty setting does nothing here. The numbers are in `MO.TUNE.versus`. The hooks in the campaign's
files are small and all test `MO.mp`, which exists only in WWII Frontline: Crossroads: `main.js` (the lobby, the menu,
the frame loop), `missions.js` (the map), `mission.js` (no death screen), `actions.js` (whose grenade it was) and
`weapon.js` (where the last round went).

**Testing:** `node e63334287a3deaa3/ironveil/tests/versus.js` with the site served on port 8765 and a local relay
running (`AUTH_MODE=off ALLOW_INSECURE_AUTH=1 PORT=2567 node src/main.js` in the game-server repo): three browsers
join a room, start, and check the match sizes (a 1v1 room turns a third player away), a rifle kill, a grenade, that it
lands in one place on all three screens, a rifle butt, that rounds pass your own side, coming back in, the end of the match and a second one.
`tests/versus-net.js` (no relay needed) checks what goes on around a match: a hidden tab, a 22-second line drop, a
host who quits, the clock, a rematch, practice, a player away, Quick match and forged events. Without the relay,
`RELAY=none` runs the same checks on a stand-in for the database (`tests/fakedb.js`); point `PLAYWRIGHT` and
`CHROME` at your own if they are elsewhere. Nobody can lie down here, because the soldier the others see can't. On a
phone, a tap on the score shows the kills table for four seconds. The preview gate is its own, `WZ_PREVIEW` in
`ironveil/index.html`; it counts as `warzone` in the stats once open.

**After a one-sided match (December 2026):** when the loser has 60% of the winner's score or less (and the winner at
least 8), the room's host is offered **Even the sides** (`evenOut()` in `js/mp.js`): off until pressed, it names who
would change sides, and Start sends those ids in `round.mv` (now a comma-separated list; each named page changes its
own side as it goes in; a page from before the list changes nobody when it holds more than one). The losing side's
last screen shows one tip (`tip()`), only for something that happened to that player at least twice and in two falls
out of five: reloading, running, caught in the open, hit from over 45 m, grenades, or never throwing one. That
record stays on the page and is not saved. Test: `ironveil/tests/versus-even.js`.

**Telling the sides apart (December 2026):** besides the name tags, `mark()` in `js/mp.js` puts lit bands on every
other player's soldier, by which side he is on for the one looking: orange on both arms and in a stripe over the
helmet from front to back for the other side, pale blue on the arms and round the helmet for your own (so it does
not rest on colour alone). They go out when he falls. The arm bands
are cut to the sleeve and bend with it (`EN.armBands` in `js/enemy.js`, shared with the campaign's squad). They are
narrow close to, half as tall again by 14 m, and grow with distance past 20 m (`markSize()`), so they
still show at 40 m on low quality in the rain. In Warzone the other side also always wears the flared helmet and
your own the round one (the kits in `gear.js` are changed on this page only). A Locker outfit can't cover the bands,
and there is no switch for them. On the night map both sides also catch 14 times the campaign's light on figures
(`MOODS.nightmp`), so a man at 25 m stands out about as much as on the day map; the campaign keeps its dark.

**A first match (December 2026):** the control hints treat only an enemy you can see within 40 m as a fight
(`MP.fighting()`), because every soldier here counts as in combat. Below 20 frames a second you, your gun and your
grenades catch up in further steps (`frame()` in `js/main.js`), since the match does not wait. Other players'
footsteps are heard within 24 m unless they crouch. A typed code with nobody in the room says so.

**One grenade, one place (25 December 2026):** only the throw is sent (where it left the hand and how fast), and every
player's page works out the flight for itself and decides its own damage. The flight used to depend on the picture
rate, so of 300 throws a quarter came to rest more than 2 m apart on two screens at 60 and 120 pictures a second, and
the worst 6 m apart at 30 and 60, when a grenade kills within about 2 m: you could die of one you saw land elsewhere.
Now it flies in the campaign's fixed steps (`fly()` in `js/actions.js`) and the thrower's own page flies the same
rounded throw it sends (`MO.on('nade')` in `js/mp.js`), so it rests in the same place on every screen. What is sent has
not changed. A page still on the old version beside a new one sees it land where the old flight puts it, until it is
reloaded. How far a throw goes is the same on average (17 m). The practice soldiers
aim as the campaign's do now (`lob()` in `js/enemy.js`): with the old aim the new flight cost a man standing still 60 of his
100 instead of 27. `tests/versus.js` checks it at 60, 144 and 30 pictures a second.

**The name on the loading screen (January 2027):** "CROSSROADS" is wider than the column it sits in on screens from about 1280 px
across, and the title's worn-paint mask hides whatever is outside its box, so it read "CROSSROAD". `.boot-mark` in Frontline's
`index.html` now takes at least the width of its longest word; `versus-solo.js` measures it at 1728 and 1280.

**Leaves by day (December 2026):** the campaign's leaves are painted for the night, nearly black inside a crown. On
a map with the `day` mood `dayLeaves()` in `js/mp.js` makes them lighter and lets some light through, and takes most
of their wet glint away (towards the sun it turned every leaf white), in the three leaf materials' shaders on this
page only; Frontline is unchanged, and the night map has gaps of its own ("The trees by night", below).
Since 25 December 2026 the masses inside a crown are also broken into clumps of leaves with gaps (`LEAFY`: they were
smooth balls from below); a hedge gets the shading but no gaps, because bots can't see through one and a player must
not either. In the same place, for the day map only: `dayGround()` makes the grass a grazed field, greener and drier in
patches, with straw, bare spots and the light and dark of the blades near you (it was one flat bright green), and
`dayGun()` makes the steel of the guns a warm near-black (it was painted cold for moonlight, and under a blue sky it
looked navy). Each finds a line in another file's shader and changes it, so `versus-map.js` checks that all three still
take: **run it after any change to `patchStd` in `js/tex.js`**. On 28 December 2026 the white glow fix (#2099) took out
the line the leaves were waiting for, that test wasn't run, and the crowns were black balls again until the next fix.
The leaves now wait for `/* painted */`, a marker `tex.js` leaves right after the painted colour, and a line that has
gone missing writes an error in the console (`swap()` in `js/mp.js`) instead of the look going without a word. Drawing costs about 2% more on Low in the software renderer (six views, old and new in turns); nothing was timed on a phone.

**The trees by night (January 2027):** `nightLeaves()` in `js/mp.js` gives the crowns on the night map the same gaps, no lighter: from
below, a crown's inside was a few flat black blocks against the sky. Hedges keep their solid shape, for the same reason as by day,
and Frontline's own trees are unchanged. `versus-map.js` checks it. The parachute in the oak at -8, 61 (`PR.chute`, in both
games) has sixteen gores, slack cloth between the seams, a scalloped hem and a line from every seam; it was a smooth half ball.

**Up against a hedge (January 2027; test: `versus-hedge.js`).** You stop about a metre from the middle of a hedge, with your eyes
among its outer leaves, and the gun half of the picture went almost black: the leaf cards hung right before the eye and the
bank behind them is a plain dark shape. For the day map only, in `dayLeaves()`: `NEARBY` leaves out the cards within half a
metre to a metre of the eye, and `HEART` paints four layers of leaves onto the bank when you are closer than 5 m, fading in
from there. The hedge is as solid as before: nothing can be seen through it, by you or a bot. The leaf picture's colours are
squared before they go on, or they glow nearly white in the sun.

**Start places:** `findSpawns()` in `js/mp.js` works them out from the map once, then drops places until no start of
one side can see a start of the other (it was about one small match in eleven). Coming back, a place no living enemy
can see is taken whenever there is one. Since 23 December 2026 it is also near the fight: of all the places at your
end out of everybody's sight and at least `TV.apart` (36 m) from the nearest of them, one of the four nearest (it
was the far end, 60 to 80 m of empty field away); Strongpoints keeps its own places. The two ends are not equal, so
the sides change ends every match: an odd or even last letter of `round.id` says who has which (`endOf()`), and the
host makes each new id the other kind (`newId()`).

**Two maps (December 2026):** Night Drop's hamlet, and The Crossroads by day (`MAPS` in `js/mp.js`: the campaign map
each is made from, where the sides meet, where they come in; the `day` mood is added to `sky.js`'s there too, for
Warzone only). No soldiers, and no tanks, of the campaign's. The host changes it in the room, not during a match. A
page builds one map as it opens (`?map=crossroads`, else the hamlet), so every page in the room opens again and
comes back by itself: `players/<uid>.mp` says the map, and `sessionStorage` `ironveil:mpback` carries the room, side
and time of joining over, for three minutes. Somebody who joins with an old link is sent to the right map. A match
on another map than the hamlet is stored at `round/<map>`, so a page opened before there were two maps sees no match
and waits in the room (the host is told to have that player reload); a page that reads a map id it doesn't know says
to reload. Test: `ironveil/tests/versus-map.js`.

**Since 23 December 2026:** the day map comes first (a plain address opens The Crossroads; links always say
`?map=`), and with bots on a friend who joins starts on the host's side, bots off the sides are evened. *Your
record* (`js/record.js`, Warzone only): matches, wins, best run in one life, a rank from Recruit to Colonel and
three challenges a day picked by the date, shown on the start and last screens. For looking at only: it opens
nothing, is not sold, only the number of the rank is sent, to the others in the room (`rk`), and staying away costs
nothing (keep it that way: no streaks of days, no countdowns). Saved on the device in `ironveil:mprecord` (fields at
the top of the file); `ironveil:mptally`, the Locker's count, is separate. *The scoped rifle*: in the room each
player picks a second gun, the M1 or Frontline's M1903 with its scope (`ironveil:mprifle` = `m1` or `scope`); the
Thompson is always the first. One round to the chest, belly or head brings a man down at any range, an arm or a leg
takes `TV.limb` (90), and the bolt has to be worked between shots; hits go out with `gn: 'scope'`, which `allowed()`
checks against its own damage and rate. Bots don't carry it. *When you fall* a line says with what, from how far and
from which side (`fromWhere` in mp.js, from the shooter's last known place). After a match the host has *Play again*
(the room's own Start, straight from the scores). Tests: `versus-record.js`, `versus-scope.js` and `versus-ease.js`
(the small things round a match), beside the other `versus-*.js` in `ironveil/tests/`. Your own side wears pale blue
bands (`mark()` here; Frontline's squad has its own).
On a computer (1000 px wide or more) a name in the room, in the Tab table and on the last screen is never cut for the
rank beside it: the boxes are wider there, and a rank that still doesn't fit is left out whole, never as "Private
First C..." (its badge stays). Test: `versus-names.js`.

**Strongpoints (December 2026; `ironveil/js/hold.js`, numbers in `MO.TUNE.hold`):** the second kind of match, on the
same two maps; the host picks it in the room (`#mp-mode`, remembered in `localStorage` `ironveil:mpmode`), and Team
Deathmatch stays the first choice. Three places, A, B and C (`SPOTS`): stand in a ring with nobody of the other side
in it and it becomes yours, and every place held is worth a point every few seconds. First to 180, or the most after
nine minutes; kills count in the table only. The judge's page keeps the places and writes them on its own entry
(`players/<uid>.pl` = `[[owner, how far], ...]`, `plc` its time), and the next judge goes on from there.

Their letters over the map are the game's own marks (`js/hud.js`, `H.update`). On a computer, when two places line up
the farther letter moves up over the nearer one (down, if the compass is in the way) instead of being printed on it;
the nearest never moves. Phones and Frontline's own marks are as they were. Test: `versus-marks.js`.

**Older pages:** such a round stands at `rooms/mo-<code>/round/hold/<map>` with `md: 'hold'`, and the host's entry
says `mp: '<map>+hold'`, a map an older page doesn't know, so it tells its player to reload; new pages say `hv: 1`,
and the lobby names whoever has an old copy. The bots split up over the places, defend what they hold, and the side
that is behind goes in groups (`goal()`). A place nobody holds is taken by the nearest who isn't taking another;
somebody on his way counts only while he is nearer and not in a fight, and a bot bound for an empty place goes on
towards it as he shoots (`pull()`), so none stands empty for long: in 240 matches never over 45 seconds at The
Crossroads, and at The Hamlet 7 times in 360 over 45 seconds, 69 at the longest (it was 15 in 360 before the next
two: `pull()` leads round the houses by the path grid, and a place empty for `TH.leave` seconds is also taken on by
the nearest of each side while everybody is in a fight).

**Fair ends:** `starts()` leaves out the start places nearest the places at the closer end, so both ends walk
equally far; if you move a place or a start, measure again (bots against bots, 24 December 2026: 37 to 43 at The
Crossroads and 45 to 55 at The Hamlet by end; half the matches last between 7 and 9 minutes). The service record has
a new field `h`, places taken; old records load. Test: `versus-hold.js`.

**Bots (December 2026; `ironveil/js/bots.js`, loaded only here, its numbers in `MO.TUNE.bots`):** computer soldiers
fill the empty places on both sides, on until the host turns them off in the room (`players/<uid>.bt`: 0 off, 2
easy, 3 regular, 4 hard, and 1 from a page older than 23 December 2026, which only says on; older pages read any of
them as on or off; remembered in `localStorage` `ironveil:mpbots` and `ironveil:mpbotlv`; `round.bt` is how many a
side the match was started with, not there for none). A player who comes in takes a bot's place and leaves it to one
again; friends who all pick one side stay together and fight the bots. One page runs them, the judge's
(`Net.judge()`): it sends a row for each ten times a second (`b` and `bc` on its own node), and says whom they hit
(an `h` event with `b`) and when one falls (a `k` event with `v`); the others ask it with an ordinary `h` event `to`
the bot. When that page goes, the next judge carries on from the last rows. Every page draws them with the players'
own code, but they are kept in a map of their own (`bots`, never `others`), so nothing that asks who is in the room
takes one for a player, and falls of bots count for nothing. Each is named "Bot ...". The old practice soldiers now
come only with bots off. Test: `ironveil/tests/versus-bots.js`; the older tests turn bots off. A start
place is moved up to half a metre each way, so beside a wall a man can
come in a step off the walking grid (`MO.phys.walkable`). He isn't stuck (tried in eight directions on both maps), so
the test lets a bot be off the grid within a metre of a start place and nowhere else.

**Getting away from a grenade (26 December 2026).** A bot runs from a live grenade of the other side's: not on Easy,
and people's own bots do it as on Regular. He only knows of one he could see (in front, clear line, within 6.5 m) or
has heard bounce within 5 m, takes a moment to take it in (`duck`, per level), and never uses its time left. Then he
stops shooting and runs for a spot away from it, preferably behind a wall, and stays there until it has gone off (`duck`, `spot`, `flee`; `TB.nade`). With
no live grenade none of this runs, and nothing new is sent. Tests: `ironveil/tests/versus-nades.js`; to measure it,
`versus-odds.js --measure --nades`.

**Levels, and how much the player matters (23 December 2026).** The room shows four choices at once, Off, Easy,
Regular and Hard (`#mp-bots`), and a guest which it is; somebody with no finished match in the service record starts
on Easy (`firstLv`). The match's `lv` is 0 for easy, 2 for hard and missing for regular. While all the people are on
one side, the level sets how well the OTHER side's bots shoot (`TB.level`), and that side is made weaker again the
fewer people it faces: each place on the players' side with no person in it counts for only `TB.worth` of one. The
people's own bot mates shoot badly on every level (`TB.mate`: they walk, shoot and draw fire as ever), so what the
player does decides it. With people on both sides all bots are the same and at full strength, as before, and the
room says why. `tests/versus-odds.js` plays whole matches with a clumsy player or one who does nothing, on a clock
of its own; measured on 24 December 2026, 40 matches a kind, the clumsy player won on Easy, Regular and Hard: four a
side 78%, 35% and 13% at The Crossroads and 70%, 41% (182 matches; a first 40 had said 57%) and 10% at The Hamlet,
with about 30 to 37% of the side's kills his own; one against one 80%, 45% and 13%; Strongpoints 83%, 48% and 35% at
The Crossroads and 78%, 43% and 13% at The Hamlet. (Aimed at: about 70 to 75, 45 to 50 and 20 to 25.) It is steep: a
twentieth more on the other side's aim takes about 20 points off the share of wins at four a side, and 40 matches
still swing by 8 points either way, so change a number only with a long run.
His share of his side's kills on Easy, four a side, sits at 30 to 33% (2 January 2027: 30 matches on each of four
versions since 24 December), close to the check's limit of 28%, and a dozen matches swing by 3 points: so when a short
run lands under the limit the check plays 28 more and counts them all before it fails. Three a side on Regular works the
same way, with 30 more: about 22 to 23 over 40 matches, but 19.0 to 23.8 once over ten.

**What a level changes besides aim (`B.ways`; the other side's bots only, all the people on one side):** on Easy
they wait a moment longer (`slow`), stop to look round (`gaze`) and never go to one strongpoint in twos (`alone`);
on Hard they go in pairs, come back for a place just lost (`pairs`, `back`) and get behind something when hurt
(`cover`, `hide()`). Aim alone made no order one against one or in Strongpoints. `duel` and `hold` set their aim
apart for those two, `dark` for Team Deathmatch at The Hamlet, where bots also see only `TB.night` metres (they saw
70 in the dark, as by day). Close up (`TB.close`) their aim at a person is whole again. Before that day four a side
came out 100%, 15% and 0%, with 9 to 12% of the kills his own. Somebody who neither moves nor looks round for
`TB.away` (25) seconds does not count as playing: while nobody on the people's side does, the other bots are not
made weaker, so doing nothing loses on every level (7 to 30 on Easy, 4 to 30 on the others). Change a number there
and measure all of it again.

**Small teams, and never everybody at once (25 December 2026).** Two things made a loss feel unfair. With places
empty on your side, a team of two or three was much harder than one of four, because one man short is a bigger share
of it; and half of a player's falls came with three or more bots shooting at them. `TB.few` takes the other side's
aim down in small teams (by size: [Team Deathmatch, Strongpoints]; the more friends beside you, the less of it).
`TB.crowd`: a bot whose person already has two nearer bots of his side on them looks for somebody else first, and
rests longer between bursts if there is nobody; not within 9 m, and only while all the people are on one side and one of them is playing. Three
or more shooting at the player as they fell: 50% before, 22% after. The clumsy player's wins on Easy, Regular and
Hard, before (12 to 24 matches a kind) and after (30 to 60):

| | Before | After |
|---|---|---|
| Four a side | 100, 58, 25 | 85, 38, 18 |
| Four a side, The Hamlet | 75, 33, 8 | 73, 45, 25 |
| Three a side | 50, 17, 13 | 85, 48, 18 |
| Two a side | 42, 17, 0 | 73, 53, 18 |
| Strongpoints, four a side | 75, 50, 33 | 77, 60, 23 |
| Strongpoints, three a side | not measured | 53, 47, 30 |
| Strongpoints, two a side | 25, 6, 6 | 65, 57, 35 |
| Strongpoints, one against one | 33, 21, 0 | 55, 53, 13 |

(The last three were measured at 0.95, 0.77 and 0.7; the numbers in the game are 0.93, 0.8 and 0.65.) A player who
does nothing still wins none. With people on both sides nothing changed: those bots are at full strength.

**A click is a round here too, on a computer (26 December 2026; test: `versus-clicks.js`).** The campaign has kept early
clicks since 24 December; Warzone had been left out because people fight people there, and that made its guns the worse
ones. Measured before: the M1 clicked six times a second fired three rounds a second, a click 0.2 s before the M1903's
bolt was home was lost, so was one that went down and up inside one slow frame, and Fire did nothing at all while you
ran. Now a click is kept 0.3 s (`TAP`, `js/weapon.js`) and wanting to fire stops the run, which goes on by itself. No gun
fires faster than its own rate, which is what the other pages' hit check allows (`GUN` and `often()`, `js/mp.js`: the M1's
5 a second against 5.5). A click kept as the menu opens or the match ends is dropped. A button
still down stops no run while no round can come from it (`able`: in a reload, empty, a grenade in hand, or the M1's one
round gone), but a new click on an empty gun does, and reloads it. The campaign does the same. By touch (`MO.touch`) Warzone is as it was, not tried
yet: there a held Fire goes on firing the M1 by itself. F, G and R pressed while your hands are busy are still lost here.

**A gun run dry (January 2027; test: `versus-solo.js`).** You come in with full guns. Six in ten of the other side's fallen leave a
pouch (`killed()`, `js/mp.js`): walk over it with a round short and it fills you up. In a picture-by-picture look at a first match the
Thompson was empty after about a minute and then stood at 0 / 0 for over half a minute of a street fight, and a pull only
clicked. Now, as in the campaign, the pull that clicks brings up the other gun if that has any rounds (an automatic gun does it with
the trigger still held), and with nothing in either it says "Out of ammunition. The fallen leave some." Past eight pouches the one
furthest from you makes way, so late in a match the man in front of you still leaves one. Both only while online play is off
(`WZ_ONLINE`): with it on a dry gun only clicks and a ninth pouch is never left, as before, until an owner has tried it there.

**You come in looking along the way out (25 December 2026; test: `versus-map.js`).** `wayOut()` in `js/mp.js` turns
you to the furthest point you can see of the first 14 m of the walk to the middle. Until then it was straight at the
middle, whatever stood between: leaves or a wall filled over half the picture at one start in eleven by day and one
in eighteen at The Hamlet (now one in 330 and one in 38). Starts so hemmed in that no way out is in sight are left
out (9 of 397 by day, 1 of 273 at The Hamlet).

**Names.** `private_` in `js/mp.js` refuses a name with seven digits or more in all, or an e-mail or web address,
says why, and shows such a name from an older page as a plain one; `/namefilter.js`, which 63 pages share, is as it
was.

**Controllers (25 December 2026; test: `node _tests/controls.mjs warzone`).** The same buttons as the campaign
([ironveil.md](ironveil.md), "Controllers"), less lying down and planting, which this game doesn't have, and never any aim
help: here you fight people. Pushing a stick or a button counts as being there for the away timer (`idle` in `js/mp.js`), as
a key or the mouse does. Nothing is sent that a keyboard player doesn't send.

**Smaller things from the review (23 December 2026; test: `versus-small.js`):** somebody no bot of the other side
has seen for `TB.lonely` (30) seconds is looked for by the two nearest who are not in a fight (one in Strongpoints;
`lone` in `js/bots.js`); the record and the last screen show the badge the next rank gives (`gives`,
`js/record.js`), and a match in which you neither brought anybody down nor fell says that it does not count; "Nobody
is in room ... yet" goes when somebody comes (`aloneNote`); the room's buttons stay at the bottom of a low window
(on a touch screen its choices are 40 px high, and sideways the game's name makes room for who is in it;
`phone.js warzone`); a phone always has the Hit button, and Controls lists its buttons instead of keys there
(`keyRows` in `js/main.js`, in the campaign too). "Under fire" (`EN.firedT`) is on only while shots come at you. In
1v1 and 2v2 you come back at the nearer half of the safe places. On a phone the list of who fell stands under the
radar (sideways) or under A, B and C (upright).

**On the real relay (22 December 2026):** `RELAY=live node …/ironveil/tests/versus.js` plays the whole match test
through the site's own sign-in and relay, in a private room. The relay can close a room and open it again empty in
the middle of a match, and says nothing: a page that sees its own entry without `j` puts the whole of it back (`up`
in `Net.join`).

**Locker (December 2026, captains only for now; `../ironveil/js/looks-mp.js` on top of Frontline's `looks.js`,
`locker.js` the screen):** the looks other people see: 7 outfits, 11 calling cards and 10 emblems. 27 are in the
drops once the shop opens (`../shop/catalog/warzone.js`; the 6 numbered from 20 were earned until 24 December 2026).
The 28th, the Fifty Wins emblem, means "won fifty matches", so it is in no drop (`hid`) and shows only to someone
who had earned it. Frontline's camos, charms, sleeves and tracers are in the same screen and are worn in both games;
only you see those. The button is in the lobby, before Settings.

**To open its shop (one step, the owners' call):** set the second value of `window.IV_LOCKER` in
`../ironveil/index.html` to `true` and add `live: true` to `../shop/catalog/warzone.js` in the same change, then run
`node e63334287a3deaa3/shop/tools/server-data.js`; Frontline's looks go on sale here with Frontline's own step.

**Fair play:** an outfit keeps its side's uniform, helmet shape, vest and pack (`gear.js`: a kit from index 100 is
the side's own loadout with the outfit's colours laid over it), and every colour is at least as light as the one it
replaces (`tests/locker.js` measures it), so it never hides anyone; name tags, radar, hits and scores come from the
side, never from what is worn.

**Online:** a player's node carries `ck`, three base-36 characters (outfit, card, emblem; each the item's number, 0
for none), sent only when something is worn and never for a look only being tried on; anything malformed or unknown
is the plain look. A page whose player may not see the Locker loads only `looks.js` and `looks-mp.js`, and only when
someone in the room wears something: it draws them and shows no Locker. A changed outfit shows from the next life;
the figures are made in the lobby, one a second, so none is made in the middle of a fight. Card and emblem
(`L.plate`) show beside the name in the room and in the kills table, and on "Killed by". A match that starts closes
the Locker. Nothing is earned by playing: `ironveil:mptally` (the old count of finished matches) is only read, once,
for what a player had already earned (`HAD()`, `kept`, as in Frontline). To check:
`node e63334287a3deaa3/ironveil/tests/locker.js warzone`.
