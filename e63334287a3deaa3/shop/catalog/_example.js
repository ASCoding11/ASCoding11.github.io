// The template for a game's back-end items (see README.md here). Files starting with _ are not read, so this one
// is never in the catalogue. Copy it to <game folder>.js and fill it in.
//
// Example Game: new items for later, not on sale yet. Nothing on the site loads this file (see README.md here).
// Priced like <the real game that inspired it> (<what that game charges for these kinds of things>); the price rows are in dollars.
(window.BACKROOM_CATALOG = window.BACKROOM_CATALOG || []).push({
  game: 'example-game', name: 'Example Game', prefix: 'zz', like: 'A real game', bench: 'usd',
  // [common, uncommon, rare, epic, legendary], in the bench currency, for each slot below
  prices: {
    hat: [0.49, 0.99, 1.49, 1.99, 2.99],
    trail: [0.49, 0.99, 1.49, 1.99, 2.99]
  },
  slots: [
    ['hat', 'Hats', 'c: Paper Crown, Bobble Hat | u: Sun Visor #FFC93C #7A5410 | r: Pirate Tricorn | e: Comet Halo | l: Star Sovereign Crown'],
    ['trail', 'Trails', 'c: Chalk Dust | u: Bubble Stream | r: Ember Sparks | e: Aurora Ribbon | l: Meteor Shower']
  ]
});
