# Keyed Up

`e63334287a3deaa3/keyed-up/` · [All notes](../../README.md)

Keyed Up (Back Room, December 2026), a typing race for 2 to 8: everyone gets the same passage and every right letter
drives a toy car made from a keyboard's keycap along a cutting mat. Firebase or the game relay for rooms (prefix `ku`,
invite links `#ku-<code>`, public rooms `ku-pub-1` to `ku-pub-4`), three.js for the track, no other libraries. Arjun asked
for "a type racer game to see typing speed vs friends", then for "a diagnostic to obtain a typing handicap".

**Files:** `core.js` (`window.KU`, the rules, no DOM, also loads in node), `passages.js` (`KUText`, the texts), `net.js`
(online), `scene.js` (`KUScene`, the 3D track, everything in code), `sound.js` (`KUSound`), `main.js` (screens and flow),
`es.js` (Spanish for the interface; the passages stay English), `tests/` (`node --test e63334287a3deaa3/keyed-up/tests/`). The played
test is `_tests/games/keyed-up.mjs`. The test hook `window.__ku` is there only under `navigator.webdriver`.

**Typing:** letter by letter. A wrong letter turns red and has to be deleted (up to six pile up); a finished word can't be
reopened. WPM is right letters / 5 per minute since GO, counting only letters typed; accuracy is right key presses over all of
them. Phone and Mac punctuation (curly quotes, long dashes, the full stop iOS makes from two spaces) and accented letters count
as the plain ones. Pasting is refused and a held key types once. The text box is a real input laid over the passage, so a tap opens the
phone's keyboard.

**Letter size** (made bigger after a player found the passage hard to see): `--fs`, `--lh` (a whole number of pixels, the lines are
counted with it) and the panel's `--wide` in `index.html`, stepped by screen size; `layout()` in `main.js` gives the passage and the bar
under it up to 42 % of the height, 35 % on phones, and at least three lines (two on a phone held sideways). The track takes what is left.

**The bar under the passage** (`#echo`, `paintEcho()`): what was really typed of this word, wrong letters in red, empty again after each
finished word, like TypeRacer's box. It only shows `typer`; the real input is still the see-through one over the whole card. With
hardly any height (`tiny`) it sits beside the passage.

**Passages** travel as an id, `s:<index>` for a sentence and `w:` or `n:` with a seed and length for made-up word and number
lines, so **never renumber, reorder or delete a sentence**: add new ones at the end. All are our own words.

**Handicap:** the typing test is three 20-second rounds (common words, sentences, numbers and symbols) and gives a speed for each,
saved as `keyedup:hc` (`{v, w, s, n, t, r}`). Each round needs at least 5 right letters or nothing is saved, and no speed is saved below
40 % of the best round. After each finished race of 25 typed letters or more the speed for that kind of text moves
40 % of the way up if the race was faster, 10 % of the way down if slower. A race that ran out of time does the same after 100 letters.
Without a test, three recent races make a handicap (words count as 1.05 and numbers as 0.6 of the sentence speed). "Match me" rivals use the
handicap for that kind of text, then the recent races, then 35. In a **handicap race** everyone starts at GO but a
slower typist starts further along the passage (`handicapStart`: letters to type = length × own speed ÷ the fastest speed in the
race, at least a quarter), so a race where everybody types as usual ends in a tie. Someone with no speed yet starts at the line.
Handicap races don't change the Elo rating.

**Online:** each player writes only their own node `rooms/ku-<code>/players/<uid>`: `n c x z h ts` (the shared rules need them),
`j` join time, `p` progress `<race>|<right letters>|<wrong now>|<finish ms>|<right presses>|<all presses>` (at most five a
second), `hc` their three speeds, `rm` a rematch request, and for the host `rs` (the race as JSON) with host number `he`: the same
election as Puffer Party. Who is still here is judged by `Net.asOf()` (`NetRelay.keepUp`), so a page that lost its own signal doesn't take the race over and come back as its host. The last seat is checked by `NetKeep.enter`, so two people who press Join for it at once don't both get in. Guests rebuild `rs` with `cleanRS`, so a new field must be added there too. Computer racers' progress is worked out from `rs` and the
clock, so every screen shows the same and a new host needs nothing. Finish times come from each player's own browser, like
every Back Room score, so they aren't cheat-proof. The deadline is 60 s after the first person finishes, and ten minutes after GO at most. **What is saved
comes only from this page's own typing and clock** (`KU.keep`), never from the host's `rs.res`, which is just shown. The heartbeat goes out every 3 to 4 s from a
timer, and from the drawing loop when the timer is late; a time in which this page itself stood still doesn't count towards somebody
being gone (`awake` and `live` in `net.js`). A player who reloads in mid-race
carries on from where they were. In a party's room (`p` + 6 characters) no computer racers are added.

**Saved** under `keyedup:` (in `keepsave.js`'s list): `name` (plain text; party.js restores it), the handicap, bests per kind and
length (the ghost in Practice runs at that speed), recent speeds (`recent`, with their kinds of text in `recentk`) and settings. Leaderboards: `max('wpm')` and `add('races')` for a finished
race of 100 letters or more at 260 WPM or less, `add('wins')` for beating at least one real person online.

**The track** draws only when something changed, and 4 to 10 times a second where drawing is slow, so typing and the network get their turn. With no WebGL, or too little height (a phone with its keyboard up and many racers), the
race shows plain bars instead. Name tags carry each racer's live WPM.
