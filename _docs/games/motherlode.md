# Idle Mine Tycoon

`e63334287a3deaa3/motherlode/` · [All notes](../../README.md)

Idle Mine Tycoon (formerly Motherlode; **preview, admin page only** until payments are open to everyone:
`../tycoon-gate.js`, the first script in its `<head>`, sends anyone without the `tycoons:preview` flag, which the
admin page's "Idle Mine Tycoon (preview)" button sets, to the Back Room; while it is a preview it has no Back Room
card, phone row, typed address or What's new entry. To open it, see `tycoon-gate.js`; its card and What's new texts
wait in `tycoon-launch.md`), a single-player idle mining tycoon drawn in 2D as a bright cartoon cross-section of a
mine (plain canvas 2D, then `../tycoon.js`; no three.js, Firebase or rooms; `stats.js` for play time, with the board
inside Settings through `data-board-in`). On the surface are a headframe over the lift shaft on the left, a minecart
on rails from the pile at the top of the lift to the warehouse and a market truck; below them up to 10 shafts per
mine are stacked downward. Miners walk to the rock face, dig and drop ore in the crate by the lift (a trip takes 2.4
s: 0.6 s each way and 1.2 s digging, `D.SHAFT.walk`/`dig`; each trip drops its own length of the shaft's rate); the
lift calls at each crate from the top down until it is full and tips it on the pile; the minecart (a little engine
that gains wagons at levels 10, 25, 50, 100 and 200) loads at the pile and runs to the truck, where the ore is sold
and coins burst out.

**Nothing runs by itself at first:** a shaft digs only while its miners are tapped, and the lift and minecart make
one trip per tap (a "TAP!" hint shows), until each part has its own bought manager; a tap on a moving lift or cart
hurries it for 2 s. The lift and minecart start slow and small on purpose (the first bottleneck): their speed grows
×1.045 a level (up to ×5 of speed 1) and their load ×1.12 a level, and the panel shows the speed and load before →
after.

**Files:** `js/data.js` (every number, ore, mine, helper, goal and trophy), `js/core.js` (`MLCore`, the whole
economy with no DOM, runs in node), `js/dig.js` (`MLDig`, the rules of the dig, no DOM), `js/vein.js` (`MLVein`, the gold
veins, no DOM), `js/digview.js`
(`MLDigView`, the dig on the screen and how it is steered), `js/digjobs.js` (`MLDigJobs`, the dig's two other jobs,
cleaning and fitting, on the same screen), `js/bones.js` (`MLBones`, the six skeletons, drawn in code), `js/art.js`
(`MLArt`, all the vector drawing: the crew in one uniform (orange shirt, blue overalls, yellow hard hat; hired hands
in teal with a sky-blue hat) with friendly faces (`face`) and gloved arms (`arm`), slackers and their bubbles, the
foreman, rails and the minecart, ores, rock tiles, buildings, buttons; and the optional sprites, see `IMAGES`),
`js/audio.js` (music and sound made in code, started by the first input; each mine plays the tune in its own key and
speed, Cinder and Comet in minor: `tune` in `D.MINES`, `MLAudio.tune`; `Tycoon.sound` stops it during an ad, while the
tab is hidden and once another tab has taken over, and brings it back; all of it goes through the shared mixer, `T.mix` in
`_docs/site/tycoon.md`, where the miners' picks and coins get quieter the faster they come; the tune is a phrase that
returns, A A B A), `js/game.js` (layout, camera, drawing, juice, the banner, the
toast queue, panels, the Crew panel, the Stars card, the menu, input, saving, the loop, dev tools), `js/deep.js`
(`MLDeep`, what is buried in the rock beside the mine), `js/click.js` (`MLClick`, "Click" for "Tap" with a mouse), `es.js`
(Spanish).

**The rock beside the mine** (`js/deep.js`): on a computer the mine is a narrow column, so the rest of the screen has layers
of rock that get darker with depth, roots under the trees, the depth of each shaft and finds on a loose grid: fossils,
geodes of the ore of that depth, pools, chests, lava in Cinder Gorge, glowing mushrooms, and moles, worms and eyes. Each
one answers a click (`o.hit`, `o.tap`): the animals duck for 3 seconds, pools and lava splash, the rest shake for half a
second (`SHAKE`) and throw a little dust (`DUST` has the colors). `KINDS` lists what lies in each mine; the same mine always has the same finds
(`MLDeep.at`), nothing is saved and nothing pays. A new mine needs a line in `KINDS`. Finds that stand still are drawn once
and copied, so all of it costs about half a millisecond a frame; on the low graphics setting and with reduced motion
nothing moves. Keep them paler than the mine (`SINK`), and keep the mine's own column free.

**Texts say "Tap"** in the code and in `es.js`, always. Where the main pointer is a mouse, `js/click.js` turns them into
"Click" (and "haz clic") as they come out of the dictionary. `test.js` checks that no Spanish text is left saying "toca".

**Economy:** fixed 0.05 s steps (`Tycoon.stepper`), and ore is conserved, counted in dollars (every dollar is in a
crate, the lift, the pile, the minecart or sold; `test.js` checks it); sale multipliers are applied at the moment of
sale. Shaft i (from 0) at level L makes `mult·P0·8^i·L·2^milestones·(1 + 0.25·hands)` $/s (P0 = 0.8, which keeps the
first 15 minutes as they were now that no part wastes the end of a step) and costs `C0·1.15^(L−1)` (lift and
minecart 1.135); milestones at 10, 25, 50, 100, 150 … 800 (the cap) double output or load and add miners or wagons.
×1, ×10, ×50 and Max buying, with hold-to-repeat, which stops at the first level the cash can't cover. New shafts
cost `mult·2500·g^(i−1)`, where g is the mine's own `unlockG` (12 in Sunny Hollow, steeper in deep mines, so their
last shafts are a long-run target). The bottleneck is whichever of shafts, lift or minecart is slowest; the lift's
or minecart's button shows "Too slow!" only when it is that slowest part, runs by itself and ore has stayed piled up
for 2.5 s (`core.jam`; full crates behind a slow minecart don't blame the lift, and the Crew list says the same).

**The rule: each new thing makes the one before it small change.** A shaft digs 8 times what the one above does and
a mine dwarfs the last, and the game shows it: every shaft button carries a thin share-of-income strip and its
percentage, the shaft panel and Crew list say "Share of this mine", and Mines shows each mine's share of all income
and what the next one is worth (`core.shaftShare`, `core.mineShares`). The shaft's number and its share
stand in the top right corner of the rock face, so the ore there starts under them and never behind the words.
Six mines, 10 shafts each, 13 ores (`mult`,
price, `unlockG`): Sunny Hollow (×1, free, 12), Ruby Ridge (×50K, $10M, 14), Frostfang Peak (×2.5B, $100B, 16),
Cinder Gorge (×5e15, $2e20, 23; dusk), Comet Crater (×5e23, $8e28, 53; night with a moon) and Prism Deep (×5e33,
$4e42, 80; crystal trees). A new mine comes with the manager of its first shaft (`openMine`), so it earns from the
start; the lift operator, the driver and everyone deeper are hired as before.

**One rule each** (`rule` and `ruleTx` in `D.MINES`, `rule(m)` in `core.js`; shown on the mine's card and when it
opens; all of them help): Ruby's soft rock makes a tap chip 3 times as much, Frostfang's icy rails make the minecart
40% faster, Cinder's hot air the lift 40% faster, Comet's low gravity gives the lift and wagons half as much again,
and every 10th sale in Prism pays 3 times (`y.ec`, not saved).

**Pacing** (December 2026), for a free player who makes three 12-minute visits a day and cashes in when the game
says so: Ruby Ridge on day 1, Prism Deep around day 5, the last shaft around day 10 (8 to 10.3 over nine seeds, all
bones dug up, none of the day's jobs done); with every pass from the first minute it is day 2.7 (2.7 to 3.0 over 16 players who
hesitate, each differently). One scripted player alone is up to a day off: the old one cashed in with one or two shafts
to go, and an earlier version that earned more at every visit looked slower for it. A new mine earns
over 90% of the money within five minutes.

**A tap** chips a nugget worth a quarter second of its own shaft, which on any shaft but the deepest was nothing
beside a big company; so from the first cash-in on it is worth at least a tenth of a second of what everything earns
(`D.SHAFT.hand`, five taps a second over all shafts): four taps a second are x1.4 on every day measured (2 to 13;
before: x1.01 to x1.05). And at most a quarter of a second (`handMax`): the deepest shaft of the newest mine used to pay
x2.9 to x7.4 for four taps a second, and is about x2 now (x1.7 to x2.2 on 26 saves of days 1 to 13). A tap hurries the
miners too, but from the first cash-in on not those of a manager: that shaft earns most of the money, so it was another
x2 on top. Before the first cash-in nothing is capped. Who only taps the deepest shaft has the last one on day 10.3
(9.6 before December 2026, 8.6 without the cap), who plays normally on day 11.2.

**Gold veins** (`js/vein.js`, `D.VEIN`, `core.vein`, nothing saved) are the quick hand work of a mine that runs itself:
from the second mine or the first cash-in on, a shaft on the screen hits gold 75 seconds into a visit, and again 200
seconds after the last one was cracked. 30 taps open it, but one on the bright spot (`VEIN` in `game.js`; the nearest
of its four places counts, so a thumb needn't aim; all four stay under the shaft's number and share, which get a dark plate
while a crystal or a vein glows there) is worth three and the spot then jumps, so it is ten good taps. It
pays 120 seconds of what the mines earn by themselves (`core.cashFor(s, true)`, as an ad does, no boosts), a tenth at
each of four steps and the rest at the end, so it is worth the same on day 12 as on day 1 (and more with Rich Veins, a Star Power). It waits: no countdown,
nobody else cracks it, and it comes along to the mine the player goes to. The page picks the shaft (`veinTick`), never
one with a job's crystal. Who cracks every one has the last shaft on day 8 to 9 (two seeds; 10 without).

**A finished mine** (`D.FULL`, `core.fullMult(m)`, saved in `full` by mine id): build all 10 shafts of a mine once
and everything it sells, nuggets too, is worth 25% more for good, and everything every other mine sells 10% more for
each finished one (`D.FULL_ALL`), also after cashing in. The second part is why an old mine stays worth finishing. A
banner says so, and the sign of the last shaft and the mine's card in Mines promise it before. A save from before
that holds a finished mine gets it as it loads.

**The dig** (`js/dig.js`, `D.DIG`, `core.dig`, saved as `dig`) is the one thing here only the player's own hands do,
and what each day brings once the mine runs itself. It opens with Frostfang Peak (about half a day in; Cinder Gorge
until December 2026): under the lowest shaft is a cave (`caveRow`, `drawCave`) with an old skeleton in it, and two
bones to dig up; another turns up every 6 hours, played or not, and they wait, so nothing is lost by staying away
and there is no streak, countdown, fuel or way to fail. 42 bones, seven to a creature: a triceratops, a stegosaurus,
a mammoth, an elasmosaurus, a T. rex and a dragon, about ten days of them.

**Then twice more, of gold and of crystal** (`D.DIG.rounds`, `core.dig.round()`): until December 2026 the dig was over
for good around day 12, just when little else asks for a hand. Now the whole herd comes up again, of gold and then of
crystal, 126 bones and about a month in all, and each takes the place of the old bone on the skeleton. A bone of gold is
+2% for good and 10 minutes of income at once, one of crystal +3% and 15 minutes. Nothing is asked twice the same way:
each round moves every bone on to a job it has not asked for yet (dig, clean, fit, dig), in a patch, block or break of its
own, with the harder numbers of a creature further down the list (`MLDig.rules`). The save is still one count (`dig.n`,
`dig.o`, now up to 126), so a save with all 42 goes straight on, the first bone of gold at most six hours later. The cave
and the menu count the round (`3/42`), not all 126. Whoever brings them all up builds about a third more Headframe
floors in a month (17 a day, 12 to 13 without; scripted players), and it does not run away.

**Three jobs, never the same one twice in a row** (`jobs` in `D.DIG.list`, `MLDig.job(n)`; `test.js` checks the
order across all 42, so keep to it when adding a creature): *dig* it out, *clean* it, *fit* it together; the first
three bones are one of each.

**To dig:** tap or hold the rock (or arrows and WASD) and the little digger goes there, round boulders, slowly
through stone, and a crackling rock blows a hole; nobody shows where the bone's seven pieces are, but the lamp gets
warmer the nearer you are (`D.DIG.lamp`), and "Right beside it!" means one of the four squares next to the digger,
which light up. In the mine and in the dig a letter with Cmd or Ctrl is left to the browser, and Cmd lets go
of a held key (`T.combo`, `T.cmdKey` in `tycoon.js`). WASD keep their places on other keyboards and work with Caps
Lock (`T.letter`; W and S scroll the mine).

**To clean:** the bone sits in a block of sand and slower mud; hold and rub, and a brush follows the finger, never
faster than `D.DIG.clean.speed`; hard lumps want three taps, a glowing one blows its surroundings clean, and each of
the seven bands falls clean by itself once nearly done.

**To fit:** the bone's drawing is cut into seven pieces (`Dig.cuts`, from the drawing and the bone's number in
`D.DIG.cuts`, the same on every screen), and its outline shows the cracks; tap a piece to turn it, drag it to its
place (on touch it floats above the finger, and either of the two on the place will do); a wrong place costs nothing,
and after two tries the right one glows.

