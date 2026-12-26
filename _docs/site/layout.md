# layout.js

`e63334287a3deaa3/layout.js` · [All notes](../../README.md)

Edit layout (Back Room). Each player can put the page's big blocks in their own order, and choose which games have
big cards. It's loaded with one `<script defer>` in the `<head>` of the Back Room page and the phone page, and the
home page's `reveal()` loads it too. A small "Edit layout" button sits at the top of the games: on the Back Room
page it's in the Games section's top padding, and on the phone page it's in a slim row above the first heading. It
opens an editor where every movable block is a bar (its icon or thumbnail, name and a short line) with a drag handle
and ↑/↓ buttons. With a mouse you can drag anywhere on a bar. On touch you drag by the handle, so the list still
scrolls, and it scrolls by itself near the edges. The arrow keys also work on the handle, and a line shows where the
bar will land. The blocks themselves are hidden while editing (`html.lay-editing`).

**Done** saves the order and redraws the page. **Reset** puts the default order back and saves that. The editor has
two tabs, **Order** (the bars) and **Game sizes**. Game sizes shows each section's games as tiles (thumbnail, name
and a Big/Small label) in the section's own number of columns at the current screen width, so it's a live preview of
how the rows will come out. Tapping a tile switches it between big and small (switching a game back to the size the
site gives it forgets the choice), and each section has **All small**, **All big** and **Default** (back to the
site's sizes); Reset on this tab puts every game back. On the Back Room page (and the home page's copy) big means
`wide` + `pw` (two columns on computers, a whole row on phones) and small means neither; a game the player hasn't
chosen keeps the classes the HTML gives it, so a new game still gets the size Arjun gives it. On the phone page big
is `.lay-big`, and every tile is small by default. The puzzle covers aren't sized (but they're kept even, below). A
game's key is its folder, read from the card's links (or the tile's `thumbs/<folder>.jpg`), so every card, including
new ones, is picked up by itself, and a game on both pages shares one entry.

**Even rows** (for every player, whether or not they've chosen sizes): big and small are only wishes, and layout.js
has the last word on which cards are wide so every row ends flush. For each grid (the Back Room's `.gc-grid` and
`.pz-grid`, the phone page's `.grid`) it counts the cards that are showing (the search hides some with `.gs-hide`),
reads the most columns the CSS allows at this width (`--ev-max`, from `games.css` or the phone page's styles), and
`evPlan()` tries every column count up to that, keeping the plan with the fewest cards changed from their wished
size plus 2 for each column fewer than the most, then the fewest rows, the fewest wide cards and wide cards nearer
the top. Cards never change order. It writes `--ev-cols` (inline) and `data-ev` on the grid and `data-ev-w` on each
wide card, never classes, and a MutationObserver on class changes and added or removed cards runs it again, as does
crossing a `--ev-max` width and applying a saved order or sizes. A panel arriving (Party, Online, Leaderboards) puts
the order right at once but does the sizes and even rows with the next picture drawn (`sizesSoon()`): reading the
page's styles the moment each one arrives made a slow phone work them out again every time. Anything else in a grid that spans the whole row
(`.pz-wrap` in Puzzles, the phone page's Daily Puzzles tile) splits it into parts that each end flush. The Game
sizes tab previews the same plan (with every game showing); a tile that comes out another size than set there is
dashed and marked "Evens the rows", with a note under the section. On the phone page a wide tile is a whole row
upright and two of three columns sideways, with its cover picture (`.cv-shot`) on the left (since December 2026 the
puzzle covers too). The blocks on the Back Room page (and the home page's copy) are `party`, `online`, `daily` (only
if the page has a Daily Puzzles card, `.gc-daily`; it hasn't since the puzzles became tiles, and a saved order that
names it still loads), one per genre section (`puzzles`, `parkour`, `action`, `multi`, `solo`, taken from each
`gs-<name>` class, so a new section is included by itself) and `leaderboards`. On the phone page they are `party`,
`online`, every GROUPS row (`m-` + the row's name in lowercase with dashes) and `leaderboards`. Each run of rows of
one mode gets that mode's heading, with the count for that run. The order is kept per browser in localStorage
`layout:v1` = `{v: 1, order: [ids], size: {<game folder>: 'big'|'small'}}`, and it is also in account-nudge.js's
synced keys, so the sizes sync with it. `size` is optional (older records without it still work, so no version bump)
and only names the games the player chose; with only sizes saved, `order` is `[]`. Saving from one page keeps the
sizes of games that are only on the other page. Both pages share one list: each page uses the ids it has, and when
it saves, it keeps the other page's ids next to the block they followed. A block the list doesn't name (a new
section, or a panel that hadn't loaded yet when the order was saved) goes to its default place. With no saved order
(or the default order) and no sizes, the page isn't touched apart from the button, and the key is removed. How a
different order is applied: on the Back Room page, the Party, Online and Leaderboards panels move inside
`section.br-games` (`.lay-on`), because the genre sections need its styles. The blocks go there in order, with the
"Want more games?" note after the last games block. If a page has a Daily Puzzles card and it isn't directly above
Puzzles, it gets its own `<section class="gs gs-puzzles lay-daily">`, and Puzzles' count drops "+ daily". On the
phone page, the rows and panels go into `.wrap` before `#lists`. party.js, social.js and leaderboard.js add their
panels after layout.js runs, and social.js moves Online back under Party once. A MutationObserver on the wrap and
the Games section (or `#lists`) puts any block that lands out of place back in order before the next paint. It only
moves elements that are out of place, so it doesn't loop with news.js's own observer.

**The row of game types** (`.gs-nav` on the Back Room page, `.gnav` on the phone page) isn't a block of its own in
the editor: it belongs to the games. In the default order it stays where the page has it, at the top of the games,
which is already under Online. In a player's own order it goes right above the first games block that comes after
the Online panel, so it is never above Online or Party while there are games below them (before, it stayed at the
top of the page, above Party and Online). If the player has put every games block above Online, or the page has no
Online panel, it goes right above the first games block. Nothing about the saved record changed, so saved orders
load as before and only the row of game types moves. The home page's `reveal()` copy is the default HTML, so
layout.js rearranges it there in the same way.

**The tabs** (December 2026): what a tab does (picking, the bubble, the keys, remembering, `#tab=` links) is
`tabs.js`, shared with the phone and Daily Puzzles pages; layout.js's `tabs()` only tells it how to show a Back Room
section (`.is-off` on the others), keeps each tab's count and keeps `window.BackRoomTabs.pick(id)` working. In the
home page's copy, where `reveal()` doesn't load tabs.js, layout.js fetches it from its own folder (`withTabs()`) and
shows the remembered section until it arrives. On the phone page the bar is the page's own (its script builds it and
calls tabs.js); a custom order still works with it, because the tabs hide a type's rows by `data-mode` wherever they
are, and the editor's bars take each type's colour from kit.css. Nothing is stored online by this file.
