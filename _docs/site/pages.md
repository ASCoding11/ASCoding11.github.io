# pages.css

`pages.css` · [All notes](../../README.md)

the colours and theme of the public pages beyond the home page. `site.css` holds the whole base look (type, floating
top bar, page header, project cards, buttons, reading pages); `pages.css` adds the theme's colours, the touch rules and
printing. It is loaded straight after `site.css` (before the page's own `<style>`) by the home page, Web Development
Projects, Productivity, Engineering Projects, Marketplace, About, Outreach, Contact, Terms, the page-not-found page,
Docket, Prompted, Project Daedalus, the guides and the Back Room's `games.css`.

**Look (December 2026 redesign, "Stage"):** one typeface, Mona Sans (headings `font-stretch:125%`, weight 650 to 760,
letter-spacing about -.035em; no mono type except in code). Surfaces are told apart by fill, not borders: cards 28 px
round, smaller ones 18, inputs 14, buttons fully round (the main one an ink pill, others a `--panel-2` pill). No lines
under headers, no shadows on the dark look, no fade-ups on scroll. Dark colours: ground `#0A0808`, panel `#151112`,
panel-2 `#1F1A1B`, ink `#F5F0EC`, accent `#FF8A1F`, oxblood `#7A0F16`. Light: white, `#F6F3F1`, ink `#120D0D`, accent
`#A84A00`. Small text on `--panel-2` uses `--ink-2`. The `font:` shorthand resets the width, so write
`font:expanded 700 ...` for a wide heading.

**Page header:** `<header class="page-head">` with `<div class="title">` (crumbs, kicker, `h1`) and `<div class="lead">`
(intro, buttons). Title left and lead right from 900 px wide, stacked below. **Top bar:** a floating, blurred pill on one
row; on a phone the links swipe sideways with faded edges and `theme.js` scrolls the current page into view. The label
"Engineering Projects" is "Engineering" in the bar.

**The notch (December 2026):** `site.css` gives `body` side padding of 16 px or the phone's own side margins
(`safe-area-inset-left/right`), whichever is more, so no page's words are under it sideways. My replays has the same.

**Grounds:** all pages share one dark ground. Pages inside a project (`data-look="project"` on `<html>`) get a faint
oxblood and orange glow at the top. Like the home page, they are dark unless Light is picked in the theme switch
(`:root:not([data-theme="light"])`). Boxed, Hype Cycle Exchange, the offline page, privacy and analytics don't load
these files and copy the colours into their own styles, so change them there too.

**Heading levels (December 2026):** headings never skip a level, because screen readers list them as an outline. On
Web Development Projects, Productivity, Engineering and Explore the title is `h1`, each card's name `h2` and the
steps inside a card `h3`; Prompted's three steps are `h3` under their `h2` too. `site.css` and `pages.css` style
`.body h2` like `.body h3` and `.step h3` like `.step h4`, since the Back Room's cards and the Marketplace still
use the older tags. A new card or step takes the level its page already uses, never one picked for its size.

**No jump when the web fonts arrive:** `site.css` starts with a stand-in font, "Mona Sans Fallback": the device's own
Arial resized (measured from the real font, one face per weight range and one for the wide headings) to take the same
room, so text keeps its lines when Mona Sans loads. It covers only letters and punctuation (`unicode-range`). Keep it
right after Mona Sans in `--body` and `--head`. Text widths are in `em`, not `ch`, because `ch` changes with the font.

**Project cards** (Web Development Projects, Productivity, Engineering): a large picture beside the name, a short text,
tags and the buttons; the features and notes are folded into `<details class="more">` ("What's inside"). The `.jump`
row under the header is a slim row of pills, one per project: when you add, rename or remove a project, change its
pill too. **Long reading pages** (`.guide`) are a centred 720 px column; with four or more `h2`s `theme.js` adds a
floating contents list (`.toc`) in the left margin on screens 1220 px and wider (`data-no-toc` turns it off, as on
Daedalus, which has its own list).

**Small links on touch screens (December 2026):** `pages.css` gives the logo, the trail above the title (`.crumbs a`),
a game page's type link (`.kicker a`) and the Marketplace's "Rules and fees" fold-out room to tap that can't be seen,
about 40 px tall, inside `@media (pointer:coarse)`. Links in `.guide` paragraphs, lists and tables get 7 px of unseen
padding above and below, which doesn't move the lines; Canvas Wrapped's footer has its own. The words keep their size and place. A new small link that stands
on its own should get the same.

**Hover and press (December 2026):** every `:hover` rule in `site.css`, `pages.css`, the home page, the study tools and
the `play/` pages sits inside `@media (hover:hover) and (pointer:fine)`, because a phone keeps a hover look on after a
tap until something else is tapped. On touch screens `pages.css` (and the same few lines in the home page, Canvas Wrapped
and Harvest Steps) dims whatever is under the finger with `:active` instead of the browser's grey box, and a quick double
tap on a button doesn't zoom. Write a new hover rule the same way; a new button needs nothing extra.

**Text size on an iPhone turned sideways:** Safari blows up some of a page's text there unless told not to, so `site.css`
sets `-webkit-text-size-adjust:100%`, inside `@supports (-webkit-touch-callout:none)` so it's iPhones and iPads only.
Canvas Wrapped, Harvest Steps, the phone page and Daily Puzzles, which don't load `site.css`, have the same line.

**`<main>`:** everything between the menu and the footer sits in one `<main>` (title included), on these pages and on the
`play/` pages, so a screen reader can jump past the menu. The space above a title comes from `.topbar + header` or
`.topbar + :where(main) > header`; the `:where` keeps it from outranking a page's own header rules (the home page's hero).
The Marketplace doesn't have `<main>` yet.

**Very narrow phones** (340 px and under, such as a folding phone's outer screen): a long web or email address inside
`.guide` text wraps, so the page never slides sideways.

**Printing.** The `@media print` block at the end of `pages.css` prints every page that loads it in dark ink on white, in both
themes, and leaves out the top bar, buttons and pop-up messages. It is print only. Boxed, Hype Cycle Exchange and the
`play/` pages load this file too, so they print the same way. A page with its own colours needs its own print block.

**Project pictures on Web Development Projects (December 2026):** each card crops its wide picture to a tall box
(about 630 x 700), so the picture has to be about 1,200 px wide to fill it. That is why `sizes` says 1200px even though
the card looks half that wide. A Retina screen therefore takes the 1920 px file: Princeton's is
`explore/princeton/preview-1920.webp` (238 KB), and `preview.jpg` (526 KB) is only the fallback and the link picture.

**Numbers:** don't use `font-variant-numeric:tabular-nums` with Mona Sans: its tabular figures have a slashed zero.
