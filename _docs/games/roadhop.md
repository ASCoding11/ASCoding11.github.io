# Road Rascals

`e63334287a3deaa3/roadhop/` · [All notes](../../README.md)

Road Rascals (open to everyone: a Back Room card in Arcade, a phone row, the typed address `/road-rascals`, a
[Public Games page](../site/play.md) at `/play/road-rascals/` and a [Leaderboards](../site/stats.md) entry. The preview
gate at the top of its `index.html` is still there with `window.RH_PREVIEW = false`, so it does nothing), a road-crossing hopper for one player, two on one keyboard, or up to 8
online (three.js r187 with its r128 layer, `../autores.js`, `../netsmooth.js`, `../elo.js`). It is our own take on
the genre: the name, the 32 characters, the five worlds, models, sounds, words and numbers are all ours, and nothing
copies another crossing game; the main character is Basil, a capybara with an orange on its head, and the first
world is an autumn canal town.

**Modes**: Hop (endless), Daily course, Race (first to row 60) and Last one standing against five bots (Easy,
Normal, Hard), 2 Players (first to 3 rounds) and Online. **Files**: `core.js` (`RHCore`) is every rule with no page,
clock or `Math.random`; `view.js` (`RHView`) draws; `models.js` (`RHModels`) and `cast.js` (`RHCast`, the
characters) build everything from blocks in code; `sfx.js` (`RHSound`) makes the sounds and music; `net.js`
(`RHNet`) is online play and the daily ranking; `game.js` is the loop, input, menus, missions, saves and results;
`es.js` the Spanish.

**The core.** Columns run -6 to 6, rows count up, time moves in steps of 1/120 s. Traffic is never simulated: every
car, boat, pontoon and train is worked out from the seed and the time alone, so nobody has to send it and it can't
drift. Decisions use only + - * / and floor, so replays come out the same in every browser. A hop takes 0.125 s
(`HOP`) and the next press is queued while in the air; hit boxes (`PR`, `CZ`) are a little smaller than drawn. Each
world lasts 25 rows (`WLEN`; short on purpose, so an ordinary run sees two or three) and has its own row kinds
(`MIX`): traffic lights on Maple Row, ice you slide along in Snowdrop, quicksand on the Dusty Mile, pontoons that
dip at Lantern Quay, moving walkways and launch pads on Orbit Nine. Difficulty is `diff(row, rules)`, which rises
smoothly and never reaches its limit. There are two sets of numbers (`RULES` in `core.js`): 2 is the same as 1 up to
row 10, then climbs faster (`LIFT`) with less spare room between vehicles (`TIGHT`); 1 is the first, gentler set,
and is what `newRun`/`Course` use when not told. Each online player's node says which it can play (`v`) and the host
starts the round on the newest one everyone has (`N.rules()`, `hs.v`), so a room with an older cached copy in it
still shares one course; the daily course uses 2 from 24 December 2026 (`dayOpts`). Change the numbers again by
adding a set, not by editing one. The sweeper (`PACE`, `LAG`, `sweepClock`) pushes from behind in every mode except
Race, where being knocked out sends you back to your last safe row instead.

**No impossible courses.** `node e63334287a3deaa3/roadhop/tests/core.test.mjs [courses] [first seed] [rules]` solves
whole courses with the same search the bots use (`plan()`) and checks gaps, replays and that a course is the same
every time; run it after any change to `core.js`. It also checks there are no dead ends: wherever you can stand on
one row, the next has a way on (`exits()`), every ice pond has a straight line across from each place you can enter
it (`way`), a careful player is never caught by the sweeper, and from any safe spot the next one can be reached in
under 7 seconds going only forwards. The finish line is always on clear ground. Changing the generator or any timing
also breaks that day's saved daily replays, so do it knowingly.

**Characters** cost coins picked up in play (60 to 340); three are earned by deeds (`deed`: all five worlds, 10
round wins, row 250). Coins can't be bought and there is no random draw: keep it that way. `start` begins runs in a
world; `fx` changes the look or the traffic's models only (night, rain, snow, mono, bloom, disco, snack, bath,
wobble, float, spooky, sparkle, honk), never the rules, so daily scores stay fair.

