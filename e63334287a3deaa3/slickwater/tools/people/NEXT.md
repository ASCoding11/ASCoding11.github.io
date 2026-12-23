# People: where it stands, and what to do next

Animation is open again: `MOVES.md` has what was compared with MotionKit, what was chosen and what is still wrong.

## Animation: start here

Everything plays through `js/chars.js` (layers), `js/anim.js` (clips) and `js/motion.js` (acts, carrying, ways of walking). Clips come from
`../blacktie/tools/anims` (Agent 00X's, not to be edited) and `moves.py` here. `tests/people-check.js` measures jumps between frames.
Everything below was judged from still pictures; nobody has yet watched these clips as moving video.

Weakest first:
1. `startle`: only a part of `cower` faded in and out, not a real flinch. It needs a take of its own.
2. `handsUp`: one waving arm and its mirror image over a nervous stand, so both arms are the same.
3. `lean`, `leanText`: standing takes with the hips moved back to a wall by arithmetic. No foot up on the wall, no pushing off it.
4. `photo` (filming): a loop of about a second and a half, played slowly.
5. `phone`, `cower`: one take for everybody. `chat`: one each for men and women in the crowd.
6. Seated clips change by a slow fade, and nobody's feet find a step: the seat has to be 0.46 m up.

Missing: diving out of the way, getting in and out of a car (`js/vehicles.js` puts the driver straight in), putting a mask on, handing
something over, climbing stairs with a hand on the rail. `hail`, `knock`, `tryDoor`, `laugh`, `stretch`, `yawn`, `face`, `around` and `shrug`
passed the jump check but have not all been looked at.

## Looks

- More kinds of New Yorker: couriers, doormen, street vendors, students, tourists, more old people, winter coats. The 44 there are repeat
  in a street of 100.
- Close up: hats are smooth shapes, the ski mask looks like thin stretch cloth, some short hair is flaky, a wide open mouth is black
  inside. The enforcer and the marksman wear the same uniform. Odell's beard is thin; Fenn wears shorts; Mara's hair is pale on the crown.
- Far away: nobody under an umbrella raises an arm, coffees and bags are not drawn, big hair is a smooth shape.

## People who are not on their way (`js/idlers.js`) and dogs (`js/dogs.js`)

Benches, stoops, bus shelters, chess tables and walls have people; some walkers have a dog. `tests/idlers-check.js` goes to four districts and
takes pictures. Not good yet:
- They sit down out of sight and never come or go by themselves: nobody walks up to a bench, no bus picks anybody up.
- Chess players sit like anybody else: no hand goes to the board, and there are no pieces on it.
- Friends on one stoop don't talk to each other. From far away all who sit share one pose.
- One dog shape in eight sizes and coats, all with hanging ears. They never sniff, sit or bark, and they follow their person through whatever the
  person walks through (fenced tree beds: that is the path in `js/peds.js`).
- Somebody frightened further than 40 m away may get up in other clothes.
- Still missing: strollers, more shopping, ball players, the drummer. All bodies here are adults, so there are no children.

## Speed

- `tests/crowd-check.js`, everybody and their dogs. Times Square in the rush: 33k triangles for 68 people on Low, 233k for 157 on Medium
  (it varies: 215k to 248k, and the limit is 250k). The chess tables of Washington Square: 34k and 191k. A lighter near shape would help Medium.
- Taking up a new body costs up to 14 ms, about 25 times on Medium, mostly near the start: spread it, or do it while loading. (measured before js/idlers.js)
- Never measured on a real graphics card or a phone.
