# Nearword

`e63334287a3deaa3/nearword/` · [All notes](../../README.md)

Nearword (Back Room), a daily "find the secret word" game like Contexto: every guess shows its rank among all the
words by closeness in meaning to the secret (the secret is #1), with a bar that is green in the top 300, yellow to
1,500 and red beyond. Unlimited guesses, hints and give up. Hooks: `add('wins')`, `max('streak')`, `min('guesses')`
on a daily win. Play unlimited, on the end card of the day, goes on with the Unlimited word that was begun; Next word
and New word start another. Two guards in `start` (`sem-data/sem.js`): a saved Unlimited word
that turns out to be the daily word you have already finished is not reopened, and the end card is hidden before the
next word loads, so its buttons cannot be pressed for the old one.

**Spanish:** the page around the game is in Spanish (`sem-data/es.js` for the shared parts, `nearword/es.js` for its
own); the words are English by design, kept out of translation (`data-noi18n`) and tagged "En inglés".

**Looks:** `locker.js` (see `pagelooks.js`) draws themes, bar styles and win effects, played when the word is found
(`finish` in `sem-data/sem.js`). A bar style is a material (paint, brick, glass…) laid over the bar: its green,
yellow or red is the clue and stays.
