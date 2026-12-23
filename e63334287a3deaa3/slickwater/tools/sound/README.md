# Sound tools

- `get.py <folder>` fetches the recordings (3 GB, outside the repo). `build.py <folder> [pack ...]` cuts them into `assets/sound/*.mp3` and `index.json`; name packs to build only those, and run up to four side by side. `credits.py` (run in `slickwater/`) writes `credits/sound.md` from what was really used.
- `cut.py` is the workshop: finding separate hits, levelling by loudness, seamless loops, the echo of a street, a park, a room.
- To add a sound: one line in `build.py`, build that pack, `A.play('its.name', { pos, gain })` in the game, a line in `tests/sound.html`, then `node tests/sound-check.js "its name"`.
- Packs are MP3 because every browser reads it. A click at 0.05 s in each file lets the page find how much silence that browser's decoder adds in front.
- Commit a pack only when it is finished: each version stays in the repo for ever.
