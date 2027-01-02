# Game addresses

[All notes](../../README.md)

**Every game has its own address** (`404.html`, `index.html`, `e63334287a3deaa3/m/index.html`,
`e63334287a3deaa3/party.js`): ascoding11.com/ (or ascoding11.github.io/) and its name in lower case with dashes
(`/slipstream`, `/battle-royale`, `/backrooms-1v1-4v4`). While a game is open, the address bar shows its address and
the tab its name ("Slipstream – ASCoding"), however it was opened: a card, a party, an invite, Hot right now, the
phone page. Closing it (← Back, ‹ Games or the browser's Back) puts the page's own address and title back, and on a
computer Forward opens it again. (Until 24 December 2026 the addresses were only for typing in and clicking around
never showed them; Arjun asked for every game to have its own.) `/daily` is Daily Puzzles, and a puzzle opened from
it shows its own address. `/backroom` or `/backrooms` opens the whole Back Room. Pages that aren't games (the shop, My
replays) leave the address alone, and admin-only previews have only their folder's
(WWII Frontline: Crossroads is an ordinary released game in `GO`, but `/warzone/` is a real page at the site's root: it opens the game from the
home page like the others, and sends an invite, `/warzone#mo-1234`, straight to the game).

**Which address a game gets:** the name on its card (its `GROUPS` name on the phone page, its `GAMES` name in
`party.js`; all three are the same) in lower case with dashes. Daily Puzzles and the archived games (`ARCHIVED` in
`feedback.js`) use their folder's name. Nothing has to be listed for that, but **the address must be in `GO` in
`404.html`, or reloading or sharing it shows "Page not found".** `node .claude/scripts/address_check.mjs` checks every
game at once; run it when a game is added, renamed or archived.

**Links in chats** (`go/`, `_redirects`; December 2026): chat apps read a link's page without running its scripts, so
every shared game address showed as "Page not found". On ascoding11.com, `_redirects` (at its top: see the script) answers each address with a
small page, `go/<word>.html` (status 200, the address stays as it is), that has the game's name, one line and its
picture, and sends a browser on to `/#play=<folder>` the way `404.html` does, invite codes included. The names come from
the Back Room's cards, the lines and pictures from `play/games.json` or the phone page's tiles. **After adding,
renaming or archiving a game, or changing `play/games.json`, run `node .claude/scripts/gen_address_pages.mjs`**, which
writes `go/` and its part of `_redirects`; `address_check.mjs` fails until that is done. The pages are `noindex` (the
`play/` pages are the ones for search engines). GitHub Pages has no such rules, so on ascoding11.github.io the addresses
still go through `404.html` and have no preview. `rumble-karts/`, `starhop/` and `abyssal/` are real folders and get
none. An invite's code comes after a `#`, which chat apps never see: invites show the home page's preview.

**Opening one:** where `go/` doesn't answer, the addresses aren't files, so the host serves `404.html`, whose first script checks the word against
`GO` and sends the browser to `/#play=<word>` (an invite code after it, like `/trivium#tv-1234`, is passed on as the
usual invite instead). The home page reads `#play=`, opens the Back Room (`reveal()`), finds the card whose folder or
name matches (or, for an archived game, its folder) and opens it in the game layer (`openGame()`) as if it had been
clicked; on a phone it passes `#play=<folder>` to the phone page, which opens the game there. A folder's name works
too (`/drop-zone`) and turns into the game's address. `rumble-karts/`, `starhop/` and `abyssal/` at the site root are
small pages that do the same as `404.html`, and keep old invite links.

**On a phone** the phone page runs in a frame inside the home page, so it changes the home page's address and title
(`bar` in `m/index.html`), with `replaceState` before its own history entry is added: then Back only has the frame to
change and never reloads the home page. Opened by itself, it changes its own. Because the address changes while a page
stays open, links and pictures on the Back Room page and the phone page must be written from the site's root (`/…`).

**Offline:** `sw.js` keeps `404.html` and answers a game's address with it when the network fails, so reloading in a
saved game works with no internet.

**When a game is added or renamed, add its name (lower case, dashes) and folder to `GO` in `404.html`.** A renamed
game's old names keep working: an old name that is the folder (`/kerfuffle`, `/coil`) is in `GO` already, and one
that isn't (`/driftfall`, `/chromeline`, `/pulsebox`, `/overdrop`, `/blackwade`) is in `OLD` there, which sends it
to the folder; keep it in step with `OLD_NAMES` in `gamesearch.js`. When a game is archived, leave its folder in `GO`.
