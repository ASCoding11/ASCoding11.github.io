# news.js

`e63334287a3deaa3/news.js` · [All notes](../../README.md)

What's new (Back Room), laid out like a newsstand. It sits under the page header, above the Party panel, on the Back
Room page and the phone page (one `<script defer>` in each page's `<head>`; the home page's `reveal()` also loads
it).

**The nameplate:** What's new with the unseen dot, a dateline (the issue as Vol. 2 · No. 26 from the latest version,
leaving out a fix's last number, today's date and how many entries are new), ← → arrows (hidden where the block is
under 560 px wide, where you swipe instead) and All updates.

**The rack:** a row of magazine covers that scrolls sideways and snaps to each one (drag it with a mouse, swipe it,
use the arrows, or ← → while a cover has focus), with a hairline under it showing which part is in view.

**What gets a cover**, only the big news: a new game, an update to a game (a `feature` about a game with a card on
the page, or a tile on the phone page, whose name `tileName()` reads from its `<strong>`, or on a daily puzzle's
tile from the line under its tagline, leaving out the "En inglés" tag: named in its `tags`, as "Game name:" at the
start of its title, or in its title; `gamesIn()`), and a teaser (`soon`; all teasers share one cover). Bug fixes,
small tweaks and site-wide news never get one. One cover per game: while a game is less than `NEW_DAYS` (7) days old
its launch leads its cover ("All new"), after that its newest update does, and its other entries join that story
under "Also new in <game>" (the newest `MORE`, 4, then Every update), so a busy week for one game doesn't fill the
rack; an update about several games (Replay clips) gets a cover of its own. Up to `SLIDES` (8) covers, newest first;
the first is the lead, twice as wide where the block is 720 px or wider.

