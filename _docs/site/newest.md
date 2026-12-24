# newest.js

`e63334287a3deaa3/newest.js` · [All notes](../../README.md)

**the New tab** (Back Room page, the home page's copy, whose `reveal()` loads it just after favorites.js, and the
phone page; December 2026): the ten most recently released games, newest first, in a tab right after Favorites. It
works the list out by itself, so nothing needs editing when a game is added: it reads What's new
(`window.BackRoomNews.entries` from news.js, newest first, which now also carries `dirs`, each game's folder), takes
the `kind: 'game'` entries and finds each game they name in `games` by its folder (news.js's own rule:
`Name:folder`, or the name in lower case with dashes), so a game renamed on its card still matches; then by the name
on a card; then by its picture in the entry's `img` (`m/thumbs/<folder>.jpg`) when the entry has one picture per
game. Games with no card (archived, daily puzzles, previews) are skipped and each counts once. The Back Room page's
markup has the tab (`data-go="gs-new"`, `data-tone="a"`) and an empty section (`section.gs.gs-new`, heading New
games); newest.js fills its grid with copies of the cards (marked `data-new-of`), like Favorites, so their stars,
"i" and Play buttons (with `data-invite`) work as in the games' own sections. layout.js runs it like any tab (the
count, `br:tab`, `#tab=new`), but the page still starts on the first game type, not on New. The game search skips
the copies and hides the section while searching. With nine tabs, from 561 to 960 px the tabs have a little less
padding so the bar fits.

**The phone page** builds its own New type (`new`, after `favs` in its order) with a "Just added" row and fills it
with copies of the tiles once newest.js fires `backroom:newest` on document, using
`BackRoomNewest.pick(find, byName)`. Nothing is stored or sent anywhere. To show more or fewer games, change `N` in
newest.js and the line under the heading (in index.html, m/index.html and es.js).
