# motion-lab

`e63334287a3deaa3/motion-lab/` · [All notes](../../README.md)

`e63334287a3deaa3/motion-lab/` and `e63334287a3deaa3/motionkit/`: **Motion Lab**, the owners' animation playground,
and **MotionKit**, the engine under it, made to be shared by every game with people or creatures in it (three.js
r187 with `../autores.js`; no Firebase, no ads, no account). It is a tool, not a game: `noindex`, no Back Room card,
phone row, sitemap or What's new entry. It opens from the admin page's **Motion Lab tab** (this page in a frame) or
ascoding11.com/motion-lab (its own line in `404.html`, since it has no card for the home page to open). It is never
open to players (owner decision, January 2027): [tools-gate.js](tools-gate.md), its first script, shows anyone but a
captain or a browser that has used the admin page "Not available yet". Keep that line when the folder is copied here again.

- **The page:** Tune (a move, a body, 46 sliders from 0 to 100, single joints, slow motion, bones, ghosts and arcs),
  Play (run, jump and fight dummies with that character; touch controls on phones), Line-up (every drawn body doing
  the same move) and 100 games (what each is worth copying for, with our own slider reading of it). `lab.js` is the
  state and panels, `stage.js` the 3D view, `play.js` Play mode, `sound.js` the synthesized sounds.
- **Recipes:** a move and the sliders that differ from the capture, `jumpHigh legPush=36 armSwing=25`; the recipe
  line also reads plain English. A **character** is a body and a recipe per job, written as text by the Share
  button; `MotionFigure.character(text)` makes it live in a game. `motionkit/starter.html` is a complete small
  example. How to use all of it: `.claude/skills/character-animation/`.
- **Slider and move names are kept for good:** games and shared links hold them. Add new ones, never rename or
  re-scale old ones.
- **Bodies:** the standard one is `dummy`, a grey test dummy with yellow joints; `figure.js` draws it and every other
  drawn body in code. The realistic people in `motionkit/people/` are Microsoft Rocketbox avatars (MIT).
- **Reset** (or Shift R) puts everything back to the start in any mode, and Undo brings it back; saved characters
  stay. In Play, R only puts everyone back in their places.
- **Used by games:** Swaphop and Longspur load `motionkit/`, so open both after changing the engine or its clips.
- **Saved** in localStorage only: `motionlab` (this browser's settings and saved characters).
- **Licences:** the moves come from the 100STYLE dataset (CC BY 4.0), the CMU motion capture database, Quaternius
  (CC0) and Microsoft Rocketbox (MIT). `motionkit/CREDITS.md` has to stay with the files, and the page's Share box
  names the sources.
- **Edited elsewhere:** both folders and the skill are copied here by a script from the repo they are developed in,
  so a change made only here is lost at the next copy. Change it there too.