**A cover** is mostly picture: the game's `preview.jpg` (the 1920 × 1200 screenshot on its card; up to three side by
side for a story about several games), zoomed in past most of its HUD and printed like a poster in CSS (a wash of
the cover's colour at the top, a light leak in a corner, a dark fade with halftone dots at the foot, film grain),
with the game's name at the top (two joined, "Flood Crew & Leaf Sweep"; `mastOf()`, shrunk to fit by `fitMast()`),
or Back Room on a new game's cover, whose headline is already its name, and on stories about no game or three or
more, and the issue line (No. 2.21 · Dec 1, or No. 2.21 · Just in) on top, a yellow "New game!" starburst on a
launch, and at the foot the kicker (All new, Update, Coming soon; the game's name is only added after it when the
masthead says Back Room), the headline and one line from the start of the entry's first point. The headline is a new
game's name, else the entry's `cover` line (2–4 simple words that say what's new at a glance: New levels added!,
Redesigned characters, Harder than ever), else its title less a leading "Game name:", which moves up into the
kicker; `fit()` sizes it to fill the width without passing about a third of the cover's height, again when the size,
the fonts or the language change. Each game always gets the same two colours (`PAL`, picked from its folder name). A
cover uses the entry's own `img` instead when it isn't a phone thumbnail (a teaser's poster), the phone thumbnail
when a `preview.jpg` is missing, and a `NEWS_ART` drawing when there's no picture at all. The phone page and the
home page's copy load the same `preview.jpg` files as the Back Room page's cards (the first two covers at once, the
rest when scrolled to); phones and ordinary screens get the smaller `preview-1280.webp` copy (see faster-opens.md).

**In brief**, always the last slide: the newest `BRIEFS` (8) entries that aren't any cover's story, as a newspaper
column on newsprint, as many lines as fit whole, each opening its own story, and Every update (the full list).

**Finding each entry's game** goes through hundreds of entries, so the page's cards and tiles are listed once
(`cardsNow()`) and each name is looked up in that list, until the rack is up. `BackRoomNews.entries[i].art` is worked
out when read. `fit()` measures In brief's lines in one go before hiding any. All three are there to keep the page from
freezing on phones: don't measure and change the page in turns, or search it once per entry.

**The story:** a cover or a brief opens in a dialog over the page (full screen on a phone, with the picture on top):
the picture, the same kicker and headline (under a cover line, the entry's plain title as a subhead, Smarter monster
then It hunts every hall, left out when the two share a word, like Tougher jobs over Tougher jobs, fewer hints;
`wordsOf()`), the date, every point (the first with a drop cap), the keywords, the rest of that game's news, and a
row of buttons that stays at the foot: a big Play button for each of its games (up to three; it closes the story and
opens the game in the page's game layer through `window.BackRoom.openGame` when there is one, otherwise it's a plain
link to the game's folder), the entry's own `link`, and Next story (an arrow on a phone; ← → also step through the
stories). Esc, the × or a click outside closes it and puts focus back where it was; the page behind doesn't scroll
while it's open. With reduced motion nothing drifts, wobbles or slides.

**All updates** opens every change as a card per release (kind badge, title, the new games' chips, snapshots, tags,
bullets), grouped by day, five days at a time (`PAGE`), or fewer once those days hold ten cards (`CARDS`; a day is
never split, so a busy day doesn't make a very long list), with Show older for the rest.

**Colours and words:** the nameplate, In brief and the dialogs take the page's CSS variables (`--panel`, `--ink`,
`--display`…), so they suit the light Back Room page and the dark phone page; the covers bring their own colours.
The Spanish for the words around the entries is in news.js's `BackRoomLang.add` list; the entries' own Spanish is in
`news-es.js`, loaded only while Spanish is on (it sends an `nws:es` event when it arrives, and the covers redraw). A
dot on the nameplate marks entries this browser hasn't opened yet, and their covers say Just in (localStorage
`news:seen`, the latest entry's date and version once any story or the list has been opened); nothing is stored
online. The strip before the covers (a reel of one update at a time, a "New games!" row of chips and a spotlight row
with a ×) is gone.

**The drawings:** `NEWS_ART` in news.js is a small set of our own illustrations drawn in code as inline SVG, all in
one style: a flat miniature of the part of the site that changed (a page, the Back Room's panels, What's new itself,
a phone, an account card, a shop, the partner banner, a frame-time trace, the Online panel, a leaderboard, a rank
badge, Hot right now, a replay, a mended line of code, drawn curtains for a teaser, a game card, and a release-notes
sheet for anything else), in fine lines on a ground tinted with the kind's colour. Their colours come from the
page's variables, so they suit the light and dark pages, and they have no words, so they need no Spanish. `artOf()`
picks one: the first of `ART_RULES` that matches the entry's tags (leaving out broad ones like Back Room or Phone,
which say where, not what), then its title, then its points, then those broad tags, and last its kind; `ART_MORE`
swaps in a closer drawing of the same place (the home page with the wing). So an entry with no picture gets a
fitting drawing by itself; if one gets a poor one, improve the rules rather than the entry.
`BackRoomNews.entries[i].art` names the drawing each entry would get. A cover shows one only when it has no picture:
a teaser without its own, or a game whose `preview.jpg` and thumbnail are both missing. The open list shows only
real pictures. The changelog is the `NEWS` array at the top of the file, newest first. An entry can carry
`link: {text, href}`, a link to another page of this site shown under its bullet points (the Marketplace entry uses
it; only paths starting with one `/`).

**When your pull request changes something players will notice, add an entry at the top of `NEWS`:** `{date:
'YYYY-MM-DD', version: '1.7', title: 'A few words', kind: 'game', games: ['Deepword'], items: ['One plain sentence
per change', …]}`, with `date` the day it went live, `kind` `game` (a new game, shown as "New game 1.7"), `feature`
(a new feature or big update, "Update 1.7") or `fix` ("Bug fix 1.7.1"; there is also `soon`, a teaser, described
below), and `games` (optional) the names of brand-new games in the entry, as on their cards; each opens the Back
Room folder named like the game in lowercase with dashes (`'Melon Merge'` → `melon-merge/`), or write
`'Name:folder'` when the folder is named differently. Leave `games` out for updates and fixes.

**Every update to a game and every teaser also gets `cover`, the headline on its cover:** 2–4 simple words that say
what's new at a glance, smooth and upbeat, never a sentence and never a pun players have to work out
(`'New levels added!'`, `'Redesigned characters'`, not `'Battle Royale characters get real builds'`;
`'Harder than ever'`, `'Smarter monster'`, `'Instant replay'`), without the game's name (the kicker above it says
Update · Battle Royale) or a full stop (`!` is fine), 32 characters at most, with its Spanish in `news-es.js` like
every other line. The plain `title` still says what changed: it's the line In brief, the card's title in the list
and the subhead in the story. A new game's cover shows the game's name, so a `game` entry needs no `cover`, and
fixes and site-wide changes go In brief, where the title is used. Two optional fields make entries easier to notice:
`img`, a snapshot or a list of up to three, as a plain path inside the Back Room folder (use the game's phone
thumbnail, `'m/thumbs/<folder>.jpg'`; anything else, such as `http:` or `../`, is ignored, so every picture comes
from the site), and `tags`, up to four short keywords (`['Battle royale', 'Up to 30 players', 'Build']`, 28
characters each at most). A cover shows its games' own `preview.jpg`, so an update needs no `img` (one that isn't a
phone thumbnail, like a teaser's poster, takes the game pictures' place on its cover); the open list shows each
card's snapshots and tags, and a tag that names a game with a card files the entry under that game.

