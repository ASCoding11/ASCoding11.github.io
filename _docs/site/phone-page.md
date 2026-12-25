# Phone page

`e63334287a3deaa3/m/` · [All notes](../../README.md)

the phone version of the Back Room: every game (the Back Room ones plus Hype Cycle Exchange) as a cover, one game
type at a time in tabs like the Back Room page (All, then Cars, Shooters, Parkour, Party games, Puzzles, Sports,
Fighting, Arcade, Horror; `MODES`, in the same order as the computer version; the All tab is a heading and a
`[data-allgames]` box that gamesearch.js fills, and a tap on one of its tiles opens the game in the page's frame
like any other), the Turkey Week switch under the title during the event (`data-turkey-switch` in the header's
`.tkrow`; see `events.js`), and grouped by kind under each type (each `GROUPS` row is
`[kind, games, mode, 1 for the puzzle covers]`, mode `'cars'`, `'shooters'`, `'parkour'`, `'partygames'`,
`'puzzles'`, `'sports'`, `'fighting'`, `'arcade'` or `'horror'`, with the rows of one mode kept together; Hype Cycle
Exchange is under Arcade).

**Games ↓ (December 2026):** the filled button in the header's `.hbtns` (`#toGames`) scrolls past the panels to the game
search (`.gsearch`, or the tabs if it hasn't come). On an upright phone the first cover is about 2,300 px down, so keep
the button near the top if the header changes.

**Tabs (December 2026):** the bar above the lists (`<nav class="gnav gs-nav" role="tablist">`, built by the page's
script from `MODES`, with the Back Room's icons, the type's name and its number of games) is `tabs.js`'s bar with
`kit.css`'s look, the active tab a pill in the type's colour (Cars, Party and Sports maroon, Shooters, Puzzles and
Fighting orange, All, Parkour and Arcade white, blue and ice blue in winter). Every element of a type (its heading
`.mode`, each row's `<h3>` and `.grid`, the puzzle-request tab) carries `data-mode`, and picking a tab gives the
others `.m-off`, which hides them (so their pictures don't load) unless the game search has text in it, when every
type shows; this works wherever Edit layout has moved the rows, and copies of a heading layout.js makes get the open
tab's state. `#lists` is the tab panel. The pick is remembered in localStorage `m:tab`, `#tab=<type>`
(`#tab=puzzles`) opens a type (the `=` keeps it apart from invite links, `#<room>`, and typed addresses,
`#play=<folder>`, which still work as before), and an invite or typed address also opens its game's tab, so closing
the game lands where it lives. Arrow keys, Home and End move between tabs.

**The covers:** each tile (`<button class="tile" data-path>`) is the game's thumbnail (`m/thumbs/<folder>.jpg`, 560
× 350, `loading="lazy"`) dressed as a cover (`.cv-shot` and `.cv-name` from `kit.css`: graded, faded into the type's
colour, the name across it) and its line under it; the name is also in a hidden `<strong>` for screen readers, the
search, Edit layout and What's new. Puzzles starts with today's puzzles (`.grid.pz`, each line saying what the
puzzle is in plain words): Deepword, Trivium, the listed daily puzzles and, last, Daily Puzzles (the fifteen least
played puzzles, Boxed among them, came off on 18 Nov 2026, and Fourcast, Warmer, Poopdle and Forkful on 10 Dec 2026,
with Tidewick, Halfsky, Patchwork Tower and Flickerwood from Arcade: see the Back Room page above; their thumbnails
stay; Forkful's row came back on 15 Dec 2026, after Hunch). The daily puzzles aren't counted as games; Deepword and
Trivium are (a `1` at the end of their rows), and the Puzzles heading says "9 puzzles + 4 games". At the bottom of
Puzzles, a small tab (`.ask.ask-sm`, `pzAsk`) asks "Miss a puzzle we took away, or want a new one?" with a Tell us
button (`data-feedback-open="Puzzles: "`). The Daily Puzzles tile (`daily`, not counted, a whole row wide with
`.pz-all` so the puzzle rows come out even, its picture on the left) is the page with every listed puzzle and the
streak; it opens in the frame like a game, and the daily games it links to open in the same frame (its `scope` is
the whole Back Room folder). After the games, a "Want more games, or have an idea?" note has a Tell us button that
opens the feedback bar, and inside it the "Ask for a game back" form (`data-bring-back`, see `feedback.js`). A game
opens full screen in a frame under a thin bar with the way back, and the last one played shows at the top as Keep
playing. The Leaderboards section (leaderboard.js) comes after the games.

**The look** is the Back Room's, from `kit.css` (`<html class="br-look">`; it was purple and yellow until December
2026): the home page's black, or its paper white when Light is chosen with the theme switch in its header
(`data-theme-switch`, next to Main site) or in Auto on a phone in light mode (see `theme.js`), Inter Tight headings,
maroon and orange accents (orange is `--accent`), and the winter blue from `seasons.js`. The page's own `<style>`
only maps its older variable names (`--bg`, `--f-d`, `--f-b`, `--f-m`) onto kit.css's, and the browser bar's colour
(`<meta name="theme-color">`) follows `--ground`. It can be added to a phone's home screen (`manifest.webmanifest`,
`icon-*.png`), where it runs like an app; on Android it also goes full screen and turns sideways games sideways.
Tiles use the small copies in `m/thumbs/` (560 × 350) rather than the full previews. On a phone, entering the code
on the home page opens this page in place of the Back Room, still at the home page's address, and invite links
(`#<room>`) open their game straight away. The Back Room page also links to it (`data-direct`, so the home page
opens it as its own page instead of in its game layer); that address is the one to add to a home screen. It isn't in
the sitemap or linked from the public pages.

**Archive (December 2026):** the last tab, after Horror, is the Archive (archive.js): its heading
(`.mode.gs-archive`) and a box (`[data-archive]`, `data-mode="archive"`) at the end of `#lists`, with every archived
game as a compact row; a row opens its game in the full-screen frame like a tile. While searching, the box shows
with the matches (its heading hides like the others). (`#lists > h3` styles only the row headings, so the Archive's
own type headings keep kit.css's look.)

**Measuring without freezing (December 2026):** every script that adds a panel used to measure the page right after
changing it, and each time the browser laid the whole page out again: about 420 more times than needed while the page
opened, a third of a second frozen on a slow phone. So: read every size first, then change things (news.js's cover
headlines, layout.js's Even rows, tabs.js's bubble); put off what can wait to `requestAnimationFrame`, which still runs
before the next picture is drawn (Even rows after cards change, the margin social.js and playingnow.js copy from the
Party panel); and don't set a style to the value it already has (gamesearch.js's `--gs-above`). While What's new builds,
news.js looks each game's name up on the page once (`found`).

**Presses (December 2026):** the browser's grey tap box is off here, so a line in the page's own style dims whatever is
under the finger (`:active`); Daily Puzzles has the same line. Hover looks on both pages, in `games.css`, the What's new
covers (`news.js`) and Online now (`social.js`) sit inside `@media (hover:hover) and (pointer:fine)`: a phone keeps a
hover look on after a tap, which left a cover lifted after closing it.
