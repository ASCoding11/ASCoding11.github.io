# gamefind.js

`gamefind.js` · [All notes](../../README.md)

`gamefind.js` (site root, December 2026): the matching behind the game search, with no page code in it:
`GameFind.index([{name, id, old, words, kind, line, text, down}])` and `GameFind.search(index, text)`, which returns
the hits best first, the corrected words when it fixed a typo (`fixed`), whether it had to settle for some of the
words (`loose`), and whether what was typed is another company's game (`like`, from the items' `like` lists).
Strongest first, a typed word can match a whole word, the start of one, a word that means the same (`SAME`: gun /
shooter / fps, soccer / football / fútbol, scary / horror…; whole words only, so "car" doesn't find "cards") or part
of a name, and only when none of those is good does it look for typos: one to three wrong, missing, extra or swapped
letters depending on the word's length, also in a word still being typed, and words that sound the same ("soduko").
Words next to each other are also tried joined up, so "slip stream", "bedwars" and "2player" all work. A match on
the name beats one on a keyword or type, which beats one in the description, and a description only counts when
nothing better was found. Archived games rank lower (`down`). It runs in Node too (`require('./gamefind.js')`, then
`globalThis.GameFind`), so changes to the points can be checked against a list of searches. Loaded as
`/gamefind.js?v=…` by the Back Room, phone and public Games (`play/`) pages; gamesearch.js fetches it itself in the
home page's copy.
