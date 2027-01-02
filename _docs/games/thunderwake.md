# Thunderwake

`e63334287a3deaa3/thunderwake/` · [All notes](../../README.md)

Thunderwake (a Back Room game with a card in **Fighting** since January 2027; before that a preview on the admin page.
`window.TW_PREVIEW = true` at the top of its `index.html` would shut it again for everyone without the
`thunderwake:preview` flag), a single-player third-person story action game in five chapters (three.js r187 with
`../autores.js`; no Firebase, no ads, no online play; `stats.js` counts plays and playing time, with no leaderboard). Two brothers, Magni and Modi, inherit one hammer. Magni throws it past the
edge of the world and wakes what is asleep there; he loses it and his strength, washes up in a fishing village, gets
it back in a wedding veil, and has to learn to throw it *to* somebody.

**It comes from the old Norse poems**, in our own words: it was asked for as a "Thor" game, and nothing may be taken
from the comics, the films or other games (no winged helmet, red cape, square hammer, golden city, rainbow bridge,
"worthy" rule, exiled prince or jealous adopted brother; no scene, line or music). No gore, swearing or sexual
content. Read its `DESIGN.md` (story, cast, powers, look, and why) before changing it.

- **Files:** `js/` has one file per system, all on `window.TW`, each with its use written at the top: `core.js` (all
  the numbers in `TW.TUNING`), `hammer.js` (the throw, the bend, the way back, and the lightning), `hero.js`,
  `foes.js`, `serpent.js`, `clay.js`, `beasts.js` (goats, chariot, hounds), `kit.js` and `jobs.js` (what a chapter
  is written with: scenes, tasks, save points), `lines.js` (every spoken line), `recaps.js` (what a skipped scene
  comes down to), `es.js` (Spanish), `touch.js` (a phone's buttons; in a scene only the pause and Skip, which is jump), and
  `js/levels/ch1.js` to `ch5.js`, `yard.js` (the practice yard) and `hold.js` (the long night, an endless mode in
  the same yard). `runes.js` is silver, the runes it buys, and the carved stones and chests off the path; `eagle.js`
  the boss in the sky in chapter 4; `front.js` the fighting in the background; `braid.js` Magni's braid; `strands.js` everybody's hair
  and beards; `mouth.js` and `speech.js` their mouths. `tools/`
  makes every model, map, sound and voice; `tests/` plays the game by itself. The engine began as Stormrig's; the
  copy is its own, so a fix in one doesn't reach the other.
- **What people are made of close up** (December 2026; `js/skin.js`): the look asked for on 28 December for every realistic person. The light in skin,
  pores, threads and drawn eyes are the shared ones in `../peoplekit/people.js` (`RealPeople.face`), which `index.html` loads before the game;
  without that file people keep a plain look. The people themselves are still this game's own. The mesh's gloss
  (`_mat.y`, written by `tools/people/dress.py`) says what a piece is: fleece .02, wool .05, hair .22, leather .3, metal .75. Keep those numbers when making
  somebody new, or their beard turns to wool. Hair painted on a scalp is found and marked when the file loads (`scalp`). Threads, folds and strands are laid
  on by where a point is on the body at rest, not by the picture's own map, whose scale differs from piece to piece. Each person has a material of their own
  (`actor.eyes`), for looking about and blinking: the lids are turned down round the eyeball in the shader. Phones lay each picture on from one side only.
- **Hair and beards are strands** (December 2026; `js/strands.js`): the models still carry hair and beards as solid shapes. When a kind of person is
  loaded, `Strands.grow` finds those by their gloss (`_mat.y` 56/255), takes them off the nearest model and grows some thousands of narrow ribbons in
  their place, over a darker, smaller copy of the shape. Moustaches, cropped hair and hair tied back are found from the picture on the skin. `STYLE` at the top
  says how each person's hair lies; **somebody new needs a line there**, or keeps the solid shape. `flat` is for hair under an open hood (Modi as the
  maid), or it comes through the cloth. From further off fewer, wider strands are drawn (`share`, the same sum in the script and the shader), and the second
  and third models keep the solid shape. Phones grow four in ten. The braid's wisps (`braid.js`) follow the rope as it swings.
