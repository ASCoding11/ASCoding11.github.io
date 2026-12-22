/* Leaf Sweep: the story "Lantern Night" (id `lantern`). Ashby Green, a small village, on the evening of its lantern
   walk. Four areas are cleared in turn while the light goes: the Churchyard (a small start under one old chestnut),
   Fair Field (stalls packing up: striped awnings, bunting, hay and pumpkins), the Old Orchard (apple trees still
   shedding) and Bandstand Green (lime trees round a bandstand, where the walk ends).
   Built only through the story hooks (see the story notes):
   - Trees hold some of their area's leaves (holders 100 and up). Those leaves count toward the area from the start,
     drift down a few at a time while the area is open, and all come down when the player holds Use at the trunk (a
     shake: a rustle and a creak, the crown shivers, the view jolts). Every crown is one mesh; a shader shrinks each
     lump of leaves away as its tree empties, so a tree with nothing left is bare.
   - Leaves lie on the four stall awnings (holders 200 and up) until an awning is tipped into the aisle.
   - The leaf vacuum (key 4, bought in the shed): sucks leaves from a narrow cone into its own hopper (holder 9000),
     which fills fast and is emptied at a bin.
   - The light follows progress, not a clock: golden hour, blue hour, night. Lamps and lantern strings come on as each
     area is cleared: bulbs, soft halos and pools of light painted into one small light map that lit surfaces read.
     Only the bandstand has a real light. The shadow map is drawn again only when the sun or moon moves, a crown
     thins or an awning tips.
   - When the last leaf goes: the bell, the bandstand lit, the lych gate opens and the lantern walk comes up through
     the village to the bandstand, where a small band plays a waltz written for this story.
   Everything is worked out from the save (held leaves, cleared and opened areas, how much is cleared), so a reload
   puts back the same light, lamps, bare trees, tipped awnings and hopper. state.story keeps nothing that matters. */
