# Trivium

`e63334287a3deaa3/trivium/` · [All notes](../../README.md)

Trivium (Back Room), a trivia game: a Daily ten, Quick play by category, Survival, a 60-second Blitz, and live
contests (Firebase, same project and Firestore rules as Hype Cycle Exchange and Boxed; contests are stored in
`games` with `kind: "trivia"`; the host's screen grades answers and writes scores, players only write their own
answers; invite links go through the home page as `#tv-<code>`). The question bank is in
`e63334287a3deaa3/trivium/bank/`, one file per category; each row is
`[difficulty 1–3, question, right answer, three wrong answers, fact]`. Questions get a stable ID from a hash of
their text, so editing a question's wording makes it a new question. To add a category, add a file and a `<script>`
tag for it in its `index.html` (and a color in `CAT_COLOR`). Keep every question and fact in your own words, and
avoid facts that go out of date (current office-holders, records likely to be broken).

**The notch:** `.wrap` keeps at least the phone's own side margins (`safe-area-inset-left/right`), so the answers' letters are never
under it sideways.

**Pause.** Every solo game with a clock has a Pause button beside Quit (P on a keyboard), and leaving the app pauses it too. The clock stops and the question is covered. On Resume `pauseSolo()` moves `qStart` and Blitz's `endsAt` on by the time away. Live contests have no pause.

**On phones** the solo game keeps the question in view by itself: `toQuestion()` scrolls to the question when it starts and
`toAfter()` to the verdict, Next and the fact after an answer. Under 480 px tall (sideways) the top bar, clock, question
and answers are slimmer so all four answers fit on one screen.

**Turkey Week** (`../events.js`, November 15 to 26, 2026): `bank/thanksgiving.js` adds a seasonal Thanksgiving
category (33 questions, id `tgv`) only while the event is running. It is kept out of the usual daily draw
(`DAILY_IDS`), so no other day's Daily ten changes; on Thanksgiving Day (`TG_DAY`, 2026-11-26) all ten daily
questions come from it. There is no off switch here, since it is a category you choose, not a look.

**Basketball** (`bank/basketball.js`, id `bsk`, added December 2026; NBA, WNBA, college, international, rules and
history) works like any other category in Quick play, Survival, Blitz and live contests, but is also left out of
`DAILY_IDS`: the daily draw shuffles that list, so adding a category to it would change every day's Daily ten,
including one a player is halfway through. To put a new category into the Daily without that, it would need a start
date (include it only for days from then on).

**Spanish:** `es.js` has its words (lang.js), category names included; text built in code goes through `TR()`.
Questions, answers, facts and player names are English by design, kept out of translation (`data-noi18n`), with an
"En inglés" tag on the logo; contests still store only answer indexes and names, so Spanish and English screens
share a contest.

**Online** (December 2026; Trivium, Boxed and Hype Cycle Exchange do these the same way, so change one and look at the
others):
- **The clock.** `endsAt` is the host's own time. Every other screen works out how far its own clock is from the host's when
  a question opens while it watches (`setClock`, `gap`), so a phone that is a minute off still counts down right. A phone
  that came in the middle doesn't know yet, and never locks the answers by itself.
- **The host's screen runs the contest.** When time is up it waits 1.5 seconds for answers still on their way, then `grade()`
  asks the server for everybody's answers (never its own copy, which is behind after a lost signal or a locked phone). With
  no connection it tries again every second. Somebody who let the last two questions go by is waited for only half the time.
  A question opened with no signal gets its full time from when it really opened.
- **Lost signal:** `sent()` and the metadata of the contest's own document drive the site's "Connection lost. Reconnecting…"
  notice (`netkeep.js`). When the host's screen is gone, players read that they are waiting for it.
- **What others write is never trusted as it is:** `readGame`, `readPlayer` and `picked` turn it into numbers, text and
  answers 0 to 3 before anything uses it. Two people with the same name show as "Ben" and "Ben 2" (`named`).
- **Reads:** Firestore bills for every document every phone reads. Only the host's screen (and everybody in the lobby)
  listens to the whole list of players; the others listen to the contest and their own document, and get the standings from
  `scores`. With 30 players a question was about 1,000 reads that way, and is about 180 now.
- Contests are never deleted. The tests are in `.claude/scripts/online/tests/other.mjs`.

**Looks:** `locker.js` (see `pagelooks.js`) draws avatars, avatar frames, themes, buzzers, badges and win effects;
the avatars, frames and badges themselves are in `tiles.js`
(`TriviumTiles.tile(ctx, size, {avatar, frame, name}, t)` and `badge()`), drawn from code at any size, some of them
moving. A theme sets the page's own colour names (the list at the top of its `<style>`) and paints a backdrop; the
four answer colours are the game's in every one, so A to D look the same on everybody's screen. A buzzer is a sound
made in code that plays as you lock in an answer; right or wrong follows a moment later. The page's side is the
`LOOK` object in `index.html`: every hook on it is empty until the Locker is there. In a contest a player's looks
travel as `lk` in their own player document (written by itself with merge, never waited for, checked against the
live rules in December 2026), the host's screen plays the buzzers of players whose answers have just come in, and
the winner's own win effect plays at the podium. Solo, the effect plays for seven in ten, a new best, or ten right
in Survival or Blitz. Test hooks: `__tv` (a solo game, and a contest that never leaves the page).

**Loading:** the question files and Firebase are at the end of the `<body>`, right before the game's script, so a slow phone
shows the menu first (they were in the `<head>`, and the page stayed blank until all of them had arrived). A new category's
file goes there too. `earlytap.js` keeps a tap made on the menu in the meantime.

**What a solo game saves, and when.** The daily ten count at the tenth answer (`countDay`), not at See results, and they count for the day they belong to (`solo.date`): ten begun before midnight and finished after it keep the streak. Survival and Blitz keep a new best at the answer that makes it (`keepBest`), so closing the page loses nothing. The menu shows a streak only while it is alive, that is when the last day played is today or yesterday (or tomorrow, for a player who has flown west). Keys: `trivium.daily.<date>`, `trivium.streak`, `trivium.best.survival`, `trivium.best.blitz`.
