# Home page

`index.html` · [All notes](../../README.md)

the home page. **Layout:** the shared top bar; a hero that is the first screen: the logo as a crest (a round
patch, see `logo/`), the name in poster-size letters as wide as its column, the line "Engineering, games,
productivity & experiments" on strips of orange tape, a "Play games" button that opens the games, the "Install app"
button with a line about offline use, see `install.js`, a row of six game pictures as stickers, and a live wind
tunnel on its own black board. On phones (under 900 px wide) that is one column in that order, with the crest above
the name and the stickers in a row to swipe; from 900 px it is two columns, the text on the left (the crest beside
the name) and the board on the right, with the six stickers across the bottom. Then one sliding tab bar with three
panels (Web applications, Engineering, Experiments) in one block whose colour follows the open tab; a Games band,
the trailer row and a slim Outreach row (`.hm-give`, see `outreach/`) above the footer.

**Look ("Varsity", December 2026):** an inline `<style>` in the `<head>`: a school-team poster. Auto and Dark in the
theme switch both give a maroon field (`--ground` `#7A0A12`) with chalk type (`#FFF6E5`); only an explicit Light
choice gives the chalk field with maroon and black type (`:root[data-theme="light"]:has(.hero)`, a second set of
tokens, not a second design). Orange (`--orange` `#F58025`) is the second team colour: the main button, the tape,
the Games band, the Experiments block and the open row in the app list, always with black ink (it is only about
4:1 on maroon, so it is never a text colour there). Black (`--black` `#150E0E`) is for 2 px outlines, hard offset
shadows (`--sh`: 4 px on phones, 6 px from 900 px; never blurred), the tunnel's board and the Engineering block.
Corners are 10 px on stickers and buttons and square on colour blocks. Headings, buttons, tabs and game names are
Big Shoulders Display 700/800 in capitals (`--head`; the capitals come from CSS, the words in the markup are in
sentence case); everything else is IBM Plex Sans. No other font is loaded. Two stand-in faces ("Varsity Fallback",
Arial or Roboto Bold resized to Big Shoulders' width) show until the web font arrives, so nothing moves or
overflows when it does. **The name's size** is worked out from the font's own letter widths (the sums are in the
comment at the top of the `<style>`): it is sized from its column with container units (`.hero-copy` is the
container), so it always fills about 96% of the column and cannot run past it; if the name, its letter-spacing or
the crest's size changes, redo that sum. The logo's tiger is orange and its phoenix maroon, so it is never put
straight on maroon or orange: the crest and the small logo in the top bar are the black-lettered logo
(`as-logo-light-mode.svg`) on a chalk patch, in both themes. The top bar and the footer are deep maroon strips
(`#5C050B`) from edge to edge in both themes; the bar sets its own `--ink`, `--ink-2`, `--line`, `--panel` and
`--accent`, which the Sign in button (`account.js`) and the theme switch (`theme.js`) read. On phones the bar's
links stay on one line that slides sideways. Blocks that run from edge to edge (the bar, the sticker row on
phones, the Games band, the footer) use `margin-inline:calc(50% - 50vw)` with matching padding; the page's root has
`overflow-x:clip` so a scrollbar's width can never add a sideways scroll. The game stickers are tilted a degree or
so each way and straighten under the pointer; when the page loads they are slapped on one after another, the only
thing besides the tunnel that moves by itself. Every rule is scoped to the home page's own elements or starts with
`:root:has(.hero)` or `body:has(.hero)`, so the styles switch off by themselves once the Back Room opens on the
page (`reveal()` replaces the page's first `<header>` and `section[aria-label="Sections"]`: keep those two inside
`.wrap`, with the hero as the page's first `<header>`, and keep `<script>` tags out of `.wrap`).

**One font for the Back Room.** The page's fonts `<link>` still asks for Inter Tight, which the home page itself no longer uses: the Back Room's headings are set in it, and when the Back Room opens on this page it brings no font link of its own. The files are only fetched once something is set in the family, so the home page pays nothing for it. Don't remove it.

**The wind tunnel** (`#aero`; the first inline script at the bottom of the page, which holds all of the home page's
own code): a real two-dimensional airflow simulation (lattice-Boltzmann, D2Q9, with a Smagorinsky term to keep it
stable) on a coarse grid of about 17,000 cells on a computer and 9,000 on a phone, drawn on a 2-D canvas as smoke
lines: chains of particles let out at fixed points along the left edge and carried by the air, coloured by how fast
the air is there (red where it is slowed, grey at the wind's own speed, orange where it is squeezed and speeds up),
with brighter streaks riding along them. Three shapes stand in the wind, each a `<button class="aero-shape">` with
an inline SVG drawing, a plain silhouette in one colour (`--shape`): an F1 car, the Tideline satellite and a square
stock-chart tile (its green and red lines are the only colour). The outline the air sees is the drawing itself:
every path marked `data-air`, each filled onto the grid on its own, so overlapping pieces just join and parts
thinner than a grid cell (the satellite's boom and dish) don't stop the air. `DEFS` holds each shape's viewBox size,
its width on a big screen, its turn (keep the satellite's `rot` in step with its `<g>` rotate) and `ins`, how far the
drawing sits inside its own box on each side (re-measure it when a drawing changes). The wind crosses
the screen at 0.34 of its width a second (270 to 540 px a second; `U0`, the speed per step, is 0.12, and the steps
per second make up the rest). The shapes can be dragged with a mouse or a finger, or moved with the arrow keys
(Shift for bigger steps), and the air bends round them; a moving shape pushes the air. Since the Varsity look the tunnel
is a separate black board on every screen size (under the stickers on phones, beside the text from 900 px), so the
script always takes its band layout: `layout()` chooses by whether `.hero-copy`'s box overlaps `#aero`'s, and it
never does now. The code for wind running behind the text (the dimmed lines, `keeps`, `stops`, described below) is
still there and still works if a later design lays the text over the tunnel again; anything in between (text half
over the tunnel) is not supported. The board's outline is a box-shadow, not a border, so the box the script
measures is the box the canvas fills. The caption and the two buttons (`.aero-bar`) share the board's grid cell
and lie along its bottom edge. **Where a shape may go**
(`clamp()`; changed 26 December 2026): anywhere in the tunnel, up to 6 px from its edges, measured by the shape's
drawing (`ins`), not by its box. When the wind runs behind the text, that includes behind the name and the line under it, right up to
the top: Arjun asked for the shapes to reach the top of the box, and chose this knowing that a shape slides behind
the words and that a light shape blends into the light name. The text is above the shapes and lets the mouse
through, so a shape behind the words can still be picked up. The one thing a shape stays out of is the row of
buttons (`stops`: that row's box plus 8 px), because the row takes the mouse and a shape behind it could not be
picked up again; a shape that lands there moves to the nearest free spot. With the arrow keys it hops to the far side
of the row in the direction it was going, so the keys can cross the buttons as a drag can. The text still has one rectangle for each
of its lines (`keeps`, measured with a Range by `inked()`, because the paragraph's own box is as wide as the name),
but since this change they only dim the smoke lines behind the words, and `keep`, the single box round the whole
text block, only sets the starting layout, so the shapes start where they always did. History: until 25 December
one box round the whole text block kept the shapes out, then each line of text did. (`_tests` has no test for this;
a quick check is to drag the satellite straight up over the name: it should reach the top edge.) The two small buttons put the
shapes back and pause the wind. It starts once the hero text's fonts are in (or after 1.5 seconds with whatever font
is showing; if a font arrives later and moves the text, the tunnel is laid out again), not when the whole page has
loaded, so the pictures further down never hold it up on a slow connection. To stay smooth on slow computers the
first steps are timed and the grid is made coarser straight away if they are slow (`probe`), and while it runs,
frames that keep coming slower than the screen's own pace step the quality down (`watch`: level 1 only draws less,
levels 2 and 3 also use a coarser grid and fewer lines; it never goes back up); on a very slow computer the wind
runs slower instead of the page stalling. It stops while off screen or in a hidden tab, after 90 seconds with
nothing touched (any movement starts it again), and for good once the Back Room opens: the last script fires a
`home:gone` event on `window` from `reveal()` and `revealPhone()`, and each of the home page's scripts stops on it.
With reduced motion it works the flow out without showing it, then shows one still picture; a drag runs it for a
moment. `document.getElementById('aero')._aero` holds its numbers (grid size, quality level, cost per frame) for a
look in the console.

**The tabs** (`.tabs`: one chunky outlined bar with the three names and a block that slides
to the chosen one, `.tabs-bubble`, placed by the script from the chosen button's box; the `<i>` dividers are still in
the markup but hidden; the panels' block, `.panels`, takes its colour from `.tabs[data-on]`: chalk for Web
applications, black for Engineering, orange for Experiments; a `role="tablist"` with the arrow, Home and End keys): the chosen tab is not written to the
address, because any short `#word` after this page's address is read as a game invite code. *Web applications* lists
Hype Cycle Exchange, Boxed, Docket and Prompted beside a browser-window preview, which follows the row under the
pointer or with keyboard focus and otherwise steps through them every 5 seconds. *Engineering* is a grid of four
project pictures (Joukowsky Dynamics, Tideline, Harvest Steps, Project Daedalus) and Applied Robotics as a drawn
tile with no photo. Each picture is a screenshot of its project's page, menus and all, so `--w --h --cx --cy` on its
tile say which part to show, and the picture is sized so that part always covers the tile and the menus never
appear. Each tile's caption is a solid black strip along its bottom edge (never under 56 px tall), so the shown
part's middle sits 28 px above the tile's own middle (`top:calc(50% - 28px)`): what that uncovers at the bottom is
behind the strip. If the strip gets shorter than 56 px, lower that 28 to half its height.

**The pictures and loading:** the eight pictures in these two panels are each project's `preview.jpg` (Hype Cycle
Exchange: `preview.png`; all 1920 × 1200), each with two WebP copies in the same folder, `preview-1280.webp` (1280 × 800)
and `preview-1920.webp`, both at quality 85 (the full-size copy is about half the original's size, the smaller one
about a quarter). They sit in a `<picture>`, so the browser picks the smaller copy wherever it is sharp enough for
the screen; each `sizes` says how wide the picture is drawn at each screen width (the Engineering ones are drawn
wider than their tiles, since they're zoomed in, so if that grid's layout changes, change its `sizes` too), and the
JPEG or PNG is only for browsers without WebP. When a preview is retaken, make its two copies again (for example
with Python's Pillow: `im = Image.open(f).convert('RGB')`, then
`im.resize((1280, 800), Image.LANCZOS).save('preview-1280.webp', quality=85, method=6)` and
`im.save('preview-1920.webp', quality=85, method=6)`). The Engineering
tiles give a phone the 1280 copy outright (their first `<source media>`; at least two dots per pixel there), because
their `sizes` alone made it fetch the full-size one. Only the first preview (Hype Cycle Exchange) comes with the
page. The others (their addresses in `data-src` and `data-srcset`) load one ahead of their turn while the preview steps
along on screen, or all at once when a mouse points at the list. The Engineering pictures load once the page has
finished loading and the panels are on screen, or at once when the tab bar is pointed at or touched. So on a slow
connection the first screen gets the connection to itself, and a visitor who taps straight through to Games never
downloads about 670 KB of project pictures (they all loaded in idle moments until December 2026). *Experiments* lists our other sites (Movi,
GeoHistory, Where Have You Been?, The Pantry and Avenue & Me) as plain links to their own addresses
(`ngcoding10.github.io/…` and `avenue-and-me.pages.dev`). They live in their own repos and nothing of them is hosted
here, so updating one needs no change on this site; to add one, copy a row in `.sites-list`. Avenue & Me only opens
for students who were emailed a code. Beside the list, on a black disc so its grey reads against the orange block, is a grey silhouette globe (drawn pixel by pixel on a canvas
from a 720 × 360 land map packed as run lengths in `LAND`, made from the outlines in
`e63334287a3deaa3/geo-data/shapes.js`; it is seen straight on and upright, north at the top and the equator level,
so the land moves straight across as it turns; drag it sideways to turn it). Until these sites were added the panel
was a "coming soon" card with a countdown to the new year (in the git history). When a page is added to the site,
add it to the matching panel here.

**The Play games button** (`#playGames`; changed 26 December 2026): a click opens the Back Room on the page (the phone
version on a phone), like the Games band's button, but already scrolled down to the game search and types.
`landOnGames()` holds that spot for 8 seconds while the panels above are still arriving, and lets go at the first touch,
scroll or key. The link itself is still `play/`, for search engines, new tabs, and when the Back Room can't be fetched.
For its first day the button went to `play/`, a list to read about the games that leaves some of them out.

**The game pictures in the hero** (`.hero-play`; December 2026, so a first visit shows something to play): six games,
picked on 25 December 2026 as the most played and the newest. The first four are the most played game of each of the
four most played types, in the Back Room's own order (Slipstream for Cars, Shell Crackers for Shooters, Updraft for
Parkour, Chromaflage for Party games; that order comes from the play-time count of 13 November 2026, see
`back-room-page.md`, so re-pick after a new count). The last two are the newest games in What's new that have a page
in `play/` and that one person can play straight away, on a phone too (Long Hunt, 21 December, and Blitzline,
11 December). Until then the row was Slipstream, Shell Crackers, Bed Battles, Smash Dudes, Blitzline and Long Hunt.
They are stickers (a chalk card with the picture, the name and the type under it): six across the bottom of the first
screen from 900 px wide, and a row to swipe under the buttons on a phone. While a game opens (`aria-busy`) its sticker
straightens, lifts and its picture dims. A click plays the game right there (`data-play` is its
folder; `openPlay()`, the same as a typed game address), and the link is the game's page in `play/`, for search engines,
new tabs, and when the Back Room can't be fetched. Pictures are `play/img/<slug>.webp`, about 160 KB for the six (the JPG is the fallback), loaded
at low priority. To change one, swap its `<a>`: slug, folder, name and type as in `play/games.json`.

**Invites** (`openInvite()` in the last script; December 2026): an invite link, the home page address and `#<room>`,
opens its game as soon as the page loads, on a computer and a phone, with a short "Opening your friend's game…" screen
over the home page while the Back Room is fetched. Party (`#pt-`) and Aisle (`#xj-`) invites open the Back Room the same
way. If it can't be fetched, that screen says so and offers Try again and the home page; the room is kept, so the Games
band's button still opens it. Until then the room was only held, from when the site needed a code, and friends landed on
the home page with nothing about the invite. An invite or game address pasted while the page is already open only changes
the part after the `#`, so a `hashchange` listener loads the page again.

**The Games band** (`.br-door`): the heading "Games" and a "Take me to the games →" button (`#brOpen`, a `<button>`
rather than a link, so it isn't a crawlable link to the hidden folder), which opens the Back Room on the page
without the code, the same way the code does (`reveal()`; on a phone, the phone version); the band hides once the
Back Room is showing. The code (triple-click the © in the footer) still works too. A share link, the home page
address followed by `#` and the Back Room's folder name (`ascoding11.com/#e63334287a3deaa3`), opens the Back Room
there without the code. The folder name isn't written in the home page's markup, and without the link the code is
still needed. A second link, `ascoding11.com/#new` (made for the old showcase page, and still working), leaves the
home page as it is but gives the Games band a fuller description and three game pictures (a click on them presses
the button), and the button then opens the whole Back Room there, with its Party, Online (chat) and Leaderboard
panels; this happens on phones too (`reveal(html, dir, true)`), because the phone version has no Online panel. It
also loads the Back Room's "Tell us" feedback bar (`feedback.js`) at the top of the page straight away; its "Which
game?" list starts with "The website, not a game" (`game: "site"`) for notes about the rest of the site.

**Printing.** The last block in the page's inline `<style>` prints the home page in dark ink on white, whatever the theme. Text
that is light because it sits on a dark or coloured block (the tunnel's board, the Engineering block, the footer) has
to be named there, because paper drops the background.
