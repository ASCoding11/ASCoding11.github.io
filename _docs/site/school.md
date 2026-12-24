# school.js

`e63334287a3deaa3/school.js` · [All notes](../../README.md)

Your school (Back Room page, the home page's copy of it and the phone page). A small box at the end of the page
header where each player picks the school they go to: one button per school plus Not listed, as a radio group
(click, or the arrow keys). The schools are Avenues (New York), St. Andrew’s Scots School (`standrews`, Olivos,
Buenos Aires, Argentina; a bilingual English–Spanish school, so lang.js's Spanish matters there), Aiglon College
(`aiglon`, Chesières-Villars, Switzerland), P.S. 87 William T. Sherman (`ps87`, Upper West Side, New York) and The
Stony Brook School (`stonybrook`, Stony Brook, Long Island, New York), added by hand (to add one, add a row to
`SCHOOLS`: `id`, a short lowercase id that never changes, `name`, `place`, `alt`, other names it's searched by, and
`ror`, its ROR id if the university list below has it too, so it shows once and anyone who picked that row gets the
hand-added one), plus every university and college in the Research Organization Registry, below. The script fills in
every empty `[data-school]` element: the Back Room page has one at the end of its `<header>` (so the home page's
`reveal()`, which copies the header, gets it too, and loads the script after `events.js`), and the phone page has
one at the end of its header. Being in the header, layout.js never moves it.

**Its shape:** with nothing picked it spans the whole column (on a screen 860 px or wider the title, the search and
the choices share one row). Once a school is picked it folds to one small line, the school ("Avenues · New York", or
the Not listed line) and a pencil (`.sch-ed`, "Change school"); the pencil opens the search and choices again and
turns into Done, Esc folds it back, and picking a school folds it. The fold is only drawn (`.picked` / `.editing` on
the box); nothing new is stored.

**Storage:** localStorage `school:v1`, the school's id: a hand-added school's (`avenues`, `standrews`), `ror-` plus
a university's ROR id (`ror-042nb2s44` is MIT), or `other` for Not listed; no key means nothing picked yet. A chosen
university's name, city and country code are kept in `school:row` (`{id, n, c, k}`), so the folded line shows it
without fetching the list; if that's missing (say, a new device restored only `school:v1`) the list is fetched once
the page has finished loading, for that player only. Both are in account-nudge.js's `KEYS`, so a Google account's
save carries it to the player's other devices (visible to other signed-in browsers, like everything in that save). A
school picked since the School board began also goes online for it (below).

**Universities:** `e63334287a3deaa3/schools/universities.txt`, about 30,600 universities and colleges worldwide (2.5
MB, about 0.9 MB as GitHub Pages sends it compressed), from the **Research Organization Registry** (ROR,
https://ror.org), release v2.16 of 19 November 2026, whose data is **CC0** (public domain; no attribution needed,
but it's credited here). It's every active ROR record of type `education`, less the labs, centres and departments
listed under another education record (a branch campus or college with a parent is kept). One line per school,
tab-separated: ROR id, display name, city, country code, a weight 0–9 (how many other ROR records link to it, a
stand-in for how big and well known it is, used to break ties), then up to 4 other names in Latin letters (acronyms
first, like MIT or UCLA, then its names in other languages, then old names). Country names are written by the
browser (`Intl.DisplayNames`), in Spanish when lang.js is.

**The file is fetched only when someone starts using the search** (focusing or typing in the box, or the pencil),
never on page load; until it arrives the box says "Loading every university…" and searches the hand-added schools;
if it fails it says so and Add my school still works, and focusing the box again tries again. The offline service
worker keeps a copy once it has been fetched.

**To refresh it:** download the newest "ROR Data" zip from https://zenodo.org/communities/ror-data, unzip it, run
`python3 e63334287a3deaa3/schools/build.py <the .json file>` and commit `universities.txt` (the script's comments
say what it keeps); ROR ids never change, so players' saved choices carry over.

**Search** (`search()` in school.js): every word typed (accents and punctuation ignored, "of", "the", "de" and the
like skipped, `st`/`mt`/`univ` read as saint/mount/university) has to match a word of one of the school's names or
its city: exactly, as the start of a word ("u of chic"), or, for words of 4 letters or more, with one typo (4–5
letters) or two (6 or more; swapped neighbours count as one), and the last word may still be half typed. Exact and
start-of-name matches rank first, then the rest by closeness, with a lift for the weight, for the hand-added schools
and for schools in the country of the browser's language (en-US, es-AR); up to 8 results (6 on a phone), each with
its city and country and, when a different name matched, "also <that name>". When no result matches without a typo
it says "Did you mean <the closest>?" above them; when nothing matches, all but the last word may. Enter picks the
first result, the down arrow moves into them, and arrow keys move between them (during a search they don't pick;
Enter or a tap does). Typing is handled once per frame; a search takes about 30–100 ms on a CPU slowed 4×, and
building the index once the file arrives blocks the page for about 0.2 s there. `BackRoomSchool.find(q)` returns the
results as a Promise. With no match, or from the dashed "Add my school" button, a small form asks for the school's
name, its city or town and its country (only the general area; it says not to put a name or address) and sends one
note through the suggestion box (`BackRoomFeedback.send` in feedback.js, the same sealed `feedback` documents,
limits and admin Feedback tab, so no new storage or rules): "School request: <name> (<city>, <country>). Sent from
Your school." The player's choice becomes Not listed, and localStorage `school:req` ({n, p, t}, also in
account-nudge.js's KEYS) remembers what they asked for, so the box says "You asked us to add … We'll add it soon."
To add a requested school, read it on the admin page's Feedback tab and add its row to `SCHOOLS`. Other scripts can
read the choice with `BackRoomSchool.get()` (the row, or null) and hear changes through the `backroom:school` event
on `document` (`{id}`).

**School board:** the Leaderboards have a third tab, **Players | Aisles | Schools** (Back Room and phone pages only,
not a game's own panel), with **School Miles**: every school ranked by its players' miles, **This week** (miles from
play time since Monday, the same as the Miles board's This week) or **All time** (the miles behind each player's
tier badge), sorted by **Total** or **Average** (Total ÷ players); the last ones picked are kept in localStorage
`sb:span` and `sb:sort`. school.js draws it (`BackRoomSchool.board`, called by leaderboard.js the same way as the
Aisle boards) from leaderboard.js's checked, merged rows (`BackRoomBoards.data()`), each person once, at the school
of their most recently written account (their own or one merged into it).

**Storage for it:** picking a school (or a request, which becomes Not listed) writes the player's own node
`rooms/yb-all/players/<uid>` (Realtime Database, same project and rules as the games, prefix `yb`;
`n, c, x, z, h, ts` as the rules need, `v` 1, `s` the school's id, and for a university `sn`/`sp`, its name and
place, so the board needn't fetch the university list); Not listed removes it. localStorage `school:pub`
(`<uid> <id>`) remembers what was written, so it's only written again when the choice or the account changes (also
checked 4 s after a page with the box loads). So **which school a player picks is visible to other players** (the
box and the board's note say so).

**Picks from before the board stay private** (Arjun's decision, December 2026): only the school named in
localStorage `school:show` is ever sent, and that is set by picking a school or by the board's **Show my school**
button, which is offered to a player whose saved pick isn't shown; account-nudge.js syncs it with the pick, so every
device says the same. Keep that check in `publish()`. A hand-added row can carry `ror`, the ROR id of the same
school in the university list (The Stony Brook School: `003wx9n05`): that row is left out of searches, a saved
choice of it shows the hand row, and its board nodes count for the hand row. Nodes are checked when read (a known
hand id or a well-formed `ror-` id, names cleaned and run through the name filter, at most 5,000). Self-reported
like every Back Room stat.
