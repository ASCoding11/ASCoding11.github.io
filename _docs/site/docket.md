# docket

`docket/` · [All notes](../../README.md)

Docket, a study planner for students on Canvas, Moodle or Schoology (plain JavaScript, no backend; everything is saved in the student's
browser). It imports assignments three ways: a bookmarklet that reads the Canvas API from the student's logged-in
Canvas tab and hands the data to Docket in the URL hash (its source is the `bmSrc` block in the page), the Canvas
calendar feed / any `.ics` or Google Calendar `.zip` export, or pasted text: a Canvas assignments page, or the student's own list. It
estimates time and difficulty per assignment, then schedules study sessions around calendar events and the student's
activities. Once there are tasks the page drops its intro and leads with the plan (`body.in-use`). An imported
assignment is matched to one that's already there by id, else by title and due time (`findSame`), so the bookmark,
the feed and pasted text don't make copies, and a due date or class the student changed stays unless the teacher
moves the date. The session going on right now is pinned in `S.live`, so redraws don't slide it later. Everything is
one object in localStorage `docket:v1`; two tabs follow each other through the `storage` event, and Study hours has
a JSON backup and restore (`tidy` fills in or drops anything damaged). A plan that can't be read at all is copied to
`docket:v1:unread`, with a Download offer, before a new one is saved. The bookmark reuses an open Docket tab, so an
import can also arrive as a `hashchange`. Its `preview.jpg` has two WebP copies beside it, `preview-1280.webp` and
`preview-1920.webp`, which the home page shows (see `index.html`): make them again if the picture is retaken. No ads
on this page.

**Moodle and Schoology calendar files.** Both write a due date as a plain event, so `finishEvent` checks each one-off
event with `moodleTask` and `schoologyTask` before keeping it as an event. Moodle: a numbered uid (`123@site`), a category
(the course), no length, and a title ending "is due" (assignment) or "closes" (quiz). "opens", "is due to be graded" and
events with no category stay events. Schoology: the event's link goes to `schoology.com/assignment/<number>`; the class isn't
in the file, so it's left blank. They are saved like any other calendar assignment (`src:'ics'`, id `ics-<uid>`), and
`fromCanvas` decides whether the page may say "Canvas" on one. The Moodle rule follows Moodle's own export code. The
Schoology rule follows one real event a user posted online, so check it against a real file when one turns up. Blackboard
and Brightspace files aren't recognised yet; their due dates stay events.

**Several files at once.** `handleFiles` copies the file list before it reads anything. The change handler clears the
file box straight away, which empties the live list, so without the copy only the first file is imported.

**On a phone or tablet** (`(hover:none) and (pointer:coarse)`) the Canvas tab puts the calendar feed first and shows the
bookmark as copy-the-code only: no drag button or keyboard shortcuts, since there is no bookmarks bar. `.on-pc` and
`.on-touch` hold the words that differ. Under 520 px the add tabs drop their "a" (`.lg`) so all four fit.

**Speed with a full plan (December 2026):** every press draws the whole plan again, and that writes hundreds of dates and
times. `fmtTime` and `fmtDay` share one `Intl.DateTimeFormat` each (`timeF`, `dayF`), which `render()` drops so a change of
time zone shows. Don't go back to `toLocaleTimeString` there: it builds a new formatter on every call, and was about half
of the script time of a press.

**Long names (December 2026):** class names and titles come from Canvas and can be very long, or one long string with no
spaces (`Biology_Honors_Section_004_…`, a link, a file name). Anything that shows one wraps (`overflow-wrap:anywhere`):
the task rows, today's list, the day list, activities and the figures at the top. A task's title takes up to two lines
and the line under it (class, due date, sessions) is never cut, so the due date always shows. Try a change with names
like those on a phone upright and sideways.

**Motion (December 2026):** the session pop-up and the messages at the bottom come in with a fade and small rise (0.2 s,
`@starting-style`, styles only) and leave at once. Off with reduced motion; a browser without `@starting-style` just
shows them.

**Pasting your own list.** `parsePaste` first tries `parseOwnList`: one piece of work per line, or a day heading with
the work under it. It reads calendar dates and day words (today, tomorrow, Friday, "next Friday" = that day in the week
after this one; weeks start on Monday). "Sat" and "Sun" only count after "due", "by" or "on", so an SAT prep line isn't
given a date. A line with no date is never dropped quietly: it goes in `skipped` and the preview names it. Text with
signs of a Canvas or Classroom page (`PAGE_LINE`: points, "available until", "posted", `|`) skips this and goes to the
Canvas reader, which must keep giving the same titles and dates as before. Saved items are the same as other pasted
ones (`ext: 'paste-…'`), so pasting a list twice doesn't add it twice.

**Tests with no time (December 2026).** A test or quiz added by hand or pasted with no time is saved as due 11:59pm like
anything else, but `buildPlan` plans it to be finished before that day starts (`dayOf`), since tests are sat during the
day. Only the plan uses that; the saved date doesn't change. Canvas and calendar work keeps its own time, since a quiz
there really can close at 11:59pm. A test that is today still gets today's free time.

**Class from the title (December 2026).** When a hand-added or pasted task has no class, `guessCourse` reads one from
its title: a class the student already has (or its short name), else a school subject (`SUBJECTS`). Two matches, or
none, means no class. It runs once, when the task is added, and the paste preview shows it. Add a subject only if the
word isn't common in other classes' work ("French Revolution" is history, so it gets none).

**Editing a title.** Hand-added and pasted tasks have a Title box in their details. Imported ones don't, because
`findSame` matches them by title. Pasting the same list again keeps a changed title.

**On phones** Today starts closed in the seven-day list, as it's in its own card above, and messages show near the top,
clear of the Done buttons.

**Times that look wrong are said out loud.** An activity or study hours that end before they start still run past
midnight, as before, but the message after adding says so ("it runs until 5pm the next day") and the hours table shows
"the next day" under the end time as soon as it's changed (`nextDay`; the table isn't redrawn while the cursor is in
it). A task added with a due date that has gone by says it counts as overdue.

**Printing** leaves out the add box, the time steppers and the other controls, and prints tasks, totals and the week in dark ink
on white without splitting a task across two sheets. The dark theme's colours sit inside `@media screen`.
