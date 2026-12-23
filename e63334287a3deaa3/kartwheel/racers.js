/*
 * Kartwheel's karts, drivers and thrown items, made in code with ../modelkit.js and ../carkit.js (load both first).
 *
 *   const RC = KartRacers(THREE)
 *   RC.kart(ch, no, far)  the pieces of one racer's kart, all with their colours in the vertices, so one material draws them (far: a plainer set):
 *                       body    the kart with its driver up to the neck      head   the head, origin in its middle
 *                       front   [left, right] wheels, turning round z        rear   both back wheels on their axle, the same
 *                     nose to +x, wheels standing on y = 0. ch is a row of CHARS in index.html, no the number on the kart.
 *   RC.HEAD           where the head sits      RC.AXLE   where the wheels sit: { fx, fy, fz, rx, ry }
 *   RC.item(kind)     'bumper', 'hornet', 'wing' (one hornet wing), 'comet', 'slick'
 *
 * The size of a kart on the road is index.html's KR, not anything here. A kart's shape goes with its driver's weight: light
 * ones have a stubby nose and a whip flag, middle ones a spoiler, heavy ones a roll hoop, a scoop and a bull bar.
 * Everything is built facing +z and turned round at the end.
 */
window.KartRacers = function (THREE) {
  'use strict';
  const MK = window.MK, { clamp, lerp, smooth, bump } = MK, PI = Math.PI, TAU = PI * 2;
  const INK = '#1b1c24', TYRE = '#24252d', STEEL = '#c3cad4', DARK = '#3a3d4a', PAPER = '#fbfaf4';
  const HEAD = [-0.24, 1.66, 0], AXLE = { fx: 1.05, fy: 0.34, fz: 0.82, rx: -0.95, ry: 0.42 };
  const both = (f) => { f(1); f(-1); }, tone = (c, k) => MK.mix(c, k < 0 ? '#1a1030' : '#ffffff', Math.abs(k));
  // modelkit's shapes at two levels of detail: Q is 1 close up, and less for a kart further off
  let Q = 1; const cut = (n, least) => Q === 1 ? n : Math.max(least, Math.round(n * Q)), opt = (o) => Object.assign({}, o, { seg: cut((o && o.seg) || 12, 6), sub: cut((o && o.sub) || 2, 1) });
  const loft = (r, o) => MK.loft(r, opt(o)), blob = (nu, nv, f) => MK.blob(cut(nu, 6), cut(nv, 4), f), ball = (x, y, z, n) => { n = cut(n || 10, 5); return MK.blob(n, Math.max(3, Math.round(n * 0.7)), (d) => [d[0] * x, d[1] * y, d[2] * z]); };
  const tube = (p, r, n, o) => MK.tube(p, r, cut(n || 6, 4), Object.assign({}, o, { sub: cut((o && o.sub) || 3, 2) })), turn = (p, n, o) => MK.turn(p, cut(n, 7), o), lid = (p, n) => turn(p.slice().reverse(), n), wheelTurn = (p, n, o) => MK.wheelTurn(p, cut(n, 9), o);
  const box = (w, h, d, r, s) => Q === 1 ? MK.box(w, h, d, r, s) : MK.cube(w, h, d, r), slab = (p, d, b, o) => MK.slab(p, d, Q === 1 ? b : 0, o);
  const turnRound = (g) => MK.at(g, 0, 0, 0, 0, PI / 2, 0);                               // +z becomes +x, and +x becomes -z

  // a list that things are painted into; low parts and undersides get darker, as if the road shaded them
  function bag(floor) {
    const L = [], add = (g, c) => { L.push(MK.paint(g, c)); return g; };
    add.done = () => { const g = MK.join(L), P = g.attributes.position.array, N = g.attributes.normal.array, C = g.attributes.color.array; if (floor) for (let i = 0; i < P.length; i += 3) { const k = lerp(0.6, 1, smooth(0.12, 0.75, P[i + 1])) * (1 - 0.32 * Math.max(0, -N[i + 1])); C[i] *= k; C[i + 1] *= k; C[i + 2] *= k; } return turnRound(g); };
    return add;
  }
  // numbers in fat pixels, three across and five up
  const DIGIT = ['757', '', '71747', '71717', '55711', '74717', '74757', '71111', '75757'].map((s, i) => i === 1 ? '26227' : i === 0 ? '75557' : s);
  function digit(n, s) { const G = []; DIGIT[n].split('').forEach((row, y) => { const b = +row; for (let x = 0; x < 3; x++) if (b & (4 >> x)) { let w = 1; while (x + w < 3 && b & (4 >> (x + w))) w++; G.push(MK.at(MK.cube(w * s, s * 1.02, 0.02, 0.004), (x + w / 2 - 1.5) * s, (2 - y) * s, 0)); x += w; } }); return MK.join(G); }
  // a round white plate with the kart's number on it, facing +z at the origin
  function plate(add, no, r, place) { add(place(MK.at(lid([[0, 0.012], [r * 0.93, 0.012], [r, 0], [r, -0.03]], 18), 0, 0, 0, PI / 2)), PAPER); add(place(MK.at(digit(no, r * 0.25), 0, 0, 0.016)), INK); }

  // ---------- the kart ----------
  function chassis(add, ch, no) {
    const C = ch.kart, C2 = tone(C, -0.22), T = ch.trim, w = ch.w, heavy = w === 2, light = w === 0, nose = light ? 1.62 : heavy ? 1.86 : 1.92;
    const tub = [{ z: -1.22, y: 0.5, w: 0.4, f: 0.12, b: 0.16, n: 3.4 }, { z: -0.95, y: 0.5, w: 0.5, f: 0.19, b: 0.2, n: 3.6 }, { z: -0.3, y: 0.48, w: 0.55, f: 0.24, b: 0.22, n: 3.8 }, { z: 0.35, y: 0.48, w: 0.52, f: 0.27, b: 0.22, n: 3.6 }, { z: 0.8, y: 0.46, w: heavy ? 0.48 : 0.4, f: 0.23, b: 0.2, n: 3 }, { z: 1.3, y: 0.42, w: heavy ? 0.44 : light ? 0.36 : 0.3, f: light ? 0.2 : 0.15, b: 0.16, n: 2.8 }, { z: nose - 0.12, y: 0.37, w: heavy ? 0.4 : light ? 0.27 : 0.2, f: 0.09, b: 0.1, n: 2.6 }];
    add(loft(tub, { axis: 'z', seg: 22, sub: 3, round: light ? 0.9 : 0.5 }), C);
    add(MK.patch(tub, { wide: heavy ? 0.13 : 0.1, t: [0.62, 0.99], grid: [2, 8], off: 0.012 }), T);           // the stripe down the nose
    // the floor, and the dark hole the driver sits in with a padded edge
    add(MK.at(box(1.16, 0.09, 2.5, 0.03, 1), 0, 0.27, 0.05), INK);
    const rim = []; for (let i = 0; i < 18; i++) { const a = i / 18 * TAU, c = Math.cos(a), s = Math.sin(a); rim.push([0.42 * Math.sign(c) * Math.pow(Math.abs(c), 0.75), 0.735, -0.16 + 0.53 * Math.sign(s) * Math.pow(Math.abs(s), 0.75)]); }
    add(tube(rim.concat([rim[0]]), 0.048, 6, { straight: true }), INK); add(MK.at(slab(rim.map((p) => [p[0], p[2]]), 0.03, 0), 0, 0.735, 0, PI / 2), '#101018');
    // side pods, each with a stripe, a vent and a step
    const pod = [{ z: -0.55, y: 0.45, w: 0.13, f: 0.13, b: 0.15, n: 3 }, { z: -0.3, y: 0.46, w: 0.2, f: 0.17, b: 0.17, n: 3.4 }, { z: 0.35, y: 0.45, w: 0.2, f: 0.15, b: 0.17, n: 3.4 }, { z: 0.62, y: 0.42, w: 0.12, f: 0.09, b: 0.12, n: 3 }];
    both((s) => {
      add(MK.at(loft(pod, { axis: 'z', seg: 14, sub: 3, round: 0.5 }), s * 0.72, 0, 0), C);
      add(MK.at(MK.patch(pod, { a: s > 0 ? [-0.12, 0.45] : [PI - 0.45, PI + 0.12], t: [0.08, 0.9], grid: [2, 6], off: 0.012 }), s * 0.72, 0, 0), T);
      for (let k = 0; k < 3; k++) add(MK.at(MK.cube(0.18, 0.018, 0.035, 0.006), s * 0.72, 0.625, 0.02 + k * 0.09), INK);
      // front arms, and the back axle's housing
      add(tube([[s * 0.3, 0.42, 1.12], [s * 0.72, 0.36, 1.05]], 0.035, 5), STEEL); add(tube([[s * 0.32, 0.32, 0.86], [s * 0.72, 0.33, 1.03]], 0.03, 5), DARK); add(tube([[s * 0.2, 0.42, -0.95], [s * 0.68, 0.42, -0.95]], 0.07, 8), DARK);
      // tail lights
      add(MK.at(box(0.2, 0.1, 0.07, 0.025, 1), s * 0.36, 0.5, -1.36), INK); add(MK.at(box(0.15, 0.065, 0.05, 0.02, 1), s * 0.36, 0.5, -1.39), '#ff3b3b');
      // headlights
      add(MK.at(ball(0.085, 0.085, 0.05, 9), s * (heavy ? 0.3 : 0.24), 0.52, light ? 1.42 : 1.36), INK); add(MK.at(ball(0.066, 0.066, 0.045, 9), s * (heavy ? 0.3 : 0.24), 0.525, light ? 1.44 : 1.385), '#fff6c4');
    });
    // bumpers: a wing in front that bends back at the ends, a bar behind
    const fw = [-0.98, -0.8, -0.4, 0, 0.4, 0.8, 0.98].map((x) => ({ x, y: 0.24 + (Math.abs(x) > 0.9 ? 0.03 : 0), z: 1.86 - 0.2 * x * x, w: Math.abs(x) > 0.9 ? 0.07 : 0.13, f: Math.abs(x) > 0.9 ? 0.09 : 0.075, b: Math.abs(x) > 0.9 ? 0.07 : 0.06, n: 3 }));
    add(loft(fw.map((r) => ({ x: r.x, y: r.y, z: r.z - (light ? 0.1 : 0), w: r.w, f: r.f, b: r.b, n: r.n })), { axis: 'x', seg: 10, sub: 2 }), T);
    add(tube([[-0.72, 0.36, -1.2], [-0.66, 0.36, -1.5], [0, 0.36, -1.56], [0.66, 0.36, -1.5], [0.72, 0.36, -1.2]], 0.055, 7), INK);
    // the seat's high back, painted, with the number on it for whoever is behind
    const back = [{ y: 0.62, z: -0.68, w: 0.34, f: 0.05, b: 0.07, n: 4 }, { y: 1.0, z: -0.76, w: 0.35, f: 0.05, b: 0.07, n: 4 }, { y: 1.24, z: -0.8, w: 0.27, f: 0.045, b: 0.06, n: 3.4 }];
    add(loft(back, { seg: 16, sub: 3, round: 0.5 }), (x, y, z) => z > -0.73 - (y - 0.7) * 0.14 ? INK : C); plate(add, no, 0.19, (g) => MK.at(g, 0, 1.0, -0.842, -0.12, PI, 0));
    // the engine: a finned block, a filter, a tank, and pipes that suit the kart
    add(MK.at(box(0.48, 0.32, 0.38, 0.05, 1), 0, 0.72, -1.08), DARK); for (let i = 0; i < 4; i++) add(MK.at(MK.cube(0.56, 0.028, 0.44, 0.01), 0, 0.66 + i * 0.065, -1.08), STEEL);
    both((s) => add(MK.at(turn([[0, -0.15], [0.06, -0.13], [0.075, -0.08], [0.075, 0.08], [0.06, 0.13], [0, 0.15]], 10), s * 0.42, 0.63, -1.02, PI / 2), s > 0 ? T : C2));
    const pipe = (p, r) => { add(tube(p, r, 9), STEEL); const n = p.length, a = p[n - 1], b = p[n - 2], q = new THREE.Vector3(a[0] - b[0], a[1] - b[1], a[2] - b[2]).normalize(), R = Array.isArray(r) ? r[r.length - 1] : r, g = lid([[0, 0.004], [R * 0.72, 0.004], [R * 1.12, 0], [R * 1.12, -0.06]], 10); g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...a), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), q), new THREE.Vector3(1, 1, 1))); add(g, (x, y, z) => Math.hypot(x - a[0], y - a[1], z - a[2]) < R * 0.9 ? '#0d0d13' : STEEL); };
    if (heavy) {
      both((s) => pipe([[s * 0.2, 0.7, -1.22], [s * 0.34, 0.72, -1.36], [s * 0.4, 0.95, -1.42], [s * 0.42, 1.16, -1.5]], [0.06, 0.065, 0.07, 0.085]));
      add(tube([[-0.4, 0.62, -0.86], [-0.39, 1.25, -0.9], [-0.27, 1.42, -0.92], [0.27, 1.42, -0.92], [0.39, 1.25, -0.9], [0.4, 0.62, -0.86]], 0.045, 7), T); both((s) => add(tube([[s * 0.33, 1.3, -0.92], [s * 0.34, 0.62, -1.3]], 0.034, 6), T));
      add(loft([{ z: -1.3, y: 0.98, w: 0.15, f: 0.06, b: 0.08, n: 3 }, { z: -1.0, y: 1.02, w: 0.19, f: 0.1, b: 0.1, n: 3 }, { z: -0.86, y: 1.04, w: 0.2, f: 0.11, b: 0.1, n: 3 }], { axis: 'z', seg: 12, sub: 2, cap: ['round', 'flat'] }), C2);
      add(tube([[-0.42, 0.3, 1.86], [-0.36, 0.56, 1.92], [0.36, 0.56, 1.92], [0.42, 0.3, 1.86]], 0.036, 7), STEEL); both((s) => add(tube([[s * 0.15, 0.3, 1.9], [s * 0.15, 0.55, 1.92]], 0.028, 6), STEEL));
    } else {
      both((s) => pipe([[s * 0.14, 0.62, -1.2], [s * 0.26, 0.6, -1.38], [s * 0.3, 0.62, -1.62]], [0.05, 0.055, 0.07]));
      add(MK.at(turn([[0, 0], [0.1, 0], [0.12, 0.02], [0.12, 0.09], [0.1, 0.11], [0, 0.12]], 12), 0, 0.88, -1.08), T);
      if (light) { add(tube([[0.4, 0.55, -1.2], [0.42, 1.1, -1.27], [0.44, 1.6, -1.38]], [0.018, 0.013, 0.009], 5), INK); add(MK.at(slab([[0, 0.12], [-0.42, 0.02], [0, -0.1]], 0.018, 0), 0.44, 1.48, -1.38, 0, -PI / 2 + 0.15, 0), T); }
      else { const wing = (x0, y, k, c) => add(loft([-x0, 0, x0].map((x) => ({ x, y, z: -1.42, w: 0.17, f: 0.035, b: 0.03, n: 2.4, tilt: 0 })), { axis: 'x', seg: 10, sub: 3, cap: 'flat' }), c); wing(0.7, 1.12, 1, T); both((s) => { add(MK.at(slab([[-1.62, 1.0], [-1.24, 1.0], [-1.22, 1.16], [-1.3, 1.24], [-1.62, 1.24]].map((p) => [-p[0], p[1]]), 0.035, 0.01), s * 0.71, 0, 0, 0, PI / 2), C); add(tube([[s * 0.3, 0.7, -1.22], [s * 0.3, 1.1, -1.4]], 0.03, 5), INK); }); }
    }
    // steering column and wheel, a little screen, mirrors
    add(tube([[0, 0.72, 0.42], [0, 0.98, 0.2]], 0.03, 6), INK); const sw = new THREE.TorusGeometry(0.2, 0.036, 7, 20); sw.deleteAttribute('uv'); add(MK.at(sw, 0, 0.99, 0.19, -0.7), INK); add(MK.at(ball(0.075, 0.075, 0.03, 10), 0, 0.99, 0.19, -0.7), T); both((s) => add(tube([[0, 0.99, 0.19], [s * 0.19, 0.99, 0.19]], 0.018, 5), STEEL));
    add(loft([{ z: 0.36, y: 0.72, w: 0.3, f: 0.17, b: 0.05, n: 3 }, { z: 0.62, y: 0.69, w: 0.26, f: 0.06, b: 0.05, n: 3 }], { axis: 'z', seg: 14, sub: 2, cap: ['flat', 'round'] }), C); // the cowl in front of the wheel
    plate(add, no, 0.15, (g) => MK.at(g, 0, heavy ? 0.695 : light ? 0.695 : 0.665, 0.98, -PI / 2 + (light ? 0.12 : 0.2), 0, 0));   // read from the front
  }

  // ---------- the driver, up to the neck ----------
  function driver(add, ch) {
    const k = ch.k, robot = k === 'robot', big = ch.w === 2 ? 1.14 : ch.w === 0 ? 0.92 : 1, suit = robot ? '#8f9bad' : ch.suit || ch.trim, fur = ch.c, zip = tone(suit, -0.3), panda = k === 'panda', arm = panda ? '#25262b' : suit;
    const body = [{ y: 0.66, z: -0.3, w: 0.3 * big, f: 0.23 * big, b: 0.2, n: 2.4 }, { y: 0.84, z: -0.32, w: 0.34 * big, f: 0.27 * big, b: 0.22, n: 2.3 }, { y: 1.05, z: -0.34, w: 0.34 * big, f: 0.23 * big, b: 0.21, n: 2.3 }, { y: 1.22, z: -0.33, w: 0.27 * big, f: 0.17, b: 0.18, n: 2.2 }, { y: 1.33, z: -0.3, w: 0.17, f: 0.13, b: 0.14 }];
    if (robot) { // a barrel chest with a dial, ribs and a hose
      add(loft(body.map((r) => ({ y: r.y, z: r.z, w: r.w, f: r.f, b: r.b, n: 4 })), { seg: 20, sub: 2, cap: 'flat' }), suit); add(MK.band(body, 0.36, 0.42, 0.018, { seg: 20 }), DARK); add(MK.at(lid([[0, 0.02], [0.09, 0.02], [0.1, 0], [0.1, -0.05]], 14), 0.1, 1.06, -0.09, PI / 2 - 0.1), ch.c2); add(MK.at(lid([[0, 0.03], [0.05, 0.02], [0.05, 0]], 10), -0.12, 1.06, -0.09, PI / 2 - 0.1), '#ff4f8b');
      add(loft([{ y: 1.24, z: -0.28, w: 0.12 }, { y: 1.4, z: -0.27, w: 0.12 }], { seg: 12, sub: 1 }), DARK);
    } else {
      add(loft(body, { seg: 18, sub: 3, cap: 'flat' }), suit); add(MK.patch(body, { axis: 'y', a: [PI * 0.5 - 0.09, PI * 0.5 + 0.09], t: [0.06, 0.92], grid: [2, 7], off: 0.008 }), zip);
      add(MK.band(body, 0.86, 0.97, 0.035, { seg: 16 }), k === 'frog' || k === 'bunny' ? '#ff5a4a' : zip); if (k === 'frog' || k === 'bunny') both((s) => add(MK.at(slab([[-0.07, 0], [0.07, 0], [0.1, -0.34], [-0.02, -0.38]], 0.03, 0.01), s * 0.07, 1.25, -0.56, 0.25, PI, s * 0.25), '#ff5a4a')); // a scarf, its ends flying out behind
      both((s) => add(tube([[s * 0.17, 1.24, -0.16], [s * 0.19, 1.0, -0.05], [s * 0.15, 0.78, -0.03]], 0.032, 5), INK));      // belts
      if (k !== 'frog' && k !== 'chick') add(MK.at(loft([{ y: 0, w: 0.16 }, { y: 0.1, w: 0.14 }], { seg: 12, sub: 1, cap: 'none' }), 0, 1.27, -0.29), fur); else add(MK.at(ball(0.18, 0.12, 0.17, 12), 0, 1.33, -0.29), fur);
    }
    both((s) => {
      const sh = [s * 0.29 * big, 1.14, -0.3], el = [s * 0.44 * big, 0.93, -0.08], ha = [s * 0.2, 1.0, 0.17];
      if (robot) { add(MK.at(ball(0.12, 0.12, 0.12, 12), ...sh), ch.kart); add(tube([sh, el, ha], 0.062, 8, { sub: 5 }), DARK); for (let i = 1; i < 6; i++) { const u = i / 6, q = u < 0.5 ? sh.map((v, j) => lerp(v, el[j], u * 2)) : el.map((v, j) => lerp(v, ha[j], u * 2 - 1)); add(MK.at(ball(0.078, 0.05, 0.078, 8), ...q), STEEL); } add(MK.at(box(0.13, 0.14, 0.13, 0.04, 1), ...ha), ch.kart); return; }
      if (k === 'chick') { add(loft([{ x: sh[0], y: sh[1] + 0.02, z: sh[2], w: 0.09, f: 0.12 }, { x: el[0], y: el[1] + 0.05, z: el[2] - 0.05, w: 0.1, f: 0.16 }, { x: s * 0.26, y: 0.95, z: 0.12, w: 0.06, f: 0.1 }].map((r) => ({ x: r.x, y: r.y, z: r.z, w: r.w, f: r.f })), { axis: 'z', seg: 10, sub: 4 }), fur); add(MK.at(ball(0.09, 0.07, 0.1, 9), ha[0], ha[1], ha[2]), tone(fur, 0.25)); return; }
      add(tube([sh, el, ha], [0.115, 0.1, 0.085, 0.075], 10, { sub: 5 }), arm); add(MK.at(ball(0.096, 0.09, 0.1, 10), ha[0], ha[1], ha[2]), panda ? '#25262b' : k === 'frog' ? fur : PAPER); if (k !== 'frog' && !panda) add(MK.at(ball(0.088, 0.04, 0.09, 9), ha[0] + s * 0.05, ha[1] - 0.03, ha[2] - 0.09, 0.6), tone(PAPER, -0.15));
      // knees either side of the wheel
      add(tube([[s * 0.15, 0.72, -0.1], [s * 0.2, 0.86, 0.14], [s * 0.17, 0.68, 0.4]], [0.11, 0.105, 0.08], 9, { sub: 4 }), panda ? '#25262b' : tone(suit, -0.12));
    });
    // a tail over the back of the seat
    if (k === 'fox') add(tube([[0.2, 0.86, -0.62], [0.44, 0.92, -0.9], [0.56, 1.2, -1.08], [0.5, 1.52, -1.16], [0.4, 1.7, -1.14]], [0.06, 0.13, 0.19, 0.15, 0.02], 12, { sub: 5 }), (x, y) => y > 1.4 + 0.05 * Math.sin(x * 40) ? ch.c2 : fur);
    if (k === 'cat') add(tube([[0.2, 0.84, -0.6], [0.46, 0.9, -0.86], [0.56, 1.24, -0.96], [0.46, 1.52, -1.02], [0.6, 1.72, -1.04]], [0.055, 0.06, 0.06, 0.06, 0.045], 9, { sub: 6 }), (x, y) => Math.sin(y * 24) > 0.35 ? tone(fur, -0.32) : fur);
    if (k === 'chick') for (let i = -1; i <= 1; i++) add(MK.at(ball(0.05, 0.17, 0.05, 8), i * 0.09, 1.0, -0.62 - 0.03 * Math.abs(i), -0.75, 0, -i * 0.35), i ? fur : tone(fur, -0.12));
    if (k === 'bunny') add(MK.at(ball(0.13, 0.13, 0.12, 10), 0.36, 0.86, -0.62), '#ffffff');
  }

  // ---------- heads. Origin in the middle, about 0.42 m to the side, looking along +z ----------
  const skull = (fn) => blob(26, 18, fn);
  // an eye: the white bulging a little out of the face, a big pupil looking straight ahead, and a glint
  function eyes(add, x, y, z, r, o) {
    o = o || {}; both((s) => {
      const yaw = s * (o.yaw == null ? 0.28 : o.yaw), at = (g, u, v, d) => MK.at(MK.at(g, u, v, d), s * x, y, z, -0.06, yaw, 0);
      add(at(ball(r, r * 1.16, r * 0.55, 14), 0, 0, 0), '#ffffff'); add(at(ball(r * 0.64, r * 0.8, r * 0.3, 12), -s * r * 0.12, -r * 0.04, r * 0.36), o.iris || '#17151f'); if (o.iris) add(at(ball(r * 0.36, r * 0.5, r * 0.2, 10), -s * r * 0.12, -r * 0.04, r * 0.52), '#17151f');
      add(at(ball(r * 0.2, r * 0.22, r * 0.1, 7), -s * r * 0.12 + r * 0.24, r * 0.3, r * 0.66), '#ffffff'); if (o.lid) add(at(blob(12, 6, (d) => [d[0] * r * 1.1, Math.max(d[1], 0.42) * r * 1.3, d[2] * r * 0.72]), 0, r * 0.02, 0), o.lid);
      if (o.brow) add(at(tube([[-r * 0.8, r * 1.5 + s * r * 0.0, r * 0.2], [0, r * 1.75, r * 0.3], [r * 0.8, r * 1.5, r * 0.2]], r * 0.17, 5), 0, 0, 0), o.brow);
    });
  }
  // a pointed ear with a hollow in front, standing on the head at x, y, z
  function ear(add, s, x, y, z, w, h, c, inside, lean, tip) {
    const at = (g) => MK.at(g, s * x, y, z, -0.1, s * 0.25, -s * lean), prof = (k, dz) => [{ y: -0.05, z: dz, w: w * k, f: 0.07 * k, b: 0.07 }, { y: h * 0.45, z: dz, w: w * 0.72 * k, f: 0.05 * k, b: 0.05 }, { y: h * (k < 1 ? 0.8 : 0.96), z: dz, w: w * 0.12, f: 0.02, b: 0.02 }];
    add(at(loft(prof(1, 0), { seg: 12, sub: 3 })), (px, py) => tip && py > y + h * 0.58 ? tip : c); add(at(loft(prof(0.62, 0.052), { seg: 10, sub: 3 })), inside);
  }
  // racing goggles pushed up on the forehead, their strap round the back
  function goggles(add, y, r, c, lens) {
    const pts = []; for (let i = 0; i <= 20; i++) { const a = i / 20 * TAU; pts.push([Math.sin(a) * r[0], y + 0.03 * Math.cos(a), Math.cos(a) * r[1]]); }
    add(tube(pts, 0.03, 6, { straight: true }), c); both((s) => { add(MK.at(lid([[0, 0.05], [0.1, 0.05], [0.125, 0.02], [0.125, -0.04]], 14), s * 0.14, y + 0.04, r[1] - 0.015, PI / 2 - 0.35, 0, -s * 0.3), INK); add(MK.at(ball(0.1, 0.1, 0.035, 12), s * 0.14, y + 0.055, r[1] + 0.035, -0.35, s * 0.3, 0), lens); });
  }
  const FACE = {
    fox(add, ch) {
      add(skull((d) => { const f = Math.max(0, d[2]), sn = Math.exp(-(d[0] * d[0]) / 0.1 - (d[1] + 0.3) * (d[1] + 0.3) / 0.09) * f; return [d[0] * (0.42 - 0.1 * f * f) * (1 + 0.1 * bump(d[1] + 0.35, 0.3)), d[1] * 0.38 - 0.03 * sn, d[2] * 0.38 + sn * 0.34]; }), (x, y, z) => { const ch2 = y < 0.0 + 0.55 * (Math.abs(x) - 0.12) && z > 0.02 && y < 0.1 || (z > 0.36 && y < -0.09); return ch2 ? ch.c2 : ch.c; });
      add(MK.at(ball(0.062, 0.05, 0.05, 10), 0, -0.075, 0.71), INK); add(tube([[-0.115, -0.13, 0.5], [0, -0.165, 0.63], [0.115, -0.13, 0.5]], 0.012, 5), INK);
      both((s) => ear(add, s, 0.23, 0.27, -0.04, 0.17, 0.42, ch.c, '#ffd9b8', 0.22, '#3a2320')); eyes(add, 0.155, 0.085, 0.315, 0.095, { iris: '#7a3f12' }); goggles(add, 0.25, [0.36, 0.35], INK, '#7fd8ff');
    },
    cat(add, ch) {
      const st = tone(ch.c, -0.3); add(skull((d) => [d[0] * 0.44 * (1 + 0.07 * bump(d[1] + 0.3, 0.3)), d[1] * 0.37, d[2] * 0.38]), (x, y, z) => (y > 0.16 && Math.abs(Math.sin(x * 21)) > 0.86 && z > -0.1) || (Math.abs(x) > 0.3 && Math.abs(Math.sin(y * 26 + 0.6)) > 0.88 && z < 0.25) ? st : ch.c);
      both((s) => { ear(add, s, 0.25, 0.24, -0.02, 0.18, 0.33, ch.c, '#ff9ec4', 0.3); add(MK.at(ball(0.105, 0.085, 0.09, 12), s * 0.075, -0.12, 0.35), ch.c2); for (const q of [-0.09, -0.135]) add(tube([[s * 0.15, q, 0.38], [s * 0.42, q * 1.5 + 0.06, 0.36]], [0.009, 0.003], 4, { straight: true }), PAPER); });
      add(MK.at(ball(0.045, 0.032, 0.03, 8), 0, -0.065, 0.435), '#ff7aa8'); add(MK.at(ball(0.07, 0.05, 0.06, 8), 0, -0.2, 0.31), ch.c2); eyes(add, 0.165, 0.075, 0.325, 0.1, { iris: '#3ad07a' }); goggles(add, 0.235, [0.39, 0.345], INK, '#ffd23a');
    },
    bear(add, ch) {
      add(skull((d) => [d[0] * 0.43 * (1 + 0.05 * bump(d[1] + 0.3, 0.4)), d[1] * 0.4, d[2] * 0.39]), ch.c);
      both((s) => { add(MK.at(ball(0.14, 0.14, 0.07, 14), s * 0.31, 0.3, -0.03, 0, s * 0.3, 0), ch.c); add(MK.at(ball(0.09, 0.09, 0.04, 12), s * 0.315, 0.3, 0.03, 0, s * 0.3, 0), ch.c2); });
      add(MK.at(blob(18, 12, (d) => [d[0] * 0.2, d[1] * 0.145, d[2] * 0.15]), 0, -0.13, 0.34), ch.c2); add(MK.at(ball(0.075, 0.052, 0.05, 10), 0, -0.055, 0.475), INK); add(tube([[-0.09, -0.15, 0.462], [-0.045, -0.185, 0.478], [0, -0.168, 0.492], [0.045, -0.185, 0.478], [0.09, -0.15, 0.462]], 0.011, 5), '#4a2f1c'); eyes(add, 0.155, 0.075, 0.335, 0.075, { brow: '#5e3c22' });
      // a flat cap in the kart's trim
      add(MK.at(blob(20, 9, (d) => [d[0] * 0.37, Math.max(d[1], -0.05) * 0.17, d[2] * 0.4]), 0, 0.3, -0.02, 0.08), ch.kart); add(MK.at(loft([{ z: 0, w: 0.24, f: 0.025, b: 0.02, n: 2.6 }, { z: 0.15, y: -0.03, w: 0.16, f: 0.018, b: 0.015, n: 2.6 }], { axis: 'z', seg: 12, sub: 2 }), 0, 0.29, 0.34, 0.1), tone(ch.kart, -0.25)); add(MK.at(ball(0.035, 0.025, 0.035, 8), 0, 0.475, -0.03), tone(ch.kart, -0.25));
    },
    panda(add, ch) {
      const K = ch.c2; add(skull((d) => [d[0] * 0.45 * (1 + 0.06 * bump(d[1] + 0.35, 0.4)), d[1] * 0.39, d[2] * 0.39]), ch.c);
      both((s) => add(MK.at(ball(0.098, 0.135, 0.07, 14), s * 0.168, 0.055, 0.32, -0.06, s * 0.42, s * 0.55), K));
      both((s) => add(MK.at(ball(0.135, 0.135, 0.075, 14), s * 0.32, 0.3, -0.03, 0, s * 0.3, 0), K)); eyes(add, 0.158, 0.075, 0.345, 0.06); add(MK.at(blob(16, 10, (d) => [d[0] * 0.15, d[1] * 0.105, d[2] * 0.12]), 0, -0.12, 0.34), '#ffffff'); add(MK.at(ball(0.058, 0.04, 0.04, 10), 0, -0.065, 0.45), K); add(tube([[-0.075, -0.13, 0.432], [-0.036, -0.162, 0.446], [0, -0.148, 0.46], [0.036, -0.162, 0.446], [0.075, -0.13, 0.432]], 0.01, 5), K);
      // a headband, knotted behind
      const R = [{ y: 0.18, w: 0.395, f: 0.345, b: 0.345 }, { y: 0.255, w: 0.35, f: 0.305, b: 0.305 }]; add(MK.band(R, 0, 1, 0.014, { seg: 24 }), ch.trim); both((s) => add(MK.at(slab([[-0.04, 0], [0.04, 0], [0.07, -0.3], [-0.03, -0.27]], 0.02, 0.006), s * 0.05, 0.2, -0.35, 0.35, 0, s * 0.35), ch.trim)); add(MK.at(ball(0.05, 0.045, 0.04, 8), 0, 0.21, -0.35), ch.trim);
    },
    bunny(add, ch) {
      add(skull((d) => [d[0] * 0.4 * (1 + 0.09 * bump(d[1] + 0.4, 0.35)), d[1] * 0.39, d[2] * 0.38]), ch.c);
      both((s) => { const p = s > 0 ? [[0.14, 0.3, -0.05], [0.18, 0.62, -0.08], [0.2, 0.86, -0.06], [0.3, 0.98, 0.06], [0.42, 0.9, 0.16]] : [[-0.14, 0.3, -0.05], [-0.19, 0.62, -0.1], [-0.22, 0.9, -0.14], [-0.22, 1.12, -0.17]], R = s > 0 ? [0.07, 0.105, 0.105, 0.09, 0.03] : [0.07, 0.105, 0.105, 0.03]; add(tube(p, R, 12, { sub: 5 }), ch.c); add(MK.at(tube(p.slice(0, s > 0 ? 4 : 4), R.map((r) => r * 0.62), 8, { sub: 5 }), 0, 0.02, 0.055), '#ff8fbd'); add(MK.at(ball(0.095, 0.08, 0.08, 12), s * 0.07, -0.13, 0.345), ch.c2); add(MK.at(ball(0.065, 0.04, 0.03, 9), s * 0.27, -0.07, 0.3, 0, s * 0.7, 0), '#ff9dc6'); });
      add(MK.at(ball(0.045, 0.034, 0.03, 8), 0, -0.07, 0.425), '#ff4f8b'); both((s) => add(MK.at(box(0.05, 0.075, 0.03, 0.012, 1), s * 0.027, -0.215, 0.36), '#ffffff')); eyes(add, 0.155, 0.085, 0.325, 0.095, { iris: '#7b3b63' });
    },
    frog(add, ch) {
      const belly = ch.c2; add(skull((d) => { const f = Math.max(0, d[2]); return [d[0] * 0.5 * (1 + 0.05 * bump(d[1] + 0.2, 0.3)), d[1] * 0.31, d[2] * 0.4 + 0.05 * f * bump(d[1] + 0.25, 0.4)]; }), (x, y, z) => y < -0.105 && z > -0.2 ? belly : (Math.hypot(x - 0.2, y - 0.2, z + 0.2) < 0.08 || Math.hypot(x + 0.12, y - 0.25, z + 0.24) < 0.06 || Math.hypot(x + 0.3, y - 0.14, z + 0.18) < 0.06) ? tone(ch.c, -0.22) : ch.c);
      const M = []; for (let i = 0; i <= 14; i++) { const a = lerp(-1.18, 1.18, i / 14); M.push([Math.sin(a) * 0.5, -0.1 + 0.075 * Math.pow(Math.abs(a) / 1.18, 2.4), Math.cos(a) * 0.442 + 0.008]); } add(tube(M, 0.016, 5, { straight: true }), '#1d5a2a');
      both((s) => { add(MK.at(ball(0.155, 0.15, 0.15, 14), s * 0.23, 0.26, 0.06), ch.c); add(MK.at(ball(0.016, 0.012, 0.012, 6), s * 0.055, 0.03, 0.435), '#1d5a2a'); add(MK.at(ball(0.06, 0.036, 0.03, 9), s * 0.33, -0.04, 0.32, 0, s * 0.75, 0), '#ffb3a0'); }); eyes(add, 0.235, 0.285, 0.155, 0.115, { yaw: 0.16, iris: '#e8a91c', lid: tone(ch.c, -0.08) });
    },
    chick(add, ch) {
      add(skull((d) => [d[0] * 0.42, d[1] * 0.41, d[2] * 0.4]), (x, y, z) => y < -0.2 ? tone(ch.c, 0.3) : ch.c);
      add(MK.at(loft([{ z: 0, w: 0.13, f: 0.075, b: 0.02 }, { z: 0.12, y: -0.01, w: 0.095, f: 0.05, b: 0.02 }, { z: 0.24, y: -0.045, w: 0.02, f: 0.015, b: 0.012 }], { axis: 'z', seg: 12, sub: 3 }), 0, -0.05, 0.34), ch.c2); add(MK.at(loft([{ z: 0, w: 0.11, f: 0.01, b: 0.05 }, { z: 0.15, y: 0, w: 0.03, f: 0.01, b: 0.015 }], { axis: 'z', seg: 10, sub: 2 }), 0, -0.095, 0.34, 0.25), tone(ch.c2, -0.25));
      for (let i = -1; i <= 1; i++) add(tube([[i * 0.03, 0.38, -0.02], [i * 0.08, 0.54, -0.06], [i * 0.17 + 0.03, 0.62, -0.14 - (i ? 0 : 0.03)]], [0.045, 0.04, 0.012], 7, { sub: 4 }), tone(ch.c, i ? -0.08 : 0.05)); both((s) => add(MK.at(ball(0.06, 0.042, 0.03, 9), s * 0.27, -0.08, 0.3, 0, s * 0.7, 0), '#ffa45c')); eyes(add, 0.16, 0.085, 0.33, 0.1);
      // headphones in the kart's trim
      const H = []; for (let i = 0; i <= 12; i++) { const a = lerp(-1.5, 1.5, i / 12); H.push([Math.sin(a) * 0.45, Math.cos(a) * 0.44, -0.04]); } add(tube(H, 0.028, 6, { straight: true }), INK); both((s) => { add(MK.at(lid([[0, 0.05], [0.11, 0.05], [0.13, 0.02], [0.13, -0.05]], 14), s * 0.43, 0.02, -0.04, 0, 0, -s * PI / 2), ch.trim); add(MK.at(lid([[0, 0.02], [0.06, 0.02], [0.065, 0]], 12), s * 0.48, 0.02, -0.04, 0, 0, -s * PI / 2), PAPER); });
    },
    robot(add, ch) {
      add(box(0.76, 0.6, 0.66, 0.13, 2), ch.c); add(MK.at(box(0.62, 0.34, 0.08, 0.07, 2), 0, 0.05, 0.32), DARK); add(MK.at(box(0.54, 0.26, 0.05, 0.05, 2), 0, 0.05, 0.352), '#0b1a33'); both((s) => { add(MK.at(box(0.095, 0.15, 0.03, 0.035, 2), s * 0.13, 0.06, 0.375), '#6fe6ff'); add(MK.at(lid([[0, 0.09], [0.07, 0.09], [0.09, 0.06], [0.13, 0.05], [0.13, 0]], 14), s * 0.37, 0, 0, 0, 0, -s * PI / 2), ch.trim); add(MK.at(ball(0.022, 0.022, 0.012, 6), s * 0.29, -0.21, 0.33), STEEL); });
      for (let i = -2; i <= 2; i++) add(MK.at(MK.cube(0.05, 0.075, 0.02, 0.006), i * 0.075, -0.205, 0.335), DARK); add(MK.at(turn([[0.1, 0], [0.1, 0.03], [0.05, 0.05], [0.028, 0.06], [0.022, 0.3], [0, 0.3]], 12), 0, 0.29, 0), DARK); add(MK.at(ball(0.08, 0.08, 0.08, 12), 0, 0.64, 0), '#ff4f8b'); add(MK.band([{ y: 0.17, w: 0.385, f: 0.335, n: 8 }, { y: 0.21, w: 0.385, f: 0.335, n: 8 }], 0, 1, 0.006, { seg: 32 }), ch.trim); add(MK.at(box(0.34, 0.24, 0.05, 0.03, 1), 0, 0, -0.33), tone(ch.c, -0.2)); for (let i = 0; i < 3; i++) add(MK.at(MK.cube(0.24, 0.02, 0.02, 0.005), 0, 0.055 - i * 0.055, -0.36), DARK);
    }
  };

  // ---------- wheels ----------
  // turning round z: a tyre with a painted band, and a rim in the kart's trim on the side that shows
  function wheel(r, w, ch, sides) {
    const L = [], seg = 20, put = (g, c) => L.push(MK.paint(g, c)), h = w / 2, ri = r * 0.58;
    put(wheelTurn([[ri, -h * 0.8], [r * 0.7, -h], [r * 0.9, -h * 0.94], [r, -h * 0.66], [r, h * 0.66], [r * 0.9, h * 0.94], [r * 0.7, h], [ri, h * 0.8]], seg, { crease: 40 }), (x, y, z, nx) => Math.abs(nx) > 0.8 && Math.hypot(y, z) > r * 0.72 && Math.hypot(y, z) < r * 0.79 ? '#f2f2ee' : TYRE);
    for (const s of sides) { const T = (p, c) => put(wheelTurn(p.map((q) => [q[0], s * q[1]]), seg, { crease: 30 }), c); T([[ri * 1.03, h * 0.86], [ri * 0.98, h * 0.98], [ri * 0.9, h * 0.94], [ri * 0.86, h * 0.45]], STEEL); T([[ri * 0.88, h * 0.5], [ri * 0.3, h * 0.62], [0, h * 0.62]], INK);
      for (let i = 0; i < 5; i++) put(MK.at(MK.at(MK.cube(h * 0.36, ri * 0.8, ri * 0.4, ri * 0.06), s * h * 0.68, ri * 0.52, 0), 0, 0, 0, i / 5 * TAU), ch.trim); T([[ri * 0.32, h * 0.6], [ri * 0.3, h * 0.98], [ri * 0.2, h * 1.06], [0, h * 1.06]], ch.kart); }
    return MK.join(L);
  }
  const made = {};
  function kart(ch, no, far) {
    const key = ch.n + (far ? 1 : 0); if (made[key]) return made[key]; Q = far ? 0.42 : 1;
    const add = bag(true); chassis(add, ch, no); driver(add, ch); const hd = bag(false); FACE[ch.k](hd, ch);
    const f = (s) => turnRound(wheel(0.34, 0.3, ch, [s])), r = MK.join([MK.at(wheel(0.42, 0.42, ch, [1]), 0.86, 0, 0), MK.at(wheel(0.42, 0.42, ch, [-1]), -0.86, 0, 0)]);
    const K = made[key] = { body: add.done(), head: hd.done(), front: [f(1), f(-1)], rear: turnRound(r) }; Q = 1; return K;
  }

  // ---------- things that fly about ----------
  const things = {
    bumper() { // a studded rubber ball, about 1.1 m across
      const L = [], put = (g, c) => L.push(MK.paint(g, c)); put(blob(24, 16, (d) => [d[0] * 0.53, d[1] * 0.53, d[2] * 0.53]), (x, y) => Math.abs(y) < 0.11 ? PAPER : y > 0 ? '#22d6bf' : '#12a594');
      for (const y of [0.33, -0.33]) for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + (y > 0 ? 0 : 0.6), q = Math.sqrt(0.28 - y * y); put(MK.at(ball(0.09, 0.05, 0.09, 8), Math.cos(a) * q * 1.02, y * 1.02, Math.sin(a) * q * 1.02, 0, -a, -PI / 2 + Math.asin(y / 0.53)), '#ffd23a'); } for (const y of [0.53, -0.53]) put(MK.at(ball(0.11, 0.06, 0.11, 10), 0, y, 0), '#ffd23a'); return MK.at(MK.join(L), 0, 0, 0, PI / 2);
    },
    hornet() { // flying along +x
      const add = bag(false), Y = '#ffc21a'; add(loft([{ z: -0.95, w: 0.03 }, { z: -0.7, w: 0.17 }, { z: -0.36, w: 0.34, f: 0.34 }, { z: -0.05, w: 0.33 }, { z: 0.14, w: 0.2 }], { axis: 'z', seg: 16, sub: 5 }), (x, y, z) => z < -0.86 ? INK : Math.sin(z * 17 + 0.9) > 0.1 ? INK : Y); add(MK.at(ball(0.28, 0.27, 0.26, 14), 0, 0.02, 0.26), Y); add(MK.at(ball(0.25, 0.24, 0.22, 14), 0, 0.04, 0.6), Y);
      both((s) => { add(MK.at(ball(0.12, 0.14, 0.09, 12), s * 0.13, 0.1, 0.72, 0, s * 0.5, 0), INK); add(MK.at(ball(0.03, 0.03, 0.02, 6), s * 0.12, 0.16, 0.8), '#ffffff'); add(tube([[s * 0.09, 0.22, 0.7], [s * 0.18, 0.42, 0.82], [s * 0.24, 0.42, 0.98]], [0.022, 0.016, 0.03], 5), INK); add(MK.at(slab([[-0.16, 0.03], [0.14, 0.09], [0.14, 0.04], [-0.14, -0.03]], 0.05, 0.01), s * 0.13, 0.23, 0.74, 0, s * 0.35, s * 0.35 + (s < 0 ? PI : 0)), INK); for (let i = 0; i < 3; i++) add(tube([[s * 0.16, -0.16, 0.36 - i * 0.14], [s * 0.34, -0.3, 0.34 - i * 0.18], [s * 0.3, -0.46, 0.28 - i * 0.22]], 0.022, 4), INK); });
      return add.done();
    },
    wing() { return MK.paint(MK.at(slab(Array.from({ length: 14 }, (_, i) => { const a = i / 14 * TAU; return [Math.cos(a) * 0.52 * (1 + 0.18 * Math.sin(a)), Math.sin(a) * 0.24]; }), 0.012, 0), 0, 0, 0), '#e4f8ff'); },
    comet() { // a fat star with a face on each side, facing +z
      const P = []; for (let i = 0; i < 10; i++) { const r = i % 2 ? 0.55 : 1.12, a = i * PI / 5 - PI / 2; P.push([Math.cos(a) * r, -Math.sin(a) * r]); } const L = [MK.paint(slab(P, 0.5, 0.17, { steps: 3 }), (x, y, z) => MK.mix('#b47bff', '#ffffff', 0.55 * smooth(0.75, 0, Math.hypot(x, y))))];
      for (const f of [1, -1]) for (const s of [-1, 1]) { L.push(MK.paint(MK.at(ball(0.09, 0.15, 0.04, 10), s * 0.2, 0.08, f * 0.25), INK)); L.push(MK.paint(MK.at(ball(0.03, 0.05, 0.02, 6), s * 0.2 + 0.03, 0.14, f * 0.285), '#ffffff')); } return MK.join(L);
    },
    slick() { // a puddle of oil, thicker in the middle, with a few drops round it
      const n = MK.noise(5), L = [MK.paint(blob(26, 8, (d) => { const a = Math.atan2(d[2], d[0]), r = 1.28 * (0.86 + 0.2 * n(Math.cos(a) * 1.7, 0, Math.sin(a) * 1.7)); return [d[0] * r, Math.max(0, d[1]) * 0.07, d[2] * r]; }), '#17141f')]; for (let i = 0; i < 5; i++) { const a = i * 1.35 + 0.4, r = 1.42 + 0.1 * (i % 3); L.push(MK.paint(MK.at(blob(9, 5, (d) => [d[0] * 0.13, Math.max(0, d[1]) * 0.03, d[2] * 0.1]), Math.cos(a) * r, 0, Math.sin(a) * r, 0, a, 0, 0.7 + (i % 3) * 0.3), '#17141f')); } return MK.join(L);
    }
  };
  const kept = {};
  return { kart, HEAD, AXLE, item: (k) => kept[k] || (kept[k] = things[k]()), INK };
};
