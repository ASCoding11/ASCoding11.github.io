# Stormrig: design and code contract

**Stormrig** (`SR.GAME_NAME` in `js/core.js`). An original armoured-hero action game. The brief from the
owner was the *kind* of game: be held captive, build a suit from scrap while hiding from guards, break out, go home,
build a better one, fly, be betrayed, fight a giant armoured machine. The world, people, suits, story and look here are
our own. **Keep them that way**: no other property's names, suit shapes, colours, chest lights, lines or scenes.

## The world

The Hollin Coast: tin mines that run out under the sea, fishing towns, one old lighthouse. For two winters the storms
have been wrong: too many, too strong, too regular. Ships steer for a harbour light that is not there and break up on the
rocks. The Storm Board charges every town a levy for protection from the weather.

| Who | What |
|---|---|
| **Kit Tregear** (you) | Mechanic on the lifeboat *Merrin*. Mends things. Does not talk much. |
| **Morwenna Nance** | Engineer taken off an earlier wreck. Runs the mine's pumps and talks to Kit down the speaking pipes; later, Kit's ground crew at the lighthouse. Dry, quick, brave. She gets out alive; so does everybody. |
| **Tern** | The lighthouse's weather computer. Has read the shipping forecast aloud to nobody for thirty years. Speaks in forecasts ("Wreckers, south, six. Good, occasionally poor.") and is thrilled to be asked to do anything else. The voice in Kit's helmet. |
| **The Wreckers** | The gang that lights false lamps, sinks ships and strips them in Wheal Sorrow, a flooded mine. Tarred oilskins, lamps on their heads. |
| **Harbourmaster Hester Vane** | Chair of the Storm Board. Tweed, spectacles, kind words. Taught Kit the trade. Owns the Storm Engine, the Wreckers and the levy. |

## The rigs (suits)

A suit is a **rig**. They are named, never numbered.

* **The Kettle** (scrap, chapters 1-2). Boiler plate, a brass diving helmet with a barred porthole, a winch for one arm,
  a steam ram for the other, a boiler and two chimneys on the back, leather straps. It hisses, whistles and
  shakes the floor. Slow, heavy, nearly unstoppable. Power is **steam** (a round gauge): it builds by itself and with hits.
* **Kittiwake** (the flying rig, chapter 3 on). Named for the small white gull. Warm ivory shell, ink-navy under-plates,
  signal-orange edges. A swept beak brow over one wide wrap-round visor; a tall ribbed lighthouse lens behind shutters in
  the breastbone (upright, like the lamp it came from: never a disc); two turbine pods and folding vanes on the back; a
  two-pronged spark fork that folds out over each fist. Power is **charge** (three upright bars up the spine, on show
  to the player from behind): it refills slowly, or all at once by **catching lightning**.

Powers: flight (hover, cruise, dive), **sparkcasters** (hand blasts), **sprats** (a shoal of little missiles, paint several
targets), the **Big Light** (the chest lens at full power: a huge beam), a punch and a **dive strike** from height, and the
**storm catch**: raise a fist under a storm and take the bolt.

## Chapters

1. **Wheal Sorrow.** On foot. Wake at the bench where the Wreckers make you mend their Storm Engine, talk into the pipe, chalk up the plan.
   Four parts in three thefts, past guards with lamps; light is what gives you away: a boiler plate (one room, two stokers, a dark gap), a winch
   (across the lit haulage way), then helmet and pressure bottle in one go. After the first an **inspection**: shut the crawl and be back at the bench
   looking busy, or the plate has to be stolen again. Each part is fitted by hand: hammer, weld, bolt, boil. The bottle is missed: a bell, and three men
   run after you to the drain. Then they prise the gate up while you bolt the helmet on and get the steam up. Being seen is never death: you are marched
   back to the bench. There is no end card: the chapter ends with the whistle and goes straight on into the next.
2. **Boiling Point.** The Kettle wakes, and walks (its name on the picture comes when it has gone through the gate). Break out, free the prisoners, hold the lift while they go up, fight the
   **Hermit** (a crane-crab living in a shipping container), then the sea comes in: one shot of steam up the shaft into the
   storm. Lightning finds the rig, and the rig drinks it.
3. **The Penny Light.** Home. Build Kittiwake (press the shell, wind the coil, seat the lens), the long suit-up, then learn
   to fly over the islands and catch a bolt on purpose. When the suit is on, the camera watches from low and well back while the gantry opens, so no arm crosses the lens.
4. **False Light.** The Wreckers raid Porthveor under a storm. Land hard on the quay, clear it, sink the gunboats, push the
   ferry *Marigold* off the rocks, chase the false light home. It answers in a voice Kit knows.
5. **The Eye.** Through the storm wall to the Storm Engine. Break its three masts, then Vane stands up inside the
   **Breakwater**: a harbour crane, a dredger and half a ship on two legs. Three phases, finished with the lightning she made.
* **Patrol** (after chapter 3): a night of five calls, each with a lamp that burns down while you answer it: a light course against
  the clock, gunboats, storm lanterns, mines in front of the *Marigold*, a storm mast, Wreckers on the quay, and every third
  night after chapter 5 a second Breakwater. Lamps kept over all nights earn paint.
* **The opening** (once, before chapter 1): a minute from the end of the story in the finished rig, a stroke of lightning, then
  "Eleven days earlier" and the mine. So the first thing anybody does here is fly.

## Look

Storm-blue against lamp-gold. Sea near-black teal, sky bruised violet-grey with a sulphur break at the horizon, every
warm light man-made. The player's ivory and orange is always the strongest contrast in the picture. The HUD is a weather
chart: isobars, wind barbs and front symbols drawn in thin lines on the visor (Kittiwake), a brass pressure gauge (Kettle),
almost nothing (on foot). Type: Big Shoulders Display for headings, Barlow Condensed for the rest.

## Code

Plain scripts under one namespace `SR`, one system per file, three.js r187 with the r128 layer. Load order in
`index.html`. Units: metres, seconds, radians; +Y up; yaw 0 faces +Z, positive yaw turns toward +X; a character's left is +X.

* Simulation runs at a fixed 60 Hz (`SR.STEP`); drawing interpolates. Nothing in the simulation reads a drawn mesh.
* `SR.TUNING` (core.js) holds every feel number. `SR.on / SR.emit` is the event bus.
* The world is `SR.W` (world.js): boxes with yaw, cylinders, height grids; `ground`, `ray`, `push`, `los`.
* People are `SR.Chars` on the shared 67-joint skeleton, moved by `SR.Anim` (the motion library), with 14 joints more in the face.
* **Faces speak, look and feel** (`SR.Face`, face.js). Every body with a face has `a.face`. Whoever says a line moves their mouth to it by themselves (the `'line'`
  event): `js/mouths.js` holds, for every recorded line, which shape the mouth has for how long, and `SR.lineTime()` tells how far the recording has got by the
  sound's own clock. **After any change to a line and its recording run `tools/audio/mouths.py`.** Between lines they blink, and their eyes jump, hold and
  glance away. A scene says what is felt and who is looked at: `a.face.mood` (worry, anger, smile, sad, pain, effort, awe, asleep; `a.face.k` how much),
  `a.face.look` (a point, a function or `null`: whom `m.watch` names), `a.face.jolt(k)` for a wince. Only within twelve metres of the camera.
* **Which line is said how** is in `SR.FEEL` (lines.js): a mood and its strength for every line that has one, so a scene only names moods between lines.
* **People look at each other's eyes.** `m.watch` and `P.watch` take a person, the player, a point or a function giving one of these; a person means the eyes,
  a bare position means exactly that place (give it `kit.pos` and everybody studies Kit's boots). Head, neck and eyes turn together, within what a neck can do.
* **Films of people are made with three helpers** (`Lv.tools`, mine.js), so nobody has to be framed by hand: `face(m, {to, side, d, fov})` is the speaker from in
  front, a little to one side of whoever they look at, coming slowly nearer; it goes to the other side or closer when a wall is in the way, and with `ride` it takes
  part in most of a boat's or a hover's up and down. `point(m, to, sec, side)` stretches an arm out at something. `over(a, b)` looks over a's shoulder at b. `pair(a, b)` has both from the side. Keep one side of the line
  between two people through a whole conversation (`side` + for one means − for the other). The speaker's face is in the picture while they speak: `tests` cannot
  see that, so after changing a scene take a picture in the middle of every line and look at them all.
* **A `tween` begun in a scene ends with it**: when the scene is skipped every one of them jumps to its end first, so nothing it moves may be thrown away before that.
* **Between two steps**: the game moves sixty times a second, the picture as often as the screen likes, and in slow motion several pictures fall into one step. Whatever moves is drawn between
  its last two places (`G.al` is how far), or it stutters. `G.drawing` is true while a picture is made; `h.at` of a boat answers for the picture then, and for the step otherwise.
  A thing a step moves by hand: `SR.glide(object)` once (true: it tumbles); everything in `L.dyn` has it already. Inside a machine (springs, feet, claws): `this.soft(object, 'key key')`.
  A mark on the display: give it the foe's own vector or `SR.Hud.seen(foe)`, never a copy. `tests/steps.js` finds whatever was forgotten: run it after adding something that moves.
* **A scene's camera never goes under water** (cam.js): on a low shot it rides up over a passing wave. On a boat, place people by its real deck: the lifeboat's
  raised foredeck is at 2.1 m, its bow at 1.5 m, its side decks at 1.1 m.
  Whoever stands on something that moves has `a.noFootIK = true` (`K.aboard` and the cage do it): their feet would look for ground far below, and they sank to the thighs.
* **Kit's body in scenes** has poses of its own: `P.pose = 'ease'` (standing easy, feet apart), `'fall'` and `'jolt'`; `P.back` with `P.adrift` lays the body on its back in the
  air; `P.reach = {l, r: {p, w, fd, pm}}` puts a hand somewhere, fingers along `fd`, palm facing `pm` (`SR.Chars.handQ`); `P.tuck` folds the wings away and dims the lamp for
  somebody held in front of it. Whatever a scene sets beside `P.watch`, `P.gab` and `'ease'` it also has to put back.
* **Out of the sea people are wet**: `a.soak(0..1)` darkens cloth and hair and makes them and the skin shine; rain only adds the shine by itself.
* A rig is one skinned mesh whose "bones" are its **plates** (`SR.Rig`): every plate follows a body joint, and can be moved by
  itself (suit-up, shutters, vanes, forks, pods, damage) without another draw call.
  Plates that are off still go through the card as squashed triangles, so a piece of a suit on its own (`SR.Build.piece`: the helmet on the shelf, on Kit's back, on
  the bench) is cut out of the rig first (`Rig.cut`: 8,400 triangles instead of 78,500).
* Quality: `low`, `medium`, `high` (`SR.QUALITY`); `../autores.js` handles slow frames on top.
* Saves: `localStorage` `stormrig:save` `{ v:1, ch, done:{ chapter: { t } }, best:{ open, paint, patrol }, livery, cpc, cp, at }` (`cpc`/`cp`: the
  chapter and save point "Continue" goes to; `at:{ chapter: save point }`: how far one has got in each chapter begun and not finished, so opening another one
  loses nothing: the list then asks whether to carry on or begin anew, and only beginning anew can lower it; a best time counts only if played from the chapter's start, and holds every stretch of it: what was played before a restart, a knock-out or a way out to the title is added by `bank()` in menu.js, once; carrying on from another save point than the one this run stands at begins a new run, without a best time), settings in `stormrig:settings`, the preview flag in `stormrig:preview`. `tests/saves.js`
  checks it, with old saves put in first.
* `?ch=1..5|patrol&cp=n` opens a chapter at a save point, `?q=low|medium|high` a quality, `?touch` the phone buttons. `?test` stops the
  game's own clock and exposes `window.__sr`, for the checks in `tests/`.
* The waits use the site's `../loadscreen.js`: the first one is set up at the top of `<body>` in index.html, the ones before chapters in `wait.js` (picture,
  keys, tips). A chapter that is in memory already starts from black, and that screen only comes if it takes long.
* **No paint is red or orange-red all over.** The chest lamp is warm, so at night such a suit reads as red and gold, which is the one look this game must never have. The Lifeboat paint was orange
  until January 2027 and became lifeboat blue with white edges for that reason. Look at a new paint in chapter 4's light before keeping it, and retake its tile (`assets/ui/paint1.webp` was taken in
  chapter 3, save point 2, high quality: the suit hovering at 9 m above the water off the slip, camera 4 m in front).
