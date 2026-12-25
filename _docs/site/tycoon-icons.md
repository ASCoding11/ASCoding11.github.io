# tycoon-icons.js

`e63334287a3deaa3/tycoon-icons.js` · [All notes](../../README.md)

the little pictures of the tycoon games (`window.TycoonIcons`, or `require` in node), drawn in code in one style: a
32 × 32 square, flat colours, a dark outline. They take the place of emoji, which look different on every system and
have no outline, so a yellow ⚡ was lost on a yellow chip. Loaded by the Woodshop and the Mine.

The texts in a game still hold the emoji; they are swapped where the text goes on the screen, so the words and their
Spanish stay as they are. `TycoonIcons.html(s)` swaps all it knows in ready HTML (escape names first), `.page()` does it
once for the elements with class `tic` in a page's own markup, `.draw(ctx, e, x, y, size)` puts one on a canvas (the pads
on the ground, the badge over a sleeper); `.split(s)` cuts a text for a canvas where the pictures are (`A.text` in the Mine). An emoji without a drawing is left as it is. `'\uE001'` is a plank, which has no emoji.

Some are drawn as what they stand for in these games, not as the emoji: 👋 is a signpost, 🛒 a shopping bag, 💲 a price
tag, 🚜 a forklift, 🪚 a saw blade, ♨ a kiln. To add one, add a line to `I` (the comment at the top says how the layers
work) and look at it at 20 px and on yellow. Each game's `test.js` fails when it uses an emoji
that has no drawing.
