# Starting characters by kind of game

Copy the nearest one, then tune the move the game is about first. `style: name 60` lays a style underneath at 60%; the `all moves` line
and each job's own numbers go on top. Every text here can be pasted into Motion Lab (Share, Load this text).

## Contents
Fighting · Platform · Real-life sport · Shooter or open world · Stealth · Horror · Brawling comedy · Party wobble · Small kids · Stop motion · Drawn like the 1930s · Superhero

## Fighting game
Readable poses, long freeze, almost no wind-up on the light punch, a clear one on the heavy.

```
character: Fighter
body: ink
style: fighter
standing: guard
punches: jab windup=10 hold=34 | cross windup=18 | uppercut
big punch: risingUppercut windup=52 hold=70 recover=66
kick: spinKick
```
Tune first: `hold` (light 30-40, heavy 60-75) and `recover`. The gap between them is what makes heavy feel heavy.

## Platform game
Leaves the ground at once, floats at the top, drops fast.

```
character: Hopper
body: chibi
style: platformer
walk: jog
jump: cartoonJump crouch=6 legPush=84 gravity=68 hang=74
running jump: runJump crouch=6 legPush=80 gravity=68 hang=66
```
Tune first: `gravity` with `legPush` (height), then `hang`. Set `actor.jumpDelay = 0.04`. Let the player still steer in the air, and count a press made just after leaving an edge.

## Real-life sport
```
character: Athlete
body: runner
style: real
all moves: impact=58 overlap=14
throw: pitch
kick: soccerKick snap=58
jump: jumpHigh legPush=58
```
Tune first: `recover` (weight) and `stride`. Keep `exaggerate` between 46 and 58.

## Shooter or open world
Calm hips, steady head, and the legs stay out of the way of the aim.

```
character: Trooper
body: olu
style: real 80
all moves: head=30 hipSway=36 bounce=42 armSwing=40
walk: walkFast
dodge: roll windup=16 recover=38
```
Give the upper body to the weapon and set `actor.aim` so the body faces the sights while it moves any way.

## Stealth
```
character: Shadow
body: runner
style: sneaky 60
walk: sneak
run: sneakRun
sprint: run impact=20
punches: jab snap=70 | bodyShot
dodge: roll impact=12
```
Tune first: `low` and `lift`. Quiet reads as slow feet and soft landings, not as a slow body.

## Horror
Uneven timing scares more than speed does.

```
character: The slow one
body: civm3
standing: idleZombie tremble=16
walk: walkZombie uneven=46 speed=40
run: runZombie uneven=30
sprint: runWild
punches: streetPunch windup=70 snap=70
big punch: haymaker windup=78 snap=64
```
Tune first: `uneven` and `windup`. A long warning and a fast finish is the frightening part. `pop=30` adds twitches.

## Brawling comedy, dumb punches
```
character: Big Dave
body: brute
style: dumb 80
walk: swagger
punches: dumbPunch | haymaker wild=80 follow=88 | dumbPunch wild=100 load=90
big punch: smash hold=48 recover=80
jump: jumpHigh legPush=36 armSwing=90 impact=84
```
Tune first: `wild`, then `follow`: how far the body is dragged after its own fist. The stumble at the end is the joke, so leave `recover` high.

## Party wobble
```
character: Wobbler
body: bean
style: ragdoll 80
walk: walkFunny2
run: runWild
punches: dumbPunch
celebrate: danceWild
```
Keep the controls sharp while the body wobbles: `loose` bends the picture only, never the steering.

## Small kids
```
character: Pip
body: kid
style: cartoon 45
walk: skip
run: runFunny
jump: cartoonJump hang=40
celebrate: jacks
```
Soft landings (`impact` 25-40), no long freezes, big happy celebrations.

## Stop motion
```
character: Clay man
body: clay
style: stopmotion
walk: walkFunny
jump: jumpHigh crouch=62 hang=30
```
`fps=20` is about 12 poses a second. Keep `overlap` and `loose` at 0: springs give the trick away. Draw the scene at full rate.

## Drawn like the 1930s
```
character: Inky
body: ink arms=62 legs=62 hands=72
style: rubberhose
walk: doubleBounce
run: scramble
```
Everything bounces on the beat, even standing still. Match the walk's steps to the music.

## Superhero
```
character: The Comet
body: hero shoulders=66 muscle=66
style: superhero
run: runF
jump: jumpHigh legPush=100 gravity=46 crouch=78
big punch: risingUppercut hold=52
kick: jumpKick
```
Tune first: `impact` with a camera kick and dust on `land`. Height only impresses when the landing answers it.
