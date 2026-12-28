# Hype Cycle Exchange

`hype-cycle-exchange/` · [All notes](../../README.md)

Hype Cycle Exchange, a live classroom stock-market game (Firebase). **Look:** the grey look of the home page's
project pages (`pages.css`), with the values copied into the game's own CSS variables at the top of its `<style>`,
since the game doesn't load `site.css` or `pages.css`: charcoal grey (`--ground` #1B1D21, panels #23262B), Inter
Tight headings in sentence case, small IBM Plex Mono labels in capitals, IBM Plex Sans for reading, white main
buttons (near-black in Light), orange as the one accent (`--accent`: focus rings, the active tab, the round you're
on) and a little maroon (the NEWS tag on the news crawl, the glow on the Daily Challenge card). Green and red only
mean up and down (gains, losses, Buy and Sell). Prices, money and the clock use tabular figures, so they don't shift
sideways as they change. The price tape stays near-black, and the end-of-game podium is a dark stage with gold,
silver and bronze, in both themes. The chart colours (`--c1` to `--c8`) are the old ones; the small share-price
charts sit on outlined cards, so every line is drawn on the panel colour.

**Theme:** the page loads `/theme.js` in its `<head>` and has the Auto / Light / Dark switch at the right end of its
header (`data-theme-switch`; on a phone it sits beside the title and the clock moves to the line below, and on touch
screens it has a 44 px tap area). It is dark unless Light is picked: Auto and Dark both give the grey
(`:root:not([data-theme="light"])`, whatever the device is set to), and Light gives a clean, high-contrast light
grey version for projectors (`:root[data-theme="light"]`). The choice is the site-wide localStorage `theme`; the
game's own saved data, keys and rooms are unchanged.

**Card picture:** `preview.png` (1920 × 1200) shows a class game mid-trade in this dark look; it is the picture on
the game's card, in the home page's preview window and on its phone tile
(`e63334287a3deaa3/m/thumbs/hype-cycle-exchange.jpg`, the same picture at 560 × 350), and the share picture of the
home page, Web Development Projects, the showcase and the game and its guide, so retake it if the look changes (and
make its WebP copies, `preview-1280.webp` and `preview-1920.webp`, again: the home page shows those, see
`index.html`).

**On a phone:** a refused trade (not enough cash, a short that is too big, no number typed) says why right under the
button that was tapped as well as in the message box below the list, because the box is 500 to 1,000 px off the
screen there. `why(btn, text)` in `index.html` draws it, the Daily Challenge uses the same one through
`window.HCE.why`, and it goes away on the next trade, when the number changes and when the round changes. It is
hidden on a computer (`.why`, shown only for `pointer:coarse`). Joining a class game on a phone starts at the top of
the game, not where the Join form was, and the floating "Bought 10 SNAK" stays on the screen.