**Spotlight:** `SPOTLIGHT` (under `NEWS`) puts one game's story first in the rack, as the lead cover, for `days`
days from `from`, with its own kicker and two or three keywords (the last one: "New battle royale" Battle Royale, 21
days from 9 November 2026, so it has ended). Set `SPOTLIGHT` to `null` for none. The strip before the covers had a ×
that hid the spotlight in this browser (localStorage `news:spot` = the spotlight's `from|folder`); such a record
still hides the spotlight it was for, and is removed once that spotlight has ended or a different one is set.
`window.BackRoomNews` also lists each entry's `cover`, `img` and `tags`, the current `spotlight`, and the rack's
`covers` and `briefs`.

**The partner banner:** news.js also draws one partner banner under the What's new block, full width, on the Back
Room page, the home page's copy and the phone page. **To change it, edit `ADS` (under `SPOTLIGHT`), one entry per
banner (at most two; today one, Flux Preformance):** `on`, `name`, `strong` (optional: a part of the name drawn in
bold, `'Pre'` for Flux **Pre**formance, like its logo), `line` (one short line in our own words, 60 characters at
most; longer is cut), `button`, `href` (an `https://` address; anything else switches the banner off), `img` and
`alt`, `art` (the drawing shown when there's no picture: `'candy'`, `'car'`, `'video'` or `'youtube'`; never a
company's logo, except `'youtube'`: YouTube's own red play-button icon, drawn unaltered, which YouTube's brand
guidelines allow on a link to a YouTube channel), and four colours (`bg`, `ink`, `btn`, `btnInk`, as hex);
`on: false` hides a banner.

**It follows the theme:** by default a banner takes the page's own colours (`--panel` for its card, `--ink` for its
text, the Back Room's maroon `--br-a` for the button, or the page's `--accent` on the phone page), with the card
shape of the game cards (`.nws-ad-th`), so it matches Dark, Light, no seasonal look and the holiday look (which
tints `--panel` and turns the maroon blue) by itself; the four colours are then only fallbacks. `theme: false` on an
entry keeps its own four colours instead. The partner's photo is shown as it is. (Google ads in the games, once
their `AD_SLOT`s are filled in, are drawn by Google inside their own frame, so the site can't recolour them.) Two
banners sit side by side when the row is 1,000 px wide or more, stacked otherwise. `BackRoomNews.ads` lists them
(`BackRoomNews.ad` is still the first). Now: Flux Preformance (the company's own spelling, a play on "pre"), protein
overnight oats that haven't launched yet ("Protein overnight oats in five flavours. Not out yet."), with a Reserve
now button linking to `https://fluxpreformance.com/`, where you reserve the founding price with your email and buy
nothing yet (company, product, spelling and link checked on its own site on 27 Nov 2026; fluxperformance.com, spelt
the usual way, is not theirs). The banner is a single link with **no "Sponsored" or "Ad" tag** (the owners'
decision, 27 Nov 2026: it's a partnership), opened in a new tab with `rel="noopener sponsored"` and
`referrerpolicy="origin"` (the partner sees the site's name, never the hidden page's address), with the accessible
name "<name>: <line> <button> (opens in a new tab)". It is not an ad network: no script, tracker or cookie, and
nothing is requested from the partner's site or any other until someone clicks. Where it sits: under the What's new
block in `#news` (`.nws-row` > `.nws-cols`: the block, then `.nws-ads`), so the sign-in nudge sits under both. It's
a CSS inline-size container: 520 px wide or more, the photo fills the left half and the name, line and button sit on
the right; narrower (phones upright), the photo is on top and the button spans the width. A teal rule runs along its
top, and its cream background is the photo's own, so the photo has no edge.

**The picture:** `flux-oats.webp` (960 × 510, about 58 KB) is the brand's own group photo of its five flavour
pouches with a hand holding the brown one, supplied by the owners and cropped to the pouches; it replaced
`flux-oats.png`, which is gone. With no `img` (or a missing file) the banner shows a small drawing made in code in
the banner's colours (`AD_ART` and the others, our own drawings). To use a different picture, save one the partner
has agreed to inside the Back Room folder (wide, about 960 × 510; a `.jpg` or `.webp` under about 120 KB) and set
`img` and `alt` (what it shows); only plain paths inside the Back Room folder are used. `window.BackRoomNews.ad` is
`{name, href}` or `null`.

**The teaser:** an entry of kind `soon` hints that something is on its way without saying what. All teasers share
one cover in the rack, "Coming soon" on dark violet with the newest teaser's picture and no issue number (a teaser
still has a version, for the dot); in the open list each is a card with a violet edge and its picture. Now:
"Something is coming" (1.29.16, 17 November 2026, so the next entry is 1.29.17), with `news-soon.jpg` (1120 × 700,
twice the size the other news pictures are shown at, about 42 KB): a line-up of flat black shapes, four figures and
two cars, under a glowing question mark on a dark stage, drawn in code for this entry (our own simple outlines, not
copies of anything in the games). Its words tease and never tell: no names, no dates, nothing about what it is. It
is the one exception to the rule below that nothing hidden gets an entry; take it out (and the picture) when the
real news goes in. A new game or big feature bumps the minor number (1.6 → 1.7); a fix-only release adds or bumps a
patch number (1.7 → 1.7.1 → 1.7.2). From the winter update (the first entry published on or after 27 November 2026)
the numbering restarts at 2.01 and counts up the same way with the middle number always two digits (2.01 → 2.02 …
2.09 → 2.10, fixes 2.01.1, 2.01.2); older entries keep their 1.x numbers. Several entries can share a day. Write the
items for players, in your own words, and leave out anything private or admin-only. The text is shown as plain text,
never as HTML. The history before the strip existed (1.0 on 13 October 2026 to 1.6) was written from the merged pull
requests, one entry per day. Gridpop, 2048, Stackfall and Melon Merge went live on 23 October without an entry, so
theirs ("Four puzzle games") was added afterwards with no version number, which is allowed for an entry like that
(it shows as just "New game").

**The November 2026 catch-up:** by 17 November about fifty merged pull requests had gone out with no entry, so ten
were written in one go from the merge history, each checked against the code: seven dated 17 November (Battle
Royale, the three new daily puzzles, Tumble Trials, Backrooms, the avatar editor, the Leaderboards and public
parties, above the two Shell Crackers entries of that day, which have no version) and three dated 16 November (the
graphics passes, a round-up of Escapade, Asteroid Run, Rampline and Edit layout, and one entry of small fixes). They
are numbered 1.29.5 to 1.29.14 with patch numbers although most are features, because 1.30 was already given to the
holiday entry dated 27 November (which stays hidden until then) and every entry since 14 November has counted up
under 1.29; the next entry before 27 November is 1.29.15, and after the holidays the numbering goes on from 1.30.
Two stale entries were taken out at the same time: Hivefix (1.23, retired a day later for Patchwork Tower) and the
first Lunge Line entry (1.17, which described arenas the Lokop rework removed). Taking an entry out is safe for the
dot (a browser whose saved key is gone falls back to counting the entries dated after it); changing the `date` or
`version` of an entry that stays is not, so leave those two fields alone on old entries. Nothing that is switched
off or hidden behind a `?name=1` switch gets an entry until it is on for everyone.

**Entries from pull requests** don't edit `news.js`: each pull request adds one file to `e63334287a3deaa3/news/`
(format in the README there), the `whats-new.yml` check validates it, and after the merge `whats-new-publish.yml`
(running `.github/scripts/news.js publish`) gives it the next version and the day's date (New York time), puts it at
the top of `NEWS` with its Spanish in `news-es.js`, deletes the file and pushes to `main`. That keeps open pull
requests from conflicting on the top of `NEWS`.

**Archived games** (`GONE` in news.js, a list of folders next to `gamesOf()`): an entry that names one in `games`
keeps its text, but that game gets no "All new" cover, Play button or New game chip (it was added in December 2026
for the eight games archived then and covers every archived game); add a folder there when a game is archived. A
puzzle cover on the Back Room page is found by its `<h3>` too, so an update about a puzzle whose folder is named
differently (Sudoku in `ninefold/`) gets its own cover there, and a phone tile's name is its `<strong>`.
