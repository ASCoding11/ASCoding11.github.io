/* Idle Garage Tycoon: every number and list in the game, as data. core.js runs the business from it; models.js and world.js
   draw it. Prices are in dollars, times in seconds. Changing a price or adding a car or pad needs no other change
   (a new pad also needs a place in world.js's LAYOUT, or it is drawn at the lot's gate). */
(function (root) {
  'use strict';
  var D = {};

  // show: a car of this kind on show in the collector gallery adds this many points to the collection's bonus (core.showBonus)
  D.RARITY = [
    { id: 'common', name: 'Common', col: '#9aa3ad', show: 1 },
    { id: 'uncommon', name: 'Uncommon', col: '#4fb06a', show: 1 },
    { id: 'rare', name: 'Rare', col: '#3d8ee8', show: 2 },
    { id: 'epic', name: 'Epic', col: '#9a5ae8', show: 2 },
    { id: 'legendary', name: 'Legendary', col: '#f0a020', show: 3 },
    { id: 'exotic', name: 'Exotic', col: '#ef4f6e', show: 4 },
    { id: 'mythic', name: 'Mythic', col: '#29d3d0', show: 5 }
  ];

  /* Cars. tier 1..7 (Economy, Professional, Performance, Luxury, Supercar, Hypercar, Experimental); price is the
     list price (what a buyer pays and what the collection counts it at); rep is the reputation level a dealer needs
     before it can be bought or stocked; get says how else it is won. Stats are 1..10: top (top speed), acc, hand,
     brake, grip, off (off-road). body names the shape in models.js. starter: can never be sold or lost.
     forSale false: can't be bought, only earned.
     own, pad: the FIRST one you get of a dear car costs own, about ten minutes of income at the time its building (pad) stands and it
     comes up for sale; more of the same are trade stock at price. late: a collector's car, one for each big building from the tower
     on: no wreck, no stock, nothing a customer drives up in. Every different car you own adds D.CAR_BONUS to all income. */
  D.CARS = [
    { id: 'kettle', name: 'Kettle', cat: 'Old hatchback', tier: 1, rar: 0, price: 800, rep: 1, body: 'hatch', top: 3, acc: 3, hand: 4, brake: 3, grip: 4, off: 3, col: '#f2a03d', starter: true, forSale: false, get: 'Your first car' },
    { id: 'sprig', name: 'Sprig', cat: 'Compact', tier: 1, rar: 0, price: 3000, rep: 1, body: 'compact', top: 4, acc: 4, hand: 6, brake: 4, grip: 5, off: 3, col: '#3ecbff' },
    { id: 'haulwell', name: 'Haulwell', cat: 'Work pickup', tier: 1, rar: 0, price: 5000, rep: 1, body: 'pickup', top: 4, acc: 4, hand: 3, brake: 4, grip: 5, off: 7, col: '#ff5a36' },
    { id: 'meridian', name: 'Meridian', cat: 'Family sedan', tier: 2, rar: 1, price: 12000, rep: 2, body: 'sedan', top: 5, acc: 5, hand: 5, brake: 5, grip: 5, off: 3, col: '#4d7dff' },
    { id: 'zest', name: 'Zest', cat: 'Sport hatch', tier: 2, rar: 1, price: 22000, rep: 2, body: 'hothatch', top: 6, acc: 7, hand: 7, brake: 6, grip: 6, off: 3, col: '#ffd21f' },
    { id: 'ridgeback', name: 'Ridgeback', cat: 'Small SUV', tier: 2, rar: 1, price: 35000, rep: 3, body: 'suv', top: 5, acc: 5, hand: 4, brake: 5, grip: 6, off: 8, col: '#2fd17a' },
    { id: 'vela', name: 'Vela', cat: 'Sports coupe', tier: 3, rar: 2, price: 60000, rep: 3, body: 'coupe', top: 7, acc: 7, hand: 8, brake: 7, grip: 7, off: 2, col: '#ff3d5e' },
    { id: 'brawler', name: 'Brawler', cat: 'Muscle car', tier: 3, rar: 2, price: 90000, rep: 4, body: 'muscle', top: 8, acc: 8, hand: 5, brake: 5, grip: 5, off: 2, col: '#6a2dd6', get: 'Gold on the Town Sprint' },
    { id: 'mudlark', name: 'Mudlark', cat: 'Off-roader', tier: 3, rar: 2, price: 120000, rep: 4, body: 'offroad', top: 6, acc: 6, hand: 5, brake: 6, grip: 8, off: 10, col: '#ff9a2e' },
    { id: 'regent', name: 'Regent', cat: 'Executive sedan', tier: 4, rar: 3, price: 250000, own: 6e6, pad: 'glass', rep: 5, body: 'exec', top: 7, acc: 6, hand: 6, brake: 7, grip: 7, off: 3, col: '#2346c8' },
    { id: 'sovereign', name: 'Sovereign', cat: 'Grand tourer', tier: 4, rar: 3, price: 450000, own: 60e6, pad: 'coast', rep: 6, body: 'gt', top: 8, acc: 7, hand: 7, brake: 8, grip: 7, off: 2, col: '#d61f5a' },
    { id: 'halcyon', name: 'Halcyon', cat: 'Convertible', tier: 4, rar: 3, price: 700000, own: 150e6, pad: 'track', rep: 6, body: 'convertible', top: 8, acc: 8, hand: 8, brake: 7, grip: 7, off: 2, col: '#fff4e0', get: 'Gold on the Ridge Circuit' },
    { id: 'vortexa', name: 'Vortexa', cat: 'Supercar', tier: 5, rar: 4, price: 2500000, own: 800e6, pad: 'hq', rep: 7, body: 'super', top: 9, acc: 9, hand: 9, brake: 9, grip: 9, off: 1, col: '#ff7a1a' },
    { id: 'apex', name: 'Apex Nova', cat: 'Hypercar', tier: 6, rar: 5, price: 12000000, own: 2.5e9, pad: 'hypershow', rep: 8, body: 'hyper', top: 10, acc: 10, hand: 9, brake: 10, grip: 10, off: 1, col: '#f0f6ff' },
    { id: 'aurora', name: 'Aurora Zero', cat: 'Experimental', tier: 7, rar: 6, price: 40000000, rep: 10, body: 'concept', top: 10, acc: 10, hand: 10, brake: 10, grip: 10, off: 2, col: '#7ff3ff', forSale: false, get: 'Own 12 different cars and found a company once' },
    { id: 'duchess', name: 'Duchess', cat: 'Vintage tourer', tier: 4, rar: 3, price: 9e6, own: 10e9, pad: 'tower', late: true, rep: 1, body: 'duchess', top: 6, acc: 5, hand: 5, brake: 5, grip: 6, off: 3, col: '#7b1e3b' },
    { id: 'longfellow', name: 'Longfellow', cat: 'Limousine', tier: 4, rar: 4, price: 12e6, own: 25e9, pad: 'estate', late: true, rep: 1, body: 'limo', top: 7, acc: 5, hand: 3, brake: 6, grip: 7, off: 2, col: '#f4f1ea', skip: ['spoiler'] },
    { id: 'barnacle', name: 'Barnacle', cat: 'Boat car', tier: 5, rar: 4, price: 16e6, own: 200e9, pad: 'marina', late: true, rep: 1, body: 'boatcar', top: 6, acc: 6, hand: 6, brake: 5, grip: 6, off: 7, col: '#19b5c9', skip: ['spoiler', 'stripe'] },
    { id: 'thunderfoot', name: 'Thunderfoot', cat: 'Monster truck', tier: 5, rar: 5, price: 20e6, own: 1e12, pad: 'valley', late: true, rep: 1, body: 'monster', top: 6, acc: 8, hand: 5, brake: 6, grip: 9, off: 10, col: '#8bd21f', skip: ['spoiler'] },
    { id: 'firebrand', name: 'Firebrand', cat: 'Hot rod', tier: 6, rar: 5, price: 24e6, own: 10e12, pad: 'studio', late: true, rep: 1, body: 'hotrod', top: 9, acc: 10, hand: 6, brake: 7, grip: 7, off: 2, col: '#e8281e', skip: ['spoiler', 'stripe'] },
    { id: 'comet', name: 'Comet', cat: 'Rocket car', tier: 7, rar: 6, price: 30e6, own: 70e12, pad: 'plant', late: true, rep: 1, body: 'rocket', top: 10, acc: 10, hand: 6, brake: 9, grip: 8, off: 1, col: '#ff5a1f', skip: ['spoiler'] },
    { id: 'slipstream', name: 'Slipstream', cat: 'Racing car', tier: 7, rar: 6, price: 36e6, own: 500e12, pad: 'tunnel', late: true, rep: 1, body: 'racer', top: 10, acc: 10, hand: 10, brake: 10, grip: 10, off: 1, col: '#2456e8', skip: ['spoiler', 'stripe', 'tint', 'finish'] },
    { id: 'goldkettle', name: 'Golden Kettle', cat: 'Your first car, in gold', tier: 7, rar: 6, price: 50e6, own: 8e15, pad: 'museum', late: true, rep: 1, body: 'goldhatch', top: 10, acc: 10, hand: 9, brake: 9, grip: 9, off: 5, col: '#ffbf1f', skip: ['finish'] },
    // The barn finds (js/barn.js): rebuilt by hand, never bought. They count as cars of the collection; skip: looks the Studio doesn't offer.
    { id: 'wren', name: 'Wren', cat: 'Bubble car', tier: 2, rar: 1, price: 30000, rep: 1, body: 'wren', top: 4, acc: 5, hand: 9, brake: 6, grip: 6, off: 3, col: '#22c7b8', forSale: false, barn: 1, skip: ['stripe', 'spoiler'], get: 'Bring it back in the old barn' },
    { id: 'magpie', name: 'Magpie', cat: 'Farm pickup', tier: 3, rar: 2, price: 110000, rep: 1, body: 'magpie', top: 5, acc: 6, hand: 5, brake: 5, grip: 7, off: 9, col: '#3f7fd0', forSale: false, barn: 1, skip: ['stripe', 'spoiler'], get: 'Bring it back in the old barn' },
    { id: 'sandpiper', name: 'Sandpiper', cat: 'Beach buggy', tier: 3, rar: 2, price: 180000, rep: 1, body: 'sandpiper', top: 6, acc: 8, hand: 7, brake: 6, grip: 8, off: 10, col: '#ff8a1f', forSale: false, barn: 1, skip: ['tint', 'stripe', 'spoiler'], get: 'Bring it back in the old barn' },
    { id: 'flamingo', name: 'Flamingo', cat: 'Open cruiser', tier: 4, rar: 3, price: 800000, rep: 1, body: 'flamingo', top: 8, acc: 7, hand: 6, brake: 7, grip: 7, off: 2, col: '#ff7fb0', forSale: false, barn: 1, skip: ['tint', 'stripe', 'spoiler'], get: 'Bring it back in the old barn' },
    { id: 'firecrest', name: 'Firecrest', cat: 'Grand Prix veteran', tier: 5, rar: 4, price: 3000000, rep: 1, body: 'firecrest', top: 8, acc: 9, hand: 10, brake: 8, grip: 8, off: 2, col: '#e0322a', forSale: false, barn: 1, skip: ['tint', 'stripe', 'spoiler'], get: 'Bring it back in the old barn' },
    { id: 'nightjar', name: 'Nightjar', cat: 'Record breaker', tier: 6, rar: 5, price: 15000000, rep: 1, body: 'nightjar', top: 10, acc: 9, hand: 8, brake: 9, grip: 9, off: 1, col: '#3a3f8f', forSale: false, barn: 1, skip: ['stripe', 'spoiler'], get: 'Bring it back in the old barn' },
    // The Founder's Car: a look out of the shop's drops, or the old `car` pass (core.hasFounder); not counted in the book, and it
    // drives like the best of your own cars, whatever stands here (core.driveStats).
    { id: 'founder', name: 'Founder 01', cat: 'Founder edition', tier: 6, rar: 6, price: 0, rep: 1, body: 'founder', top: 9, acc: 10, hand: 9, brake: 9, grip: 9, off: 4, col: '#ffc828', forSale: false, perk: true, get: 'Drives like the best car you own' }
  ];

  // Every different car you own after the Kettle: this much on everything the business earns, for good (core.carMult), new companies too.
  D.CAR_BONUS = 0.05;
  D.CAR_MIN = 4;   // the first of a dear car costs its `own`, or this many minutes of what the shop earns when its building opens, if that is more (S.carP; boosts and passes not counted)
  /* What a car sells for: its price times core.saleMult, or if that is more a share of what the shop earns: secs[tier] seconds of it, so a
     full lot stays about a fifth of the income however big the business is (dearer cars find buyers more rarely). cost: what the dealer asks for
     stock and wrecks grows with it: their list price is at least this share of that. hand: that many
     times more for a car you restored yourself from the first stage to the last (your time, not a restorer's); and while a car still sells
     for its plain price, handList times that: the bonus is there from the first car you do, not only once the business is big. */
  D.TRADE = { secs: [0, 0.25, 0.34, 0.5, 0.7, 1.05, 1.6, 2.4], hand: 10, handList: 2, cost: 0.5 };

  /* Service jobs. work: seconds of work at speed 1 (the player, before tools); pay before multipliers; rep: rep
     points; need: a pad that must be built; lvl: reputation level. A customer asks for one of the jobs open to the
     business, newer (better paid) ones more often. */
  D.JOBS = [
    { id: 'wash', name: 'Car wash', work: 2, pay: 15, rep: 1, lvl: 1 },
    { id: 'tire', name: 'Tire swap', work: 2.6, pay: 22, rep: 1, lvl: 1 },
    { id: 'repair', name: 'General repair', work: 3.2, pay: 36, rep: 2, lvl: 1, need: 'tools' },
    { id: 'polish', name: 'Polish', work: 3.6, pay: 45, rep: 2, lvl: 2, need: 'lift' },
    { id: 'body', name: 'Bodywork', work: 5, pay: 90, rep: 3, lvl: 3, need: 'expand' },
    { id: 'paint', name: 'Paint restoration', work: 6, pay: 180, rep: 4, lvl: 4, need: 'expand' },
    { id: 'tune', name: 'Performance tuning', work: 7, pay: 420, rep: 6, lvl: 5, need: 'custom' },
    { id: 'detail', name: 'Premium detailing', work: 8, pay: 900, rep: 8, lvl: 6, need: 'lounge' },
    { id: 'lux', name: 'Luxury customization', work: 10, pay: 2600, rep: 12, lvl: 7, need: 'glass' },
    { id: 'hyper', name: 'Hypercar service', work: 12, pay: 9000, rep: 20, lvl: 9, need: 'coast' }
  ];

  // Reputation levels: points needed for each level (level 1 at 0). Each level also multiplies service pay.
  D.REP_LEVELS = [0, 12, 50, 150, 400, 1000, 3000, 9000, 25000, 70000];
  D.REP_NAMES = ['Backyard', 'Local', 'Trusted', 'Known in town', 'Respected', 'Premium', 'Luxury', 'Elite', 'Legendary', 'Iconic'];

  /* Purchase pads, in the order they appear. stage: which of the six looks it belongs to; need: pads built first;
     lvl: reputation level needed; cost; what it does (effects read by core.js); big: asks to confirm before buying.
     district: where it stands (home = Maple Street, coast = Harbor Row). old, oldNeed: the price and order a company
     from before the longer game (December 2026) keeps until it founds the next one; the levels are not asked of it. mid: the same for
     a company from before the car collection counted (bal 2), price only: what a building pays did not change. last: the same once more, for a company
     from before the foreman had his own pot (bal 3): better paid upgrades and a barn job at +2% made the first week too quick, so these cost twice that. */
  D.PADS = [
    // Stage 1: the run-down garage
    { id: 'tools', name: 'Tool rack', stage: 1, cost: 15, need: [], desc: 'Work 25% faster. Opens repair jobs.' },
    { id: 'bay2', name: 'Second repair bay', stage: 1, cost: 45, need: ['tools'], desc: 'A second car can be worked on.' },
    { id: 'mech1', name: 'Hire a mechanic', stage: 1, cost: 100, need: ['bay2'], hire: 'mechanic', desc: 'Works the first bay without you.' },
    { id: 'lift', name: 'Vehicle lift', stage: 1, cost: 250, need: ['mech1'], desc: 'Everyone works 30% faster. Opens polishing.' },
    { id: 'sign', name: 'Fresh paint and a sign', stage: 1, cost: 400, need: ['lift'], desc: 'The garage looks cared for: 40% more customers.' },
    { id: 'wait', name: 'Waiting area', stage: 1, cost: 650, need: ['sign'], desc: 'Three more customers can wait.' },
    { id: 'cashier', name: 'Hire a cashier', stage: 1, cost: 500, need: ['wait'], hire: 'cashier', desc: 'Empties the cash register into your cash, so you never have to.' },
    { id: 'mech2', name: 'Hire a second mechanic', stage: 1, cost: 900, need: ['cashier'], hire: 'mechanic', n: 2, desc: 'Works the second bay without you.' },
    { id: 'parking', name: 'Customer parking', stage: 1, cost: 1000, need: ['wait'], desc: 'Room for more cars: 30% more customers.' },
    // Stage 2: professional repair shop
    { id: 'expand', name: 'Garage expansion', stage: 2, cost: 2200, need: ['parking'], desc: 'Rebuild the garage with a third bay. Opens bodywork and paint.', big: true },
    { id: 'staff', name: 'Staff room', stage: 2, cost: 3800, need: ['expand'], desc: 'Hire more staff in the Staff panel.' },
    { id: 'valet', name: 'Hire a valet', stage: 2, cost: 4800, need: ['staff'], hire: 'valet', desc: 'Parks the next car the moment a bay is free, and takes finished cars away.' },
    { id: 'bay4', name: 'Fourth bay', stage: 2, cost: 6500, need: ['staff'], desc: 'One more bay.' },
    { id: 'breakroom', name: 'Break room', stage: 2, cost: 8500, need: ['bay4'], desc: 'Coffee and a bench: helpers slack off far less, and only take short breaks.' },
    { id: 'wash', name: 'Car wash tunnel', stage: 2, cost: 11000, need: ['bay4'], desc: 'Washes cars by itself, all day.' },
    { id: 'detailer', name: 'Hire a detailer', stage: 2, cost: 14000, need: ['wash'], hire: 'detailer', desc: 'Polishes every finished car for a bonus on top of the job.' },
    { id: 'resto', name: 'Restoration bay', stage: 2, cost: 19000, need: ['wash'], desc: 'Buy wrecks, restore them, keep or sell them.', big: true },
    // Stage 3: small dealership
    { id: 'show', name: 'Small showroom', stage: 3, cost: 45000, need: ['resto'], desc: 'Two display spots. Buyers start coming.', big: true },
    { id: 'foreman', name: 'Hire a foreman', stage: 3, cost: 60000, need: ['show'], hire: 'foreman', desc: 'Wakes slacking helpers and puts a share of the register money into upgrades and training.' },
    { id: 'custom', name: 'Customization studio', stage: 3, cost: 75000, need: ['show'], desc: 'Paint, wheels, spoilers and performance parts. Opens tuning jobs.' },
    { id: 'lot', name: 'Outdoor sales lot', stage: 3, cost: 130000, need: ['custom'], desc: 'Four more display spots.' },
    { id: 'bay6', name: 'Bays five and six', stage: 3, cost: 220000, need: ['lot'], desc: 'Two more bays.' },
    { id: 'lounge', name: 'Customer lounge', stage: 3, cost: 380000, need: ['bay6'], desc: 'Premium customers: opens detailing. 20% more buyers.' },
    // Stage 4: luxury dealership
    { id: 'glass', name: 'Glass luxury showroom', stage: 4, cost: 900000, need: ['lounge'], lvl: 5, desc: 'A two-floor glass showroom: four more spots, luxury buyers.', big: true },
    { id: 'gallery', name: 'Collector gallery', stage: 4, cost: 1700000, need: ['glass'], desc: 'Six of your own cars on show. Each different one raises everything you earn, rare ones most.' },
    { id: 'fountain', name: 'Fountain plaza', stage: 4, cost: 2800000, need: ['gallery'], desc: 'Landscaping and a fountain: 15% more buyers.' },
    { id: 'coast', name: 'Open Harbor Row', stage: 4, cost: 4500000, need: ['gallery'], lvl: 6, desc: 'Unlock the coast district: richer customers and a new lot.', big: true },
    // Stage 5: automotive corporation
    { id: 'track', name: 'Ridge Circuit grandstand', stage: 5, cost: 12000000, need: ['coast'], desc: 'Opens the Ridge Circuit race. Town Sprint prizes x2.', big: true },
    { id: 'parts', name: 'Parts works', stage: 5, cost: 25000000, need: ['coast'], desc: 'A factory that makes performance kits and sells them.', big: true },
    { id: 'hq', name: 'Corporate headquarters', stage: 5, cost: 60000000, need: ['parts'], desc: 'All staff 25% faster. All sales 10% higher.', big: true },
    // Stage 6: hypercar empire (Harbor Row)
    { id: 'hypershow', name: 'Hypercar pavilion', stage: 6, cost: 220000000, need: ['coast'], lvl: 8, district: 'coast', desc: 'Four display spots for the most expensive cars. Hypercar buyers.', big: true },
    { id: 'tower', name: 'Car elevator tower', stage: 6, cost: 5e9, old: 1200000000, need: ['hypershow'], lvl: 8, district: 'coast', desc: 'Six more gallery spots in a glass tower: more cars on show, more on everything you earn.', big: true },
    { id: 'estate', name: 'Cliffside estate', stage: 6, cost: 80e9, last: 40e9, old: 6000000000, need: ['tower'], lvl: 8, district: 'coast', desc: 'Your own house above the sea.', big: true },
    { id: 'marina', name: 'Private marina', stage: 6, cost: 900e9, last: 450e9, mid: 300e9, old: 25000000000, need: ['estate'], lvl: 9, district: 'coast', desc: 'A marina and a yacht. Charter guests pay by the hour.', big: true },
    // Stage 7: Motor Valley (the long climb: every building here is a division that out-earns everything before it)
    { id: 'valley', name: 'Open Motor Valley', stage: 7, cost: 10e12, last: 5e12, mid: 2e12, old: 80e9, need: ['marina'], lvl: 9, district: 'valley', desc: 'A new district south of the main road. Its toll road pays from day one.', big: true },
    { id: 'studio', name: 'Design studio', stage: 7, cost: 140e12, last: 70e12, mid: 20e12, old: 320e9, need: ['valley'], lvl: 9, district: 'valley', desc: 'Sells car designs to other makers.', big: true },
    { id: 'plant', name: 'Engine plant', stage: 7, cost: 2e15, last: 1e15, mid: 200e12, old: 1.5e12, need: ['studio'], lvl: 10, district: 'valley', desc: 'Builds engines for half the country.', big: true },
    { id: 'tunnel', name: 'Wind tunnel', stage: 7, cost: 28e15, last: 14e15, mid: 2e15, old: 8e12, need: ['plant'], lvl: 10, district: 'valley', desc: 'Race teams rent it by the minute.', big: true },
    { id: 'museum', name: 'Motor museum', stage: 7, cost: 720e15, last: 360e15, mid: 40e15, old: 60e12, need: ['tunnel'], lvl: 10, district: 'valley', desc: 'A museum with your name over the door.', big: true },
    { id: 'giga', name: 'Gigaplant', stage: 7, cost: 72e18, last: 36e18, mid: 4e18, old: 15e15, need: ['museum'], lvl: 10, oldNeed: ['arena'], district: 'valley', desc: 'A car factory the size of a town.', big: true },
    { id: 'arena', name: 'Grand Arena', stage: 7, cost: 5.6e21, last: 2800e18, mid: 200e18, old: 900e12, need: ['giga'], lvl: 10, oldNeed: ['museum'], district: 'valley', desc: 'The last building, and the biggest show on earth. Opens the Grand Cups.', big: true }
  ];

  /* The Grand Cups: the goal that never runs out. Once the Grand Arena stands, its pad hosts a cup: per more on every job, sale
     and division for good, kept when you found a new company. The first cost what `first` says and lead up to `cost`, which
     each one after that is g times more than: about one a visit (until D.BAL 5 five or six fell in one visit and four in the
     next; until 25 December 2026 a cup added 10% and cost 1.18 times the last, which made it one every other visit from the third week on). was: the prices until then, which a company begun under them keeps: `cost`, or in an older one still last or mid,
     and g (core.cupCost). The arena shows them (world.js), each in the colour of its name; after the twelfth the names come round again. */
  D.CUP = { id: 'cup', name: 'Grand Cup', stage: 7, need: ['arena'], first: [11200e18, 30000e18, 80000e18, 200000e18], cost: 500000e18, g: 1.1, was: { cost: 11200e18, last: 5600e18, mid: 400e18, g: 1.4 }, per: 0.2, big: true, district: 'valley', desc: 'All income +20% for good, even after you found a new company.' };
  D.CUPS = [{ name: 'Copper Cup', c: 0xd9773a }, { name: 'Silver Cup', c: 0xc9d3e6 }, { name: 'Gold Cup', c: 0xffc21f }, { name: 'Emerald Cup', c: 0x1fc878 }, { name: 'Ruby Cup', c: 0xff3355 }, { name: 'Sapphire Cup', c: 0x2f6bff },
    { name: 'Amethyst Cup', c: 0xa04dff }, { name: 'Rose Cup', c: 0xff7ab8 }, { name: 'Ice Cup', c: 0x7fe4ff }, { name: 'Midnight Cup', c: 0x2a2f78 }, { name: 'Sunset Cup', c: 0xff8a1f }, { name: 'Diamond Cup', c: 0xf4fbff }];

  /* Divisions: big buildings that pay by themselves, all day, into the register. A division pays its pad's list price
     every `pay` seconds (from the tower on each is 7 to 100 times dearer than the last and pays back in about twice the time, so it
     earns several times the one before and makes it small change; old: the pay before the longer game), times Brand licensing, Founder Points and boosts. core.js divisionIncome. */
  D.DIVISIONS = [
    { id: 'track', name: 'Ridge Circuit tickets', pay: 300 },
    { id: 'hq', name: 'Licensing', pay: 100 },
    { id: 'tower', name: 'Tower tours', pay: 2500, old: 200 },
    { id: 'estate', name: 'Estate events', pay: 8000, old: 300 },
    { id: 'marina', name: 'Yacht charters', pay: 18000, old: 400 },
    { id: 'valley', name: 'Valley toll road', pay: 50000, old: 500 },
    { id: 'studio', name: 'Design studio', pay: 140000, old: 600 },
    { id: 'plant', name: 'Engine plant', pay: 400000, old: 700 },
    { id: 'tunnel', name: 'Wind tunnel', pay: 1.12e6, old: 800 },
    { id: 'museum', name: 'Motor museum', pay: 2.7e6, old: 1000 },
    { id: 'giga', name: 'Gigaplant', pay: 5.04e6, old: 1500 },
    { id: 'arena', name: 'Grand Arena', pay: 14e6, old: 1200 }
  ];
  D.KIT_PRICE = 2000000;        // what the parts works gets for one performance kit (before bonuses)
  D.GALLERY_RATE = 0.003;       // a gallery car earns this share of its list price every second
  // Founder Points: every point ever earned adds this much to all income for good, spent or not
  D.LEGACY = 0.02;
  D.FOUND_POW = 0.2;            // Founder Points in all = 10 x (everything ever earned / $1M) ^ this
  D.FOUND_OLD = 0.25;           // the same, for one company's earnings, before the longer game (core.js sanitize)
  D.BAL = 5;                    // the save's balance version: 2 = the longer game of December 2026, 3 = the car collection (dearer last buildings that pay the same), 4 = the foreman's pot (the same again), 5 = the Grand Cups further apart
  D.FLOW = 240;                 // seconds the steady income of core.steadyRate is averaged over
  D.FIRST = 180;                // a big building this many seconds away or less goes before a new company (core.foundFirst)
  D.WORTH = 2;                  // the income bonus has to grow this many times before the game calls a new company worth it (core.foundInfo)
  D.STALL = { worth: 1.5, mins: 120 };   // or this many times, once the next building is more than `mins` minutes of income away: this company has stopped (core.stalled)
  D.BACK = [15, 25, 30, 30, 30, 35, 45];   // minutes of play until a new company earns as much a second as the last one did: your second company, your third... (measured with the test player founding at x2; the last figure goes for all later ones)
  D.PLANS = 0.5;                // a building you had in an earlier company costs this share of its price: you keep the plans (S.plans)
  D.FOUND_MIN = 10;             // fewest Founder Points a founding can give ($1M earned)

  /* Helpers. Every one is bought: the first of most is a pad on the lot (hire: in D.PADS), the rest are hired in the
     Staff panel, each costing base x growth^(how many you have), so each next helper costs more. Max is set by the
     buildings (core.js staffCap). mechanic: works one bay; cashier: empties the register into your cash every few
     seconds; valet: parks the next car the moment a bay is free (without one a bay stands empty for D.CHANGE.slow
     seconds between cars); detailer: polishes finished cars for a bonus; restorer: works the restoration bay (and,
     with Auto-restore on, buys the next wreck and sends finished cars to the showroom); sales: closes car sales;
     foreman: wakes slackers and buys upgrades and training from a pot of his own; factory: the parts line.
     train: what the first training level costs (then x D.TRAIN.g each level); each level makes that role faster. */
  D.STAFF = [
    { id: 'mechanic', name: 'Mechanic', base: 400, g: 2.4, speed: 0.6, train: 300 },
    { id: 'cashier', name: 'Cashier', base: 500, g: 3, speed: 1, train: 400 },
    { id: 'valet', name: 'Valet', base: 4800, g: 3.5, speed: 1, train: 2500 },
    { id: 'detailer', name: 'Detailer', base: 14000, g: 3.5, speed: 1, train: 6000 },
    { id: 'restorer', name: 'Restorer', base: 15000, g: 2.8, speed: 0.5, train: 8000 },
    { id: 'sales', name: 'Salesperson', base: 20000, g: 2.6, speed: 1, train: 12000 },
    { id: 'foreman', name: 'Foreman', base: 60000, g: 4, speed: 1, train: 30000 },
    { id: 'factory', name: 'Factory worker', base: 40000, g: 2.2, speed: 1, train: 500000 }
  ];
  // Training: level L costs train x g^L; speed x (1 + per x L), doubled at each milestone level. Max level max.
  D.TRAIN = { g: 1.55, per: 0.12, max: 40, milestones: [10, 25, 40] };
  // Bay changeover: seconds a free bay stands empty before the next car pulls in, with and without a valet.
  // payroll: every helper you already have makes the next one hired in the Staff panel this much dearer
  D.PAYROLL = 1.18;
  D.STAGE_PAY = 2.6;
  D.CHANGE = { slow: 3, valet: 0.8 };
  // The cashier empties the register every `every` seconds (divided by training). The detailer polishes a finished
  // car in `secs` seconds and adds share x the job's pay (times training) to the register.
  D.CASHIER = { every: 8 };
  D.DETAIL = { secs: 3, share: 0.3 };
  /* Slacking (only while someone is playing; never while away or in skipTime): each helper drifts off every
     min..max seconds and stops working until you walk up to them (or tap them), or until `max` seconds pass.
     Waking one by hand gives them a x2 burst for `burst` seconds. The break room makes it `room` times rarer and
     at most `roomMax` seconds; the foreman wakes anyone slacking for more than `foreman` seconds. */
  D.SLACK = { min: 60, max: 120, last: 20, burst: 8, burstMult: 2, room: 2.5, roomMax: 8, foreman: 4, kinds: ['nap', 'phone', 'lean'] };
  // Away pay: only bought staff and machines earn, at 50% (Founder bonuses add), for at most `cap` seconds; the Idle Pro
  // pass makes it 100% for at most `perkCap`.
  D.OFFLINE = { cap: 3 * 3600, perkCap: 6 * 3600 };
  // The passes that do something other than double: each also adds a flat part to every job and sale, because faster work or
  // more hands stop mattering once the divisions earn most of the money (measured in shop/PRICING.md). hands: each Extra Hands.
  // auto: Auto-Collect; with 1.5 or more, every pass together mostly finishes the game in under 1.7 days.
  D.PERK = { auto: 1.4, speed: 1.4, vip: 1.4, hands: 1.35 };
  // The foreman has a pot of his own (S.auto.pot): once you have told him how much (core.foreAsk), that share of what the shop puts in the
  // register goes into it, here and while you are away, until it holds what he is saving for: the cheapest upgrade or training. He looks
  // every `every` seconds and pays from the pot only. Your cash, and all you earn with your own hands, he never touches.
  D.FOREMAN = { every: 2.5, budgets: [0.15, 0.3, 0.5] };

  /* Upgrades with levels (bought with x1, x10, x25, x100, next milestone or max). Each level multiplies by
     (1 + per); every milestone doubles it. */
  D.UPGRADES = [
    { id: 'gear', name: 'Shop tools', what: 'Work speed', c0: 80, g: 1.3, per: 0.05, need: 'lift', max: 25 },
    { id: 'ads', name: 'Advertising', what: 'Customers', c0: 200, g: 1.3, per: 0.05, need: 'sign', max: 25 },
    { id: 'pricing', name: 'Service pricing', what: 'Service pay', c0: 600, g: 1.26, per: 0.05, need: 'expand', max: 400 },
    { id: 'pitch', name: 'Sales training', what: 'Sales speed', c0: 30000, g: 1.22, per: 0.05, need: 'show', max: 100 },
    { id: 'resgear', name: 'Restoration gear', what: 'Restoration speed', c0: 15000, g: 1.22, per: 0.05, need: 'resto', max: 100 },
    { id: 'brand', name: 'Brand licensing', what: 'Division income', c0: 500000000, g: 1.45, per: 0.05, need: 'hq', max: 400 }
  ];
  D.MILESTONES = [10, 25, 50, 100, 200, 400];

  // Restoration stages, in order: share of the work, parts cost as a share of the car's list price.
  D.RESTORE = [
    { id: 'clean', name: 'Clean the exterior', work: 0.15, parts: 0.01 },
    { id: 'repair', name: 'Repair damaged parts', work: 0.25, parts: 0.07 },
    { id: 'wheels', name: 'Fit new wheels', work: 0.15, parts: 0.05 },
    { id: 'paint', name: 'Respray the paint', work: 0.3, parts: 0.07 },
    { id: 'inspect', name: 'Final inspection', work: 0.15, parts: 0 }
  ];
  D.WRECK_PRICE = 0.3;      // a wreck costs 30% of list
  D.WRECK_HOLD = 180;       // seconds the restorers leave a wreck alone that you bought yourself for a job of today
  D.STOCK_PRICE = 0.86;     // a dealer buys new stock at 86% of list
  D.RESTORE_WORK = function (car) { return 40 + 14 * car.tier * car.tier; };   // seconds at speed 1

  /* Customization. Cosmetic (looks only) vs performance (changes how the car drives). cost is a share of the
     car's list price, at least min dollars. */
  D.PAINTS = ['#ff3d5e', '#ff7a1a', '#ffd21f', '#2fd17a', '#1fc8ff', '#3d5eff', '#9a4dff', '#fff4e0', '#b8c2d0', '#2b2f4a', '#14161f', '#ffc828'];
  D.CUSTOM = {
    paint: { name: 'Paint color', kind: 'look', cost: 0.02, min: 40 },
    finish: { name: 'Finish', kind: 'look', cost: 0.03, min: 60, opts: ['Gloss', 'Metallic', 'Matte', 'Pearl'] },
    wheels: { name: 'Wheels', kind: 'look', cost: 0.03, min: 60, opts: ['Steel', 'Five spoke', 'Mesh', 'Turbine', 'Deep dish', 'Aero disc'] },
    tint: { name: 'Window tint', kind: 'look', cost: 0.01, min: 30, opts: ['None', 'Light', 'Dark'] },
    stripe: { name: 'Stripes', kind: 'look', cost: 0.015, min: 40, opts: ['None', 'Racing', 'Side'] },
    spoiler: { name: 'Spoiler', kind: 'look', cost: 0.025, min: 60, opts: ['None', 'Lip', 'Wing'] },
    engine: { name: 'Engine', kind: 'perf', cost: 0.12, min: 300, max: 3, desc: '+8% top speed, +12% acceleration per level' },
    brakes: { name: 'Brakes', kind: 'perf', cost: 0.06, min: 150, max: 3, desc: '+15% braking per level' },
    tires: { name: 'Tires', kind: 'perf', cost: 0.08, min: 200, max: 3, desc: '+8% grip and handling per level' }
  };

  /* The old barn (js/barn.js): need: the pad that opens it, for good (the first minutes of a second visit); first: crates of parts
     there on the day; every: until how many have come, the hours to the next (four or five a day, so it lasts nearly two weeks and
     leaves time for the town); per: income for good from every job done; prize: a finished car also pays this many seconds of what
     the business earns, least at least; seats: seat colors; at: where it stands (world.js).
     WRECKS: the cars in the order they come, and their jobs: [kind, bits]. The bits of engine, bed and wheels are the parts
     wrecks.js draws for that car (and one more to start the engine), those of clear its junk and then the six sides to hose down, those of rust,
     paint (primer, then color) and shine the sides, those of dents the dents, and those of the seat its seams and then six buttons. */
  D.BARN = { need: 'resto', first: 3, every: [[30, 5], [41, 10]], per: 0.02, prize: 120, least: 5000, seats: ['#8a3b22', '#f3e7cf', '#c22f3d', '#1f5f8f', '#2b2f3a', '#e8a63a'], at: [-87, -22] };
  D.WRECKS = [
    { id: 'wren', jobs: [['clear', 15], ['rust', 6], ['engine', 8], ['paint', 12], ['wheels', 8]] },
    { id: 'magpie', jobs: [['clear', 16], ['dents', 8], ['rust', 6], ['engine', 9], ['paint', 12], ['bed', 7], ['wheels', 8]] },
    { id: 'sandpiper', jobs: [['clear', 15], ['rust', 6], ['engine', 9], ['paint', 12], ['seat', 13], ['wheels', 8]] },
    { id: 'flamingo', jobs: [['clear', 16], ['dents', 9], ['rust', 6], ['engine', 10], ['paint', 12], ['seat', 14], ['wheels', 9], ['shine', 6]] },
    { id: 'firecrest', jobs: [['clear', 15], ['dents', 8], ['rust', 6], ['engine', 10], ['paint', 12], ['seat', 13], ['wheels', 8], ['shine', 6]] },
    { id: 'nightjar', jobs: [['clear', 16], ['dents', 10], ['rust', 6], ['engine', 10], ['paint', 12], ['wheels', 9], ['shine', 6]] }
  ];

  /* Races: real checkpoint courses in world.js (RACES there has the points). medals in seconds, prize in dollars
     (scaled by reputation level) and never less than secs seconds of what the business makes now, the way gift boxes are sized,
     so a race still pays when cash comes in by the billion; rep points, gift: the car a gold medal wins (once). */
  D.RACES = [
    { id: 'sprint', name: 'Town Sprint', laps: 1, gold: 36, silver: 44, bronze: 55, prize: 400, secs: 6, rep: 15, gift: 'brawler' },
    { id: 'ridge', name: 'Ridge Circuit', laps: 2, gold: 54, silver: 62, bronze: 75, prize: 60000, secs: 12, rep: 120, gift: 'halcyon', need: 'track' }
  ];

  // Contracts: up to three at a time, one of each group (CON_GROUP): the garage, the dealership, and racing or the collection. So two
  // of them get done while you run the business, whatever you do about the third. Picked by progress; the goal counts from when
  // accepted. CON_PAY: the share of `mins` minutes of service income one is worth (half for the garage's own, which now always has one on
  // the way). CON_REST: seconds until new offers come in after one is done; without it the first hour ran up to 29% faster.
  D.CON_GROUP = { serve: 'garage', restore: 'trade', sell: 'trade', custom: 'trade', race: 'side', raceTime: 'side', own: 'side', display: 'side' };
  D.CON_PAY = { garage: 0.15, trade: 0.3, side: 0.3 };
  D.CON_REST = 300;
  D.CON_SERVE = 0.6;        // a customer-car contract asks for at least this share of the cars its `mins` bring in, so a busy shop does not finish it in seconds
  D.CONTRACTS = [
    { id: 'serve5', kind: 'serve', goal: 5, text: 'Service {n} customer cars', mins: 2, rep: 8, lvl: 1 },
    { id: 'serve20', kind: 'serve', goal: 20, text: 'Service {n} customer cars', mins: 5, rep: 25, lvl: 2 },
    { id: 'serve60', kind: 'serve', goal: 60, text: 'Service {n} customer cars', mins: 10, rep: 70, lvl: 4 },
    { id: 'race1', kind: 'race', goal: 1, text: 'Finish a race', mins: 3, rep: 15, lvl: 1 },
    { id: 'sprint46', kind: 'raceTime', goal: 46, track: 'sprint', text: 'Finish the Town Sprint in under {n} seconds', mins: 6, rep: 30, lvl: 2 },
    { id: 'resto1', kind: 'restore', goal: 1, text: 'Restore {n} car', mins: 6, rep: 30, lvl: 3, need: 'resto' },
    { id: 'resto3', kind: 'restore', goal: 3, text: 'Restore {n} economy cars', tierMax: 2, mins: 12, rep: 60, lvl: 3, need: 'resto' },
    { id: 'sell2', kind: 'sell', goal: 2, text: 'Sell {n} cars', mins: 6, rep: 40, lvl: 3, need: 'show' },
    { id: 'sellperf', kind: 'sell', goal: 2, tierMin: 3, text: 'Sell {n} performance cars', mins: 12, rep: 90, lvl: 4, need: 'show' },
    { id: 'custom3', kind: 'custom', goal: 3, text: 'Customize cars {n} times', mins: 4, rep: 25, lvl: 3, need: 'custom' },
    { id: 'own5', kind: 'own', goal: 5, text: 'Own {n} different cars', mins: 8, rep: 60, lvl: 3 },
    { id: 'display4', kind: 'display', goal: 4, text: 'Show {n} cars in your gallery', mins: 10, rep: 120, lvl: 5, need: 'gallery' },
    { id: 'serve200', kind: 'serve', goal: 200, text: 'Service {n} customer cars', mins: 20, rep: 200, lvl: 6 },
    { id: 'ridge', kind: 'raceTime', goal: 64, track: 'ridge', text: 'Finish the Ridge Circuit in under {n} seconds', mins: 20, rep: 250, lvl: 6, need: 'track' },
    { id: 'sellhyper', kind: 'sell', goal: 1, tierMin: 5, text: 'Sell a supercar or better', mins: 30, rep: 500, lvl: 8, need: 'hypershow' }
  ];

  // Founder Points shop (prestige). cost of the next level = base * (level + 1).
  D.FOUNDER = [
    { id: 'capital', name: 'Starting capital', desc: 'Start each new company with $500 more per level', base: 2, max: 10 },
    { id: 'service', name: 'Service revenue', desc: '+15% service pay per level', base: 3, max: 20 },
    { id: 'build', name: 'Cheaper construction', desc: '-5% on every pad per level', base: 4, max: 8 },
    { id: 'resto', name: 'Faster restoration', desc: '+20% restoration speed per level', base: 3, max: 10 },
    { id: 'repute', name: 'Reputation', desc: '+10% reputation from everything per level', base: 3, max: 10 },
    { id: 'offline', name: 'Offline earnings', desc: '+10% offline efficiency per level', base: 5, max: 5 },
    { id: 'garage', name: 'Better starting garage', desc: 'Start with the tool rack and second bay already built', base: 6, max: 1 },
    { id: 'crew', name: 'Loyal crew', desc: 'Start each new company with a mechanic and a cashier already hired', base: 12, max: 1 },
    { id: 'hands', name: 'Fast hands', desc: '+10% work speed for you and every helper per level', base: 4, max: 10 }
  ];

  /* Objectives: a checklist, one at a time (the HUD shows it with the next two). Checked by core.js (OBJ there);
     cash is the reward, paid the moment it is ticked (core.objCash: from D.OBJ_FROM on never less than D.OBJ_SECS seconds of what the shop earns). The early ones come every few seconds on purpose. The save holds
     the place in this list (S.obj), so moving one needs a step in core.js sanitize (S.objV says which order it counts in). */
  // OBJ_GONE: a goal that only asks you to try something (no pad of its own) goes by, unpaid, once this many pads that come later in the list stand
  D.OBJ_GONE = 4;
  D.OBJ_SECS = 10; D.OBJ_FROM = 'contract';   // (the goals before that one pay their own figure: the first quarter of an hour is tuned to it)
  D.OBJECTIVES = [
    { id: 'serve1', text: 'Fix a car: hold E at the bay', touch: 'Fix a car: hold USE at the bay', cash: 10 },
    { id: 'tools', text: 'Buy the tool rack (step on its pad)', cash: 15 },
    { id: 'bay2', text: 'Build a second repair bay', cash: 25 },
    { id: 'mech1', text: 'Hire your first mechanic', cash: 40 },
    { id: 'collect', text: 'Collect the coins in the cash register', cash: 30 },
    { id: 'serve10', text: 'Fix 10 cars', cash: 60 },
    { id: 'lift', text: 'Install the vehicle lift', cash: 60 },
    { id: 'upgrade', text: 'Buy your first upgrade: Shop tools, in Business', cash: 40 },
    { id: 'combo', text: 'Fix 3 cars in a row yourself', cash: 40 },
    { id: 'sign', text: 'Give the garage fresh paint and a sign', cash: 140 },
    { id: 'cashier', text: 'Hire a cashier to empty the register', cash: 120 },
    { id: 'mech2', text: 'Hire a second mechanic', cash: 160 },
    { id: 'drive', text: 'Drive your old Kettle (press E next to it)', touch: 'Drive your old Kettle (tap USE next to it)', cash: 100 },
    { id: 'parking', text: 'Build the customer parking', cash: 200 },
    { id: 'wake', text: 'Wake a slacking helper (walk up to them)', cash: 150 },
    { id: 'gift', text: 'Grab a gift box on the lot', cash: 150 },
    { id: 'sprint', opt: 1, text: 'If you like racing: try the Town Sprint (drive to the start arch)', cash: 300 },
    { id: 'expand', text: 'Build the garage expansion', cash: 400 },
    { id: 'valet', text: 'Hire a valet', cash: 700 },
    { id: 'train', text: 'Train a helper (Staff panel)', cash: 600 },
    { id: 'breakroom', text: 'Build the break room', cash: 1000 },
    { id: 'detailer', text: 'Hire a detailer', cash: 1500 },
    { id: 'lucky', text: 'Serve a lucky customer (the golden car)', cash: 600 },
    { id: 'contract', opt: 1, text: 'Complete a contract', cash: 800 },
    { id: 'resto', text: 'Build the restoration bay', cash: 1500 },
    { id: 'show', text: 'Build the small showroom', cash: 3000 },
    { id: 'restore1', text: 'Restore your first car', cash: 3000 },
    { id: 'sell1', text: 'Sell a car from the showroom', cash: 4000 },
    { id: 'foreman', text: 'Hire a foreman', cash: 5000 },
    { id: 'custom', text: 'Customize a car', cash: 6000 },
    { id: 'cars3', cars: 3, text: 'Own 3 different cars and get the {c} free' },
    { id: 'staff', text: 'Hire a third mechanic (Staff panel)', cash: 500 },
    { id: 'rep5', text: 'Reach reputation level 5', cash: 12000 },
    { id: 'prestige', text: 'Start a new company when the gold button shows: everything earns more, for good', ready: 'Press the gold button: start a new company, earn {n}x for good', cash: 0 },
    { id: 'glass', text: 'Build the glass luxury showroom', cash: 40000 },
    { id: 'cars6', cars: 6, text: 'Own 6 different cars and get the {c} free' },
    { id: 'coast', text: 'Open Harbor Row', cash: 100000 },
    { id: 'ridge', opt: 1, text: 'If you like racing: try the Ridge Circuit', cash: 150000 },
    { id: 'cars9', cars: 9, text: 'Own 9 different cars and get the {c} free' },
    { id: 'hypershow', text: 'Build the hypercar pavilion', cash: 1000000 },
    { id: 'aurora', text: 'Win the Aurora Zero: own 12 different cars', cash: 0 },
    /* The long way after that, to the end of the game (December 2026; the list used to stop here): the late buildings with, in
       between, things you count (k and n: core.objCount), in the order a player with three visits a day comes to them, so there
       is one or so a day. They pay OBJ_LATE seconds of what the shop earns. One you have done before you get to it goes by without a word. There are 29 cars without a pass or a drop, so no goal may ask for more. */
    { id: 'tower', text: 'Build the car elevator tower', cash: 1e6 },
    { id: 'own16', k: 'cars', n: 16, text: 'Own 16 different cars', cash: 1e6 },
    { id: 'found2', k: 'found', n: 2, text: 'Start your second new company', cash: 1e6 },
    { id: 'marina', text: 'Build the private marina', cash: 1e6 },
    { id: 'valley', text: 'Open Motor Valley', cash: 1e6 },
    { id: 'own22', k: 'cars', n: 22, text: 'Own 22 different cars', cash: 1e6 },
    { id: 'barn22', k: 'barn', n: 22, text: 'Empty 22 crates in the old barn', cash: 1e6 },
    { id: 'studio', text: 'Build the design studio', cash: 1e6 },
    { id: 'plant', text: 'Build the engine plant', cash: 1e6 },
    { id: 'found4', k: 'found', n: 4, text: 'Start your fourth new company', cash: 1e6 },
    { id: 'tunnel', text: 'Build the wind tunnel', cash: 1e6 },
    { id: 'gifts200', k: 'gifts', n: 200, text: 'Open 200 gifts', cash: 1e6 },
    { id: 'museum', text: 'Build the motor museum', cash: 1e6 },
    { id: 'con30', k: 'contracts', n: 30, text: 'Complete 30 contracts', cash: 1e6 },
    { id: 'own28', k: 'cars', n: 28, text: 'Own 28 different cars', cash: 1e6 },
    { id: 'giga', text: 'Build the Gigaplant', cash: 1e6 },
    { id: 'barn39', k: 'barn', n: 39, text: 'Empty 39 crates in the old barn', cash: 1e6 },
    { id: 'arena', text: 'Build the Grand Arena', cash: 1e6 },
    { id: 'cup1', k: 'cups', n: 1, text: 'Win your first Grand Cup', cash: 1e6 },
    { id: 'cup4', k: 'cups', n: 4, text: 'Win 4 Grand Cups', cash: 1e6 },
    { id: 'con40', k: 'contracts', n: 40, text: 'Complete 40 contracts', cash: 1e6 },
    { id: 'cup8', k: 'cups', n: 8, text: 'Win 8 Grand Cups', cash: 1e6 },
    { id: 'found9', k: 'found', n: 9, text: 'Start your ninth new company', cash: 1e6 },
    { id: 'cup12', k: 'cups', n: 12, text: 'Win all 12 Grand Cups, from Copper to Diamond', cash: 1e6 }
  ];
  D.OBJ_LATE = 300;
  /* Once the list is done: goals that never run out. The number to reach is the next multiple of step above what you have, so nothing
     about them is saved; the one on show is the one nearest to done (core.js endGoals). need: the building it takes.
     The list ended in six fixed ones before ("Open 450 gifts" stood for eight visits, then nothing was left): a save may still be at 71. */
  D.OBJ_WAS = 71;
  D.OBJ_END = [
    { id: 'endcups', k: 'cups', step: 4, need: 'arena', text: 'Win {n} Grand Cups' },
    { id: 'endgifts', k: 'gifts', step: 50, text: 'Open {n} gifts' },
    { id: 'endcon', k: 'contracts', step: 10, text: 'Complete {n} contracts' },
    { id: 'endrace', k: 'race', step: 5, text: 'Finish {n} races' }
  ];

  /* Your collection pays in cars: 3, 6 and 9 different ones each win another (12 wins the Aurora Zero, core.js stepGoals). The prize
     is the car named here, or the next dearer one you don't have; it counts as one more of your own and can't be sold. */
  D.CAR_STEPS = [{ n: 3, car: 'vela' }, { n: 6, car: 'sovereign' }, { n: 9, car: 'vortexa' }];

  /* The rush: what makes quick play pay more. COMBO: each car you finish yourself within COMBO.gap seconds of the
     last adds a step (up to max); pay x (1 + per x steps). The objective asks for something easier: row cars of your
     own, each within rowGap seconds (with one bay of your own the next car needs 13 to 16 s, longer than the combo's gap). LUCKY: a golden customer every min..max seconds pays
     mult x the job and a tip worth tip seconds of income. GIFT: a gift box drops on the lot every min..max seconds,
     stays life seconds, and holds secs seconds of income (at least least). */
  D.COMBO = { gap: 9, per: 0.1, max: 10, row: 3, rowGap: 25 };
  D.LUCKY = { min: 70, max: 130, mult: 4, tip: 20 };
  D.GIFT = { min: 45, max: 90, life: 40, secs: 25, least: 25, spots: 8, goal: 3, near: 2 };   // goal: seconds until one turns up when the next step asks for it, on one of the first `near` spots, in front of the bays

  /* WORK BY HAND, beside a shop that earns a trillion a second (core.js, WORK BY HAND). Each second of your own repair work, with `walk`
     seconds to get there, pays at least `share` of what the shop earns in that second, times the combo (up to 2); restoring by hand takes
     at least `car` seconds for a whole car, however good the tools (a second a car, by day 4, was no work at all) and pays `carShare` of
     what the shop earns meanwhile (without it, fewer cars made somebody who restores slower than before), and a car you did
     from start to end sells for more (D.TRADE.hand) and pays a prize on the spot: wholeMax seconds of what the shop earns, once it has
     grown back, which takes wholeIn seconds of business, so three hours away (they count half). So there is one waiting on every visit.
     A contract adds con[0] + con[1] x its mins seconds of income for your own part of it, conOwn cars being all of it.
     Together that is about 1.3 to 2 times what somebody earns who only watches (measured: _docs/games/gearhead.md). idle: the crew steps back
     from the bay you stand at and comes back after so many seconds without work. hold: restorers leave alone a wreck you brought in or
     worked on for this long. */
  D.HAND = { share: 0.2, walk: 3, car: 15, carShare: 0.4, wholeMax: 180, wholeIn: 5400, con: [10, 3], conOwn: 8, idle: 8, hold: 45 };

  D.ACH_FP = 1;   // Founder Points to spend for each award, from the second company on
  D.ACHIEVEMENTS = [
    { id: 'first', name: 'First dollar', text: 'Get paid for a job' },
    { id: 'hire', name: 'Boss', text: 'Hire your first employee' },
    { id: 'k1', name: 'Four figures', text: 'Earn $1,000 in total' },
    { id: 'auto', name: 'Runs itself', text: 'Have a mechanic in every bay' },
    { id: 'crew', name: 'Full crew', text: 'Hire a cashier, a valet, a detailer and a foreman' },
    { id: 'wake10', name: 'Rise and shine', text: 'Wake 10 slacking helpers' },
    { id: 'race', name: 'Lights out', text: 'Finish a race' },
    { id: 'gold', name: 'Gold standard', text: 'Win a gold medal' },
    { id: 'restore', name: 'Good as new', text: 'Restore a car' },
    { id: 'sale', name: 'Sold!', text: 'Sell a car' },
    { id: 'custom', name: 'Make it yours', text: 'Customize a car' },
    { id: 'm1', name: 'Millionaire', text: 'Earn $1,000,000 in total' },
    { id: 'coast', name: 'Sea view', text: 'Open Harbor Row' },
    { id: 'five', name: 'Collector', text: 'Own 5 different cars' },
    { id: 'rare', name: 'Rare find', text: 'Own a Rare car or better' },
    { id: 'legend', name: 'Legendary', text: 'Own a Legendary car' },
    { id: 'serve100', name: 'Busy shop', text: 'Service 100 cars' },
    { id: 'serve1000', name: 'Factory line', text: 'Service 1,000 cars' },
    { id: 'contracts10', name: 'Deal maker', text: 'Complete 10 contracts' },
    { id: 'b1', name: 'Billionaire', text: 'Earn $1,000,000,000 in total' },
    { id: 'prestige', name: 'Founder', text: 'Start a new company' },
    { id: 'mythic', name: 'From the future', text: 'Own the Aurora Zero' }
  ];

  D.DISTRICTS = [
    { id: 'home', name: 'Maple Street' },
    { id: 'coast', name: 'Harbor Row' }
  ];

  if (typeof module !== 'undefined' && module.exports) module.exports = D;
  else (root.GH = root.GH || {}).DATA = D;
})(typeof window !== 'undefined' ? window : globalThis);
