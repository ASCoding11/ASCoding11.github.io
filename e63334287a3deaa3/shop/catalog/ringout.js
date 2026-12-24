// Sumo Duel: every look here is drawn by ../../ringout/locker.js, so they are on sale (once payments open): never rename,
// move or remove one, and add new ones only at the end of a rarity's list with their drawing (see README.md here).
// Priced like Fall Guys (full costumes 800-1,200 Show-Bucks, emotes 300-500); the price rows are in Show-Bucks (Fall Guys).
(window.BACKROOM_CATALOG = window.BACKROOM_CATALOG || []).push({
  game: 'ringout', name: 'Sumo Duel', prefix: 'rg', like: 'Fall Guys', bench: 'showbucks', live: true,
  prices: {
    wrestler: [500, 700, 800, 1000, 1200],
    belt: [200, 300, 400, 500, 700],
    ring: [300, 400, 500, 700, 900],
    emote: [300, 300, 400, 500, 500],
    ringout: [200, 300, 400, 500, 600]
  },
  slots: [
    ['wrestler', 'Wrestlers',
      'c: Sleepy Otter, Chubby Penguin, Round Hedgehog, Sunny Capybara | u: Silk Robe Panda, Paper Lantern Sumo, Striped Tabby, Bubble Walrus | ' +
      'r: Samurai Badger, Cherry Blossom Hare, Thunder Tortoise | e: Cosmic Moose, Golden Koi | l: Dragon Parade Bear, Aurora Polar Bear'],
    ['belt', 'Belts',
      'c: Plain Cotton, Striped Sash, Rope Cord | u: Silk Ribbon, Bamboo Weave | r: Cherry Blossom Sash, Copper Links | ' +
      'e: Lightning Weave, Dragon Scale Band | l: Golden Champion Belt'],
    ['ring', 'Rings',
      'c: Sand Circle, Straw Mat | u: Bamboo Ring, Snowy Ring | r: Lantern Garden, Lily Pond | e: Neon Arena | l: Moonlit Temple'],
    ['emote', 'Emotes',
      'c: Belly Bounce, Stomp Stomp, Happy Wave | u: Salt Toss, Tiny Bow | r: Flex Flex, Mirror Spin | e: Drum Belly, Fan Flourish | ' +
      'l: Golden Victory Dance'],
    ['ringout', 'Ring-out effects',
      'c: Splash Out, Dust Cloud | u: Spin Away, Pop Bubble | r: Star Launch, Cherry Petal Swirl | e: Rainbow Tumble | l: Comet Send-Off']
  ]
});
