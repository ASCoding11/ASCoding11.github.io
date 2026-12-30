# Tests

Serve the repo (`python3 -m http.server 8000` from its root), then, from the game's folder:

`node _tests/run.mjs groundbreaker` does **not** run these files, only the short list in `_tests/games/groundbreaker.mjs`. Before merging a change to how anyone moves or fights, run these as well.

- `node tests/play.js "<query>" <picture prefix> <width> <height> <steps.js>`: opens the real page without a clock of its own and moves it a step at a time. The query takes `ch=1..5`, `cp=` (save point), `q=low|medium|high`, `touch`, `ch=yard` (a test ground), `nofoe`.
- `tests/whole.js` as the steps: a bot plays a chapter from its first second to its end card. It has the same moves as a player but not the same hands, so it shows that a chapter *can* be finished, not that it is fair or fun.
- `node tests/page.js [picture folder or -] [parts]`: the real page with its own clock, by real touches, about half a minute. What a phone does to a game that
  is being played: leaving the app, a call that stops the sound, the graphics taken away, a notch, a button for every control, a window without a size, a fault.
- `node tests/speed.js [chapters] [phone|computer] [seconds between]`: a bot plays the chapters while the script time, the picture and the memory are measured every few seconds;
  it names the slowest moments, and fails if a shader is made in play or if leaving a chapter leaves anything behind. `PORT=` points it at another copy of the site, to compare before and after.
- `node tests/lead.js`: the lead, who is built in code: no holes, every point held by the right bones, how many triangles, how long he takes to build, and what his face, his suit and the crack do. A few seconds.
- `node tests/skip.js [chapter]`: one press ends a scene and leaves what matters on a slide. Its rules by hand, then every scene of every chapter skipped as soon as it can be, to
  the end card: no recap missing, nothing left standing, nothing stuck. Four minutes.
- `node tests/feel.js`: how it handles, in numbers: from each button to the thing happening, how long and how far to stop, how fast he turns, buttons pressed a moment early, and what a fight
  may do to him (a handful of chalk is one blow, nobody hits him while he is thrown, whoever is left is marked). Each has its limit. Ten seconds.
- `node tests/fight.js`: he gets to whoever he looks at (and not through a wall), blows come from where they look like they come from, fists can meet, somebody
  beaten is beaten, thrown he goes through walls, and he can be seen through the dust. Ten seconds. `PORT=` compares with another copy.
- `node tests/moves.js`: how the body moves, in numbers: feet on the ground in a blow, one fist out at a time, the fist there when the blow lands, hands that meet in the clap and do not stop dead after it, knees that give on a landing, arms and legs that keep moving in the dive, arms up and legs folded in a small jump, a runner's arms in one at a run, hands and feet that keep moving in a hover, in flight and in a stagger, a stance of his own and a guard near an enemy with both feet on the street, nothing left on from a jump after a retry, legs that follow the arms into a turn, a boost and a climb with shapes of their own, ten seconds of steady flight and of the boost in which no shape is held and every hand and foot moves, ten seconds of hovering, climbing and turning in which no shape is held, hands that come together to dust off after a hard landing with nobody about and not with a foe there, upright soon after pulling up, frames from flat to upright after being knocked away, no limb that jumps The same run every time; `SEED=2 node tests/moves.js` deals chance another way. Seed 5 fails the last line (0.65 m, assessor, every 30, frame 184) and it is not a fault: the hero's punch lands on the frame the Assessor's own palm blow is at its fastest, so the arm stops there with the hit pause, and the check takes a swing cut off at its peak for a jump.
- `node tests/hips.js [collector,clerk,assessor]`: no enemy's hips or feet jump in one frame while they stand, fight, dash and are hit, also as the camera's near/far detail switches, and no hand jumps where the wind-up of a blow turns into the strike. `WHERE=1` prints the frame of each worst jump, `PORT=` compares another copy.
- `node tests/land.js [hop,jump,drop]`: coming down from a hop, a jump and a four-metre drop, the hero's hands don't jump in one frame and no foot is left hanging over the floor
  from one frame to the next, wind-ups of the Tally that can be told apart. Ten seconds. `PORT=` compares with another copy.
- `node tests/takeoff.js`: jumping from a stand and from a run, at six points in the stride, no hand or foot moves more than 30 cm in one
- `node tests/chase.js`: chasing a foe who was knocked away, from 8 m and 40 m, level, up and down: he lands in time, the arm
  he draws back is the arm that hits, the fist is within 1.4 m of the foe at the hit, no hand jumps more than 30 cm in a frame
  on the way, and the arm comes down when there is nobody left to hit. About a minute.
- `node tests/chain.js`: punches on the ground at four rhythms: after the haymaker the same hand strikes again, and it must not come back
  faster than 28 cm a frame. Nothing in it is by chance.
- `node tests/dizzy.js`: each kind of Tally thrown while still dizzy, from the front and the side, at eight moments of the
  stagger: no hand or foot moves more than half a metre against the body in one frame. Nothing in it is by chance.
- `node tests/goals.js [chapters]`: every place the story sends you to can be got to: none is inside a house or a tower, there is room near
  it to stand or fly, and where a chapter flies him itself he arrives. The bot plays all five chapters; about half a minute.
- `node tests/feet.js`: letting go of the stick at a run, eight different moments of the stride: he stops at once, his feet stay where they are once he has, no foot jumps on the way, and setting off again straight after lets the stop go. Then turning straight back at a run: one foot stays planted while the other steps round, and he is off the other way as fast as before. Takes `PORT=`.
  frame against the body, and the hero is off the ground within three frames of the press.
- `node tests/foes.js`: how the Tally hold themselves: each kind its own way in the air, on the street and coming at you, never still, no two in step, feet on the street, nothing that jumps from
  one frame to the next. Ten seconds. `PORT=` compares with another copy. Also puts a wall between you and one of them: he finds the way round, starts nothing until he sees you, and nothing reaches you through it.
  The pulling line is seen while it pulls, and a stagger or a throw ends it and the palm after it.
  And their blows: hands and feet never hold one shape for long while warning you or afterwards, and the pulling line is hauled in one hand after the other.
  And between blows: no kind holds one shape for long while flying at you, hanging in the air or waiting on the street, and on the street the weight goes from foot to foot without the feet sliding.
- `node tests/film.js <folder> [moves or all] [side|front|three|back|game]`: a film strip of each move, to be looked at. Numbers miss an ugly pose.
- `node tests/words.js`: every spoken line, tip and task at five sizes in both languages, with the buttons that go with it: none may cover another. About a minute.
- `node tests/saves.js`: the saved place and the best times, by the real menus, in seconds: an older chapter never takes the story's place, a slip loses nothing, and saves from before open as they did.
- `node tests/camera.js [chapters] [walls|bot]`: he is stood against walls, on roofs and in the air and the view is swung all the way round, then a bot plays; every frame the camera must
  be outside every wall, look into none, have nothing between it and him, and have him in the picture (or not draw him, when it is where his head is). While he holds something up in a scene he must be seen too, with nothing drawn over him. "He is out of it" means his middle and his head are both outside the picture: hovering with a wall at his back, his head and shoulders are in it and his middle is under the edge, which is a good picture. About two minutes.
- `tests/cost.js` as the steps: draw calls, triangles and script time a step.
- `node tests/es.js`: every string has its Spanish. Run it after changing any words.
- `python3 tests/sheet.py <prefix> <columns> <width> <names>`: puts pictures side by side.
- Nobody has measured the real frame rate or heard the sound on loudspeakers from here: that needs a real computer.
