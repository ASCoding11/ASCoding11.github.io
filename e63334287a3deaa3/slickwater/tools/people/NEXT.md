# People: where it stands, and what to do next

Paused on the lead's word: the map comes first, and new skills for animation are on their way. No new clips, retargeting, moving faces or
hair until then.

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

## Speed

- 100 people on Medium add about 40 calls and 230k triangles, near the whole budget of 250k: a lighter near shape, or fewer full actors.
- Taking up a new body costs up to 14 ms, about 25 times on Medium, mostly near the start: spread it, or do it while loading.
- Never measured on a real graphics card or a phone.