* **The menu's pictures are photographs of the game**: the title's film and its first frame (`assets/ui/title.mp4`, `title.webp`), a poster for each chapter (`load1`…`load5`, `loadp`), the paint
  tiles (`paint0`…`paint4`) and the card's `preview.jpg`
  (seen small, on a card or a phone: the hero must stand clear of the giant, or at that size nobody finds them). Each poster is one moment of its chapter, with the hero between the title (lower left) and the keys (lower right). A new look for a
  suit or the giant means taking them again. After a new poster its tiny copy and its `spot` in `wait.js` change too (an upright phone shows a quarter of the picture's width, a sideways one
  loses a strip above and below), and the title's tiny copy stands in index.html as well.
* Low draws straight to the canvas: no bloom, no HDR chain. Every effect shader ends in a step that maps its colour by itself there
  (`OUT` in fx.js), so a new effect has to be looked at on Low too.
* **The ferry has rooms behind her windows.** `SR.Rooms` (rooms.js) takes the lit panes out of the *Marigold* and hangs one mesh in their place that
  draws a saloon behind the glass: a painted wall, ceiling lamps, people at two depths, breath and salt on the pane. Their clothes keep to clear
  colours, a pattern or a collar on each: browns turn into bare skin in that light. `SR.Rooms.k` is how bright
  her lamps are: in chapter 4 they stutter when she runs on to the rocks and go out if she is lost.
* **A flash overexposes, it does not fog.** `R.flash` multiplies the picture (last pass in render.js) and adds only a trace, so dark things stay dark and the
  suit can be seen in the middle of its own lightning. A light in a tunnel is held back to what that tunnel can take (`roomFor` in fx.js), or rock a
  few metres away burns white. The Kettle's lamp does the same with whatever is right in front of it.
* **Lightning is threads, not a tube.** Look 3 of the ribbons in fx.js draws a wide strip and in it one hot thread that never runs straight, two thinner ones that leave
  it and come back, and a glow; `F.bolt` gives it forks, and `back: 1` when it comes out of a hand (the forks then point away from it).
* **A ship that breaks is cut up while the chapter loads.** `tear` (coast.js) clips a piece of the world's mesh along crumpled borders into sheets with an inside and an edge that glows;
  `burst` throws them (`SR.Foes.toss`), `ablaze` burns them and lets the edges char. `_mat` and `_tint` are bytes read as 0..1: a glow of 112 is `112 / 255`, not 112.
  `toss({sink: radius})`: a big thing splashes once and then goes under slowly. A thing that is thrown up from the ground has not landed yet.
* **The sea from high up** (water.js, from 90 m on) bends its ripple pictures by a few smooth sines, or they lie there in rows; wakes are drawn into a picture that covers twice the ground
  when the camera is above 74 m (wake.js).
* **Beams and smoke know how deep the picture is.** The first see-through thing to be drawn (`first` in render.js) copies the depth of everything solid,
  and `solid()` in fx.js reads it (`R.see`): a lamp's beam ends at whoever stands in it, and smoke fades into a wall instead of being cut off by it. On Low
  there is no picture in between to copy from, and `solid()` answers "far away".
* **Effects never cover up the fight.** Everything see-through is laid over with one rule (`OUT` in fx.js: colour already multiplied by how much it covers), so a
  hundred puffs add up to thick smoke, not to white. Smoke, dust and fire are eaten away by noise instead of fading as discs (`R.noise`), and each has a
  life of its own: a few long-lived puffs, never dozens a frame. Puffs between the eye and the hero thin out (`uMe`), flashes close to the hero are capped
  (`driveLights`), and beams grow slowly past a third of full brightness. The measure: in a whole chapter on Medium, how much of the picture is burnt
  out. **A thing the player must read is drawn by `F.sign`** (where a blow will land, how far a wave has come): crisp, at its true size and speed, on every quality.
* **A hit lights the place it struck**, not the whole machine (`uHit` in rig.js), and leaves it sootier (`MP.bruise` in machine.js).
* **Ribbons** (`F.line`, `F.strip`, `F.tracer`) may be laid down from anywhere in a frame, by a level or a hero while they are being drawn; they are handed to the card
  once, in `F.update`, and forgotten. One that runs away from the eye or past it takes `near` (metres): there it thins out, so a trail or a bolt never lies
  across the hero as a white bar.
* **The flying hero is a body, not a statue** (bird.js). The big poses are layers as everywhere; on top of them `actor.flex` bends legs, arms and back by springs
  (`LIMB`: how far, how stiff) that are pushed by turning, speeding up, braking, a shot's kick and a blow. So the legs trail in a turn and swing on past the
  middle, the back gives when a shoulder fires, and somebody who only hovers still moves a little. It costs .04 ms a frame. Anything that should
  move the body pushes those springs (`FX`); it does not get another animation.
* **At the lens he leans in** (`games.lens` in build.js): a step closer and bent from the hips over the lamp table, elbows bent, breathing, a little further in as
  the rings come together. The lean is put on the body only while the job is on.
* **Hanging still is not holding still** (`hang` in bird.js). In a hover with nothing else to do the suit breathes, looks about, and every few seconds the
  wind shoves it (harder where the level has a storm): a side gust swings the body and the arm and legs answer, a gust from in front is braced against,
  a down-draught drops it and it pushes back up. Only the drawn body moves; where the player is, aim and shots do not. Skipping a scene keeps it.
- **Standing is alive** (`AP._atRest` in chars.js, for the flying suit only: `actor.atRest`, set in bird.js). After about a second of real stillness the weight goes slowly from one boot to the other (about 5 cm each way, an 11-second round), the loaded hip up and the shoulders tipped the other way, the chest breathes, and the head takes a slow look about, on top of the library idle and its habits. The leg solver holds the boots where they are. It goes out within a quarter of a second for walking, aiming, a move, a crouch or the air, its clock is the game's (so the pause screen is still), and with the device's reduced-motion setting only the breathing is left. The heavy suit keeps its own springs.
- **A man who has fired a gun does not stay crouched** (the draw step in foes.js; lampmen, the foreman's flare gun, anyone else handed a gun). If he
  stays where he is, he takes the kick and then comes up over about three quarters of a second into an upright stance with the gun low, feet about a
  shoulder's width apart, the left a little forward, soft knees (`a.easy`, `_legs` in chars.js; the places are fixed from his own middle, not taken
  from the idle clip, whose boots wander). The moment he aims again he is back in the ready stance, so the warning is as long as before. Not where the
  crouch is meant (low cover, a hatch, a rope), and not the stoker, whose lance never lets up. Past the near distance the feet are only placed like
  this for a man standing easy. Drawing only: aim, shot and damage timing are not touched.
  A blow or a start takes the stance away over about a fifth of a second (never in one picture, or the feet jump), and on Low a man who has been out of it for a second has his legs handed back to the clip and costs nothing more.
- **Going straight up has a windup that costs nothing** (`climb()` in bird.js): a tenth of a second drawn in, then the push. The climb itself starts with the press;
  never make it wait for the pose. Not again within half a second, so tapping is quiet. In every pose of the hover, the climb and the sink the toes stay
  well short of straight down: the boot jets leave through the soles, so hanging toes make them blow backwards and he no longer looks carried by them.
* **Up, hang and down are three shapes** (`rise`, `hover`, `sink` in poses.js): climbing, one long line with straight arms down and behind the hips
  and the legs together and straight (the soft idle bend in the knees goes out with `riseK`); hanging, at rest; sinking, the arms held out wide with
  the hands near chest height, one a little ahead and one a little behind, and the legs apart. Both hands in one plane, or over the head, read from
  exactly side-on as a single raised arm. Let go of the climb and the knees ride up and the arms float out for a moment (a push on the springs in `climb()`).
* **Braking is a stop, not a lounge** (`brake` in poses.js, `brakeK` in bird.js): coming off fast flight one boot is driven out ahead, the other knee drawn up, the chest curled
  over them and both hands pushed forward below the chin. The whole body leans back only about 20 degrees; at 55 he lay as if in a chair and from behind put both hands up.
* **The side dash's roll is wound up and comes to rest** (`rolled` in bird.js). At one even speed it went from nothing to 17 degrees a frame and back
  again, and the hips popped.
* **Out of fast flight the arms open before they come forward** (`flare` in poses.js; `openK`, `brA` in bird.js). The brake pose started at full
  speed, and for a tenth of a second the arms hung from a half upright body. Both weights are now eased in twice, and while the flight ends
  the arms swing out wide, high enough to read as open from behind. From a pure side view they still point partly down on the way round.
* **The arms of the flying suit have a top speed** (`easeArms` in bird.js): the four arm bones of the air poses gather pace and never turn
  faster than 8.5 degrees a frame at the shoulder, so a sink or a hover dip does not snap them back as the flight takes over. The body and the flight are not slowed.
* **In the air each arm bone also has a top speed of its own** against his heading (`slideArms`, `AIR_V`, `OUT_V`): going into fast flight the body tips, the upper arm
  swings on it and the elbow opens all at once and the same way, and added up the forearm went round 13 to 17 degrees a picture with no joint too fast. Now 11.5 at
  most. **Coming out of flight** the arms go out while the body is still coming up (`leaving()`, `op`): over 48 degrees out from his sides when he is half
  upright. There only what the arm swings is held, not its turn about its own length, which nobody sees and which made it late. When he brakes hard the brake's own pose comes first
  (`openK * (1 - brA)`): laid over it, the wide arms took his hands up over his head.
* **A fast turn is led from the top** (`tn`, `tf` in `actor.flex`, bird.js). The chest rolls into it ahead of the hips and curves toward it; a
  slower, looser spring keeps the legs close behind the line and swings them once past straight afterwards. Before, the whole body rolled as one block.
* **A blow comes from somewhere** (`react` in bird.js): eight points of damage and more bend the body away from it, by one of four poses, for about .4 s.
  Thrown at more than 15 m/s it goes head over heels once (twice above 38 m/s) until the jets catch it. In the claw it struggles (`P.grip`), and a dead suit drags its feet.
  On the ground a blow shoves it a step or two and it keeps facing its way (`S.shoveT`); the Kettle rocks on its feet (`shaken` in kettle.js).
* **Fire and shot leave soot on the paint** (`P.soot`, 0 to 1; `SOOTY` in bird.js and kettle.js says how much of which kind makes a suit black; `uSoot` in rig.js spreads it from the
  corners out). The weather takes it off again within a minute. A scene that wants a clean suit sets `P.soot`.
* **Weapons are made to be seen from behind.** The arm that fires is out to the side, clear of the helmet, and the flash at the hand is a small star that is gone after
  two or three frames, not a ball of light. A charged blast pushes a front of air ahead of it (`front` in bird.js). The Big Light's camera stands well to the side (`beam` in cam.js); the beam
  leaves the lens thin and only widens some metres on (`beamShape`, `ramp`), has two bright threads wound round it (`threads`), and lights the sea it runs over with the sea's own
  lamps (`along`; `unlit` takes them out again). The last blow against the Breakwater is seen from beside the hero (`BW.fromSide`): the beam is locked on the lamp by then.
* **Light has a small hot heart and a wide faint shine.** A glow drawn as one disc is a solid ball that hides who stands in it; so is a halo. Both are drawn that way in fx.js (look 0, `F.halo`):
  make them bigger or stronger only after looking at what is behind them. `F.glow` splits every big strong glow into the two by itself, except what is lit anew in every picture (life
  under .05). A shock front (look 4) is thin, torn and uneven: an even ring looks like a wire hoop.
