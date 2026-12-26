# Home page

`index.html` · [All notes](../../README.md)

the home page. **Layout** ("Blueprint", December 2026: the page is an engineer's drawing sheet and the wind tunnel is
the figure drawn on it): the shared top bar with a 1 px ink rule under it; a hero that fills the first screen; one
tab bar with three panels (Web applications, Engineering, Experiments); a Games band; a trailer row (`.hm-film`) and
an Outreach row (`.hm-give`, see `outreach/`); the footer as a bordered strip. The hero has three parts. The *title
block* (`.hero-copy`) is a bordered box whose cells are divided by 1 px lines: the logo and the name side by side (see
`logo/`), the line "Engineering, games, productivity & experiments", the "Play games" and "Install app" buttons
filling two cells side by side (see `install.js`), and the line about offline use. The name, the line and the button
row must stay direct children of `.hero-copy`, because the wind tunnel's script walks them. The *row of six games*
(`.hero-play`) has the heading "Games to try" and six plates, each a picture over a caption strip with the game's name
and type. The *wind tunnel* is "Fig. 1": tick marks along its top and left edges, and `.aero-bar` as its caption strip
under it ("Fig. 1", a small lamp that is orange while the wind runs, the caption and the two buttons). On a phone, or
any screen up to 860 px wide or taller than it is wide, the order is title block, games row (it swipes sideways),
then the figure in a 1 px frame (at least 280 px tall, 46% of the screen's height where there's room), so the games
are in the first screen and the top of the figure shows under them. On a computer the tunnel fills the first screen
from edge to edge behind the title block, which sits at the top left (500 to 624 px wide), the caption strip runs
across the bottom of the tunnel and the six plates sit in one row under it. The tunnel is out of the flow there, so
the CSS tells it where to stop: `--play-h` (the games row's height, worked out from the page's width: change it when
the plates' heading, caption or gaps change) plus the 44 px caption strip.

**Look:** an inline `<style>` in the `<head>`. Auto and Light in the theme switch give the light sheet (Prussian-blue
ink `#10294A` on cool white `#F3F6F9`); Dark gives a true blueprint (pale lines on Prussian blue,
`:root[data-theme="dark"]:has(.hero)`: a second set of tokens, not a second design). Auto does not follow the device
here (`--theme-auto:light`). The page ground carries a faint drafting grid (`--grid`: a line every 16 px and a heavier
one every 80 px, four tiled gradients on `body:has(.hero)`); anything that holds a paragraph has a solid surface.
Lettering (the name, headings, labels, buttons) is Barlow Condensed 500/600/700 from Google Fonts (`--head`, with a
resized Arial stand-in, "Barlow Condensed Fallback", so the page doesn't move when the font arrives); reading text is
IBM Plex Sans (`--body`). Corners are square (3 px on free-standing buttons), frames are 1 px ink lines, and there are
no shadows and no gradients other than the grid, the tick rulers and the hatch over a game that is opening. Orange
(`--orange`) is used like a red pencil: the fast air, the lamp, the picked row in the parts list, the "10%" (the
smoke also runs to a dark red, `--wind-slow`, where the air slows). The primary button is solid ink (`--go`), because white on the orange is only 3.4:1. Nothing fades or
slides in when the page loads; the wind tunnel is the only thing that moves, and `.rise` is a 300 ms fade with no
movement. Every large type size is worked out in a comment beside it from the font's real letter widths ("ASCoding"
is 3.384 em in Barlow Condensed 700); redo that sum before changing a size or the font. Every rule only matches the
home page's own elements or is prefixed with `:root:has(.hero)` or `body:has(.hero)`, so
the styles switch off by themselves once the Back Room opens on the page (`reveal()` replaces the page's first
`<header>` and `section[aria-label="Sections"]`: keep those two as direct children of `.wrap`, and keep `<script>`
tags out of `.wrap`).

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
(Shift for bigger steps), and the air bends round them; a moving shape pushes the air. On wide screens the tunnel
fills the hero behind the text, its lines dim behind the text, and a shape can't be dropped on the text; on
screens up to 860 px wide, or taller than they are wide, it is a band under the text. **Where a shape may go**
(`clamp()`; changed 26 December 2026): anywhere in the tunnel, up to 6 px from its edges, measured by the shape's
drawing (`ins`), not by its box. On wide screens that includes behind the name and the line under it, right up to
the top: Arjun asked for the shapes to reach the top of the box, and chose this knowing that a shape slides behind
the words and that a light shape blends into the light name. The text is above the shapes and lets the mouse
through, so a shape behind the words can still be picked up (since the Blueprint look the words sit in the title
block, which is 88% solid on a computer so that a shape behind it still shows faintly). The one thing a shape stays out of is the row of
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

**The tabs** (`.tabs`: drawing-set tabs, three flat cells joined by 1 px ink lines; the chosen one is filled solid
ink by `.tabs-bubble`, which the script slides to the chosen tab's own box; a `role="tablist"` with the arrow, Home
and End keys): the chosen tab is not written to the
address, because any short `#word` after this page's address is read as a game invite code. *Web applications* is a
parts list (`ol.apps`; its first `<li>`, `.apps-head`, only holds the column labels "No.", "Part" and "Type" and is
hidden from screen readers) of the seven apps beside "Fig. 2", a flat framed browser-window preview, which follows the row under the
pointer or with keyboard focus and otherwise steps through them every 5 seconds; the picked row has the surface
colour and a 3 px orange bar, and a thin orange line fills along its bottom edge while the list steps by itself.
*Engineering* is a grid of four
project pictures (Joukowsky Dynamics, Tideline, Harvest Steps, Project Daedalus) and Applied Robotics as a drawn
tile with no photo, each a framed "detail view" with a caption strip under the picture (name, a bordered label, one
line). Each picture is a screenshot of its project's page, menus and all, so `--w --h --cx --cy` on its
tile say which part to show, and the picture is sized so that part always covers its box (the `<picture>`, which is
the tile less the caption strip) and the menus never
appear. *Experiments* is the page's one inverted block (Prussian blue with pale lines on the light sheet, the second
surface on the blueprint).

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
for students who were emailed a code. Beside the list is a grey silhouette globe (drawn pixel by pixel on a canvas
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
They sit on the bottom of the first screen on a computer (the wind tunnel stops above them, `--play-h`) and a
row to swipe under the title block on a phone or a tall screen. A game that is opening (`aria-busy`) has its picture dimmed under a diagonal hatch. A click plays the game right there (`data-play` is its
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

**Printing.** The last block in the page's inline `<style>` prints the home page in dark ink on white, whatever the theme
(it sets every colour token again, so the blueprint's colours never print). Text
that is light because it sits on an ink ground (the open tab, the primary button, the Experiments block) has to be named there, because paper drops the background.
