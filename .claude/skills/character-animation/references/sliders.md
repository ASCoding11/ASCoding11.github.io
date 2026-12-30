# Sliders, moves, styles, bodies and joints

Written by `tools/skill-docs.js` from the engine itself. Do not edit by hand.

## Contents
Sliders · Joints · Moves · Styles · Bodies

## Sliders

All run 0 to 100. "Rest" is the value that leaves the capture alone. "Does" shows what 0, 50 and 100 turn into: a plain number multiplies what the capture did, unless it says otherwise.


### Timing

| Slider | Rest | 0 / 50 / 100 | For | What it does |
|---|---|---|---|---|
| `speed` | 50 | 0.3 / 1 / 2.8 × | all | How fast the whole move plays. |
| `windup` | 50 | 0.3 / 1 / 3.2 × | strikes | How long the body loads up before it goes. Short feels responsive, long warns the other player. |
| `snap` | 50 | 0.35 / 1 / 2.6 × | strikes | How fast the punch, kick or throw itself travels. |
| `hold` | 0 | 0 / 0.18 / 0.36 s frozen | strikes | Freezes the pose on contact. Fighting games use this to make a hit feel heavy. |
| `recover` | 50 | 0.35 / 1 / 3 × | strikes, jumps | How long the body takes to come back. This is where weight lives. |
| `pop` | 0 | 0 / 0.5 / 1 share | all | Rushes between the strong poses and lingers on them, like hand-drawn animation. |

### Force

| Slider | Rest | 0 / 50 / 100 | For | What it does |
|---|---|---|---|---|
| `gravity` | 50 | 0.16 / 1 / 3 × Earth | all | 50 is Earth, 0 is the Moon. Changes how long jumps hang and how hard they land. |
| `legPush` | 50 | 0.5 / 1 / 1.75 × | jumps walks and runs | How hard the legs push off the ground: jump height, or spring in a walk or run. |
| `crouch` | 50 | 0.35 / 1 / 1.7 × | jumps | How deep the body loads up before leaving the ground. |
| `impact` | 50 | 0.3 / 1 / 2.6 × | jumps walks and runs | How hard the body hits the ground: a shorter, deeper stop, the head and arms thrown down, and dust. |
| `hang` | 0 | 0 / 0.5 / 1 share | jumps | Floats at the top of the jump and drops faster after, the platform-game trick. |
| `power` | 50 | 0.1 / 1 / 2 × | strikes | How much the hips and chest turn into the strike. Low is all arm. |
| `weight` | 50 | -1 / 0 / 1 light to heavy | all | Heavy bodies start late, sink lower and stop late. Light ones do the opposite. |

### Body parts

| Slider | Rest | 0 / 50 / 100 | For | What it does |
|---|---|---|---|---|
| `armSwing` | 50 | 0 / 1 / 2.2 × | all | How far the arms travel. |
| `elbows` | 50 | -55 / 0 / 75 ° added | all | Straighter or more bent arms. |
| `armsOut` | 50 | -14 / 0 / 55 ° added | all | Holds the arms away from the body, for big chests or balance. |
| `twist` | 50 | 0 / 1 / 2.4 × | all | How much the chest turns against the hips. |
| `bend` | 50 | 0 / 1 / 2.2 × | all | How much the back curls and arches through the move. |
| `lean` | 50 | -28 / 0 / 38 ° added | all | Leans the whole body back or forward. |
| `hipSway` | 50 | 0 / 1 / 3 × | all | Side to side and turning of the hips. |
| `head` | 50 | 0 / 1 / 2.4 × | all | Low keeps the head steady like an owl, high lets it bob. |
| `look` | 50 | 28 / 0 / -32 ° down | all | Looks down or up. |
| `bounce` | 50 | 0 / 1 / 3 × | walks and runs | Up and down of the body in each step. |
| `stride` | 50 | 0.35 / 1 / 1.65 × | walks and runs, strikes, jumps | How far each step, or a step-in, reaches. |
| `lift` | 50 | 0.25 / 1 / 2.8 × | all | How high the feet come off the ground. |
| `stance` | 50 | -0.09 / 0 / 0.24 m wider | all | How wide the feet are. |
| `low` | 0 | 0 / 0.18 / 0.36 m lower | all | Lowers the whole body on bent knees. |

