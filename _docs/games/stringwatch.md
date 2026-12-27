# Stringwatch

`e63334287a3deaa3/stringwatch/` · [All notes](../../README.md)

Stringwatch (Back Room, Horror section), a single-player night-shift survival horror game (three.js r187 from
`/lib/three/r187/` with `../autores.js`, Web Audio, no Firebase except stats.js; the rules, HUD, sound and camera
feed are in `index.html`, the drawing is in the six files listed under Drawing, and its looks in `locker.js`). It is
our own game in the genre of surviving night shifts in a security office: the theatre (the Halloway Marionette
Theatre, closed in 1962), the four puppets, the notes from Marsh the last watchman, the art, sounds, words and
numbers are all ours, and it must never borrow names, characters, places or looks from any existing game.

**How it plays:** the player sits in the old projection booth from 12 AM to 6 AM (`HOUR` = 45 s, so a night is 4.5
minutes), looks left and right (mouse at the screen edge, arrow keys, or a drag), and has a left and right doorway
with a hall light (held) and a steel shutter (toggled), a vent over the desk with a cover, eight security cameras,
and a hand crank that recharges the battery.

**Power** drains every second by `DRAIN[night]` times the use (1 plus each closed shutter, the vent cover, each lit
light and the cameras); the crank adds `CRANK` % a second but makes every puppet `NOISE` times as restless and keeps
the cameras down. At 0 % the shutters open, the lights die, and Vell comes to the left door; the player is caught
after 7 to 19 seconds unless 6 AM comes first.

**The puppets** (`TH` in the script, aggression per night in `NIGHTS`, ramping 10 % an hour): each fills a meter and
moves one step when it's full. Ringmaster Vell walks Stage → Stalls → West Hall (far, near) → left door; Pirouette
walks Dressing Room → Wings → Stalls → East Hall (far, near) → right door and can skip a step; both hold still while
the player watches their camera. At a door they wait a few seconds: a closed shutter makes them bang and go back, an
open one ends the night. Gully crawls Fly Loft (far, near) → the rafters (no camera, a creak) → the vent, ringing
bells while he waits there; a closed vent sends him back. The Prompter sits in the Prompt Box (CAM 8): his curtain
opens, he leans out, then the box is empty and he runs at a random side with a dragging sound; Lights up on CAM 8
(2.5 % power, 5 s cooldown) sends him back a stage. Only one puppet at a time uses a doorway (`sideBusy()`, December
2026), so a bang always means it's clear: he runs at the side nobody is standing in, tries again in a few seconds if
both are taken, and Vell or Pirouette waits in the hall while he runs at that door. Night 1 has Vell and Pirouette only, Gully joins on Night 2, the
Prompter on Night 3, Night 6 is the Encore. A test bot that reacts after about a second and knows where everyone is
wins every night, the Encore included (12 of 12 each in `tests/play.js nights`, December 2026); a
player who checks the lights uses more power, so it's harder for people.

**At the booth** a puppet moves (`act()` in `index.html`; the poses are only looks, `step()` decides when it comes in):
it walks out of the dark into the doorway, Vell sways and beckons, Pirouette turns a notch at a time like a music box,
Gully's face comes up in the vent. In its last two seconds of patience it leans in and its eyes light up; a closed
shutter keeps it back, and giving up shakes the steel three times. Limbs hang on strings (`swing()`): whenever the
puppet moves, turns, stops or lunges they lag behind, swing and settle, worked out from its own movement and added on top of the pose;
a twitch on the cameras plucks a string (`pluck()`). Steps are a knee pulled up and let go. People's captured moves
(`motionkit/`) were left out on purpose: these are puppets, and moving like a person makes them less frightening. The Prompter can be seen dragging himself up the hall
on the side he picked, if you light it. Calm mode leaves the shaking out.

**Sound captions** (`cue()`): "◂ Footsteps, close", "Dragging ▸", "Little bells above". A phone held upright plays both
sides alike, so the side has to be on the screen as well. On from the start on touch screens, a tick box on the title for
everybody, and always on while the sound is off.