**Online** (December 2026; Trivium, Boxed and Hype Cycle Exchange do these the same way, so change one and look at the
others):
- **The clock.** `endsAt` is the host's own time. Every other screen works out how far its own clock is from the host's when
  trading opens while it watches (`setClock`, `gap`; the host's "+1 minute" is not measured, except when it opens closed trading again: then for that one minute). A page opened in the middle of
  trading doesn't know yet: it shows `--:--` at the end and closes nothing by itself, the host's screen does.
- **A trade counts in its own round or not at all.** `saveTrade` checks in a transaction that the same round is still
  trading, so a trade made without a signal fails and says so. If the database won't allow that check, the trade is saved the
  old way.
- **What others write is never trusted as it is:** `readPlayer` turns it into numbers before the sums, and the host's screen
  (`checkAccounts`) keeps every account in line with its trades. Two people with the same name show as "Ben" and "Ben 2"
  (only on screen, the saved name stays).
- **Reads:** Firestore bills for every document every phone reads. Only the host's screen (and everybody in the lobby)
  listens to every account. The others listen to their own and fetch the list when trading closes and before the podium, so
  every screen has the same standings; during trading the others' line on the board is from the start of the round, which is
  the same amount, because a trade doesn't change what an account is worth (only the tax on a sale does).
- **Lost signal:** the site's "Connection lost. Reconnecting…" notice (`netkeep.js`). A code from Boxed or Trivium says so
  instead of opening.
- Games are never deleted. The tests are in
  `.claude/scripts/online/tests/other.mjs`, with a made-up rounds file.

**When the server can't be reached:** only the class games (Join and Host) need Firebase. The Daily Challenge is played
and saved in the browser, so the start screen with its card opens anyway: at once when Firebase's files didn't load
(some school networks block them), as soon as the first sign-in fails, or after 3 seconds when nothing answers. The
notice above it says the class games are out and the Daily still works (`cantReach` in `index.html`, the reason is kept
in `apart`), it stays off the screen while the Daily is open, and Join and Host say they aren't connected yet. The page
keeps trying, and a player who was in a class game goes back into it by themselves once it answers (`resume`), or when
they close the Daily if they were playing that, but not once they have started typing in Join or Host. Their saved game
code (`hce.code`) is dropped only when the server says the game is gone; when the lookup fails it is tried again.
`_tests/games/hype-cycle-exchange.mjs` checks this.

**The notch:** the page's side padding is at least the phone's own side margins (`safe-area-inset-left/right`).

**Spanish (December 2026):** the page's words are in `es.js` (loaded in the head after `lang.js`); text built in code goes through `LT()`, and `backroom:lang` redraws the charts and the share sheet. Player names and class codes are `data-noi18n`, and so is round text that comes from a rounds file or the database, which shows as written. The game's name, company names, the page title and `guide/` stay in English. A new line of text needs its entry in `es.js`.

**Share cards:** "Share my result" (the Daily's final screen, not practice markets; and on the podium once the reveal
has ended, for a player with a place, never the host) opens a sheet with a picture of that player's own result and
three buttons: Share (the device's share sheet, with the picture where it takes files, else the text; hidden where
there is none), Save picture (a PNG) and Copy text (on failure the text shows in a box to select). The Daily card has
the day's number, the return, the gap to the Daily 500, the five rounds as squares, a two-line chart from `S.history`
and the streak from 2 days up; the class card has the place, the number of players, the final value and return and the
edition's name. A card carries no names at all, not even the player's own team, and nothing is sent anywhere: it is
drawn in the browser on a 1080 × 1350 canvas, always in the dark look (`CARD` in `index.html`). The code is in
`index.html`: `shareOpenSheet` / `shareClose` (the sheet, `#shareOv`), `makeCard`, `drawDailyCard`, `drawClassCard`
and `sharePodium`; `daily.js` reaches it through `window.HCE.share` from `shareResult`. Esc closes the sheet before
the podium, and a podium that is replayed or closed takes its sheet with it. The texts end with a link on the site's
main address: `https://ascoding11.com/hype-cycle-exchange/?mode=daily` for the Daily (`?mode=daily` opens it, last
line of `daily.js`) and `https://ascoding11.com/hype-cycle-exchange/` for a class game. No saved data, Firebase path
or score changed.

**One-page teacher guide:** `hype-cycle-exchange/teachers/` is "Hype Cycle Exchange in one class period", a short
version of the guide (`guide/`) for a teacher to print and run a class from, linked from the top of the guide and from
the Host a game panel. It has to fit ONE printed page, US Letter or A4 (its `@media print` rules: black on white, no
top bar, buttons or footer, two columns of small type, the address at the bottom), so when a line is added another has
to go. Its facts must stay in step with the game and the guide: $10,000 to start, seven rounds in the AI Hype edition,
trading windows of 1, 2, 3, 5, 8 or 10 minutes (5 to start), tax of 30% and 15%, shorts no bigger than the whole
account, and the buttons the host presses in order. It is in `sitemap.xml` and `_routes.json` like the guide.
