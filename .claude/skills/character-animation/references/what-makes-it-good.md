# What makes an animation good

From a study of 100 games praised for their animation, published frame data, and movement science. Numbers marked (e) are estimates
from looking and trying, not measurements.

## The fifteen lessons that came up again and again

1. **Fast to contact, extra frames around it.** Two or three frames of swing; the time goes before and after.
2. **Freeze on contact.** Both bodies stop for a moment. The camera, particles and controls keep running.
3. **Short wind-up for players, long for enemies.** The player feels delay; an enemy's wind-up is the warning.
4. **Few strong poses beat many weak ones.** If the still frame does not read as a silhouette, more frames will not help.
5. **Poses may run at 12 or 24 a second, the camera and controls never.** That is how drawn-looking games stay responsive.
6. **Power comes from the ground up**: foot, hips, chest, shoulder, elbow, hand, each peaking after the last.
7. **Weight is delay and recovery**, not slowness. A heavy strike is as fast as a light one in the middle.
8. **Jumps leave at once, float a little, fall fast** in platform games. Realistic jumps show the crouch.
9. **Loose parts arrive late**: head, hands, hair, cloth, tail.
10. **Stretch for the camera.** Limbs that grow a little at full speed read as speed.
11. **Copy real poses, set the timing by hand.** Capture alone plays too slowly for a game.
12. **A few poses and good code beat hundreds of clips** when the character must react to anything.
13. **A body that is hit tries to save itself**: a step, a hand out, eyes on the danger.
14. **Fix the contact and move the rest.** Feet stay where they land and fists stop on the target.
15. **Personality is in the numbers.** The same walk with different sway, bounce and posture is a different person.

## Timing

| Strike, in frames of 1/60 s | Wind-up | Swing | Freeze | Recovery |
|---|---|---|---|---|
| Light (e) | 2-3 | 2 | 6-8 | 7-10 |
| Medium (e) | 4-6 | 2-3 | 9-12 | 11-15 |
| Heavy (e) | 8-12 | 3 | 13-16 | 18-26 |
| An enemy's warning (e) | 30-60 | 3-4 | 10-15 | 40-70 |

- Street Fighter 6, Ryu: 4, 6 and 10 frames to the hit for light, medium and heavy; recovery is about 1.8 times that every time.
- Freeze by damage, from Smash Ultimate's published formula: `min(30, floor(damage * 0.65 + 6))` frames. 8 damage is 11 frames, 20 is 19.
- People notice a change after about 0.13 s and press a button about 0.22 s after it. A wind-up meant to be dodged needs 0.35-0.5 s (e).

## Walking and running

- A planted foot must not slide. Viewers notice less than 21 mm.
- Do not speed a walk up. Faster people take longer steps too: stride ÷ height = 0.67 × √(speed in m/s). Blend to another gait.
- Ordinary walk 1.25 m/s, jog 2.5, run 3.5, sprint up to 9.4. People change from walk to run at about 2.06 m/s.
- The hips are lowest just after the foot lands: 7% into a walking stride and 15% into a running one. Get this wrong and a run looks like a bouncy walk.
- Arms swing against the legs and the chest turns against the hips. Taking either out is what makes a walk robotic.

## Jumping, landing and gravity

- Take-off speed is `sqrt(2 × g × height)`, time in the air is `2 × speed ÷ g`. Gravity changes the air time, **not** how long the push takes.
- An ordinary standing jump: 0.70 s down, 0.30 s push, the hips dip 36 cm, 37 cm high.
- Landing: from 75 cm the ground pushes back 2.9-5.2 times body weight. Hard is a shorter stop with less knee bend (about 77° at the deepest) and a jolt in the head and arms. Soft is deep (about 117°) and takes 0.3-0.4 s.

## Punching, kicking and throwing

- A fist lands at 6-12 m/s. Under 5 reads as a push.
- In hooks and uppercuts, junior boxers get 67-71% of the fist's speed from the shoulder, elite ones 50-55%, with three times the force or more. So a dumb punch is a big slow arm wind-up with little hip and a finish that runs away with the body. It is not just a slower punch.
- Foot, hip, trunk, shoulder, elbow, 0.03-0.04 s apart (e). The fist is fastest just before it lands, so react on the contact frame.
- A roundhouse meets the target 31% of the way through; the other 69% is getting the leg back. A trained foot peaks at 13-15 m/s.
- Overhand throw: 0.145 s from the front foot landing to release. Hips peak first, then the chest, then elbow and shoulder, 0.02-0.05 s apart.

## Loose parts and springs

- Time to halve the distance to the pose: neck 0.035 s, elbow 0.03, wrist 0.045, fingers 0.06 (e).
- Damping 0.6 swings 9.5% past, 0.4 swings 25% past. Realistic stays under 10%.
- Step a spring exactly or in small fixed steps, or it explodes when the frame rate drops.

## Stop motion

12 poses a second, no motion blur, and 0.3-0.8° of random difference in every joint on each new pose. Hold poses. Keep the camera smooth.

## Where the evidence is thin

No measurements were found for climbing up a ledge, dodge-roll timing, underarm throws, haymakers or front kicks, so those moves are judged
by eye. The full notes and sources are in `research/` in the engine's own repo.
