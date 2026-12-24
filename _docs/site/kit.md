# kit.css

`e63334287a3deaa3/kit.css` · [All notes](../../README.md)

the Back Room's shared look (December 2026), for every page that lists the games: `games.css` imports it (so the
Back Room page and the home page's copy get it), and the phone page and the Daily Puzzles page link it. It holds (1)
the two accents, UChicago maroon `--br-a` and Princeton orange `--br-b` with their `-ink` and `-t` shades, which
turn a deep blue and an ice blue while `seasons.js` has `data-season="winter"` on `<html>`; (2) the page colours for
pages that don't load `pages.css` (`<html class="br-look">`: the home page's near-black, or its paper white when
Light is picked in the theme switch or the switch is on Auto and the device is in light mode, plus `--head`,
`--body`, `--mono` and `--display`; the values are copied from `pages.css`, so change them in both places); (3) the
bar of tabs (`.gs-nav`, `.gs-bub`, `.gs-nb`, `.gs-nav-few` for a bar of three or four), with the game types' colours
(`.gs-cars`… and `data-on`) and `data-tone` a/b/i (maroon, orange, white) for any other bar; and (4) the game cover
(`.cv-shot`: the picture graded and faded into `--gs-wash`, the type's colour; `.cv-name`, and the Back Room cards'
`.gc-cover`, the name across it, sized with container units; `.cv-badge`, a label on its corner, `.ok` for done). No
outside fonts or scripts. Section 5 (December 2026) is the Archive list (`.ga-box`, `.ga-grp`, `.ga-h`, `.ga-it`;
see `archive.js`): a box with its own scroll, a sticky heading per game type in the type's colour, and rows with a
small thumbnail, name, one line and Play.
