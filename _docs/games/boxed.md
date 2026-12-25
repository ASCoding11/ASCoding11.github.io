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

**Share card:** at the end of the Daily five (Share result) and for a player on a live game's final results (Share
my result; the host gets no button) a small sheet opens with a result card: a 1080 × 1350 PNG drawn in the browser
on a canvas, always dark whatever the theme. `drawShareCard(canvas, d)` draws it from numbers only (Daily: day
number, points, right out of five, the five results as green, red or grey squares with their bands, and the streak
from 2 days up; live: place, number of players, points, number right) and `makeShareCard` waits for the page's own
fonts and turns it into the picture. It shows no names, not even the player's own, and nothing is sent anywhere:
Boxed only hands the picture and the text to the device's own share sheet (`shareSend`, `navigator.share`), a
download (`boxed-<day>.png` or `boxed-live.png`) or the clipboard (`shareCopy`; if that fails the text is shown in a
box to select). The link on the card and at the end of the text is ascoding11.com/boxed (`SHARE_URL`, `SHARE_ADDR`).
The sheet (`shareSheet`, `openShare`, `closeShare`) is built once at the end of `<body>`, outside the screens, so
the live game's screen can be drawn again under it; for the same reason the final results are only drawn again when
they change, and the click on Share my result is handled on `#stage` (`liveShare`). If the canvas can't draw, the
sheet still shares and copies the text.

**Spanish (December 2026):** `boxed/es.js`, loaded in the head after `lang.js`, holds every Spanish line; Boxed follows the site's language setting and has no switch of its own. `lang.js` translates the words on screen as they appear, matching the whole text of each piece (`{name}` patterns for the parts with numbers), so a new or reworded line needs its es.js entry, and a word that must be translated by itself (a topic name) needs its own element. `LT()` is only for the share card's canvas, the share text and the picture's label; the open share sheet is built again on `backroom:lang`. Never translated: player names, team names and game codes (`data-noi18n`), the problem text itself (the sheet gets `data-noi18n` while it holds it), contest names, the Boxed name, and the page's title (the analytics tracker sends it). Nothing translated is stored or sent to the database.

**On a phone** (`pointer:coarse`; a computer keeps its own behaviour): Next problem opens at the top of the new
problem (`toProblem()`; Practice starts at the sheet, below its chips), and the browser may not shift the page when
the problem text arrives late (`overflow-anchor:none` on `#solo`). The AIME typing box sits at the bottom of the
bubble grid, right above the button, and `aboveKeys()` scrolls Check answer (or Lock in answer in a live game) above
the number keyboard while someone types. Enter in the box checks the answer in the Daily five and Practice only; in
a live game the button is still the one way to lock in.

**Online** (December 2026; Trivium, Boxed and Hype Cycle Exchange do these the same way, so change one and look at the
others):
- **The clock.** `endsAt` is the host's own time. Every other screen works out how far its own clock is from the host's when
  a problem opens while it watches (`setClock`, `gap`). A phone that came in the middle doesn't know yet, and never locks
  the answers by itself.
- **The host's screen runs the game.** `grade()` asks the server for everybody's answers, never its own copy, which is
  behind after a lost signal or a sleeping laptop. A problem opened with no signal gets its full time from when it really
  opened. Somebody who let the last two problems go by doesn't hold up closing the answers.
- **Lost signal:** `sent()` and the metadata of the game's own document drive the site's "Connection lost. Reconnecting…"
  notice (`netkeep.js`). A right answer that came after time says so, instead of being called wrong.
- **What others write is never trusted as it is:** `cleanState`, `readPlayer` and `picked` turn it into numbers, text and
  answers (A to E, or 0 to 999) before anything uses it. Two people with the same name show as "Ben" and "Ben 2" (`named`).
- **Reads:** Firestore bills for every document every phone reads. Only the host's screen (and everybody in the lobby)
  listens to the whole list of players; the others listen to the game and their own document.
- Games are never deleted. The tests are in `.claude/scripts/online/tests/other.mjs`.
- A new field of the game document that is drawn goes in `cleanState` too, and an answer counts only with a time the server set.
