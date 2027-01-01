# Groundbreaker

`e63334287a3deaa3/groundbreaker/` · [All notes](../../README.md)

Groundbreaker (**open to everyone since January 2027**: a Back Room card in the Fighting section, a phone row, the typed
address ascoding11.com/groundbreaker and a public page, `play/groundbreaker/`; the preview gate is still at the top of its
`index.html`, switched off with `window.GB_PREVIEW = false`), a single-player third-person story action game in five chapters (three.js r187 with
`../autores.js`; no Firebase, no ads). Rafa Castellan, 19, gets his grandmother's strength on a bus, learns to fly
by crashing, and finds out what the city's best-loved hero has been paying to keep it safe.

**It is an original story:** it was asked for as "like" a well-known superhero show, and only the feel is meant
(weight, late powers, a hard betrayal). Never add that show's names, costumes, colours, scenes, lines or drawing
style. No gore, swearing or sexual content. Read its `DESIGN.md` (story, powers, city, look, what was decided and
why) before changing it.

- **Files:** `js/` has one file per system, all on `window.GB`, each with its use written at the top: `core.js` (all
  the numbers in `GB.TUNING`), `lead.js` (his body), `stand.js` (how he stands about and squares up), `hero.js` (moving, flying, hitting, going down and getting up), `foe.js`, `city.js`
  (buildings that break cell by cell), `map.js`, `cam.js`, `ink.js` (the drawing style), `stage.js` and `chapter.js`
  (scenes, tasks and save points), `lines.js` (every spoken line), `es.js` (Spanish), `touch.js`, and
  `js/levels/c1.js` to `c5.js`, one a chapter. The engine began as Agent 00X's and Stormrig's; the copies are its
  own, so a fix in one doesn't reach the others.
- **The lead is built in code** (December 2026; `js/lead.js`, `tests/lead.js`): the owner wanted a comic-book hero in
  the lead, so Rafa took over from Ines. No model file: a few dozen soft shapes, one for each muscle, are melted
  together and a net is laid over them while the game loads (about half a second), in three levels of detail (fewer
  triangles on a phone), on the same skeleton as everybody else, so every move fits. The suit, the crack, his face and the
  T-shirt and jeans he starts in are drawn by the shader from where a point sits on the body at rest. `face1` in `hero.js`
  drives his eyes, brows and mouth and lights up the crack. Change a shape there, then look with `tests/film.js`.
- **Little talk** (December 2026): the owner asked for less story. About 200 short lines in all; when one is added,
  take one out.
- **Skipping** (December 2026; `S.begin(id)` in `js/stage.js`, `js/recaps.js`, `rush` in `js/main.js`, `tests/skip.js`): in
  a scene, one press of Space (Use, Skip on a phone) leaves a slide with a title and two lines while the world waits; the
  next press plays the rest behind it as fast as it will go, so everything a scene sets up still happens. A new
  scene needs an id and a recap if anything in it matters later. A scene ends where he must act: `S.hold`, `S.play()` and
  `S.end()` stop a skip. Fire goes on to the next line. A front page can be put away with the same press.
- **Saved** in localStorage only: `groundbreaker:save` (chapter reached, save point, best times) and
  `groundbreaker:settings`. Both are this browser's; neither is in the account's list yet. It is in
  `OWN` in `../keepsave.js`, so an old tab never saves over a newer one. `../stats.js` counts play time with its board off
  (`data-board="off"`): best times live in the browser, so they could be made up. The title screen links to `CREDITS.md`,
  which the 100STYLE walks need (CC BY 4.0): keep the link. Behind the title stands `preview.jpg` (`#screens:has(.ttl)`
  in `game.css`), because there is no title level yet.
