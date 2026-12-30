# prompted

`prompted/` · [All notes](../../README.md)

Prompted, a supplemental essay tracker for college applicants (plain JavaScript, no backend; everything is saved in
the student's browser under `prompted:v1`). Students add schools with a plan and deadline, paste a supplement page
to pull out each prompt with its word or character limit and whether it's optional (`parsePrompts` in the page),
write drafts with a live count, save and restore versions, and start new essays from existing drafts. A reuse map
groups similar prompts across schools by kind (Why us, academic interest, community, and so on). Backups download as
JSON; all drafts download as one .txt. Restoring one is in "Your data", and also on the start screen while there are no
schools (`#heroRestore`), so a student on a new computer can bring their work over; both use the same file picker and
`restoreMsg` puts any problem next to the button that was pressed. Once there's a school the page drops its intro and leads with the overview
(`body.in-use`); a school's prompts can be folded away (`shut`, and submitted schools start folded); example schools
carry `sample` so "Clear the example" removes only them. `tidy` checks saved data and backups before they're shown,
two tabs are put together field by field (`takeIn` and `weave`, on the `storage` event and again before each save) against
the last save both had seen; if both rewrote one draft the other text is kept as a version. Each save carries `rev` and
`from` (the save it was built on), which is how two saves in the same instant are told apart. Work that can't be read is
copied to `<key>:unread` first, and notes to the student go inside
whichever dialog is open, because a dialog covers everything else on the page. `prompted/schools.js` is the school
library: the U.S. News 2027 top 50 national universities with their 2026–27 supplement prompts (as short summaries
in our own words, with real limits), choose-N sets, college- or program-specific prompts keyed to the student's
intended major, application plans and deadlines. UC campuses share one application, so they're added as a single
school. Update the file each August when schools publish new prompts, and keep every prompt as a summary in your own
words: don't paste schools' official prompt text into this repo, even though it's posted publicly. Its `preview.jpg`
has two WebP copies beside it, `preview-1280.webp` and `preview-1920.webp`, which the home page shows (see
`index.html`): make them again if the picture is retaken. No ads on this page.

**Deadlines:** when a date in `schools.js` turns out to be wrong, correct it there and add the old date to its
`fixes` list: `tidy()` in the page then corrects the copies already saved in students' browsers and tells them
(`sayFixed`).

**Phones:** the Add schools search (`.lib-top`) sticks to the top of the dialog only on tall, wide screens: on an
upright phone and on anything up to 560 px high (a phone held sideways) it scrolls away with the list, or it would
cover it. Every box you type in is 16px on touch screens, so an iPhone does not zoom the page.

**Long names and links (December 2026):** a school's notes and its prompts wrap a link or a long word with no spaces
(`overflow-wrap:anywhere`), so nothing is cut at the card's edge on a phone.

**Motion (December 2026):** windows and the messages at the bottom come in with a fade and small rise (0.22 s,
`@starting-style`, styles only) and close at once, so nothing covers the list while it redraws. Off with reduced motion;
a browser without `@starting-style` just shows them.

**Reading a pasted page.** `parsePrompts()` finds each prompt with its limit (numbers or words, words or characters), a
limit set for a group ("each", "choose one") and one-line questions. A line that has no limit of its own and doesn't ask
anything is probably the page's menu or footer: it comes back with `on: false`, so the dialog lists it last, unchecked and
without the group's limit. `on` and `likely` are only for the dialog and are never saved.

**Typing a top 50 school by hand.** "Add any other school" checks the name against the library (`libMatch()`: short name,
full name, id, nickname, or the start of only one full name) and, if it's there, offers its ready-made prompts. It never
blocks the name, and it isn't shown when editing.

**Finding a school by its nickname.** `LIB_AKA` in `index.html` lists what students call a school ("UMich", "UW Madison",
"WUSTL"); its id in `schools.js` counts too. The Add schools search (`libFind()`) puts an exact name or nickname first, then
names holding what was typed, and only if nothing does, looks for each word on its own ("John Hopkins"). A nickname two
schools share ("NU") lists both in the search, and typed by hand offers neither. A new school with a well-known nickname
needs a line in `LIB_AKA`; it only affects finding a school, never what is saved.

**Keyboard place.** `render()` rebuilds the lists, so it puts the focus back on the same button (`keepPlace()`), or that
school's Edit button, or the overview heading. New buttons inside the lists need `data-act` and `data-id` for this.

**Printing** leaves out the controls and prints the list in dark ink on white. With an essay open, only that essay prints, at
its full length. The dark theme's colours sit inside `@media screen`, so they never reach the paper. The full length
comes from `field-sizing: content`. Firefox and older Safari don't have it, so there each box is printed from a plain copy of
its text (`.onpaper`), made on `beforeprint` and removed on `afterprint`. The copy is never saved.

**The editor (December 2026).** The live count sits in the dialog's header, so it stays in view while a draft scrolls. Limit,
unit, kind and required are folded into one line (`#edSetBox`, `setLine()`) unless the prompt has no limit yet, so on a phone
the draft is on the first screen. Status is in the row under the draft.

**"Choose one" sets in a paste.** `parsePrompts()` gives the options after "respond to one of the following" a shared `set`
(`{id, n}`); a prompt with a different limit, or without the options' numbering, ends it. The preview shows them as "Choose 1
of these", which can be changed. Adding them uses the library's own fields (`group`, `pick`, `pickLabel`, `groupOpt`), so only
N count as required. A line ending in a form's `*` ends that question.

**The main Common App essay.** Prompts belong to schools, and this one belongs to all of them, so once there's a Common App
school from the library the overview offers it (`mainState()`, `#mainBanner`). It is added only on a press, as an ordinary
school entry with `main: true` and one 650-word essay, and isn't counted as a school. It's due with the first Common App
school; if an earlier one is added later the banner offers to move it. "No thanks" is kept in `prompted:nomain`.

**Up next** shows a "choose 4 of 8" set nobody has started as one line, not as the first four.
