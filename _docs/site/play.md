# play

`play/` · [All notes](../../README.md)

the public Games pages, made so Google (and AdSense) can see the site's games. `play/index.html` is the hub, grouped
by the Back Room's game types (Shooter, Racing, Obby, Party, Puzzle, Sports, Fighting, Arcade, Horror; `CATS` in the
script, `cat` in the JSON), and `play/<slug>/index.html` is one page per game: what it is, how to play, controls,
tips and three more games like it. All of it is generated from `play/games.json` by
`python3 .claude/scripts/gen_play_pages.py`, which also copies each game's phone thumbnail
(`e63334287a3deaa3/m/thumbs/<folder>.jpg`) to `play/img/<slug>.jpg` and its `preview-1280.webp` to
`play/img/<slug>-1280.webp`; edit the JSON and rerun it rather than editing the pages. It makes
`play/img/<slug>.webp` from the thumbnail too, only when the thumbnail changed or the game is new, and needs
Pillow (`pip install pillow`) for that part alone.

**Titles (December 2026):** a game page's title is its name and then `search` from the JSON, a few plain words for what
kind of game it is ("Shell Crackers: free online egg shooter game"), because people who don't know our names search for
the kind of game. Say only what is true of the game ("online" and "2 player" included) and name no other company's game; the script
stops if a title is over 60 characters. Without `search` a page keeps the old "play free online" title.

**Pictures (December 2026):** the big picture on a game's page is the 1280 px copy on a computer (`<source>` with
`min-width:700px` and `hover:hover`) and the small one everywhere else, so phones download no more than before; the
cards and the link preview always use the small one. On the pages the small one is the WebP copy, a bit over half
the size of the JPG; the JPG stays for link previews (`og:image`, `go/`) and as the fallback. `.pg-card img` and `.pg-hero` need their `height:auto`: the `<img>`
tags carry `height="350"`, and without it that height wins over `aspect-ratio`, which cut the sides off every card.
After a game gets a new `preview.jpg`, rerun the script so all the copies follow.

**Search and tabs (December 2026):** `play/find.js`, only on the hub, adds a search box (matched by `/gamefind.js`,
like the Back Room's) and a tab per type above the games; without JavaScript every game still shows. Typing swaps
the groups for the games found, best first, and Enter opens the first; a tab puts its type in the address
(`/play/#sports`), where each game page's type link goes. The words it searches are in each card's `data-also` (the
game's other names, such as Kerfuffle for Smash Dudes) and `data-words`, which the script reads from gamesearch.js's
lists and the phone page's names, so rerun it after changing those. A row under the tabs (`.pg-more`, December 2026) says there are more games than
the ones here and has a "See every game" button, which opens the whole Back Room at `/backroom`; before it, a search
here for a game that is only there (sudoku, the daily puzzles) said no games match and led nowhere. It is a button
made by the script, not a link, like the home page's, and names no other company's game. The pages never name the
Back Room folder: each
Play button goes to `/#play=<word>`, which is where `404.html` sends the game's typed address (`/<slug>`), so the home
page opens the game and the address bar still ends up as `ascoding11.com/<name>`. The buttons used to link to the typed
address itself, which answers with a 404 status before it forwards, so search engines saw a link to a missing page on
every game's page (changed December 2026). The script reads `GO` and `OLD` from `404.html` for the word (an old slug
such as `driftfall` becomes `drop-zone`) and stops if a slug isn't there. They load
`pages.css`, are indexed, and every address is in `sitemap.xml` and `_routes.json` (so `functions/_middleware.js`
adds the AdSense site code; the script writes ascoding11.com as their main address itself). The Back Room itself is still
noindex. Only original games belong here (no secret or preview games, nothing made from another game's characters or
art). The games go by the names they have in the Back Room (13 were still under their old ones until 23 Dec 2026),
while their addresses (`slug`) keep the name they were first published under; when you rename a game, change its
`name` and text in the JSON too. When a game is added there, add it to `games.json`, rerun the script and add the
new address to `sitemap.xml` and `_routes.json`.

**Look (December 2026 redesign):** the generator's own CSS follows `pages.md`: borderless rounded cards, a pill search
box and type tabs, a full-width rounded picture on a game's page and its text in filled panels (two columns on a wide
screen). The hub's "About the games" text sits below the grid. Change the look in the generator and rerun it.