- **The place in the story** (December 2026; `placed`, `begun`, `ended` in `menu.js`, `tests/saves.js`): `cpc` and `cp` are
  where Continue goes, and only the story's own run moves them: Continue, Begin, Start again, the chapter it is in, and the
  furthest one while it is unfinished (once the story is done, whatever was played last). Begin that chapter again and it has two places, the story's (`cp`) and the furthest (`at`): "Carry on" in the Chapters list opens the story's, and "From your furthest save point" the other. Every other chapter keeps its own place in `at`, so playing an older one again takes
  nothing away, and the Chapters list, Next chapter and Continue ask whether to carry on or start over when a chapter has one. Nothing is written before a run's first save
  point, so a wrong tap loses nothing. `ct` and `tm` are the seconds up to those places: a best time counts the whole run, also
  over a reload. `at`, `ct` and `tm` were added to the old format; a save without them opens where it did, and gives no best
  time for the run it was in the middle of.
- **Rules worth keeping:** down is not out (hold to get up, four times a save point on Normal, each a little
  stronger); Marisol never throws a punch; anything a player must land on or stand under is `tough: 9`, so it can't
  be broken (chapter 1's roofs once could, and there was no way on); Ctrl is never a control.
- **Camera** (December 2026; `js/cam.js`, `tests/camera.js`): it sits behind him, out at the shoulder, and has the last
  word on where it is every frame: off every wall, nothing between it and him (a lamp post may pass), under a bridge and not
  on top of it. With a wall at his back there is no room behind him, so it goes to where his head is and he is not drawn
  (`P.actor.root.visible`; a scene that hides him must use `actor.setVisible`, which the camera respects).
  He is hidden while the camera is within about a metre of his head or his middle (looking steeply up from the ground puts it by his feet). `tests/camera.js` plays each chapter from a seed, so a failure can be played again exactly: `SEEDS=11 node tests/camera.js 1 bot`. The seeds in `MORE` once failed and are always played too.
  **It checks him, not only the place it looks from**: a hard blow leaves that place (his body plus the lag plus the shoulder) up to 2 m to his side, and a wall's edge can stand between the camera and him while the way to that place is clear. When his middle and his head are both hidden (`hid`), `tight` draws that place in to him, and it stays in for as long as the place further out would lose him again. Checked by chapter 3, seed 30.
- **Walking inside a broken-open building**: once a building has a hole in it, `W.move` (`js/world.js`) asks the building which cells still stand (`BP.wall` in `js/city.js`), as flying already did. Before, it was one solid block to anyone on foot, so smashing down into one flung the hero up to 6 m sideways into its outer wall. Checked in `tests/fight.js`.
- **How it handles** (December 2026; `TUNING.hero` in `js/core.js`, `js/hero.js`; `tests/feel.js` has a limit for each):
  quick to answer, heavy to stop. Full pace in the air in under half a second, cruise in under a second, about 20 m to
  stop from cruise. Jump, Dodge and Punch pressed while he is still landing or finishing a blow are kept until he can.
- **How bodies move** (December 2026; `tests/moves.js` has a limit for each, `tests/film.js` makes strips to look at):
  every blow winds up, lands with the hit, carries on past the mark and comes back to a guard. On the ground they are
  captured moves taken from MotionKit by `tools/moves/bake.js` (`right`, `left`, `haymaker`, `lunge`, and the landings
  `absorb` and `absorbRun`); in the air they are poses run by `Poses.strike`, hips and back first and the arm after them.
  A blow done as a pose can name the one it goes on to (`S.show.out`), so nobody stands frozen at the end of it, and how far the arms
  carry past the mark (`S.show.arm`, .8 if not given). The clap uses both: the fists meet, then his own blast throws the hands apart.
  In `MOVES` (`js/chars.js`) `hit` is when the game deals the blow, `go` where the wind-up ends, `step` that the clip has
  its own stride (nothing may hold the feet), `soft` that walking off ends it early. A move fades under the next one; do
  not drop it, and that includes the ones made in code (`proc`: the jump, the landing, getting up). Dropping a landing whole when a punch
  cut it short threw his hips up 18 cm in one frame (`tests/moves.js`, "a blow straight out of a landing"). When the hand that strikes is the one that has just struck (the `right` after the `haymaker`),
  `AP.move` gives it `tin` .12 to .14 s instead of its own `in`, or the arm is yanked back faster than it punches
  (`tests/chain.js`, strip `combo4`); the blow still lands at the same time. More than .6 m up the legs are left alone, or they kick at a street far below. Each blow of the Tally
  has a wind-up of its own (`ACTS` in `js/foe.js`), so it can be told what is coming.
  The two charges, the crouch before the big leap (`act.coil`) and the held haymaker (`act.hayWind`), must never freeze:
  each has a first, a loaded and a strained pose (`coilA`, `coil`, `coilD`, `coilE`; `hayWind`, `hayLoad`, and `hayAir`
  with nothing under him), driven by how full the charge is, with `gust(..., .5)` for the strain so it can't go quiet.
  On the ground the wind-up's strain leaves the legs alone, or the planted feet slide.
  The long moves never hold one shape: the dive curls, throws open with both fists cocked behind the head and works
  the arms and legs all the way down, tipping further over the faster it falls (`act.slamFall`). Anyone knocked away is
  thrown about by it (`Poses.gust`, `knockB`), then folds up and swings the feet under before opening out (`catch` in
  `js/hero.js`, `f.catchT` in `js/foe.js`; looks only, control comes back when it always did). In `js/foe.js` `f.flungT`
  is the game's own countdown to getting up: never use it to time a look, `f.tossT` is for that.
  Let go on the ground, the held haymaker goes from the pose he is in straight to the blow landing (`actor.loose(S.mv, act.hayWind)`
  in `hero.js`, `m.from` in `chars.js`): the `lunge` clip starts with the fist at the hip, so without it the wound-up fist dropped
  .6 m and came back up in two frames. `tests/moves.js` checks it after a short hold and a long one (`r.loose`).
  The haymaker let go on the ground must not freeze where it lands: `lunge` has `thru: 'hay'`, and `actor.thru` in `hero.js`
  carries the fist on across him, turns the chest after it and brings him back up to guard (`PO.hayThru`, `PO.hayUp`). It is
  only how he looks after the hit: when it lands, its reach, damage and length are the move's own. A move without `thru` is untouched.
- **Enemies glide, so their feet read the ground, not a walking speed.** Nothing sets `st.speed` for an enemy, so the foot locks
  measure how fast he really moves over the ground: past walking pace the feet come with him, and in a dash (up to half a metre a
  frame) they ride along whole. The feet pass fades in and out (`_near` in `chars.js`) as he floats more than about half a metre up or
  goes far away. Switching it in one frame made hips jump about 30 cm (`tests/hips.js` checks it).
- **A raised foot is planted where it comes down.** The lock lets go of a foot the pose lifts about 20 cm. As it came down again the lock took it back to its old
  place on the ground in one frame: up to 20 cm on the collector, whose feet are high while he winds up. Now that place moves with the
  foot while it is up. A step also starts from the height the foot was held at, not from the pose's (it dropped 12 cm in a frame).
  `tests/hips.js` has no fixed seed, so it only caught this about once in six runs. Over the same 49 fixed seeds the worst jump went from 17.7 cm to 7.7.
- **Touching the floor.** The landing's own move (`absorb`, `absorbRun` in `js/chars.js`) comes in over a tenth of a second, and a planted foot is
  never left hanging over the floor (only above standing height: a foot that stands is left where it is): a foot is often planted a frame or two before the body arrives, still in the air, and used to
  hang there until the next step (`tests/land.js` checks both).
- **Leaving the ground:** the jump's pose takes over in .13 s (`in` on `jump` and `jumpUp` in `js/chars.js`). At .06 s a hand and the
  trailing foot snapped 40-47 cm in one frame at the end of a run. The jump itself starts just as soon (`tests/takeoff.js` checks both).
- **Stopping from a run:** his body stops in about 11 frames from 5.6 m/s, but his legs used to walk
  on underneath it, so his feet slid 50 to 100 cm on the spot. Now the braking step (`halt` in
  `js/chars.js`) has the legs too, not just the upper body, and the foot lock goes by how fast he
  really is, not by the eased running weight. The step fades in over .13 s: faster snaps the foot, slower lets it slide
  (`tests/feet.js` checks both).
- **Turning straight back at a run:** the body used to spin round on both feet and drag them 33 to 177 cm. `about` brakes with
  the legs too now, and when the body turns `actor.pivot` (`js/chars.js`, times in `PIVOT`) keeps the front foot planted where
  it is in the world while the other steps round; then the run starts again at the point of the stride that fits. He is running
  the other way just as soon as before (22 frames). Both feet are off the floor for about 7 of the 17 frames after the turn: that
  is the run's own flight (9 in a straight run), not a fault (`tests/feet.js`).
- **A small jump.** The captured hop barely moves the arms and legs, and the captured running jump holds both arms straight
  out, so `actor.jumpShape` (`js/hero.js`) is laid over them by how far along the arc he is. From standing: one knee driven
  up while the other leg trails, one arm forward and the other out, legs reaching for the street. Keep the two sides different:
  with both sides the same he looked like a puppet (`tests/moves.js` checks the feet). At a run, only the arms: driven like a runner's, then swapped for the next
  stride. It is mixed in inside the move (`js/chars.js`, `proc: 'jump'`), because a layer can't do it: `actor.layer` poses are
  drawn first and the moves cover them.
- **Flying.** Nothing in the air holds one shape. Straight flight and the boost each have two ends of a gust to drift
  between (`cruiseB`, `boostB`), mixed by `blown()` in `hero.js`: the back, each arm and the legs have a gust of their own, about one a second.
  The legs scissor from the hip between the two ends (a thigh going forward while its shin goes back leaves the foot where it was).
  `tests/moves.js` flies ten seconds of each and checks how long one shape is held and how far each hand and foot goes. Hanging still has three:
  `hang()` in `hero.js` carries him from `hoverB` through `hover` to `hoverC` on a gust each for his trunk, his left arm, his right arm
  and his legs, so they are never all at rest together,
  so he really reaches both ends (the .6 given to `gust` there leaves out its small swings, which used to leave him nearly still
  for a few seconds now and then). A story scene that hangs him in the air sets `P.pose = 'hanging'` for the same drift, never
  one of those poses by itself, which holds him like a statue (`tests/moves.js` measures both over 10 s). The climb from a
  hover (`swept()`) and the wind on a turn (`blown()`) work the same way: one shape laid over another on four separate gusts. Never put
  `M.smooth` round a gust, it flattens both ends and he stops there. After a hard landing with nobody about he dusts himself off: `DUST` in
  `hero.js` is handed to `actor.next` once, at `touchdown`, and is dropped if a foe comes or he moves. Never
  change the rate given to `gust` while it runs, or it jumps: speed up `S.wind` instead. Steering leans the arms first and
  the legs about a sixth of a second later (`flying` in `js/hero.js`). Plain flight has one arm ahead; the boost has both arms
  swept back, so the two can be told apart. Straight up has its own shape (`climbA`, `climbB`). Pulling up from speed leans
  back against it, then folds his chest over his knees (`brake`, `brakeB`, `overK`) and has him upright by 3/4 s. The last
  of the speed takes another second to go, and `brakeC` then `brakeD` carry him through it, picked by how fast he still is and
  not by the clock (`haltK`): one arm drops while the other is still held out, one leg trails, then he rocks back. In a pose,
  `back` above 0 folds the chest forward. A staggered enemy folds over, then lurches once to catch himself (`slumpA`, `slumpB`).
  The boost and the climb once went missing for a while because the line that turned them on sat at the end of a `//` comment;
  `tests/moves.js` now checks that each looks different from plain flight and the hover.
- **Setting off and stopping short** (December 2026; `speedBlend`, `MIX` in `js/chars.js`, `tests/moves.js`): the band of speed
  between a walk and a run is narrow, and anyone braking crossed it in one frame, so the arms jumped from one to the other. The
  mix now moves at most `MIX` of a change a second. The furthest a hand or a foot jumps in one frame went from 40 cm to 3 cm.
- **Two blows from two sides** (December 2026; `AP.flinch` and `AP._legs` in `js/chars.js`, `tests/moves.js`): a blow pushes the
  hips on two springs, one sideways and one forward. It used to be one spring and a stored direction, so a second blow from the
  other side turned the hips round in one frame and the feet jumped up to 44 cm. The Tally fly, so a blow swings their legs in
  the air; the swing goes as they come down to the street, or both feet left the ground behind a standing man.
- **Blow after blow in the air** (December 2026; `AP.cut` in `js/chars.js`, used in `blow` and the rush in `js/hero.js` and in `set` in
  `js/foe.js`; `tests/moves.js`, `tests/film.js` strip `airCombo`): the hero's air blows and the Tally's poses are layers drawn
  straight from a function, so a new blow over an old one, or a new state over an old one, used to appear whole in one frame.
  `actor.cut(layer, seconds)` makes a layer ease to its new pose from the last one it showed: call it whenever a layer's pose
  changes at once. The furthest his hand or foot jumps between blows went from 1.47 m to .22 m, theirs from 2.04 m to .70 m. The blow
  itself is left out of that measurement: a fist really does travel half a metre a frame.
- **Blow after blow on the street** (December 2026; `punch`, `rush` and the rush's arrival in `js/hero.js`, `m.quick` in `js/chars.js`;
  `tests/moves.js`): the furthest a hand or foot jumps in one frame went from .96 m to .43 m, the blows themselves included. Three causes:
  reaching the enemy skipped the rest of the wind-up (now it is played through quickly, in .05 to .08 s, by `m.quick`, and the blow lands
  that much after he arrives instead of .035 s); a punch thrown in the air still held the last ground punch in `S.mv` and wound it back
  (`punch` now lets go of it); and the two big swings went out in .06 s (now .09 s). In the air chain the damage still comes as the swing
  starts, so there the fist arrives .13 s after it, not .08 s.
- **Taking the blows on the street** (December 2026; `_takeBlow` and `_legs` in `js/chars.js`, `down` on two layers in `js/foe.js`;
  `tests/moves.js`, `tests/film.js` strip `foeCombo`): the furthest an enemy's hand or foot jumps in one frame went from .73 m to .44 m,
  with half as many jumps. Two causes. A blow kicks the chest over in one frame, and the arms and legs copied it at once; now they follow
  a second, slower spring (`HARM`), so the chest goes first and the limbs trail it. And someone thrown on his back, or lying there, still
  had his feet held to the street and then let go; a layer marked `down = 1` (`knock` and `flat`) lets go of them as it fades in. Mark any
  new layer that takes a body off its feet the same way.
- **Standing about and squaring up** (December 2026; `js/stand.js`, `tests/moves.js`, `tests/film.js` strips `idle`, `square` and
  `circle`): Rafa has a stance of his own (`standRafa` in `js/poses.js`) over the captured idle, and near an enemy a boxer's guard
  (`guardRafa`): side-on, knees bent, both fists up by his chin. The numbers are `WAY` in `js/hero.js`. He breathes, moves his weight and
  keeps it there, looks about, and now and then does a habit (a captured clip, for which the top half of the stance makes way). A blow
  takes the guard to nothing at once and it comes back after; in it he keeps his eyes on the enemy and looks about only when nobody is near; it is off in the air and at a run. Bosses have no `actor.stand`; the Tally have their own way (next line).
  A pose with bent knees needs its `p` lowered to match, or both feet hang over the street: `tests/moves.js` measures that.
- **How the Tally hold themselves** (December 2026; `f.way` in `js/foe.js`, `tests/foes.js`, `tests/film.js` strips `foeAir`, `foeGround` and
  `foeCome`, with `Clerk` or `Big` behind for the other two): each kind has five poses in `js/poses.js`, `<kind>Air`, `Air2`, `Street`, `Street2`
  and `Fly`. It drifts between the first two (or the street pair) and never repeats, arms and legs on their own time, and leans into `Fly` by how
  fast it comes at you, on a spring. The collector is upright and patient, the clerk thin and hunched over its sums, the assessor broad with its arms
  out. A blow winds up from wherever that has got to; when the blow lands is not touched by any of it. Knocked away, they curl up and swing their feet under them. An enemy that starts on the street stays on it, also while it backs away from you; it takes off only to come up after you.
- `P.place` puts him somewhere without `P.setMode`, so anything a jump switched on must be switched off there too (`S.hop`). Until
  December 2026 a retry in the middle of a jump left the jump pose on for good.
- **Hitting harder** (December 2026; `tests/fight.js` has a limit for each): Punch at somebody up to 40 m off that he is
  looking at and he is on them in a quarter of a second (`C.far`, `rush` in `js/hero.js`; never through a wall, never at
  a peaceful stray). The big blow goes where he looks: up, down into the street, or away. A punch in the last part of
  their wind-up meets their blow and beats it (`meet` in `js/foe.js`). Thrown at a building he goes through it
  (`knockV`). Somebody already beaten is finished by the next blow, wherever they are: they used to be punched on out
  of the town. A body hit gives way from the side the blow came from (`HITS`, `AP.flinch`).
- **He can always be seen**: dust and light between the camera and him, or whoever he is after, is cut away in the
  shader (`F.clr`, `gapAt` in `js/fx.js`). The biggest blows are drawn in two inks for a frame (`F.ink`): once a second
  at most, never with flashes off.
- **A tap of Jump is a jump** even once he can fly: up and down again (`S.hop`). Jump again in the air, a blow or the
  edge of a roof, and he stays up. It used to leave him hanging 3 m over the street.
- **Fights are fair** (December 2026): a handful of chalk counts as one blow, somebody who has been thrown is not hit
  again until half a second after they can move, foes far away come back faster the farther they are, and a foe out of
  the picture has an arrow. When nobody is near, the nearest one left is marked with its distance (`foes` in `js/hud.js`).
- **The Tally's blows keep moving** (December 2026; `L.blow` and `own` in `js/foe.js`): the wind-up goes on gathering until
  the blow leaves, and afterwards nobody stands like a statue. The pulling line is hauled in with one hand and then the other
  (`PO.haulR`, `PO.haulL`, for as long as `HAUL`), any other blow is drawn back to a guard, the body first and the arms after,
  and then the foe rocks past the guard and catches himself (`way.rock`, a spring: quick for the clerk, slow for the assessor;
  on the street the feet stay put). The strike sets off from the last pose of the wind-up (`wound`), which goes past the drawn pose,
  and a blow cut short by a hit keeps its last pose (`kept`) while it fades, or the hand jumps in one frame.
  This is only how it looks: the warning time, the damage and the length of the recovery
  are the same as before, and `tests/foes.js` fails if a shape is held for more than a quarter of a second.
  The levy lands with the chest leaning in, so both hands are nearly at full stretch when the line reaches you, and only then rocks back into the pull (`haul` in `js/poses.js`; leaning back as it lands leaves the hands short, and `tests/moves.js` checks it).
  Staggering, throwing or flooring the one who drew the line cuts it, and with it the palm that would have followed (`f.levy` in `js/foe.js`). The line is drawn from the enemy's own `draw`, which runs before `FX.update`,
  so the ribbon list in `js/fx.js` is emptied after it is handed over, never before: until December 2026 it was emptied first and the line pulled you without ever being seen. `tests/foes.js` checks both.
- **The Tally never freeze between blows** (December 2026; `own` and `pair` in `js/foe.js`, `collectorFly2` and the like in
  `js/poses.js`): each kind has two poses for flying at you, hanging in the air and standing in the street, and drifts between
  them. Back, left arm, right arm and legs each drift on a clock of their own, so there is no moment when all of him is still.
  On the street the weight goes from one foot to the other: the hips move and the legs are worked out so the feet stay put.
  Only how it looks: speed, aim and blows are the same. `tests/foes.js` fails if one shape is held for longer than .6 s flying
  or .9 s waiting, or if a foot slides more than 3 cm.
- **Chasing a foe he knocked away** (December 2026; `CHASE`, `stepChase` in `js/hero.js`; `tests/chase.js`): the blow is picked
  before he gets there, so the arm drawn back on the way is the arm that hits. It starts early enough to land as he arrives.
  Each blow has its own stopping distance (`near`), and he rears up out of lying flat (`rear`), or the fist would go into the
  ground. If the chase is called off the arm comes down at once.
- **Someone thrown while still dizzy** (December 2026; `hurt` in `js/foe.js`; `tests/dizzy.js`): the staggered pose runs on `f.t`, and a throw sets `f.t` back to 0 without going through `set()`, so the pose was gone in one frame with the feet up to 0.68 m away. The throw now holds the last pose and fades it (`a.cut(L.brake, .24)`). Anything else that sets `f.st` and `f.t` itself needs the same, or should use `set()`.
- **The sign at the end of the first flight** (December 2026; `flight` in `js/levels/c1.js`; `tests/goals.js`): it is built on a roof
  that has 70 m of open air in front of it, because the last three marks are one straight run at it. Until then any roof would do:
  the sign stood 34 m behind a tower, the last mark hung inside that tower, and the marks before it turned back on themselves. The test
  bot lets go of him while a chapter is flying him (`P.auto` without `bot`), or he would never reach the sign.
- **An arm with a long way to turn** (December 2026; `A.turn` in `js/anim.js`, a layer's `way`): when two poses of a joint are
  almost half a turn apart, the short way round can change sides while they are being mixed, and the hand jumps half a metre in
  one frame. The hero's blows keep to the side they set off on.
- **Walls count for the Tally too** (December 2026; `look`, `route`, `follow` in `js/foe.js`): five times a second a foe who is
  coming at you checks whether he can see you. If not, he finds the shortest way to somewhere he can (round a corner, level
  with you, or up over the roofs) and goes there. He starts no blow until he sees you, and a palm, a stamp or the pulling line
  never reaches you through a wall. The one exception: close by, with no way round for 2.5 seconds, he may stamp his way
  through the wall, which breaks it. They used to lean on the far side of a building and hit you through it. Chapter 3's
  and 5's scripted people (`ai`, `quiet`) are left out.
- **Speed** (December 2026; `tests/speed.js`): every shader is made while a chapter loads. Whatever a chapter makes
  later (a foe, a sign, a ring) puts a tiny one of its own in `R.early`, or the game freezes for a moment when it first
  appears (on a computer its shadow has a shader too: that is made with it). The ground, the sea and the sky are drawn last (`renderOrder` 4, 5, 6; the stars in chapter 4 are 7), so only
  what shows of them is worked out. A foe's plates are cut once a kind and shared (`GB.wear`), and a person, sign or foe
  that leaves lets go of its textures (`dispose`).
- **Sharpness on a phone** (December 2026; `dots` in `js/render.js`): Low on a phone draws about 620,000 dots whatever the
  screen (it was .85 of the page's points, 717 by 331 on its side, and looked it). `../autores.js` takes from that where it
  is too much. Choosing another Graphics setting opens a fresh page and comes back to the save point (`Menu.keep`).
- **On a phone** (December 2026; `tests/page.js` checks all of it on the real page): the sound stops while the page is
  out of sight or a menu holds the game, and is asked for again when you come back and at every touch until it runs
  (iPhones stop it by themselves for a call: `A.hold` and `back` in `audio.js`). If the phone takes the graphics back
  the game stops and says so; mostly they are given back and it goes on where it was, else "Carry on" opens a fresh
  page at the last save point (`N.lost` in `menu.js`; `groundbreaker:back` in sessionStorage, read once). A fault in
  every step, or in a chapter's own script, brings up a page that leads back to the save point (`N.jammed`). On touch
  screens `place()` in `hud.js` lays out the words at the top one under the other, clear of the notch, the pause
  button and the thumbs; a new thing on the display goes in there too, or keeps to `Hud.safe` (the notch's sizes).
  What the screen calls a button is what the button says (`Touch.says`).
- **Where** (Tab, d-pad down, a button beside pause): shows the goal again and turns the view to it (`Hud.where`).
- **Words:** voices are computer-made and in English only; Spanish has subtitles, menus and tips. After changing a
  line in `lines.js`, change `es.js`, run `node tests/es.js`, and make its voice again with `tools/audio/voices.py`.
- **Tests** (`tests/README.md`): a bot plays each chapter from start to end card. Measured at Medium: up to 142 draw
  calls and about 400,000 triangles a frame. Not yet checked on a real graphics card, on loudspeakers or on a real
  phone. Outside assets and licences: `CREDITS.md`.
