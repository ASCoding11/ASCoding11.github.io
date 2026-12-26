# seasons.js

`e63334287a3deaa3/seasons.js` · [All notes](../../README.md)

seasonal looks. Loaded by the Back Room page, the phone page and the Daily Puzzles page (not by games), and by the
home page's `reveal()` only once the Back Room is open there, so the home page itself never gets the seasonal look.
The viewer's own date decides the season: fall from September 22 to November 26 warms the whole page and draws a
harvest scene behind it (below), with leaves and the odd acorn drifting down; winter from November 27 to the end of
February tints it blue (a deep navy on the dark pages, `TINT.winter`, made a little darker in December 2026), makes
the accent blue (`ACCENT.winter`, on every page including the phone page), drops snow (about 85 dots per million
pixels, at most 96 and 22 big flakes on a computer, 44 and 10 on a phone; `counts()`; more than before December
2026), puts `data-season="<season>"` on `<html>` while a look is on (removed when it's off, so `games.css` can swap
the Back Room's maroon and orange for blues), slowly builds a thin snow line along the bottom edge over the first
minute, and draws snowy ground and a snowman behind the page.

**The holidays** are the first part of winter, November 27 (the day after Thanksgiving) to January 6 (`HOLIDAY_TO`,
`holidayFor`): then the winter scene also has lights and hanging gingerbread across the top of the margins, a
Christmas tree with presents and a diya with a little rangoli in the bottom left, and a menorah beside the snowman
in the bottom right (`drawWinterScene`; on phones a small copy of them all goes in the footer, as in fall). That
scene is the whole holiday look. Until December 2026 a second file, `holiday.js`, also opened the pages that list
the games on a pixel-art log cabin with a TV to click through, and gave them a "Retro TV" look (pixel fonts, square
corners, game pictures in big pixels, scan lines, the snow drawn in big pixels) with a switch at the top of the
page; both were taken out, together with `holiday-tip.jpg`, the `html.tv-on` rules in `games.css`, the phone page
and `news.js`, and the hooks this file kept for it (`BackRoomSeasons.pixel` and `.hold`), so nothing covers the page
when it opens and it keeps its own fonts and pictures. Browsers that saw that look may still hold its keys
(localStorage `holiday:tv` and `holiday:tip`, sessionStorage `holiday:seen`); nothing reads them. Nothing of winter
or the holidays shows before November 27 on the viewer's clock, and a tab left open is checked every second, so the
season changes at midnight and the holidays end at midnight after January 6 without a reload (winter itself carries
on). The rest of the year it does nothing (`FALL_FROM`/`FALL_TO` at the top of the file).

**Sunset Week** (`SUNSET_WEEK`, one line at the top of the file, with the year; it ran November 19 to 23, 2026 and
is now `[]`, off, so fall and its Thanksgiving scene run to Thanksgiving and the holidays follow) swaps fall for the
sunset look on those days only, so the Thanksgiving scene comes back on November 24: a pink and violet tint (deep
indigo in dark mode; `SUNSETV`, `TINT.sunset`), a hot pink accent on light pages and teal on dark ones
(`ACCENT.sunset`), and a scene drawn in code in the same two canvases (`layoutSunset`, `drawSunsetScene`,
`drawSunsetFx`): a sunset glow low on the page, a big sun with slices cut from its lower half sinking into a strip
of sea with a teal horizon and broken reflections, a far skyline of low blocks at the sides, and tall palm trees in
silhouette in the margins whose crowns sway (`crownSprite`, `drawTrunk`), with a few gulls, a small plane and
sparkles on the water kept to the margins; on phones the palms in the corners are drawn faint so text over them
stays readable, and a small copy of the scene goes in the footer. The footer button shows 🌴 then, and
`?season=sunset` shows it on any day. To remove it, make `SUNSET_WEEK` `[]`; to move or extend it, change its two
dates. The tint is written as `html:root:root{…}` so it outranks the dark-mode rules of the theme switch (see
`theme.js`), and is redone when the theme changes. The tint only overrides each page's colour variables (`--ground`,
`--panel-2`, `--line`, `--panel` from site.css, `--bg` on the phone page, `--night` on the Daily page), mixed a
little towards a warm or cool colour; text colours are left alone. In fall each variable has its own colour to move
towards (`FALL`), so cards come out a warm cream in light mode and a deep chestnut in dark mode that belongs with
the background; with one shared tint, dark-mode cards stayed a grey-green on brown. The site's green `--accent`
(Play buttons in Cars, the Send button, small labels and links, the What's new glow) becomes harvest gold in fall
(`ACCENT`: `#9C6300` on light pages, `#F3B94A` on dark, with matching `--accent-ink`); only a green accent is
replaced, so the phone page's yellow one is left alone.

**The fall scene** is drawn in code (no image files): a low sun glow in the top right, a field along the bottom
edge, a pumpkin patch with wheat in the bottom left margin, a Thanksgiving turkey in a pilgrim hat in the bottom
right margin (three sprites, so its tail sways and it bobs, blinks and pecks twice every nine seconds;
`turkeySprites`, `drawTurkey`) and a branch with a few leaves in the top left. The parts that never move are on a
second fixed canvas under the first, `#season-bg`, redrawn only when the window changes size (`layoutScene`,
`drawScene`), so each frame still only draws a few dozen sprites (well under a tenth of a millisecond in `bench`).
The pumpkins and the turkey stand in the empty margins either side of the page's column (`.wrap`); where the margins
are under 120 px (phones, narrow windows) they aren't drawn there, and a small still copy of the scene is put at the
top of the page's footer instead (`footScene`, a `<canvas class="season-foot">`). The shapes are drawn on one fixed
canvas, `#season-fx`, inserted first in `<body>` at z-index -1 with `body{isolation:isolate}`, so it sits above the
page background and under everything else; it takes no space, ignores the pointer, pauses when the tab is hidden or
a game layer covers the page, runs at 30 fps on phones (and, for the rest of the visit, on a computer whose frames
stay over 22 ms for a second and a half: `easy`), and with prefers-reduced-motion shows the tint, the scene
and a few still shapes only (the turkey stands still). A small 🍂 / 🌴 / ❄ button in the footer turns it off or on for
that browser (localStorage `season:off`); during the holidays its label says it turns off the holiday look as well
as the snow. For testing: `?season=fall|sunset|holiday|winter|none` in the address (`holiday` is winter with the
holidays, `winter` without), or `BackRoomSeasons.set('winter')` in the console (`set()` alone goes back to the
date); `BackRoomSeasons.seasonFor(date)` is the date rule and `BackRoomSeasons.bench(n)` returns milliseconds per
frame.

**Grey text on a seasonal background (December 2026):** the greys (`--ink-2`, `--ink-3`) were picked for the everyday
background, and on winter's light blue they fell under 4.5:1, the usual line for easy-to-read small text. `tint()` now
moves each one towards `--ink` just until it reads well on both the tinted `--ground` and `--panel` (6:1 for
`--ink-2`, 4.5:1 for `--ink-3`), and leaves it alone where it already does. The everyday `--ink-3` itself (kit.css,
pages.css, the home page) is a shade stronger too, for the same reason.
