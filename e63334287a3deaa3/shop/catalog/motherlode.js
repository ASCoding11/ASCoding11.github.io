// Idle Mine Tycoon: its looks, not on sale yet. The game draws every one of them (motherlode/js/looks.js) and shows them to
// captains; adding  live: true  below and running server-data.js puts them on sale (tycoon-looks.js).
// Priced like Roblox tycoons; the price rows are in Robux (Roblox, in the app).
// The second row of a slot, from 61, was earned by playing until 24 December 2026; now every look comes only out of the drops.
(window.BACKROOM_CATALOG = window.BACKROOM_CATALOG || []).push({
  game: 'motherlode', name: 'Idle Mine Tycoon', prefix: 'ml', like: 'Roblox tycoons', bench: 'robux',
  prices: {
    worker: [99, 199, 349, 499, 799],
    cart: [99, 199, 299, 449, 699],
    theme: [149, 249, 399, 599, 899],
    pet: [99, 199, 349, 499, 799]
  },
  slots: [
    ['worker', 'Outfits', 'u: Cavern Explorer Set #A8743A #E8433A | e: Starry Miner Cloak #2B2F8A #FFE28A | l: Golden Foreman Suit #FFC93C #C0392B'],
    ['cart', 'Minecarts', 'c: Red Stripe Cart #FF3F4F #FFFFFF | r: Starry Night Cart #23265C #FFE28A | l: Golden Treasure Cart #FFC93C #FF4F5E'],
    ['theme', 'Mine colours', 'u: Candy Quarry #FF8AC4 #8FF0D0 | e: Dragon Forge #3A2230 #FF7A2F'],
    ['pet', 'Pets', 'c: Cave Mole #7A5A48 #FF9AB0 | r: Crystal Fox #6FD8FF #FFFFFF | e: Gem Dragonling #22C58A #FF4F8B'],
    ['worker', 'Outfits', 'r: Shift Boss #D6F03C #FFFFFF', 61],
    ['cart', 'Minecarts', 'u: Old-Timer Cart #B9743A #FFE28A', 61],
    ['theme', 'Mine colours', 'l: Royal Works #6B3FD6 #FFC93C', 61],
    ['pet', 'Pets', 'u: Tiny Bat #7A5FD0 #FFB8DC', 61]
  ]
});
