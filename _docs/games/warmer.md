# Warmer

`e63334287a3deaa3/warmer/` · [All notes](../../README.md)

Warmer (Back Room, a daily puzzle; off the puzzle lists since 10 Dec 2026 and archived, folder kept), like Semantle:
every guess gets a similarity score (cosine × 100, the secret is 100) and, inside the 1,000 nearest words, a
nearness out of 1000 (999 = the nearest); temperatures run 🧊 Freezing, ❄️ Cold, 🌥️ Cool outside the 1,000 and 🌤️
Tepid, ☀️ Warm, ♨️ Hot, 🔥 Burning inside. Unlimited guesses, hints and give up. Hooks: `add('wins')`,
`max('streak')`, `min('guesses')` on a daily win.

**Spanish:** the page around the game is in Spanish (`sem-data/es.js` for the shared parts, `warmer/es.js` for its
own); the words are English by design, kept out of translation and tagged "En inglés".
