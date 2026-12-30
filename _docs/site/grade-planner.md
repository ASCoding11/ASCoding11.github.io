# grade-planner

`grade-planner/` · [All notes](../../README.md)

Grade planner, a grade calculator that works backwards from the grade a student wants (December 2026; plain JavaScript,
no backend). Everything is saved in the student's browser under `grade-planner:v1`; nothing is sent anywhere. On the
shared look in `/stage/` ([stage](stage.md)).

**What's saved:** `{v:1, classes, gone, setAt, scale, round, late}`. A class is `{id, at, name, mode, goal, cats, items, cid, canvas, period}`:
`mode` is `weights` or `points`; a category is `{id, name, weight, drop}`; a score is `{id, name, cat, got, max, st}` with `st` one of
`done`, `todo`, `guess`, `missing`. `at` is when the class last changed and `gone` holds deleted ids, so two open tabs (or a restored
backup) merge class by class with the newer one kept. `clean()` checks everything read from storage, a backup or Canvas: keep it that way,
since names are drawn into the page. Unreadable saved work is copied aside before a fresh start.

**The maths** sits between the `maths: start` and `maths: end` comments and is tested in `_tests/grade-planner.test.js`.
- Weights are scaled up while a category has nothing graded, as Canvas does. Weights over 100 count as extra credit. No weights at all: counted by points.
- Dropping the lowest finds the scores that leave the best percent, which isn't always the lowest score.
- Missing work is a zero, now and at the finish. "My guess" counts only towards the finish.
- What you need is searched for, not solved, because dropped scores make it uneven; it's rounded up to a tenth, and every percent shown is cut, never rounded up, so nobody is told 90% at 89.96%.

**Bring in from Canvas:** a bookmark reads classes, category weights and scores from Canvas with the student's own login and opens this page
with them after the `#`, which browsers don't send to a server; the page takes it out of the address straight away. Bringing them in
again keeps goals, guesses and scores added by hand. Only tested against a made-up Canvas, not a real school's.

**The example** (`/grade-planner/#sample`, linked from the Productivity page) is never saved and can't replace real classes.

GPA is unweighted, from the letters on the student's scale. It doesn't know about honours or AP points.
