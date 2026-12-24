// Golf Tour: every look here is drawn by ../../fairwild/locker.js, so they are on sale (once payments open): never
// rename, move or remove one, and add new ones only at the end of a rarity's list with their drawing (see README.md here).
// Priced like Golf Clash (80 gems $0.99; balls sold in gem bundles); the price rows are in Gems (Golf Clash).
(window.BACKROOM_CATALOG = window.BACKROOM_CATALOG || []).push({
  game: 'fairwild', name: 'Golf Tour', prefix: 'gt', like: 'Golf Clash', bench: 'golfgems', live: true,
  prices: {
    ball: [50, 100, 200, 400, 800],
    outfit: [100, 200, 400, 800, 1200],
    bag: [80, 150, 300, 500, 800],
    clubs: [100, 200, 400, 600, 1000],
    trail: [50, 100, 150, 250, 400]
  },
  // The Get more XP packs in Golf Tour's upgrade shop (XP_PACKS in fairwild/index.html says how much XP each gives), in
  // gems like the rows above. Golf Clash sells coins, what its upgrades cost, for gems: from 2,000 coins for 60 gems to
  // 2,000,000 for 20,000, so bigger bundles give up to three times as many coins per gem. Its first tour costs 1,000
  // coins to enter, with 2,000 to the winner, and Golf Tour's nearest thing to one match, a Quick 3 on Pro, pays about
  // 50 XP. So 1,000 XP is about 20 wins, 40,000 coins: about 750 gems at the rate of a bundle that size; 3,000 XP about
  // 1,900 gems; 8,000 XP about 4,300 gems, over our top price, so it costs $49.99. None is on sale until it has
  // `live: true`, which goes on together with XP_PACKS.enabled in the game (server-data.js checks).
  products: [
    { id: 'xp1000', name: '1,000 XP', price: 750 },
    { id: 'xp3000', name: '3,000 XP', price: 1900 },
    { id: 'xp8000', name: '8,000 XP', price: 4300 }
  ],
  slots: [
    ['ball', 'Golf balls',
      'c: Pearl White, Sunny Yellow, Fairway Green, Sky Blue, Coral Pink | u: Range Orange, Two-Tone Ball, Dotted Ball, Midnight Navy' +
      ' | r: Gold Dimple, Frost Ball, Neon Lime | e: Marble Glow, Prism Ball | l: Meteor Ball'],
    ['outfit', 'Golfer outfits',
      'c: Classic Polo, Plain Visor Set, Navy Sweater, Rain Jacket, Striped Polo | u: Tartan Set, Sunset Polo, Autumn Vest, Summer Whites' +
      ' | r: Links Blazer, Tropical Set, Clubhouse Set | e: Neon Pro Set, Twilight Set | l: Golden Champion Set'],
    ['bag', 'Golf bags',
      'c: Canvas Bag, Green Carry Bag, Navy Bag | u: Leather Bag, Striped Bag, Tartan Bag | r: Gold Trim Bag, Carbon Bag | e: Crystal Bag' +
      ' | l: Royal Tour Bag'],
    ['clubs', 'Club sets',
      'c: Starter Set, Steel Set, Wood Set | u: Blue Steel Set, Copper Set, Bronze Set | r: Titanium Set, Gold Set | e: Carbon Pro Set' +
      ' | l: Platinum Tour Set'],
    ['trail', 'Ball trails',
      'c: Grass Clippings, Dust Line, Soft Sparkle | u: Leaf Swirl, Dandelion Seeds, Mist Trail | r: Firefly Line, Frost Wake | e: Rainbow Arc' +
      ' | l: Comet Arc']
  ]
});
