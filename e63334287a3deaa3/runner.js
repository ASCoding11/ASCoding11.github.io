/*
 * The cartoon runner that Escapade, Spire and Turbo Trail share: one skinned figure with elbows, knees, blinking eyes and
 * a face, made in code with modelkit.js (load that first). Each game dresses it its own way:
 *
 *   const RUN = Runner(THREE, { kit: 'escapee' | 'climber' | 'courier', low, glow, rim })
 *   const f = RUN.make('#ff5e6c', { ghost: 0.4 })     f.g is the figure: feet at 0, 2.03 tall, facing -z like the games' avatars
 *   f.setColor(c)   f.setOpacity(o)   f.animate(a, speed, phase, dt, k)   f.dispose()
 *
 *   a: 0 idle, 1 run, 2 rising, 3 falling, 4 climbing, 6 pushing (the games' own codes), phase: the page's own running
 *   phase, k: 0..1 how close to full speed. Only how it looks: the pages keep their own positions, jumps and network values.
 *
 * What a person looks like (skin, hair) is picked from their colour, so every player sees the same person without
 * anything extra being sent. The pages write colours straight to the screen, hence MK.linear = false.
 */
window.Runner = function (THREE, D) {
  'use strict';
  const MK = window.MK; MK.linear = false;
  const PI = Math.PI, TAU = PI * 2, { clamp, lerp, smooth } = MK, low = !!D.low, kit = D.kit || 'escapee';
  const TEAM = '#ff00ff', TEAM2 = '#b800b8', TEAM3 = '#700070'; // the player's colour, and two darker cuts of it (see team())
  const INK = '#221f3d', CREAM = '#fffaf0';

  // ---- the joints, standing still and facing +z (the figure is turned round at the end) ----
  const AT = { hips: [0, 0.75, 0], chest: [0, 1.02, 0], head: [0, 1.43, 0], eyes: [0, 1.725, 0.2], shL: [0.33, 1.3, 0], elL: [0.4, 1.03, 0], haL: [0.415, 0.8, 0.01],
    thL: [0.155, 0.75, 0], knL: [0.165, 0.44, 0.01], ftL: [0.165, 0.13, 0], sc1: [0, 1.4, -0.2], sc2: [0, 1.4, -0.52], sc3: [0, 1.4, -0.82] };
  const UP = { chest: 'hips', head: 'chest', eyes: 'head', shL: 'chest', elL: 'shL', haL: 'elL', thL: 'hips', knL: 'thL', ftL: 'knL', sc1: 'chest', sc2: 'sc1', sc3: 'sc2' };
  for (const n of ['sh', 'el', 'ha', 'th', 'kn', 'ft']) { const p = AT[n + 'L'], u = UP[n + 'L']; AT[n + 'R'] = [-p[0], p[1], p[2]]; UP[n + 'R'] = u.endsWith('L') ? u.slice(0, -1) + 'R' : u; }
  const NAMES = ['hips', 'chest', 'head', 'eyes', 'shL', 'elL', 'haL', 'shR', 'elR', 'haR', 'thL', 'knL', 'ftL', 'thR', 'knR', 'ftR'].concat(kit === 'courier' ? ['sc1', 'sc2', 'sc3'] : []);
  const BI = {}; NAMES.forEach((n, i) => { BI[n] = i; });

  // ---- who you are, from your colour ----
  const PEOPLE = [
    { skin: '#fbbd8d', hair: '#4a2c1a', style: 'swept' }, { skin: '#90552f', hair: '#1c1413', style: 'curls' }, { skin: '#ffc9a2', hair: '#d98a3d', style: 'pony' },
    { skin: '#d08c58', hair: '#241a18', style: 'crop' }, { skin: '#724126', hair: '#191212', style: 'puffs' }, { skin: '#f0b180', hair: '#2a1d1a', style: 'bob' },
    { skin: '#b06e40', hair: '#2c1b14', style: 'spikes' }, { skin: '#ffcfac', hair: '#efc66a', style: 'swept' }, { skin: '#824a2a', hair: '#201514', style: 'crop' }, { skin: '#e2a06c', hair: '#6b3420', style: 'bun' }];
  function personOf(c) { let h = 7; for (const q of String(c).toLowerCase()) h = (h * 31 + q.charCodeAt(0)) >>> 0; return h % PEOPLE.length; }

  // ---- the head: a soft rounded box. dir -> a point on it, k = how far out ----
  const HC = [0, 1.735, 0.005];
  function headAt(d, k) {
    const n = 2.5, q = Math.pow(Math.pow(Math.abs(d[0]), n) + Math.pow(Math.abs(d[1]), n) + Math.pow(Math.abs(d[2]), n), -1 / n), x = d[0] * q, y = d[1] * q, z = d[2] * q;
    const jaw = 1 - 0.13 * smooth(-0.25, -1, y) + 0.05 * smooth(0.5, -0.1, Math.abs(y + 0.25)) * smooth(-0.3, 0.6, z), k1 = k || 1;
    return [HC[0] + x * 0.292 * jaw * k1, HC[1] + y * 0.288 * k1, HC[2] + z * 0.272 * (1 - 0.06 * smooth(-0.3, -1, y)) * k1];
  }
  const dirOf = (a, h) => { const c = Math.cos(h); return [Math.sin(a) * c, Math.sin(h), Math.cos(a) * c]; }; // a: round from the front, h: up
  let lite = low; // building the lighter version (far away, and Fast graphics)
  const sg = (n) => Math.max(6, Math.round(n * (lite ? 0.55 : 0.86) / 2) * 2);

  // a cap over the head from its own edge up to the crown: edge(a) is how high it starts for every way round
  function shell(edge, rows, fn) {
    const nu = sg(30), pos = [], idx = [];
    for (let i = 0; i < rows; i++) for (let j = 0; j < nu; j++) { const a = j / nu * TAU - PI, v = i / rows, h = lerp(Math.asin(clamp(edge(a), -1, 1)), PI / 2, v < 0.12 ? v : Math.pow(v, 1.0)); pos.push(...fn(dirOf(a, h), v)); }
    pos.push(...fn([0, 1, 0], 1)); const top = pos.length / 3 - 1;
    for (let i = 0; i < rows; i++) for (let j = 0; j < nu; j++) { const q = i * nu + j, r = i * nu + (j + 1) % nu; if (i === rows - 1) idx.push(q, r, top); else idx.push(q, r, r + nu, q, r + nu, q + nu); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
  }
  function hairOf(style, col, add, flat) { // flat: pressed down under a hat
    const strand = (x, y, z) => MK.mix(col, MK.mix(col, '#ffffff', 0.28), 0.5 * smooth(1.8, 2.06, y) + 0.14 * Math.sin(Math.atan2(x, z) * 22 + y * 9));
    // where the hair ends: a height for every way round (front hairline high, sides down to the ears, back to the neck)
    const line = { swept: [0.62, 0.05, -0.62], curls: [0.6, 0.12, -0.45], pony: [0.66, 0.08, -0.5], crop: [0.66, 0.26, -0.3], puffs: [0.68, 0.16, -0.5], bob: [0.55, -0.62, -0.75], spikes: [0.62, 0.16, -0.5], bun: [0.66, 0.08, -0.5] }[style] || [0.6, 0.1, -0.5];
    const thick = { crop: 1.045, curls: 1.13, bob: 1.09, swept: 1.075, spikes: 1.06 }[style] || 1.06;
    const edge = (a) => { a = Math.abs(a); return (a < 1.45 ? lerp(line[0], line[1], smooth(0.5, 1.45, a)) : lerp(line[1], line[2], smooth(1.5, 2.5, a))); };
    add(MK.paint(shell((a) => edge(a) + (style === 'swept' ? 0.13 * Math.sin(a * 2.6 + 0.7) * smooth(1.2, 0.2, Math.abs(a)) : 0), lite ? 7 : 11, (d, v) => {
      const t = smooth(0, 0.16, v); let k = lerp(0.985, thick, t);
      if (style === 'swept') k += 0.075 * t * smooth(-0.6, 0.9, d[0] * 0.7 + d[2] * 0.7) * smooth(0.2, 0.8, d[1]);
      if (style === 'curls') k += 0.05 * t * Math.sin(d[0] * 15) * Math.sin(d[1] * 14 + 1) * Math.sin(d[2] * 15 + 2) * 1.5;
      if (style === 'bob') k += 0.05 * t * smooth(0.2, -0.5, d[1]);
      const p = headAt(d, k); if (flat && p[1] > 1.86) return headAt(d, Math.min(k, 1.012)); if (p[1] > 2.045) p[1] = 2.045 + (p[1] - 2.045) * 0.35; return p;
    }), strand, { r: 0.62 }), 'head');
    const lump = (x, y, z, r, ry, rz) => add(MK.paint(MK.at(MK.ball(r, ry || r, rz || r, sg(12)), x, y, z), strand, { r: 0.65 }), 'head');
    if (style === 'pony') { lump(0, 1.86, -0.3, 0.07); add(MK.paint(MK.at(MK.ball(0.062, 0.028, 0.05, 8), 0, 1.865, -0.3, 0.7), TEAM, { r: 0.7 }), 'head'); add(MK.paint(MK.tube([[0, 1.86, -0.32], [0, 1.83, -0.43], [0, 1.68, -0.47], [0.02, 1.52, -0.42]], [0.055, 0.085, 0.075, 0.018], sg(10)), strand, { r: 0.62 }), 'head'); }
    if (flat && style !== 'pony') return;
    if (style === 'bun') { lump(0, 1.98, -0.2, 0.105, 0.095); add(MK.paint(MK.at(MK.ball(0.085, 0.03, 0.085, 10), 0, 1.915, -0.175, -0.5), TEAM, { r: 0.7 }), 'head'); }
    if (style === 'puffs') for (const s of [-1, 1]) { lump(s * 0.27, 1.95, -0.05, 0.115, 0.11); add(MK.paint(MK.at(MK.ball(0.055, 0.055, 0.055, 8), s * 0.215, 1.905, -0.045), TEAM, { r: 0.7 }), 'head'); }
    if (style === 'spikes') for (let i = 0; i < 9; i++) { const a = -0.95 + i % 3 * 0.95, h = [0.72, 1.05, 1.3][i / 3 | 0], p = headAt(dirOf(a + (i > 5 ? 0.4 : 0), h), 1.0), q = headAt(dirOf(a * 1.05 + 0.12, h + 0.04), 1.24); q[1] = Math.min(q[1], 2.1); add(MK.paint(MK.tube([p, [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2 + 0.012, (p[2] + q[2]) / 2], q], [0.075, 0.055, 0.008], 6), strand, { r: 0.6 }), 'head'); }
  }

  // ---- a face: eyes that can blink (their own joint), brows, nose, smile, ears ----
  function faceOf(P, add, goggles) {
    const skin = P.skin, warm = MK.mix(skin, '#e0503f', 0.4), dark = MK.mix(skin, '#3a120c', 0.62);
    add(MK.paint(MK.blob(sg(24), sg(18), (d) => headAt(d, 1)), (x, y, z) => { // a blush on the cheeks, a touch darker under the chin
      const b = smooth(0.09, 0.02, Math.hypot(Math.abs(x) - 0.17, (y - 1.655) * 1.15)) * smooth(0.05, 0.16, z);
      return MK.mix(MK.mix(skin, warm, b * 0.5), dark, 0.22 * smooth(1.56, 1.45, y));
    }, { r: 0.62 }), 'head');
    for (const s of [-1, 1]) {
      const e = headAt(dirOf(s * 1.57, -0.06), 1); add(MK.paint(MK.at(MK.ball(0.035, 0.058, 0.045, 8), e[0] + s * 0.012, e[1], e[2] - 0.01, 0, s * 0.35), skin, { r: 0.62 }), 'head'); add(MK.paint(MK.at(MK.ball(0.01, 0.03, 0.02, 6), e[0] + s * 0.041, e[1], e[2]), MK.mix(skin, warm, 0.5), { r: 0.7 }), 'head');
      if (!goggles) {
        const a = s * 0.4, p = headAt(dirOf(a, -0.03), 0.985), on = (g, dx, dy, dz) => MK.at(g, p[0] + dx * Math.cos(a) + dz * Math.sin(a), p[1] + dy, p[2] - dx * Math.sin(a) + dz * Math.cos(a), 0, a);
        add(MK.paint(on(MK.ball(0.062, 0.082, 0.02, sg(14)), 0, 0, 0), '#ffffff', { r: 0.25, e: 0.12 }), 'eyes');
        add(MK.paint(on(MK.ball(0.041, 0.06, 0.012, sg(12)), -s * 0.008, -0.004, 0.0145), P.eye || '#3b2417', { r: 0.15 }), 'eyes');
        add(MK.paint(on(MK.ball(0.026, 0.04, 0.008, sg(10)), -s * 0.008, -0.006, 0.0215), '#120c12', { r: 0.1 }), 'eyes');
        add(MK.paint(on(MK.ball(0.0135, 0.016, 0.006, 6), 0.012, 0.024, 0.028), '#ffffff', { r: 0.1, e: 0.6 }), 'eyes');
        const b0 = headAt(dirOf(s * 0.21, 0.375), 1.012), b1 = headAt(dirOf(s * 0.41, 0.42), 1.018), b2 = headAt(dirOf(s * 0.62, 0.325), 1.008);
        add(MK.paint(MK.tube([b0, b1, b2], [0.012, 0.017, 0.008], 6), MK.mix(P.hair, '#1a1010', 0.25), { r: 0.8 }), 'head');
      }
    }
    const n = headAt(dirOf(0, -0.24), 1.0); add(MK.paint(MK.at(MK.ball(0.028, 0.022, 0.026, 8), n[0], n[1], n[2] + 0.004), MK.mix(skin, warm, 0.35), { r: 0.55 }), 'head');
    // an open smile: a dark half moon lying on the face, teeth along its top edge
    const M = (u, v) => headAt(dirOf(u * 0.3, -0.42 - v * 0.2 + 0.07 * u * u), 1.004), smile = (v0, v1, off, col, w) => {
      const rows = 4, nu = lite ? 8 : 12, pos = [], idx = [];
      for (let i = 0; i <= rows; i++) for (let j = 0; j <= nu; j++) { const u = (j / nu * 2 - 1) * w, h = Math.sqrt(Math.max(0, 1 - Math.pow(u, 2))), p = M(u, lerp(v0, Math.min(v1, 10) * h, i / rows)); pos.push(p[0], p[1], p[2] + off); }
      for (let i = 0; i < rows; i++) for (let j = 0; j < nu; j++) { const q = i * (nu + 1) + j; idx.push(q, q + nu + 1, q + nu + 2, q, q + nu + 2, q + 1); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); g.setIndex(idx); g.computeVertexNormals(); add(MK.paint(g, col, { r: 0.5, e: 0.05 }), 'head');
    };
    smile(0, 1, 0.003, '#6d1f2c', 1); smile(0, 0.36, 0.006, '#ffffff', 0.86);
  }

  // ---- clothes ----
  const TORSO = [{ y: 0.7, w: 0.284, f: 0.216, b: 0.212, n: 2.5 }, { y: 0.755, w: 0.298, f: 0.228, b: 0.22, n: 2.5 }, { y: 0.9, w: 0.29, f: 0.232, b: 0.205, n: 2.4 }, { y: 1.08, w: 0.315, f: 0.235, b: 0.212, n: 2.5 }, { y: 1.24, w: 0.33, f: 0.218, b: 0.205, n: 2.4 }, { y: 1.345, w: 0.262, f: 0.182, b: 0.182, n: 2.1 }, { y: 1.42, w: 0.15, f: 0.142, b: 0.14, n: 2 }];
  const HIPS = [{ y: 0.575, w: 0.1, f: 0.11, n: 2 }, { y: 0.63, w: 0.215, f: 0.165, b: 0.17, n: 2.3 }, { y: 0.69, w: 0.272, f: 0.2, b: 0.2, n: 2.5 }, { y: 0.76, w: 0.28, f: 0.208, b: 0.205, n: 2.5 }]; // the seat of the trousers
  const hipsOf = (add, col, r) => add(MK.paint(MK.loft(HIPS, { seg: sg(22), sub: 2 }), col, { r: r || 0.9 }), 'hips');
  const bodyW = (x, y) => { const c = smooth(0.8, 1.08, y); return [BI.chest, c, BI.hips, 1 - c]; };
  const ARM = [{ x: 0.315, y: 1.36, w: 0.1, f: 0.105 }, { x: 0.36, y: 1.27, w: 0.122, f: 0.122 }, { x: 0.392, y: 1.12, w: 0.112, f: 0.112 }, { x: 0.404, y: 1.02, w: 0.104, f: 0.106 }, { x: 0.41, y: 0.92, w: 0.1, f: 0.102 }, { x: 0.414, y: 0.82, w: 0.09, f: 0.09 }];
  const armW = (s) => (x, y) => { const a = smooth(1.42, 1.27, y) * smooth(0.2, 0.32, Math.abs(x)), e = smooth(1.09, 0.97, y); return [BI['el' + s], a * e, BI['sh' + s], a * (1 - e), BI.chest, 1 - a]; };
  const LEG = [{ x: 0.13, y: 0.8, w: 0.13, f: 0.165, b: 0.17 }, { x: 0.15, y: 0.7, w: 0.146, f: 0.165, b: 0.172 }, { x: 0.162, y: 0.56, w: 0.137, f: 0.142, b: 0.14 }, { x: 0.166, y: 0.44, w: 0.124, f: 0.13, b: 0.122 }, { x: 0.167, y: 0.3, w: 0.12, f: 0.114, b: 0.128 }, { x: 0.167, y: 0.19, w: 0.108, f: 0.106, b: 0.112 }, { x: 0.167, y: 0.14, w: 0.104, f: 0.102, b: 0.106 }];
  const legW = (s) => (x, y) => { const h = smooth(0.86, 0.68, y), k = smooth(0.52, 0.37, y); return [BI['kn' + s], h * k, BI['th' + s], h * (1 - k), BI.hips, 1 - h]; };
  const both = (fn) => { fn(1, 'L'); fn(-1, 'R'); };
  const side = (g, s) => s > 0 ? g : MK.mirror(g);

  function hands(add, skin, glove) {
    both((s, n) => {
      const h = 'ha' + n, sk = { r: 0.62 };
      add(MK.paint(side(MK.at(MK.ball(0.058, 0.078, 0.078, sg(12)), 0.416, 0.735, 0.012), s), glove || skin, sk), h);
      for (let i = 0; i < 3; i++) { const z = 0.056 - i * 0.044; add(MK.paint(side(MK.tube([[0.424, 0.7, z], [0.422, 0.65, z * 1.05], [0.4, 0.612, z * 1.02]], [0.0285, 0.0285, 0.021], sg(8)), s), glove === INK || !glove ? skin : glove, sk), h); }
      add(MK.paint(side(MK.tube([[0.404, 0.762, 0.06], [0.386, 0.728, 0.098], [0.374, 0.69, 0.108]], [0.03, 0.029, 0.02], sg(8)), s), glove === INK || !glove ? skin : glove, sk), h);
    });
  }
  function shoes(add, o) {
    both((s, n) => {
      const f = 'ft' + n, X = 0.167, put = (g, c, m) => add(MK.paint(side(MK.at(g, X, 0, 0), s), c, m || { r: 0.6 }), f);
      const SOLE = [{ y: 0.034, z: -0.155, w: 0.07, f: 0.03, b: 0.034, n: 3 }, { y: 0.034, z: -0.1, w: 0.1, f: 0.034, b: 0.034, n: 4 }, { y: 0.034, z: 0.05, w: 0.1, f: 0.032, b: 0.034, n: 4 }, { x: 0.006, y: 0.036, z: 0.18, w: 0.116, f: 0.034, b: 0.036, n: 4 }, { x: 0.004, y: 0.046, z: 0.27, w: 0.085, f: 0.03, b: 0.034, n: 3 }];
      put(MK.loft(SOLE, { axis: 'z', seg: sg(14), sub: 3, round: 0.5 }), o.sole || CREAM, { r: 0.7 });
      const UP = [{ y: 0.1, z: -0.14, w: 0.062, f: 0.07, b: 0.05 }, { y: 0.105, z: -0.09, w: 0.09, f: 0.09, b: 0.05 }, { y: 0.1, z: 0.0, w: 0.094, f: 0.092, b: 0.045 }, { y: 0.082, z: 0.09, w: 0.098, f: 0.078, b: 0.035 }, { x: 0.005, y: 0.072, z: 0.18, w: 0.104, f: 0.054, b: 0.03 }, { x: 0.004, y: 0.068, z: 0.25, w: 0.076, f: 0.036, b: 0.02 }];
      put(MK.loft(UP, { axis: 'z', seg: sg(16), sub: 3, round: 0.55 }), o.toe ? (x, y, z) => z > 0.15 ? o.toe : o.upper : o.upper, { r: 0.55 });
      put(MK.at(MK.turn([[0.088, 0], [0.108, 0.015], [0.112, 0.045], [0.1, 0.06], [0.085, 0.05]], sg(16)), 0, 0.135, -0.03), o.collar || TEAM, { r: 0.8 });
      if (!lite) for (let i = 0; i < 3; i++) put(MK.tube([[-0.045, 0.176 - i * 0.017, 0.045 + i * 0.035], [0, 0.187 - i * 0.019, 0.05 + i * 0.035], [0.045, 0.176 - i * 0.017, 0.045 + i * 0.035]], 0.0085, 5), o.lace || '#ffffff', { r: 0.8 });
      if (o.stripe) for (const k of [-1, 1]) put(MK.patch(UP, { axis: 'z', a: k > 0 ? [0.25, 0.95] : [PI - 0.95, PI - 0.25], t: [0.34, 0.56], grid: [4, 5], off: 0.006 }), o.stripe, { r: 0.5 });
      if (o.pull) put(MK.tube([[0, 0.15, -0.14], [0, 0.205, -0.165], [0, 0.22, -0.14]], 0.012, 6), o.pull);
    });
  }
  const ring = (y, w, f, r, x) => { const p = []; for (let i = 0; i <= 16; i++) { const a = i / 16 * TAU; p.push([(x || 0) + Math.cos(a) * w, typeof y === 'function' ? y(a) : y, Math.sin(a) * f]); } return MK.tube(p, r, sg(8), { sub: lite ? 1 : 2 }); };

  const KITS = {
    // Escapade: a hoodie with its hood down, joggers and big white trainers
    escapee(P, add) {
      add(MK.paint(MK.loft(TORSO, { seg: sg(24), sub: 3, cap: ['flat', 'round'] }), (x, y) => y < 0.765 ? TEAM2 : TEAM, { r: 0.85 }), bodyW); hipsOf(add, '#3b4263');
      add(MK.paint(MK.patch(TORSO, { axis: 'y', a: (v) => { const w = lerp(0.88, 0.5, smooth(0.25, 1, v)); return [PI / 2 - w, PI / 2 + w]; }, t: [0.2, 0.46], grid: [10, 7], off: 0.014 }), TEAM2, { r: 0.85 }), bodyW);
      add(MK.paint(MK.patch(TORSO, { axis: 'y', a: [PI / 2 - 0.95, PI / 2 + 0.95], t: [0.6, 0.68], grid: [12, 2], off: 0.006 }), CREAM, { r: 0.8 }), bodyW);
      // the hood, bunched round the neck, with its lining showing and two drawstrings
      add(MK.paint(ring((a) => 1.415 - 0.05 * Math.sin(a), 0.19, 0.185, 0.062), TEAM, { r: 0.85 }), 'chest');
      add(MK.paint(MK.at(MK.ball(0.215, 0.12, 0.115, sg(18)), 0, 1.395, -0.2, 0.35), TEAM, { r: 0.85 }), 'chest');
      add(MK.paint(MK.at(MK.ball(0.15, 0.05, 0.075, sg(14)), 0, 1.475, -0.185, 0.35), TEAM3, { r: 0.9 }), 'chest');
      for (const s of [-1, 1]) { add(MK.paint(MK.tube([[s * 0.075, 1.36, 0.225], [s * 0.082, 1.27, 0.245], [s * 0.078, 1.17, 0.255]], 0.0115, 6), CREAM, { r: 0.8 }), 'chest'); add(MK.paint(MK.at(MK.ball(0.017, 0.026, 0.017, 6), s * 0.078, 1.155, 0.256), CREAM, { r: 0.4 }), 'chest'); }
      both((s, n) => {
        add(MK.paint(side(MK.loft(ARM, { seg: sg(16), sub: 3 }), s), TEAM, { r: 0.85 }), armW(n));
        add(MK.paint(side(MK.loft([{ x: 0.415, y: 0.86, w: 0.094, f: 0.095 }, { x: 0.415, y: 0.83, w: 0.1, f: 0.1 }, { x: 0.416, y: 0.785, w: 0.096, f: 0.096 }, { x: 0.416, y: 0.765, w: 0.075, f: 0.075 }], { seg: sg(14), sub: 2 }), s), TEAM2, { r: 0.9 }), 'el' + n);
        add(MK.paint(side(MK.loft(LEG, { seg: sg(18), sub: 3 }), s), '#3b4263', { r: 0.9 }), legW(n));
        add(MK.paint(side(MK.patch(LEG, { axis: 'y', a: [-0.24, 0.24], t: [0.1, 0.93], grid: [3, 14], off: 0.005 }), s), TEAM, { r: 0.8 }), legW(n));
        add(MK.paint(side(MK.loft([{ x: 0.167, y: 0.22, w: 0.108, f: 0.106 }, { x: 0.167, y: 0.195, w: 0.117, f: 0.116 }, { x: 0.167, y: 0.165, w: 0.114, f: 0.113 }, { x: 0.167, y: 0.15, w: 0.09, f: 0.09 }], { seg: sg(16), sub: 2 }), s), '#2c3150', { r: 0.9 }), 'kn' + n);
      });
      hands(add, P.skin); shoes(add, { upper: '#ffffff', sole: CREAM, stripe: TEAM, collar: TEAM2, toe: '#eceef6' });
    },
    // Spire: a climber in a harness, a coil of rope over one shoulder, a chalk bag and fingerless gloves
    climber(P, add) {
      const pants = '#5b4a3f', web = '#2b2a3f', metal = '#c9d2df', rope = (x, y, z) => Math.sin((x * 0.7 + y + z * 0.4) * 70) > 0.15 ? '#fff1cf' : '#ff9a3d';
      add(MK.paint(MK.loft(TORSO, { seg: sg(24), sub: 3, cap: ['flat', 'round'] }), TEAM, { r: 0.85 }), bodyW); hipsOf(add, pants, 0.92);
      add(MK.paint(MK.patch(TORSO, { axis: 'y', a: [PI / 2 - 1.5, PI / 2 + 1.5], t: [0.7, 0.99], grid: [16, 5], off: 0.004 }), TEAM2, { r: 0.85 }), bodyW);
      add(MK.paint(ring(1.41, 0.14, 0.135, 0.028), CREAM, { r: 0.85 }), 'chest');
      // harness: waist belt with a buckle and gear loops
      add(MK.paint(MK.loft([{ y: 0.7, w: 0.298, f: 0.226, b: 0.222, n: 2.5 }, { y: 0.72, w: 0.314, f: 0.242, b: 0.238, n: 2.5 }, { y: 0.775, w: 0.312, f: 0.246, b: 0.236, n: 2.5 }, { y: 0.797, w: 0.294, f: 0.232, b: 0.218, n: 2.5 }], { seg: sg(24), sub: 2, cap: 'none' }), (x, y) => Math.abs(y - 0.748) < 0.014 ? '#ffb02e' : web, { r: 0.8 }), 'hips');
      add(MK.paint(MK.at(MK.box(0.085, 0.062, 0.024, 0.012), 0, 0.75, 0.248), metal, { r: 0.3, m: 0.6 }), 'hips');
      add(MK.paint(MK.tube([[0, 0.75, 0.25], [0.012, 0.7, 0.272], [0, 0.64, 0.245], [-0.012, 0.68, 0.225]], 0.014, 6), '#ff5a4e', { r: 0.7 }), 'hips');
      for (const s of [-1, 1]) { // a snap hook on each side
        const c = [s * 0.325, 0.665, 0.03], q = []; for (let i = 0; i <= 12; i++) { const a = i / 12 * TAU; q.push([c[0] + s * 0.012, c[1] + Math.cos(a) * 0.055, c[2] + Math.sin(a) * 0.033 * (1 + 0.3 * Math.cos(a))]); }
        add(MK.paint(MK.tube(q, 0.0095, 6), s > 0 ? '#38bdf8' : '#a3e635', { r: 0.25, m: 0.5 }), 'hips');
        add(MK.paint(MK.tube([[s * 0.3, 0.74, 0.12], [s * 0.33, 0.69, 0.03], [s * 0.3, 0.74, -0.08]], 0.01, 5), web, { r: 0.8 }), 'hips');
      }
      add(MK.paint(MK.at(MK.turn([[0, -0.1], [0.06, -0.1], [0.074, -0.06], [0.078, 0.05], [0.086, 0.062], [0.082, 0.082], [0.062, 0.078], [0.055, 0.05], [0, 0.045]], sg(14)), 0, 0.66, -0.285, -0.12), (x, y, z) => y > 0.735 ? CREAM : y > 0.695 ? '#fdfdfd' : TEAM2, { r: 0.9 }), 'hips');
      // the rope: three turns from the left shoulder to the right hip, following the body
      for (let k = 0; k < (lite ? 2 : 3); k++) {
        const pts = [], o = (k - 1) * 0.036;
        for (let i = 0; i <= 26; i++) { const a = i / 26 * TAU, u = Math.cos(a); pts.push([(u * 0.235 + o * 0.55) * (u > 0 ? 0.92 : 1.1), 1.055 + u * 0.335 + o * 0.9, (Math.sin(a) >= 0 ? 1 : -1) * (0.262 + k * 0.004) * Math.pow(Math.abs(Math.sin(a)), 0.55)]); }
        add(MK.paint(MK.tube(pts, 0.0225, sg(7), { sub: lite ? 1 : 2 }), rope, { r: 0.85 }), bodyW);
      }
      both((s, n) => {
        const cut = ARM.slice(0, 3).concat([{ x: 0.396, y: 1.095, w: 0.12, f: 0.12 }]);
        add(MK.paint(side(MK.loft(ARM.map((r) => ({ x: r.x, y: r.y, w: r.w * 0.8, f: r.f * 0.8 })), { seg: sg(14), sub: 3 }), s), P.skin, { r: 0.62 }), armW(n));
        add(MK.paint(side(MK.loft(cut, { seg: sg(16), sub: 3 }), s), (x, y) => y < 1.125 ? CREAM : TEAM, { r: 0.85 }), armW(n));
        add(MK.paint(side(MK.loft([{ x: 0.415, y: 0.83, w: 0.066, f: 0.066 }, { x: 0.415, y: 0.815, w: 0.082, f: 0.082 }, { x: 0.416, y: 0.775, w: 0.08, f: 0.08 }, { x: 0.416, y: 0.76, w: 0.062, f: 0.066 }], { seg: sg(12), sub: 2 }), s), TEAM2, { r: 0.8 }), 'ha' + n);
        add(MK.paint(side(MK.loft(LEG, { seg: sg(18), sub: 3 }), s), pants, { r: 0.92 }), legW(n));
        add(MK.paint(side(MK.patch(LEG, { axis: 'y', a: [PI / 2 - 0.8, PI / 2 + 0.8], t: [0.4, 0.62], grid: [8, 6], off: 0.009 }), s), '#46382f', { r: 0.9 }), legW(n));
        add(MK.paint(side(MK.loft([{ x: 0.16, y: 0.565, w: 0.142, f: 0.15, b: 0.148 }, { x: 0.159, y: 0.58, w: 0.154, f: 0.162, b: 0.16 }, { x: 0.156, y: 0.62, w: 0.157, f: 0.168, b: 0.166 }, { x: 0.155, y: 0.635, w: 0.144, f: 0.156, b: 0.152 }], { seg: sg(18), sub: 2, cap: 'none' }), s), (x, y) => Math.abs(y - 0.6) < 0.01 ? '#ffb02e' : web, { r: 0.8 }), 'th' + n);
        add(MK.paint(side(MK.loft([{ x: 0.167, y: 0.235, w: 0.112, f: 0.11 }, { x: 0.167, y: 0.215, w: 0.126, f: 0.126 }, { x: 0.167, y: 0.175, w: 0.124, f: 0.124 }, { x: 0.167, y: 0.16, w: 0.1, f: 0.1 }], { seg: sg(16), sub: 2 }), s), '#6e5b4e', { r: 0.92 }), 'kn' + n);
      });
      hands(add, P.skin, INK); shoes(add, { upper: '#ffb02e', sole: '#3a3550', stripe: '#ffffff', collar: INK, toe: '#3a3550', lace: CREAM, pull: TEAM });
    },
    // Turbo Trail: a courier in a finned helmet and speed goggles, a pack with a glowing core, and a scarf
    courier(P, add) {
      add(MK.paint(MK.loft(TORSO, { seg: sg(24), sub: 3, cap: ['flat', 'round'] }), (x, y) => y < 0.76 ? INK : TEAM, { r: 0.6 }), bodyW); hipsOf(add, INK, 0.55);
      add(MK.paint(MK.patch(TORSO, { axis: 'y', a: [PI / 2 - 1.1, PI / 2 + 1.1], t: [0.55, 0.66], grid: [14, 2], off: 0.006 }), CREAM, { r: 0.6 }), bodyW);
      add(MK.paint(MK.patch(TORSO, { axis: 'y', a: [PI / 2 - 1.1, PI / 2 + 1.1], t: [0.49, 0.53], grid: [14, 1], off: 0.006 }), GLOW, { r: 0.6, e: 0.5 }), bodyW);
      // pack
      const B = (g, c, m) => add(MK.paint(g, c, m || { r: 0.45 }), 'chest');
      B(MK.at(MK.loft([{ y: 0.93, w: 0.19, f: 0.07, b: 0.1, n: 3.4 }, { y: 0.98, w: 0.215, f: 0.08, b: 0.125, n: 3.4 }, { y: 1.26, w: 0.215, f: 0.08, b: 0.13, n: 3.4 }, { y: 1.35, w: 0.16, f: 0.07, b: 0.095, n: 3 }], { seg: sg(20), sub: 3 }), 0, 0, -0.25), '#ffffff');
      B(MK.at(MK.turn([[0.098, -0.03], [0.096, 0.004], [0.08, 0.022], [0.05, 0.028], [0, 0.028]], sg(18)), 0, 1.14, -0.37, -PI / 2), INK, { r: 0.4 });
      B(MK.at(MK.ball(0.058, 0.058, 0.024, sg(14)), 0, 1.14, -0.4), GLOW, { r: 0.3, e: 1 });
      for (const s of [-1, 1]) { B(MK.at(MK.loft([{ y: 0.95, w: 0.032, f: 0.032 }, { y: 1.0, w: 0.045, f: 0.045 }, { y: 1.24, w: 0.045, f: 0.045 }, { y: 1.31, w: 0.022, f: 0.022 }], { seg: sg(10), sub: 2 }), s * 0.235, 0, -0.27), TEAM2); B(MK.at(MK.turn([[0.018, 0.02], [0.034, 0], [0.028, -0.03], [0, -0.022]], 10), s * 0.235, 0.94, -0.27), GLOW, { r: 0.3, e: 0.9 });
        add(MK.paint(MK.patch(TORSO, { axis: 'y', a: [PI / 2 + s * 0.98 - 0.16, PI / 2 + s * 0.98 + 0.16], t: [0.42, 0.95], grid: [3, 8], off: 0.012 }), INK, { r: 0.7 }), 'chest'); }
      // scarf: a wrap round the neck and a tail on three joints that streams out behind
      add(MK.paint(ring((a) => 1.41 - 0.02 * Math.sin(a), 0.165, 0.165, 0.05), SCARF, { r: 0.85 }), 'chest');
      add(MK.paint(MK.loft([{ y: 1.4, z: -0.16, w: 0.075, f: 0.03 }, { y: 1.4, z: -0.3, w: 0.11, f: 0.022 }, { y: 1.4, z: -0.55, w: 0.125, f: 0.018 }, { y: 1.4, z: -0.82, w: 0.135, f: 0.016 }, { y: 1.4, z: -1.06, w: 0.13, f: 0.012 }], { axis: 'z', seg: sg(10), sub: 4 }), (x, y, z) => z < -0.9 && z > -0.97 ? CREAM : SCARF, { r: 0.85 }), (x, y, z) => { const a = smooth(-0.42, -0.62, z), b = smooth(-0.72, -0.92, z); return [BI.sc1, (1 - a), BI.sc2, a * (1 - b), BI.sc3, a * b]; });
      both((s, n) => {
        add(MK.paint(side(MK.loft(ARM, { seg: sg(16), sub: 3 }), s), (x, y) => y > 1.19 ? TEAM : y > 1.165 ? CREAM : INK, { r: 0.6 }), armW(n));
        add(MK.paint(side(MK.loft([{ x: 0.402, y: 1.075, w: 0.102, f: 0.11 }, { x: 0.404, y: 1.05, w: 0.115, f: 0.125 }, { x: 0.406, y: 0.99, w: 0.115, f: 0.125 }, { x: 0.408, y: 0.965, w: 0.1, f: 0.108 }], { seg: sg(14), sub: 2, cap: 'none' }), s), TEAM2, { r: 0.45 }), 'el' + n);
        add(MK.paint(side(MK.loft([{ x: 0.415, y: 0.86, w: 0.09, f: 0.09 }, { x: 0.415, y: 0.84, w: 0.104, f: 0.104 }, { x: 0.416, y: 0.78, w: 0.1, f: 0.1 }, { x: 0.416, y: 0.76, w: 0.072, f: 0.076 }], { seg: sg(14), sub: 2 }), s), '#ffffff', { r: 0.5 }), 'el' + n);
        add(MK.paint(side(MK.loft(LEG, { seg: sg(18), sub: 3 }), s), INK, { r: 0.55 }), legW(n));
        add(MK.paint(side(MK.patch(LEG, { axis: 'y', a: [-0.3, 0.3], t: [0.08, 0.95], grid: [3, 14], off: 0.006 }), s), TEAM, { r: 0.5 }), legW(n));
        add(MK.paint(side(MK.at(MK.ball(0.088, 0.1, 0.05, sg(14)), 0.167, 0.445, 0.1, 0.05), s), '#ffffff', { r: 0.4 }), 'kn' + n); add(MK.paint(side(MK.at(MK.ball(0.05, 0.022, 0.03, 8), 0.167, 0.45, 0.132), s), TEAM, { r: 0.4 }), 'kn' + n);
      });
      hands(add, P.skin, '#ffffff'); shoes(add, { upper: '#ffffff', sole: GLOW, stripe: TEAM, collar: INK, toe: TEAM, pull: TEAM });
      // helmet with a fin, goggles on a strap
      const brim = (a) => lerp(0.44, -0.36, smooth(0.62, 1.3, Math.abs(a)));
      add(MK.paint(shell(brim, lite ? 7 : 11, (d, v) => headAt(d, lerp(1.0, 1.1, smooth(0, 0.1, v)))), (x, y, z) => Math.abs(x) < 0.05 && z > -0.3 ? CREAM : TEAM, { r: 0.28 }), 'head');
      { const q = []; for (let i = 0; i <= 40; i++) { const a = i / 40 * TAU - PI; q.push(headAt(dirOf(a, Math.asin(brim(a))), 1.06)); } add(MK.paint(MK.tube(q, 0.018, 6, { sub: 1 }), CREAM, { r: 0.4 }), 'head'); }
      { const out = [[0.13, 2.0], [0.1, 2.055], [0.03, 2.1], [-0.08, 2.15], [-0.2, 2.185], [-0.33, 2.19], [-0.3, 2.1], [-0.305, 1.99], [-0.33, 1.87], [-0.27, 1.8], [-0.1, 1.95]]; add(MK.paint(MK.slab(out, 0.055, 0.022, { steps: 2 }), CREAM, { r: 0.35 }), 'head', (g) => MK.at(g, 0, 0, 0, 0, -PI / 2, 0)); }
      for (const s of [-1, 1]) add(MK.paint(MK.at(MK.ball(0.035, 0.085, 0.085, sg(12)), s * 0.328, 1.735, -0.02), INK, { r: 0.4 }), 'head');
      const GOG = 1.75; add(MK.paint(MK.blob(sg(28), 6, (d) => { const p = headAt([d[0], d[1] * 0.02, d[2]], 1.14); p[1] = GOG + d[1] * 0.045; const k = 1 - 0.06 * d[1] * d[1]; return [p[0] * k, p[1], p[2] * k]; }), INK, { r: 0.7 }), 'head');
      for (const s of [-1, 1]) { const a = s * 0.4, p = headAt(dirOf(a, 0.05), 1.03), on = (g, dz) => MK.at(g, p[0] + Math.sin(a) * dz, GOG, p[2] + Math.cos(a) * dz, 0, a);
        add(MK.paint(on(MK.at(MK.turn([[0.07, 0], [0.1, 0], [0.104, 0.03], [0.092, 0.052], [0.078, 0.05]], sg(20)), 0, 0, 0, PI / 2), 0), '#ffffff', { r: 0.35 }), 'head');
        add(MK.paint(on(MK.ball(0.082, 0.082, 0.035, sg(16)), 0.024), (x, y) => MK.mix('#1aa7f0', '#c9f6ff', smooth(1.69, 1.83, y)), { r: 0.08, e: 0.35 }), 'head'); }
    }
  };
  const GLOW = '#00ff01', SCARF = '#00fe02'; // swapped for real colours per player, see team()

  // ---- colours that change with the player: the vertex keeps how light it is, tm says which colour goes there ----
  function team(G) {
    const C = G.attributes.color.array, n = C.length / 3, m = new Float32Array(n);
    for (let i = 0; i < n; i++) { const r = C[i * 3], g = C[i * 3 + 1], b = C[i * 3 + 2]; let v = 0, t = 0; if (g < 0.004 && r > 0.02 && Math.abs(r - b) < 0.004) { t = 1; v = r; } else if (r < 0.004 && g > 0.05 && b < 0.02) { t = b / g > 0.006 ? 3 : 2; v = g; } if (t) { m[i] = t; C[i * 3] = C[i * 3 + 1] = C[i * 3 + 2] = v; } }
    G.setAttribute('tm', new THREE.BufferAttribute(m, 1)); return G;
  }

  const geos = new Map();
  function geoFor(i, far, flat) {
    const key = i + (far || low ? 'f' : '') + (flat ? 'h' : ''); let G = geos.get(key); if (G) return G;
    lite = !!(far || low); const P = PEOPLE[i], L = [], add = (g, bone, last) => { if (last) last(g); L.push(MK.bind(g, typeof bone === 'string' ? BI[bone] : bone)); };
    add(MK.paint(MK.loft([{ y: 1.36, w: 0.1, f: 0.1 }, { y: 1.42, w: 0.095, f: 0.095 }, { y: 1.52, w: 0.1, f: 0.1 }], { seg: sg(12), sub: 2 }), MK.mix(P.skin, '#5a2418', 0.22), { r: 0.65 }), 'head');
    faceOf(P, add, kit === 'courier'); if (kit !== 'courier') hairOf(P.style, P.hair, add, flat);
    KITS[kit](P, add);
    // soft shade where parts meet: under the chin and arms, between the legs, under the hem
    const balls = [[0, 1.6, 0, 0.17], [0.3, 1.13, 0, 0.09], [-0.3, 1.13, 0, 0.09], [0.4, 1.0, 0, 0.08], [-0.4, 1.0, 0, 0.08], [0.16, 0.45, 0, 0.085], [-0.16, 0.45, 0, 0.085]];
    for (const g of L) MK.shade(g, balls, 0.6, 0);
    G = team(MK.join(L)); G.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1.05, 0), 1.7); geos.set(key, G); return G;
  }

  // ---- clothes cut for the older box figure (../outfits.js), tailored to this one ----
  // Those outfits are boxes on a figure with a .92 x .74 x .46 body, a .54 x .48 x .5 head and square arms and legs, all
  // facing -z. fit() takes a point of one of them to where it sits on this figure: what lay on a side of the box lies on
  // the body here, and what stood off it still stands off as far.
  const HAND = [{ x: 0.416, y: 0.79, w: 0.068, f: 0.072 }, { x: 0.418, y: 0.73, w: 0.07, f: 0.084 }, { x: 0.412, y: 0.66, w: 0.056, f: 0.07 }, { x: 0.404, y: 0.615, w: 0.034, f: 0.046 }];
  const table = (R) => { const Q = R.slice().sort((a, b) => a.y - b.y); return (y, k) => { let i = 0; while (i < Q.length - 2 && y > Q[i + 1].y) i++; const a = Q[i], b = Q[i + 1], t = clamp((y - a.y) / (b.y - a.y), 0, 1), v = (q) => k === 'b' && q.b == null ? q.f : q[k] || 0; return lerp(v(a), v(b), smooth(0, 1, t) * 0.5 + t * 0.5); }; };
  const tT = table(TORSO), tA = table(ARM.concat([{ x: 0.3, y: 1.4, w: 0.05, f: 0.055 }], HAND)), tL = table(LEG.concat([{ x: 0.167, y: 0, w: 0.112, f: 0.2, b: 0.15 }, { x: 0.167, y: 0.05, w: 0.114, f: 0.26, b: 0.155 }, { x: 0.167, y: 0.1, w: 0.108, f: 0.2, b: 0.145 }]));
  function round(x, z, a, b, W, F, B) { // a point at (x, z) by a box of half size a, b -> the same place by a rounded body W wide, F deep in front and B behind
    const p = x / a, q = z / b, m = Math.max(Math.abs(p), Math.abs(q)); if (m < 1e-6) return [0, 0]; const u = p / m, v = q / m, k = Math.pow(Math.pow(Math.abs(u), 2.5) + Math.pow(Math.abs(v), 2.5), -0.4), i = Math.min(m, 1), o = Math.max(0, m - 1), D = v > 0 ? F : B;
    return [u * k * (W * i + o * a * 0.92), v * k * (D * i + o * b * 0.92)];
  }
  function fit(part, x, y, z, head) { // x, y, z in the box figure's own space, standing (arms and legs too), turned to face +z
    if (head) { const d = [x / 0.27, (y - 1.79) / 0.24, z / 0.25], m = Math.max(Math.abs(d[0]), Math.abs(d[1]), Math.abs(d[2])); if (m < 1e-6) return HC.slice(); const q = headAt([d[0] / m, d[1] / m, d[2] / m], 1.012), o = Math.max(0, m - 1) * 0.25, l = Math.hypot(q[0] - HC[0], q[1] - HC[1], q[2] - HC[2]), k = Math.min(m, 1) * (1 + o / l); return [HC[0] + (q[0] - HC[0]) * k, HC[1] + (q[1] - HC[1]) * k, HC[2] + (q[2] - HC[2]) * k]; }
    if (part === 'body') { const Y = lerp(0.7, 1.42, (y - 0.8) / 0.74), c = clamp(Y, 0.7, 1.42), r = round(x, z, 0.46, 0.23, tT(c, 'w') * 1.01, tT(c, 'f') * 1.01, tT(c, 'b') * 1.01); return [r[0], Y, r[1]]; }
    const s = part.endsWith('L') ? 1 : -1;
    if (part.startsWith('arm')) { const Y = lerp(0.615, 1.4, (y - 0.86) / 0.72), c = clamp(Y, 0.615, 1.4), f = tA(c, 'f'), r = round(x - s * 0.64, z, 0.17, 0.2, tA(c, 'w'), f, f); return [s * tA(c, 'x') + r[0], Y, r[1]]; }
    const Y = y * 0.99, c = clamp(Y, 0, 0.8), r = round(x - s * 0.22, z, 0.21, 0.22, tL(c, 'w'), tL(c, 'f'), tL(c, 'b')); return [s * tL(c, 'x') + r[0], Y * (Y < 0.17 && r[1] > 0.1 ? lerp(1, 0.72, smooth(0.1, 0.26, r[1])) : 1), r[1]];
  }
  // what shows of the person round an outfit: a neck, and when it leaves the face bare, ears and a nose, and hair if nothing is on it
  const bitCache = new Map();
  function bits(color, face, hair, flat) {
    const key = personOf(color) + (face ? 'f' : '') + (hair ? 'h' : '') + (flat ? 'f' : ''); let G = bitCache.get(key); if (G) return G; const P = PEOPLE[personOf(color)], L = [], add = (g, bone) => L.push(MK.bind(g, BI[bone]));
    lite = low; add(MK.paint(MK.loft([{ y: 1.34, w: 0.1, f: 0.1 }, { y: 1.42, w: 0.095, f: 0.095 }, { y: 1.52, w: 0.1, f: 0.1 }], { seg: sg(12), sub: 2 }), MK.mix(P.skin, '#5a2418', 0.22)), 'head');
    if (face) { for (const s of [-1, 1]) { const e = headAt(dirOf(s * 1.57, -0.06), 1.01); add(MK.paint(MK.at(MK.ball(0.035, 0.058, 0.045, 8), e[0] + s * 0.012, e[1], e[2] - 0.01, 0, s * 0.35), P.skin), 'head'); } const n = headAt(dirOf(0, -0.2), 1.01); add(MK.paint(MK.at(MK.ball(0.028, 0.022, 0.026, 8), n[0], n[1], n[2] + 0.004), MK.mix(P.skin, '#e0503f', 0.16)), 'head'); }
    if (hair) hairOf(P.style, P.hair, add, flat);
    G = team(MK.join(L)); bitCache.set(key, G); return G;
  }
  const fitBones = (part, p, head) => { const n = part.slice(-1); if (head) return [BI.head, 1]; if (part === 'body') return bodyW(p[0], p[1]); if (part.startsWith('arm')) { if (p[1] < 0.8) return [BI['ha' + n], smooth(0.82, 0.76, p[1]), BI['el' + n], 1 - smooth(0.82, 0.76, p[1])]; return armW(n)(p[0], p[1]); } if (p[1] < 0.18) return [BI['ft' + n], smooth(0.18, 0.12, p[1]), BI['kn' + n], 1 - smooth(0.18, 0.12, p[1])]; return legW(n)(p[0], p[1]); };

  // ---- the material: soft gloss from surf, a sky-tinted edge light, the player's colours ----
  function material(ghost) {
    const u = { uTeam: { value: new THREE.Color() }, uGlow: { value: new THREE.Color() }, uScarf: { value: new THREE.Color() }, uRim: { value: new THREE.Color(D.rim || '#cfe6ff') } };
    const m = new THREE.MeshPhongMaterial(Object.assign({ vertexColors: true, skinning: true, shininess: 40, specular: 0xffffff }, ghost ? { transparent: true, opacity: ghost } : {})), lift = +(D.glow || 0);
    m.userData.u = u;
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, u);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 surf; attribute float tm; varying vec3 vSurf; varying float vTm;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSurf = surf; vTm = tm;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vSurf; varying float vTm; uniform vec3 uTeam, uGlow, uScarf, uRim;')
        .replace('#include <color_fragment>', 'diffuseColor.rgb *= vColor * (vTm < 0.5 ? vec3(1.0) : vTm < 1.5 ? uTeam : vTm < 2.5 ? uGlow : uScarf);')
        .replace('#include <specularmap_fragment>', 'float glossy = 1.0 - vSurf.x; float specularStrength = glossy * glossy * 0.55;')
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
          float edge = pow(1.0 - clamp(dot(normalize(vNormal), normalize(vViewPosition)), 0.0, 1.0), 3.0);
          totalEmissiveRadiance += diffuseColor.rgb * (vSurf.z + ${lift.toFixed(3)}) + uRim * edge * (0.06 + 0.2 * clamp(vNormal.y * 0.5 + 0.5, 0.0, 1.0));`);
    };
    m.customProgramCacheKey = () => 'runner' + lift;
    return m;
  }

  function make(color, o) {
    o = o || {};
    const g = new THREE.Group(), B = {}, root = new THREE.Group(); g.rotation.y = PI; g.add(root);
    const bones = NAMES.map((n) => { const q = new THREE.Bone(); q.name = n; B[n] = q; const a = AT[n], p = UP[n] ? AT[UP[n]] : [0, 0, 0]; q.position.set(a[0] - p[0], a[1] - p[1], a[2] - p[2]); (UP[n] ? B[UP[n]] : root).add(q); return q; });
    const mat = material(o.ghost), mesh = new THREE.SkinnedMesh(geoFor(personOf(color)), mat); mesh.castShadow = !o.ghost; mesh.receiveShadow = !!o.receive;
    // bound as if the figure stood at the origin facing +z
    const keep = g.rotation.y; g.rotation.y = 0; g.add(mesh); g.updateMatrixWorld(true); mesh.bind(new THREE.Skeleton(bones), new THREE.Matrix4()); g.rotation.y = keep;
    const P = {}; let who = personOf(color), far = false, flat = false, t = Math.random() * 9, blink = 1 + Math.random() * 3, look = 0, lookAt = 0, last = 0, land = 0;
    const f = {
      g, B, mesh, mat, tris: mesh.geometry.index.count / 3,
      setColor(c) {
        const u = mat.userData.u, pink = /^#ff3d7f$/i.test(c); u.uTeam.value.set(c); u.uGlow.value.set(pink ? '#c6ff3d' : '#fff36b'); u.uScarf.value.set(pink ? '#c6ff3d' : '#ff3d7f'); who = personOf(c); mesh.geometry = geoFor(who, far, flat);
      },
      setOpacity(v) { mat.opacity = v; },
      // how far the camera is: a lighter version of the same figure beyond 15 (back again under 13)
      away(d) { const q = d > (far ? 13 : 15); if (q !== far) { far = q; mesh.geometry = geoFor(who, far, flat); } },
      hat(on) { if (on !== flat) { flat = on; mesh.geometry = geoFor(who, far, flat); } }, // presses the hair down; the page hangs the hat itself on B.head
      // an outfit made for this figure with fit(): drawn in place of the figure's own clothes and face
      wear(G, M, layer) { f.bare(); const w = f.worn = new THREE.SkinnedMesh(G, M); w.castShadow = mesh.castShadow; w.receiveShadow = mesh.receiveShadow; w.bind(mesh.skeleton, new THREE.Matrix4()); if (layer != null) w.layers.set(layer); g.add(w); mesh.visible = false; },
      bare() { if (f.worn) { g.remove(f.worn); f.worn = null; } mesh.visible = true; },
      dispose() { mat.dispose(); if (mesh.skeleton.dispose) mesh.skeleton.dispose(); },
      // every joint's turn for this moment, then ease towards it (forward is +z here, so a leg swings forward on -x)
      animate(a, spd, ph, dt, k) {
        t += dt; k = clamp(k == null ? 1 : k, 0, 1.25); const s = Math.sin(ph), c = Math.cos(ph), q = {};
        let bob = 0, lean = 0, twist = 0, roll = 0, headX = 0, headY = 0, rate = 18;
        if (a === 1 || a === 6) {
          const push = a === 6, w = push ? 0.8 : k, leg = (sn, cs) => ({ th: -(0.95 * sn + 0.12) * w, kn: (0.28 + 1.05 * Math.max(0, cs) + 0.25 * Math.max(0, -sn)) * w, ft: (-0.25 * sn - 0.12 * Math.max(0, cs)) * w });
          const L = leg(s, c), R = leg(-s, -c); q.thL = L.th; q.knL = L.kn; q.ftL = L.ft; q.thR = R.th; q.knR = R.kn; q.ftR = R.ft;
          bob = Math.abs(c) * 0.075 * w - 0.045 * w; lean = push ? 0.42 : 0.16 * k; twist = -0.2 * s * w; roll = 0.05 * c * w; headX = -lean * 0.8; headY = -twist * 0.9;
          if (push) { q.shL = q.shR = -1.75; q.elL = q.elR = -0.35; q.haL = q.haR = -0.9; q.szL = 0.05; q.szR = -0.05; }
          else { q.shL = 0.95 * s * k + 0.08; q.shR = -0.95 * s * k + 0.08; q.elL = -(0.5 + 0.95 * k - 0.35 * s * k); q.elR = -(0.5 + 0.95 * k + 0.35 * s * k); q.szL = 0.16; q.szR = -0.16; }
        } else if (a === 2) { q.thL = -1.05; q.knL = 1.25; q.ftL = 0.35; q.thR = 0.2; q.knR = 0.45; q.ftR = 0.55; q.shL = -2.75; q.shR = -2.35; q.elL = -0.35; q.elR = -0.55; q.szL = 0.32; q.szR = -0.32; lean = 0.05; headX = -0.22; rate = 22; }
        else if (a === 3) { q.thL = -0.55 - 0.1 * s; q.knL = 0.75; q.ftL = 0.3; q.thR = 0.12 + 0.1 * s; q.knR = 0.6; q.ftR = 0.45; q.shL = -1.0 + 0.16 * Math.sin(t * 13); q.shR = -1.0 - 0.16 * Math.sin(t * 13); q.elL = q.elR = -0.5; q.szL = 1.3 + 0.14 * Math.sin(t * 13); q.szR = -1.3 + 0.14 * Math.sin(t * 13); lean = 0.12; headX = 0.2; rate = 14; }
        else if (a === 4) { const w = 0.5 + 0.5 * s, v = 1 - w; q.shL = -2.35 - 0.55 * w; q.shR = -2.35 - 0.55 * v; q.elL = -0.25 - 0.85 * v; q.elR = -0.25 - 0.85 * w; q.szL = 0.12; q.szR = -0.12; q.thL = -0.55 - 0.75 * v; q.knL = 0.6 + 0.9 * v; q.thR = -0.55 - 0.75 * w; q.knR = 0.6 + 0.9 * w; q.ftL = q.ftR = 0.1; q.tzL = 0.22; q.tzR = -0.22; roll = 0.07 * s; headX = -0.45; }
        else { // idle: breathing, weight moving from foot to foot, a look round now and then
          const b = Math.sin(t * 1.9), w = Math.sin(t * 0.55); q.shL = 0.05 + 0.03 * b; q.shR = 0.05 - 0.02 * b; q.szL = 0.13 + 0.02 * b; q.szR = -0.13 - 0.02 * b; q.elL = q.elR = -0.28; q.thL = -0.04; q.thR = -0.04; q.knL = 0.08; q.knR = 0.08; q.tzL = 0.05; q.tzR = -0.05; roll = 0.025 * w; bob = -0.006 + 0.004 * b; lean = 0.012 * b; if (t > lookAt) { look = Math.random() < 0.45 ? (Math.random() - 0.5) * 1.1 : 0; lookAt = t + 1.4 + Math.random() * 2.6; } headY = look; rate = 7; }
        if (last > 1 && last < 4 && (a === 0 || a === 1)) land = 1; last = a; land *= Math.exp(-dt * 9); // knees give for a moment on landing
        const f1 = 1 - Math.exp(-dt * rate), go = (n, v) => { P[n] = P[n] == null ? v || 0 : P[n] + ((v || 0) - P[n]) * f1; return P[n]; };
        for (const n of ['L', 'R']) {
          B['th' + n].rotation.set(go('th' + n, q['th' + n]) - land * 0.55, 0, go('tz' + n, q['tz' + n])); B['kn' + n].rotation.x = go('kn' + n, q['kn' + n]) + land * 1.0; B['ft' + n].rotation.x = go('ft' + n, q['ft' + n]) - land * 0.45;
          B['sh' + n].rotation.set(go('sh' + n, q['sh' + n]), 0, go('sz' + n, q['sz' + n])); B['el' + n].rotation.x = go('el' + n, q['el' + n]); B['ha' + n].rotation.x = go('ha' + n, q['ha' + n]);
        }
        const tw = go('tw', twist), rl = go('rl', roll), ln = go('ln', lean);
        B.hips.position.y = AT.hips[1] + go('bob', bob) - land * 0.085; B.hips.rotation.set(ln * 0.35, -tw * 0.6, rl); B.chest.rotation.set(ln * 0.65 + land * 0.12, tw * 1.6, -rl * 1.3);
        B.thL.rotation.x -= ln * 0.35; B.thR.rotation.x -= ln * 0.35; // the lean is in the body, not the legs
        B.head.rotation.set(go('hx', headX), go('hy', headY - tw * 0.6), rl * 0.4);
        blink -= dt; if (blink < 0) blink = 1.6 + Math.random() * 3.4; B.eyes.scale.y = blink < 0.13 ? 0.12 + 0.88 * Math.abs(blink - 0.065) / 0.065 : 1;
        if (B.sc1) { const v = clamp(spd / 14, 0, 1), up = a === 3 ? -0.9 : a === 2 ? 0.5 : 0, d = go('sc', lerp(1.42, 0.12, v) + up * 0.6), w = 0.1 + 0.2 * v; B.sc1.rotation.set(-d + w * 0.5 * Math.sin(t * 9), 0.25 * w * Math.sin(t * 5), 0); B.sc2.rotation.set(-0.06 + w * Math.sin(t * 9 - 1.1), 0.4 * w * Math.sin(t * 5 - 0.9), 0); B.sc3.rotation.set(w * 1.3 * Math.sin(t * 9 - 2.2), 0.5 * w * Math.sin(t * 5 - 1.8), 0); }
      }
    };
    f.setColor(color); f.animate(0, 0, 0, 0.001, 0); return f;
  }
  return { make, personOf, PEOPLE, AT, fit, fitBones, bits };
};
