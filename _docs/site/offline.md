# offline.js

`offline.js` · [All notes](../../README.md)

`offline.js`, `sw.js`, `offline.html`: offline mode (version 2). `offline.js` (a deferred `<script>` on the home,
`projects/`, `productivity/`, `engineering/` and `explore/` pages, the Back Room page, the phone page, and since 25 Dec 2026
Docket, Prompted, Canvas Wrapped, Harvest Steps, Daedalus and Jarvis) registers `sw.js` once the page has finished loading, one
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

**On the study tools** the script tag has `data-note="Offline · …"`, that tool's own words for the note, and the note fades
after 6 seconds, because it sits where Docket and Prompted show their own messages (Undo). Before these pages had the
script, someone who only ever opened Docket got the browser's error page with no signal. Docket and Prompted keep
everything in the browser, so adding tasks and essays offline works and stays. Firsthand doesn't have it yet, as it is still
an admin-only preview: add it when that page opens to everyone.
