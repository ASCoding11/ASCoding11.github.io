# tools-gate.js

`e63334287a3deaa3/tools-gate.js` · [All notes](../../README.md)

the lock on the owners' own tools. Only games go live; Motion Lab and pages like it never do (owner decision, January
2027). It is the first script on each of these pages, straight after the charset line:

`<script src="/e63334287a3deaa3/tools-gate.js"></script>`

- **Behind it:** `motion-lab/`, `lib/engine/demo.html`, `ironwing/tools/vehicles/view.html`, `longspur/tests/map.html`,
  and the pages in `slickwater/tests/` and `slickwater/tools/`.
- **Who gets in:** anyone on localhost or opening the file from disk (so the scripts that drive these pages still work);
  a browser with the `tools:preview` flag (sessionStorage or localStorage, set by the admin page's Motion Lab tab); and a
  captain signed in on the site ([captains.js](captains.md)), whose page opens a moment later. It only reads who is signed in.
- **Everyone else** sees "Not available yet", in English or Spanish, and nothing below the lock runs: it writes a
  `<plaintext>` tag, which turns the rest of the page into text, and then removes it.
- **A new tool page** (anything in a `tools/` or `tests/` folder, or any page no player should find) gets the same line.
  `_tests/owner-tools.test.js` fails without it. It also fails for a page that is `noindex` or missing from
  `sitemap.xml` and has no lock, unless its `OPEN` list names it.
- **Not behind it:** `motionkit/starter.html` and `motionkit/tools/sheet.html`. That folder is copied here whole from the
  repo it is made in; they are on the test's `NOT_LOCKED_YET` list.

Page-only gating like [tycoon-gate.js](tycoon-gate.md)'s, not security: the files are public, and anyone who reads the
source can set the flag.
