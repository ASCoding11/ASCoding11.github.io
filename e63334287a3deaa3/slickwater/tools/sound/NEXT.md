# Sound: what comes next

Written 23 December 2026, when the map took over. Sound stands as a first full version (see `tests/sound-listen.md` for what is doubtful). The order below is the order to work in.
Room left: 30.7 MB of 35 is used. The 18 radio songs are 13 MB of that; the first thing to shrink if space is short.

## 1. A sound of its own for each neighbourhood (`MANHATTAN.md`)

Today `js/citysound.js` mixes the same beds everywhere, by how many people and cars a place has (`NYC`, 14 circles). Next: let a place name beds and events of its own.

| Place | Wanted | Have |
|---|---|---|
| Times Square | a roar of voices, the screens' own sound | `crowd`, `avenue`; no screens |
| Seaport | ropes, gulls, wooden decks, ferry horn | `river` |
| Chinatown | markets, crates, shutters, Cantonese voices only if a free recording is found, never imitated | `crowd` |
| Hudson side | wind, halyards against masts | `wind`, `river` |
| Churches | a bell on the hour, only where a church with a bell stands | nothing |
| Subway gratings | the train only where a line really runs | `subway`; heard within 70 m of a station's stairs, not yet along the line under the gratings |
| World Trade Center memorial | stays quiet | done: the city steps back there |

Nothing for Brooklyn or Queens beyond a far hum over the water: take their circles out of `NYC` and check that no event plays across the river. The circles are centred by eye; check them against the map.

## 2. Sounds other parts have asked for

- Missing: train over a bridge, manhole clank under a car, crosswalk beep, roll-down shutter, phone buzz and message, lock pick, glass case, alarm bell of an old building, lift ding, ferry horn.
- There already, ask for them by name with `RP.Audio.play`: `door.shop`, `lock`, `lift` (the machine, not the ding), `glass.big`, `caralarm`, `coins`. Cash is `RP.Audio.ui('cash')`. City Patrol chatter is `RP.Audio.say('radio.up1')` and its neighbours.
- The scanner in mission 1: `js/talk.js` already narrows a line marked `via: 'radio'`, but adds no crackle or squelch. The treatment exists in Python (`walkie()` in `street.py`); it is needed in the page as a call that `talk.js` can ask for by name.
- Rooms: `RP.emit('room', id, in)` and `RP.emit('door', room, part, open)` are not listened to. Give the garage and each other room its echo (`RP.Audio.roomIs`), its own bed (`RP.CitySound.room`), and its doors a sound.

## 3. The weakest things we have

1. **The rock station.** Needs recordings of a real electric guitar with a free licence. FreePats has CC0 ones, but the files are on GitHub, outside what the session could reach; its request for access was refused. An owner would have to allow that. Two attempts to model a guitar in code were no better.
2. **Hip-hop** is heard as electronic music by a genre tagger; nobody raps on it.
3. **Shouted lines** come from a voice that can't shout.
4. **Subtitles with a place in them** ("Intruder! By the {p}!") are still a murmur.
5. **Not tried:** a real phone, Safari, a street packed with traffic and police at once.

## 4. Before calling it finished

Someone listens, with `tests/sound-listen.md` beside them. Then the mix again: `node tests/play.js tests/mix.js`.
