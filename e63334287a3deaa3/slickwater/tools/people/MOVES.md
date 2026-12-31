# How people move: ours against MotionKit, move by move

MotionKit (`../motionkit`, the site's animation skill) and our library come from mostly the same captures, so for about sixty moves there was
nothing to choose. What MotionKit adds is sliders, feet put back on the ground, and a few takes we lacked. Each was looked at as a film strip
(`node tests/strip.js`) and measured (`node tools/people/kit.js audit`). **Nobody has watched them as moving video.**

| Move | Better | Why |
|---|---|---|
| Stand | ours, through its sliders | same takes; a character each |
| Walk, brisk, cool, stroll, slow, flee | ours, through MotionKit | same captures, planted feet (below) |
| Guards' round | MotionKit `walkSure`, heavier | slower (1.1 m/s), arms held off the belt; the plain walk through sliders looked like everybody's (26 December 2026) |
| Run (men) | MotionKit `run` for Jonah and guards | upright and natural; women's `runF` stays |
| Aim, crouch and step while moving | ours, through MotionKit | planted feet |
| Hurt walk, crouch forwards and back | ours, untouched | MotionKit made no real difference |
| Sprint | ours; Mara's is the men's, through its sliders | hers was the frightened run: upright, small arms, it read as a jog (compared on 26 December 2026) |
| Running jump | MotionKit `runJump` for Jonah; our leap with a run's arms for Mara | our leap alone was a ballet leap |
| Standing jump, vault, roll, climb, landings, dodge | same | same takes |
| Jab, cross, hook, uppercut, kick | ours, with each role's sliders | same takes |
| Jonah's big punch | MotionKit `haymaker` | a real wind-up |
| A robber's punches | MotionKit `streetPunch` | not a trained boxer's |
| Getting hit, dying, getting up | same | same takes |
| Out of breath after a sprint | MotionKit `idleBreathe` | we had none; quieter than it should be |
| Pick up | ours | reaches the ground |
| Cover, lean out, aim, fire, reload, sit, talk, phone | ours | MotionKit has none, or the same |
| Getting into and out of a car | ours, posed (`js/board.js`) | no capture in either |
| Dive out of the way | nobody | `diveRoll` is an acrobat's somersault |
| Acted walks (old, sad, angry, march) | none used | caricatures: natural walks with sliders instead |

## Setting off at a run

`st.want` is the speed somebody means to reach (`js/player.js`; for all others `goal`, from `js/ai.js`, `police.js`, `peds.js`, `switch.js`). With it the body leans and the legs
drive from the first tenth of a second. Before, everybody glided upright until the speed was there. `tests/moves.js` films it (rows with "start run").
`tests/acts.js` films vaults, climbs, jumps, drops and sneaking in the game itself.

## Feet, honestly

How far a planted foot slides inside the clip, ours then through MotionKit, in cm: walk 4.9 / 0.1, women's run 3.2 / 0.2, brisk (women) 4.6 / 1.6,
aiming forwards 6.8 / 0.1, aiming backwards 5.2 / 0.5, aiming right 6.6 / 0.3, crouching left 4.6 / 0.1, flee 3.2 / 0.9.

**In the game most of that was already hidden**: `js/chars.js` holds a planted foot still whatever the clip does. The largest slide measured in the
game (`tests/people-check.js`) was 2.4 cm before and is 0 to 2.5 cm now, depending on the character. The better clips are a sounder base, not
something a player will notice. What a player can notice is that people no longer all move alike.

## Known faults

- Joints that snapped over in one frame (a wrist while getting up or falling forward, a toe in the leap and in `flee`) are evened out as the clips are read: `calm` in
  `js/anim.js`. Left alone on purpose: the legs of a walk or run (its feet would slide) and the arm that strikes.
- `jonah.leap` sinks 3 cm.
- The young still differ from the plain walk only slightly.
- `young` is the loose, bouncy walk of the brief's teenager. Every body in the game is an adult.
- In the far crowd (`js/crowd.js`) everybody still shares one walk for men and one for women.
