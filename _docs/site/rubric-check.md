# rubric-check

`rubric-check/` · [All notes](../../README.md)

Rubric check, for going through a rubric point by point before turning work in (December 2026; plain JavaScript, no backend, no AI).
The student does the judging: the page never grades a draft or writes for them. Everything is saved in the student's browser under
`rubric-check:v1`; nothing is sent anywhere. On the shared look in `/stage/` ([stage](stage.md)).

**What's saved:** `{v:1, checks, gone, setAt}`. A check is `{id, at, title, draft, pts}` and a requirement is
`{id, t, d, g, max, st, re, note, lv, q}`: `st` is `''`, `y`, `p` or `n`; `lv` is the rubric's levels; `q` is the marked sentences, as text;
`re` says what a new version of the draft did to them (1 = changed, 2 = not found). `at` and `gone` let two open tabs, or a restored
backup, merge check by check with the newer kept. `clean()` checks everything read from storage or a backup: keep it that way, since the
text is drawn into the page. Unreadable saved work is copied aside before a fresh start.

**Reading a rubric** sits between the `reading: start` and `reading: end` comments, tested in `_tests/rubric-check.test.js`. A table pasted
from a page or document is turned into rows with tabs; anything else is read as a list. Pastes from a PDF often lose their columns, so
every requirement can be edited, added or removed by hand. Don't use regex lookbehind here: older iPhones can't load the page with it.

**A new version of the draft** goes through `follow()`: an identical sentence keeps its mark, a similar one moves the mark and asks for
another look, and one that's gone is kept struck through. A requirement waiting for another look isn't counted as met. Text typed in the
draft box but not used yet is kept in `typed`, so a save in another tab can't wipe it.

**The example** (`/rubric-check/#sample`, linked from the Productivity page) is never saved and can't replace real work.
