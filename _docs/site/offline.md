# offline.js

`offline.js` · [All notes](../../README.md)

`offline.js`, `sw.js`, `offline.html`: offline mode (version 2). `offline.js` (a deferred `<script>` on the home,
`projects/`, `productivity/` and `engineering/` pages, the Back Room page and the phone page) registers `sw.js`, one
service worker for the whole site and the installed app. Every page, game and file of the site that a browser opens
is kept in its Cache Storage (`site-v2`), so it opens again on that device with no internet; ahead of time it only
saves the app shell (`CORE` in `sw.js`: home page, `404.html` (which opens a game's own address), `offline.html`, manifest, icons, `site.css`, `theme.js`,
`install.js`). The site's own files are fetched network-first, exactly as without the worker, and the saved copy is
used only when the network fails, so online players always get the newest version and nothing needs bumping when a
game changes. Answers go to the page as soon as they start arriving; the copy is saved in the background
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
