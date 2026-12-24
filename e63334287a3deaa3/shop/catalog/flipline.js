// Flip Rider: every look here is drawn by ../../flipline/locker.js, so they are on sale (once payments open): never rename,
// move or remove one, and add new ones only at the end of a rarity's list with their drawing (see README.md here).
// Priced like Trials and Bike Race ($0.49-$4.99 a look); the price rows are in dollars.
(window.BACKROOM_CATALOG = window.BACKROOM_CATALOG || []).push({
  game: 'flipline', name: 'Flip Rider', prefix: 'fr', like: 'Trials and Bike Race', bench: 'usd', live: true,
  prices: {
    bike: [0.99, 1.49, 1.99, 2.99, 4.99],
    rider: [0.99, 1.49, 1.99, 2.99, 4.99],
    trail: [0.49, 0.99, 1.49, 1.99, 2.99],
    city: [0.99, 1.49, 1.99, 2.99, 3.99],
    land: [0.49, 0.99, 1.49, 1.99, 2.99]
  },
  slots: [
    ['bike', 'Bikes',
      'c: City Cruiser, Little Scooter, Plain Roadster, Mini Dirt Bike, Green Commuter | u: Neon Sprint, Chrome Streak, Sunset Racer, Stripe Racer' +
      ' | r: Hover Cycle, Glow Wheel, Turbo Comet | e: Plasma Cruiser, Hologram Bike | l: Golden Meteor Bike'],
    ['rider', 'Riders',
      'c: Street Kid, Courier Cap, Hoodie Rider, Neon Jacket | u: Stunt Star, Visor Pilot, Scarf Rider | r: Chrome Racer, Skyline Ace' +
      ' | e: Hologram Hero, Cyber Courier | l: Aurora Champion'],
    ['trail', 'Trails',
      'c: Tire Marks, Dust Line, Soft Smoke | u: Neon Streak, Spark Trail, Rainbow Line | r: Comet Ribbon, Pixel Stream | e: Plasma Wake | l: Aurora Highway'],
    ['city', 'City themes',
      'c: Midnight Blue, Rainy Streets | u: Sunset Boulevard | r: Neon Arcade | e: Cyber District | l: Aurora Skyline'],
    ['land', 'Landing effects',
      'c: Dust Puff, Soft Thud | u: Spark Skid, Star Pop | r: Neon Shockwave, Confetti Pop | e: Prism Ring | l: Supernova Stomp']
  ]
});
