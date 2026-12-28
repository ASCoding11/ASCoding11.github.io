# Home page

`index.html` · [All notes](../../README.md)

the home page. **Layout** (the "Editorial" look, December 2026; third pass 27 December, after Arjun said "Make it
just look more sleek": the same layout and motion in black and white with one orange, see **Look**; this version,
28 December, puts the study tools and 3D places first, see **Learning first**): the shared top
bar; a hero laid out like a cover (`header.hero`): the logo above the name in very large type (see `logo/`), the
line "Study tools, 3D places, engineering & games", a "Study tools" button (`#learnGo`, to `productivity/`) and the "Install
app" button with a line about offline use (see `install.js`), all in `.hero-copy`; the live wind tunnel (`#aero`)
with its caption strip (`.aero-bar`); a row of six pictures headed "Learn and explore" (`.hero-play`), as smooth
cards; a ring of lettering that turns (`.hero-seal`); and two lines of names rolling sideways on a band of the ink
field (`.hero-roll`).
The header is a grid. **On a phone**, or any screen up to 860 px wide or taller than it is wide, it has one column:
the wind tunnel fills the cover from under the top bar, from edge to edge, with no box or ground of its own, and
`.hero-copy` lies over the upper part of it (they share the grid's first row), so the smoke runs behind the name;
under the text the cover goes on for 216 to 260 px of open air (the grid's second row), where the three shapes
start; then the caption strip, the cards as a row to swipe, and the band. **On a computer** the text is the
left column and the wind tunnel a plate in the right one, running off the right edge of the window, with the cards
(six across) and the band under both; the header can be taller than the screen. The text is either wholly
inside the wind tunnel's box (phones) or wholly outside it (computers), never half over it (see **The wind
tunnel**). Under the hero the grounds make a black-and-white rhythm, in full-bleed blocks: the three tabs with their
panels (Web applications, Engineering, Experiments) on the ground colour; the Games band on the ink field; the
trailer row on the ground (a still from the film with a 56 px ink disc and a ground-coloured triangle sitting half
over its right edge, and "Watch the trailer" beside it); the Outreach row (`.hm-give`, see `outreach/`) on the
ground too; and the footer on the ink field, down to the bottom of the page.
In the markup that row (`nav.hero-play`) comes after the wind tunnel and its caption strip, which is their place on
the page on phones and computers alike, so the Tab key goes down the page in order.

**Learning first:** the cover's row is three study tools and three 3D places in turn (Docket, Colosseum, Handwriting,
Pyramids of Giza, Boxed, Eiffel Tower), each a plain link with its page's own preview picture, then "All study tools"
and "All 3D places" (`.hp-more`). The rolling band names the tools and places in solid letters, then engineering and
the games in outline. The games are still plainly on the page, further down: the Games band (`.br-door`) holds "Play
games" (`#playGames`, which opens the Back Room at its games), the six games that play in one tap (`.gm-play`, the
same cards in the band's colours) and the link to every game. `#brOpen` is in the markup but hidden; the old `#new`
address shows it in place of Play games. `reveal()` hides `.br-door`, so keep everything about games inside it.

