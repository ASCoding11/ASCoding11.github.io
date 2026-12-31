# Sound tools

- `get.py <folder>` fetches the recordings (3 GB, outside the repo). `build.py <folder> [pack ...]` cuts them into `assets/sound/*.mp3` and `index.json`; name packs to build only those, and run up to four side by side. `credits.py` (run in `slickwater/`) writes `credits/sound.md` from what was really used.
- `cut.py` is the workshop: finding separate hits, levelling by loudness, seamless loops, the echo of a street, a park, a room.
- To add a sound: one line in `build.py`, build that pack, `A.play('its.name', { pos, gain })` in the game, a line in `tests/sound.html`, then `node tests/sound-check.js "its name"`.
- Packs are MP3 because every browser reads it. A click at 0.05 s in each file lets the page find how much silence that browser's decoder adds in front.
- Commit a pack only when it is finished: each version stays in the repo for ever.

## Music and the radio

- `iowa.py <folder>` fetches the instruments (set `INST` to that folder), `speak.py` is the computer voice (Kokoro; set `KOKORO` to its folder).
- `band.py` is the band: sampled instruments, synthesizers, drums, a guitar amplifier, the mixing desk. `songs.py` is the sheet music: three pieces for each station, the eight players of the score, the stings.
- `words.py` is everything anybody says. Line names say when: `id*` between pieces, `hot*` after a chase, `night*`, `rain*`, the rest any time.
- `radio.py assets/sound songs [name ...]`, `talk [station ...]` or `score` makes the files. Runs for different names can go side by side.
- `cut.py average(x)` is loudness as broadcasters measure it (checked against ffmpeg); `loud(x)` is the loudest tenth of a second, for shots and steps. Songs are at about -16.5, speech -19 in one ear.
- A new station: songs in `songs.py`, words in `words.py`, one entry in `STATIONS` in `js/radio.js`. Check with `node tests/play.js tests/radio.js`.
- `street.py assets/sound` makes the `voices` pack: guards, the City Patrol, passers-by, drivers, the patrol's radio. In the game: `RP.Audio.say('police.stop', { pos, who, sub: 'Officer' })`. Spanish subtitles: `js/es/sound.js`.