- **Mouths move when people talk** (December 2026; `js/mouth.js`, `js/speech.js`): the models have lips that are cut apart with nothing behind them.
  When a kind of person is loaded, `Mouth.build` finds that cut (a ring of edges with a triangle on one side only), gives the skin round it more points and
  builds gums, teeth and a tongue behind it, on the nearest model only (some 4,000 triangles, 60 ms a person). How each point moves is worked out once and kept in three small
  attributes (`aMo0` to `aMo2`); the shaders of `skin.js` and `strands.js` add it up from `actor.eyes.u.uMouth` (jaw, wide, upper lip, lower lip), `uTongue` and
  `uBrow`, so a moustache goes with its lip and a beard with the jaw. Somebody new needs nothing, if their lips are cut apart; `?test` prints
  `no mouth found` when they are not. `Speech.frame` finds who says the line that plays now (`E.cast`, the hero, or for the shared voices `folk` and `giant`
  the nearest), turns its English words into sounds by spelling (a word it gets wrong goes in `WORDS`), lays those along the recording by how loud and
  how hissing each hundredth of a second is, and moves the mouth. New or changed lines and voices need no work. With no sound the words are spread over
  the time the line is shown. Whoever speaks keeps the nearest model for 8 s, further off than others, or their hair would change between two lines.
  `tests/mouths.js` plays a chapter and lists whose mouth moved at each line.
- **Houses nobody goes into are shut** (December 2026; `K.shut` in `js/scene.js`, `tests/shut.js`): the two on the yard, two in chapter 1 and
  three in chapter 2. Foes walk by 1 m squares (`W.buildNav`) and a doorway is narrower than that, so whoever stood inside, or tight against
  the outside of a wall, could never be reached: the long night has no clock, so it could be stood out for ever, and in the fights he could
  throw from in there. Now each doorway has a door (ours, from the `plank` prop, with a box for bodies and throws) and no square under such a
  house counts as open. If a house moves in `tools/world/`, move it in the list handed to `K.shut` too (`HOUSES` for the yard).
- **A boat lying on land needs `K.hull`** when it is a moving piece of the map: those have no solid shape of their own, so the view in the last
  fight went inside the boat on the beach and he walked through it. Call it again, then `K.nav`, after moving one.
- **The posts in chapter 1's hall go see-through when one hides him** (`K.slim` in `js/kit.js`, `see` in `js/mat.js`). They are solid for bodies
  only: throws, sight and the camera pass, because a camera that kept clear of 24 posts would never be still. They are cut out of the hall's
  model when it loads: a surface that can have holes costs more to draw, and the whole hall wearing it took 60% longer. The wall over a door in a gable needs a box of its own (`lintel` in `ch1.js`), or the
  view goes out through it.
- **White words can't be read on snow**, shadow or not, so under a white sky (`whiteout`, `pewter`) the goal, the boss's name and what is said
  stand on dark plates (`#hud.pale` in `game.css`). A new look with a white sky needs its name in that line of `hud.js`.
- **Saved** in localStorage only: `thunderwake:save` (chapter reached, save point, best times, silver, runes, finds,
  best night) and `thunderwake:settings`. Both are this browser's; neither is in the account's list yet.
  It is in `OWN` in `keepsave.js`, so an old tab never saves over a newer one. What is in the save did not change.
