# Sleight

`e63334287a3deaa3/sleight/` · [All notes](../../README.md)

Sleight (Back Room; off the puzzle lists since 18 Nov 2026 and archived, folder kept), a daily cryptic clue like
Minute Cryptic: letter boxes with the letter count, five hints taken in order (1 underlines the definition, 2 names
the kind of wordplay and its indicator, 3 explains the wordplay, 4 gives the first letter, 5 shows the answer),
wrong answers cost nothing; the score is hints used (lower is better) and showing the answer counts as a loss.
Afterwards the clue is shown with its definition underlined and indicator dotted, and a breakdown of how it works.

**`clues.js`** holds 128 clues written for the site (`c` clue, `a` answer, `d` definition, `t` type, `i` indicator,
`p` explanation; the third hint is `p` with “the answer” in place of the answer and the article before it, so write
the answer in capitals wherever it stands and never in small letters), covering anagrams, hidden words, reversals, charades, containers, homophones, deletions, double
definitions, first letters and &lits; every anagram, hidden word, reversal, container and deletion was checked by
script against its answer. The first time round, days follow the file's order, which goes from easier to harder.
Hooks: `add('wins')`, `max('streak')`, `add('clean')` on a daily solve with no hints.
