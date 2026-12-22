// Agent 00X: priced looks, not on sale yet. The game loads this file and draws every one (blacktie/locker.js); `live`
// below is the one switch (see lockerkit.js). The looks earned by playing are in blacktie/locker.js, never here.
// Priced like Hitman: World of Assassination; the price rows are in dollars.
(window.BACKROOM_CATALOG = window.BACKROOM_CATALOG || []).push({
  game: 'blacktie', name: 'Agent 00X', prefix: 'bt', like: 'Hitman: World of Assassination', bench: 'usd',
  prices: {
    suit: [0.99, 1.49, 1.99, 2.99, 4.99],
    finish: [0.99, 1.49, 1.99, 2.99, 4.99],
    shades: [0.49, 0.99, 1.49, 1.99, 2.99],
    car: [1.99, 2.99, 3.99, 4.99, 7.99]
  },
  slots: [
    ['suit', 'Suits',
      'c: Slate Two-Piece #5E6B7C #C9D1DB, Riviera Linen #D8C7A3 #7FA6B8, Navy Pinstripe #1C2E5A #C9D6F0' +
      ' | u: Tweed Traveller #7A6242 #C9A86B, Windowpane Grey #8C939C #E8EDF2, Midnight Velvet #2B2A5C #0E0F1C' +
      ' | r: Cream Dinner Jacket #F1E7CF #17181C, Emerald Evening Suit #0F6B4A #0B2A20 | e: Starlit Tuxedo #141A3A #DCE6FF | l: Golden Gala Suit #FFC93C #5A3A10'],
    ['finish', 'Gun finishes',
      'c: Brushed Silver #B9BEC4 #1B1C1E, Navy Blue Coat #24406E #14203A | u: Walnut Grip #7A4A2A #24272B | r: Engraved Scrollwork #C9CDD2 #4A4E54, Pearl Inlay #F2ECE4 #2E3136' +
      ' | e: Midnight Chrome #2B3F7A #9FC4FF | l: Golden Filigree #FFC93C #5A3A10'],
    ['shades', 'Sunglasses',
      'c: Classic Black #141416 #3A3D42, Tortoiseshell #7A4A22 #2E1A0C | u: Silver Aviators #C9D1DB #4A5058, Round Wire #C9A24A #3E5A48 | r: Sky Mirror #4FB4FF #DDE4EC' +
      ' | e: Sunset Mirror #FF7A45 #B0308E | l: Golden Rims #FFC93C #3A2410'],
    ['car', 'Spider paints',
      'c: Cream Roadster #EFE3C4 #7A4A2A, Harbour Blue #2F6FA8 #E9E2CF | u: Racing Green #14502F #EFE3C4 | r: Two-Tone Regatta #1C2E5A #EFE7D6' +
      ' | e: Midnight Silver #C9D1DB #1B2450 | l: Golden Riviera Cruiser #FFC93C #FFF6E0']
  ]
});