* **A spark is a needle, not a match** (tile STREAK in fx.js): the shader draws it, with a small hot head and a tail that runs out to nothing. It is never thinner than 1.7 dots of the
  picture, only fainter (`uPx`), or a hail of sparks flickers. Which tile a particle uses is handed to the fragment shader as a number: worked out from the place in the sheet it fails in
  the outermost dots, where edge smoothing puts that place outside the tile, and every spark had a row of dots on either side.
* **Trim a few millimetres wide crawls** when the suit moves: dots and dashes along every edge. So the rims round a plate have a paint zone of their own (`RIM` in tools/rigs/hs.py, 16 in
  rig.js). In the vertex shader their outer edge moves out until the rim is a good dot of the picture wide (`Rig.px`, at most 11 mm): the coloured lines are the suit's face, and they stay
  at every distance. Every other edge narrower than a dot runs into the dark of the under-plates (`opts.fine`). A suit's own lamp stands inside the suit and lit those edges from
  behind: it is marked `own` (`F.hold`), and the paint next to it takes no light from it. What is red-hot lights whoever stands over it (the plate in `games.hammer`, build.js): one held
  light, marked `first` so that it gets a place among the few real ones, and the hot iron itself takes no light back.
* **The lamp on the light suit's chest is a thing, not a glow.** Four plates (tools/rigs/kittiwake.py): `core`, the ringed glass with its two brass caps; `socket`, the housing with a flat dark
  back, which stays behind empty when the lamp is torn out; `shade_l` and `shade_r`, two curved shutters that turn opposite ways (suit.js: a hand's breadth open, wide open for the Big Light,
  shut at -.45). Its halo is faint near by and strongest as a point of light far away (`lensH` in bird.js). At the suit-up it goes in dark and shut, then opens and comes up (coast.js). In
  chapter 5 the lighthouse's old glass stands in the same place and the four plates come off (`P.wear`).
* **A broad beam is not a white bar.** Where one is broad in the picture (ribbon look 1 in fx.js: from the side in the last blow, near the eye) its light runs in
  streaks from its own deep colour to white-hot, two strands wind round it, and it covers the glow drawn under it, because added up it was flat white again.
  Far off it stays a white-hot line. It swells out of the lens over the first hand's breadth (`LENS`, `nr`, `out` in bird.js). The Breakwater's burning beam runs
  through whoever it is after and on past the eye: within some 20 m of the eye it thins to a thread (`BEND` in breakwater.js), or it was half the picture.
* **Foam is a picture of foam** (`assets/fx/foam.webp`, made by `tools/fx/foam.py`: two and a half million flecks carried about by welling water, which pile up into
  streaks, nets and torn patches). The sea lays it over itself in three sizes and takes the strongest, each stronger in its own places, never the average: averaged, any
  picture turns into the same even net. Close up the fine one tears holes into the others. No milky film over clean water, or it reads as plastic.
* **A wave the giant sends out is the sea itself**: `SR.Water.rings([{x, z, r, h}])`, once a drawn frame, draws up to three rings with the sea's own surface, lace and light,
  standing up out of it. What it hits is decided elsewhere (breakwater.js); never lay a flat band over the water for a wave.
* **Whoever is in the water is in the sea's own drawing.** `SR.Water.hug(list, figs, k)`, every drawn frame: up to eight round pieces of them where they come out of it (rings run out from
  those, foam clings to them), and up to two people as the water mirrors them. `SR.Water.under(pos, colour, k)` is one light under the surface. Flat pictures of foam and rings laid on the sea stay at
  the height they were born at: the next trough leaves them standing in the air, as a veil across a face. Both have to be put out again (`hug(null)`, `under(null)`; a new level does it too).
* **Wet people are darker, not shinier**: `a.soak(k)`. Hair goes nearly black, and so does the hair that is painted on the skull (chars.js knows it by its colour).
* **Every cloud is one picture** (`assets/fx/cloud.webp`, made by `tools/fx/cloud.py`): a square of cloud grown in three dimensions and lit from the right, the left, above, below
  and behind, one picture for each. `clLit` (`R.CLOUD_LIT` in render.js) mixes the five by where the light is, so the same picture is a fair-weather sky at home, the ceiling
  of the storm, the storm wall, the way through it and the eye, and lightning inside it shows its folds. The sky's own (`skyClouds`), the wall (`K.wall`, coast.js) and the
  tunnel (`Tunnel`, eye.js) each lay it over itself in two or three sizes. A change to `skyClouds` belongs into `skyIn` in water.js as well (a cheap copy, for what the sea mirrors).
* **Clouds have an inside** (clouds.js, `SR.Clouds`). The painted sky ends where the clouds begin, so whoever climbs goes through three things. In them: shells of mist round the
  eye that slide past (three on Low, four, five), rags that fly by, and less and less to see. On top of them: one disc whose picture is marched through a field of heaps (four, nine or
  thirteen steps), which writes its true depth, so a suit half in it is half hidden; it thins out within 40 m, or it would lie over the suit. Above: the sky's own high colours
  (`high` in `R.ATMOS`; one that has none turns black up there). `C.air()` has the fog and the sun for the height, and `wear()` in render.js asks it again at its end, or both flicker while the weather changes.
  Searchlights and rain stop at the clouds. `C.hide(k)` puts cloud all round for a moment: every cut from outside a cloud to inside it goes through that (into the storm wall, in the opening too).
* **There is a top to the air**, 62 m over the clouds: the suit is bent back softly (`lid` in bird.js), never turned over.
* **Of the tunnel in the wall only a stretch is drawn**, from 170 m behind to 900 m ahead (`near` in `Tunnel`), and `SR.W.road` says that somebody is in it: no edge of the world, no top to the air and no clouds there.
  So the tunnel has to hold them itself: the wind in it pulls harder the farther out they are, both its ends are closed, and whoever comes in from above the clouds is set down to where it begins (`P.shift`) while cloud covers the view.
* **Reflections are always those from under the clouds** (`mirror` in render.js): they are made once and stay until the weather changes, wherever the suit flies meanwhile.
  `cloud` in `R.ATMOS`: `cov` less is more cloud, `soft` how torn the edges are, `lit` and `dark` its two colours. `sunLit` is the sun's light on things where that must be paler than the sun.
