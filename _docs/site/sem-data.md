# sem-data

`e63334287a3deaa3/sem-data/` · [All notes](../../README.md)

shared files for the two daily meaning games (Nearword, Warmer). Closeness in meaning comes from real word vectors:
GloVe 6B 300d (Stanford NLP, Wikipedia 2014 + Gigaword 5, Public Domain Dedication and License); nothing is computed
in the browser except a lookup, and nothing is loaded from other sites.

**`words.txt`**: the 22,101 guessable words, one per line, alphabetical (line *n* = word number *n*): common
lowercase dictionary words from SCOWL (sizes ≤ 40, via the npm package wordlist-english, MIT; SCOWL's notices are in
`SCOWL-Copyright.txt`) ordered by how common they are in GloVe's corpus, the first 22,000 plus a hand-picked list of
everyday words news text undercounts (kitten, crayon, snowman…) and every secret word; no names or abbreviations,
and rude words, slurs and sexual words are left out. A word ending in `*` (214 of them: drink, drugs, weapons,
violence, insults and a few borderline words) can be guessed but the game never shows it by itself (hints and the
closest-words list skip it).

**`d/000.bin` … `d/429.bin`**: one file per secret word (430, about 11 KB each, 4.8 MB in all; a game downloads only
the one it plays), zlib-compressed: the 1,000 words nearest the secret in exact order with their similarity (cosine
× 10000), and for every other word a "level" by rank (1,001–1,200, 1,201–1,400 … 13,001–22,101) with each level's
average similarity; the format is described at the top of `tools/build.py`. Ranks past 1,000 are shown as the middle
of the level (Nearword shows them with ~) and scores past 1,000 as the level's average (Warmer shows one decimal),
so they are approximate. The secret word is the first word in its file; files have no names or words in them that
give the answer away, but anyone reading the files could find it, as with any game like this.

**`sem.js`** sets `window.Sem`: the daily choice (puzzle #1 is 2026-11-01, local date; days walk through the files
in order, which the build shuffled, then a new seeded shuffle each 430-day round; Warmer runs 215 files ahead of
Nearword so they never share a word on a day; the count is `COUNT` in sem.js and must match the files), loading
`words.txt` and a day file (it uses the browser's `DecompressionStream` and has its own small inflate for older
browsers), the `daily:<slug>` record, and `Sem.game(cfg)`, the whole game page both games share: top bar, How to
play, Stats with countdown and share, the guess box (Enter to guess; on touch screens an on-screen keyboard with an
"abc" key for the phone's own keyboard), the latest guess on its own and the sorted list, Hint (adds the word ranked
about halfway between your best guess and #1, never the answer), Give up (a loss), and after the game the 100
closest words. Progress is saved in `<slug>:day` and, for Unlimited, `<slug>:free` (by word, so it survives a
rebuild of the word list); `<slug>:seen` marks How to play as seen.

**The phone's own keyboard** (the "abc" key, `sys` in the code): the page's letter keys go, except the way back ("⌨
Game keys"). `fitKeys` keeps the page inside `visualViewport`, because an iPhone slides and shrinks only what you
see, not the page: it sets `--vt`/`--vb` and puts `low` (upright, 420 px or less left) or `tiny` (sideways, 240 px or
less) on the body, and the CSS drops everything but the list, the latest guess and the guess box.
On a sideways phone the Leaderboard row from stats.js sits under the list, not under the keyboard: below the keys it
pushed the bottom row of letters off the screen.

**`sem.css`** is the shared look (Deepword's colours and fonts). **`tools/build.py`** rebuilds `words.txt` and `d/`
from the downloaded vectors and word lists (instructions at its top; the vectors are 480 MB and aren't in the repo).
Rebuilding with a different word list or secret list changes future daily words and makes saved games of the day
restart, so do it rarely; with the same inputs it gives byte-identical files.
