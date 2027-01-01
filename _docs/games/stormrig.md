# Stormrig

`e63334287a3deaa3/stormrig/` · [All notes](../../README.md)

Stormrig, a single-player third-person story action game in five chapters and a Patrol mode (three.js r187 with
`../autores.js`, `../loadscreen.js` and `../keybinds.js`; no Firebase, no ads). Kit, a lifeboat mechanic, is held in a
mine under the sea, builds a walking boiler out of scrap behind the guards' backs, breaks out in it, goes home to a
lighthouse and builds a suit that flies. The name lives in `SR.GAME_NAME` in `js/core.js` and in the loading screen at
the top of `<body>`.

**Open to everyone since January 2027** (`window.SR_PREVIEW = false` in `index.html`; `true` shows "Not available yet"
to anyone without the `stormrig:preview` flag, and localhost always opens). Where players find it: the card at the end
of Shooters, its row in `GROUPS` in `m/index.html`, the typed address in `404.html`, and its Games page, made from
`play/games.json`. Keep their words true when the game changes. It is free, sells nothing and needs no sign-in: the
`gameshop.js` tag is there because the site's tests ask every game with a card for it, and shows nothing while the
shop is off. Play time is counted by the `stats.js` tag.

**The Credits page stays** (`N.credits` in `js/menu.js`, opened from the bottom of the title page). Some of the
movement is from 100STYLE, whose licence (CC BY 4.0) lets us use it only if players can see its name, its link and that
we changed it. `CREDITS.md` has the full list; when outside art is added there, add it to that page too, with its
Spanish in `js/es.js`.

**It is an original story:** it was asked for as "like" a well-known armoured-hero film, and only the kind of game
is meant. Never add that film's names, suit shapes, red and gold, round chest light, face plate, villains, scenes,
lines or music. That goes for paints too: none is red or orange-red all over, because beside the warm chest lamp
it reads as red and gold at night. Nobody is killed: people are knocked out cold. No swearing or sexual content. Read its `DESIGN.md`
(world, suits, chapters, look, rules, code) before changing it.

