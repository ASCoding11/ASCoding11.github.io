# pages.css

`pages.css` · [All notes](../../README.md)

the look of the public pages beyond the home page. Loaded straight after `site.css` (before the page's own
`<style>`) by Web Development Projects ("Web Apps" in the top bar since 25 Dec 2026, to keep the bar short on phones), Productivity, Engineering Projects, Marketplace, About, Outreach, Contact,
Terms, the page-not-found page (`/pages.css`), Docket, Prompted, Project Daedalus and the Docket, Prompted, Boxed
and Hype Cycle Exchange guides. It matches the home page: the same top bar with the logo (see `logo/`), Inter Tight
headings in sentence case, mono labels with an orange dot, rounded cards, white main buttons and orange accents.

**The notch (December 2026):** `site.css` gives `body` side padding of 16 px or the phone's own side margins
(`safe-area-inset-left/right`), whichever is more, so no page's words are under it sideways. My replays has the same.

**Two shades:** the pages the top bar opens and the footer pages (About, Outreach, Contact, Terms, page not found)
use the home page's own colours exactly (`--ground` #08090B, flat, no glow, and #08090B as the browser bar colour);
if the home page's colours (`:root:has(.hero)` in `index.html`) change, change them here too. Pages inside a project
(Docket, Prompted, Project Daedalus and the four guides) have `data-look="project"` on their `<html>` tag and get
the same look on charcoal grey (`--ground` #1B1D21) with a faint maroon and orange glow at the top, a little
different from the home page. A new page inside a project gets that attribute; a new top-level page doesn't. Like
the home page, these pages are dark unless Light is picked in the theme switch: Auto and Dark both give the dark
version (`:root:not([data-theme="light"])`, whatever the device is set to), and Light gives the home page's light
colours, or a light grey inside a project (`:root[data-theme="light"]`). It only changes colours, type, corners and
spacing; each page's layout still comes from `site.css` and its own styles. It points `--display` at Inter Tight, so
a page's own headings that use `var(--display)` follow (write new ones in sentence case, without
`text-transform:uppercase`). These pages load Inter Tight, IBM Plex Sans and IBM Plex Mono from Google Fonts, not
Big Shoulders. A new public page that uses `site.css` should load `pages.css` and that font line too. Boxed and Hype
Cycle Exchange have the same grey look written into their own styles (see their entries); the Back Room and every
game keep their own looks.

**Heading levels (December 2026):** headings never skip a level, because screen readers list them as an outline. On
Web Development Projects, Productivity, Engineering and Explore the title is `h1`, each card's name `h2` and the
steps inside a card `h3`; Prompted's three steps are `h3` under their `h2` too. `site.css` and `pages.css` style
`.body h2` like `.body h3` and `.step h3` like `.step h4`, since the Back Room's cards and the Marketplace still
use the older tags. A new card or step takes the level its page already uses, never one picked for its size.

**No jump when the web fonts arrive (December 2026):** `site.css` starts with stand-in fonts ("Plex Sans Fallback",
"Inter Tight Fallback"): the device's own Arial, resized to take the same room as the web fonts, so text keeps its lines
when the real ones load. They cover only letters and punctuation (`unicode-range`), so arrows and symbols still come from
the device's own font. Keep each one right after its web font in `--body` and `--head`. Text widths in `site.css`,
`pages.css`, the home page, Outreach and the Marketplace are in `em`, not `ch`: `ch` is the width of a "0" in whichever
font is showing, so a box set in `ch` changed width when the font loaded. In IBM Plex Sans 1ch is 0.6em, and in Inter
Tight 600 it is 0.63em. Pages with other fonts (Canvas Wrapped, Firsthand, Handwriting) keep their own widths.

**Jump list (December 2026):** Web Development Projects and Productivity each have a row of links under the intro
(`<nav class="jump">`, using the `.related` cards), one for every project on the page, because each page is over three
screens tall and only the first project showed. Each `<article class="project">` has an `id` the link points to. When you
add, rename or remove a project there, change its link too. On a screen 640 px wide or less it shows names only, two
across.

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
