# handwriting

`handwriting/` · [All notes](../../README.md)

Handwriting Typewriter: photograph your handwriting, then type in it (plain JavaScript, no backend, no ads). It has its own
orange and ballpoint blue look (it doesn't load `site.css`, `pages.css` or `theme.js`) and follows the device's light or dark setting.

- `vision.js`: photo to letters. `read` finds the sheet of paper (`paper`: its four sides, else the patch of paper colour), flattens it as if
  seen from straight above, works out paper and ink (`ink`), erases printed lines (`ruled`, `erase`), lifts faint pencil (`even`) and finds the
  marks (`pieces`). `align` matches the marks to text we know, `guess` reads them when we don't, and `glyph` traces each letter. A letter shape
  is `{w, c}`: 1000 units to an em, x-height about 450, y down, baseline at 0, `c` a list of outlines as flat `x, y` numbers.
- `reader.js` and `reader-data.js`: the letter reader (see below), loaded when the photo tab is first opened.
- `sample.js`: the sample hand, traced from the Kalam typeface (SIL Open Font License). It is what new visitors type in, and stands in for missing
  letters. It plays no part in reading photos.
- `marks.js`: characters nobody has written yet, worked out from the letters there are. `Marks.make` adds accents to a letter, raises,
  lowers or rings small ones (x², H₂O, ½), and draws the rest (brackets, arrows, × ÷ ≤ €) with a line as thick as the hand on the page
  (`nib`, set by `refresh`). It works from the student's letters or the sample, and nothing it makes is saved.
- `app.js`: the page. `find` picks a shape: the student's own, then `marks.js`, then the nearest letter. A character with none of those
  leaves a space, and the message above the page names it. `layout` places letters, the text box is invisible and sits at the caret,
  `pdf` writes the PDF by hand and `font` makes an `.otf`, which gets the made characters only when they come wholly from the student's
  own letters. `paint` redraws only the pages that changed and are near the screen; `rest` fills in the others a moment later, so typing
  stays quick in a long essay. Printing paints them all first.
- `opentype.min.js`: opentype.js 1.3.4 (MIT), our own copy, loaded only when someone saves a font.

Saved in localStorage only: `hw:hand` (`{letter: [shapes]}`, 8 versions at most, newest first) and `hw:doc` (the text and paper settings). Keep
both readable. The photo is never saved, and only sent if the visitor presses Read with Claude. "Save a copy of my letters" makes `my-letters.json` (`app: 'handwriting'`, `v: 1`), which
"Load letters from a file" checks before using.

**The letter reader** (December 2026) is a small neural network of our own, and it runs in the visitor's browser: no photo leaves the device for it.
It looks at one mark (a 32 × 32 picture, plus how high, low and wide it is against the line it stands on) and gives a score to each of the 83
characters on the letter sheet, and to "not a letter". `reader-data.js` holds its numbers and how often English letters follow each other.
`reader.js` runs it: `kernel` is a few hundred bytes of WebAssembly, and `slow` does the same sums in plain JavaScript for browsers without it.
The two must agree.

- `prepare` cuts marks that may be two letters touching, and tries small groups of parts as one letter. `align` and `guess` then pick the
  grouping that fits best as a whole. That is why one bad mark doesn't push every later letter out of place.
- If the photo clearly isn't the page the visitor said it was (`fits` in `app.js`), or they left "What the photo says" empty, `guess` reads it
  and fills that box in. It is a first draft for them to correct, then "Match again" uses `align`.
- `b.e` on a letter is how unsure the reader is. Above `SURE` (`doubt` in `app.js`) it shows in red and is **not saved** unless the visitor fixes
  it: a letter that is missing is better than a wrong one. The bar is stricter while nobody has checked the words.
- The letter being asked about has a yellow box around it, in the close-up beside "This letter is" and on the photo (`view`).
- It was trained on UJI Pen Characters v2 (UCI Machine Learning Repository, CC BY 4.0), EMNIST letters (from NIST Special Database 19, public
  domain) and handwriting typefaces with open licences, drawn in many pens, sizes, tilts and blurs. The credit is in `reader-data.js` too. Don't
  add data that is for research only (IAM is).
- How often letters follow each other (`tri`) is counted from text anyone may use: Project Gutenberg books, US presidential speeches, the CC0
  sites plainlanguage.gov, 18f.gsa.gov and digitalgov.gov, and this site's own trivia and news. Read a text collection's licence before using it:
  the Brown Corpus is non-commercial, and NLTK's web text gives no licence. The first version of the table used both and was replaced.
- To check a change, use photos with shadows, ruled lines, a desk around the paper and a dim room, not only clean scans: that is where the
  version before this one went wrong.

Separate letters work; joined-up cursive mostly doesn't, and the page says so. Its `preview.jpg` has WebP copies `preview-1280.webp` and
`preview-1920.webp`: make them again if the picture is retaken.

**Pop-up names:** both pop-ups (`#dlg` for a letter, `#sure` for deleting them all) take their spoken name from their own
heading through `aria-labelledby`. A new pop-up needs the same.

**Read with Claude** (Arjun, December 2026): a button that sends the photo to Claude to read the words, for messy notes our own reader gets wrong.
`align` then finds the letters with those words, as if the visitor had typed them. It shows only for "Something I already wrote" (or a photo that
turned out to be something else), and only when `GET /api/handwriting` says `on`, so it is hidden until the key is set and on any copy of the
site without it.

- `functions/api/handwriting.js` is the server side: it runs on ascoding11.com only, and holds the limits (8 a day for each visitor, 40 a day for
  the site) and the wording sent to Claude. Counts are in Firestore `limits/handwriting-<day>`, written by the server only.
- It needs `ANTHROPIC_API_KEY` in Cloudflare (Settings, Variables and secrets). `HANDWRITING_DAILY` changes the site's daily number, and `0`
  switches it off. `FIREBASE_SERVICE_ACCOUNT` is already there for the shop. Each press costs a few cents.
- It is the only thing on the page that sends a photo anywhere. Keep it a separate press, and keep `privacy.html` and the note by the button true.
- Check it with `node --test _tests/handwriting-claude.test.js`, which stands in for Claude and Firestore.

**Chosen ink:** the ring around it is an `outline`, the same property the keyboard focus ring uses, so focus on the chosen ink is
drawn as a `box-shadow` outside that ring. Without it, tabbing to the chosen ink shows nothing.

**Printing** puts each written page on one sheet of its own with no margin added, and leaves out the controls.

**Tables, bullets and text files:** rows with tabs in them that follow one another are a table: `columns` lines up each column just past
its widest cell, and a long last cell wraps under itself. A table too wide for the page, or a row on its own, gets 4 spaces for each
tab. Bullets from Word and other apps are swapped for ones we can draw in `LIKE` (`marks.js`). A `.txt` or `.md` file dropped on the
page is typed in at the caret (`addFile`, 300 KB at most) and never opens the photo view; a Word or PDF file gets a message saying to
paste its words instead.