- **Files:** plain scripts in `js/`, one per system, all on `window.SR`, each with its use written at the top (the
  order they load in is the list in `index.html`): `core.js` (every feel number is in `SR.TUNING`), `boot.js` and
  `main.js` (the start, the frame loop, short scripts for scenes), `foot.js`, `kettle.js` and `bird.js` (Kit on foot,
  in the scrap suit, in the flying one), `foes.js`, `guard.js`, `hatch.js` (the man behind a ship's door),
  `machine.js`, `hermit.js` and `breakwater.js` (who is in the way), `combat.js`, `rag.js` (falling bodies),
  `chars.js`, `anim.js` and `poses.js` (how people move), `dig.js` (one of them shovelling coal), `props.js` (what
  they hold), `face.js` and `mouths.js` (how they speak; `mouths.js` is made by `tools/audio/mouths.py` whenever a
  voice changes), `rig.js`, `suit.js` and `suitup.js` (suits made of plates), `build.js` (the building jobs),
  `use.js` (things to press E at), `render.js`, `mat.js`, `rooms.js` (the lit rooms behind the ferry's windows),
  `water.js` and `fx.js`, `clouds.js` (the clouds you
  fly into, through and out on top of), `flame.js` (small fires that burn in one place), `wake.js`, `pour.js`, `pool.js` and
  `breach.js` (what boats and flyers leave on the sea, water running off a giant, water in a room, the hole the sea
  comes in by), `fresnel.js` (the lighthouse's lens), `cam.js`, `hud.js`, `way.js` (the line of lamps to the goal),
  `menu.js`, `wait.js` (the loading screen before a chapter), `input.js` and `touch.js`, `audio.js`, `story.js` and
  `lines.js` (who speaks, every spoken line), `es.js` (Spanish), and `js/levels/` (`mine.js` chapter 1, `boil.js` and
  `crown.js` chapter 2, `coast.js` chapter 3 and what every chapter outdoors shares, `harbour.js` chapter 4, `eye.js`
  chapter 5, `patrol.js`, and `opening.js`, the flight a new game begins with). People move with Agent 00X's library
  of real motion capture. The shared `motionkit/` is made from the same captures (compared move by move in December 2026:
  the same within a degree or two, so its engine would add nothing), but its walks with character are not in there: five of
  them, set with sliders in `tools/moves/moves.json`, are baked into the library, so stokers, foremen, deckhands and Vane each
  walk their own way (`WAY` in `js/chars.js`). Groundbreaker and Threeline
  began as copies of this engine, so a fix in one doesn't reach the others.
- **Story, kept short** (an owner's wish, December 2026): every scene can be watched, or skipped with one press of Space,
  Enter, A or the Skip button. What mattered in it then stands on a plain dark slide, like subtitles (`SR.GIST` in
  `js/lines.js`, `SR.slide` in `js/story.js`), and the game waits behind it for one more press. A new scene that tells
  something needs its slide, in both languages. About twenty lines that only made scenes longer were cut then.
- **Saved** in localStorage only: `stormrig:save` (chapter and save point reached, best times, patrol lamps, paint)
  and `stormrig:settings`, which are not in the account's list yet, and changed keys in `keybinds:stormrig`.
- **Rules worth keeping:** going down is never the end, you always get back up near the fight; on foot, light is what
  gives you away; every blow of a boss shows itself first; whatever a scene sets must also hold when the player skips
  it, and what somebody has to know from it goes on its slide; every new effect has to be looked at on Low too, which draws without the HDR steps; Ctrl is never a control.
- **The hard landing:** `land3Hit` and `land3` in `js/poses.js`, mixed in `js/bird.js` (`LIVE.land3`). It is wide and low because the game camera is behind him: the fist at the ground and both hands below the shoulders (the test holds it to that). It changes nothing in the simulation.
- **The push off** (drawing only): for the first half second (`S.leap`) after either take-off the `leap` pose (`js/poses.js`) is at full weight, a long straight push, before the `rise` pose brings a knee up; after a running take-off the body also tips flat a little more slowly (`flyK` rate 4 while `S.leap`). When the suit leaves the ground, its speed and the controls are unchanged.
- **It lies with what it landed on** (`lieDown` in `js/bird.js`, drawing only): on a slope the whole figure tilts about its soles with the collision floor (`actor.lie` in `js/chars.js`, and `actor.plane` so the toe and heel check reads the same slope; at most about 35 degrees, and only where both sides of him agree, so a ledge is not a slope), and with a wall beside or behind him it is drawn a little away from it (`actor.nudge`, `actor.nudgeZ`, at most 28 cm), since the pose throws an arm and a leg wide. Where the drawn ground is not the collision ground (some far hills and sloping roofs), he is as far off it as he is standing there. No boat in the game has a deck to stand on. The broken-stone mark of a hard landing takes the same slope (`lieX` in `touchdown`). Without bloom (Low) the flash of a take-off is smaller and higher, or the ground cuts its sprite off along a straight line.
- **The get-up after a knockdown** is posed by keys (`GU` and `_getUpPose` in `js/chars.js`), not by the `getUpF`/`getUpB`
  captures, which still give its name, length and timing. Only the guards use it; Kit and the
  suit do not. Drawing only. It plays at every LOD. On the hills (`actor.up` set) the slope under the man is read once per get-up (`slope`, kept on the move) and used as `actor.plane` while the pose, hands and soles are placed; feet `_legs` has already stood on the slope are not tilted twice. In `track`, a stepping foot (a key with an arc height) only travels in the middle of its time, so it does not skate at either end.
- **The raised harbour paving** (`PAVED`, `SR.W.paved` and `SR.W.rise` in `js/world.js`, drawing only): the walks round the square are 10 to 13 cm above the collision floor. A standing foe is lifted by `foes.js` (`a.up`). The player (`bird.js`, `foot.js`, `kettle.js`, `P.up`) and ragdolls (`walked` in `rag.js`, one lift for each joint) use `W.rise`, which eases to nothing 20 cm outside the kerb and 60 cm up, so nothing pops or falls through; a clip death rests on `W.paved`. `actor.up` also puts the feet there (`chars.js`). `pos`, collision, aim, camera height and where a shot starts are unchanged: anything new that takes a start point from a drawn bone or `suit.fist` must take `P.up` back off. Keep `PAVED` in step with those walks if they move. Not covered: the few narrow kerb strips by the monument, the mine track rails (crossed in under half a second), and loose things dropped there.
- **A ragdoll's culling spheres ride on its hips** (`cullAt` in `js/rag.js`): the actor's root is on the ground under the body, which is far below it over the sea or in the air. Put back to the root's (0, .9, 0) by `Rg.release`.
- **Where a ragdoll comes to rest** (`js/rag.js`; a downed man's position follows his ragdoll's hips, so this also moves where he gets up by a few centimetres): `girth(actor)` measures each body's mesh once (cached by body name) and `thick()` uses it for the side the body lies on, never less than `RAD`. The neck also lifts a head that would be drawn below its particle. Rule in the tests: no body's skin ends more than 6.5 cm under flat quay or the raised paving, face up or down.
- **What is drawn holds you: cobbles and hill land** (`lv.floors` and `lv.land`, built in `Mt.coast` in `js/mat.js`; `SR.W.setFloors` in `js/world.js`). `tools/world/coast.py` lowers the heightfield under decks and cliffs, which left drawn cobbles (up to 6 m) and drawn hill rock and turf above what you stood on: a suit landing there sank into it or vanished. `W.ground` now also takes the highest up-facing triangle of the drawn cobbles (outside rooms), and of the single rock stretches where they stand more than 35 cm over the heightfield, at or below `yRef + step`. **This changes where things stand**, unlike the drawing-only bullets below; no save point, job marker or man's post moved. About 110,000 triangles in a 4 m grid, built once at load (about 70 ms, 4 MB). `tools/world` and the baked files are unchanged. A new drawn floor that is neither a box nor in these two lists is not stood on.
- **Figures stand on the drawn hills** (drawing only). The coast's rock is drawn from its mesh but stood on from a 6 m heightfield (`coast.hf.webp`) and volume grids, which differ by up to some tens of centimetres. `W.skin(x, z, lo, hi)` (`skinOf` in `js/mat.js`: up-facing triangles of each rock piece's finest LOD, binned in 4 m squares when somebody is first near) gives the drawn height, and `W.rise` returns the difference from `W.ground` at the ground, fading to nothing 60 cm up and for differences over 55 to 85 cm, never downwards on a box floor. Feet (`stands` true: `foes.js`, `W.riseTo` for the player, eased over ledges) are also drawn down where the slope holds the capsule clear; ragdoll joints and foot IK take the ground difference only; a hard landing's slope and broken-stone mark use it too. Positions, collision, saves and hits are unchanged. The mine needs none: its floors already match.
- **Boots on a side slope** (`_legs` and `slope` in `js/chars.js`, drawing only, wherever `actor.up` is set): each foot's goal is the drawn rock itself (`W.rise` with `stands` true; the difference from a second look at `W.ground` was up to 15 cm out on volume rock), a boot that is down is on it that frame, and it turns about the ankle to lie along the slope (at most 35 degrees, only where the rock is under it, faded out as the foot lifts). Full-body blows (`d.hit` with a full mask: kick, swing, bigSwing) keep the planted feet and the hips on the ground (`gfree`); rolls, dodges, hard landings and climbs still take the legs. `actor._above` reads the same slope. Low's far men keep the clip's legs as before.
- **The suits' boots and the ground** (`boots` in `js/suit.js`, `_above` in `js/chars.js`, drawing only): `actor.boots` holds the
  outermost underside points of the boot and toe-cap plates in foot and ball bone space, and the ankle is raised until none is under
  the ground. Kit on foot gets them from his shoes' skin (`soles` in `js/foot.js`) and has `actor.plant`, which also sets a low foot (and the hips) down onto the floor. An actor without them (everybody else, bare or in clothes) keeps the old bare-foot clearance. A new suit gets this by putting
  its boot plates on `foot_*` / `ball_*` joints.
- **A foot at a ledge** (`stepBetween` and `_legs` in `js/chars.js`, drawing only): a foot follows the ground under it only within 30 cm
  of the body's level (`root.y - sole`), or 22 cm where the ground between jumps by more than 17 cm in a fifth of the way. Past that it
  stays on the body's level. A change of more than 12 cm in a foot's ground is eased over a few frames.
- **The legs during a dash** (`js/bird.js`, drawing only): the pose is driven with at most `TF.sprint`, whatever speed the body has; told the dash's 34 m/s it folded into a deep crouch as the dash ended.
- **Coming out of a landing slide the arms follow on** (`slideArms` in `js/bird.js`, drawing only): at most 11 degrees a
  frame through the slide and just after it; punches and aiming are not held back. It runs from `actor.after`, before the
  suit's plates are placed: turn an arm bone later than that and the armour comes off the arm.
  In the air the same function holds each arm bone to a top speed of its own; the legs in a slide, the stoker's lance at the hip
  and the man at a gunboat's gun are in `DESIGN.md`. All of it is drawing only.
- **The flying suit's arms have a top speed** (`easeArms` in `js/bird.js`, drawing only): into and out of fast flight
  shoulders and elbows build up to and brake from 8.5 degrees a frame. A new air pose that moves them goes through it.
- **Both suits' knee caps are drawn in as the knee bends** (`fold` in `js/suit.js`, drawing only), or they hang off the leg.
- **A man hit from behind folds forward** (`hitBack` in `js/chars.js`, drawing only): the direction of a hit is meant
  to be readable from the reaction alone.
- The hill sorting behind `W.skin` is spread over frames (`skin.work(ms, camera)`, called from `SR.Mat.lod`); it returns null until ready.
  Never sort a whole piece inside one call in play.
- **Shade under a fallen man** (`F.lie` / `F.lying` in `js/fx.js`, asked for in `js/foes.js`): soft patches under nine bones, tilted to the drawn ground, fading in as he comes to rest and out as he gets up; only within 50 m; weaker when there are real shadows. A body at rest is looked at once and the patches are kept.
- A heavy blow on the hatch man's door is taken in the body: `hatch.took` drives `actor.brace` (hips down and back, right foot back, door in toward him).
  Drawing only; slide, open time and what the door stops are unchanged.
- **Men and the ground:** a man stands on the collision ground, not on what is drawn. Where the two differ (the
  heightfield under the Crown is about 25 cm below its turf) his `lift` option makes up the difference. The lift holds only
  at his post: it fades out by 2.5 m from where he started, and is gone once he has fallen or been thrown. A new post needs
  a look at both. Judge a difference from close by: the harbour's roofs are drawn 14 cm high only in the far model. Up a storm
  mast the men shift only inside a patch of clear boards beside each post (`t.deck` in `js/levels/eye.js`, passed as `area`):
  elsewhere the deck has rock heaps drawn that do not stop anybody, and an edge to walk off. A mast's post, deck or rock that
  changes needs its patch looked at again. `_tests/games/stormrig.mjs` checks both.
- **On a phone** a button is only there while its move is allowed (`P.can`, `js/touch.js`): whoever switches every move
  off and then asks for one has to allow that one, or there is nothing to press (`tests/thumbs.js`). What is drawn on
  the glass's left edge steps aside for a notch (`SR.Hud.notch`). On Low a blow and a hull nearly gone show as a red
  edge (`#hurt`), as there is no last pass to do it. Leaving the page pauses; when the phone has taken the graphics
  away, `R.watchLoss` paints again what only the card had (the reflections), reads the stone and wood of the world again
  (`SR.Mat.again`: those pictures are thrown out of memory once they are on the card) and `SR.Menu.lost` offers Reload
  if the graphics don't come back. Another graphics quality chosen during a chapter waits for the title (`R.stale`): the page starts
  again for it, which used to throw away everything since the last save point.
- **Words:** voices are computer-made and in English only; Spanish has subtitles, menus and tips. After changing a
  line in `lines.js`, change `es.js`, run `python3 tools/es-check.py`, and make its voice again with
  `tools/audio/voices.py`. A line can be taken out without that: its clip out of the bank, its entry out of
  `mouths.js`. Whatever changes in `assets/audio/`, raise `V` in `js/audio.js`, or browsers mix the old list with the new sounds.
- **Made by script:** the suits, machines, both worlds, people's packing, sounds and music all come out of `tools/`
  (`tools/README.md`; Blender's Python, no hand-made files), so change the script and run it again. Outside assets
  and licences: `CREDITS.md`. People, their motion and the surfaces come from free libraries (Microsoft Rocketbox,
  Poly Haven and others), taken in before the site's rule of 24 December 2026 that everything is built in code. By
  that rule they stay until an owner asks for a replacement, and no more are added.
- **Tests** (`tests/README.md`): `tests/whole.js` plays the whole story from title to last end card by itself, on a
  phone's screen too; `tests/masher.js` presses anything at any time to find what stops it. Measured at Medium over
  all five chapters: mostly about 50 draw calls and 250,000 triangles a frame, at most 144 (holding the lift) and
  448,000 (chapter 4's square). On a phone, Low draws about 620,000 dots with smoothed edges, and `../autores.js`
  takes from that where the phone is too slow. Not yet checked on a real graphics card, on loudspeakers, on a real phone, or in
  Safari or Firefox.
