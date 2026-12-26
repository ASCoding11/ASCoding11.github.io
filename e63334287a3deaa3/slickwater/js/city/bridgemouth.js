/*
 * Where the bridges' roadways meet the streets. The City's map has only sidewalk and lawn there, so the roadways ended on a pavement, and on the
 * Brooklyn Bridge you drove between the trees to get up. Level pieces of street (cuts.js) close the gap: at the Brooklyn Bridge the way down into
 * Centre Street on the north side, the way up from Park Row on the south side, and between them the walk to the promenade; at the Williamsburg
 * Bridge both roadways out of Delancey Street. Trees and lamps that stood there are left out (F.no asks here, props.js looks at B.clear).
 */
(function () {
  'use strict';
  // [id, [kind (cuts.js), its four corners going round from the north-west], ...]: each runs a few meters in under the deck, which only rises there
  var ALL = [
    ['brooklynMouth', ['r', [1019.5, 5206], [1069.3, 5210.7], [1067.2, 5221.1], [1018, 5216.6]], ['r', [1030, 5238.6], [1066.4, 5225.8], [1063.8, 5236.2], [1054, 5240.6]], ['w', [1018, 5216.6], [1067.2, 5221.1], [1066.4, 5225.8], [1017, 5220.4]]],
    ['williamsburgMouth', ['r', [2143, 3886], [2172.6, 3888.9], [2174.1, 3901.9], [2143, 3905.2]], ['r', [2148.5, 3915.6], [2175.6, 3910.5], [2177.1, 3923.5], [2148.5, 3927]]]
  ];
  function on(P, x, z) { for (var i = 0; i < 4; i++) { var a = P[i], b = P[(i + 1) % 4]; if (((b[0] - a[0]) * (z - a[1]) - (b[1] - a[1]) * (x - a[0])) / Math.hypot(b[0] - a[0], b[1] - a[1]) < -0.9) return false; } return true; }   // (0.9 m round it as well)
  var no = RP.Flora.no; RP.Flora.no = function (x, z) { return ALL.some(function (o) { return o.some(function (q, i) { return i > 0 && on(q.slice(1), x, z); }); }) || no(x, z); };
  [[1024, 5211.5, 4.6], [1032, 5212, 5], [1041, 5213, 5], [1050, 5214, 5], [1058, 5214.6, 4.6], [1056, 5229.5, 4.6], [1052, 5235, 5.5], [1044, 5236.4, 3.6], [1037, 5238, 2.4], [2161, 3895.6, 9], [2164, 3919, 6.5]].forEach(function (c) { RP.Props.clear.push(c); });
  ALL.forEach(function (o) { RP.Cuts.add({ id: o[0], lid: [], Q: o.slice(1).map(function (q) { return [q[0]].concat(q.slice(1).map(function (p) { return [p[0], p[1], q[0] === 'w' ? 0.15 : 0]; })); }) }); });
})();
