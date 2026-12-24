# archive.js

`e63334287a3deaa3/archive.js` · [All notes](../../README.md)

**the Archive tab** (Back Room page, the home page's copy, whose `reveal()` loads it just before layout.js, and the
phone page; December 2026): every archived game whose folder is still here, as a compact list (the game's phone
thumbnail `m/thumbs/<folder>.jpg` at 72 × 45, lazy-loaded, its name, one line and Play) grouped by game type (Cars,
Puzzles, Arcade… in the bar's order, by name inside each), in a box that scrolls on its own (`max-height` about
two-thirds of the screen) so the page stays short.

**Which games:** exactly the rows of `ARCHIVED` in `feedback.js` (`window.BackRoomFeedback.archived`, the same list
as the "Ask for a game back" menu), so bringing a game back (taking its row out of `ARCHIVED`, one of the steps in
Archived Back Room games below) takes it out of the Archive too; archive.js only adds each folder's type and line
(`INFO`, a row for every game ever archived, kept when one comes back; a newly archived game with no `INFO` row is
listed under Other with no line). It fills any element with `data-archive`: on the Back Room page the box in
`section.gs-archive` (the last tab, `data-go="gs-archive"`; layout.js counts its `li.ga-it` rows for the tab's
number, and Edit layout lists Archive as a block like the game types); on the phone page the page's own script adds
the Archive tab (`archive` in `modeOrder`, last) with its heading and box (`data-mode="archive"`) and opens a row's
game in its full-screen frame (not remembered for Keep playing). It fills in the section's `.gs-n` and the phone
tab's count. gamesearch.js searches the rows too (name, line, type and the word "archived"), and a row shows an
"Archived" tag while the search has text in it. The look is kit.css's section 5. Spanish: archive.js adds its lines;
es.js and the phone page's script have the tab name and the heading's line.
