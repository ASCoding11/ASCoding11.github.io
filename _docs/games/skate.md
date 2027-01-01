# Curb Club

`e63334287a3deaa3/skate/` · [All notes](../../README.md)

Curb Club (Back Room; public since 1 January 2027), an original, realistic skateboarding game: two-minute runs, free
skate, a lesson, and battles against bots or, once online play is on, up to 8 people (three.js r187 from
`/lib/three/r187/` with `../autores.js` and `../modelkit.js`; Web Audio; Firebase only for stats.js and online rooms
under the prefix `gr`). Its crew, spots, gap names, music and signature tricks are its own: no real skaters, brands or
songs, and nothing from other skating games; ordinary skate words (kickflip, revert) are fine. Nothing is for sale.

**Online play is switched off** by one line at the top of `index.html`, `window.SKATE_ONLINE = false` (owner decision,
1 January 2027: it opens later). While it is off there is no Play online button, no ranking, the game server scripts are not loaded, no room is opened, nothing is sent to
the leaderboard, and an invite link (`#gr-abcd`) stays on the title with a line saying online opens soon. `?online=1` turns it on,
on localhost only; `tests/online.js` and the site tests use that. Saved progress is the same either way. To switch it on, an owner decides, then:

1. `SKATE_ONLINE = true`, and take `data-board="off"` off the `stats.js` line.
2. Put back its line in three shared lists: `party.js`
   `{ k: 'gr', n: 'Curb Club', d: 'skate', max: 8, nk: 'skate:name', ids: { name: 'name', room: 'room', join: 'onGo' } },`,
   `social.js` `{ k: 'gr', n: 'Curb Club', d: 'skate', room: ROOM },`, and its board in `leaderboard.js` with its `TOP_PICK` and
   table entries (copy them from commit `4361936`).
3. Say online again on the card (with `data-invite="gr"` on Play), the phone row, `gamesearch.js` and `play/games.json`, then
   run `python3 .claude/scripts/gen_play_pages.py`.
4. Change the switched-off rule in `_tests/games/skate.mjs` to match, and write a What's new entry.

- **Files.** `core.js` (window.CC) is the world and the skating with no drawing, stepped at 120 a second, and runs
  in Node; its tuning is all in `CC.PH` and the trick tables under it. `levels.js` has the level builder
  (`CC.Builder`), the four levels and their goals (`CC.LEVELS`: After Hours, Block Party, Loading Bay, Overlook
  Park) and the lesson yard. `bots.js` has the bots (they press the same buttons as a player; to copy a grind they hold its direction from the start of the hop, on a share of lines that grows with skill) and `CC.Duel`, the
  trick duel's rules. A duel turn runs on the computer's clock, so against bots `frame()` moves its end (`d.end`)
  on by the time the game stood still (paused, or the app away); online the clock belongs to the room and isn't
  touched. The drawing is window.CG, in five files: `look.js` (light, surfaces, sky, picture), `gfx.js`
  (the places and what stands in them, dust and sparks), `crew.js` (`CG.CREW`, `CG.DECKS` and `CG.FITS`, what can be
  earned, `need` = goals done; the board, the skaters' clothes; `body.js` shapes the people,
  `heads.js` puts photo-real heads on five of them), `rider.js` (how a skater
  moves) and `art.js` (paint, wear, signs, people). `audio.js` (window.CA) makes the sounds and four tunes: hits are
  worked out as the rings and bursts the real thing makes, rolling and grinding are noise read faster as you go faster,
  through filters for what is under the wheels (`SURF`; triangles and ledges carry their material as `m`), and `CA.place`
  gives each level its own air and echo. Every `CA.fx` name is listed at its top. Low graphics get a short echo. `main.js` is input, camera, goals, screens and online
  play; `es.js` the Spanish (trick and gap names stay in English on purpose).
