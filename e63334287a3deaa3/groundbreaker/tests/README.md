# Tests

Serve the repo (`python3 -m http.server 8000` from its root), then, from the game's folder:

- `node tests/play.js "<query>" <picture prefix> <width> <height> <steps.js>`: opens the real page without a clock of its own and moves it a step at a time. The query takes `ch=1..5`, `cp=` (save point), `q=low|medium|high`, `touch`, `ch=yard` (a test ground), `nofoe`.
- `tests/whole.js` as the steps: a bot plays a chapter from its first second to its end card. It has the same moves as a player but not the same hands, so it shows that a chapter *can* be finished, not that it is fair or fun.
- `tests/cost.js` as the steps: draw calls, triangles and script time a step.
- `node tests/es.js`: every string has its Spanish. Run it after changing any words.
- `python3 tests/sheet.py <prefix> <columns> <width> <names>`: puts pictures side by side.
- Nobody has measured the real frame rate or heard the sound on loudspeakers from here: that needs a real computer.
