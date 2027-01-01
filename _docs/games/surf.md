# Greenroom

`e63334287a3deaa3/surf/` · [All notes](../../README.md)

Greenroom (Back Room, Sports; open to everyone since January 2027, typed address `/greenroom`; it was an admin-page
preview before that, and `window.SURF_PREVIEW = true` at the top of its `index.html` would send visitors back to the Back
Room again), a single-player surfing game, sister to [Powder Flip](ski.md) (three.js r187, `../autores.js`,
`../modelkit.js` for the surfer, `../scenery.js`; everything else, waves, sky, shore, sound and music, is made in code).
Paddle into a wave, stand up when it says so, ride it to its end, then the next one. One wipeout ends the run. One stick
and one button: up paddles and later goes faster, down slows you, sideways turns (toward the wave climbs, away drops);
the button stands you up, loads an air while you climb, and grabs the board in the air. In the air the stick spins and
flips. Keys are rebindable (keybinds.js, id `surf`).

- **The wave** (`js/core.js`, `window.SF`; no drawing, no clock, so it runs in node). `x` is metres along the wave the
  way it breaks, `s` metres toward the beach, `y` up, and the frame moves with the wave. Its shape is one table
  (`SF.TAB`): 129 points round the wave × 73 stages from a far-off swell to flat whitewater, once soft and once hollow.
  `SF.Wave` lays sections along it (wall, bowl, barrel, ramp, slow, race) and works out for every metre when the lip
  throws (`tb`), how tall and hollow it is, and how long the barrel stays open (`op`).
- **What you see is what you ride.** The graphics card bends the water from the same table (`WAVE` in `js/ocean.js` is a
  copy of `stage()`, `prof()` and `point()`). Change one, change both, then run `node e63334287a3deaa3/surf/tests/wave.test.js`
  (needs the repo served on port 8970, or give it the address): it compares 655,360 points and allows 1 mm.
- **Fair, and kept fair by tests.** After any change to `core.js` run `node e63334287a3deaa3/surf/tests/core.test.js <part>` for
  `safe`, `tricks`, `mistakes`, `blind` and `rules` (side by side; `safe 400` and `mistakes 1000` for a longer look). What they hold it to:
  someone who stands up and touches nothing rides every wave to its end; every change in the wave shows on the strip at
  the top at least 2 s before you get to it; let go of the keys before the foam has you and you get away; fly off the
  lip with your hands off the keys and you land; let go of a spin 0.3 s before
  landing and you land it clean, and a flip a third of the way round finishes by itself; a key still held from the climb is not a spin; a
  cutback answered 0.4 s late is made, and so is every red warning answered 0.33 s late; harder tricks are worth more, better surfers score more,
  and no blind pattern of keys pays like looking at the wave does. The rules behind that: the end of a barrel never catches
  up faster than you can surf out (`seal`), a rider running out of room is given the speed to leave (`out && left < 0.8`),
  a held climb never points you back at the foam and flattens out as the foam gets close (`top`),
  the foam throws a cutback round unless you steer into it (`reb`), being saved like that is free but loses the multiplier
  and makes the next second's moves sketchy (`aid`, or riding blind beside the foam would be the best way to score), and a turn still going at full speed when you touch down counts as further off (`still`).
- **Runs.** A fixed 1/120 s step and a seeded generator: the same seed and the same presses are the same run. Five places
  come round in order (First Light Point, Lagoon Reef, Slate Cove, Ember Bay, Moonrise), some breaking left and some right.
  The same move again scores less, and after four or five almost nothing with no multiplier, until you do other real
  moves (worth over 150); a new wave halves what it remembers. The multiplier rises only for clean moves that aren't repeats. A run left through
  Menu, Start again or R still counts (`bank()`), once it is past 60 m. Changing the wave
  generator changes today's swell for everyone.
- **Looks** (`js/look.js` light, sky and textures; `js/ocean.js` water, spray and wake; `js/land.js` the shore; `js/surfer.js`;
  `js/view.js` scene and camera). The style brief is the comment at the top of `index.html`; each place's light is `LIGHT` in
  `look.js`. Low, Medium and High; High adds bloom, blur at speed and water on the lens. Where the falling lip comes between the camera and
  the surfer it is torn open with a ragged edge (`uCut`), smaller in the air, so it doesn't hide the surfer. The camera never turns faster than
  2.6 radians a second.
