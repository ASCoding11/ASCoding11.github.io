/* Slickwater: the shapes of the cars, wheels, street furniture, trees and people in the street, made in code with the
   site's shared model maker (../modelkit.js, ../carkit.js, ../scenery.js). Nothing here moves or decides anything:
   vehicle.js, stream.js and peds.js ask for a shape once at boot and draw it.

   S.geo(g)             a modelkit shape in this game's own layout: position, normal, color (linear) and one 'surf'
                        number per vertex (SW.R.SURF) in place of modelkit's roughness, metal and glow
   S.car(id)            one car: { paint, detail } close up, detailFar from further off, paintBoth the full bodywork
                        and then (from index paintAt) the plain one, with its wheels, lamps, wheel size (rw, ww)
                        and triangle counts
   S.wheel(near)        the wheel every car shares, turning round x, radius 1 and width 1. The near one is seen from
                        its +x side only, so the other side of a car turns it round
   S.stamp(g)           the same shape as plain arrays { p, n, c, s, i, tris } for stream.js to copy into a chunk

   Sizes are metres, a car's nose is +z and its middle x = z = 0, wheels standing on y = 0. The wheel positions, wheel
   sizes, length, width and height of a car are the ones it is driven and bumped with (vehicle.js TYPES): change a
   shape here as much as you like, but keep those. */
