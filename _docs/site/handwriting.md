# handwriting

`handwriting/` · [All notes](../../README.md)

Handwriting Typewriter: photograph your handwriting, then type in it (plain JavaScript, no backend, no ads). It has its own
orange and ballpoint blue look (it doesn't load `site.css`, `pages.css` or `theme.js`) and follows the device's light or dark setting.

- `vision.js`: photo to letters. `read` straightens the photo, works out paper and ink (`ink`), erases printed lines (`ruled`, `erase`) and
  finds the marks (`pieces`). `align` matches the marks to the known text by size, position and shape, cutting touching letters apart, and
  `glyph` traces each one. A letter shape is `{w, c}`: 1000 units to an em, x-height about 450, y down, baseline at 0, `c` a list of outlines
  as flat `x, y` numbers.
- `sample.js`: the sample hand, traced from the Kalam typeface (SIL Open Font License). It is what new visitors type in, stands in for missing letters,
  and is what `align` compares against, so changing it changes how well letters are recognised.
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
both readable. The photo is never saved or sent. "Save a copy of my letters" makes `my-letters.json` (`app: 'handwriting'`, `v: 1`), which
"Load letters from a file" checks before using.

Separate letters work; joined-up cursive mostly doesn't, and the page says so. Its `preview.jpg` has WebP copies `preview-1280.webp` and
`preview-1920.webp`: make them again if the picture is retaken.

**Pop-up names:** both pop-ups (`#dlg` for a letter, `#sure` for deleting them all) take their spoken name from their own
heading through `aria-labelledby`. A new pop-up needs the same.

**Chosen ink:** the ring around it is an `outline`, the same property the keyboard focus ring uses, so focus on the chosen ink is
drawn as a `box-shadow` outside that ring. Without it, tabbing to the chosen ink shows nothing.

**Printing** puts each written page on one sheet of its own with no margin added, and leaves out the controls.

**Tables, bullets and text files:** rows with tabs in them that follow one another are a table: `columns` lines up each column just past
its widest cell, and a long last cell wraps under itself. A table too wide for the page, or a row on its own, gets 4 spaces for each
tab. Bullets from Word and other apps are swapped for ones we can draw in `LIKE` (`marks.js`). A `.txt` or `.md` file dropped on the
page is typed in at the caret (`addFile`, 300 KB at most) and never opens the photo view; a Word or PDF file gets a message saying to
paste its words instead.