- **Where one is** (`placed` / `begun` / `ended` / `Menu.pick` in `js/menu.js`, the same way as Groundbreaker; rules in `_tests/games/thunderwake.mjs`). Every chapter keeps its own place (`at: {chapter: save point}`, `tm: {chapter: seconds}`), and the story has one more (`cpc`, `cp`, `ct`), which is where Continue goes and which only the story's own run moves: an older chapter played again never takes it. A run is the story's when it was opened by Continue, Begin or Start again, when it is the chapter the story stands in, when it is the furthest chapter and not yet finished, or once chapter 5 is finished. Nothing is written before a run's first save point. Picking a chapter one is part of the way through (Chapters, or Next chapter) asks: Carry on, From your furthest save point (when the story was begun again and stands before it), or From the start. The time goes on from where it stood at the save point, so a chapter's time counts what was played before the game was closed, up to that save point; Restart from the last save point keeps the time too (before the first save point the clock starts again). A place kept by an older version has no time: finishing from it shows no time and keeps no new best. **Saves from before this** (no `at`) get their place put in `at`, and Continue goes where it did then (the furthest chapter, at its save point only if that was the chapter in hand). An older copy of the game that writes the save drops `at`, `tm` and `ct`.
- **Scenes are short and can be skipped** (owner's wish, December 2026: less story, and one key to skip it). One press of jump (Space)
  in a scene stops the world and puts one slide up: a title and two lines from `recaps.js`, by the id in `K.scene(true, 'c1a')`.
  Space again, or a few seconds, and the rest of the scene runs behind a dark screen (`rush` in `main.js`: up to 40 steps a frame,
  no sounds, fades at once, questions take their usual answer). So a scene must reach its end by steps and `L.draw` alone. A new
  scene needs an id, a recap and its Spanish. Watching every scene takes about 10 minutes of a playthrough (it was 12); lines that
  were cut from the scenes are still in `lines.js` with their voices. Skipping doesn't work in the first 0.6 s (a jump under way),
  while a scene asks a question, or where `G.noSkip` is set.
- **Jumping backwards** (`leapBack` in `hero.js`, numbers in `TW.TUNING.hero.back`) is its own move: 0.6 m up and 4 m back with the hammer,
  0.8 m and 5 m without, facing what is in front the whole way. The keys bend it in the air: forwards holds it back. Its two clips
  (`hopB`, `leapB`) are only in this game: `tools/anims/add.py` puts them after Agent 00X's 80. Already running that way, Space is the usual jump.
- **Nothing jumps between two frames** (December 2026): the hammer poses fade in and out (`throwOut`, `caught`, `slamDown` and the
  whole-body/upper-body split in `hero.js`), the hand's reach for the hammer ramps, and the shared parts of `chars.js` are the same as
  Agent 00X's (see `blacktie.md`). The slam starts coming down 2 m above the ground so the hammer lands with his feet: he goes down on
  one knee and its head is on the ground (`slamDown` in `poses.js`; it used to stop 30 cm above it).
- **Rules worth keeping:** the hammer coming home bends through whoever is nearest its road, because chapter 1 tells
  players to use it that way; the joke in chapter 3 is Magni's appetite and temper, never the dress; every new start
  clears the fade (`TW.noFade`), or a fall leaves the screen black, so run `tests/falls.js` after touching fades or
  save points; nothing in the story waits for a lesson to be done (`K.learn` lets go when its tip does); each fall
  at the same save point makes the next try a little easier; roofs are pictures, so the camera is told about them by
  the map (`extra.roofs`); after changing a line in `lines.js`, run `tools/audio/voices.py` and change its Spanish;
  Ctrl is never a control.
- **A strike is bright where it lands, not all over.** `sky()` in `hammer.js` keeps the whole-screen flash small, and smaller still
  indoors (`atmos.inside`), because a strike used to white out the fight for a quarter of a second. At its peak the picture
  averages about 50% bright in the hall and 60% outside; keep it there or lower.
- **Thrym's tablecloth is lifted 1.2 cm when chapter 3 loads** (`cloth()` in `ch3.js`): it was cut level with the planks and flickered.
  `tools/world/mound.py` has the fix too, and `cloth()` does nothing once the level is made again. `shade()` keeps the bride's
  near-white dress from burning out by candlelight, only while seated.
- **Camera beside giants** (January 2027; `cam.js`): next to anyone with `.bulk` the view over the shoulder tucks in and
  lifts (`tuck`, `room`, `giant`), so it never sits inside a giant or on top of one's head.
- **Cloth and cuts** (January 2027; `veil.js`, `scene.js`): `K.shot` calls `TW.Veil.cut()` on a hard cut, which carries
  every headcloth and cape to where its wearer now stands. Without it the cloth flew up for a second after each cut. A new
  way of moving someone at once has to do the same. Shots of a face aim with `K.head` and `K.near`, never at a fixed height.
- **The braid goes with the head** when he leaps back (`braid.js`), with the hammer in hand or not.
- **Its pictures are real play:** `preview.jpg` and the phone page's thumbnail are one frame of chapter 5's fight with
  the Serpent at high quality. Make new ones the same way, never as a drawing.
- **The title links to `CREDITS.md`.** Keep the link: 100STYLE (CC BY 4.0) has to be credited where players can see it.
- **Nothing is for sale in it.** The shop script is on the page because every game with a card needs it; payments are off.
- **Testing what he aims at:** move the mouse, wait a moment, then `TW.Cam.snap`. A mouse move still on its way turns the
  view after the snap, and how far depended on where the menu's button was.
