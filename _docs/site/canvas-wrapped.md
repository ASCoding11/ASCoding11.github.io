# canvas-wrapped

`canvas-wrapped/` · [All notes](../../README.md)

Canvas Wrapped, a year in review for Canvas students (plain JavaScript, no backend). A bookmarklet (its source is
the `collector` function in the page, also shown to visitors there) runs in the student's logged-in Canvas tab,
makes only GET requests to the Canvas API (`users/self`, `courses`, and each course's `students/submissions`), and
hands the result to this page gzipped in the URL hash (`#canvas=`), which the first script in the `<head>` takes out
of the address before analytics loads. It reuses an open Canvas Wrapped tab, so data can also arrive as a
`hashchange`. "Copy my data" and a paste box are the fallback. The steps need a computer, so a
phone or tablet also gets "Send the link to my computer" (`#sendlink`: the share sheet, else a copied link). It sends
only the page's address, never the part after `#`. The data is JSON (`app: 'canvas-wrapped'`, `v: 1`),
checked by `load`; `stats` works out every number for the chosen year, term or all time, `slides` draws the story,
and `card` draws the picture to share. The story has three arrangements in the page's CSS: computers, upright phones (up to 760 px wide) and phones held
sideways (up to 500 px high: one slim row on top, words left, chart right). A slide has to fit between the top row and
Back / Next at 390 × 664, 750 × 342 and 844 × 390; on smaller screens it scrolls and fades out under the buttons
(`#nav` takes the slide's colour from `mark`). The student types are in `TYPES`, with their cut-offs at the end of `stats`.
Nothing is saved except the data in sessionStorage `cw-data` (so a reload keeps the story; closing the tab clears
it) and the school's address in localStorage `cw-school`. The sample student is made up by `sample`. It has its own
bright look (it doesn't load `site.css`, `pages.css` or `theme.js`). Its `preview.jpg` has WebP copies
`preview-1280.webp` and `preview-1920.webp`: make them again if the picture is retaken. No ads on this page.

Course names and titles in the slides wrap even with no spaces in them (`overflow-wrap:anywhere` on `.s p` and `.list span`).
