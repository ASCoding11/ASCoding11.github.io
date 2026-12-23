/*
 * Museum models (WP.MUSEUM_MODELS): a saved set of ten tall characters, eight visitors and two guards. They were the
 * first cast made for Wet Paint; the game now uses the round body in basebody.js instead, and these are kept here,
 * whole and working (see museummodels.html), for another game. Each entry is everything figure.js needs to build and
 * move one:
 *
 *   id, name, role ('visitor' | 'guard'), tag, bio, shape, walk, look   the words on the character's card
 *   es: { tag, bio, shape, walk, look }                                 the same in Spanish
 *   skin, hair, colors { top, bottom, sleeve, leg, sock, neck, ... }    flat colours (hex)
 *   build    sizes in metres: leg (hip height), torso, shape (the torso profile: [t, half width, half depth, forward],
 *            t = 0 hips .. 1 shoulders), sq (how boxy), neck [length, radius], head, arm, legR, shoe, skirt
 *   face     eyes, brows, nose, mouth: positions are metres from the middle of the head
 *   paint    { torso, arm, leg, head, skirt }: each draws on its part of the atlas with a Painter (see figure.js)
 *   extras   hair, hats, glasses and props, modelled with the kit figure.js passes in
 *   gait     how it carries itself: see GAIT in figure.js. `arms` is how it holds its arms, `admire` what it does
 *            in front of a painting
 *
 * Every name, face, outfit and line here is our own.
 */
