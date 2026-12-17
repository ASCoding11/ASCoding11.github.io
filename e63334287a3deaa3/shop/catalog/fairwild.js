// Golf Tour: new items for later, not on sale yet. Nothing on the site loads this file (see README.md here).
// Priced like Golf Clash (80 gems $0.99; balls sold in gem bundles); the price rows are in Gems (Golf Clash).
(window.BACKROOM_CATALOG = window.BACKROOM_CATALOG || []).push({
  game: 'fairwild', name: 'Golf Tour', prefix: 'gt', like: 'Golf Clash', bench: 'golfgems',
  prices: {
    ball: [50, 100, 200, 400, 800],
    outfit: [100, 200, 400, 800, 1200],
    bag: [80, 150, 300, 500, 800],
    clubs: [100, 200, 400, 600, 1000],
    trail: [50, 100, 150, 250, 400]
  },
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