- **The look** (December 2026, an owner's call: as real as Powder Flip, in place of the halftone print). Everything is made
  in code, in `look.js`. `LIGHT` has each place's sun, sky, haze and film settings, all in one table. `MATS` is one small
  program for each surface (metres it covers, how deep its bumps are, the code); `bake` paints it once on the graphics
  card into two pictures, colour with roughness and bumps with shade. `CG.warm` starts all of a place's programs together so
  the driver compiles them side by side: a new surface must be in `MATS`, or loading gets slower. `CG.lit` is the one way
  into the light: it gives any material the place's shadow, lamps, haze and, on Low, the film finish, so nothing is drawn
  with a plain material. The sky is painted once for each place and is also what the haze fades to and what shiny things
  reflect. The sun's shadow of a place is drawn once (`S.bake`, after everything still is in); only things marked
  `userData.live` are in the small moving shadow round the skater. If the graphics card drops the page,
  `webglcontextrestored` paints it all again into the same pictures: anything new that is painted on the card has to be
  added there. Loading is mostly the driver compiling programs, so surfaces share them: a number that differs from one
  surface to the next goes in a uniform (`uGm`, the wall paint's `uTk`), never into the code, and `CG.surf`'s `prog`
  names the code when several keys share it. Errors in programs are only asked about on a local address, because asking
  makes loading wait. A see-through surface seen from both sides needs `forceSinglePass`, or it costs a second program.
- **Loading** (December 2026). The menus come first and the place is painted behind them. The slow painting (`bake`, the
  sky, the still shadow) waits in `JOBS` in `look.js`, put there with `later`, until the first `S.render`; `S.fresh()`
  says a place has not been drawn yet. `frame` in `main.js` sees that, puts `busy` on the body (the dark cover with
  "Waxing the curbs…", under the menus and over the park), lets the browser show it for two frames and then does it all
  in one go. The run clock stands still meanwhile. Spreading the work over more frames was tried and took 5 s longer.
  In a match the place is drawn straight away with no cover, so online starts keep their timing. The light map for
  shiny things is made without three's extra blur (`fromScene(es, 0, …)`): it looked the same and cost about half a second.
- **High and Low.** High adds soft shade in corners, glow, a slight blur at the edges at speed and film grain. Low has
  none of those and no bumps, but the same light and colours.
- **The places** (`gfx.js`). `KINDS` are the materials, `PLACES` what lies beyond each fence, `PROPS` what stands inside
  it. `Pile` gathers every still thing into one mesh for each material and part of the map (one part on Low), so a new
  prop goes through it and not into a mesh of its own. `MK.at` takes its three sizes as separate numbers: an array gives
  shapes that never draw. At most about 110 calls and 310,000 triangles on High, 75 and 135,000 on Low.
- **Skating.** The world is triangles plus rails. Transitions (`kind 1`) have a coping rail; going over it straight
  up is "vert" air, which is held to the coping's line so you always come back down on the ramp, unless Up is held
  to cross it. Balance on rails, lips and manuals is an upside-down pendulum that gets harder with time. A combo is
  base points × number of tricks; a trick used again in the same combo is worth 1, .75, .5, .25 then .1 of its
  points, and from the fourth time it no longer raises the multiplier. A manual joins tricks on the flat, and one
  held while landing on a ramp is a revert, which joins a ramp to a manual. The run's clock lets a combo in progress
  finish (up to 14 seconds, 5 in battles). Every level needs ground everywhere inside `w.lim`.
- **Easy tricks** (December 2026, after an owner could only get spins to happen). Flip, Grab, Special and (near a
  rail, `railNear`) Grind work from the ground: the key jumps too (`wants`), for `PH.easy` of the points and in a
  combo of its own unless you are balancing, so jumping and linking for yourself still pays. On the way up a ramp
  they wait for the top. The ollie key tapped again in the air is a flip. `timeLeft()` says when an air will end: a
  flip that can't finish in time turns up to `CC.RUSH` times faster, becomes a kickflip, or waits for the landing; a
  spin squares itself up just before touchdown. Tapping Flip again while it turns makes it double, then triple
  (`CC.DOUBLE`). A grab held into the ground is "sketchy" (half points), not a fall, and losing balance with one or
  two tricks at stake only puts you back down. Coming down right on top of a metal rail locks on by itself, and
  `lineUp` steers gently at a rail or ramp when no steering is held.

  **Balance:** holding Down as you land is a manual that balances itself for about two seconds (`man.easy`; also a
  revert off a ramp), shorter each time in a combo. The old Manual key (I, V; same action id, so saved key changes
  still work) is the long one you balance yourself, and its touch button ("Balance") appears once a player has
  linked three combos.

  **Signature tricks:** the bar starts at 0.3 and its first fill is quick (`hots`), later ones slow; each trick
  spends a third of it. Until a player has pressed the Special key themselves (`skate:sig`), the first flip or grab
  with the bar ready becomes the signature one (`assist`; never bots). `#now` in the HUD shows each trick large with
  the key that did it (`callOut`, `howTo`). When tuning, a newcomer pressing about one key a second should score
  like an easy bot (5,000 to 17,000) with a couple of falls at most.
- **Starting to play.** Play, Battle bots and Play online all go through `choose()`: `#pick`, Nia and Dex side by
  side in 3D (`DUO`, `duo()`), one tap, 1 or 2, or left/right and Enter; the choice is `skate:look`'s `crew`. The
  other eight are earned and chosen on the Skater & board page, and then a "Keep ..." button carries on with them.
  Someone with no saved progress gets the tutorial next (`isNew`), then goes on to what they pressed. Invite links
  go straight to the join screen. Before every run, in every mode, `ready()` shows the controls card `#ready`, with
  the player's own keys (`KB.short`) or the touch buttons: alone and against bots the clock and countdown wait for
  any key or tap; online it lies over the countdown, stops nothing and goes by itself. It is not a loading screen,
  so keep the two apart.
- **The tutorial** (`STEPS`, two parts of five) teaches one thing at a time and waits until it is done: steer, jump,
  flip, grab, grind; then, only if asked for, balancing as you land, linking, a grab off a ramp, a revert and the
  signature trick. The button to press lights up on touch screens, and Skip is always there. "Learn to skate" plays
  it again. Pressing Grind a little before a rail is in reach waits for it (`seek` in `core.js`, about a second), in
  the tutorial and out of it.
- **The push.** `CC.pushing` in `core.js` runs it as one number, `pu` (reach, stroke, swing forward, back on the
  tail), and speed rises only during a stroke; after two or three the skater glides (`PH.glide`) until there is room
  for another. A stroke ends when `PH.reach` metres of ground have passed, and `push` and
  `pushFeet` in `rider.js` bend the legs to the exact spots, so the planted foot stays still on the ground: change
  `PH.reach` and the drawing follows. Always the back foot; crew with `goofy` (Dex) stand and push the other way round, and so does
  anyone riding switch. Online, the last number of the pose says who is pushing and each browser runs the same cycle
  to draw them.
- **Bodies** (December 2026: realistic; the plain white figures of before are gone, and the Outfit row is back). `body.js`
  sculpts each person and their clothes as smooth surfaces (distance fields, meshed once per look and kept):
  `CC_BODY.sculpt`, put on the `MK.human` bones by `rig`; `freeze` makes a still one. Trousers, tops, hems and shoes are
  their own volumes, so nothing shows through when a back bends. A sleeve and the body of a top meet on one shared
  armhole line, where each edge dives under the other; `q.lit` keeps where the cloth would be without the dive, and the light
  and shade are worked out from there, so the join doesn't show as a dark torn edge. Cloth is drawn from the inside too, darker
  (`INSIDE` in `crew.js`), so an open armhole shows shirt and not sky; linings turned in at a hem are left out. `crew.js` has everyone's looks (`CREW`, height, build, hair, clothes),
  outfits, the cloth, skin and hair shader, the board, and people to stand around: `CG.bystander(seed, pose, low)`
  with `CG.personMat(low)`. Ids, order and stats of crew, decks and outfits are saved and sent online: never change them.
- **Heads** (`heads.js`, window.CurbHeads, December 2026). Dex, Mori, Tula, Bo and Sol wear photo-real heads from
  `../peoplekit/` (the `WEARS` table says which head and how it is worn). Only the head and neck are the kit's: the body,
  clothes, hats, glasses, helmet, and the hair where `WEARS` says `own`, are still `body.js`. It is looks only: nothing about it
  is saved or sent. `CG.person` asks `CurbHeads.for(id)`; if the head is there, `sculpt` is told `noHead` and ends the neck
  lower, and `CurbHeads.add` skins the kit's head to the skater's own `head`, `neck` and `chest` as a second mesh, `r.head`.
  The head takes the body's skin colour and the photo gives the detail only, so the two match in sun and shade. Numbers that
  differ from skater to skater are uniforms. `own`, `paint`, `crop` and `eyes` change the shader's text, so each of them is
  in the program key (`ways` in `H.add`): a new one that isn't there gives one skater another's eyes or hair.
  Shaping a head to a neck is slow, so `shaped` keeps the last ten. Its key (`known`) is everything `shape` reads from the
  body (neck, collar, brim, height, tank top), so a skater's outfits share one head. If `shape` reads something new, add it there.
  **Loading:** a run never waits. `wantHeads` in `main.js` asks when a skater is about to be seen, `setLook` in `rider.js`
  builds them again once the head is there, and a head that fails or comes late just means the sculpted one. Low asks for
  none. A head is 300 to 580 KB to download, up to 0.25 s of work the first time a skater is
  seen (not again for another outfit) and one more draw call.
  **Who stays sculpted:** Nia (the kit's afro left a gap), Fern (no head looked like her), Pip (none reads as a child),
  the robot, the pumpkin and the people standing around. After a change look at all five from the front, the side and behind, bent
  forward and back, in a tank top and a hoodie: the join at the neck is what goes wrong.
- **How skaters move** (`rider.js`, December 2026). Hips, lean, chest and arms sit on springs driven only by where the
  skater is, how fast and which way they face, so bots and online skaters move just like you do and nothing new is sent.
  `onDeck` keeps the shoes over the bolts however the deck is tipped, and `over` keeps them clear of a board that is
  turning, right to the tip of the deck: it checks both edges and the toe of the sole (`SHOE`, `WIDE`), because a turning
  board meets an edge of the shoe before its middle. The Impossible turns `over` off, so there the back foot itself rises a
  little (`f1.fy`) while the board wraps round it. `reachUp` lifts the hips when the board comes up under them (a grab, the top of an ollie), so a shoe is never
  pushed down through the deck; in the Starfish (`pose: 'star'`) the feet leave the ends before the board swings up and wait
  for it to come back down (`bo.y`). `letGo` clears the grab: it fades out on the ground when it was still held at touchdown,
  and is gone when the skater gets up from a fall. A fall is a real one: `Fall` turns the body into 17 loose points with bone lengths and joint limits that hit the
  level itself (`S.B.w`), hands first, then a slide, and it gets up before the game puts the skater back; `Patch` is
  the ground near it and `Loose` the board going its own way. How long a fall lasts is still `core.js`'s business. It needs
  `MK.human`'s 17 bone names and the board's `userData.deck`, `trucks` (front, back) and `wheels`. `FAT` is how thick the
  body is for falls: raise it if bodies get thicker. Arms, legs and the two sides of
  the back also stop at edges between the points (`Fall.edges`, list in `LIMBS`): an edge cuts a limb when a ray along it goes in through
  one face and comes out through another. The drawn elbow and knee are cleared the same way in `hinge`, which only changes the picture,
  never how long a fall lasts. Every correction there is eased (joint turn speed, the push on a hand or foot, the ground height while
  getting up), because an instant one shows as a one-frame jump. Known: about 1 fall in 200 beside a ledge still clips by a few cm.
- **Goals.** Ten a level, 40 in all, and the total opens levels (0, 3, 8, 15), crew, boards and outfits. Score goals
  only count in a run; the rest also count in free skate; none count in battles. They are saved by their place in
  the level's `goals` list, so add new ones at the end and never reorder them.
- **Dressing**: `art.js` adds pictures only, drawn in code, and nothing in it can be touched. `PICS` holds the drawings and
  `DECOR` says what goes where on each level; each level has one picture sheet. Ground paint is cut from the level's own
  triangles, so it follows the ground. Wheel marks, wax and chips are placed from the ramps, rails, gaps and bot routes, so
  they move if a level changes. Shops have rooms drawn behind the glass. People come from `CG.bystander`, simpler the
  further they stand from where you ride, and some cheer at big combos (High only). Budget for this file: 30 draws and
  150,000 triangles on High, 12 and 40,000 on Low. `CG.level` calls `CG.dress` before the sun's shadow is baked.
- **Weight** (December 2026). Steering is a lean: `tw` is the turn the board is really making, and it goes after the keys
  at `PH.lean` and back at `PH.unlean`, slower the faster you roll. Carving scrubs a little speed (`PH.carve`), braking
  builds up (`brk`), a push swells and tails off over the stroke, hard landings cost a little speed, and rough ground
  costs more between pushes (`ROUGH`, from the surface name `levels.js` puts on each triangle as `m`; sound uses it too).
  The numbers were set so bots score as they did before.
- **Camera** (`camera` in `main.js`): low and close behind, wider with speed. It leans with `tw`, sinks on a landing (`C.dip`)
  and moves a little like a hand holds it; none of that for people who ask for reduced motion.
- **Walls**: `senseWall` in `core.js` bends a rolling skater away from walls too tall to skate (over 1.7 m), more
  when they steer away and not when they steer in. Ledges, rails and ramps never count, so lines that use them are
  unchanged. Hitting a wall in the air keeps about half the speed or more.
- **Saves** (this browser): `skate:prog` (`g` goals done by level, `b` best scores, `c` best combos, `l` lesson
  done), `skate:look`, `skate:set`, then `skate:vs`, `skate:cfg`, `skate:last`, `skate:room`, `skate:linked` (how
  many combos of two or more tricks this player has landed; the coach tip in runs and free skate stops at three),
  `skate:landed` (tricks landed before the coach mentions balancing), `skate:sig` (1 once they have used the Special
  key), and `skate:unlock` (the title's "Testing: unlock everything" switch, which works only while `SKATE_PREVIEW`
  is true and never changes the saved goals) as JSON, and `skate:name`, which is plain text because party.js writes
  it. Keys are in `keybinds:skate`. account-nudge.js saves the first three and the name to the player's account.
  A part of `skate:prog` that can't be read starts again as the game opens, and the rest stays.
- **Online.** `rooms/gr-<code>/players/<uid>`, 8 at most, quick match in `gr-pub-1` to `gr-pub-4`; the room runs on
  the game relay (`netrelay-config.js`). Everyone writes only their own node, always with `n, c, x, z, h, ts` (the
  shared rules want them), plus the pose packed in `q` (`pack`/`unpack`: only add to its end), score `sc`, best
  combo `cb`, the match they are in `mi`, and in a duel their last landed combo `a`. The host is whoever has been in
  longest; only the host's node has the match `m`, the duel's state `d` and the bots' scores `bs`. If the host goes,
  the next one carries on from the last `d`. Skaters pass through each other and are drawn with `../netsmooth.js`.
  Party rooms never have bots. Results go to elo.js.
  The countdown and the first second of the match clock follow the room's clock (`c.t`), not the pictures drawn, so a slow
  computer starts with the others. It ends only once a first picture is drawn (`G.drawn`), and waits 5 s at most (`G.by`) if a
  computer's clock is wrong. Whoever comes back to the tab when the others are done gets a whole match. Do nothing slow in `startNet` before the host's start message has gone out: the others wait for it.
- **Tests.** `node e63334287a3deaa3/skate/tests/run.js` (add `long` for more) has bots skate every level and fails
  on a fall out of the world, a bad gap or a broken duel rule; it also prints scores, for tuning.
  `node e63334287a3deaa3/skate/tests/online.js` plays two and then three browsers in one room against a stand-in
  database. Test on plain `localhost`, so nothing reaches the Leaderboards.
