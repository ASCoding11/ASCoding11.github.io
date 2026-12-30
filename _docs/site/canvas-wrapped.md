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
checked by `load`; `stats` works out every number for the chosen year, term or all time (with `more` for the longer story's numbers), `slides` draws the story,
and `card` draws the picture to share. The story has three arrangements in the page's CSS: computers, upright phones (up to 760 px wide) and phones held
sideways (up to 500 px high: one slim row on top, words left, chart right). A slide has to fit between the top row and
Back / Next at 390 × 664, 750 × 342 and 844 × 390; on smaller screens it scrolls and fades out under the buttons
(`#nav` takes the slide's colour from `mark`). The student types are in `TYPES`, with their cut-offs at the end of `stats`.
Nothing is saved except the data in sessionStorage `cw-data` (so a reload keeps the story; closing the tab clears
it) and the school's address in localStorage `cw-school`. The sample student is made up by `sample`. It has its own
bright look (it doesn't load `site.css`, `pages.css` or `theme.js`). Its `preview.jpg` has WebP copies
`preview-1280.webp` and `preview-1920.webp`: make them again if the picture is retaken. No ads on this page.

Text typed or dropped into the paste box that isn't the data gets the same message as a bad paste, once the typing
pauses. Closing the story puts the keyboard back on whatever opened it (`from`), or on the sample button.

Course names and titles in the slides wrap even with no spaces in them (`overflow-wrap:anywhere` on `.s p` and `.list span`).

**Which year opens, and the greatest hits (December 2026):** the story opens on the newest year with at least a quarter
as many things turned in as the busiest year (`mainYear`), else on All time, so an early January doesn't open on a
nearly empty new year. The menu still lists every year and term. The five greatest hits are picked by
percent (capped at 100) weighed by points (`worth` in `stats`), so a 99 out of 100 final beats full marks on a one-point ticket or a five-point
bonus; the five picked are then listed by percent. The name on the first slide shrinks with its longest word, so a long
first name is never split.

**The longer story (December 2026):** up to 17 slides, and a slide is left out when its numbers aren't there (the
course awards need two courses, the phases two months with three things each, the top word a word in three titles,
the early finish something two days ahead). `more` works out the new ones from the same data, in the browser: the
homework bedtime (the middle of everything handed in between 6 PM and 5 AM) and the latest night, the day of the
week, the course awards (`o.awards`: a course wins one at most and needs four things with a due date), the earliest
finish with the hours of head start, the fastest hour, the phases of the year (`PHASES`: one name per month, each
name used once, and the month carries its year when more than one year is in view), the top words in assignment titles (`STOP` is the words left out) and the genre (`o.genre`: made
from the peak hour, the most common kind of work and the student type). The bookmark (`collector`) is unchanged: it
reads nothing new. Every name and title from Canvas goes through `esc` before it is drawn.

**The picture and sharing:** the last slide's tick boxes ("Show my" name, courses, average) say what `card(o, show)` draws: the first name at
the top, the top five course names (unticked, four numbers with no names take their place) and the
average (off until ticked). The picture always ends with ascoding11.com/canvas-wrapped. Share (shown where the
device has a share sheet) hands over the picture, one line with the student type and the page's own address
(`LINK`); Copy the link copies that address. Neither ever sends the Canvas data, and nothing is uploaded: the picture
is made in the browser. The last slide has to fit like the others, so its tick boxes sit in one row (`.cks`) and the
picture is shorter on a small phone. A tick box
or period change drops the old picture at once (`draw`), so Share and Save can't send what was just unticked.

**Printing** keeps the cards' colours (`print-color-adjust: exact`), because their text is light and would vanish on white
paper. The page around them prints white.

**What to try next (December 2026):** a slide of up to three things to do (`o.tips`, made at the end of `more`), with a link to Docket. In order: missing work, the course that is late most (three or more) or else closest to the deadline, scores a day early against the final hour, the day most work goes in, and nights after 11 PM. Each needs enough numbers behind it: the score one uses only work handed in on time, with eight graded things on both sides and a gap of three points, so it can't be a late penalty talking. Nothing to say means no slide.
