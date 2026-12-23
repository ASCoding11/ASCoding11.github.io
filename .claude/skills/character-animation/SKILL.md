---
name: character-animation
description: Make people and creatures in a game move well, from cartoon to realistic, with MotionKit, the slider engine behind the Motion Lab playground. Use when a game needs a character that walks, runs, jumps, lands, punches, kicks, throws, dodges, dances or gets hit, when the user gives slider numbers such as "jump at 36 leg push, 25 arm swing" or pastes a recipe or character text from Motion Lab, or says animation looks stiff, floaty, weightless, robotic, slidy or too slow. Covers recipes for every kind of game, bodies in many styles, making new moves, and checking motion in film strips and numbers. Not for animating web pages, interfaces, vehicles or 2D sprite sheets.
---

# Character animation

One engine, MotionKit, moves every body with 159 real moves and 46 sliders from 0 to 100. A **recipe** is a move and the
sliders that differ from the capture (`jumpHigh legPush=36 armSwing=25`). A **character** is a body, a style and one recipe per job.
Give each game its own character: the same engine must not make every game's jump feel the same.

## Rules that are never skipped

1. **Do not animate with sine waves on limbs.** Start from a real move and change it with sliders. Hand-pose only what nobody captures.
2. **50 is the capture, not "medium".** Some sliders rest at 0 (`hold`, `wild`, `squash`, `loose`) and `fps` rests at 100. Write only what you change.
3. **Look at it before you say it works.** Make a film strip, look at the picture, then run the audit. Numbers alone miss ugly poses, pictures alone miss foot slides.
4. **The hit happens on the `hit` event**, never on the button press and never on a timer.
5. **Numbers the user gives are final.** Use exactly 36 and 25. Tune the sliders they did not name around them.
6. **Say what you did not see.** Without a real graphics card you cannot vouch for smoothness.

## Find the engine

Look for `motionkit/motionkit.js`: `motionkit/` in the engine's own repo, `e63334287a3deaa3/motionkit/` on the AS Coding site, or
`assets/motionkit/` inside this skill when it was installed from a zip (copy that folder into the game). In a project that is not
three.js, the engine still gives plain joint rotations (`Player.pose`), and
[what-makes-it-good.md](references/what-makes-it-good.md) holds the numbers for any engine.

## Make a character for a game

**1. Settle the feel.** Read the request for four things: style (realistic, snappy, cartoon, stop motion), weight, how fast the
player must get control back, and the one move the game is about. Then open [by-genre.md](references/by-genre.md) and take the nearest
starting character.

**2. Turn words into sliders.** `MotionKit.recipe.say('high jump, leg push 36 but 25 arm swing')` reads plain English and lists what
it did not understand in `unknown`. For words it cannot read, use this table, then [sliders.md](references/sliders.md) for all 46.

| They say | Change |
|---|---|
| floaty | `gravity` up to 60-75, `hang` down, `impact` up |
| no weight, weak hits | `hold` 20-50, `recover` up, `impact` up. Leave `snap` alone: weight is in the stop, not the swing |
| slow, unresponsive | `windup` and `crouch` down to 10-25, `recover` down. Never only `speed` |
| stiff, robotic | `overlap` 10-25, `loose` 5-15, `twist` and `hipSway` up a little |
| dumb punch, wild swing | `wild` 60-90 with `load`, `follow` and `recover` up, or start from `dumbPunch` |
| more cartoon | style `cartoon`, then `exaggerate` 70-90, `squash` 30-60 |
| more realistic | style `real`, everything near 50, `squash`, `rubber` and `goofy` at 0 |
| too much, messy | halve every slider's distance from its resting value before touching anything else |

**3. Write it as text**, the same text the playground's Share button copies:

```
character: Dockhand
body: brute height=44 shirt=#7a4a2a
all moves: weight=70 recover=62 impact=70 overlap=16
walk: walkHeavy
jump: jumpHigh legPush=36 armSwing=25
punches: haymaker | dumbPunch wild=70
big punch: smash hold=44
```

Jobs: standing, walk, run, sprint, jump, running jump, punches, big punch, kick, throw, dodge, celebrate, get hit, knocked out, get up. A job left
out uses the everyday move.

**4. Put it in the game.** `starter.html` next to the engine is a complete working example; [in-a-game.md](references/in-a-game.md) has
the rest: hits and knockback, slopes, online play, phones, crowds, and swapping out a game's old animation.

```js
var c = await MotionFigure.character(text); scene.add(c.group);
c.actor.on = function (e) { if (e.type === 'hit') strike(e); };
// each frame
c.actor.go(vx, vz); c.update(dt);
// on a press
c.actor.jump(); c.actor.act('light');
```

**5. Check it.** From the folder that holds `motionkit/`:

```
node motionkit/tools/audit.js jumpHigh cross --set "legPush=36 armSwing=25"
node motionkit/tools/sheet.js strip.png '{"rows":["jumpHigh legPush=36 armSwing=25"],"cols":10,"view":"side","body":"brute"}'
```

Good means: planted feet slide under 1 cm (3 for cartoon), nothing under the floor by more than 0.5 cm, 0 joints bent backwards, and in
the strip the contact frame is the clearest pose. Then play it in the page at full speed: a strip cannot show timing.

**6. Hand over the recipe.** Tell the user the character text and which numbers were yours, so they can open it in Motion Lab (Share, paste,
Load this text) and push the sliders themselves.

## When something looks wrong

| You see | Usually | Do |
|---|---|---|
| Feet skate | the game moves the group itself | let the Actor move it: use `actor.pos`, and `go()` with metres a second |
| Walk looks like slow motion | walking speed under the move's own | use a slower walk (`walkStroll`, `sneak`) or `stride`, not `speed` |
| Punch never lands | body too far away | `actor.reach('light').dist` says where the fist ends: step in or stop at that distance |
| Jump ignores the press | long crouch | `actor.jumpDelay` is 0.1 s by default, lower it to 0.05 for a platform game |
| Everyone moves in step | same phase | set `player.seed`, or start each one at a different time |
| `missing` is not empty | that move's file had not arrived | `await MotionKit.need(id)` before `new Actor`, or use `MotionFigure.character` |
| Arms through a wide chest | body wider than the capture | `armsOut` 58-70 for that body |

## More

- [sliders.md](references/sliders.md): every slider, move, style, body and joint. Read when choosing moves or numbers.
- [by-genre.md](references/by-genre.md): ready characters for fighting, platform, sports, shooter, horror, party, kids and stop-motion games.
- [what-makes-it-good.md](references/what-makes-it-good.md): the principles and the measured numbers. Read when tuning by eye stops working, or in another engine.
- [in-a-game.md](references/in-a-game.md): the code side. Read before wiring a character in.
- [new-moves.md](references/new-moves.md): posing or capturing a move that is not there. Read when no move in the list is close.
- `motionkit/studies.json`: 100 games with good animation, each with its lesson and a recipe to try. Search it by style: `node -e "require('./motionkit/studies.json').filter(g=>/stop/i.test(g.style)).forEach(g=>console.log(g.title,'-',g.lesson,'|',g.try))"`.