**Online**: rooms `rooms/cr-<code>` (invite links are `ascoding11.com/#cr-<code>`), Quick match uses `cr-pub-1` to `cr-pub-4`, up to 8 people, bots (Normal) fill in except
in party rooms. Each browser writes only its own node `players/<uid>`: `n`, `c`, `x`, `z`, `h`, `ts` for the shared
rules, plus `ch` (character), `j` (joined), `k` (its last 7 hops with times), `v` (the newest rules it knows), `sv`
(a shove request), `b` (best row), `hv` (who they take as host), `rp` (their tape, see below) and, from
the host, `hs` (the round: mode, seed, start time, bots, order) and `bt` (the bots' hops). Others are shown by replaying
whole hops a moment late (`../netsmooth.js` picks how late), not by moving to a position; a hop that couldn't happen (too
far, too soon, before the start) is left out (`fair` in `net.js`). Each player's own browser plays their own rascal; a
shove (Last one standing) is a request the pushed player's browser carries out, if the pusher was beside them.

**Results are worked out on every page.** Each player's browser keeps a tape (`R.Tape`): every press and every push they
took, with its step. It goes out as `rp` every 1.4 s, and after their run ends until the round closes. Every other page
plays it back with the same rules (`R.Judge`), so finishing times, who went out when and the order at the end are the
same everywhere and are never read from a message (`places()` in `game.js`). So anything that moves or stops a player
must go through a press or a push that is taped; anything else makes the other pages see a different run. A tape can
only grow, can't run ahead of the clock and is at most 24,000 characters. Rating and wins count only for a run that
plays back. The host is whoever has been in the room longest; if they leave, the next one
takes over the bots (`adopt()`). A bot that is pushed drops the hops it had planned (`stepBot`, when `p.ns` changes)
and thinks again from its new tile. Rounds with another person in them are rated (`../elo.js`).

**Losing signal, reloading, leaving** (`net.js` joins through [`../netkeep.js`](../site/netkeep.md)): a player whose
connection drops keeps playing on their own screen, stays in the round for the others until the room forgets them
(9 s, `FRESH`), and is put back in the same round at the row they reached when the signal returns. While cut off, a
browser decides nothing for the room (`N.cut`): it doesn't take over as host, run the bots, end
the round or start the next one. Somebody who loaded the page again waits in the lobby and is out of the running round
for everyone else (`hostEnd`: their entry no longer names it), and a round that nobody is in any more ends at once. A host
who comes back gets the room back, or carries on as a guest if someone took over and a new round began
(`handBack()`). Reloading in the middle of a round leaves that round (`sessionStorage['roadhop:round']` remembers
it, so the player can't start it again from row 0) and waits in the room for the next one. Leaving with Back and
returning with Forward opens the menu (`pageshow` in `game.js`).

**Daily course**: the seed is the UTC date. The ranking is one node each in `rooms/cr-d<YYYYMMDD>/players/<uid>`
with `s` (rows), `ch` and `rp` (the whole run as seed and presses); every score shown is checked by playing the run
back, and the best one can be chased as a ghost. The ranking looks through up to 3,000 rows, a few at a time so
the page stays smooth, and plays each run back once per visit. Yesterday's own node is removed the next time that browser posts.

**Coming back**: a new world on a solo run pays 10 coins (`G.bonus`); the results say how close you were to your
best or the next world (`nearLine()`) and show the mission nearest to done (`misLine()`). Online, a race ends 2.5 s
after the last person is home, whatever the bots are doing, and the host's "Next round" takes the whole room
straight into the next one.

**Testing**: only while `RH_PREVIEW` is true (a preview; off now), Characters has an "Unlock everything" switch (`TR` in `game.js`, saved as
`roadhop:tester`): every character, and which world runs, bot rounds and 2 players start in. Nothing is saved or
ranked while it is on; it goes when the game opens.

A run that is left before its end (Menu, or the page closed) keeps its best too (`keepBest()`), and a best of today that
never reached the ranking goes out again when the game opens or the next daily run starts (`resend()`, `sv.day.sent`).
Every save first takes over a better best, and a better best of today, that another tab has saved (`catchUp()`), and
`N.postDay` leaves a better row of the same player on the ranking alone, as long as that row can still be played back.

**Saved in this browser**: `roadhop:save` (`v`, `coins`, `own`, `ch`, `best`, `runs`, `rows`, `worlds`, `wins`, `n`,
`mis`, `done`, `day`, `streak`, `lastDay`, `set`, `lvl`, `mode`, `seen`), `roadhop:name`, `roadhop:posted`, keys
under `keybinds:roadhop`.

**Stats**: `max('best')`, `max('daily')`, `add('botwins')` (Normal or Hard), `add('wins')` (online with another
person); under `navigator.webdriver` nothing is sent, and the test hook `window.__rh` exists only there.

**Touch**: tap to hop, swipe to go another way, no buttons over the play area. No ads.