### Strike

| Slider | Rest | 0 / 50 / 100 | For | What it does |
|---|---|---|---|---|
| `load` | 50 | 0 / 1 / 2.2 × | strikes | How far back the body coils before striking. |
| `wild` | 0 | 0 / 0.5 / 1 share | strikes | Turns a clean strike into a big dumb one: arm way back and wide, body thrown after it. |
| `follow` | 50 | 0.1 / 1 / 2.2 × | strikes | How far the body carries on after the hit. |
| `reach` | 50 | -0.25 / 0 / 0.4 m further | strikes | Lands the strike closer or further away. |
| `aimUp` | 50 | -0.55 / 0 / 0.55 m higher | strikes | Lands the strike lower or higher. |
| `aimSide` | 50 | -0.45 / 0 / 0.45 m aside | strikes | Lands the strike to one side. |

### Style

| Slider | Rest | 0 / 50 / 100 | For | What it does |
|---|---|---|---|---|
| `exaggerate` | 50 | 0.3 / 1 / 2 × | all | Pushes every pose further from standing still. Realistic games sit near 50, cartoons near 80. |
| `overlap` | 0 | 0 / 0.07 / 0.13 s late | all | Hands, head and forearms trail behind the body, joint by joint. |
| `loose` | 0 | 0 / 0.5 / 1 share | all | Puts every joint on a spring. High is a rag doll. |
| `overshoot` | 30 | 0 / 0.35 / 0.7 share | all | How far a loose joint swings past before it settles. Needs some looseness. |
| `squash` | 0 | 0 / 0.5 / 1 share | all | The body squashes on impact and stretches with speed. |
| `rubber` | 0 | 0 / 0.5 / 1 share | all | The striking arm or leg stretches as it flies. |
| `goofy` | 0 | 0 / 0.5 / 1 share | all | Wobbly head, flapping elbows, uneven steps. |
| `uneven` | 0 | 0 / 0.5 / 1 share | all | Favours one side, up to a full limp. |
| `tremble` | 0 | 0 / 0.5 / 1 share | all | Shaking from cold, fear or effort. |
| `fps` | 100 | 8 / 15 / 0 poses a second, 0 = every frame | all | How many new poses a second. 12 is "on twos", the look of drawn and stop-motion animation. |
| `boil` | 0 | 0 / 0.5 / 1 share | all | Tiny differences on every new pose, as if a hand had moved the puppet. |

### Body parts

| Slider | Rest | 0 / 50 / 100 | For | What it does |
|---|---|---|---|---|
| `fist` | 50 | -1 / 0 / 1 open to tight | all | Open fingers or tight fists. |

### Style

| Slider | Rest | 0 / 50 / 100 | For | What it does |
|---|---|---|---|---|
| `effort` | 50 | 0 / 1 / 2 × | all | How much the face shows the work. |

## Joints

One joint at a time: `head.amp=70`, `foreArmR.lag=30`. Fields: `amp` how far it moves (rest 50), `lag` how late it arrives (0), `loose` a spring of its own (0), `x` `y` `z` degrees added (0).

`hips,Hips` `spine,Lower back` `chest,Middle back` `upperChest,Chest` `neck,Neck` `head,Head` `shoulderL,Left shoulder` `upperArmL,Left upper arm` `foreArmL,Left elbow` `handL,Left wrist` `shoulderR,Right shoulder` `upperArmR,Right upper arm` `foreArmR,Right elbow` `handR,Right wrist` `thighL,Left hip joint` `shinL,Left knee` `footL,Left ankle` `toeL,Left toes` `thighR,Right hip joint` `shinR,Right knee` `footR,Right ankle` `toeR,Right toes`

## Moves

**Standing**: `idle` Relaxed idle, `idleF` Relaxed idle 2, `idleBreathe` Heavy breathing, `idleNervous` Nervous, `idleAngry` Angry, `idleDrunk` Dizzy, `idleReady` Ready stance, `idleOld` Old and stiff, `idleZombie` Zombie sway, `idleCrouch` Crouched, watching, `guard` Fighting stance (posed)

