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
broken picture. What's new covers (`news.js`, `photo()`) take `preview-1280.webp` on phones, upright or sideways, and
on computer screens up to 1.75x, and `preview.jpg` on sharper computer screens (a cover crops the shot to its height,
about 720 CSS pixels across), and fall back to `preview.jpg`, then the phone thumbnail, as before. **Copies of
cards** (the New and Favorites tabs, `copyOf()` in `newest.js` and `favorites.js`) are made by reading the card's
HTML in a `<template>`, never with `cloneNode`: a cloned picture gets its `src` before its `loading="lazy"`, so the
browser fetched the 1280 copy of every card at once, with the tab still closed (about 1.2 MB on each visit). The Projects, Productivity and Engineering pages'
cards list each project's `preview-1280.webp` and `preview-1920.webp` in `srcset` (a phone takes the 1280 one), and
the first picture on those pages and on Explore loads at once (`fetchpriority="high"`, no `loading="lazy"`): it's on
the first screen. If a project moves to the top of its page, move those along with it.

**When a game's `preview.jpg` changes, or a new game gets one, run
`python3 .github/scripts/previews.py e63334287a3deaa3/<game>`** and commit the two `.webp` files with it, or the
card keeps showing the old picture (with no folder it makes any copies that are missing; it needs Pillow).

**Nothing jumps** (the Back Room page and the phone page): scripts add the suggestion box, the theme and language
buttons, Your school and What's new above the games, and on a slow phone they used to arrive over 2 to 6 seconds,
each one pushing the page down. Both pages now hold their room from the first paint, with the `.hold` rules in the
page's own `<style>`: a `.hold-fbk` and a `.hold-news` box in the markup, hidden by `:has()` the moment `#fbk` or
`#news` is in, and sizes for `[data-school]:empty`, `[data-lang-toggle]:empty` and `[data-theme-switch]:empty`. A
picked school folds to one line, so a script in the `<head>` adds `has-sch` to `<html>` when `school:v1` is saved.
The same script takes out, 2.5 s after the page has loaded, any holder whose script never came. **If one of those
panels changes height, change its holder too** (phone upright 390 px wide, 320 and 360, sideways, and on the Back Room
page 1024 and 1366). `seasons.js`, `feedback.js`, `archive.js` and `news.js` come first among the deferred scripts
with `fetchpriority="high"` (so the season's colours are there from the start), and `leaderboard.js` after them.
theme.js and lang.js draw a switch that's in the markup as soon as the page has been read, not at DOMContentLoaded.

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
