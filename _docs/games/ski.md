# Powder Flip

`e63334287a3deaa3/ski/` · [All notes](../../README.md)

Powder Flip (Back Room, Sports; open to everyone since January 2027, typed address `/powder-flip`), a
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

  **The same presses must always give the same run**, in every browser, because the daily ranking rides each run
  again. So `core.js` does its own sine, cosine, square root and so on (the `Math` at its top), and uses no clock and
  no random numbers but its own. `tests/runs.json` holds three written-down runs and `core.test.js` rides them again:
  if that check fails, the rules changed, so add one to `VER` in `core.js` and run `node
  e63334287a3deaa3/ski/tests/core.test.js write`. A new `VER` hides the runs already on that day's ranking.
- **Looks** (`js/look.js`, `js/world.js`, `js/skier.js`). The style brief is the comment at the top of `index.html`;
  the light of each place is `LIGHT` in `look.js`. The materials do their own light, fog and tone, so Low looks
  right with no post-processing; High adds bloom and softer edges. The mountain is built in 48 m pieces, a few
  milliseconds a frame, and pieces behind you are thrown away.
- **Goals and unlocks** (`js/goals.js`): 39 goals, three open at a time; every three done unlock a skier, an outfit
  or skis. Add goals only at the end and never change an id. Nothing is sold in it.
- **Daily mountain** (`js/board.js`): the seed is the date, and the ranking is `rooms/sj-d<YYYYMMDD>/players/<uid>`,
  where each player writes only their own node: the shared rules' `n c x z h ts` plus `s` score, `m` metres, `k`
  best trick, `p` its points, `e` the rules' version (`VER`). `sj` has no invite links. Automated browsers and
  localhost never write to it.
- **Scores are checked before they show.** A daily run writes down what was pressed (`PF.Tape`), and it goes to
  `rooms/sj-r<YYYYMMDD>/players/<uid>` as `t`, in the same write as the score. Whoever opens the ranking rides the
  top runs again in a worker (`js/check.js`, `PF.Replay`), and a line shows only if it comes to exactly the score and
  metres written down with it, and no less than the line says. A run that couldn't be fetched keeps its place without a
  line, and the daily screen says places may change. The looking ends after 30 runs that don't hold up, 4 that couldn't
  be fetched or two minutes, and no replay longer than `PF.TAPE_MAX` is ridden. Each player starts up to 3 m to the side
  of the others (`PF.spot`, from the day and their id), so someone else's run doesn't work as your own. A daily run
  therefore needs the player's id before it starts: `begin` waits up to 4 s for it (1.5 s with R or Ride again), and a
  run begun without one counts only in this browser, which the end screen says. `put` reads the stored score before every
  write, so a second tab never lowers it. A player's replays from more than two days ago are taken away when they next
  send a score. What a check can't tell is whether a person or a program pressed the keys.
- **Saved in this browser:** `powderflip:v1` (bests, runs, goals done, what you wear, lessons seen, settings, daily
  bests). The bests are written when a run ends and when it is left (`leave`: Menu, Start again, R, the page closed or
  put away), and a new daily best goes to the ranking at the same moments (and again at the end of the run if the first send got no
  answer: `rank`); a run counts only when it ends. Both go on
  from the save as it is stored at that moment (`newest`), so what another tab saved stays. `window.SKI_PREVIEW` at the top of `index.html` is off since the game opened. Turned on, it sends anyone
  without the `ski:preview` flag back to the Back Room, and gives Settings an **Unlock everything** switch
  (`powderflip:test`) that plays on a copy of the save, so bests, goals, stats and the daily ranking aren't touched.
  Escape pauses and carries on in a run, and goes back from the menu screens. With Graphics on Auto, a slow machine steps itself down
  on the title screen, or to Low behind a short fade in the middle of a run (`slow` in the save, `pace()` and
  `toLow()` in `js/game.js`; Low's cheaper shader lines are under `#ifdef LOW`). Nothing can end a run in the first
  160 m except landing a flip badly (`PF.FREE`). Stats: `score`, `dist`, `trick`, `flips`; `goals` is also kept in
  the stats, for miles.
- Automated browsers get `window.__pf`, and `?gfx=0|1|2`, `seed`, `kit` and `all` work only there.