* **The storm wall stands on the sea**: `SR.Water.foot` is where, and there the sea goes white and its spray is drawn round with the wall. Seen from outside, the wall is drawn only above the water.
* **Splashes are thrown water**, not puffs: `F.splash` (a person is about .3, a boat 2) and `F.surge` (the giant's) are a crown, a jet that hangs and falls, drops, mist and a patch of foam
  that stays. Their picture stands up the way it flies.
* **Thin things are clamped.** On Medium and High the edge of a triangle is looked at in places just outside it, so what runs from -1 to 1 across a raindrop or a ribbon is far more than
  that at its rim: `1 - x * x` was hugely negative there, and the rain was full of black dashes. Always `max(0.0, ...)`.
* **No light may be no number, or less than nothing.** One such pixel is a black speck, and with the bloom a black shard with a white-hot rim. What did it here: a varying read far
  outside its triangle on a thin face seen from the side (shade of -40; `R.keep(name, most)` in a fragment shader holds one in its range from there on); `normalize` of something without
  a length (stone whose faces have no size, relief seen exactly edge-on); the root of a time a hair below 0 (times kept in a `Float32Array` lose digits: `old()` in fx.js); a ribbon's end behind
  the eye, with no width to divide by. `tests/specks.js` finds them and says whose they are.
* **Speed pulls only the rim of the picture** (the last pass in render.js), and no single bright spot more than a little, so the hero and what is ahead stay sharp.
* **Water running off something big** is `SR.Pour(edges, place)` (pour.js): sheets that fall from the edges you name, soaked while an edge is under and then running dry by
  themselves. One draw for all of them. An effect with a file of its own takes its light, blending and depth test from `F.kit` (`F.HAZE` for the haze), so it sits in the picture like the rest.
* **Whoever is fast on the water leaves a wake** (`SR.Wake`, wake.js): two torn sheets thrown up beside them, and a white trail that is not laid on the sea but read by it, from a small
  picture seen from above (`tWake` in water.js). So it rides the waves and never cuts through a crest. `SR.Wake.boat(long, half)` is the same for a boat, whose bow throws more when it meets a wave.
  In a picture higher than it is wide the sheets thin out from 9 m on (`uTall`): half of such a picture is what lies right under the eye, and it was all white.
* **The Penny Light's glass** is `SR.Fresnel` (fresnel.js): rings and bull's-eyes worked out in the shader, one mesh. Its flare swells when the beam comes round to the eye (`air` in coast.js).
  A light cone looked into from beside its lamp runs out softly; it never ends in a ball.
* **Who stands in a lamp's beam** (`drawCones` in fx.js): the body most in its way throws a shadow on through it (`inWay`, attribute `c3`); in front of the hero, and of that
  body, the lit air is drawn at an eighth, so nobody is painted out; and the lamp that shines on the hero most gets one of the pool's real lights (`lit`), a step away on that side.
  A lampman's own glow is as small as a lamp up close and grows with distance: he has a face.
* **People at night** (`uFar` in chars.js) get a thin edge of sky light from 5 m on and a little more all over from 24 m, never enough to look like glass; none of it in scenes.
* **Whoever is thrown keeps what they hold** (`_handsLimp` in chars.js): it hangs in the limp hand, lies down on the floor with it, and is still there when they get up.
  Only somebody knocked out lets go of it (`E.toss`).
* **A thrown body gives** (`loosen` and `give` in rag.js). Knees, elbows and back bend by soft springs to measures that differ each time, the feet part, the blow hits a little off the
  middle so that the body turns, and whoever lands lies with a knee out to the side. Without it people flew and lay as straight as planks. A body that lands fast skids and keeps most of
  its speed; only a slow one is held by the floor.
* **Who stays on his feet shows where the blow came from** (`a.struck`, chars.js; `MP.hurt` in foes.js). `a.flinch(x, z, k)` takes the way he is **pushed**, not
  the way it came from: chest and hips swing with it on two springs, the head a moment later. On top of that a captured jolt, laid over whatever he is doing
  (`A.over`), so his guard stays up; a heavy one on a big man sends him back on his heels, or stumbling on if it came from behind. None of it moves him or changes how long he is out of it.
  A lighter one in the back (a bolt) folds him forward from the waist on planted feet (the `hitBack` move, the upper half of the stumble): with the springs alone his chest moved
  11 degrees, against 32 from the front, now 28. From the sides it is the springs and the jolt, 10 to 16 degrees.
* **Everybody walks his own way** (`WAY` and `STANDS`, chars.js): stokers roll, foremen stroll, deckhands take turns, Vane is sure of herself. The lampmen stand
  plainly on purpose: their lamp goes where the head goes. Getting up, no foot and no hand goes into the floor (`_above`, `_palms`).
* **Getting up is posed, not captured** (`_getUpPose`, `_getUpArms`, `GU` in chars.js): the captures squatted with the knees
  wide like a frog. He pushes up on his hands (or sits up, from his back), brings one knee under him, plants the other foot and
  rises with the feet about hip width, knees under .45 m apart. Same two moves and lengths, so the fight is unchanged, and far off
  (LOD 2) it is the same pose (about 0.1 ms more for each far man while he is getting up). A stepping foot leaves the ground,
  goes, and is set down, so it does not skate. On a hill he gets up off the slope he is on. The arms are reached from where they lay (a hand moves 6 m
  a second at most, an elbow swings round at most 9 radians a second), and `_soles` keeps him on top of the ground.
  A man with a stick in his hand plants that hand like the other: the hand lies along the slope (`palmDown` takes it), which
  lays the stick on the ground. A gun is still held up off it. Before, the wrist was held
  14 cm up and the stick ran up to 41 cm into the ground. Each finger is measured against the ground under itself, not under
  the wrist, or a hill lifts the whole hand.
* **A fallen body rests on its own skin, not on bare joints** (`girth` and `thick` in rag.js): each body's mesh is
  measured once for how far it reaches behind and in front of each joint, and the ragdoll holds that side that far off the
  ground. With the fixed radii a stout man lay 18 cm in it and then began his get-up there.
* **A thrown body is drawn wherever it is** (`cullAt` in rag.js). The ragdoll keeps the actor's root on the ground under
  the hips, and each skinned mesh is culled by a sphere on that root. Over the sea the ground is the bed, 17 to 25 m down,
  so the crew of a sinking gunboat were never seen, in the air or floating: only their guns. The spheres now ride on
  the hips and go back to the root when he gets up. The root stays where it was.
* **A new way begins with the second point** (`MP.go`): the first is the middle of the square he is standing on, and men in a chase turned back to it each time you moved.
* **A man's shot is seen** (`a.recoil` = 2.8 on the Wreckers, foes.js; `_kick` in chars.js). Their guns moved a few centimetres, and the gun
  dropped to the hip the moment a burst ended, so from across a square nothing happened but a flash. Now the muzzle jumps about 15 degrees and the
  gun stays at the shoulder for 0.45 s after the last shot. Aim, timing and decisions are as they were; the flash and the bullet still start at the muzzle.
* **He lands from the last punch's hop in his knees** (`actor.dip`, bird.js). The third punch carries him 60 cm up; he came down onto straight legs
  and stood there. Now the hips go about 11 cm past standing and come back up within a third of a second. Drawing only.
* **The big shot's camera stops short of the suit** (`aim` in cam.js). It still draws in while the charge builds, but from 4.1 m at 53°, so the whole
  suit stays in the picture, boots and all, at under half its height. It was 3.0 m at 47°, and the suit's back covered most of the view.
* **A camera close to the sea rides over what passes**: `SR.Water.over(x, z)` is how much higher than the sea it has to be there.
* **Water through a wall** is `SR.breach(at, dir)` (breach.js): a jet and the heap where it lands, one mesh moved by hand, with its own surface of racing strands. White water scatters light
  in every direction, so its folds are painted (four sizes of foam, two more close up), not lit: with strong normals it turned into carved rock.
* **Water in a room** is `SR.Pool` (pool.js): the clear pool of the dive store, and the sea once it stands in the mine (`from`: where it comes in; `loss` and `own`: how murky). It is the first
  see-through thing to be drawn, and on Medium and High it gets a picture of all that is solid (`R.behind`, kept only while such water is in the level: `R.glass`). It bends that, and looks in
  it for what it mirrors, walking back the way the light came. What is not in the picture it makes up: the room's light, the lamps, and a deck with its posts, given as plain shapes. On Low
  that is all it has. **Its surface is not in the depth picture**, so where it covers a whole room say how high it stands (`R.see.uLid`): beams and smoke end there.
* **What strikes stone breaks it, fire scorches it** (`F.mark`): `hot` below 0 is a blow, drawn from a relief of broken stone (`assets/fx/blow.webp`, made by `tools/fx/blow.py`) and lit in
  the shader; above 0 it glows, cools in blotches and leaves soot. Wood, metal and cloth only get a smudge. A mark near an edge shrinks until it fits (`fits`). In the half-float picture an
  alpha below 0 brightens what is there, which is how broken edges catch light; Low clamps it and shows the dark half.
* **Smoke behind a rocket** (`F.trail`, `look: 2`) curls, frays, widens and thins out with age. One that comes at the hero has `near`, or it lies across them.
* **Whoever stands on the ground has a shadow under them on every quality** (`F.blob`, one sheet for all): soft, on the side away from the light that is baked into that place.
  `F.lie(bones, y)` and `F.lying(patches, k)` for somebody on the floor.
* **The coast's stone takes its colour from the weather**: `rock` in `R.ATMOS` is how much of its own warm colour it keeps, and how light it stays.
* **Faces that point inward** are not drawn, and a hull closed by a script can have some: `heal` (mat.js) turns them by their normals.
* **Things carried in both arms** are given by `P.carry({ mesh, hold })`: `at` from the breastbone, how it is turned, and for each hand where it is, where its fingers point and where its palm
  faces. The mesh has its middle at 0. At the bench, `grip` (build.js) lays a bare hand on a wheel or a rim, and `hand` holds a tool.
* **Lamps in the mine throw shadows** on Medium and High (`R.lampShadow`), one lamp at a time, because each means drawing the rock in its beam once more. In
  chapter 2 it is the Kettle's own. In chapter 1 it is the lamp of whichever guard is nearest (`SR.Guard.lamp`), so when he looks at Kit, Kit is lit and
  the shadow behind shows it; it goes out on one man before it comes on on the next. On Low a guard's lamp is only its beam. The
  Kettle does not throw a shadow in its own lamp.
* **Nothing is made in the middle of a fight.** The last thing before a chapter begins is `R.warm` (render.js): everything in the place is drawn once behind the
  loading screen, also what is hidden, and one of each thing that only comes later. Those come from `R.later` (what every level needs: people, machines,
  boats, light boxes) and from the level's own `makes: [...]` list, by name (`R.makes`) or as a function. **A new thing that appears during play goes into
  one of the two**, or the picture stops while its shader is built. A few bodies wait ready (`C.spares` in chars.js), the plates that machines lose are cut out
  at load (machine.js), and three.js may not throw a shader away with the last thing that wore it (`keep`). `tests/hitch.js` lists every shader built and
  every picture sent to the card during play: the first list should be empty.
* **Fire that burns in the open** is `SR.Flame([{ p, r, h, n }, ...])` (flame.js): tongues that lick, tear off and go out, up to eight fires in one draw, `set(i, k)` for how high. Its light is
  an `F.hold` that breathes (`burn` in mine.js). The smith's hearth flares for a while after the fires have been stoked.
* **The lamp on a cord** just inside the workshop's gate (`cord` and `swing` in mine.js) is a real pendulum with a real light: whoever comes in has it behind them, and
  `L.cord.kick(x, z)` sets it going (the gate being prised up, the whistle, a man thrown past, a slam, the Kettle brushing by). It dims with all the mine's lamps (`R1`).
* **An edge of light on people.** In the baked light a lamp behind somebody rims them in its own colour (`vll` in chars.js). Kit has an outline of their own
  (`a.edge`, set by `outline` in foot.js from `R.sideOf`): thin, warm on the side the light is on and cold on the other, strong in the dark and gone in a bright place.
* **The hero suits' own light** (`uHero` in rig.js) falls softly from behind and above and leaves out sharp edges. As a plain rim it drew dashed white lines round every plate.
* **Somebody at work** (`SR.Dig(m)`, dig.js): the man at the coal heap has a real shovel, both hands on it (`a.handAt`), his lance on his back meanwhile. He stops when he hears something, leaves
  the shovel standing in the coal and takes it up again afterwards. Another job for another man wants a file like it: one cycle, a few poses, the tool's path, and the hands follow the tool.
* **The stoker's lance is held at the hip** (`userData.hip` in props.js, the `hip` way of holding a gun in chars.js): grip hugged to the hip, elbow behind, muzzle level at
  about a metre. It is a steam pipe on a hose and he had it at his cheek like a rifle. Another heavy thing gets the same with `u.hip = true`. The steam comes from the muzzle,
  so it starts 40 cm lower; its reach, cone and burn (`lance` in foes.js) are as before.
* **What the rock hides is not drawn.** The mine is cut into pieces (rock 17 m across, things 9 m), and `tools/world/see.js` looks out from every spot of a
  1.25 m grid and writes down which pieces can be seen from there (`see` in mine.json). `Mt.see` (mat.js) shows the pieces on the camera's list and on the
  shadow lamp's, and only what the lamp can see throws a shadow. **After `mine.py` and `pack.mjs`, run `see.js` again**; without its list everything is drawn.
* **Shadows are cast by simpler bodies.** While a light draws its shadows, people are swapped for their farthest model (`R.plainShadow`; under a thousand
  triangles against seven or eight thousand) and suits for their far one (rig.js). Close up the two cannot be told apart.
* **The mine's rock has grain close up**: within about six metres the stone's own texture is laid over it once more, much finer (`gk` in mat.js), or the
  wall beside the camera is a blur.
* **Voices come first.** While somebody speaks, effects, music and weather go down (`A.frame` in audio.js) and `dip` takes a wide bite out of them round
  1.9 kHz, where words are made out. Measured on recordings of whole chapters, every line is to be 3 dB or more above everything else together.
* Everything a scene sets inside `scene(...)` must also hold when the player skips it: set the final state again after it.
* **One press skips a scene** (`scene(what happens, 'its slide')` in mine.js): a new press, half a second in at the earliest, because in the air Space is held to rise. The
  second word names its lines in `SR.GIST` (lines.js), and `SR.slide` (story.js) shows those on a dark page until the next press: at most two, only what the next part
  needs, and nothing the goal says anyway. A scene that is only something to look at has none. While the page is up `tick` in main.js takes no steps, so nothing goes on behind it.
* **Every figure and word of the HUD has a dark plate under it** (`dark` and `plate` in hud.js), the list of keys at the bottom right too: white spray and lit cloud run right behind them in a chase.
* **What is in the way is moved between two shots.** The Hermit falls wherever it was hit last, which could be right between the hero and the eye afterwards. While the view is on the wall, `tidy()`
  in boil.js sets the wreck down where it always lies after a save point (`h.layAt`), solid from then on, and nobody is left lying where the sea comes in.
* **A press is never lost.** The fighting code does not ask "was this pressed in this step" but `SR.In.want(action)`: pressed within the last .3 s and not
  used yet (`spend` when it is used, `forget` when somebody is knocked out or a scene begins). A click shorter than the arm's rise still fires one bolt,
  and the Kettle remembers two blows on top of the one it is in the middle of, so three quick clicks are the whole combination.
* **Esc is answered in one place** (`pauseKey` in menu.js), as are P and the pad's Start: play → pause → play, and one page back everywhere else. After an
  Esc a browser only gives the mouse back to a click, so going on from the pause that way asks for one ("Click to go on").
* **A fault in the code must never leave a picture that stands still.** `frame` in main.js counts: when no picture has come through for about a second, or when the
  story's own script has thrown (then the pictures go on but the story never would), `SR.Menu.jammed` puts up a page that leads back to the last save point. The
  fault still reaches the browser's console, and the tests, as before.
* **Kit throws bolts only where there is somebody to fool** (`P.canThrow`): not in the boathouse, whose chapter does not load the bolts either.
* **A phone held upright** is a third as wide as it is tall, so in cam.js the eye stands a little farther back there and less to the side, or whoever is played is half out of the picture;
  scenes get a wider lens, and `BW.fromSide` has numbers of its own. On the display `tall()` says so: no compass, and the arrows for what is off the picture keep clear of the texts and the thumbs.
  (An arrow under a thumb button comes in towards the middle until it is clear of it, `SR.Touch.over`; one on a gauge's label moves up or down past it, `beside`.)
  `text()` never writes smaller than 11 pixels on a touch screen, and `sub()` is how far under a figure its name then has to stand. While Kit's hands are busy at a bench the subtitles stand at
  the top on every screen.
* **Texts on the display never lie on each other.** Arrows at the edge keep clear of what is being said (`unsaid` in hud.js), and while a title is up on a phone, speech and news go under it (`:has(#card.on)` in game.css). While a boss's name and bar are up the compass is away (it lives in the same place). The names and distances at the markers are written
  in order (places to go before foes, near before far), and one that finds no room is left out; its mark stays. On a phone the goal stands in the middle under a boss's bar;
  `SR.Hud.below(px)` keeps so many pixels free between the two for something of a level's own (Patrol's lamps). `SR.Touch.left` and `.high` say where the flier's buttons begin, and the
  charge gauge gives way to them. Looked at in fights at 360×640, 375×553, 390×844, 667×375, 740×340, 844×340 and 844×390, the last two also with a notch.
* **A rig nobody sees sheds no light.** In some scenes the hero proper stands hidden where a stand-in is seen; bird.js puts the lamps out with `actor.root.visible`.
* **Our shots are drawn for the eye behind them** (`drawLines` and `strike` in combat.js). Seen from behind, a bolt is a dot that shrinks: so every bolt and charged blast leaves a line of light
  from the fist that fades from the moment it was there, carries a glow that never gets smaller than a few pixels, and what it does where it hits is drawn larger the farther away that is
  (and smaller at arm's length, where it would fill the picture).
* **Fire on Low has its own colours** (look 1 in fx.js). Added up without the HDR steps it was a yellow smudge. There it is laid over the picture instead, from red through orange to white by how
  hot it is, with creases from the same relief that shades the smoke, and a blast warms the air round it with one wide faint glow.
* **How sharp a phone's picture is** goes by a number of dots (`dots` in render.js), not by a share of the screen: .85 of a phone's 844×390 was a picture 330 dots high, blown up four times over.
  Phones get smoothed edges as well. `../autores.js` takes from both where a phone is too slow for them.
* **The stick comes along with the thumb** (`LEASH`, `RUN`, `WALK` in input.js). It runs, or flies, from 66 pixels out, and only stops below 42: before, both were at 72 from where the thumb came
  down, and a thumb that slid back by a hair dropped the hero out of a flight. The flier's buttons for all the time (Blast, Up, Down, Punch) lie where the thumb is, and those that have to charge
  first (Light, Catch) farther out. Every one of the flier's buttons also turns the view while it is held, or going up would mean flying blind.
* **With a thumb or a pad the view helps too** (`help` in cam.js), as long as "Aim help" is on. It turns at .58 of its speed while somebody is near its middle, unless it is a quick swipe, and while they are shot
  at it goes along with .6 of the way they move across it. Never with a mouse, never in full flight or a dive (there the view steers), nor while the sprats are being painted. Nor with a boss
  (`phases`): one aims at a part of it there, its middle goes another way, and it made the masts of the Breakwater twice as slow to break. A made-up thumb, a fifth of a
  second late, lands 65 bolts in a hundred on the men in the square of chapter 4 with it, and 50 without.
* **Speed shows in the air on Low** (the streaks in bird.js): there is no blur there, so there are two and a half times as many, wider, brighter and nearer.
* **Above a hundred knots the suit goes straight through a storm lantern** (`through` in bird.js, a hit of kind `ram`, which also sends out `ram`): one pass, one lantern, next to no speed lost and a
  little charge gained. Chapter 5 says so once the first two are down.
* **A new goal is said out loud first**: larger and in gold for a second and a half, then it settles into its corner (`told` in game.css; not for those who asked for less motion).
* **A lump of burning slag fades as it comes past the lens** (combat.js): on Low one of them filled half the picture.
* **Chips of stone are lit like the rock they came out of** (look 3 in fx.js): they tumble, thin when seen edge-on, turn light and dark, come to rest with their flight, and shrink close to
  the eye. Before, they were flat shapes brighter than the wall: confetti.
* **The flier's punch lands when the arm does** (`melee` and `stepLunge` in bird.js; the poses `blowAR`, `blowBR`, `blowCR` in poses.js, drawn back, landed and swung on through; the left's are
  made from the right's). The way there takes at least .11 s, so wind-up, contact and the frozen moment fall on the same step from any distance: `S.blow` counts down to it and on from it. It
  comes round wide and ends across the body, because from behind a straight punch cannot be seen.
* **The third punch in a row throws them** (`S.combo`, `S.fin` in bird.js; less than 1.05 s between two): half as much damage again, and `h.thrown` says how hard and how steep instead of the `THROW`
  table in foes.js. `S.mv` is the picture: `up` from the ground (from the hip, and the hero hops with it: `S.hop` is let down when the next blow cuts it short), `ham` in the air (both fists over the head and down, the whole body whipping forward), `low`
  for anybody who is lying down already, third or not: a step in and down on one knee. Before `low`, the suit threw itself flat on its face after them.
* **A wall is met with the boots** (`ahead`, `stepWall`, `onWall`; poses `wallO`, `wallL`, `wallP`). Flat into one at more than 34 m/s used to end in an ordinary hover. The legs now come round for it a
  fifth of a second before (a ray along the flight; `S.wl.t` counts up to the moment and on from it), the knees fold, the hero stays there for `WALL` seconds and is pushed off. Damage and the time
  without control are the same as before. Looking away from the wall with the flight key still held turns the push into a start at 44 m/s that way. `onWall` moves the drawn body so that the boots stand
  on the stone, and lets go of that little by little (`S.wo`): dropped at once, somebody who dies there jumps by 37 cm. `S.wl` has to be gone as soon as the flight is, or a hero who brakes just before
  a wall hangs in the air with the boots out. A push from something that moves (`P.bump`) does none of this.
* **A blow off the ground rolls him** (`react`). From in front, which is where most shots come from, it was all pitch and one arm and hardly showed from behind: from 8 damage up the suit now also
  rolls over to one side and, hovering, drops on its jets and catches itself. Only the drawing.
* **Every shot throws its arm** (`arm` in bird.js, `S.kick`): the hand goes back, up past the shoulder and out, the elbow lifts and the chest turns with it, then settles before that hand's next
  turn. Most of a recoil straight back along the aim is away from the camera and could not be seen: from behind he fired with both arms held still. Drawing only; the shot still leaves the fist as
  it is raised and flies at what you aim at.
* **Speed goes on after a landing** (`touchdown`, `grind`, `hold`; pose `skid`): down softly at more than 12.5 m/s it is a slide with one boot out in front, slower and with a direction held the run simply goes on,
  and with nothing held `hold` stops it short of any edge (a real step down: a slope of up to 35 degrees is not one). 20 m/s is the most anybody keeps, 9 after a hard landing. The slide is seen from behind, so it throws a fan of
  sparks off the boot and dust behind it (`grind`), and the crouch lets go over its last 0.3 s: held to the end he stood up in a tenth of a second.
* **In level flight the eyes are on the horizon**: `cruise` and `boost` bend neck and head back about 60 degrees. With 40 the helmet looked down at the water.
* **A long straight flight is never still** (`breeze` in bird.js, only in mode `fly`): smooth noise rocks, pitches and lifts the drawn body all the time, and every two to four seconds a gust kicks it through
  the same springs a blow uses. Half as much while aiming, a third with Screen shake off, none while pushing. The head takes 70% of it back out, so the eyes stay level, and turns into a turn before the body
  does (`hy`). Only the drawing: where the suit is, where it aims and where it is hit do not know about it.
* **The Kettle in the air** (`up`, `hit`, `P.ride` in kettle.js, poses in poses.js): its own jump goes `hopA` (driven up), `hopB` (tucked), `hopC` (legs down for the ground) by its speed and by how near the ground is, then
  `thud`. `hopC` is lower in the hips (`p`) so that the soles are at the ground when the body is: with bent legs they were 20 cm above it. A drop off a kerb only takes the pose as it gathers speed. On the hook it is towed (`tow`),
  thrown by a blow it is `fall`, and where a chapter carries it the chapter says how: `P.ride` = `up` (the shaft, `rocket`), `hang`, `fall` (`plunge`). Without that it stood to attention at 180 m.
* **A blow shows where it came from in the Kettle too** (`shaken` and `struck` in kettle.js). It takes the flier's poses `hitF`, `hitB`, `hitL`, `hitR` with the upper body (`S.reP`, `S.reT`, `S.reK`: there at once,
  gone in half a second) and is pushed about half a metre. Which blows do that goes by what they are **before** the armour, the difficulty and the help after failures (`raw`: any fist, spanner or claw, and anything else from 12
  up), or on Easy a spanner showed nothing. Standing still it is moved as somebody who stands (`S.brace`: the walk gets speed 0), so chars.js keeps one foot on the ground and steps with the other; with the walk's own
  steps both feet slid the whole way. Not while it punches, charges, slams or boils (a blow never takes a move away), and not in a scene, where it has to stay on its mark. Nothing hits Kit on foot.
* **The dark patch under somebody lies on the ground, not under the boots** (`ht` in kettle.js and foot.js, `P.height` in bird.js): it stays down, widens and loses the shape of the body as they go up, and is gone at 14 m. The ground is `S.gy`, which the hook's tow sets too.
* **A hook thrown from inside a wall goes through it** (rays that start in a box do not see it): with an arm flung out in a jump the fist can be in the wall beside you, so `throwHook` starts from the chest then, as `rivet` does.
* **A punch or a dive at something that moves goes along with it** (`recoil`, `under`, `board` in bird.js). A gunboat makes eleven metres a second. Whoever caught her up from astern
  hung a third of a second behind the gun before the fist landed (the lunge waited for a gap that never closed), and whoever stopped dead after the blow was run over by her cabin. Now the
  gap allows for her speed, the hero comes off the blow backwards and up with her speed in it, a dive over water follows the boat it was meant for and ends on her deck and not in the sea
  beside her, a punch from astern goes over the cabin (`BO.hump`) with the eye lifted for as long (`P.over`), and her hull and cabin are solid (`MP.shove`, the giant's too).
* **The steam suit's hook ends in the fist** (`stepHook` in kettle.js): whoever hangs on it is pulled by the chest, so arms and legs trail, to a place an arm's length ahead of the hero.
  `S.blow` counts down to the moment they get there, and the fist lands on that step; the body is stopped first (`SR.Rag.drag(..., 0, .97, true)`), or the blow would only slow it down. The
  camera moves out to the side for that half second (`haul`), because straight from behind the hero hides it all.
* **A hard landing is seen from behind** (poses `land3Hit` then `land3`, mixed by `LIVE.land3` in `js/bird.js` on `S.softT`): pressed into it for the first third of a second, then held down with the front
  boot out to one side, knee and fist to the other, and the free arm swept low behind. Narrow, or with that arm flung out at shoulder height (arm directions are in the body's frame, not the bowed
  back's), it read as a man standing up with one arm out. Drawing only: how long he is held is still `S.hardT`.
* **It lies with the ground.** On a slope the landing tilts with the hill, so fist, knee and both feet meet it
  together; by a wall it moves a little off the stone instead of putting a leg into it. The player does not move.
  The broken stone it leaves lies along the slope too, or half of it is in the hill and half in the air.
* **The slide lets go of the arms gently** (`slideArms` in bird.js): through the slide and 0.35 s after it the drawn arms turn no more
  than 11 degrees a frame. Blended with a running arm the slide's arm can be over half a turn away, and the blend then flips to the
  other way round (40 degrees a frame before). A blow or aiming takes the arms at once.
* **The slide lies with the ground too.** While the landing slide has the legs it tilts with the hill and takes
  the height of the drawn rock at once instead of easing to it (boots were up to 50 cm inside a slope). The sparks come off the ground under the boot. The player does not move.
* **His legs do not jump in a slide.** Into it the slide's pose comes on over about a tenth of a second (`show('skid', ...)`), out of it the lean comes off
  over an eighth (`lieK`), and what the springs of the air's pose still hold is let go with that pose (`swK`); left in, all four leg bones sprang back in one
  picture. No thigh and no calf turns more than 29 degrees in a picture (up to 39 before).
* **The take-off pushes.** Off the ground the suit is drawn as one long line, legs straight and toes down, arms
  driven down behind the hips, and only then gathers a knee. From a run it takes a moment longer to lie flat.
  It leaves the ground on the same frame as before.
* **Everybody stands on the paving.** The strip of paving raised round the harbour square is drawn but is not in
  what stops you, so whoever was on it stood ankle-deep, and a man knocked down lay half inside it. You, the men and
  the fallen are now drawn up on it, easing over the kerb. Where everybody is, what they run into, the camera and
  where a shot starts are as before.
* **A burst of the jets is the jets' own flame** (`S.flare`), never a flash left behind in the air. After a dive the view comes up by itself (`SR.Cam.level(pitch, seconds)`), so the landing is
  seen; what the player turns is added, and more than a little of it ends the help.
* **A menu page fits every screen**: what stands between its heading and its last buttons goes into `div.mid` (`middle` in menu.js), and only that scrolls. While a page is open the display is hidden.
* **The end card counts the whole chapter**, also what happened before a return to a save point: `SR.Menu.tally({ ko: 0 })` hands a level counters that live as long as the chapter.
* **The world goes on behind the end card** (`stage` in menu.js). A level puts the hero somewhere worth looking at and says how the eye stands round them: `SR.Menu.done(rows, { a, d, h, fov,
  yaw, c })`. The eye looks past them, so that they stand beside the words, or above them on an upright phone. A paint that was won is already on the suit; "Wear it from now on" keeps it
  (`SR.Suit.repaint` changes the colours of a suit that is already made). Without the second argument the game just stops behind the card.
* **After the story comes Patrol**: it is the first button on the last card and, from then on, on the title.
* **Every key can be changed** with the site's shared panel (`../keybinds.js`; `KB` in input.js lists the actions, their groups and their first keys; kept in `keybinds:stormrig`). Nothing on the
  screen may name a key by hand: tips and prompts write `{fire}`, and `SR.In.name(action)` says what that is right now. When a key or the language changes, input.js emits 'keys' and what is
  on the screen writes itself anew. Enter, Ctrl, Alt and the system key cannot be taken.
* **The Controls page has a tab for each body** (`CTL` in menu.js: Kit, the Kettle, Kittiwake), opens at the one being played, and says what each move does in a few words. The three lists lie on
  each other, so the page keeps its height from tab to tab.
* **A lamp on Patrol says how long and why** (`light`, `tick`, `dark`, `clock` in patrol.js). The one that burns is drawn large with its seconds in it: the time of a run, or the time until the
  first gunboat is there. Too late, it counts on in red. When it goes out it says why, once ("Out of time", "Two mines have hit her"), and the end of a call says by how much.
* **A mark behind something solid is faint** (`hid`, `veil` in hud.js): a place to go that is more than sixty metres off, with a rock well in front of it, drops to a good third. A tip over a
  foe turns to a thin veil until the foe is out from behind it.
* **First how to fly, then how to shoot** (opening.js): the second lesson waits until the first has been done, or for seven seconds.

**Boots on the hills.** Everybody is drawn on the rock you see, not on the coarser ground that stops them: before, most hillsides were drawn about 20 cm over the soles. It is drawing only, and costs under a microsecond a figure's foot.

**Boots on a side slope.** Each boot is put on the rock under it and turned to lie along it: the uphill knee bends, the hips go down for the lower leg, and a boot lifted to step or kick is left to the animation. It holds through the full-body blows too, which used to take the legs off the ground altogether (8 to 25 cm out on a 25 degree side slope, now as on the flat).

**The suits' own boots.** The legs kept toes and heels off the floor as if every foot were bare: an ankle 10 cm up and one point at the
toe. A suit's boot is longer and thicker, so it swung up to 5.6 cm under flat ground walking (the Kettle) and 5 cm in a punch or a sprint.
Each suit now hands over the outermost points of its boots' undersides (about 25 a foot) and the ankle is raised by whatever the lowest
of them needs. Within half a centimetre on flat ground now, for both suits. Drawing only, about 5 microseconds a frame.

**Kit's own soles.** On foot Kit uses the same test, with points taken from the shoe's skin (`soles` in foot.js), and one thing
more, since the walk and sprint clips are not flat: walking, both shoes were up to 2 cm over the floor as one foot took over, and
sprinting one went 1.1 cm into it. A low foot is now set down as well as raised, and the hips go down with it; a foot more than
3.5 cm up is beginning to be in the air, and more than 6 cm is left alone. Within 0.5 cm walking, creeping, jogging and sprinting
on the flat, and the feet are where they were along the ground. Drawing only.

**At a ledge.** Each foot used to go to whatever was under it, up to half a metre down or up, so beside a ledge one knee folded or a leg
reached into the drop. Now a foot more than 30 cm from the level the body stands on, or more than 22 cm with a sharp break in the ground
between, stays on that level (see the next paragraph for the boot itself). Kerbs, stairs and hills are
followed as before. Walking over eight ledges and nine hills, a foot is moved 30 cm at most (was 50, on up to a third of the frames).

**Boots at the edge of a step.** Walked off a step, you stop with your middle right on the edge, and one boot stood wholly out over the
drop at the height of the step. Now a low foot whose heel or toe is inside a step face or out over an empty side is drawn in (back,
forward or toward him, the least that will do, 32 cm at most, at no more than 0.9 m a second, so it does not jump). Slopes are left
alone. Drawing only; he stands where he stood. About 0.07 ms a frame.

**Out of a dash.** A dash moves him at 34 m/s for under half a second. The legs were told that speed, and when it ended they took
the loss as the hardest of stops: the hips fell from 90 cm to 40 and the back folded over, on every dash along the ground. The
legs are now told no more than a sprint (`TF.sprint`); the body still travels as before.

**Sorting the hills.** `skinOf` (mat.js) sorts a hill piece's upward faces the first time it is needed; one piece could take 73 ms in one
frame (a spot under three pieces 150 ms). It is now done 1 ms a frame (`skin.work`, from `Mt.lod`), pieces within 14 m of the camera
first lined up, 4 m squares (was 2 m): no frame over 1.5 ms measured, about 10 MB for all the hills round a chapter's ground. Until a
spot's pieces are ready `W.skin` says null and the old height is drawn.

**Shade under a fallen man.** On Low there are no real shadows, and the three or four round, level patches a body had were cut off by
a hillside and popped on and off. Now a soft patch lies under his head, chest, hips, knees, feet and hands, each on the ground as it is
drawn there and tilted with it, weaker the further that part is off it. It comes in as he comes to rest and goes as he gets up. With
real shadows it is drawn at under half strength, so the two do not add up to a black hole.

**A blow on the door.** A heavy hit on the hatch man's door used to slide him 28 cm with hardly a change of posture. Now `HP.dent`
starts `took`, and `HP.draw` turns it into `a.brace` (in over 0.09 s, out from 0.32 s to 0.77 s): in chars.js his hips drop 17 cm and go
13 cm back, the right foot steps 24 cm back, the back folds and the head is kept up, and the door is driven about 8 cm more in toward him.
Drawing only: the slide, how long the door is off its guard and what it stops are as before. The legs are also worked while `brace` is on
for a man past the near distance on Low, or the knees would not give there.

**A bolt is seen from the glove** (`muzzles` in `js/bird.js`, drawing only). The step that fires knows the hand only as it was drawn
last, a metre behind it in fast flight, so the flash and its lamp are put down after the picture has posed the hand, and the line of the
bolt hangs from a point that travels with the body (`muz`, read by `js/combat.js`). Where the bolt really goes and what it hits are as before.

**A thrown bolt is thrown with the whole body** (it was the left arm alone, over two feet held together). While Kit aims, `actor.coil` turns the chest back (about 29 degrees, the eyes staying on the mark), the hips go back and the throwing side's foot steps 30 cm behind (`actor.coilStep`, only when standing); as he lets go the chest comes through the same way and the weight goes onto the front foot, which does not move. Both are set in `foot.js` and applied in `chars.js`. A crouched throw goes down onto the knee the same way. The landing spot of the bolt and its noise are as before.

**A gunman waiting between bursts is not a statue** (`fidget`, foes.js). While he stands easy his weight goes from one leg to the other (3.5 to 8 cm at the hips, feet planted), a man with no lamp looks a little to one side (under 12 degrees, the gun stays on you), and a carbine man sometimes changes the magazine, only when there is time to finish it. Each man has his own times, on his own numbers, so the fight's dice are untouched. It is all gone by the time he has aimed: positions, aim, timing and damage are what they were.

## Rules the game plays by

* **Going down is never the end.** On foot you are marched back to the bench. The Kettle goes cold and the chapter carries on from its last
  save point. In the bird the picture goes black for a second and you are back near the fight (`K.downs` in levels/coast.js). If nothing
  has brought the player back after nine seconds (of the game's own clock: it must not overtake the story on a slow computer), menu.js does.
  A fail clears the glass: `SR.Hud.lost` leaves nothing but the card and what is being said, and the touch buttons go too. So does going down in the air, until the picture comes back.
* **Each time you go down, it gets a little easier there.** Between the same two save points every knock-out (or being caught) takes 12% off what
  hits you, until it is half (9% on Hard), and guards notice you that much later: `SR.ease()` in core.js. It is never mentioned. The Kettle cannot
  step aside, so its plates take most of a flame, a bullet or a wrench (`PLATE` in kettle.js), and Hard raises what hits it by 25%, not 50%.
  Measured with a test player that never dodges, on its first try: at the lift it holds every time on Normal and on Hard (lowest hull on Hard 78 to
  169 of 300); the Hermit knocks it out 1 time in 6 on Normal and every other time on Hard. Those are a machine's numbers: nobody has played it with these yet.
* **Ironwork is open.** Boxes with `lattice` (the storm masts) let my shots through to somebody close behind them and ring otherwise (`solid` in combat.js), and nobody's view stops at them.
  Without that a quarter of the places round a mast could not hit one or another of its coils.
* **Praise is earned** (`K.praise` in levels/coast.js): Tern has a word for several at once only when three or more go down within a second, and not again for forty.
* **A window has a pane** (`see: true`, mat 'glass' in penny.py). The camera stops at it; without one it backs out through the hole and films the room through the bars.
* **Losing costs something, and less than a restart.** In the bird a knock-out takes one charge and gives the other side a breath (`more` in
  `K.downs`): three more men up from the quay in the square, the gunboats and the storm masts half mended, the launch's boiler a bit. On Patrol a
  timed lamp loses a third of its time. On Hard you are back at the save point (`K.toll`), and a Patrol lamp is lost. The chase can be lost (more
  than 400 m behind for a second and a half: `gone()` in harbour.js, and never in the first six seconds of control) and won early (the launch's boiler
  has hit points of its own). It begins in the air behind the launch, looking at it, and the launch waits a little: nobody loses a chase during its scene.
  In the mine the foreman walks in and takes the plate back if the crawl is open or nobody is at the bench (anywhere along it counts) when he comes. Flying flat into rock, or into the sea at speed, hurts a little.
* **Nothing is watched twice.** After a failure the scenes already seen from that save point pass by at once, slide and all (`SR.Menu.seen`, in `scene()` in mine.js).
* **People talk while you work.** No scene longer than about 30 s before the end of the story, and no line that only makes one longer: the first minute at home is a shot, a walk to the microphone, a scene, and then the
  plan told on the way to the press; after the lamp is lit Kit stands on the gallery for a few seconds with the player's own eyes.
* **Steam is what the Kettle fights with.** 3.5 a second by itself, 7 for every blow that lands. The slam costs 15, a ram 14, Boil Over 45. Boil Over
  (130 within 9 m, and 60 back on the hull) is the reward for hitting people, not something that is simply there again.
* **The gunboats under the falling Kettle** (crown.js) have gunners who allow for the target's speed (`sure`) and lamps that light the water round them (`lit`): from 200 m up a boat
  without a pool of light is not there. The hero is moved by the level in that scene, so `P.step` is wrapped to tell the gunners how fast.
* **Gunboats fire together.** A horn, half a second, then nine shells from three hulls: hear it, and be somewhere else.
* **Every weapon has its own work.** The left button alone used to win everything. Now it is the quick one for whatever is light, and three things tell
  it so, each with a clank, a dull crosshair and, after a while, a tip (`dull` in hatch.js):
  * **The hatch man** (js/hatch.js, `man('hand', …, { hatch: true })`) comes on behind a ship's watertight door. Bolts and rivets ring on it. A heavy blast, a
    dive, the third ram, a slam, sprats, the Big Light or the winch hook take it off him, and the door knocks down whoever it flies into. From the side and
    from behind, and while he strikes, he is open. Against someone in the air he stands in front of the nearest man with a gun.
  * **Gunboats** wear plate: bolts only count on the gun on the bow, until it is shot out (`ring`, `unship` in machine.js). A dive or a punch tears it out.
    A man stands at that gun (`Gunner` in machine.js), round with it, his hands on the back corners of the mount's cheeks: they turn with the gun and do not tip, and the
    breech drops out of his reach when it points up. Only to be seen: no shot finds him, nothing counts him, he is not in `G.foes`. He goes over the side with his gun, or
    with her, once. `a.reachTo` keeps his hands there from further off than other people's.
  * **Shoals of lanterns** (`SR.Foes.shoal`, `K.shoal`): eight to twelve with one mind. They ring you at forty metres, draw together and glow for a second,
    all spit at once, and sweep past. One by one they are too many; sprats, a heavy blast while they glow, the Big Light or caught lightning (it leaps from
    lamp to lamp, `leap` in bird.js) take the lot. Under four left, they are ordinary lanterns again.
  Measured with the test player: the square 23 to 32 s with everything, not won after 70 s with the left button alone; three gunboats 20 s and 32 s.
* **A lesson only counts what it teaches.** The black buoys of chapter 3 are iron: bolts ring their bells, a heavy blast or sprats sink them, and the sprats' lesson
  ends when sprats have been sent.
* **The first fight in the mine comes in three lots** (`wakes` in boil.js), so that there is somebody left to try each blow on: three who run at you, one with a door, and then
  three through the boards behind you (`breakIn`: each plank its own way; the hole is too low for the Kettle, and in the walkers' map only while they come through).
* **Nobody has to search for the last man.** When a fight in the mine stands still for six seconds with one or two left, they get a red mark
  (`to` in boil.js; in the air `K.marks` does it).
* **Nobody turns up out of thin air.** Whoever is in a room or a street is there before the player can see it: squads are made asleep (`squad(l, true)`
  in boil.js, `hush` anywhere) and woken when it is their turn, when one is hurt, or when somebody comes within 12 m. Extra men come in some way you can
  see: down ropes at the lift (`man.rope`), running round a corner, out of the cloud, over the side of a boat. A sleeper out of view costs nothing to draw.
* **Down the ropes.** `land(n)` in boil.js picks the spot: open floor, nothing in the rope's way, a path to the lift, clear of the player and of the
  other ropes. A man can be shot off his rope, and the fall counts. `tests/ropes.js` tries a thousand landings; run it after touching the cavern.
* **The Hermit can always be finished.** Every second leg brings it down with its doors open, and so does a rock sent back or a wall. With no legs left
  the furnace boils over by itself: the doors rattle for three seconds and burst open for seven, over and over (`boils` in hermit.js).
* **The Hermit goes round what stands in the stope** (`standing` and `keepOut` in hermit.js): the timbers along the walls, the containers and the
  frame of the lift, whose four posts count as one block. With one of them right in front of it, it turns off and walks round (`round`, `side`)
  instead of marching on the spot, so the lift is cover for a moment and no more. A charge into one ends like a charge into the wall.
* **Its fire is hit from where it can be seen** (`faced` in hermit.js): fists have to be in front of the open doors, or they clank. So that nobody has to know that, the view leads round to it by itself
  while the machine lies there and nobody touches the view (`lead`), and it lies open for eleven and a half seconds, time enough to walk round.
* **The winch hook trips it.** The hook flies at the living leg nearest to the middle of the view (`HP.hookAt`), past claws and bow, not at the middle of the machine.
  In a leg while it winds up to charge or charges, it tears that leg off and the machine goes down with its doors open for 5.5 s (`HP.hooked`, event `hermitTrip`); at any
  other time it only hurts the leg. So that this can happen, it charges after the first leg it loses and now and then after getting up: first it backs or runs off about
  five metres (`runUp`, only with room behind it), whirls round if they are behind it, tucks in (1 s of warning) and comes. The hint is shown until the first trip.
* **The Big Light stops in what it hits** if that is as big as the Breakwater (`stops`); men and machines it goes straight through.
* **Lightning can be caught**: the storm's own, a pillar's in the cloud, and what a storm mast throws. A fist up (`storm`) when a mast hums, and its bolt
  fills the suit instead of hurting it; the first times one takes aim the game says so (`told` in eye.js).
* **The camera has room to breathe in the mine.** Where there is none behind, it climbs and slides in behind the helmet, so you look over the Kettle
  and not at its boiler (`lift` in cam.js). Eight feelers round the way back tell it that a corner is coming, so it draws in before the view is cut off,
  and goes out again gently. In whole runs of chapter 2 it was close up 7% of the time (28% before) and jumped about half
  as often. `tests/camera.js` measures it; run it after touching cam.js.
* **Whoever stands with their back to the wall stays in the picture.** Rock is only drawn from the front, so in a tall hall the eye may back up to
  2.2 m into it (`deeper` in cam.js), as long as all four corners of the picture still open into the hall (`opens`). What is drawn then goes by where the
  view comes out of the rock (`C.out`, `Mt.see`), or the whole mine would be. Where there is no room behind the right shoulder it looks over the left one
  (`shoulder`), and stays there while you aim. It is pulled in at 18 m/s at most: no more leaps. With the view turned once round close to a wall, the hero
  was in the picture 63% of the time in the first boss's hall before, 91% now; jumps of more than a metre in three runs of chapter 2: 20 before, none now.
* **Hanging in the air by a house, too.** Hovering .75 m from a wall and looking away from it, the hero was out of the picture at 7 looks of 10. The jets' own wash now carries them clear of
  a wall at their back, to 2.4 m (`offWall` in bird.js), if there is anywhere to go, and the eye may change shoulders there as it does on the ground (`ARM.hover`): 93 to 100% good looks.
* **A pose is measured against the turn that is drawn** (`a.root.rotation.y`), never against the step's `yaw`: a man who turned while he swung a wrench
  shook sixty times a second (`tests/steps.js` finds it).
* **Near a giant the camera steps back** (`big` in cam.js), and the Hermit gives way like a post does (`GIVES` in machine.js) instead of pushing the camera into the
  Kettle's back: the hero's head was out of the picture at 14 of 90 looks in that fight, now at 1 of 79.
* **The Breakwater's arms and masts pass through the view** and open up round the hero, two and a half times as wide as a post does (`SEE` in machine.js). Its hull and its house still stop the
  camera (`big` in breakwater.js). When its arms stopped it too, a swipe left nothing in the picture but rust.
* **A thrown bolt goes where the eye points** (`point` and `lob` in foot.js), as far as 14 m; the arc shows it while Throw is held.
* **What stands in front of you gives way.** Posts, loose boards and beams do not stop the camera, so they can end up before the lens. Whatever is between the
  eye and the hero opens in a fine pattern of dots, as wide as the hero, never the floor (`R.giveWay` in render.js, in the mine's materials and in
  those of the machines in `GIVES`, machine.js). In a whole run of chapter 1 all of the hero could be seen
  at every look; in chapter 2, at 967 of 968 looks more than 60%, and once 46%.
* **The Kettle goes through things.** A charge starts where the camera looks. Whatever takes away nearly half of its speed is a crash (kettle.js), at any
  angle: dust and stone, the suit thrown back on its heels, and Shift has to be let go before the next one. Timber does not stop it.
* **Wood breaks into its own boards.** Every wooden box in the mine the size of a crate can be smashed by a charge, a ram, a slam, a blast or the Hermit
  ("things that break" in boil.js). There is no second set of models: the corners of the crate's own triangles say which board each one belongs to, up to
  fifteen of those become loose things (`SR.Foes.toss`), and the rest is taken out of the cell's mesh. Where a crate stood, the baked light has a hole:
  `unlit` fills it from its neighbours at the start. Whatever lay on top falls (`SR.Foes.wake`).
* **A red mark belongs to the one it is over** (`K.marks` in levels/coast.js: by the enemy's own tag, not its place in the list), and goes when they do.
  It hangs over the head, never on the body, and fades for somebody close by in plain sight; of those outside the picture only the nearest three get an
  arrow, and distances are only written while few are left (`marks()` in hud.js). A mark on a part that is out of reach just now is hollow (`dim`).
* **Shots that do nothing say so.** A part that is only armour answers with grey sparks and a clank and sets `h.blocked`: the crosshair then shows a grey
  ring and "Armour", and after eight in a row the event `dull` lets the chapter say what to hit instead (`K.apart` for the Breakwater, at most three times in a fight: a tip that never leaves is not read). The aim help and
  the lock only take parts that can be hurt and be seen (`BW.sees`).
* **Never shot at without a goal.** Whoever is left when a part of the chapter is over is counted in the goal (`K.rest` in coast.js), and flees after a while.
* **The iron door takes blows from the first moment**, also while somebody is still talking about it.
* **The Breakwater has a blind side.** It turns nearly as fast as anybody can fly round it, so whoever gets past its shoulder it loses for about
  five seconds (its masts are on its back); then it groans and swings round hard (`aimYaw`, `lost` and `swing` in breakwater.js).
* **How big the Breakwater is, is one number**: `scale` in its constructor (2.3 in the fights, 2.1 in chapter 4's scenes; its lamp is 45 m above the sea). `this.z` is that size against the one
  its distances were tuned for (1.7): every distance in metres is multiplied by it, and it takes its time by the square root of it (`quick`), turns and swings its beam slower by it. Bigger
  without that is not bigger, only harder: its beam outran whoever kept a third further off.
* **The Breakwater moves from its hips.** Before a foot comes up the hips go over the other one, rise over it and fall forward onto the next step (the weight block in `BW.step`). A move
  adds to that and never sets the ship itself: `hip` (where the hips go), `pitTo`, `rolTo`, `twTo` (how the ship leans and turns), `thrown` (0 to 1: thrown into it, not leaning), `out` (an arm
  held out for balance) and `jolt` (a blow runs through it). When a claw hits is separate from this and as it was, only the slam stops walking a little sooner; it hits only where the claw you see gets to (`armOn`). Whatever cuts a move short (a stagger, a new try after you fall, the last stage, skipping its entrance) goes through `BW.drop`, so no foot stays in the air and no blow counts as landed already: a new field that a move sets is cleared there too.
* **Its elbows are hinges.** `MP.reach(upper, lower, hand, pole, true)` in machine.js keeps the joint square to the bend, and `a.pl` in breakwater.js remembers which side the elbow points to.
  Without either the plates of an arm spin right round when it goes straight out sideways. The rule "the Breakwater moves with its whole weight" measures that.
* **`BW.snap` breaks an arm or a mast off.** Never give the giant a value of that name, or the game stops when a player breaks one.
* **People are knocked out, never killed**: they slump, and the ones thrown into a wall slam into it, take more and slide down it
  (`rag.js`, `splat` in foes.js). Men out cold are cleared away once nobody is looking. They change to simpler or finer bodies with distance like
  everybody else.
* **A tip never lies over the goal** (`clear` in hud.js): it moves down as far as a goal of three lines needs.
* **A tip goes with the deed** (`SR.Hud.tip(text, seconds, done, how)`): when `done()` says so, but not before it could be read. If it runs out first it comes back later, unless `how` is
  `'once'`; `true` brings it back only while somebody is near.
* **Words stay off the hero.** On a phone held sideways what is said stands at the lower edge, and the flier's speed and height go while somebody speaks. The prompt of a thing to use
  stands beside whoever is to press it (`prompt` in hud.js), never on them.
* **The flight that opens a new game** can be flown again: Chapters, "Before the storm" (`SR.Menu.fresh`); "Start again" begins with it.
* **Paint** (`S.LIVERY` in suit.js, the Paint page in menu.js): Lifeboat for finishing chapter 4, Deep Water for chapter 5, Night Boat for 6
  patrol lamps, Salvage for 15.
* **Light is what gives you away** on foot (`P.lit`, 0 to 1). In the darkest corners a faint cold light shows Kit to the player only.
* **Crouching is always the better way** (guard.js): seen from half as far, and across a room a man needs a good two seconds to be sure and half a second
  more to believe it. Nobody is grabbed before they could have known. Kit drops the part when caught, and it lies there: the way already done is not lost.
  Measured on Normal with a test player that waits while a lamp points its way: 14 of 15 first thefts home (22 to 38 s), 13 of 13 second ones (76 to
  106 s) and 13 of 13 third ones (46 to 71 s, the run included). Crouching along blindly 6, 8 and 5 of 10. Walking upright: none.
* **The men on their rounds** (`begin` of chapter 1 in mine.js; `Gd.sight` in guard.js) each have a route with waits, a lamp or none, and their own eyes: `sight`
  (how far), `sure` (seconds from nothing to certain), `sway` (how far they look round while they stand). A man's state is `gm`: round, hm, look, chase, nap, post.
  To give a man another mind change both his brain and its label (`mind` in mine.js).
* **The run after the bell** (`alarm`, `running`, `hunt`): the men keep two metres behind anybody who runs, call, and light up the way; whoever stops for more
  than a second has them on their neck. At the drain they stay outside (`shutOut`). **The siege** (`besiege`, `heave`, `prise`): two men lift the gate in jerks, and
  the clock (68, 50 or 42 s) only runs while the player can do something. Lost, it begins again with more time.
* **Tab shows the way** (`SR.Way`, way.js; the flag on a phone): a line of small lamps along the floor to the gold marker, round every corner, for four and a half
  seconds, and the view turns to it. In the air only the view turns. It uses the walkers' map; a chapter with a door that map does not know gives its own points
  (`L.way`, the three crawls in mine.js). The way keeps an elbow's room from walls, props and edges where there is any (`wide` in `W.path`). After 38 seconds
  without getting any nearer the game says that Tab is there. At every save point after the first the hero and the view turn to the first stretch of it
  (`Way.face`, when nobody has touched anything yet).
* **Whoever is played never sinks out of the picture** (`tip` in cam.js). With a wall close behind, the eye comes near and climbs, and then the view tips down after the hero (`nod`), turns after them
  a little (`pan`) and the lens widens. `C.dirs(true)` is the way the player looks, only for finding the eye's place; everything else, the crosshair too, goes by what is in the picture (`C.dirs()`).
  Whoever looks up on purpose is left to it, and nothing of it happens while aiming. Measured with `-.1` pitch at 21 to 23 places, eight ways round, standing and walking: the middle of the heavy suit in the
  lowest fifth of the picture 17% of the time before, .7% now; Kit's 29% before, .3% now. Turning round evenly, the picture never jerks.
* **What comes right up to the lens thins out** (`R.lens`): the hero's own chimneys and anybody thrown past it, in the same dots, from about a metre on; Kit only by half; nothing of it in scenes.
* **The heavy suit weighs something** (`gait` and `weigh` in kettle.js): slower steps, longer, hips that sink at each footfall (`a.sink`), a trunk that rolls over the standing leg (`a.sway`) and leans into
  speeding up and braking, chimneys that ring (`suit.jar`), dust and chips at a run. After a slam loose stones hop, steam goes off at the joints and a star of cracks stays in the floor.
* **No body jumps from one pose to another** (chars.js, bird.js, kettle.js, hermit.js). `a.ease(sec)` carries the pose on the screen over into whatever comes next: call it on every hard switch (the ground
  gained or lost, one blow out of another). It costs the controls nothing, only the picture follows. One gait gives way to the next over an eighth of a second. A foot that stands keeps its place and
  heading; how high it is and how it tilts follows the pose. No toe or heel goes under the floor (`a.rise`: how far the suit's soles lift the body; `a.tread`: also while `noFootIK`). `S.tti` in bird.js is the
  time until a dive hits: the legs swing through in the last fifth of a second.
  No arm turns faster than 40 degrees in a sixtieth of a second (`_quickest`), and an elbow or a forearm that would change sides swings round (`elbow`, `m.f` in `setHandWorld`). Men hold their guns properly
  out to 45 m on every quality. A test: load a script with `HOOK=` that compares each bone with the picture before.
* **Pulling up has weight** (`_give` in chars.js): when anybody on the ground brakes at 8 m/s² or more, the knees give, the back rounds forward and the pack and limbs carry on, then it stands again in about
  half a second. Picture only, the stop is as quick as before. A sprint gives the suit about 15 cm, a walking pace next to nothing. Not the heavy suit, which has springs of its own, and not while the flying suit gathers to take off or lands hard (`actor.noGive`, set in bird.js), which have crouches of their own.
* **A blow has a wind-up you can see, and lands when the arm is out**: `at` in `MOVES` is the moment in the clip when the fist is furthest, for a clip whose own mark is late. The Kettle's shoulders draw back
  first (`actor.flex`). The Hermit's claws gather speed (`a.go`), and `stepTo()` makes its feet step to where they belong; `stepTo(true)` puts them there at once, only behind a cut.
* **Nobody wades in out of their depth.** `W.deep(x, z, floor)` from the chapter (mine.js: the pool) stops Kit at knee height, as at any other edge.
* **A tip stays until it has been done.** `Hud.tip(text, seconds, until, foe)`: with an `until` it goes as soon as that is true, and if its seconds run out first it
  comes back every quarter of a minute (with `foe`, only while there is somebody near to try it on). `SR.In.tried('melee')` is the usual one. Weapons are
  taught while there are people left to use them on: in the first fight two of the four stand off until the other two are down. **On a phone the same tip is
  worded for thumbs** (`THUMB` in hud.js); a new tip that names the stick, looking or sweeping needs a line there too.
* **What a lesson tells you to hit can be hit from there.** The buoys for the sprats stand in one sweep of the head and inside their range; anything too far
  says "Too far" under the crosshair. Red marks sit on what has to be hit, not above it, and the Big Light bends up to three degrees toward it.
* **Spanish** is in `js/es.js`: every word on the screen and every subtitle; the voices stay English. `tools/es-check.py` fails on a
  string without Spanish.

## Chapters 2 to 5, beat by beat

The lines are in `js/lines.js` (ids in brackets) and already recorded.

* **2 Boiling Point** (mine). Dark; "There's something here." The Kettle lights itself. Workshop fight (ram, slam), the gate comes off
  its runners, the haulage way (rivets, hook), the cells, the iron door (charge it twice), the great stope: hold the lift (Boil Over),
  the Hermit (legs first, then the fire behind its doors). Its boiler goes up, the container it carried is blown through the mine's wall, sticks there while the cracks
  begin to spray, and then the sea has it out again: that hole stays, and the level fills from it. One shot of steam up the shaft, with
  the mine's timber coming down it: steer round it, or lose hull and height. Then the coast by
  night (levels/crown.js): out of the shaft like a cork, too high, into the storm. Lightning fills the rig and it has to go somewhere:
  one lance of it, ten seconds long, swept across six gunboats that race in rings round the lifeboat and shoot back; from the one that goes down it jumps to
  the next. A hit costs charge and height. Then the boiler goes cold, it is a long way down, and the
  lifeboat's crew get a line on Kit.
* **3 The Penny Light** (coast, evening). Boathouse: Tern's forecast to nobody; Vane visits, kind, and says "forty" (nobody underlines it).
  Three building jobs: press the shell, wind the coil, seat the lens. On the press Kit's hands hold the near corners of the table (0.45 m from the middle of a head
  0.68 m across), so the head never passes through them; he draws back a little as it comes down and they jump as it lands (`games.press.hands` in build.js). Kit has the controls after about nine seconds (a microphone to try), and Tern tells the plan
  on the way to the press. The long suit-up, feet to helmet, Tern calling the parts. The doors
  open. Rise and hover; a flowing course of thirteen channel lights round the Sisters; boost; sparkcasters on old buoys; sprats; the Big Light on the wreck on
  Gannet Rock, which goes to pieces: glowing sheets of her fly off the ledge, splash and sink (there is one charge for it, and no more until the storm); the storm comes; catch a bolt on purpose. A light at Porthveor where there is none.
* **4 False Light** (coast, storm). Porthveor: the Wreckers have the harbour crew up on the sheerlegs in a fish cage. The brake is cut, so
  get under it and set it down (miss it, and it hangs by one last strand for two and a half seconds; miss that, and it winds itself back, with nobody
  the worse for it). Six rifles on the quay: mark all six and let go once. The square; three gunboats; push the *Marigold* off
  the Teeth and, when the charge is gone, call the lightning through the rig and into her hull; chase the false light out among the stacks:
  it is Vane's launch ("I sank eleven. Go home, dear."). The launch can be stopped early by shooting it, and it can get away. Limping home, a bolt puts the Penny Light out with eleven boats running for it. Kit
  takes the lens out of the breast, carries it round the gallery in both hands against the wind, the only light on the coast, sets it in the great lamp and winds that up by its
  handle: the beams come up and go round as fast as the hand does. They turn; Kit has a moment on the gallery to watch them. Then the Breakwater comes up out of the sea and takes the
  whole lantern off the tower. The boathouse: a bull's-eye off the old light, 140 years old and cracked ("I would give it ten minutes").
  Drag the dead rig to the stand, seat the glass, fill it from the storm.
* **5 The Eye** (coast, storm then eye). Through the storm wall; quiet; three masts; the Breakwater stands up. Arms (chains at the shoulders),
  the feeding mast on her back, the lamp on top (our lens). Whoever hovers over her once the masts are gone gets the blast of her boilers. Last blow: hold the other end of the bolt. Kit pulls Vane out of the sea.
  Dawn on the quay: "That was me." Tern's last forecast.

## The coast (tools/world/coast.py, assets/world/coast.*)

One world for chapters 3 to 5, Patrol and the end of chapter 2. The land is on the **+Z** side, the open sea and the storms on **-Z**
(the swell runs toward +Z). Sea level y = 0. Bounds x -1500..1500, z -1650..1350; the land carries on past them, only to be seen.

| Place | Where (x, z) | What |
|---|---|---|
| Mainland | coastline near z 640..760 | cliffs 40..75 m, moor behind, coves, a beach or two |
| **Porthveor** | harbour round (420, 640), quay along z 700, town up the valley to z 900 | mole, quay 3.2 m above the sea, fish market, crane, square, 45 to 60 houses climbing in terraces, church on the hill, lit windows |
| **The Penny Light** | island at (-300, 120), about 170 x 120 m, top 24 m | white tower with a lantern gallery near y 58, cottage, wall, steps down to the **boathouse** |
| Boathouse | at the foot, doors and slip facing -Z | 20 x 11 m inside, open rafters: bench, press, coil winder, lens stand, gantry the rig hangs in, the Kettle's corner, table, stove, bunk, lifeboat gear |
| The Sisters | (-180,-180) (-120,-260) (-60,-210) | three stacks, 40 to 65 m |
| The Needle's Eye | (-420,-330) | arch, about 55 m tall, hole 30 wide and 35 high |
| Long Merrin | (-820,-250) | ridge 420 x 120 m, 60 m high, with the Gut, a slot 28 to 36 m wide, right through it lengthways |
| Gannet Rock | (150,-470) | slab 38 m high with a wrecked coaster on its ledge (pieces that can fly) |
| The Teeth | (640..760, 430..500) | two rows of rocks outside the harbour |
| Wheal Sorrow | cliff at (-900, 760) | three engine houses, chimneys, the shaft's headframe |
| **The Storm Engine** | reef round (150,-1150), radius 230, flat at y -6 | three masts (62 m) on rock bases at radius 125; the middle 70 m clear for the Breakwater |

Skerries and small stacks between, so there is always something to fly past.

**The knee cap stays on the knee.** Its shell stands further off the joint than the leg under it, so on a folded knee (a slide, a landing, the crouch before take-off, braking) it hung in the air; it is now drawn in as the knee bends (`fold` in suit.js). The heavy suit's caps do the same, by up to 6 cm: folded they stood 9 to 12 cm off the leg against 4.5 standing, now 5.4 at most. Drawing only.
