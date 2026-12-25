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
