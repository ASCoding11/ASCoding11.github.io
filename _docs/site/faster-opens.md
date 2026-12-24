# Faster opens

[All notes](../../README.md)

**Faster opens** (`prefetch.js`, the card pictures, `.github/scripts/previews.py`; December 2026): what keeps pages
and games quick to open, so later changes keep it. **Card pictures:** every Back Room game's `preview.jpg` (1920 × 1200)
has two smaller WebP copies beside it, `preview-640.webp` and `preview-1280.webp` (quality 88: the same picture at
card size). The Back Room page's cards list all three in `srcset` with
`sizes="auto, (max-width:700px) 100vw, 680px"`, so the browser fetches the smallest one that is still sharp for the
card as it is drawn (most cards take the 640 one: about a tenth of the bytes of the full shot); `src` stays
`preview.jpg`, and a small script in the Back Room page's `<head>` (and the home page's, for its copy of the Back
Room) drops the `srcset` of a card in `.br-games` whose copy fails to load, so it shows `preview.jpg` instead of a
broken picture. What's new covers (`news.js`, `photo()`) take `preview-1280.webp` on screens up to 1.75x and
`preview.jpg` on sharper ones (a cover crops the shot to its height, about 720 CSS pixels across), and fall back to
`preview.jpg`, then the phone thumbnail, as before. The Games, Productivity and Engineering pages show the projects'
`preview-1920.webp` (the same size as their `preview.jpg`, about half the bytes; the home page already used these
copies).

**When a game's `preview.jpg` changes, or a new game gets one, run
`python3 .github/scripts/previews.py e63334287a3deaa3/<game>`** and commit the two `.webp` files with it, or the
card keeps showing the old picture (with no folder it makes any copies that are missing; it needs Pillow).

**Hover prefetch:** `prefetch.js` (site root; one `<script defer>` on the home page, the Back Room page and the
Games page `projects/`) fetches another page of this site when the pointer rests on a link to it for 90 ms, or a
finger or the keyboard lands on one: only links to addresses ending in `/` (game folders and pages), never `/api/`,
each once, at most 12 a page, not with Data Saver or on 2G. It adds a `<link rel="prefetch">` (low priority; nothing
runs), so by the time Play is clicked the game's page has downloaded and opening it only checks it hasn't changed;
this also works for the home page's full-screen game layer.

**Admin page:** after the codes are entered it starts connecting to Firebase while the password unlocks the key
(`boot()` is started next to `unwrap()`), and the Stats and Players tabs read the leaderboard nodes and the signed
resets at the same time. Already in place before this: lazy card pictures, `defer` on the pages' scripts,
`autores.js` in the 3D games, the offline service worker (`sw.js`) keeping the CDN libraries, and the home page's
own WebP previews.
