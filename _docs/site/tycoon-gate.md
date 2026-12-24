# tycoon-gate.js

`e63334287a3deaa3/tycoon-gate.js` · [All notes](../../README.md)

the preview gate for the tycoon games. They sell passes and boosts for emeralds, so they stay admin-only until
payments are open: while `PREVIEW` is true in this file, a tycoon page (which loads it as the first script in its
`<head>`) opens only with the `tycoons:preview` flag (sessionStorage or localStorage, set by the tycoon buttons on
the admin page) or on localhost, and sends anyone else to the Back Room.

**To open the tycoons:** set `PREVIEW = false` together with `wallet.js` `PAYMENTS.enabled`, then add each game's
Back Room card, phone row, `404.html` GO entry and What's new file, all written out in
`e63334287a3deaa3/tycoon-launch.md`. Page-only gating like Hunger Trials's; not security.