(function () {
  'use strict';
  const SW = window.SW, MK = window.MK, S = SW.shapes = {}, PI = Math.PI, smooth = MK.smooth;
  const K = () => SW.R.SURF, hex = (key) => SW.PAL[key] || key;

  // ---- from modelkit's surface (roughness, metal, glow) to this game's surface kinds
  const kindOf = (r, m, e) => (e >= 0.3 ? K().lamp : m >= 0.74 && r <= 0.08 ? K().pane : m >= 0.6 ? K().chrome : m >= 0.3 ? K().satin : r >= 0.91 ? K().rubber : K().plain);
  S.geo = (g, kind) => {
    const a = g.attributes.surf, n = g.attributes.position.count, s = new Uint8Array(n);
    for (let i = 0; i < n; i++) s[i] = kind !== undefined ? kind : a ? kindOf(a.getX(i), a.getY(i), a.getZ(i)) : 0;
    g.setAttribute('surf', new THREE.BufferAttribute(s, 1)); if (g.attributes.uv) g.deleteAttribute('uv');
    g.userData = {}; g.computeBoundingSphere(); return g;
  };
  S.tris = (g) => (g.index ? g.index.count : g.attributes.position.count) / 3;
  S.stamp = (g, kind) => {
    S.geo(g, kind); const A = g.attributes, n = A.position.count, ix = g.index ? Array.from(g.index.array) : Array.from({ length: n }, (_, i) => i), c = A.color ? A.color.array : new Float32Array(n * 3).fill(1);
    return { p: A.position.array, n: A.normal.array, c: c, s: A.surf.array, i: ix, count: n, tris: ix.length / 3 };
  };

  // =====================================================================================================
  // cars
  // =====================================================================================================
  const TRIM = { r: 0.7, m: 0.1 }, STEEL = { r: 0.34, m: 0.5 }, GLOW = { r: 0.2, e: 0.5 };
  const van = { z: MK.CARS.van.cab.z.map((v) => v * 5 / 4.9), w: MK.CARS.van.cab.w, b: [0.62], solid: 0.6 };    // a panel van: windows in the front doors only
  /* wb: the axles [front, rear]; the rest is the shape. more(put, body, near) adds a type's own parts. */
  const CARS = {
    hatch: { kind: 'hatch', L: 3.7, W: 1.7, H: 1.5, wb: [1.17, -1.13], wr: 0.3, ww: 0.2, more: (put, b, near) => { put(MK.at(MK.box(1.06, 0.035, 0.22, 0.012), 0, 1.49, -1.36, 0.12), b.dark, TRIM); if (near) wipe(put, b); } },
    sedan: { kind: 'sedan', L: 4.5, W: 1.8, H: 1.45, wb: [1.4, -1.32], wr: 0.32, ww: 0.21, grille: 'chrome', chrome: true, more: (put, b, near) => { if (near) { wipe(put, b); aerial(put, 0.5, 1.4, -0.7); } } },
    coupe: { kind: 'coupe', L: 4.3, W: 1.85, H: 1.25, wb: [1.32, -1.26], wr: 0.33, ww: 0.26, lip: false, wing: 1, haunch: 0.03, more: (put, b, near) => {
      put(MK.at(MK.box(1.6, 0.03, 0.46, 0.012), 0, 0.2, 1.9), b.dark, TRIM);                                                  // front splitter
      for (const s of [-1, 1]) { put(MK.at(MK.box(0.34, 0.012, 0.3, 0.005), s * 0.36, b.topC(1.2) + 0.012, 1.2, 0.1), '#0c0e12', { r: 0.8 }); if (near) for (let i = 0; i < 3; i++) put(MK.at(MK.box(0.3, 0.012, 0.02, 0.004), s * 0.36, b.topC(1.2) + 0.022 - (i - 1) * 0.009, 1.2 + (i - 1) * 0.085, 0.5), b.dark, TRIM); }   // bonnet vents
      if (near) wipe(put, b);
    } },
    pickup: { kind: 'pickup', L: 5.2, W: 1.95, H: 1.8, wb: [1.62, -1.5], wr: 0.4, ww: 0.28, more: (put, b, near) => {
      const bar = (p, r) => put(MK.tube(p, r, near ? 7 : 4, { sub: near ? 3 : 1 }), '#8b949b', { r: 0.3, m: 0.8 });
      for (const s of [-1, 1]) bar([[s * 0.52, 0.48, 2.56], [s * 0.52, 0.86, 2.63], [s * 0.42, 1.02, 2.62], [0, 1.03, 2.63]], 0.035);                                                   // bull bar
      bar([[-0.78, 0.72, 2.57], [-0.5, 0.72, 2.64], [0.5, 0.72, 2.64], [0.78, 0.72, 2.57]], 0.032);
      bar([[-0.78, 1.12, -0.8], [-0.7, 1.72, -0.76], [-0.5, 1.8, -0.75], [0.5, 1.8, -0.75], [0.7, 1.72, -0.76], [0.78, 1.12, -0.8]], 0.036);                                           // hoop behind the cab
      put(MK.at(MK.box(1.02, 0.34, 0.42, 0.03), 0, 0.93, -1.0), '#3a4046', { r: 0.5, m: 0.4 });                                                                                         // toolbox
      if (near) { wipe(put, b); aerial(put, 0.72, 1.18, 1.35); }
    } },
    van: { kind: 'van', L: 5.0, W: 2.0, H: 2.3, wb: [1.55, -1.45], wr: 0.36, ww: 0.24, cab: van, doors: [1.24, 0.5, -0.7], more: (put, b, near) => {
      for (const s of [-1, 1]) { put(MK.at(MK.box(0.035, 0.05, 2.9, 0.012), s * 0.7, 2.36, -0.75), '#8b949b', { r: 0.3, m: 0.8 }); put(MK.at(MK.box(0.02, 0.03, 1.9, 0.008), s * 0.985, 1.13, -1.1), b.dark, TRIM); }                      // roof rack, sliding door rail
      for (let i = 0; i < 4; i++) put(MK.at(MK.box(1.5, 0.035, 0.05, 0.01), 0, 2.37, -2.0 + i * 0.85), '#8b949b', { r: 0.3, m: 0.8 });
      put(MK.at(MK.box(0.02, 1.62, 0.02, 0.006), 0, 1.38, -2.505), '#15181d', TRIM); if (near) wipe(put, b);                                                                                                                   // the split between the back doors
    } },
    cruiser: { kind: 'sedan', L: 4.7, W: 1.85, H: 1.5, wb: [1.46, -1.38], wr: 0.34, ww: 0.24, grille: 'wide', more: (put, b, near) => {
      const band = (q0, q1, off, c) => { for (const s of [-1, 1]) { const A = [], B = []; for (let i = 0; i <= (near ? 14 : 6); i++) { const z = -0.98 + 2.02 * i / (near ? 14 : 6); A.push(b.side(z, q0, s, off)); B.push(b.side(z, q1, s, off)); } put(MK.sheet([A, B], () => 'l', s > 0).l, c, { r: 0.4 }); } };
      band(0.36, 0.76, 0.006, hex('patrolBand')); band(0.5, 0.62, 0.011, hex('lightRed'));                                     // the band down each side with a signal stripe through it
      put(MK.at(MK.box(1.16, 0.014, 0.8, 0.006), 0, 1.512, -0.42), hex('patrolBand'), { r: 0.4 });                              // roof panel
      put(MK.at(MK.box(1.12, 0.05, 0.24, 0.02), 0, 1.53, -0.14), '#15181d', TRIM); put(MK.at(MK.box(0.09, 0.12, 0.2, 0.02), 0, 1.6, -0.14), '#15181d', TRIM);   // light bar
      for (const s of [-1, 1]) { put(MK.at(MK.box(0.07, 0.54, 0.07, 0.02), s * 0.46, 0.55, 2.38), '#1a1d22', TRIM); }                                             // push bar
      for (const y of [0.42, 0.72]) put(MK.at(MK.box(1.1, 0.07, 0.06, 0.02), 0, y, 2.39), '#1a1d22', TRIM);
      if (near) { wipe(put, b); aerial(put, 0.42, 1.48, -0.86); put(MK.at(MK.ball(0.06, 0.06, 0.06, 10), b.hw * 0.9, 1.05, 0.72), '#c9d0d8', { r: 0.2, m: 0.9 }); }   // spotlight by the pillar
    } }
  };
  /* Wiper arms lying at the foot of the windscreen, and a whip aerial. */
  function wipe(put, b) { for (const x0 of [0.42, -0.16]) put(MK.tube([x0, x0 - 0.02, x0 - 0.42].map((x, i) => { const z = b.glassZ(x) + 0.035 - i * 0.02; return [x, b.topC(z) + 0.012 + i * 0.012, z]; }), 0.008, 4, { straight: true }), '#0d0f12', { r: 0.8 }); }
  function aerial(put, x, y, z) { put(MK.tube([[x, y, z], [x, y + 0.22, z - 0.08], [x, y + 0.46, z - 0.2]], [0.008, 0.005, 0.003], 4, { straight: true }), '#15181d', TRIM); }

  /* The rear lights are drawn as instances of one box for every car, so that braking is only a colour: read where
     carkit put them and stand a box there. */
  function tailBoxes(tail, sq, hw) {
    const P = tail.attributes.position.array, out = [];
    for (const s of [-1, 1]) {
      const lo = [9, 9, 9], hi = [-9, -9, -9]; for (let i = 0; i < P.length; i += 3) if (P[i] * s > 0) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], P[i + k]); hi[k] = Math.max(hi[k], P[i + k]); }
      const x = (lo[0] + hi[0]) / 2, a = Math.atan(2 * (sq ? 0.03 : 0.08) * x / (hw * hw)), d = 0.07;
      out.push({ kind: 0, x: x, y: (lo[1] + hi[1]) / 2, z: (lo[2] + hi[2]) / 2 - 0.006, sx: (hi[0] - lo[0] - d * Math.abs(Math.sin(a))) / Math.cos(a), sy: hi[1] - lo[1], sz: d, ry: a });
    }
    return out;
  }
  const both = (a, b) => { const g = MK.join([a.clone(), b.clone()]); for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k); g.computeBoundingSphere(); return g; };
  S.car = (id) => {
    const c = CARS[id], base = MK.CARS[c.kind], sq = !!base.square, foot = c.cab ? c.cab.z[0] : base.cab.z[0] * c.L / base.L;       // foot: where the windscreen meets the bonnet
    const make = (near) => {
      const m = MK.car(Object.assign({}, c, { detail: near ? 1 : 0, paint: '#7a7f86', trim: '#1a1d22', glass: '#3a5564', parts: true, extra: (put, b) => c.more(put, Object.assign({ glassZ: (x) => foot - 0.16 * (sq ? 0.4 : 1) * Math.pow(x / (b.hw * 0.8), 2) }, b), near) }));
      const paint = m.parts.paint, det = MK.join([m.parts.glass, m.parts.trim, m.parts.lamp].filter(Boolean));
      paint.deleteAttribute('color'); paint.deleteAttribute('surf'); if (paint.attributes.uv) paint.deleteAttribute('uv'); paint.userData = {}; paint.computeBoundingSphere();
      return { paint: paint, detail: S.geo(det), m: m };
    };
    const far = make(false), near = SW.low ? far : make(true), m = near.m, lamps = tailBoxes(m.tail, sq, c.W / 2);
    if (id === 'cruiser') for (const s of [1, -1]) lamps.push({ kind: s > 0 ? 1 : 2, x: s * 0.29, y: 1.605, z: -0.14, sx: 0.48, sy: 0.11, sz: 0.2, ry: 0 });      // roof lamps: red on the left, blue on the right
    return { id: id, paint: near.paint, detail: near.detail, detailFar: far.detail, paintBoth: near === far ? far.paint : both(near.paint, far.paint), paintAt: near === far ? 0 : near.paint.index.count, wheels: m.wheels.map((w) => ({ x: w.x, z: w.z, front: w.front })), rw: c.wr, ww: c.ww, lamps: lamps, tris: S.tris(near.paint) + S.tris(near.detail), trisFar: S.tris(far.paint) + S.tris(far.detail) };
  };

  S.RIM = '#b9c1c9';
  S.wheel = (near) => {
    if (near) return S.geo(MK.at(MK.wheel({ r: 1, w: 1, rim: 'five', c: S.RIM, detail: 0, sides: 1, size: 0.66 }), 0, 0, 0));
    const seg = 10, G = [MK.paint(MK.wheelTurn([[0.62, -0.5], [0.94, -0.5], [1, -0.36], [1, 0.36], [0.94, 0.5], [0.62, 0.5]], seg, { crease: 30 }), '#17181b', { r: 0.95 })];
    for (const s of [-1, 1]) { G.push(MK.paint(MK.wheelTurn([[0.64, s * 0.4], [0, s * 0.36]], seg), '#111317', { r: 0.8 })); for (let i = 0; i < 5; i++) G.push(MK.paint(MK.at(new THREE.BoxGeometry(0.1, 0.62, 0.2).deleteAttribute('uv'), 0, 0.32, 0).applyMatrix4(new THREE.Matrix4().makeRotationX(i / 5 * PI * 2)).applyMatrix4(new THREE.Matrix4().makeTranslation(s * 0.42, 0, 0)), S.RIM, { r: 0.3, m: 0.8 })); }
    return S.geo(MK.join(G));
  };

  // =====================================================================================================
  // street furniture, trees and roof gear: stamped into the city's chunks by stream.js
  // =====================================================================================================
  const POST = () => MK.mix(hex('steel'), hex('ink'), 0.55), mx = (a, b, t) => MK.mix(hex(a), hex(b), t);
  const plain = (w, h, d) => new THREE.BoxGeometry(w, h, d).deleteAttribute('uv');
  /* A broad-leaved street tree 5.9 m tall with a crown about 4.3 m across, standing on y = 0. */
  function tree(seed, top, far) {
    const r = MK.rand(seed), n = MK.noise(seed), L = [], H = 5.9, W = 4.3, trunk = '#6f5743', lean = (r() - 0.5) * 0.5, dark = MK.mix(top, '#12324a', 0.55), lite = MK.mix(top, '#e4f2a4', 0.2);
    L.push(MK.paint(MK.loft([{ y: -0.05, w: 0.26 }, { y: 0.3, w: 0.17 }, { x: lean * 0.4, y: 1.7, w: 0.13 }, { x: lean, y: 3.4, w: 0.09 }], { seg: far ? 4 : 7, sub: 1, cap: 'none' }), (x, y) => MK.mix(MK.mix(trunk, '#000000', 0.35), trunk, smooth(0, 1.6, y)), { r: 0.85 }));
    if (!far) for (const s of [-1, 1]) L.push(MK.paint(MK.tube([[lean * 0.4, 1.6, 0], [s * 0.55, 2.4, s * 0.2], [s * 0.95, 3.2, s * 0.3]], [0.085, 0.06, 0.035], 4, { straight: true }), trunk, { r: 0.85 }));
    const C = [[lean, 4.0, 0, 1.45]]; for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2 + r() * 0.7; C.push([Math.cos(a) * W * 0.27, 3.0 + r() * 1.0, Math.sin(a) * W * 0.27, 0.95 + r() * 0.3]); } C.push([lean + (r() - 0.5) * 0.7, 4.95, (r() - 0.5) * 0.7, 0.95]);
    for (const [x, y, z, q] of C) L.push(MK.paint(MK.blob(far ? 5 : 8, far ? 4 : 6, (d) => { const b = 1 + 0.24 * n(d[0] * 2.4 + x * 7, d[1] * 2.4 + y * 7, d[2] * 2.4 + z * 7); return [x + d[0] * q * b, y + d[1] * q * b * 0.86, z + d[2] * q * b]; }),
      (px, py, pz, nx, ny) => MK.mix(MK.mix(dark, top, smooth(1.9, 4.3, py)), lite, 0.8 * smooth(0, 1, ny) * smooth(2.8, 5.6, py)), { r: 0.85 }));
    return MK.join(L);
  }
  /* A palm 6 m tall: a ringed trunk leaning a little, nine arching fronds with toothed edges, a bunch of nuts. */
  function palm(seed, top, far) {
    const r = MK.rand(seed), L = [], trunk = '#8d7355', bend = (r() - 0.5) * 0.9, H = 5.5, tip = [bend, H, 0], n = 9, S = far ? 3 : 7, dark = MK.mix(top, '#0f3d2c', 0.5), lite = MK.mix(top, '#eef7a0', 0.3), P = [], I = [], N = far ? 3 : 8;
    const R = []; for (let k = 0; k <= N; k++) { const u = k / N; R.push({ x: bend * u * u, y: u * H, w: (0.21 - 0.09 * u) * (k === 0 ? 1.35 : far ? 1 : k % 2 ? 1.1 : 0.94) }); }
    L.push(MK.paint(MK.loft(R, { seg: far ? 4 : 7, sub: 1, cap: 'none' }), (x, y) => MK.mix(trunk, '#3d2c1e', 0.25 + 0.25 * Math.sin(y * 9)), { r: 0.85 }));
    for (let i = 0; i < n; i++) {
      const a = i / n * PI * 2 + r() * 0.4, len = 2.5 + r() * 0.7, up = 0.5 + r() * 0.55, ca = Math.cos(a), sa = Math.sin(a);
      for (let side = 0; side < 2; side++) {                                                    // two skins back to back, so it is lit right from above and below
        const b = P.length / 3; for (let k = 0; k <= S; k++) { const u = k / S, d = u * len * (1 - 0.14 * u), y = Math.sin(u * 2.1) * len * 0.36 * up - u * u * len * 0.46, w = 0.44 * Math.sin(PI * (0.1 + 0.87 * u)) * (!far && k % 2 ? 0.66 : 1); for (const s of [-1, 0, 1]) P.push(tip[0] + ca * d - sa * w * s, tip[1] + y - Math.abs(s) * w * 0.5, sa * d + ca * w * s); }
        for (let k = 0; k < S; k++) for (const s of [0, 1]) { const q = b + k * 3 + s; if (side) I.push(q, q + 4, q + 1, q, q + 3, q + 4); else I.push(q, q + 1, q + 4, q, q + 4, q + 3); }
      }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setIndex(I); g.computeVertexNormals();
    L.push(MK.paint(g, (x, y, z, nx, ny) => MK.mix(MK.mix(dark, top, smooth(-0.7, 0.3, ny)), lite, 0.8 * smooth(0.35, 1, ny)), { r: 0.8 }));
    if (!far) for (let i = 0; i < 3; i++) L.push(MK.paint(MK.at(MK.ball(0.15, 0.17, 0.15, 6), tip[0] + Math.cos(i * 2.1) * 0.2, H - 0.14, Math.sin(i * 2.1) * 0.2), '#6b4a2c', { r: 0.7 }));
    return MK.join(L);
  }
  /* Low planting for a planter 2.6 m square: a few cushions of leaves and some flowers. */
  function shrubs(seed) {
    const r = MK.rand(seed), n = MK.noise(seed), L = [], top = mx('grass', 'seaDeep', 0.35), petal = [hex('accent'), hex('carE'), hex('paper')][seed % 3];
    for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2 + r(), x = Math.cos(a) * 0.78, z = Math.sin(a) * 0.78, q = 0.34 + r() * 0.12;
      L.push(MK.paint(MK.blob(6, 4, (d) => { const b = 1 + 0.2 * n(d[0] * 3 + i * 4, d[1] * 3, d[2] * 3); return [x + d[0] * q * b, 0.36 + Math.max(-0.1, d[1] * q * 0.8 * b), z + d[2] * q * b]; }), (px, py, pz, nx, ny) => MK.mix(MK.mix(top, '#12324a', 0.4), MK.mix(top, '#f0f7a8', 0.3), smooth(-0.2, 1, ny)), { r: 0.85 }));
      if (i % 2) for (let k = 0; k < 3; k++) { const b = r() * PI * 2; L.push(MK.paint(MK.at(new THREE.OctahedronGeometry(0.055).deleteAttribute('uv'), x + Math.cos(b) * q * 0.6, 0.36 + q * 0.72, z + Math.sin(b) * q * 0.6), petal, { r: 0.7 })); } }
    return MK.join(L);
  }
  /* A lamp over the road: a post at the origin, its arm along +z, the light where it always was (1.5 to 2.3 m out, 5.86 m up). */
  function lampArm() {
    const c = POST(), L = [MK.paint(MK.turn([[0.21, 0], [0.21, 0.07], [0.15, 0.13], [0.135, 0.72], [0.1, 0.84], [0.075, 0.9], [0.055, 5.7]], 6, { crease: 30 }), c, { r: 0.4, m: 0.45 })];
    L.push(MK.paint(MK.tube([[0, 5.6, 0], [0, 5.98, 0.16], [0, 6.13, 0.7], [0, 6.1, 1.6]], [0.055, 0.05, 0.045, 0.04], 5, { straight: true }), c, { r: 0.4, m: 0.45 }), MK.paint(MK.tube([[0, 5.2, 0], [0, 5.75, 0.42], [0, 6.1, 0.75]], 0.022, 3, { straight: true }), c, { r: 0.4, m: 0.45 }));
    L.push(MK.paint(MK.loft([{ z: 1.42, y: 6.03, w: 0.09, f: 0.05, b: 0.05 }, { z: 1.62, y: 6.0, w: 0.2, f: 0.1, b: 0.12, n: 3 }, { z: 2.1, y: 5.98, w: 0.2, f: 0.08, b: 0.11, n: 3 }, { z: 2.36, y: 5.95, w: 0.11, f: 0.03, b: 0.07, n: 3 }], { axis: 'z', seg: 8, sub: 1, cap: 'flat' }), mx('steel', 'wallF', 0.4), { r: 0.4, m: 0.45 }));
    L.push(MK.paint(MK.at(plain(0.3, 0.03, 0.62), 0, 5.865, 1.9), hex('sun'), { e: 0.6 })); return MK.join(L);
  }
  /* The old town's and the park's: a cast-iron post with a lantern hanging from a curl. */
  function lampLantern() {
    const c = MK.mix(hex('seaDeep'), hex('ink'), 0.62), M = { r: 0.5, m: 0.1 }, L = [MK.paint(MK.turn([[0.2, 0], [0.2, 0.1], [0.15, 0.16], [0.14, 0.5], [0.1, 0.62], [0.07, 0.8], [0.05, 2.3], [0.075, 2.36], [0.045, 2.44], [0.04, 5.5], [0.07, 5.56], [0.02, 5.9]], 6, { crease: 40 }), c, M)];
    L.push(MK.paint(MK.tube([[0, 5.3, 0], [0, 5.75, 0.3], [0, 5.85, 0.75], [0, 5.62, 0.98], [0, 5.42, 0.98]], 0.028, 4, { sub: 2 }), c, M), MK.paint(MK.tube([[0, 4.7, 0], [0, 5.05, 0.4], [0, 5.5, 0.55]], 0.018, 3, { straight: true }), c, M));
    const at = (g) => MK.at(g, 0, 0, 0.98);
    L.push(MK.paint(at(MK.turn([[0.03, 5.44], [0.06, 5.36], [0.25, 5.2], [0.25, 5.16]], 6, { crease: 20 })), c, M), MK.paint(at(MK.turn([[0.2, 5.16], [0.13, 4.76], [0, 4.76]].reverse(), 6, { crease: 20 })), hex('sun'), { e: 0.6 }), MK.paint(at(MK.turn([[0, 4.68], [0.1, 4.7], [0.14, 4.78]], 6, { crease: 20 })), c, M));
    return MK.join(L);
  }
  /* A traffic light. The three lenses stand where stream.js draws the lit one: arm metres along -x, y the middle one. */
  function signal(g) {
    const c = POST(), M = { r: 0.4, m: 0.45 }, L = [MK.paint(MK.turn([[0.2, 0], [0.2, 0.06], [0.14, 0.12], [0.13, 0.85], [0.09, 0.95], [0.08, 6.16], [0, 6.2]], 6, { crease: 30 }), c, M)], x = -g.arm;
    L.push(MK.paint(MK.tube([[0, 5.7, 0], [-0.3, 6.02, 0], [-1.2, 6.12, 0], [x - 0.32, 6.16, 0]], [0.065, 0.06, 0.05, 0.04], 5, { straight: true }), c, M));
    L.push(MK.paint(MK.at(plain(0.92, 1.9, 0.03), x, g.y, -0.13), hex('ink'), { r: 0.7 }), MK.paint(MK.at(plain(0.96, 1.94, 0.012), x, g.y, -0.15), (X, Y, Z, nx, ny, nz) => MK.rgb(hex(nz < -0.5 ? 'ink' : 'paper')), { r: 0.7 }), MK.paint(MK.at(plain(0.5, 1.62, 0.26), x, g.y, 0), hex('ink'), { r: 0.6 }), MK.paint(MK.at(plain(0.1, 0.22, 0.1), x, g.y + 0.9, 0), c, M));
    const dim = ['ok', 'amber', 'danger'];
    for (let k = -1; k <= 1; k++) {
      const y = g.y + k * g.gap; L.push(MK.paint(MK.at(new THREE.CircleGeometry(g.r, 10).deleteAttribute('uv'), x, y, 0.135), MK.mix(hex(dim[k + 1]), '#000000', 0.86), { r: 0.3 }));
      for (const out of [1, -1]) { const v = new THREE.CylinderGeometry(g.r + 0.03, g.r + 0.03, 0.24, 6, 1, true, PI * 0.5 - PI * 0.62, PI * 1.24).deleteAttribute('uv'); v.rotateX(PI / 2); v.rotateZ(PI / 2); if (out < 0) { const ix = v.index.array, N = v.attributes.normal.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t; } for (let i = 0; i < N.length; i++) N[i] = -N[i]; } L.push(MK.paint(MK.at(v, x, y, 0.25), hex('ink'), { r: 0.7 })); }
    }
    L.push(MK.paint(MK.at(plain(0.16, 0.26, 0.12), 0, 1.15, 0.13), hex('carE'), { r: 0.6 }), MK.paint(MK.at(plain(0.07, 0.07, 0.02), 0, 1.13, 0.2), hex('ink'), { r: 0.6 })); return MK.join(L);       // the button for people crossing
  }
  /* A slatted bench 1.8 m long on iron legs, its back toward -z. */
  function bench() {
    const L = [], wood = (i) => MK.mix(MK.mix(hex('wallB'), hex('brick'), 0.45), '#000000', 0.12 + (i % 3) * 0.07), iron = MK.mix(hex('seaDeep'), hex('ink'), 0.6);
    for (let i = 0; i < 4; i++) L.push(MK.paint(MK.at(plain(1.8, 0.035, 0.1), 0, 0.455 - (i === 0 ? 0.012 : 0), 0.2 - i * 0.125), wood(i), { r: 0.7 }));
    for (let i = 0; i < 3; i++) L.push(MK.paint(MK.at(plain(1.8, 0.1, 0.03), 0, 0.6 + i * 0.14, -0.235 - i * 0.03, -0.2), wood(i + 1), { r: 0.7 }));
    for (const s of [-1, 1]) { L.push(MK.paint(MK.tube([[s * 0.74, 0, 0.24], [s * 0.74, 0.22, 0.17], [s * 0.74, 0.43, 0.22]], 0.024, 3, { straight: true }), iron, { r: 0.5 }), MK.paint(MK.tube([[s * 0.74, 0, -0.26], [s * 0.74, 0.3, -0.16], [s * 0.74, 0.6, -0.26], [s * 0.74, 0.96, -0.34]], 0.024, 3, { straight: true }), iron, { r: 0.5 }), MK.paint(MK.tube([[s * 0.86, 0.43, -0.24], [s * 0.86, 0.66, -0.2], [s * 0.86, 0.68, 0.14], [s * 0.86, 0.43, 0.2]], 0.022, 3, { straight: true }), iron, { r: 0.5 }), MK.paint(MK.at(plain(0.04, 0.035, 0.46), s * 0.74, 0.42, -0.02), iron, { r: 0.5 })); }
    return MK.join(L);
  }
  // ---- on the roofs: an air conditioner 1.8 x 1.3 m, a water tank on legs, a turning vent, a chimney pot
  function acUnit() {
    const L = [MK.paint(MK.at(plain(1.8, 0.95, 1.3), 0, 0.6, 0), mx('steel', 'wallF', 0.45), { r: 0.45, m: 0.4 })];
    for (const s of [-1, 1]) { L.push(MK.paint(MK.at(plain(1.9, 0.12, 0.12), 0, 0.06, s * 0.5), mx('steel', 'ink', 0.5), { r: 0.8 })); for (const z of [-0.66, 0.66]) L.push(MK.paint(MK.at(plain(0.78, 0.7, 0.03), s * 0.42, 0.6, z), mx('steel', 'ink', 0.55), { r: 0.8 }));
      L.push(MK.paint(MK.at(MK.turn([[0.36, 0], [0.36, 0.1], [0.31, 0.1], [0.3, 0.02], [0, 0.02]], 8, { crease: 30 }), s * 0.43, 1.075, 0), mx('steel', 'ink', 0.45), { r: 0.6, m: 0.3 })); for (let i = 0; i < 2; i++) L.push(MK.paint(MK.at(plain(0.6, 0.012, 0.1), s * 0.43, 1.13, 0, 0, i / 2 * PI), mx('steel', 'ink', 0.2), { r: 0.5, m: 0.4 })); }
    return MK.join(L);
  }
  function waterTank() {
    const wood = '#8a6a4c', L = [MK.paint(MK.turn([[0, 1.35], [1.28, 1.35], [1.24, 2.5], [1.2, 3.7]], 12, { crease: 30 }), (x, y) => MK.mix(wood, '#3a2a1e', 0.16 + 0.16 * Math.sin(Math.atan2(x, y) * 40)), { r: 0.85 }), MK.paint(MK.turn([[1.36, 3.66], [0.12, 4.5], [0, 4.5]], 12, { crease: 20 }), mx('roof', 'ink', 0.3), { r: 0.7 })];
    for (const y of [1.6, 2.5, 3.4]) L.push(MK.paint(MK.turn([[1.29 - (y - 1.35) * 0.034, y], [1.29 - (y - 1.35) * 0.034, y + 0.07]], 12), mx('steel', 'ink', 0.5), { r: 0.5, m: 0.4 }));
    for (const x of [-0.85, 0.85]) for (const z of [-0.85, 0.85]) L.push(MK.paint(MK.at(plain(0.14, 1.36, 0.14), x, 0.68, z), mx('steel', 'ink', 0.45), { r: 0.6 })); L.push(MK.paint(MK.at(plain(2.1, 0.12, 2.1), 0, 1.3, 0), mx('steel', 'ink', 0.45), { r: 0.6 })); return MK.join(L);
  }
  const vent = () => MK.join([MK.paint(MK.turn([[0.34, 0], [0.34, 0.42], [0.3, 0.46], [0.46, 0.6], [0.5, 0.76], [0.42, 0.94], [0.2, 1.05], [0, 1.08]], 10, { crease: 38 }), mx('steel', 'wallF', 0.35), { r: 0.4, m: 0.45 })]);
  const pot = () => MK.paint(MK.turn([[0.17, 0], [0.15, 0.06], [0.12, 0.4], [0.15, 0.46], [0.15, 0.54], [0.1, 0.54], [0.09, 0.2]], 8, { crease: 40 }), mx('brick', 'wallD', 0.4), { r: 0.85 });
  /* A boat's hull from tail to nose along z: L long, B wide, its rail at y = top (higher at the nose), going down to y = bottom. */
  S.hull = (L, B, top, bottom, side, low, deck) => {
    const rows = [], ny = 5, st = [-0.5, -0.46, -0.3, 0, 0.2, 0.32, 0.41, 0.47, 0.5], wl = bottom + (top - bottom) * 0.34;
    for (const s of st) { const f = Math.max(0, (s - 0.12) / 0.38), w = B / 2 * (1 - Math.pow(f, 2.1)) * (s < -0.44 ? 0.9 : 1), y1 = top + (top - bottom) * 0.28 * Math.pow(f, 2), r = []; for (let k = 0; k <= ny; k++) { const y = k === 0 ? bottom : k < 3 ? wl + (k - 1.5) * 0.03 : wl + (y1 - wl) * (k - 2) / (ny - 2), u = (y - bottom) / (y1 - bottom), x = Math.max(w * (0.72 + 0.28 * Math.sin(u * PI / 2)), 0.02); r.push([x, y, s * L + f * f * (u - 1) * (top - bottom) * 0.8]); } const row = r.slice(); for (let k = ny; k >= 0; k--) row.push([-r[k][0], r[k][1], r[k][2]]); rows.push(row); }
    const m = ny + 1, g = MK.sheet(rows, (i, j) => (j === ny ? 'deck' : 'side'), false), stern = MK.sheet([rows[0].slice(0, m), rows[0].slice(m).reverse()], () => 's', false).s, L2 = [];
    const paint = (q) => MK.paint(q, (x, y) => (y < wl ? low : side), { r: 0.6 }); L2.push(paint(g.side), MK.paint(g.deck, deck, { r: 0.8 }), paint(stern)); for (const q of L2) face(q, q === L2[1] ? [0, 1, 0] : null); face(L2[2], [0, 0, -1]); return MK.join(L2);
  };
  /* Turn a sheet over if it faces the wrong way: toward d, or away from the middle line when d is null. */
  function face(g, d) { const N = g.attributes.normal.array, P = g.attributes.position.array; let m = 0; for (let i = 0; i < N.length; i += 3) m += d ? N[i] * d[0] + N[i + 1] * d[1] + N[i + 2] * d[2] : N[i] * Math.sign(P[i]); if (m >= 0) return g; const ix = g.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t; } for (let i = 0; i < N.length; i++) N[i] = -N[i]; return g; }

  // ---- the harbour. Boats have their nose toward +z and the pier on their +x side
  const block = (L) => (x0, y0, z0, x1, y1, z1, c, o) => { const g = MK.at(plain(x1 - x0, y1 - y0, z1 - z0), (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); L.push(MK.paint(g, c, o || { r: 0.7 })); return g; };
  const pipe = (L) => (pts, q, c, seg, o) => L.push(MK.paint(MK.tube(pts, q, seg || 4, { straight: true }), c, o || { r: 0.5, m: 0.3 }));
  const PANE = { r: 0.06, m: 0.8 }, WHITE = () => hex('wallF');
  // ropes from the rail down to the pier, `gap` m away
  const ropes = (P, B, L, y, gap) => { for (const z of [-0.45, -0.38, 0.3, 0.4]) { const e = z + (z < 0 ? 0.09 : -0.09), a = [B * 0.44, y, z * L], b = [B / 2 + gap, 0.5, e * L], m = [(a[0] + b[0]) / 2, Math.min(a[1], b[1]) + (y - 0.5) * 0.25, (a[2] + b[2]) / 2]; P([a, m, b], 0.045, hex('sand'), 3, { r: 0.95 }); } };
  const ring = (L, x, y, z, ry, q, w, c) => L.push(MK.paint(MK.at(new THREE.TorusGeometry(q, w, 4, 8).deleteAttribute('uv'), x, y, z, 0, ry), c, { r: 0.92 }));
  /* A container ship: hull, a house of four floors aft with the bridge on top, funnel, lifeboats, masts. The boxes on
     deck are stream.js's; they start at house.z1. */
  S.ship = (L, B, deck, y0, side) => {
    const Q = [S.hull(L, B, deck, y0, side, hex('brick'), mx('wallF', 'steel', 0.45))], b = block(Q), P = pipe(Q), w = WHITE(), trim = mx('wallF', 'steel', 0.35), ink = hex('ink'), z0 = -L / 2 + 2.2, z1 = z0 + L * 0.155, h = 2.6, hw = B * 0.41;
    for (let f = 0; f < 3; f++) {
      const y = deck + f * h, in0 = f * 0.5, x = hw - f * 0.25; Q.push(MK.paint(MK.at(MK.cube(x * 2, h, z1 - z0 - in0 * 2, 0.12), 0, y + h / 2, (z0 + z1) / 2), w, { r: 0.6 }));
      for (const s of [-1, 1]) { const n = 5; for (let i = 0; i < n; i++) { const X = (i - (n - 1) / 2) * x * 0.36; b(X - 0.55, y + 1.15, s > 0 ? z1 - in0 - 0.02 : z0 + in0 - 0.04, X + 0.55, y + 1.95, s > 0 ? z1 - in0 + 0.04 : z0 + in0 + 0.02, hex('glass'), PANE); } for (let i = 0; i < 4; i++) { const Z = z0 + 2 + i * (z1 - z0 - 4) / 3; b(s * x - 0.04, y + 1.15, Z - 0.5, s * x + 0.04, y + 1.95, Z + 0.5, hex('glass'), PANE); } }
      const Y = y + h, X = hw + 0.35, Z0 = z0 + in0 - 0.5, Z1 = z1 - in0 + 0.5; b(-X, Y - 0.1, Z0, X, Y + 0.02, Z1, trim); for (const s of [-1, 1]) { b(-X, Y + 0.95, (s > 0 ? Z1 : Z0) - 0.04, X, Y + 1.03, (s > 0 ? Z1 : Z0) + 0.04, w); b(s * X - 0.04, Y + 0.95, Z0, s * X + 0.04, Y + 1.03, Z1, w); for (let i = 0; i < 5; i++) b(s * X - 0.03, Y, Z0 + i * (Z1 - Z0) / 4 - 0.03, s * X + 0.03, Y + 1, Z0 + i * (Z1 - Z0) / 4 + 0.03, w); }
    }
    const by = deck + h * 3, f0 = z1 - 6.2, f1 = z1 - 1.6;                                        // the bridge, as wide as the ship
    Q.push(MK.paint(MK.at(MK.cube(B * 0.98, 1.1, f1 - f0 - 1, 0.1), 0, by + 0.55, (f0 + f1) / 2), w, { r: 0.6 }), MK.paint(MK.loft([{ y: by + 1.1, z: (f0 + f1) / 2, w: hw * 0.86, f: (f1 - f0) / 2, n: 9 }, { y: by + 2.2, z: (f0 + f1) / 2, w: hw * 0.92, f: (f1 - f0) / 2 + 0.28, n: 9 }], { seg: 16, sub: 1, cap: 'none' }), hex('glass'), PANE));
    Q.push(MK.paint(MK.at(MK.cube(hw * 2, 0.5, f1 - f0 + 1.1, 0.14), 0, by + 2.42, (f0 + f1) / 2), w, { r: 0.6 })); for (let i = -3; i <= 3; i++) b(i * hw * 0.25 - 0.06, by + 1.1, f1 - 0.02, i * hw * 0.25 + 0.06, by + 2.2, f1 + 0.3, w);
    const fz = z0 + (z1 - z0) * 0.3, fr = (y, k, c) => Q.push(MK.paint(MK.loft([{ y: y[0], z: fz - (y[0] - by) * 0.08, w: 1.5 * k, f: 1.9 * k }, { y: y[1], z: fz - (y[1] - by) * 0.08, w: 1.42 * k, f: 1.8 * k }], { seg: 12, sub: 1, cap: ['none', 'flat'] }), c, { r: 0.5 }));
    fr([by, by + 3.6], 1, hex('accent')); fr([by + 1.5, by + 2.5], 1.02, hex('paper')); fr([by + 3.6, by + 4.6], 1.01, ink); for (const s of [-1, 1]) P([[s * 0.5, by + 4.5, fz - 0.3], [s * 0.5, by + 5.5, fz - 0.6]], 0.22, ink, 6);
    P([[0, by + 2.6, (f0 + f1) / 2], [0, by + 8.4, (f0 + f1) / 2 - 0.3]], [0.2, 0.08], w, 6); b(-1.6, by + 5.4, (f0 + f1) / 2 - 0.2, 1.6, by + 5.54, (f0 + f1) / 2 - 0.05, w); b(-1.3, by + 6.5, (f0 + f1) / 2 - 0.1, 1.3, by + 6.8, (f0 + f1) / 2 + 0.1, trim); Q.push(MK.paint(MK.at(MK.ball(0.5, 0.55, 0.5, 8), -1.9, by + 3.5, f0 + 0.8), hex('paper'), { r: 0.4 }));
    for (const s of [-1, 1]) { Q.push(MK.paint(MK.at(MK.loft([{ z: -2.5, w: 0.25, f: 0.35 }, { z: -1.7, w: 0.9, f: 0.75, b: 0.8 }, { z: 1.7, w: 0.9, f: 0.75, b: 0.8 }, { z: 2.5, w: 0.25, f: 0.35 }], { axis: 'z', seg: 8, sub: 1, cap: 'flat' }), s * (hw + 1.0), deck + h * 1.4 + 0.7, z0 + 4.2), hex('pntCoral'), { r: 0.5 })); for (const z of [-1.5, 1.5]) P([[s * hw, deck + h * 2, z0 + 4.2 + z], [s * (hw + 1), deck + h * 2 + 1.2, z0 + 4.2 + z], [s * (hw + 1.1), deck + h * 1.4 + 1.4, z0 + 4.2 + z]], 0.09, w, 4); }
    const nz = L * 0.4, ny = deck * 1.1; P([[0, ny, nz], [0, ny + 7, nz]], [0.22, 0.1], w, 6); b(-1.2, ny + 5, nz - 0.08, 1.2, ny + 5.15, nz + 0.08, w); for (const s of [-1, 1]) { Q.push(MK.paint(MK.at(MK.turn([[0.45, 0], [0.45, 0.12], [0.28, 0.2], [0.28, 0.7], [0.45, 0.78], [0.45, 0.9], [0, 0.9]], 8, { crease: 30 }), s * 1.7, ny, nz - 2.6), hex('carE'), { r: 0.6 })); b(s * B * 0.31 - 0.28, deck * 0.35, L * 0.415, s * B * 0.31 + 0.28, deck * 0.35 + 1.0, L * 0.44, ink); }
    ropes(P, B, L, deck + 0.2, 2.2); const g = MK.join(Q); g.house = { z1: z1 }; return g;
  };
  /* A fishing boat: a wheelhouse forward of the middle, a mast and boom over the working deck, a net drum aft. */
  S.trawler = (L, B, deck, y0, side, seed) => {
    const c = mx('wallB', 'sand', 0.3), Q = [S.hull(L, B, deck, y0, side, hex('brick'), c)], b = block(Q), P = pipe(Q), w = WHITE(), ink = hex('ink'), z0 = L * 0.02, z1 = L * 0.24, hw = B * 0.29, y = deck, steel = mx('steel', 'wallF', 0.3), r = MK.rand(seed);
    Q.push(MK.paint(MK.loft([{ y: y, z: (z0 + z1) / 2, w: hw, f: (z1 - z0) / 2, n: 7 }, { y: y + 1.25, z: (z0 + z1) / 2, w: hw, f: (z1 - z0) / 2, n: 7 }], { seg: 12, sub: 1, cap: 'none' }), w, { r: 0.6 }), MK.paint(MK.loft([{ y: y + 1.25, z: (z0 + z1) / 2, w: hw * 0.97, f: (z1 - z0) / 2 * 0.98, n: 7 }, { y: y + 2.1, z: (z0 + z1) / 2, w: hw * 0.95, f: (z1 - z0) / 2 + 0.16, b: (z1 - z0) / 2 * 0.96, n: 7 }], { seg: 12, sub: 1, cap: 'none' }), hex('glass'), PANE));
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) b(s * hw - 0.05, y + 1.2, z0 + 0.15 + i * (z1 - z0 - 0.3) / 3 - 0.07, s * hw + 0.05 - (s > 0 ? 0.02 : 0), y + 2.12, z0 + 0.15 + i * (z1 - z0 - 0.3) / 3 + 0.07, w);
    Q.push(MK.paint(MK.at(MK.cube(hw * 2.25, 0.16, z1 - z0 + 0.9, 0.05), 0, y + 2.18, (z0 + z1) / 2 + 0.12), side, { r: 0.6 })); b(-0.35, y, z0 - 0.06, 0.35, y + 1.9, z0 + 0.03, hex('brick'));
    P([[0, y + 2.2, z0 + 0.3], [0, y + 6.4, z0 + 0.1]], [0.11, 0.06], steel, 6); P([[0, y + 2.4, z0 + 0.1], [0, y + 4.6, -L * 0.33]], [0.08, 0.05], steel, 5); P([[0, y + 6.2, z0 + 0.1], [0, y + 4.6, -L * 0.33]], 0.02, ink, 3); P([[0, y + 6.2, z0 + 0.1], [0, deck * 1.35, L * 0.47]], 0.02, ink, 3); P([[0, y + 4.55, -L * 0.33], [0, y + 1.7, -L * 0.33]], 0.02, ink, 3); b(-0.7, y + 5.2, z0 + 0.1, 0.7, y + 5.28, z0 + 0.18, w);
    Q.push(MK.paint(MK.at(MK.turn([[0.7, -1.0], [0.7, -0.92], [0.4, -0.9], [0.52, -0.4], [0.52, 0.4], [0.4, 0.9], [0.7, 0.92], [0.7, 1.0]], 9, { crease: 30 }), 0, y + 0.85, -L * 0.36, 0, 0, PI / 2), (x, yy, z, nx) => (Math.abs(x) > 0.88 ? steel : mx('seaDeep', 'ok', 0.35)), { r: 0.9 })); for (const s of [-1, 1]) b(s * 1.12 - 0.08, y, -L * 0.36 - 0.25, s * 1.12 + 0.08, y + 0.95, -L * 0.36 + 0.25, steel);
    for (let i = 0; i < 5; i++) { const X = (i % 2 ? 1 : -1) * (0.7 + r() * 0.5), Z = -L * 0.08 - Math.floor(i / 2) * 0.95, Y = i === 4 ? y + 0.5 : y; b(X - 0.42, Y, Z - 0.3, X + 0.42, Y + 0.46, Z + 0.3, [hex('carE'), hex('accent'), hex('sea')][i % 3]); }
    ring(Q, hw + 0.06, y + 0.75, (z0 + z1) / 2, PI / 2, 0.3, 0.075, hex('accent')); for (let i = 0; i < 3; i++) ring(Q, B * 0.5 + 0.02, deck * 0.42, (-0.3 + i * 0.22) * L, PI / 2, 0.36, 0.12, ink);
    for (const s of [-1, 1]) P([[s * B * 0.44, deck + 0.1, -L * 0.45], [s * B * 0.46, deck + 0.75, -L * 0.44], [s * B * 0.47, deck + 0.75, -L * 0.02], [s * B * 0.47, deck, 0]], 0.035, steel, 3); ropes(P, B, L, deck + 0.1, 1); return MK.join(Q);
  };
  /* A harbour crane: legs on wheels either side of its rails (along x), a boom of latticework out over the water (+z). */
  S.crane = (c) => {
    const Q = [], b = block(Q), P = pipe(Q), dk = MK.mix(c, '#000000', 0.25), steel = mx('steel', 'ink', 0.4), w = mx('wallF', 'steel', 0.25), O = { r: 0.55, m: 0.1 };
    for (const x of [-4.4, 4.4]) {
      for (const z of [-4, 4]) { b(x - 0.42, 1.5, z - 0.42, x + 0.42, 21, z + 0.42, c, O); b(x - 0.55, 0.85, z - 1.3, x + 0.55, 1.5, z + 1.3, dk, O); for (const q of [-0.8, 0.8]) Q.push(MK.paint(MK.at(MK.wheelTurn([[0, -0.2], [0.42, -0.2], [0.42, 0.2], [0, 0.2]], 10, { crease: 30 }), x, 0.72, z + q), hex('ink'), { r: 0.8 })); }
      b(x - 0.3, 3.4, -4, x + 0.3, 4.1, 4, c, O); b(x - 0.3, 12.4, -4, x + 0.3, 13, 4, c, O); P([[x, 13, -4], [x, 20.6, 4]], 0.16, c, 4, O); P([[x, 13, 4], [x, 20.6, -4]], 0.16, c, 4, O); P([[x, 4.1, -4], [x, 12.4, 4]], 0.16, c, 4, O);
    }
    for (const z of [-4, 4]) { b(-4.4, 12.4, z - 0.3, 4.4, 13, z + 0.3, c, O); P([[-4.4, 20.4, z], [0, 13, z], [4.4, 20.4, z]], 0.16, c, 4, O); }
    b(-5.2, 21, -4.9, 5.2, 22.2, 4.9, c, O); b(-5.3, 22.2, -5, 5.3, 22.28, 5, steel); for (const s of [-1, 1]) { b(s * 5.2 - 0.04, 23.2, -4.9, s * 5.2 + 0.04, 23.28, 4.9, hex('carE')); for (let i = 0; i < 5; i++) b(s * 5.2 - 0.03, 22.2, -4.9 + i * 2.45 - 0.03, s * 5.2 + 0.03, 23.2, -4.9 + i * 2.45 + 0.03, hex('carE')); }
    for (const x of [-1.05, 1.05]) { b(x - 0.16, 22.4, -12, x + 0.16, 22.8, 26, c, O); b(x - 0.12, 24.1, -4.2, x + 0.12, 24.4, 25.4, c, O); for (let i = 0; i < 12; i++) { const z = -4.2 + i * 2.46; P([[x, 22.7, z], [x, 24.2, z + 1.23], [x, 22.7, z + 2.46]], 0.075, c, 3, O); } } for (let i = 0; i < 13; i++) b(-1.05, 22.5, -11.9 + i * 3.14 - 0.08, 1.05, 22.7, -11.9 + i * 3.14 + 0.08, c, O);
    for (const x of [-1.05, 1.05]) { P([[x, 22.2, -3.8], [x * 0.35, 31, -0.6]], 0.24, dk, 5, O); P([[x, 22.2, 2.4], [x * 0.35, 31, -0.6]], 0.2, dk, 5, O); P([[x * 0.35, 30.9, -0.6], [x, 24.3, 14]], 0.055, steel, 3); P([[x * 0.35, 30.9, -0.6], [x, 24.3, 25]], 0.055, steel, 3); P([[x * 0.35, 30.9, -0.6], [x, 22.7, -11.6]], 0.055, steel, 3); } b(-0.7, 30.7, -0.95, 0.7, 31.2, -0.25, dk, O);
    Q.push(MK.paint(MK.at(MK.cube(3.6, 2.6, 5.2, 0.12), 0, 23.6, -8.8), w, { r: 0.6 })); b(-1.9, 24.9, -11.6, 1.9, 25.05, -6, steel); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) b(s * 1.8 - 0.03, 23.5, -10.6 + i * 1.6, s * 1.8 + 0.03, 24.2, -9.7 + i * 1.6, hex('ink'));      // the winch house
    Q.push(MK.paint(MK.loft([{ y: 19.6, z: 7.6, w: 1.05, f: 0.9, n: 8 }, { y: 21.9, z: 7.4, w: 1.15, f: 1.35, n: 8 }], { seg: 12, sub: 1, cap: 'flat' }), (x, y, z) => (y > 21.8 || y < 19.7 ? w : hex('glass')), PANE)); b(-1.3, 21.9, 5.9, 1.3, 22.35, 9, w);       // the driver's cabin, hanging under the boom
    b(-1.35, 22.0, 16.6, 1.35, 22.4, 19.4, steel); for (const x of [-0.9, 0.9]) for (const z of [17.1, 18.9]) P([[x, 22, z], [x, 12, z]], 0.03, hex('ink'), 3); b(-1.25, 11.3, 15, 1.25, 11.95, 21, hex('carE'), O); for (const z of [15.1, 20.9]) b(-1.3, 10.9, z - 0.15, 1.3, 11.3, z + 0.15, dk, O);
    for (let i = 0; i < 20; i++) b(4.9, 2 + i * 0.95, -0.3, 5.0, 2.06 + i * 0.95, 0.3, steel); for (const z of [-0.33, 0.33]) b(4.92, 1.6, z - 0.03, 4.99, 21, z + 0.03, steel);
    return MK.join(Q);
  };
  /* A sailing boat 7.5 m long with both sails full. */
  S.sail = (y0, d, c) => {
    const Q = [S.hull(7.6, 2.5, d, y0, WHITE(), hex('sea'), mx('wallB', 'sand', 0.4))], b = block(Q), P = pipe(Q), steel = mx('steel', 'wallF', 0.4);
    Q.push(MK.paint(MK.loft([{ z: -1.5, y: d + 0.1, w: 0.62, f: 0.36, b: 0.2, n: 4 }, { z: 0.6, y: d + 0.1, w: 0.6, f: 0.34, b: 0.2, n: 4 }, { z: 1.7, y: d + 0.05, w: 0.36, f: 0.12, b: 0.2, n: 4 }], { axis: 'z', seg: 8, sub: 1, cap: 'flat' }), hex('paper'), { r: 0.5 })); for (const s of [-1, 1]) b(s * 0.62 - 0.03, d + 0.18, -1.1, s * 0.62 + 0.03, d + 0.34, 0.3, hex('glass'), PANE);
    P([[0, d, 0.3], [0, d + 8.4, 0.2]], [0.07, 0.045], steel, 5); P([[0, d + 0.95, 0.2], [0.35, d + 0.95, -3.4]], 0.045, steel, 4); P([[0, d + 7.9, 0.2], [0, d + 0.3, 3.75]], 0.015, steel, 3); P([[0, d + 8.2, 0.2], [0, d + 0.1, -3.7]], 0.015, steel, 3);
    // a sail: rows from the foot to the head, bellied out to one side, and the same again from behind
    const cloth = (foot, head, edge, belly, col) => { const nu = 3, nv = 4, V = [], I = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const v = j / nv, u = i / nu, a = foot(v), e = edge(v); V.push(a[0] + (e[0] - a[0]) * u + belly * Math.sin(u * PI) * Math.sin(Math.min(1, v * 0.9 + 0.12) * PI), a[1] + (e[1] - a[1]) * u, a[2] + (e[2] - a[2]) * u); } for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, q = a + 1, m = a + nu + 1; I.push(a, q, m + 1, a, m + 1, m); }
      for (const f of [0, 1]) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(V), 3)); g.setIndex(f ? I.map((_, k) => I[k - k % 3 + 2 - k % 3]) : I); g.computeVertexNormals(); Q.push(MK.paint(g, (x, y) => (Math.abs((y - d) % 1.5) < 0.2 ? MK.mix(col, '#000000', 0.06) : col), { r: 0.9 })); } };
    cloth((v) => [0, d + 1.05 + v * 7.0, 0.12], 0, (v) => [0.35 * (1 - v), d + 1.0 + v * 7.05, 0.1 - 3.4 * Math.pow(1 - v, 0.8)], 0.42, c); cloth((v) => [0, d + 0.45 + v * 6.6, 3.6 - v * 3.2], 0, (v) => [0.3 * (1 - v), d + 0.75 + v * 6.3, 0.45 - v * 0.04], 0.34, WHITE()); return MK.join(Q);
  };

  /* Every stamp the streamer needs, made once at boot. sig is stream.js's SIG. Trees come in a full shape and a plain one
     for a distance; Low graphics only has the plain one, and draws its lamps and signals as boxes. */
  S.props = (sig, low) => {
    const P = { trees: [], treesFar: [], palms: [], palmsFar: [], shrubs: [] }, leaf = K().leaf, green = [mx('grass', 'seaDeep', 0.22), mx('grass', 'seaDeep', 0.42), mx('grass', 'carE', 0.16)];
    const leafy = (g) => { const t = S.stamp(g); for (let i = 0; i < t.count; i++) if (t.c[i * 3 + 1] > t.c[i * 3] * 1.08) t.s[i] = leaf; return t; };                    // what is green is leaves
    for (let k = 0; k < 6; k++) { P.treesFar.push(leafy(tree(k + 11, green[k % 3], true))); if (!low) P.trees.push(leafy(tree(k + 11, green[k % 3]))); }
    for (let k = 0; k < 3; k++) { const c = mx('grass', 'seaDeep', 0.25 + k * 0.1); P.palmsFar.push(leafy(palm(k + 5, c, true))); if (!low) P.palms.push(leafy(palm(k + 5, c))); }
    if (low) return P;
    for (let k = 0; k < 3; k++) P.shrubs.push(leafy(shrubs(k + 3)));
    P.lampArm = S.stamp(lampArm()); P.lampLantern = S.stamp(lampLantern()); P.signal = S.stamp(signal(sig)); P.bench = S.stamp(bench()); P.ac = S.stamp(acUnit()); P.tank = S.stamp(waterTank()); P.vent = S.stamp(vent()); P.pot = S.stamp(pot());
    return P;
  };
})();
