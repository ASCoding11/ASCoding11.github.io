# lang.js

`e63334287a3deaa3/lang.js` · [All notes](../../README.md)

English / Español for the whole Back Room (see the comment at the top of the file for the full how-to). Loaded with
one plain `<script>` in the `<head>` of the Back Room page and the phone page (before their other scripts), and by
the home page's `reveal()`.

**The setting:** localStorage `lang:v1` (`en` or `es`); with no key, the browser's language decides (any Spanish →
`es`), so players in Argentina get Spanish without doing anything. It's in account-nudge.js's `KEYS`, `<html lang>`
follows it, and other tabs follow a change.

**The switch:** every empty `[data-lang-toggle]` gets a small EN | ES radio group (the Back Room page has one at the
end of its header, so the home page's copy gets it; the phone page has one next to the theme switch); switching
re-translates the page in place.

**Adding Spanish:** a page or game calls `BackRoomLang.add({ English: Spanish })` with its own words, written in our
own words in Latin American Spanish; `{name}` parts (`'Storm moves in {t}'`) are copied across. Every text node, and
`placeholder`, `title`, `aria-label`, `alt` and `label` (a menu's group headings), whose whole trimmed text matches is shown in Spanish, including text
added later (a MutationObserver), and the English is remembered so switching back restores it exactly. `data-noi18n`
keeps an element and everything in it as it is (player names, chat, word-game answers, HUD text updated every
frame). Text drawn on a canvas or built in code uses `BackRoomLang.t(en, vars)`; `num()` and `date()` format the
local way (`es-AR` / `en-US`); `englishOnly(el)` tags content that is English by design (word games, trivia) with
"En inglés" while Spanish is on. Other scripts can listen for `backroom:lang` on `document`. Nothing is sent
anywhere.

**What has Spanish so far:** the Back Room page, the phone page and the home page's copy of them get their words
from `e63334287a3deaa3/es.js` (every card, the game types, puzzle tiles and notes; the phone page's rows, tips and
frame bar), loaded only while Spanish is on: a small inline loader after the lang.js line loads it at once when the
language is already Spanish, or on the first switch to Spanish, and the home page's `reveal()` does the same once
lang.js has loaded. The What's new entries' titles, tags and bullet points are in `e63334287a3deaa3/news-es.js`,
which news.js loads the same way (when you add an entry, add its lines there too; a line with no Spanish shows in
English). Each shared script adds its own words (news.js, party.js, social.js, playingnow.js, feedback.js,
leaderboard.js, miles.js, avatar.js, seasons.js, layout.js, gamesearch.js, school.js, events.js, account-nudge.js),
as does the Daily Puzzles hub; sentences with a player's name in them are built with `t()` and `{n}` so the word
order follows the language, and what people type is never translated. Game names, the status tiers (Economy,
Business Class, First Class, Private Jet, Captain), award names and track names stay in English; the word puzzles
and Puffer Party get an "En inglés" tag on the Back Room page, the phone page and the Daily Puzzles hub.
cosmetics.js (switched off for now) and its catalogue aren't translated yet.

**Public pages:** `terms/`, `contact/` and `marketplace/` have Spanish too. Each loads lang.js, then `/pages-es.js` (the top menu, the
light and dark button and the footer, the same on every public page) and its own `es.js`. To give another public page
Spanish, add the same three lines to its `<head>`, an empty `<span data-lang-toggle></span>` under the intro, its own
`es.js`, and its folder to the list in `shop/tests/pageses.test.mjs`, which fails on any line left in English.
Most of the Marketplace's lines only show once people are dealing, so `marketpage.test.mjs` walks through a sale in Spanish too.

**Readable everywhere:** the switch takes its colours from the page (`--ink` on `--panel`). Where those two are too close (dark on
dark in Asteroid Run and Sloped, white on white in Updraft) `readable()` in `lang.js` gives the switch a light or dark ink of its own.
