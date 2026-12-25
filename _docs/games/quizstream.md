# Quizstream

`e63334287a3deaa3/quizstream/` · [All notes](../../README.md)

Quizstream (Back Room), the class quiz version of Slipstream: whoever runs it types in multiple-choice questions,
shares one class code, and everyone who joins races in Slipstream, where each right answer evolves their car one
era, from a 1950s racer to today's car. Made for a class, so the page can be opened on its own at its address (or by
typing ascoding11.com/quizstream) and never needs the rest of the Back Room. It has no race code of its own; it is
three files plus hooks in Slipstream.

**`sets.js`** holds the ready-made question sets (`window.QuizstreamSets`, each
`{code, title, secs, by, q: [[question, right, wrong…], …]}`), listed first on the page under Ready to race, in file
order (Historical Lens, code `lens12`, is the first). A ready-made set has a fixed six-character code written in the
file, so it needs no saving and no database node for its questions: typing the code, the class link `#qz-<code>` and
the Class board (`rooms/qz-<code>/players`) all work as for any other set, and its set page shows the code to hand
out but no Edit button. Never change or reuse a ready-made code, or its Class board starts again.

**`index.html`** is the pit wall: Ready to race, Join your class (name and code), Make a question set (the editor:
title, time to answer, up to 60 questions each with a right answer and one to three wrong ones, and "Paste a list of
questions", one block per question: the question, the right answer, then the wrong answers, a blank line between
blocks), and a set's page with Race the class (rooms A to D; there is no solo race, so everyone who opens a set
races in a room, Slipstream rooms `ss-qz<code><a-d>`, up to 22 people each and no bots) and the live Class board.
The race is Slipstream itself in a full-screen iframe, `../slipstream/?quiz=1` (plus `#ss-<room>`), which reads
`window.QuizstreamHost` from this page (`set`, `name`, `room`, `progress(numbers)`, `exit()`).

**`quiz.js`** is the quiz layer, loaded by Slipstream only when it is opened with `?quiz=1` (`QUIZ_ON` there; every
hook is `if(QUIZ)` or `QUIZ_ON`, so without it the game is unchanged): it skips Slipstream's menu and goes straight
into the room, and when opened from the Quizstream page it hides Slipstream's practice section, so leaving a room
leads back to the class board or another room, never a solo race; shows a question every 9 seconds of racing (the
first after 5), and while one is up a bot drives the player's car (`QUIZ.auto`, the same `botInput` the test hook
uses, held to 86% pace and put back on the track if it gets stuck) so there is time to read. Answer with 1 to 4 or a
tap. A right answer evolves the car one era; a wrong answer or running out of time takes it back one era, shows the
right answer for 3 seconds and puts that question back four places ahead in the shuffled order. The ten eras are
`ERAS` in `quiz.js` (1950s, 1960s, 1970s, 1980s, 1990s, 2000s, Today, then the future: a 2040s electric streamliner,
a 2070s hover racer and a rocket-powered flying car), each with its top speed and acceleration as a share of today's
car (`v` 0.58 to 1.24, `a` 0.50 to 1.4); the era is the car's `qe`, and `quiz.js` sets the car's `qv` and `qa`,
which Slipstream's `physics` multiplies into top speed and acceleration (grip and braking are the same for every
era).

**Quiz mode has no boost:** `humanInput` drops the boost key, pad button and touch button and `physics` never turns
`c.boost` on while `QUIZ_ON` (so autopilot doesn't boost either), and the ERS meter, BOOST tag, touch BOOST button
and boost key are hidden, so the era is the only extra speed. Everyone starts each race in the 1950s car.

**The cars:** `quiz.js` draws each era (`QUIZ.car`, called from `syncCarMeshes` for every car in a race): nine
shapes built from Slipstream's own helpers the first time they are needed (parts lists like `CAR_GEO`, in the team's
colours, with their own wheel sizes and positions), and Slipstream's own model for today's car, the only one with a
DRS flap. The hover racer and the rocket car have no wheels (the wheel meshes are hidden) and are lifted off the
road (`lift`, eased in, with a small bob; the ground shadow stays on the road), and the rocket car's boost flame is
always lit; Slipstream's chase, cockpit and TV cameras add the car mesh's height, which is 0 for every car outside
Quizstream. Driving is the same for every era: the flying car still follows the track, it just looks like it flies.
Changing era swaps geometries on the car's existing meshes, never adds one.

