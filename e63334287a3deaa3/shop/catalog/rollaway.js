// Sloped: new items for later, not on sale yet. Nothing on the site loads this file (see README.md here).
// Priced like endless ball runners ($0.49-$3.99 a look); the price rows are in dollars.
(window.BACKROOM_CATALOG = window.BACKROOM_CATALOG || []).push({
  game: 'rollaway', name: 'Sloped', prefix: 'ra', like: 'endless ball runners', bench: 'usd',
  prices: {
    ball: [0.49, 0.99, 1.49, 1.99, 2.99],
    trail: [0.49, 0.99, 1.49, 1.99, 2.99],
    track: [0.99, 1.49, 1.99, 2.99, 3.99],
    shatter: [0.49, 0.99, 1.49, 1.99, 2.99]
  },
  slots: [
    ['ball', 'Balls',
      'c: Plain Steel, Wooden Ball, Rubber Bounce, Clay Sphere, Marble Swirl, Glass Bead' +
      ' | u: Striped Beach, Copper Orb, Mint Marble, Frosted Orb, Checker Ball | r: Neon Core, Magma Core, Galaxy Marble, Mirror Chrome' +
      ' | e: Plasma Orb, Crystal Sphere, Hologram Globe | l: Black Hole Orb, Sunfire Sphere'],
    ['trail', 'Trails',
      'c: Dust Puff, Dotted Line, Soft Smoke | u: Rainbow Streak, Spark Line, Bubble Chain | r: Neon Ribbon, Comet Dust | e: Aurora Stream | l: Meteor Mane'],
    ['track', 'Skyway themes',
      'c: Plain Gray, Sandy Slope | u: Frosty Ridge, Mint Slope | r: Neon Highway, Sunset Ramp | e: Crystal Causeway | l: Rainbow Skyway'],
    ['shatter', 'Crash effects',
      'c: Dust Burst, Pebble Pop | u: Glass Sparkle, Spark Shower | r: Neon Ripple, Confetti Crash | e: Prism Break | l: Supernova Splash']
  ]
});
