// Idle Garage Tycoon: its looks, not on sale yet. The game draws every one of them (gearhead/js/looks.js) and shows them to
// captains; adding  live: true  below and running server-data.js puts them on sale (tycoon-looks.js).
// Priced like Roblox tycoons; the price rows are in Robux (Roblox, in the app).
// The second row of a slot, from 61, was earned by playing until 24 December 2026; now every look comes only out of the drops.
// The Founder Car was a pass of its own (tycoon-shop.js, GONE) until the same day.
(window.BACKROOM_CATALOG = window.BACKROOM_CATALOG || []).push({
  game: 'gearhead', name: 'Idle Garage Tycoon', prefix: 'gh', like: 'Roblox tycoons', bench: 'robux',
  prices: {
    worker: [99, 199, 349, 499, 799],
    theme: [149, 249, 399, 599, 899],
    pet: [99, 199, 349, 499, 799],
    car: [99, 199, 349, 499, 799]
  },
  slots: [
    ['worker', 'Outfits', 'c: Racing Jacket Set #1F6BFF #FFFFFF | r: Candy Pit Crew Suit #FF5FA8 #3FE0C0 | e: Neon Turbo Suit #1B2A5A #3DE0D0 | l: Golden Chief Mechanic #FFC93C #C0203C'],
    ['theme', 'Garage colours', 'u: Checker Flag Garage #FFFFFF #15161F | r: Candy Garage #FFB8D8 #2FD8C0 | e: Neon Night Garage #2A2550 #00E5FF'],
    ['pet', 'Pets', 'c: Garage Cat #FF9A3C #FFF3E0 | u: Spanner Pup #C98A4B #6B3F1D | r: Turbo Fox #FF4A2F #FFFFFF | e: Chrome Robot Pup #C8D6EA #20D0FF'],
    ['worker', 'Outfits', 'u: Company Founder #8A5CFF #FFD21F', 61],
    ['pet', 'Pets', 'u: Gear Hamster #E0A860 #FFFFFF', 61],
    ['car', 'Cars', 'l: Founder Car #14161D #FFC828']
  ]
});