- **White water.** The falling lip is streaks of tinted water between white foam with a frayed edge (the `torn` part of the water shader). The broken part
  boils with puffs (`BOIL`), and the lower face has ripples and thin veins of foam. Spray patches have ragged edges, spread out and thin drop by drop.
- **Falls.** The body tumbles with loose limbs and the board kicks on its leash. The order matters: no burst when the board lets go (it looked like a puff
  from nowhere), the splash and the heavy sound on the first touch of water (`onBody`), and the underwater wash and muffled sound (`onUnder`) only once
  the waist has stayed 0.25 m under for 0.14 s. A bad landing dips the body for a moment and throws it out again, and starting the wash there turned the
  picture green with the surfer in plain sight. If a touch is never found the splash comes at 1.6 s and the wash at 1.8 s. Three bursts at most in a fall.
  Slow motion is 0.45 (0.75 with calm motion on) and the end screen comes at 2.6 s, so all of it has to fit before then.
- **Speed.** The water shader reads the foam pictures only where there can be foam. Low also leaves out the fine puffs, the second ripple read and the
  faint spray, and draws spray 20% smaller. The barrel is the slowest place to draw: on Low, without a graphics card, it takes about 15 to 30% longer than
  it did before the lip was torn, so measure there first. Run a drawing-time check alone, or the numbers mean nothing.
- **Leaves.** Bushes, coast trees and palms are flat cards cut out by one picture that `leafSheet()` in `land.js` draws in code: a spray of small
  leaves, a fan leaf and one side of a palm frond (red is leaf or gap, green is lightness; colour comes from the card). `Pile.leafy()` turns the
  picture on and `lf(u, v)` places it; a part left at 9 stays solid. `propMat({cut})` cuts it out, and lets more of the leaf through far away so
  plants don't go thin. Conifers and grass tufts don't use it. In play they are never nearer than about 150 m. Reef, whole frame: about
  280,000 triangles on High and 107,000 on Low, with no extra draw calls.
- **Hands on the board.** In a grab `fold()` bends the back and drops the hips until the arm really reaches the edge (`rail()` says where that is for
  each of the six grabs), and `grip()` turns the palm to it, thumb on the deck and fingers under. All six end 0.0 cm from their mark for every surfer;
  `_tests/games/surf.mjs` fails above 1 cm. An arm that isn't holding anything turns at the elbow and wrist no faster than `TURN`, so hands don't
  jump when they let go, in the pop-up or in a wipeout.
- **Goals and unlocks** (`js/goals.js`): 39 goals, three open at a time; every three done unlock a surfer, a suit or a
  board. Add goals only at the end and never change an id. Nothing is sold in it.
- **Today's swell:** the seed is the date on this computer. The best is kept in this browser only: no online ranking.
- **Saved in this browser:** `greenroom:v1` (bests, runs, goals done, what you wear, hints seen, settings, daily bests; `slow` is
  how far a slow machine has stepped itself down; the page opens again at the lower step only from the title screen with no menu open). A part of a damaged save that isn't what it should be starts again and the rest is
  kept (`mend` in `game.js`). `../keepsave.js` (`surf: 'greenroom:'`) keeps an old tab from saving over a newer one. Only while
  `SURF_PREVIEW` is on, Settings has **Unlock everything** (`greenroom:test`): every
  surfer, suit and board, and a start at any place, played on a copy of the save so bests and goals aren't touched. Nothing
  is sent anywhere: no account, stats, leaderboard, Firebase or ads. `../gameshop.js` is loaded like in every game with a card, and nothing is for sale.
- Automated browsers get `window.__sf`, and `?gfx=0|1|2`, `seed`, `kit` and `all` work only there. The site's own test is
  `_tests/games/surf.mjs`.
- **Not checked yet:** play on a phone (the touch controls are written but untested), Safari on a Mac, a controller, a real graphics
  card, and the sound by ear.
