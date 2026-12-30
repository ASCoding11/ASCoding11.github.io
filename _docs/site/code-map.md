# Code map

`e63334287a3deaa3/d06440218d1813a3/codemap/` · `.claude/scripts/gen_code_map.mjs` · [All notes](../../README.md)

The admin page's **Code map** tab: how the files that the pages and games share fit together, for the owners. Every
shared file is a card in one of seven groups, drawn as a graph that reads downward: a file sits above the files it
needs. Choosing a card draws its lines, what it needs and what needs it, and shows a note on it. There is a search and a nine-step tour. The games aren't drawn, but the map knows which shared
files each one loads: search for a game by name, or open "games and pages load it" on a file.

**All of it is the site's own** (Arjun, December 2026). The first map came from an outside tool, the Understand-Anything
plugin, with its viewer copied into this folder. Both are gone: a script here makes the map from this repo, and a
viewer written for the site draws it. Nothing in the repo needs the plugin any more.

## Making the map again

**It is a snapshot and doesn't update by itself**; the tab says which day it shows.

    node .claude/scripts/gen_code_map.mjs            make it again, seal it and save it
    node .claude/scripts/gen_code_map.mjs --check    say whether the saved map is behind the code, and where
    node .claude/scripts/gen_code_map.mjs --again    save it even if nothing on it changed: a new date and line count
    node .claude/scripts/gen_code_map.mjs --print    print the map as plain JSON and save nothing

Plain Node, nothing to install, about a second. It writes two files in `codemap/`, to commit together:

- `map.txt` is the map, sealed to the admin key with the site's own `BackRoomSeal` (`adminkey.js`), so only the two
  admin codes open it. Sealing needs only the public half, so anyone can make the map again; new codes mean making it
  again. The sealed text is different every time, even for the same map, so two branches that both make the map again
  will conflict on it: make it again after merging `main`, last thing.
- `stamp.json` is a short fingerprint of each file's part of the map. It is how `--check` says what changed without
  opening the sealed map. A file that only got longer isn't "behind": its notes or links have to differ. The stamp
  also marks which admin key the map is sealed to and which `map.txt` it goes with, so the script makes the map again
  after new codes, or when the two files don't match (after a merge, take either side of both and run the script).

The seal keeps the saved copy closed, not the facts in it: the map is made from this public repo by a public script,
so anyone could build the same map themselves. Don't put anything private in `code_map.json`.

## What the script reads

`.claude/scripts/code_map.json` says what goes on the map (`files`, `leaveOut`), the groups, a few labels, and the
tour, which is written by hand. Everything else comes from the code:

- **Links.** `loads` (a script or stylesheet tag), `loads when needed` (a path in code: a script added later, a file
  fetched, a `data-looks` list), `imports`, `shows` (a frame), `links to` (a link, or code that sends people to a
  page), `calls` (a server function, from `api/...` in a browser file to its file under `functions/api/`), `uses` (one
  file sets `window.Something` and another reads it) and `keeps for offline` (`sw.js`). A path built in pieces
  (`BASE + name + '.js'`) can't be followed, so a file loaded only that way has no line. Comments that fill their
  lines are skipped, so an example in a file's header isn't read as code.
- **The words on a file.** Its line in `README.md`, and its own opening comment ("In its own words"). To change what
  the map says about a file, change those.
- **Groups.** By where a file is and who loads it: `functions/` is The server, top-folder files are Every page, a
  Back Room script that three or more games load is Inside the games, and the rest go where whatever loads them is.
  `groupOf` in `code_map.json` puts a file somewhere else by name (the Shop and looks group is made that way). A file
  nothing loads lands in "Not loaded by anything found", which shows only when it has something in it.
- **Games and pages.** Every other page in the repo, with the shared files it loads and its name from `README.md`.
- **Lines of code written so far** (Arjun, December 2026): one line beside the title, and in the admin page's line above
  the frame. It counts every `.html`, `.js`, `.mjs`, `.css` and `.py` file in the whole repo, games, tools and tests
  included, without the outside libraries or Deepword's built answer data (`code` and `notCode` in `code_map.json`: `lib/`,
  `*.min.js`, `colyseus.js`, `deepword/bank/`).
  It is the count on the day the map was made, and a changed count alone doesn't make the map "behind": `--again`
  saves a fresh one.

A new shared script appears on the map by itself the next time the map is made, once git tracks it (`git add`): the
script reads only tracked files. The tour doesn't: a step whose file
has gone is left out, and the tab's opening panel says so under "To tidy". `{here}`, `{in}`, `{out}`, `{files}`,
`{links}` and `{games}` in a step's words are filled with that file's numbers.

## The viewer

- `index.html` is the frame the tab shows. It can't open the map: the admin page (`loadMap`) opens `map.txt` with the
  key it unwrapped at the door and hands the map over with `postMessage` (same origin, checked on both sides). Opened
  by its own address it only says where the map is. Its content security policy allows its own two files and the
  admin page's fonts and nothing else: no inline code, and no connection to any site, this one included.
- `viewer.js` draws the map as one SVG and never fetches anything or writes HTML: every word from the map goes in as
  text. Its first part (`CodeMap`: where the cards go, the lines, the search) has no page in it, so the tests run it
  in plain Node.
- **How the files are arranged.** The map opens as a graph that reads downward, the way the plugin's map did: each
  group is a box, and inside it a file sits above the files it needs (`ranksOf` works out how far down; two files that
  need each other still get an order). A thin line is a link inside a group. The links between two groups are one
  arrow with their count on it, so the 180 or so of them don't cover the map. The groups go in reading order, a group
  before the ones it mostly needs, in rows that suit the frame (wider for a computer, narrower for an upright phone).
  The graph is dragged, and zoomed with the wheel, a pinch or the + and − buttons; Fit shows all of it again. Zoomed
  out, the group names and the counts stay big enough to read. Choosing a file still draws its own lines over the top.
- **As columns** (the button beside Fit) is the plain board instead: groups as blocks of cards with no standing lines,
  laid out again when the frame changes width; at a phone's width each group is one column. The notes panel sits
  under the map on a phone either way.
- `viewer.css` is its look: the admin page's type and dark ground, in green. **The colours say the map is completed**
  (Arjun, December 2026): a green "✓ Complete" mark sits beside the title and the admin page's line above the frame is
  green and ticked, as long as the script left nothing to tidy. With something to tidy (a tour step whose file has
  gone, a name in `code_map.json` that matches nothing) the mark turns amber and counts them, and the line is plain.
  What a file needs is drawn in solid green, what needs it in dashed blue.
- **To try the viewer without the codes**, open `codemap/?sample` on its own: it draws a small made-up map. That is
  the way to look at a change to the viewer on a pull request's preview site.

The map's format is `ascoding-code-map/1`. If it changes, change the name in the script, the viewer and `mapLine` on
the admin page together: the admin page says "an older kind" and the viewer says it can't read the map, instead of drawing one wrong.

`node --test _tests/code-map.test.js` checks that the three parts still fit: the map can be made from the repo, what
the script seals the admin page's `openBox` opens (with a throwaway key), no two cards overlap in either arrangement at phone and computer
widths, every line is drawn once in the graph, and the frame page runs only its own files. It doesn't fail when the saved map is merely behind.
