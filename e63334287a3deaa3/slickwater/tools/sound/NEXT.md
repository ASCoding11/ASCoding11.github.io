# Sound: what comes next

Written 23 December 2026, when the map took over. Sound stands as a first full version (see `tests/sound-listen.md` for what is doubtful). The order below is the order to work in.
Room left: next to none, 34.95 MB of 35 is used. Something has to shrink before anything is added. The 18 radio songs are 10 MB of that (72 kbit/s at 32 kHz). To make them again, run `radio.py assets/sound songs`: never from old WAV files.

## 1. Places: done, and what is missing

`js/placesound.js` and `assets/sound/places.json` (made by `tools/sound/places.py`): fountains and falls, 17 church towers that strike the hour, boats tied up, the ferry, gulls, chess, courts, playgrounds, a drummer, carriage horses, steam, manhole covers, kneeling buses, cabs, shutters, crossings, trains on the Manhattan and Williamsburg Bridges, the subway under the 2,900 real gratings. Rooms named central, library, station, garage, church or vault get their echo and background by themselves (`KNOWN` in `js/citysound.js`).

- **Drawn or not:** the trains on the two bridges are the ones `js/transit.js` draws, each heard where it is. The drummer, courts, playgrounds and chess tables are heard from some way off only, until somebody who draws people there sets `RP.PlaceSound.seen.buckets = true` (kids, ball, chess); `js/idlers.js` does it for chess.
- A new place: add it to `places.py`. A new fountain: the same. Church positions come from `tools/landmarks/known.json`.
- Not there: Times Square's screens have no sound.
- **Buses never stop at a stop**: traffic has none. They kneel when they stand in the lane by the kerb at a light, as at a stop before the crossing. A real stop would be better.

## 1b. Districts, passers-by and loading: done

- **Each district's own air** is in `js/citysound.js`: `AIR` says whose streets they are, `scene` what the hour and the weekday do with that (market, kitchen, lunch, shoes, drive, cables, people out late). Doors with music: `js/placesound.js`. `tests/airs.js` goes through 14 spots and fails when two sound alike.
- **Passers-by**: `js/passers.js`, words in `tools/sound/passers.py`, ten a district and ten for everywhere. More lines are the cheapest gain there is: whoever stands still for ten minutes has heard them all. `RP.Passers.on = false` silences them.
- **Loading** (`js/audio.js`, "packs"): one queue, one file at a time, nothing before the title. A clip that is asked for and missing fetches its pack. `tests/sound-load.js` measures it.

- **What tells one neighborhood from the next**: `SIGN` in `js/citysound.js` (backgrounds by the hour, small sounds, more or fewer people and cars). `tests/soundmap.js` compares all 31 below 59th at noon and at 11 pm; it compares what is played and how often, which is not the same as what an ear notices.

## 1c. Memory

- Packs stay packed: `js/unpack.js` cuts a piece out of an mp3, `js/audio.js` ("packs") unpacks a clip when it is first played and lets the one unheard for longest go at `CAP` (36 MB on Low and phones, 48, 56). Over 7 s long (`LONG`): heard in pieces of four seconds, `A.stream`.
- `A.track(name, into, { at, from, loop, exact })` for anything that used to take `A.clips[name][0].b` itself: that buffer may not be there. `A.warm(/^own\\./)` unpacks ahead. `A.whole` is the old way: tests on an OfflineAudioContext, and browsers whose decoder can't be tuned.
- New files need frames of a steady length (constant bit rate), as `cut.py` makes them.
- Pieces reach 3.3 seconds ahead at the least. If the page freezes for longer, the backgrounds and the score go silent until it moves again, then go on from where they would have been. (Whole buffers played on through that.) On the test machine, which draws without a graphics card, jumps across town freeze the page for 2 to 5 seconds, once 12, with or without sound.
- What is let go is only free once the browser cleans up: for a while the page can hold more than `CAP` (70 to 98 MB was seen just after a clean-up, 28 to 41 a second or two later).
- `tests/sound-pieces.js`: the pieces against the recording. `tests/sound-memory.js`: megabytes, late sounds, gaps.

