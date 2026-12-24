# adrefresh.js

`adrefresh.js` · [All notes](../../README.md)

`adrefresh.js` (site root, so the public games can load it without linking to the Back Room): loads a fresh ad in
the ads that are showing (menu banners, side rails) when someone clicks or taps a button on the screen. Keyboard
presses don't count (their clicks have `detail` 0), nor do the in-game touch controls (anything in `#touch`,
`.tb`/`.tbtn`, Slither Snake's `#boostBtn`, Hail Mary's `#tA`/`#tB`, or anything marked `data-no-ad-refresh`), and
it refreshes at most once every 30 seconds, only on screen and only ads that were filled. AdSense doesn't allow
timed refresh, only refresh on what the person does, and these limits keep it that way. Every game page with ads
loads it with `<script src="/adrefresh.js" defer></script>` in its `<head>`; with no ad slots set up it does
nothing.
