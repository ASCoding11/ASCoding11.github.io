# harvest-steps

`harvest-steps/` · [All notes](../../README.md)

the Harvest Steps workbench (public, in the sitemap, with a card on the Engineering page and in the home page's
Engineering card). Unlike the other two engineering projects it lives in this repo: one self-contained `index.html`
(Three.js r128 from cdnjs, like the games; if cdnjs is blocked it loads the site's own `lib/three/r187/` copy
instead) plus `preview.jpg` for the cards. When the browser can't start 3D graphics, `has3D` is false: a stand-in
renderer draws nothing, a message (`#no3d`) sits where the model would be, and every tab, slider and list still works. Five tabs, kept in the address as
`#sequence`, `#blueprint`, `#physics`, `#market` and `#prototype`: an animated footstep through the tile, an
exploded parts view with a datasheet per part (click a part or pick it from the list), an energy calculator, a
schematic market day, and a bench prototype build guide (how the circuit works, an SVG schematic, parts and tools,
frame assembly, a 12-step soldering walkthrough whose perfboard view is drawn by `buildBoard()` from `PB_PARTS` and
highlights each step's parts from `STEPS`, multimeter checks, first power-up, the Arduino logger sketch with
calibration, test plan and troubleshooting). All the numbers come from one function, `model()`: walker mass × g ×
plate travel, minus the return springs (60 N preload, 15 N/mm), times the gear, generator and electronics
efficiencies; the market tab uses the same result, so changing an input on the physics tab changes it too. Visitors
(60,000 on a peak day) and the electricity price ($0.29/kWh) are sourced figures named on the physics tab; steps per
visitor (6, 60 or 400 for coverage A, B or C) are estimates. Nothing is stored. `window.__hs` (`seek`, `setTab`,
`setMode`, `select`, `showStep`) is there for screenshots and tests. Works with touch: drag to turn, pinch to zoom;
on narrow screens the panel moves under the 3D view. Its `preview.jpg` has two WebP copies beside it,
`preview-1280.webp` and `preview-1920.webp`, which the home page shows (see `index.html`): make them again if the
picture is retaken.

**Opening fast (December 2026):** the 3D library is loaded just before the page's own script at the end of the body
(with a low-priority `preload` in the head), not in the head, so a phone shows the page while it downloads. Readouts
written on every frame go through `say(id, text)`, which only touches the page when the words change (so nothing else
should set those elements), numbers through `fmt()`, which keeps its formatters, and the 3D view isn't drawn while
it's scrolled off the screen (`stageSeen`).

**Fingers:** on touch screens the sliders take a tap in a 38 px tall strip (they were 16 px), and so does the link back to
Engineering projects. Computers are unchanged.

**Links in the header line** (`.crumb a`) are underlined all the time, because they sit next to plain text and colour alone
does not tell them apart. Hover makes the line thicker.

**Printing** leaves out the controls and prints the whole code block, however long, in dark ink on white.