**No piece looks like another**, or like itself the wrong way round, so nothing that seems to fit is refused:
`test.js` draws all 42 bones to fit with a small canvas of its own (`testpen.js`), compares every two pieces in every turn,
and names the ones that are 75% or more the same shape. A new bone to fit, or one drawn differently, needs a number
in `D.DIG.cuts` that passes; try some until one does. All three have keys too (arrows, Space, Enter), get harder
from creature to creature (`mud`, `lump`, `blast`, `turned`) and fill the same seven bits of the save (`dig.b`); a
save with tunnels in it is always a bone to dig, so bones begun before the other jobs existed end the way they
began. A bone takes about a minute, and is +1% on every sale for good (`core.dig.mult()`, in `saleMult`), +42% for
the first round and +252% for all three. Helpers, managers and time away never dig. The patch of bone n is the same for everybody (`MLDig.site(n)`),
half-dug tunnels are saved, and the mine goes on selling, quietly, behind it (`QUIET` in `game.js`). The dig opens
from the second line of the goal box, the cave, and the menu. For more
bones add a round at the end of `D.DIG.rounds` (its colours in `SKIN` in `bones.js`, numbers for its bones to fit in
`D.DIG.cuts`), never a creature to `D.DIG.list`: the count in every save goes by six creatures a round.

