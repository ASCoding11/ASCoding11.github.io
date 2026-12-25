# Forkful

`e63334287a3deaa3/forkful/` · [All notes](../../README.md)

Forkful (Back Room, a daily puzzle on the Daily Puzzles page, under Logic; archived on 10 Dec 2026 and brought back
on 15 Dec 2026 with a cleaner look), chess puzzles: one daily puzzle, the same for everyone, plus Practice. The
other side's move plays itself, then the player finds the best move and keeps going; the replies play themselves.
The goal is shown (Mate in N, or Win material). Moves: click or tap a piece then a square, or drag it (mouse and
touch, pointer events), with legal squares dotted; a promotion asks for the piece. The board turns round when the
solver is Black. A wrong move slides, flashes red and slides back (a piece it took fades back in; try again); a
right move lands with a short green glow; **Hint** marks the piece, a second press marks the move; **Show solution**
plays the rest of the line (a daily shown this way counts as not solved). Any move that gives checkmate is accepted,
as well as the listed move. No libraries, no network (the page loads nothing from outside; the Lichess link under a
finished puzzle is a plain link), no Firebase except stats.js.

**Files:** `chess.js` is the rules (written for this site; window.ForkChess in the browser, module.exports in Node):
legal moves, check, mate and stalemate, castling (rights lost when the king or rook moves or the rook is taken;
never out of, through or into check), en passant, promotion to any piece, SAN, `problems()` (a position that can't
happen in a game) and `perft()`. `puzzles.js` is the data (`window.FORKFUL`: `daily`, seven lists of 175, Monday to
Sunday; `pool`, 2,445 practice puzzles sorted by rating; each row `id|FEN|moves|rating|goal[.tactic]`, moves in UCI
with the opponent's first). `verify.js` is the check every puzzle passes; `make.js` builds `puzzles.js`; `check.js`
re-checks it.

**Where the puzzles come from:** the Lichess puzzle database (https://database.lichess.org/#puzzles), which is
released as **CC0 (public domain)**; the id under each finished puzzle links to it on Lichess.
`node make.js lichess_db_puzzle.csv` (the unpacked CSV, which is not in the repo) keeps puzzles with rating
deviation at most 80, popularity at least 85, at least 500 plays, 1 to 4 solver moves, not one Lichess used as its
own daily, and not tagged equality, then keeps only those that pass `verify.js`: the FEN parses and the position is
possible (one king each, no pawns on the back ranks, the side not to move isn't in check, castling rights and the en
passant square make sense, no more promoted pieces than missing pawns), every move of the line is legal in turn, and
the line works (mate in N: exactly N solver moves ending in checkmate; win material: the solver ends at least 2
points up after the captures that follow are played out by a small capture search, or mates). It picks by a fixed
hash of the id, so the same file gives the same puzzles, and adds up to 15 puzzles each whose answer needs castling,
en passant or an underpromotion.

**Run `node e63334287a3deaa3/forkful/check.js` after any change** to `chess.js`, `verify.js` or `puzzles.js`: it
re-checks all 3,670 puzzles and the engine's perft counts. **Don't rerun `make.js` casually**: a new file changes
every future daily puzzle.

**Daily:** `dailyFor(day)`: the weekday picks the list (Monday 900–1100 rating ... Sunday 1900–2100), and each week
takes the next puzzle of that list in a seeded shuffled order (`forkful-<weekday>-<cycle>`, Kit's rng), so a list
lasts 175 weeks before it comes round again in a new order. Day numbers come from `wordplay/kit.js` (2026-11-01 is
#1).

**Practice:** a puzzle rating that starts at 1000; a solve with no slips is a win against the puzzle's rating,
anything else a loss (Elo, K 40 for the first 20 puzzles, then 24, kept between 400 and 3200); the next puzzle is
picked at random within 60 points of the rating + 25 (wider if none), never one of the last 400 played, so they get
harder as the rating climbs. "Try it again" replays a puzzle without changing the rating.

**Storage:** `daily:forkful` (the daily contract via `Kit.Daily.finish`: `win` = solved, `score` = slips (wrong
moves + hints), `tries` = slips + 1, `time`, `dist` 0/1/2/3/x), `forkful:day`
(`{ day, id, ply, mist, hints, marks, done, win, t0, t1 }`, so a daily can be picked up mid-way; `marks` is one
letter per solver move for the share grid), `forkful:prac`
(`{ r, n, solved, streak, best, peak, recent, cur, lastDelta, lastId }`, `cur` the puzzle in progress,
`lastDelta`/`lastId` the last rating change and the puzzle it was for, shown in the result), `forkful:mode`,
`forkful:seen`. Uses `wordplay/kit.js` and `kit.css` for the shell, mode switch and share, but has its own How to
play (the shell's footer talks about puzzles written for this site).

**Leaderboards** (stats.js, `data-board-in="#lbSlot"` puts the Leaderboard button at the end of the button row):
`wins` and `streak` (from Kit), `perfect` (a daily with no slips), `rating` (practice rating, after 10 puzzles).

**Look (cleaner since 15 Dec 2026):** the pieces are drawn for this game (`PIECES`, 100 × 100 SVG paths, cream and
slate, with a faint shadow), and the board is the game's own sea-glass colours with a thin frame, a soft yellow
last-move tint and coordinates that scale with the board; moves slide with an ease-out, taken pieces fade out, and a
solved puzzle gives the board a green ring. The panel is one card: who is to play and the day (daily) or the
puzzle's rating (practice) on a small line, the goal big (Mate in N or Win material), the message, and Hint / Show
solution; when the puzzle ends the message and buttons give way to the result in the same card (`result()`:
Spotless!, Solved or Solution shown, one coloured square per solver move like the share grid, slips with the time
(daily, from `daily:forkful`) or the rating change (practice), and the next buttons). Under the card: the
Leaderboard button and Ranked switch (stats.js, `#lbSlot`, toned down by this page's CSS), the practice rating, the
moves, then the puzzle's idea, its Lichess link and the countdown (`#after`).

**Layout:** tall screens put the board on top as wide as the screen and the panel under it (the panel scrolls; the
board shrinks a little once a puzzle is over, `SIDE_DONE`, so the result and the Leaderboard row stay in view and
stats.js doesn't pin its copy over the panel); wide screens and phones held sideways put the board and a 340-pixel
panel side by side, centred together, the board as tall as the screen (at most 760 pixels) and the panel the same
height with the mode switch at its top. On a phone held sideways the Leaderboard button and the Ranked switch fit the
panel's width; Spanish takes a second line, which the panel scrolls to. A daily already in `daily:forkful` is never counted again when the page
opens (it used to add a second Spotless daily if `forkful:day` had been lost), and shows the slips saved there.
Keys: H for a hint, Escape closes the promotion picker.

**Spanish:** `es.js` (lang.js); chess moves keep the usual letters. Test hook under webdriver: `window.__fk`
(`load(id)` opens a practice puzzle, `G` the state, `sqCenter(sq)`, `dailyFor(day)`). **Looks:** `locker.js` (see
`pagelooks.js`) draws boards (a canvas put under the 64 squares, which turn see-through; a second small one for the
three boards that move), piece sets and win effects. The page's hooks are `ForkfulPage.art(f)`, which draws every
piece with `f(p)`'s picture instead of `svgOf`'s own, and `PageWin()`, called when a puzzle is solved by the player
(not when a finished one is opened again). Each piece set is one list of layers per piece, used both as SVG on the
board and on the Locker's canvas. The marks for the last move, the chosen piece, a check, a hint, right and wrong
stay the page's own; the two night boards only make the dots, the last move and the chosen square lighter, so they
still show.
