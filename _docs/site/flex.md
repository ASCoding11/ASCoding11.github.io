# flex.js

`e63334287a3deaa3/flex.js` · [All notes](../../README.md)

the rank-up share card (Back Room). `elo.js` loads it only after a rated match (`BackRoomElo.noFlex = true` turns it
off for a game) and calls `BackRoomFlex.check()` with the match result. **Elo tiers:** Bronze (under 1100), Silver
1100, Gold 1250, Platinum 1400, Diamond 1600, Champion 1800 (`TIERS`).

**Places:** it reads `rooms/elo-<folder>/players` once (through the game's own Firebase app) to work out the
player's place among everyone rated in that game; the brackets are #1, top 3, top 10 and top 100 (`BRACKETS`), and a
bracket only counts when the game has at least max(5, 2 × the bracket) rated players. A panel pops up at the bottom
of the game when a match takes the player to a tier, or a bracket, higher than any already celebrated in that game
(kept in localStorage `flex:<folder>` as `{ t, b }`, so bouncing over a line doesn't repeat it). It has **Share
achievement** (the phone's share sheet with the picture and a line of text; the home page's game layer, the phone
page's frame and the home page's phone frame allow `web-share` for this), **Save image** and **Copy link**, and
closes by itself after 20 s (45 s once a button is used). The picture is drawn on a 1080 × 1350 canvas from the
game's phone thumbnail (`m/thumbs/<folder>.jpg`): the game's name, RANK UP or NEW PERSONAL BEST, a shield in the
tier's colours with the place or the tier's first letter, the tier, the place out of how many, the rating and
change, the player's name and "Play at ascoding11.com/<game>" (the typed address; `GAMES` in the file maps each
rated folder to its name and address). English or Spanish follows `lang.js`. `BackRoomFlex.preview('Gold')` or
`preview(10)` shows the panel in any game page for testing. Shell Crackers keeps its own rating and doesn't get the
card.