**The Golden Headframe** (`D.TOWER`, `S.tower`) is the goal that never runs out: it opens with the last mine, each
floor is +10% on every sale for good and every fifth one +75% (`core.towerAdd`, worked out from the number of floors,
nothing else is saved), a floor costs 1.25 times the last (from $5e52), it stays when cashing in, and it is bought from
the sign under a finished mine or its card in Mines. The goal box, the sign and the card say when the +75% comes. With
+10% alone (until December 2026) it died out: four floors a visit on day 10, one every second visit on day 13, and
slower from there. Now it is one to nine a visit until day 43 at least, with a cash-in every three or four days. Mind both
ends when changing it: +50% dies out too, only later, and x2 runs away, because Stars come on top (50 floors a visit
within a week). It stands beside the warehouse (`A.tower`: up to six storeys drawn, the flag says how many floors there
are): from the sixth on each floor paints one storey in the next colour, and the fifth of them finishes it.

**Managers** are all bought: each shaft its own (`mult·60·9^i`), the lift operator (`mult·100`) and the minecart
driver (`mult·150`); every manager has a timed power (Dig Rush, Express, Hustle: ×2 speed for 30 s, 3 min cooldown).

**Slacking:** a part that runs by itself (it has a manager) sometimes stops: the miners, the lift operator or the
driver sit down with a Zzz, a phone or a coffee, the part stops, and a bubble shows (with an arrow at the screen
edge when they're off-screen). Every 60–120 s of play per part, for at most 20 s; a manager halves how often. A tap
wakes them ("Back to work!", a chime, a buzz and ×2 speed for 5 s). Parts with no manager never slack, nobody slacks
with Auto-Run, and slacking never touches away earnings or `skipTime` (they use the steady rate);
`MLCore.create(null, {slack: false})` turns it off for tests.

**Helpers**, all bought, each level steeply dearer (`c0·g^(L−1)`), none runs a part that has no manager: the
**Foreman** (company-wide, 6 levels, $8K ×10) walks to and buys levels of the slowest part every few seconds, with
an on/off switch and a spending rule: half the cash at most on one buy, everything, or "Save for next shaft", which
builds the shaft the moment the money is there and buys no level until then (`foremanAct` in `core.js`; the line
under the buttons says what the rule does and what he keeps money for). On every rule he leaves the money alone for
a minute after the welcome-back card closes (`core.youFirst`, `D.HELP.fore.rest`), hires missing managers before
anything else, and never takes the cash below the price of the next mine, or the Headframe's next floor, once a
visit's earnings would reach it (`core.foreKeep`, `D.HELP.fore.visit`); on the way there he only buys levels that
pay for themselves in half the time left. What he hires and builds carries `by: 'fore'`, so the picture stays where
the player is; the **Supervisor** (4 levels, $25K ×12) wakes a slacker after 6 s down to 1.2 s; the **Power
Planner** (one level, $250K) fires managers' powers when ready (with a switch); a **break room** per mine (3 levels,
`mult·$15K ×8`) makes slacks 2.5×, 4× or 7× rarer and shorter, with a sign on the warehouse (while the goal asks for
one, its card says how much cheaper it is in an earlier mine).

