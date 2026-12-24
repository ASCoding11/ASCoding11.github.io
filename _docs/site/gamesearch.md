# gamesearch.js

`e63334287a3deaa3/gamesearch.js` · [All notes](../../README.md)

the game search box (Back Room). One `<script defer>` line on the Back Room page and the phone page, and the home
page's `reveal()` loads it too (it copies the games but doesn't run their scripts). It puts a "Search games" box
right under the Online panel, just before the row of game types (`.gs-nav`, or `.gnav` on the phone page), and keeps
it there if Edit layout moves that row: layout.js moves the box and the row as one piece (`searchBox()` there), and
this file's MutationObserver only puts the box back if something else moved it, giving up after four tries in three
seconds rather than fight another script on every frame. (Before 19 Nov 2026 layout.js didn't know about the box:
with a saved custom order the two scripts moved the Online panel and the box round each other on every frame, which
re-inserted the Online panel about 50 times a second and threw away every click on a person there.) The observer
ignores changes inside the box itself and only re-runs a search when games were added or removed.

**As you type (December 2026)** two things happen. *Suggestions* drop down under the box (`.gs-drop`, an ARIA
combobox): the best six matches (five on a phone), best first, each with its thumbnail, type and line. Up and Down
move through them, Enter or a click plays the one picked out (the same way its card does, so it opens in the same
place), Esc closes them and a second Esc clears the box; on a phone the keyboard's Search key puts the keyboard away
and leaves the games found on the page. *The page* under it keeps only the matching cards (`article.gc`), puzzle
covers (`article.pz`), phone tiles (`.tile`) and Archive rows (`li.ga-it`, which show an "Archived" tag), in their
own sections; sections, rows and headings left empty are hidden. A corrected typo says "Showing results for
“golf”."; when no game has every word typed, the closest ones show and it says so; with no match at all it offers
the game types as buttons. Clearing the box (×, Esc, deleting the text) or picking a tab puts the page back as it
was. "/" anywhere outside a text box jumps to it. How a search is matched and ranked is `/gamefind.js` (next entry).

**Five lists at the top of the file, by game folder:** `OLD_NAMES`, every name a renamed game has had (Kerfuffle for
Smash Dudes, Driftfall for Battle Royale…, plus the admin-only previews' for when they get a card), so an old name
still finds the game and the suggestion says "was Kerfuffle"; `KEYWORDS`, the words players search for that a card
doesn't say ("fps", "obby", "scary"), what the game is first since the first words count a little more, and no other
companies' game names; `LIKE`, other companies' games that players type and ours is closest to (an owner's call,
December 2026): when nothing of ours matches, the search says "We don't have “…”. Our closest:" and shows ours, and
Enter doesn't start it by itself. Those names stay out of `KEYWORDS`, which the public Games pages' search words are
made from, so they're never on an indexed page's text; `HOW`, how a game is played (`o` online, `s` solo, `2` two on
one computer, `c` co-op, `d` daily), for the All tab's buttons and for searches like "2 player"; and `EXTRA`, this
site's games outside the Back Room (Hype Cycle Exchange, Boxed), which are in the All tab and the search.

**When you add a game, add its line to `KEYWORDS` and `HOW`; when you rename one, add its previous name to
`OLD_NAMES`** (and its old typed address to `OLD` in `404.html` if it isn't the folder name). Without them a new
game is still found by its name, type, badge, chips and description.

**The All tab** is drawn here too: `drawAll()` fills any `[data-allgames]` element with every game on the page A to
Z (not the Archive's), and redraws when games are added. Nothing is saved or sent. Its styles are added by the file
itself from the page's own colours (`--panel`, `--line`, `--ink`, `--ink-2`, `--accent`), so it fits both pages in
light and dark. Loaded as `gamesearch.js?v=…`: bump the version in the Back Room page, the phone page and the home
page's `reveal()` when it changes.
