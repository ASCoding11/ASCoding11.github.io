# replay.js

`e63334287a3deaa3/replay.js` · [All notes](../../README.md)

**replay clips** (Slipstream, Boostball and Battle Royale so far). While a match or race is on, it records the
game's canvas in the browser (`canvas.captureStream(30)` into a MediaRecorder, restarted every 6 s so each piece is
a complete file; only the last 4 pieces are kept). When it ends, the newest pieces adding up to at least 15 s are
played back into a 2D canvas (at most 1280 px wide) with a small "ascoding11.com/<game>" watermark and a 2.5 s end
card, "Play this game now ▶ ascoding11.com/<game>", and recorded once more into one file (MP4/H.264 where the
browser can, else WebM; video only). A panel (bottom-right on computers) shows progress,
then a looping preview with **Share replay** (share sheet with the video), **Save video** and **Copy game link**,
and a **Turn off replays** link (localStorage `replay:on` = `'0'`). Closing the panel stops the preview and releases
the clip (its object URL is revoked 10 s later), so clips don't pile up in memory over a long session. Nothing is
uploaded.

**On phones** (under 760 px wide or 520 px tall) the results fill the screen and the panel used to land on Play
again, so there the panel stays closed behind a 34 px note at the top middle: "Replay 40%", then a green "Replay
ready ▸" for 30 s. A tap opens the panel in the middle, never taller than the screen. When the next match starts the
note goes away; a clip still being made is kept in My replays as usual.

**My replays:** once the clip is made (after the match, when the browser is next idle, never during play) replay.js
also keeps it on the player's own device in IndexedDB, database `backroom-replays` (store `meta`:
`{id, game, at, dur, size, type, thumb}` with a small JPEG thumbnail; store `clips`: `{blob}` under the same id, or
`{buf, type}` on old Safari that can't store a Blob). It keeps the newest `MAX_CLIPS` (10) clips and at most
`MAX_BYTES` (100 MB) in all, dropping the oldest first; a full disk drops two more and tries once again; private
browsing, a full disk or no IndexedDB just means nothing is kept (the panel works as before), and the list says so
instead of staying blank, also when the browser blocks site data and even reading `window.indexedDB` throws. When it has been kept,
the panel says "Saved to My replays on this device" with a **My replays →** button that opens the list over the game
(`BackRoomReplay.showList()`), so players stay in the game page and in the home and phone pages' full-screen layers.
The list (`BackRoomReplay.mountList(el)`) shows each clip newest first, by game and date, with Play (a `<video>`
with controls, `playsinline`, muted, from an object URL that's released when another clip plays or the list closes),
Save video, Share (share sheet with the file, else a download) and Delete, plus Delete all (tap twice); with no
clips it says which games make replays and when.

**Turn off replays** stops new clips being made or kept; clips already kept stay until deleted, and the list has a
Turn replays on button. The same list is the page `e63334287a3deaa3/replays/` (indexed, in the sitemap), linked
from the Back Room page's header (so the home page's copy has it too and opens it in the game layer) and from a **🎬
My replays** button in the phone page's header (opens it in the game frame without changing Keep playing). Clips are
recorded in each game's page and listed on the replays page; all are on the same site, so they share IndexedDB,
frames included.

**Hooks in each game:** `<script src="/e63334287a3deaa3/replay.js" data-game="<folder>" defer>` next to elo.js, then
`BackRoomReplay.start(canvas)` when play begins (Slipstream `beginRaceView`, Boostball `showHud` while playing,
Battle Royale `showHud`; calling it again does nothing), `BackRoomReplay.end()` at the results (Slipstream
`showResults`, Boostball `endMatch`, Battle Royale `showEnd`, so a knock-out gets its clip at once) and
`BackRoomReplay.stop()` in `toMenu`. Practice matches get clips too. To add a game: the tag, the three calls, and
its name and typed address in `NAMES`.

**Frame rate first:** a light monitor counts frames while recording; under 45 fps it pauses recording for 4 s, and
if the game then runs 8 fps or more faster, clips stay off for that visit (what was recorded is still offered).
Otherwise that rate becomes the machine's baseline and it's only tested again if the rate drops 8 fps below it.
Measured in a container (software graphics, so frame times mean nothing): draw calls, triangles and memory are
unchanged; the recorder's restarts add a little script time every 6 s. Not yet measured on a real school laptop or
phone.
