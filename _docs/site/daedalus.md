# daedalus

`daedalus/` · [All notes](../../README.md)

Project Daedalus, a build plan for a compact one-stick Bluetooth LE game controller made in a batch of about 30
(public, in the sitemap, with a card on the Engineering page and in the home page's Engineering card). It is a
reading page with a few live parts, not a workbench: `index.html` uses the `.guide` styles from `site.css` (with the
project look of `pages.css`) plus a `<style>` block of its own (`dd-` classes: inline SVG drawings that take their
colours from the site's variables, wide tables in `.dd-scroll` wrappers so they scroll sideways on a phone, the code
box, the 3D viewer and the tester). `preview.jpg` is the card picture. On the Engineering page its card link has
the extra class `whole` (`site.css`), so beside the text the drawing shows uncropped instead of cut at the controller's
middle; the other cards keep the usual crop from the top left.

**The design has not been built**: the page says so in its first box; take that box out, and update the costs, only
when someone has built and tested one. Prices, JLCPCB fees, the US duty rate, shop listings and the FCC and
Bluetooth SIG figures were looked up on 14 November 2026, and the parts on the board again on 16 November; they are
dated on the page. Re-check them before changing the cost tables. Its `preview.jpg` has two WebP copies beside it,
`preview-1280.webp` and `preview-1920.webp`, which the home page shows (see `index.html`): make them again if the
picture is retaken. No ads on this page, and nothing is stored. Its parts:

- `firmware/daedalus/daedalus.ino`: the Arduino sketch for an ESP32-C6-WROOM-1 (esp32 board package 3.x,
  NimBLE-Arduino 2.5 or newer), with `platformio.ini` beside it for PlatformIO users. The page links to it and loads
  it into the "Show the code" box with `fetch` when that box is first opened. It compiles (last checked against
  esp32 3.3.12 and NimBLE-Arduino 2.5.2) but has never run on hardware.

  **The pin table on the page and `BTN_PIN` / the `PIN_` constants in the sketch must always match**, and so must
  the Arduino settings listed in both.
- `bom.json`, `make_bom.py` and `daedalus-bom-jlcpcb.csv`: the parts list. **`bom.json` is the one list of parts**:
  `board` (one entry for each different part the factory places: reference letters, value, rating, size, what it
  does, maker's part number, LCSC number, Basic or Extended and whether JLCPCB's Extended fee applies, price each at
  the quantity a batch of 30 uses, and the reasoning for the value in `why`), `hand` (everything fitted by hand or
  otherwise in the box, with the amount for one controller, what to buy for 30 with spares, `used` = dollars in one
  controller and `buy30` = dollars for the batch) and `tools` (bought once). The page's three Parts list tables,
  their totals and the "where each value comes from" list are built from it in the browser (the block of the script
  that starts "The three parts tables"), and its download link hands over a CSV made from the same data.
  `python3 make_bom.py` writes the same CSV to `daedalus-bom-jlcpcb.csv` (JLCPCB's assembly columns: Comment,
  Designator, Footprint, JLCPCB Part #; board parts only, since the stick is soldered by hand) and prints the sums;
  `--check` says whether the file is out of date.

  **Don't edit the CSV or the tables by hand: change `bom.json`, run the script, and commit both.** The board parts'
  numbers, prices, stock and Basic / Extended class were read from JLCPCB's parts library on 16 November 2026;
  anything that could not be read from a listing or datasheet has a `confirm` note, shown on the page as "To
  confirm". Static text that repeats these figures and must be changed with them: the Cost section (the 30-unit
  breakdown adds the board parts, fees for the Extended parts that carry one, and the `used` figures to $23.18), the
  "Parts" and "Case" rows of the Specifications table, the picks in "Options for each part", the reference letters
  (R6, C10 and so on) in the Wiring section, and the prices in `INFO`. The two grip screws are 6 mm long and the
  four board screws 8 mm: that comes from the case model (`seat_below_pcb` + `insert_depth` leave an 8 mm screw no
  room at the grips), so if those sizes change, work the screw lengths out again.
- `case/daedalus_case.py` and `case/sculpt.py`: the case, the button caps and the board outline as one parametric
  model (`pip install cadquery numpy scipy scikit-image manifold3d`, then `python daedalus_case.py` in that folder;
  it takes a few minutes). Every size is in the `P` dictionary at the top, with the ones still to be checked against
  real parts marked MEASURE. Running it rewrites everything else in `case/`: the STL files to print, `board.step`,
  `board.dxf` (board outline and holes), `template.svg` and `layout.json` (where every part sits on the board).

  **Don't edit those by hand; change `P` and run the script**, then commit the script and its outputs together. The
  outline is the `outline_right` list (each corner of the right-hand half with its own radius; the left half is
  mirrored).

  **Version 4 is sculpted**: `P["topo"]` sets a shallow dome for the front, a flat back with a swell in each grip,
  and the radius each face rolls into the sides with. `sculpt.py` describes that body as a distance field, turns it
  into triangles (marching cubes), and the shell is the space between that surface and the same surface 2 mm further
  in; the holes, posts and slots are still exact CadQuery solids, cut into the triangles with manifold3d. So the two
  shells exist only as STL (there is no STEP of them), the inside of each shell slopes (button bases, post heights
  and the battery pocket are worked out from `body.ceiling` / `body.floor`, not from fixed heights), and there are
  four face-button files because each top follows the surface where it sits. The shells print rim-down with supports
  inside; the back shell's STL has to be turned over in the slicer. Same outline, board and part positions as
  version 3 (125 × 78 mm, a 108 mm board with the radio module at the bottom edge and USB-C dead centre; the board's
  top corners follow the inside of the case, so `layout.json` carries the board's edge as `board_outline` points and
  `board.dxf` has the exact curves). Checked in software for clashes between the shells, the board, the buttons, the
  battery and the parts' datasheet sizes; never printed. The side-view drawing in the page's case section is static
  SVG generated from the model (two slices of the body field, at X = 0 and X = 50); if `topo` changes, redraw it and
  update the sizes in the page's tables. `case/v3/` (flat faces, 21.7 mm thick, prints without supports, same board)
  and `case/v2/` (140 × 85 × 22.7 mm, 122 mm board) are the earlier designs, kept for reference: each has its own
  copy of the model and a STEP file, and running that copy writes the rest of its files beside it. Leave them as
  they are. Version 1 (a plain slab) is only in the git history.
- The page's scripts (inline, at the end): the board drawing and its table are built from `case/layout.json`, so
  they always match the model; the **workbench** near the top (`#bench`, the dark panel; its styles are the `.wb`
  rules and its code the last block of the script) has three tabs. *Build steps* is a 3D viewer with 12 steps
  (`STEPS`: which parts show, which are lit, how far they are pulled apart, which way the camera looks, and the
  step's text); it fetches Three.js r128 from cdnjs when the panel scrolls into view and loads the small in-place
  meshes in `case/view/` (a binary-STL reader is in the page; drag to turn, the steps still read without 3D). *Floor
  plan* draws four layers (front shell, buttons and pad, circuit board, battery and back shell) from
  `case/view/plan.json`, and clicking a part fills the side panel from `INFO` (name, part number, price, pin, note).
  *The working* recomputes play time, charging, delay, weight and cost from the controls and lists each check with
  its limit and its sum written out (`Work.calc`); at the plan settings it must agree with the Specifications and
  Cost tables (35 mA, 30 h, 4.2 h, $23.20), so change both together; the per-unit prices for each batch size are
  `COST` in that block and the first table of the Cost section. `case/view_parts.py` writes `case/view/` (run it
  after `daedalus_case.py`): simplified shells, the printed buttons in place, and plain blocks at datasheet sizes
  for the bought parts. When the assembly steps, a pin, a price or a part changes, update `STEPS`, `INFO` and the
  written sections together; the Specifications table and the parts option tables are static text: when a part, a
  size in `P` or a setting in the sketch changes, change them too; the tester polls `navigator.getGamepads()` and
  lights the buttons in the sketch's order (`NAMES` must match the `Btn` enum in the sketch). The front-view drawing
  near the top is static SVG: its body outline is generated from `outline_right` (lines and arcs through the same
  tangent points as `rounded_polygon` in the model, at 5 px per mm with X = 380 + 5x and Y = 215 − 5y), and the
  buttons are placed by hand at the same scale; if `P` changes, redraw both. `preview.jpg` shows the same drawing.

  **On touch screens (December 2026):** a `@media (pointer:coarse)` block at the end of the workbench's styles makes
  its buttons, part list, sliders and drop-down lists 36 to 44 px tall, and its lists 16 px text, so an iPhone doesn't
  zoom the page when one is opened. Computers don't get it. The workbench stays dark in Light mode, so its links use
  the dark theme's orange there. The contents list has a few pixels more between its lines, and Show the code takes a
  tap above and below its words.

**Whiteboard text in Light mode:** the board is always dark, so every kind of text on it (`p`, `li`, links) needs its own
light colour (`--bt`). Anything that inherits the page colour is unreadable there in Light mode.