**Walks**: `walk` Walk 1.4 m/s, `walkF` Walk 2 1.3 m/s, `walkFast` Brisk walk 1.5 m/s, `walkStroll` Stroll 0.7 m/s, `walkCool` Cool walk 1.0 m/s, `walkSure` Confident walk 1.1 m/s, `walkGame` Game walk (hand keyed) 1.1 m/s, `walkProud` Proud 0.7 m/s, `walkStrut` Strut 0.7 m/s, `walkHappy` Overjoyed 1.4 m/s, `walkSad` Sad 0.6 m/s, `walkAngry` Angry 0.9 m/s, `walkHeavy` Big and heavy 0.9 m/s, `walkOld` Old, `walkLimp` Limp 0.6 m/s, `walkDrunk` Dizzy stagger 0.8 m/s, `walkMarch` March 0.6 m/s, `walkStiff` Stiff 0.6 m/s, `walkCarry` Carrying something heavy 0.6 m/s, `walkBack` Walk backwards 1.4 m/s, `walkL` Sidestep left 0.4 m/s, `walkR` Sidestep right 0.5 m/s

**Walks with character**: `walkZombie` Zombie 0.4 m/s, `walkRobot` Robot 0.3 m/s, `walkChicken` Chicken 0.6 m/s, `walkPenguin` Penguin 0.2 m/s, `walkDino` Dinosaur 0.6 m/s, `walkCat` Cat burglar 0.8 m/s, `walkTiptoe` Tiptoe 0.7 m/s, `walkMonk` Monk glide 0.5 m/s, `walkFunny` Silly walk 0.9 m/s, `walkFunny2` Silly walk 2 1.2 m/s, `walkGorilla` Gorilla 0.4 m/s, `walkDark` Feeling in the dark 0.4 m/s, `walkBeatChest` Chest beater 0.6 m/s, `doubleBounce` Double-bounce walk (posed) 0.9 m/s, `cartoonSneak` Cartoon sneak (posed) 0.6 m/s, `swagger` Big swagger (posed) 1.0 m/s

**Runs**: `jog` Jog 3.3 m/s, `run` Run 3.1 m/s, `runF` Run 2 3.1 m/s, `sprint` Sprint 5.9 m/s, `runGame` Game jog (hand keyed) 5.8 m/s, `sprintGame` Game sprint (hand keyed) 8.3 m/s, `runInjured` Injured run 3.5 m/s, `runFunny` Silly run 3.5 m/s, `runFunny2` Silly run 2 2.2 m/s, `runSuper` Superhero run 1.8 m/s, `runRoad` Desert bird run 1.6 m/s, `runWild` Flailing arms run 1.4 m/s, `runKnees` High knees 1.0 m/s, `runPlane` Aeroplane arms 1.3 m/s, `skip` Skip 1.6 m/s, `runZombie` Zombie run 1.1 m/s, `scramble` Cartoon dash (posed) 5.4 m/s

**Crouch, roll, dodge**: `sneak` Crouch walk 0.8 m/s, `sneakRun` Crouch run 1.8 m/s, `sneakGame` Crouch walk (hand keyed) 0.7 m/s, `roll` Dodge roll, `diveRoll` Dive over and roll, `duckRun` Run and duck under, `slide` Slide start, `sidestep` Dodge sideways

**Jumps and landings**: `jump` Standing jump, `jumpHigh` High jump, `jumpDeep` Deep crouch jump, `jumpFwd` Forward jump, `jumpLong` Long jump, `runJump` Running jump, `leap` Running leap, `jump360` Full spin jump, `landGame` Landing (hand keyed), `landNinja` Hero landing, `vault` Run and hurdle, `cartoonJump` Cartoon jump (posed), `groundPound` Ground pound (posed)

**Flips**: `backflip` Backflip, `sideflip` Side flip, `cartwheel` Cartwheel, `handspring` Front handspring

**Punches**: `jab` Jab, `cross` Cross, `hook` Left hook, `hookR` Right hook, `uppercut` Uppercut, `haymaker` Haymaker, `bodyShot` Body shot, `streetPunch` Untrained punch, `combo` Boxing flurry, `lungePunch` Karate lunge punch, `dumbPunch` Big dumb punch (posed), `smash` Double-fist smash (posed), `risingUppercut` Rising uppercut (posed)

