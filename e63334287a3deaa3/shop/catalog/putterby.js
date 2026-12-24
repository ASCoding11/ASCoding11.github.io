// Putt Putt: every look here is drawn by ../../putterby/locker.js, so they are on sale (once payments open): never rename,
// move or remove one, and add new ones only at the end of a rarity's list with their drawing (see README.md here).
// Priced like Golf Clash (80 gems $0.99; balls sold in gem bundles); the price rows are in Gems (Golf Clash).
(window.BACKROOM_CATALOG = window.BACKROOM_CATALOG || []).push({
  game: 'putterby', name: 'Putt Putt', prefix: 'qg', like: 'Golf Clash', bench: 'golfgems', live: true,
  prices: {
    ball: [50, 100, 200, 400, 800],
    trail: [50, 100, 150, 250, 400],
    putter: [50, 100, 200, 400, 800],
    flag: [30, 60, 100, 200, 300],
    hole: [50, 100, 200, 300, 500]
  },
  slots: [
    ['ball', 'Golf balls',
      'c: Chalk White, Lime Dot, Sky Swirl, Cherry Stripe, Lemon Dimple, Orange Peel' +
      ' | u: Mint Marble, Pink Marble, Bubble Ball, Checker Ball, Polka Ball | r: Starfield Ball, Candy Cane Ball, Ladybug Ball, Frosted Ball' +
      ' | e: Glow Orb, Lava Marble, Prism Ball | l: Golden Comet, Galaxy Swirl Ball'],
    ['trail', 'Ball trails',
      'c: Grass Blades, Dandelion Fluff, Dust Hop, Tiny Pebbles | u: Butterfly Wake, Petal Path, Bubble Line | r: Firefly Trail, Rainbow Ribbon' +
      ' | e: Stardust Arc, Prism Wisp | l: Comet Tail'],
    ['putter', 'Putters',
      'c: Wooden Putter, Red Grip, Blue Grip, Plain Steel | u: Candy Cane Putter, Striped Putter, Bamboo Putter | r: Gold Head, Carbon Putter' +
      ' | e: Crystal Putter, Neon Putter | l: Royal Putter'],
    ['flag', 'Hole flags',
      'c: Red Flag, Yellow Flag, Pennant Flag | u: Checker Flag, Star Flag, Stripe Flag | r: Rainbow Flag, Sunflower Flag | e: Glow Flag' +
      ' | l: Golden Flag'],
    ['hole', 'Hole-in-one effects',
      'c: Little Cheer, Pop Fizz | u: Confetti Pop, Balloon Burst | r: Rainbow Fountain, Firefly Swirl | e: Star Shower | l: Fireworks Garden']
  ]
});