**No bots, ghosts, one track:** every quiz race is a people-only race (`newRace` sets `party`, the same path as a
party launch), Slipstream skips car-to-car contact in a quiz race (`stepRace`), and `quiz.js` draws other people's
cars see-through (shared materials at 38% opacity, no ground shadow); slipstream and DRS off another car still work.
Each car's era is sent in the spare bits of `b` in its position update (`(b>>3)&15`), so no new field is written.
Every quiz race is on the Quizstream Speedway (`quiz-speedway`, two 1,500 m straights joined by two half-circle
turns of 120 m radius, about 3.75 km), a track that is only added to `TRACKS` when `QUIZ_ON` (last in the list,
`QUIZ_TRACK`), so Slipstream's own track list, records and room rounds never see it; quiz mode hides the track
pickers and the bot skill buttons, and does not save the track as the player's Slipstream choice. Cosmetics
(garage.js) are off in quiz races, since the car's shape is the era. On a touch screen or a small window the
question is a dialog over a dimmed race with the touch controls hidden, so nothing overlaps; on a big screen it is a
card at the top.

**Because of the eras and the autopilot, nothing from a quiz race counts:** Slipstream skips its lap and race
records (stats.js), ranked rating (elo.js) and sponsor challenges (garage.js) while `QUIZ_ON`, and Quick race
(public lobbies) is hidden, so a quiz car never meets ordinary players; play time still counts as Slipstream.

**If the game server can't be reached**, Slipstream's messages end "or play Practice"; `setMsg` drops those words in quiz
mode, because there is no practice here (the shorter lines have their own Spanish in `slipstream/es.js`). The room row
gets the class `qzRow`: with the "Class board" button added it holds three things, so on an upright phone the room
code takes a line of its own. The touch buttons list (`.keys.tk`) leaves out BOOST and the ghost.

**Storage** (Firebase Realtime Database, same project and rules as Rumble Karts, nothing changed in the rules): a
shared set is in its maker's own node `rooms/qz-<code>/players/<uid>` (`n, c, x, z, h, ts` as the rules require,
`r: 't'`, `k` the number of pieces and `q` the set as JSON,
`{t: title, s: seconds, q: [[question, right, wrong…], …]}`); a set longer than 4,500 characters is split, with the
later pieces in `rooms/qz-<code>-<n>/players/<uid>`. Nothing removes these nodes, so a code keeps working. The code
is six characters (no i, l, o, 0 or 1): four random and two worked out from the maker's uid (`check`), and only a
node whose uid matches them is read as the set, so someone else in the room can't swap the questions. Each player's
numbers are in their own node in the same room (`ok` right, `no` wrong, `rc` races finished, `bp` best finish, `lv`
the newest car reached, 0 the 1950s car, 6 today's, 9 the rocket car), written at most every 2 seconds and added up
across races and visits from localStorage `quizstream:me:<code>`; the Class board reads the room live and shows
Today (the last 16 hours) or everyone so far. Everything read from the database or a link goes through `cleanSet`
(lengths, counts, text only) and names through `NameFilter`. Saving a changed set updates the maker's node instead of
replacing it, so their own numbers stay on the board, and numbers still waiting for their 2 seconds are sent when the page
is closed. If the database can't be reached, the maker gets a link
with the questions packed inside instead (`#set=<base64>`): it works with no code, but has no Class board. In the
browser: `quizstream:sets` (the maker's own sets, with `code` and `uid` once shared, so saving again keeps the same
code), `quizstream:drafts` (what is typed in the editor, half questions included, when the page is closed or hidden, one for each set: Edit opens it, and
the list says "not finished"), `quizstream:name`, `quizstream:room`.

**Versions:** the race opens as `../slipstream/?quiz=1&v=<GAME_V>` and Slipstream loads `quiz.js?v=<QUIZ_V>`; bump
both numbers (they match) with every Quizstream change, so no browser races on an old cached copy (GitHub Pages lets
browsers keep a page for 10 minutes). Class links are this page's own address plus `#qz-<code>`; `/#qz-<code>`
through the home page works too, but waits behind the Back Room's door like every invite. No stats.js, no ads, no
Spanish (the questions are the class's own). The questions in `quiz.js` (`SAMPLE`) are only used when Slipstream is
opened with `?quiz=1` on its own.
