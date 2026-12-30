/*
 * The East Side's hospitals and the cinema on Kips Bay Plaza as you know them from the sidewalk: names on the wall, canopies, the emergency entrance with an ambulance before it, flags.
 * The houses themselves are in eastsidetowers.js and chelsea-east.js. The city's and the federal hospital keep their names, the private one has a name of ours. Exactly where each door is, is judged (credits/eastside.md).
 */
(function () {
  'use strict';
  var L = RP.Landmarks, E = L.E, V = RP.Villages, P0 = { plain: true }, PU = { plain: true, under: true };
  function add(id, side, x, z, fn, shell) { L.add(id, { x: x, z: z, near: 95, high: 8, local: true, shell: function (k) { E.front(k, side, x, z); shell(k); }, detail: function (k) { E.front(k, side, x, z); fn(k); } }); }
  // a flat roof on two posts out over the walk: middle, width, depth, height
  function roof(k, x, w, d, y, s) { k.box(x, d / 2, w, d, y, y + 0.55, s, PU); [-1, 1].forEach(function (q) { k.box(x + q * (w / 2 - 0.5), d - 0.6, 0.3, 0.3, 0.14, y, 'esBronze', P0); }); }
  function doors(k, x, w) { E.pane(k, x - w / 2, x + w / 2, 0.16, 2.9, 0.12, 'glassDoor', P0); for (var i = 0; i <= 4; i++) V.slab(k, x - w / 2 + i * w / 4 - 0.05, x - w / 2 + i * w / 4 + 0.05, 0.16, 2.9, 0.18, 'chrome', { noEnds: true, top: false }); V.slab(k, x - w / 2 - 0.1, x + w / 2 + 0.1, 2.9, 3.1, 0.25, 'chrome', { under: true }); }
  // an ambulance standing along the wall: x its middle, z how far out; white with a red band, the box behind the cab
  function ambulance(k, x, z) {
    k.box(x + 0.7, z, 4.2, 2.2, 0.5, 2.85, 'vWhite', PU); k.box(x - 2.2, z, 1.7, 2, 0.5, 1.95, 'vWhite', PU); k.box(x - 3.4, z, 0.9, 1.9, 0.5, 1.2, 'vWhite', PU); [-1, 1].forEach(function (q) { k.box(x + 0.7, z + q * 1.105, 4.2, 0.02, 1.25, 1.55, 'esRed', P0); k.box(x - 2.2, z + q * 1.005, 1.2, 0.02, 1.25, 1.8, 'esPane', P0); [x - 2.8, x + 1.6].forEach(function (u) { k.box(u, z + q * 0.98, 0.76, 0.26, 0.14, 0.86, 'esDark', P0); }); });
    k.box(x - 3.06, z, 0.03, 1.7, 1.25, 1.85, 'esPane', P0); k.box(x - 1.1, z, 0.3, 1.7, 2.85, 3.05, 'signR', P0); V.text(k, 'AMBULANCE', x + 0.7, 1.95, 0.4, z + 1.13, 'esRed', { w: 1 });
  }
  function emergency(k, x) { k.box(x, 2.4, 9, 4.8, 3.9, 5, 'esRed', PU); V.text(k, 'EMERGENCY', x, 4.15, 0.62, 4.84, 'glowwhite', { w: 1.2 }); [-4.1, 4.1].forEach(function (q) { k.box(x + q, 4.3, 0.35, 0.35, 0.14, 3.9, 'vWhite', P0); }); }
  L.style('esRed', { kind: 0, tex: 'stucco', wall: '#9c2a22', rough: 0.6 });
  // the veterans' hospital, First Avenue at 23rd to 25th
  add('esDoorVA', 'w', 1666.35, 1672, function (k) { doors(k, 0, 6); V.slab(k, -12.5, 12.5, 4.9, 6.3, 0.22, 'esStone', { under: true }); V.text(k, 'VETERANS AFFAIRS MEDICAL CENTER', 0, 5.25, 0.7, 0.25, 'vBlack', { w: 1.1 }); E.flag(k, -8, 9, 0.2, 4.4, 'us'); }, function (k) { roof(k, 0, 11, 4.6, 3.9, 'esStone'); });
  // the private one, 30th to 34th
  add('esDoorOldYork', 'w', 1669.85, 1084, function (k) { doors(k, 0, 7); V.slab(k, -8.2, 8.2, 4.8, 6.7, 0.22, 'clothB', { under: true }); V.text(k, 'OLD YORK HEALTH', 0, 5.25, 0.95, 0.25, 'glowwhite', { w: 1.2 }); doors(k, -29, 4); ambulance(k, -28, 6.3); }, function (k) { roof(k, 0, 13, 4.4, 3.9, 'chrome'); emergency(k, -29); k.at(); k.solid(1663.55, 1055.7, 1.2, 3.8, 0, 2.9); });
  // the city's: the emergency door in the low front south of the glass hall
  add('esDoorBellevue', 'w', 1668.5, 1350, function (k) { doors(k, 0, 4); ambulance(k, 0.6, 6.3); }, function (k) { emergency(k, 0); k.at(); k.solid(1662.2, 1350.3, 1.2, 3.8, 0, 2.9); });
  // fifteen screens under the shops of Kips Bay Plaza
  add('esDoorCinema', 'w', 1449, 1068, function (k) { doors(k, 0, 8); V.text(k, 'REEL ESTATE', 0, 5.55, 1.15, 3.16, 'signR', { w: 1.3 }); V.text(k, '15 SCREENS NO DOORMAN', 0, 4.5, 0.42, 3.16, 'vBlack', { w: 1 }); for (var x = -6.6; x < 7; x += 0.6) k.box(x, 3.1, 0.13, 0.13, 7.02, 7.15, 'glowwhite', P0); [-6.6, 6.6].forEach(function (x) { k.box(x, 0.1, 1.1, 0.12, 0.9, 2.6, 'esPane', P0); }); }, function (k) { k.box(0, 1.55, 14.4, 3.1, 4.2, 5.2, 'glowwhite', PU); k.box(0, 1.55, 14.4, 3.1, 5.2, 7, 'esDark', PU); });
})();
