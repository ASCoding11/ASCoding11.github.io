# offline.js

`offline.js` · [All notes](../../README.md)

`offline.js`, `sw.js`, `offline.html`: offline mode (version 2). `offline.js` (a deferred `<script>` on the home,
`projects/`, `productivity/`, `engineering/` and `explore/` pages, the Back Room page, the phone page, and since 25 Dec 2026
Docket, Prompted, Canvas Wrapped, Harvest Steps, Daedalus and Jarvis; since 30 Dec 2026 also every game, see "On a game") registers `sw.js` once the page has finished loading, one
service worker for the whole site and the installed app. Every page, game and file of the site that a browser opens
is kept in its Cache Storage (`site-v2`), so it opens again on that device with no internet; ahead of time it only
saves the app shell (`CORE` in `sw.js`: home page, `404.html` (which opens a game's own address), `offline.html`, manifest, icons, `site.css`, `theme.js`,
`install.js`). The site's own files are fetched network-first, and the saved copy is
used only when the network fails, so online players always get the newest version and nothing needs bumping when a
game changes. Scripts, styles and JSON are asked for with `cache: 'no-cache'` (`CHECK` in `sw.js`), because
ascoding11.com tells browsers to keep them for 4 hours: without the check a returning player could get a new page with
an old script, and the game might not start. An unchanged file only costs a short 304 answer (about 0.1 to 0.3 seconds
a visit on a connection with an 80 ms round trip). Pages, pictures and sounds follow the browser's normal cache. Answers go to the page as soon as they start arriving; the copy is saved in the background
(`event.waitUntil`) and skipped when its ETag / Last-Modified / size matches the saved one, so big games don't load
slower or get rewritten every visit. Versioned libraries (cdnjs, jsDelivr, Firebase's SDK on gstatic) and Google
Fonts files are served from the cache first. Never touched, always straight to the network: the game relay (Colyseus
Cloud; WebSockets never pass through a service worker, and its https matchmaking isn't on the CDN list), `/api/`
(Marketplace, wallet, checkout), Firebase/Firestore, Google sign-in, analytics and ads. On every visit `offline.js`
sends the worker the files that page already loaded (it skips ones it has, one at a time), so the first page works
offline right away. While the device is offline, it shows a small "Offline" note at the bottom (top-level pages
only) and fades the Back Room's game cards (`a.btn.primary` Play links) and the phone page's tiles
(`.tile[data-path]`) for games not saved on that device, with a "Not saved offline" tag; tapping one says to play it
once with internet instead of opening it. A page that isn't saved shows `offline.html` (or a built-in note), never
the browser's own error. A game's practice/bot modes then work as normal; its online modes just can't connect until
the internet is back. Bump `VERSION` in `sw.js` only to wipe every device's saved files.

**How much it keeps:** up to 300 MB on a device (`LIMIT`). When a page with `offline.js` finds more than that in use, whole
folders are dropped (a game, an Explore place, a section), the longest unopened first, until it's down to 220 MB (`TARGET`).
It does this at most once a day, and never while the device is offline. Anything opened in the last day stays, and so do the shared files that sit outside a folder. When each folder was last used is
in a small cache of its own (`offline-used`), written at most once an hour for each folder. A folder a game only borrows from
(`sem-data/`) counts as opened whenever a game loads something from it. The site's own files are saved without what follows
the `?`, so a script asked for as `?v=12` and later `?v=13` is one copy, not two. `_tests/offline-storage.test.js` checks all
of this with a pretend browser.

**On a game** the tag is `<script src="/offline.js" data-game async></script>`, straight after the page's `<meta charset>`. It turns
the worker on for players who go straight to a game and never open the home page, shows no "Offline" note over the game, and
makes sure a new page never runs with an old script (before, a game could fail to start for up to 4 hours after an update):

- With the worker in charge, `sw.js` asks the server about every script, style and JSON file, whoever loads it: tags, lists
  written by a script, modules inside modules, `import()`, workers, files shared between games.
- Without it (the first visit after this went in, and private windows or in-app browsers that have no workers), `freshen()` in
  `offline.js` looks at which of those files the browser took from its own store. It compares each one with the server's (ETag
  first, then the text), which also puts the new one in the store, and if one was old it opens the page again. A first visit
  asks for nothing extra. It never opens a page again for somebody who has already pressed something (a gamepad, and
  the party pressing Join for them, count), unless a script of the page failed in its first 10 seconds. Later than 30 seconds after loading it does so only if
  a script failed while starting and nobody has pressed anything (a slow connection). Never more than twice a minute.
  Just before it does, it switches the page's buttons off, so `autoJoin` in `party.js` presses Join on the new page and not on the one
  that is about to go. `autoJoin` waits until that new page has loaded: its button is there before the game listens to it.

Known gaps in `freshen()`: a promise that fails (`import()`) doesn't count as a failed script, on purpose, because browsers also
reject promises for harmless things. And WWII: Frontline's change of map comes back to its room by itself, once: if that very
load finds an old script, the player has to press Join again (the code is still in the address).

So don't put version numbers (`?v=12`) on a game's files; the few there are do no harm. `node .claude/scripts/offline_tag.mjs` puts the
line on every game that lacks it (or only the ones named after it), and `_tests/old-scripts.test.js` fails when a game is
missing it. A branch made before this, or a new game without the line, breaks nothing when it is merged: only that game
stays as it was before, until the command is run. Still without it: Stormrig, Threeline and Say Squish, which were being changed elsewhere
(`node .claude/scripts/offline_tag.mjs stormrig threeline say-squish`, then take them out of `STILL_TO_DO` in the test).
Not covered: pictures, sounds and `.wasm` files.

**On the study tools** the script tag has `data-note="Offline · …"`, that tool's own words for the note, and the note fades
after 6 seconds, because it sits where Docket and Prompted show their own messages (Undo). Before these pages had the
script, someone who only ever opened Docket got the browser's error page with no signal. Docket and Prompted keep
everything in the browser, so adding tasks and essays offline works and stays. Firsthand doesn't have it yet, as it is still
an admin-only preview: add it when that page opens to everyone.
