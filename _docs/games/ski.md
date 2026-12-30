# Powder Flip

`e63334287a3deaa3/ski/` · [All notes](../../README.md)

Powder Flip (Back Room; **preview, admin page only**: `window.SKI_PREVIEW` at the top of its `index.html` sends
anyone without the `ski:preview` flag, which the admin page's "Powder Flip (preview)" button sets, back to the Back
Room before the game loads; localhost always opens it. Until it opens it has no card, phone row, typed address,
Games page, leaderboard or What's new entry; `ski-launch.patch` holds all of them, with the steps on top), a
single-player freestyle ski game (three.js r187, `../autores.js`, `../modelkit.js` for the skier; everything else,
mountain, sky, sound and music, is made in code). One endless mountain, one life, one score: a fall ends the run.
One stick and one button: carve on snow, spin and flip in the air; hold to tuck, let go to jump, hold in the air to
grab. Keys are rebindable (keybinds.js, id `ski`).

- **Rules** (`js/core.js`, `window.PF`; no drawing, no clock, so it runs in node). A fixed 1/120 s step and a seeded
  generator: the same seed and the same presses are the same run. `d` is metres down the mountain, `x` across, `y`
  up. Modules are laid along a safe line `L`; trees and rocks are never put on it or in a landing strip (`clear`),
  and two skiers who only follow the line ride every stretch first (`work`) and clear whatever a chain of bounces
  carries them into: a tree or rock on the spot, a cabin or a crevasse (`remove`) by riding that stretch again without
  it. On a ramp or a roof the slope is only measured backwards (`grad`): ahead of the last step is the drop behind the
  edge, and reading that threw everybody down it who didn't jump in time. A crevasse pays on landing, however far
  past it that is. A flip or spin never starts from a hop under 0.8 s or from input already held when a bump
  throws you up, so carving over a bump can't cost a run. The seven places come round in order (Sunrise Ridge,
  Powder Bowls, Whisper Pines, Glass Lake, Blue Cave, Lantern Village, Northern Lights).

  **After any change to `core.js` run** `node e63334287a3deaa3/ski/tests/core.test.js 700 6000 safe`: a skier who
  only follows the safe line has to survive every mountain (the last two arguments are the half to run and the first
  seed, so several can run side by side); `… 1 5000 tricks` shows what trick skiers score. Changing the generator
  changes that day's daily mountain for everyone, so ranked scores from before and after aren't comparable that day.
- **Looks** (`js/look.js`, `js/world.js`, `js/skier.js`). The style brief is the comment at the top of `index.html`;
  the light of each place is `LIGHT` in `look.js`. The materials do their own light, fog and tone, so Low looks
  right with no post-processing; High adds bloom and softer edges. The mountain is built in 48 m pieces, a few
  milliseconds a frame, and pieces behind you are thrown away.
- **Goals and unlocks** (`js/goals.js`): 39 goals, three open at a time; every three done unlock a skier, an outfit
  or skis. Add goals only at the end and never change an id. Nothing is sold in it.
- **Daily mountain** (`js/board.js`): the seed is the date, and the ranking is `rooms/sj-d<YYYYMMDD>/players/<uid>`,
  where each player writes only their own node: the shared rules' `n c x z h ts` plus `s` score, `m` metres, `k`
  best trick, `p` its points. `sj` has no invite links. The score is worked out in the player's browser, so a
  cheater could send a false one. Automated browsers and localhost never write to it.
- **Saved in this browser:** `powderflip:v1` (bests, runs, goals done, what you wear, lessons seen, settings, daily
  bests). The bests are written when a run ends and when it is left (`leave`: Menu, Start again, R, the page closed or
  put away), and a new daily best goes to the ranking at the same moments (and again at the end of the run if the first send got no
  answer: `rank`); a run counts only when it ends. Both go on
  from the save as it is stored at that moment (`newest`), so what another tab saved stays. While `SKI_PREVIEW` is on, Settings has **Unlock everything** (`powderflip:test`): every skier, outfit and
  ski, and a start in any part of the mountain, played on a copy of the save so bests, goals, stats and the daily
  ranking aren't touched; it disappears when the game opens. With Graphics on Auto, a slow machine steps itself down
  on the title screen, or to Low behind a short fade in the middle of a run (`slow` in the save, `pace()` and
  `toLow()` in `js/game.js`; Low's cheaper shader lines are under `#ifdef LOW`). Nothing can end a run in the first
  160 m except landing a flip badly (`PF.FREE`). Stats: `score`, `dist`, `trick`, `flips`; `goals` is also kept in
  the stats, for miles.
- Automated browsers get `window.__pf`, and `?gfx=0|1|2`, `seed`, `kit` and `all` work only there.
