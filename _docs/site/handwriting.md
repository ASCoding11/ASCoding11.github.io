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
- `app.js`: the page. `layout` places letters, the text box is invisible and sits at the caret, `pdf` writes the PDF by hand and
  `font` makes an `.otf`.
- `opentype.min.js`: opentype.js 1.3.4 (MIT), our own copy, loaded only when someone saves a font.

Saved in localStorage only: `hw:hand` (`{letter: [shapes]}`, 8 versions at most, newest first) and `hw:doc` (the text and paper settings). Keep
both readable. The photo is never saved or sent. "Save a copy of my letters" makes `my-letters.json` (`app: 'handwriting'`, `v: 1`), which
"Load letters from a file" checks before using.

Separate letters work; joined-up cursive mostly doesn't, and the page says so. Its `preview.jpg` has WebP copies `preview-1280.webp` and
`preview-1920.webp`: make them again if the picture is retaken.
