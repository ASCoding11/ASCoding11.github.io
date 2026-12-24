// Tank Duel: every look here is drawn by ../../tread-duel/locker.js, so they are on sale (once payments open): never rename,
// move or remove one, and add new ones only at the end of a rarity's list with their drawing (see README.md here).
// Priced like War Thunder; the price rows are in Golden Eagles (War Thunder).
(window.BACKROOM_CATALOG = window.BACKROOM_CATALOG || []).push({
  game: 'tread-duel', name: "Tank Duel", prefix: 'td', like: 'War Thunder', bench: 'eagles', live: true,
  prices: {
    camo: [150, 200, 400, 700, 1200],
    decal: [100, 150, 200, 300, 500],
    shell: [100, 150, 250, 400, 600],
    wreck: [100, 150, 250, 400, 600],
    badge: [100, 150, 200, 300, 500]
  },
  slots: [
    ['camo', "Camouflages", 'c: Sand Tan, Moss Green, Slate Grey, Brick Red | u: Navy Blue, Rust Stripe, Pixel Mosaic, Honeycomb | r: Checker Board, Candy Stripe, Mint Chip | e: ' +
      'Neon Grid, Copper Plate | l: Aurora Steel, Golden Parade'],
    ['decal', "Decals", 'c: Smiley Face, Lucky Clover, Star Sticker, Arrow Stripe | u: Cartoon Bolt, Gear Badge, Paper Flame | r: Heart Spot, Winged Wheel | e: Neon Crown, ' +
      'Silver Comet | l: Golden Dragon'],
    ['shell', "Shell tracers", 'c: White Streak, Orange Dash, Mint Line | u: Blue Zip, Sparkle Trail | r: Rainbow Ribbon, Neon Pulse | e: Comet Arc, Stardust Line | l: Golden Ray'],
    ['wreck', "Wreck effects", 'c: Smoke Puff, Spring Pop | u: Confetti Pop, Gear Shower | r: Bubble Burst, Rainbow Sparks | e: Firework Flower | l: Golden Starburst'],
    ['badge', "Badges", 'c: Gear Pin, Bronze Star | u: Blue Shield, Orange Shield | r: Lucky Clover, Silver Laurel | e: Neon Crest | l: Golden Champion']
  ]
});
