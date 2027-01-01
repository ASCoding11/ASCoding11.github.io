# Threeline

`e63334287a3deaa3/threeline/` · [All notes](../../README.md)

Threeline (**open to everyone since January 2027**: a Back Room card in the Parkour section, a phone row, the typed
address ascoding11.com/threeline and a public page, `play/threeline/`; the preview gate is still at the top of its
`index.html`, switched off with `window.TL_PREVIEW = false`), a
single-player third-person story action game in five chapters (three.js r187 with `../autores.js`; no Firebase, no
ads). Three people in three versions of one city, Marlow (brick and trams), Dez (rain and neon) and Pip (glass and
gardens), can each throw a *line*, a living cord to swing from; the first three chapters are one each, then the
cities are sewn together and you change between them at once while the other two fight beside you. A free-swing mode
has any of the three in any city.

**It is an original story:** it was asked for as "like" well-known films about a swinging hero, and only the feel is
meant. Never add masks, webs, spiders, wrist shooters, a red-and-blue suit, or those films' people, villains,
scenes, lines, faces or voices. No gore, swearing or sexual content. Read its `DESIGN.md` before changing it;
`CREDITS.md` lists every outside asset.

- **Files:** plain scripts in `js/`, all on `window.TL`: `body.js` (moving: the pendulum, wall runs, dives; every
  number is there, and `tests/sim.js` checks it without a picture), `lines.js` (what a line may hold: only real
  walls and beams), `hero.js`, `flow.js`, `stand.js` and `holds.js` (how the body follows on, stands about and climbs), `fight.js`, `foes.js`, `machines.js` (bosses), `mates.js` (the other two), `geo.js`
  and `city.js` (buildings: one material, a block to a draw), `street.js`, `cam.js`, `kit.js` and `levels/base.js`
  (what chapters are written with), `script.js` (every spoken line), `recaps.js` (what a skipped scene comes down to), `es.js` (Spanish), `sound.js`, and
  `levels/ch1.js` to `ch5.js`. The renderer and animation began as another of the site's games; these copies are its
  own.
- **Saved** in localStorage only: `threeline:save` (chapter reached, save point, best times) and
  `threeline:settings`. Neither is in the account's list yet. It is in `OWN` in `../keepsave.js`, so an old tab never saves
  over a newer one. `../stats.js` counts play time with its board off (`data-board="off"`): best times live in the browser,
  so they could be made up. The title screen links to `CREDITS.md`, which the 100STYLE walks need (CC BY 4.0): keep the link.
- **No marks on the people** (January 2027): `tools/people/marks.py` paints a few maker's tags on clothes, and the red cross and
  hospital's name on a card, out of the finished people. `all.sh` runs it last; a person made on their own needs it too. Raise
  `TL.ASSET_V` in `js/core.js` whenever a file in `assets/` changes, or returning players keep the old one.
- **The place in the story** (December 2026; `placed`, `begun`, `ended` in `menu.js`, `tests/saves.js`): `cpc` and `cp` are
  where Continue goes, and only the story's own run moves them: Continue, Begin, Start again, the chapter it is in, and the
  furthest one while it is unfinished (once the story is done, whatever was played last). Begin that chapter again and it has two places, the story's (`cp`) and the furthest (`at`): "Carry on" in the Chapters list opens the story's, and "From your furthest save point" the other. Every other chapter keeps its own place in `at`, so playing an older one again takes
  nothing away, and the Chapters list, Next chapter and Continue ask whether to carry on or start over when a chapter has one. Nothing is written before a run's first save
  point, so a wrong tap loses nothing. `ct` and `tm` are the seconds up to those places: a best time counts the whole run, also
  over a reload. `at`, `ct` and `tm` were added to the old format; a save without them opens where it did, and gives no best
  time for the run it was in the middle of.
- **Rules worth keeping:** a line never holds to thin air; the tremble before a blow is the cue to dodge, so every
  attack needs one; a fall off a fighting roof brings you back up (`ringStep` in `kit.js`), and whoever else falls off one is out and
  counted (`P.fell` in `foes.js`; `tests/stuck.js`), or the fight could not end; Ctrl is never a control.
  Voices are computer-made and in English only. After changing a line in `script.js`, change `es.js` and make its
  voice again with `tools/audio/voices.py`. `tests/README.md` says how to play a chapter by script.
