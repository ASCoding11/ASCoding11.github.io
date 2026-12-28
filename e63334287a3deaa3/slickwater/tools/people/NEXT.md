# People: where it stands, and what to do next

Animation is open again: `MOVES.md` has what was compared with MotionKit, what was chosen and what is still wrong.

## Animation: start here

Everything plays through `js/chars.js` (layers), `js/anim.js` (clips) and `js/motion.js` (acts, carrying, ways of walking). Clips come from
`../blacktie/tools/anims` (Agent 00X's, not to be edited) and `moves.py` here. `tests/people-check.js` measures jumps between frames.
Everything below was judged from still pictures; nobody has yet watched these clips as moving video.

Weakest first:
1. `startle` and `handsUp` are posed by arithmetic on the finished skeleton (`flinch`, `surrender` in `js/motion.js`), as no capture has either. Everybody's hands go up
   their own way; everybody of the crowd near a loud shot or a crash flinches when the sound gets there (`RP.Motion.fright`). Check: `tests/flinch-check.js`.
   Guards and City Patrol do not flinch. Far away (no actor) nobody does.
2. Out of the way of a car a passer-by lunges and nearly falls (`trip` in roles.txt, given instead of the fighters' roll in `RP.Motion.own`): one take for everybody, and nobody ever does fall.
   Its `lunge=` takes out the ground js/peds.js covers itself (6.6 m/s, gone after 0.55 s): change both together.
3. `lean`, `leanText`: standing takes with the hips moved back to a wall by arithmetic. No foot up on the wall, no pushing off it.
4. `photo` (filming): a loop of about a second and a half, played slowly.
5. `phone`, `cower`: one take for everybody. `chat`: one each for men and women in the crowd.
6. Seated clips change by a slow fade, and nobody's feet find a step: the seat has to be 0.46 m up.

**Hits and falls.** A hit that doesn't put somebody down is `a.flinch(dirX, dirZ, k, part, point)` in `js/chars.js`: springs on chest, head, hips, knees and upper arms, by where it lands (`part`:
head, torso, arm, leg; `point` gives the side) and where it comes FROM. Knees give without the feet leaving the ground. The state is `a._hit`; `a._flinch` is the startle of `js/motion.js`
(the two shared a name once, and hitting somebody who was startled threw an error). `part` changes the look only, damage goes by `region`. Falls are `js/ragdoll.js`: knees, elbows and ankles bend one way only (`HINGE`), a body
that lies nearly still is braked until it stops, and the top of a box (stairs, a roof, a deck, a car) holds it like the ground does. Boxes under 0.24 m wide and over 0.4 m high (handrails, fences) don't hold a body, it goes to the ground beside them (`thin`, `rails`), and with more than two fifths of
its weight over an edge it goes over (`rag.over`). Check: `node tests/rag-check.js [falls]` (no browser, seconds: flat ground, roof, stairs, hill, handrail, edge). `Q=low node tests/play.js tests/hurt-check.js`
checks which way each hit moves the body (`PICS=1` draws the falls). Heavy hits on guards also play a captured stumble or stagger (`g.stagger` in `js/ai.js`).

Missing: putting a mask on, handing
something over, climbing stairs with a hand on the rail. `hail`, `knock`, `tryDoor`, `laugh`, `stretch`, `yawn`, `face`, `around` and `shrug`
passed the jump check but have not all been looked at.

## Looks

- More kinds of New Yorker: couriers, doormen, street vendors, students, tourists, more old people, winter coats. The 44 there are repeat
  in a street of 100.
- Close up: hats are smooth shapes, the ski mask looks like thin stretch cloth, a wide open mouth is black
  inside. The enforcer and the marksman wear the same uniform. Odell's beard is thin; Fenn wears shorts.
- Far away: nobody under an umbrella raises an arm, a coffee is a plain box, big hair is a smooth shape.

## People who are not on their way (`js/idlers.js`) and dogs (`js/dogs.js`)

Street benches, café tables, stoops, bus shelters, chess tables and walls have people; some walkers have a dog. The benches and chairs of the parks,
the red steps and the famous places are `js/spots.js`'s (Street life); where both know a seat, ours gets up. `tests/idlers-check.js` goes to four districts and
takes pictures. Not good yet:
- They sit down out of sight and never come or go by themselves: nobody walks up to a bench, no bus picks anybody up.
- Chess: `RP.Idlers.sets()` holds who belongs together. Only the nearest table (Low) or three have pieces, and only with two opposite each other; one of six openings is
  played by heart (castling too, no en passant), then the next is set up. Every piece has its own shape (one BatchedMesh). Street life's people play too.
- Friends on a stoop, a bench or at a café table talk by turns (`actor.speak`), without a sound. Nobody lifts a cup from a café table. From far away all who sit share one pose.
- A dog walker (`RP.Dogs.pack(m, 5)`): at most one at a time, by day, not on Low. The leads all end in one hand and do not wind round anybody.
- `js/saddle.js`: the two nearest delivery riders (four on High, none on Low) are real bodies with a helmet; farther off the simple figure of js/cars.js.
  Robbed of the bike, somebody else than the rider stands there (js/couriers.js picks them). Check: `tests/saddle-check.js`.
- One dog shape in eight sizes and coats, all with hanging ears. They never sniff, sit or bark, and they follow their person through whatever the
  person walks through (fenced tree beds: that is the path in `js/peds.js`).
- Somebody frightened further than 40 m away may get up in other clothes.
- Strollers (`motion.js`: `stroller`) go straight through bags of rubbish and tree beds like whoever pushes them, their wheels don't turn, and from
  far away the arms of whoever pushes still swing. In the rain nobody covers up.
- Still missing: ball players, the drummer. All bodies here are adults, so there are no children.

## Faces, hair and kinds

- The front edge of a bob is a hard line, like a cap's; a few strands stray across the face at an angle. nyf02 and nyf12 have moles from their photographs. nyf06 has a streaky patch at the side of
  the neck. The neck is a little darker than the face. New faces: look at every side view first, a coloured light in one of them stays on the nose.
- Kinds still missing: street cleaners, cooks on a break, people dressed for the cold,
  Hasidic and Muslim New Yorkers in their own dress (with care, not as a costume), wheelchairs and canes. All are adults of one or two builds.
- `people-check`: "a walker from the crowd handed to the AI" failed in 2 of about 17 runs, cause unknown; it now prints who was near.

- Backpacks (`actor.backpack` in `js/wear.js`, `h.pack` in `js/crowd.js`): about one walker in five, one shape in seven colours, measured to each body. Whoever sits or leans simply has none,
  so it goes when they do and comes back after. From far away it is a plain box. Check: `tests/packs-check.js`.

- Two people with the same body (3.5% of the pairs within 15 m in a full Times Square) differ in the main garment and the hair, not in face, build or trousers; nyf15's suit can't be dyed (its cloth counts as skin).
- `tests/people-check.js`, "no pose jumps", failed once in some fourteen runs (December 24) and never in 677 rounds of the same moves alone. Cause unknown; the check now says which move and joint.

- Blank test pictures (only the HUD on the page's background) are not a fault of the game: `js/sharp.js` resizes the canvas when frames are slow, which empties it, and a test that steps by hand takes its picture before the next frame. `RP.Sharp.off()` at the start of the test stops it.
- Short hair: the edge is soft from a metre on (Medium and High, `SOFT` in `furOf`), but still a little too even at 1.6 m, like the edge of a wig.

- nyf03: a faint line where neck and chest meet, still there at 2 m (the rest of the necks are lit as one skin with the chest now). medicf: a dark patch at the temple. Long hair at the middle distance parts into loose strips over the cheek (nyf11, nyf16, seen from the side).

- Who belongs where: `RP.Crowd.fit(body, x, z)` in js/crowd.js knows it, and those who sit and lean (js/idlers.js) go by it, as do backpacks, bags and ways of walking. The passers-by are chosen in js/peds.js (`wears`), which would have to multiply by it. Nobody walks on the High Line yet (js/spots.js), and Grand Central has no hall to go into.

## Speed

- `tests/crowd-check.js`, everybody and their dogs. Times Square in the rush: 30k triangles for about 68 people on Low, 228k to 246k
  for about 157 on Medium. Since the third far shape (`simple()` in js/crowd.js, from 38 m) four runs with about 210 people: 214k to 222k (limit 250k); one Low run 49k of 60k. The chess tables of Washington Square: 34k and 190k. At most two
  passers-by at once have their finest shape on Medium (`FINE` in `js/chars.js`). A lighter near shape would help, and so would the player's, 48k.
  With the fourth shape, simple shapes in shadows (`onBeforeShadow`) and two far hair layers: 195k to 197k on Medium (212 people), 28k on Low (95).
- Taking up a new body costs up to 14 ms, about 25 times on Medium, mostly near the start: spread it, or do it while loading. (measured before js/idlers.js)
- Never measured on a real graphics card or a phone.

## Between the clips

- Weight: four springs in `js/chars.js` (`_mass`) lean, bank and dip the body from how it really moved, for everybody. `tests/moves.js` films it as the player's
  own numbers drive it. Turning round at once from standing still has no foot that pushes off: the legs are the walk's from the first step.
- Cars: `js/board.js`, from the `enter` and `leave` events. Only the player. The doors of our cars do not open, so the body goes through a shut one;
  `RP.Board.door(v)` says how far one should stand open. Motorbikes, boats and helicopters are still a jump. People thrown out of or getting into other cars: not yet.
- A planted foot in a sprint is let go at 99% of the leg's length. When changing that, measure feet that are NOT held as well: letting go early makes
  `people-check` pass and the feet slide.
- Stairs: `_slope` in `js/chars.js` is how steep the body really moves. Down them the steps get shorter and quicker and the hips sink evenly (`_hy`). The first step
  down still dips a little, as the slope is only known once they are on it. Film: `tests/moves.js`, a sixth value in a row, 1 up or -1 down.
- Along a wall `js/peds.js` go() side-steps at full walking speed while the body faces the wall: about 1 % of the time, and it looks like gliding. (Street life's file: turn them the way they go.)
- "young" walk: fingertips up to 4 cm into the thigh on nym20, nym22, nym03. Low has some 14 bodies. Look-alike dyes now count as the same clothes (`likes` in js/crowd.js) and the suits have seven colours that can be told apart; in the first minute of a game, while bodies still arrive, Times Square has about 5 look-alike pairs within 15 m.
- Pictures from a camera of your own: set it inside `RP.Cam.update`, not in a late system, or street furniture outside the game's own view is missing.
- Owner rule since 24 December: no more models, pictures or motion from outside, and none converted or traced. Shape people in code.
- At night (seen at Times Square, W 45th): shop paint, white crossings and the walls beside shop windows still burn out to white; only people have a ceiling (`C.LAMPS`).
- nym22's collar shows a small hole on the lighter shape (LOD1).
