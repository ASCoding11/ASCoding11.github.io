# Playing Thunderwake by itself

There is no graphics card, screen or loudspeaker in a cloud session, so the game is played by scripts and looked at in
pictures. What these can tell: whether it runs, whether a chapter can be finished, how hard it is for a simple player, draw calls and
triangles, script time, and what it looks like. What they cannot: frame rate on a real laptop, how it feels in the hands, how it sounds.
Serve the repo first: `python3 -m http.server 8000` from its root.

* `play.js` opens the real page and steps the game by hand. Its header says how to use it.
* `bot.js` a test player that walks, fights, rows, sneaks, drives, catches, and skips scenes (`Bot.skip = 0` watches them).
* `through.js` plays a chapter with it: `MAX=600 node tests/play.js "q=low&ch=1" /tmp/a 640 360 tests/through.js`
  (add `&cp=2` to begin at a save point; several at once is the quick way to play a whole chapter).
* `mouths.js` the same with every scene watched, and whose mouth moved at each line: no line should say `NOBODY` or `STUCK`.
* `spanish.js` the same in Spanish, and lists any words on the screen that have none.
* `hammer.js` the hammer in numbers, in the practice yard. Every line should begin with `ok`.
* `shut.js` the two houses on the yard: nobody can get in, and an enemy has a way to everywhere the player can stand. `ok` or `BAD`.
* `live.js` the page as a player gets it, with real keys, mouse and taps, saves, and the script time of a step.
* `sheet.py <prefix> <columns> <width> <names...>` puts pictures side by side (`<prefix>-sheet.png`).

A picture that is one flat colour, exactly the page's background, was taken before the canvas was shown: a fault of the
test under load, not of the game. Take it again. A new part of a chapter that the bot cannot do needs a line in `bot.js`
(`L.rally`, `L.maw`, `L.wants`, `L.still` are how a level tells it what is going on).

`falls.js` runs the real-time loop, falls at the save points you name (`node falls.js 1.0 2.3 4.4`) and says BLACK if the picture does not come back afterwards. Two at a time is as much as a machine without a graphics card manages.
