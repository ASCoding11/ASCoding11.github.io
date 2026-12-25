# Playing Stormrig by itself

There is no graphics card, screen or loudspeaker in a cloud session, so the game is played by scripts and looked at in
pictures. What these can tell: whether it runs, whether a chapter can be finished, how hard it is, draw calls and
triangles, and what it looks like. What they cannot: frame rate on a real laptop, how it feels in the hands, how it sounds.

* `play.js` opens the real page and steps the game by hand. Its header says how to use it.
* `bot.js` a test player that walks: `Bot.go(x, z)`, `Bot.pilot = 1` uses whatever has to be used next, `Bot.skip = 1`
  skips scenes, and it plays the building jobs. Load it first with `{do: <the file's text>}`.
* `war.js` fists for it: `Bot.war = 1` fights whoever is near, `Bot.march = 1` walks to the goal marker. `Bot.ev` is a log.
* `whole.js` plays whole chapters one after another, from the title to the end cards, and says where it got stuck:
  `PORT=8080 node tests/whole.js 1 5 low` (first chapter, last chapter, quality; then `1` to skip scenes, and a folder for
  pictures). `KILL=1` knocks the player out at every goal, `LATE=4` skips every scene after four seconds of it and `LATE=any1` (`any2` ...) each at some other moment (run a few of them after
  changing a scene: what it had set going may meet things that are gone), `PHONE=1` plays on a phone held sideways, `PHONE=390x844` upright.
  `DIFF=hard` sets the difficulty, `FLASH=0` turns flashes off, `NIGHT=3 … patrol patrol` plays that night of Patrol, `OPEN=1 … 1 1` begins with the flight that
  opens a new game, `SEED=7` throws the same dice every time (one chapter at a time: two versions with the same rules then print the same `SAME` lines, so a change meant only
  for the eye can be proved to be one), `HOOK=file.js` loads a script of your own into the page (to count or log something for a whole chapter). Run it before every change that touches the game itself.
* `camera.js` counts how often the camera jumps or sticks to the player's back, goal by goal: `HOOK=tests/camera.js PORT=8080 node tests/whole.js 2 2 low`.
* `thumbs.js` says when a tip asks for a button that is not on a phone's screen: `PHONE=1 HOOK=tests/thumbs.js PORT=8080 node tests/whole.js 1 5 low`
  should print no `NO BUTTON` lines. The bot needs no buttons, so chapter 2 could not be finished on a phone and `whole.js` alone never said so. Run it after touching a tip or `P.can`.
* `hitch.js` finds what makes the picture stop for a moment: shaders built and big things sent to the card while playing, and slow steps.
  `HOOK=tests/hitch.js PORT=8080 node tests/whole.js 1 5 medium` should print no `PROGRAM` lines. Run it after adding a model, a material or a scene.
* `steps.js` finds what stutters on a fast screen or in slow motion because it is drawn only where the last step left it:
  `HOOK=tests/steps.js PORT=8080 node tests/whole.js 1 5 low 0`. Run it after adding anything that moves. A rattle or two of a few pixels is all it should print.
* `specks.js` finds black specks and shards: pixels whose light is no number, or less than nothing, and says whose they are.
  `HOOK=tests/specks.js PORT=8080 node tests/whole.js 4 4 medium` (about ten minutes a chapter) should print no `SPECK` lines. Run it after touching a shader.
* `ropes.js` tries a thousand landings for the men who come down ropes at the lift: none in the rock, none cut off, nothing in the rope's way.
  `PORT=8080 node tests/ropes.js`.
* `page.js` the real page with its own clock and a real mouse: a new save and its opening, the end card, a knock-out, "Continue", and a
  download that breaks. `PORT=8080 node tests/page.js` (about four minutes). It found what `whole.js` can't: timers that overtake the
  game on a slow computer, and a button nobody could click because the game still held the mouse. Run it after touching `menu.js` or `wait.js`.
* `saves.js` old saves put in as the game wrote them, chapters opened every way there is, and the save read back: nobody's place, times, paint or lamps may go.
  `PORT=8080 node tests/saves.js` (a minute). Run it after touching `place`, `play`, `checkpoint`, `swap` or the end card in `menu.js`.
* `masher.js` a player who presses anything at any time, skips scenes, gets knocked out and pushes whatever button a menu has:
  `PORT=8080 node tests/masher.js 3 0 200 7` (chapter, save point, seconds, dice), or `all` for the chapter: every save point of the game, three at a
  time, about ten minutes. It should print no `TROUBLE`. Run it after changing what a button does or where, or what a place loads.
* `pilots/` the test players `whole.js` uses for the flying chapters. `ace.js` fights in the air; the others follow a chapter.
* `sheet.py <prefix> <columns> <width> <names…>` puts pictures side by side on one sheet (`<prefix>-sheet.png`).

```js
// steps.js: chapter 2 from the start, a line of numbers every 6 seconds
const fs = require('fs'), src = f => fs.readFileSync(__dirname + '/' + f, 'utf8'), l = [{do: src('bot.js')}, {do: src('war.js')}, {do: 'Bot.skip=1;Bot.war=1;Bot.march=1;0'}];
for (let i = 0; i < 20; i++) l.push({t: 6}, {get: '[SR.G.time, SR.G.player.hp, SR.Hud.goalText]'}); module.exports = l;
```

A picture that is one flat colour, exactly the page's background, was taken before the canvas was shown: a fault of the
test under load, not of the game. Take it again.
