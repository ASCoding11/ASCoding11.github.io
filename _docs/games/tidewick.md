# Tidewick

`e63334287a3deaa3/tidewick/` · [All notes](../../README.md)

Tidewick (Back Room; archived on 10 Dec 2026, folder kept), a classic 8-bit style side-scrolling platformer for one
player (Canvas 2D and Web Audio, no Firebase except stats.js). Pip, a child in a yellow raincoat, crosses a rainy
harbour at dusk in two stages: **HARBOR 1** (the quay, about 210 tiles) and **HARBOR 2: THE BREAKWATER** (a short
stone fortress over dark water, about 100 tiles) with a boss at the end. Unlike the other Back Room games it isn't
one self-contained `index.html`: it's ES modules (the owner asked for them) in `js/`, loaded by
`<script type="module" src="js/main.js">` with relative imports only, so it works from `python3 -m http.server` and
GitHub Pages with no build step: `constants.js` (**every tunable number**: speeds, jump bands, gravities, air
control, hitboxes, timers, scores, the boss), `level.js` (the stages and the cellar as rows of characters, with a
legend at the top of the file: edit a row by hand, keeping every row of a map the same length), `player.js` (Pip's
movement and collision), `entities.js` (enemies, power-ups, sparks, the Tollkeeper and its bolts), `game.js` (the
states, scoring and how things touch; no DOM, so a Node script can import it and run the game headless),
`collision.js`, `camera.js`, `input.js`, `sprites.js` (a 50-colour palette and every sprite as a pixel grid using at
most three colours plus transparency, drawn to offscreen canvases at startup), `render.js`, `hud.js` (a 5 × 7 pixel
font drawn in code, the HUD and the full-screen cards), `audio.js` (two pulse voices, a triangle and noise,
synthesised; every tune is Tidewick's own) and `main.js` (the page, the loop, touch buttons).

**Loop**: a fixed 60 updates a second in `requestAnimationFrame` (the number of updates is worked out from the time
passed, so 60, 120 and 144 Hz screens run identically), a frame gap is capped at 100 ms, and the game pauses itself
when the tab is hidden or loses focus. The picture is 256 × 240, drawn into an off-screen buffer and shown as large
as the window allows in its 16:15 shape (`fit()` in `main.js`; F or the Full screen button gives it the whole screen
and hides the key strip). The canvas is sized in device pixels and laid out at one CSS pixel per canvas pixel, then
shrunk by the device pixel ratio with a transform (a fractional CSS width gets rounded by layout and stretches the
picture by a pixel or two). When the size comes out within 4% of a whole number of device pixels per game pixel it
snaps to it and the buffer is copied straight across; otherwise `present()` first blows the buffer up to the next
whole number with hard edges and then eases that down to the canvas, so every game pixel is the same width and
nothing shimmers as the view scrolls. Making the picture bigger never changes the game: the rules only ever see the
256 × 240 world.

**Physics** follow the owner's spec to the number (pixels per frame): from rest Pip starts at 0.0742, walks up to
1.5625 (0.0371 a frame) and runs up to 2.5625 (0.0557), slows by 0.0508 with nothing held and skids at 0.1016 when
pushing the other way, turning round below 0.6875; the jump's start speed and two gravities are picked at take-off
from the speed (`JUMP_BANDS`: under 1, up to a full walk, and anything faster than a walk, which is the higher,
heavier running jump; the lighter gravity only while jump is held and Pip is still rising), falling speed drops back
to 4 whenever it reaches 4.5 (`MAX_FALL`, `FALL_TRIP`), air control has its own accelerations and a cap set by the
take-off speed. A standing jump rises 66 px (4.1 tiles), a full-speed running jump 82.5 px (5.2). Running into a
wall stops Pip dead (so a jump from against a wall is a standing jump), and big Pip ducks by himself if he ever
stands where there is only room to crouch. The thresholds for the running jump and the skid turn, and the
falling-speed rule, were checked against a public disassembly of the 1985 game these numbers come from. Head bumps
hit only the block nearest Pip's centre and slide past a corner clipped by 4 px or less. The view only scrolls right
and its left edge is a wall.

**Things**: driftwood planks (small Pip bumps them, big Pip breaks them), lantern crates (a brass button, or a loaf
of bread when small and an ember pepper when big), planks hiding up to 10 buttons for 4 s after the first hit,
planks hiding a firefly jar (12 s of glowing invincibility with its own music), a hidden crate with a clover (an
extra life), stone crates, clay chimney pots (the smoking one leads down to a cellar of buttons, whose flue brings
Pip back up a second chimney), harbour water (costs a life), the signal mast (100 to 5000 points by grab height) and
the harbour-master's hut, where the time left counts down at 50 points a second.

**Enemies**: Bilge, a walking puddle (0.5 px a frame, turns at walls and at other enemies, walks off ledges, stomped
flat for half a second); Whelk, a snail whose shell can be kicked (3 px a frame; a sliding shell knocks out other
enemies on the shell chain, hurts Pip from the side, and a stomp stops it); and a wary Whelk with a coral shell that
turns round at ledges. Stomps score 100, 200, 400 … 8000 then a life; shell knock-outs 500 … 8000 then a life.

**The Tollkeeper** waits on a plank drawbridge at the end of the Breakwater: it paces 40 px either way, hops on a
fixed random-looking rhythm (`BOSS_HOP_GAPS`), spits a slow brine bolt every 2 to 3 s (`BOSS_SPIT_GAPS`) at one of
three heights (jump the low one; big Pip ducks the middle one), and its bolts start drifting in from off screen
before it shows. Stomping it hurts. Get past it to the winch at the far end (the bridge drops it into the water) or
hit it with 5 sparks; either way 5000 points, then the hut, the count, and an ending card. Dying in the Breakwater
restarts the Breakwater.

**Saved in the browser only**: `tidewick:hi` (best score) and `tidewick:mute`, both in try/catch; keys under
`keybinds:tidewick`. The best is written at game over, at the ending, and when the page is closed or put away in the
middle of a game (`saveHi`), never over a better one from another tab. Stats hook, at the same moments:
`max('score', score)` (play time is counted by stats.js as usual). Controls: arrows or A/D move, down or S crouches and goes down a chimney, X or Space jumps, Z or
Shift runs and throws sparks, Enter (or Esc) pauses, M mutes, all rebindable under Controls; backtick shows the
debug view (hitboxes, position, speed, state, fps) and, while paused in it, P steps one update. On touch screens
(`body.touch`): a pad bottom left (slide a thumb between left and right), RUN and JUMP bottom right, sound and pause
top right; the picture sits above them upright and between them sideways. A test hook (`window.__tw`) exists only
when `navigator.webdriver` is set. It has Spanish: its words are in `tidewick/js/es.js` (lang.js; a plain script
loaded before the modules), and the pixel font in `hud.js` has Á É Í Ó Ú Ñ ¡ ¿ for it; it has no menu, so the
language is switched on the Back Room page (the canvas follows the switch on the next frame).

**The Wardrobe** (captains only for now, like the other games' hidden cosmetics): 30 looks for Pip in
`tidewick/wardrobe.js`, listed in `cosmetics.js` under `GAMES.tidewick` (16 outfits, 7 hats, 3 face pieces and 4
trails: sports kits, a tin robot, pirates, suits and more). `js/main.js` fetches `wardrobe.js` and `../cosmetics.js`
only when `wardrobeOn()` is true (`TIDEWICK_PUBLIC`, the one line that opens it to everyone; a site captain through
`captains.js`; or `?wardrobe=1` on localhost or in an automated browser), and then adds a Wardrobe button to the key
strip and a hanger button to the round touch buttons; for everyone else `js/look.js` stays empty and Pip is drawn
exactly as before. Looks only: an outfit repaints the coat pixels of Pip's ordinary form (the ember form and the
firefly flashes keep their own colours, so power-ups still read), every outfit's coat is at least 4.5 times as
bright as the dusk sky (`MIN_CR`; the raincoat is 8.2), hats go in rows added above the sprite (the feet and the
rules' hit box don't move), face pieces paint over the face, and trails are a few pixels left behind Pip that fade
within half a second. Opening it pauses a game in progress. What is worn is saved in this browser as `tidewick:look`
(`{o, h, f, t}`, item numbers, 0 for none); nothing is sent anywhere. The item names and the screen are in
`js/es.js`.
