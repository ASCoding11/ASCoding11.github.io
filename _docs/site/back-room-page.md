# Back room page

`e63334287a3deaa3/index.html` · [All notes](../../README.md)

`e63334287a3deaa3/index.html` and `e63334287a3deaa3/games.css`: the Back Room page. **One card for the live
panels:** in the page's own order Hot right now, Fastest climbing, Playing now, Party and Online (each drawn by its
own script) are joined into one card with a hairline between the parts, by a few rules at the end of games.css that
only apply while they are direct children of `.wrap` (the phone page has the same rules in its `<style>`); a custom
order from Edit layout keeps them as separate boxes.

**Card rows** are as tall as their own cards (`grid-auto-rows:auto`), and a wide card's text sits in the middle of
its column with Play right under the tags, so there's no dead space under short cards. Under the header, the What's
new strip, the Party and Online panels, the games come in one `<section aria-label="Games">` (leaderboard.js puts
the Leaderboards right after it, and the home page's `reveal()` copies this first `<section>` into the home page, so
everything the games need is inside it). The last thing in the `<header>` is the Turkey Week switch
(`data-turkey-switch`, filled in by `events.js` and shown only during the event; see `events.js` below): the one
switch for every game's Thanksgiving look. The page reads, top to bottom: What's new, Playing now, Party, Online,
then the games (playingnow.js puts its panel right above the Party panel). Because the games are a few
screens down, the header has a **Jump to the games ↓** button (December 2026) that scrolls to the game types bar
(`.gs-nav`); its handler is inline on the button, so the home page's copy of the header has it too, and its Spanish
is in `es.js`.

**The partner banner:** under the What's new strip is one full-width partner banner (Flux Preformance), drawn by
news.js (see its paragraph below for how to change it or switch it off). **The look** is the home page's:
`games.css` starts with `@import url("/pages.css")` and `@import url("/e63334287a3deaa3/kit.css?v=…")`, so the Back
Room page and the home page's copy are near-black with white type and Inter Tight headings (dark unless Light is
picked), and its accents are UChicago maroon and Princeton orange (`--br-a`, `--br-b` and their text shades
`--br-a-t`, `--br-b-t`, defined in `kit.css`, the look the phone page and the Daily Puzzles page share: see
`kit.css` and `tabs.js` below). While a seasonal look is on, `seasons.js` puts `data-season` on `<html>`, and in
winter `kit.css` turns the two accents into a deep blue and an ice blue. The last tab is **the Archive** (December
2026; `section.gs-archive`, tab `data-go="gs-archive"`, `data-tone="i"`): every archived game as a compact list that
scrolls inside its own box, filled by `archive.js` (see below); the page never starts on it. At the top of the games
are **the game-type tabs** (`<nav class="gs-nav" role="tablist">`): one pill-shaped bar with thirteen tabs,
Favorites, New, All, the nine game types and Archive (`<button role="tab" data-go="<the section's h2 id>">`, an
icon, the name and a count layout.js fills in from the cards) and a bubble (`.gs-bub`) that slides to the open tab,
in the type's colour (Cars, Party and Sports maroon, Shooters, Puzzles and Fighting orange, All, Parkour and Arcade
white, like the home page's tabs). All thirteen fit without scrolling from about 770 px up (under 1240 px the names
show without their icons, favorites.js); below that the bar scrolls sideways. Only the open type's section shows, so
only its pictures load: the others have `.is-off` (in the HTML every section but Cars starts with it, and a small
inline script right after the sections opens the linked or remembered tab before anything is drawn; then layout.js
keeps it up with `tabs.js`, the bar shared with the phone and Daily Puzzles pages). The pick is remembered between
visits in localStorage `br:tab` (it was kept for the visit only, in sessionStorage, until December 2026, and such a
pick is carried over once), Cars by default. On the Back Room page itself `#tab=<type>` in the address
(`#tab=puzzles`) opens that type, and the address follows the tabs (`history.replaceState`, and only while the
address has no other `#` in it); the home page's copy leaves the address alone, since its `#` is for invites. Arrow
keys, Home and End move between tabs. While the game search has text in it, every section shows (a `:has()` rule in
`games.css`), so results from all types appear together. The live panels stay full width above the games at every
window size: a 340 px column beside the games on wide windows was tried in December 2026 and taken out, because an
open Online list made that column screens long and left the games side empty.

