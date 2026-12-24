# looks.js

`e63334287a3deaa3/looks.js` · [All notes](../../README.md)

the Doomsday and Dune Sea site themes (December 2026), for the two films' release week. `seasons.js` loads it
(`looks.js?v=…`), so it runs on the same three pages. Until the end of Sunday 20 December 2026, Eastern time
(`LOOKS_TO`, the same date in both files), `seasons.js` shows no season look, so the choice is Doomsday, Dune Sea or
Basic (no scene); after that the looks switch themselves off, even on an open page, the 🎨 button goes, and the
winter/holiday look comes back. A popup, "Make your choice", opens once per browser (`localStorage` `look:intro`)
with a live preview of each look and a Basic button; 🎨 in the footer opens it again. The pick is kept in
`localStorage` `look` (`doom` or `dune`; none for Basic). For testing, `?look=doom|dune|none` shows a look without
saving it, and `?looks=1` opens the popup.

**Doomsday** draws a green storm, citadel, sigils and a sorcerer on two fixed canvases behind the page, forces the
dark theme while it's on, glows green around every card and turns the primary buttons green.

**Dune Sea** draws dunes, a sandworm, an ornithopter and blowing sand, follows the light/dark switch (day or night
desert), turns the buttons brown and lays dust on every card, heaviest in the top-right and bottom-left corners (an
`::after` on each element marked `data-lk-card`; cards are found by their `--panel` background, rescanned every few
seconds). Both put a countdown (`span.lk-cd`) after the page title, to `RELEASE` (Thursday 17 December, 12 AM
Eastern), which reads Out now for three days after. `BDAYS` lists one-day birthday notes (each a `from`/`to` in UTC,
midnight to midnight Eastern, and its text; its Spanish goes in the `BackRoomLang.add` list): the one for the
current time shows under the suggestion box (`#fbk`), or at the top of the page where there is none, and an open
page swaps or removes it at midnight. Currently Grey Zittman (15 December 2026) and Jeff Li (17 December 2026). One
animation loop for the page and the popup's previews; it runs at 30 fps on phones, pauses in hidden tabs and while a
game covers the page, and draws a still frame for reduced motion. Spanish is added through `BackRoomLang.add`.
