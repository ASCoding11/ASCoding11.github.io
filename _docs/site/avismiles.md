# avismiles.js

`e63334287a3deaa3/avismiles.js` · [All notes](../../README.md)

Avis miles (Back Room page and phone page): players who booked a car through Avis claim bonus miles. Opened from the
**Avis miles** button the Online panel shows by your miles (social.js), `BackRoomAvisMiles.open()` or a link with
`#avis-miles`. Only for a Google sign-in whose account already has a leaderboard node. The form takes the Avis
confirmation number, the pick-up date and an optional note, sealed to the admin key (`adminkey.js`'s `BackRoomSeal`
of `{ k: 'ac', c, d, n, u: uid, t }`) and written to the player's own node as `ac` (the box) and `act` (when it was
sent); `stats.js` carries both on in every write. One claim at a time: a new one replaces one still waiting. The
admin page's Stats tab lists claims newer than the last one decided (**Avis miles claims**), opens them with the
admin key (with the player's Google email from `ge`), and approves (adding `AVIS_MILES`, 1,000 by default, or
another amount) or turns them down in its signed resets: `m` the Avis miles granted in all, `mt` the claim time last
decided, `mr` 1 approved / 0 not (leaderboard.js `checkResets` keeps them; every signed write on the admin page
carries them on). leaderboard.js hands `m` to miles.js as `p.am` (added up across merged accounts), which adds it to
the person's miles everywhere. Nobody but the admin page can grant miles; the dialog shows the claim's state from
`act`, `mt` and `mr`.

**Spanish.** Every line of the window has its Spanish in one list near the top of `avismiles.js`; dates and miles follow
the chosen language through `lang.js`. A new or reworded line needs its Spanish there too, and
`_tests/avismiles-spanish.test.js` fails if one is missing. The words change nothing about what is sent or stored.