**Version tags:** the Back Room page, the home page's `reveal()` and the phone page load `games.css`, `layout.js`,
`social.js`, `news.js` and `seasons.js` with `?v=<date>` on the end (and `tabs.js`, and `kit.css`, which games.css
imports and the phone and Daily Puzzles pages link, with the same tag; layout.js fetches `tabs.js` itself in the
home page's copy, with its tag written in layout.js). A second change on the same day adds a letter
(`?v=20261225a`). ascoding11.com tells browsers to keep CSS and JavaScript for 4 hours (a Cloudflare setting, not
something in this repo) while pages are fetched fresh every time, so a change to the page and its CSS together can
show the new page with the old CSS. When you change one of those files together with the page's markup, change its
`?v=` in all three places.

**All games** (`section.gs-all`, December 2026) is every game A to Z in small tiles with buttons for how you want to
play (online with friends, solo, two on one computer, co-op, daily); it has no cards of its own: gamesearch.js fills
it (`data-allgames`) from the cards on the page, so a new game shows up by itself, and the page never starts on it.
Then nine sections, **most played type first, and inside each the most played game first** (hours across all players
from the Leaderboards data, counted on 13 Nov 2026: Cars 294 h, Shooters 159 h, Parkour 68 h, Party games 66 h,
Puzzles 61 h, Arcade 15 h; re-count now and then from the admin page's play-time list and move sections, buttons and
cards to match): **Cars** (Slipstream, Boostball, Rampline, Rumble Karts), **Shooters** (Shell Crackers, Backrooms
1v1–4v4, Battle Royale, Blockstorm, Sky Duel, Long Hunt, Stormrig), **Parkour** (Updraft, Tumble Trials, Turbo Trail, Spire, Asteroid
Run, Escapade), **Party games** (Chromaflage, Props vs Hunters, Showdown, Puffer Party, Scribble Live), **Puzzles**
(eleven puzzle covers: Deepword, Trivium and nine daily puzzles; then Smooshery, Stackfall, Melon Merge, 2048, Gridpop; the
fifteen least played puzzles came off the list on 18 Nov 2026 and four more on 10 Dec 2026, of which Poopdle and
Forkful came back on 15 Dec 2026, see below; Forkful sits after Hunch)

**Sports** (Rimshot, Glidepuck, Sandspike, Blitzline, Pitchside, Fastbreak, Putt Putt, Golf Tour), **Fighting**
(Thunderwake, Smash Dudes, Lokop, Bed Battles, Tank Duel, Sumo Duel, Groundbreaker), **Arcade** (Slither Snake, Geometry Run, Halfsky, Tower
Defense, Leaf Sweep, Flood Crew; Tidewick, Patchwork Tower and Flickerwood were archived on 10 Dec 2026) and
**Horror**. Sports and Fighting were split out of Arcade in December 2026, when it had grown to 18 games (Putt Putt
came over from Party games). Each game is in exactly one section, besides All, Favorites and New, which hold copies.

**Puzzle covers** (`.pz-wrap` > `.pz-grid` > `<article class="pz">`, one full-width item at the top of Puzzles'
`.gc-grid`; small tiles until December 2026): each is one link straight to the puzzle, a cover in the game cards'
style: the puzzle's picture (`.cv-shot` from `kit.css`: its phone thumbnail `m/thumbs/<folder>.jpg`, with `srcset`
adding `<folder>/preview.jpg` where the cover is big on a sharp screen; `width`/`height` 560 × 350 so nothing
shifts, lazy-loaded) with its name across it (`.cv-name`), and under it what the puzzle is in plain words ("Guess
the 5-letter word", `.pz-t p`), because the names alone don't tell new players what the games are. The `<h3>` with
the name is kept for screen readers, the search, typed addresses and What's new, but isn't drawn. Three across on
computers, two on tablets and phones; a cover that has to be wide to keep the rows even gets its picture on the left
from 561 px. A new daily puzzle gets a cover here (and one on the phone page) as well as its `DAILY_GAMES` entry.
Deepword and Trivium are covers too, not cards (their links carry the `data-invite` their Play buttons had, so
invite links still open them).

**Puzzles taken off the list (18 Nov 2026):** the fifteen puzzles with the least all-time play time in the
Leaderboards data (added up like the admin page's play-time list, from a read of 17 Nov). Mainstream, Thereabouts
and Yardstick, launched that day, don't load stats.js and so couldn't be measured; they were kept (their tiles come
last). Boxed doesn't load it either and came off the Back Room lists anyway, unmeasured rather than proven unplayed.
The fifteen lost their tile here, their row in the phone page's `GROUPS` and their `DAILY_GAMES` entry (moved to
`RETIRED` on the Daily Puzzles page): Unfurl, Sleight, Outline, Scout Report, Teamsheet, Deadline Day, Crossbar,
Overland, Journeyman, Stat Duel, Back Four, Boxed, Crosslet, Top Bins and Quartets. Their folders, saves, boards,
phone thumbnails and What's new entries are untouched, so old links, bookmarks and saved progress still work, and
Boxed is still a public game on the home and Web Development Projects pages. Fourteen of them (every one but Boxed,
which is still a public game) were then archived for good in November 2026: see Archived Back Room games below.

**Four more (10 Dec 2026):** Fourcast, Warmer, Poopdle and Forkful came off the list and were archived the same day,
together with the arcade games Tidewick, Halfsky, Patchwork Tower and Flickerwood (the owner's call, from the bottom
of the admin page's play-time list): see Archived Back Room games below. To bring one back, put its cover back here
(copy it from the git history), its row back in `GROUPS`, and for a daily puzzle move its line from `RETIRED` back
into `DAILY_GAMES`; then update the counts (`.gs-n`, the type button, the intro). Under the Puzzles cards, a small
tab (`.gs-ask.gs-ask-sm`, in the section's colour) asks "Miss a puzzle we took away, or want a new one?" with a Tell
us button (`data-feedback-open="Puzzles: "`, which starts the suggestion box with that text; see `feedback.js`).
There is no big Daily Puzzles card any more: the line above the covers (`.pz-h`) has today's progress
(`#dailyToday`) and a link to the Daily Puzzles page (`daily/`), which has every listed daily puzzle and the streak.
**The page rests under an open game (December 2026):** a game opened from here runs in a layer over the page and shares
its thread, so anything still moving underneath takes time from every game. `openGame` on the home page and
`ownOverlay` in party.js put `game-open` on `<html>` while the layer is up, and a rule in `games.css` pauses every
animation in the page's header, sections, main and footer (toasts and dialogs added straight to `<body>` still move);
the phone page does the same with `body.playing`. seasons.js stops its snow by itself. An endless animation on this page
should only change `transform` or `opacity`: the Online dot's ring (`gc-live`) used to animate its shadow, which kept
the browser restyling and repainting the cards 60 times a second, about a sixth of the main thread under every game.

The puzzle covers aren't game cards, so Edit layout's sizes leave them alone. Each section is a
`<section class="gs gs-<name>">` (`gs-cars`, `gs-shooters`, `gs-parkour`, `gs-partygames`, `gs-puzzles`,
`gs-arcade`; not `gs-party`, because layout.js names a section's block after its class and `party` is the Party
panel) whose heading has an icon, a one-line subtitle and a count (`.gs-n`), and its own colour (`--gs-c`, set per
section in `games.css`). Each game is a launcher card, `<article class="project gc">`: the screenshot dressed as a
cover (`<a class="shot">` with `preview.jpg`, a genre badge, `.gc-genre`, and
`<span class="gc-cover" aria-hidden="true">` holding the game's name again: `games.css` crops the screenshot in past
the game's on-screen numbers, grades it, fades it into the type's colour at the bottom and sets the name large
across it, so the `<h3>` below is kept only for screen readers, the search and typed addresses), the name in an
`<h3>`, one short line (`.gc-blurb`, about 55 characters so it fits two lines), two or three chips (`.gc-chips`: the
first, `class="on"`, says how it's played online, such as "Online · up to 12"; only true things, such as Bots or
Solo too), a `<details class="gc-more">` whose "i" button shows the longer description and feature list over the
card, and the Play button (`.actions .btn.primary`, with `data-invite="<prefix>"` for online games, which the home
page's invite links look for).

**Even rows:** every section's rows end flush (never four cards then one), worked out by layout.js (see its
paragraph below) from the number of cards actually showing, so it stays even when a game is added, when the search
hides cards and with a player's own order and sizes. `games.css` only sets the most columns each grid may use at
this width (`--ev-max`: 4 on computers, 3 from 880 to 959 px, 2 on tablets and phones, 1 at 330 px and under; the
puzzle covers 3, then 2 from 879 px); layout.js picks the columns a section uses (`--ev-cols` on its `.gc-grid`) and
which cards are wide (`data-ev-w`: two columns with the picture on the left, or a whole row in a grid of two,
picture on top on phones). `class="project gc wide"` (computers and tablets) and `pw` (phones) only say which games
should be big if that keeps the rows even, usually each section's most played: Parkour Updraft and Tumble Trials,
Party games Chromaflage, Props vs Hunters and Showdown (Chromaflage is also `pw`), Arcade Slither Snake and Lokop
(Slither Snake is also `pw`). On the 13 Nov counts that gives, on a computer: Cars and Shooters three across (the
first game wide, then a row of three), Parkour two rows of four, Party games 2 wide over 1 wide + 2, Puzzles one row
of four (under three rows of three puzzle covers), and, since December 2026, Arcade 1 wide + 2 / four / four.
Nothing needs changing when a game is added; to change which games are big by default, move `wide` / `pw`. Before
layout.js runs (or without it) the grid uses `--ev-max` columns and the `wide` / `pw` cards. A small script at the
end of the Back Room page fills the `#dailyToday` span above the puzzle covers with today's progress (how many daily
puzzles are done and the streak, read from the `daily:<slug>` records, `daily-hub:days` and `deepword:days`; "done"
counts only puzzles with a cover, the streak counts every record) and puts a "✓ Done today" label (`.cv-badge.ok`)
on the cover of each puzzle finished today; both stay hidden in the home page's copy, which doesn't run that script.
The styles are in `games.css`, linked from inside the Games section rather than the `<head>`, so the home page's
`reveal()` brings them along; they only build on `site.css`'s colours and fonts and are scoped to `.br-games`, so
the other pages that use `site.css` don't change. At most four cards across on computers, three on small laptops,
two on tablets and phones (fewer where that keeps the rows even). To add a game, copy a card into the right section
(with its `.gc-cover` name, the same as its `<h3>`), update the section's game count (`.gs-n`) and the intro's game
count, and give it its chips. A brand-new game can wear a small orange "New" pill inside its genre badge and a "New
· …" chip (inline styles on Battle Royale's card); take them off once it's no longer new. A new daily puzzle doesn't
get a card: it goes in `DAILY_GAMES` on the Daily Puzzles page and gets a puzzle cover (above). The home page's game
layer (and the phone page's frame) let the Daily Puzzles page open its games inside the same layer, and close it
when a page links back to the Back Room itself. Under the games, a "Want more games, or have an idea?" note has a
Tell us button (`data-feedback-open`, which feedback.js handles), and under it, inside the same note (so Edit layout
keeps it last), the small "Ask for a game back" form (`<div data-bring-back>`, filled in by feedback.js; see
`feedback.js` below).
