// Rimshot: every look here is drawn by ../../rimshot/locker.js, so they are on sale (once payments open): never rename,
// move or remove one, and add new ones only at the end of a rarity's list with their drawing (see README.md here).
// Priced like NBA 2K (5,000 VC $1.99; custom shoes 10,000 VC, designer shoes and jerseys 10,000-25,000); the price rows are in VC (NBA 2K).
(window.BACKROOM_CATALOG = window.BACKROOM_CATALOG || []).push({
  game: 'rimshot', name: 'Rimshot', prefix: 'rs', like: 'NBA 2K', bench: 'vc', live: true,
  prices: {
    shoes: [2500, 5000, 10000, 15000, 25000],
    jersey: [2500, 5000, 7500, 15000, 25000],
    ball: [2500, 5000, 7500, 10000, 15000],
    court: [5000, 7500, 10000, 15000, 25000],
    celebrate: [2500, 5000, 7500, 10000, 15000],
    accessory: [1500, 2500, 5000, 7500, 10000]
  },
  slots: [
    ['shoes', 'Shoes',
      'c: Court Classics, Low Tops, Hardwood Runners, Canvas Highs | u: Neon Laces, Sunset Fade Kicks, Mint Stripe Kicks' +
      ' | r: Chrome Skyhighs, Flame Print Kicks | e: Hologram Kicks, Comet Soles | l: Golden Hour Kicks'],
    ['jersey', 'Jerseys',
      'c: Plain Home Jersey, Gray Warm-Up, Stripe Tank, Practice Bibs | u: Sunset Mesh, Teal Pinstripe, Retro Block | r: Neon Skyline, Gradient Fade' +
      ' | e: Hologram Mesh, Starlit Jersey | l: Golden Champion Jersey'],
    ['ball', 'Basketballs',
      'c: Faded Street Ball, Indoor Brown | u: Tricolor Panel, Mint Rubber | r: Neon Glow Ball, Marble Swirl | e: Galaxy Ball | l: Golden Hoops Ball'],
    ['court', 'Courts',
      'c: Maple Fieldhouse, Schoolyard Blacktop | u: Snowy Playground, Blue Gym | r: Neon Night Court, Beach Boardwalk | e: Glass Arena | l: Cloud Court'],
    ['celebrate', 'Celebrations',
      'c: Fist Pump, Quick Wave, Shoulder Shimmy | u: Spin Move, Hands Up, Dance Step | r: Moonwalk Glide, Sprinkler Spin | e: Confetti Cannon' +
      ' | l: Fireworks Finale'],
    ['accessory', 'Accessories',
      'c: Sweat Band, Wrist Tape, Knee Sleeve | u: Headband Stripe, Arm Sleeve, Gym Towel | r: Neon Goggles, Chain Pendant | e: Hologram Visor' +
      ' | l: Golden Crown Band']
  ]
});
