# Poopdle

`e63334287a3deaa3/poopdle/` · [All notes](../../README.md)

Poopdle (Back Room, Nico's idea; archived on 10 Dec 2026 and brought back, cleaned up, on 15 Dec 2026), a daily word
ladder like Weaver: change one letter at a time from the day's start word to POOP, every step a real word.

**`words.js`** has 3,074 four-letter words: 1,873 everyday words (start words and hint words) and 1,201 rarer ones
that are accepted too. Built once from sindresorhus/word-list and pyspellchecker's English list (both MIT), ordered
by wordfreq frequency, then checked by hand: no names, abbreviations, swearing, slurs or grown-up words.

**Kept school-friendly (December 2026):** POOP is the one joke; gross, crude or unkind words are out of both lists
altogether (FART, BUTT, BARF, PUKE, SNOT, ZITS, the other toilet words, slang for drugs and drink, and a slur), and
words that are fine to type but not nice to be handed as the day's start word or a hint (BEER, WINE, WEED, GUNS,
KILL, STAB, BOMB, DUMB, JERK, BURP, SCAB, KISS and the like) are in the rarer list, so they still count as steps.
The comment at the top of `words.js` says the same; keep new words to that rule.

**`ladder.js`** (sets `window.Ladder`, also runs in Node) finds shortest ladders by breadth-first search over all
accepted words, so par can't be beaten. Daily start words are everyday words whose shortest ladder to POOP is 4 to 8
steps **and** can be done with everyday words only (938 words); they come round in a seeded shuffle
(`poopdle-cycle-<n>`), so none repeats for over two and a half years. Puzzle #n is the n-th word of that order;
changing either word list changes future start words (the December 2026 clean-up reshuffled them from #45, 15 Dec
2026, on; records already saved are untouched). Undo goes back a word but the move still counts; Hint first names
the letter to change, then a word on a shortest ladder (everyday words first); Give up (tap twice) shows a shortest
ladder. Letters already matching the goal are green. Unlimited has random start words and a "Goal: any word" switch
for random goal words.

**The page:** the ladder, then the Daily / Unlimited switch, the hint line, Undo, Hint and Give up, and on touch
screens an on-screen keyboard (with the phone sideways the ladder sits on the left and the panel on the right). The
Leaderboard is the trophy in the top bar: stats.js puts its own button in the hidden `#lbHold` (`data-board-in`) and
the trophy presses it, as on Sudoku, so nothing is added under the keyboard or beside the ladder. The same row, with
the Ranked | Unranked switch, shows at the end of Statistics and goes back when it closes. Typed letters pop
in, a new step's tiles pop in left to right, the goal row bounces in a wave on a win (all off with reduced motion).
Storage: `daily:poopdle` (`score` = moves over par), `poopdle:day` and `poopdle:free` (the ladder, moves, emoji log,
hints, times), `poopdle:any`, `poopdle:seen`. Share: one square per move (🟩 closer, 🟨 no closer, 🟥 further, ↩️ undo,
💩 arrival), no words. Hooks: `add('wins')`, `max('streak')`, `add('perfect')`. On Thanksgiving Day 2026 the start
word is CORN (set where the daily is started in `index.html`; par 4).

**Spanish:** `es.js` has its words (lang.js); the ladder words are English by design and tagged "En inglés".
**Looks:** `locker.js` (see `pagelooks.js`) draws themes, ladder styles round the rungs and win effects, played when
the ladder reaches the goal. The colours of the letters stay the game's own.
