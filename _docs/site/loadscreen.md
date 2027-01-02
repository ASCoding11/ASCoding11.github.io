# loadscreen.js

`e63334287a3deaa3/loadscreen.js` · [All notes](../../README.md)

the shared loading screen for the big games (`LoadScreen.open({...})` at the very start of `<body>`, before
three.js; how to use it is at the top of the file). Used by Starving Trials, Ironwing, Agent 00X, Grand Burglary, Wet
Paint, Blockstorm, Stormrig and Longspur. Each game gives it its own picture (`load.webp`, made with
`python3 .github/scripts/loadart.py picture.png <game>/load.webp`, which also prints the tiny stand-in for the
page), name, colours, type, controls and tips, so it looks like that game.

**The bar never guesses:** its first part is the download, filled by the bytes that have really arrived (against
`kb`, about what the game downloads before it can start: measure it again if the game grows a lot), then one part
for each `LoadScreen.step()`; a step nobody can measure shows a moving stripe, not a number. Controls are for the
device in hand, with a player's own keys where the game uses `keybinds.js`. `LoadScreen.done()` waits for the game
to draw smoothly behind (at most 0.4 s) and lifts; `again()` puts it up for a second wait (a mission, a map), and
`done({ press: true })` ends that one with a Play button. A script that did not arrive, a start that broke, or 15
seconds in which nothing arrives all say so, with Try again; a script that a game can do without (`SPARE` in the
file: stats, chat, the Locker) never stops anyone. Only for games that make people wait (about two seconds or more
on a school laptop): a quick game is better without one.
