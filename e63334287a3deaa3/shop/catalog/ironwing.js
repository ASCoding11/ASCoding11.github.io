// WWII: Ironwing: what its Locker sells (ironwing/js/locker.js draws every one of these; ironwing/tests/locker.mjs compares the two).
// Not on sale yet: `live: true` goes in here on the day LOCKER_PUBLIC in ironwing/js/core.js becomes true (README, Ironwing, Locker).
// Priced like War Thunder; the price rows are in Golden Eagles (War Thunder).
// The second row of each slot, from 61, was earned by flying until 24 December 2026; now every look comes only out of the drops.
(window.BACKROOM_CATALOG = window.BACKROOM_CATALOG || []).push({
  game: 'ironwing', name: "WWII: Ironwing", prefix: 'iw', like: 'War Thunder', bench: 'eagles',
  prices: {
    camo: [150, 200, 400, 700, 1200],
    decal: [100, 150, 200, 300, 500],
    badge: [100, 150, 200, 300, 500],
    smoke: [100, 150, 250, 400, 600]
  },
  slots: [
    ['camo', "Camouflages", 'c: Navy Blue, Sea Grey, Olive Drab, Sand Tan | u: Island Green, Dusk Stripe | r: Coral Reef, Winter Whitewash | e: Brass Rivet | l: Midnight Silver'],
    ['decal', "Nose art", 'c: Lucky Clover, Paper Moon, Compass Rose | u: Shooting Star, Cartoon Fox, Playful Dolphin | r: Winged Anchor | e: Rising Phoenix | l: Shark Grin'],
    ['badge', "Wing badges", 'c: Silver Wings | u: Anchor Crest, Storm Petrel | r: Cloud Shield | e: Sea Serpent | l: Crowned Trident'],
    ['smoke', "Wingtip trails", 'u: Sky Blue, Sea Green | r: Sunset Orange | e: Silver Sparks | l: Golden Streamer'],
    ['camo', "Camouflages", "r: Reef Dazzle | e: Veteran's Patchwork | l: Kalder Gold", 61],
    ['decal', "Nose art", 'u: Paper Dart | r: Night Owl | e: Kalder Light', 61],
    ['badge', "Wing badges", 'e: Kalder Laurel', 61],
    ['smoke', "Wingtip trails", 'r: Storm Line | l: Northern Lights', 61]
  ]
});
