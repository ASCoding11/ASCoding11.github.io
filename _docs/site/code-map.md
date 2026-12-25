# Code map

`e63334287a3deaa3/d06440218d1813a3/codemap/` · [All notes](../../README.md)

The admin page's **Code map** tab: how the files that the pages and games share fit together, for the owners (Arjun,
December 2026). Six groups of files, a plain-English note on each file, the links between them, a search and a nine-step
tour. It covers 66 files: the home page, the Back Room page, the scripts most games load, sign-in and the server
functions. No single game is in it, and browser scripts are mapped as whole files, not function by function.

- `map.txt` is the map, sealed to the admin key (`BackRoomSeal` in `adminkey.js`), because this repo is public and the
  map is for the owners: only the two admin codes open it. New codes mean sealing it again.
- `index.html` is the frame the tab shows. It can't open the map: the admin page opens `map.txt` with the key it
  unwrapped at the door and hands the map over with `postMessage` (same origin, checked on both sides). Opened by its own
  address it only says where the map is. A content security policy keeps it to its own files and Google's fonts, so the
  viewer can't contact any other site.
- `assets/` is the viewer from [Understand-Anything](https://github.com/Egonex-AI/Understand-Anything) 2.10.8 (MIT, see
  `LICENSE.txt`), built from its source at commit 865ea11 and not edited by hand. Its update check, commit hook and
  upload to its own cloud aren't here.

**It is a snapshot and doesn't update by itself**; the tab says which day it shows. To update it, run the tool's
`/understand` again on the same files, then seal the `knowledge-graph.json` it writes and replace `map.txt`:

```js
// node seal.js knowledge-graph.json e63334287a3deaa3/adminkey.js map.txt
const fs = require('fs'), [,, graph, key, out] = process.argv; global.window = {}; (0, eval)(fs.readFileSync(key, 'utf8'));
window.BackRoomSeal(JSON.parse(fs.readFileSync(graph, 'utf8'))).then(s => fs.writeFileSync(out, s + '\n'));
```

If the viewer is rebuilt, the file names in `assets/` change: put the new ones in `CSS_FILES` and `APP` in `index.html`.