**Look:** an inline `<style>` in the `<head>`. Black and white, one orange, one clean typeface, smooth surfaces;
the airflow is the only picture on the cover. **Colours:** two neutrals and one accent. Light (which is also Auto):
a cool ground (`--ground` `#F6F7F9`), a white raised surface for cards and bars (`--panel`), near-black ink (`--ink`
`#0A0E17`; `--ink-2` `#566072` for secondary text, 5.9:1 on the ground; `--ink-3` only for small marks), hairlines
that are the ink at 10% (`--line`; `--line-2`, at 22%, for the outlined button and the round controls), and one
orange. The orange has two tokens: `--spark` (`#FF6A00`) for marks, lines, the glow and the Play disc, and
`--spark-ink` (`#C24A00`) wherever it is text on a light ground, because the pure orange is only 2.7:1 there;
`--accent` and `--focus` are that darker orange too (4.6:1 on the ground, 4.9:1 on white: theme.js ticks the chosen
theme in `--accent`, and focus rings are 2 px of `--focus`, 2 px off). Orange is used small and on purpose (the 2 px
reading-progress line, the Play button's disc, the dots between the rolling names, the tunnel's fast air, the open
row's timing line, the "%" of the counter, the live dot in the caption strip, focus rings) and never as a ground.
**The ink field** (`--field` `#0A0E17`, with `--field-ink` and `--field-ink-2` for its text: 17.7:1 and 8.8:1) is the
page's dark block: the rolling lines' band, the Games band and the footer, from edge to edge. The smoke lines are
the cover's picture: a cool graphite, a cool blue-grey where the air is slowed, the orange where it speeds up
(`--wind`, `--wind-slow`, `--wind-fast`, hex only; `--wind-w` is their width, 1.9 px, and `--wind-a`, .95, the
strength of the grey ones). **Shapes:** 16 px corners on pictures and cards (the games' pictures, the Engineering
tiles, the trailer's still, the plate on computers), 14 px on the browser frame and the open row of the web apps'
index, pills for buttons, circles for the round controls; nothing else is rounded. One soft, wide, low shadow
(`--lift`) under the games' pictures and the browser frame, in light only. Two gradients: the ink scrim under the
Engineering captions and a faint orange glow pooled under the browser preview (14% at most). **The top bar** on this
page is a translucent bar from edge to edge: the ground at 72% (`--bar`) with `backdrop-filter` behind it and a
hairline under it, drawn on `.topbar::before` so the bar's own box, which the first script measures, is untouched.
It is not fixed or sticky, so nothing passes under it and the blur has nothing to show yet; it has `z-index:7` so
the Sign in and theme menus still open over the cover. The current page's link has a 2 px ink line under it. The
page is light on Auto and on Light whatever the device says
(`--theme-auto:light`; there is no `prefers-color-scheme` rule in the page's own CSS, and its default tokens, in
`:root:has(.hero)`, name every colour `site.css`'s dark block sets, so that block changes nothing here). Dark gives
the second set of tokens (`:root[data-theme="dark"]:has(.hero)`): the same page on a near-black ground (`#07090F`)
with near-white ink (`#F3F5F9`), the white logo, the orange as `#FF7A1A` (7.6:1, so there it may be text), the main
button near-white with ink text, the smoke in light colours, no shadows (the games' pictures get a 1 px hairline
instead), and the ink field as the slightly raised surface (`#0F131C`) with a hairline above and below
(`--field-line`). **Type:** Geist, a variable grotesk from Google Fonts (weights 400 to 700, one file), as `--head`
for every heading, name and numeral and, on this page only, as `--body` too (set in `:root:has(.hero)`, so the Back
Room gets IBM Plex Sans back); the app list's numbers stay IBM Plex Mono. The name is weight 640 with -.045em
tracking, section headings 600 with -.03em; small labels are in sentence case. Two `@font-face` stand-ins at the top
of the `<style>` (Arial, resized) keep the layout still while Geist loads; their numbers were worked out from the
font file's own letter widths. After the stand-in the fallback list names Inter Tight, then the system fonts: on a
device without Arial (most Android phones) Inter Tight is therefore fetched as the stand-in. The same `<link>`
asks for Inter Tight because the Back Room's headings are set in it and, when the Back Room opens on this page, that
link is the only place it comes from. Every rule is
scoped: its selector either only matches elements inside `header.hero`, `section#work` or the home-only bands, or
starts with `:root:has(.hero)` / `body:has(.hero)` (or `.js-in:has(.hero)`), so the styles switch off by themselves
once the Back Room opens on the page (the top bar's glass, the footer's ink field and the body's missing bottom
space are under `body:has(.hero)` for that reason: the top bar and the footer are shared with the Back Room;
`reveal()` replaces the page's first `<header>` and
`section[aria-label="Sections"]`: keep those two as direct children of `.wrap`, and keep `<script>` tags out of
`.wrap`).

**The rolling motion:** everything on the page arrives by rolling, and almost all of it is CSS. **On load**, with
CSS alone (the block "rolling in" near the end of the `<style>`, inside `prefers-reduced-motion: no-preference`): the
logo rises, the name's letters roll up one after another, 55 ms apart (`roll-ch`), then the line, the buttons, the
offline line and the games row rise (`roll-rise`); all done in about 1.5 seconds. For that the name is written in the markup one letter a
`<span class="ch">` (`--i` is its turn), inside `<span class="roll-w" aria-hidden="true">`, and the `<h1>` carries
`aria-label="ASCoding"`. It is in the markup, not split by a script, on purpose: a class added by a script at the
bottom of the page arrives after the first paint on a phone, and the name would show, vanish and then roll in. The
letters are inline-blocks with nothing between them, so the name takes the room plain text would (less its kerning);
the mask is a `clip-path` on `.roll-w`, not `overflow`, so the baseline doesn't move. These animations fill
backwards: each thing is held back only until its turn and always ends as it is drawn without them, so nothing can
stay hidden, with or without scripts. **The script** (the second inline script at the bottom of the page, right
after the first; about 130 lines) does five things. (0) Before anything else it passes a tap on the ring on to the
Play games button (see **The ring**); that is the one thing it does with "reduce motion" on. (1) It puts `.roll-js`
on `<html>`; the CSS starts the two rolling lines and the scroll-linked pieces only under that class. With "reduce
motion" on it does nothing else, and with no scripts the page simply shows finished and still (the ring's lettering
still turns: that is CSS). (2) It splits the Games band's "Games" into
letters the same way as the name (and would split the name too if it were ever written as plain text again). (3) It
turns the Outreach row's "10%" into digit columns (`.od-col` holding `.od-end`, the digit itself, unseen, for the
width, and `.od-strip`, the digits it rolls through, `--k` steps of 1.3em); it rolls when the row comes into view
and always ends on 10%. (4) One listener for `scroll` and `resize`, run at most once a frame, writes custom
properties: `--p` on `.roll-prog` (the 2 px orange reading-progress line fixed to the top of the window; it is in
the header so it leaves with it), `--r` on `.hero-seal` (the scroll's share of the ring's turn, a fifth of a degree
for each px scrolled, until the header is out of sight), `--x` on `.hero-roll` (the rolling lines' extra slide, a quarter of the scroll, up
to 480 px, which makes them visibly speed up as you scroll; `.roll-track` carries it, the endless loop is a CSS
animation on `.roll-loop`, 68 seconds for the first line and 72 for the longer second line, and `.hero-roll.off`
rests the loop once the lines are out of sight; each line's names are in the markup twice and a set is never
narrower than the window plus 520 px, so no gap can show), `--p` on `.web-stage` (the browser preview starts tipped
back 10 degrees and rolls upright as it comes from the bottom of the window to its middle) and `--py` on each
Engineering tile (its picture drifts up to 18 px against the scroll, see **The pictures and loading**). Where things
are on the page is measured only when the layout may have changed (resize, fonts, a change of tab, the page's height
changing); the scroll itself reads only the scroll position. **Sections rolling in:** the first script's
IntersectionObserver still adds `.on` to each `.rise` block (and `.js-in` to `<html>`); the CSS makes the block's
direct content rise 28 px while a mask opens from the top (`roll-in`, 800 ms). The block itself is never hidden,
only what is in it, so its box is always there to be observed. In the panels it is each heading, row and tile that
rolls, a list's rows 60 ms apart, and because showing a panel (`display:none` to block) starts CSS animations again,
the rows roll in at every change of tab (the first script's tab code now only fades the new panel; it used to slide
it in sideways). In the Games band the band stays and "Games" rolls up letter by letter, then the sentence and the
button rise. As a safety the rolling script adds `.on` itself to any `.rise` that is well inside the window, or once
the page is at its end, and checks once more 2.5 seconds after loading, so content can never stay hidden. It stops
for good on `home:gone` (listeners off, the ring's too, the frame cancelled, `.roll-js` removed). **The ring**
(`.hero-seal`, in the header, before `.roll-prog`; its classes still say "seal" because until 27 December it was an
orange seal, and the rolling script was left as it was): a see-through circle, 80 to 92 px across on a phone (72 px
on a screen under 700 px tall) and 92 to 116 px on a computer, with "Study tools · 3D places · All free ·" in ink on
a circle (an SVG `<textPath>`, Geist 500, 10 px on a 92 px ring) and, in its middle, an ink disc with an
arrow in the ground colour. No ground, border or shadow. Its lettering turns once in 24 seconds, always (a
CSS animation on `.seal-spin`), and further with the scroll (`--r`, carried by `.seal-ring`, which wraps it, so the
two add up); the arrow stays upright; with "reduce motion" on it is still. On a phone it is in the cover's top
right corner, beside the logo, wholly inside the screen: its right edge is the column's right edge, 8 px under the
header's top. Its size and place are worked out so that it clears the name's last letter (11 px on a 320 x 568
screen, 22 px on a 390 x 844 one; the sums are in the comment above `.hero-seal`; redo them if the name, the logo or
the top padding changes). On a computer it sits inside the plate's top right corner, 24 px in from the window's edge
and 16 px under the plate's top. It is decoration: `aria-hidden`, not a link, not
focusable, and not a second Study tools button, but a tap on `.seal-disc` is passed to `#learnGo` (`click()`), so
it does whatever that button does. It is outside `.hero-copy` on purpose (the wind tunnel dims its smoke under each
child of `.hero-copy`), so the smoke runs behind its lettering at full strength, and the three shapes are drawn
above it (`z-index:1`), so a shape dragged onto it can still be picked up. When changing any of this, check:
the page with scripts off and with "reduce motion" on (everything shown, nothing moving); that the name still fits a
320 px screen (the sums are in a comment beside `.hero-title`) and that its letters and its `aria-label` say the
same; that no rule hides a `.rise` block itself; that nothing but `transform`, `translate`, `opacity` and
`clip-path` is animated; and that the Back Room still opens cleanly from the Games band (no line left at the top of
the window, no rolling lines).

**The wind tunnel** (`#aero`; the first inline script at the bottom of the page, which holds all of the home page's
own code): a real two-dimensional airflow simulation (lattice-Boltzmann, D2Q9, with a Smagorinsky term to keep it
stable) on a coarse grid of about 17,000 cells on a computer and 9,000 on a phone, drawn on a 2-D canvas as smoke
lines: chains of particles let out at fixed points along the left edge and carried by the air, coloured by how fast
the air is there (a cool blue-grey where it is slowed, a cool graphite at the wind's own speed, orange where it is
squeezed and speeds up; lighter colours in the dark theme),
with brighter streaks riding along them. Three shapes stand in the wind, each a `<button class="aero-shape">` with
an inline SVG drawing, a plain silhouette in one colour (`--shape`): an F1 car, the Tideline satellite and a square
stock-chart tile (its green and red lines are the only colour). The outline the air sees is the drawing itself:
every path marked `data-air`, each filled onto the grid on its own, so overlapping pieces just join and parts
thinner than a grid cell (the satellite's boom and dish) don't stop the air. `DEFS` holds each shape's viewBox size,
its width on a big screen, its turn (keep the satellite's `rot` in step with its `<g>` rotate) and `ins`, how far the
drawing sits inside its own box on each side (re-measure it when a drawing changes). The wind crosses
the screen at 0.34 of its width a second (270 to 540 px a second; `U0`, the speed per step, is 0.12, and the steps
per second make up the rest). The shapes can be dragged with a mouse or a finger, or moved with the arrow keys
(Shift for bigger steps), and the air bends round them; a moving shape pushes the air. The script has two
layouts and picks one in `layout()` by whether `.hero-copy`'s box overlaps `#aero`'s. **On phones** (since 26
December 2026) it does, wholly: the wind runs behind the text. `keep` is the text block's box plus 22 to 26 px, each
child of `.hero-copy` gets a rectangle where the smoke is drawn at about a fifth of its strength (`keeps`, `KD`),
and `place()` starts the shapes under the text's foot, at shares of the open air there (`bh`, the tunnel's height
below `keep`): the satellite 26% down at the right, the car 60% down at the left, the chart 70% down. So the cover
must keep open air under the text: the header grid's second row, 216 px or more (with under about 100 px the chart
would not fit). `.hero-copy` lets the pointer through (`pointer-events:none`; `.hero-app`, the row of buttons, takes
it back) and is above the shapes, so a shape behind the words can still be picked up. **On computers** the text is
the column beside the plate, `keep` stays empty and `place()` takes its second branch, the band layout. Never put
`.hero-copy` half over `#aero`: the script would take the first layout with a text box that hangs out of the
tunnel. `#aero` has no border or padding on any screen, so the box the script measures is the box it draws in (on
computers the plate's hairline is drawn on `.aero::before`, and the plate has 16 px corners on its left side); on
phones it has no ground either, the page's ground shows through. The next sentences describe the wind behind the text. **Where a shape may go**
(`clamp()`; changed 26 December 2026): anywhere in the tunnel, up to 6 px from its edges, measured by the shape's
drawing (`ins`), not by its box. With the wind behind the text that includes behind the name and the line under it,
right up to the top: Arjun asked for the shapes to reach the top of the box, and chose this knowing that a shape slides behind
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

**The tabs** (`.tabs`: a row of the three names over a hairline, with a 2 px ink underline that
slides to the chosen one; the underline is still the element `.tabs-bubble`, placed by the script through `--bx` and
`--bw`, and the old dividers, the `<i>`s, are hidden; a `role="tablist"` with the arrow, Home and End keys): the chosen tab is not written to the
address, because any short `#word` after this page's address is read as a game invite code. *Web applications* lists
the web apps as an index beside a browser-window preview, which follows the row under the pointer or with keyboard
focus and otherwise steps through them every 5 seconds. Each row's number is a plain IBM Plex Mono figure in secondary ink; the open row
(`.on`) is a card: the raised surface with 14 px corners and a hairline, its name in ink, and a 2 px orange line
along its top that fills over the 5 seconds (the rows reach 14 px past the column on each side so the card has room
round the words; every row has a see-through 1 px border, so opening one moves nothing). The preview is a browser
frame with 14 px corners, a hairline and the one soft shadow, standing on the ground, with a faint orange glow
pooled under it (`.web-stage::before`, one radial gradient). *Engineering* is a grid of four
project pictures (Joukowsky Dynamics, Tideline, Harvest Steps, Project Daedalus) and Applied Robotics as a drawn
tile with no photo. Each picture is a screenshot of its project's page, menus and all, so `--w --h --cx --cy` on its
tile say which part to show, and the picture is sized so that part always covers the tile and the menus never
appear.

**The pictures and loading:** the eight pictures in these two panels are each project's `preview.jpg` (Hype Cycle
Exchange: `preview.png`; all 1920 × 1200), each with two WebP copies in the same folder, `preview-1280.webp` (1280 × 800)
and `preview-1920.webp`, both at quality 85 (the full-size copy is about half the original's size, the smaller one
about a quarter). They sit in a `<picture>`, so the browser picks the smaller copy wherever it is sharp enough for
the screen; each `sizes` says how wide the picture is drawn at each screen width (the Engineering ones are drawn
wider than their tiles, since they're zoomed in, so if that grid's layout changes, change its `sizes` too), and the
JPEG or PNG is only for browsers without WebP. While the rolling script runs, each Engineering picture is drawn 12%
larger still (`--zh:1.12`) and slides up to 18 px (5.6% of its tile's height at most) against the scroll, through
the separate `translate` property, so the crop's own `transform` is untouched; the extra size keeps that slide inside
the part chosen to show, so the menus still never appear. The `sizes` were left as they were: the larger drawing
still picks the same copies. When a preview is retaken, make its two copies again (for example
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
was a "coming soon" card with a countdown to the new year (in the git history). The globe is a dark ball with grey
land whatever the theme, so it sits on an ink disc (the raised surface in the dark theme) with a 1 px hairline ring
8 px outside it (`.sites-globe::before`, `--disc`; the ring is two spread shadows). When a page is added to the site,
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
Each is a smooth card: the picture with 16 px corners, no border and one soft, wide, low shadow under it (in the
dark theme a 1 px hairline and no shadow), and under it the name (Geist 600, 17 px) with the type in secondary text
at the right end of the same line. A pressed card's picture shrinks to 98%. They are a row to swipe under the cover
on a phone or a tall screen (it snaps; a card is 64vw wide, at most 300 px, so one and a half show; the files are
560 px wide) and six across under the text and the wind tunnel on a computer (179 px each at most; the row is a
grid there and cannot scroll sideways; the cards are too narrow there for one line, so the type sits under the
name). While a game is opening (`aria-busy`) its picture dims and three dots roll in at the right end of its caption (on a phone in place of the type; they are laid over the caption, so nothing moves). A click plays the game right there (`data-play` is its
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
that is light because it sits on a dark button or picture has to be named there, because paper drops the background.
It also shows everything that was waiting to roll in (the hidden states are undone there by name), prints the ink
fields (the Games band, the footer) as white with dark ink (the tokens are reset there), gives every filled mark (the
two solid buttons, the Play disc, the trailer's disc) a white ground with an ink edge, and leaves out the ring, the
rolling lines, the reading-progress line and the preview's glow.
