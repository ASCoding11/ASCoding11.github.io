# door.js

`e63334287a3deaa3/door.js` · [All notes](../../README.md)

the way into the admin page, on the Back Room page (a `<script>` tag) and after the home page's `reveal()` (which
loads it next to `feedback.js`). The phone page (`m/`) loads it too, with its own two places: the same door word as
the Party box, or a second one (`WORD_S`, a digest like the first), typed into the Your school search box without
pressing Enter (its "No school matches" note is hidden for the word), then three taps on the "ASC" of "ASCoding
games" in the title (a `<span data-door>`); then the same keypad and password. Inside the home page's phone frame
the admin page opens in the whole tab. It's three steps, in order: (1) type the door word into the Party panel's
"Party code" box and don't press Join (party.js only reads that box when Join or Enter is pressed, so typing does
nothing there; door.js stops Enter from trying to join while the word is in the box, and remembers for two minutes
that it was typed, in case the box gets emptied); (2) click or tap the "You found it" line above the title (anywhere
on it; the "Y" is a `<span data-door>` with extra invisible padding) three times within 2.5 seconds. Taps are
counted on `pointerup` as well as `click`, because iPhone and iPad Safari don't send clicks for taps on plain text.
If the word is in the box, or was typed there in the last two minutes, the box is cleared and a number keypad opens
(big buttons; on a computer the number keys, Backspace, Enter and Escape work too); without it, nothing visible
happens. (3) Enter the admin number. The keypad checks it like the home page checks the Back Room code: the first 16
hex characters of SHA-256 of `ascoding11-admin:` + the number name a folder, and the browser goes there only if the
folder exists; a wrong number shakes the keypad and clears it (three wrong numbers close it). The number is handed
to the admin page in sessionStorage (`bra:n`), which the page reads and deletes at once. The word is checked by its
digest too (SHA-256 of `ascoding11-door:` + the trimmed, lowercased box value, first 16 hex characters, `WORD` in
the file), so neither the word nor the number is in the repo: ask Arjun for the door word, the admin number and the
admin password. The door only works while you're not in a party (the Party code box only shows then). The phone page
has the Party panel but no "You found it" line, so the door isn't there; open the admin page directly instead (it
then asks for the number and the password).
