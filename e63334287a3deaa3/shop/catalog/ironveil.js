// WWII: Frontline: the Locker's sold looks, drawn by ironveil/js/looks.js (the same names, order and rarity: its tests check).
// Not on sale yet: no `live`. The Locker loads this file for its prices; WWII Frontline: Crossroads's Locker shows these too, and a look bought in
// one of the two games is worn in both. Priced like Call of Duty; the price rows are in COD Points (Call of Duty).
// The second row of each slot, from 20, was earned by playing until 24 December 2026; now every look comes only out of the drops.
(window.BACKROOM_CATALOG = window.BACKROOM_CATALOG || []).push({
  game: 'ironveil', name: "WWII: Frontline", prefix: 'iv', like: 'Call of Duty', bench: 'cod',
  prices: {
    camo: [100, 200, 300, 500, 800],
    charm: [100, 200, 300, 400, 500],
    sleeve: [100, 200, 400, 600, 1000],
    tracer: [300, 500, 800, 1200, 1600]
  },
  slots: [
    ['camo', "Weapon camos", 'c: Olive Drab #5D623A #3C4026, Sand Dune #C4A673 #7F6238 | u: Forest Leaf #4D5C2B #8D8A4A, Winter Whitewash #DAD9D0 #4A4C50 | r: Marsh Reed #7E7D4C ' +
      '#3A3F22, Dusk Mottle #7B7691 #C9A59A | e: Burnished Brass #C79A45 #6A3A2C, Midnight Navy #16264F #B9C4D6 | l: Gilded Parade #10182B #E2B850, Sunburst Gold #E8B53C #FFE08A'],
    ['charm', "Weapon charms", 'c: Brass Button #D9A848 #5A3D14, Wooden Whistle #9A6234 #D9A848 | u: Paper Crane #F2EAD6 #9FB0B8 | r: Silver Compass #D4D9E0 #C03226, Pocket Watch ' +
      '#E8B53C #F2EAD6 | e: Brass Lantern #D9A848 #FFC060 | l: Golden Horseshoe #FFC850 #8A5A14'],
    ['sleeve', "Sleeves and gloves", 'c: Khaki Drill #A08A5C #C09A62 | u: Red Flannel #A52A22 #17120F, Navy Wool #1F2C50 #BDB5A2 | r: Cable Knit #E9E2CF #7A3F1C'],
    ['tracer', "Tracers", 'c: Green Line #46D860 #0D1014 | u: Red Line #E83A2C #0D1014 | r: Ice Blue #6EB4F4 #0D1014 | e: Golden Comet #F4B43C #0D1014'],
    ['camo', "Weapon camos", 'u: Long March #5D6066 #C49A6C | r: Case Hardened #5A7AA6 #C48A3C | e: Veteran Black #17181A #8A2A1C', 20],
    ['charm', "Weapon charms", 'u: Clover Leaf #3E8E41 #FFC850 | e: Silver Dove #D4D9E0 #FFC850', 20],
    ['sleeve', "Sleeves and gloves", 'r: Snow Smock #BABDBC #8F938F | e: Airborne Camouflage #8C8457 #4C3521', 20],
    ['tracer', "Tracers", 'r: Violet Line #A24CF4 #0D1014', 20]
  ]
});
