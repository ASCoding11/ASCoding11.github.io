# favorites.js

`e63334287a3deaa3/favorites.js` · [All notes](../../README.md)

Favorites (Back Room page and the home page's copy, whose `reveal()` loads it just before layout.js; December 2026).
Every game card (`article.gc` with a picture) gets a star button (`.gc-fav`) in the top corner of its picture, just
left of the "i"; tapping it makes the game a favorite or takes it off.

**The Favorites tab** is the first in the bar of game types: the page's markup has its tab (`data-go="gs-favs"`) and
an empty section (`section.gs.gs-favs`), and favorites.js fills that section's grid with copies of the starred
games' cards (marked `data-fav-of`), in the order they were starred, with a dashed hint while there are none.
layout.js runs the tab like the others and opens Favorites whenever the player has any (it sets `br:tab` to `favs`
on load), otherwise the first game type, so a new visitor never lands on an empty tab. With thirteen tabs
(Favorites, New and All included) the bar's columns size to their names and the counts are hidden from 561 px up, so
every name fits. The game search skips the copies (and hides the Favorites section while searching), so results
aren't doubled.

**Storage:** localStorage `br:favs`, a JSON list of game folders (`["slipstream","2048"]`), shared with the phone
page and in account-nudge.js's KEYS, so each player's own favorites follow their Google account to their other
devices; nothing else is sent anywhere.

**The phone page** (`m/`) has its own copy of this in its script: a star (`.fv`) on each cover, and a `favs` type
first in `MODES`' order with a Favorites heading, a "Your favorites" row and the same open-first rule (`m:tab`).
`window.BackRoomFavs = { KEY, list(), has(id), toggle(id) }` and a `backroom:favs` event on document after a change
(Back Room page only).
