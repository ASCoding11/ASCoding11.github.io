/* Crosswind layout: the fixed facts every other file builds on. The three aircraft (CW.SPEC: shape and book numbers), the
   four fields (CW.FIELDS), the shape of the land (CW.LAND), the rough height everywhere (CW.roughHeight, which terrain.js
   puts detail on), where a flight starts (CW.place) and what the ground tells a pilot (CW.nav: runway, ILS, PAPI).
   Plain numbers, no three.js, so Node tests read it too. Metres; x east, z SOUTH (north is -z); headings true, clockwise from north.
   Changing a number here moves flights, lessons and terrain together: run tests/layout.test.mjs afterwards. */
(function () {
  'use strict';
  const CW = (typeof window !== 'undefined' ? window : globalThis).CW, { KT, FT, NM, FPM, DEG, clamp, smooth } = CW, K = v => v * KT;

  // ---------------------------------------------------------------- the aircraft. The origin of each is its centre of mass; axes as in level flight
  // gear: where each tyre meets the ground with the leg at rest under its usual load (steer: turns with the rudder). eye: the pilot's. v: knots in the book, m/s here
  CW.SPEC = {
    primer: { id: 'primer', name: 'Aldermoor Primer 180', short: 'Primer', kind: 'Trainer', reg: 'MC-PRM', mass: 1157, empty: 754, power: 134000, engines: 1, jet: false, retract: false, tail: false,
      len: 8.28, span: 11.0, height: 2.72, noseZ: -2.2, tailZ: 6.08, area: 16.2, chord: 1.47, wingY: 0.85, wingZ: 0.05,
      gear: [{ id: 'nose', x: 0, y: -1.3, z: -1.3, r: 0.19, steer: 1 }, { id: 'left', x: -1.27, y: -1.3, z: 0.35, r: 0.22, main: 1 }, { id: 'right', x: 1.27, y: -1.3, z: 0.35, r: 0.22, main: 1 }],
      eye: { x: -0.27, y: 0.45, z: -0.1 }, propR: 0.965, engineAt: [{ x: 0, y: 0, z: -1.6 }],
      flaps: [0, 10, 20, 30], flapNames: ['UP', '10', '20', '30'], toFlap: 0, ldFlap: 3, rpmIdle: 700, rpmMax: 2700,
      v: { s0: K(40), s1: K(48), r: K(55), x: K(62), y: K(74), glide: K(68), cruise: K(115), fe: K(85), no: K(129), ne: K(163), app: K(65), ref: K(61) }, vfe: [0, K(110), K(85), K(85)],
      book: { climb: 730 * FPM, toRoll: 293, ldRoll: 175, glide: 9, ceiling: 4300, xwind: K(15) } },
    // a taildragger: it sits 12 degrees nose up on two big tyres ahead of the centre of mass and a tailwheel
    tussock: { id: 'tussock', name: 'Kestwick Tussock', short: 'Tussock', kind: 'Bush plane', reg: 'MC-TSK', mass: 794, empty: 422, power: 112000, engines: 1, jet: false, retract: false, tail: true,
      len: 6.88, span: 10.73, height: 2.3, noseZ: -1.95, tailZ: 4.93, area: 16.6, chord: 1.6, wingY: 0.88, wingZ: 0.05,
      gear: [{ id: 'tail', x: 0, y: -0.416, z: 4.6, r: 0.1, steer: 1 }, { id: 'left', x: -0.925, y: -1.5, z: -0.5, r: 0.395, main: 1 }, { id: 'right', x: 0.925, y: -1.5, z: -0.5, r: 0.395, main: 1 }],
      eye: { x: 0, y: 0.6, z: -0.15 }, propR: 1.04, engineAt: [{ x: 0, y: 0, z: -1.4 }],
      flaps: [0, 25, 50], flapNames: ['UP', '25', '50'], toFlap: 1, ldFlap: 2, rpmIdle: 650, rpmMax: 2700,
      v: { s0: K(37), s1: K(43), r: K(40), x: K(50), y: K(65), glide: K(58), cruise: K(98), fe: K(74), no: K(105), ne: K(133), app: K(55), ref: K(48) }, vfe: [0, K(74), K(74)],
      book: { climb: 960 * FPM, toRoll: 90, ldRoll: 105, glide: 8, ceiling: 5000, xwind: K(12) } },
    isobar: { id: 'isobar', name: 'Norvik N160 Isobar', short: 'Isobar', kind: 'Airliner', reg: 'MC-ISO', mass: 64000, empty: 42500, thrust: 118000, engines: 2, jet: true, retract: true, tail: false,
      len: 37.57, span: 34.1, height: 11.76, noseZ: -16.7, tailZ: 20.87, area: 122.6, chord: 4.2, wingY: -1.05, wingZ: 0.4,
      gear: [{ id: 'nose', x: 0, y: -3.2, z: -11.7, r: 0.38, steer: 1 }, { id: 'left', x: -3.795, y: -3.2, z: 0.94, r: 0.585, main: 1 }, { id: 'right', x: 3.795, y: -3.2, z: 0.94, r: 0.585, main: 1 }],
      eye: { x: -0.53, y: 1.35, z: -14.3 }, engineAt: [{ x: -5.75, y: -1.6, z: -4.6 }, { x: 5.75, y: -1.6, z: -4.6 }],      // thrust: N each, standing still at sea level
      flaps: [0, 10, 15, 20, 40], flapNames: ['UP', '1', '2', '3', 'FULL'], toFlap: 2, ldFlap: 4, n1Idle: 0.21, n1Max: 1,
      v: { s0: K(108), s1: K(148), r: K(140), x: K(155), y: K(250), glide: K(215), cruise: K(290), fe: K(177), no: K(320), ne: K(350), app: K(137), ref: K(135) }, vfe: [0, K(230), K(200), K(185), K(177)], gearMax: K(250), strike: 11.5 * DEG,
      book: { climb: 2500 * FPM, toRoll: 1600, ldRoll: 1100, glide: 17, ceiling: 11900, xwind: K(35) } }
  };
  CW.CRAFT_IDS = ['primer', 'tussock', 'isobar'];
  for (const id of CW.CRAFT_IDS) { const s = CW.SPEC[id], a = s.gear[0], b = s.gear[1], p = Math.atan((a.y - b.y) / (a.z - b.z)); s.restPitch = p; s.cgH = -(b.y * Math.cos(p) - b.z * Math.sin(p)); }   // rad nose up, and m of the centre of mass above flat ground, at rest

  // ---------------------------------------------------------------- the fields. (u, v): along the runway from its middle toward the FIRST end's heading, and to the right of that
  const F = o => {
    const h = o.hdgDeg * DEG, dx = Math.sin(h), dz = -Math.cos(h);
    o.hdg = h; o.dir = { x: dx, z: dz }; o.right = { x: -dz, z: dx };
    o.at = (u, v, out) => { out = out || {}; out.x = o.x + dx * u - dz * v; out.z = o.z + dz * u + dx * v; return out; };
    o.uv = (x, z, out) => { out = out || {}; const a = x - o.x, b = z - o.z; out.u = a * dx + b * dz; out.v = -a * dz + b * dx; return out; };
    o.ends = o.ends.map((e, i) => { const s = i ? 1 : -1, p = o.at(s * o.len / 2, 0), aim = o.at(s * (o.len / 2 - o.aim), 0);
      return Object.assign({ field: o.id, i, hdg: CW.wrap2(h + (i ? Math.PI : 0)), x: p.x, z: p.z, elev: o.elev + s * o.rise / 2, aimX: aim.x, aimZ: aim.z, aimElev: o.elev + s * o.rise * (0.5 - o.aim / o.len), gs: 3 * DEG, ils: false, papi: 4, oneWay: false }, e); });
    for (const p of [o.park, o.tower]) { const q = o.at(p.u, p.v); p.x = q.x; p.z = q.z; }
    o.park.hdg = o.park.hdgDeg * DEG; return o;
  };
  /* rise: how much higher the second end's threshold is than the first's (elev is the middle). aim: m from a threshold to the
     touchdown aim. pad: the levelled ground, half sizes in u and v, blended out over `blend`. taxi: lines in (u, v), taxiW
     wide. apron: middles and half sizes. park: where an aircraft stands. oneWay: that end is for taking off only */
  CW.FIELDS = {
    merrin: F({ id: 'merrin', name: 'Merrin International', short: 'Merrin', code: 'MRN', x: -12000, z: 8500, elev: 8, rise: 0, hdgDeg: 90, len: 3000, wid: 45, aim: 334, surface: 'asphalt',
      ends: [{ id: '09', ils: true, freq: '110.30' }, { id: '27', ils: true, freq: '109.50' }], lights: 'full', pad: { u: 1900, v: 620, blend: 700 },
      taxiW: 23, taxi: [[[-1480, -190], [1480, -190]], [[-1480, -190], [-1480, 0]], [[1480, -190], [1480, 0]], [[-500, -190], [-500, 0]], [[500, -190], [500, 0]], [[-300, -190], [-300, -330]], [[300, -190], [300, -330]]],
      apron: [{ u: 0, v: -385, hu: 620, hv: 115 }], park: { u: -300, v: -340, hdgDeg: 180 }, terminal: { u: 60, v: -540, hu: 190, hv: 30 }, tower: { u: -430, v: -520, h: 62 }, hangars: [{ u: 730, v: -470, w: 70, d: 60, h: 22 }, { u: 820, v: -470, w: 70, d: 60, h: 22 }, { u: 910, v: -470, w: 70, d: 60, h: 22 }] }),
    alder: F({ id: 'alder', name: 'Alder Green', short: 'Alder Green', code: 'ALG', x: 10500, z: 3000, elev: 95, rise: 0, hdgDeg: 150, len: 1000, wid: 23, aim: 215, surface: 'asphalt',
      ends: [{ id: '15' }, { id: '33' }], lights: 'edge', pad: { u: 720, v: 260, blend: 500 },
      taxiW: 11, taxi: [[[-485, 75], [485, 75]], [[-485, 75], [-485, 0]], [[485, 75], [485, 0]], [[0, 75], [0, 0]], [[-260, 75], [-260, 120]], [[-60, 75], [-60, 120]]],
      apron: [{ u: -160, v: 150, hu: 150, hv: 32 }], park: { u: -260, v: 142, hdgDeg: 60 }, terminal: { u: -90, v: 200, hu: 16, hv: 8 }, tower: { u: 10, v: 195, h: 15 }, hangars: [{ u: -190, v: 205, w: 24, d: 20, h: 8 }, { u: -235, v: 205, w: 24, d: 20, h: 8 }] }),
    // land uphill (02), take off downhill (20): rock stands behind the top end
    highstone: F({ id: 'highstone', name: 'Highstone', short: 'Highstone', code: 'HIG', x: -3000, z: -9500, elev: 890, rise: 31, hdgDeg: 20, len: 520, wid: 18, aim: 60, surface: 'gravel',
      ends: [{ id: '02', gs: 4.5 * DEG, papi: 0 }, { id: '20', papi: 0, oneWay: true }], lights: 'none', pad: { u: 320, v: 75, blend: 260 },
      taxiW: 9, taxi: [[[215, 0], [215, 40]]], apron: [{ u: 215, v: 48, hu: 38, hv: 18 }], park: { u: 215, v: 48, hdgDeg: 290 }, terminal: { u: 250, v: 66, hu: 6, hv: 4 }, tower: { u: 270, v: 40, h: 5 }, hangars: [] }),
    // the 06 end's far side stops at a cliff
    gannet: F({ id: 'gannet', name: 'Gannet Island', short: 'Gannet', code: 'GAN', x: 19500, z: 21500, elev: 22, rise: 0, hdgDeg: 60, len: 780, wid: 18, aim: 110, surface: 'asphalt',
      ends: [{ id: '06', papi: 2 }, { id: '24', papi: 2 }], lights: 'edge', pad: { u: 440, v: 120, blend: 240 },
      taxiW: 9, taxi: [[[-120, 0], [-120, -55]]], apron: [{ u: -120, v: -68, hu: 45, hv: 20 }], park: { u: -120, v: -66, hdgDeg: 150 }, terminal: { u: -80, v: -98, hu: 7, hv: 5 }, tower: { u: -60, v: -98, h: 8 }, hangars: [] })
  };
  CW.FIELD_IDS = ['merrin', 'alder', 'highstone', 'gannet'];
  CW.end = (field, id) => { const f = CW.FIELDS[field]; return f && (f.ends.find(e => e.id === id) || f.ends[0]); };

  // ---------------------------------------------------------------- the land. km here (turned into metres below)
  const km = l => l.map(p => [p[0] * 1000, p[1] * 1000].concat(p.slice(2))), G = CW.FIELDS.gannet, onG = (u, v) => { const p = G.at(u, v); return [p.x, p.z]; }, hill = G.at(-750, 480), lh = G.at(440, 250);
  const L = CW.LAND = {
    size: 64000,                                                              // the drawn square, centred on 0, 0; sea beyond
    // the main coast, clockwise from the north-west. Merrin Bay is the notch in the south, its mouth 2 km wide under the bridge
    coast: km([[-17, -13], [-12, -18], [-5, -20.5], [3, -21.5], [10, -20], [16, -17], [20, -12], [21.5, -5], [20.5, 2], [18, 7], [15, 11], [10, 14.5], [5, 16], [1, 15.6], [-2, 14.8], [-3.2, 13.6], [-1.6, 12.2], [-1.2, 10.5], [-2.5, 8.8], [-5, 8], [-7.2, 9.3], [-7.4, 11.8], [-5.2, 13.4], [-6.6, 15], [-10, 15.2], [-13, 14.5], [-17, 12.5], [-20, 8], [-21.5, 2], [-21, -4], [-19.5, -9]]),
    isles: [{ id: 'gannet', pts: [[540, -130], [530, 320], [100, 800], [-600, 900], [-1300, 500], [-1450, -100], [-1000, -650], [-200, -800], [300, -600]].map(p => onG(p[0], p[1])) }],
    // x, z, height, radius at which it has fallen to about a third
    peaks: [{ id: 'the horn', x: -6500, z: -13600, h: 1880, r: 2700 }, { id: 'the saddle', x: 2400, z: -14800, h: 1760, r: 2600 }, { id: 'east fell', x: 8800, z: -13000, h: 1500, r: 2300 }, { id: 'west top', x: -12800, z: -9200, h: 1420, r: 2300 }, { id: 'long ridge', x: 700, z: -10600, h: 1450, r: 1500 }, { id: 'the anvil', x: -6900, z: -9200, h: 1480, r: 1500 }, { id: 'raven crag', x: 13800, z: -10400, h: 1080, r: 1800 }, { id: 'south down', x: 17000, z: 3200, h: 240, r: 1300 }, { id: 'gannet hill', x: hill.x, z: hill.z, h: 80, r: 280 }],
    // the high ground the peaks stand on: a line, its height, how far out it has gone
    massif: [[-15500, -7600, 520, 5200], [-12500, -9800, 900, 6500], [-6500, -12600, 1080, 8200], [-2000, -12800, 1120, 8600], [2400, -13400, 1080, 8200], [8800, -12400, 860, 6500], [15000, -9800, 480, 5000]],
    snow: 1250, snowNorth: 1100, tree: 1150,                                  // m: the snow line (and on north faces), the tree line
    // Highstone's valley, from the pass down to the plain: x, z, floor height, half width of the floor
    valley: [[-2056, -12093, 1420, 240], [-2569, -10684, 1040, 290], [-2911, -9744, 906, 330], [-3089, -9256, 872, 340], [-3431, -8316, 765, 420], [-4115, -6437, 480, 520], [-4799, -4557, 260, 650], [-5654, -2208, 130, 850], [-6509, 141, 60, 1200]], valleyWall: 0.62,
    lakes: [{ id: 'long mere', x: 3000, z: -5400, rx: 850, rz: 1800, rot: -0.35, y: 210, deep: 40 }, { id: 'horn tarn', x: -10200, z: -5900, rx: 420, rz: 560, rot: 0.5, y: 480, deep: 18 }],
    // x, z, height of the water, half width
    river: [[2400, -3700, 208, 12], [1700, -900, 118, 16], [700, 1500, 66, 20], [-1300, 3900, 28, 26], [-3600, 6200, 6, 40], [-4900, 8100, 0, 90]],
    // built-up ground: middle, radius, radius of the dense middle, highest roof
    towns: [{ id: 'city', name: 'Merrin', x: 2600, z: 10800, r: 2500, core: 850, tall: 210 }, { id: 'alder', name: 'Alder Green', x: 12600, z: 2400, r: 650, core: 180, tall: 30 }, { id: 'bayhead', name: 'Bayhead', x: -6800, z: 6500, r: 750, core: 250, tall: 26 }, { id: 'northport', name: 'Northport', x: 12800, z: -17000, r: 550, core: 150, tall: 14 }, { id: 'westhaven', name: 'Westhaven', x: -19300, z: 4600, r: 600, core: 160, tall: 14 }],
    port: { x: -700, z: 11500, r: 700 },                                      // cranes and ships on the bay's east shore
    bridge: { a: [-5350, 13450], b: [-3050, 13620], deck: 58, pylon: 230, w: 26 },   // cable-stayed, over the bay's mouth
    roads: [{ w: 25, pts: km([[-11.9, 7.7], [-9.6, 6.9], [-6.8, 6.6], [-3.9, 6.6], [-1.2, 8], [1.4, 9.8], [2.6, 10.8]]) }, { w: 14, pts: km([[-9.5, 7], [-9.3, 11.5], [-7, 14.2], [-5.35, 13.45]]) }, { w: 14, pts: km([[-3.05, 13.62], [-0.4, 14], [1.6, 12.4], [2.6, 10.8]]) }, { w: 7, pts: km([[2.6, 10.8], [5.6, 7.6], [8.4, 5.4], [11, 4.4], [12.6, 2.4]]) }, { w: 7, pts: km([[12.6, 2.4], [15.8, 0.5], [18, -5], [17, -12], [12.8, -17]]) }, { w: 7, pts: km([[-6.8, 6.6], [-7, 3], [-6.4, 0], [-5.5, -2.2], [-4.6, -4.6], [-3.9, -6.4], [-3.25, -8.3], [-2.95, -9.1]]) }, { w: 7, pts: km([[-11.9, 7.7], [-17, 6.6], [-19.3, 4.6], [-19.6, -1], [-18.2, -7]]) }],
    lighthouses: [{ x: -17100, z: 12200, h: 32 }, { x: lh.x, z: lh.z, h: 24 }],
    // farmland and forest: middles and radii; terrain.js decides the edges
    farms: [{ x: 8000, z: 4500, r: 5200 }, { x: -13500, z: 3500, r: 4200 }, { x: -2000, z: 3600, r: 3000 }], woods: [{ x: 15500, z: -4500, r: 4500 }, { x: -16500, z: -3500, r: 4200 }, { x: 3000, z: -7000, r: 4200 }, { x: -7500, z: -3500, r: 4500 }, { x: 13500, z: 9000, r: 2600 }]
  };

  /* Opening the game asks these for over two million heights, each for the same spot more than once. So every line's sums are
     worked out once, the last answer is kept, and what is too far away to matter is passed over. The answers are the same to the last digit. */
  // a line's pieces, one after another: from x, from z, along x, along z, length squared
  function pieces(p, closed) {
    const n = p.length, o = new Float64Array((closed ? n : n - 1) * 5); let k = 0;
    for (let i = closed ? 0 : 1; i < n; i++) { const a = p[(i || n) - 1], b = p[i], ex = b[0] - a[0], ez = b[1] - a[1]; o[k++] = a[0]; o[k++] = a[1]; o[k++] = ex; o[k++] = ez; o[k++] = ex * ex + ez * ez; }
    return o;
  }
  // how far (x, z) is inside a closed line: + inside, - outside, in metres
  function inside(o, p, x, z) {
    let best = 1e18, odd = false;
    for (let i = 0, k = 0; k < o.length; i++, k += 5) {
      const ax = o[k], az = o[k + 1], ex = o[k + 2], ez = o[k + 3], q = ((x - ax) * ex + (z - az) * ez) / o[k + 4], t = q < 0 ? 0 : q > 1 ? 1 : q, dx = x - ax - ex * t, dz = z - az - ez * t, d = dx * dx + dz * dz;
      if (d < best) best = d;
      if ((az > z) !== (p[i][1] > z) && x < ex * (z - az) / ez + ax) odd = !odd;
    }
    return odd ? Math.sqrt(best) : -Math.sqrt(best);
  }
  // metres from the shore: + on land, - at sea. On the main land an island counts only inside the box round it
  const coast = pieces(L.coast, true), isles = L.isles.map(i => { const X = i.pts.map(p => p[0]), Z = i.pts.map(p => p[1]); return { p: i.pts, o: pieces(i.pts, true), x0: Math.min(...X), x1: Math.max(...X), z0: Math.min(...Z), z1: Math.max(...Z) }; });
  let shX = NaN, shZ = NaN, shD = 0;
  CW.shore = (x, z) => {
    if (x === shX && z === shZ) return shD; let d = inside(coast, L.coast, x, z);
    for (const i of isles) if (d < 0 || x >= i.x0 && x <= i.x1 && z >= i.z0 && z <= i.z1) d = Math.max(d, inside(i.o, i.p, x, z));
    shX = x; shZ = z; return shD = d;
  };
  // nearest point of an open line [x, z, a, b]: { d, a, b } (the same object every time)
  const near = { d: 0, a: 0, b: 0 }, lines = new Map();
  CW.along = function (p, x, z) {
    let l = lines.get(p); if (!l) lines.set(p, l = { o: pieces(p), x: NaN, z: NaN, d: 0, a: 0, b: 0 });
    if (x !== l.x || z !== l.z) {
      const o = l.o; let best = 1e18, at = 0, u = 0;
      for (let k = 0; k < o.length; k += 5) { const ex = o[k + 2], ez = o[k + 3], q = ((x - o[k]) * ex + (z - o[k + 1]) * ez) / o[k + 4], t = q < 0 ? 0 : q > 1 ? 1 : q, dx = x - o[k] - ex * t, dz = z - o[k + 1] - ez * t, d = dx * dx + dz * dz; if (d < best) { best = d; at = k; u = t; } }
      const A = p[at / 5], B = p[at / 5 + 1]; l.x = x; l.z = z; l.d = Math.sqrt(best); l.a = A[2] + (B[2] - A[2]) * u; l.b = A[3] + (B[3] - A[3]) * u;
    }
    near.d = l.d; near.a = l.a; near.b = l.b; return near;
  };
  // a place in a lake's own ellipse: 0 its middle, 1 its shore, 9 anywhere past 1.7 (nothing asks further out)
  for (const k of L.lakes) { k.cos = Math.cos(k.rot); k.sin = Math.sin(k.rot); k.far = (1.7 * Math.max(k.rx, k.rz) + 1) ** 2; }
  const lakeR = CW.lakeR = (k, x, z) => { const p = x - k.x, q = z - k.z; if (p * p + q * q > k.far) return 9; const a = (p * k.cos + q * k.sin) / k.rx, b = (-p * k.sin + q * k.cos) / k.rz; return Math.sqrt(a * a + b * b); };
  const pq = {};
  for (const id of CW.FIELD_IDS) { const p = CW.FIELDS[id].pad; CW.FIELDS[id].far = (Math.hypot(p.u + p.blend, p.v + p.blend) + 1) ** 2; }
  // how much of a field's levelled ground is here: 1 on the pad, 0 past its blend; and the height of that ground
  CW.padAt = function (f, x, z) { const a = x - f.x, b = z - f.z; if (a * a + b * b > f.far) return 0; f.uv(x, z, pq); const du = Math.abs(pq.u) - f.pad.u, dv = Math.abs(pq.v) - f.pad.v, d = Math.hypot(Math.max(0, du), Math.max(0, dv)); return d >= f.pad.blend ? 0 : 1 - smooth(0, f.pad.blend, d); };
  CW.padHeight = function (f, x, z) { f.uv(x, z, pq); return f.elev + (f.rise ? f.rise * clamp(pq.u / f.len, -f.pad.u / f.len, f.pad.u / f.len) : 0); };
  /* the height of the ground without any detail; below zero under the sea. terrain.js adds ridges and bumps: exactly this on a
     pad, no more than 3 m up within 2 km of a runway's ends (tests/layout.test.mjs checks the approaches are clear) */
  let seaX = 0, seaZ = 0, seaR = -1;      // round the last spot far out at sea: how far from it (squared) the bed is flat for certain
  CW.roughHeight = function (x, z) {
    const a = x - seaX, b = z - seaZ; if (a * a + b * b < seaR) return -60;
    const s = CW.shore(x, z);
    if (s < -1698) { seaX = x; seaZ = z; seaR = (s + 1698) ** 2; return -60; }
    if (s < 0) return Math.max(-60, s * 0.035 - 0.6);
    let h = 2 + 14 * smooth(0, 700, s) + 70 * smooth(600, 9000, s), m = 0;
    for (const p of L.peaks) { const q = ((x - p.x) ** 2 + (z - p.z) ** 2) / (p.r * p.r); if (q < 30) { const a = p.h / Math.pow(1 + q, 1.6); m += a * a * a; } }
    const f0 = CW.along(L.massif, x, z), base = f0.a * (1 - smooth(0, f0.b, f0.d)); h += base;
    h += Math.cbrt(m) * (1 - 0.45 * base / 1120) * smooth(0, x > 15000 && z > 18000 ? 300 : 1800, s);
    if (base > 0) h *= 0.35 + 0.65 * smooth(0, 2600, s);
    // the valley: filled up to its floor where the ground is lower, cut down to it where it is higher
    const v = CW.along(L.valley, x, z); h = Math.max(h, v.a - Math.max(0, v.d - v.b) * 0.7); h = Math.min(h, v.a + Math.max(0, v.d - v.b) * L.valleyWall * (0.35 + 0.65 * smooth(0, 900, v.d - v.b)));
    const r = CW.along(L.river, x, z); if (r.d < 700) h = CW.lerp(r.a + (r.d < r.b ? -2 : Math.max(0.5, (r.d - r.b) * 0.05)), h, smooth(r.b, 700, r.d));
    for (const k of L.lakes) { const d = lakeR(k, x, z); if (d < 1.7) h = d < 1 ? k.y - 0.5 - k.deep * (1 - d * d) : CW.lerp(k.y + 1 + (d - 1) * 14, h, smooth(1, 1.7, d)); }
    for (const id of CW.FIELD_IDS) { const f = CW.FIELDS[id], w = CW.padAt(f, x, z); if (w > 0) h = CW.lerp(h, CW.padHeight(f, x, z), w); }
    return h;
  };
  // the water's surface over ground at height h, or -1e9 where it is dry
  CW.waterAt = function (x, z, h) {
    if (h < 0) return 0;
    for (const k of L.lakes) if (lakeR(k, x, z) < 1) return k.y;
    const r = CW.along(L.river, x, z); return r.d < r.b ? r.a : -1e9;
  };
  // what a field has laid here: 'asphalt', 'gravel' (runway, taxiway, apron), 'grass' (the rest of its pad), or null off the fields
  CW.fieldSurface = function (x, z) {
    for (const id of CW.FIELD_IDS) {
      const f = CW.FIELDS[id]; f.uv(x, z, pq); const u = pq.u, v = pq.v; if (Math.abs(u) > f.pad.u || Math.abs(v) > f.pad.v) continue;
      if (Math.abs(u) <= f.len / 2 + 5 && Math.abs(v) <= f.wid / 2 + 1) return f.surface;
      for (const a of f.apron) if (Math.abs(u - a.u) <= a.hu && Math.abs(v - a.v) <= a.hv) return f.surface;
      for (const t of f.taxi) { const a = t[0], b = t[1], eu = b[0] - a[0], ev = b[1] - a[1], k = clamp(((u - a[0]) * eu + (v - a[1]) * ev) / (eu * eu + ev * ev), 0, 1); if (Math.hypot(u - a[0] - eu * k, v - a[1] - ev * k) <= f.taxiW / 2 + 1) return f.surface; }
      return 'grass';
    }
    return null;
  };

  // ---------------------------------------------------------------- what a runway tells a pilot
  const nav = CW.nav = {}, nq = {};
  // the runway under (x, z), or null. hdg picks the end. along: m past the threshold you came over; across: m right of the middle line; left: m of runway ahead. slack: m of margin round it
  nav.onRunway = function (x, z, hdg, slack) {
    for (const id of CW.FIELD_IDS) { const f = CW.FIELDS[id]; f.uv(x, z, nq); if (Math.abs(nq.u) > f.len / 2 + (slack || 0) || Math.abs(nq.v) > f.wid / 2 + (slack || 0)) continue;
      const i = Math.cos(hdg - f.hdg) >= 0 ? 0 : 1, s = i ? -1 : 1; return { field: f, end: f.ends[i], along: f.len / 2 + s * nq.u, across: s * nq.v, left: f.len / 2 - s * nq.u }; }
    return null;
  };
  /* where a position stands against the approach to a runway end. out: { ok (an ILS is received), dist (m to the aim point), toThr (m to
     the threshold, + before it), loc (rad, + the line is to your RIGHT: fly right), gs (rad, + the slope is ABOVE you: fly up),
     across (m right of the line), high (m above the slope) }. Full scale on a dial: loc 2.5 degrees, gs 0.7 */
  nav.approach = function (pos, end, out) {
    out = out || {}; const s = Math.sin(end.hdg), c = -Math.cos(end.hdg), ax = pos.x - end.x, az = pos.z - end.z, f = CW.FIELDS[end.field];
    out.toThr = -(ax * s + az * c); out.across = -ax * c + az * s; const d = out.dist = out.toThr + f.aim;
    const y = pos.y - end.aimElev, back = d + f.len - f.aim + 300;                       // the localizer's aerial stands past the far end
    out.loc = -Math.atan2(out.across, Math.max(1, back)); out.high = y - d * Math.tan(end.gs); out.gs = d > 20 ? end.gs - Math.atan2(y, d) : 0;
    out.ok = end.ils && d > 0 && d < 18 * NM && Math.abs(out.loc) < 35 * DEG && y < 2500; return out;
  };
  // PAPI: how many of four lights are white (0 too low .. 2 on the path .. 4 too high)
  nav.papi = function (pos, end) { nav.approach(pos, end, nq); if (nq.dist < 1) return 2; const a = (Math.atan2(pos.y - end.aimElev, nq.dist) - end.gs) / DEG; return a < -0.5 ? 0 : a < -1 / 6 ? 1 : a < 1 / 6 ? 2 : a < 0.5 ? 3 : 4; };
  // the end of the nearest field best lined up with hdg (ils: only among ends that have one); null if there is none
  nav.best = function (pos, hdg, ils) {
    let r = null, b = 1e12;
    for (const id of CW.FIELD_IDS) { const f = CW.FIELDS[id], d = Math.hypot(pos.x - f.x, pos.z - f.z); if (d > b) continue; let e = null, k = -2; for (const q of f.ends) { if ((ils && !q.ils) || q.oneWay) continue; const c = Math.cos(hdg - q.hdg); if (c > k) { k = c; e = q; } } if (e) { b = d; r = e; } }
    return r;
  };
  // m and heading (rad) from one place to another
  nav.to = (a, b, out) => { out = out || {}; const dx = b.x - a.x, dz = b.z - a.z; out.dist = Math.hypot(dx, dz); out.hdg = CW.wrap2(Math.atan2(dx, -dz)); return out; };
  // the end to use in a wind from `from` (at a one-way strip: up to land, down to take off)
  nav.intoWind = (field, from, landing) => { const f = CW.FIELDS[field]; if (f.ends[1].oneWay) return landing ? f.ends[0] : f.ends[1]; return Math.cos(from - f.ends[0].hdg) >= 0 ? f.ends[0] : f.ends[1]; };

  // ---------------------------------------------------------------- where a flight starts
  /* o: { craft, field, runway: '09' (left out: into the wind), start: 'runway' | 'park' | 'final' | 'air', finalNm; for 'air' also x, z, altFt (above the sea), hdgDeg, kt, flaps }
     -> { x, y, z (the centre of mass), hdg, pitch, speed (m/s through the air), climb (m/s), ground, throttle (a guess: craft.reset settles it), flaps (step), gear (1 down), field, end } */
  CW.place = function (o) {
    const s = CW.SPEC[o.craft] || CW.SPEC.primer, f = CW.FIELDS[o.field] || CW.FIELDS.alder, st = o.start || 'runway';
    const e = o.runway ? CW.end(f.id, o.runway) : nav.intoWind(f.id, CW.wx.from, st === 'final'), k = Math.sin(e.hdg), c = -Math.cos(e.hdg);
    const r = { x: 0, y: 0, z: 0, hdg: e.hdg, pitch: 0, speed: 0, climb: 0, ground: false, throttle: 0, flaps: 0, gear: 1, field: f, end: e };
    if (st === 'final') {
      const d = (o.finalNm || (s.jet ? 7 : 2)) * NM; r.x = e.x - k * d; r.z = e.z - c * d; r.y = e.aimElev + (d + f.aim) * Math.tan(e.gs);
      r.speed = s.v.app; r.climb = -s.v.app * Math.sin(e.gs); r.flaps = s.ldFlap; r.throttle = 0.35;
    } else if (st === 'air') {
      r.x = o.x != null ? o.x : f.x - k * 3000; r.z = o.z != null ? o.z : f.z - c * 3000; if (o.hdgDeg != null) r.hdg = o.hdgDeg * DEG;
      r.y = o.altFt != null ? o.altFt * FT : Math.max(f.elev, CW.roughHeight(r.x, r.z)) + (s.jet ? 1500 : 600);
      r.speed = o.kt != null ? o.kt * KT : s.jet ? K(230) : s.v.cruise * 0.92; r.flaps = o.flaps || 0; r.gear = s.retract ? 0 : 1; r.throttle = 0.65;
    } else {
      r.ground = true; r.flaps = st === 'park' ? 0 : s.toFlap; r.pitch = s.restPitch;
      if (st === 'park') { r.x = f.park.x; r.z = f.park.z; r.hdg = f.park.hdg; } else { const i = s.jet ? 60 : Math.min(30, f.len * 0.03); r.x = e.x + k * i; r.z = e.z + c * i; }
      if (f.rise) r.pitch += Math.atan(f.rise / f.len) * Math.cos(r.hdg - f.hdg);        // the strip's own slope
      r.y = CW.padHeight(f, r.x, r.z) + s.cgH;
    }
    return r;
  };
})();
