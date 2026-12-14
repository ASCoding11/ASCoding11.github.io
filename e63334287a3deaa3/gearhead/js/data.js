/* Gearhead: every number and list in the game, as data. core.js runs the business from it; models.js and world.js
   draw it. Prices are in dollars, times in seconds. Changing a price or adding a car or pad needs no other change
   (a new pad also needs a place in world.js's LAYOUT, or it is drawn at the lot's gate). */
(function (root) {
  'use strict';
  var D = {};

  D.RARITY = [
    { id: 'common', name: 'Common', col: '#9aa3ad' },
    { id: 'uncommon', name: 'Uncommon', col: '#4fb06a' },
    { id: 'rare', name: 'Rare', col: '#3d8ee8' },
    { id: 'epic', name: 'Epic', col: '#9a5ae8' },
    { id: 'legendary', name: 'Legendary', col: '#f0a020' },
    { id: 'exotic', name: 'Exotic', col: '#ef4f6e' },
    { id: 'mythic', name: 'Mythic', col: '#29d3d0' }
  ];

  /* Cars. tier 1..7 (Economy, Professional, Performance, Luxury, Supercar, Hypercar, Experimental); price is the
     list price (what a buyer pays and what the collection counts it at); rep is the reputation level a dealer needs
     before it can be bought or stocked; get says how else it is won. Stats are 1..10: top (top speed), acc, hand,
     brake, grip, off (off-road). body names the shape in models.js. starter: can never be sold or lost.
     forSale false: can't be bought, only earned. */
  D.CARS = [
    { id: 'kettle', name: 'Kettle', cat: 'Old hatchback', tier: 1, rar: 0, price: 800, rep: 1, body: 'hatch', top: 3, acc: 3, hand: 4, brake: 3, grip: 4, off: 3, col: '#c9a66b', starter: true, forSale: false, get: 'Your first car' },
    { id: 'sprig', name: 'Sprig', cat: 'Compact', tier: 1, rar: 0, price: 3000, rep: 1, body: 'compact', top: 4, acc: 4, hand: 6, brake: 4, grip: 5, off: 3, col: '#7fc3e8' },
    { id: 'haulwell', name: 'Haulwell', cat: 'Work pickup', tier: 1, rar: 0, price: 5000, rep: 1, body: 'pickup', top: 4, acc: 4, hand: 3, brake: 4, grip: 5, off: 7, col: '#d9583b' },
    { id: 'meridian', name: 'Meridian', cat: 'Family sedan', tier: 2, rar: 1, price: 12000, rep: 2, body: 'sedan', top: 5, acc: 5, hand: 5, brake: 5, grip: 5, off: 3, col: '#5f7fa8' },
    { id: 'zest', name: 'Zest', cat: 'Sport hatch', tier: 2, rar: 1, price: 22000, rep: 2, body: 'hothatch', top: 6, acc: 7, hand: 7, brake: 6, grip: 6, off: 3, col: '#f2c230' },
    { id: 'ridgeback', name: 'Ridgeback', cat: 'Small SUV', tier: 2, rar: 1, price: 35000, rep: 3, body: 'suv', top: 5, acc: 5, hand: 4, brake: 5, grip: 6, off: 8, col: '#3f8f6b' },
    { id: 'vela', name: 'Vela', cat: 'Sports coupe', tier: 3, rar: 2, price: 60000, rep: 3, body: 'coupe', top: 7, acc: 7, hand: 8, brake: 7, grip: 7, off: 2, col: '#e8455b' },
    { id: 'brawler', name: 'Brawler', cat: 'Muscle car', tier: 3, rar: 2, price: 90000, rep: 4, body: 'muscle', top: 8, acc: 8, hand: 5, brake: 5, grip: 5, off: 2, col: '#2b2f3a', get: 'Gold on the Town Sprint' },
    { id: 'mudlark', name: 'Mudlark', cat: 'Off-roader', tier: 3, rar: 2, price: 120000, rep: 4, body: 'offroad', top: 6, acc: 6, hand: 5, brake: 6, grip: 8, off: 10, col: '#b97b3c' },
    { id: 'regent', name: 'Regent', cat: 'Executive sedan', tier: 4, rar: 3, price: 250000, rep: 5, body: 'exec', top: 7, acc: 6, hand: 6, brake: 7, grip: 7, off: 3, col: '#1d2b44' },
    { id: 'sovereign', name: 'Sovereign', cat: 'Grand tourer', tier: 4, rar: 3, price: 450000, rep: 6, body: 'gt', top: 8, acc: 7, hand: 7, brake: 8, grip: 7, off: 2, col: '#6a1f2e' },
    { id: 'halcyon', name: 'Halcyon', cat: 'Convertible', tier: 4, rar: 3, price: 700000, rep: 6, body: 'convertible', top: 8, acc: 8, hand: 8, brake: 7, grip: 7, off: 2, col: '#f3efe6', get: 'Gold on the Ridge Circuit' },
    { id: 'vortexa', name: 'Vortexa', cat: 'Supercar', tier: 5, rar: 4, price: 2500000, rep: 7, body: 'super', top: 9, acc: 9, hand: 9, brake: 9, grip: 9, off: 1, col: '#ff7a1a' },
    { id: 'apex', name: 'Apex Nova', cat: 'Hypercar', tier: 6, rar: 5, price: 12000000, rep: 9, body: 'hyper', top: 10, acc: 10, hand: 9, brake: 10, grip: 10, off: 1, col: '#e8eef5' },
    { id: 'aurora', name: 'Aurora Zero', cat: 'Experimental', tier: 7, rar: 6, price: 40000000, rep: 10, body: 'concept', top: 10, acc: 10, hand: 10, brake: 10, grip: 10, off: 2, col: '#9ff3ff', forSale: false, get: 'Own 12 different cars and found a company once' },
    // The Founder's Car: only while the `car` perk is on (core.setPerks); never sold, never counted in the book.
    { id: 'founder', name: 'Founder 01', cat: 'Founder edition', tier: 6, rar: 6, price: 0, rep: 1, body: 'founder', top: 9, acc: 10, hand: 9, brake: 9, grip: 9, off: 4, col: '#d8b04a', forSale: false, perk: true, get: 'Founder perk' }
  ];

  /* Service jobs. work: seconds of work at speed 1 (the player, before tools); pay before multipliers; rep: rep
     points; need: a pad that must be built; lvl: reputation level. A customer asks for one of the jobs open to the
     business, newer (better paid) ones more often. */
  D.JOBS = [
    { id: 'wash', name: 'Car wash', work: 4, pay: 9, rep: 1, lvl: 1 },
    { id: 'tire', name: 'Tire swap', work: 5.5, pay: 16, rep: 1, lvl: 1 },
    { id: 'repair', name: 'General repair', work: 7, pay: 30, rep: 2, lvl: 1, need: 'tools' },
    { id: 'polish', name: 'Polish', work: 6, pay: 34, rep: 2, lvl: 2, need: 'lift' },
    { id: 'body', name: 'Bodywork', work: 9, pay: 80, rep: 3, lvl: 3, need: 'expand' },
    { id: 'paint', name: 'Paint restoration', work: 11, pay: 170, rep: 4, lvl: 4, need: 'expand' },
    { id: 'tune', name: 'Performance tuning', work: 12, pay: 420, rep: 6, lvl: 5, need: 'custom' },
    { id: 'detail', name: 'Premium detailing', work: 12, pay: 900, rep: 8, lvl: 6, need: 'lounge' },
    { id: 'lux', name: 'Luxury customization', work: 15, pay: 2600, rep: 12, lvl: 7, need: 'glass' },
    { id: 'hyper', name: 'Hypercar service', work: 18, pay: 9000, rep: 20, lvl: 9, need: 'coast' }
  ];

  // Reputation levels: points needed for each level (level 1 at 0). Each level also multiplies service pay.
  D.REP_LEVELS = [0, 12, 50, 150, 400, 1000, 3000, 9000, 25000, 70000];
  D.REP_NAMES = ['Backyard', 'Local', 'Trusted', 'Known in town', 'Respected', 'Premium', 'Luxury', 'Elite', 'Legendary', 'Iconic'];

  /* Purchase pads, in the order they appear. stage: which of the six looks it belongs to; need: pads built first;
     lvl: reputation level needed; cost; what it does (effects read by core.js); big: asks to confirm before buying.
     district: where it stands (home = Maple Street, coast = Harbor Row). */
  D.PADS = [
    // Stage 1: the run-down garage
    { id: 'tools', name: 'Tool rack', stage: 1, cost: 25, need: [], desc: 'Work 25% faster. Opens repair jobs.' },
    { id: 'bay2', name: 'Second repair bay', stage: 1, cost: 90, need: ['tools'], desc: 'A second car can be worked on.' },
    { id: 'mech1', name: 'Hire a mechanic', stage: 1, cost: 220, need: ['bay2'], desc: 'Works the first bay without you.' },
    { id: 'lift', name: 'Vehicle lift', stage: 1, cost: 360, need: ['mech1'], desc: 'Everyone works 30% faster. Opens polishing.' },
    { id: 'sign', name: 'Fresh paint and a sign', stage: 1, cost: 500, need: ['lift'], desc: 'The garage looks cared for: 40% more customers.' },
    { id: 'wait', name: 'Waiting area', stage: 1, cost: 800, need: ['sign'], desc: 'Three more customers can wait.' },
    { id: 'parking', name: 'Customer parking', stage: 1, cost: 1300, need: ['wait'], desc: 'Room for more cars: 30% more customers.' },
    // Stage 2: professional repair shop
    { id: 'expand', name: 'Garage expansion', stage: 2, cost: 2500, need: ['parking'], desc: 'Rebuild the garage with a third bay. Opens bodywork and paint.', big: true },
    { id: 'staff', name: 'Staff room', stage: 2, cost: 3500, need: ['expand'], desc: 'Hire more staff in the Business panel.' },
    { id: 'bay4', name: 'Fourth bay', stage: 2, cost: 6000, need: ['staff'], desc: 'One more bay.' },
    { id: 'wash', name: 'Car wash tunnel', stage: 2, cost: 9000, need: ['bay4'], desc: 'Washes cars by itself, all day.' },
    { id: 'resto', name: 'Restoration bay', stage: 2, cost: 12000, need: ['wash'], desc: 'Buy wrecks, restore them, keep or sell them.', big: true },
    // Stage 3: small dealership
    { id: 'show', name: 'Small showroom', stage: 3, cost: 25000, need: ['resto'], desc: 'Two display spots. Buyers start coming.', big: true },
    { id: 'custom', name: 'Customization studio', stage: 3, cost: 40000, need: ['show'], desc: 'Paint, wheels, spoilers and performance parts. Opens tuning jobs.' },
    { id: 'lot', name: 'Outdoor sales lot', stage: 3, cost: 65000, need: ['custom'], desc: 'Four more display spots.' },
    { id: 'bay6', name: 'Bays five and six', stage: 3, cost: 90000, need: ['lot'], desc: 'Two more bays.' },
    { id: 'lounge', name: 'Customer lounge', stage: 3, cost: 140000, need: ['bay6'], desc: 'Premium customers: opens detailing. 20% more buyers.' },
    // Stage 4: luxury dealership
    { id: 'glass', name: 'Glass luxury showroom', stage: 4, cost: 350000, need: ['lounge'], lvl: 5, desc: 'A two-floor glass showroom: four more spots, luxury buyers.', big: true },
    { id: 'gallery', name: 'Collector gallery', stage: 4, cost: 600000, need: ['glass'], desc: 'Show cars from your collection. Visitors pay to see them.' },
    { id: 'fountain', name: 'Fountain plaza', stage: 4, cost: 800000, need: ['gallery'], desc: 'Landscaping and a fountain: 15% more buyers.' },
    { id: 'coast', name: 'Open Harbor Row', stage: 4, cost: 900000, need: ['gallery'], lvl: 6, desc: 'Unlock the coast district: richer customers and a new lot.', big: true },
    // Stage 5: automotive corporation
    { id: 'track', name: 'Ridge Circuit grandstand', stage: 5, cost: 3000000, need: ['coast'], desc: 'Opens the Ridge Circuit race. Race prizes x2.', big: true },
    { id: 'parts', name: 'Parts works', stage: 5, cost: 6000000, need: ['coast'], desc: 'A factory that makes performance kits and sells them.', big: true },
    { id: 'hq', name: 'Corporate headquarters', stage: 5, cost: 15000000, need: ['parts'], desc: 'All staff 25% faster. All sales 10% higher.', big: true },
    // Stage 6: hypercar empire (Harbor Row)
    { id: 'hypershow', name: 'Hypercar pavilion', stage: 6, cost: 50000000, need: ['coast'], lvl: 8, district: 'coast', desc: 'Four display spots for the most expensive cars. Hypercar buyers.', big: true },
    { id: 'tower', name: 'Car elevator tower', stage: 6, cost: 150000000, need: ['hypershow'], district: 'coast', desc: 'Six more gallery spots in a glass tower.', big: true },
    { id: 'estate', name: 'Cliffside estate', stage: 6, cost: 400000000, need: ['tower'], district: 'coast', desc: 'Your own house above the sea.', big: true },
    { id: 'marina', name: 'Private marina', stage: 6, cost: 1000000000, need: ['estate'], district: 'coast', desc: 'A marina and a yacht. Pure showing off.', big: true }
  ];

  /* Staff hired in the Business panel (after the Staff room). Each costs base x growth^(how many you have).
     mechanic: works one bay; sales: closes car sales; restorer: works the restoration bay; factory: works the
     parts line. Max is set by the buildings (see core.js staffCap). */
  D.STAFF = [
    { id: 'mechanic', name: 'Mechanic', base: 120, g: 1.9, speed: 0.55 },
    { id: 'sales', name: 'Salesperson', base: 20000, g: 1.8, speed: 1 },
    { id: 'restorer', name: 'Restorer', base: 15000, g: 2.2, speed: 0.5 },
    { id: 'factory', name: 'Factory worker', base: 1500000, g: 1.7, speed: 1 }
  ];

  /* Upgrades with levels (bought with x1, x10, x25, x100, next milestone or max). Each level multiplies by
     (1 + per); every milestone doubles it. */
  D.UPGRADES = [
    { id: 'gear', name: 'Shop tools', what: 'Work speed', c0: 60, g: 1.2, per: 0.05, need: 'lift', max: 25 },
    { id: 'ads', name: 'Advertising', what: 'Customers', c0: 150, g: 1.22, per: 0.05, need: 'sign', max: 25 },
    { id: 'pricing', name: 'Service pricing', what: 'Service pay', c0: 400, g: 1.22, per: 0.05, need: 'expand', max: 400 },
    { id: 'pitch', name: 'Sales training', what: 'Sales speed', c0: 30000, g: 1.22, per: 0.05, need: 'show', max: 100 },
    { id: 'resgear', name: 'Restoration gear', what: 'Restoration speed', c0: 15000, g: 1.22, per: 0.05, need: 'resto', max: 100 }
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
  D.STOCK_PRICE = 0.86;     // a dealer buys new stock at 86% of list
  D.RESTORE_WORK = function (car) { return 40 + 14 * car.tier * car.tier; };   // seconds at speed 1

  /* Customization. Cosmetic (looks only) vs performance (changes how the car drives). cost is a share of the
     car's list price, at least min dollars. */
  D.PAINTS = ['#e8455b', '#ff7a1a', '#f2c230', '#4fb06a', '#29a3d0', '#3d5ee8', '#8a4fe8', '#f3efe6', '#9aa3ad', '#2b2f3a', '#111318', '#d8b04a'];
  D.CUSTOM = {
    paint: { name: 'Paint colour', kind: 'look', cost: 0.02, min: 40 },
    finish: { name: 'Finish', kind: 'look', cost: 0.03, min: 60, opts: ['Gloss', 'Metallic', 'Matte', 'Pearl'] },
    wheels: { name: 'Wheels', kind: 'look', cost: 0.03, min: 60, opts: ['Steel', 'Five spoke', 'Mesh', 'Turbine', 'Deep dish', 'Aero disc'] },
    tint: { name: 'Window tint', kind: 'look', cost: 0.01, min: 30, opts: ['None', 'Light', 'Dark'] },
    stripe: { name: 'Stripes', kind: 'look', cost: 0.015, min: 40, opts: ['None', 'Racing', 'Side'] },
    spoiler: { name: 'Spoiler', kind: 'look', cost: 0.025, min: 60, opts: ['None', 'Lip', 'Wing'] },
    engine: { name: 'Engine', kind: 'perf', cost: 0.12, min: 300, max: 3, desc: '+8% top speed, +12% acceleration per level' },
    brakes: { name: 'Brakes', kind: 'perf', cost: 0.06, min: 150, max: 3, desc: '+15% braking per level' },
    tires: { name: 'Tires', kind: 'perf', cost: 0.08, min: 200, max: 3, desc: '+8% grip and handling per level' }
  };

  /* Races: real checkpoint courses in world.js (RACES there has the points). medals in seconds, prize in dollars
     (scaled by reputation level), rep points, gift: the car a gold medal wins (once). */
  D.RACES = [
    { id: 'sprint', name: 'Town Sprint', laps: 1, gold: 36, silver: 44, bronze: 55, prize: 400, rep: 15, gift: 'brawler' },
    { id: 'ridge', name: 'Ridge Circuit', laps: 2, gold: 54, silver: 62, bronze: 75, prize: 60000, rep: 120, gift: 'halcyon', need: 'track' }
  ];

  // Contracts: three are offered at a time, picked from these by progress. goal is counted from when accepted.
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
    { id: 'garage', name: 'Better starting garage', desc: 'Start with the tool rack and second bay already built', base: 6, max: 1 }
  ];

  // Objectives, one at a time. Checked by core.js (see OBJ_CHECK there); cash is the reward.
  D.OBJECTIVES = [
    { id: 'serve1', text: 'Fix your first customer\'s car', cash: 5 },
    { id: 'tools', text: 'Buy the tool rack (step on its pad)', cash: 10 },
    { id: 'serve5', text: 'Service 5 cars', cash: 25 },
    { id: 'bay2', text: 'Build a second repair bay', cash: 20 },
    { id: 'mech1', text: 'Hire your first mechanic', cash: 40 },
    { id: 'drive', text: 'Drive your old Kettle (press E next to it)', cash: 50 },
    { id: 'collect', text: 'Collect the money in the cash register', cash: 30 },
    { id: 'sprint', text: 'Finish the Town Sprint (drive to the start arch)', cash: 120 },
    { id: 'sign', text: 'Give the garage fresh paint and a sign', cash: 100 },
    { id: 'expand', text: 'Build the garage expansion', cash: 400 },
    { id: 'staff', text: 'Hire a second mechanic', cash: 500 },
    { id: 'contract', text: 'Complete a contract', cash: 600 },
    { id: 'resto', text: 'Build the restoration bay', cash: 1500 },
    { id: 'restore1', text: 'Restore your first car', cash: 2500 },
    { id: 'show', text: 'Build the small showroom', cash: 4000 },
    { id: 'sell1', text: 'Sell a car from the showroom', cash: 5000 },
    { id: 'custom', text: 'Customize a car', cash: 6000 },
    { id: 'rep5', text: 'Reach reputation level 5', cash: 12000 },
    { id: 'glass', text: 'Build the glass luxury showroom', cash: 40000 },
    { id: 'coast', text: 'Open Harbor Row', cash: 100000 },
    { id: 'ridge', text: 'Finish the Ridge Circuit', cash: 150000 },
    { id: 'hypershow', text: 'Build the hypercar pavilion', cash: 1000000 },
    { id: 'prestige', text: 'Found a new company (Founder Points)', cash: 0 },
    { id: 'aurora', text: 'Win the Aurora Zero: own 12 different cars', cash: 0 }
  ];

  D.ACHIEVEMENTS = [
    { id: 'first', name: 'First dollar', text: 'Get paid for a job' },
    { id: 'hire', name: 'Boss', text: 'Hire your first employee' },
    { id: 'k1', name: 'Four figures', text: 'Earn $1,000 in total' },
    { id: 'auto', name: 'Runs itself', text: 'Have a mechanic in every bay' },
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
    { id: 'prestige', name: 'Founder', text: 'Found a new company' },
    { id: 'mythic', name: 'From the future', text: 'Own the Aurora Zero' }
  ];

  D.DISTRICTS = [
    { id: 'home', name: 'Maple Street' },
    { id: 'coast', name: 'Harbor Row' }
  ];

  if (typeof module !== 'undefined' && module.exports) module.exports = D;
  else (root.GH = root.GH || {}).DATA = D;
})(typeof window !== 'undefined' ? window : globalThis);
