// Agent 00X: priced looks, not on sale yet. The game loads this file and draws every one (blacktie/locker.js); `live`
// below is the one switch (see lockerkit.js).
// The second row of each slot, from 61, was earned by playing until 24 December 2026; now every look comes only out of the drops.
// The price rows are in dollars (which game they follow is in ../PRICING.md).
(window.BACKROOM_CATALOG = window.BACKROOM_CATALOG || []).push({
  game: 'blacktie', name: 'Agent 00X', prefix: 'bt', bench: 'usd',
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
      ' | e: Midnight Silver #C9D1DB #1B2450 | l: Golden Riviera Cruiser #FFC93C #FFF6E0'],
    ['suit', 'Suits', 'e: Ghost Grey #AEB6BF #59626D | l: Bureau Black #16171B #A01C2A | e: Lemon Grove #59613A #E9CF3F, Terracotta #87402A #E9E4D8', 61],
    ['finish', 'Gun finishes', 'u: Field Bronze #A9713B #5A6136 | r: Quiet Work #1B1C1E #C9CDD2, Verdigris #5FA08C #4A3020', 61],
    ['shades', 'Sunglasses', 'r: Marksman Amber #FFB02E #17181A | e: Clean Hands #F4F4F1 #BFD0DC | r: Harbour Red #D8232A #4A3F3F', 61],
    ['car', 'Spider paints', 'r: Coast Road Rally #F6F4EE #C8202A | e: Chequered Flag #7A1218 #F4F4F1 | u: Unmarked #7C8288 #4C5157 | r: Coral Coast #FF7A62 #F6F1E8', 61]
  ]
});