**On a touch screen** holding Light, or tapping a shutter, turns your head to that doorway and back (`glance()`): on an
upright phone neither doorway is in view from the desk. A drag takes over. At the cameras the bottom row is Lights up on
the left and The booth (the way back) on the right. Computers keep the keys, the mouse and the layout they had.

**Tests:** `tests/play.js` in the game's folder, in five parts (`phone`, `sizes`, `computer`, `nights`, `moves`); how to run it is at its top.

**Drawing** (December 2026 rebuild, all made in code, namespace `SW`): `surfaces.js` paints the close-up textures
(colour, relief and roughness for wallpaper, planks, panelling, carpet, plaster, brick, velvet, painted steel),
`art.js` paints the flat pictures (posters, Marsh's notes, clock face, signs), `kit.js` is the geometry maker
(turned, bevelled and swept shapes merged by material, plus `SW.around`, the soft light everything reflects),
`puppets.js` builds the four marionettes, `booth.js` the projection booth and `rooms.js` the eight camera rooms.
It is all built in short steps while the page is up (see Loading). `SW.hi` is false on touch screens, which get
simpler shapes and smaller textures. Each puppet is carved in parts on ball joints (`P.j`, including a jaw), with its own string material so
the strings fade when the light goes; `place()` moves them between scenes, `setPose()` holds the poses and `gaze()`
turns the eyes to the camera. The booth is one scene drawn straight to the screen (ACES tone mapping); `lights(on)`
sets every lamp from `OF.K` and dims everything in `OF.glow`, and shadow maps are only redrawn for a hall light
while it is lit and for the ceiling lamp every other frame. Each camera is its own small scene (`ROOMS`) drawn into
a 1152 × 648 half-float target with 4 samples (768 × 432 on touch screens) and shown through a full-screen shader
(`postMat`) that makes it a grainy green CCTV feed, with a burst of static when someone moves on the camera being
watched. The dressing room's
mirror is a real reflection, drawn every other frame. Where puppets stand is in each room's `slots` in `rooms.js`:
if you move furniture there, check them on the camera. When the power runs out Vell's glowing eyes always show in
the left doorway. On an upright phone the feed shows whole above the camera map.

**Loading** (redone in December 2026: a night starts in about two thirds of the time on a slow phone, and nothing freezes the page
for long; before, one step held it for 11 seconds).
- Building is a queue of jobs in short steps (`SW.later` in `kit.js`). `work()` in `index.html` does a few milliseconds of it
  each frame: the booth and its pictures (`THE_BOOTH`), Vell, then the canvas fades in (`show()`), then the other puppets and the
  camera rooms. Keep a step under about 30 ms on a phone that is 6 times slower than a computer; add a `yield` if one grows.
- A job that waits for the graphics card yields `true`, and the next one goes on meanwhile. So **a job can overtake the one
  before it**: if it needs something from another job, it must wait for it (`SW.until(...)`), as the booth does for the pictures.
- A night needs only the booth. Clock in tapped too early says "Opening the booth…" and starts by itself. The rest is built
  during the night: a camera whose room isn't up yet shows snow and NO SIGNAL and jumps the queue (`signal()`, `wanted()`), and a
  puppet that is needed at the booth is finished on the spot (`need()`). Anything new that shows a puppet there must call `need()`.
- The graphics card gets its programs early and is asked later whether they are ready (`SW.compile`, `SW.prepare`), and each
  scene is drawn once at 32 x 18, a material at a time, before it is needed (`SW.warm`). Lamps must be in a scene before its
  material is prepared, or the program is made twice.
- `kit.js` shares corners between triangles (an index) and sorts what stays put nearest first (`eye`), so hidden dots are not
  worked out. Code that needs three corners of its own for each triangle must call `toNonIndexed()` (the paper lantern does).
- The big material skips a lamp that can't reach a dot (`RE_Direct` in `surfaces.js`). The picture is the same.

**Resting:** paused, or a second and a half into a result, the picture is drawn a last time and then left alone (`resting()`).
Anything that changes the picture meanwhile must set `same = 0`; a look does it with `LK.redraw()`. The buttons and the numbers on
the screen are only written when one of them changes (`hud()`).

**Saved in the browser only:** `stringwatch-night` (nights unlocked, up to 6), `stringwatch-best` (furthest night
survived), `stringwatch-mute`, `stringwatch-calm` (Calm mode: no shaking or lunges, also on with
prefers-reduced-motion), `stringwatch-captions` (sound captions, 1 or 0; nothing until someone picks). Stats hooks: `max('night', n)` and `add('nights', 1)` when a night is survived (the
Leaderboards show Furthest night survived), `add('shifts', 1)` when caught. Controls: A / D hold the lights, Q / E
the shutters, W the vent, S or Space the cameras (1–8 or ← → to pick), C hold to crank, L Lights up, Esc or P pause,
M sound; touch screens get the same as buttons along the bottom. Its Spanish is in `stringwatch/es.js`.
Words painted on papers, posters, signs and labels go through `SW.words` (`surfaces.js`), which asks `lang.js` for the
Spanish and squeezes it if it is wider than the spot; English is drawn exactly as before. They are painted once, when
the game loads, so a language change shows on them the next time the game is opened.
`?shot=office|cam|cam8|cams|hud` on localhost sets up a scene for the card pictures, and `window.__sw` (only in
automated browsers or with `?shot`) exposes the state for tests; its `startNight()` builds the whole theatre first.

**Looks:** `locker.js` draws the game's 48 looks (`shop/catalog/stringwatch.js`) on the shared Locker (see
`lockerkit.js`): 8 booth themes, 10 monitor sets, 12 desk plushes, 10 desk toys and 8 flashlights. `gameshop.js`
fetches it (`data-looks`) only for someone who may see it, and it hooks in through `window.StringLooks` (`LK` in
`index.html`: the booth's scene, lamps and material; `made()` once the booth is built, `finish()` to build it now,
`redraw()` after a change, `tick()` each frame, `warm`, the lamps' colour). They are looks only: the simulation never reads them, the halls, doorways, shutters, vent,
puppets and everything on the cameras are left alone, nothing makes a sound (bells and footsteps are how you hear
them coming), and everything that shines goes out with the power. A theme's lamps are exactly as strong as the plain
ones whatever their colour (`even()`), so a puppet in a doorway is as easy to see under every one of them; check
that again if you change one. The booth is one merged shape, so `survey()` finds the points of its walls, panelling,
floor, monitor and so on by the exact colour and material they were built with, and `paint()` and `lay()` give them
new ones: **if you change one of those materials in `booth.js` or `kit.js`, change it in `survey()` too**, or that
part stops taking a theme (`shop/tests/kitlooks.test.mjs` fails when two looks come out the same). Wallpapers and
monitors drawn just for a look go into three spare pictures at the end of the stack in `surfaces.js` (`LAY.own1` to
`own3`), painted by `SW.repaint()`. The monitor's own surround is drawn from the front in `FACE`, in millimetres,
and the camera map gets a thin frame in the same picture. The Locker's preview is the real booth, drawn by the
game's own renderer, because the picture stack can't be shared with a second one; the game itself stops drawing
while the Locker is open (`LK.still`).

**Two thumbs:** a phone sends no `click` for a second finger, so the shutters, the vent and the cameras act as the touch lands
(`tapBtn()`); you can hold Light and slam the shutter. Sideways the Power box sits beside the clock, clear of the camera map.

**Controllers** go through [controls.js](../site/controls.md) (`PAD`): LT and RT hold the left and right light, LB and RB drop the shutters, Y is
the vent, X the crank, A the cameras, B Lights up on CAM 8 (on any other camera it goes back to the booth). Either stick looks round; at the
cameras the left stick and the d-pad go to the nearest camera in that direction on the map (`camAt()`). The mouse at the edge of the screen
doesn't turn your head while a controller is in use.

**Keys** go by the letter printed on them, as the buttons on the screen name it; keyboards with other letters (Russian, Greek) go by the key's
place, and the numbers always do (`keyOf()`). Lights, crank and arrow keys let go when the page loses the keyboard or after Cmd on a Mac.