**Kicks**: `kick` Front kick, `roundhouse` Roundhouse kick, `sideKick` Side kick, `spinKick` Jump spin kick, `jumpKick` Flying kick, `soccerKick` Soccer kick

**Throws**: `pitch` Baseball pitch, `football` Football pass (left hand), `throwGame` Overhand throw (hand keyed), `underhand` Underhand pitch, `jumpShot` Basketball jump shot, `casualThrow` Casual throw, `bigThrow` Cartoon throw (posed)

**Swings and weapons**: `batSwing` Baseball bat swing, `golf` Golf swing, `chop` Chop wood, `sword1` Sword cut, `swordHeavy` Heavy sword blow, `swordCombo` Sword combo, `bow` Bow and arrow

**Hits, trips and falls**: `hitChest` Hit in the chest, `hitHead` Hit in the head, `knockback` Knocked back, `stagger` Guard broken, `stumble` Stumble, `stumble2` Trip and catch yourself, `facePlant` Fall flat on the face, `banana` Banana peel slip, `rugPull` Rug pulled away, `ko` Knocked out, `getUp` Get up (face down), `getUpBack` Get up (on the back)

**Climb, push, carry**: `pickUp` Pick up a box, `push` Push something heavy 0.3 m/s, `ladder` Climb a ladder, `swim` Swim, `dribble` Dribble a basketball, `sit` Sit

**Feelings**: `cheer` Cheer, `clap` Clap, `wave` Wave, `laugh` Laugh, `shrug` Shrug, `yawn` Yawn, `angryTalk` Shouting, `jacks` Jumping jacks, `surprise` Cartoon surprise (posed)

**Dances**: `danceSilly` Silly dance, `danceCool` Cool dance, `danceWild` Wild dance, `danceGame` Dance loop (hand keyed), `danceChicken` Chicken dance, `charleston` Charleston, `breakdance` Breakdance, `salsa` Salsa

## Styles

`style: cartoon 60` in a character, or `MotionKit.mix('cartoon', 0.6)`.