- **On a phone** (December 2026; `tests/page.js` checks all of it on the real page): the sound stops while the page is
  hidden or paused and comes back by itself or at the next touch (iPhones stop it by themselves for a call: `A.hold`
  and `back` in `audio.js`). If the phone takes the graphics back the game stops and says so, goes on when they return,
  and otherwise opens afresh at the last save point (`N.lost` in `menu.js`; `threeline:back` in sessionStorage, read
  once; choosing another Picture setting uses the same way back). A fault in every step, or in a chapter's own script,
  brings up a page that leads back to the save point (`N.jammed`). The words on the display (`hud.js`), the marks at
  its edge and the pages keep clear of the notch, the home bar and the buttons.
- **Buttons:** each control has one while it does something, and `Touch.says` gives the word on it, which the tips on
  the screen use too. Jump says Next while people talk; in a fight on the ground Dive becomes Trip (one tap: on a
  keyboard it is C held and a strike). **Where** (T, or Back on a pad) turns the view to where you are going. After
  moving a button run `tests/screens.js`, which lists the ones on top of each other.
- **Picture on phones:** the Low setting there is given a number of dots, not a share of the screen (`dots()` in
  `render.js`), and `../autores.js` takes from it where it is too much.
- **Fair fights** (December 2026; `tests/feel.js`): every blow gives one tremble of its own, about half a second before it
  lands however long the wind-up is (`E.danger`, `E.fresh` in `js/foes.js`); a throw gives it when it is near, and is in the air for half a
  second at least. No two blows land within .55 s of each other (`E.room`), so each can be dodged. Somebody hit is left alone until half a
  second after they can move (`H.mercy` in `js/fight.js`), and a dodge, or two in a row, does not use that half second up (`H.owed`). A new attack has to keep to all of these.
- **Presses are kept:** Jump, Dodge and Pull pressed a moment too early (still falling, in the middle of a blow, straight after the last dodge)
  happen as soon as they can (`H.jumpB`, `dgB`, `pullB`). Whoever is out of the picture in a fight has an arrow at its edge, and with nobody
  in sight the nearest is marked with how far off they are (`foes` in `js/hud.js`).
- **How bodies move** (December 2026; `tests/moves.js` in numbers, `tests/film.js` as film strips to look at): on top of the poses
  in `js/poses.js` the limbs and back give to what the body feels and swing on past it (`js/flow.js`; each hero's own numbers are in
  their `way.flow`). The hand on the line's side takes it, and one that lets go comes away with the body.
  Each hero swings in their own shapes: `down`, `low`, `up` and the let-go `rise` for Dez, the same with `P` for Pip and with `M` for
  Marlow, who holds the line with both hands. Each shape has a second one (`low2`, `lowP2`), and each hand goes from one to the other
  every time it throws, so four swings pass before one looks the same. Before this Marlow hung like a plank with straight legs for
  most of a swing. `tests/moves.js` measures how long the legs hang straight side by side, and how far apart the feet are from one
  bottom to the next and the hands from one let-go to the next; its luck is fixed (`SEED=3` picks another), so try a few seeds after
  changing a shape. The pairs that follow each other are 1 and 1 mirrored, 2 and 2 mirrored, 1 and 2 mirrored, and 1 and 2. On a wall each hand and foot
  keeps its hold and they take turns (`js/holds.js`), so the chest has to stay close in. Letting go of the keys in a sprint stops the
  hero in under 3 m, planted and leaning back (`halt`). The front foot goes a third further out than in the capture, and the hips lower over it (`far` on `halt`), because the captured man was running half as fast; while he skids (`actor.skid`) neither foot is locked, both slide with him. Pulling the stick straight back at a run brakes upright first (`about`), then goes round over the planted foot (`AP.pivot` in `chars.js`): before, the whole body swung round in a few frames and dragged both feet half a metre through the floor. `tests/feet.js` measures it. A kick or punch on the ground (`plant: true` on `kick`, `whirl`, `hopKick` and the seven punches) keeps the foot he stands on where it is: it turns on its ball and the hips go over it (`AP._legs`), where Dez's spin kick used to drag it over a metre and a punch slid both feet up to 80 cm. No blow switches that hold off: Marlow's haymaker used to, and its back foot dragged half a metre. In a punch the hips give less toward a foot left behind (`_plantH`), or the fist stops short of the enemy. A blow that throws him across a gap (over 7 m/s, `GLIDE` in `chars.js`) lifts both feet off the floor on the way and puts them down as he arrives; the feet used to be dragged along it (Dez's opening punch, 75 cm). When the next punch cuts a kick short, that foot lets go over a sixth of a second and trails 60 cm at most, or his feet jump. A long step inside a punch is lifted higher, and clear of a clip that dips its foot under the floor (Marlow's first punch after his uppercut dragged that foot 60 cm along the ground). Marlow's uppercut is thrown from closer in (`REACH`), aims under the chin, keeps its elbow bent and goes on up after the hit (`rise` in `MOVES`): it used to be a straight arm chasing the face. When the next punch is thrown by the hand that is still coming down from the last one, it takes .12 s to come in (`slow` in `AP.move`), or that hand crosses the body in two frames. `AP._footEase` does the rest while feet are planted: a foot may stop as short as it likes but only gathers speed so fast from one frame to the next (the kicking foot 1.4 times as fast), so nothing lurches when one move cuts another. `tests/plant.js` measures the slide and the lurch, `tests/chain.js` the jumps. A run along a wall ends in a hop off it, ready for the next line; only
  somebody pushing into the wall goes on creeping up it. The body has to face the way it goes in every direction: for a day the turn sat
  behind a comment in `H.draw`, and film strips of somebody running straight ahead did not show it, so film `turn` and `bend` too. Each hero has a chain of four blows of their own (`STY` in `js/fight.js`), and a
  flying kick is wound up on the way and lands with the blow. In the air the chain is its own (`AIR`): shapes in `js/poses.js`
  (`blow`, `sweep`, `spike`) turn the whole body from one blow to the next, legs and all, because the ground clips keep the legs still.
  A move's `mark` in `js/chars.js` is the moment in the clip when the foot or fist is furthest out, and the clip is timed so the hit
  lands on it; Dez's `whirl` and Pip's `hopKick` had the wrong moment and hurt somebody after the foot had gone by. A move with
  `turns` spins the body round, so the next one blends in over longer. `tests/moves.js` measures both chains: how far the fist or foot
  is from him when it hurts, and how much a limb turns in one frame. Clips from the site's animation engine are baked in by
  `../groundbreaker/tools/moves/bake.js threeline`; raise `ANIM_VERSION` in `js/chars.js` after baking.
