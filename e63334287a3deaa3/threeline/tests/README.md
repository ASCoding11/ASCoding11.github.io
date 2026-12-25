# Playing Threeline by script

Serve the repo's root (`python3 -m http.server 8000`), then from this folder's parent:

- `node tests/sim.js dez 6`: six minutes of swinging with no picture; prints speed, height, how long an arc lasts, how often a line finds nothing.
- `node tests/play.js "q=low&ch=2" /tmp/a 960 540 tests/story.js`: plays chapter `CH` from save point `CP` to the end. `FLY=1` really swings between places (it is lifted there after 40 s without getting there, and prints how often); without it, it jumps to each place. `SHOTS=1` saves pictures, `ES=1` plays in Spanish. It ends with the lines that have no Spanish and the sounds that were asked for and don't exist.
- `node tests/page.js [picture folder or -] [parts]`: the real page with its own clock, by real touches, about a minute. What a phone does to a game that is being played: leaving the app, a call, losing the graphics, the notch, missing buttons, a fault. Prints BAD for each thing that is wrong.
- `node tests/stuck.js [how many]`: people thrown about on a roof, at its edge most of all: each gets up on it or is out, and whoever is behind a building on the roof comes round it, so that a fight can always end.
- `node tests/moves.js [heroes]`: how the bodies move, in numbers: whether he faces the way he goes, in every direction, the arm on the line, no limb that jumps from one frame to the next, falls that stay alive, stops that stop, hands that keep their holds on a wall, kicks that are wound up, enemies hauled, thrown, punched into the air and winding up, a treetop in the way of the view, and a hero with his back to a wall still in the picture. `PORT` compares with another copy of the site.
- `node tests/skip.js`: one press skips a scene and leaves its slide, pressing nothing shows all of it, and every scene has a slide that fits, can be read in the time, and is in Spanish.
- `node tests/newplayer.js [heroes] [seconds]`: somebody who has never played it holds forward and Shift through the first hoops of each chapter: how much of the time they fall, hang on a wall, stand still or cannot be seen, and how many hoops they fly through. `WHY=1` tells where it went wrong.
- `node tests/film.js <folder> [moves or all] [side|front|three|back|game] [heroes]`: a film strip of each move, to be looked at. Numbers miss an ugly pose.
- `node tests/goals.js [chapters]`: every place the story sends you to can be got to: none is inside a wall, and there is room to stand near enough.
- `node tests/speed.js [chapters] [phone|computer] [seconds between]`: a bot plays the chapters while the script time, the picture and the memory are measured every few seconds; prints the slowest moments, and BAD for a shader made in play or something not let go of when the chapter is left. Run nothing else at the same time. `PORT` and `PR` compare with another copy of the site at the same number of dots.
- `node tests/words.js`: every spoken line, tip and task at five sizes in both languages, with the buttons that go with it: none may cover another. About a minute.
- `node tests/camera.js [chapters] [walls|bot|scenes]`: the camera is never inside a wall, never looks into or through one, and never loses the hero: by walls with the view swung all round, and while a bot plays. `scenes`: no shot from inside a wall, and whoever speaks is in the picture, facing it.
- `node tests/flow.js [heroes]`: whether speed is kept: over the edge of a roof, at a wall, at the catch of a line, across roofs, down in the street, and that a long fall is not a pose held still. `PORT` compares with another copy of the site.
- `node tests/boss.js [crake,halogen,giant]`: the bosses who are people: a blow moves them, a round puts them on the ground and they get up inside the ring, and once beaten they stay down. `PORT` compares with another copy of the site.
- `node tests/feel.js`: how each hero handles, in numbers, and whether a fight is fair: a player who does nothing but dodge a quarter of a second after each tremble is hardly ever hit, and whoever is left can always be found. `PORT` compares with another copy of the site.
- `node tests/screens.js /tmp/ui [es]`: every menu and the touch controls at five sizes; prints what overlaps or leaves the screen.
- `tests/fighter.js`, `tests/bot.js`: the players the others use. `python3 tests/sheet.py /tmp/a 3 640 s00 s01`: pictures on one sheet.

The bot cannot be beaten (its health is kept up), so these prove that a chapter can be finished, not that it is fair or fun.
