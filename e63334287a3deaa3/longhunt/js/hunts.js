/*
 * Long Hunt: what there is to hunt and where. Plain data, read by wild.js (how each animal behaves) and game.js (hunts,
 * shop, field guide). Every id matches a model in animals.js.
 *
 * SPECIES: walk, run (m/s), pts (points for one taken), big (needs a heart, lung or head shot; anywhere else and it
 * bolts, wounded, until a second hit), wary (0 calm .. 1 nervous: how easily a shot scares it), herd (usual group),
 * temper: 'flee' (default) or 'charge' (comes for the hide when hit or shot at), say: one true line for the field guide.
 * HUNTS: place, time, seed (the land), wind [across, along] in m/s (+ blows to the right), limit (seconds), rounds (total
 * bullets, if limited), calm (how much a shot scares things here, 1 if not set), goal, look (what else lives there) and stars 2 and 3 (star 1 is finishing). See GOALS in game.js.
 */
(function () {
'use strict';
const LH = window.LH = window.LH || {};
LH.SPECIES = {
  stag: { name: 'Red stag', many: 'Red stags', walk: 1.3, run: 12, pts: 120, big: 1, wary: .6, say: 'Grows a new set of antlers every year and drops the old ones in spring.' },
  royal: { name: 'Royal stag', many: 'Royal stags', walk: 1.2, run: 12, pts: 260, big: 1, wary: .8, say: 'A stag with twelve or more points on its antlers. Most never get there.' },
  brocket: { name: 'Young stag', many: 'Young stags', walk: 1.4, run: 12.5, pts: 90, big: 1, wary: .5, say: 'In its second or third year, with short, simple antlers.' },
  hind: { name: 'Hind', many: 'Hinds', walk: 1.3, run: 12, pts: 80, big: 1, wary: .65, say: 'A female red deer. An older hind usually leads the herd.' },
  pale: { name: 'Pale stag', many: 'Pale stags', walk: 1.2, run: 12, pts: 400, big: 1, wary: .7, say: 'Born almost white. Pale deer turn up in many old stories as a sign of luck.' },
  caribou: { name: 'Caribou bull', many: 'Caribou bulls', walk: 1.4, run: 13, pts: 170, big: 1, wary: .5, say: 'Walks thousands of kilometres a year, farther than almost any other land animal.' },
  doe: { name: 'Caribou cow', many: 'Caribou cows', walk: 1.4, run: 13, pts: 100, big: 1, wary: .55, say: 'The only female deer that grows antlers, and keeps them through the winter.' },
  moose: { name: 'Moose', many: 'Moose', walk: 1.3, run: 10, pts: 320, big: 1, wary: .4, say: 'The largest deer alive. It can close its nostrils and feed on plants under water.' },
  gazelle: { name: 'Springer antelope', many: 'Springer antelope', walk: 1.4, run: 15, pts: 110, wary: .85, say: 'Bounces stiff-legged when it spots danger, to show it is too fit to chase.' },
  gnu: { name: 'Wildebeest', many: 'Wildebeest', walk: 1.4, run: 12.5, pts: 110, big: 1, wary: .5, say: 'A calf can stand and run within minutes of being born.' },
  buffalo: { name: 'Buffalo', many: 'Buffalo', walk: 1.1, run: 10.5, pts: 300, big: 1, wary: .3, temper: 'charge', say: 'The horns of an old bull meet in a solid shield across its forehead.' },
  boar: { name: 'Wild boar', many: 'Wild boar', walk: 1.2, run: 10.5, pts: 100, big: 1, wary: .55, say: 'Digs up the ground for roots and can wreck a field in one night.' },
  warthog: { name: 'Warthog', many: 'Warthogs', walk: 1.3, run: 11.5, pts: 110, wary: .7, say: 'Runs with its tail straight up, and backs into its burrow so its tusks face out.' },
  bear: { name: 'Brown bear', many: 'Brown bears', walk: 1.2, run: 11, pts: 380, big: 1, wary: .25, temper: 'charge', say: 'Can smell food from kilometres away and outrun any person.' },
  fox: { name: 'Red fox', many: 'Red foxes', walk: 1.6, run: 11.5, pts: 130, wary: .8, say: 'Hears a mouse moving under deep snow, then dives on it nose first.' },
  wolf: { name: 'Grey wolf', many: 'Grey wolves', walk: 1.7, run: 13, pts: 160, wary: .5, say: 'A pack is usually one family: two parents and their young.' },
  hyena: { name: 'Spotted hyena', many: 'Spotted hyenas', walk: 1.5, run: 12.5, pts: 150, wary: .45, say: 'Catches most of its own food. Females are bigger and run the clan.' },
  leopard: { name: 'Snow leopard', many: 'Snow leopards', walk: 1.2, run: 13, pts: 0, wary: .7, safe: 1, say: 'Uses its long tail for balance, and as a scarf when it sleeps. Protected.' },
  hare: { name: 'Brown hare', many: 'Brown hares', walk: 1.2, run: 14, pts: 150, wary: .8, say: 'Sleeps in the open in a shallow dip and trusts its speed.' },
  snowhare: { name: 'Snow hare', many: 'Snow hares', walk: 1.2, run: 14, pts: 170, wary: .75, say: 'Brown in summer, white in winter, with feet like snowshoes.' },
  ram: { name: 'Bighorn ram', many: 'Bighorn rams', walk: 1.1, run: 11, pts: 180, big: 1, wary: .6, say: 'Its horns can weigh as much as all the bones in its body.' },
  ibex: { name: 'Ibex', many: 'Ibex', walk: 1.1, run: 10.5, pts: 150, big: 1, wary: .7, say: 'Climbs near-vertical rock on hooves with a hard rim and a soft, gripping middle.' },
  zebra: { name: 'Zebra', many: 'Zebras', walk: 1.4, run: 13, pts: 0, wary: .6, safe: 1, say: 'No two have the same stripes, and the pattern confuses biting flies. Protected.' },
  giraffe: { name: 'Giraffe', many: 'Giraffes', walk: 1.5, run: 11, pts: 0, wary: .3, safe: 1, say: 'Has seven neck bones, the same number as you. Protected.' },
  elephant: { name: 'Elephant', many: 'Elephants', walk: 1.2, run: 7, pts: 0, wary: .15, safe: 1, say: 'Hears low rumbles through its feet from kilometres away. Protected.' },
  gator: { name: 'Alligator', many: 'Alligators', walk: .5, run: 3.6, pts: 260, big: 1, wary: .4, say: 'Has looked much the same for millions of years. Goes through thousands of teeth.' },
  sheep: { name: 'Sheep', many: 'Sheep', walk: 1, run: 6.5, pts: 0, wary: .3, safe: 1, say: 'Remembers faces, of other sheep and of people. Yours to look after.' },
  goose: { name: 'Goose', many: 'Geese', bird: 1, fly: 13.5, pts: 140, say: 'Flies in a V so each bird gets a lift from the one in front.' },
  duck: { name: 'Duck', many: 'Ducks', bird: 1, fly: 15, pts: 160, say: 'Can sleep with one half of its brain while the other keeps watch.' },
  swan: { name: 'Swan', many: 'Swans', bird: 1, fly: 12, pts: 0, safe: 1, say: 'One of the heaviest birds that can still fly. Protected.' }
};

// r: how far out, a: how far round (radians, - left), do: 'graze' | 'lie' | 'walk' | 'drink'
const G = (k, n, r, a, o) => Object.assign({ k, n, r, a }, o);
LH.HUNTS = [
  { id: 'a1', place: 'alder', name: 'First light', time: 'dawn', seed: 1, wind: [0, 0], limit: 240, calm: .4, pay: 120, text: 'The farm needs meat for the winter. The deer are out feeding, close to the hide. Take your time.', goal: { type: 'take', k: ['stag', 'brocket', 'hind'], n: 3, label: 'deer' }, look: [G('hind', 4, [80, 130], [-.35, .1], { mix: ['brocket'] }), G('stag', 2, [95, 150], [.1, .45]), G('hind', 3, [120, 190], [-.6, -.2], { mix: ['stag'] }), G('hare', 2, [70, 120], [-.5, .5])], s2: { miss: 2 }, s3: { clean: 3 } },
  { id: 'a2', place: 'alder', name: 'Boar in the fields', time: 'day', seed: 5, wind: [1, 0], limit: 180, calm: .7, pay: 140, text: 'Wild boar tear up the fields every night. They sleep in the open at noon, so this is the time.', goal: { type: 'take', k: ['boar'], n: 4 }, look: [G('boar', 4, [90, 160], [-.5, .0], { do: 'lie' }), G('boar', 3, [110, 190], [.1, .55]), G('hind', 3, [150, 230], [-.2, .4]), G('fox', 1, [100, 180], [-.6, .6])], s2: { miss: 0 }, s3: { time: 90 } },
  { id: 'a3', place: 'alder', name: 'The pale stag', time: 'dawn', seed: 12, mist: 1.5, wind: [2, 0], limit: 240, pay: 220, text: 'One stag in this valley is almost white. Find it among the others. Take only the pale one: every other deer is protected today.', goal: { type: 'only', k: 'pale' }, look: [G('pale', 1, [150, 230], [-.5, .5], { mix: ['hind'], n2: 4 }), G('stag', 3, [120, 200], [-.6, .0]), G('hind', 4, [110, 180], [.1, .6], { mix: ['brocket'] })], s2: { rounds: 1 }, s3: { far: 180 } },
  { id: 'a4', place: 'alder', name: 'Wolves at the fold', time: 'dusk', seed: 9, wind: [0, 0], limit: 200, pay: 260, text: 'The sheep are out late and a pack has caught the scent. Stop every wolf before it reaches them.', goal: { type: 'guard', k: ['wolf'], flock: 'sheep', n: 7, lose: 3, at: [105, 135], every: 15 }, look: [], s2: { lost: 0 }, s3: { miss: 2 } },
  { id: 'a5', place: 'alder', name: 'The old bear', time: 'grey', seed: 21, weather: 'rain', wind: [-3, 0], limit: 240, pay: 340, text: 'A bear has been breaking into barns. Hit the heart, lungs or head. Hit anywhere else and it will come for you.', goal: { type: 'take', k: ['bear'], n: 1 }, look: [G('bear', 1, [190, 280], [-.45, .45], { do: 'walk' }), G('stag', 3, [140, 230], [-.6, .6]), G('fox', 1, [90, 160], [-.5, .5])], s2: { rounds: 1 }, s3: { far: 230 } },

  { id: 'p1', place: 'plains', name: 'The waterhole', time: 'gold', seed: 2, wind: [1, 0], limit: 210, pay: 220, text: 'Everything comes to drink before dark. Take antelope only: zebras, giraffes and elephants are protected, and hitting one ends the hunt.', goal: { type: 'take', k: ['gazelle'], n: 4 }, look: [G('gazelle', 6, [110, 180], [-.45, .15]), G('gazelle', 4, [150, 230], [.1, .55]), G('zebra', 4, [120, 200], [-.1, .4]), G('giraffe', 2, [190, 280], [-.6, .6]), G('elephant', 2, [220, 320], [-.6, .0], { do: 'walk' })], s2: { miss: 1 }, s3: { clean: 4 } },
  { id: 'p2', place: 'plains', name: 'The crossing', time: 'day', seed: 8, wind: [0, 0], limit: 150, pay: 260, text: 'Hundreds of wildebeest are on the move and they will not stop for you. Aim ahead of them.', goal: { type: 'stream', k: ['gnu'], n: 5, mix: ['gnu', 'gnu', 'gnu', 'zebra'], every: 7, size: 4, r: [100, 170], v: 7.5 }, look: [G('giraffe', 2, [220, 320], [-.6, .6])], s2: { time: 75 }, s3: { miss: 3 } },
  { id: 'p3', place: 'plains', name: 'Hyenas at the camp', time: 'dusk', seed: 14, wind: [2, 0], limit: 210, pay: 300, text: 'The camp behind you smells of cooking and the clan is hungry. Do not let more than two past the hide.', goal: { type: 'rush', k: ['hyena'], n: 10, lose: 3, every: 13, size: 2 }, look: [G('elephant', 2, [200, 300], [-.6, .6])], s2: { lost: 0 }, s3: { miss: 3 } },
  { id: 'p4', place: 'plains', name: 'Black thunder', time: 'gold', seed: 27, wind: [-3, 0], limit: 240, pay: 420, text: 'Two old bulls have been chasing people off the road. They do not run from a shot. They run toward it.', goal: { type: 'take', k: ['buffalo'], n: 2 }, look: [G('buffalo', 2, [170, 240], [-.4, .4]), G('zebra', 4, [150, 230], [-.6, .6]), G('gnu', 4, [180, 280], [-.6, .6])], s2: { rounds: 2 }, s3: { far: 200 } },
  { id: 'p5', place: 'plains', name: 'Long shadows', time: 'gold', seed: 33, flip: 1, wind: [5, 0], limit: 210, pay: 420, text: 'The wind is up and the herds are keeping their distance. Watch the wind arrow and aim into it.', goal: { type: 'list', of: [['warthog', 2], ['gazelle', 2], ['gnu', 2]] }, look: [G('warthog', 3, [170, 260], [-.5, .3]), G('gazelle', 5, [200, 300], [-.3, .5]), G('gnu', 5, [220, 330], [-.6, .6]), G('zebra', 3, [180, 300], [-.6, .6])], s2: { miss: 2 }, s3: { far: 280 } },

  { id: 'f1', place: 'frost', name: 'Thin air', time: 'day', seed: 3, wind: [2, 0], limit: 210, pay: 320, text: 'Ibex stand on ledges nothing else can reach. They are above you, so look high.', goal: { type: 'take', k: ['ibex'], n: 3 }, look: [G('ibex', 4, [150, 250], [-.6, .1]), G('ibex', 3, [180, 300], [.0, .6]), G('snowhare', 2, [80, 160], [-.5, .5]), G('leopard', 1, [220, 340], [-.6, .6], { do: 'walk' })], s2: { miss: 1 }, s3: { far: 240 } },
  { id: 'f2', place: 'frost', name: 'White on white', time: 'grey', seed: 6, weather: 'flurry', wind: [1, 0], limit: 200, pay: 340, text: 'Snow hares are small, still and the colour of the ground. Look for the black tips of their ears.', goal: { type: 'take', k: ['snowhare'], n: 5 }, look: [G('snowhare', 3, [70, 130], [-.6, .0]), G('snowhare', 3, [80, 150], [.0, .6]), G('snowhare', 2, [100, 180], [-.4, .4]), G('doe', 3, [180, 280], [-.6, .6])], s2: { time: 110 }, s3: { miss: 1 } },
  { id: 'f3', place: 'frost', name: 'The old ram', time: 'dawn', seed: 17, wind: [-3, 0], limit: 240, pay: 420, text: 'Six rams, one of them much bigger than the rest. Take the biggest and leave the others: they are protected today.', goal: { type: 'only', k: 'ram', best: 1 }, look: [G('ram', 6, [150, 260], [-.5, .5], { best: 1, wide: 3 }), G('ibex', 3, [200, 320], [-.6, .6])], s2: { rounds: 1 }, s3: { time: 60 } },
  { id: 'f4', place: 'frost', name: 'The long winter', time: 'grey', seed: 11, weather: 'snow', wind: [3, 0], limit: 220, pay: 460, text: 'Caribou cows are resting in the storm. The pack will come in from every side.', goal: { type: 'guard', k: ['wolf'], flock: 'doe', n: 10, lose: 3, at: [120, 160], every: 12 }, look: [], s2: { lost: 0 }, s3: { miss: 3 } },
  { id: 'f5', place: 'frost', name: 'One bullet', time: 'day', seed: 24, wind: [4, 0], limit: 240, rounds: 1, pay: 600, text: 'One caribou bull, far out across the snow, and one bullet. Read the range, read the wind, hold your breath.', goal: { type: 'take', k: ['caribou'], n: 1 }, look: [G('caribou', 1, [300, 400], [-.45, .45], { mix: ['doe'], n2: 4 }), G('leopard', 1, [160, 260], [-.6, .6], { do: 'walk' })], s2: { spot: 'vital' }, s3: { time: 45 } },

  { id: 'm1', place: 'marsh', name: 'Duck weather', time: 'dawn', seed: 4, wind: [1, 0], limit: 180, pay: 420, text: 'Ducks are coming in low over the water. Aim well ahead. The big white birds are swans: leave them be.', goal: { type: 'birds', k: ['duck'], n: 7, mix: ['duck', 'duck', 'swan', 'duck'], every: 7 }, look: [G('moose', 1, [180, 280], [-.6, .6], { do: 'drink' })], s2: { time: 100 }, s3: { miss: 6 } },
  { id: 'm2', place: 'marsh', name: 'Heat', time: 'night', seed: 10, wind: [0, 0], thermal: 1, limit: 200, pay: 460, text: 'No moon, no lamp. Your scope sees heat tonight, so anything warm glows. Take the boar, not the deer.', goal: { type: 'take', k: ['boar'], n: 6 }, look: [G('boar', 4, [90, 170], [-.6, .0]), G('boar', 4, [110, 200], [.0, .6]), G('hind', 4, [130, 220], [-.4, .4], { safe: 1 })], s2: { miss: 2 }, s3: { time: 100 } },
  { id: 'm3', place: 'marsh', name: 'Still water', time: 'dusk', seed: 16, wind: [2, 0], limit: 220, pay: 520, text: 'Alligators have moved in by the village dock. They lie along the banks and look like logs.', goal: { type: 'take', k: ['gator'], n: 3 }, look: [G('gator', 2, [100, 190], [-.6, .0], { do: 'lie', shore: 1 }), G('gator', 2, [110, 210], [.0, .6], { do: 'lie', shore: 1 }), G('gator', 1, [160, 260], [-.4, .4], { shore: 1 }), G('hind', 3, [140, 240], [-.6, .6])], s2: { clean: 3 }, s3: { rounds: 3 } },
  { id: 'm4', place: 'marsh', name: 'Goose storm', time: 'grey', seed: 19, wind: [-6, 0], limit: 170, pay: 560, text: 'A front is pushing the geese south, wave after wave. Strong wind, so lead them and aim into it.', goal: { type: 'birds', k: ['goose'], n: 12, mix: ['goose'], every: 6, size: 6 }, look: [], s2: { streak: 3 }, s3: { time: 100 } },
  { id: 'm5', place: 'marsh', name: 'King of the marsh', time: 'dusk', seed: 30, flip: 1, wind: [-5, 0], limit: 240, rounds: 3, pay: 800, text: 'The biggest moose anyone here has seen, on the far bank, with a storm wind across the water. Three bullets.', goal: { type: 'only', k: 'moose', best: 1 }, look: [G('moose', 3, [260, 380], [-.5, .5], { best: 1, wide: 4 }), G('hind', 3, [180, 280], [-.6, .6])], s2: { rounds: 1 }, s3: { far: 320 } }
];
// Open Season: three minutes, everything that isn't protected scores
LH.OPEN = {
  alder: { time: 'day', seed: 40, wind: [2, 0], look: [['stag', 2, 'hind'], ['hind', 4, 'brocket'], ['boar', 4], ['fox', 1], ['hare', 2], ['royal', 1, 'hind'], ['wolf', 3], ['bear', 1]] },
  plains: { time: 'gold', seed: 41, wind: [-2, 0], look: [['gazelle', 5], ['gnu', 5], ['warthog', 3], ['zebra', 4], ['hyena', 3], ['buffalo', 1], ['giraffe', 2], ['elephant', 2]] },
  frost: { time: 'day', seed: 42, wind: [3, 0], look: [['ibex', 4], ['ram', 3], ['caribou', 1, 'doe'], ['doe', 4], ['wolf', 3], ['snowhare', 3], ['leopard', 1]] },
  marsh: { time: 'dusk', seed: 43, wind: [-3, 0], birds: ['duck', 'goose', 'swan'], look: [['boar', 4], ['gator', 2], ['moose', 1], ['hind', 3], ['duck', 5], ['goose', 6]] }
};
LH.ORDER = ['alder', 'plains', 'frost', 'marsh'];
LH.NEED = { alder: 0, plains: 6, frost: 15, marsh: 26 }; // stars to open each place
LH.PARTS = [
  { id: 'barrel', name: 'Barrel', what: 'A faster bullet, so it drops less and gets there sooner.', lv: ['460 m/s', '500 m/s', '545 m/s', '600 m/s'] },
  { id: 'scope', name: 'Scope', what: 'More zoom. The last one adds a dot that shows where the bullet will land.', lv: ['12x zoom', '15x zoom', '18x zoom', '22x zoom and aiming dot'] },
  { id: 'stock', name: 'Stock', what: 'Less sway, and you can hold your breath for longer.', lv: ['4 s breath', '5 s breath', '6 s breath', '8 s breath'] },
  { id: 'action', name: 'Action', what: 'Works the bolt and reloads faster.', lv: ['1.3 s a shot', '1.1 s a shot', '0.9 s a shot', '0.7 s a shot'] },
  { id: 'mag', name: 'Magazine', what: 'More bullets before you reload.', lv: ['4 bullets', '5 bullets', '7 bullets', '10 bullets'] },
  { id: 'muffler', name: 'Muffler', what: 'A quieter shot, so fewer animals run.', lv: ['Loud', 'Quieter', 'Quiet', 'Very quiet'] }
];
LH.COST = [250, 600, 1200];
LH.KIT = { v: [460, 500, 545, 600], zoom: [12, 15, 18, 22], breath: [4, 5, 6, 8], sway: [1, .8, .62, .45], cycle: [1.3, 1.1, .9, .7], load: [2.6, 2.2, 1.8, 1.4], mag: [4, 5, 7, 10], hear: [1, .7, .45, .25] };
})();