**Hired hands** (`D.HANDS`, the "additional people" with a cap): extra miners a shaft hires on top of the ones its
levels bring, +25% of that shaft's output each, at `mult·$250·8^i·8^hands`; a shaft can hire 2 (`core.handMax()`).
Each Extra Hands pass (perks `crew1`–`crew3`) puts one more in every shaft, right away (`core.extraHands(m, i)`,
never saved). They're hired in the shaft's panel ("Hired hands n/max +extra"); at the cap it says Max and, while the
shop is open, offers a "+1 more" button (nothing that is paid for is ever called free, in any of the three games)
with the next pass's price that opens the shop at it (`TycoonShop.open('crew')`). Saved as `shafts[].x`; hands hired
past the cap, when the passes were room for more paid ones, are kept and count as the pass's, and older saves start
with none. The **Crew** button in the dock (with a badge counting slackers, also the C key and a tap on a crew goal)
opens the Crew panel: every part with its manager, a Wake or Hire button, and the helper cards. 44 goals in order with
cash rewards (30 before the first cash-in (`D.GOALS_V2`), a new one at least every minute or so before Shaft 2;
including hiring the lift operator and minecart driver, waking a slacker,
the Foreman, the break room and the Supervisor; then 14 for after the first cash-in: Star Powers, hired hands, level
100 and beyond, the deep mines, more cash-ins; a save that had finished the old list resumes at `D.GOALS_V2`), then
an endless "Earn $X in all" goal ("Cash in for Stars" is never the big line: the box names the cheapest thing left
to build and in which mine, `goalNow` in `game.js`, and once cashing in is worth it that is the second line,
`starLine`, so somebody who never does it is not stuck; past the end of the list, on the endless goals and the
Headframe's floors, that second line comes the same way, before the dig's own first call (a dig nobody had opened
would keep it away on every visit), and a new day's jobs coming in is not counted as a job you are busy with; the "Earn $X in all" goal waits the same way after a cash-in,
until this run has earned a tenth of it, because its bar stood still for up to half an hour, but it is still counted
and paid), and once every shaft is built the next floor of the Golden Headframe; Auto-Run counts as done the goals to hire things it replaces, `core.goalCount`; 100 trophies: the first 32
(including
Rise and shine, Full crew, Clipboard king and Autopilot) pay 2% each for good; the other 68 (`sec` in `D.TROPHIES`,
December 2026) are for day 4 and on, when a visit is often only building up again: things you do and collect that a
cash-in does not take away (slackers woken, taps, bones, Stars, floors of the Golden Headframe). The last 31 and the
ones for bones of gold and crystal are spread over days 12 to 43, about one a day for the scripted player. They pay 10 minutes
of income once, not 2%: at 2% each the whole game was a day and a half shorter. Several won at one moment (an old
save) come as one message with three times the money at most, and so do the endless "Earn $X" goals already passed.
(Won right after a cash-in, when nothing earns yet, they pay what Head Start gives, at least $500: the old run's income
would buy the whole new run at once.)

