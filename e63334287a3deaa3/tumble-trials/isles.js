/*
 * What surrounds a round in Tumble Trials: floating islands in the round's own mood, hot-air balloons, and stands of soft toys
 * cheering at the start and the finish (all round an arena). Made in code; load ../modelkit.js, ../scenery.js,
 * ../turbo-trail/props.js (its sweets, neon towers and crystals) and plush.js first. Looks only: nothing here can be touched.
 *
 *   const IS = TumbleIsles(THREE, { lite })
 *   IS.build(theme, name, seed, box, arena) -> { isles, balloons, crowd, tick(t) }   three meshes, or null for one it leaves out
 *     theme, name   the round's entry in THEMES and its key          box   { x0, x1, z0, z1, y0, y1, wide(z0, z1) } round the course
 *     arena         true for a round played in one place: the stands go all round it
 *   IS.bake(list, fog)  one mesh from many painted shapes { g, m } or { g, x, y, z, a, s, k }; IS.mat is its material
 *   The islands are one mesh and so are the balloons and the whole crowd (instanced; it jumps in the vertex shader), so all of
 *   it is three draw calls. Everything is kept clear of the course and of the camera behind a contestant at its edge.
 */
window.TumbleIsles = function (THREE, o) {
  'use strict';
  const MK = window.MK, { clamp, lerp, smooth, mix } = MK, PI = Math.PI, TAU = PI * 2, lite = !!o.lite, n = (a, b) => lite ? b : a, made = new Map(), TP = window.TrailProps(THREE, true);
  const once = (k, fn) => { let g = made.get(k); if (!g) made.set(k, g = fn()); return g; };
  const box = (w, h, d, c, x, y, z, r) => MK.paint(MK.at(MK.block(w, h, d, r == null ? Math.min(w, h, d) * 0.16 : r), x || 0, y || 0, z || 0), c);

  // ---------- an island: a ragged top with a lip of grass (or sand, icing, honey) over broken rock that narrows to a point ----------
  function isle(i, top, side, rock) {
    return once('isle' + i % 5 + top + side + rock, () => {
      i %= 5; const q = MK.noise(40 + i), nu = n(20, 13), pos = [], idx = [], ring = (r, y, k) => { for (let j = 0; j < nu; j++) { const a = j / nu * TAU, e = r * (1 + (k == null ? 0.16 : k) * q(Math.cos(a) * 1.4, i, Math.sin(a) * 1.4)); pos.push(Math.cos(a) * e, y + (y < -0.3 ? 0.16 * q(Math.cos(a) * 3, y * 5, Math.sin(a) * 3) : 0), Math.sin(a) * e); } };
      const R = [[0.55, 0.02], [0.93, 0.0], [1.01, -0.05], [0.99, -0.15], [0.86, -0.2], [0.8, -0.42], [0.58, -0.72], [0.34, -1.02], [0.12, -1.3]]; pos.push(0, 0.03, 0); R.forEach((r) => ring(r[0], r[1])); pos.push(0.03, -1.45, 0.02);
      for (let j = 0; j < nu; j++) idx.push(0, 1 + (j + 1) % nu, 1 + j); for (let k = 0; k < R.length - 1; k++) for (let j = 0; j < nu; j++) { const a = 1 + k * nu + j, b = 1 + k * nu + (j + 1) % nu; idx.push(a, b, b + nu, a, b + nu, a + nu); } const e = 1 + (R.length - 1) * nu, last = pos.length / 3 - 1; for (let j = 0; j < nu; j++) idx.push(e + j, e + (j + 1) % nu, last);
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); g.setIndex(idx);
      return MK.paint(MK.facet(g), (x, y, z, nx, ny) => y > -0.03 && ny > 0.5 ? mix(top, '#ffffff', 0.05 + 0.09 * q(x * 3, 2, z * 3)) : y > -0.19 ? side : mix(mix(rock, '#ffffff', 0.12 + 0.12 * q(x * 4, y * 5, z * 4)), '#160c2c', 0.4 * smooth(-0.3, -1.4, y)));
    });
  }

  // ---------- things that stand on them ----------
  const X = {
    tree: (i) => once('tree' + i % 4, () => MK.tree(300 + i % 4, { h: 1, w: 0.75, top: ['#63c24a', '#7ed35a', '#4fae5c', '#8fd84e'][i % 4], lite: true })),
    blossom: (i) => once('blossom' + i % 4, () => MK.tree(310 + i % 4, { h: 1, w: 0.85, top: ['#ffc4dc', '#ffdbe8', '#ffffff', '#ffd2c4'][i % 4], lite: true })),
    pine: (i) => once('pine' + i % 4, () => MK.pine(320 + i % 4, { h: 1.25, w: 0.62, top: ['#2f8f5a', '#3aa364', '#287a52', '#4bb070'][i % 4], lite: true })),
    snowpine: (i) => once('spine' + i % 4, () => MK.pine(325 + i % 4, { h: 1.25, w: 0.62, top: '#5f9fd0', snow: 0.8, lite: true })),
    palm: (i) => once('palm' + i % 3, () => MK.palm(330 + i % 3, { h: 1.1, lite: true })),
    bush: (i) => once('bush' + i % 3, () => MK.bush(340 + i % 3, { w: 0.4, h: 0.26, top: '#6cc850', flowers: ['#ffffff', '#ff8fb8', '#ffd84d'][i % 3], lite: true })),
    rock: (i) => once('rock' + i % 4, () => MK.rock(350 + i % 4, { w: 0.4, h: 0.3, d: 0.34, c: '#a59cc0', lite: true })),
    peak: (i) => once('peak' + i % 3, () => MK.peak(360 + i % 3, { w: 1.1, h: 1.25, rock: '#6f86a6', snow: '#f2f7ff', snowAt: 0.55, lite: true })),
    lolly: (i) => once('lolly' + i % 4, () => { const c = ['#ff5fa2', '#7ee8c3', '#a78bfa', '#ff9f1c'][i % 4]; return MK.join([MK.at(TP.lolly(c).clone(), 0, 1.05, 0, 0, i, 0, 0.27, 0.27, 0.27), MK.at(TP.stick().clone(), 0, -0.05, 0, 0, 0, 0, 0.026, 0.9, 0.026)]); }),
    cupcake: (i) => once('cup' + i % 3, () => MK.at(TP.cupcake(['#ff9ecb', '#fff0d8', '#a9e8ff'][i % 3]).clone(), 0, 0, 0, 0, 0, 0, 0.32, 0.32, 0.32)),
    cane: () => once('cane', () => TP.cane().clone()),
    gum: (i) => once('gum' + i % 4, () => MK.at(TP.gumdrop(['#ff5fa2', '#7ee8c3', '#ffd166', '#a78bfa'][i % 4]).clone(), 0, 0, 0, 0, 0, 0, 0.2, 0.2, 0.2)),
    donut: (i) => once('donut' + i % 3, () => MK.at(TP.donut(['#ff5fa2', '#7a4326', '#a78bfa'][i % 3]).clone(), 0, 0.3, 0, 1.2, i * 2, 0, 0.3, 0.3, 0.3)),
    tower: (i) => once('tower' + i % 6, () => MK.at(TP.tower(i, ['#22d3ee', '#f472b6', '#a78bfa', '#facc15'][i % 4]).clone(), 0, 0, 0, 0, 0, 0, 0.36, 1.5, 0.36)),
    crystal: (i) => once('cry' + i % 4, () => MK.paint(MK.at(TP.crystals(i).clone(), 0, 0, 0, 0, 0, 0, 0.6, 0.85, 0.6), (x, y, z, nx, ny) => mix(mix(['#8f5cff', '#ff6fc0', '#5f7cff', '#c06cff'][i % 4], '#ffd6ff', smooth(0, 0.8, y) * 0.6), '#ffffff', 0.4 * smooth(0, 0.8, ny)))),
    hive: () => once('hive', () => { const p = []; for (let i = 0; i <= 5; i++) { const v = i / 5, r = 0.3 * Math.cos(Math.pow(v, 1.4) * PI / 2 * 0.92); p.push([r * 0.9, v * 0.62], [r, v * 0.62 + 0.03], [r, v * 0.62 + 0.09]); } p.push([0.001, 0.76]); return MK.join([MK.paint(MK.turn(p, n(16, 10)), (x, y) => mix('#d98a1c', '#ffd258', smooth(0, 0.7, y))), MK.paint(MK.at(MK.ball(0.075, 0.09, 0.03, 8), 0, 0.17, 0.29), '#4a2608')]); }),
    comb: (i) => once('comb' + i % 3, () => { const L = [], r = MK.rand(i % 3 + 5), s = 0.13; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { if (Math.abs(a + b) > 1) continue; const h = 0.16 + r() * 0.5; L.push(MK.paint(MK.at(MK.facet(new THREE.CylinderGeometry(s * 0.95, s, h, 6)), (a + b / 2) * s * 1.76, h / 2, b * s * 1.53), (x, y, z, nx, ny) => ny > 0.7 ? '#ffe07a' : '#e39a22')); } return MK.join(L); }),
    flower: (i) => once('flower' + i % 3, () => { const L = [MK.paint(MK.tube([[0, 0, 0], [0.02, 0.3, 0], [0, 0.56, 0.02]], 0.022, 5), '#4f9a3a')], c = ['#ffffff', '#ff8fb8', '#ff9f43'][i % 3]; for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; L.push(MK.paint(MK.at(MK.ball(0.1, 0.03, 0.065, 7), Math.cos(a) * 0.13, 0.58, Math.sin(a) * 0.13, 0, -a, 0.25), c)); } L.push(MK.paint(MK.at(MK.ball(0.075, 0.05, 0.075, 8), 0, 0.6, 0), '#ffcf3d')); return MK.join(L); }),
    stack: (i) => once('stack' + i % 3, () => { const h = 0.75 + (i % 3) * 0.2; return MK.join([MK.paint(MK.turn([[0, 0], [0.17, 0], [0.12, h], [0.15, h], [0.15, h + 0.07], [0.09, h + 0.07], [0.09, h - 0.1]], n(14, 9)), (x, y) => y > h - 0.01 ? '#3d4c5c' : Math.floor(y * 6) % 2 ? '#e8704a' : '#f4ead2'), MK.paint(MK.at(MK.ball(0.13, 0.11, 0.13, 7), 0.06, h + 0.24, 0), '#f6f4ea'), MK.paint(MK.at(MK.ball(0.19, 0.15, 0.18, 7), 0.2, h + 0.44, 0.03), '#ffffff')]); }),
    gear: (i) => once('gear' + i % 3, () => { const p = [], N = 9; for (let k = 0; k < N; k++) for (const [d, r] of [[0, 0.27], [0.28, 0.35], [0.6, 0.35], [0.88, 0.27]]) { const a = (k + d * 0.8) / N * TAU; p.push([Math.cos(a) * r, Math.sin(a) * r]); } const hole = []; for (let k = 0; k < 12; k++) { const a = -k / 12 * TAU; hole.push([Math.cos(a) * 0.1, Math.sin(a) * 0.1]); } return MK.paint(MK.at(MK.slab(p, 0.12, 0.02, { holes: [hole] }), 0, 0.27, 0, -0.12, i, 0.1), ['#ffb347', '#8fb4c8', '#ff8a5c'][i % 3]); }),
    shroom: (i) => once('shroom' + i % 3, () => { const c = ['#ff5a5a', '#ff9f43', '#b07cff'][i % 3], h = 0.34 + (i % 3) * 0.12, L = [MK.paint(MK.turn([[0, 0], [0.09, 0], [0.06, h * 0.6], [0.075, h]], n(12, 8)), '#fff4e0'), MK.paint(MK.turn([[0.06, h - 0.03], [0.23, h - 0.03], [0.25, h + 0.02], [0.2, h + 0.13], [0.1, h + 0.19], [0.001, h + 0.2]], n(16, 10)), (x, y, z, nx, ny) => ny < -0.5 ? '#ffe3cf' : c)]; for (let k = 0; k < 6; k++) { const a = k * 2.4, r = k ? 0.155 : 0; L.push(MK.paint(MK.at(MK.ball(0.035, 0.014, 0.035, 6), Math.cos(a) * r, h + (k ? 0.155 : 0.2), Math.sin(a) * r, Math.sin(a) * 0.6, 0, -Math.cos(a) * 0.6), '#ffffff')); } return MK.join(L); }),
    light: () => once('light', () => MK.join([MK.paint(MK.turn([[0, 0], [0.24, 0], [0.15, 0.95], [0.21, 0.97], [0.21, 1.02], [0.001, 1.02]], n(16, 10)), (x, y) => y > 0.95 ? '#33415c' : Math.floor(y * 5) % 2 ? '#e8505a' : '#ffffff'), MK.paint(MK.at(MK.turn([[0, 0], [0.11, 0], [0.11, 0.17], [0, 0.17]], 10), 0, 1.02, 0), '#fff0a0'), MK.paint(MK.at(MK.turn([[0.16, 0], [0.001, 0.15]], 10), 0, 1.19, 0), '#e8505a')])),
    disco: () => once('disco', () => { const g = MK.facet(MK.ball(0.26, 0.26, 0.26, n(14, 9))), r = MK.rand(8), C = ['#ffffff', '#9fe3ff', '#ff9ad5', '#c4a6ff', '#ffe27a', '#8d93d0'], F = []; for (let i = 0; i < g.attributes.position.count / 3; i++) F.push(C[Math.floor(r() * 6)]); let k = 0; MK.paint(g, () => F[Math.floor(k++ / 6)] || '#fff'); return MK.join([MK.at(g, 0, 0.86, 0), MK.paint(MK.tube([[0, 0, 0], [0, 0.62, 0]], 0.03, 6), '#5a54a8')]); }),
    speaker: () => once('speaker', () => { const L = [box(0.36, 0.7, 0.3, '#2b2560', 0, 0.35, 0)]; for (const [y, r] of [[0.22, 0.13], [0.52, 0.085]]) L.push(MK.paint(MK.at(MK.turn([[r, 0], [r, 0.02], [r * 0.8, 0.025], [r * 0.3, -0.01], [0.001, 0.015]], 14), 0, y, 0.15, PI / 2), (x, yy, z) => Math.hypot(x, yy - y) > r * 0.8 ? '#ff6fb8' : '#7f74e0')); return MK.join(L); }),
    puff: (i) => once('puff' + i % 3, () => { const r = MK.rand(i % 3 + 20), L = []; for (let k = 0; k < 6; k++) { const s = 0.2 + r() * 0.18; L.push(MK.at(MK.ball(s, s * 0.8, s, n(10, 7)), (k - 2.5) * 0.22, s * 0.5, (r() - 0.5) * 0.3)); } return MK.paint(MK.join(L.map((g) => MK.paint(g, '#ffffff'))), (x, y) => mix('#c9d6f6', '#ffffff', smooth(-0.05, 0.3, y))); }),
    mill: () => once('mill', () => { const L = [MK.paint(MK.turn([[0, 0], [0.24, 0], [0.16, 0.74], [0.001, 0.76]], n(8, 8)), (x, y) => y < 0.12 ? '#b9a58a' : '#fff6e2'), MK.paint(MK.at(MK.turn([[0.2, 0], [0.001, 0.22]], n(12, 8)), 0, 0.73, 0), '#e8604a'), MK.paint(MK.at(MK.ball(0.045, 0.045, 0.06, 7), 0, 0.72, 0.22), '#7a4a2a')]; for (let k = 0; k < 4; k++) { const a = k / 4 * TAU + 0.4; L.push(MK.at(box(0.13, 0.46, 0.015, k % 2 ? '#ffffff' : '#ffd0a0', 0.05, 0.28, 0, 0.004), 0, 0.72, 0.25, 0, 0, a), MK.at(box(0.026, 0.52, 0.026, '#8a5a34', 0, 0.26, 0, 0.004), 0, 0.72, 0.24, 0, 0, a)); } return MK.join(L); })
  };
  // each mood: the island's top, its edge and its rock; the big things on it, then the small ones
  const KIT = {
    day: ['#8fe06a', '#5fb84a', '#a98a78', ['tree', 'tree', 'mill', 'tree'], ['bush', 'rock', 'flower', 'bush']], lagoon: ['#ffe6a8', '#ecc777', '#b98f78', ['palm', 'palm', 'palm'], ['rock', 'bush', 'rock']],
    candy: ['#ffd3e6', '#ff9cc4', '#b9746a', ['lolly', 'cupcake', 'cane', 'lolly'], ['gum', 'gum', 'donut']], skyhigh: ['#ffffff', '#dbe6ff', '#9aa8d8', ['snowpine', 'mill', 'snowpine'], ['puff', 'rock', 'puff']],
    sunset: ['#ffc36b', '#e8924a', '#96526a', ['palm', 'tree', 'palm'], ['rock', 'bush']], morning: ['#a5e08a', '#74c26a', '#a28f80', ['blossom', 'blossom', 'mill'], ['flower', 'bush', 'flower']],
    neon: ['#4a3aa8', '#f472b6', '#2c1d62', ['tower', 'tower', 'tower'], ['tower', 'speaker']], honey: ['#ffdc6a', '#f0a92c', '#b06a2c', ['hive', 'comb', 'hive'], ['flower', 'comb', 'flower']],
    dusk: ['#8f6be0', '#c77be8', '#4a3084', ['crystal', 'crystal', 'crystal'], ['rock', 'crystal']], works: ['#b9d3a0', '#8aa67a', '#7d8a94', ['stack', 'stack', 'gear'], ['gear', 'bush']],
    forest: ['#7ccf62', '#4f9f4a', '#8a7360', ['pine', 'pine', 'pine'], ['shroom', 'shroom', 'bush']], storm: ['#86a894', '#5f7f78', '#5d6880', ['light', 'pine', 'peak'], ['rock', 'rock']], disco: ['#5a4ac0', '#ff7ac0', '#2c2468', ['disco', 'speaker', 'disco'], ['speaker', 'disco']]
  };
  const BIG = { tower: 1.5, mill: 1.25, light: 1.25, peak: 1, hive: 1.25, comb: 1.3, cupcake: 1.15, stack: 1.1, crystal: 1.1, disco: 1.15, speaker: 1.1 };

  // ---------- one mesh from many placed shapes, their colours mixed towards the haze ----------
  const _m = new THREE.Matrix4(), _n = new THREE.Matrix3(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _v = new THREE.Vector3();
  function bake(list, fog) {
    let nv = 0, ni = 0; for (const it of list) { nv += it.g.attributes.position.count; ni += it.g.index ? it.g.index.count : it.g.attributes.position.count; }
    const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), col = new Float32Array(nv * 3), idx = new Uint32Array(ni), f = MK.rgb(fog || '#ffffff'); let v = 0, i0 = 0;
    for (const it of list) {
      const P = it.g.attributes.position, N = it.g.attributes.normal, C = it.g.attributes.color, s = it.s, k0 = it.k || 0; if (it.m) _m.copy(it.m); else _m.compose(_p.set(it.x, it.y, it.z), _q.setFromEuler(_e.set(0, it.a || 0, 0)), typeof s === 'number' ? _s.set(s, s, s) : _s.set(...s)); _n.getNormalMatrix(_m);
      for (let i = 0; i < P.count; i++) { const k = (v + i) * 3; _v.fromBufferAttribute(P, i).applyMatrix4(_m); pos[k] = _v.x; pos[k + 1] = _v.y; pos[k + 2] = _v.z; _v.fromBufferAttribute(N, i).applyMatrix3(_n).normalize(); nor[k] = _v.x; nor[k + 1] = _v.y; nor[k + 2] = _v.z; col[k] = lerp(C.getX(i), f[0], k0); col[k + 1] = lerp(C.getY(i), f[1], k0); col[k + 2] = lerp(C.getZ(i), f[2], k0); }
      const I = it.g.index; if (I) for (let i = 0; i < I.count; i++) idx[i0 + i] = I.getX(i) + v; else for (let i = 0; i < P.count; i++) idx[i0 + i] = v + i; i0 += I ? I.count : P.count; v += P.count;
    }
    const g = new THREE.BufferGeometry(); for (const [k, a] of [['position', pos], ['normal', nor], ['color', col]]) g.setAttribute(k, new THREE.BufferAttribute(a, 3)); g.setIndex(new THREE.BufferAttribute(idx, 1)); g.computeBoundingSphere(); return g;
  }
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true });

  // ---------- a hot-air balloon, 1 across: gores in three colours, a skirt, ropes and a basket ----------
  function balloon(i) {
    return once('balloon' + i % 4, () => {
      const [a, b, c] = [['#ff5f8f', '#fff4e0', '#ffcf3d'], ['#38b6ff', '#fff4e0', '#7be05a'], ['#ffb22e', '#ff5f5f', '#fff4e0'], ['#8a5cff', '#ffcf3d', '#ff9ad5']][i % 4], N = n(24, 12), pr = [[0.13, -0.6], [0.2, -0.5], [0.36, -0.28], [0.48, -0.02], [0.5, 0.18], [0.42, 0.38], [0.24, 0.52], [0.001, 0.57]], pos = [], idx = [], col = [], nor = [];
      const T = n(12, 8), at = (v) => { const t = v * (pr.length - 1), k = Math.min(pr.length - 2, Math.floor(t)), u = t - k, s = u * u * (3 - 2 * u); return [lerp(pr[k][0], pr[k + 1][0], u * 0.5 + s * 0.5), lerp(pr[k][1], pr[k + 1][1], u)]; };
      for (let j = 0; j < N; j++) { const o0 = pos.length / 3, q = MK.rgb([a, b, a, c][Math.floor(j / N * 12) % 4]); for (let k = 0; k <= T; k++) for (const s of [0, 1]) { const A = (j + s) / N * TAU, [r, y] = at(k / T), bulge = 1; pos.push(Math.cos(A) * r * bulge, y, Math.sin(A) * r); const [r2, y2] = at(Math.min(1, k / T + 0.02)), [r1, y1] = at(Math.max(0, k / T - 0.02)), dy = y2 - y1, dr = r2 - r1, l = Math.hypot(dy, dr) || 1; nor.push(Math.cos(A) * dy / l, -dr / l, Math.sin(A) * dy / l); const d = 0.82 + 0.18 * smooth(-0.6, 0.2, y); col.push(q[0] * d, q[1] * d, q[2] * d); } for (let k = 0; k < T; k++) { const p = o0 + k * 2; idx.push(p, p + 2, p + 3, p, p + 3, p + 1); } }
      const g = new THREE.BufferGeometry(); for (const [k, v] of [['position', pos], ['normal', nor], ['color', col]]) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(v), 3)); g.setAttribute('surf', new THREE.BufferAttribute(new Float32Array(pos.length), 3)); g.setIndex(idx);
      const L = [g, MK.paint(MK.at(MK.turn([[0, 0], [0.085, 0], [0.1, 0.13], [0.075, 0.13], [0.07, 0.03], [0, 0.03]], n(12, 8)), 0, -0.93, 0), (x, y) => y > -0.82 ? '#8a5a34' : '#c98a4b')]; for (let k = 0; k < 4; k++) { const A = k / 4 * TAU + 0.4; L.push(MK.paint(MK.tube([[Math.cos(A) * 0.09, -0.81, Math.sin(A) * 0.09], [Math.cos(A) * 0.135, -0.58, Math.sin(A) * 0.135]], 0.008, 4), '#6a4a3a')); } return MK.join(L);
    });
  }

  // ---------- the crowd: little soft toys on steps ----------
  const fan = () => once('fan', () => {
    const L = [MK.paint(MK.turn([[0, 0], [0.24, 0.02], [0.31, 0.2], [0.29, 0.6], [0.2, 0.88], [0.001, 0.97]], n(9, 7)), (x, y) => { const v = lerp(0.72, 1, smooth(0, 0.35, y)); return [v, v, v]; })], w = [1.35, 1.32, 1.28];
    L.push(MK.paint(MK.at(MK.ball(0.17, 0.13, 0.06, 6), 0, 0.68, 0.245, -0.1), [3, 3, 3])); for (const s of [-1, 1]) { L.push(MK.paint(MK.at(new THREE.CircleGeometry(0.045, 6), s * 0.07, 0.7, 0.312, -0.1, s * 0.25), [0.08, 0.05, 0.12])); L.push(MK.paint(MK.at(MK.ball(0.075, 0.09, 0.05, 5), s * 0.17, 0.93, 0), [0.9, 0.9, 0.9])); L.push(MK.paint(MK.at(MK.ball(0.06, 0.2, 0.06, 5), s * 0.33, 0.62, 0.03, 0, 0, -s * 0.7), w)); } return MK.join(L);
  });
  const fanMat = new THREE.MeshLambertMaterial({ vertexColors: true }), clock = { value: 0 };
  fanMat.onBeforeCompile = (sh) => { sh.uniforms.uT = clock; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT;').replace('#include <begin_vertex>', '#include <begin_vertex>\n#ifdef USE_INSTANCING\n{float ph=instanceMatrix[3].x*1.7+instanceMatrix[3].z*2.3,h=abs(sin(uT*(3.6+fract(ph)*2.)+ph*3.));transformed.y*=.94+h*.1;transformed.y+=h*h*.34;transformed.x+=sin(uT*3.+ph*5.)*.05*transformed.y;}\n#endif'); };
  // a floating stand: three padded steps with an awning, w wide, its front edge at z = 0, facing +z
  const stand = (w, c1, c2) => once('stand' + w + c1 + c2, () => {
    const L = [], bays = Math.round(w / 1.5); for (let i = 0; i < 3; i++) L.push(box(w, 0.7, 1.3, i % 2 ? c2 : c1, 0, i * 0.7 - 0.35, -0.65 - i * 1.25, 0.12)); L.push(box(w + 0.5, 0.5, 4.3, mix(c1, '#160c2c', 0.35), 0, -0.85, -1.95, 0.15));
    for (const s of [-1, 1]) L.push(MK.paint(MK.tube([[s * (w / 2 - 0.1), -0.6, -3.75], [s * (w / 2 - 0.1), 3.9, -3.75]], 0.08, 7), '#fff7ea'), MK.paint(MK.tube([[s * (w / 2 - 0.1), 3.88, -3.75], [s * (w / 2 - 0.1), 3.45, -0.5]], 0.06, 6), '#fff7ea'));
    for (let i = 0; i < bays * 2; i++) { const bw = w / (bays * 2), g = MK.block(bw, 0.08, 3.55, 0.03); L.push(MK.paint(MK.at(g, -w / 2 + bw * (i + 0.5), 3.7, -2.1, 0.13), i % 2 ? '#fff7ea' : c1)); L.push(MK.paint(MK.at(MK.ball(bw * 0.5, 0.22, 0.05, 8), -w / 2 + bw * (i + 0.5), 3.45, -0.34), i % 2 ? '#fff7ea' : c1)); }
    L.push(MK.paint(MK.at(MK.turn([[w * 0.36, 0], [w * 0.3, -0.5], [w * 0.12, -1.3], [0.001, -1.6]], n(12, 8)), 0, -1.05, -1.95, 0, 0, 0, 1, 1, 0.55), mix(c1, '#160c2c', 0.55))); return MK.join(L);
  });

  const COL = ['#ff4f9a', '#ffb22e', '#46d37a', '#2ec5ff', '#8a5cff', '#ff6b3d', '#f4f1ff', '#ff3b4e', '#8ae9ff', '#c4f03d', '#ffa3d4'];
  function build(theme, name, seed, B, arena) {
    const r = MK.rand((seed | 0) + 77), list = [], kit = KIT[name] || KIT.day, fog = theme.fog, cx = (B.x0 + B.x1) / 2, cz = (B.z0 + B.z1) / 2, hw = (B.x1 - B.x0) / 2, hl = (B.z1 - B.z0) / 2, dark = theme.stars ? 0.08 : 0;
    // islands: both sides of a course and past its end, or all round an arena; the near ones bigger and lower
    const N = lite ? 10 : 15;
    for (let i = 0; i < N; i++) {
      let x, z; const far = i % 3 / 2, d = 17 + far * 34 + r() * 14; if (arena) { const a = (i + r() * 0.7) / N * TAU; x = cx + Math.cos(a) * (Math.max(hw, hl) + d); z = cz + Math.sin(a) * (Math.max(hw, hl) + d); } else if (i > N - 4) { x = cx + (i - N + 2) * 34 + (r() - 0.5) * 10; z = B.z0 - 30 - r() * 34; } else { const s = i % 2 ? 1 : -1; x = cx + s * (hw + d); z = lerp(B.z1 + 26, B.z0 - 6, (Math.floor(i / 2) + 0.2 + r() * 0.6) / Math.ceil((N - 3) / 2)); }
      const s = 3.4 + r() * 2.6 + far * 4.5, y = B.y0 - 1 + r() * 7 + far * 9, a = r() * TAU, k = 0.12 + dark + far * 0.3, sit = (key, px, pz, ps) => { const g = X[key](Math.floor(r() * 12)), ca = Math.cos(a), sa = Math.sin(a); list.push({ g, x: x + (px * ca + pz * sa) * s, y: y + 0.01 * s, z: z + (-px * sa + pz * ca) * s, a: r() * TAU, s: ps * s * (0.85 + r() * 0.35), k }); };
      list.push({ g: isle(i, kit[0], kit[1], kit[2]), x, y, z, a, s: [s, s * (0.85 + r() * 0.3), s], k }); const main = kit[3]; const m0 = main[i % main.length]; sit(m0, -0.12, -0.1, 0.95 * (BIG[m0] || 1)); if (r() < 0.75) { const m1 = main[(i + 1) % main.length]; sit(m1, 0.48, 0.18, 0.62 * (BIG[m1] || 1)); } for (let j = 0; j < (lite ? 1 : 3); j++) { const t = (j * 2.2 + r()) + 1.2, e = 0.5 + r() * 0.25; sit(kit[4][Math.floor(r() * kit[4].length)], Math.cos(t) * e, Math.sin(t) * e, 0.62); }
    }
    // stands: a pair at the start and a pair by the finish, or four round an arena
    const seats = [], put = (x, y, z, a, w) => { const c = [COL[Math.floor(r() * 5)], COL[5 + Math.floor(r() * 5)]], ca = Math.cos(a), sa = Math.sin(a); list.push({ g: stand(w, c[0], c[1]), x, y, z, a, s: 1, k: 0.05 + dark }); const per = Math.floor(w / 0.92); for (let row = 0; row < 3; row++) for (let i = 0; i < per; i++) { if (r() < 0.16) continue; const px = (i - (per - 1) / 2) * 0.92 + (r() - 0.5) * 0.12, pz = -0.62 - row * 1.25; seats.push([x + px * ca + pz * sa, y + row * 0.7, z - px * sa + pz * ca, a, r()]); } };
    if (arena) { const R = Math.max(hw, hl) + 12.5; for (let i = 0; i < (lite ? 3 : 4); i++) { const a = i / (lite ? 3 : 4) * TAU + 0.78; put(cx + Math.sin(a) * R, B.deck - 1.4, cz + Math.cos(a) * R, a + PI, 9); } }
    else for (const [z, y] of (lite ? [[B.z1 - 21, B.start], [B.z0 + 11, B.end]] : [[B.z1 - 21, B.start], [(B.z1 + B.z0) / 2 - 4, (B.start + B.end) / 2], [B.z0 + 11, B.end]])) for (const s of [-1, 1]) put(cx + s * (B.wide(z - 7, z + 7) + 12.5), y - 0.9, z, -s * PI / 2, 9);
    const crowd = new THREE.InstancedMesh(fan(), fanMat, seats.length), c = new THREE.Color(), fc = new THREE.Color(fog); seats.forEach((q, i) => { const s = 0.92 + q[4] * 0.22; _m.compose(_p.set(q[0], q[1], q[2]), _q.setFromEuler(_e.set(0, q[3], 0)), _s.set(s, s, s)); crowd.setMatrixAt(i, _m); crowd.setColorAt(i, c.set(COL[Math.floor(q[4] * 997) % COL.length]).lerp(fc, 0.05 + dark)); }); crowd.frustumCulled = false;
    // balloons, high and well off to the sides
    const bl = []; for (let i = 0; i < (lite ? 3 : 5); i++) { const s = i % 2 ? 1 : -1, z = arena ? cz + (r() - 0.5) * 2 * (hl + 40) : lerp(B.z1 - 14, B.z0 - 20, (i + 0.3 + r() * 0.5) / 5); bl.push({ g: balloon(Math.floor(r() * 4)), x: cx + s * (hw + 24 + r() * 26), y: B.y1 + 9 + r() * 13, z, a: r() * TAU, s: 6 + r() * 4, k: 0.14 + dark }); }
    const isles = new THREE.Mesh(bake(list, fog), mat), balloons = new THREE.Mesh(bake(bl, fog), mat); isles.frustumCulled = balloons.frustumCulled = false; crowd.geometry.userData.keep = true;
    return { isles, balloons, crowd, tick(t) { clock.value = t; balloons.position.y = Math.sin(t * 0.35) * 0.9; balloons.position.x = Math.sin(t * 0.21) * 0.6; } };
  }
  return { build, bake, mat, isle, things: X, balloon, stand, fan };
};
