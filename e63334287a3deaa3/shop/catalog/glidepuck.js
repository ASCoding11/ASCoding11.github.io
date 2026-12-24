// Glidepuck: every look here is drawn by ../../glidepuck/locker.js, so they are on sale (once payments open): never rename,
// move or remove one, and add new ones only at the end of a rarity's list with their drawing (see README.md here).
// Priced like mobile air hockey games ($0.49-$3.99 a look); the price rows are in dollars.
(window.BACKROOM_CATALOG = window.BACKROOM_CATALOG || []).push({
  game: 'glidepuck', name: 'Glidepuck', prefix: 'gk', like: 'mobile air hockey games', bench: 'usd', live: true,
  prices: {
    puck: [0.49, 0.99, 1.49, 1.99, 2.99],
    mallet: [0.49, 0.99, 1.49, 1.99, 2.99],
    table: [0.99, 1.49, 1.99, 2.99, 3.99],
    goal: [0.49, 0.99, 1.49, 1.99, 2.99],
    trail: [0.49, 0.99, 1.49, 1.99, 2.99]
  },
  slots: [
    ['puck', 'Pucks',
      'c: Classic Red, Plain Blue, Mint Disc, Orange Ring, Black Ice | u: Striped Puck, Dotted Puck, Star Puck, Sunny Puck' +
      ' | r: Neon Edge, Frost Puck, Gold Rim | e: Glow Core, Prism Puck | l: Plasma Orb'],
    ['mallet', 'Mallets',
      'c: Round Knob, Flat Grip, Red Handle, Blue Handle, Dome Top | u: Striped Handle, Chrome Cap, Star Top, Mint Grip' +
      ' | r: Gold Knob, Neon Handle, Carbon Grip | e: Crystal Mallet, Comet Handle | l: Phoenix Mallet'],
    ['table', 'Tables',
      'c: Classic Blue, Forest Rink, Sand Rink | u: Night Rink, Candy Rink, Frozen Pond | r: Neon Arcade, Sunset Rink | e: Space Station' +
      ' | l: Aurora Arena'],
    ['goal', 'Goal effects',
      'c: Puck Pop, Light Flash, Horn Blast | u: Spark Ring, Star Pop, Color Wave | r: Neon Flash, Ice Burst | e: Lightning Net' +
      ' | l: Grand Finale Lights'],
    ['trail', 'Puck trails',
      'c: Dust Line, Faint Glow | u: Blue Streak, Star Dust | r: Flame Line, Frost Line | e: Rainbow Streak | l: Comet Tail']
  ]
});
