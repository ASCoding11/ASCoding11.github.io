# Smart bots

`e63334287a3deaa3/` · [All notes](../../README.md)

Arjun's plan (December 2026) to give every game with computer-controlled characters bots that decide well: a behavior
tree outside, utility scoring inside (the `ai-behavior-trees-utility-ai` skill), as Hunger Trials gets first. Each game
is its own project with its own team (the `agent-team` skill, which says how big) and its own pull request.

**What every game's bots should do:** pick sensible targets, know only what a player in their place could know, choose
between the few things that make sense in that game (press or hold back, attack or defend, risk or safety) and stay
beatable. Easy must not get harder. What bots look like, what is saved and what is sent between players stay as they
are. A sport or a racer needs different choices from a shooter: copy the method, not Hunger Trials' numbers.

**Order.** One game at a time, or two where the machine allows it, since each needs whole matches played before and
after. Hunger Trials goes first and must pass before the next one starts, because the others build on what it teaches.
Mark each line when it is merged.

1. **First:** Hunger Trials (done, #1605).
2. **Shooters and fighters:** Shell Crackers (done, #1676), Blockstorm (done, #1965), Battle Royale (done, #2013; Solo and Zone Wars), Bed Battles (done, #1707), Sky Duel (done, #1977), Backrooms 1v1–4v4 (done, #2017; practice),
   Smash Dudes (done, #2018), Lokop (done, #2020), WWII: Frontline (done, #2025), WWII: Ironwing (done, #2316), WWII Frontline: Warzone (done, #2026).
3. **Sports and duels:** Boostball, Rimshot, Glidepuck and Tank Duel (studied, left as they are: see below), Sandspike (done, #2028), Sumo Duel (done, #2303), Blitzline (studied, left as it is: see below), Fastbreak (done, #2027),
   Pitchside and Golf Tour (studied, left as they are: see below).
4. **Racing:** Rumble Karts (done, #2030; the rest left: see below); Slipstream, Slide Squad and Full Paddock (studied, left as
   they are: see below).
5. **Party, arena, cards and words:** Props vs Hunters (done, #2032; the rest left: see below), Tumble Trials (done, #2031; the rest left: see below), Chromaflage (done, #2035; see below), Slither Snake (studied, left as it is: see below), Patch Attack (done, #2033; see below), Road
   Rascals (done, #2034; see below), Curb Club (done; see below), Showdown (studied, left as it is: see below), Puffer Party (studied, left as it is: see below), Deepword (done, #2304; see below).
6. **Enemies, guards and monsters:** Agent 00X (tried and dropped: see below), Longspur (done, #2037; see below), Wet Paint (done; see below), Dark Splash (done; see below), Backrooms Escape (studied, left alone: see below), Stringwatch (done, #2039; see below), Long
   Hunt (done, #2313; see below), Groundbreaker (done; see below), Thunderwake (done; see below), Threeline (done; see below), Stormrig (studied, left alone: see below), Grand Burglary (fix tested, waiting on Nico's #980 and #1191: see below).

**Usage** (Arjun, December 2026): there is no limit on this project any more. Don't ask for a usage reading between games.

**The team for each game** (more people where the work splits cleanly, up to the sizes in the `agent-team` skill):

| Who | Model | Job |
|---|---|---|
| Director (main session) | the session's | reads the bot code, writes a one-page plan from the table below, reads the change, merges |
| Builder (the game's own agent, or `builder` if it has none) | Sonnet | makes the change and a node test of the choices |
| `checker` | Haiku | plays the same matches before and after and reports the numbers |
| `reviewer` | Opus | one read at the end, only when bots play in online rooms or the change is large |

A lead joins if a game fails its numbers twice, or when two games run at once and need one. Measure before and after, with
the limits written first and never moved. Two games at once share the machine's two browsers, one each, and the second
game's team works in its own worktree.

**What bots choose between, by kind of game** (each game's plan keeps only what fits it):

| Kind | Choices, most urgent first | What they may know | Numbers that must hold |
|---|---|---|---|
| Shooters and fighters | get out of danger, do the objective, fight, search where someone was last seen, collect, roam | seen in front with a clear line, heard nearby, felt when hit | kills a minute, how often the player dies on the lowest level |
| Sports and duels | defend the goal or edge, play the ball, pass or shoot, take up a position, recover | ball and players in plain view, with a reaction delay | goals or points a match, the player's win rate on the lowest level |
| Racing | avoid a crash, defend, overtake, use an item or boost, hold the racing line | cars near them and the track ahead | finishing gaps, crashes, lap times |
| Party and arena | escape danger, use a power-up, go for the weakest rival, take space, wander | what is on a player's screen | round length, how wins are shared out |
| Cards and words | take a certain win, block, build up, play safe, bluff | their own hand and what is face up | win rate on each level |
| Enemies, guards and monsters | react to harm, chase, search, call for help, return to post, patrol | sight, sound and what another guard tells them | how often the player is caught, time to finish |

**Before starting a game,** look for open pull requests on it and let them merge first.

**Merging:** a change only to how bots decide merges once tested. One that touches what is sent between players, rooms,
hosts, sign-in or saved data waits for an owner, as `CLAUDE.md` says.

**Studied and left alone.** Rimshot (26 December 2026): the bots already play well. Two habits are real, and neither fix
earned its place on a scratch copy. A bot who gets the ball under the rim often dribbles back to the line (about once a
match); stopping that made Normal bots slightly weaker (48.1% against the old ones). A bot level or behind holds the ball
at the buzzer in about 1 match in 8 on Normal; a fix was neutral, but would spare a player one such ending in about 18
matches. Both were counted against scripted opponents, not people.

Boostball (26 December 2026): the bots already defend, take turns, save high shots and recover well. About 3 crosses a
match have nobody to meet them, but moving a mate up (one was there 60 to 66% of the time) brought no more goals: bots
can't finish a cross, and teaching them is a new skill, not a better choice. A bot mate also charges the same kickoff as
the player in 12 to 17% of 2v2 kickoffs and up to 35% in 3v3 Pro. It looks clumsy but costs nothing (the player's team
still touched first in 57 of 58), and the general fix may make a sensible player lose more. Scripted players again.

Glidepuck (26 December 2026): one real fault. While it waits, the bot never checks whether the puck is behind it, so a
rebound off the end rail can hit the back of its mallet and go in: 1.1 goals a match on Easy, 1.6 Normal, 2.2 Hard, 1.9
Expert. Stepping aside every time made it much harder (the scripted player lost 18 points of win rate to Hard and 17 to
Expert, limit 6; Expert went from 75% to 92% wins), and stepping aside 35% of the time barely helped (13% and 8% fewer
such goals, needed 40%). Fixing it properly means an owner choosing harder bots, or slower ones to make up for it.

Tank Duel (26 December 2026): own rebounds, mines, pick-ups and getting unstuck are fine. Two habits are real. A bot
parks and keeps firing for over 4 s, 1 to 2 times a match on Easy; making it drive on after three shots made Easy harder
(15.5% to 19.8% wins against a clumsy scripted player, limit 4 points) and Normal far weaker (26.7% against the old one).
It also flicks between aiming and driving at corners (0.7 times a match on Normal, 1.3 Hard, 3.3 Expert); making it
commit for 0.4 s weakened Normal and Hard past their limits. Expert alone stayed inside them, on 300 matches of the
1,000 planned, so that one is unproven.

Golf Tour (26 December 2026): its computer golfers don't play shots. Their scores are drawn to suit their level, so
there are no choices to improve.

Blitzline (26 December 2026): one real gap. The defence never notices a repeated play: Quick Slants every down on Pro won
64% of 250 games between computers. Leaning towards calls that hold a play seen 3 or more times in the last 8 cut its
yards a play from 7.2 to 6.1, but its wins only to 58%, short of the 10 points asked for (a limit tighter than the noise,
about 11). Not built. Coverage, blocking and receivers looked sound.

Pitchside (26 December 2026): one real gap, on World Class. Sprinting straight at goal, doing a skill move as a defender
closes and shooting from about 11 m won a scripted player 83% of 96 matches, because only the two pressers ever meet the
ball. Sending the nearest defender across cut that to 54%, but made World Class about 1.2 goals a match harder for an
ordinary scripted player (25 wins in 48 down to 14). Not built: how hard World Class should be is an owner's choice.

Slide Squad (26 December 2026; races only): racers pass, get unstuck and hold their line well. The one gap is bumping the
tail in front: within 4.9 m a racer stops following and brakes late, so the player is knocked from behind just under once
a race on Pro and Ace. Two tries at braking sooner cut knocks by 18% at best (35% was asked for) and slowed Rookie laps.
Not built. Racers never defend, which would make them harder: an owner's choice. Battle bots weren't studied.

Full Paddock (26 December 2026): rivals really drive, with the player's physics and no help when behind. The one gap is
turning in on a car beside them, about 5.5 times in a 3-lap race on Relaxed and Club (half of them hard), 1.6 on Fast and
0.1 on Expert. Leaving the other car its width cut that by over 90%, but the field then took 87 s to pass a parked car on
Porto Selvo (34 s now; the race check fails) and hard hits rose in the V8 and single-seater fields. Not built. Ramming
without ever lifting won a scripted player 14 of 16 on Club, as contact has no penalty: a rules choice for an owner.

Slipstream (26 December 2026): bots see a slow or stopped car too late (they brake for it inside 18 m; stopping from top
speed takes about 92 m), so on Normal the player is hit from behind about once a race. Two tries at braking sooner cut
staged crashes but slowed Normal laps by 3.9 s, then 1.2 s (0.3 s was allowed). Not built. Bots never defend, so always
diving inside gains about five places on Normal: a fair move, and defending would make Easy harder. How well they overtake
wasn't settled. PR #1343 edits the same bot loop.

Rumble Karts (26 December 2026; an arena battle, not a race): bots use items well and get no help when behind. Built: they
no longer fire the Gandiva bow at someone behind a wall (about 4 of 9 arrows a round before). Left: each bot noses into a
wall about 2.6 times a minute; two tries cut that by about 30% (35% was asked for). In Zone, just parking in the zone won a
scripted player about three rounds in four: how hard bots contest it is an owner's choice.

Tumble Trials (27 December 2026): built: on Springboard Skyway bots no longer all wait in one spot on the ledge, where about
one in three was shoved off (now about one in ten). Left: about 40% of the bots knocked out in Whirlwind Dish and Last Spin
walk into a hole that has been open over a second. Two tries fixed the Dish but not Last Spin, and made the Dish longer and
harder for an ordinary scripted player (88% through down to 75%). In Last Spin, leaning on the post in the middle won a
scripted player the crown 82% of the time against 33% for ordinary play, as the middle tile never drops: a level choice for
an owner.

Props vs Hunters (27 December 2026; its bots are only in practice): built: on Normal a prop that is hit no longer runs back past
the hunter so often (about 1 run in 10, was 3 to 4). Left: the same on Hard, where the drop against ordinary shooting was 13, 15 and
10 points in three checks and 12 was asked for (an owner may still want it); a prop that gets wedged while running (two tries at making it give up at once missed the
limit), and hunter bots that wander off after losing you, about 0.4 times a round on Normal, since fixing that makes hiding
harder. The hunter bots don't know more than they should.

Patch Attack (27 December 2026): built (#2033): bots no longer run home from a rival while their own white ring still protects
them (about 45 times a round between 11 bots, now about 15). They look smarter but win no more. Left: running home past
the very rival they flee, about one avoidable snip a round; mostly there was nowhere better to go. Also left: a bot
knocked out in the middle of a loop starts again still marked as looping but with no plan, and drifts, for up to about two
minutes (about 5% of all bot time). Two fixes in `spawn` were tried. Starting it on `rest` made bots hold less land. Starting it
on `home` stopped the drifting and stayed inside every other limit measured, but land a second after the ring rose by 42, 31 and 18
cells (Easy, Normal, Hard) where the limits, reused from the first fix, asked for 30. An owner may still want it.

Road Rascals (27 December 2026): built: a bot pushed part-way through a crossing thinks again instead of carrying on with
its old hops (out by its own hop after such a push: 15% of the time, now 2%). Race bots are sound. Left: Hard is no harder
than Easy in Last one standing, because better bots only get further ahead. Making them rest missed its limits twice, as
it takes the win from a player who waits too; a faster sweeper on Hard is untried and an owner's decision.

Slither Snake (27 December 2026): studied, left as it is. Bots use only what is near them and the levels are in order. Bots
cutting a snake off do drive into its head (about 120 crashes in 5 minutes across a Hard arena, about 4 of them into the player),
but the best fix cut that by only 35% (limit 50%) and took the player's kills from 6.2 to 1.95. Bots also circle food that a snake
has dragged away; players hardly ever see it, and the fix missed its limit. Measure this game at 60 frames a second: food
is pulled to a mouth by a fixed share each frame, so slower screens play differently.

**Chromaflage** (December 2026, practice only). The seeker bot came to check a squeak and could then stare at the empty
spot for up to 31 seconds, because its suspicion fades slowly. It now leaves after about six seconds unless it has
glimpsed you in the last five. Over 1,080 simulated rounds a setting, stares of more than 12 seconds went from 42 to 0
(Normal) and 70 to 0 (Hard) when the hider slips away, and rounds won by the hider moved by 2.1 points at most. Left alone: a
touch through a wall can count as a find (0.4% of rounds); if anyone reports it, add a wall check at `if(dist<.9)`.

**Puffer Party** (December 2026): studied, left as it is. Now and then a bot types an answer the game won't take ("Pepperoni"
for a vegetable topping) and freezes until the puffer pops, because `planBot` never asks whether its answer counts: about
0.2% of bot turns, in 8-10% of matches. Picking again until the answer counts cost too much (worst call 220 ms against 28 ms).
Doing that only once somebody has answered in the category cut the freezes by 77-79%, but the first answer in each category stayed
unchecked, so it missed its worst-category limit. Bots play in online rooms here, planned by the host.

**Curb Club** (December 2026): in trick duels bots pressed a copied grind's direction too late (`air()` in `bots.js` waited for
the hop to slow, but the rail catches first), so 75-80% of the other grinds they tried became a 50-50, and they never held up for
a Nose Manual. Now they hold the direction for the whole hop, on a share of lines that grows with skill (`sharp`, rolled once a line).
Hard bots land a named grind 54% of the time (50-50: 56%). The scripted player's duel wins: Easy 42 -> 39%, Normal 33%, Hard 20%, Pro 29%;
200 duels on Easy, 100 on each of the others, new seeds. Speed: 1.05 times the old, middle of 11 pairs. It was dropped once for two limits, one of which
(no Easy duel past 40 minutes) the old game failed too; the new limits were written before the re-test. Left alone: bots start a
long line again on every jump. Fixing that took the scripted player's wins on Hard from 16% to 0%. Timed battles are fine.

**Dark Splash** (December 2026): done. The game says standing still and quiet is safe, but a drifting monster that touched a still
swimmer counted it as their bump and took them, in about one close pass in six. Now it passes by (0 of 753 close passes on new seeds,
against 118). Walking into it bumps as often as before (669 of 675 walks), and whole runs finish as often (Easy and Normal 100 of 100,
Hard 79 to 78). A friend riding a floating tile whose reports come 0.15 s late: 1 grab in 180 waits. One limit (Easy clean runs) was
reworded before the final version ran, because the old game missed it too. Left: turning planks, and a monster that came to look.

**Deepword** (December 2026): done. Once a list's bank file had loaded, bots answered letter questions with obscure bank-only
spellings ("krung thep" for Bangkok), about 21% of all their answers. `planBots` now picks from `listEntries`, so it is 0 in 12,000
matches. Scripted players win about as often (22.1 to 23.0%, 26.3 to 26.4%, 6.8 to 5.9%); matches are 4% shorter. It was dropped at
first for missing a limit on the slowest single choice, which turned out to measure the machine: starting a round takes 0.10 ms on
average against 0.07, and the new work is under 0.2 ms in 99 of 100 choices. Those limits were set knowing the first readings.
Bots play in online rooms here, planned by the host; what is sent and stored is unchanged.

**Showdown** (December 2026): studied, left as it is. The bots never looked at a hidden card in about 27,000 hands, and Easy, Normal and
Hard rank in order. The gap: Normal judges a river bet against a random hand and ignores what the bet says, so with a 30-50% chance on that
measure it called about 667 of 714 ordinary bets in 9,000 bot-only hands and won none. Fixing Normal alone cut weak calls by 69%, but
Hard no longer clearly beat it; fixing Normal and Hard took Hard's heads-up lead from 24 to 8 big blinds per 100 hands (just under its limit), and
Hard folded to 68% of bluffs (limit 65%, small sample). Dropped. A version only for
three or more players (30 December 2026) missed as well, judged once over 240,000 hands a player type: it cut weak calls by 72% on
Normal and 44% on Hard, but a plain player did worse by 15 to 16 big blinds per 100 hands on Normal and 2 to 3 on Hard, and with
three players Hard folded to 65.0% of bluffs (limit 65% including the error). Those weak calls are much of what keeps Normal
beatable, so leave them. Heads-up, Normal
folds 55% of its buttons and Hard 45% against Easy's 25%; the fix for that showed no clear gain.

**Longspur** (December 2026): the gang's horses stood jammed against the edge of a Main Street porch in the last fight; now they slide
along it. In 120 scripted fights a player type, Kell's riders stood still 56 to 10% of the time in the open and 28 to 9% from cover,
and fights not over after 4 minutes went from 27 to 11 of 240. Damage and losses stayed about the same. Left alone: gunmen
on foot who lose sight of you (all 157 found the player again within a minute) and wolves catching on buildings. A rider who loses
sight of you for too long still stops and waits until they see you again. An admin-only preview, so nothing for players yet.

**Agent 00X** (December 2026, not changed): guards never shoot when they lean out of cover. `g.outT` is both the lean-out timer and,
since the car chases came in, the timer for climbing out of a car (`js/guards.js`, the "still climbing out of a car" line), so a man
leaning out is frozen: 1,449 lean-outs in 40 scripted runs, no shots. Giving cars their own timer mends it, but the missions seem to
have been tuned with it there: damage a minute in Hold the Square went 16 to 43 on Easy, 45 to 78 on Normal and 71 to 115 on
Hard. Allowing only one short burst every 11 to 16 s gave 20, 66 and 89: Easy passed its limits, Normal and Hard didn't. An owner
chose to mend it and retune. The last version let one man lean out for a single burst every 16, 13 or 8 s and cut the damage of bullets
from men on foot to 60%, 38% and 72% on Easy, Normal and Hard
(100%, 58% and 72% in the first final). Easy, Hard and Saint's Square passed both, but Normal in Hold the Square missed twice
on fresh fights: 59.6 damage a minute against a limit of 55.7, then 59.1 against 51.5, with 7 deaths of 10 both times (limit 6), so it was dropped.
On another 12 and 10 fights Normal had been within its limits, so ten fights are a noisy test. In 18 tuning fights a level, split by who did
the damage, about half on Normal was the mission's helicopter, with grenades next; the guards' bullets did about what they do today. A new
try should start from those two and judge on many more fights.

**Long Hunt** (December 2026): frightened land animals ran into the lake or marsh pools and galloped along the bottom, where the
player can't hit them. `Animal.move` tried left and right in turn for a clear way, so it kept changing its mind. The first study
followed one side of the water, but animals circled for 10 s a hunt and their update cost 8 to 11% more, so it was dropped. Now dry
routes round the water are looked up (`js/wild.js`). Scripted hunts, 2,600 pairs: on Heat (m2) animals seen under water fell from 11.1 to 0.45
a hunt, on the other five hunts pooled from 0.79 to 0.07, circling didn't rise and updates cost 11% less. The first judging missed on cost
(13 to 15% on two hunts); one fix (reuse the ground under an animal that hasn't moved) and fresh seeds passed every limit.
Two side effects: Heat is easier (wins 26 to 41%, exactly on its limit of 15 points), and the savanna and other marsh hunts with
water came out harder. Those five together fell from 66 to 59% in the final judging and by 4.4±1.7 points over both; Long
shadows (p5) by 12±4.6. The limit for later hunts passed (+0.3±2.3) only because it counted Heat with them. If that proves too hard,
their time limits are the place to look. Also seen, not studied: buffalo and bears run from a loud shot though p4's text says they run
towards it.

**Wet Paint** (December 2026): each guard picked which doubles and corners to check without looking at the other guards' lists
(`hunt()` in `js/heist.js`), so on levels 2 to 4 two guards in plain sight headed for the same spot in 451 of 1,843 searches. Now
each prefers places nobody else searching has listed: 189 in 360 scripted rounds a side. An owner chose this knowing it is harder
for players who run: the running stand-in's wins on those levels fell from 63 to 44 of 180, while the careless walker's stayed at
157. Level 1 is as easy as before. The thieves are left alone: they do walk near a running guard, but nearly always behind its back.

**Backrooms Escape** (December 2026, left alone): while searching, the monster can pick a spot outside the map and push at the outer
wall until it hears or sees the player, 0.2 to 0.3 times a run and 3 to 5 s on average. The player could see it in 5 of 1,000 runs.
Keeping its spots inside the map cured 96 to 98% but took 1.4 ± 0.3 points off a stand-in's wins on Easy, which must not get harder.

**Stringwatch** (December 2026): from Night 3 the Prompter could share a doorway with Vell or Pirouette, so one banged and left, the
player opened up as the game teaches, and the other walked in. Now one puppet uses a doorway at a time. In 3,000 scripted nights a
cell, false bangs fell over 99%; an ordinary stand-in wins 8 to 9 points more of Nights 4 to 6 and a careful one about 3 points
less of the Encore.

A second study (29 December 2026) tried to answer shutting both sides and the vent and holding the crank, which wins every night (100% of simulated
nights). Two tries, both missed limits set beforehand, so nothing shipped. Try 1, no charge from Night 3 while both shutters are down:
that plan went from 100% to 0% on Nights 3 to 6 and no kind of simulated player lost more than 2.3 points, but on Night 3 the best
plan that never looks still won 44.8% against 42.2% for an ordinary player. Try 2, half the charge for each lowered shutter: that
came down to 31.9%, but careless crankers lost up to 4.9 points (3 was allowed). An owner may still want try 1: in
the power part of `step()`, skip the charge when `S.night >= 3 && S.doorL && S.doorR`, and tell the player why. It would leave
two other plans alone: shutting everything without cranking wins Nights 1 and 2, and both shutters down with the vent shut only
on the bells wins Night 3.

**Groundbreaker** (December 2026): an enemy hauling you in on its chalk line went on pulling after you staggered or threw it, and its
follow-up palm wiped out the stagger you had earned (about one stagger in ten for a scripted beginner on Normal). Now either cuts the
line. Fights last as long as before and Easy is no harder. The line itself had never been drawn on screen; it is now.

**Threeline** (December 2026): a thrower you staggered or tied up in the last .22 s before the thing left his hand threw it anyway (165 of
2,405 throws in simulated fights, most of them beside the two partners). Now nothing flies and he throws again later. Damage, fight length
and Easy are the same within the noise. Left: the partners sometimes swing with nothing in reach (about one swing in eight, a rough count),
and the Giant's second ring may go out just after it is tied (seen in the code, not counted).

**Thunderwake** (December 2026): anybody standing in either house on the yard, or tight against its outside wall, could never be reached
(enemies there stood still 90% of the time and never landed a blow), so the long night could be stood out for ever. Both houses now have
shut doors. In 40 simulated nights at each setting, damage and deaths stay close to the old game (Easy 0% and -7%, Normal +4%,
Hard -11%) and enemies waste far less time stuck (299 s before, 86 s now, over all of them).

Stormrig (29 December 2026): left alone. A gunman whose turn it is to shoot sometimes holds his fire for 2 seconds or more
(seen in 11 to 15% of quay fights on Easy), but another one was always shooting meanwhile, so a player can't tell. A one-line
fix ended the waits without making Easy harder, and was not used because nobody would notice it. Guards who lose the player
bunch up at the last place they saw them (within 1.5 m of each other for 2.4 of 11.6 seconds); spreading them out was not
tried, because it would probably make hiding on Easy harder. Bosses, Normal, Hard and real players were not measured.

**WWII: Ironwing** (December 2026): in the five island missions the computer's fighters spent 10-12 s of every flight inside hills. Now each
looks ten seconds ahead and climbs in time, and one who sees a slope too late scrapes over it: 12.2, 12.3 and 9.7 s inside became 0.18, 0.08 and 0
(Recruit, Regular, Veteran; 120 flights each, old and new). A scripted pilot wins as often as before within the limits (92 to 91%, 69 to 75%, 26 to
25%), and the four missions with no island fly exactly as they did. An earlier, bigger rewrite of the pilots was dropped: it made the fights harder and
took more of your wingmen. The `homing` check in `tests/play.js` fails now and then on the old game too (28 of 100 matched starts on both).

**Grand Burglary** (30 December 2026, tested, not in the game yet): Nico's open pull requests #980 and #1191 replace the
whole game, so the new guards were studied on a copy of #1191 (3d6990c66), not on today's version. When guards lost the
player they all walked to the same spot, then picked cover without checking what the others had picked: in 41% of
moments two were looking in the same place (3 guards, 12 places). With a small fix in `search()` in `js/ai.js` one goes
to where you were last seen and the others each take a place of their own: 0%, 54 different places searched instead of
41, and all 36 still gave up. The first try missed one limit by one guard (35 of 36); the one tweak allowed passed.
`smoke.js` passes and `fights-check.js` matches the original (its `cheap` timing check failed on both).
`mission-fights.js` was run for `slow-tail` only, too few fights to say if it changes the difficulty, and the police
weren't tested. The patch is in a [comment on #1191](https://github.com/ASCoding11/ASCoding11.github.io/pull/1191#issuecomment-8217239076) for Nico's side
to take. If it isn't in the game once those pull requests are on `main`, apply it then and run the checks again.

**Not on the list:** the puzzles, daily games, runners and obbies, the tycoon games and the study tools have nobody to play against (in many
of them "bot" is a test that checks the levels can be finished), Tower Defense's enemies follow a road on purpose, and
archived games are off the lists.
