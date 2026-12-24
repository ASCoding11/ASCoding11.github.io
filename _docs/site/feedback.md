# feedback.js

`e63334287a3deaa3/feedback.js` · [All notes](../../README.md)

the suggestion box (Back Room). A small heading, "Add any suggestions or report any errors", over one empty text box
that says "Suggestion here..." at the very top of the Back Room page and the phone page (one `<script defer>` in
each page's `<head>`; the home page's `reveal()` also loads it next to `party.js`, because the home page doesn't run
the Back Room page's `<head>`). Any element with `data-feedback-open` (the Tell us buttons under the games on the
Back Room and phone pages) scrolls to the box and puts the cursor in it, as does `window.BackRoomFeedback.open()`. A
value on the attribute (the Puzzles tab's `data-feedback-open="Puzzles: "`) puts that text in the box first if it's
empty, so the note says what it's about; it's saved as a draft only once they type, a note that is only that text
isn't sent, and the note is stored exactly like any other. Nothing has to be picked first: the box grows and a Send
button appears once it has the cursor or some text in it (up to 1,000 characters; a counter shows for the last 200).
It used to be a bar that opened into a form asking for a kind (Idea or change, Bug, Something else), a game, the
message and an optional name and way to reply; notes from the box are stored the same way with `game` and `kind`
both `other` and the name and reply left empty, so the admin page and the rules need no change. Storage: Firestore
`feedback` (same `rumblekarts` project as the games), one document per note: `uid` (the sender's Firebase account;
the rules require it to match the account that wrote it), `ts` (the server's time), `game` (a Back Room game folder
name or `other`), `kind` (`idea`, `bug` or `other`) and `box`, which holds the message, name, reply field and page
sealed to the admin key (see `adminkey.js` below), so only someone with both admin codes can read them; `game` and
`kind` stay plain so the admin page can filter. Notes sent before sealing was added are plain (`msg`, `game`,
`kind`, `name`, `contact`, `page`, `uid`, `ts`) and still show on the admin page, marked "Not sealed". It writes
through the Firestore REST API with the browser's Firebase account: a Google account from `account.js` if there is
one, otherwise the same anonymous account the games use (it only signs in, and loads `adminkey.js`, when someone
presses Send).

**Nothing is saved until Arjun adds the rules below**; until then Firestore refuses the write and the box says
"Feedback isn't switched on yet" and keeps the message. In the browser it allows one note a minute and five a day
(localStorage `fbk:sent`) and keeps the unsent message, name and reply field (`fbk:draft`, `fbk:name`,
`fbk:contact`); those are manners, not security, so the rules check every field. There's no email fallback, because
no contact address is published on the site. The game list is `GAMES` at the top of `feedback.js`: add new Back Room
games there (the rules accept any lowercase folder-style name, so they don't need changing; the admin page's stats
also take game names from this list). The notes are read and ticked off on the admin page's Feedback tab (the old
`feedback-admin/` inbox has been removed).

**Ask for a game back (December 2026):** feedback.js also fills any element with `data-bring-back` (one at the end
of the games on the Back Room page and on the phone page, inside the "Want more games?" note) with a small form:
"Miss a game we took away? Ask for it back", a menu of the archived games (`ARCHIVED` in `feedback.js`, by folder,
games first, then daily puzzles), an optional "Anything you'd change in it?" box that shows once a game is picked,
and an Ask for it back button. A request is an ordinary note sent through
`BackRoomFeedback.send({ game, kind, msg })`: `game` is the archived game's folder (it passes the rules'
`[a-z0-9-]{1,30}` check), `kind` is `idea`, and the sealed message is `Bring back: <name>`, plus `Changes: …` on the
next line when they wrote some, so the rules need no change. It counts toward the same one-a-minute and five-a-day
limits as the box, and keeps an unsent request in localStorage `fbk:back`. Above it, in the same note, is the **new
game idea** form ("What game do you want us to make?", `mountNew`): a one-line name (up to 200 characters) and an
optional description box under it ("Describe it: how you play, what makes it fun", up to 700; `IDEA` in
`feedback.js`). It sends an ordinary note through `send()` with `game` `other`, `kind` `idea` and the sealed message
`New game idea: <name>`, plus `Description: …` on the next line when they wrote one (`BackRoomFeedback.newPrefix`),
under the same limits, so the rules need no change; an unsent name is kept in localStorage `fbk:idea` and an unsent
description in `fbk:ideadesc`. The note (`.gs-ask` in `games.css`, `.ask` on the phone page) wraps, and
`feedback.js` also wraps any flex parent of the form (`:has(> .brb)`), so both forms always get rows of their own.
The admin page's Feedback tab names the archived games from `ARCHIVED`, puts a "Bring back" badge on these notes and
has a "Bring back requests" choice under Kind (by the message's prefix, `BackRoomFeedback.backPrefix`).
`BackRoomFeedback.send` still takes plain text too (school.js and the shop), filed under `other` as before; an
object's `game` must be in `GAMES` or `ARCHIVED` and its `kind` in `KINDS`, or it becomes `other`. When a game is
brought back, move its row from `ARCHIVED` to `GAMES`.