**Prestige (Stars):** Stars come from everything the mines have ever earned (`starEarn`, never bought cash):
`starsAt(E) = floor(10·((E / $100K)^0.066 − 1))`, and cashing in pays `starsAt(starEarn) + starOff − stars` (needs
at least 3), so each run has to go further than the last; each Star is +10% income for good and trophies give +2%
each. Cashing in closes every mine but Sunny Hollow, which starts again from Shaft 1, and keeps Stars, Star Powers,
helpers, trophies, goals, boosts, the bones and finished mines' 25%. From the first cash-in on, Sunny Hollow's Shaft
1 manager and lift operator come along for free (`freeCrew` in `core.js`; a save from before gets them as it loads),
so only the minecart waits for a driver. A ⭐ chip in the top bar shows the Stars held and turns into a pulsing "Cash
in xN" once cashing in would multiply income by `D.STAR_READY` (1.5) or more (`D.STAR_FIRST`, 2, for a player's
first cash-in: any sooner and they only play the first shafts again for little), with one "Time to cash in!" toast;
the Stars card shows income now → after, a bar to the next Star, whether it is worth it yet and from which
multiplier, what the new run starts with and from how many to how many minutes of play it takes to earn as much
again (`starAdvice`, `core.backMins`, `D.BACK`: by how many shafts the last run had; the first number is a scripted
player, the second about twice that, for people), and the Cash in button. The button opens a question first
(`askHtml`): "You keep" and "You start over", with this player's own cash, helpers and the names of the mines that
close; only "Cash in" there does it (a double tap doesn't answer), and it plays a white flash, a star shower and a
banner that counts the multiplier up.

**Star Powers** (`D.POWERS`, bought with Stars in the Stars card; spending never lowers the income bonus,
`core.starsLeft()` is Stars minus what was spent; each level costs `c0·g^L` Stars): Loyal Crew (6 levels: the lift
operator, driver and the first 1, 2, 4, 6, 8, 10 shaft managers of every mine work for free), Head Start (10: a run
starts with $500 up to $3e16; a level bought pays the difference into the run that is going on, and it is not
income), Brighter Stars (10: +1% per Star each), Greased Gear (6: lift and minecart +15% faster each), Strong Arm
(5: a tap pays at least 13, 16, 19, 22, 25% of a second of all income in place of 10, `core.handShare`: four a second
are x1.4 without it and x2 with all of it, on any shaft), Rich Veins (10: a gold vein pays 25% more each, from 2
minutes of income up to 7, `core.veinSec`), Haggler (5: shafts and mines 10% cheaper each) and Night Shift (4: one more hour
of away earnings each). All the others are at their top by about day 23; Rich Veins (3,000 Stars, then x2.2 a level) is
the one that lasts: a new level at about every cash-in, the last one around day 41. The card lists the finished ones last.

**Saving:** `Tycoon.store('motherlode:v2', 1, migrate)`, every 5 s and on `pagehide`/`visibilitychange`, with a
backup copy, export/import and reset in Settings; `MLCore.sanitize` cleans junk saves. `T.oneTab` lets only the tab
opened last save. When the browser won't store the save, a toast says so once and the menu keeps a "!" that points
to the save code; with storage blocked the game still runs.

**A save's age is read from the fields it has, never from `v`** (`ageOf` in `core.js`): `Tycoon.store` stamps `v: 1`
on every save and save code. Version 3 added `pow` (Star Power levels) and `starEarn`; an older save loads as it is,
with `starEarn` set to what its Stars are worth plus the run's earnings (so held Stars are kept and the next ones
start from there) and no powers. Version 2 added `fore {L, on, mode}`, `sup`, `plan {L, on}`, `mines[].brk`,
`lift.q`, `yard {L, pile, carry, q, boss, ab, cd}` and `gid` (the open goal's id, so goals added to the list later
keep players on the same goal; older saves are mapped by `OLD_GOALS`; `glen` is how long the list was, so a save past
its end stays as far past a longer one. Shafts 2 and 3 of the first mine have their own low prices, `D.SHAFT.first`).
A v1 save keeps its lift and warehouse
working: any mine that already had a shaft manager gets the lift operator and minecart driver for free, and ore that
warehouse workers were carrying goes back on the pile. `awayPaid` and `awayOwe` (December 2026) remember how much of
the last absence was paid, so putting the computer's clock forward and back doesn't pay the same hours twice
(`core.touch`).