## 1d. Trees

- `js/citysound.js` counts the real trees round the listener (`t.props[0]`, `F.trees`, 1 is a street lined on both sides). Birds and leaves follow it, so new trees are heard by themselves. Leaves are noise made in code, moved by `RP.Weather.wind`; no recording. `tests/leaves.js`.

## 1e. Close by, in a room, on a corner

- `js/nearsound.js`: what belongs to one thing within a few steps (car doors through `RP.Board`, riders, dogs, gasps) and the one thing in a room that never stops (`own` in `KNOWN`: the clock of Grand Central, the book train, dryers, a clock on the mantel).
- **Owner's rule since 24 December 2026: no recordings from outside any more.** What is new is made in code (`js/signature.js`, Web Audio). The recordings we have stay.
- `js/roomsound.js`: what happens in a room and is heard once (applause and curtain at the Monarch, the whisper in Grand Central, feet of those who walk there). A room with guests who should clap: `RP.emit('applause', { pos, people, room })`. The pieces are in `PIECE` too, played with `RP.Signature.once`. `tests/rooms-heard.js`.
- A room of the ground floor that is kept far above the roofs (`lift`) is heard as one on the ground, unless its id is in `UPSTAIRS` (`js/citysound.js`). A real upper floor has to be added there.
- **A new room** needs a line in `KNOWN` (`js/citysound.js`) by its id: echo, beds, small sounds. `tests/rooms-sound.js` goes through every room and says which has none. `A.indoor` is true whenever `RP.Rooms.here` is: until December 24 it wasn't, and every room sounded like the open street.
- `js/signature.js`: what tells one place from the next, played in code (guitar, erhu, cleaver, sewing machines, piano, steel plates, crickets, ferry, dancers, fans, grating, cicadas, waves on piles, the Garden on a game night, a bridge deck from below, the courts at West 4th, steam pipes in old houses). A new one is a piece in `PIECE`, a line in `HOW` and a line in `S.look`. `tests/signature.js`: in tune, no click, right place and hour.
- `tests/ear.js` records fifteen places as they come out of the speakers while the game runs; `tools/sound/ear.py` compares two takes: how far one place is from another, against how far it is from itself. Below 1.5: can't be told apart. It says nothing about whether anybody likes it.
- Horns: `patient()` in `js/audio.js`. The traffic asks for a honk every few seconds for as long as a car is stuck; from one spot it is now heard after 4, 8, 16, 32 seconds.

## 2. By name, for other parts

- `RP.Audio.play`: `page drip chair turnstile swipe.bad chime lift.ding lift.doors pick pick.open case.break phone.buzz phone.msg shutter squelch crackle kneel rolldown manhole`, and from before `door.shop lock lift glass.big caralarm coins`. `RP.Audio.ui('message')`, `ui('buzz')`, `ui('cash')`.
- `RP.Audio.alarm(true)` is the old bell on the wall.
- The set opens and closes with a squelch for the patrol's calls.
- Doors: `RP.emit('door', room, part, open)` is heard by itself, by the part's `mat` (wood, metal, glass). A story line with `via: 'radio'` too: the set opens and closes.

## 3. The weakest things we have

1. **The rock station.** Needs recordings of a real electric guitar with a free licence. FreePats has CC0 ones, but the files are on GitHub, outside what the session could reach; its request for access was refused. An owner would have to allow that. Two attempts to model a guitar in code were no better.
2. **Hip-hop** is heard as electronic music by a genre tagger; nobody raps on it.
3. **Shouted lines** come from a voice that can't shout.
4. **Whoever rewrites a line** in `js/ai.js`, `js/peds.js`, `js/police.js` or `js/events.js` leaves it a murmur until `node tests/play.js tools/sound/said.js` and `python3 tools/sound/street.py assets/sound` are run again. `tests/voices.js` fails when that is due.
5. **Not tried:** a real phone, Safari, a street packed with traffic and police at once.

## 4. Before calling it finished

Someone listens, with `tests/sound-listen.md` beside them. Then the mix again: `node tests/play.js tests/mix.js`.
