// Wet Paint: new items for later, not on sale yet. Only its locker loads this file, for the captains (see Wet Paint in the main README.md).
// Priced like Hitman: World of Assassination; the price rows are in dollars. Looks only, and none of them changes how the
// player looks: the player hides among doubles, so a look on them would help or hurt the hiding.
// The seven looks players earn are not here: whatever is in this file is priced for sale. They are EARNED in wet-paint/js/locker.js.
(window.BACKROOM_CATALOG = window.BACKROOM_CATALOG || []).push({
  game: 'wet-paint', name: 'Wet Paint', prefix: 'wp', like: 'Hitman: World of Assassination', bench: 'usd',
  prices: {
    guard: [0.99, 1.49, 1.99, 2.99, 4.99],
    paint: [0.49, 0.99, 1.49, 1.99, 2.99],
    getaway: [0.49, 0.99, 1.49, 1.99, 2.99],
    card: [0.49, 0.99, 1.49, 1.99, 2.99]
  },
  slots: [
    ['guard', 'Guard outfits', 'c: Front Desk #7E2438 #6E7480 | u: Field Kit #5F6B3F #C9B27C, Bodyguard #22232A #FFFFFF | r: Tactical Team #2C3440 #8E2F3A | l: Captain Frame #1F8A6A #F2B632'],
    ['paint', 'Paint runs', 'c: Cobalt Blue #2F5FE0 #16307A, Poppy Red #E2382D #7A1712 | u: Violet Ink #7A3FD1 #2E1065, Marigold #F2A516 #7A4F10 | r: Candy Stripe #F0468A #FFFFFF, ' +
      'Starry Night #24347A #FFE07A | e: Rainbow Row #E2382D #2F5FE0 | l: Liquid Gold #D89A1C #FFF0B0'],
    ['getaway', 'Getaways', 'c: Confetti Pop #E2382D #F2A516 | u: Paint Splash #2F5FE0 #F0468A, Rose Petals #D93A5E #FFB3C1 | r: Ticket Storm #F6E6BE #8E2F3A | l: Golden Frames #D9A93A #7A5410'],
    ['card', 'Job cards', 'c: Graph Paper #F7F9F4 #8FB8C9 | u: Blueprint #1F4E8C #DCEBFF | r: Gala Night #3A1730 #E8C16A | e: Vault Door #3B434D #D9B566']
  ]
});
