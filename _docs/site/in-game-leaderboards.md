# In game leaderboards

[All notes](../../README.md)

In-game leaderboards: every game page that loads stats.js gets a "Leaderboard" button that opens that game's boards
in a panel over the page (the same boards, checks and data as the Leaderboards section of the Back Room page, which
is unchanged). stats.js adds the button (`boardButton`) and, the first time it is pressed, loads `/namefilter.js` if
the page hasn't and `leaderboard.js` with `data-game="<folder>"`: its game mode builds the usual section inside a
dialog (`.lbd-modal`, with its own colours and type since game pages have none of the hub's CSS variables), fixed to
that game, signed in through `BackRoomStats.conn()` (the connection stats.js already publishes with) instead of
party.js, read when the panel opens, with the view remembered per game (`lb:view:<folder>`). Close, Escape or a
press outside closes it; keys and presses inside stay inside. Where the button goes, so it never sits over play: in
a game with a `#menu`, inside that menu as its last item, and while that menu is showing but its button is scrolled
out of view (most menus are taller than the screen), a copy (`#brlb-pin`) is pinned bottom right and goes as soon as
the real one scrolls into view, the menu is hidden or faded out, or the panel opens (the real row is hidden while
the copy shows, so the two never sit on top of each other, and on a phone (up to 560 px wide or 480 px tall) the
copy is only the round trophy, with the round shop button above it where there is a shop and without the Ranked
switch, which is then only in the real row at the end of the menu, so the menu buttons under it can still be
pressed); on a page with no `#menu` and no canvas (the puzzles), at the end of the page; on a page with a canvas and
no `#menu`, a small round button fixed bottom left that hides while the pointer is locked and for 8 s after any key
or press. A game's stats.js tag can override it: `data-board="off"`, a corner (`tl`, `tr`, `bl`, `br`; 2048 uses
`bl`), or `data-board-in="<css selector>"` to put it inside a chosen element. A new game with a `#menu` needs
nothing. The button is added inside frames too (the home page, phone page and party layer all open games in an
iframe, which is how most people play); only the hidden stats sidecar frame has no stats.js of its own.

**On a phone, `data-board-touch="<css selector>"`** puts the button and the Ranked switch inside that element (the end of a
pause or start card) instead of floating in the corner. 2048, Gridpop, Melon Merge and Stackfall use it: their boards and
buttons reach the corner, so the pills covered tiles and the Play button. On a computer nothing changes.

**Where the corner is taken** (a keyboard, a legend, a guess box), don't let the button float: put it in a hidden element
with `data-board-in` and press it from a trophy in the top bar. Hotspot, Poopdle and Sudoku do this. Gridpop keeps the button in its pause card on every screen, with the trophy on a computer.
