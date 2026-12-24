// Idle Woodshop Tycoon: its looks, not on sale yet. The game draws every one of them (heartwood/js/looks.js) and shows them to
// captains; adding  live: true  below and running server-data.js puts them on sale (tycoon-looks.js).
// Priced like Roblox tycoons; the price rows are in Robux (Roblox, in the app).
// The second row of a slot, from 61, was earned by playing until 24 December 2026; now every look comes only out of the drops.
(window.BACKROOM_CATALOG = window.BACKROOM_CATALOG || []).push({
  game: 'heartwood', name: 'Idle Woodshop Tycoon', prefix: 'hw', like: 'Roblox tycoons', bench: 'robux',
  prices: {
    worker: [99, 199, 349, 499, 799],
    theme: [149, 249, 399, 599, 899],
    pet: [99, 199, 349, 499, 799]
  },
  slots: [
    ['worker', 'Outfits', 'c: Green Overalls #2FA84F #FFD76A | r: Forest Ranger Outfit #5F7A3A #E8D29A | e: Moonlit Woodsman #2B2F7A #A9C4FF | l: Golden Timber Master #FFC93C #C0392B'],
    ['theme', 'Camp colours', 'u: Autumn Grove #D9622B #7A2F4A | r: Snowy Lodge #8A5A38 #FFFFFF | e: Starlit Treehouse #6A4FC8 #FFE28A'],
    ['pet', 'Pets', 'c: Woodland Beaver #8A5A32 #E2B98A | u: Pine Fox #FF7A2F #FFF3E0 | e: Moonlight Wolf Pup #7D9BFF #E6EEFF | l: Golden Antler Stag #A8683A #FFC93C'],
    ['worker', 'Outfits', 'u: Camp Founder #8A5CFF #FFFFFF', 61],
    ['theme', 'Camp colours', 'c: Lodge Keeper #A8632E #2F8F5B', 61],
    ['pet', 'Pets', 'r: Little Squirrel #D9663A #FFE3C2', 61]
  ]
});