**The longer game** (`bal: 2`, December 2026): a save without `bal` keeps every Star it holds and the ones it could
cash in that moment (`starOff` is how many more that is than the new curve gives), and the run it is in keeps the
old mine and shaft prices (`oldRun` 1, `old`/`oldG` in `D.MINES`) until it cashes in. `bal: 3` (December 2026) made
only Prism Deep dearer, to keep the long game as long after `D.FULL_ALL` and longer job prizes; a run begun under
`bal: 2` keeps its prices the same way (`oldRun` 2, `mid`/`midG`). The old 3D save `motherlode:v1` is not read.

**Away:** `Tycoon.away` with a 3 h cap at 50% (Idle Pro: 10 h at 100%, and 25% more on every sale, `D.PERK.pro`; the
hours its text names are `PRO` in `tycoon-shop.js`), paid only from what the managed parts make (a
mine with no lift operator or minecart driver earns nothing; everything with Auto-Run), once, with a welcome-back
card that says how long was counted ("3 h max", more with Night Shift), counts up and showers coins on Collect (the
big button, with the ad under it and quiet). A 2x boost keeps running while the player is away: it doubles the part
of the paid time it covers, is used up by that time only (hours past the cap take nothing off it), and the card says
how long it ran.

**Screen:** kept calm on purpose: one cash counter (with the shop's "+"), one goal box (`#goal`), one combined boost
chip, the ⭐ chip once the player has or can bank Stars, and the ☰ **menu** (top right, also Esc) that holds Stars,
Trophies, Mines, Settings, a sound switch (also the M key) and a link back to the Back Room. The Mines button shows
a "!" when another mine can be afforded. The dock (on a computer in the bottom left corner, beside the mine) shows a
button only once it is useful: Crew after the first hire, Mines from the 5th shaft or another mine (its place beside
Crew is kept from the start, `.wait`, so Crew never moves), Shop and the 2x boost only while the shop is open.
Toasts come one at a time (`D.TOAST`: 2.2 s each, at most 3 waiting, older than 6 s dropped) as small pills, placed
by `placeToasts` each time and while they stay: inside the top bar's band on a computer, just under the goal box on
a phone, always clear of the box, an open panel, a glowing crystal and a gold vein; none come while the dig is open, and on a low screen
(under 500 px) none under a banner, which lies over them: they wait, and one already up is said again (`backToast`).

**One box, two lines:** the goal, and under it (beside it with the phone sideways, when both fit) whichever matters
now (`secondLine`): a new dig until it has been looked at, the job or the bone you are in the middle of (its count
moved in the last minute), then a job, then a bone that waits. Never add a third line: put it in `secondLine`. When one
purchase does the goal (a manager, a shaft, the Foreman, a mine: `goalCost`), the bar fills with your cash, a computer also
shows the price, and the bar turns gold (`.can`) once you can pay. Clicking a goal about a helper opens the Crew card at
that helper with a ring round it (`openCrew(aim)`). The
lift's and the minecart's panels start with the dollars a second they move or sell, like a shaft's.

**Feel** (see FEEL at the top of `game.js`) comes in three sizes: small (every buy: the button squashes, a tap ring,
a tick that rises in pitch through a run of buys, eased floating numbers; levels or sales in quick succession at one
place are added up in one number, `payFloat`), medium (a milestone, a hire: a short
shake and a burst) and large (a new shaft, a new mine, a cash-in: the `#cine` banner, a flash, confetti, a bigger
shake). The banner of a new shaft stands in the rock left of the mine when there are 300 px for it (computers; `side` in
`cine`), so the shaft it is about stays in sight; on a phone it lies over the mine as before. With the device's reduced-motion setting on there is no shake, flash, confetti or pulsing button, and cards
and banners fade in. Shake is trauma-based and decays; confetti is capped at 260 pieces and drawn on two canvases,
`#fxb` under the panels and `#fx` over them, so it never covers a panel being read; coins fly on `#fx`, and on
`#fxb` while a card or the panel is open. The cash counter drops at once when money is spent and rolls up quickly
when it is earned. Off-screen slackers get one arrow up and one down with a count. Every level button (shafts, lift,
minecart) looks the same: the level on top and its output or name under it.

**Settings:** graphics Low/Medium/High (Medium by default on touch screens), sound and music volume, number format
(letters or scientific), language. The letters after T (1aa = 1,000T) are explained once in a toast, when the cash
or the goal gets there (`set.abc`), and always in Settings and, once they show up, in Mines (`LETTERS`).

**Cards that keep up:** the panel, Crew, Mines, Stars and Today's jobs are kept fresh by `Tycoon.menu` (`fill`,
`refreshCard`; `openModal`'s fourth argument is the function that says what the card shows now), so no button is
ever replaced under a finger; a new `data-` attribute on such a button belongs in `IDS` in `../tycoon.js`.

**Touch:** drag scrolls the mine with inertia, a tap digs, wakes, sends a trip or opens a panel; on a phone the
panel is a bottom sheet and the dock moves to the side in landscape, where the panel's Upgrade button stays on
screen while the rest scrolls; a fade at the panel's bottom edge shows there is more below; checked upright from 412×785 down
to 320×460 (what Safari leaves of an iPhone SE) and sideways from 932×382 down to 568×268, with the notch. **Sideways
(`LAND`, from `Tycoon.low()`: wider than high and at most 500 px high; the CSS uses the same test, never the height
alone)** the lift's and the minecart's buttons stand beside the rails instead of above them (`place`, `UPRIGHT`,
`SIDEWAYS`), the camera starts at the hut's roof so two shafts are in sight, and `EL`/`ER` keep everything clear of the
notch. Every finger taps for itself (`fingers`): two thumbs drumming count twice, and only the first one down scrolls. Desktop: wheel scrolls, arrows/PageUp/PageDown/Home move, C opens the
Crew, M mutes, Esc closes.
In a short window the words on the lift's and the minecart's buttons are drawn larger, up to 1.5 times (`levelButton`). When
they no longer fit beside the arrow they take the whole width and the arrow moves up beside the level.

**Dev switch:** `?dev=1`, only on localhost or in an automated browser, folded into a small "dev" tab (+$1K, +$1M,
x1000 $, Skip 1h, Away 2h, a 2× boost, Mid game, Slack!, Helpers, Crew all, +50 ⭐, Star ready, Deep, Hands, Reset,
perk toggles including `mega` and `crew1`–`crew3`).

**Shop:** the gem Shop button in the dock, a "+" next to the cash and a glowing 2x button with its timer, all
`data-tycoon-shop` and hidden until `TycoonShop.available()` (see "Tycoon perks" under `cosmetics.js` below); passes
are `x2, auto, speed, storage, offline, lift` plus the shared `mega` (another ×2 on sales, ×4 with 2x Profits) and
`crew1`–`crew3` (Auto-Run runs every part with no managers and stops slacking; Express Lift: a gold cage with double
capacity; Deep Bins: crates, pile and minecart hold double). Auto-Run also adds 60% to every sale, Express Lift and
Deep Bins 20% each, and each Extra Hands 15% (`D.PERK`), because capacity alone adds nothing while something else is
the slowest part.

**Looks** (`js/looks.js`; see Looks under "Tycoon perks" below): 15 outfits, minecarts, mine colours and pets, drawn
through `MLArt.look`; they are the items of `../shop/catalog/motherlode.js`, not on sale yet.

**Instant buy:** when the open panel's upgrade is unaffordable it shows "⚡ Buy now 🥭 18" (`TycoonShop.quickOffer`),
and so do an unaffordable Build sign (a pink tag under it; tapping the sign asks), an unaffordable mine in Mines,
and an unaffordable manager, hired hand or helper in the panel and the Crew list; none of them shows until the
player has hired managers for two shafts, or is past that point in any other way (`core.settled`);
`TycoonShop.quickBuy` buys the smallest cash pack that covers the gap and the game then completes that purchase (the
same number of levels, the shaft or the mine).

**Rewarded ads** (`../tycoon-ads.js`, loaded after the shop and attached with the same core): a bright "2x for 3
min" button (with the ads left today) and a "Free cash" button, both marked AD, `data-tycoon-ad` and
`data-no-ad-refresh`, bottom right on a computer, at the end of the dock on a phone and bottom left sideways, hidden
while a panel is open; and "Watch ad: +25%" on the welcome-back card when `TycoonAds.ready('away')`; the free cash
is sized from what runs by itself right now, without boosts (`core.cashFor(s, true)`). While an ad plays the game
pauses its loop, ignores input and mutes. `window.Motherlode = {core, save, store, openPanel, openCrew, openStars,
openMines, cine, …}` and a `tycoon:ready` event.

**Today's jobs** (`js/jobs.js`, on the shared `../tycoon-jobs.js`; saved in `jobs`): three small jobs a day, picked
from 17 (crystals in the rock face, nuggets dug by hand, lift trips and minecart runs hurried along, sleepers woken,
manager powers used, parts levelled up; a job is half a minute to a minute, at most 50 taps or 12 hurried trips, a
third or less of what it was until December 2026; one begun in an older save shrinks and keeps its share: SIZES in
`js/jobs.js`), as the second line of the goal box (`#jobLn`) and a card (key J, or Settings). They begin after 20
minutes of a new game. On a day with a crystal job one crystal glows in the rock of a shaft of the mine on view
(`core.crystal`); five taps on that shaft crack it, and the next one shows in another shaft. It pays nothing itself.
Only the player's presses count, never a manager, a hired hand, the foreman or time away. Each job gives **three
minutes** of x2, as an ad does, and all three a tenth of the Stars the next cash-in would give, at least 1 (what
longer boosts do to the pace is at the top of `js/jobs.js`).

**Tests:** `node e63334287a3deaa3/motherlode/test.js` (over 540 checks, including gold veins, what a cash-in gives, keeps and says,
the Foreman's four rules in the very situations that used to go wrong, today's jobs, the dig (when bones come, the
order of its three jobs, that every bone can be done, how long one takes, the save), a finished mine's 25%, the goal
box and where toasts go, a tune per mine, every bone drawn, a save's age through the real `Tycoon.store`, boosts
while away, clock changes, goals with Auto-Run and when Buy now may show, hired hands, their cap and passes, Mega
Profits, the Star curve and old-save migration, every Star Power, the deep mines and income shares, and the mines'
rules, each pass's own part, the Golden Headframe, a save from before the longer game, and a "long game" bot that
makes three 12-minute visits a day, free and with every pass, and checks how many days everything takes, that there
is always something to press and that the newest mine carries the income; it prints the pacing of a bot player:
first sale, each manager, each shaft, each helper bought, slacks woken, and the long game). Messages (`toast`) wait
while the welcome-back card or the dig is open. On a small phone held sideways the goal box takes the whole top row
between the money and the Stars.

**Thumbs and small letters (24 December 2026):** the mine shrinks to fit a small screen but thumbs do not: a button in the
mine takes a tap at least 42 px across (`addHit`), and the words on the level buttons grow by up to half (`px`). The Crew
badge counts the slackers of the mine you are in, as the card and the arrows do. The dig is drawn at 1.25 on Low.
- **Pictures and text on a computer.** The little pictures are drawn (`../tycoon-icons.js`, notes in
  `_docs/site/tycoon-icons.md`): the texts hold emoji, `pic()` in `game.js` swaps them in HTML and `A.text` on the canvas.
  With a mouse and 1000 × 600 or more, nothing in the HUD is under 16 px but the marks on the ad button, and the cards are
  a fifth larger (`zoom`); the side panel too from 820 px high. "+$" at one place adds up while the last one is still low
  (`payFloat`), and a coin gets small and pale before it crosses the cash number.
