# Typed game addresses

[All notes](../../README.md)

**Typed game addresses** (`404.html`, `index.html`, `e63334287a3deaa3/m/index.html`): every game on the Back Room
page can be opened by typing ascoding11.com/ (or ascoding11.github.io/) and its name in lower case with dashes
(`/slipstream`, `/driftfall`, `/backrooms-1v1-4v4`) or its folder name (`/drop-zone`, `/backrooms-1v1`); `/daily`
opens Daily Puzzles, and `/backroom` or `/backrooms` opens the whole Back Room. Nothing on the site links to these
addresses, and clicking around still never changes the address bar: they're only for typing in or pasting. They
aren't files, so the host serves `404.html`, whose first script checks the word against its `GO` list and sends the
browser to `/#play=<word>` (an invite code after it, like `/trivium#tv-1234`, is passed on as the usual invite
instead). The home page reads `#play=`, opens the Back Room (`reveal()`), finds the card or tile whose folder or
name matches, and opens it in the game layer (`openGame()`) as if it had been clicked; on a phone it passes
`#play=<folder>` to the phone page, which opens the game there. While that game (or the Back Room, for `/backroom`)
is open, the typed address is put back in the address bar, so a reload opens it again; ← Back returns to the home
page's address.

**When a game is added or renamed, add its name (lower case, dashes) and folder to `GO` in `404.html`.** A renamed
game's old names keep working: an old name that is the folder (`/kerfuffle`, `/coil`) is in `GO` already, and one
that isn't (`/driftfall`, `/chromeline`, `/pulsebox`, `/overdrop`, `/blackwade`) is in `OLD` there, which sends it
to the folder; keep it in step with `OLD_NAMES` in `gamesearch.js`. Admin-only previews and archived games aren't in
`GO`. `rumble-karts/` at the site root (the old address) now sends a bare visit to `/#play=rumble-karts`, keeping
old invite links; `_redirects` no longer sends `/rumble-karts` and `/trivium` to the home page (it still does for
the archived Starhop and Abyssal).
