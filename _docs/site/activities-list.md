# activities-list

`activities-list/` · [All notes](../../README.md)

Activities list, for writing college activities and honors to the Common App's limits (December 2026; plain JavaScript, no backend).
Everything is saved in the student's browser under `activities-list:v1`; nothing is sent anywhere. On the shared look in `/stage/`
([stage](stage.md)). It sits beside [Prompted](prompted.md), which does the essays; the two don't share data.

**What's saved:** `{v:1, entries, gone, setAt}`. An entry is `{id, at, pos, kind, grades}` plus, for `act`, `type, role, org, desc, when, hrs, wks, go`
and, for `hon`, `title, levels`. `pos` is the order; `at` is when it last changed and `gone` holds deleted ids, so two open tabs (or a restored
backup) merge entry by entry with the newer one kept. `clean()` checks everything read from storage or a backup: keep it that way, since
the text is drawn into the page. Unreadable saved work is copied aside before a fresh start.

**Limits** are in `MAX` and `LIM`: 10 activities (role 50, organization 100, description 150) and 5 honors (100). Common App's 2026–27
update says the activity limits don't change and the position box becomes optional. It publishes no number for the honors box; 100 is what
guides agree on, and the page tells students to check. Look again each August. The type list is in our own words, so it says "pick the closest".

**Trims** sit between the `trims: start` and `trims: end` comments and are tested in `_tests/activities-list.test.js`. They run safest first,
"Trim to fit" stops as soon as the text fits, and they only cut or shorten: never add a rule that puts in a claim the student didn't write.
Boxes take more than the limit on purpose, so a long draft can be pasted and cut down.

**The example** (`/activities-list/#sample`, linked from the Productivity page) is never saved and can't replace a real list.