(function () {
  'use strict';
  var WP = window.WP = window.WP || {};
  var PI = Math.PI, TAU = PI * 2, BI = {};
  WP.Figure.BONES.forEach(function (n, i) { BI[n] = i; });
  function lerp(a, b, k) { return a + (b - a) * k; }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function rng(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; var t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  var mix = WP.Figure.mix;

  // the cast's palette: every colour a character wears is named here
  var C = WP.PAL = {
    cream: '#f3ead8', white: '#f6f3ec', coal: '#2b2a33', black: '#18161b', brass: '#d2a43c', leather: '#8a5a34', bark: '#4a3222',
    oxblood: '#8e2f3a', oxDark: '#6c2330', slate: '#4b4a55', silverTrim: '#b9b6b2',
    mustard: '#dba53a', cobalt: '#3558b8', coral: '#ef6f5a', khaki: '#c9b383', sand: '#e7d7ac', lagoon: '#2a9d8f', sun: '#f3c63f',
    lilac: '#b9a3d6', plum: '#6d3b5e', moss: '#3f6b4f', sky: '#58a8e0', orange: '#f07a2c', ash: '#77767f', lemon: '#f2c230',
    night: '#1d1b22', graphite: '#3a3742', red: '#d7263d', silver: '#cfd3da', green: '#2f7d57', beige: '#cdbb92', tomato: '#d94f30',
    teal: '#1f7a7a', tealDark: '#175e5e', gold: '#e3b23c', tweed: '#b9a98a', denim: '#4f6f9f', brick: '#c8392f', rust: '#6a4a2f'
  };

  // ------------------------------------------------------------------ shared pieces
  function onHead(X, part, p, r, s) { var h = X.m.head; return X.xf(part, { p: [p[0], h.cy + p[1], h.cz + p[2]], r: r, s: s }); }
  function backZ(X, x, y, pad) { return 2 * X.torsoAt(y).z - X.torsoPt(x, y, pad); }
  // glasses: two rims that follow the face, a bridge, and arms back to the ears. cat lifts the outer corners.
  function specs(X, o) {
    var e = X.m.eye, n = 14, pad = o.pad || 0.012, h = X.m.head;
    function z(x, y) { var lim = X.headRx(y) * 0.92; return X.headPt(clamp(x, -lim, lim), y) + pad; }
    [1, -1].forEach(function (k) {
      var pts = [];
      for (var i = 0; i < n; i++) { var a = i / n * TAU, c = Math.cos(a), x = k * (e.x + c * o.rx), y = e.y + Math.sin(a) * o.ry + (o.cat || 0) * Math.pow(Math.max(0, c), 3); pts.push([x, y, z(x, y)]); }
      X.add(X.tube(pts, o.r, { closed: true, rs: 5 }), o.color, 'head', 0.25);
    });
    var bx = e.x - o.rx;
    X.add(X.tube([[-bx, e.y + 0.003, z(bx, e.y)], [0, e.y + 0.006, z(0, e.y) + 0.002], [bx, e.y + 0.003, z(bx, e.y)]], o.r, { rs: 5 }), o.color, 'head', 0.25);
    X.sym(X.tube([[e.x + o.rx, e.y + 0.004 + (o.cat || 0), z(e.x + o.rx, e.y)], [X.m.earX + 0.008, e.y + 0.006, h.cz - 0.004]], o.r * 0.9, { rs: 5 }), o.color, 'head', 0.25);
  }
  // moustache: one half drawn out from under the nose, mirrored. droop lets it hang, curl turns the tip up.
  function tache(X, o) {
    var pts = [];
    for (var i = 0; i <= 7; i++) { var t = i / 7, x = 0.002 + t * o.w, y = X.m.mouthY + o.y - (o.droop || 0) * t * t + (o.curl || 0) * Math.pow(t, 3.5); pts.push([x, y, X.headPt(x, y) + o.r0 * 0.55]); }
    X.sym(X.tube(pts, function (t) { return lerp(o.r0, o.r1, t); }, { rs: 6 }), o.color, 'head', 0.55);
  }
  // a collar or scarf: a ring round the base of the neck. prof is [radius, y] from the inside bottom, out, up and back in.
  function collar(X, prof, color, y) { var m = X.m; return X.add(X.xf(X.lathe(prof, { segs: 14 }), { p: [0, m.neckY + (y || 0), X.torsoAt(m.shY).z] }), color, 'chest'); }
  // a flat strip hanging down the front (or back) of the body: scarf ends
  function strip(X, x, y0, y1, o) {
    var rings = [];
    for (var i = 0; i <= 6; i++) { var y = lerp(y0, y1, i / 6); rings.push({ x: x, y: y, z: o.back ? backZ(X, x, y, o.pad) : X.torsoPt(x, y, o.pad), rx: o.rx, rz: o.rz, w: [BI.chest, 1] }); }
    rings.unshift({ x: x, y: y0 - 0.004, z: rings[0].z, rx: 1e-5, rz: 1e-5, w: [BI.chest, 1] });
    return X.loft(rings, 8);
  }
  // the museum's uniform: peaked cap, epaulettes, the lot
  function peaked(X, o) {
    var h = X.m.head, rb = h.rz * 0.985 * o.scale;
    function tf(part) { return onHead(X, part, [o.x || 0, h.ry * o.y, -0.004], o.r || [-0.06, 0, 0], [h.rx / h.rz, 1, 1]); }
    X.add(tf(X.lathe([[rb - 0.006, 0], [rb + 0.004, 0.004], [rb + 0.004, 0.04], [rb - 0.004, 0.046]], { segs: 20 })), C.oxDark, 'head');
    X.add(tf(X.lathe([[rb, 0.038], [rb + 0.03, 0.064], [rb + 0.036, 0.08], [rb + 0.024, 0.096], [rb * 0.55, 0.106], [1e-5, 0.108]], { segs: 20 })), C.oxblood, 'head');
    X.add(tf(X.xf(X.ball({ rx: rb * 0.9, ry: 0.0075, rz: 0.072, rings: 5, segs: 14 }), { p: [0, 0.002, rb * 0.84], r: [0.3, 0, 0] })), C.black, 'head');
    X.add(tf(X.xf(X.ball({ rx: 0.016, ry: 0.02, rz: 0.007, rings: 5, segs: 8 }), { p: [0, 0.058, rb + 0.022], r: [-0.4, 0, 0] })), C.brass, 'head');
  }
  function uniformTorso(P) {
    var c = this.colors, V = [[0.5 - 0.055, P.t(1.08)], [0.5 + 0.055, P.t(1.08)], [0.5, P.t(0.6)]];
    P.poly(V, C.white);                                                           // shirt
    P.poly([[0.488, P.t(1.08)], [0.512, P.t(1.08)], [0.509, P.t(0.7)], [0.5, P.t(0.63)], [0.491, P.t(0.7)]], C.coal);   // tie
    P.line([V[0], V[2], V[1]], 3.5, C.oxDark);                                    // lapels
    P.line([[0.5, P.t(0.6)], [0.5, P.t(0.02)]], 2, C.oxDark);
    [0.5, 0.36, 0.22].forEach(function (t) { P.dot(0.515, P.t(t), 3.6, C.brass); });
    P.line([[P.x(0.07, 0.3), P.t(0.3)], [P.x(0.15, 0.3), P.t(0.3)]], 2, C.oxDark); P.line([[P.x(-0.07, 0.3), P.t(0.3)], [P.x(-0.15, 0.3), P.t(0.3)]], 2, C.oxDark);
    P.rect(P.x(0.075, 0.78), P.t(0.74), P.x(0.125, 0.78), P.t(0.8), C.brass);     // name bar
  }
  function uniformArm(P) { P.band(P.s(0.93), P.s(0.9), C.brass); P.band(P.s(0.87), P.s(0.855), C.brass); }
  function uniformLeg(P) { P.rect(0.71, 0, 0.79, 1, C.oxblood); }
  function uniformSkirt(P) { P.line([[0.5, 0], [0.5, 1]], 2, C.oxDark); P.dot(0.515, 0.8, 3.6, C.brass); P.line([[0, 0], [0, 0.5]], 2, C.oxDark); P.line([[1, 0], [1, 0.5]], 2, C.oxDark); }
  function freckles(P, f, col) {
    var r = rng(11);
    for (var i = 0; i < 16; i++) { var k = i % 2 ? 1 : -1, q = P.at(k * (0.012 + r() * 0.05), f.eyeY - 0.022 - r() * 0.03); P.dot(q[0], q[1], 1.1, col); }
  }

  // ------------------------------------------------------------------ the cast
  WP.MUSEUM_MODELS = [
    // ---------------------------------------------------------------- Odile: a tall thin bar
    {
      id: 'odile', name: 'Odile', role: 'visitor', tag: 'The Art Student',
      bio: 'A third-year painting student who comes in every week to copy the old masters. Her copies are getting worryingly good.',
      shape: 'Tall bar', walk: 'Long, floaty strides with her chin up and her plait swinging.', look: 'Sketches it on a pad: quick strokes, eyes up and down.',
      es: { tag: 'La estudiante de arte', bio: 'Estudiante de pintura de tercer año que viene cada semana a copiar a los viejos maestros. Sus copias ya salen sospechosamente bien.',
        shape: 'Barra alta', walk: 'Zancadas largas y ligeras, mentón arriba y la trenza balanceándose.', look: 'Lo dibuja en su libreta: trazos rápidos, ojos arriba y abajo.' },
      skin: '#f2cdb0', hair: '#c0562b',
      colors: { top: C.mustard, bottom: C.coal, neck: C.mustard, beret: C.night, scarf: C.cobalt },
      build: { leg: 0.96, torso: 0.48, shape: [[0, 0.128, 0.09, 0], [0.35, 0.102, 0.078, 0], [0.75, 0.118, 0.085, 0.005], [1, 0.13, 0.075, 0]], sq: 2.2, cap: 0.045,
        neck: [0.085, 0.033], head: { rx: 0.1, ry: 0.135, rz: 0.108, taper: -0.1, sq: 2.2 }, arm: { len: 0.62, r0: 0.036, r1: 0.027, sleeve: 1, cuff: 0.006 }, hand: 0.95,
        legR: [0.062, 0.046, 0.036], hipGap: 0.062, trouser: 1, trouserR: 0.006, shoe: { len: 0.24, w: 0.085, h: 0.085, kind: 'boot', color: '#6b2a2e', sole: C.black } },
      face: { eyeX: 0.04, eyeY: 0.015, eyeR: 0.95, brow: [0.03, 0.0042, 0.004], browY: 0.04, noseY: -0.014, nose: { kind: 'cone', len: 0.052, r: 0.015, droop: -0.12 },
        mouthY: -0.064, mouthW: 0.04, ear: 0.9, blush: '#f29c8a' },
      paint: {
        torso: function (P) {
          var c = this.colors, rib = mix(c.top, '#000000', 0.16);
          P.band(P.t(0.1), P.t(0.17), rib); P.vstripes(30, mix(c.top, '#000000', 0.28), 0.2, P.t(0.1), P.t(0.17));
          P.line([[0.7, P.t(1.06)], [0.3, P.t(0.12)]], 7, C.leather);                    // satchel strap, front
          P.line([[0.8, P.t(1.06)], [1.02, P.t(0.52)]], 7, C.leather); P.line([[-0.02, P.t(0.52)], [0.2, P.t(0.12)]], 7, C.leather);   // and back
        },
        arm: function (P) { var c = this.colors; P.band(P.s(1), P.s(0.92), mix(c.top, '#000000', 0.16)); },
        head: function (P, f) { freckles(P, f, '#c98a6a'); }
      },
      extras: function (X) {
        var m = X.m, h = m.head, c = this.colors, i;
        X.add(X.shell({ scale: 1.06, front: 0.5, back: -0.5, side: -0.3 }), this.hair, 'head');
        X.add(onHead(X, X.ball({ rx: 0.085, ry: 0.03, rz: 0.035, rings: 6, segs: 12 }), [0.012, h.ry * 0.62, h.rz * 0.72], [0.5, 0, -0.12]), this.hair, 'head');
        X.add(onHead(X, X.ball({ rx: 0.132, ry: 0.036, rz: 0.128, rings: 8, segs: 18 }), [-0.022, h.ry * 0.95, -0.012], [0.1, 0, 0.3]), c.beret, 'head');
        X.add(onHead(X, X.tube([[0, 0, 0], [0.004, 0.02, 0]], 0.005, { rs: 5 }), [-0.036, h.ry * 0.95 + 0.036, -0.012]), c.beret, 'head');
        var top = [0, h.cy - h.ry * 0.25, h.cz - h.rz * 0.98], pts = [];
        for (i = 0; i <= 12; i++) pts.push([0, top[1] - i / 12 * 0.46, top[2] - 0.012 - 0.02 * Math.sin(i / 12 * PI)]);
        X.add(X.tube(pts, function (t) { return 0.026 * (1 - 0.35 * t) * (1 + 0.22 * Math.abs(Math.sin(t * PI * 6.5))); }, { rs: 8 }), this.hair, 'tail');
        X.add(X.xf(X.ball({ rx: 0.021, ry: 0.014, rz: 0.021, rings: 5, segs: 8 }), { p: [0, top[1] - 0.41, top[2] - 0.014] }), c.scarf, 'tail');
        X.pivot('tail', top, 0.42);
        collar(X, [[0.03, -0.03], [0.064, -0.022], [0.073, 0.002], [0.066, 0.026], [0.046, 0.036], [0.03, 0.038]], c.scarf, 0.012);
        X.add(strip(X, 0.04, m.neckY - 0.3, m.neckY - 0.012, { pad: 0.013, rx: 0.031, rz: 0.011 }), c.scarf);
        X.add(strip(X, 0.04, m.neckY - 0.345, m.neckY - 0.298, { pad: 0.013, rx: 0.031, rz: 0.011 }), C.cream);
        X.add(strip(X, -0.05, m.neckY - 0.2, m.neckY - 0.012, { pad: 0.013, rx: 0.031, rz: 0.011, back: true }), c.scarf);
        var hp = X.torsoAt(m.hipY + 0.02);
        X.add(X.xf(X.ball({ rx: 0.036, ry: 0.085, rz: 0.105, sq: 3.4, rings: 8, segs: 12 }), { p: [-(hp.rx + 0.03), m.hipY + 0.02, 0] }), C.leather, 'hips');
        X.add(X.xf(X.ball({ rx: 0.008, ry: 0.012, rz: 0.012, rings: 4, segs: 6 }), { p: [-(hp.rx + 0.066), m.hipY + 0.03, 0] }), C.brass, 'hips', 0.4);
      },
      gait: { cadence: 0.95, stride: 0.44, armSwing: 0.34, sway: 0.008, twist: 0.1, chin: -0.06, admire: 'sketch', smile: 0.5 }
    },

    // ---------------------------------------------------------------- Barnaby: a barrel on short legs
    {
      id: 'barnaby', name: 'Barnaby', role: 'visitor', tag: 'The Tourist',
      bio: 'On holiday and determined to photograph every single thing in the building, including the fire exits.',
      shape: 'Barrel', walk: 'Short, quick, bouncy steps with his toes out and his elbows wide.', look: 'Frames the shot with the camera at his belly, clicks, and looks up delighted with the result.',
      es: { tag: 'El turista', bio: 'De vacaciones y decidido a fotografiar absolutamente todo en el edificio, incluidas las salidas de emergencia.',
        shape: 'Barril', walk: 'Pasos cortos, rápidos y saltarines, con las puntas hacia afuera y los codos abiertos.', look: 'Encuadra con la cámara sobre la barriga, dispara y levanta la vista, encantado con la foto.' },
      skin: '#f3b79b', hair: '#9a9088',
      colors: { top: C.coral, bottom: C.khaki, sock: C.white, sockTop: 0.72, hat: C.sand },
      build: { leg: 0.66, torso: 0.56, shape: [[0, 0.205, 0.19, 0.02], [0.3, 0.262, 0.25, 0.055], [0.62, 0.235, 0.215, 0.04], [1, 0.165, 0.12, 0]], sq: 2.15, cap: 0.05,
        neck: [0.03, 0.05], head: { rx: 0.125, ry: 0.135, rz: 0.125, taper: 0.16, sq: 2.3 }, arm: { len: 0.52, r0: 0.05, r1: 0.04, sleeve: 0.42, cuff: 0.012 }, hand: 1.1,
        legR: [0.085, 0.06, 0.048], hipGap: 0.1, trouser: 0.5, trouserR: 0.02, shoe: { len: 0.25, w: 0.105, h: 0.062, kind: 'round', color: C.leather, sole: C.bark } },
      face: { eyeX: 0.05, eyeY: 0.02, brow: [0.03, 0.005, -0.004], browCol: '#9a9088', browY: 0.04, noseY: -0.016, nose: { kind: 'ball', r: 0.025 }, noseCol: '#ea8c78',
        mouthY: -0.058, mouthW: 0.06, ear: 1.1, blush: '#ee8d7c' },
      paint: {
        torso: function (P) {                       // holiday shirt: leaves and dots
          var r = rng(7), i;
          P.clip(function (c) {
            for (i = 0; i < 70; i++) {
              var x = P.X(r()), y = P.Y(lerp(P.t(0.12), 1.02, r())), a = r() * TAU;
              c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = i % 3 ? C.lagoon : C.white; c.beginPath(); c.ellipse(0, 0, 8 * P.k, 3.4 * P.k, 0, 0, TAU); c.fill(); c.restore();
            }
          });
          for (i = 0; i < 60; i++) P.dot(r(), lerp(P.t(0.12), 1.02, r()), 1.8, C.sun);
          P.band(0, P.t(0.1), this.colors.bottom);
          P.rect(0.49, P.t(0.1), 0.51, P.t(1.02), mix(C.coral, '#000000', 0.15));
          [0.86, 0.66, 0.46, 0.26].forEach(function (t) { P.dot(0.5, P.t(t), 2.4, C.white); });
        },
        arm: function (P) { var r = rng(3); for (var i = 0; i < 9; i++) P.dot(r(), lerp(P.s(0.38), 1, r()), 3, i % 2 ? C.lagoon : C.sun); }
      },
      extras: function (X) {
        var m = X.m, h = m.head, c = this.colors, rb = h.rz * 0.985, sx = h.rx / h.rz;
        function tf(part) { return onHead(X, part, [0, h.ry * 0.56, -0.012], [-0.16, 0, 0], [sx * 0.97, 1, 0.97]); }
        X.add(X.shell({ scale: 1.035, front: 0.3, back: -0.45, side: -0.1 }), this.hair, 'head');
        X.add(tf(X.lathe([[rb - 0.008, 0], [rb, 0.004], [rb - 0.004, 0.052], [rb - 0.016, 0.086], [rb * 0.6, 0.103], [1e-5, 0.106]], { segs: 20 })), c.hat, 'head');
        X.add(tf(X.lathe([[rb - 0.012, -0.006], [rb + 0.03, -0.03], [rb + 0.062, -0.052], [rb + 0.069, -0.048], [rb + 0.06, -0.037], [rb + 0.028, -0.014], [rb - 0.006, 0.014]], { segs: 20 })), c.hat, 'head');
        X.add(tf(X.lathe([[rb - 0.006, 0.006], [rb + 0.005, 0.008], [rb + 0.002, 0.034], [rb - 0.008, 0.036]], { segs: 20 })), C.lagoon, 'head');
        collar(X, [[0.045, -0.02], [0.082, -0.016], [0.08, 0.004], [0.06, 0.022], [0.048, 0.022]], C.coral, 0);
        var cy = m.hipY + 0.62 * m.torso, cz = X.torsoPt(0, cy) + 0.034, dk = C.coal;
        X.add(X.xf(X.ball({ rx: 0.056, ry: 0.036, rz: 0.026, sq: 4.5, rings: 8, segs: 14 }), { p: [0, cy, cz] }), dk, 'dangle');
        X.add(X.xf(X.ball({ rx: 0.022, ry: 0.012, rz: 0.02, sq: 4, rings: 5, segs: 10 }), { p: [0.008, cy + 0.042, cz] }), dk, 'dangle');
        X.add(X.xf(X.lathe([[1e-5, 0], [0.025, 0], [0.027, 0.008], [0.027, 0.03], [0.021, 0.037], [1e-5, 0.037]], { segs: 12 }), { p: [0, cy, cz + 0.02], r: [PI / 2, 0, 0] }), C.black, 'dangle');
        X.add(X.xf(X.ball({ rx: 0.015, ry: 0.015, rz: 0.004, rings: 4, segs: 10 }), { p: [0, cy, cz + 0.057] }), '#7fb2d6', 'dangle', 0);
        X.add(X.xf(X.ball({ rx: 0.008, ry: 0.005, rz: 0.008, rings: 4, segs: 6 }), { p: [-0.036, cy + 0.039, cz] }), C.red, 'dangle', 0.4);
        var sy = m.shY - 0.01, pts = [[-0.05, cy + 0.03, cz], [-0.078, sy, X.torsoPt(-0.078, sy, 0.008)], [-0.07, m.neckY + 0.006, -0.01], [0, m.neckY + 0.012, -0.066], [0.07, m.neckY + 0.006, -0.01], [0.078, sy, X.torsoPt(0.078, sy, 0.008)], [0.05, cy + 0.03, cz]];
        X.add(X.tube(pts, 0.0065, { rs: 5, w: function (t) { var k = clamp(1 - Math.min(t, 1 - t) / 0.2, 0, 1); return [BI.dangle, k, BI.chest, 1 - k]; } }), C.bark, null, 0.5);
        X.pivot('dangle', [0, m.neckY - 0.01, cz], m.neckY - cy);
      },
      gait: { cadence: 1.12, stride: 0.33, bounce: 0.018, sway: 0.022, armOut: 0.32, armSwing: 0.42, elbow: 0.5, toe: 0.2, lean: -0.03, admire: 'snap', smile: 0.8 }
    },

    // ---------------------------------------------------------------- Mrs. Pell: a small stooped pear in a long skirt
    {
      id: 'pell', name: 'Mrs. Pell', role: 'visitor', tag: 'The Regular',
      bio: 'Has visited every Tuesday for forty years and knows where each painting hangs. She notices when one is a centimetre out.',
      shape: 'Small pear', walk: 'A small, stooped shuffle with her handbag hooked on one arm.', look: 'Leans in until her nose nearly touches, one hand at her glasses.',
      es: { tag: 'La clienta de siempre', bio: 'Viene todos los martes desde hace cuarenta años y sabe dónde cuelga cada cuadro. Nota si uno está un centímetro corrido.',
        shape: 'Pera pequeña', walk: 'Pasitos encorvados, arrastrando los pies, con el bolso colgado del brazo.', look: 'Se inclina hasta casi tocarlo con la nariz, una mano en los anteojos.' },
      skin: '#ecc4a8', hair: '#f1eee8',
      colors: { top: C.lilac, bottom: C.plum, leg: '#c4a08a', bag: C.moss },
      build: { leg: 0.66, torso: 0.48, shape: [[0, 0.185, 0.15, 0], [0.3, 0.165, 0.135, 0.01], [0.7, 0.145, 0.12, 0.015], [1, 0.12, 0.085, 0]], sq: 2.2, cap: 0.04,
        neck: [0.035, 0.033], head: { rx: 0.1, ry: 0.118, rz: 0.105, taper: 0.08, sq: 2.2 }, arm: { len: 0.5, r0: 0.04, r1: 0.028, sleeve: 1, cuff: 0.008 }, hand: 0.9,
        legR: [0.06, 0.042, 0.034], hipGap: 0.07, trouser: 0, shoe: { len: 0.2, w: 0.08, h: 0.06, kind: 'round', color: '#5b3a4a', sole: C.black },
        skirt: { from: 0.22, to: 0.3, r: 0.225, rz: 0.2 } },
      face: { eyeX: 0.036, eyeY: 0.012, eyeR: 0.8, brow: [0.026, 0.004, -0.006], browCol: '#cfc8bf', browY: 0.036, noseY: -0.012, nose: { kind: 'cone', len: 0.03, r: 0.013, droop: 0.5 },
        mouthY: -0.052, mouthW: 0.03, ear: 0.8, blush: '#eea596' },
      paint: {
        torso: function (P) {
          var V = [[0.5 - 0.05, P.t(1.08)], [0.5 + 0.05, P.t(1.08)], [0.5, P.t(0.55)]], edge = mix(C.lilac, '#3a2a55', 0.35);
          P.poly(V, C.cream); P.line([V[0], V[2], V[1]], 4, edge); P.line([[0.5, P.t(0.55)], [0.5, P.t(0.1)]], 3, edge);
          P.band(P.t(0.1), P.t(0.15), edge);
          [0.46, 0.34, 0.22].forEach(function (t) { P.dot(0.513, P.t(t), 2.6, C.white); });
        },
        arm: function (P) { P.band(P.s(1), P.s(0.93), mix(C.lilac, '#3a2a55', 0.35)); },
        skirt: function (P) { for (var i = 0; i < 20; i++) for (var j = 0; j < 5; j++) P.dot((i + (j % 2) / 2) / 20, 0.1 + j * 0.2, 2.1, C.cream); }
      },
      extras: function (X) {
        var m = X.m, h = m.head, c = this.colors, i, sz = X.torsoAt(m.shY).z;
        X.add(X.shell({ scale: 1.07, front: 0.52, back: -0.3, side: -0.12 }), this.hair, 'head');
        X.add(onHead(X, X.ball({ rx: 0.05, ry: 0.042, rz: 0.05, rings: 7, segs: 12 }), [0, h.ry * 1.0, -0.03]), this.hair, 'head');
        specs(X, { rx: 0.021, ry: 0.021, r: 0.0028, color: C.brass });
        var np = [];
        for (i = 0; i < 14; i++) { var a = i / 14 * TAU; np.push([Math.sin(a) * (m.neckR + 0.016), m.neckY + 0.008 - 0.014 * Math.cos(a), sz + Math.cos(a) * (m.neckR + 0.018)]); }
        X.add(X.tube(np, 0.0065, { closed: true, rs: 5 }), C.white, 'chest', 0.3);
        var by = lerp(m.elbowY, m.wristY, 0.55), bx = m.sh.x, bz = m.sh.z, hp = [];
        X.add(X.xf(X.ball({ rx: 0.085, ry: 0.06, rz: 0.036, sq: 3.2, rings: 8, segs: 14 }), { p: [bx, by - 0.2, bz] }), c.bag, 'bag');
        for (i = 0; i <= 10; i++) hp.push([bx + 0.05 * Math.cos(i / 10 * PI), by - 0.15 + 0.165 * Math.sin(i / 10 * PI), bz]);
        X.add(X.tube(hp, 0.0065, { rs: 5 }), c.bag, 'bag', 0.5);
        X.add(X.xf(X.ball({ rx: 0.013, ry: 0.01, rz: 0.008, rings: 4, segs: 8 }), { p: [bx, by - 0.146, bz + 0.036] }), C.brass, 'bag', 0.4);
        X.pivot('bag', [bx, by, bz], 0.2);
        var yb = m.hipY + 0.8 * m.torso;
        X.add(X.xf(X.ball({ rx: 0.012, ry: 0.012, rz: 0.006, rings: 4, segs: 8 }), { p: [0.06, yb, X.torsoPt(0.06, yb) + 0.003] }), C.brass, 'chest', 0.4);
      },
      gait: { cadence: 0.8, stride: 0.2, knee: 0.45, armSwing: 0.12, sway: 0.014, drop: 0.02, stoop: 0.3, neck: 0.12, chin: -0.25, arms: 'bag', toe: 0.12, admire: 'peer', smile: 0.5 }
    },

    // ---------------------------------------------------------------- Dex: a slouch in a hoodie
    {
      id: 'dex', name: 'Dex', role: 'visitor', tag: 'The Skater',
      bio: 'Here on a school trip he did not ask for. Has not looked at a single painting yet.',
      shape: 'Slouch', walk: 'A loose, bouncy lope with both hands in his hoodie pocket.', look: 'Stares at his phone, glancing up now and then, unimpressed.',
      es: { tag: 'El skater', bio: 'Vino en una excursión escolar que no pidió. Todavía no ha mirado ni un cuadro.',
        shape: 'Encorvado', walk: 'Un andar suelto y saltarín, con las dos manos en el bolsillo de la sudadera.', look: 'Mira el teléfono y levanta la vista cada tanto, sin impresionarse.' },
      skin: '#c98d62', hair: '#2a2230',
      colors: { top: C.sky, bottom: C.ash, hat: C.orange, phones: C.lemon },
      build: { leg: 0.86, torso: 0.5, shape: [[0, 0.17, 0.125, 0], [0.3, 0.175, 0.13, 0.01], [0.7, 0.172, 0.125, 0], [1, 0.165, 0.1, -0.005]], sq: 2.5, cap: 0.05,
        neck: [0.06, 0.036], head: { rx: 0.104, ry: 0.128, rz: 0.11, taper: 0.02, sq: 2.3 }, arm: { len: 0.6, r0: 0.05, r1: 0.042, sleeve: 1.05, cuff: 0.016 }, hand: 1,
        legR: [0.075, 0.06, 0.05], hipGap: 0.08, trouser: 1, trouserR: 0.02, hem: 0.012, shoe: { len: 0.3, w: 0.12, h: 0.1, kind: 'round', color: C.white, sole: C.tomato } },
      face: { eyeX: 0.042, eyeY: 0.008, eyeR: 0.9, brow: [0.032, 0.006, 0], browY: 0.036, noseY: -0.018, nose: { kind: 'ball', r: 0.017 }, mouthY: -0.058, mouthW: 0.03, ear: 1 },
      paint: {
        torso: function (P) {
          var dk = mix(C.sky, '#12305a', 0.3);
          P.band(P.t(0.1), P.t(0.16), dk);
          P.poly([[P.x(-0.115, 0.2), P.t(0.19)], [P.x(0.115, 0.2), P.t(0.19)], [P.x(0.075, 0.4), P.t(0.4)], [P.x(-0.075, 0.4), P.t(0.4)]], dk);
          P.line([[0.487, P.t(1.02)], [0.482, P.t(0.7)]], 2, C.white); P.line([[0.513, P.t(1.02)], [0.518, P.t(0.74)]], 2, C.white);
          P.dot(0.482, P.t(0.69), 2.4, C.white); P.dot(0.518, P.t(0.73), 2.4, C.white);
          P.rect(P.x(0.05, 0.76), P.t(0.74), P.x(0.095, 0.76), P.t(0.82), C.orange);
        },
        arm: function (P) { P.band(0, P.s(0.93), mix(C.sky, '#12305a', 0.3)); },
        leg: function (P) { P.band(0, P.s(0.95), mix(C.ash, '#000000', 0.2)); }
      },
      extras: function (X) {
        var m = X.m, h = m.head, c = this.colors, st = X.torsoAt(m.shY), i, pts = [];
        X.add(X.shell({ scale: 1.04, front: 0.35, back: -0.55, side: -0.2 }), this.hair, 'head');
        X.add(onHead(X, X.ball({ rx: 0.06, ry: 0.028, rz: 0.04, rings: 6, segs: 10 }), [0.012, h.ry * 0.6, h.rz * 0.8], [0.35, 0, 0.2]), this.hair, 'head');
        X.add(X.shell({ scale: 1.12, front: 0.58, back: 0, side: 0.02 }), c.hat, 'head');
        X.add(X.shell({ scale: 1.165, front: 0.56, back: -0.02, side: 0.02, band: 0.2, rings: 3 }), mix(c.hat, '#000000', 0.16), 'head');
        X.add(onHead(X, X.ball({ rx: 0.062, ry: 0.05, rz: 0.062, rings: 7, segs: 12 }), [0, h.ry * 1.06, -0.045], [-0.5, 0, 0]), c.hat, 'head');
        X.add(X.xf(X.ball({ rx: 0.125, ry: 0.07, rz: 0.07, rings: 8, segs: 14 }), { p: [0, m.shY + 0.03, st.z - st.rz - 0.028], r: [0.3, 0, 0] }), c.top, 'chest');
        for (i = 0; i <= 12; i++) { var a = lerp(-2.1, 2.1, i / 12); pts.push([Math.sin(a) * 0.078, m.neckY + 0.016, st.z - Math.cos(a) * 0.076]); }
        X.add(X.tube(pts, 0.008, { rs: 6 }), C.coal, 'chest');
        X.sym(X.xf(X.ball({ rx: 0.031, ry: 0.037, rz: 0.02, rings: 6, segs: 10 }), { p: [0.07, m.neckY - 0.002, st.z + 0.04], r: [0.5, 0.6, 0] }), c.phones, 'chest');
        X.sym(X.xf(X.ball({ rx: 0.024, ry: 0.03, rz: 0.012, rings: 5, segs: 10 }), { p: [0.06, m.neckY - 0.012, st.z + 0.03], r: [0.5, 0.6, 0] }), C.coal, 'chest');
      },
      gait: { cadence: 0.86, stride: 0.5, bounce: 0.03, sway: 0.016, stoop: 0.1, neck: 0.28, chin: -0.12, arms: 'pocket', twist: 0.14, admire: 'phone', knee: 1.0, smile: 0.12 }
    },

    // ---------------------------------------------------------------- Ingrid: a needle with a tall top
    {
      id: 'ingrid', name: 'Ingrid', role: 'visitor', tag: 'The Critic',
      bio: 'Writes the reviews that close exhibitions. Has not liked anything since 1987.',
      shape: 'Needle', walk: 'Glides, stiff as a board, hands clasped behind her back.', look: 'Fingers at her chin, head tipping slowly one way and then the other.',
      es: { tag: 'La crítica', bio: 'Escribe las reseñas que cierran exposiciones. No le gusta nada desde 1987.',
        shape: 'Aguja', walk: 'Se desliza, tiesa como una tabla, con las manos tomadas a la espalda.', look: 'Dedos en el mentón, la cabeza ladeándose despacio a un lado y al otro.' },
      skin: '#f1d6c6', hair: C.silver,
      colors: { top: C.night, bottom: C.night, neck: null, skirt: C.night },
      build: { leg: 1.0, torso: 0.48, shape: [[0, 0.12, 0.085, 0], [0.38, 0.092, 0.072, 0], [0.8, 0.125, 0.08, 0], [1, 0.17, 0.07, 0]], sq: 2.6, cap: 0.03,
        neck: [0.1, 0.03], head: { rx: 0.09, ry: 0.135, rz: 0.1, taper: -0.12, sq: 2.2 }, arm: { len: 0.64, r0: 0.036, r1: 0.026, sleeve: 1, cuff: 0.008 }, hand: 0.9,
        legR: [0.055, 0.04, 0.032], hipGap: 0.055, trouser: 1, trouserR: 0.004, shoe: { len: 0.26, w: 0.075, h: 0.07, kind: 'point', color: C.black, sole: C.black },
        skirt: { from: 0.3, to: 0.54, r: 0.2, rz: 0.15, sq: 2.4 } },
      face: { eyeX: 0.034, eyeY: 0.02, eyeR: 0.8, brow: [0.03, 0.0035, 0.008], browCol: '#8d929c', browY: 0.046, noseY: -0.008, nose: { kind: 'cone', len: 0.062, r: 0.013, droop: 0.12 },
        mouthY: -0.068, mouthW: 0.026, lip: '#b3202f', lipR: 0.005, ear: 0.8 },
      paint: {
        torso: function (P) {
          P.line([[0.5 - 0.05, P.t(1.06)], [0.5, P.t(0.58)], [0.5 + 0.05, P.t(1.06)]], 3, C.graphite);
          P.line([[0.5, P.t(0.58)], [0.5, P.t(0.3)]], 2, C.graphite);
          P.dot(0.515, P.t(0.46), 3.4, C.red);
        },
        skirt: function (P) { P.line([[0.5, 0], [0.5, 1]], 2, C.graphite); P.dot(0.515, 0.78, 3.4, C.red); P.line([[0.001, 0], [0.001, 0.6]], 3, C.graphite); P.line([[0.999, 0], [0.999, 0.6]], 3, C.graphite); }
      },
      extras: function (X) {
        var m = X.m, h = m.head, i;
        function hive(part) { return onHead(X, part, [0, h.ry * 0.5, -0.022], [-0.16, 0, 0], [h.rx / h.rz * 1.02, 1, 1]); }
        X.add(X.shell({ scale: 1.05, front: 0.55, back: -0.3, side: -0.12 }), this.hair, 'head');
        X.add(hive(X.lathe([[0.06, 0], [0.09, 0.04], [0.098, 0.1], [0.088, 0.16], [0.06, 0.205], [1e-5, 0.222]], { segs: 16 })), this.hair, 'head');
        [[0.06, 0.098], [0.125, 0.097], [0.18, 0.08]].forEach(function (q) {
          var pts = []; for (i = 0; i < 14; i++) { var a = i / 14 * TAU; pts.push([Math.cos(a) * q[1], q[0] + 0.012 * Math.sin(a), Math.sin(a) * q[1]]); }
          X.add(hive(X.tube(pts, 0.004, { closed: true, rs: 5 })), mix(C.silver, '#59606e', 0.45), 'head', 0);
        });
        specs(X, { rx: 0.025, ry: 0.014, r: 0.0036, color: C.red, cat: 0.012 });
        X.sym(X.xf(X.ball({ rx: 0.011, ry: 0.011, rz: 0.011, rings: 5, segs: 8 }), { p: [m.earX + 0.006, m.earY - 0.045, h.cz - 0.012] }), C.red, 'head', 0.4);
        collar(X, [[0.03, -0.012], [0.06, -0.008], [0.068, 0.03], [0.064, 0.064], [0.055, 0.068], [0.05, 0.03]], C.night, -0.004);
        var yb = m.hipY + 0.3 * m.torso, yr = m.hipY + 0.8 * m.torso;
        X.belt(yb, 0.032, 0.006, C.graphite, 'spine');
        X.add(X.xf(X.ball({ rx: 0.02, ry: 0.02, rz: 0.006, sq: 4, rings: 5, segs: 10 }), { p: [0, yb, X.torsoPt(0, yb) + 0.008] }), C.red, 'spine', 0.4);
        X.add(X.xf(X.ball({ rx: 0.014, ry: 0.014, rz: 0.006, rings: 5, segs: 8 }), { p: [0.07, yr, X.torsoPt(0.07, yr) + 0.003] }), C.red, 'chest', 0.4);
      },
      gait: { cadence: 0.88, stride: 0.43, sway: 0.004, drop: 0.012, twist: 0.04, armSwing: 0, arms: 'behind', chin: -0.14, lean: -0.02, admire: 'chin', smile: -0.2, headBob: 0 }
    },

    // ---------------------------------------------------------------- Mr. Abara: a box
    {
      id: 'abara', name: 'Mr. Abara', role: 'visitor', tag: 'The Dad',
      bio: 'Promised the family a quick visit two hours ago and is still trying to find the café.',
      shape: 'Box', walk: 'A steady, solid plod with his arms a little wide.', look: 'Studies the map, looks up, looks round the room, studies the map again.',
      es: { tag: 'El papá', bio: 'Hace dos horas le prometió a la familia una visita rápida y todavía está buscando la cafetería.',
        shape: 'Caja', walk: 'Un paso firme y parejo, con los brazos algo abiertos.', look: 'Estudia el mapa, levanta la vista, mira alrededor y vuelve al mapa.' },
      skin: '#7a4a2e', hair: '#1c1a1f',
      colors: { top: C.green, bottom: C.beige, bag: C.tomato, trim: C.white },
      build: { leg: 0.86, torso: 0.56, shape: [[0, 0.19, 0.135, 0], [0.35, 0.2, 0.145, 0.015], [0.7, 0.215, 0.14, 0.01], [1, 0.225, 0.115, 0]], sq: 3.2, cap: 0.04,
        neck: [0.04, 0.052], head: { rx: 0.112, ry: 0.128, rz: 0.112, taper: 0.04, sq: 2.9 }, arm: { len: 0.58, r0: 0.056, r1: 0.045, sleeve: 0.38, cuff: 0.01 }, hand: 1.15,
        legR: [0.085, 0.065, 0.052], hipGap: 0.095, trouser: 1, trouserR: 0.012, shoe: { len: 0.28, w: 0.11, h: 0.085, kind: 'round', color: C.white, sole: '#bdbab3' } },
      face: { eyeX: 0.046, eyeY: 0.015, brow: [0.036, 0.007, 0], browY: 0.04, noseY: -0.012, nose: { kind: 'cone', len: 0.04, r: 0.027, flat: 0.62, droop: 0.2 }, noseCol: '#6b3d24',
        mouthY: -0.066, mouthW: 0.04, lip: '#3a1c14', ear: 1 },
      paint: {
        torso: function (P) {
          P.rect(0.487, P.t(0.72), 0.513, P.t(1.05), mix(C.green, '#000000', 0.2));
          P.dot(0.5, P.t(0.92), 2.2, C.white); P.dot(0.5, P.t(0.8), 2.2, C.white);
          P.band(P.t(0.1), P.t(0.14), mix(C.green, '#000000', 0.2));
          P.dot(P.x(0.1, 0.8), P.t(0.8), 3.2, C.sun);
        },
        arm: function (P) { P.band(P.s(0.38), P.s(0.33), C.white); },
        leg: function (P) {
          var dk = mix(C.beige, '#5a4a2a', 0.3);
          P.rect(0.66, P.s(0.6), 0.86, P.s(0.38), mix(C.beige, '#5a4a2a', 0.14)); P.line([[0.66, P.s(0.44)], [0.86, P.s(0.44)]], 2, dk);
          P.line([[0.66, P.s(0.6)], [0.66, P.s(0.38)], [0.86, P.s(0.38)], [0.86, P.s(0.6)], [0.66, P.s(0.6)]], 1.6, dk);
        }
      },
      extras: function (X) {
        var m = X.m, h = m.head, c = this.colors;
        X.add(X.shell({ scale: 1.045, front: 0.64, back: -0.45, side: -0.16 }), this.hair, 'head');
        X.add(onHead(X, X.ball({ rx: h.rx * 0.93, ry: 0.036, rz: h.rz * 0.9, sq: 4, rings: 6, segs: 16 }), [0, h.ry * 0.94, -0.008]), this.hair, 'head');
        tache(X, { w: 0.046, y: 0.026, r0: 0.012, r1: 0.006, droop: 0.014, color: this.hair });
        collar(X, [[0.05, -0.014], [0.08, -0.01], [0.077, 0.014], [0.06, 0.03], [0.05, 0.03]], c.trim, -0.006);
        var yb = m.hipY + 0.09 * m.torso, yg = m.hipY - 0.01, zf = X.torsoPt(0, yg);
        X.belt(yb, 0.03, 0.005, C.bark, 'hips');
        X.add(X.xf(X.ball({ rx: 0.092, ry: 0.05, rz: 0.046, sq: 2.8, rings: 8, segs: 14 }), { p: [0, yg, zf + 0.026] }), c.bag, 'hips');
        X.add(X.tube([[-0.068, yg + 0.014, zf + 0.058], [0, yg + 0.018, zf + 0.074], [0.068, yg + 0.014, zf + 0.058]], 0.004, { rs: 5 }), C.coal, 'hips', 0);
        X.add(X.xf(X.ball({ rx: 0.034, ry: 0.05, rz: 0.008, sq: 5, rings: 5, segs: 10 }), { p: [-0.09, m.hipY + 0.03, backZ(X, -0.09, m.hipY + 0.03) - 0.006], r: [0, 0, 0.14] }), C.cream, 'hips');
      },
      gait: { cadence: 0.9, stride: 0.41, sway: 0.02, drop: 0.04, armOut: 0.2, armSwing: 0.4, toe: 0.14, admire: 'map', lean: 0.02, smile: 0.35 }
    },

    // ---------------------------------------------------------------- Florian: a pigeon chest on stilts
    {
      id: 'florian', name: 'Florian', role: 'visitor', tag: 'The Collector',
      bio: 'Buys paintings to match his waistcoats. Would very much like you to ask about the monocle.',
      shape: 'Wedge on stilts', walk: 'A high-stepping strut, chest out, one hand on his lapel.', look: 'One fist on his hip, the other hand twirling his moustache.',
      es: { tag: 'El coleccionista', bio: 'Compra cuadros que combinen con sus chalecos. Le encantaría que le preguntaras por el monóculo.',
        shape: 'Cuña con zancos', walk: 'Un pavoneo de rodillas altas, pecho afuera y una mano en la solapa.', look: 'Un puño en la cadera y la otra mano retorciéndose el bigote.' },
      skin: '#f0c9a8', hair: '#e8c765',
      colors: { top: C.teal, bottom: C.tweed, sleeve: C.cream, neck: null },
      build: { leg: 0.9, torso: 0.5, shape: [[0, 0.105, 0.085, 0], [0.3, 0.095, 0.08, 0.005], [0.68, 0.185, 0.15, 0.035], [1, 0.19, 0.1, 0]], sq: 2.3, cap: 0.045,
        neck: [0.06, 0.034], head: { rx: 0.1, ry: 0.13, rz: 0.108, taper: -0.05, sq: 2.2 }, arm: { len: 0.6, r0: 0.04, r1: 0.028, sleeve: 1, cuff: 0.006 }, hand: 0.95,
        legR: [0.05, 0.036, 0.028], hipGap: 0.05, trouser: 1, trouserR: 0.004, shoe: { len: 0.27, w: 0.08, h: 0.07, kind: 'point', color: '#7b4a2a', sole: C.black } },
      face: { eyeX: 0.04, eyeY: 0.018, eyeR: 0.9, brow: [0.03, 0.004, 0.006], browCol: '#a8843a', browY: 0.044, noseY: -0.01, nose: { kind: 'cone', len: 0.046, r: 0.014, droop: -0.35 },
        mouthY: -0.062, mouthW: 0.036, ear: 0.9, blush: '#f2a593' },
      paint: {
        torso: function (P) {
          var c = this.colors;
          P.rect(0, P.t(0.1), 0.25, 1, C.tealDark); P.rect(0.75, P.t(0.1), 1, 1, C.tealDark);          // satin back
          P.poly([[0.5 - 0.065, P.t(1.08)], [0.5 + 0.065, P.t(1.08)], [0.5, P.t(0.6)]], C.cream);
          P.poly([[P.x(-0.1, 0.1), P.t(0.1)], [P.x(-0.04, 0.05), P.t(0.02)], [0.5, P.t(0.1)]], c.top); P.poly([[P.x(0.1, 0.1), P.t(0.1)], [P.x(0.04, 0.05), P.t(0.02)], [0.5, P.t(0.1)]], c.top);
          [0.52, 0.4, 0.28, 0.16].forEach(function (t) { P.dot(0.5, P.t(t), 2.6, C.gold); });
          P.line([[P.x(0.02, 0.36), P.t(0.36)], [P.x(0.06, 0.3), P.t(0.3)], [P.x(0.105, 0.38), P.t(0.38)]], 1.8, C.gold);
          P.rect(P.x(0.075, 0.72), P.t(0.7), P.x(0.12, 0.72), P.t(0.76), C.gold);                         // pocket square
        },
        arm: function (P) { P.band(P.s(1), P.s(0.94), C.white); P.dot(0.75, P.s(0.965), 2, C.gold); },
        leg: function (P) { var br = mix(C.tweed, '#5a3a22', 0.5); P.vstripes(5, br, 0.14); P.hstripes(0, 1, 15, br, 0.11); P.vstripes(5, C.cream, 0.05, 0, 1, 0.5); }
      },
      extras: function (X) {
        var m = X.m, h = m.head, e = m.eye, i, zf = X.torsoAt(m.shY).z;
        X.add(X.shell({ scale: 1.05, front: 0.55, back: -0.45, side: -0.2 }), this.hair, 'head');
        // the quiff: one fat lick of hair that runs forward over the crown, stands up off the forehead and curls back at the tip
        var q = [[-0.5, 0.74], [0, 0.92], [0.5, 0.99], [0.86, 1.1], [1.0, 1.28], [0.9, 1.45], [0.64, 1.5], [0.46, 1.4]].map(function (v) { return [0, h.cy + h.ry * v[1], h.cz + h.rz * v[0]]; });
        q = new THREE.CatmullRomCurve3(q.map(function (v) { return new THREE.Vector3(v[0], v[1], v[2]); })).getPoints(16).map(function (v) { return [v.x, v.y, v.z]; });
        X.add(X.xf(X.tube(q, function (t) { return lerp(0.056, 0.017, Math.pow(t, 1.5)); }, { rs: 10 }), { s: [1.3, 1, 1] }), this.hair, 'head');
        tache(X, { w: 0.046, y: 0.022, r0: 0.0048, r1: 0.002, droop: 0.012, curl: 0.034, color: '#a8843a' });
        var mz = X.headPt(-e.x, e.y) + 0.014, ring = [];
        for (i = 0; i < 14; i++) { var a = i / 14 * TAU; ring.push([-e.x + Math.cos(a) * 0.024, e.y + Math.sin(a) * 0.024, mz - 0.004 * Math.abs(Math.cos(a))]); }
        X.add(X.tube(ring, 0.003, { closed: true, rs: 5 }), C.gold, 'head', 0.25);
        var py = m.hipY + 0.62 * m.torso, end = [-0.07, py, X.torsoPt(-0.07, py) + 0.006], ch = [];
        for (i = 0; i <= 8; i++) { var t = i / 8; ch.push([lerp(-e.x - 0.024, end[0], t), lerp(e.y - 0.006, end[1], t) - 0.07 * Math.sin(t * PI), lerp(mz - 0.006, end[2], t) + 0.02 * Math.sin(t * PI)]); }
        X.add(X.tube(ch, 0.0022, { rs: 4, w: function (t) { return [BI.head, 1 - t, BI.chest, t]; } }), C.gold, null, 0.12);
        collar(X, [[0.03, -0.014], [0.05, -0.01], [0.053, 0.03], [0.045, 0.034], [0.04, 0.02]], C.white, 0);
        var ty = m.neckY - 0.008, tz = zf + 0.05;
        X.sym(X.xf(X.lathe([[0.005, 0], [0.03, 0.04], [0.03, 0.049], [0.02, 0.053], [1e-5, 0.053]], { segs: 10, depth: 0.4 }), { p: [0.004, ty, tz], r: [0, 0, -PI / 2] }), C.gold, 'chest');
        X.add(X.xf(X.ball({ rx: 0.012, ry: 0.014, rz: 0.012, rings: 5, segs: 8 }), { p: [0, ty, tz + 0.002] }), mix(C.gold, '#000000', 0.15), 'chest');
      },
      gait: { cadence: 0.95, stride: 0.38, kneeLift: 0.32, knee: 1.1, bounce: 0.012, sway: 0.01, twist: 0.12, lean: -0.08, chin: -0.16, arms: 'lapel', armSwing: 0.55, admire: 'twirl', toe: 0.18, smile: 0.7 }
    },

    // ---------------------------------------------------------------- Bram: a big pear with a beard
    {
      id: 'bram', name: 'Bram', role: 'visitor', tag: 'The Painter',
      bio: 'Paints houses for a living and landscapes for love. Came straight from work, and it shows.',
      shape: 'Big pear', walk: 'A heavy, rolling lumber with big swinging arms.', look: 'Arms straight out, framing the picture between his hands, one eye shut.',
      es: { tag: 'El pintor', bio: 'Pinta casas para vivir y paisajes por amor. Vino directo del trabajo, y se nota.',
        shape: 'Pera grande', walk: 'Un andar pesado y bamboleante, con grandes brazadas.', look: 'Brazos estirados, encuadrando el cuadro entre las manos, con un ojo cerrado.' },
      skin: '#e3ad86', hair: '#6b3e25',
      colors: { top: C.cream, bottom: C.denim, hat: C.brick },
      build: { leg: 0.8, torso: 0.6, shape: [[0, 0.235, 0.185, 0.01], [0.3, 0.25, 0.2, 0.03], [0.68, 0.225, 0.17, 0.015], [1, 0.2, 0.12, 0]], sq: 2.4, cap: 0.055, waist: 0.3,
        neck: [0.03, 0.056], head: { rx: 0.118, ry: 0.13, rz: 0.118, taper: 0.1, sq: 2.4 }, arm: { len: 0.6, r0: 0.062, r1: 0.05, sleeve: 0.55, cuff: 0.014 }, hand: 1.25,
        legR: [0.095, 0.075, 0.062], hipGap: 0.11, trouser: 1, trouserR: 0.016, hem: 0.006, shoe: { len: 0.3, w: 0.125, h: 0.1, kind: 'boot', color: C.rust, sole: '#2f2620' } },
      face: { eyeX: 0.048, eyeY: 0.022, brow: [0.038, 0.008, -0.004], browY: 0.04, noseY: -0.008, nose: { kind: 'ball', r: 0.028, w: 1.1, h: 0.9 }, mouthY: -0.062, mouthW: 0.044, ear: 1, blush: '#e58f7a' },
      paint: {
        torso: function (P) {
          var c = this.colors, lt = mix(C.denim, '#ffffff', 0.25), r = rng(5), cols = [C.red, C.sun, C.white, C.lagoon, C.coral], i;
          P.rect(P.x(-0.135, 0.5), P.t(0.3), P.x(0.135, 0.5), P.t(0.74), c.bottom);                        // bib
          P.line([[P.x(-0.11, 0.74), P.t(0.74)], [0.5 - 0.105, P.t(1.1)]], 9, c.bottom); P.line([[P.x(0.11, 0.74), P.t(0.74)], [0.5 + 0.105, P.t(1.1)]], 9, c.bottom);
          P.line([[0.87, P.t(1.1)], [1.02, P.t(0.66)]], 9, c.bottom); P.line([[-0.02, P.t(0.66)], [0.1, P.t(0.3)]], 9, c.bottom);    // straps cross at the back
          P.line([[0.13, P.t(1.1)], [-0.02, P.t(0.66)]], 9, c.bottom); P.line([[1.02, P.t(0.66)], [0.9, P.t(0.3)]], 9, c.bottom);
          P.line([[P.x(-0.07, 0.5), P.t(0.62)], [P.x(-0.07, 0.5), P.t(0.46)], [P.x(0.07, 0.5), P.t(0.46)], [P.x(0.07, 0.5), P.t(0.62)], [P.x(-0.07, 0.5), P.t(0.62)]], 1.8, lt);
          for (i = 0; i < 26; i++) P.dot(lerp(0.3, 0.7, r()), lerp(0.04, P.t(0.72), r()), 1.5 + r() * 3.2, cols[i % 5]);
          for (i = 0; i < 6; i++) P.dot(r(), lerp(0.04, P.t(0.28), r()), 1.5 + r() * 2.5, cols[i % 5]);
        },
        arm: function (P) { P.band(P.s(0.55), P.s(0.47), mix(C.cream, '#7a6a4a', 0.25)); P.dot(0.6, P.s(0.3), 2.6, C.lagoon); P.dot(0.4, P.s(0.2), 2, C.red); },
        leg: function (P) {
          var r = rng(9), cols = [C.red, C.sun, C.white, C.lagoon, C.coral];
          P.band(0, P.s(0.93), mix(C.denim, '#ffffff', 0.25));
          for (var i = 0; i < 14; i++) P.dot(lerp(0.25, 0.75, r()), lerp(0.1, 0.9, r()), 1.2 + r() * 2.6, cols[i % 5]);
        },
        head: function (P, f) { var q = P.at(-0.056, f.eyeY - 0.036); P.dot(q[0], q[1], 3.4, C.lagoon); q = P.at(-0.066, f.eyeY - 0.05); P.dot(q[0], q[1], 1.8, C.lagoon); }
      },
      extras: function (X) {
        var m = X.m, h = m.head, c = this.colors, yb = m.hipY + 0.74 * m.torso;
        X.add(X.shell({ scale: 1.04, front: 0.3, back: -0.62, side: -0.25 }), this.hair, 'head');
        X.add(X.shell({ scale: 1.085, front: 0.62, back: 0.02, side: -0.04 }), c.hat, 'head');
        X.add(onHead(X, X.ball({ rx: 0.02, ry: 0.018, rz: 0.016, rings: 5, segs: 8 }), [0, h.ry * 0.06, -h.rz * 1.1]), c.hat, 'head');
        X.sym(onHead(X, X.ball({ rx: 0.014, ry: 0.045, rz: 0.008, rings: 5, segs: 8 }), [0.022, -h.ry * 0.2, -h.rz * 1.1], [0.2, 0, 0.45]), c.hat, 'head');
        X.add(onHead(X, X.ball({ rx: h.rx * 1.06, ry: 0.082, rz: h.rz * 0.94, taper: -0.3, rings: 9, segs: 16 }), [0, -h.ry * 0.9, 0.012]), this.hair, 'head');
        tache(X, { w: 0.052, y: 0.022, r0: 0.014, r1: 0.008, droop: 0.018, color: this.hair });
        X.add(X.tube([[-(m.earX + 0.012), m.earY + 0.022, -0.04], [-(m.earX + 0.014), m.earY + 0.014, 0.05]], 0.005, { rs: 5 }), C.sun, 'head', 0.4);
        X.add(X.tube([[-(m.earX + 0.014), m.earY + 0.013, 0.052], [-(m.earX + 0.014), m.earY + 0.01, 0.078]], function (t) { return 0.0065 * (1 - 0.5 * t); }, { rs: 5 }), C.coal, 'head', 0.4);
        X.sym(X.xf(X.ball({ rx: 0.013, ry: 0.013, rz: 0.006, rings: 4, segs: 8 }), { p: [0.108, yb, X.torsoPt(0.108, yb) + 0.004] }), C.brass, 'chest', 0.4);
        X.add(X.xf(X.ball({ rx: 0.036, ry: 0.056, rz: 0.012, sq: 3, rings: 6, segs: 10 }), { p: [0.11, m.hipY - 0.03, backZ(X, 0.11, m.hipY) - 0.01], r: [0, 0, -0.2] }), C.brick, 'hips');
      },
      gait: { cadence: 0.8, stride: 0.4, sway: 0.03, drop: 0.05, armOut: 0.26, armSwing: 0.46, elbow: 0.25, lean: 0.07, admire: 'frame', toe: 0.16, twist: 0.12, smile: 0.6 }
    },

    // ---------------------------------------------------------------- Marlow: a tower in a blazer
    {
      id: 'marlow', name: 'Marlow', role: 'guard', tag: 'Head of Security',
      bio: 'Twenty-six years on these floors without losing a single painting, and he does not plan to start tonight.',
      shape: 'Tower', walk: 'A slow patrol march, chest out, arms barely moving.', look: 'Hands behind his back, rocking on his heels, watching the room.',
      es: { tag: 'Jefe de seguridad', bio: 'Veintiséis años en estas salas sin perder un solo cuadro, y no piensa empezar esta noche.',
        shape: 'Torre', walk: 'Una marcha lenta de patrulla, pecho afuera, casi sin mover los brazos.', look: 'Manos a la espalda, meciéndose sobre los talones, vigilando la sala.' },
      skin: '#d9a47e', hair: C.silverTrim,
      colors: { top: C.oxblood, bottom: C.slate, skirt: C.oxblood, neck: null },
      build: { leg: 1.0, torso: 0.6, shape: [[0, 0.17, 0.13, 0], [0.3, 0.178, 0.145, 0.015], [0.7, 0.245, 0.175, 0.03], [1, 0.25, 0.125, 0]], sq: 2.7, cap: 0.04, waist: 0,
        neck: [0.045, 0.055], head: { rx: 0.112, ry: 0.132, rz: 0.115, taper: 0.12, sq: 2.6 }, arm: { len: 0.68, r0: 0.058, r1: 0.044, sleeve: 1, cuff: 0.012 }, hand: 1.2,
        legR: [0.08, 0.06, 0.048], hipGap: 0.085, trouser: 1, trouserR: 0.008, shoe: { len: 0.31, w: 0.115, h: 0.09, kind: 'round', color: C.black, sole: C.black },
        skirt: { from: 0.14, to: 0.86, r: 0.2, rz: 0.165, sq: 2.7, swing: 0.5 } },
      face: { eyeX: 0.046, eyeY: 0.008, eyeR: 0.85, brow: [0.04, 0.008, 0.004], browY: 0.034, noseY: -0.018, nose: { kind: 'ball', r: 0.026, w: 1.05, h: 0.95 }, mouthY: -0.074, mouthW: 0.04, ear: 1.05 },
      paint: { torso: uniformTorso, arm: uniformArm, leg: uniformLeg, skirt: uniformSkirt },
      extras: function (X) {
        var m = X.m, h = m.head, sk = this.build.skirt, yt = m.hipY - 0.12, yr = m.hipY + 0.82 * m.torso, zr = X.torsoPt(0.11, yr);
        X.add(X.shell({ scale: 1.04, front: 0.3, back: -0.5, side: -0.15 }), this.hair, 'head');
        peaked(X, { scale: 1.0, y: 0.5 });
        tache(X, { w: 0.058, y: 0.036, r0: 0.016, r1: 0.009, droop: 0.04, color: this.hair });
        X.sym(X.xf(X.ball({ rx: 0.052, ry: 0.011, rz: 0.032, sq: 3, rings: 5, segs: 12 }), { p: [m.sh.x - 0.035, m.shY + 0.016, 0], r: [0, 0, -0.16] }), C.brass, 'chest', 0.4);
        X.add(X.xf(X.lathe([[1e-5, -0.11], [0.015, -0.108], [0.017, 0], [0.024, 0.016], [0.024, 0.04], [1e-5, 0.042]], { segs: 10 }), { p: [-(sk.r + 0.014), yt, 0.02] }), C.black, 'hips');
        X.add(X.xf(X.ball({ rx: 0.022, ry: 0.04, rz: 0.014, sq: 4.5, rings: 6, segs: 10 }), { p: [0.11, yr, zr + 0.012] }), C.coal, 'chest');
        X.add(X.tube([[0.122, yr + 0.036, zr + 0.012], [0.124, yr + 0.085, zr + 0.01]], 0.003, { rs: 4 }), C.coal, 'chest', 0.3);
      },
      gait: { cadence: 0.84, stride: 0.44, sway: 0.012, twist: 0.05, armSwing: 0.3, elbow: 0.08, armOut: 0.14, lean: -0.05, chin: -0.08, admire: 'rock', knee: 0.8, smile: -0.35, headBob: 0.005 }
    },

    // ---------------------------------------------------------------- Pip: a small bell, lost in the uniform
    {
      id: 'pip', name: 'Pip', role: 'guard', tag: 'The Rookie',
      bio: 'The uniform is two sizes too big and the cap will not stay up, but nobody on the staff tries harder.',
      shape: 'Small bell', walk: 'A quick, eager scurry with both arms pumping.', look: 'Pushes the cap back up, snaps to attention, peeks round.',
      es: { tag: 'El novato', bio: 'El uniforme le queda dos tallas grande y la gorra no se queda en su lugar, pero nadie del personal se esfuerza más.',
        shape: 'Campanita', walk: 'Un correteo rápido y entusiasta, moviendo los dos brazos.', look: 'Se acomoda la gorra, se cuadra y espía alrededor.' },
      skin: '#f2cdb5', hair: '#e07a2f',
      colors: { top: C.oxblood, bottom: C.slate, skirt: C.oxblood, neck: null },
      build: { leg: 0.68, torso: 0.48, shape: [[0, 0.165, 0.13, 0], [0.35, 0.16, 0.125, 0.005], [0.75, 0.158, 0.12, 0], [1, 0.15, 0.095, 0]], sq: 2.5, cap: 0.045, waist: 0,
        neck: [0.07, 0.028], head: { rx: 0.108, ry: 0.128, rz: 0.11, taper: -0.04, sq: 2.2 }, arm: { len: 0.5, r0: 0.05, r1: 0.046, sleeve: 1.11, cuff: 0.02 }, hand: 0.95,
        legR: [0.062, 0.05, 0.046], hipGap: 0.07, trouser: 1, trouserR: 0.012, hem: 0.012, shoe: { len: 0.27, w: 0.11, h: 0.09, kind: 'round', color: C.black, sole: C.black },
        skirt: { from: 0.12, to: 0.5, r: 0.215, rz: 0.175, sq: 2.5, swing: 0.6 } },
      face: { eyeX: 0.044, eyeY: -0.006, eyeR: 1.15, brow: [0.026, 0.004, -0.004], browY: 0.036, noseY: -0.032, nose: { kind: 'ball', r: 0.014 }, mouthY: -0.07, mouthW: 0.042, ear: 1.6, blush: '#f4a08e' },
      paint: { torso: uniformTorso, arm: uniformArm, leg: uniformLeg, skirt: uniformSkirt, head: function (P, f) { freckles(P, f, '#d08e66'); } },
      extras: function (X) {
        var m = X.m, cy = m.hipY + 0.52 * m.torso, cz = X.torsoPt(0, cy) + 0.012;
        X.add(X.shell({ scale: 1.05, front: 0.34, back: -0.5, side: -0.2 }), this.hair, 'head');
        peaked(X, { scale: 1.13, y: 0.27, r: [0.06, 0, 0.1], x: 0.004 });
        X.add(X.xf(X.ball({ rx: 0.03, ry: 0.04, rz: 0.004, sq: 5, rings: 5, segs: 10 }), { p: [0, cy, cz] }), C.white, 'dangle', 0.5);
        X.add(X.xf(X.ball({ rx: 0.016, ry: 0.014, rz: 0.004, sq: 4, rings: 4, segs: 8 }), { p: [-0.006, cy + 0.012, cz + 0.003] }), C.sky, 'dangle', 0);
        X.add(X.xf(X.ball({ rx: 0.022, ry: 0.004, rz: 0.004, sq: 4, rings: 3, segs: 8 }), { p: [0, cy - 0.018, cz + 0.003] }), C.coal, 'dangle', 0);
        var sy = m.shY, pts = [[-0.012, cy + 0.04, cz], [-0.05, sy, X.torsoPt(-0.05, sy, 0.006)], [-0.045, m.neckY + 0.012, -0.005], [0, m.neckY + 0.016, -0.045], [0.045, m.neckY + 0.012, -0.005], [0.05, sy, X.torsoPt(0.05, sy, 0.006)], [0.012, cy + 0.04, cz]];
        X.add(X.tube(pts, 0.0045, { rs: 5, w: function (t) { var k = clamp(1 - Math.min(t, 1 - t) / 0.2, 0, 1); return [BI.dangle, k, BI.chest, 1 - k]; } }), C.lagoon, null, 0.4);
        X.pivot('dangle', [0, m.neckY, cz], m.neckY - cy);
      },
      gait: { cadence: 1.22, stride: 0.36, bounce: 0.022, sway: 0.012, armSwing: 0.6, elbow: 0.8, twist: 0.14, lean: 0.08, admire: 'cap', chin: -0.2, smile: 0.8 }
    }
  ];

  WP.MUSEUM_MODELS.forEach(function (d) { if (d.colors.neck === null) delete d.colors.neck; });
})();