- **Somebody new to it** (December 2026; `tests/newplayer.js` holds the keys a first-timer holds: forward, Shift, a slow hand on the
  mouse): before, they swung into walls, crept along them and flew past the hoops, 1 to 3 a minute; now 6 to 20 (it differs by a third from run to run). What did it, and has to
  stay: a wall is only landed on by somebody who means it (`meant` in `toWall`, `js/body.js`), otherwise the swing slides along it; a
  flight bends along a wall ahead (`street`) and turns with each new line toward where the stick points (`way.bend`); from a roof as tall
  as its neighbours a line finds a lower hold instead of a two-second fall (`A.find`, `js/lines.js`); hoops drift to the height the
  player is flying at, and one flown past is let go (`K.course`; `fixed: 1` for a course that must stay where it is). The camera is close
  (4.9 m on a line), stands off the wall being run on, and the three heroes have a thin edge of light (`star` in `R.ATMOS`,
  `uStar` in `js/chars.js`) so that they are found at once against the dark.
- **Scenes are short and can be skipped** (owner's wish, December 2026: less story, and one key to skip it; `tests/skip.js`). One press
  of jump (Space) or use in a scene (`K.talk`) ends it and puts up one slide: a title and two lines from `recaps.js`, found by the
  front half of the scene's first line (`c1_a1` -> `c1_a`). The next press goes on, or time does. A click goes on to the next line
  only. So a new scene needs a recap and its Spanish; without one it cannot be skipped. Functions in the list of a scene still run
  when it is skipped, anything else the game needs belongs in `place`. A press in the first half second does not count (a jump under
  way). Lines that were cut from the scenes are still in `script.js` with their voices.
- **Standing about** (December 2026; `js/stand.js`, `tests/moves.js`): each hero stands in a way of their own over the captured idle
  (`standMarlow` broad, arms off his body; `standDez` on one leg, hands never quite still; `standPip` hand on her hip), with numbers in
  `way.stand` in `js/hero.js`. They breathe, move their weight and keep it there, look at things and look back, and every so often do a
  habit: a captured clip, for which the top half of the stance makes way (without that, no hand reached the sleeve it should brush).
  Lengths and sizes are new each time, nothing swings on a clock. It is gone within a third of a second of setting off. Bosses
  and people in the street have no `actor.stand` and stand as before.
- **Squaring up** (December 2026; `js/stand.js`, `tests/moves.js`, `tests/film.js` strips `square` and `circle`): with an enemy near, each
  hero has a guard of their own, where all three used to share one: Marlow broad and low with open hands (`guardMarlow`), Dez side-on
  with the front hand loose (`guardDez`), Pip small and springy with both fists by her cheeks (`guardPip`). The numbers are `guard` in
  `way.stand` in `js/hero.js`; `fist` is how far the hands close, through `actor.fists`. A blow takes the guard to nothing at once and
  it comes back after; it is off in the air, at a run, on a line and while aiming, and gone a fifth of a second after nobody is left.
  A pose with bent knees needs its `p` lowered to match, or both feet hang over the street: `tests/moves.js` measures that. He looks about him
  only when nobody is near: in the guard his eyes stay on the enemy (within 15 degrees, measured there too).
- **No hand or foot jumps in one frame** (December 2026; `js/chars.js`, `js/anim.js`, `tests/moves.js`): bones are blended the shortest way
  round, and past half a turn the shortest way changes sides, so a spin or a roll cut into another move used to whip the body round in
  one frame. A move that turns the hips (`turns`) is blended by its own turn (`A.turned`, `yawPel`), and any other full-body move starts
  from the way the hips face when it begins (`holdPel`). The striking limb is pulled onto the victim by `m.reach`, which keeps the spot and
  lets go of it over the end of the blow: `strikeAt` goes away on the frame somebody goes down. Landing, a foot far behind takes a quick step,
  and `absorb` needs its .08 s fade in. `tests/moves.js` cuts moves into each other, takes the target away and drops each hero from five
  heights, and measures how much further a hand or foot goes in one frame than in the frames either side (at most .3 m).
  A man getting up out of a fall had the same fault: his limbs are blended from how he landed into the get-up move, both ends move, and
  a leg could swap to the other way round halfway (up to 1.03 m in one frame). `A.toward` remembers which way round it started and keeps
  to it (`_blendWas` in `_ragBlend`). The test throws 24 men every way round and lets each get up (at most .15 m).
  From the moment he is on his feet in the get-up (`feet` in `GETUP`) they are held where they stand and step one at a time; they used to skate
  up to half a metre. `tests/moves.js` measures it (at most 25 cm a foot in all).
- **Up first, then the next blow** (December 2026; the get-up line in `js/foes.js`, `tests/arms.js`): the pause after a fall ran out while
  he was still getting up, so the next warning started one frame after he stood, with his guard at 17% and still coming up on top of the
  rising arm. Now at least .25 s of his pause is left when he stands: 16 frames, guard all the way up. It covers every enemy and boss
  that falls (the giant doesn't).
- **Enemies square up too** (December 2026; `WAY` in `js/foes.js`, `tests/foes.js`, strips `foeRound`, `foeRoundThrower`, `foeRoundHeavy`): once
  one has seen you he has a guard of his own kind, on the same `actor.stand` as the heroes: the cutter low behind his tool (`guardHand`), the
  thrower side-on with the next one ready (`guardThrower`), the big man with his hammer across him (`guardHeavy`). It stays up as he walks
  round you (`walk` in his `way.stand.guard`: how much of it walking takes away), is gone when a blow leaves, while he stumbles and while he is
  tied, and comes back after. The tremble before a blow is still the cue to dodge. The hips of each guard are lowered to match its bent knees:
  change the legs and the feet leave the street. `stand.mine` turns each man's shoulders and arms a little differently, so two of a kind never
  stand alike. A thrower faces you from as far as he throws (26 m), not only from close by.
- **Specials and the hammer end moving** (December 2026). Each hero's special is a list of poses in time (`path` in `js/fight.js`): Marlow and
  Pip sink into it and come up again, Dez skids low out of the last kick. From the moment it has landed (`closing`) the rest is only for show: a
  jump, a line, a blow or a step cuts it short, so the player never waits for it. The big man walks out of his hammer blow (`step` on the move,
  `js/foes.js` and `js/chars.js`) instead of standing spread out where it landed; his warning time and the hit are unchanged.
- **A waiting thrower who bumps into something** gives up that step after .3 s (running enemies keep 1 s) and looks at up to four places before
  he waits again, so he no longer stands there for over a second. `tests/moves.js` holds all of this; try other luck with `SEED=2 node tests/moves.js`.
  While he waits to throw he takes a few steps round you at walking pace and stops for a moment (`P.sidle`, December 2026): before, he stood
  dead still for up to three seconds between throws. He only goes where he can still see you, on the same floor and inside his area (`P.spot`),
  and he plants his feet to throw. `tests/moves.js` has him wait ten seconds at 6 and 11 m.
  On those steps he keeps his guard whole: arms up (`walk` 0) and chest side-on (`blade`), because his head looks back over that shoulder. The
  walk and the run stepped sideways hold the hips about 20 degrees apart, so his pace between them eases (`_gs` in `chars.js`); let it jump and
  his whole body twitches as he stops. `tests/foes.js` holds both, and only that file: the short run doesn't.
- **An enemy sent to a place inside a wall goes to the spot beside it** (`wayRound` in `js/foes.js`, December 2026): the place itself is moved, not
  only the look for a way there, or he turns back at the last corner and runs to and fro for ever.
- **One blow into the next** (December 2026; `tests/moves.js`, "blow after blow"): the old blow stays whole (`m.keep` in `AP.move`) until the new
  one is all there, then goes over .10 s. Fading both at once let the arms drop to the guard and shoot out again in one frame. Moves that spin
  (`turns`) don't get this: held whole they throw the hips about. They fade evenly over .165 s, measured: .15 and .18 both leave more jumps.
  A move made in code (`proc`: the landing, getting up) fades under the next one like any other. It used to be dropped whole, and the hips jumped
  19 cm out of a landing and 28 cm when a man struck as he got to his feet (`tests/moves.js`, `jumps.short`).
  `tests/chain.js` throws blow after blow for a few minutes of play and counts the times a hand or a foot jumps. The jab, cross and kick come in over .09 s, not less, or the hand jumps on frame one.
  The two kicks that spin (`whirl`, `hopKick`) bring their turn in on its own (`turnIn`, `spinOf` in `js/chars.js`), not with the pose: at an
  even speed from the press until the blow lands. Their clips start facing up to half a turn away, and with the pose all of that went by in
  five frames. Once round and facing the front they stop, or one of them goes round again on the way out ("a kick that spins" in the test).
  Their clips also step a metre to one side. `onSpot` keeps the hips within about 0.2 m of the hero's own spot, or the foot lands beside the man
  it was meant for and the body slides home along the floor afterwards.
  The haymaker, the throw and the front kick use it too (`near: true` in `MOVES`). Measured on Dez, the furthest the hips got from his spot
  was 24, 29 and 31 cm; now it is 15, 19 and 27 (over all three heroes: 12 to 15, 19 to 23 and 21 to 27). `tests/moves.js` stops them at 20, 25 and 28.
- **Blows that land** (December 2026; `tests/moves.js`): whoever is hit is knocked by the blow itself (`HITS` in `js/chars.js`: back,
  head and hips are weights on springs, each kind of blow its own way, over feet that stay), so a new blow needs a line there, one in
  `REACH` (`js/fight.js`: how near it wants to be; without it the fists stopped half a metre short) and `strikeAt` puts it on the face or the
  ribs. Whoever joins a fight comes over the edge of the roof (`come` in `js/kit.js`, `leap` in `js/foes.js`) and can be hit on the way
  down but not before he is over it. In a fight the camera stands higher and, left alone, a little round to the side, so the hero's
  back does not hide who is being hit; it comes down when it has no room. Nothing hangs across the middle of a roof for the same reason.
- **An enemy's blow ends at full speed** (December 2026; `P.brain` and the `rec` state in `js/foes.js`, `tests/blows.js`, `spent` in `tests/moves.js`): a near blow A blow that is cut off (`endMove`, he was knocked out of it) eases out over .15 s. When a hit breaks off an ordinary enemy's warning (`calm(.3)` in `js/foes.js`), the swing also stops where it is and the arms take .3 s to fall, because a raised hand used to whip up to half a metre in one frame. In every case `holdPel` in `js/chars.js` lets go of the hips as it fades: it used to hold them in full until the blow was gone, then the hips snapped round in one frame. `tests/blows.js` knocks each kind out of 48 wind-ups and checks both.
  is thrown with the bosses' `AP.windUp`: the arm comes up slowly over the whole warning, then strikes in under .2 s and lands as the warning
  ends. The whole blow used to be slowed to fill the warning, so the strike itself drifted in (.27 to .38 s). The warning is as long as it was,
  so dodging is no harder. Throws are left out on purpose: a thrower's
  arm goes back to full speed when the thing leaves the hand (`loose`), .22 s after the wind-up, and sooner would throw an empty hand.
  Hit or tied inside that .22 s he throws nothing and his arm drops (December 2026; before, about one throw in fourteen came from a man who
  was already reeling). `me.due = 0` there matters: it gives back the moment he had booked for his blow, or the others would wait for it.
- **Enemies find the way round** a building between them and the hero by its corners (`wayRound` in `js/foes.js`; `tests/stuck.js`), and
  a place the story sends you to is never inside one: on a roof with another storey on it use `K.onRoof` (`tests/goals.js`). Both could
  leave chapters 4 and 5 without an end.
- **Words and buttons** (December 2026; `tests/words.js`): on a phone the tip stands under the spoken words, however many lines
  they take (`--sh`, set in `H.sub`), and in a scene Skip sits in the corner where Line is, clear of them.
- **Keeping the speed** (December 2026; `tests/flow.js`, which holds forward and Shift and steers from mark to mark): a line takes his
  weight over a third of a second (`TAKE` in `js/body.js`): the way he goes comes round to the arc, and the steering with it
  (`b.bendA`). It used to be all in one frame, 54 degrees on average, and every catch looked like a jerk. The top of a wall within reach
  (`over`) is a hurdle at the speed he had, not a stop. Thrown at a wall with nothing held, the speed takes him a few steps up it
  (`b.rush`) before he hangs on. Low over a roof that goes on no line is thrown: he comes down, runs, and the line is for the edge. A long
  fall has two halves (`fall`, then `sky` in `js/poses.js`): treading the air, then tipped over flat on it, leaning into the turn. In each half the legs
  go round four shapes (`round` in `js/hero.js`: a shape, its second, and both mirrored). They swapped between one shape and its mirror, and
  came to rest at each end: a foot could go only 10 cm in half a second (`tests/moves.js` asks for 22, over six falls).
- **Jumps keep moving** (December 2026; `tests/moves.js`): off a run a hero goes up in a long stride (`stride` in `js/poses.js`, by how fast the
  run was: `runUp` in `js/hero.js`) and the legs change places over the top. The falling shape starts as soon as he comes down; it waited for
  3 m/s, so most of a jump was one held pose. Dez's scarf falls as fast as cloth does once he stands still (`tail` in `js/fight.js`): it
  stood straight up over the head for a second after a roll or a hard landing. A swing up also dies sooner the slower he goes, or the ends came
  up past his neck out of a sideways roll; never a swing down, or they hang over his head after a hard landing.
- **Hands and feet at walls and lines** (December 2026; `tests/smooth.js`): the poses of the air and the wall are layered, and two of
  them lie about half a turn apart, so the short way between them could swap sides and move an arm up to a metre in one frame. `A.cap`
  (`js/anim.js`, used in `AP.update`) lets a hero's joint turn at most `TURN` = 20 rad/s. Blows, a body thrown by one and moves marked
  `jolt: true` (the hard landing) are left out, because those are meant to be that fast; give a new move that has to snap the same mark.
  It holds joints only. Three other things have their own limits: the turn of the whole body gathers speed instead of starting at full
  (`turnY` in `js/hero.js`, and a flip ends when a line is caught), an arm on its way to or off a line moves at a capped rate (`_reachOut`
  in `js/chars.js`), and the legs ease out of a foothold (`_letLegs`). The hand lets go of a line over .22 s (`LET`, `js/hero.js`), the
  body's distance from the wall eases (`wOff`), and the four holds of a creep come and go more slowly (`js/holds.js`). Over twelve flights
  the worst in one frame went from 88 cm and 79 degrees of body turn to 42 cm and 25 degrees.
- **Leaving the ground** (December 2026; `tests/takeoff.js`): the jumping pose comes in at `rate = 12` for the first tenth of a second (`ps` in
  `js/hero.js`), about four frames. At 24 it took a third of the way in every frame, and his hands went 25-40 cm in one. The jump itself doesn't wait
  for the pose: he is off the ground on the second frame after the press.
- **Diving when there is nothing to hold**: the tallest roofs stand 40 to 60 m over the next ones, so a jump off one
  had a long, slow drop before any wall was in reach. With the line button held, two throws in a row that find nothing
  (about a quarter of a second), falling, with more than 18 m of air below, turn the drop into the same dive as the C
  key (`b.plunge` in `body.js`). It ends by itself when a line catches, the button is let go or the hero lands, and it
  lands in a roll. Pip's Jump still opens the glide out of it. `tests/dive.js` checks all of it.
- **Touching the floor** (December 2026; `tests/land.js`): the falling pose goes over about a quarter of a second after he touches down (`lastLand` in `js/hero.js`), the crouch (`absorb`, `absorbRun`) comes in over the same time, and the standing pose follows (`_gnd` in `js/chars.js`), so his raised arms come down instead of being whipped down. He touches down a frame before his body is drawn on the floor, so a foot planted in that frame is brought down to standing height at once (`_legs`); left alone it stayed 30-40 cm up and folded his knees to his chest.
- **Turns in the air have three parts** (December 2026; `TURNS` in `js/hero.js`, `tests/moves.js`): every flip, twist and layout is
  thrown (`flipSet`, `layoutSet`, `twistSet` in `js/poses.js`), pulled in tight and opened out again with one leg reaching for the
  ground, and the three run into each other. One shape held all the way round looked like a statue being spun. The test does each turn
  off a running jump: no shape may be held for more than 0.2 s (it was up to 0.63 s), and no limb may jerk.
- **Setting off and stopping short** (December 2026; `speedBlend`, `MIX` in `js/chars.js`, `tests/moves.js`): the band of speed
  between a walk and a run is narrow, and anyone braking crossed it in one frame, so the arms jumped from one to the other. The
  mix now moves at most `MIX` of a change a second. The furthest a hand or a foot jumps in one frame went from 45 cm to 4 cm.
- **Two blows from two sides** (December 2026; `AP.flinch` and `AP._legs` in `js/chars.js`, `tests/moves.js`): a blow pushes the
  hips on two springs, one sideways and one forward. It used to be one spring and a stored direction, so a second blow from the
  other side turned the hips round in one frame and the feet jumped up to 53 cm.
- **Pulls and tie-ups are hauled** (December 2026; `heave` in `js/poses.js` and `js/fight.js`, `tests/moves.js`): on the ground the
  line is thrown, then he sits back over the back leg, turns away and draws both fists to his hip, and stands up out of it as
  the foe arrives. He used to stand in one small shape while the foe flew in by itself. In the air it is still the plain `pull`.
- **Arcs clear the street** (December 2026; `swing` in `js/body.js`): an arc that would end in the ground is drawn in, its hub sliding down
  the line toward him, until it just clears it. He keeps all his speed; he used to lose a quarter of it on the first swing of the game.
  A hurdle also needs room to stand on top (`W.blocked`): under chapter 5's upside-down street a house's "roof" is what it hangs from.
- **Bosses who are people** (December 2026; `boss` in `js/machines.js`, `tests/boss.js`): a blow while he is open moves him and bends him
  by its kind (`h.how`); a round ends with him thrown (`floored`: away from the blow, never over the ring's edge) and up again, not to
  be hit or aimed at while he is down; beaten, he stays down. The Fitting folds up and bursts into cloth (`crumble`). One against one
  the fight camera is closer (`H.duel`, `MODE.duel`), and low before the giant (`MODE.tall`).
- **How a boss winds up** (December 2026; `AP.windUp(name, secs)` in `js/chars.js`, ordinary enemies use it too): his arms come up slowly over the warning and wait at
  the top, then the blow goes at its own full speed and lands as the warning ends (`m.snap` is where it lets go). Slowing the whole
  move to fit the warning flung the arms up in a few frames and then made every blow drift in. When he is put somewhere in one step
  (Halogen in the dark), copy `m.pos` to `m.pp` too, or he slides there. `tests/boss.js` holds his hands under 20 cm a frame. A daze leaves him .9 s to come round before he may swing (`m.wait`), and a rush that ends on a wall before the blow lets the raised arm drop (`m.mv.fadeOut`).

**A blend keeps to one side** (December 2026; `A.mix(P, T, w, mask, was)` in `js/anim.js`): two poses are mixed the shortest way round, and picked afresh every frame that way swaps when they come half a turn apart, so the arm jumped right round in one frame. Every move now carries a memory of the side each joint went (`m.was`, and `m.was2` when a move is mixed in twice). Pass one for any blend whose two poses both move a lot. `tests/falls.js` checks it.

**Halogen's blink** (`dash` in `js/machines.js`): he lands only on a clear spot on the roof, at least 2.2 m from the hero in the dark and 3.6 m in the light. A spot over the edge or inside a vent gets him pushed out in the same step, with his feet still on the old spot, and his hips and hands jump half a metre. Anything that moves an actor in one step also sets `pp` to `pos` and `_lk` to null.

**A raised arm always comes down, and feet ease in and out by distance**: `m.drop()` in `js/machines.js` lowers a boss's raised arm whenever his blow is cut off (a daze, the end of a round, a rush that ends on a wall). Call it anywhere a new cut-off is added. `AP._near` in `js/chars.js` fades the feet and hips pass over a quarter second when the camera crosses the near distance (7 m on Low); switching it in one frame made hips jump. Checked by `tests/arms.js`.

**How a beaten man comes to rest** (December 2026; `js/rag.js`): a joint only counts what is under its own feet as floor, so one that touches the side of a box is pushed out and not lifted onto it, and while his hips hang over a drop nothing holds his head or arms to the edge (`hang`), so he slides off. Before, 8 of 72 men thrown at a roof vent stayed hanging from it upright. `tests/falls.js` checks it.
- **Rings along the ground** (December 2026; `X.wave` in `js/machines.js`, `F.surge` in `js/fx.js`, `tests/boss.js engine`): the machines of
  chapters 3 and 5 and the giant send one out. It is a low wall that covers what is behind it, so it is seen on snow. The line trembles for the
  moment the ring **arrives** (`m.eta`, `X.due`), not for the machine letting it go: dodging on the cue used to be too early and got you hit.
- **Off the roof in a fight** (`ringStep` in `js/kit.js`, `tests/goals.js`): after a while he is brought back up on the side he fell from. `K.ring`
  has corners (`x0`..`z1`), a roof has a middle and half sizes; `K.clearOn` takes both. It did not, and a fall in the last fight of chapter 3 or 5
  put him nowhere at all and the chapter could not be finished.
- **Up in the air, enemies** (December 2026; `tests/moves.js`): punched up (`launch`), one goes over on to his back with his limbs hanging
  (`TL.Rag.carry`: the blows hold up the middle of him, not every joint) and lands lying; thrown at all, his limbs loosen (`LIMP`). One who
  joins the fight comes over the edge in three shapes (`leapPose`), not in one long stride held still.
- **Seeing the hero**: a treetop between the camera and him, or against the lens, draws itself in (vertex shader in `js/geo.js`, `uHero`; each
  corner of a `blob` of kind leaf carries its distance from the middle in `sd` and `pp`, so those two mean nothing else there, and the middle is found back from its normal, which must stay within 1). His back to a wall
  in a fight, the view swings along the wall by itself (`slip` in `js/cam.js`) once the mouse is left alone; he was not in the picture at all.
- **Camera** (December 2026; `tests/camera.js`): the last thing `C.frame` in `js/cam.js` does is stand off walls, pull in
  when something stays between it and the hero, and leave whatever it is still inside. With a wall at the hero's back they
  are not drawn, and you look out past them. After a scene, or from one hero to another, it glides only if the way is
  short and clear, and stays so while it glides; otherwise it cuts, where it used to fly through the houses.
- **Keeping the hero in the picture** (December 2026; `js/cam.js`): when a crate or a wall hides him (`hid`), the camera goes up over it
  (`lift`), and if up does not help it goes round (`slip`, `quick`). `round` keeps it going the same way for a moment and holds the framing of a
  fight off meanwhile: without it the framing turns back as fast as the camera goes round, and he stays hidden. The offset to the side and
  up shrinks when there is no room behind him, and `keep` turns the view when he is about to leave it, as in the fight with the giant.
  `tests/camera.js` plays by a fixed seed, so a fault comes back the same: `SEEDS=1-20 node tests/camera.js 4 bot` plays twenty, and
  `MORE` holds the plays that once failed. A new failing seed goes in there; the limits stay as they are.
- **Shots in scenes** (December 2026; `tests/camera.js 1,2,3,4,5 scenes` plays every scene to its end): no shot stands inside a wall, and
  whoever speaks is in their own shot, facing it. `K.lead` works in the middle of a scene, where `Team.swap` alone is refused: the
  last scenes of the story used to sit the wrong hero down with each family. `K.meet` finds level ground for the second person.
  `K.talk` lets whoever is still talking on the street finish their line and drops the rest before its first shot.
- **Speed and memory** (December 2026; `tests/speed.js`): nearly all of the cost is the one material on the buildings
  (`js/geo.js`). A face works out only its own kind, and of a wall only the window or only the wall. On Low its light is
  worked out by `LOW` there instead of by three.js (the sky's light a corner at a time; mirroring only on glass, metal
  and the ground), so a change to how things are lit has to be looked at on Low too. The far edge of the city and the sky
  are drawn last (`renderOrder` 4 and 6). Blocks are kept as short typed arrays (`g.take()`), never as the lists they
  were built in, which held 90 to 200 MB; anything that leaves has its `dispose` called by `Main.tick`.
  Every shader is made behind the loading screen (`R.warm` in `js/render.js`). The shadow ones need the scene drawn twice, with a tiny
  set of things and a tiny single thing casting last; chapter 2 used to make one the first time a car came near.
