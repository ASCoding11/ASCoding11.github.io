# Test me

`test-me/index.html`, public, on the Productivity page. A student pastes notes with terms and definitions and gets quizzed on them. No AI, no account, no server.

**Look.** The shared `/stage/` look (`_docs/site/stage.md`).

**Storage.** `localStorage['test-me:v1']`: `{v:1, sets:[{id, at, title, mode, exam, cards:[{id, t, d, box, due, last, n, miss}]}], gone:{id:time}, setAt}`. `exam`, `due` and `last` are whole local days since 1970. `at` is when a set last changed and `gone` remembers deletions, so two open tabs merge instead of overwriting each other; the newer copy of a whole set wins. Unreadable saved work is copied to `test-me:v1:unread` first. The example (`#sample`) is never saved, and neither is a round in progress. Keep the key and the fields.

**Reading notes** (`readNotes`, between the `reading: start` and `reading: end` comments, tested in `_tests/test-me.test.js`). It takes `Term: meaning`, dashes, `=`, tabs (tables and Quizlet exports), questions with answers, a term with its points underneath, and short "X is ..." sentences. Lines it can't use are shown to the student instead of guessed at. Paragraphs don't work well, and the page says so. The same term twice becomes one card. No regex lookbehind: iPhones before iOS 16.4 can't load the script.

**Checking an answer** (`check`). Capitals, punctuation and a leading "the" don't matter. One slip counts in answers of five letters or more, and is shown. Numbers must be exact, and another card's answer is always wrong, so meiosis never passes for mitosis. "I was right" overrides it. The term is blanked out of its own definition. An answer too long to type is asked as a flip card.

**When cards come back** (`graded`, `dueOn`, `pickRound`, between the `timing` comments). Only the first try in a round moves a card. Right when due goes up a step (1, 3, 7, 14, 30 days); right again before it's due changes nothing; wrong comes back the next day. With a test date, every card is due once more the day before. A missed card also returns after three others in the same round until it's right.
