# Boxed

`boxed/` · [All notes](../../README.md)

Boxed, a competition math game with real AMC 10 and AIME problems: a Daily five, Practice, and live multiplayer
games (Firebase, same project and Firestore rules as Hype Cycle Exchange; games are stored in `games` with
`kind: "math"`). The page holds only contest names, problem numbers, official answers and a topic tag per problem
(Algebra, Geometry, Number Theory, Counting & Probability); the problem text is loaded from the AoPS Wiki API while
playing (it asks `artofproblemsolving.com/wiki/api.php` and `wiki.artofproblemsolving.com/wiki/api.php` at once
(6-second limit), stops asking for the rest of the visit if both are blocked, and if a contest page can't be read it
loads that problem's own page; it reads both the older page layout and newer MediaWiki layouts that wrap sections in
`<section>`; failures are logged to the console as `Boxed: AoPS Wiki load failed`). If the wiki doesn't answer, AIME
problems (not AMC 10) load from public Hugging Face datasets through `datasets-server.huggingface.co`
(`gneubig/aime-1983-2024` and `di-zhang-fdu/AIME_1983_2024` up to 2024, `AI-MO/aimo-validation-aime` for 2022–2024,
`MathArena/aime_<year>_<I|II>`, `MathArena/aime_<year>` and `math-ai/aime<yy>` for 2025 on); a row is only used when
its answer matches Boxed's key, the LaTeX is drawn with KaTeX (loaded from cdnjs only when needed), `[asy]` diagrams
are replaced with a link to AoPS, and full results are cached in localStorage as `boxed.hf1.<contest>`. When a
problem can't be shown, the sheet links to it on LIVE by Po-Shen Loh first (`liveURL`:
`past-contests/amc10/<year><A|B>` or `aime/<year><I|II>`, with the 2021 Fall contests as `2021C`/`2021D`), then the
AoPS Wiki; Boxed only links to LIVE and never loads its pages.

**Look (December 2026):** the home page's look in the grey used inside projects (the colours, type and pieces of
`pages.css`), written into Boxed's own `<style>`: the page loads neither `site.css` nor `pages.css`, so if their
colours change, copy them here too. It is dark unless Light is picked in the theme switch: Auto and Dark both give
the charcoal grey (`:root:not([data-theme="light"])`, whatever the device is set to, with a faint maroon and orange
glow at the top), and Light gives the light grey version (`:root[data-theme="light"]`), kept plain and high-contrast
for projectors. `/theme.js` loads in the `<head>` before the styles and fills the empty `data-theme-switch` element
at the right of the top bar, beside the Boxed mark (the `.theme-sw` rules keep the page's own button styles off the
switch). Type: Inter Tight for headings, the Boxed wordmark and big numbers (points, timers and leaderboard scores
use tabular figures), IBM Plex Mono for the small upper-case labels, IBM Plex Sans for everything else, and STIX Two
Text for the maths: the problem sheet, the answer bubbles and the revealed answer. The wordmark keeps its box, drawn
in the orange accent (`--accent`: #F58025 on grey, #B45309 on light grey). Answer bubbles are orange rings that fill
orange when picked; after checking, the right answer turns green (`--ok`) and a wrong pick red (`--no`), and the
feedback box is tinted to match. The problem sheet stays white in both themes, because the AoPS Wiki's maths images
are black on a transparent background and would disappear on grey. Hover colours only apply on devices with a mouse
(`@media (hover:hover)`), so a tapped bubble on a phone never looks unpicked.

**Card picture:** `preview.jpg` (1920 × 1200) is the title screen in this dark look, taken wide enough to show all
three ways to play with their buttons; it is the picture on the card, in the home page's preview window and the
share picture of the game and its guide, and `e63334287a3deaa3/m/thumbs/boxed.jpg` is the same picture at 560 × 350.
Retake both if the look changes, and make its WebP copies (`preview-1280.webp`, `preview-1920.webp`, which the home
page shows; see `index.html`) again.

**On a phone** (`pointer:coarse`; a computer keeps its own behaviour): Next problem opens at the top of the new
problem (`toProblem()`; Practice starts at the sheet, below its chips), and the browser may not shift the page when
the problem text arrives late (`overflow-anchor:none` on `#solo`). The AIME typing box sits at the bottom of the
bubble grid, right above the button, and `aboveKeys()` scrolls Check answer (or Lock in answer in a live game) above
the number keyboard while someone types. Enter in the box checks the answer in the Daily five and Practice only; in
a live game the button is still the one way to lock in.

A live game document is written by the host: `cleanState` makes every number in it a number before it is drawn, and an
answer counts only with a time the server set. A new field that is drawn goes in there too.