- `natural` The capture itself, nothing pushed. 
- `real` Quick to start, honest weight, small follow-through. Sports and shooters. windup=34 snap=56 recover=44 overlap=12 loose=8 overshoot=18 impact=56 effort=55 hold=8
- `snappy` Almost no wind-up, a freeze on contact, quick recovery. windup=12 snap=72 hold=24 recover=34 pop=24 follow=62 exaggerate=60 overlap=18 power=60 legPush=60 gravity=62 crouch=24
- `fighter` Big readable poses, long freeze, the hit held. windup=30 snap=88 hold=52 recover=46 pop=46 load=68 follow=66 power=72 reach=62 exaggerate=68 effort=80 fps=60
- `brute` Slow to load, slow to recover, the ground shakes. weight=88 speed=42 windup=66 recover=68 load=66 power=70 impact=82 legPush=42 bounce=62 hipSway=66 armsOut=66 stance=66 overlap=30 hold=34 follow=66 effort=75
- `light` Weight off, up on the toes. weight=18 speed=58 bounce=62 legPush=62 lift=60 impact=30 recover=34 windup=32 snap=62 overlap=10
- `cartoon` Pushed poses, squash and stretch, everything trails. exaggerate=82 squash=52 pop=48 overlap=34 loose=18 overshoot=48 hold=18 load=76 follow=74 crouch=74 legPush=64 hang=34 bounce=72 lift=64 effort=85 armSwing=60
- `rubberhose` 1930s cartoons: bendy limbs, a bounce on every beat. exaggerate=78 rubber=78 squash=62 overlap=58 loose=34 overshoot=60 bounce=88 elbows=36 hipSway=72 lift=68 bend=72 fps=60 goofy=14 load=78 follow=78
- `anime` Long load, one violent frame, then a held pose. windup=58 snap=96 hold=60 recover=56 pop=72 load=78 follow=82 power=80 reach=64 exaggerate=74 hang=58 legPush=74 gravity=60 lean=60 fps=60 effort=90
- `stopmotion` Twelve poses a second, each one a little off, no blur. fps=20 boil=34 pop=22 exaggerate=62 overlap=0 loose=0 bounce=58 impact=58
- `platformer` Leaves the ground at once, floats at the top, drops fast. crouch=12 legPush=80 gravity=66 hang=72 impact=34 recover=20 windup=10 squash=36 bounce=58 speed=56 lift=62 exaggerate=64 overlap=16 snap=70
- `superhero` Huge jumps, a hard landing, chest first. legPush=100 gravity=46 crouch=72 impact=84 hang=26 bend=36 look=58 armsOut=58 stance=60 stride=64 power=74 snap=74 hold=34 follow=60 load=62 exaggerate=62 weight=58
- `dumb` Swings from way back, misses the brakes, nearly falls over. wild=92 load=84 follow=92 windup=64 snap=56 recover=66 power=74 overlap=30 loose=22 overshoot=45 goofy=16 effort=95 elbows=38
- `goofy` Head and elbows with a mind of their own. goofy=78 loose=30 overshoot=55 overlap=36 bounce=76 lift=72 armSwing=72 hipSway=70 wild=46 exaggerate=64
- `ragdoll` Party-game wobble: every joint on a soft spring. loose=92 overshoot=62 overlap=62 goofy=22 uneven=16 head=76 wild=52 recover=62 follow=78 impact=72 bend=66
- `robot` Moves one thing at a time and stops dead. pop=88 twist=12 bend=8 head=8 hipSway=12 overlap=0 loose=0 follow=14 armSwing=42 bounce=28 effort=0 exaggerate=46 windup=42 recover=40
- `moon` One sixth of the gravity. The push takes just as long, the air does not. gravity=0 legPush=56 impact=22 bounce=72 armsOut=58 stride=60 lift=58
- `tired` Low, late and dragging. speed=36 lean=66 look=28 lift=18 armSwing=28 bounce=60 weight=70 overlap=42 loose=22 overshoot=10 bend=68 recover=72 legPush=30 low=10 snap=34 power=34 windup=62
- `old` Short careful steps, stiff back, late hands. speed=32 stride=24 lift=24 twist=18 bend=40 lean=68 look=58 low=14 armSwing=26 elbows=64 tremble=14 legPush=22 crouch=30 snap=24 power=28 recover=76 uneven=14
- `scared` Small, tucked in and shaking. tremble=58 low=22 lean=58 armsOut=12 elbows=84 stride=36 speed=62 twist=34 head=78 armSwing=32 power=26 reach=34 load=34 recover=30
- `sneaky` Bent knees, high feet, soft landings. low=48 lean=64 lift=74 speed=40 impact=8 bounce=34 stride=62 elbows=72 armSwing=44 look=60 pop=26 exaggerate=60
- `swagger` Chest up, hips and shoulders rolling. hipSway=78 twist=72 lean=40 look=60 armsOut=64 speed=44 stance=58 armSwing=62 overlap=26 loose=12 bounce=60 load=60 recover=58

## Bodies

The standard body is `dummy`: a grey test dummy with yellow joints, drawn in code like the ones below, with a grown man's average measurements and every proportion slider. It is what you get when no body is named, and the one to judge motion on. Its colours are `skin` (the shell), `pants` (the joints) and `accent` (the markers), as `body: dummy skin=#47505f pants=#e0482f`.

Drawn, with any proportion you like: `hero` clean, athletic, a little stylised; `runner` slim and quick, with a ponytail; `cartoon` big head, big hands, skinny limbs; `chibi` two heads tall, tiny limbs; `brute` huge arms and chest, short legs; `kid` six years old, in a hoodie; `bean` one round body, stubby arms and legs; `clay` thumb-printed modelling clay, best at 12 frames a second; `ink` flat colour and an ink line, like a comic; `robot` hard panels, a screen for a face, an aerial; `blocks` square bricks, for blocky games; `stick` nothing but the motion.

Realistic people (0.15-0.3 MB each): `olu` blue coveralls; `dot` orange hoodie; `civf2` vest and jeans; `civm2` blue shirt; `civm1` polo and shorts; `civm3` older.

Proportions, 50 as designed: `height` `head` `neck` `torso` `shoulders` `arms` `hands` `legs` `feet` `hips` `belly` `muscle`. Colours on drawn bodies: `skin` `shirt` `pants` `shoes` `hair`, as `shirt=#d8432f`.