(function () {
  'use strict';
  var WR = window.WR = window.WR || {};
  WR.PLANS = WR.PLANS || {};

  /* ---------- the layout ---------- */
  var GRASS = 0, FIELD = 1, MEADOW = 2, FLAG = 3, GRAVEL = 4;
  var YARD = 0, FAIR = 1, ORCH = 2, GREEN = 3;
  var AREAS = [
    { id: 'yard', name: 'Churchyard', x0: -4.5, x1: 4.5, z0: 7, z1: 16.5, ground: GRASS, leaves: 380, units: 150, cost: 0, need: null, bonus: 60, dense: 1.3, open: 1, opens: FAIR,
      reward: 'sprint', rewardName: "The verger's old boots", rewardText: 'Hold Shift to sprint', pal: ['#d9a43a', '#c98a2c', '#b8702a', '#e6c25a', '#8f5a2a'] },
    { id: 'fair', name: 'Fair Field', x0: -7, x1: 8, z0: -9, z1: 7, ground: FIELD, leaves: 1000, units: 500, cost: 0, need: null, bonus: 150,
      reward: 'magnet', rewardName: 'Drawing grates', rewardText: 'Grates pull in leaves that come near', pal: ['#e0b43c', '#d08a2c', '#c4552d', '#e8c860', '#a8442a'] },
    { id: 'orchard', name: 'Old Orchard', x0: -22, x1: -7, z0: -9, z1: 7, ground: MEADOW, leaves: 1050, units: 900, cost: 160, need: [FAIR, 0.5], bonus: 250,
      reward: 'crouch', rewardName: 'Kneeling mat', rewardText: 'Hold C to kneel: hands gather twice as fast', pal: ['#c9b24a', '#b89a3a', '#d6a03a', '#a8a040', '#c27a2e'] },
    { id: 'green', name: 'Bandstand Green', x0: -22, x1: 8, z0: -24, z1: -9, ground: GRASS, leaves: 2500, units: 1600, cost: 380, need: [ORCH, 0.5], bonus: 500,
      reward: 'lanterns', rewardName: 'The lantern walk', rewardText: 'Ashby Green is ready for the lanterns', pal: ['#e3c24a', '#d4a83a', '#b8803a', '#e9d27a', '#9a6a30'] }
  ];
  var TOTAL_W = AREAS.reduce(function (s, a) { return s + a.leaves; }, 0);
  var GATES = [
    { area: FAIR, axis: 'x', x: 0, z: 7, from: -1, reach: 2.8, text: 'Clear the churchyard and this gate opens' },
    { area: ORCH, axis: 'z', x: -7, z: -1, from: FAIR },
    { area: GREEN, axis: 'x', x: 0.5, z: -9, from: FAIR },
    { area: GREEN, axis: 'x', x: -14.5, z: -9, from: ORCH }
  ];
  // bins flush against a wall (a slot behind a bin would trap leaves)
  var BINS = [{ area: YARD, x: 3.55, z: 15.55 }, { area: FAIR, x: 7.05, z: -1 }, { area: ORCH, x: -7.95, z: 3.6 }, { area: GREEN, x: 7.05, z: -16.6 }, { area: GREEN, x: -21.05, z: -16.6 }];
  var CHUTES = [{ area: YARD, x: -3, z: 14.8 }, { area: FAIR, x: 0.5, z: 0.5 }, { area: FAIR, x: -5.4, z: -7.4 }, { area: ORCH, x: -12.75, z: 1.25 }, { area: ORCH, x: -17.25, z: -3.25 },
    { area: GREEN, x: 3.0, z: -14.5 }, { area: GREEN, x: -17.0, z: -14.5 }, { area: GREEN, x: -2.0, z: -21.6 }, { area: GREEN, x: -12.0, z: -21.6 }];
  var BENCHES = [[3.95, 11.5, 1], [-3.0, -11.0, 0], [-11.0, -11.0, 0]];
  var BAND = { x: -7, z: -16.5, r: 3.1 };
  var TOWER = { x: 6.7, z: 11.5 }, ORGAN = { x: 7.15, z: 2.4 };   // the organ's cart stands against the fair's east wall
  // gravel: the bandstand paths (a ring round it is set cell by cell in solids)
  var PATHS = [[-0.4, 1.4, -17.4, -9], [-1.6, 1.4, -17.4, -15.6], [-15.4, -13.6, -17.4, -9], [-15.4, -12.4, -17.4, -15.6]];
  var FLAGS = [[-0.8, 0.8, 7, 16.5]];

  /* The trees that hold leaves: each takes `share` of its area's leaves at the start (holder 100 + its index). Their
     trunks are solid discs of radius tr. KINDS: trunk height H to the crown, crown radius R and height ratio ry,
     how many lumps of leaves, bark colour, limbs, the crown's colours. Sizes are multiplied by s. */
  var KINDS = {
    chestnut: { H: 2.9, R: 2.55, ry: 0.78, lumps: 26, bark: '#75604c', limbs: 5, crown: ['#d99a2e', '#c67a28', '#e0b040', '#b5652a'], say: 'Shake the chestnut' },
    sycamore: { H: 3.1, R: 2.3, ry: 0.82, lumps: 24, bark: '#8b7e6e', limbs: 4, crown: ['#e3bf3e', '#d4a332', '#c9a83a', '#e8cd5a'], say: 'Shake the sycamore' },
    maple: { H: 2.7, R: 2.15, ry: 0.86, lumps: 22, bark: '#7b6857', limbs: 4, crown: ['#d2452a', '#e0642c', '#b8322a', '#e98a32'], say: 'Shake the maple' },
    apple: { H: 1.55, R: 2.0, ry: 0.6, lumps: 16, bark: '#7a6856', limbs: 4, crown: ['#a9a83e', '#c7b64a', '#8f9a3a', '#d0a640'], say: 'Shake the apple tree' },
    lime: { H: 3.5, R: 2.15, ry: 1.3, lumps: 30, bark: '#74655a', limbs: 6, crown: ['#e6c84a', '#d9b23e', '#c8a238', '#efd875'], say: 'Shake the lime tree' }
  };
  var TREES = [
    { kind: 'chestnut', x: -2.3, z: 10.4, s: 1.12, area: YARD, share: 0.30 },
    { kind: 'sycamore', x: -5.75, z: 5.65, s: 1.0, area: FAIR, share: 0.11 },   // the two fair trees stand well into their
    { kind: 'maple', x: 6.95, z: -8.0, s: 0.9, area: FAIR, share: 0.09 }        // corners, so no narrow gap leads past them
  ];
  [[-19.5, -5.5], [-10.5, -5.5], [-19.5, -1], [-15, -1], [-19.5, 3.5], [-15, 3.5], [-10.5, 3.5]].forEach(function (q) { TREES.push({ kind: 'apple', x: q[0], z: q[1], s: 0.85, area: ORCH, share: 0.06 }); });
  [[-18.6, -20.6], [4.4, -20.6], [-18.6, -12.6], [4.4, -12.4]].forEach(function (q) { TREES.push({ kind: 'lime', x: q[0], z: q[1], s: 1.25, area: GREEN, share: 0.08 }); });
  TREES.forEach(function (t, k) { var K = KINDS[t.kind]; t.k = k; t.h = 100 + k; t.tr = 0.36 * t.s + 0.06; t.R = K.R * t.s; t.RY = t.R * K.ry; t.H = K.H * t.s; t.cy = t.H + t.RY * 0.62; });

  /* Stalls in Fair Field: a table (solid) under a striped awning that slopes down from its back edge (xb, 2.55 m up)
     to its front edge over the aisle (xf, 2.05 m up); `side` is the way it slopes. Leaves lie on each awning until it
     is tipped (holder 200 + its index, AWN_SHARE of the field's leaves each). */
  // (they stand 2 m clear of the north and south walls, so the way round each one is wide)
  var STALLS = [
    { t: [-3.7, -2.7, 1.75, 4.35], xb: -4.0, xf: -1.9, z0: 1.6, z1: 4.5, side: 1, col: '#c23b30', goods: 0 },
    { t: [-3.7, -2.7, -6.35, -3.75], xb: -4.0, xf: -1.9, z0: -6.5, z1: -3.6, side: 1, col: '#2f6e9c', goods: 1 },
    { t: [3.7, 4.7, 1.75, 4.35], xb: 5.0, xf: 2.9, z0: 1.6, z1: 4.5, side: -1, col: '#3d7a46', goods: 2 },
    { t: [3.7, 4.7, -6.35, -3.75], xb: 5.0, xf: 2.9, z0: -6.5, z1: -3.6, side: -1, col: '#d9a32e', goods: 3 }
  ];
  STALLS.forEach(function (s, k) { s.h = 200 + k; s.zc = (s.z0 + s.z1) / 2; });
  var AWN_SHARE = 0.025, AWN_HI = 2.55, AWN_LO = 2.05;
  // tall poles at the fair's two gates (lamps on top, bunting and a banner between each pair); the lantern strings
  // zig-zag between them and masts on four awning posts
  // (the poles stand against the walls either side of each gate: nothing for a leaf to hide behind)
  var POLES = [[-2.0, 6.45], [2.0, 6.45], [-1.6, -8.4], [2.6, -8.4]];
  var MASTS = [[STALLS[0].xf, STALLS[0].z1], [STALLS[2].xf, STALLS[2].z0], [STALLS[1].xf, STALLS[1].z1], [STALLS[3].xf, STALLS[3].z0]];
  var CROOKS = [[-1, 8.8], [1, 8.8], [-1, 11.1], [1, 11.1], [-1, 13.4], [1, 13.4]];   // lanterns on iron crooks by the churchyard path
  var STONES = [[-4.1, 8.9], [-4.1, 12.9], [3.95, 8.7], [3.95, 9.8]];                   // headstones (thin in x), against the side walls
  var CROSS = { x: 2.2, z: 9.9 };                                                       // a stone cross with a ring, on open grass
  // the chest tomb (its middle, and its size across x and along z), set right against the east wall: a gap between it
  // and the wall made a slot no one could step into, with three cells of it out of reach even by hand
  var TOMB = { x: 3.67, z: 13.4, w: 1.12, d: 1.92 };
  var GLAMP = [[2.4, 7.6, 'gate1'], [-6.5, 1.6, 'gate2'], [-16.6, -8.5, 'gate3']];      // a lamp by each gate (the green's other gate uses a fair pole)
  var PARK = []; [30, 90, 150, 210, 270, 330].forEach(function (d) { var a = d * Math.PI / 180; PARK.push([BAND.x + Math.cos(a) * 6.8, BAND.z + Math.sin(a) * 6.8]); });
  // pumpkins against the walls (the carved one first). Not in a corner: one there left a pocket behind it where a few
  // leaves could only be picked up from one awkward spot, and a scripted player at High never got them.
  var PUMPKINS = [[7.3, 5.0, 0.45], [-6.3, -4.6, 0.4]];

  /* holders and the vacuum */
  var VAC = 9000, HOP_CAP = [40, 64, 96], VAC_RATE = [10, 15, 22], VAC_R = [3.0, 3.8, 4.6], VAC_H = 0.26;
  var DRIFT = 0.025 / 60;   // the share of a tree's starting leaves that drifts down each second

  /* ---------- small helpers ---------- */
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function sstep(a, b, v) { var t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function hash(n) { n = (n ^ 61) ^ (n >>> 16); n = (n + (n << 3)) | 0; n = n ^ (n >>> 4); n = Math.imul(n, 0x27d4eb2d); n = n ^ (n >>> 15); return (n >>> 0) / 4294967296; }
  var sndSeed = 7;   // variation for sounds (nothing saved depends on it)
  function srnd() { sndSeed = (sndSeed * 1103515245 + 12345) & 0x7fffffff; return sndSeed / 0x7fffffff; }
  function lin(c) { return new THREE.Color(c).convertSRGBToLinear(); }
  function disp(c) { return new THREE.Color(c); }   // a screen colour kept as it is (fog, sky, halos are mixed after tone mapping)
  var reduced = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);

  /* ---------- lights that come on: bulbs (with a halo) and pools of light, in named groups ---------- */
  var BULBS = [], GROUPS = {}, WARM = '#ffbe72', CANDLE = '#ffa85a', PALE = '#ffe3b0';
  function group(name) { return GROUPS[name] || (GROUPS[name] = { name: name, on: false, t: 0, bulbs: [], pools: [], max: 0, level: 0, done: true }); }
  // a bulb: big ones are lantern and lamp globes; d is its delay (s) when the group comes on; flick: a candle
  function bulb(x, y, z, big, g, col, o) {
    o = o || {}; var c = lin(col), d2 = disp(col), k = o.k || 1.7;
    var b = { x: x, y: y, z: z, big: !!big, s: o.s || (big ? 0.085 : 0.042), on: [c.r * k, c.g * k, c.b * k], dc: [d2.r, d2.g, d2.b], g: g, d: o.d || 0, flick: !!o.flick,
      halo: o.halo != null ? o.halo : !!big, hs: o.hs || (big ? 0.8 : 0.3), lv: -1, idx: -1, hidx: -1, seed: BULBS.length, lamp: !!o.lamp };
    BULBS.push(b); var G = group(g); G.bulbs.push(b); if (b.d > G.max) G.max = b.d; return b;
  }
  function pool(x, z, R, col, k, g) { var c = lin(col); group(g).pools.push({ x: x, z: z, R: R, r: c.r * k, gg: c.g * k, b: c.b * k }); }
  var WIRES = [];   // line segments for every wire and string: [x, y, z, x, y, z, ...]
  // a hanging string from a to b: a sagging curve, with a bulb every `every` m (none if 0)
  function string(ax, ay, az, bx, by, bz, sag, every, g, cols, d0, speed) {
    var len = Math.hypot(bx - ax, bz - az), n = Math.max(2, Math.ceil(len / 0.25)), px = ax, py = ay, pz = az, q;
    function at(t) { return [lerp(ax, bx, t), lerp(ay, by, t) - sag * 4 * t * (1 - t), lerp(az, bz, t)]; }
    for (q = 1; q <= n; q++) { var p = at(q / n); WIRES.push(px, py, pz, p[0], p[1], p[2]); px = p[0]; py = p[1]; pz = p[2]; }
    if (every > 0) { var nb = Math.max(1, Math.round(len / every)); for (q = 0; q < nb; q++) { var t = (q + 0.5) / nb, p2 = at(t); bulb(p2[0], p2[1] - 0.06, p2[2], false, g, cols[q % cols.length], { d: (d0 || 0) + t * len / (speed || 7), halo: true, hs: 0.3 }); } }
    return at;
  }

  /* ---------- how it is drawn ----------
     Everything solid goes into the garden's own batch (B) and its leaves into B.leaf, made with the shared parts of
     parts.js, plants.js and places.js. Four things have batches of their own: the crowns of the trees that empty (each
     leaf card folds away in its turn), the windows (they come on in waves), the clear glass of the lamps (GLS) and the
     people of the lantern walk. */
  var KT = null, tone = null, IRONG = '#26382e', IRONB = '#2b2a28', OAK = '#6f5136', OAK2 = '#5c412a', GILT = '#d9b24a', GLS = null;   // (KT and tone: the shared parts, there once every script has loaded)
  // what one Builder holds, turned by ry and set down at (x, y, z) in another
  function put(src, dst, ry, x, y, z) {
    var P = src.p, N = src.n, n = P.length, a = new Array(n), b = new Array(n), cs = Math.cos(ry), sn = Math.sin(ry);
    for (var i = 0; i < n; i += 3) { a[i] = x + P[i] * cs + P[i + 2] * sn; a[i + 1] = y + P[i + 1]; a[i + 2] = z - P[i] * sn + P[i + 2] * cs; b[i] = N[i] * cs + N[i + 2] * sn; b[i + 1] = N[i + 1]; b[i + 2] = -N[i] * sn + N[i + 2] * cs; }
    dst.raw(a, b, src.c, src.u, src.l);
  }

  /* ---------- trees: wood in the garden's batch, every crown in one mesh of its own ---------- */
  // the clumps of leaves a crown is made of: spread evenly through an egg. w: how full the tree still is when it goes
  function lumpsOf(t) {
    var K = KINDS[t.kind], r = WR.rng(5000 + t.k * 131), n = K.lumps, L = [], i;
    for (i = 0; i < n; i++) {
      var u = (i + 0.5) / n, y = 1 - 2 * u, phi = i * 2.39996 + r() * 0.6, rad = Math.sqrt(Math.max(0, 1 - y * y)), d = 0.46 + r() * 0.26;
      var ly = y * 0.92 * d + 0.06; if (t.kind === 'apple' && ly < -0.28) ly = -0.28 + (ly + 0.28) * 0.3;
      L.push({ x: t.x + Math.cos(phi) * rad * d * t.R, y: t.cy + ly * t.RY, z: t.z + Math.sin(phi) * rad * d * t.R, r: (0.33 + r() * 0.15) * t.R, w: r(), c: K.crown[(r() * K.crown.length) | 0] });
    }
    return L;
  }
  // a trunk with spreading roots, boughs to the farthest clumps, a branch off the nearest bough to every other one, and twigs
  function treeWood(B, t) {
    var K = KINDS[t.kind], r = WR.rng(7000 + t.k * 53), fine = WR.fine, s = t.s, tr = t.tr, bark = K.bark, limb = KT.limb, k, q, seg = fine ? 12 : 6, low = t.kind === 'apple';
    var lx = (r() - 0.5) * (low ? 0.5 : 0.3) * s, lz = (r() - 0.5) * (low ? 0.5 : 0.3) * s, top = t.H + t.RY * 0.35, fork = t.H * (low ? 0.72 : 0.62);
    function axis(y) { var f = clamp(y / top, 0, 1); return [t.x + lx * (f + 0.25 * Math.sin(f * 5)), y, t.z + lz * (f + 0.25 * Math.cos(f * 4) - 0.25)]; }
    var T = [[-0.12, 1.16], [0.03, 1.02], [0.22 * s, 0.80], [t.H * 0.3, 0.68], [t.H * 0.6, 0.62], [t.H, 0.50], [lerp(t.H, top, 0.5), 0.32], [top, 0.14]];
    limb(B, T.map(function (p) { var a = axis(Math.max(0, p[0])); return [a[0], p[0], a[2], p[1] * tr]; }), 0, 0, bark, seg);
    if (fine) for (k = 0; k < 6; k++) { var a = k / 6 * 6.283 + r() * 0.6, d = tr * (1.75 + r() * 0.6), c = Math.cos(a), e = Math.sin(a); limb(B, [[t.x + c * tr * 0.42, 0.42 * s, t.z + e * tr * 0.42, tr * 0.30], [t.x + c * tr * 0.92, 0.13 * s, t.z + e * tr * 0.92, tr * 0.26], [t.x + c * d, -0.05, t.z + e * d, tr * 0.09]], 0, 0, bark, 7); }
    // the boughs go to the clumps that lie farthest out, spaced round the tree
    var rest = t.lumps.slice(), main = [], bough = [];
    for (k = 0; k < K.limbs; k++) { var want = k / K.limbs * 6.283 + 0.4, best = -1e9, bi = 0; rest.forEach(function (L, i) { var dx = L.x - t.x, dz = L.z - t.z, sc = Math.hypot(dx, dz) / t.R + 0.9 * Math.cos(Math.atan2(dz, dx) - want) + 0.12 * (L.y - t.cy) / t.RY; if (sc > best) { best = sc; bi = i; } }); main.push(rest.splice(bi, 1)[0]); }
    function branch(from, L, r0, r1, sg) { var P = [], j, n = fine ? 4 : 2, up = 0.16 * Math.hypot(L.x - from[0], L.z - from[2]); for (j = 0; j <= n; j++) { var f = j / n; P.push([lerp(from[0], L.x, f) + (r() - 0.5) * 0.1 * (f && f < 1 ? 1 : 0), lerp(from[1], L.y, f) - up * Math.sin(f * 3.14), lerp(from[2], L.z, f) + (r() - 0.5) * 0.1 * (f && f < 1 ? 1 : 0), lerp(r0, r1, Math.pow(f, 0.8))]); } limb(B, P, 0, 0, bark, sg); return P; }
    main.forEach(function (L, i) { bough.push(branch(axis(lerp(fork, t.H * 1.02, i / K.limbs)), L, tr * 0.42, tr * 0.10, fine ? 8 : 5)); });
    rest.forEach(function (L) {
      var P = null, bd = 1e9; bough.forEach(function (b) { b.forEach(function (p, j) { if (!j) return; var d2 = Math.hypot(p[0] - L.x, (p[1] - L.y) * (p[1] > L.y ? 1.8 : 1), p[2] - L.z); if (d2 < bd) { bd = d2; P = p; } }); });
      var ax = axis(Math.min(top, Math.max(t.H, L.y - 0.4))), da = Math.hypot(ax[0] - L.x, ax[1] - L.y, ax[2] - L.z); if (da < bd) P = [ax[0], ax[1], ax[2], tr * 0.2];
      bough.push(branch(P, L, Math.min(P[3] * 0.8, tr * 0.24), tr * 0.05, fine ? 5 : 3));
    });
    // a twig down to every apple
    if (fine) APPLES.forEach(function (a) { if (a.t !== t) return; var P = null, bd = 1e9; bough.forEach(function (b) { b.forEach(function (p, j) { var d2 = Math.hypot(p[0] - a.x, p[1] - a.y - 0.3, p[2] - a.z); if (j && d2 < bd) { bd = d2; P = p; } }); }); var y = a.y + 0.055; limb(B, [[P[0], P[1], P[2], 0.016], [lerp(P[0], a.x, 0.6), lerp(P[1], y, 0.4) + 0.05, lerp(P[2], a.z, 0.6), 0.011], [a.x, y + 0.10, a.z, 0.007], [a.x, y - 0.02, a.z, 0.004]], 0, 0, bark, 4); });
    if (fine) t.lumps.forEach(function (L) { for (q = 0; q < 3; q++) { var a = r() * 6.283, h = 0.2 + r() * 0.7, l = L.r * (0.42 + r() * 0.30), c2 = Math.cos(a), s2 = Math.sin(a); limb(B, [[L.x, L.y, L.z, tr * 0.05], [L.x + c2 * l * 0.5, L.y + h * l * 0.4, L.z + s2 * l * 0.5, tr * 0.032], [L.x + c2 * l, L.y + h * l * 0.75, L.z + s2 * l, 0.004]], 0, 0, bark, 3); } });
  }
  /* Every crown in one mesh of leaf cards. Each corner knows its card's middle and how full the tree is when that card
     goes (aLump), and its tree (aTree). About one card in 25 never goes, so a bare tree keeps a few last leaves. */
  function crownGeometry() {
    var C = new WR.Builder(), lump = [], tree = [], fine = WR.fine, cc = new THREE.Color(), q;
    TREES.forEach(function (t) {
      var r = WR.rng(5600 + t.k * 91), K = KINDS[t.kind], leafy = t.kind === 'maple' || t.kind === 'sycamore' || t.kind === 'chestnut';
      t.lumps.forEach(function (L, li) {
        var n = Math.round((fine ? 34 : 9) * L.r * L.r / 0.8) + 6, sz = (fine ? 0.58 : 1.05) * Math.pow(L.r, 0.45), lc = lin(L.c), lc2 = lin(K.crown[(li + 1) % K.crown.length]), j;
        for (j = 0; j < n; j++) {
          var h = 1 - 2 * (j + 0.5) / n, rad = Math.sqrt(1 - h * h), a = j * 2.39996 + r() * 0.7, f = 0.62 + 0.42 * r(), dx = Math.cos(a) * rad, dz = Math.sin(a) * rad, x = L.x + dx * L.r * f, y = L.y + h * L.r * 0.82 * f, z = L.z + dz * L.r * f;
          // lit as one soft crown: brighter on top and outside, darker within
          var ox = x - t.x, oy = (y - t.cy) * (t.R / t.RY), oz = z - t.z, ol = Math.hypot(ox, oy, oz) || 1, depth = clamp(ol / t.R, 0, 1.1), li2 = (0.40 + 0.34 * (h * 0.5 + 0.5) + 0.34 * depth * depth + 0.16 * clamp(oy / t.R, -1, 1)) * (0.82 + 0.36 * r());
          cc.copy(lc).lerp(lc2, r() * 0.55).multiplyScalar(li2);
          C.card(x, y, z, dx * 0.45 + ox / ol * 0.65, h * 0.45 + oy / ol * 0.65 + 0.1, dz * 0.45 + oz / ol * 0.65, sz * (0.75 + 0.5 * r()), cc, r() < (leafy ? 0.75 : 0.35) ? 'broad' : 'twig', r);
          keep(x, y, z, r() < 0.04 ? -1 : 0.05 + 0.9 * clamp(0.3 * L.w + 0.7 * r(), 0, 1));
        }
      });
      // a few leaves by every apple
      APPLES.forEach(function (a) { if (a.t !== t) return; for (var j = 0; j < 4; j++) { var x = a.x + (r() - 0.5) * 0.18, y = a.y + 0.12 + r() * 0.16, z = a.z + (r() - 0.5) * 0.18; cc.copy(lin(K.crown[j % K.crown.length])).multiplyScalar(0.6 + 0.3 * r()); C.card(x, y, z, r() - 0.5, 0.5, r() - 0.5, 0.26 + 0.12 * r(), cc, 'twig', r); keep(x, y, z, 0.05 + 0.25 * r()); } });
      function keep(x, y, z, w) { for (q = 0; q < 6; q++) { lump.push(x, y, z, w); tree.push(t.k); } }
    });
    var g = C.geometry(); g.setAttribute('aLump', new THREE.Float32BufferAttribute(lump, 4)); g.setAttribute('aTree', new THREE.Float32BufferAttribute(tree, 1)); g.computeBoundingSphere(); return g;
  }
  // apples: a few in every apple tree; they fall when it is shaken (to spots worked out from the tree's number)
  var APPLES = [];
  function makeApples() { APPLES.length = 0; TREES.forEach(function (t) { if (t.kind !== 'apple') return; var r = WR.rng(8100 + t.k * 7);
    for (var q = 0; q < 6; q++) { var a = r() * 6.283, rr = (0.45 + r() * 0.4) * t.R, ga = a + (r() - .5) * 0.6, gr = t.tr + 0.35 + r() * 0.9;
      APPLES.push({ t: t, x: t.x + Math.cos(a) * rr, y: t.cy - t.RY * (0.1 + r() * 0.45), z: t.z + Math.sin(a) * rr, gx: t.x + Math.cos(ga) * gr, gz: t.z + Math.sin(ga) * gr, red: r() < 0.6, st: 0, ft: 0 }); } }); }
  // one apple, its middle at (x, y, z)
  function apple(B, x, y, z, s, color, seg) {
    B.as('paint').turn((seg ? [[0, -0.85], [0.62, -0.70], [0.98, 0.1], [0.74, 0.74], [0.2, 0.80], [0, 0.6]] : [[0, -0.72], [0.30, -0.90], [0.62, -0.70], [0.93, -0.12], [0.98, 0.22], [0.78, 0.70], [0.42, 0.86], [0.16, 0.76], [0, 0.56]]).map(function (p) { return [p[0] * s, p[1] * s]; }), x, y, z, color, seg || (WR.fine ? 12 : 7));
    if (!seg || seg > 6) B.as('timber').rod(x, y + s * 0.6, z, x + s * 0.12, y + s * 1.25, z, s * 0.05, s * 0.06, '#4a3422', seg ? 3 : 4); B.as();
  }

  /* ---------- buildings ---------- */
  // a two-storey cottage built facing -z, then turned (face: 0 -z, 1 +x, 2 +z, 3 -x) and put at (cx, cz). WB takes its windows
  function cottage(B, WB, c, k) {
    var w = c[2], d = c[3], st = COT_STYLE[c[5]], r = WR.rng(9300 + k * 17), L = new WR.Builder(), hw = w / 2, hd = d / 2, eave = 4.1, ridge = 6.2 + r() * 0.5, ov = 0.34, sl = (ridge - eave) / hd, y0 = eave - sl * ov, S = st.surf, fine = WR.fine, i, q; L.panes = WB && new WR.Builder(); L.leaf = B.leaf && new WR.Builder();
    var F = KT.faces(L, -hw, hw, -hd, hd), dx = (r() - 0.5) * w * 0.25, du = hw - dx, ww = 0.86, wh = 1.02, off = hw * 0.6, front = [], back = [], hid = L.plain = k > 4;   // hid: behind a tall wall, so only what shows over it needs its small parts
    [hw - off, hw + off].forEach(function (u) { if (Math.abs(u - du) > 0.95) front.push([u - ww / 2, 1.06, u + ww / 2, 1.06 + wh]); front.push([u - 0.40, 2.74, u + 0.40, 3.62]); }); if (!hid) back.push([hw - ww / 2, 1.06, hw + ww / 2, 1.06 + wh], [hw - off - 0.4, 2.74, hw - off + 0.4, 3.62], [hw + off - 0.4, 2.74, hw + off + 0.4, 3.62]);
    L.as(S); F[0].wall(0, 0, w, eave, front.concat([[du - 0.5, 0, du + 0.5, 2.14]]), 0.12, st.wall); L.as(S); F[2].wall(0, 0, w, eave, back, 0.12, st.wall); L.as(S); [1, 3].forEach(function (n) { F[n].quad(0, 0, d, eave, 0, st.wall); });
    [[front, F[0]], [back, F[2]]].forEach(function (p, side) { p[0].forEach(function (h, n) {
      var dark = r() < 0.18; p[1].window(h[0], h[1], h[2] - h[0], h[3] - h[1], { frame: st.trim, bars: 1, rails: n % 2 || side ? 1 : 2, seed: 0.13 + ((k * 7 + n * 3 + side) % 17) / 19, lit: dark ? 0 : 0.72 + r() * 0.28 });
      if (S === 'render') return; L.as(S === 'brick' ? 'brick' : 'stone'); p[1].box(h[0] - 0.12, h[3], h[2] + 0.12, h[3] + 0.2, -0.02, 0.022, S === 'brick' ? tone(st.wall, 1.15) : '#cfc4aa'); L.as();
    }); });
    // shutters or window boxes, a foot of darker stone, stones up the corners, gutters
    if (fine) front.forEach(function (h, n) { if (st.shut) { L.as('paint'); [[h[0] - 0.40, h[0] - 0.04], [h[2] + 0.04, h[2] + 0.40]].forEach(function (e) { if (Math.abs((e[0] + e[1]) / 2 - du) < 0.72 && h[1] < 2) return; F[0].box(e[0], h[1] - 0.03, e[1], h[3] + 0.03, 0.004, 0.045, st.shut); for (q = 0; q < 8; q++) F[0].box(e[0] + 0.045, h[1] + 0.03 + q * (h[3] - h[1]) / 8, e[1] - 0.045, h[1] + 0.03 + (q + 0.62) * (h[3] - h[1]) / 8, 0.04, 0.056, tone(st.shut, 0.82), 0); }); L.as(); }
      else if (n % 3 !== 2) { L.as('timber'); F[0].box(h[0] - 0.05, h[1] - 0.26, h[2] + 0.05, h[1] - 0.09, 0.03, 0.22, '#6b4a30'); L.as(); for (q = 0; q < 3; q++) { var fp = F[0].at(h[0] + 0.14 + q * 0.29, h[1] - 0.04, 0.13); KT.flowers(L, fp[0], fp[1], fp[2], 0.15, 0.12, 0.12, [['#c8452a', '#e08a32'], ['#e9e2d2', '#c25a7a'], ['#d9a32e', '#b8442f']][(n + q + k) % 3], 5); } } });
    L.as('stone'); [[0, du - 0.56], [du + 0.56, w]].forEach(function (e) { F[0].box(e[0] - (e[0] ? 0 : 0.05), 0, e[1] + (e[1] === w ? 0.05 : 0), 0.4, -0.03, 0.05, st.base); }); [1, 2, 3].forEach(function (n) { F[n].box(-0.05, 0, F[n].len + 0.05, 0.4, -0.03, 0.05, st.base); });
    if (fine && S !== 'render') [[-hw, -hd, 1, 1], [hw, -hd, -1, 1], [-hw, hd, 1, -1], [hw, hd, -1, -1]].forEach(function (e) { KT.quoins(L, e[0], e[1], e[2], e[3], hid ? 1.68 : 0.42, eave - 0.06, S === 'brick' ? '#cdbfa2' : '#c9bd9f'); });
    KT.roof(L, -hw - ov, -hd - ov, hw + ov, hd + ov, y0, ridge - y0, 'x', { surf: st.roofSurf || 'slate', color: st.roof, color2: tone(st.roof, 0.94), board: st.roofSurf ? '#7d6a42' : st.trim, ridge: st.ridge, t: st.roofSurf ? 0.26 : 0.09, gable: { color: st.wall, surf: S, x0: -hw, x1: hw, z0: -hd, z1: hd } });
    if (st.roofSurf) { L.as('straw'); for (i = 0; i < 9; i++) { var xa = -hw - ov + i * (w + 2 * ov) / 9; L.rod(xa, ridge + 0.27, 0, xa + (w + 2 * ov) / 9 - 0.01, ridge + 0.27, 0, 0.16, 0.15, tone('#a58d55', 0.86 + 0.24 * ((i * 5) % 7) / 7), 9); } L.as(); }
    // a small window high in each gable
    if (fine) [1, 3].forEach(function (n) { var f = F[n], u = d / 2; f.pane(u - 0.26, eave + 0.32, 0.52, 0.6, 0.012, 0.4 + k * 0.03 + n * 0.1, r() < 0.5 ? 0.85 : 0, 0); L.as('paint'); [[-0.31, 0.27, -0.25, 0.97], [0.25, 0.27, 0.31, 0.97], [-0.25, 0.91, 0.25, 0.97], [-0.012, 0.3, 0.012, 0.93], [-0.25, 0.61, 0.25, 0.63]].forEach(function (e) { f.box(u + e[0], eave + e[1], u + e[2], eave + e[3], 0, 0.045, st.trim); }); L.as('stone'); f.box(u - 0.37, eave + 0.20, u + 0.37, eave + 0.27, 0, 0.09, '#c4baa4'); L.as(); });
    var chx = (r() < 0.5 ? -1 : 1) * hw * 0.62; KT.chimney(L, chx, 0.3, ridge - 1.6, ridge + 0.95, 0.7, 0.56, st.chim, 2); if (w > 4.9) KT.chimney(L, -Math.sign(chx) * (hw - 0.42), 0.1, ridge - 1.4, ridge + 0.75, 0.52, 0.52, st.chim, 1);
    // the door, with a light in it, under a small tiled hood on brackets
    F[0].door(du - 0.44, 0.14, 0.88, 1.94, st.door, { frame: st.trim, planks: S === 'rubble' }); F[0].pane(du - 0.2, 1.52, 0.4, 0.34, -0.070, 0.7, 0.95, 0); L.as('stone').bar(dx - 0.62, 0, -hd - 0.42, dx + 0.62, 0.13, -hd + 0.12, '#b3a991');
    L.as('timber'); [-0.62, 0.62].forEach(function (s) { L.rod(dx + s, 1.92, -hd - 0.02, dx + s, 2.36, -hd - 0.56, 0.032, 0.032, OAK2, 5).bar(dx + s - 0.035, 2.36, -hd - 0.66, dx + s + 0.035, 2.43, -hd, OAK2); }); KT.lean(L, dx - 0.78, dx + 0.78, -hd - 0.74, -hd, 2.74, 2.42, '-z', st.roofSurf ? '#7a4c38' : st.roof, 'slate', 0.05);
    if (L.leaf && r() < 0.6) { var cw = 1.2 + r() * 0.8, side = r() < 0.5; KT.climber(L, side ? hw - 0.05 : -hw + cw + 0.05, 0.3, -hd, -1, 0, cw, 2.6 + r() * 0.8, ['creeper', 'rose', 'ivy'][k % 3], 900 + k); }
    if (L.leaf && !hid) for (i = 0; i < 3; i++) { var bx = (i - 1) * w * 0.4 + (r() - 0.5) * 0.4; if (Math.abs(bx - dx) > 0.8) KT.flowers(L, bx, 0.28, -hd - 0.38, 0.34, 0.32, 0.28, [['#d98a2b', '#e2b53c'], ['#b06a9a', '#e8dcd0'], ['#b8442f', '#d9772a']][(i + k) % 3], 6); }
    var ry = [0, -Math.PI / 2, Math.PI, Math.PI / 2][c[4]]; put(L, B, ry, c[0], 0, c[1]); if (L.leaf) put(L.leaf, B.leaf, ry, c[0], 0, c[1]); if (L.panes) put(L.panes, WB, ry, c[0], 0, c[1]);
  }
  // whitewash and thatch, brick and slate, stone and clay tiles
  var COT_STYLE = [
    { wall: '#ebe2cd', surf: 'render', base: '#5d564c', roof: '#a08a56', roofSurf: 'straw', ridge: '#94804c', chim: '#9a5a40', door: '#3e5a4a', trim: '#f4efe2', shut: '#4a6b5a' },
    { wall: '#a86248', surf: 'brick', base: '#8d8371', roof: '#535862', ridge: '#7d4a35', chim: '#a05a42', door: '#6a2e2a', trim: '#efe6d2' },
    { wall: '#bfae8a', surf: 'rubble', base: '#8f8468', roof: '#8c5640', ridge: '#7a4630', chim: '#a08c68', door: '#2f4a66', trim: '#f2ead8' }
  ];
  // [x, z, width, depth, facing, style]: round the walls of the green, the fair and the orchard, and on the lane
  var COTS = [[-9, 11, 4.6, 4.2, 1, 0], [-16.5, 11.6, 5.2, 4.2, 0, 1], [-7, 22.6, 5, 4.2, 0, 2], [5.2, 23, 5.4, 4.2, 0, 1], [12, 22.4, 4.6, 4.0, 0, 0],
    [-17, -29.6, 5.4, 4.4, 2, 2], [-9, -30, 4.8, 4.2, 2, 0], [-1, -29.6, 5.2, 4.4, 2, 1], [6.6, -30, 4.6, 4.2, 2, 2],
    [-28.2, -17, 5, 4.2, 1, 1], [-28.6, -6, 4.6, 4.2, 1, 0], [-27.8, 4, 5, 4.2, 1, 2], [13.2, -4, 4.8, 4.2, 3, 0], [13.6, -15, 5.2, 4.4, 3, 1]];

  /* The church behind the churchyard's east wall: a tower with buttresses, a belfry and battlements (its west door,
     west window and clock face the churchyard), a nave of pointed windows, a north porch and a lower chancel. CW takes
     its stained glass. */
  var CLOCKS = [];   // the clock's hands, one pair a face: they turn with the evening
  function church(B, CW, scene) {
    var st = '#b3a78d', st2 = '#c4b99f', slate = '#535965', fine = WR.fine, x = TOWER.x, z = TOWER.z, panes = B.panes, k, q, i; B.panes = CW;
    var T = KT.faces(B, x - 1.5, x + 1.5, z - 1.5, z + 1.5), bel = [1.12, 7.9, 1.88, 9.7];
    [0, 1, 2].forEach(function (n) { B.as('ashlar'); T[n].wall(0, 0, 3, 11, [bel], 0.3, st); belfry(T[n], bel); });
    var wb = [1.16, 7.5, 1.84, 8.86], w = T[3]; B.as('ashlar'); w.wall(0, 0, 3, 11, [[0.86, 0, 2.14, 2.85], [1.08, 3.9, 1.92, 6.3], wb], 0.3, st); belfry(w, wb);
    w.lancet(1.08, 3.9, 0.84, 2.4, { color: st, trim: st2, deep: 0.26, kind: 2, seed: 0.31, lit: 0.95 }); B.as('timber'); for (k = 0; k < 7; k++) w.box(0.86 + k * 0.183, 0.12, 0.86 + (k + 1) * 0.183 - 0.006, 2.85, -0.28, -0.24, tone('#5e4129', 0.85 + 0.3 * ((k * 5) % 7) / 7)); B.as('metal'); [0.7, 1.75].forEach(function (y) { [0.88, 1.52].forEach(function (u) { w.box(u, y, u + 0.6, y + 0.05, -0.24, -0.225, IRONB); }); }); w.lancetFill(0.86, 0, 1.28, 2.85, 0.28, st, st2);
    B.as('stone'); w.box(0.6, 0, 2.4, 0.12, -0.28, 0.42, '#a59b84');
    function belfry(f, h) {   // louvres in a pointed opening
      B.as('paint'); f.box(h[0], h[1], h[2], h[3], -0.31, -0.29, '#171412', 0); B.as('timber'); for (k = 0; k < (fine ? 8 : 4); k++) { var y = h[1] + 0.06 + k * (h[3] - h[1] - 0.2) / (fine ? 8 : 4), a = f.at(h[0], y, -0.05), b = f.at(h[2], y, -0.05), c = f.at(h[2], y + 0.13, -0.24), e = f.at(h[0], y + 0.13, -0.24); B.face(a, b, c, e, f.nx, 1, f.nz, '#6d6252'); }
      f.lancetFill(h[0], h[1], h[2] - h[0], h[3] - h[1], 0.28, st, st2);
    }
    // courses, a stepped buttress each side of every corner, battlements and pinnacles
    function ring(y, h, o, c) { B.as('stone').bar(x - 1.5 - o, y, z - 1.5 - o, x + 1.5 + o, y + h, z + 1.5 + o, c || st2); }
    ring(0, 0.5, 0.14, st); ring(0.5, 0.1, 0.09); ring(3.4, 0.12, 0.07); ring(7.1, 0.14, 0.08); ring(10.82, 0.24, 0.12);
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (c) { [0, 1].forEach(function (ax) { [[0, 3.3, 0.52], [3.3, 6.7, 0.34], [6.7, 8.6, 0.2]].forEach(function (b) {
      var u = c[ax ? 1 : 0] * 1.27, v0 = 1.5, v1 = 1.5 + b[2], s = c[ax ? 0 : 1], hw = 0.23; function bar(y0, y1, va, vb, col, cut) { if (ax) B.bar(x + s * va, y0, z + u - hw, x + s * vb, y1, z + u + hw, col, cut); else B.bar(x + u - hw, y0, z + s * va, x + u + hw, y1, z + s * vb, col, cut); }
      B.as('ashlar'); bar(b[0], b[1] - 0.2, v0, v1, st); B.as('stone'); bar(b[1] - 0.22, b[1] - 0.12, v0, v1 + 0.03, st2); bar(b[1] - 0.12, b[1] - 0.03, v0, lerp(v0, v1, 0.6), st2); }); }); });
    [[-1.5, -1.36, 1.5, -1.36], [-1.5, 1.36, 1.5, 1.36], [-1.36, -1.5, -1.36, 1.5], [1.36, -1.5, 1.36, 1.5]].forEach(function (e) { KT.battlements(B, x + e[0], z + e[1], x + e[2], z + e[3], 11.05, 0.55, 0.28, 0.5, 0.84, st, 'ashlar', function (a, b) { return Math.abs(Math.abs(a - x) - Math.abs(b - z)) < 0.35 && Math.abs(a - x) > 1; }); });
    B.as('ashlar').bar(x - 1.5, 11.04, z - 1.5, x + 1.5, 11.3, z + 1.5, st);
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (c) { var px = x + c[0] * 1.38, pz = z + c[1] * 1.38; B.as('ashlar').box(px, 11.75, pz, 0.42, 1.4, 0.42, st).as('stone').box(px, 12.48, pz, 0.54, 0.09, 0.54, st2); B.turn([[0.27, 0], [0.18, 0.35], [0.05, 1.05], [0.07, 1.1], [0.03, 1.18], [0, 1.24]], px, 12.52, pz, st2, 8); if (fine) for (k = 0; k < 12; k++) { var a = (k % 4) * 1.5708 + 0.785, h = 0.18 + ((k / 4) | 0) * 0.27, r = 0.25 - h * 0.2; B.ball(px + Math.cos(a) * r, 12.52 + h, pz + Math.sin(a) * r, 0.05, 0.05, 0.05, st2, 6); } });
    B.as('slate').turn([[1.3, 0], [0, 1.0]], x, 11.3, z, '#6a7078', 4 * (fine ? 2 : 1)).as('metal').rod(x, 12.2, z, x, 14.3, z, 0.035, 0.02, IRONB, 6).rod(x - 0.42, 13.5, z, x + 0.42, 13.5, z, 0.014, 0.014, IRONB, 4).rod(x, 13.5, z - 0.42, x, 13.5, z + 0.42, 0.014, 0.014, IRONB, 4);
    // a gilded cockerel turns on the vane
    B.as('metal').ball(x, 14.02, z, 0.07, 0.07, 0.07, GILT, 9); B.as('paint'); [[[-0.05, 0], [0.12, 0], [0.2, 0.16], [0.02, 0.2]], [[0.12, 0.02], [0.4, 0.2], [0.38, 0.36], [0.18, 0.18]], [[0.02, 0.14], [-0.1, 0.14], [-0.17, 0.38], [-0.08, 0.42]], [[-0.17, 0.32], [-0.26, 0.31], [-0.17, 0.37], [-0.15, 0.36]], [[-0.17, 0.38], [-0.08, 0.4], [-0.07, 0.48], [-0.16, 0.46]]].forEach(function (p) { var P = p.map(function (e) { return [x + 0.01, 14.12 + e[1], z + e[0]]; }); B.face(P[0], P[1], P[2], P[3], -1, 0, 0, GILT); });
    clock(scene, w, 1.5, 9.86, 0.66); clock(scene, T[0], 1.5, 10.28 - 0.0, 0.42);
    B.as('stone'); [[w, 9.86, 0.70], [T[0], 10.28, 0.46]].forEach(function (c) { var P = [], n = fine ? 28 : 14; for (k = 0; k <= n; k++) { var a = k / n * 6.2832; P.push(c[0].at(1.5 + Math.cos(a) * c[2], c[1] + Math.sin(a) * c[2], 0.03)); } if (fine) B.pipe(P, 0.055, st2, 6); });
    // the nave, with a window and a buttress in each bay
    var N = KT.faces(B, 8.2, 18, 9.3, 13.7), sw = [1.2, 3.6, 6.0, 8.4], nw = [0.55, 2.55, 4.75], ho = [], hn = [];
    sw.forEach(function (u) { ho.push([u - 0.42, 1.8, u + 0.42, 4.5]); }); nw.forEach(function (u) { hn.push([u - 0.42 + 0.1, 1.8, u + 0.42 + 0.1, 4.5]); });
    B.as('ashlar'); N[2].wall(0, 0, 9.8, 5.5, ho, 0.26, st); B.as('ashlar'); N[0].wall(0, 0, 9.8, 5.5, hn, 0.26, st); B.as('ashlar'); N[1].quad(0, 0, 4.4, 5.5, 0, st);
    ho.forEach(function (h, n) { N[2].lancet(h[0], h[1], 0.84, 2.7, { color: st, trim: st2, deep: 0.24, kind: 2, seed: 0.12 + n * 0.23, lit: 0.95 }); }); hn.forEach(function (h, n) { N[0].lancet(h[0], h[1], 0.84, 2.7, { color: st, trim: st2, deep: 0.24, kind: 2, seed: 0.21 + n * 0.23, lit: 0.95 }); });
    [[N[2], [0.15, 2.4, 4.8, 7.2, 9.6]], [N[0], [0.15, 1.65, 3.7, 5.9, 9.4]]].forEach(function (p) { p[1].forEach(function (u) { B.as('ashlar'); p[0].box(u - 0.2, 0, u + 0.2, 2.6, 0, 0.5, st); p[0].box(u - 0.2, 2.6, u + 0.2, 4.4, 0, 0.3, st); B.as('stone'); p[0].box(u - 0.23, 2.56, u + 0.23, 2.68, 0, 0.53, st2); p[0].box(u - 0.23, 4.36, u + 0.23, 4.48, 0, 0.33, st2); }); B.as('stone'); p[0].box(0, 0, 9.8, 0.45, 0, 0.09, st); p[0].box(0, 5.32, 9.8, 5.46, 0, 0.08, st2); });
    KT.roof(B, 8.2, 8.95, 18.3, 14.05, 5.0, 3.75, 'x', { color: slate, board: '#8d8371', ridge: '#7b7466', gable: { color: st, surf: 'ashlar', x0: 8.2, x1: 18, z0: 9.3, z1: 13.7 } });
    // the porch, its gable to the north
    var P1 = KT.faces(B, 9.95, 12.05, 8.1, 9.35); B.as('ashlar'); P1[0].wall(0, 0, 2.1, 2.45, [[0.5, 0, 1.6, 2.35]], 0.25, st); P1[0].lancetFill(0.5, 0, 1.1, 2.35, 0.24, st, st2); B.as('ashlar'); [1, 3].forEach(function (n) { P1[n].quad(0, 0, 1.25, 2.45, 0, st); }); B.as('timber'); P1[0].box(0.5, 0.05, 1.6, 2.35, -0.95, -0.9, '#4d3524');
    B.as('stone').bar(10.35, 0, 7.75, 11.65, 0.1, 8.3, '#a59b84'); KT.roof(B, 9.7, 7.9, 12.3, 9.45, 2.2, 1.45, 'z', { color: slate, board: '#6e5a44', ridge: '#7b7466', gable: { color: st, surf: 'ashlar', x0: 9.95, x1: 12.05, z0: 8.1, z1: 9.35 } });
    // the chancel, lower, to the east, with its east window
    var C = KT.faces(B, 18, 22, 9.8, 13.2); B.as('ashlar'); C[0].wall(0, 0, 4, 4.6, [[1.6, 1.5, 2.4, 3.8]], 0.24, st); B.as('ashlar'); C[2].wall(0, 0, 4, 4.6, [[1.6, 1.5, 2.4, 3.8]], 0.24, st); B.as('ashlar'); C[1].wall(0, 0, 3.4, 4.6, [[1.05, 1.5, 2.35, 4.3]], 0.26, st);
    C[0].lancet(1.6, 1.5, 0.8, 2.3, { color: st, trim: st2, kind: 2, seed: 0.77, lit: 0.95 }); C[2].lancet(1.6, 1.5, 0.8, 2.3, { color: st, trim: st2, kind: 2, seed: 0.47, lit: 0.95 }); C[1].lancet(1.05, 1.5, 1.3, 2.8, { color: st, trim: st2, kind: 2, seed: 0.93, lit: 0.95 });
    KT.roof(B, 18, 9.5, 22.3, 13.5, 4.2, 2.85, 'x', { color: slate, board: '#8d8371', ridge: '#7b7466', gable: { color: st, surf: 'ashlar', x0: 18, x1: 22, z0: 9.8, z1: 13.2 } }); B.as('stone'); [22.2, 18.3].forEach(function (e, n) { var y = n ? 8.95 : 7.2; B.bar(e - 0.05, y, 11.44, e + 0.05, y + 0.75, 11.56, st2).bar(e - 0.05, y + 0.42, 11.25, e + 0.05, y + 0.54, 11.75, st2); }); B.as();
    // old stones in the grass between the church and the lane
    [[5.9, 14.6, 0], [7.4, 15.4, 2], [9.2, 14.9, 1], [11.2, 15.5, 3], [13.4, 15.0, 0], [15.6, 15.6, 1], [17.6, 15.1, 2], [6.0, 8.6, 1], [7.6, 7.9, 0], [14.4, 7.8, 3], [16.4, 8.2, 0]].forEach(function (s, n) { headstone(B, s[0], s[1], 0.7 + 0.3 * ((n * 7) % 5) / 5, s[2], 1.5708 + ((n * 3) % 5 - 2) * 0.06, ((n * 5) % 7 - 3) * 0.02, ['#a39a88', '#968e7e', '#aea590'][n % 3]); });
    B.panes = panes;
  }
  // a clock face on a wall: a painted dial that glows once the church is lit, and two gilt hands of its own
  function clock(scene, F, u, y, R) {
    if (!clock.t) { var cv = KT.canvas(256, function (g, n) { var h = n / 2, k; g.fillStyle = '#2c2a2c'; g.fillRect(0, 0, n, n); g.fillStyle = '#efe4c6'; g.beginPath(); g.arc(h, h, h * 0.95, 0, 7); g.fill(); g.strokeStyle = '#2a2420'; g.lineWidth = 4; g.beginPath(); g.arc(h, h, h * 0.91, 0, 7); g.moveTo(h + h * 0.6, h); g.arc(h, h, h * 0.6, 0, 7); g.stroke();
        g.fillStyle = '#2a2420'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 32px Georgia, serif'; for (k = 0; k < 60; k++) { g.save(); g.translate(h, h); g.rotate(k / 60 * 6.2832); g.fillRect(k % 5 ? -1 : -2.5, -h * 0.91, k % 5 ? 2 : 5, 8); if (k % 5 === 0) g.fillText(['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'][k / 5], 0, -h * 0.745); g.restore(); } });
      clock.t = new THREE.CanvasTexture(cv); clock.t.encoding = THREE.sRGBEncoding; clock.t.anisotropy = 4; clock.m = new THREE.MeshLambertMaterial({ map: clock.t, emissiveMap: clock.t, emissive: new THREE.Color(0, 0, 0) });
      var b = new WR.Builder(); b.as('metal'); b.bar(-0.022, -0.16, 0, 0.022, 0.78, 0.02, '#8a6a2a').bar(-0.05, 0.5, 0, 0.05, 0.58, 0.018, '#8a6a2a'); clock.min = b.geometry(); b = new WR.Builder(); b.as('metal'); b.bar(-0.034, -0.12, 0, 0.034, 0.5, 0.02, '#8a6a2a').bar(-0.075, 0.34, 0, 0.075, 0.42, 0.018, '#8a6a2a').disc(0, 0, 0.02, 0, 0, 1, 0.07, 0.04, '#8a6a2a', 12); clock.hr = b.geometry(); clock.sk = WR.surf.skin(); }
    var g = new THREE.Group(), p = F.at(u, y, 0.03), dial = new THREE.Mesh(new THREE.CircleGeometry(1, WR.fine ? 40 : 20), clock.m), mi = new THREE.Mesh(clock.min, clock.sk), hr = new THREE.Mesh(clock.hr, clock.sk); hr.position.z = 0.02; mi.position.z = 0.045; dial.receiveShadow = true; g.add(dial); g.add(hr); g.add(mi); g.position.set(p[0], p[1], p[2]); g.rotation.y = Math.atan2(F.nx, F.nz); g.scale.set(R, R, 1); scene.add(g); CLOCKS.push({ mi: mi, hr: hr });
  }

  /* ---------- lamps ---------- */
  // four panes of glass round a lamp, wider at the top (rb and rt: half its width there)
  function panes(x, y0, y1, z, rb, rt) { [[1, 0], [0, 1], [-1, 0], [0, -1]].forEach(function (d) { var px = -d[1], pz = d[0]; GLS.face([x + d[0] * rb - px * rb, y0, z + d[1] * rb - pz * rb], [x + d[0] * rb + px * rb, y0, z + d[1] * rb + pz * rb], [x + d[0] * rt + px * rt, y1, z + d[1] * rt + pz * rt], [x + d[0] * rt - px * rt, y1, z + d[1] * rt - pz * rt], d[0], 0, d[1], '#ffffff'); }); }
  // a gas lamp's head standing on whatever is under y: a glazed lantern with a vented cap
  function lampHead(B, x, y, z, iron) {
    var k, fine = WR.fine; B.as('metal').turn([[0.05, -0.10], [0.06, -0.04], [0.14, -0.02], [0.15, 0.0], [0, 0.0]], x, y, z, iron, fine ? 12 : 6); for (k = 0; k < 4; k++) { var a = k / 4 * 6.2832 + 0.785, c = Math.cos(a), s = Math.sin(a); B.rod(x + c * 0.155, y, z + s * 0.155, x + c * 0.25, y + 0.40, z + s * 0.25, 0.012, 0.012, iron, 4); }
    [[0.0, 0.11], [0.40, 0.177]].forEach(function (e) { [[1, 0], [0, 1], [-1, 0], [0, -1]].forEach(function (d) { var px = -d[1], pz = d[0], w = e[1]; B.rod(x + d[0] * w - px * w, y + e[0], z + d[1] * w - pz * w, x + d[0] * w + px * w, y + e[0], z + d[1] * w + pz * w, 0.012, 0.012, iron, 4); }); }); panes(x, y + 0.005, y + 0.395, z, 0.11, 0.177);
    // the cap: a square pyramid, a drum with vents and a finial
    [[1, 0], [0, 1], [-1, 0], [0, -1]].forEach(function (d) { var px = -d[1], pz = d[0], w = 0.215, v = 0.07; B.face([x + d[0] * w - px * w, y + 0.40, z + d[1] * w - pz * w], [x + d[0] * w + px * w, y + 0.40, z + d[1] * w + pz * w], [x + d[0] * v + px * v, y + 0.56, z + d[1] * v + pz * v], [x + d[0] * v - px * v, y + 0.56, z + d[1] * v - pz * v], d[0], 1, d[1], tone(iron, 1.1)); });
    B.turn([[0.075, 0], [0.075, 0.05], [0.10, 0.055], [0.10, 0.07], [0.03, 0.12], [0.022, 0.15], [0.045, 0.18], [0.03, 0.22], [0, 0.25]], x, y + 0.55, z, iron, fine ? 12 : 6); B.rod(x, y, z, x, y + 0.13, z, 0.012, 0.012, '#8a7440', 5).as();
  }
  // a street lamp (dark green iron): the light comes on with group g
  function parkLamp(B, x, z, g, h) {
    h = h || 3.0; var fine = WR.fine, k; B.as('metal').turn([[0, 0], [0.17, 0], [0.175, 0.06], [0.15, 0.09], [0.13, 0.36], [0.15, 0.40], [0.15, 0.44], [0.10, 0.50], [0.075, 0.62], [0.085, 0.66], [0.066, 0.70], [0.058, 1.20], [0.074, 1.23], [0.074, 1.27], [0.05, 1.31], [0.038, h - 0.62], [0.06, h - 0.58], [0.06, h - 0.54], [0.034, h - 0.48], [0.03, h - 0.24], [0.05, h - 0.2]], x, 0, z, IRONG, fine ? 16 : 7);
    if (fine) for (k = 0; k < 8; k++) { var a = k / 8 * 6.2832; B.rod(x + Math.cos(a) * 0.068, 0.72, z + Math.sin(a) * 0.068, x + Math.cos(a) * 0.056, 1.18, z + Math.sin(a) * 0.056, 0.009, 0.009, IRONG, 4); }
    B.rod(x - 0.3, h - 0.42, z, x + 0.3, h - 0.42, z, 0.014, 0.014, IRONG, 6).ball(x - 0.3, h - 0.42, z, 0.024, 0.024, 0.024, IRONG, 6).ball(x + 0.3, h - 0.42, z, 0.024, 0.024, 0.024, IRONG, 6).as(); lampHead(B, x, h - 0.14, z, IRONG);
    bulb(x, h + 0.06, z, true, g, WARM, { s: 0.055, hs: 1.1, lamp: true });
  }
  // a small candle lantern hanging from (x, y + 0.24, z): the flame's middle is at y
  function candleLantern(B, x, y, z, s, iron) {
    var k, a = 0.066 * s, t = y + 0.115 * s, b = y - 0.115 * s; B.as('metal'); for (k = 0; k < 4; k++) { var sx = k & 1 ? a : -a, sz = k & 2 ? a : -a; B.rod(x + sx, b, z + sz, x + sx, t, z + sz, 0.006 * s, 0.006 * s, iron, 4); }
    B.box(x, b, z, a * 2.5, 0.016 * s, a * 2.5, iron).box(x, t, z, a * 2.5, 0.014 * s, a * 2.5, iron); [[1, 0], [0, 1], [-1, 0], [0, -1]].forEach(function (d) { var px = -d[1], pz = d[0], w = a * 1.35, v = a * 0.3; B.face([x + d[0] * w - px * w, t, z + d[1] * w - pz * w], [x + d[0] * w + px * w, t, z + d[1] * w + pz * w], [x + d[0] * v + px * v, t + 0.07 * s, z + d[1] * v + pz * v], [x + d[0] * v - px * v, t + 0.07 * s, z + d[1] * v - pz * v], d[0], 1, d[1], tone(iron, 1.15)); });
    B.turn([[a * 0.34, 0], [a * 0.34, 0.02 * s], [a * 0.16, 0.035 * s], [0, 0.035 * s]], x, t + 0.068 * s, z, iron, 6); if (WR.fine) B.add(new THREE.TorusGeometry(0.024 * s, 0.005 * s, 5, 12), iron, x, t + 0.122 * s, z); B.as('paint').turn([[0, 0], [0.026 * s, 0], [0.026 * s, 0.07 * s], [0, 0.072 * s]], x, b + 0.008, z, '#efe2c4', 8).as(); panes(x, b, t, z, a * 0.97, a * 0.97);
  }
  // a shepherd's crook with a candle lantern hanging from it
  function crook(B, x, z, f, g, d) {
    var h = 1.35, hx = x + f * 0.32, P = [[x, h - 0.06, z]], k; B.as('metal').turn([[0, 0], [0.06, 0], [0.05, 0.03], [0.03, 0.06], [0.024, 0.5], [0.034, 0.52], [0.034, 0.55], [0.022, 0.58], [0.02, h - 0.06]], x, 0, z, IRONB, WR.fine ? 9 : 5);
    for (k = 0; k <= 6; k++) { var a = k / 6 * Math.PI; P.push([x + f * (0.16 - Math.cos(a) * 0.16), h + Math.sin(a) * 0.16, z]); } P.push([hx + f * 0.015, h - 0.07, z], [hx + f * 0.05, h - 0.10, z], [hx + f * 0.075, h - 0.06, z], [hx + f * 0.055, h - 0.03, z]); if (WR.fine) B.pipe(P, 0.014, IRONB, 6); else for (k = 0; k < P.length - 4; k++) B.rod(P[k][0], P[k][1], P[k][2], P[k + 1][0], P[k + 1][1], P[k + 1][2], 0.014, 0.014, IRONB, 4);
    B.rod(hx + f * 0.03, h - 0.1, z, hx, h - 0.17, z, 0.005, 0.005, IRONB, 4).as(); candleLantern(B, hx, h - 0.35, z, 1, IRONB);
    bulb(hx, h - 0.352, z, true, g, CANDLE, { s: 0.021, flick: true, hs: 0.55, d: d });
  }

  /* ---------- the fair ---------- */
  var CLOTH = ['#efe3c8', '#dbe2e6', '#e9dcc0', '#f1e2c4'];
  // cloth hanging in folds along a line of points [[x, z], ...] on the ground, from y1 down to y0
  function drape(B, pts, y0, y1, color, fold) {
    var c = lin(color), k, j, n = 0, L = [0], fine = WR.fine, step = fine ? 0.055 : 0.2, rows = fine ? 3 : 1, G = [], amp = fold == null ? 0.026 : fold; for (k = 1; k < pts.length; k++) L.push(n += Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1])); var N = Math.max(2, Math.round(n / step)); B.as('cloth');
    function at(u, v) { var i = 1; while (i < L.length - 1 && L[i] < u) i++; var a = pts[i - 1], b = pts[i], f = clamp((u - L[i - 1]) / (L[i] - L[i - 1]), 0, 1), dx = (b[0] - a[0]) / (L[i] - L[i - 1]), dz = (b[1] - a[1]) / (L[i] - L[i - 1]), w = amp * v * (Math.sin(u * 23) + 0.6 * Math.sin(u * 41 + 1.3) + 0.4 * Math.sin(u * 9)); return [a[0] + (b[0] - a[0]) * f + dz * w, y1 + (y0 - y1) * v - 0.012 * v * Math.sin(u * 5), a[1] + (b[1] - a[1]) * f - dx * w, w]; }
    for (k = 0; k <= N; k++) { var row = []; for (j = 0; j <= rows; j++) row.push(at(k / N * n, j / rows)); G.push(row); }
    function nor(i, j2) { var a = G[Math.max(0, i - 1)][j2], b = G[Math.min(N, i + 1)][j2], dx = b[0] - a[0], dz = b[2] - a[2], l = Math.hypot(dx, dz) || 1; return [dz / l, 0.05, -dx / l]; }
    for (k = 0; k < N; k++) for (j = 0; j < rows; j++) [[k, j], [k + 1, j], [k + 1, j + 1], [k, j], [k + 1, j + 1], [k, j + 1]].forEach(function (q) { var p = G[q[0]][q[1]], m = nor(q[0], q[1]); B.put(p[0], p[1], p[2], m[0], m[1], m[2], c, 0.84 + clamp(p[3] / (amp || 1), -1, 1) * 0.24 * (0.35 + 0.65 * q[1] / rows), q[0] / N * n * 4, p[1] * 4, KT.LAY.cloth); }); B.as();
  }
  // a wicker basket: h high, r across at the rim
  function basket(B, x, y, z, r, h, color) { var k, n = WR.fine ? 3 : 2, P = [[0, 0.01], [r * 0.78, 0.01]]; for (k = 0; k < n; k++) { var a = (k + 0.15) / n, b = (k + 0.85) / n; P.push([r * (0.78 + 0.2 * a) + 0.008, h * a], [r * (0.78 + 0.2 * b) + 0.008, h * b], [r * (0.78 + 0.2 * b) - 0.002, h * (k + 0.98) / n]); } P.push([r * 1.05, h], [r * 1.05, h * 1.08], [r * 0.93, h * 1.08], [r * 0.9, h * 0.7], [0, h * 0.7]); B.as('straw').turn(P, x, y, z, color, WR.fine ? 14 : 9).as(); }
  // a jar of jam: glass with a paper label, a cloth tied over its lid
  function jar(B, x, y, z, s, c, lid) { var n = WR.fine ? 9 : 6; function T(l, q) { B.turn(l.map(function (p) { return [p[0] * s, p[1] * s]; }), x, y, z, q, n); } B.as('paint'); T([[0, 0], [0.036, 0], [0.041, 0.01], [0.041, 0.092], [0.033, 0.11]], c); if (WR.fine) T([[0.0415, 0.028], [0.0422, 0.03], [0.0422, 0.066], [0.0415, 0.068]], '#efe6d0'); B.as('cloth'); T([[0.050, 0.098], [0.040, 0.112], [0.037, 0.118], [0.037, 0.128], [0.028, 0.134], [0, 0.136]], lid); B.as(); }
  function loaf(B, x, y, z, l, r, ry, c) { var g = new THREE.SphereGeometry(1, WR.fine ? 11 : 8, WR.fine ? 7 : 5), m = new THREE.Matrix4().makeRotationY(ry).setPosition(x, y + r * 0.62, z); m.scale(new THREE.Vector3(l, r * 0.8, r)); B.as('render').geo(g, m, c, 0.12, true); g.dispose(); if (WR.fine) for (var k = -1; k < 2; k++) { var u = k * l * 0.42; B.box(x + Math.cos(ry) * u, y + r * 1.36 - 0.05 * Math.abs(k) * r * 4, z - Math.sin(ry) * u, 0.018, 0.02, r * 0.9, tone('#e6c48c', 1), ry + 0.5, 0); } B.as(); }
  function crate(B, x, y, z, w, h, d, c, ry) { ry = ry || 0; var b = new WR.Builder(), k, r = WR.rng(Math.round(x * 91 + z * 53 + y * 17) + 2000), n = Math.max(2, Math.round(h / 0.11)); b.as('timber'); for (k = 0; k < n; k++) { var y0 = k * h / n + 0.006, y1 = (k + 1) * h / n - 0.006; [-1, 1].forEach(function (s) { b.bar(-w / 2, y0, s * d / 2 - 0.009, w / 2, y1, s * d / 2 + 0.009, tone(c, 0.75 + 0.45 * r()), 0).bar(s * w / 2 - 0.009, y0, -d / 2, s * w / 2 + 0.009, y1, d / 2, tone(c, 0.75 + 0.45 * r()), 0); }); } [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (s) { b.box(s[0] * (w / 2 - 0.02), h / 2, s[1] * (d / 2 - 0.02), 0.035, h, 0.035, tone(c, 0.7), 0, 0); }); b.bar(-w / 2 + 0.01, 0.0, -d / 2 + 0.01, w / 2 - 0.01, 0.015, d / 2 - 0.01, tone(c, 0.55), 0); put(b, B, ry, x, y, z); }
  // what is for sale: preserves, bread, apples and cider, cakes. (cx: the middle of the table; its top is at y)
  function stallGoods(B, s, cx, y) {
    var k, q, r = WR.rng(3100 + s.goods * 17), z0 = s.t[2], fine = WR.fine, f = s.side;   // f: the way the customers stand
    if (s.goods === 0) {
      B.as('timber').bar(cx - f * 0.42, y, z0 + 0.25, cx - f * 0.14, y + 0.12, z0 + 2.35, '#8a6440').as(); var J = ['#8a1f2a', '#c8702a', '#6a2a5a', '#b0452a', '#d29a2c'];
      for (k = 0; k < 4; k++) for (q = 0; q < 13; q++) { if (!fine && (q + k) % 2) continue; var row = k < 2 ? 0 : 1; if (r() < 0.08) continue; jar(B, cx + f * ([-0.34, -0.22, 0.06, 0.22][k] + (r() - 0.5) * 0.02), y + (row ? 0 : 0.12), z0 + 0.36 + q * 0.155 + (r() - 0.5) * 0.02, 0.98, J[(q >> 1) % 5 === 0 && k % 2 ? 4 : ((q / 3) | 0) % 5], ['#c23b30', '#efe6d2', '#3d6b8a', '#e8d9b0'][((q / 3) | 0) % 4]); }
      basket(B, cx + f * 0.3, y, z0 + 2.4, 0.13, 0.12, '#a8804a'); for (k = 0; k < 3; k++) jar(B, cx + f * 0.3 + Math.cos(k * 2.1) * 0.055, y + 0.06, z0 + 2.4 + Math.sin(k * 2.1) * 0.055, 0.8, J[k], '#efe6d2');
    } else if (s.goods === 1) {
      for (k = 0; k < 4; k++) { basket(B, cx - f * 0.24, y, z0 + 0.38 + k * 0.6, 0.23, 0.13, ['#a8804a', '#94703f'][k & 1]); for (q = 0; q < 5; q++) { var a = q * 1.257 + k; loaf(B, cx - f * 0.24 + Math.cos(a) * 0.09 * (q ? 1 : 0), y + 0.08 + (q ? 0 : 0.07), z0 + 0.38 + k * 0.6 + Math.sin(a) * 0.09 * (q ? 1 : 0), 0.105, 0.062, a, ['#c0803e', '#a9682f', '#d29a55'][(q + k) % 3]); } }
      B.as('timber').bar(cx + f * 0.06, y, z0 + 0.2, cx + f * 0.44, y + 0.022, z0 + 1.25, '#b08a58').as(); for (q = 0; q < 4; q++) loaf(B, cx + f * 0.25, y + 0.02, z0 + 0.36 + q * 0.245, 0.165, 0.085, 0.1 * (q - 1.5), ['#b97a3c', '#c98f4c'][q & 1]);
      for (q = 0; q < 5; q++) loaf(B, cx + f * (0.22 + (q % 2) * 0.05), y + (q > 2 ? 0.09 : 0), z0 + 1.62 + (q % 3) * 0.13, 0.19, 0.055, 0.05 * (q - 2), '#cf9a56'); B.as('cloth').box(cx + f * 0.24, y + 0.004, z0 + 1.75, 0.46, 0.008, 0.62, '#c23b30', 0.06, 0).as(); for (q = 0; q < 3; q++) { B.as('paint').ball(cx + f * 0.24, y + 0.05, z0 + 2.2 + q * 0.14, 0.066, 0.05, 0.062, '#b5722f', 9); } B.as();
    } else if (s.goods === 2) {
      for (k = 0; k < 4; k++) { var bz = z0 + 0.42 + k * 0.58, C = ['#b8302a', '#9aa83a', '#c8542a', '#c9a93a'][k]; basket(B, cx - f * 0.18, y, bz, 0.25, 0.15, '#a8804a'); for (q = 0; q < (fine ? 15 : 8); q++) { var a2 = q * 2.4, rr = 0.19 * Math.sqrt(q / 17), up = q < 11 ? 0.12 + 0.05 * (1 - rr / 0.19) : 0.2; apple(B, cx - f * 0.18 + Math.cos(a2) * rr * (q < 11 ? 1 : 0.55), y + up, bz + Math.sin(a2) * rr * (q < 11 ? 1 : 0.55), 0.045, tone(C, 0.8 + 0.4 * r()), fine ? 7 : 6); } }
      for (q = 0; q < 6; q++) { var jz = z0 + 0.3 + q * 0.4; B.as('render').turn([[0, 0], [0.07, 0], [0.085, 0.03], [0.085, 0.13], [0.06, 0.18], [0.028, 0.21], [0.026, 0.25], [0.034, 0.26], [0.034, 0.275], [0, 0.275]], cx + f * 0.3, y, jz, q % 2 ? '#8a5a34' : '#cbb58c', fine ? 14 : 8); if (fine) B.add(new THREE.TorusGeometry(0.028, 0.008, 5, 12), q % 2 ? '#8a5a34' : '#cbb58c', cx + f * 0.3, y + 0.205, jz + 0.045); } B.as();
    } else {
      for (q = 0; q < 4; q++) { var cz = z0 + 0.4 + q * 0.6, c1 = ['#ead0a0', '#6e3f26', '#f0d2cc', '#d9a35a'][q], c2 = ['#f7efe0', '#8f5636', '#faf3ee', '#b8302a'][q], u = cx - f * 0.16; B.as('paint').turn([[0, 0], [0.09, 0], [0.085, 0.012], [0.025, 0.03], [0.02, 0.10], [0.05, 0.12], [0.215, 0.128], [0.225, 0.14], [0, 0.14]], u, y, cz, '#eee8dc', fine ? 22 : 11);
        B.turn([[0, 0.14], [0.165, 0.14], [0.17, 0.15], [0.17, 0.19], [0.163, 0.195], [0.163, 0.205], [0.17, 0.21], [0.17, 0.25], [0.15, 0.27], [0, 0.272]], u, y, cz, c1, fine ? 22 : 11).turn([[0.176, 0.232], [0.178, 0.262], [0.15, 0.283], [0, 0.287]], u, y, cz, c2, fine ? 22 : 11); for (k = 0; k < (fine ? 9 : 4); k++) { var a3 = k / (fine ? 9 : 4) * 6.283; B.ball(u + Math.cos(a3) * 0.13, y + 0.295, cz + Math.sin(a3) * 0.13, 0.017, 0.017, 0.017, q === 1 ? '#f0e4d0' : '#b8302a', 6); } }
      for (q = 0; q < 14; q++) { B.as('render').turn([[0, 0], [0.034, 0], [0.046, 0.04], [0.05, 0.05], [0.036, 0.075], [0, 0.084]], cx + f * (0.22 + (q % 2) * 0.12), y + 0.012, z0 + 0.25 + ((q / 2) | 0) * 0.13, ['#c98f4c', '#7a4a2c', '#dcb070'][(q * 5) % 3], fine ? 10 : 6); } B.as('timber').box(cx + f * 0.28, y + 0.006, z0 + 0.64, 0.3, 0.012, 1.0, '#b08a58');
      B.as('metal').turn([[0, 0], [0.12, 0], [0.12, 0.03], [0.10, 0.05], [0.13, 0.12], [0.13, 0.30], [0.09, 0.36], [0.03, 0.38], [0.03, 0.41], [0, 0.42]], cx + f * 0.26, y, z0 + 1.75, '#b0622e', fine ? 20 : 10).rod(cx + f * 0.38, y + 0.09, z0 + 1.75, cx + f * 0.45, y + 0.08, z0 + 1.75, 0.014, 0.012, GILT, 6); for (q = 0; q < 6; q++) B.as('paint').turn([[0, 0.006], [0.028, 0.006], [0.026, 0], [0.036, 0.075], [0.031, 0.075], [0.025, 0.02], [0, 0.02]], cx + f * (0.16 + (q % 3) * 0.1), y, z0 + 2.12 + ((q / 3) | 0) * 0.12, ['#efe6d2', '#3d6b8a', '#c23b30'][q % 3], fine ? 11 : 6); B.as();
    }
  }
  function fairProps(B, scene) {
    var fine = WR.fine, q;
    STALLS.forEach(function (s, k) {
      var cx = (s.t[0] + s.t[1]) / 2, cz = s.zc, x0 = s.t[0], x1 = s.t[1], z0 = s.t[2], z1 = s.t[3], f = s.side, y = 0.805, fr = f > 0 ? x1 : x0, bk = f > 0 ? x0 : x1; B.as('timber');
      B.bar(x0, 0.755, z0, x1, 0.79, z1, '#8a6440'); [[x0 + 0.12, z0 + 0.3], [x1 - 0.12, z0 + 0.3], [x0 + 0.12, z1 - 0.3], [x1 - 0.12, z1 - 0.3]].forEach(function (p) { B.rod(p[0], 0.755, p[1], p[0] + (p[0] < cx ? -0.07 : 0.07), 0, p[1], 0.03, 0.03, OAK2, 6); }); [z0 + 0.3, z1 - 0.3].forEach(function (z) { B.rod(x0 + 0.1, 0.3, z, x1 - 0.1, 0.3, z, 0.02, 0.02, OAK2, 5); });
      // a cloth over the top, falling in folds at the front and ends; crates kept behind it
      B.as('cloth').bar(x0 - 0.005, 0.79, z0 - 0.005, x1 + 0.005, 0.805, z1 + 0.005, CLOTH[k], 0.006); var path = [[bk + f * 0.25, z0], [fr, z0], [fr, z1], [bk + f * 0.25, z1]]; if (f < 0) path.reverse(); drape(B, path, 0.10, 0.80, CLOTH[k]); drape(B, path.map(function (p, i) { return [p[0] + (i === 1 || i === 2 ? f * 0.006 : 0), p[1] + (p[1] === z0 ? -0.006 : 0.006)]; }), 0.66, 0.807, s.col, 0.012);
      crate(B, bk + f * 0.33, 0, z0 + 0.75, 0.42, 0.34, 0.5, '#a57b4c', 0.08); crate(B, bk + f * 0.34, 0, z1 - 0.7, 0.42, 0.34, 0.5, '#94703f', -0.12); KT.barrel(B, bk + f * 0.34, cz + 0.02, 0.19, 0.5, '#8a6a46'); stallGoods(B, s, cx, y);
      // turned posts, a back cloth on a rail
      [[s.xb, s.z0, AWN_HI], [s.xb, s.z1, AWN_HI], [s.xf, s.z0, AWN_LO], [s.xf, s.z1, AWN_LO]].forEach(function (p) { B.as('timber').turn([[0, 0], [0.062, 0], [0.062, 0.05], [0.05, 0.08], [0.05, 0.5], [0.058, 0.53], [0.058, 0.57], [0.045, 0.61], [0.042, p[2] - 0.12], [0.052, p[2] - 0.09], [0.052, p[2] - 0.02], [0, p[2]]], p[0], 0, p[1], '#7a5838', fine ? 8 : 6); });
      B.rod(s.xb, 1.58, s.z0, s.xb, 1.58, s.z1, 0.016, 0.016, OAK2, 5); var bc = [[s.xb, s.z0 + 0.06], [s.xb, s.z1 - 0.06]]; drape(B, f > 0 ? bc : bc.slice().reverse(), 0.86, 1.57, ['#d8ccb0', '#cfd6d2', '#d9cba6', '#dccdb2'][k], 0.03); if (fine) for (q = 0; q < 9; q++) B.as('metal').disc(s.xb, 1.58, s.z0 + 0.12 + q * (s.z1 - s.z0 - 0.24) / 8, 0, 0, 1, 0.026, 0.012, IRONB, 8); B.as();
      B.as('timber').rod(s.xf, AWN_LO - 0.06, s.z0, s.xf, AWN_LO - 0.06, s.z1, 0.022, 0.022, OAK2, 6).as();
    });
    MASTS.forEach(function (m) { B.as('timber').rod(m[0], AWN_LO - 0.3, m[1], m[0], 3.05, m[1], 0.034, 0.024, '#7a5838', 7).as('metal').ball(m[0], 3.07, m[1], 0.05, 0.05, 0.05, GILT, 9).as(); });
    POLES.forEach(function (p) { B.as('metal').turn([[0, 0], [0.2, 0], [0.2, 0.05], [0.16, 0.09], [0.12, 0.22], [0.13, 0.26], [0.09, 0.32], [0.075, 0.9], [0.09, 0.93], [0.09, 0.97], [0.065, 1.02], [0.05, 2.94], [0.075, 2.97], [0.075, 3.01], [0.04, 3.05]], p[0], 0, p[1], '#34503f', fine ? 14 : 7).as(); lampHead(B, p[0], 3.06, p[1], '#34503f'); bulb(p[0], 3.22, p[1], true, p[1] > 0 ? 'fair' : 'gate3fair', WARM, { s: 0.055, hs: 1.0, lamp: true }); });
    // hay bales against the north wall
    [[-3.2, 0.25, 0.02], [-2.4, 0.25, -0.03], [-2.8, 0.75, 0.05]].forEach(function (h, i) { var b = new WR.Builder(), r = WR.rng(870 + i); b.as('straw').box(0, 0, 0, 0.78, 0.49, 0.74, ['#d2b566', '#c7aa5c', '#d9bd70'][i], 0, fine ? 0.045 : 0).as('cloth'); [-0.2, 0.2].forEach(function (u) { b.box(u, 0, 0, 0.012, 0.505, 0.755, '#7d5f34', 0, 0); }); if (b.p.length && fine) { b.as('straw'); for (q = 0; q < 30; q++) { var a = r() * 6.28, sx = (r() - 0.5) * 0.76, sy = (r() - 0.5) * 0.46, top = r() < 0.4; b.rod(sx, top ? 0.24 : sy, top ? (r() - 0.5) * 0.7 : 0.365, sx + Math.cos(a) * 0.07, (top ? 0.24 : sy) + 0.03 * r() + (top ? 0.02 : 0), (top ? (r() - 0.5) * 0.7 : 0.365 + 0.035 * r()), 0.003, 0.002, '#e6cf8a', 3); } } put(b, B, h[2], h[0], h[1], -8.35); });
    PUMPKINS.forEach(function (pk, i) { var r = WR.rng(830 + i), x = pk[0], z = pk[1]; KT.pumpkin(B, x, 0, z, 0.3, '#dd7722', 11 + i); if (i === 0) carved(scene, x, z); for (q = 0; q < 3; q++) { var a = q * 2.1 + r(), rr = 0.11 + r() * 0.06; KT.pumpkin(B, x + Math.cos(a) * 0.3, 0, z + Math.sin(a) * 0.3, rr, ['#e8902a', '#d86a1e', '#e8d9b0'][q], 21 + i * 3 + q); } if (i === 0) bulb(x, 0.24, z - 0.05, true, 'fair', CANDLE, { s: 0.03, flick: true, hs: 0.6 }); });
    organ(B);
  }
  // the carved pumpkin's face, looking out from the wall: dark by day, candlelit once the fair's lamps are on
  var JACK = null;
  function carved(scene, x, z) {
    var P = [], y0 = 0.205, S = [[[-0.62, 0.36], [-0.2, 0.36], [-0.36, 0.72]], [[0.2, 0.36], [0.62, 0.36], [0.36, 0.72]], [[-0.09, 0.08], [0.09, 0.08], [0, 0.26]]], k; for (k = 0; k < 8; k++) { var a = -0.72 + k * 0.18, t = function (u) { return -0.14 - 0.26 * (1 - u * u / 0.52); }, d = k % 2 ? 0.05 : 0; S.push([[a, t(a) + 0.10 + d], [a, t(a) - 0.02], [a + 0.18, t(a + 0.18) - 0.02]], [[a, t(a) + 0.10 + d], [a + 0.18, t(a + 0.18) - 0.02], [a + 0.18, t(a + 0.18) + 0.10 + (d ? 0 : 0.05)]]); }
    S.forEach(function (tr) { tr.forEach(function (q) { var c = Math.cos(q[1] * 0.9), an = q[0]; P.push(x - Math.cos(an) * c * 0.303, y0 + Math.sin(q[1] * 0.9) * 0.232, z + Math.sin(an) * c * 0.303); }); });
    var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); JACK = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: lin('#1c0d05'), side: THREE.DoubleSide, toneMapped: false })); JACK.userData.lnSkip = true; scene.add(JACK);
  }
  // the fair organ on its cart, playing to the aisle
  function organ(B) {
    var x = ORGAN.x, z = ORGAN.z, b = B, red = '#a32f27', dk = '#6f211c', fine = WR.fine, q, k, X = x - 0.5; b.as('paint');
    b.bar(X, 0.34, z - 0.48, x + 0.52, 0.52, z + 0.48, dk).bar(X + 0.02, 0.52, z - 0.44, x + 0.5, 1.62, z + 0.44, red); [[0.50, 0.05, 0.03], [0.80, 0.045, 0.02], [1.58, 0.09, 0.05]].forEach(function (e) { b.bar(X - e[2], e[0], z - 0.48 - e[2] * 0.6, x + 0.52, e[0] + e[1], z + 0.48 + e[2] * 0.6, GILT); });
    // the front: gilt panels and a rank of pipes in an arch
    b.bar(X - 0.012, 0.58, z - 0.38, X + 0.03, 0.77, z - 0.03, '#2f5a8a').bar(X - 0.012, 0.58, z + 0.03, X + 0.03, 0.77, z + 0.38, '#2f5a8a').bar(X - 0.008, 0.88, z - 0.40, X + 0.03, 1.54, z + 0.40, '#2a1512'); for (q = 0; q < 9; q++) { var u = (q - 4) / 4, ph = 0.56 - 0.24 * Math.abs(u) + (q % 2) * 0.02, pz = z + u * 0.345; b.turn([[0, 0], [0.012, 0], [0.03, 0.09], [0.03, ph], [0.024, ph], [0.024, ph - 0.03], [0, ph - 0.03]], X - 0.03, 0.92, pz, q % 2 ? '#dcbc62' : '#c9a54c', fine ? 12 : 6); if (fine) b.box(X - 0.058, 1.035, pz, 0.006, 0.02, 0.03, '#2a1d10', 0, 0); }
    if (fine) [-1, 1].forEach(function (s) { var P = []; for (k = 0; k <= 14; k++) { var a = k / 14 * 5.4, r = 0.10 * (1 - k / 19); P.push([X - 0.02, 0.675 + Math.sin(a) * r * 0.7, z + s * (0.2 + Math.cos(a) * r)]); } b.pipe(P, 0.008, GILT, 5); P = []; for (k = 0; k <= 10; k++) { var u2 = k / 10; P.push([X - 0.035, 1.12 + 0.42 * Math.sin(u2 * 1.57), z + s * 0.42 * Math.cos(u2 * 1.57)]); } b.pipe(P, 0.02, GILT, 6); });
    // a drum and a cymbal, the crank wheel, four spoked wheels
    b.as('cloth').disc(X - 0.05, 0.40 + 0.03, z, 1, 0, 0, 0.001, 0.001, red); b.as('paint').rod(x + 0.1, 1.72, z - 0.22, x + 0.1, 1.72, z + 0.02, 0.13, 0.13, '#efe6d2', fine ? 22 : 10).as('metal').rod(x + 0.1, 1.72, z - 0.225, x + 0.1, 1.72, z - 0.20, 0.138, 0.138, GILT, fine ? 22 : 10).rod(x + 0.1, 1.72, z, x + 0.1, 1.72, z + 0.025, 0.138, 0.138, GILT, fine ? 22 : 10).disc(x + 0.1, 1.74, z + 0.24, 0, 1, 0, 0.13, 0.008, GILT).rod(x + 0.1, 1.63, z + 0.24, x + 0.1, 1.76, z + 0.24, 0.01, 0.01, GILT, 6);
    [[-0.32, -0.5], [0.34, -0.5], [-0.32, 0.5], [0.34, 0.5]].forEach(function (w) { wheel(b, x + w[0], 0.27, z + w[1], 0.27, '#8a3a24'); });
    [[-0.5, -0.46], [0.5, -0.46], [-0.5, 0.46], [0.5, 0.46]].forEach(function (c) { b.as('metal').turn([[0, 0], [0.022, 0], [0.016, 0.03], [0.018, 0.12], [0.026, 0.15], [0.018, 0.18], [0.016, 0.34], [0, 0.35]], x + c[0], 1.64, z + c[1], GILT, 8); });
    // a scalloped canopy in stripes
    b.as('cloth'); for (q = 0; q < 8; q++) { var za = z - 0.56 + q * 0.14, col2 = q % 2 ? '#efe6d2' : '#2f5a8a'; [[-0.62, 1.97, 0, 2.16], [0, 2.16, 0.62, 1.97]].forEach(function (e) { b.face([x + e[0], e[1], za], [x + e[0], e[1], za + 0.14], [x + e[2], e[3], za + 0.14], [x + e[2], e[3], za], e[0] < 0 ? -0.3 : 0.3, 1, 0, col2); }); scallop(b, [x - 0.622, 1.97, za], [x - 0.622, 1.97, za + 0.14], 0.10, -1, 0, col2); scallop(b, [x + 0.622, 1.97, za + 0.14], [x + 0.622, 1.97, za], 0.10, 1, 0, col2); }
    b.as(); for (q = 0; q < 5; q++) bulb(x - 0.66, 1.985, z - 0.44 + q * 0.22, false, 'fair', ['#ffd27a', '#ff8a6a', '#9ad0ff', '#b0f0a0'][q % 4], { s: 0.026, d: 0.4 + q * 0.08 });
  }
  // a spoked wheel standing across z
  function wheel(B, x, y, z, R, c) { var k, m = new THREE.Matrix4().makeRotationX(Math.PI / 2).setPosition(x, y, z), n = WR.fine ? 22 : 10; B.as('timber').turn([[R - 0.05, -0.022], [R - 0.008, -0.022], [R - 0.008, 0.022], [R - 0.05, 0.022], [R - 0.05, -0.022]], 0, 0, 0, c, n, m).as('metal').turn([[R - 0.008, -0.02], [R, -0.02], [R, 0.02], [R - 0.008, 0.02]], 0, 0, 0, IRONB, n, m).as('timber').rod(x, y, z - 0.045, x, y, z + 0.045, 0.045, 0.045, tone(c, 0.8), 9); for (k = 0; k < 8; k++) { var a = k / 8 * 6.2832; B.rod(x + Math.cos(a) * 0.03, y + Math.sin(a) * 0.03, z, x + Math.cos(a) * (R - 0.03), y + Math.sin(a) * (R - 0.03), z, 0.013, 0.011, c, 5); } B.as(); }
  // one rounded tab of a cloth edge hanging from a to b, facing (nx, nz)
  function scallop(B, a, b, h, nx, nz, c) { var n = WR.fine ? 6 : 3, k, P = []; for (k = 0; k <= n; k++) { var u = k / n; P.push([lerp(a[0], b[0], u), lerp(a[1], b[1], u) - h * (0.45 + 0.55 * Math.sqrt(Math.max(0, 1 - Math.pow(u * 2 - 1, 2)))), lerp(a[2], b[2], u)]); } for (k = 0; k < n; k++) { var u0 = k / n, u1 = (k + 1) / n; B.face([lerp(a[0], b[0], u0), lerp(a[1], b[1], u0), lerp(a[2], b[2], u0)], [lerp(a[0], b[0], u1), lerp(a[1], b[1], u1), lerp(a[2], b[2], u1)], P[k + 1], P[k], nx, 0, nz, c); } }
  // the lantern strings: zig-zag from pole to masts to pole down the aisle, and bunting between each pair of poles
  function fairStrings(B) {
    var cols = [PALE, '#ffb46a', '#ff8f7a', '#c8f0a0', PALE, '#ffd36a'], P = [[POLES[1][0], 3.2, POLES[1][1]]].concat(MASTS.map(function (m) { return [m[0], 2.98, m[1]]; }), [[POLES[2][0], 3.2, POLES[2][1]]]), d0 = 0.8, k;
    for (k = 0; k < P.length - 1; k++) { var a = P[k], b = P[k + 1], len = Math.hypot(b[0] - a[0], b[2] - a[2]);
      string(a[0], a[1], a[2], b[0], b[1], b[2], 0.06 * len, 0.5, 'fair', cols, d0, 6);
      for (var q = 1; q < 3; q++) { var t = q / 3; pool(lerp(a[0], b[0], t), lerp(a[2], b[2], t), 2.6, PALE, 0.2, 'fair'); }
      d0 += len / 6; }
    [[POLES[0], POLES[1]], [POLES[2], POLES[3]]].forEach(function (pr, j) {
      var at = string(pr[0][0], 2.95, pr[0][1], pr[1][0], 2.95, pr[1][1], 0.22, 0, 'fair'), n = 15, flags = ['#c23b30', '#efe6d2', '#2f6e9c', '#d9a32e', '#3d7a46'];
      B.as('cloth'); for (var q = 0; q < n; q++) { var t0 = (q + 0.12) / n, t1 = (q + 0.88) / n, p0 = at(t0), p1 = at(t1), pm = at((t0 + t1) / 2), w = 0.05 * Math.sin(q * 2.3), c = flags[q % 5], m0 = [(p0[0] + pm[0]) / 2, (p0[1] + pm[1]) / 2 - 0.12, p0[2] + w * 0.8]; B.tri(p0, pm, m0, 0, 0, 1, c); B.tri(pm, p1, [(p1[0] + pm[0]) / 2, (p1[1] + pm[1]) / 2 - 0.12, p0[2] + w * 0.3], 0, 0, 1, c); B.face(m0, pm, [(p1[0] + pm[0]) / 2, (p1[1] + pm[1]) / 2 - 0.12, p0[2] + w * 0.3], [pm[0], pm[1] - 0.25, pm[2] + w], 0, 0, 1, c); } B.as();
    });
    POLES.forEach(function (p) { pool(p[0], p[1], 3.6, WARM, 0.45, p[1] > 0 ? 'fair' : 'gate3fair'); });
    pool(PUMPKINS[0][0], PUMPKINS[0][1], 1.4, CANDLE, 0.25, 'fair'); pool(ORGAN.x - 0.8, ORGAN.z, 2.2, '#ffd8a0', 0.2, 'fair');
  }
  // a striped awning on a pivot at its back edge, so it can be tipped (the leaves lying on it are cards drawn later).
  // The canvas sags a little between its bars: s.sag is how far, u along the slope
  function awning(scene, s) {
    var b = new WR.Builder(), len = Math.abs(s.xf - s.xb), drop = AWN_HI - AWN_LO, sl = Math.hypot(len, drop) + 0.06, w = s.z1 - s.z0 + 0.14, n = 9, q, k, m = WR.fine ? 7 : 2, c;
    s.sag = function (u) { return 0.045 * Math.sin(Math.PI * clamp(u / sl, 0, 1)); }; b.as('cloth');
    for (q = 0; q < n; q++) { c = q % 2 ? '#efe6d2' : s.col; var za = -w / 2 + q * w / n, zb = za + w / n; for (k = 0; k < m; k++) { var u0 = sl * k / m, u1 = sl * (k + 1) / m, y0 = 0.015 - s.sag(u0), y1 = 0.015 - s.sag(u1), g = (y0 - y1) / (u1 - u0); b.face([u0, y0, za], [u0, y0, zb], [u1, y1, zb], [u1, y1, za], g, 1, 0, c); } scallop(b, [sl, 0.015, za], [sl, 0.015, zb], 0.21, 1, 0, c); }
    // its own sides hang down a little; bars back and front
    [-1, 1].forEach(function (e) { for (k = 0; k < m; k++) { var u0 = sl * k / m, u1 = sl * (k + 1) / m; b.face([u0, 0.015 - s.sag(u0), e * w / 2], [u1, 0.015 - s.sag(u1), e * w / 2], [u1, -0.10 - s.sag(u1), e * w / 2], [u0, -0.10 - s.sag(u0), e * w / 2], 0, 0, e, s.col); } });
    b.as('timber').rod(0, -0.02, -w / 2, 0, -0.02, w / 2, 0.028, 0.028, OAK2, 7).rod(sl - 0.03, -0.02, -w / 2, sl - 0.03, -0.02, w / 2, 0.022, 0.022, OAK2, 7); [-0.47, 0, 0.47].forEach(function (z) { b.rod(0, -0.045, z * w, sl - 0.03, -0.045, z * w, 0.016, 0.016, OAK2, 5); }); b.as();
    var ms = b.mesh(null, true); ms.castShadow = ms.receiveShadow = true;
    var outer = new THREE.Group(), tilt = new THREE.Group(); outer.position.set(s.xb, AWN_HI, s.zc); outer.rotation.y = s.side > 0 ? 0 : Math.PI;
    s.slope = Math.atan2(drop, len); tilt.rotation.z = -s.slope; tilt.add(ms); outer.add(tilt); scene.add(outer);
    s.tilt = tilt; s.sl = sl; s.w = w; s.tip = -1; outer.updateMatrixWorld(true);
  }

  /* ---------- people ----------
     A villager standing at the origin and facing -z, about 1.7 m tall. P says which Builder takes each part (body, skin,
     face (the head, if it is not with the hands), hair, hat, trim, legs; one for all of them, or one each), o their colours and shape: { coat, skin, hair, hat, trim,
     legs, dress, hatKind, arms: [[elbow, hand], [elbow, hand]] (left, right) }. A leg is made with its hip at the origin. */
  function person(P, o) {
    var sg = WR.fine ? 18 : 9, M = new THREE.Matrix4(), W = '#ffffff', b, k; function on(bd, prof, c, d, dz) { bd.turn(prof, 0, 0, 0, c, sg, M.makeScale(1, 1, d || 0.68).setPosition(0, 0, dz || 0)); }
    var coat = o.coat || W, sk = o.skin || W, hr = o.hair || W, tr = o.trim || W; b = P.body; b.as('cloth');
    if (o.dress) { on(b, [[0, 0.17], [0.30, 0.13], [0.306, 0.16], [0.27, 0.48], [0.21, 0.86], [0.168, 1.02], [0.176, 1.12], [0.192, 1.22], [0.172, 1.31], [0.11, 1.375], [0.064, 1.40], [0.06, 1.45]], coat, 0.76); if (WR.fine) for (k = 0; k < 9; k++) { var a = k / 9 * 6.283 + 0.3; b.rod(Math.sin(a) * 0.20, 0.88, Math.cos(a) * 0.152, Math.sin(a) * 0.300, 0.17, Math.cos(a) * 0.228, 0.006, 0.018, tone(coat, 0.9), 4); } P.trim.as('cloth'); on(P.trim, [[0.262, 0.98], [0.266, 1.01], [0.25, 1.16], [0.212, 1.31], [0.12, 1.405], [0.07, 1.42]], tr, 0.74); }
    else { on(b, [[0, 0.48], [0.244, 0.44], [0.246, 0.47], [0.226, 0.68], [0.20, 0.92], [0.194, 1.0], [0.206, 1.12], [0.212, 1.24], [0.19, 1.325], [0.12, 1.385], [0.068, 1.41], [0.064, 1.45]], coat); on(b, [[0.082, 1.39], [0.104, 1.42], [0.098, 1.465], [0.07, 1.475]], tone(coat, 0.8), 0.9); b.as('paint').box(0.012, 0.9, -0.146, 0.012, 0.88, 0.012, tone(coat, 0.62), 0, 0); if (WR.fine) for (k = 0; k < 4; k++) b.ball(0.035, 0.86 + k * 0.12, -0.146, 0.012, 0.012, 0.006, tone(coat, 0.4), 6); b.as('cloth');
      P.trim.as('cloth'); on(P.trim, [[0.078, 1.405], [0.112, 1.42], [0.118, 1.455], [0.088, 1.485], [0.07, 1.48]], tr, 0.92); P.trim.box(0.05, 1.27, -0.153, 0.065, 0.28, 0.016, tr, 0, 0.004); }
    var arms = o.arms || [[[-0.262, 1.06, 0.03], [-0.25, 0.81, -0.05]], [[0.262, 1.06, -0.03], [0.205, 1.03, -0.25]]];
    arms.forEach(function (A, i) { var s = i ? 1 : -1, e = A[0], h = A[1], dx = h[0] - e[0], dy = h[1] - e[1], dz = h[2] - e[2], l = Math.hypot(dx, dy, dz) || 1; b = P.body; b.as('cloth'); if (o.dress) b.ball(s * 0.165, 1.285, 0, 0.058, 0.055, 0.06, coat, 9); else b.ball(s * 0.178, 1.288, 0, 0.072, 0.07, 0.074, coat, 10); if (WR.fine) b.pipe([[s * 0.185, 1.29, 0], [s * 0.232, 1.19, 0.01], [e[0], e[1], e[2]], [e[0] + dx * 0.5, e[1] + dy * 0.5, e[2] + dz * 0.5], [h[0] - dx / l * 0.05, h[1] - dy / l * 0.05, h[2] - dz / l * 0.05]], 0.05, coat, 9); else b.rod(s * 0.185, 1.29, 0, e[0], e[1], e[2], 0.055, 0.048, coat, 6).rod(e[0], e[1], e[2], h[0], h[1], h[2], 0.048, 0.044, coat, 6);
      b.rod(h[0] - dx / l * 0.075, h[1] - dy / l * 0.075, h[2] - dz / l * 0.075, h[0] - dx / l * 0.035, h[1] - dy / l * 0.035, h[2] - dz / l * 0.035, 0.056, 0.056, tone(coat, 0.8), 9); P.skin.as('paint').ball(h[0], h[1], h[2], 0.04, 0.045, 0.045, sk, 9).ball(h[0] - s * 0.022, h[1] + 0.022, h[2] - 0.022, 0.015, 0.017, 0.028, sk, 6); });
    // head: a skull and a jaw, ears, nose, eyes and a mouth
    b = P.face || P.skin; b.as('paint').rod(0, 1.40, 0.008, 0, 1.52, 0, 0.052, 0.048, sk, 9).ball(0, 1.585, 0, 0.088, 0.108, 0.10, sk, 14).ball(0, 1.525, -0.022, 0.066, 0.058, 0.072, sk, 12).ball(0, 1.565, -0.103, 0.014, 0.022, 0.018, sk, 7); [-1, 1].forEach(function (s) { b.ball(s * 0.088, 1.575, 0.004, 0.014, 0.026, 0.018, tone(sk, 0.92), 6).ball(s * 0.034, 1.592, -0.0895, 0.0135, 0.010, 0.010, tone(W, 0.95), 7).ball(s * 0.034, 1.592, -0.0975, 0.0072, 0.0078, 0.005, '#1c120c', 6).ball(s * 0.045, 1.546, -0.0775, 0.020, 0.015, 0.0085, tone(sk, 0.96, '#c0503a', 0.14), 7); }); b.box(0, 1.516, -0.0925, 0.036, 0.007, 0.008, tone(sk, 0.55, '#8a2a20', 0.4), 0, 0).as();
    b = P.hair; b.as('cloth').ball(0, 1.622, 0.022, 0.096, 0.090, 0.098, hr, 12).ball(0, 1.565, 0.05, 0.088, 0.075, 0.062, hr, 10); if (o.dress) b.ball(0, 1.60, 0.125, 0.048, 0.045, 0.042, hr, 9); [-1, 1].forEach(function (s) { b.box(s * 0.035, 1.622, -0.0955, 0.032, 0.007, 0.01, tone(hr, 0.8), 0, 0); }); b.as();
    if (o.hatKind != null) hat(P.hat, o.hatKind, o.hat || W);
    [-1, 1].forEach(function (s, i) { b = P.legs[i]; b.as('cloth').rod(0, 0, 0, 0.004 * s, -0.42, 0.01, 0.082, 0.062, o.legs || W, 9).rod(0.004 * s, -0.42, 0.01, 0.004 * s, -0.79, 0.02, 0.062, 0.05, o.legs || W, 9).as('paint').rod(0, -0.72, 0.018, 0, -0.82, 0.018, 0.056, 0.05, '#2c211a', 9).ball(0, -0.845, -0.03, 0.049, 0.04, 0.115, '#2c211a', 10).box(0, -0.875, -0.03, 0.09, 0.02, 0.22, '#15100c', 0, 0.006).as(); });
  }
  // hats: 0 a flat cap, 1 a knitted hat with a bobble, 2 a brimmed felt hat, 3 a bandsman's peaked cap
  function hat(b, kind, c) {
    var sg = WR.fine ? 18 : 9; b.as('cloth');
    if (kind === 0) b.ball(0, 1.692, -0.006, 0.118, 0.040, 0.128, c, 14).ball(0, 1.668, 0.004, 0.104, 0.036, 0.108, tone(c, 0.85), 12).ball(0, 1.660, -0.112, 0.074, 0.012, 0.052, tone(c, 0.8), 10);
    else if (kind === 1) { b.turn([[0.098, 1.625], [0.112, 1.63], [0.116, 1.655], [0.110, 1.68], [0.104, 1.683], [0.100, 1.71], [0.078, 1.755], [0.040, 1.785], [0, 1.793]], 0, 0, 0.004, c, sg); b.ball(0, 1.815, 0.004, 0.035, 0.033, 0.035, tone(c, 1.25, '#ffffff', 0.4), 9); }
    else if (kind === 2) b.turn([[0.0, 1.662], [0.175, 1.655], [0.178, 1.662], [0.11, 1.672], [0.106, 1.69], [0.102, 1.75], [0.086, 1.775], [0.03, 1.768], [0, 1.766]], 0, 0, 0.004, c, sg).turn([[0.108, 1.673], [0.110, 1.70], [0.105, 1.702]], 0, 0, 0.004, tone(c, 0.45), sg);
    else { b.turn([[0.099, 1.63], [0.102, 1.635], [0.102, 1.675], [0.118, 1.70], [0.116, 1.712], [0, 1.72]], 0, 0, 0.002, c, sg).as('metal').turn([[0.103, 1.645], [0.105, 1.648], [0.105, 1.665], [0.103, 1.668]], 0, 0, 0.002, GILT, sg).as('paint').ball(0, 1.640, -0.105, 0.066, 0.009, 0.045, '#14110f', 10); }
    b.as();
  }

  /* ---------- the bandstand ---------- */
  var BANDM = null;   // the band (shown for the lantern walk)
  function bandstand(scene, B) {
    var x = BAND.x, z = BAND.z, brick = '#9a5842', cap = '#cfc5b0', iron = '#2f4a3c', cream = '#efe6d2', green = '#3d6b4f', gold = GILT, fine = WR.fine, k, q, ey = 3.72, R = 3.45;
    function P8(r, k2, y) { var a = k2 * Math.PI / 4 + Math.PI / 8; return [x + Math.sin(a) * r, y, z + Math.cos(a) * r]; }
    // eight brick sides between stone piers, with a grille in each to air the floor
    for (k = 0; k < 8; k++) {
      var a = P8(3.05, k, 0), b = P8(3.05, k + 1, 0), L = Math.hypot(b[0] - a[0], b[2] - a[2]), F = KT.face(B, a[0], a[2], (b[0] - a[0]) / L, (b[2] - a[2]) / L);
      B.as('brick'); F.wall(0, 0, L, 0.72, [[L / 2 - 0.42, 0.22, L / 2 + 0.42, 0.52]], 0.08, brick); B.as('paint'); F.box(L / 2 - 0.42, 0.22, L / 2 + 0.42, 0.52, -0.10, -0.08, '#14110e', 0); B.as('metal'); for (q = 0; q < 8; q++) F.box(L / 2 - 0.38 + q * 0.105, 0.22, L / 2 - 0.36 + q * 0.105, 0.52, -0.05, -0.03, iron, 0); B.as('stone'); F.box(-0.02, 0, L + 0.02, 0.12, 0, 0.06, '#a89d88'); F.box(-0.03, 0.70, L + 0.03, 0.82, -0.3, 0.09, cap); F.box(L / 2 - 0.5, 0.52, L / 2 + 0.5, 0.58, 0, 0.02, cap);
    }
    // the floor: boards laid across
    B.as('timber'); for (k = 0; k < (fine ? 34 : 12); k++) { var bw = 5.7 / (fine ? 34 : 12), u = -2.85 + (k + 0.5) * bw, h2 = Math.min(2.85, 2.85 * 2.4142 - Math.abs(u) * 2.4142 + 0.0), hw = Math.abs(u) < 1.18 ? 2.84 : 2.84 - (Math.abs(u) - 1.18); B.box(x + u, 0.825, z, bw - 0.006, 0.03, hw * 2, tone('#7d5c3c', 0.8 + 0.35 * ((k * 5) % 7) / 7), 0, 0); }
    for (k = 0; k < 8; k++) {
      var c1 = P8(2.78, k, 0), c2 = P8(2.78, k + 1, 0), tx = c2[0] - c1[0], tz = c2[2] - c1[2], tl = Math.hypot(tx, tz); tx /= tl; tz /= tl;
      B.as('metal').turn([[0, 0.8], [0.13, 0.8], [0.13, 0.86], [0.10, 0.89], [0.10, 1.05], [0.12, 1.08], [0.08, 1.13], [0.058, 1.2], [0.052, 2.6], [0.075, 2.63], [0.075, 2.67], [0.05, 2.71], [0.05, 3.44], [0.11, 3.56], [0.13, 3.60], [0.13, 3.66], [0, 3.66]], c1[0], 0, c1[2], iron, fine ? 14 : 7);
      function on(u2, y2) { return [c1[0] + tx * u2, y2, c1[2] + tz * u2]; } function rod(u0, y0, u1, y1, r) { var p = on(u0, y0), s = on(u1, y1); B.rod(p[0], p[1], p[2], s[0], s[1], s[2], r, r, iron, fine ? 6 : 4); }
      rod(0, 1.75, tl, 1.75, 0.034); rod(0, 1.02, tl, 1.02, 0.022); rod(0, 1.60, tl, 1.60, 0.014); for (q = 1; q < (fine ? 15 : 6); q++) { var u3 = tl * q / (fine ? 15 : 6); rod(u3, 1.02, u3, 1.60, 0.010); }
      if (fine) { for (q = 0; q < 8; q++) { var p = on(tl * (q + 0.5) / 8, 1.675), t = new THREE.TorusGeometry(0.052, 0.008, 5, 14); B.add(t, iron, p[0], p[1], p[2], Math.atan2(-tz, tx)); }
        // scrolled brackets under the eaves
        [[0, 1], [tl, -1]].forEach(function (e) { var pts = [], j; for (j = 0; j <= 8; j++) { var a2 = j / 8 * 1.5708; pts.push(on(e[0] + e[1] * (0.07 + 0.62 * (1 - Math.cos(a2))), 2.72 + 0.86 * Math.sin(a2))); } B.pipe(pts, 0.017, iron, 6); pts = []; for (j = 0; j <= 12; j++) { var a3 = j / 12 * 5.0 + 2.2, r3 = 0.15 * (1 - j * 0.05); pts.push(on(e[0] + e[1] * (0.25 + Math.cos(a3) * r3), 3.38 + Math.sin(a3) * r3)); } B.pipe(pts, 0.011, iron, 5); pts = []; for (j = 0; j <= 10; j++) { var a4 = j / 10 * 4.6 + 0.4, r4 = 0.085 * (1 - j * 0.05); pts.push(on(e[0] + e[1] * (0.5 + Math.cos(a4) * r4), 3.49 + Math.sin(a4) * r4)); } B.pipe(pts, 0.008, iron, 4); }); }
      B.as('paint'); (function () { var F2 = KT.face(B, P8(2.86, k, 0)[0], P8(2.86, k, 0)[2], tx, tz), l2 = tl * 2.86 / 2.78; F2.box(-0.02, 3.58, l2 + 0.02, 3.72, -0.12, 0.03, cream); })();
    }
    // the roof: sixteen painted panels that sweep up to a gilded finial, ribs between, a boarded ceiling, a scalloped edge
    var pr = fine ? [[R, ey], [2.95, 3.88], [2.4, 4.08], [1.8, 4.34], [1.2, 4.66], [0.7, 4.99], [0.32, 5.3], [0.12, 5.55]] : [[R, ey], [2.0, 4.24], [0.9, 4.86], [0.12, 5.55]];
    for (k = 0; k < 16; k++) { var a0 = k / 16 * 6.2832, a1 = (k + 1) / 16 * 6.2832, am2 = (a0 + a1) / 2, cl = k % 2 ? green : cream; function at(r, y, an) { return [x + Math.sin(an) * r, y, z + Math.cos(an) * r]; }
      B.as('paint'); for (q = 0; q < pr.length - 1; q++) { var s0 = pr[q], s1 = pr[q + 1]; B.face(at(s0[0], s0[1], a0), at(s0[0], s0[1], a1), at(s1[0], s1[1], a1), at(s1[0], s1[1], a0), Math.sin(am2) * (s1[1] - s0[1]), s0[0] - s1[0], Math.cos(am2) * (s1[1] - s0[1]), cl); if (fine && !(k % 2)) { var g0 = at(s0[0], s0[1] + 0.01, a0), g1 = at(s1[0], s1[1] + 0.01, a0); B.as('metal').rod(g0[0], g0[1], g0[2], g1[0], g1[1], g1[2], 0.026, 0.024, '#5a6a5c', 5).as('paint'); } }
      B.as('board').face(at(R - 0.02, ey - 0.03, a0), at(R - 0.02, ey - 0.03, a1), at(0.02, 4.38, a1), at(0.02, 4.38, a0), 0, -1, 0, '#8d7a5a'); B.as('paint'); var n2 = fine ? 4 : 2; for (q = 0; q < n2; q++) { var u0 = q / n2, u1 = (q + 1) / n2, e0 = at(R, ey, a0), e1 = at(R, ey, a1); scallop(B, [lerp(e0[0], e1[0], u0), ey + 0.015, lerp(e0[2], e1[2], u0)], [lerp(e0[0], e1[0], u1), ey + 0.015, lerp(e0[2], e1[2], u1)], 0.2, Math.sin(am2), Math.cos(am2), cream); } }
    if (fine) { var rim = new THREE.TorusGeometry(R, 0.03, 6, 48); rim.rotateX(Math.PI / 2); B.as('metal').add(rim, green, x, ey + 0.01, z); }
    B.as('metal').turn([[0.14, 0], [0.18, 0.04], [0.10, 0.09], [0.07, 0.14], [0.15, 0.24], [0.17, 0.33], [0.12, 0.43], [0.05, 0.48], [0.035, 0.56], [0.06, 0.60], [0.03, 0.66], [0.012, 1.05], [0, 1.08]], x, 5.5, z, gold, fine ? 18 : 9).as();
    // 24 bulbs under the eaves; strings out to the six lamps round the green
    for (k = 0; k < 24; k++) { var ab = k / 24 * 6.283; bulb(x + Math.sin(ab) * 3.38, ey - 0.12, z + Math.cos(ab) * 3.38, false, 'band', k % 3 ? PALE : '#ffcf80', { d: 0.2 + (k % 12) * 0.06, halo: true, hs: 0.34 }); }
    PARK.forEach(function (l, i) { var dx = l[0] - x, dz = l[1] - z, dl = Math.hypot(dx, dz); string(x + dx / dl * 3.4, ey, z + dz / dl * 3.4, l[0] - dx / dl * 0.2, 2.86, l[1] - dz / dl * 0.2, 0.25, 0.5, 'band', [PALE, '#ffc070', '#ff9f80', PALE], 1.2 + i * 0.15, 5); });
    pool(x, z, 7.5, '#ffd8a0', 0.32, 'band');
    // the band: five players in navy and gold on the boards, shown for the walk
    var bb = new WR.Builder(), navy = '#26365a', BR = '#d6ab45';
    for (k = 0; k < 5; k++) { var ang = (k - 2) * 0.55 + Math.PI, one = new WR.Builder(), all = { body: one, skin: one, hair: one, hat: one, trim: one, legs: [new WR.Builder(), new WR.Builder()] };
      var arms = [[[[-0.25, 1.16, -0.12], [-0.05, 1.44, -0.27]], [[0.25, 1.16, -0.12], [0.05, 1.43, -0.24]]], [[[-0.25, 1.08, -0.10], [-0.03, 1.12, -0.32]], [[0.25, 1.12, -0.12], [0.03, 1.27, -0.25]]], [[[-0.27, 1.05, -0.12], [-0.16, 1.02, -0.32]], [[0.27, 1.05, -0.10], [0.15, 1.2, -0.34]]], [[[-0.30, 1.08, -0.08], [-0.27, 1.14, -0.29]], [[0.30, 1.08, -0.08], [0.27, 1.14, -0.29]]], [[[-0.30, 1.08, -0.10], [-0.20, 1.24, -0.32]], [[0.30, 1.08, -0.10], [0.20, 1.24, -0.32]]]][k];
      person(all, { coat: navy, trim: gold, skin: ['#e8c0a0', '#c89070', '#a87050', '#e2b08c', '#8a5a3a'][k], hair: ['#4a3322', '#1c1512', '#241a14', '#8a8078', '#17110e'][k], hat: navy, hatKind: 3, legs: '#1e2a46', arms: arms }); [-1, 1].forEach(function (s, i) { put(all.legs[i], one, 0, s * 0.085, 0.89, 0); one.as('metal').ball(s * 0.19, 1.345, 0, 0.055, 0.018, 0.055, gold, 9); });
      one.as('paint'); if (k === 0) { one.rod(0, 1.515, -0.10, 0, 1.49, -0.44, 0.008, 0.012, BR, 7).turn([[0.012, 0], [0.018, 0.08], [0.03, 0.13], [0.06, 0.17], [0.056, 0.172], [0.015, 0.09]], 0, 0, 0, BR, 16, new THREE.Matrix4().makeRotationX(-Math.PI / 2 - 0.07).setPosition(0, 1.49, -0.43)); one.pipe([[0, 1.50, -0.36], [0, 1.43, -0.38], [0, 1.41, -0.30], [0, 1.42, -0.20], [0, 1.49, -0.21]], 0.009, BR, 6); [0, 1, 2].forEach(function (v) { one.rod(0, 1.40, -0.23 - v * 0.03, 0, 1.52, -0.23 - v * 0.03, 0.009, 0.009, BR, 6); }); }
      else if (k === 1) { one.as('timber').rod(0, 1.52, -0.10, 0, 1.02, -0.38, 0.010, 0.014, '#1d1815', 8).turn([[0.014, 0], [0.018, 0.03], [0.036, 0.07], [0.03, 0.07], [0.012, 0.02]], 0, 0, 0, '#1d1815', 12, new THREE.Matrix4().makeRotationX(-Math.PI + 0.52).setPosition(0, 1.03, -0.375)).as('paint'); for (q = 0; q < 6; q++) one.disc(0, 1.44 - q * 0.07, -0.145 - q * 0.039, 0, 0.87, 0.49, 0.017, 0.008, '#c9c9c4', 8); }
      else if (k === 2) { var tb = new THREE.TorusGeometry(0.17, 0.045, 9, 24); tb.scale(1, 1.35, 1); one.add(tb, BR, 0, 1.13, -0.34).turn([[0.045, 0], [0.05, 0.2], [0.075, 0.36], [0.13, 0.47], [0.19, 0.53], [0.18, 0.535], [0.06, 0.36]], 0.12, 1.26, -0.34, BR, 20).pipe([[0, 1.515, -0.10], [-0.02, 1.50, -0.2], [-0.08, 1.38, -0.30], [-0.14, 1.28, -0.34]], 0.012, BR, 6); [0, 1, 2].forEach(function (v) { one.rod(-0.04 + v * 0.045, 1.02, -0.38, -0.04 + v * 0.045, 1.2, -0.38, 0.016, 0.016, '#e6c25c', 7); }); }
      else if (k === 3) { for (q = 0; q < 9; q++) one.as('cloth').box(-0.13 + q * 0.0325, 1.13, -0.27, 0.017, 0.27, 0.15, q % 2 ? '#8a1f22' : '#c23b30', 0, 0); one.as('paint').box(-0.18, 1.13, -0.27, 0.07, 0.30, 0.17, '#7a1a1e').box(0.18, 1.13, -0.27, 0.07, 0.30, 0.17, '#7a1a1e').box(0.215, 1.13, -0.33, 0.012, 0.27, 0.05, '#efe6d2', 0, 0); }
      else { one.as('paint').rod(-0.15, 1.02, -0.40, 0.15, 1.02, -0.40, 0.24, 0.24, '#f0e8d8', 24).as('metal'); [-0.15, 0.15].forEach(function (u) { one.rod(u - 0.018, 1.02, -0.40, u + 0.018, 1.02, -0.40, 0.25, 0.25, '#a32f27', 24); }); [-1, 1].forEach(function (s) { one.as('timber').rod(s * 0.2, 1.24, -0.32, s * 0.2, 1.17, -0.52, 0.008, 0.006, '#c9a678', 5).ball(s * 0.2, 1.165, -0.53, 0.024, 0.024, 0.024, '#efe6d2', 7); }); }
      one.as(); put(one, bb, ang, x + Math.sin(ang) * 1.5, 0.85, z + Math.cos(ang) * 1.5); }
    bb.as('metal'); [0, 2.094, 4.189].forEach(function (a) { bb.rod(x, 1.15, z + 0.3, x + Math.cos(a) * 0.24, 0.845, z + 0.3 + Math.sin(a) * 0.24, 0.01, 0.01, IRONB, 5); }); bb.rod(x, 1.1, z + 0.3, x, 1.75, z + 0.3, 0.014, 0.012, IRONB, 6).box(x, 1.79, z + 0.31, 0.44, 0.3, 0.012, '#3b3430').as('paint').box(x - 0.1, 1.80, z + 0.298, 0.18, 0.25, 0.008, '#f0e8d8', 0, 0).box(x + 0.1, 1.80, z + 0.298, 0.18, 0.25, 0.008, '#ece3d0', 0, 0).as();
    BANDM = bb.mesh(); BANDM.castShadow = BANDM.receiveShadow = true; BANDM.visible = false; scene.add(BANDM);
  }

  /* ---------- the lych gate, the notice board, the fair's banner ---------- */
  var LYCH = [];   // the two door pivots (they swing out for the lantern walk)
  function lychGate(scene, B) {
    var fine = WR.fine, q; B.as('timber');
    [[-1.62, 16.32], [1.62, 16.32], [-1.62, 16.68], [1.62, 16.68]].forEach(function (p) { B.as('stone').box(p[0], 0.1, p[1], 0.32, 0.2, 0.32, '#9d937e').as('timber').box(p[0], 1.32, p[1], 0.19, 2.25, 0.19, OAK, 0, 0.018); });
    [16.32, 16.68].forEach(function (z) { B.box(0, 2.46, z, 4.5, 0.17, 0.18, OAK2, 0, 0.016); if (fine) [-1, 1].forEach(function (s) { var P = [], k; for (k = 0; k <= 6; k++) { var a = k / 6 * 1.5708; P.push([s * (1.54 - 0.62 * (1 - Math.cos(a))), 1.72 + 0.68 * Math.sin(a), z]); } B.pipe(P, 0.045, OAK, 6); B.pipe(P.map(function (p) { return [s * 3.24 - p[0], p[1], z]; }).slice(0, 5), 0.04, OAK, 6); }); });
    [-1.62, 1.62].forEach(function (x) { B.box(x, 2.46, 16.5, 0.17, 0.17, 0.7, OAK2); B.bar(x - 0.045, 2.5, 16.44, x + 0.045, 3.2, 16.56, OAK2); B.box(x, 1.05, 16.5, 0.1, 0.12, 0.3, OAK); for (q = 0; q < 3; q++) B.box(x, 0.35 + q * 0.23, 16.5, 0.05, 0.2, 0.2, tone(OAK, 0.8 + 0.12 * q)); });
    KT.roof(B, -2.42, 15.78, 2.42, 17.22, 2.26, 1.02, 'x', { color: '#87513b', color2: '#7c4a37', board: '#59412c', ridge: '#7a4630', gable: { color: '#755639', surf: 'board', x0: -2.14, x1: 2.14, z0: 15.98, z1: 17.02 } });
    B.as('metal').rod(0, 2.42, 16.5, 0, 2.3, 16.5, 0.006, 0.006, IRONB, 4).as(); candleLantern(B, 0, 2.08, 16.5, 1.15, IRONB);
    bulb(0, 2.078, 16.5, true, 'church', CANDLE, { s: 0.024, flick: true, hs: 0.7, d: 0.2 });
    pool(0, 16.0, 2.4, CANDLE, 0.32, 'church');
    // the doors: low gates of oak pales, hung on the posts, swinging out toward the lane
    [-1, 1].forEach(function (sd) {
      var b = new WR.Builder(), w = 1.4, k, n = 8; b.as('timber'); function X(u) { return -sd * u; }
      b.bar(X(0.02), 0.1, -0.035, X(0.11), 1.34, 0.035, OAK2).bar(X(w - 0.09), 0.1, -0.035, X(w), 1.16, 0.035, OAK2); [0.26, 0.92].forEach(function (y) { b.bar(X(0.1), y, 0.0, X(w - 0.08), y + 0.095, 0.045, OAK2); }); b.rod(X(0.12), 0.95, 0.028, X(w - 0.1), 0.34, 0.028, 0.032, 0.032, OAK2, 4);
      for (k = 0; k < n; k++) { var u = 0.13 + k * (w - 0.24) / n; b.bar(X(u), 0.12, -0.03, X(u + (w - 0.24) / n - 0.03), 1.20 - 0.10 * Math.sin((k + 0.5) / n * Math.PI), -0.004, tone(OAK, 0.8 + 0.35 * ((k * 5) % 7) / 7)); }
      b.as('metal'); [0.305, 0.965].forEach(function (y) { b.bar(X(0.0), y - 0.02, 0.044, X(0.62), y + 0.02, 0.056, IRONB).rod(X(0), y - 0.05, 0, X(0), y + 0.05, 0, 0.024, 0.024, IRONB, 7); }); if (sd > 0) b.add(new THREE.TorusGeometry(0.045, 0.008, 5, 14), IRONB, X(w - 0.045), 0.86, 0.05); b.as();
      var m = b.mesh(); m.castShadow = m.receiveShadow = true; var piv = new THREE.Group(); piv.position.set(sd * 1.45, 0, 16.5); piv.add(m); scene.add(piv); LYCH.push({ piv: piv, side: sd });
    });
  }
  function signCanvas(c, title, lines, bg, ink) {
    var g = c.getContext('2d'), w = c.width, h = c.height, T = WR.T || function (s) { return s; }, wide = w > h * 3, m = wide ? 6 : 14;
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    var r = WR.rng(77); for (var k = 0; k < 900; k++) { g.fillStyle = r() < 0.5 ? 'rgba(0,0,0,.05)' : 'rgba(255,255,255,.05)'; g.fillRect(r() * w, r() * h, 2 + r() * 6, 1 + r() * 2); }
    g.strokeStyle = ink; g.lineWidth = wide ? 3 : 6; g.strokeRect(m, m, w - m * 2, h - m * 2);
    g.fillStyle = ink; g.textAlign = 'center'; g.textBaseline = 'middle';
    function fit(s, f, wt) { g.font = wt + ' ' + f + 'px Nunito, Georgia, serif'; while (g.measureText(s).width > w - 60 && f > 10) { f -= 2; g.font = wt + ' ' + f + 'px Nunito, Georgia, serif'; } }
    var tt = T(title); fit(tt, Math.round(h * (wide ? 0.4 : 0.15)), '800'); g.fillText(tt, w / 2, h * (wide ? 0.37 : 0.2));
    lines.forEach(function (l, i) { var s = T(l); fit(s, Math.round(h * (wide ? 0.22 : 0.1)), '600'); g.fillText(s, w / 2, h * (wide ? 0.74 + i * 0.2 : 0.42 + i * 0.16)); });
  }
  var SIGNS = [];
  function sign(scene, x, y, z, w, h, ry, title, lines, bg, ink, both) {
    var c = document.createElement('canvas'); c.width = 512; c.height = Math.round(512 * h / w); signCanvas(c, title, lines, bg, ink);
    var t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4;
    var m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshLambertMaterial({ map: t }));
    m.position.set(x, y, z); m.rotation.y = ry; scene.add(m);
    // a sign seen from both sides is printed on both (one double-sided face showed its words backwards from behind)
    if (both) { var back = new THREE.Mesh(m.geometry, m.material); back.rotation.y = Math.PI; m.add(back); }
    SIGNS.push({ c: c, t: t, title: title, lines: lines, bg: bg, ink: ink }); return m;
  }
  function redrawSigns() { SIGNS.forEach(function (s) { signCanvas(s.c, s.title, s.lines, s.bg, s.ink); s.t.needsUpdate = true; }); }

  /* ---------- the churchyard ---------- */
  // a headstone at (x, z), h high, its face turned to ry. kind: 0 a round top with shoulders, 1 a pointed top, 2 a scrolled top, 3 a plain cross
  function headstone(B, x, z, h, kind, ry, lean, color) {
    var b = new WR.Builder(), s = new THREE.Shape(), w = 0.29, k, fine = WR.fine, t = 0.12; if (kind === 3) { var a = 0.065; [[-a, 0], [a, 0], [a, h * 0.52], [0.22, h * 0.52], [0.22, h * 0.52 + a * 2], [a, h * 0.52 + a * 2], [a, h], [-a, h], [-a, h * 0.52 + a * 2], [-0.22, h * 0.52 + a * 2], [-0.22, h * 0.52], [-a, h * 0.52]].forEach(function (p, i) { if (i) s.lineTo(p[0], p[1]); else s.moveTo(p[0], p[1]); }); }
    else { s.moveTo(-w, 0); s.lineTo(w, 0); s.lineTo(w, h - 0.26); if (kind === 0) { s.quadraticCurveTo(w, h - 0.2, w - 0.07, h - 0.2); s.absarc(0, h - 0.22, w - 0.07, 0.1, Math.PI - 0.1, false); s.quadraticCurveTo(-w, h - 0.2, -w, h - 0.26); } else if (kind === 1) { s.quadraticCurveTo(w, h - 0.1, 0, h + 0.02); s.quadraticCurveTo(-w, h - 0.1, -w, h - 0.26); } else { s.quadraticCurveTo(w + 0.01, h - 0.15, w - 0.09, h - 0.15); s.quadraticCurveTo(w - 0.12, h, 0, h); s.quadraticCurveTo(-w + 0.12, h, -w + 0.09, h - 0.15); s.quadraticCurveTo(-w - 0.01, h - 0.15, -w, h - 0.26); } }
    var g = new THREE.ExtrudeGeometry(s, { depth: t - 0.03, bevelEnabled: fine, bevelSize: 0.012, bevelThickness: 0.015, bevelSegments: 1, curveSegments: fine ? 9 : 4 }), m = new THREE.Matrix4().makeRotationX(lean); g.translate(0, -0.03, -(t - 0.03) / 2); b.as('stone').geo(g, m, color, 0, true); g.dispose();
    // worn lettering, and a rose or a sun cut above it
    if (fine && kind !== 3) { var dk = tone(color, 0.5), f = t / 2 + 0.0015, r = WR.rng(Math.round(x * 37 + z * 91) + 700); [1, -1].forEach(function (e) { if (e < 0) return; for (k = 0; k < 5; k++) { var l = 0.15 + r() * 0.2, y = h * 0.62 - k * 0.065; b.box((r() - 0.5) * 0.03, y, f + y * lean, l, 0.011, 0.002, dk, 0, 0).box(-l * 0.2 + r() * 0.1, y, f + y * lean + 0.0006, 0.018, 0.013, 0.002, color, 0, 0); } var c = new THREE.TorusGeometry(0.052, 0.007, 4, 14); c.translate(0, h * 0.79, f + h * 0.79 * lean); b.add(c, dk, 0, 0, 0); for (k = 0; k < 6; k++) { var a2 = k / 6 * 3.1416; b.rod(Math.cos(a2) * 0.046, h * 0.79 + Math.sin(a2) * 0.046, f + h * 0.79 * lean, -Math.cos(a2) * 0.046, h * 0.79 - Math.sin(a2) * 0.046, f + h * 0.79 * lean, 0.0045, 0.0045, dk, 3); } }); }
    b.as(); put(b, B, ry, x, 0, z); if (kind === 3) B.as('stone').box(x, 0.09, z, 0.36, 0.18, 0.3, tone(color, 0.9), ry).as();
    var rr = WR.rng(Math.round(x * 71 + z * 13) + 60), n = fine ? 9 : 3; for (k = 0; k < n; k++) { var a3 = rr() * 6.283, cs = Math.cos(ry), sn = Math.sin(ry), u = Math.cos(a3) * 0.36, v = Math.sin(a3) * 0.13; KT.tuft(B, x + u * cs + v * sn, z - u * sn + v * cs, 0.14 + rr() * 0.16, rr, tone('#7a9a48', 1)); }
  }
  function churchyard(scene, B) {
    var st = '#a79d89', st2 = '#948b79', tx = TOMB.x, tz = TOMB.z, fine = WR.fine, k, q, r = WR.rng(1240);
    // the chest tomb: a moulded base, panelled sides between corner shafts, and a worn slab on top
    B.as('stone').bar(tx - 0.56, 0, tz - 0.96, tx + 0.56, 0.12, tz + 0.96, st2).bar(tx - 0.52, 0.12, tz - 0.92, tx + 0.52, 0.2, tz + 0.92, st).bar(tx - 0.44, 0.2, tz - 0.84, tx + 0.44, 0.80, tz + 0.84, st);
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (c) { B.turn([[0, 0.2], [0.075, 0.2], [0.075, 0.24], [0.05, 0.27], [0.05, 0.70], [0.075, 0.73], [0.075, 0.80], [0, 0.8]], tx + c[0] * 0.44, 0, tz + c[1] * 0.84, st2, fine ? 10 : 6); }); B.bar(tx - 0.55, 0.80, tz - 0.95, tx + 0.55, 0.86, tz + 0.95, st2).bar(tx - 0.56, 0.86, tz - 0.96, tx + 0.56, 0.94, tz + 0.96, tone(st, 1.06));
    var W = KT.face(B, tx - 0.44, tz - 0.84, 0, 1), S = KT.face(B, tx - 0.44, tz + 0.84, 1, 0); [[W, 0.12, 0.78], [W, 0.90, 1.56], [S, 0.12, 0.76]].forEach(function (p) { B.as('stone'); [[p[1], 0.28, p[2], 0.33], [p[1], 0.67, p[2], 0.72], [p[1], 0.33, p[1] + 0.05, 0.67], [p[2] - 0.05, 0.33, p[2], 0.67]].forEach(function (e) { p[0].box(e[0], e[1], e[2], e[3], 0, 0.022, tone(st, 1.08)); }); var m = (p[1] + p[2]) / 2; if (fine) { var a = p[0].at(m, 0.5, 0.008), t = new THREE.TorusGeometry(0.095, 0.014, 5, 18); B.add(t, st2, a[0], a[1], a[2], Math.atan2(p[0].nx, p[0].nz)); for (k = 0; k < 4; k++) { var b = p[0].at(m + Math.cos(k * 1.5708 + 0.785) * 0.045, 0.5 + Math.sin(k * 1.5708 + 0.785) * 0.045, 0.008); B.ball(b[0], b[1], b[2], 0.03, 0.03, 0.03, tone(st, 1.05), 7); } } });
    if (fine) for (k = 0; k < 6; k++) B.box(tx, 0.9405, tz - 0.55 + k * 0.17, 0.5 + 0.2 * r(), 0.002, 0.016, tone(st, 0.55), 0, 0); B.as();
    // headstones against the side walls, leaning a little, their faces to the path
    STONES.forEach(function (s, i) { var q2 = WR.rng(1200 + i), h = 0.75 + q2() * 0.35, lean = (q2() - .5) * 0.12; headstone(B, s[0], s[1], h + 0.12, [0, 2, 1, 0][i], s[0] < 0 ? Math.PI / 2 : -Math.PI / 2, lean, [st, '#9a9282', '#aaa294', '#8f897b'][i % 4]); });
    // a stone cross with a ring, on two steps, knotwork cut in its shaft
    var cx = CROSS.x, cz = CROSS.z; B.as('stone').box(cx, 0.09, cz, 0.52, 0.18, 0.52, st2, 0, 0.02).box(cx, 0.26, cz, 0.38, 0.16, 0.38, st, 0, 0.02); B.rod(cx, 0.32, cz, cx, 1.36, cz, 0.125, 0.095, st, 4); B.box(cx, 1.48, cz, 0.145, 0.62, 0.115, st, 0, 0.018).box(cx, 1.47, cz, 0.6, 0.145, 0.115, st, 0, 0.018).box(cx, 1.80, cz, 0.18, 0.07, 0.14, st2, 0, 0.018); [-0.3, 0.3].forEach(function (u) { B.box(cx + u, 1.47, cz, 0.05, 0.19, 0.13, st2, 0, 0.012); });
    B.add(new THREE.TorusGeometry(0.205, 0.034, 6, fine ? 30 : 14), st, cx, 1.47, cz); B.disc(cx, 1.47, cz, 0, 0, 1, 0.065, 0.16, st2, fine ? 16 : 8); if (fine) [1, -1].forEach(function (s) { [0, 1].forEach(function (e) { var P = []; for (k = 0; k <= 26; k++) { var u = k / 26; P.push([cx + 0.036 * Math.sin(u * 15.7 + e * Math.PI), 0.44 + u * 0.74, cz + s * (0.082 - 0.016 * u)]); } B.pipe(P, 0.009, tone(st, 1.12), 4); }); }); B.as();
    for (k = 0; k < (fine ? 14 : 5); k++) { var a4 = r() * 6.283; KT.tuft(B, cx + Math.cos(a4) * 0.33, cz + Math.sin(a4) * 0.33, 0.13 + r() * 0.12, r, tone('#7a9a48', 1)); }
    // six lanterns on iron crooks either side of the flagged path; the porch light and the lych lantern join them
    CROOKS.forEach(function (c, i) { crook(B, c[0], c[1], c[0] < 0 ? 1 : -1, 'church', 0.45 + (2 - Math.floor(i / 2)) * 0.3); pool(c[0] + (c[0] < 0 ? 0.32 : -0.32), c[1], 1.9, CANDLE, 0.32, 'church'); });
    B.as('metal').rod(11, 3.0, 8.1, 11, 3.0, 7.95, 0.014, 0.014, IRONB, 6).rod(11, 3.0, 7.96, 11, 2.98, 7.96, 0.008, 0.008, IRONB, 4).as(); candleLantern(B, 11, 2.75, 7.96, 1.05, IRONB); bulb(11, 2.748, 7.96, true, 'church', WARM, { s: 0.022, hs: 0.9, lamp: true, d: 0.1 });
    pool(11, 7.6, 3.2, WARM, 0.3, 'church');
    // the notice board by the gate to the fair, under its own little roof
    B.as('timber'); [-3.14, -2.06].forEach(function (x) { B.box(x, 0.95, 7.6, 0.085, 1.9, 0.085, OAK, 0, 0.012).box(x, 0.06, 7.6, 0.13, 0.12, 0.13, OAK2); }); B.bar(-3.1, 0.99, 7.57, -2.1, 1.85, 7.615, '#7b5a3a', 0.008); [[-3.12, 0.96, -2.08, 1.03], [-3.12, 1.81, -2.08, 1.88], [-3.12, 1.0, -3.05, 1.84], [-2.15, 1.0, -2.08, 1.84]].forEach(function (e) { B.bar(e[0], e[1], 7.6, e[2], e[3], 7.655, OAK2); });
    KT.roof(B, -3.36, 7.40, -1.84, 7.82, 1.88, 0.2, 'x', { color: '#7c4a37', board: OAK2, ridge: '#7a4630', t: 0.035 }); B.as();
    sign(scene, -2.6, 1.42, 7.622, 0.9, 0.76, 0, 'Lantern Walk tonight', ['Meet at the lych gate at dusk', 'Lanterns lit at the bandstand', 'Band, cocoa and a waltz'], '#e9dfc6', '#3a2a1a');
  }

  /* ---------- the orchard ---------- */
  function orchard(B) {
    var wood = '#a57b4c', wood2 = '#7e5c38', fine = WR.fine, k, r = WR.rng(2300);
    // apple crates stacked against the wall, a wheelbarrow full of fruit, a ladder against a tree
    [[-18.85, 6.4, 0.06, 0], [-18.15, 6.4, 0.06, 1], [-18.5, 6.4, 0.58, 2]].forEach(function (c) {
      crate(B, c[0], c[2] - 0.05, c[1], 0.66, 0.48, 0.62, c[3] ? wood : '#94703f', [0.02, -0.03, 0.06][c[3]]);
      for (k = 0; k < (fine ? 20 : 8); k++) { var u = (k % 5) * 0.115 - 0.23, v = ((k / 5) | 0) * 0.135 - 0.2; apple(B, c[0] + u + (r() - 0.5) * 0.03, c[2] + 0.37 + (r() - 0.5) * 0.04 - (c[3] === 1 || c[3] === 0 ? 0.03 : 0), c[1] + v + (r() - 0.5) * 0.03, 0.058, tone(k % 3 ? '#b8302a' : '#c8a83a', 0.8 + 0.4 * r()), fine ? 9 : 6); }
    });
    var wx = -11.1, wz = -7.9, tin = '#5f7078'; B.as('metal'); [[[-0.30, 0.34, -0.38], [0.30, 0.34, -0.38], [0.36, 0.72, -0.50], [-0.36, 0.72, -0.50], 0, 0.2, -1], [[-0.24, 0.34, 0.24], [0.24, 0.34, 0.24], [0.33, 0.72, 0.44], [-0.33, 0.72, 0.44], 0, -0.3, 1], [[-0.30, 0.34, -0.38], [-0.24, 0.34, 0.24], [-0.33, 0.72, 0.44], [-0.36, 0.72, -0.50], -1, -0.2, 0], [[0.30, 0.34, -0.38], [0.24, 0.34, 0.24], [0.33, 0.72, 0.44], [0.36, 0.72, -0.50], 1, -0.2, 0]].forEach(function (f) { var P = f.slice(0, 4).map(function (p) { return [wx + p[0], p[1], wz + p[2]]; }); B.face(P[0], P[1], P[2], P[3], f[4], f[5], f[6], tin); });
    B.pipe([[wx - 0.36, 0.72, wz - 0.50], [wx + 0.36, 0.72, wz - 0.50], [wx + 0.33, 0.72, wz + 0.44], [wx - 0.33, 0.72, wz + 0.44], [wx - 0.36, 0.72, wz - 0.48]].reduce(function (o, p, i, A) { if (i) for (var j = 1; j <= 4; j++) o.push([lerp(A[i - 1][0], p[0], j / 4), p[1], lerp(A[i - 1][2], p[2], j / 4)]); else o.push(p); return o; }, []), 0.014, '#4a5860', 5); B.as('soil').box(wx, 0.52, wz - 0.03, 0.56, 0.1, 0.72, '#4a3524', 0, 0);
    var wm2 = new THREE.Matrix4().makeRotationZ(Math.PI / 2).setPosition(wx, 0.2, wz - 0.55); B.as('paint').turn([[0.13, -0.045], [0.18, -0.045], [0.2, -0.02], [0.2, 0.02], [0.18, 0.045], [0.13, 0.045]], 0, 0, 0, '#26241f', fine ? 22 : 10, wm2).as('metal').turn([[0, -0.03], [0.13, -0.035], [0.13, 0.035], [0, 0.03]], 0, 0, 0, '#8a3a24', fine ? 18 : 9, wm2); B.rod(wx - 0.15, 0.2, wz - 0.55, wx + 0.15, 0.2, wz - 0.55, 0.014, 0.014, IRONB, 6);
    [-1, 1].forEach(function (s) { B.as('timber').rod(wx + s * 0.13, 0.2, wz - 0.58, wx + s * 0.31, 0.62, wz + 0.49, 0.024, 0.024, wood2, 6).as('metal').rod(wx + s * 0.25, 0.42, wz + 0.05, wx + s * 0.27, 0.0, wz + 0.22, 0.014, 0.014, IRONB, 5).rod(wx + s * 0.27, 0.0, wz + 0.22, wx + s * 0.26, 0.36, wz + 0.3, 0.014, 0.014, IRONB, 5).as('paint').rod(wx + s * 0.3, 0.6, wz + 0.4, wx + s * 0.315, 0.63, wz + 0.5, 0.03, 0.03, '#26241f', 7); }); B.as();
    for (k = 0; k < (fine ? 30 : 9); k++) { var a = k * 2.4, d = 0.31 * Math.sqrt(k / 30), up = k < 18 ? 0.63 : 0.72; apple(B, wx + Math.cos(a) * d * (k < 18 ? 1.05 : 0.6), up + (r() - 0.5) * 0.03, wz - 0.03 + Math.sin(a) * d * (k < 18 ? 1.25 : 0.7), 0.056, tone(k % 3 ? '#c8a83a' : '#b8302a', 0.8 + 0.4 * r()), fine ? 9 : 6); }
    // the ladder against the middle apple tree
    var t = TREES.filter(function (q) { return q.kind === 'apple'; })[3]; B.as('timber'); [-1, 1].forEach(function (s) { B.rod(t.x + 1.25, 0, t.z + s * 0.22, t.x + 0.36, 2.42, t.z + s * 0.15, 0.03, 0.025, wood, 7); });
    for (var q2 = 1; q2 < 9; q2++) { var f = q2 / 9; B.rod(lerp(t.x + 1.25, t.x + 0.36, f), 2.42 * f, t.z - lerp(0.22, 0.15, f), lerp(t.x + 1.25, t.x + 0.36, f), 2.42 * f, t.z + lerp(0.22, 0.15, f), 0.015, 0.015, '#b98f5e', 6); } B.as();
    // two lanterns hung in every apple tree
    TREES.forEach(function (tr, i) {
      if (tr.kind !== 'apple') return;
      for (var q = 0; q < 2; q++) {
        var a2 = (i * 1.7 + q * 3.1) % 6.283, x = tr.x + Math.cos(a2) * tr.R * 0.62, z = tr.z + Math.sin(a2) * tr.R * 0.62, y = tr.cy - tr.RY * 0.62;
        WIRES.push(x, y + 0.5, z, x, y + 0.23, z); candleLantern(B, x, y, z, 1, IRONB);
        bulb(x, y - 0.002, z, true, 'orchard', CANDLE, { s: 0.021, flick: true, hs: 0.65, d: 0.25 + ((i * 2 + q) % 5) * 0.22 });
        pool(x, z, 2.2, CANDLE, 0.3, 'orchard');
      }
    });
  }

  /* ---------- round the walls: the lane, yews, hedges, the far hills ---------- */
  function beyond(B, ctx) {
    var r = WR.rng(4400), fine = WR.fine, k;
    // yews by the church and along the lane, dark and round
    [[5.9, 17.0, 1.05], [9.5, 16.4, 0.9], [-5.8, 17.8, 1.0], [6.35, 7.9, 0.8], [19.5, 15.8, 1.2], [-25.4, -10.5, 1.1], [10.6, -23, 1.2]].forEach(function (y, i) {
      var h = y[2] * 2.1; KT.limb(B, [[y[0], -0.1, y[1], 0.24], [y[0] + 0.03, 0.4, y[1], 0.17], [y[0], h * 0.5, y[1], 0.1]], 0, 0, '#5a3a2e', 8); [[0, 0.42, 0, 1.15, 0.62], [0.05, 0.92, -0.05, 0.86, 0.55], [-0.04, 1.32, 0.04, 0.5, 0.42]].forEach(function (c, n) { KT.bush(B, y[0] + c[0], 0.25 + h * c[1] * 0.82, y[1] + c[2], y[2] * c[3], h * c[4] * 0.62, y[2] * c[3], lin(n ? '#3f6540' : '#35583a'), { size: 0.36 }); });
    });
    // the lane outside the churchyard gate, worn into two tracks, with banks of long grass and clipped hedges
    B.as('gravel').bar(-64, -0.02, 17.35, 60, 0.012, 19.7, '#a89774', 0).as('soil'); [17.95, 18.95].forEach(function (z) { B.bar(-64, 0, z - 0.2, 60, 0.018, z + 0.2, '#8a7656', 0); }); B.as('gravel').bar(-1.4, -0.01, 16.7, 1.4, 0.016, 17.5, '#a89774', 0).as();
    for (k = 0; k < (fine ? 230 : 60); k++) { var x = -26 + r() * 50, s = r() < 0.5, z = s ? 17.3 - r() * 0.25 : 19.75 + r() * 0.3; if (s && Math.abs(x) < 1.6) continue; KT.tuft(B, x, z, 0.24 + r() * 0.26, r, tone('#86984a', 1)); } if (fine) for (k = 0; k < 70; k++) KT.tuft(B, -22 + r() * 42, 18.45 + (r() - 0.5) * 0.3, 0.12 + r() * 0.1, r, tone('#8a9a4c', 1));
    [[-24, -12, 20.2, 20.75], [-3.6, 1.8, 20.2, 20.75], [8.4, 9.4, 20.2, 20.75], [14.8, 22, 20.2, 20.75], [-23, -7.2, 16.3, 16.8]].forEach(function (h) { KT.hedge(B, h[0], h[1], h[2], h[3], 1.05, { color: '#5f7d3a' }); });
    function clear(x, z) { return Math.abs(z - 18.5) < 5 || COTS.some(function (c) { return Math.hypot(c[0] - x, c[1] - z) < 6; }) || x > 3 && x < 27 && z > 4 && z < 20; }
    KT.country(ctx, { x: -7, z: -4, rx: 36, rz: 36, n: 46, spread: 0.6, seed: 4401, skip: clear });
  }

  /* ---------- the windows that light up as the evening comes on ---------- */
  // window glass whose lamps are only as bright as userData.lit (0 to 1)
  function glassMat() { var u = { value: 0 }, m = WR.surf.pane({ dim: u }); m.userData.lit = u; return m; }
  var GLASS = [];   // [cottages in three sets, the church]

  /* ---------- soft dark patches under the trees (Low only: no shadow map) ---------- */
  var BLOBS = null;
  function blobs(scene) {
    var c = document.createElement('canvas'); c.width = c.height = 64; var g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 4, 32, 32, 32);
    gr.addColorStop(0, 'rgba(20,16,8,.5)'); gr.addColorStop(1, 'rgba(20,16,8,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    var geo = new THREE.PlaneGeometry(2, 2), mat = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false });
    BLOBS = new THREE.Group();
    TREES.forEach(function (t) { var m = new THREE.Mesh(geo, mat); m.rotation.x = -Math.PI / 2; m.position.set(t.x + 0.5, 0.021, t.z + 0.3); m.scale.set(t.R * 1.25, t.R * 1.1, 1); BLOBS.add(m); });
    scene.add(BLOBS);
  }

  /* ---------- everything, from plan.draw ---------- */
  var crownMesh = null, appleMesh = null, BANNER = null;
  var CROWN = { uFull: { value: new Float32Array(16).fill(1) }, uShiv: { value: new Float32Array(16) }, uT: { value: 0 } };
  function drawAll(ctx) {
    var B = ctx.B, scene = ctx.scene;
    KT = WR.kit; tone = KT.tone; GLS = new WR.Builder(); lmMake();
    // the trees: wood in the garden's batch, every crown in one mesh, apples in another
    makeApples(); TREES.forEach(function (t) { t.lumps = lumpsOf(t); treeWood(B, t); });
    var CM = crownMats(); crownMesh = new THREE.Mesh(crownGeometry(), CM[0]); crownMesh.castShadow = crownMesh.receiveShadow = true; crownMesh.customDepthMaterial = CM[1]; scene.add(crownMesh);
    var ab = new WR.Builder(); apple(ab, 0, 0, 0, 0.066, '#ffffff'); appleMesh = new THREE.InstancedMesh(ab.geometry(), WR.surf.skin(), APPLES.length);
    var col = new THREE.Color(); APPLES.forEach(function (a, i) { appleMesh.setColorAt(i, col.copy(lin(a.red ? '#b8302a' : '#a8b03a'))); });
    appleMesh.castShadow = false; appleMesh.receiveShadow = true; scene.add(appleMesh); applesAll();
    // buildings, with their windows in their own meshes
    var WB = [new WR.Builder(), new WR.Builder(), new WR.Builder()], CW = new WR.Builder();
    COTS.forEach(function (c, k) { cottage(B, WB[k % 3], c, k); });
    church(B, CW, scene);
    WB.concat([CW]).forEach(function (b, i) { var m = b.mesh(glassMat()); scene.add(m); GLASS[i] = m.material; });
    lychGate(scene, B); churchyard(scene, B);
    // the gate lamps
    GLAMP.forEach(function (g) { parkLamp(B, g[0], g[1], g[2], 3.0); pool(g[0], g[1], 3.4, WARM, 0.42, g[2]); });
    // the fair: stalls, awnings, lantern strings, bunting, a banner over the gate from the churchyard
    fairProps(B, scene); fairStrings(B); STALLS.forEach(function (s) { awning(scene, s); });
    BANNER = sign(scene, (POLES[0][0] + POLES[1][0]) / 2, 2.42, POLES[0][1], 3.6, 0.56, 0, 'Harvest Fair', ['Lantern Walk tonight'], '#f2e6c8', '#8a2a20', true);
    [2.72, 2.12].forEach(function (y) { B.as('timber').rod(POLES[0][0] + 0.06, y, POLES[0][1], POLES[1][0] - 0.06, y, POLES[0][1], 0.02, 0.02, OAK2, 7); }); B.as();
    orchard(B);
    // the green: the bandstand and the six lamps round it
    bandstand(scene, B);
    PARK.forEach(function (l, i) { parkLamp(B, l[0], l[1], 'park', 3.0); var G2 = group('park'); G2.bulbs[G2.bulbs.length - 1].d = i * 0.35; pool(l[0], l[1], 3.6, WARM, 0.45, 'park'); });
    beyond(B, ctx); blobs(scene);
    lights(scene, B);   // bulbs, halos and wires
    var gl = GLS.mesh(WR.surf.glass()); gl.renderOrder = 2; gl.userData.lnSkip = true; scene.add(gl);
  }

  /* ---------- the light map: pools of lamplight painted into one small texture that lit surfaces read ----------
     It covers x -26..12, z -28..21 at 0.25 m a texel. Each pool is (1 - d²/R²)² of its colour, times its group's
     level; the texture keeps the square root (more steps in the dim parts) and the shaders square it back. */
  var LM = { x0: -26, z0: -28, w: 38, h: 49 }, LM_W = 152, LM_H = 196, LMAX = 1.6;
  var lmData = new Uint8Array(LM_W * LM_H * 4), lmAcc = new Float32Array(LM_W * LM_H * 3), lmTex = null, lmDirty = true, lmT = 0;
  var LMU = { uLm: { value: null }, uLmR: { value: new THREE.Vector4(LM.x0, LM.z0, 1 / LM.w, 1 / LM.h) }, uLmK: { value: 0 }, uLmH: { value: 0.16 } };
  function lmMake() {
    lmTex = new THREE.DataTexture(lmData, LM_W, LM_H, THREE.RGBAFormat); lmTex.magFilter = lmTex.minFilter = THREE.LinearFilter; lmTex.needsUpdate = true; LMU.uLm.value = lmTex;
  }
  function stamp(P, L) {
    var R = P.R, i0 = Math.max(0, Math.floor((P.x - R - LM.x0) * 4)), i1 = Math.min(LM_W - 1, Math.ceil((P.x + R - LM.x0) * 4)), j0 = Math.max(0, Math.floor((P.z - R - LM.z0) * 4)), j1 = Math.min(LM_H - 1, Math.ceil((P.z + R - LM.z0) * 4)), iR = 1 / (R * R);
    for (var j = j0; j <= j1; j++) { var dz = LM.z0 + (j + 0.5) * 0.25 - P.z; for (var i = i0; i <= i1; i++) { var dx = LM.x0 + (i + 0.5) * 0.25 - P.x, q = 1 - (dx * dx + dz * dz) * iR; if (q <= 0) continue; q *= q * L; var o = (j * LM_W + i) * 3; lmAcc[o] += P.r * q; lmAcc[o + 1] += P.gg * q; lmAcc[o + 2] += P.b * q; } }
  }
  function lmPaint() {
    lmAcc.fill(0);
    for (var name in GROUPS) { var G = GROUPS[name]; if (G.level <= 0) continue; for (var k = 0; k < G.pools.length; k++) stamp(G.pools[k], G.level); }
    for (var e = 0; e < FIN.np; e++) stamp(FIN.pools[e], 1);
    for (var n = 0, m = 0; n < lmAcc.length; n += 3, m += 4) { lmData[m] = Math.min(255, Math.sqrt(lmAcc[n] / LMAX) * 255 + 0.5); lmData[m + 1] = Math.min(255, Math.sqrt(lmAcc[n + 1] / LMAX) * 255 + 0.5); lmData[m + 2] = Math.min(255, Math.sqrt(lmAcc[n + 2] / LMAX) * 255 + 0.5); lmData[m + 3] = 255; }
    if (lmTex) lmTex.needsUpdate = true; lmDirty = false;
  }
  // the lamplight at a spot (linear rgb, before the darkness gain): for the hands and tools in front of the camera
  function lmAt(x, z) { var i = Math.floor((x - LM.x0) * 4), j = Math.floor((z - LM.z0) * 4); if (i < 0 || j < 0 || i >= LM_W || j >= LM_H) return null; var o = (j * LM_W + i) * 3; return [lmAcc[o], lmAcc[o + 1], lmAcc[o + 2]]; }

  // any Lambert material: add the light map (by world position, fading out with height) to what it already shows
  var LM_VERT = '#include <project_vertex>\n\t{ vec4 lmw = vec4( transformed, 1.0 );\n#ifdef USE_INSTANCING\n\tlmw = instanceMatrix * lmw;\n#endif\n\tvLmW = ( modelMatrix * lmw ).xyz; }\n';
  // the lamps' direction is the way the map gets brighter: what faces them is lit more than what is turned away or looks down
  var LM_FRAG = '{ vec2 lmU = vec2( ( vLmW.x - uLmR.x ) * uLmR.z, ( vLmW.z - uLmR.y ) * uLmR.w ); vec3 lmT = texture2D( uLm, lmU ).rgb; lmT *= lmT;\n\tfloat lmIn = step( 0.0, lmU.x ) * step( lmU.x, 1.0 ) * step( 0.0, lmU.y ) * step( lmU.y, 1.0 ), lmF = 1.0;\n' +
    '#ifdef LM_DIR\n\tvec3 lmW3 = vec3( 0.4, 0.5, 0.1 ), lmA = texture2D( uLm, lmU + vec2( uLmR.z * 0.7, 0.0 ) ).rgb, lmB = texture2D( uLm, lmU + vec2( 0.0, uLmR.w * 0.7 ) ).rgb; float lmL = dot( lmT, lmW3 ); vec2 lmG = vec2( dot( lmA * lmA, lmW3 ), dot( lmB * lmB, lmW3 ) ) - lmL; float lmGl = length( lmG ); vec3 lmN = inverseTransformDirection( normal, viewMatrix );\n' +
    '\tlmF = 0.70 + 0.30 * max( lmN.y, 0.0 ) + 0.28 * min( lmN.y, 0.0 ) + 0.50 * dot( lmN.xz, lmG / max( lmGl, 1e-5 ) ) * min( 1.0, lmGl / ( lmL * 0.3 + 1e-4 ) );\n#endif\n' +
    '\toutgoingLight += diffuseColor.rgb * lmT * ( uLmK * lmIn * max( lmF, 0.0 ) ) * clamp( 1.0 - vLmW.y * uLmH, 0.0, 1.0 ); }\n\t#include <envmap_fragment>';
  function lmApply(sh) {
    sh.uniforms.uLm = LMU.uLm; sh.uniforms.uLmR = LMU.uLmR; sh.uniforms.uLmK = LMU.uLmK; sh.uniforms.uLmH = LMU.uLmH;
    sh.vertexShader = 'varying vec3 vLmW;\n' + sh.vertexShader.replace('#include <project_vertex>', LM_VERT);
    sh.fragmentShader = (WR.fine ? '#define LM_DIR\n' : '') + 'uniform sampler2D uLm;\nuniform vec4 uLmR;\nuniform float uLmK;\nuniform float uLmH;\nvarying vec3 vLmW;\n' + sh.fragmentShader.replace('#include <envmap_fragment>', LM_FRAG);
  }
  function lmPatch(m) {
    if (!m || !m.isMeshLambertMaterial || m.userData.lnLm) return; m.userData.lnLm = true;
    var prev = m.hasOwnProperty('onBeforeCompile') ? m.onBeforeCompile : null, k0 = m.hasOwnProperty('customProgramCacheKey') ? m.customProgramCacheKey.call(m) : '';
    m.onBeforeCompile = function (sh, r) { if (prev) prev.call(this, sh, r); lmApply(sh); };
    m.customProgramCacheKey = function () { return k0 + '|lnlm'; };
    m.needsUpdate = true;
  }
  function lmPatchAll(root) { root.traverse(function (o) { if (!o.isMesh || o.userData.lnSkip) return; (Array.isArray(o.material) ? o.material : [o.material]).forEach(lmPatch); }); }

  /* the crowns: each spray of leaves shrinks to its own twig as its tree empties (aLump.w is how full the tree is when it
     goes), sways a little and shivers when shaken. Sprays right in front of the camera fold away, so you never see a
     crown from inside. The shadow pass gets the same shrinking. */
  var CROWN_PARS = 'attribute vec4 aLump;\nattribute float aTree;\nuniform float uFull[ 16 ];\nuniform float uShiv[ 16 ];\nuniform float uT;\n';
  var CROWN_VERT = '#include <begin_vertex>\n\t{ int ti = int( aTree + 0.5 ); float sv = uShiv[ ti ];\n' +
    '\tfloat kk = aLump.w < 0.0 ? 1.0 : smoothstep( aLump.w - 0.045, aLump.w + 0.045, uFull[ ti ] );\n' +
    '#ifndef LN_DEPTH\n\tkk *= smoothstep( 0.45, 1.25, distance( cameraPosition, aLump.xyz ) );\n#endif\n' +
    '\ttransformed = aLump.xyz + ( transformed - aLump.xyz ) * kk;\n' +
    '\tfloat hh = max( 0.0, transformed.y - 1.2 ), ph = aTree * 1.73;\n' +
    '\tvec2 sw = vec2( sin( uT * 0.8 + ph + transformed.x * 0.15 ), cos( uT * 0.63 + ph * 1.3 + transformed.z * 0.15 ) ) * 0.012 * hh;\n' +
    '\tsw += vec2( sin( uT * 1.9 + aLump.x * 2.0 + aLump.y ), cos( uT * 1.6 + aLump.z * 2.0 ) ) * 0.016;\n' +
    '\tsw += vec2( sin( uT * 29.0 + aLump.x * 4.0 + aLump.y * 3.0 ), cos( uT * 23.0 + aLump.z * 4.0 ) ) * 0.12 * sv;\n' +
    '\ttransformed.xz += sw; transformed.y += sv * 0.05 * sin( uT * 17.0 + aLump.y * 5.0 ); }\n';
  function crownMats() {
    var S = WR.surf, m = S.leafBase(WR.fine), d = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: m.map, alphaTest: 0.42, side: THREE.DoubleSide });
    function own(sh, def) { sh.uniforms.uFull = CROWN.uFull; sh.uniforms.uShiv = CROWN.uShiv; sh.uniforms.uT = CROWN.uT; sh.vertexShader = def + CROWN_PARS + sh.vertexShader.replace('#include <begin_vertex>', CROWN_VERT); }
    S.patch(m, 'lncrown', function (sh) { own(sh, ''); sh.fragmentShader = S.leafFrag(sh.fragmentShader); });
    d.onBeforeCompile = function (sh) { own(sh, '#define LN_DEPTH\n'); }; d.customProgramCacheKey = function () { return 'lncrowndepth'; };
    return [m, d];
  }

  /* ---------- bulbs, halos and wires ---------- */
  var BULBM = [null, null], HALOM = null, HALOU = { uGain: { value: 1 } }, OFF = lin('#3b342c'), mtx = new THREE.Matrix4();
  var HALO_V = 'varying vec2 vQ;\nvarying vec3 vC;\nvoid main() {\n\tvec4 c = modelViewMatrix * instanceMatrix * vec4( 0.0, 0.0, 0.0, 1.0 );\n\tfloat s = length( instanceMatrix[ 0 ].xyz );\n\tc.xyz += normalize( - c.xyz ) * min( s * 0.6, 0.3 );\n\tc.xy += position.xy * s;\n\tvQ = position.xy; vC = instanceColor;\n\tgl_Position = projectionMatrix * c;\n}';
  var HALO_F = 'uniform float uGain;\nvarying vec2 vQ;\nvarying vec3 vC;\nvoid main() {\n\tfloat d = length( vQ ); if ( d > 1.0 ) discard;\n\tfloat a = exp( - d * d * 5.0 ) * ( 1.0 - d ) * uGain;\n\tgl_FragColor = vec4( vC * a, 1.0 );\n}';
  // a small bulb hangs from a dark cap; a big one is a flame or a gas mantle, fat below and drawn out to a tip
  function bulbShape(big) {
    var b = new WR.Builder(), n = WR.fine ? 7 : 5; if (big) return b.turn([[0, -1], [0.55, -0.82], [0.92, -0.25], [0.8, 0.3], [0.42, 0.85], [0.14, 1.25], [0, 1.4]], 0, 0, 0, '#ffffff', n).geometry();
    return b.turn([[0, -1.1], [0.62, -0.86], [0.95, -0.2], [0.78, 0.45], [0.44, 0.9]], 0, 0, 0, '#ffffff', n).turn([[0.44, 0.85], [0.46, 1.5], [0, 1.6]], 0, 0, 0, '#1a1512', n).geometry();
  }
  function lights(scene, B) {
    var sets = [BULBS.filter(function (b) { return !b.big; }), BULBS.filter(function (b) { return b.big; })], geos = [bulbShape(false), bulbShape(true)], k;
    sets.forEach(function (list, k) {
      if (!list.length) return;
      var m = new THREE.InstancedMesh(geos[k], new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, fog: false }), list.length); m.userData.lnSkip = true;
      list.forEach(function (b, i) { b.mesh = k; b.idx = i; mtx.makeScale(b.s, b.s, b.s); mtx.setPosition(b.x, b.y, b.z); m.setMatrixAt(i, mtx); m.setColorAt(i, OFF); });
      m.instanceMatrix.needsUpdate = true; m.computeBoundingSphere(); scene.add(m); BULBM[k] = m;
    });
    var hl = BULBS.filter(function (b) { return b.halo; });
    HALOM = new THREE.InstancedMesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: HALOU, vertexShader: HALO_V, fragmentShader: HALO_F, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }), hl.length);
    var zero = new THREE.Color(0, 0, 0);
    hl.forEach(function (b, i) { b.hidx = i; mtx.makeScale(b.hs, b.hs, b.hs); mtx.setPosition(b.x, b.y, b.z); HALOM.setMatrixAt(i, mtx); HALOM.setColorAt(i, zero); });
    HALOM.instanceMatrix.needsUpdate = true; HALOM.computeBoundingSphere(); HALOM.renderOrder = 5; HALOM.userData.lnSkip = true; scene.add(HALOM);
    B.as('metal'); var wr = WR.fine ? 0.0055 : 0.009; for (k = 0; k < WIRES.length; k += 6) B.rod(WIRES[k], WIRES[k + 1], WIRES[k + 2], WIRES[k + 3], WIRES[k + 4], WIRES[k + 5], wr, wr, '#1d1a18', 3); B.as();
  }
  // a bulb's brightness 0..1 (lv): its colour and its halo
  function setBulb(b, lv) {
    if (b.lv === lv) return; b.lv = lv;
    var m = BULBM[b.mesh], c = m.instanceColor.array, o = b.idx * 3;
    c[o] = OFF.r + (b.on[0] - OFF.r) * lv; c[o + 1] = OFF.g + (b.on[1] - OFF.g) * lv; c[o + 2] = OFF.b + (b.on[2] - OFF.b) * lv; m.instanceColor.needsUpdate = true;
    if (b.hidx >= 0) { var h = HALOM.instanceColor.array, q = b.hidx * 3; h[q] = b.dc[0] * lv; h[q + 1] = b.dc[1] * lv; h[q + 2] = b.dc[2] * lv; HALOM.instanceColor.needsUpdate = true; }
  }
  // how a bulb comes on, t seconds after its turn: a lamp stutters, a candle catches
  function catchOn(b, t) {
    if (t <= 0) return 0;
    if (b.flick) return t > 0.5 ? 1 : sstep(0, 0.5, t) * (0.7 + 0.3 * Math.sin(t * 40));
    return t > 0.42 ? 1 : t < 0.05 ? 0.9 : t < 0.1 ? 0.15 : t < 0.15 ? 1 : t < 0.22 ? 0.3 : sstep(0.22, 0.42, t);
  }
  var tinkT = 0;
  // a group comes on (once): bulbs one after another, pools fading up. Instant: as it was when the game was saved.
  function groupOn(name, instant) {
    var G = GROUPS[name]; if (!G || G.on) return; G.on = true; G.done = false; G.t = instant ? G.max + 5 : 0; G.quiet = !!instant; lmDirty = true;
  }
  function lightsTick(dt, ctx) {
    var any = false, now = CROWN.uT.value, A = ctx.Audio;
    for (var name in GROUPS) { var G = GROUPS[name]; if (!G.on || G.done) continue; any = true; G.t += dt;
      G.level = clamp(G.t / (G.max + 0.8), 0, 1);
      for (var k = 0; k < G.bulbs.length; k++) { var b = G.bulbs[k], t = G.t - b.d, was = b.lv;
        setBulb(b, b.flick && t > 0.5 && b.lv > 0 ? b.lv : catchOn(b, t));
        if (!G.quiet && was <= 0 && b.lv > 0 && A.ready && tinkT <= 0) { tinkT = 0.07; A.tone('sine', (b.flick ? 1800 : 2600) + srnd() * 900, 1500, 0.07, 0.012); } }
      if (G.t > G.max + 0.8) { G.done = true; G.level = 1; for (k = 0; k < G.bulbs.length; k++) if (!G.bulbs[k].flick) setBulb(G.bulbs[k], 1); lmDirty = true; } }
    tinkT -= dt;
    // candles and lantern flames: a soft, uneven flicker
    for (var i = 0; i < BULBS.length; i++) { var c = BULBS[i]; if (!c.flick || c.lv <= 0 || !GROUPS[c.g].on) continue; var gt = GROUPS[c.g].t - c.d; if (gt < 0.5) continue;
      var s = c.seed * 1.37; setBulb(c, Math.round((0.84 + 0.1 * Math.sin(now * 7.3 + s) + 0.06 * Math.sin(now * 17.1 + s * 2.1) * Math.sin(now * 2.3 + s)) * 64) / 64); }
    if (any) { lmT += dt; if (lmT > 0.1) { lmT = 0; lmDirty = true; } }
    if (lmDirty) lmPaint();
  }

  /* ---------- the sky: a gradient, the sun's glow, soft clouds, stars and the moon, all in one small shader ---------- */
  var SKY_V = 'varying vec3 vDir;\nvoid main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }';
  var SKY_F = [
    'uniform vec3 uZen; uniform vec3 uHor; uniform vec3 uGlow; uniform vec3 uCloud; uniform vec3 uSunDir; uniform vec3 uMoonDir; uniform vec3 uSunCol;',
    'uniform float uCloudAmt; uniform float uStars; uniform float uMoon; uniform float uT; uniform float uSunVis;',
    'varying vec3 vDir;',
    'float h21( vec2 p ) { p = fract( p * vec2( 123.34, 456.21 ) ); p += dot( p, p + 45.32 ); return fract( p.x * p.y ); }',
    'float vn( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f ); return mix( mix( h21( i ), h21( i + vec2( 1.0, 0.0 ) ), f.x ), mix( h21( i + vec2( 0.0, 1.0 ) ), h21( i + vec2( 1.0, 1.0 ) ), f.x ), f.y ); }',
    'float fbm( vec2 p ) { float s = 0.0, a = 0.5; for ( int i = 0; i < 4; i ++ ) { s += a * vn( p ); p = p * 2.03 + vec2( 17.1, 9.2 ); a *= 0.5; } return s; }',
    'void main() {',
    '  vec3 d = normalize( vDir ); float h = max( d.y, 0.0 );',
    '  vec3 col = mix( uHor, uZen, pow( h, 0.5 ) );',
    '  vec2 sa = normalize( uSunDir.xz + 1e-5 ), da = normalize( d.xz + 1e-5 );',
    '  float band = pow( dot( sa, da ) * 0.5 + 0.5, 3.0 ) * exp( - h * 6.0 );',
    '  col = mix( col, uGlow, band * 0.6 );',
    '  float sd = max( dot( d, uSunDir ), 0.0 );',
    '  col += uGlow * ( pow( sd, 6.0 ) * 0.3 + pow( sd, 48.0 ) * 0.55 ) * uSunVis;',
    '  float cov = 0.0;',
    '  if ( d.y > 0.0 ) {',
    '    vec2 cp = d.xz / ( d.y + 0.18 ) * 1.7 + vec2( uT * 0.004, uT * 0.0016 );',
    '    cov = smoothstep( 0.55 - uCloudAmt * 0.25, 0.88, fbm( cp ) ) * smoothstep( 0.0, 0.16, d.y );',
    '    col = mix( col, uCloud * ( 0.85 + 0.35 * pow( sd, 4.0 ) * uSunVis ), cov * 0.85 );',
    '    vec3 ad = abs( d ); float fc; vec2 uv;',
    '    if ( ad.x >= ad.y && ad.x >= ad.z ) { fc = d.x > 0.0 ? 0.0 : 1.0; uv = d.yz / ad.x; }',
    '    else if ( ad.y >= ad.z ) { fc = 2.0; uv = d.xz / ad.y; } else { fc = d.z > 0.0 ? 4.0 : 5.0; uv = d.xy / ad.z; }',
    '    vec2 g = ( uv * 0.5 + 0.5 ) * 90.0, ci = floor( g ), f = fract( g ); float r = h21( ci + fc * 131.0 );',
    '    if ( r > 0.985 && uStars > 0.0 ) { vec2 sp = vec2( h21( ci + 7.1 + fc ), h21( ci + 3.3 + fc ) ) * 0.6 + 0.2;',
    '      float b = smoothstep( 0.17, 0.0, length( f - sp ) ) * ( 0.65 + 0.35 * sin( uT * ( 1.3 + r * 30.0 ) + r * 400.0 ) ) * ( 0.5 + 33.0 * ( r - 0.985 ) );',
    '      col += vec3( 0.86, 0.9, 1.0 ) * b * uStars * ( 1.0 - cov ) * smoothstep( 0.03, 0.25, d.y ); }',
    '  }',
    '  float md = dot( d, uMoonDir );',
    '  col += vec3( 0.86, 0.9, 1.0 ) * smoothstep( 0.99955, 0.99972, md ) * uMoon * ( 1.0 - cov * 0.7 );',
    '  col += vec3( 0.25, 0.3, 0.45 ) * pow( max( md, 0.0 ), 120.0 ) * uMoon * 0.5;',
    '  col += uSunCol * smoothstep( 0.99935, 0.9996, sd ) * uSunVis;',
    '  col += ( h21( gl_FragCoord.xy ) - 0.5 ) / 255.0;',
    '  gl_FragColor = vec4( col, 1.0 );',
    '}'].join('\n');
  var SKYU = null;
  function skyMake(world) {
    SKYU = { uZen: { value: new THREE.Color() }, uHor: { value: new THREE.Color() }, uGlow: { value: new THREE.Color() }, uCloud: { value: new THREE.Color() }, uSunCol: { value: new THREE.Color(1, 0.9, 0.7) },
      uSunDir: { value: new THREE.Vector3(0, 0.2, 1) }, uMoonDir: { value: new THREE.Vector3() }, uCloudAmt: { value: 0.5 }, uStars: { value: 0 }, uMoon: { value: 0 }, uT: { value: 0 }, uSunVis: { value: 1 } };
    var old = world.sky.material;
    world.sky.material = new THREE.ShaderMaterial({ uniforms: SKYU, vertexShader: SKY_V, fragmentShader: SKY_F, side: THREE.BackSide, depthWrite: false, fog: false });
    if (old.map) old.map.dispose(); old.dispose();
    world.sky.userData.lnSkip = true;
  }

  /* ---------- the evening: everything the light does, as one value D (0 golden hour, 0.5 blue hour, 1 night) ----------
     D follows how much of the village is clear, not the clock: each area cleared moves it on a step (P below). */
  var KD = [0, 0.25, 0.5, 0.75, 1];
  var KEYS = {
    hemiSky: ['#a9c0dc', '#a4a8c8', '#8a86b2', '#4c5e98', '#3a4e8c'], hemiGround: ['#8a6c4a', '#7a5c42', '#5a4238', '#3a3242', '#302c3a'], hemiI: [0.62, 0.56, 0.5, 0.47, 0.5],
    fog: ['#e9cda6', '#e7b98e', '#c6907c', '#3e4c7a', '#1e2849'], near: [45, 44, 40, 36, 30], far: [210, 200, 180, 160, 140], exposure: [1.0, 1.02, 1.1, 1.24, 1.36],
    zen: ['#4a7cbc', '#3e64a6', '#2c407e', '#17244e', '#070c22'], hor: ['#f2d6aa', '#f4ba84', '#ea8e66', '#4f619c', '#202c56'], glow: ['#ffd99c', '#ffc27a', '#ff9a5c', '#a0607a', '#402848'],
    cloud: ['#fff2dc', '#ffe2c4', '#e0a0a0', '#4a5478', '#262e4c'], cloudAmt: [0.55, 0.55, 0.5, 0.42, 0.35], sunEl: [16, 9, 1.5, -4, -12]
  };
  var SUN_K = [[0, 1.25], [0.25, 1.05], [0.5, 0.55], [0.6, 0]], SUN_C = ['#ffd29a', '#ffb170', '#ff8a52'], SUN_AZ = 245 * Math.PI / 180, MOON_AZ = 120 * Math.PI / 180, MOON_EL = 30 * Math.PI / 180;
  var LIN = {}, DSP = {};
  ['hemiSky', 'hemiGround', 'zen', 'hor'].forEach(function (k) { LIN[k] = KEYS[k].map(lin); });
  ['fog', 'zen', 'hor', 'glow', 'cloud'].forEach(function (k) { DSP[k] = KEYS[k].map(disp); });
  var SUNL = SUN_C.map(lin), MOONL = lin('#a8bcff');
  function seg(D) { var k = 0; while (k < 3 && D > KD[k + 1]) k++; return [k, clamp((D - KD[k]) / (KD[k + 1] - KD[k]), 0, 1)]; }
  function kv(arr, s) { return lerp(arr[s[0]], arr[s[0] + 1], s[1]); }
  function kc(out, arr, s) { var a = arr[s[0]], b = arr[s[0] + 1]; out.setRGB(lerp(a.r, b.r, s[1]), lerp(a.g, b.g, s[1]), lerp(a.b, b.b, s[1])); return out; }
  function piece(K, D) { if (D <= K[0][0]) return K[0][1]; for (var i = 1; i < K.length; i++) if (D <= K[i][0]) return lerp(K[i - 1][1], K[i][1], (D - K[i - 1][0]) / (K[i][0] - K[i - 1][0])); return K[K.length - 1][1]; }
  // how dark it is from how much is clear: golden hour while the churchyard is swept, blue hour by the end of the
  // fair, night by the end of the orchard and full night halfway through the green
  var C0 = AREAS[0].leaves / TOTAL_W, C1 = (AREAS[0].leaves + AREAS[1].leaves) / TOTAL_W, C2 = (AREAS[0].leaves + AREAS[1].leaves + AREAS[2].leaves) / TOTAL_W;
  var D_K = [[0, 0], [C0, 0.22], [C1, 0.5], [C2, 0.76], [C2 + 0.5 * (1 - C2), 1], [1, 1]];
  function progress(ctx) { var L = ctx.leaves, s = 0; for (var i = 0; i < AREAS.length; i++) s += (ctx.state.done[i] ? 1 : L.share(i)) * AREAS[i].leaves; return s / TOTAL_W; }
  function darkOf(P) { return piece(D_K, P); }

  var LOOK = { D: -1, shadowDir: new THREE.Vector3(), sd: new THREE.Vector3(), at: new THREE.Vector3(-7, 0, -4), vmL: null, tc: new THREE.Color(), tc2: new THREE.Color(), boost: [0, 0, 0] };
  function applyLook(ctx, D) {
    var W = ctx.world, s = seg(D), c = LOOK.tc;
    LOOK.D = D;
    kc(W.hemi.color, LIN.hemiSky, s); kc(W.hemi.groundColor, LIN.hemiGround, s); W.hemi.intensity = kv(KEYS.hemiI, s);
    kc(ctx.scene.fog.color, DSP.fog, s); ctx.scene.fog.near = kv(KEYS.near, s); ctx.scene.fog.far = kv(KEYS.far, s);
    ctx.renderer.toneMappingExposure = kv(KEYS.exposure, s);
    // the sun, low in the west-south-west, sets; then the moon (east-south-east) takes over the same light
    var el = kv(KEYS.sunEl, s) * Math.PI / 180, sun = D < 0.6, lightEl = sun ? Math.max(6 * Math.PI / 180, el) : MOON_EL, az = sun ? SUN_AZ : MOON_AZ;
    LOOK.sd.set(Math.sin(az) * Math.cos(lightEl), Math.sin(lightEl), -Math.cos(az) * Math.cos(lightEl));
    W.sun.position.copy(LOOK.at).addScaledVector(LOOK.sd, 80); W.sun.target.position.copy(LOOK.at); W.sun.target.updateMatrixWorld();
    if (sun) { var cs = D < 0.25 ? [0, D / 0.25] : [1, clamp((D - 0.25) / 0.25, 0, 1)]; kc(W.sun.color, SUNL, cs); W.sun.intensity = piece(SUN_K, D); }
    else { W.sun.color.copy(MOONL); W.sun.intensity = 0.26 * sstep(0.6, 0.9, D); }
    if (W.sunDir) W.sunDir.copy(LOOK.sd);
    if (LOOK.sd.dot(LOOK.shadowDir) < 0.99985) { LOOK.shadowDir.copy(LOOK.sd); W.sun.shadow.needsUpdate = true; }
    // what glass and water mirror, and how strongly lit windows show
    var U = WR.surf.U; kc(U.uZenC.value, LIN.zen, s); kc(U.uHorC.value, LIN.hor, s); U.uSunD.value.copy(LOOK.sd); U.uSunC.value.copy(W.sun.color).multiplyScalar(W.sun.intensity); U.uCl.value.y = sstep(0.25, 0.85, D);
    // the church clock: ten past five while the sun is up, eight o'clock by the time of the walk
    var hh = 5.17 + 2.83 * D; CLOCKS.forEach(function (c) { c.mi.rotation.z = -hh * 6.28319; c.hr.rotation.z = -hh / 12 * 6.28319; });
    // the sky
    if (SKYU) {
      kc(SKYU.uZen.value, DSP.zen, s); kc(SKYU.uHor.value, DSP.hor, s); kc(SKYU.uGlow.value, DSP.glow, s); kc(SKYU.uCloud.value, DSP.cloud, s); SKYU.uCloudAmt.value = kv(KEYS.cloudAmt, s);
      SKYU.uSunDir.value.set(Math.sin(SUN_AZ) * Math.cos(el), Math.sin(el), -Math.cos(SUN_AZ) * Math.cos(el)); SKYU.uSunVis.value = sstep(-0.06, 0.04, Math.sin(el));
      SKYU.uMoonDir.value.set(Math.sin(MOON_AZ) * Math.cos(MOON_EL), Math.sin(MOON_EL), -Math.cos(MOON_AZ) * Math.cos(MOON_EL)); SKYU.uMoon.value = sstep(0.55, 0.85, D); SKYU.uStars.value = sstep(0.62, 0.95, D);
      SKYU.uSunCol.value.copy(disp(D < 0.25 ? '#fff0c8' : '#ffc890'));
    }
    // pools of lamplight show as it gets dark; windows light up in three waves, the church when its lamps are on
    LMU.uLmK.value = LMAX * 2.6 * sstep(0.12, 0.8, D);
    HALOU.uGain.value = 0.35 + 0.65 * sstep(0.25, 0.8, D);
    if (GLASS.length) { GLASS[0].userData.lit.value = sstep(0.3, 0.6, D); GLASS[1].userData.lit.value = sstep(0.42, 0.72, D); GLASS[2].userData.lit.value = sstep(0.55, 0.85, D); }
    vmLight(ctx, D, true);
  }
  // the church's glass and clock follow its lamps, and the carved pumpkin the fair's (every frame: a few numbers)
  function glows() {
    var D = LOOK.D, c = GROUPS.church.level * (0.25 + 0.75 * sstep(0.2, 0.6, D)), f = GROUPS.fair.level, t = CROWN.uT.value; GLASS[3].userData.lit.value = c;
    if (clock.m) clock.m.emissive.setRGB(0.95 * c, 0.78 * c, 0.48 * c);
    if (JACK) { f *= 0.86 + 0.14 * Math.sin(t * 7.3) * Math.sin(t * 3.1 + 1); JACK.material.color.setRGB(0.012 + 1.5 * f, 0.004 + 0.66 * f, 0.001 + 0.13 * f); }
  }
  // the hands and tools in front of the camera: dimmer and bluer at night, warm near a lamp
  function vmLight(ctx, D, force) {
    var V = LOOK.vmL;
    if (!V) { V = LOOK.vmL = { h: null, d: null }; ctx.vm.scene.children.forEach(function (o) { if (o.isHemisphereLight && !V.h) V.h = { l: o, c: o.color.clone(), g: o.groundColor.clone(), i: o.intensity }; if (o.isDirectionalLight && !V.d) V.d = { l: o, c: o.color.clone(), i: o.intensity }; }); }
    var p = ctx.p, a = lmAt(p.x, p.z), k = LMU.uLmK.value, b = LOOK.boost;
    var tb = a ? [a[0] * k * 0.35, a[1] * k * 0.35, a[2] * k * 0.35] : [0, 0, 0];
    for (var i = 0; i < 3; i++) b[i] += (tb[i] - b[i]) * (force ? 1 : 0.1);
    var n = sstep(0.3, 1, D);
    if (V.h) { V.h.l.color.setRGB(lerp(V.h.c.r, 0.18, n) + b[0], lerp(V.h.c.g, 0.24, n) + b[1], lerp(V.h.c.b, 0.42, n) + b[2]); V.h.l.groundColor.copy(V.h.g).multiplyScalar(1 - 0.7 * n); V.h.l.intensity = V.h.i * (1 - 0.35 * n); }
    if (V.d) { V.d.l.intensity = V.d.i * (1 - 0.8 * n); }
  }

  /* ---------- held leaves: who holds what (rebuilt from the leaves themselves after every new leaf set) ---------- */
  var HL = {}, VBY = [0, 0, 0, 0], vac = { fill: 0, on: false, budget: 0, lastBag: 0, view: null, bag: null, nozzle: null, snd: null, t: 0 };
  function held(h) { var l = HL[h]; return l ? l.length : 0; }
  function holdersOf(ai) {
    var hs = []; TREES.forEach(function (t) { if (t.area === ai) hs.push({ h: t.h, share: t.share }); });
    if (ai === FAIR) STALLS.forEach(function (s) { hs.push({ h: s.h, share: AWN_SHARE }); });
    return hs;
  }
  // an untouched area: some of its leaves start up in its trees and on the awnings (the same ones every load)
  function leafStart(ai, X) {
    var hs = holdersOf(ai); if (!hs.length) return;
    var cnt = X.counts[ai], f0 = X.firstOf[ai], P = cnt % 7919 ? 7919 : 7907, j = 0;
    hs.forEach(function (H) { var n = Math.round(H.share * cnt); while (n > 0 && j < cnt) { var i = f0 + (j * P + 13) % cnt; j++; if (X.st[i] === X.SLEEP && X.hold(i, H.h)) n--; } });
  }
  var SHAKE = [];
  function rescan(ctx) {
    var X = ctx.X, L = ctx.leaves; HL = {}; vac.fill = 0; VBY = [0, 0, 0, 0]; SHAKE.length = 0;
    for (var i = 0; i < X.N; i++) if (X.st[i] === X.HELD) { var h = X.holder[i]; (HL[h] || (HL[h] = [])).push(i); if (h === VAC) { vac.fill += L.fill[X.area[i]]; VBY[X.area[i]]++; } }
    TREES.forEach(function (t) { t.init = Math.max(held(t.h), Math.round(t.share * X.counts[t.area]), 1); t.shaking = false; t.acc = 0; });
    STALLS.forEach(function (s) { s.init = Math.max(held(s.h), Math.round(AWN_SHARE * X.counts[FAIR]), 1); s.tip = held(s.h) > 0 ? -1 : 9; s.drop = null; });
  }
  // where a tree's leaves may come down: its own area's open ground under its crown
  function treeSpots() {
    TREES.forEach(function (t) { t.spots = [];
      WR.discCells(t.x, t.z, t.R * 0.95).forEach(function (c) { if (c >= 0 && !WR.solid[c] && WR.areaOf[c] === t.area && !WR.gateCell[c] && WR.inlet[c] < 0) t.spots.push(c); });
      if (!t.spots.length) WR.discCells(t.x, t.z, t.tr + 1).forEach(function (c) { if (c >= 0 && !WR.solid[c] && WR.areaOf[c] === t.area) t.spots.push(c); }); });
  }
  // one leaf lets go of a tree: from somewhere in the crown, over a spot of open ground, drifting a little outward
  function dropLeaf(ctx, t, i, shaken) {
    var X = ctx.X, n = t.dropN = (t.dropN || 0) + 1, sp = t.spots, c = sp[(hash(n * 7 + t.k * 131 + i) * sp.length) | 0];
    var x = WR.cellX(c) + (hash(i + n) - 0.5) * 0.2, z = WR.cellZ(c) + (hash(i * 3 + n) - 0.5) * 0.2, dx = x - t.x, dz = z - t.z, dl = Math.hypot(dx, dz) || 1;
    var y = t.cy - t.RY * 0.3 + hash(i * 5 + n) * t.RY * 0.6, v = shaken ? 0.25 + hash(i * 11) * 0.45 : 0.06;
    X.release(i, x, y, z, dx / dl * v, shaken ? 0.3 + hash(i * 13) * 0.5 : 0, dz / dl * v);
  }
  function drift(dt, ctx) {
    for (var k = 0; k < TREES.length; k++) { var t = TREES[k], l = HL[t.h]; if (!l || !l.length || t.shaking || !ctx.isOpen(t.area)) continue;
      t.acc += t.init * DRIFT * dt; while (t.acc >= 1 && l.length) { t.acc -= 1; dropLeaf(ctx, t, l.pop(), false); } }
  }
  // hold Use by the trunk: everything still up comes down over about a second and a half
  var TRAUMA = { v: 0, t: 0 };
  function shake(ctx, t) {
    var l = HL[t.h]; if (!l || !l.length) return;
    for (var q = 0; q < l.length; q++) SHAKE.push({ i: l[q], at: q / l.length * 1.3 + hash(l[q] * 3) * 0.15, t: t });
    l.length = 0; t.shaking = true; t.shiver = 1; if (!reduced) TRAUMA.v = Math.min(1, TRAUMA.v + 0.35);
    ctx.state.story.shook = 1; ctx.changed();
    var A = ctx.Audio; if (A.ready) { A.noise(2600, 0.6, 1.1, 0.08); A.noise(5200, 0.9, 1.4, 0.05, 0.12); A.noise(900, 0.7, 0.5, 0.05, 0.05); creak(A); }
    APPLES.forEach(function (a, i) { if (a.t === t && !a.st) { a.st = 1; a.ft = -0.15 - (i % 6) * 0.11; } });
  }
  function shakeTick(dt, ctx) {
    var X = ctx.X;
    for (var k = SHAKE.length - 1; k >= 0; k--) { var s = SHAKE[k]; s.at -= dt; if (s.at > 0) continue;
      if (X.st[s.i] === X.HELD && X.holder[s.i] === s.t.h) dropLeaf(ctx, s.t, s.i, true);
      SHAKE[k] = SHAKE[SHAKE.length - 1]; SHAKE.pop(); }
    TREES.forEach(function (t) { if (t.shaking && !SHAKE.some(function (s) { return s.t === t; })) t.shaking = false; });
  }

  /* ---------- the awnings: tip one and its leaves slide off into the aisle ---------- */
  var CARDS = null, CARD_N = 36;
  function awningCards(ctx) {
    if (CARDS) return;
    var src = ctx.leaves.meshes[0], geo = src.geometry.clone(), mat = new THREE.MeshLambertMaterial({ map: src.material.map, alphaTest: 0.45, side: THREE.DoubleSide });
    CARDS = new THREE.InstancedMesh(geo, mat, STALLS.length * CARD_N); CARDS.receiveShadow = true;
    var r = WR.rng(2600), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), sc = new THREE.Vector3(), col = new THREE.Color(), pal = AREAS[FAIR].pal;
    STALLS.forEach(function (s, k) {
      s.tilt.updateMatrixWorld(true); s.cards = [];
      for (var n = 0; n < CARD_N; n++) {
        var u = 0.15 + r() * (s.sl - 0.35), w = (r() - 0.5) * (s.w - 0.3), z2 = 0.03 + r() * 0.012 - s.sag(u), sz = 0.2 + r() * 0.09;
        e.set((r() - .5) * 0.3, r() * 6.283, (r() - .5) * 0.3); q.setFromEuler(e); v.set(u, z2, w); sc.set(sz, sz, sz); m.compose(v, q, sc); m.premultiply(s.tilt.matrixWorld);
        s.cards.push(m.clone()); CARDS.setMatrixAt(k * CARD_N + n, m); CARDS.setColorAt(k * CARD_N + n, col.set(pal[(r() * pal.length) | 0]).convertSRGBToLinear().multiplyScalar(0.8 + r() * 0.35));
      }
    });
    CARDS.instanceMatrix.needsUpdate = true; CARDS.computeBoundingSphere(); ctx.scene.add(CARDS); lmPatch(mat);
  }
  var ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
  function showCards(s, k) { for (var n = 0; n < CARD_N; n++) CARDS.setMatrixAt(k * CARD_N + n, s.tip < 0 ? s.cards[n] : ZERO); CARDS.instanceMatrix.needsUpdate = true; }
  function tip(ctx, s) {
    var l = HL[s.h]; if (s.tip >= 0 || !l || !l.length) return;
    s.drop = l.slice(); l.length = 0; s.tip = 0; s.dropped = 0; showCards(s, STALLS.indexOf(s));
    var A = ctx.Audio; if (A.ready) { A.noise(700, 0.5, 0.35, 0.07); A.noise(3200, 0.8, 0.9, 0.06, 0.32); A.tone('sine', 210, 120, 0.25, 0.03, 0.3); }
    ctx.changed();
  }
  function awningTick(dt, ctx) {
    var X = ctx.X;
    STALLS.forEach(function (s) {
      if (s.tip < 0 || s.tip >= 9) return; s.tip += dt;
      if (s.drop) { var want = Math.ceil(s.drop.length * clamp((s.tip - 0.35) / 0.55, 0, 1));
        while (s.dropped < want) { var i = s.drop[s.dropped++], hz = hash(i * 7); if (X.st[i] !== X.HELD || X.holder[i] !== s.h) continue;
          X.release(i, s.xf + s.side * (0.05 + hash(i) * 0.25), AWN_LO - 0.1, s.z0 + 0.3 + hz * (s.z1 - s.z0 - 0.6), s.side * (0.6 + hash(i * 3) * 0.8), -0.2, (hash(i * 5) - 0.5) * 0.4); }
        if (s.dropped >= s.drop.length) s.drop = null; }
      if (s.tip > 1.4) { s.tip = 9; ctx.world.sun.shadow.needsUpdate = true; }
    });
  }
  // the awning's angle: a lift (anticipation), a swing down past its rest, then it hangs steep
  function awningAngle(s) {
    if (s.tip < 0) return -s.slope; var t = s.tip, x;
    if (t < 0.3) x = -0.06 * sstep(0, 0.3, t);
    else if (t < 1.2) { var u = clamp((t - 0.3) / 0.6, 0, 1), c1 = 1.9, b = 1 + (c1 + 1) * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2); x = lerp(-0.06, 0.72, b); }
    else x = 0.72;
    return -(s.slope + x);
  }

  /* ---------- the leaf vacuum: a narrow cone of suction in front of you, into its own hopper ---------- */
  var RAYS = new Float32Array(9);
  function hopCap(st) { return HOP_CAP[st.up.hopper || 0]; }
  // full when one more leaf of the area you are in would not fit (the fill is a sum of whole leaves, so it stops a
  // little short of the cap; testing against the cap itself left a hopper that took nothing and never said it was full)
  function hopFull(ctx) { var st = ctx.state, per = ctx.leaves.fill[ctx.area] || 0.2; return !!st.up.vacuum && Math.floor((hopCap(st) - vac.fill) / per + 1e-6) < 1; }
  function vacUse(dt, ctx, holdOn, how) {
    var st = ctx.state, X = ctx.X, L = ctx.leaves, p = ctx.p, lv = st.up.suction || 0, cap = hopCap(st), full = hopFull(ctx);
    vac.on = holdOn && !full; vac.t += dt;
    if (holdOn && full && how.press) { ctx.Audio.full(); ctx.say(ctx.T('The hopper is full: empty it at a bin'), 4); }
    vacSound(ctx, vac.on, holdOn && full);
    if (!vac.on) { vac.budget = 0; return null; }
    var ax = how.ahead.x, az = how.ahead.z, R = VAC_R[lv], half = 0.42, cosH = Math.cos(half);
    var fd = X.freeDist(p.x, p.z, ax, az, 1.2), md = clamp(fd - 0.15, 0.3, 0.95), mx = p.x + ax * md, mz = p.z + az * md;
    for (var r = 0; r < 9; r++) { var a = (r / 8 - 0.5) * 2 * half, ca = Math.cos(a), sa = Math.sin(a); RAYS[r] = X.freeDist(mx, mz, ax * ca - az * sa, az * ca + ax * sa, R); }
    var per = L.fill[ctx.area] || 0.2, rate = VAC_RATE[lv];
    vac.budget = Math.min(vac.budget + rate * dt / per, Math.max(1, rate * 0.25 / per));
    var room = Math.floor((cap - vac.fill) / per + 1e-6), hits = 0, pull = 26 * (1 + lv * 0.15), list = HL[VAC] || (HL[VAC] = []);
    var x0 = Math.min(mx, mx + ax * R) - R * 0.45, x1 = Math.max(mx, mx + ax * R) + R * 0.45, z0 = Math.min(mz, mz + az * R) - R * 0.45, z1 = Math.max(mz, mz + az * R) + R * 0.45;
    X.eachIn(x0, z0, x1, z1, function (i) {
      var dx = X.px[i] - mx, dz = X.pz[i] - mz, d = Math.hypot(dx, dz); if (d > R) return;
      var fwd = (dx * ax + dz * az) / (d || 1); if (d > 0.5 && fwd < cosH) return;
      if (d > 0.5) { var side = (ax * dz - az * dx) / d, bin = Math.round((Math.asin(clamp(side, -1, 1)) / half * 0.5 + 0.5) * 8); if (d > RAYS[clamp(bin, 0, 8)]) return; }
      hits++;
      if (d < 0.42 && vac.budget >= 1 && room > 0) { var ar = X.area[i]; if (X.hold(i, VAC)) { list.push(i); vac.fill += L.fill[ar]; VBY[ar]++; vac.budget -= 1; room--; } return; }
      if (!X.isAwake(i)) X.wake(i);
      var k = pull * (1 - 0.6 * d / R) * dt / (d || 1); X.vx[i] -= dx * k; X.vz[i] -= dz * k; if (d < 1.3) X.vy[i] += 5 * dt; X.spin[i] += 6 * dt;
    });
    if (hopFull(ctx)) { ctx.Audio.full(); ctx.say(ctx.T('The hopper is full: empty it at a bin'), 5); }
    return { hits: hits, scrape: false, blow: false };
  }
  function vacSound(ctx, on, clog) {
    var A = ctx.Audio, S = vac.snd; if (!A.ready || !S) return; var t = A.ctx().currentTime, hg = S.hiss.g.gain, og = S.g.gain;
    hg.cancelScheduledValues(t); hg.setTargetAtTime(on ? 0.11 : 0, t, on ? 0.08 : 0.15); hg.setTargetAtTime(0, t + 0.25, 0.12);
    og.cancelScheduledValues(t); og.setTargetAtTime(on ? 0.05 : clog ? 0.02 : 0, t, 0.12); og.setTargetAtTime(0, t + 0.25, 0.12);
    S.hiss.f.frequency.setTargetAtTime(on ? 2100 + Math.sin(vac.t * 9) * 150 : 1400, t, 0.1); S.o.frequency.setTargetAtTime(on ? 118 : clog ? 150 : 70, t, 0.2);
  }
  // the model: a long nozzle held low in front, a canister on your hip and the hopper bag, which swells as it fills
  // the vacuum: the blower's housing in green, a wide nozzle that points at the ground, and a collecting bag on a ribbed hose
  function vacModel(kit) {
    var g = new THREE.Group(), b = new kit.Builder(), fine = WR.fine, H = kit.motor(b, { shell: '#3a8a5e', trim: '#e9c04a' }), k, m = new THREE.Matrix4().makeRotationX(Math.PI / 2);
    // the hose, from the left-hand side of the housing to the bag's collar
    var hp = kit.smooth([[-0.090, 0.006, 0.045], [-0.135, 0.012, 0.050], [-0.180, 0.040, 0.030], [-0.225, 0.045, -0.005], [-0.262, 0.030, -0.020]], 22); b.as('paint').pipe(hp, 0.0245, '#33363a', fine ? 12 : 7); if (fine) for (k = 1; k < hp.length; k++) { var p = hp[k - 1], q = hp[k], dx = q[0] - p[0], dy = q[1] - p[1], dz = q[2] - p[2], l = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1; b.disc(q[0], q[1], q[2], dx / l, dy / l, dz / l, 0.0282, 0.0042, '#4a4e54', 14); } b.as(); g.add(b.mesh());
    var nb = new kit.Builder(), pr = [[0.047, 0], [0.051, 0.004], [0.051, 0.070], [0.047, 0.080]]; for (k = 0; k < 4; k++) { var z = 0.12 + k * 0.022; pr.push([0.047, z], [0.0505, z + 0.004], [0.0505, z + 0.012], [0.047, z + 0.016]); } pr.push([0.047, 0.24], [0.052, 0.80], [0.060, 0.86]);
    nb.as('paint').turn(pr, 0, 0, 0, '#34373b', fine ? 24 : 12, m).turn([[0.058, 0.850], [0.063, 0.853], [0.088, 0.955], [0.094, 0.985], [0.094, 1.000], [0.086, 1.004], [0.080, 0.960], [0.054, 0.860]], 0, 0, 0, '#e2b43c', fine ? 28 : 12, m).turn([[0.082, 0.968], [0, 0.966]], 0, 0, 0, '#0c0d0e', fine ? 20 : 10, m).as();
    var noz = nb.mesh(); noz.rotation.set(Math.PI - 0.17, 0, 0); noz.position.set(0, 0, -0.085); g.add(noz); vac.nozzle = noz;
    var f = kit.fist(1), arm = kit.arm(1); g.add(f); g.add(arm); kit.hold(f, 1, H.at, H.dir, new THREE.Vector3(0.10, -0.16, 0.56), arm, true);
    // the bag hangs from its collar at the origin, so the hose stays on as it fills
    var hb = new kit.Builder(), c1 = kit.lin('#c3ad7e'), c2 = kit.lin('#3a7a56'); kit.shell(hb, function (t, a) {
      var y = Math.cos(t * Math.PI), r = Math.pow(Math.sin(t * Math.PI), 0.62), w = 0.006 * Math.sin(a * 9 + 3 * Math.sin(a * 2)) * (0.3 + 0.7 * y * y) + 0.005 * Math.sin(a * 4 - t * 11); return [-0.150 + Math.cos(a) * (0.138 * r + w * r), -0.035 - y * 0.172 + 0.012 * Math.cos(a), Math.sin(a) * (0.128 * r + w * r), 0.88 + w * 20]; }, fine ? 22 : 9, fine ? 36 : 14, function (t) { return t > 0.60 && t < 0.72 ? c2 : c1; }, [6, 3], true);
    hb.as('paint').disc(-0.006, 0.026, -0.020, 0.97, 0.18, 0.05, 0.036, 0.022, '#e2b43c', fine ? 20 : 10).as('cloth').disc(-0.150, 0.142, 0, 0, 1, 0, 0.030, 0.012, '#7a6a48', fine ? 16 : 8).pipe(kit.smooth([[-0.185, 0.140, 0], [-0.180, 0.180, 0], [-0.150, 0.192, 0], [-0.120, 0.180, 0], [-0.115, 0.140, 0]], 14), 0.0065, '#5a4c34', 6).as();
    var bag = hb.mesh(); bag.position.set(-0.262, 0.004, 0.0); g.add(bag); vac.bag = bag;
    g.position.set(0.22, -0.275, -0.5); g.rotation.set(-0.12, 0.18, 0); vac.view = g;
    return g;
  }
  function vacAnimate(dt, ctx) {
    if (!vac.view || !vac.view.visible) return;
    var cap = hopCap(ctx.state), f = clamp(vac.fill / cap, 0, 1), s = 0.72 + 0.4 * f, j = vac.on ? 0.004 : 0;
    vac.bag.scale.set(s, 0.7 + 0.4 * f, s);
    vac.view.position.set(0.22 + Math.sin(vac.t * 41) * j, -0.275 + Math.cos(vac.t * 37) * j, -0.5);
  }
  // empty the hopper at a bin: every leaf in it is paid for (a fifth more when it is nearly full)
  function emptyHopper(ctx, bi) {
    var X = ctx.X, l = HL[VAC], st = ctx.state; if (!l || !l.length) return;
    var full = vac.fill >= hopCap(st) * 0.95, before = st.acorns, units = 0, b = WR.BINS[bi], pal = AREAS[ctx.area].pal, n = Math.min(36, Math.round(l.length / 6) + 6);
    l.slice().forEach(function (i) { if (X.st[i] === X.HELD && X.holder[i] === VAC) { units += X.w[X.area[i]]; X.collect(i, 'hopper'); } });
    l.length = 0; if (full) ctx.pay(units * 0.2);
    st.binFill = Math.min(1, (st.binFill || 0) + vac.fill / 2500); ctx.world.bins.forEach(function (B) { B.heap.scale.y = 0.3 + st.binFill * 0.9; });
    vac.fill = 0; VBY = [0, 0, 0, 0];
    for (var k = 0; k < n; k++) ctx.fx.spawn(b.x + (hash(k * 3) - .5) * 0.8, 1.5 + hash(k * 5) * 0.8, b.z + (hash(k * 7) - .5) * 0.8, (hash(k * 11) - .5), -0.5 - hash(k * 13), (hash(k * 17) - .5), 1.1 + hash(k) * 0.5, pal[k % pal.length], 0.22, 0.5);
    ctx.Audio.bin(); ctx.Audio.coin();
    ctx.toast(ctx.T('+{n} acorns', { n: Math.round(st.acorns - before) }) + (full ? ' · ' + ctx.T('full hopper bonus') : ''));
    ctx.changed(); ctx.save();
  }
  function nearBin(p) { for (var k = 0; k < WR.BINS.length; k++) { var b = WR.BINS[k]; if (Math.hypot(b.x - p.x, b.z - p.z) < 3.2) return k; } return -1; }

  /* ---------- sound: the fair organ, the bell, the band's waltz, birds by day and an owl and crickets by night ---------- */
  function mf(m) { return 440 * Math.pow(2, (m - 69) / 12); }
  // one note through a soft filter (a reed, a horn, a bass)
  function voice(A, f, t, dur, vol, type, cut, att) {
    var ac = A.ctx(), o = ac.createOscillator(), g = ac.createGain(), fl = ac.createBiquadFilter();
    o.type = type; o.frequency.value = f; fl.type = 'lowpass'; fl.frequency.value = cut; fl.Q.value = 0.7;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + att); g.gain.setTargetAtTime(vol * 0.55, t + att, dur * 0.5); g.gain.setTargetAtTime(0.0001, t + dur, 0.07);
    o.connect(fl); fl.connect(g); g.connect(A.master()); o.start(t); o.stop(t + dur + 0.6);
  }
  function creak(A) { var t = A.ctx().currentTime; voice(A, 72, t, 0.55, 0.05, 'sawtooth', 320, 0.06); voice(A, 58, t + 0.25, 0.5, 0.035, 'sawtooth', 260, 0.08); }
  function bell(A, t, f0, vol) {
    var ac = A.ctx(), out = A.master();
    [[0.5, 0.5, 4.5], [1, 1, 3.4], [1.2, 0.5, 2.4], [1.5, 0.32, 1.8], [2, 0.3, 1.4], [2.5, 0.16, 1.0], [3, 0.1, 0.8]].forEach(function (q) {
      var o = ac.createOscillator(), g = ac.createGain(); o.type = 'sine'; o.frequency.value = f0 * q[0];
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol * q[1], t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + q[2]);
      o.connect(g); g.connect(out); o.start(t); o.stop(t + q[2] + 0.05); });
  }
  // the fair organ: a bright tune in C, eighth notes, with an oom-pah under it
  var ORGAN_N = [67, 72, 76, 72, 79, 76, 72, 76, 77, 74, 71, 74, 79, 77, 76, 74, 76, 72, 67, 72, 81, 79, 77, 76, 74, 79, 77, 74, 72, 0, 0, 0, 0, 0, 0, 0];
  var ORGAN_B = [48, 48, 43, 43, 48, 41, 43, 48, 0];
  // the band's waltz in F (3/4): melody [midi, beats], one chord a bar
  var WALTZ = [[69, 2], [72, 1], [77, 2], [76, 1], [74, 2], [72, 1], [67, 3], [70, 2], [74, 1], [72, 2], [69, 1], [67, 1], [69, 1], [70, 1], [69, 3],
    [69, 2], [72, 1], [74, 2], [77, 1], [76, 2], [74, 1], [72, 3], [69, 1], [72, 1], [77, 1], [74, 2], [70, 1], [69, 1], [67, 1], [64, 1], [65, 3]];
  var CHORDS = { F: [41, [57, 60, 65]], C: [48, [55, 60, 64]], Bb: [46, [58, 62, 65]], Dm: [50, [57, 62, 65]], Gm: [43, [58, 62, 67]] };
  var BARS = ['F', 'F', 'C', 'C', 'Bb', 'F', 'C', 'F', 'F', 'Dm', 'Gm', 'C', 'F', 'Bb', 'C', 'F'];
  var MEL_AT = {}; (function () { var b = 0; WALTZ.forEach(function (n) { MEL_AT[b] = n; b += n[1]; }); })();
  var SEQ = { org: { on: false, next: 0, i: 0 }, wz: { on: false, next: 0, b: 0, rest: 0 } };
  function seqTick(ctx) {
    var A = ctx.Audio; if (!A.ready) return; var now = A.ctx().currentTime, p = ctx.p, st = ctx.state, O = SEQ.org, W = SEQ.wz;
    var dO = Math.hypot(p.x - ORGAN.x, p.z - ORGAN.z), wantO = !st.done[FAIR] && LOOK.D < 0.5 && dO < 40 && ctx.playing;
    if (wantO) { if (!O.on) { O.on = true; O.next = now + 0.1; O.i = 0; }
      var gO = Math.pow(clamp(1 - dO / 40, 0, 1), 1.5) * 0.05;
      while (O.next < now + 0.3) { var n = ORGAN_N[O.i % ORGAN_N.length], bar = Math.floor((O.i % ORGAN_N.length) / 4);
        if (n) { voice(A, mf(n), O.next, 0.17, gO, 'square', 2400, 0.004); voice(A, mf(n - 12), O.next, 0.17, gO * 0.5, 'triangle', 1800, 0.004); }
        if (O.i % 2 === 0 && ORGAN_B[bar]) voice(A, mf(ORGAN_B[bar] + (O.i % 4 ? 7 : 0)), O.next, 0.16, gO * 0.9, 'triangle', 700, 0.005);
        O.i++; O.next += 0.2; } }
    else O.on = false;
    if (FIN.music && ctx.playing) {
      var beat = 60 / 132, dW = Math.hypot(p.x - BAND.x, p.z - BAND.z), gW = (0.3 + 0.7 * clamp(1 - dW / 45, 0, 1)) * 0.06;
      if (!W.on) { W.on = true; W.next = now + 0.2; W.b = 0; W.rest = 0; }
      while (W.next < now + 0.3) {
        if (W.rest > 0) { W.rest--; W.next += beat; continue; }
        var lb = W.b % 48, ch = CHORDS[BARS[Math.floor(lb / 3)]], m = MEL_AT[lb], round = Math.floor(W.b / 48);
        if (lb % 3 === 0) voice(A, mf(ch[0]), W.next, beat * 0.9, gW * 1.3, 'sawtooth', 420, 0.03);
        else ch[1].forEach(function (c) { voice(A, mf(c), W.next, beat * 0.45, gW * 0.32, 'sawtooth', 900, 0.02); });
        if (m) { voice(A, mf(m[0] + (round % 2 ? 12 : 0)), W.next, m[1] * beat * 0.92, gW * (round % 2 ? 0.55 : 0.8), 'sawtooth', 1500, 0.035); if (!(round % 2)) voice(A, mf(m[0] - 12), W.next, m[1] * beat * 0.9, gW * 0.3, 'triangle', 900, 0.03); }
        W.b++; W.next += beat; if (W.b % 192 === 0) W.rest = 24; }
    } else W.on = false;
  }
  var AMB = { owl: 14, cr: 2, loops: null };
  function ambTick(dt, ctx) {
    var A = ctx.Audio, D = LOOK.D; if (!A.ready) return;
    A.amb.birds = Math.max(0, 1 - 1.5 * D); A.amb.wind = 0.7 + 0.3 * D;
    AMB.owl -= dt; if (AMB.owl <= 0) { AMB.owl = 18 + srnd() * 26; if (D > 0.72) { A.tone('sine', 415, 385, 0.32, 0.03); A.tone('sine', 405, 360, 0.6, 0.026, 0.55); A.tone('sine', 400, 350, 0.25, 0.016, 1.3); } }
    AMB.cr -= dt; if (AMB.cr <= 0) { AMB.cr = 0.8 + srnd() * 0.7; if (D > 0.75) { var f = 4200 + srnd() * 300; for (var k = 0; k < 3; k++) A.tone('sine', f, f * 0.99, 0.022, 0.0045, k * 0.05); } }
    var L = AMB.loops; if (L && L.crowd) { var p = ctx.p, d = Math.hypot(p.x - 0.5, p.z + 1), t = A.ctx().currentTime, cg = L.crowd.g.gain;
      cg.cancelScheduledValues(t); cg.setTargetAtTime(!ctx.state.done[FAIR] && D < 0.6 ? 0.035 * clamp(1 - d / 32, 0, 1) : 0, t, 0.5); cg.setTargetAtTime(0, t + 0.4, 0.3); }
  }
  function birdCall(A) {
    var v = 0.02 * A.amb.birds, t = 0, k, f, d; if (v <= 0.001) return;
    if (LOOK.D < 0.4) { var n = 4 + ((srnd() * 4) | 0); for (k = 0; k < n; k++) { f = 1300 + srnd() * 1200; d = 0.08 + srnd() * 0.14; A.tone('sine', f, f * (0.85 + srnd() * 0.35), d, v, t); t += d + 0.02 + srnd() * 0.05; } }
    else { var n2 = 6 + ((srnd() * 6) | 0); for (k = 0; k < n2; k++) { f = 2800 + srnd() * 2400; d = 0.04 + srnd() * 0.06; A.tone('sine', f, f * (0.7 + srnd() * 0.6), d, v * 0.8, t); t += d + 0.015; } }
  }

  /* ---------- the lantern walk ---------- */
  var FIN = { on: false, t: 0, bells: 0, music: false, arrived: false, light: null, W: null, said: 0, settled: 0, lmT: 0, pools: [], np: 0 };
  // in along the lane from the east, through the lych gate, down the flagged path, across the fair, down the green's
  // path, then round the bandstand to their places. They set off once the lych gate is open (WALK_T0 s after the bell).
  var ROUTE = [[12, 18.5], [0, 18.5], [0, 16.8], [0, 7.4], [0.5, -8.6], [0.5, -15.5], [-2.04, -15.84]], RLEN = [0], WALK_N = 24, WALK_V = 1.6, WALK_GAP = 1.5, RING = 5, WALK_T0 = 4.2;
  (function () { for (var k = 1; k < ROUTE.length; k++) RLEN.push(RLEN[k - 1] + Math.hypot(ROUTE[k][0] - ROUTE[k - 1][0], ROUTE[k][1] - ROUTE[k - 1][1])); })();
  var RING_A0 = Math.atan2(ROUTE[ROUTE.length - 1][1] - BAND.z, ROUTE[ROUTE.length - 1][0] - BAND.x);
  for (var fp = 0; fp < WALK_N; fp++) FIN.pools.push({ x: 0, z: 0, R: 1.9, r: 0, gg: 0, b: 0 });
  /* The villagers: a few shapes drawn many times. Two builds (a coat and trousers, a dress and shawl) and three hats, in
     different colours and sizes; children have bigger heads for their size. Their legs swing as they walk. */
  function walkers(scene) {
    var S = WR.surf, skin = S.skin({ hand: 1 }), Bs = {}, W = FIN.W = { parts: [], list: [], halo: null }, col = new THREE.Color(), r = WR.rng(9900), r2 = WR.rng(9901), k;
    ['coat', 'scarf', 'crop', 'dress', 'shawl', 'bun', 'hands', 'face', 'cap', 'bobble', 'brim', 'legL', 'legR', 'pole', 'none'].forEach(function (n) { Bs[n] = new WR.Builder(); });
    person({ body: Bs.coat, trim: Bs.scarf, hair: Bs.crop, skin: Bs.hands, face: Bs.face, hat: Bs.none, legs: [Bs.legL, Bs.legR] }, {}); person({ body: Bs.dress, trim: Bs.shawl, hair: Bs.bun, skin: Bs.none, face: Bs.none, hat: Bs.none, legs: [Bs.none, Bs.none] }, { dress: 1 });
    hat(Bs.cap, 0, '#ffffff'); hat(Bs.bobble, 1, '#ffffff'); hat(Bs.brim, 2, '#ffffff'); Bs.pole.as('timber').rod(0, -0.62, 0, 0, 0.45, 0, 0.013, 0.009, '#6a4a30', 6).as();
    var coats = ['#4a5a6a', '#7a3a2a', '#3a5a3a', '#6a5a3a', '#2f3a52', '#8a6a4a', '#5a3a4a', '#3f4f3f'], skins = ['#e8c0a0', '#c89070', '#a87050', '#f0d0b0', '#8a5a3a'], hats = ['#a5382e', '#345f86', '#b98a2e', '#d8cfba', '#3f6c48'], hairs = ['#4a3322', '#1c1512', '#8a5a30', '#b9b2a6', '#2a1a12', '#6e4428'], legsC = ['#3a3a40', '#4a4034', '#2c3444', '#54483a'];
    // [shape, where it turns (null: with the body, 'head', a leg), who has it, its colours]
    [['coat', null, function (w) { return !w.dress; }, coats, 1], ['dress', null, function (w) { return w.dress; }, coats, 1], ['scarf', null, function (w) { return !w.dress; }, hats, 3], ['shawl', null, function (w) { return w.dress; }, hats, 3], ['hands', null, null, skins, 3], ['face', 'head', null, skins, 3],
      ['crop', 'head', function (w) { return !w.dress; }, hairs, 5], ['bun', 'head', function (w) { return w.dress; }, hairs, 5], ['cap', 'head', function (w) { return w.hat && w.kind === 0; }, hats, 7], ['bobble', 'head', function (w) { return w.hat && w.kind === 1; }, hats, 7], ['brim', 'head', function (w) { return w.hat && w.kind === 2; }, ['#5a4630', '#3a3a3e', '#6a5a40'], 1],
      ['legL', -1, null, legsC, 1], ['legR', 1, null, legsC, 1]].forEach(function (d) { W.parts.push({ mesh: new THREE.InstancedMesh(Bs[d[0]].geometry(), skin, WALK_N), at: d[1], has: d[2], cols: d[3].map(lin), step: d[4] }); });
    W.pole = { mesh: new THREE.InstancedMesh(Bs.pole.geometry(), skin, WALK_N) };
    // a ribbed paper lantern: light through the paper, brightest at the middle, between two dark rims
    var lb = new WR.Builder(), rib = [], n = WR.fine ? 26 : 9; for (k = 0; k <= n; k++) { var u = k / n * 2 - 1, y = u * 0.085, q = Math.sqrt(Math.max(0, 1 - u * u * 0.86)); rib.push([0.088 * q + (WR.fine ? 0.0022 * Math.cos(k * Math.PI) : 0), y]); }
    lb.turn(rib, 0, 0, 0, '#ffffff', WR.fine ? 20 : 10); for (k = 0; k < lb.p.length; k += 3) { var h = Math.abs(lb.p[k + 1]) / 0.085, g = Math.hypot(lb.p[k], lb.p[k + 2]) / (0.088 * Math.sqrt(Math.max(0.02, 1 - h * h * 0.86))), v = (1.0 - 0.5 * h * h) * (g > 1 ? 1.04 : 0.86); lb.c[k] = v; lb.c[k + 1] = v * (1 - 0.18 * h); lb.c[k + 2] = v * (1 - 0.35 * h); }
    [-1, 1].forEach(function (s) { lb.turn([[0, s * 0.084], [0.036, s * 0.084], [0.036, s * 0.096], [0, s * 0.096]], 0, 0, 0, '#120c08', 10); }); lb.rod(0, 0.09, 0, 0, 0.15, 0, 0.003, 0.003, '#120c08', 3).rod(0, -0.09, 0, 0, -0.15, 0, 0.004, 0.006, '#3a1208', 4);
    W.lamp = { mesh: new THREE.InstancedMesh(lb.geometry(), new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, fog: false, side: THREE.DoubleSide }), WALK_N) }; W.lamp.mesh.userData.lnSkip = true;
    W.all = W.parts.concat([W.pole, W.lamp]); W.all.forEach(function (P) { P.mesh.visible = false; P.mesh.frustumCulled = false; scene.add(P.mesh); });
    for (k = 0; k < WALK_N; k++) {
      var kid = r() < 0.28, w = { k: k, s: kid ? 0.72 : 0.92 + r() * 0.16, hat: r() < 0.6, ph: r() * 6.283, lv: 0, c: lin(['#ffb860', '#ffc878', '#ff9a50', '#ffd090'][k % 4]), kid: kid, dress: r2() < 0.45 }; w.kind = kid ? 1 : w.dress ? 1 + (r2() < 0.4 ? 1 : 0) : (r2() * 3) | 0;
      W.parts.forEach(function (P) { P.mesh.setColorAt(k, P.cols[(k * P.step) % P.cols.length]); }); W.lamp.mesh.setColorAt(k, col.setRGB(0, 0, 0)); W.list.push(w);
    }
    W.halo = new THREE.InstancedMesh(new THREE.PlaneGeometry(2, 2), HALOM.material, WALK_N); W.halo.visible = false; W.halo.frustumCulled = false; W.halo.renderOrder = 5; W.halo.userData.lnSkip = true;
    for (k = 0; k < WALK_N; k++) W.halo.setColorAt(k, col.setRGB(0, 0, 0)); scene.add(W.halo);
  }
  var wm = new THREE.Matrix4(), wq = new THREE.Quaternion(), wv = new THREE.Vector3(), ws = new THREE.Vector3(), TV = new THREE.Vector3(), TQ = new THREE.Quaternion(), UPY = new THREE.Vector3(0, 1, 0), XAX = new THREE.Vector3(1, 0, 0), WHALO = disp('#ffb870');
  var WAT = { x: 0, z: 0, yaw: 0, moving: false, started: false };
  // where walker k is at time t (since they set off): along the route, then round the ring to its place, facing the bandstand
  function walkerAt(k, t, o) {
    var s0 = t - k * WALK_GAP / WALK_V, s = Math.max(0, s0) * WALK_V, last = RLEN[RLEN.length - 1]; o.started = s0 > 0;
    if (s < last) { var i = 1; while (i < RLEN.length - 1 && RLEN[i] < s) i++; var a = ROUTE[i - 1], b = ROUTE[i], f = (s - RLEN[i - 1]) / (RLEN[i] - RLEN[i - 1]);
      o.x = lerp(a[0], b[0], f); o.z = lerp(a[1], b[1], f); o.yaw = Math.atan2(-(b[0] - a[0]), -(b[1] - a[1])); o.moving = true; return o; }
    var arc = (WALK_N - k) / WALK_N * 6.283 * 0.94, gone = Math.min(arc, (s - last) / RING), ang = RING_A0 + gone;
    o.moving = gone < arc; o.x = BAND.x + Math.cos(ang) * RING; o.z = BAND.z + Math.sin(ang) * RING;
    o.yaw = o.moving ? Math.atan2(Math.sin(ang), -Math.cos(ang)) : Math.atan2(o.x - BAND.x, o.z - BAND.z); return o;
  }
  function walkersTick(dt) {
    var W = FIN.W; if (!W || !FIN.on) return; var T0 = FIN.t - WALK_T0, P = W.parts, all = true, n2;
    FIN.np = 0;
    for (var k = 0; k < WALK_N; k++) {
      var w = W.list[k], at = walkerAt(k, T0, WAT);
      if (!at.started) {   // not set off yet: not shown
        for (n2 = 0; n2 < W.all.length; n2++) W.all[n2].mesh.setMatrixAt(k, ZERO); W.halo.setMatrixAt(k, ZERO); all = false; continue; }
      var bob = at.moving ? Math.abs(Math.sin(T0 * 5.2 + w.ph)) * 0.05 : 0, sway = at.moving ? Math.sin(T0 * 2.6 + w.ph) * 0.05 : Math.sin(T0 * 1.1 + w.ph) * 0.02, step = at.moving ? Math.cos(T0 * 5.2 + w.ph) * (w.dress ? 0.26 : 0.48) : 0, big = w.kid ? 1.2 : 1;
      if (at.moving) all = false;
      wq.setFromAxisAngle(UPY, at.yaw);
      for (n2 = 0; n2 < P.length; n2++) { var Q = P[n2];
        if (Q.has && !Q.has(w)) { Q.mesh.setMatrixAt(k, ZERO); continue; }
        if (Q.at === 'head') { wv.set(0, 1.42 * (1 - big) * w.s + bob, 0); ws.setScalar(w.s * big); TQ.copy(wq); }
        else if (Q.at) { wv.set(Q.at * 0.085 * w.s, 0.885 * w.s + bob * 0.5, 0).applyQuaternion(wq); ws.setScalar(w.s); TQ.setFromAxisAngle(XAX, Q.at * step).premultiply(wq); }
        else { wv.set(0, bob, 0); ws.setScalar(w.s); TQ.copy(wq); }
        wv.x += at.x; wv.z += at.z; wm.compose(wv, TQ, ws); Q.mesh.setMatrixAt(k, wm); }
      // the pole from the hand to the lantern, held out in front
      var hx = 0.2 * w.s, hy = 1.0 * w.s + bob, hz = -0.25 * w.s, lx = 0.28 * w.s + sway, ly = 1.45 * w.s + bob, lz = -0.72 * w.s;
      wv.set((hx + lx) / 2, (hy + ly) / 2, (hz + lz) / 2).applyQuaternion(wq); wv.x += at.x; wv.z += at.z;
      TV.set(lx - hx, ly - hy, lz - hz); var len = TV.length(); TV.multiplyScalar(1 / len).applyQuaternion(wq); TQ.setFromUnitVectors(UPY, TV); wm.compose(wv, TQ, ws.set(1, len / 0.9, 1)); W.pole.mesh.setMatrixAt(k, wm);
      wv.set(lx, ly - 0.1, lz).applyQuaternion(wq); wv.x += at.x; wv.z += at.z;
      wm.makeScale(w.s, w.s * 0.95, w.s); wm.setPosition(wv); W.lamp.mesh.setMatrixAt(k, wm);
      var age = T0 - k * WALK_GAP / WALK_V, lv = Math.min(1, age * 2) * (0.85 + 0.1 * Math.sin(T0 * 7.7 + w.ph * 5) + 0.05 * Math.sin(T0 * 19 + w.ph));
      W.lamp.mesh.instanceColor.setXYZ(k, OFF.r + (w.c.r * 1.7 - OFF.r) * lv, OFF.g + (w.c.g * 1.7 - OFF.g) * lv, OFF.b + (w.c.b * 1.7 - OFF.b) * lv);
      wm.makeScale(0.55, 0.55, 0.55); wm.setPosition(wv); W.halo.setMatrixAt(k, wm); W.halo.instanceColor.setXYZ(k, WHALO.r * lv, WHALO.g * lv, WHALO.b * lv);
      var pl = FIN.pools[FIN.np++]; pl.x = wv.x; pl.z = wv.z; pl.r = w.c.r * 0.15 * lv; pl.gg = w.c.g * 0.15 * lv; pl.b = w.c.b * 0.15 * lv;
    }
    for (n2 = 0; n2 < W.all.length; n2++) W.all[n2].mesh.instanceMatrix.needsUpdate = true; W.lamp.mesh.instanceColor.needsUpdate = true;
    W.halo.instanceMatrix.needsUpdate = true; W.halo.instanceColor.needsUpdate = true;
    if (all && !FIN.arrived) { FIN.arrived = true; FIN.settled = 0; }
    return all;
  }
  function startFinale(ctx, instant) {
    if (FIN.on) return; FIN.on = true; FIN.t = instant ? 1e4 : 0; FIN.bells = instant ? 8 : 0; FIN.music = !!instant; FIN.arrived = false; FIN.said = instant ? 9 : 0;
    groupOn('band', instant); groupOn('park', instant);
    BANDM.visible = true; FIN.W.all.forEach(function (P) { P.mesh.visible = true; }); FIN.W.halo.visible = true;
    if (instant) { FIN.light.intensity = 4; LYCH.forEach(function (d) { d.piv.rotation.y = d.side * 1.65; }); walkersTick(0); lmDirty = true; }
    else { ctx.say(ctx.T('Listen: the church bell. The lantern walk is on its way'), 10); }
  }
  function finaleTick(dt, ctx) {
    if (!FIN.on) return; var A = ctx.Audio;
    FIN.t += dt;
    if (FIN.bells < 8 && FIN.t > 0.6 + FIN.bells * 1.7) { if (A.ready) bell(A, A.ctx().currentTime + 0.02, 330, 0.09); FIN.bells++; }
    if (!FIN.music && FIN.t > 14) FIN.music = true;
    if (FIN.light.intensity < 4) FIN.light.intensity = Math.min(4, FIN.light.intensity + dt * 2);
    var open = clamp((FIN.t - 3) / 2.5, 0, 1); LYCH.forEach(function (d) { d.piv.rotation.y = d.side * 1.65 * sstep(0, 1, open); });
    if (FIN.said < 1 && FIN.t > 4) { FIN.said = 1; ctx.say(ctx.T('The lych gate is open: here they come, up through the village'), 10); }
    if (FIN.arrived && FIN.said < 2) { FIN.said = 2; ctx.toast(ctx.T('The lantern walk has reached the bandstand') + '<small>' + ctx.T('Ashby Green is swept and lit. Thank you') + '</small>', true, 9); if (A.ready) A.fanfare(); }
  }

  /* ---------- apples: on the tree (st 0), falling (1; ft is the time since they let go, below 0 a wait), on the grass (2) ---------- */
  var am = new THREE.Matrix4(), AQ = new THREE.Quaternion(), AV = new THREE.Vector3(), AS = new THREE.Vector3(1, 1, 1);
  function applePut(i) {
    var a = APPLES[i];
    if (a.st === 2) AV.set(a.gx, 0.06, a.gz);
    else if (a.st === 1 && a.ft > 0) { var u = Math.min(1, a.ft / 0.55); AV.set(lerp(a.x, a.gx, u), lerp(a.y, 0.06, u * u), lerp(a.z, a.gz, u)); }
    else AV.set(a.x, a.y, a.z);
    am.compose(AV, AQ, AS); appleMesh.setMatrixAt(i, am);
  }
  function applesAll() { for (var i = 0; i < APPLES.length; i++) applePut(i); appleMesh.instanceMatrix.needsUpdate = true; }
  function applesTick(dt, ctx) {
    var any = false, p = ctx.p, A = ctx.Audio;
    for (var i = 0; i < APPLES.length; i++) {
      var a = APPLES[i];
      // a tree that has emptied by itself (leaves drift down) lets its apples go too, one by one
      if (a.st === 0 && !a.t.shaking && held(a.t.h) === 0) { a.st = 1; a.ft = -0.3 - (i % 6) * 0.7; }
      if (a.st !== 1) continue;
      a.ft += dt; any = true;
      if (a.ft >= 0.55) { a.st = 2; if (A.ready && ctx.playing && Math.hypot(a.gx - p.x, a.gz - p.z) < 14) A.thud(0.12); }
      applePut(i);
    }
    if (any) appleMesh.instanceMatrix.needsUpdate = true;
  }

  /* ---------- which lamps are on: all from the save (cleared and opened areas, how dark it is) ---------- */
  function allDone(st) { for (var i = 0; i < AREAS.length; i++) if (!st.done[i]) return false; return true; }
  function syncGroups(ctx, instant) {
    var st = ctx.state, U = st.unlocked, Dn = st.done;
    if (Dn[YARD]) groupOn('church', instant);
    if (U[FAIR]) groupOn('gate1', instant);
    if (U[ORCH]) groupOn('gate2', instant);
    if (U[GREEN]) groupOn('gate3', instant);
    if (U[GREEN] || Dn[FAIR]) groupOn('gate3fair', instant);
    if (Dn[FAIR]) groupOn('fair', instant);
    if (Dn[ORCH]) groupOn('orchard', instant);
    if (LOOK.Dt > 0.68 || Dn[GREEN]) groupOn('park', instant);
  }
  // leaves still up (trees, and in the fair the awnings) in an area
  function upIn(ai) { var n = 0, k; for (k = 0; k < TREES.length; k++) if (TREES[k].area === ai) n += held(TREES[k].h); if (ai === FAIR) for (k = 0; k < STALLS.length; k++) n += held(STALLS[k].h); return n; }
  function awnUp() { var n = 0; for (var k = 0; k < STALLS.length; k++) n += held(STALLS[k].h); return n; }

  /* ---------- the walk's light, the shake's jolt, the evening ---------- */
  var READY = false, syncT = 0;
  function onLoad(ctx) {
    var st = ctx.state, A = ctx.Audio;
    skyMake(ctx.world);
    treeSpots();
    FIN.light = new THREE.PointLight(lin('#ffcf90'), 0, 16, 2); FIN.light.position.set(BAND.x, 2.6, BAND.z); ctx.scene.add(FIN.light);   // always there (at 0), so nothing recompiles when it comes on
    walkers(ctx.scene);
    lmPatchAll(ctx.scene);
    // the trees, apples and awnings as the save left them
    TREES.forEach(function (t) { t.fShow = t.fShadow = clamp(held(t.h) / t.init, 0, 1); t.shiver = 0; CROWN.uFull.value[t.k] = t.fShow; CROWN.uShiv.value[t.k] = 0; });
    APPLES.forEach(function (a) { a.st = held(a.t.h) > 0 ? 0 : 2; a.ft = 0; }); applesAll();
    STALLS.forEach(function (s) { s.tilt.rotation.z = awningAngle(s); });
    // the light, the lamps and (if everything is clear) the walk, at once
    LOOK.Dt = LOOK.Dl = darkOf(progress(ctx)); applyLook(ctx, LOOK.Dl);
    syncGroups(ctx, true);
    if (allDone(st)) startFinale(ctx, true);
    lightsTick(0, ctx);
    vac.lastBag = st.bagFill;
    ctx.world.sun.shadow.needsUpdate = true;
    // sound: the story's birds, the fair's murmur, the vacuum (a hiss and a motor, silent until used)
    A.bird = function () { birdCall(A); };
    A.onInit(function (A2) {
      AMB.loops = { crowd: A2.loop('bandpass', 650, 0.6) };
      var ac = A2.ctx(), o = ac.createOscillator(), f = ac.createBiquadFilter(), g = ac.createGain();
      o.type = 'sawtooth'; o.frequency.value = 70; f.type = 'lowpass'; f.frequency.value = 600; g.gain.value = 0; o.connect(f); f.connect(g); g.connect(A2.master()); o.start();
      vac.snd = { hiss: A2.loop('bandpass', 1400, 0.9), o: o, g: g };
    });
    document.addEventListener('backroom:lang', redrawSigns);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(redrawSigns);
    READY = true;
  }
  function onLeaves(ctx) {
    rescan(ctx);
    awningCards(ctx); STALLS.forEach(function (s, k) { showCards(s, k); });
    lmPatchAll(ctx.scene);   // the new leaves' materials
    if (BLOBS) BLOBS.visible = ctx.state.set.q === 'low';
    if (READY) { TREES.forEach(function (t) { t.fShadow = -1; }); STALLS.forEach(function (s) { s.tilt.rotation.z = awningAngle(s); }); }
  }
  function tick(dt, ctx) {
    if (!READY) return;
    var st = ctx.state;
    drift(dt, ctx); shakeTick(dt, ctx); awningTick(dt, ctx);
    // the sack was just emptied at a bin: the hopper goes in with it
    if (st.bagFill < vac.lastBag - 0.01 && vac.fill > 0) { var bi = nearBin(ctx.p); if (bi >= 0) emptyHopper(ctx, bi); }
    vac.lastBag = st.bagFill;
    if (ctx.tool !== 3 && vac.on) { vac.on = false; vacSound(ctx, false, false); }
    finaleTick(dt, ctx); seqTick(ctx); ambTick(dt, ctx);
    syncT -= dt; if (syncT <= 0) { syncT = 0.25; LOOK.Dt = darkOf(progress(ctx)); syncGroups(ctx, false); }
  }
  // the vacuum's slot label: a long word (the Spanish, ASPIRADORA) runs past its slot into the rake's, so it is set
  // tighter and, if it still does not fit, a little smaller. Checked once a second, and redone only when the word or
  // the slot's width changes (the touch layouts have narrower slots).
  var FIT = { t: 0, key: '' };
  function fitSlot(dt) {
    FIT.t -= dt; if (FIT.t > 0) return; FIT.t = 1;
    var b = document.querySelector('.slot[data-tool="3"]'), s = b && b.querySelector('span'); if (!s || b.hidden || !b.clientWidth) return;
    var key = s.textContent + '|' + b.clientWidth; if (key === FIT.key) return; FIT.key = key;
    s.style.fontSize = ''; s.style.letterSpacing = '';
    var room = b.clientWidth - 4; if (s.offsetWidth <= room) return;
    s.style.letterSpacing = '0'; if (s.offsetWidth <= room) return;
    var size = parseFloat(getComputedStyle(s).fontSize); s.style.fontSize = Math.max(8, Math.floor(size * room / s.offsetWidth * 2) / 2) + 'px';
  }
  function animate(dt, ctx) {
    if (!READY) return;
    fitSlot(dt);
    CROWN.uT.value += dt; if (SKYU) SKYU.uT.value += dt;
    // crowns: ease toward how full each tree is (a bare tree has nothing left); shiver after a shake
    var shadow = false;
    for (var k = 0; k < TREES.length; k++) {
      var t = TREES[k], f = clamp(held(t.h) / t.init, 0, 1);
      t.fShow += (f - t.fShow) * Math.min(1, dt * 3); if (Math.abs(f - t.fShow) < 0.002) t.fShow = f;
      CROWN.uFull.value[k] = t.fShow;
      if (t.shiver > 0) t.shiver = Math.max(0, t.shiver - dt * 0.8);
      CROWN.uShiv.value[k] = reduced ? 0 : t.shiver * t.shiver;
      // the shadow map is drawn again once a crown has settled a step thinner (or bare)
      if (t.fShow === f && t.fShadow !== f && (Math.abs(f - t.fShadow) >= 0.125 || f === 0 || t.fShadow < 0)) { t.fShadow = f; shadow = true; }
    }
    if (shadow) ctx.world.sun.shadow.needsUpdate = true;
    for (k = 0; k < STALLS.length; k++) { var s = STALLS[k]; if (s.tip >= 0 && s.tip < 9) s.tilt.rotation.z = awningAngle(s); }
    applesTick(dt, ctx);
    // the evening follows what is clear
    if (LOOK.Dl !== LOOK.Dt) { LOOK.Dl += (LOOK.Dt - LOOK.Dl) * Math.min(1, dt * 0.35); if (Math.abs(LOOK.Dt - LOOK.Dl) < 0.001) LOOK.Dl = LOOK.Dt; }
    if (Math.abs(LOOK.Dl - LOOK.D) > 0.0015) applyLook(ctx, LOOK.Dl); else vmLight(ctx, LOOK.D, false);
    // the walk: walkers, their lanterns and the pools of light they carry (the light map is painted 10 times a second
    // while they move, then left alone)
    if (FIN.on) { walkersTick(dt); if (FIN.arrived) FIN.settled += dt;
      if (!FIN.arrived || FIN.settled < 2) { FIN.lmT += dt; if (FIN.lmT > 0.1) { FIN.lmT = 0; lmDirty = true; } } }
    lightsTick(dt, ctx); glows();
    // the jolt of a shake: a few hundredths of a degree of roll and pitch, gone in under a second
    if (TRAUMA.v > 0 && ctx.playing) {
      TRAUMA.v = Math.max(0, TRAUMA.v - dt * 1.2); TRAUMA.t += dt * 30; var q = TRAUMA.v * TRAUMA.v, cam = ctx.camera;
      cam.rotation.z += 0.1 * q * Math.sin(TRAUMA.t * 1.1); cam.rotation.x += 0.06 * q * Math.sin(TRAUMA.t * 1.7); cam.position.y += 0.03 * q * Math.sin(TRAUMA.t * 2.3);
    }
    vacAnimate(dt, ctx);
  }

  /* ---------- prompts, the HUD line, hints ---------- */
  function prompts(ctx) {
    var T = ctx.T, st = ctx.state, p = ctx.p, list = [], k;
    for (k = 0; k < TREES.length; k++) { var t = TREES[k]; if (t.shaking || !held(t.h) || !ctx.isOpen(t.area) || Math.abs(t.x - p.x) > 6 || Math.abs(t.z - p.z) > 6) continue;
      list.push({ id: 'tree' + k, x: t.x, z: t.z, r: t.tr + 1.6, hold: 1.0, text: T(KINDS[t.kind].say), act: shaker(t) }); }
    if (ctx.isOpen(FAIR)) for (k = 0; k < STALLS.length; k++) { var s = STALLS[k]; if (s.tip >= 0 || !held(s.h)) continue;
      list.push({ id: 'awn' + k, x: s.xf + s.side * 0.6, z: s.zc, r: 1.9, hold: 0.6, text: T('Tip the awning'), act: tipper(s) }); }
    // the hopper at a bin (with leaves in the sack the bin's own prompt shows, and emptying the sack empties both)
    if (vac.fill > 0 && st.bagFill <= 0.01) { var bi = nearBin(p); if (bi >= 0) { var b = WR.BINS[bi];
      list.push({ id: 'hopper', x: b.x + (p.x - b.x) * 0.02, z: b.z + (p.z - b.z) * 0.02, r: 3.2, text: T('Empty the hopper'), act: function (c) { emptyHopper(c, bi); } }); } }
    return list;
  }
  function shaker(t) { return t.act || (t.act = function (c) { shake(c, t); }); }
  function tipper(s) { return s.act || (s.act = function (c) { tip(c, s); }); }
  function widget(ctx) {
    var T = ctx.T, st = ctx.state, up = ctx.isOpen(ctx.area) && !st.done[ctx.area] ? upIn(ctx.area) : 0, out = '';
    if (up > 0) out = '<b>' + T('Still up') + '</b> ' + up;
    if (st.up.vacuum) out += (out ? ' · ' : '') + '<b>' + T('Hopper') + '</b> ' + (hopFull(ctx) ? hopCap(st) : Math.min(hopCap(st), Math.ceil(vac.fill - 0.05))) + '/' + hopCap(st);
    return out || null;
  }
  function hint(ctx) {
    var T = ctx.T, st = ctx.state, a = ctx.area;
    if (hopFull(ctx)) return T('The hopper is full: empty it at a bin');
    if (FIN.on) return FIN.arrived ? T('Ashby Green is swept and lit. Thank you') : T('Here comes the lantern walk');
    if (!ctx.isOpen(a) || st.done[a]) return null;
    if (!st.story.shook && a === YARD && held(TREES[0].h) > 0) return T('Leaves keep falling from the chestnut: stand by its trunk to shake it');
    var up = upIn(a), ground = ctx.leaves.alive[a] - up - VBY[a];
    if (ground > 0) return null;
    if (a === FAIR && up > 0 && up === awnUp()) return T('The rest are on the awnings: tip them into the aisle');
    if (up > 0) return T('The ground is clear, but leaves are still up in the trees: stand by a trunk to shake it');
    if (VBY[a] > 0) return T('The last leaves are in your hopper: empty it at a bin');
    return null;
  }
  // What is said when an area is cleared. In the usual order the line says what opens next. An area bought early can
  // be cleared out of order (the orchard before the fair, the green before the orchard), and then it says what is left.
  var CLEAR_SAY = ['The churchyard lanterns are lit. The fair is open next door', 'The fair is packed away, its lights strung over the aisle. The orchard gate is open', 'The orchard lanterns glow between the trees. Only the green is left'];
  var CLEAR_LIT = [null, 'The fair is packed away, its lights strung over the aisle', 'The orchard lanterns glow between the trees', 'The park lamps are lit on the green'];
  var ONLY = [null, 'Only the fair is left', 'Only the orchard is left', 'Only the green is left'];
  function clearSay(ai, st) {
    var left = []; for (var i = 0; i < AREAS.length; i++) if (!st.done[i]) left.push(i);
    if (CLEAR_SAY[ai] && left.length === AREAS.length - 1 - ai && left[0] === ai + 1) return [CLEAR_SAY[ai]];
    return [CLEAR_LIT[ai], left.length === 1 ? ONLY[left[0]] : ai === ORCH ? 'The green is open, and the fair still has leaves' : 'The fair and the orchard still have leaves'];
  }
  function onClear(ai, ctx) {
    var st = ctx.state;
    if (ai === FAIR && !st.unlocked[ORCH]) ctx.open(ORCH);
    if (ai === ORCH && !st.unlocked[GREEN]) ctx.open(GREEN);
    LOOK.Dt = darkOf(progress(ctx)); syncGroups(ctx, false);
    if (allDone(st)) startFinale(ctx, false);
    else ctx.say(clearSay(ai, st).map(function (s) { return ctx.T(s); }).join('. '), 10);
    ctx.changed();
  }

  /* ---------- the walls, solid things and the gravel ring ---------- */
  function walls(W) {
    W.x(-24, -22.25, 8.25, null, 1.9); W.z(-22, -23.75, 7.25, null, 1.9); W.z(8, -23.75, 7.25, null, 1.9); W.x(7, -21.75, -7, null, 1.9);   // round the outside
    W.x(7, -7, 7.75, [0], W.LOW);                                               // the churchyard and the fair (the fair's gate)
    W.z(-4.5, 7.25, 16.75, null, W.LOW); W.z(4.5, 7.25, 16.75, null, W.LOW); W.x(16.5, -4.25, 4.25, [0], W.LOW);   // the churchyard (the lych gate)
    W.z(-7, -8.75, 6.75, [-1], W.LOW);                                          // the fair and the orchard
    W.x(-9, -21.75, 7.75, [-14.5, 0.5], W.LOW);                                 // the green's two gates
  }
  function post(G, x, z, r) { G.both(x - r, x + r, z - r, z + r); }   // a thin post: at least one cell, whatever the rounding
  function solids(G) {
    G.both(-1.5, 1.5, 16.25, 16.5);                     // the lych gate's doors (the walk comes in here at the end)
    TREES.forEach(function (t) { G.bothDisc(t.x, t.z, t.tr); });
    G.both(TOMB.x - TOMB.w / 2, TOMB.x + TOMB.w / 2, TOMB.z - TOMB.d / 2, TOMB.z + TOMB.d / 2);   // the chest tomb
    STONES.forEach(function (s) { G.both(s[0] - 0.1, s[0] + 0.1, s[1] - 0.32, s[1] + 0.32); });
    G.both(CROSS.x - 0.25, CROSS.x + 0.25, CROSS.z - 0.25, CROSS.z + 0.25);   // the cross
    CROOKS.forEach(function (c) { post(G, c[0], c[1], 0.08); });
    G.both(-3.2, -2.0, 7.25, 7.7);                      // the notice board, against the wall
    GLAMP.forEach(function (g) { post(G, g[0], g[1], 0.15); });
    // each stall: the table and its two back posts as one block (a back post standing just off the table's corner
    // made a nook a leaf could only be picked out of from one side), and the two front posts on their own
    STALLS.forEach(function (s) { G.both(Math.min(s.t[0], s.xb - 0.08), Math.max(s.t[1], s.xb + 0.08), Math.min(s.t[2], s.z0 - 0.08), Math.max(s.t[3], s.z1 + 0.08));
      [[s.xf, s.z0], [s.xf, s.z1]].forEach(function (q) { post(G, q[0], q[1], 0.08); }); });
    G.both(-3.6, -2.0, -8.75, -7.95);                   // hay bales
    POLES.forEach(function (q) { post(G, q[0], q[1], 0.15); });
    PUMPKINS.forEach(function (q) { G.bothDisc(q[0], q[1], q[2]); });
    G.both(ORGAN.x - 0.6, ORGAN.x + 0.6, ORGAN.z - 0.55, ORGAN.z + 0.55);   // the fair organ
    G.both(-19.2, -17.8, 6.05, 6.75);                   // apple crates
    G.both(-11.6, -10.6, -8.75, -7.4);                  // the wheelbarrow, its wheel to the wall (no slot behind it)
    var lad = TREES.filter(function (q) { return q.kind === 'apple'; })[3]; G.both(lad.x + 1.1, lad.x + 1.4, lad.z - 0.3, lad.z + 0.3);   // the ladder's feet
    G.bothDisc(BAND.x, BAND.z, 3.2);
    PARK.forEach(function (l) { post(G, l[0], l[1], 0.15); });
    // the gravel ring round the bandstand
    for (var z = BAND.z - 5.75; z <= BAND.z + 5.75; z += 0.25) for (var x = BAND.x - 5.75; x <= BAND.x + 5.75; x += 0.25) {
      var c = G.cellOf(x, z), d = Math.hypot(x - BAND.x, z - BAND.z); if (c >= 0 && d >= 4.4 && d <= 5.6 && G.areaOf[c] === GREEN) G.gtype[c] = GRAVEL; }
  }
  function mapDraw(g, X, Z, s) {
    g.fillStyle = '#b8b0a0'; FLAGS.forEach(function (r) { g.fillRect(X(r[0]), Z(r[2]), (r[1] - r[0]) * s, (r[3] - r[2]) * s); });
    g.fillStyle = '#d6c8a4'; PATHS.forEach(function (r) { g.fillRect(X(r[0]), Z(r[2]), (r[1] - r[0]) * s, (r[3] - r[2]) * s); });
    g.strokeStyle = '#d6c8a4'; g.lineWidth = 1.2 * s; g.beginPath(); g.arc(X(BAND.x), Z(BAND.z), 5 * s, 0, 7); g.stroke();
    g.fillStyle = '#8a4a36'; g.beginPath(); for (var k = 0; k < 8; k++) { var a = k * Math.PI / 4 + Math.PI / 8, x = X(BAND.x + Math.sin(a) * 3.1), z = Z(BAND.z + Math.cos(a) * 3.1); if (k) g.lineTo(x, z); else g.moveTo(x, z); } g.closePath(); g.fill();
    STALLS.forEach(function (st) { g.fillStyle = st.col; g.fillRect(X(Math.min(st.xb, st.xf)), Z(st.z0), Math.abs(st.xf - st.xb) * s, (st.z1 - st.z0) * s); });
    g.fillStyle = '#9a9282'; g.fillRect(X(TOMB.x - TOMB.w / 2), Z(TOMB.z - TOMB.d / 2), TOMB.w * s, TOMB.d * s);
    TREES.forEach(function (t) { g.fillStyle = KINDS[t.kind].crown[0]; g.globalAlpha = 0.55; g.beginPath(); g.arc(X(t.x), Z(t.z), t.R * 0.8 * s, 0, 7); g.fill(); });
    g.globalAlpha = 1;
  }

  WR.PLANS.lantern = {
    name: 'Lantern Night',
    premise: 'A village on the evening of its lantern walk: a churchyard, a fair packing up, an old orchard and a bandstand green, cleared as the light goes.',
    intro: 'Ashby Green walks with lanterns tonight. Clear the leaves from the churchyard to the bandstand as the evening comes on.',
    card: { color: '#c2702e' },
    grid: { x0: -24, z0: -26, w: 132, h: 176 },
    grounds: [
      { id: 'grass', surf: 'lawn', friction: 7.5, map: '#86a85c' },
      { id: 'field', surf: 'field', friction: 7.0, map: '#9aa060' },
      { id: 'meadow', surf: 'meadow', friction: 7.8, map: '#6f9050' },
      { id: 'flags', surf: 'flag', friction: 3.4, map: '#b8b0a0' },
      { id: 'gravel', surf: 'gravel', friction: 6.0, map: '#d6c8a4' }
    ],
    areas: AREAS,
    order: [YARD, FAIR, ORCH, GREEN], first: YARD, reveal: FAIR,
    gates: GATES, bins: BINS, chutes: CHUTES, benches: BENCHES,
    overlays: [{ ground: FLAG, rects: FLAGS, y: 0.012 }, { ground: GRAVEL, rects: PATHS, y: 0.009, gates: true }],
    gateGround: GRAVEL,
    spawn: { x: 0.3, z: 15.85, yaw: 0.2 },
    walls: walls, solids: solids,
    look: {
      exposure: 1.0,
      sun: { pos: [-60, 22, 30], at: [-7, 0, -4], color: '#ffd29a', intensity: 1.25, shadow: 32, near: 5, far: 160 },
      hemi: { sky: '#a9c0dc', ground: '#8a6c4a', intensity: 0.62 }, ambient: 0.05,
      fog: { color: '#e9cda6', near: 45, far: 210 }, far: '#6f7d48',
      sky: { stops: [[0, '#4a7cbc'], [1, '#f2d6aa']], clouds: 0, glow: false }
    },
    wallStyle: { surf: 'rubble', color: '#b3a68c', cap: '#cbc1aa', piers: 'gates' },
    canopy: ['#c8792c', '#d39a35', '#a9522a', '#8a8a3c', '#6f7d3a', '#b8862f'],
    titleCam: { x: -1.8, y: 3.4, z: 19.8, sx: 0.6, sz: 0.3, at: [0.5, 2.0, 9.0], speed: 0.00004 },   // from the lane, over the lych gate
    mapDraw: mapDraw,
    draw: drawAll,
    start: { up: { rake: 1, rakePush: 1 }, tool: 1, seen: { grab: 1, bin: 1, chute: 1, shop: 1 } },
    upgrades: [
      { id: 'vacuum', name: 'Leaf vacuum', text: 'Sucks up leaves in front of you into its own hopper. Empty it at a bin', costs: [220],
        show: function (st, isOpen) { return isOpen(FAIR); },
        bought: function (ctx) { ctx.say(ctx.T('Bought the leaf vacuum: hold to suck up leaves, then empty the hopper at a bin'), 12); } },
      { id: 'hopper', name: 'Bigger hopper', text: 'The vacuum holds more before it must be emptied', costs: [140, 380], needs: 'vacuum' },
      { id: 'suction', name: 'Stronger suction', text: 'The vacuum pulls harder and reaches farther', costs: [160, 420], needs: 'vacuum' }
    ],
    // the blower comes later here: once the orchard is open
    shedShows: function (u, st, isOpen) { return u.id === 'blower' ? !!isOpen(ORCH) : null; },
    tools: [{
      id: 'vacuum', name: 'Vacuum', verb: 'Suck', upgrade: 'vacuum', locked: 'Buy the leaf vacuum in the shed first',
      icon: '<circle cx="7.5" cy="15.5" r="5" fill="currentColor"/><path d="M11 12L18.5 4.5M16 3l5 5" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" fill="none"/>',
      model: vacModel, use: vacUse
    }],
    leafStart: leafStart,
    onLeaves: onLeaves, onLoad: onLoad, tick: tick, animate: animate,
    prompts: prompts, widget: widget, hint: hint, onClear: onClear,
    // for test scripts only (nothing in the game calls it): the story's own state, read without changing anything
    peek: function () {
      var g = {}, c = WR.ctx; for (var n in GROUPS) g[n] = GROUPS[n].on ? Math.round(GROUPS[n].level * 1000) / 1000 : -1;
      return { D: LOOK.Dl, Dt: LOOK.Dt, groups: g, lit: BULBS.filter(function (b) { return b.lv > 0; }).length, bulbs: BULBS.length,
        held: TREES.map(function (t) { return held(t.h); }), crowns: TREES.map(function (t) { return Math.round(t.fShow * 1000) / 1000; }),
        awnings: STALLS.map(function (s) { return held(s.h); }), tips: STALLS.map(function (s) { return s.tip; }), hopper: held(VAC), hopFill: vac.fill, hopCap: c ? hopCap(c.state) : 0, hopFull: c ? hopFull(c) : false,
        apples: APPLES.map(function (a) { return a.st; }).join(''), trees: TREES.map(function (t) { return [t.x, t.z, t.tr, t.area]; }),
        stalls: STALLS.map(function (s) { return [s.xf + s.side * 0.6, s.zc]; }), fin: { on: FIN.on, t: FIN.t, arrived: FIN.arrived, light: FIN.light ? FIN.light.intensity : 0, np: FIN.np },
        spots: TREES.map(function (t) { return t.spots ? [t.spots.length, t.spots.filter(function (q) { return WR.solid[q] || WR.areaOf[q] !== t.area; }).length] : null; }) };
    }
  };

  // the story's own words in Spanish
  if (window.BackRoomLang) BackRoomLang.add({
    'Lantern Night': 'Noche de faroles',
    'A village on the evening of its lantern walk: a churchyard, a fair packing up, an old orchard and a bandstand green, cleared as the light goes.': 'Un pueblo en la tarde de su desfile de faroles: un camposanto, una feria que recoge sus puestos, un huerto viejo y una plaza con kiosco, que vas limpiando mientras se va la luz.',
    'Ashby Green walks with lanterns tonight. Clear the leaves from the churchyard to the bandstand as the evening comes on.': 'Esta noche Ashby Green sale a caminar con faroles. Limpia las hojas desde el camposanto hasta el kiosco mientras cae la tarde.',
    'Churchyard': 'Camposanto', 'Fair Field': 'Campo de la feria', 'Old Orchard': 'Huerto viejo', 'Bandstand Green': 'Plaza del kiosco',
    "The verger's old boots": 'Las botas viejas del sacristán', 'Drawing grates': 'Rejillas que atraen', 'Grates pull in leaves that come near': 'Las rejillas jalan las hojas que pasan cerca',
    'Kneeling mat': 'Tapete para arrodillarse', 'The lantern walk': 'El desfile de faroles', 'Ashby Green is ready for the lanterns': 'Ashby Green está lista para los faroles',
    'Clear the churchyard and this gate opens': 'Limpia el camposanto y esta reja se abre',
    'Vacuum': 'Aspiradora', 'Suck': 'Aspirar', 'Buy the leaf vacuum in the shed first': 'Primero compra la aspiradora de hojas en el cobertizo',
    'Leaf vacuum': 'Aspiradora de hojas', 'Sucks up leaves in front of you into its own hopper. Empty it at a bin': 'Aspira las hojas que tienes enfrente a su propio depósito. Vacíalo en una compostera',
    'Bigger hopper': 'Depósito más grande', 'The vacuum holds more before it must be emptied': 'La aspiradora guarda más antes de que haya que vaciarla',
    'Stronger suction': 'Más succión', 'The vacuum pulls harder and reaches farther': 'La aspiradora jala más fuerte y llega más lejos',
    'Bought the leaf vacuum: hold to suck up leaves, then empty the hopper at a bin': 'Compraste la aspiradora de hojas: mantén presionado para aspirar hojas y luego vacía el depósito en una compostera',
    'Shake the chestnut': 'Sacudir el castaño', 'Shake the sycamore': 'Sacudir el sicomoro', 'Shake the maple': 'Sacudir el arce', 'Shake the apple tree': 'Sacudir el manzano', 'Shake the lime tree': 'Sacudir el tilo',
    'Tip the awning': 'Inclinar el toldo', 'Empty the hopper': 'Vaciar el depósito', 'Still up': 'Aún arriba', 'Hopper': 'Depósito',
    'The hopper is full: empty it at a bin': 'El depósito está lleno: vacíalo en una compostera', 'full hopper bonus': 'premio por depósito lleno',
    'Here comes the lantern walk': 'Ahí viene el desfile de faroles', 'Ashby Green is swept and lit. Thank you': 'Ashby Green está barrida e iluminada. Gracias',
    'Leaves keep falling from the chestnut: stand by its trunk to shake it': 'Siguen cayendo hojas del castaño: párate junto al tronco para sacudirlo',
    'The rest are on the awnings: tip them into the aisle': 'Las demás están sobre los toldos: inclínalos hacia el pasillo',
    'The ground is clear, but leaves are still up in the trees: stand by a trunk to shake it': 'El suelo está limpio, pero todavía hay hojas en los árboles: párate junto a un tronco para sacudirlo',
    'The last leaves are in your hopper: empty it at a bin': 'Las últimas hojas están en tu depósito: vacíalo en una compostera',
    'The churchyard lanterns are lit. The fair is open next door': 'Los faroles del camposanto están encendidos. La feria de al lado ya está abierta',
    'The fair is packed away, its lights strung over the aisle. The orchard gate is open': 'La feria está recogida y sus luces cuelgan sobre el pasillo. La reja del huerto está abierta',
    'The orchard lanterns glow between the trees. Only the green is left': 'Los faroles del huerto brillan entre los árboles. Solo falta la plaza',
    'The fair is packed away, its lights strung over the aisle': 'La feria está recogida y sus luces cuelgan sobre el pasillo',
    'The orchard lanterns glow between the trees': 'Los faroles del huerto brillan entre los árboles',
    'The park lamps are lit on the green': 'Las farolas de la plaza están encendidas',
    'Only the fair is left': 'Solo falta la feria', 'Only the orchard is left': 'Solo falta el huerto', 'Only the green is left': 'Solo falta la plaza',
    'The green is open, and the fair still has leaves': 'La plaza ya está abierta, y en la feria todavía hay hojas',
    'The fair and the orchard still have leaves': 'Todavía hay hojas en la feria y en el huerto',
    'Listen: the church bell. The lantern walk is on its way': 'Escucha: la campana de la iglesia. El desfile de faroles ya viene',
    'The lych gate is open: here they come, up through the village': 'El pórtico del camposanto está abierto: ahí vienen, cruzando el pueblo',
    'The lantern walk has reached the bandstand': 'El desfile de faroles llegó al kiosco',
    'Lantern Walk tonight': 'Desfile de faroles esta noche', 'Meet at the lych gate at dusk': 'Nos vemos en el pórtico al atardecer',
    'Lanterns lit at the bandstand': 'Faroles encendidos en el kiosco', 'Band, cocoa and a waltz': 'Banda, chocolate caliente y un vals', 'Harvest Fair': 'Feria de la cosecha'
  });
})();
