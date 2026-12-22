/*
 * Wet Paint: what the guards wear (WP.GUARDWEAR). Six outfits, any of them on either guard. An outfit is clothes and
 * nothing else: the wearer's body, size, face, walk, speed and eyesight come from cast.js and heist.js and never look at it.
 *
 * Whatever they wear, both sides of a chase have to know a guard on sight, so dressGuard() puts the same three things on
 * every outfit: the oxblood armband, the brass badge on the chest and the torch on the hip. No visitor has any of them.
 *
 *   WP.GUARDWEAR               the list: { id, name, line, es: { name, line }, later }. `later` marks the ones meant to be
 *                              unlocked or bought one day. There is no shop yet: here everything can be worn
 *   WP.dressGuard(id, me)      `me` (a guard from cast.js) in that outfit, as an entry for castMember(); no such id = the uniform
 *   WP.guardWear()             the outfit the guards wear in this browser ('wetpaint:guard')
 *
 * An outfit: colors, build, face as in cast.js; paint (torso, arm, leg, head) and wear(X, me) add the clothes; under: true
 * says a helmet covers the hair. All our own designs: no real unit's badges, no hero anyone else has drawn.
 */
(function () {
  'use strict';
  var WP = window.WP, K = WP.TAILOR, C = WP.CASTPAL, mix = WP.Figure.mix, PI = Math.PI, TAU = PI * 2;
  var onHead = K.onHead, hat = K.hat, specs = K.specs, buttons = K.buttons, strap = K.strap, ring = K.ring, tail = K.tail, bob = K.bob, lump = K.lump, rng = K.rng, lerp = K.lerp;
  var BOOT = { kind: 'boot', color: C.rubber, sole: '#15161a', w: 0.15 }, SHOE = { color: C.rubber, sole: '#15161a' };

  // ------------------------------------------------------------------ on every outfit
  function armband(P) { P.band(P.s(0.44), P.s(0.27), C.ox); P.band(P.s(0.29), P.s(0.265), C.brass); P.band(P.s(0.445), P.s(0.42), C.brass); }
  function badge(X, pad) { var b = X.on(0.76, 0.42, pad || 0.034); X.add(X.cling(X.xf(X.ball({ rx: 0.026, ry: 0.032, rz: 0.009, rings: 6, segs: 10 }), { p: b, r: [-0.5, 0.42, 0] })), C.brass, null, 0.6); }
  function torch(X, a) {                             // on the belt
    var q = X.on(0.545, a, 0.055); X.add(X.cling(X.xf(X.lathe([[0.001, -0.075], [0.019, -0.074], [0.019, 0.025], [0.03, 0.045], [0.031, 0.068], [0.001, 0.07]], { segs: 12 }), { p: q })), C.rubber, null, 0.7);
    X.add(X.cling(X.xf(X.lathe([[0.026, 0], [0.027, 0.003], [0.001, 0.004]], { segs: 12 }), { p: [q[0], q[1] + 0.07, q[2]] })), C.yellow, null, 0);
  }

  // ------------------------------------------------------------------ shared pieces
  function belt(X, y, w, color, buckle, pad) {
    strap(X, [[y, -PI], [y, -PI / 2], [y, 0], [y, PI / 2], [y, PI]], w, color, pad || 0.03);
    X.add(X.cling(X.xf(X.ball({ rx: 0.036, ry: 0.028, rz: 0.012, sq: 4, rings: 6, segs: 10 }), { p: [0, y, X.torsoPt(0, y, (pad || 0.03) + 0.02)] })), buckle, null, 0.6);
  }
  // a box on the body: pouches, packs, cards. a = angle round, s = half sizes [across, up, out]
  function box(X, y, a, pad, s, color, sq) { return X.add(X.cling(X.xf(X.ball({ rx: s[0], ry: s[1], rz: s[2], sq: sq || 4, rings: 7, segs: 12 }), { p: X.on(y, a, pad), r: [0, a, 0] })), color, null, 0.7); }
  function tie(X, color, y0, pad) {
    tail(X, 0.872, y0, 0, 0.03, color, 0, pad || 0.018);
    X.add(X.cling(X.xf(X.ball({ rx: 0.024, ry: 0.021, rz: 0.018, sq: 2.6, rings: 6, segs: 9 }), { p: [0, 0.874, X.torsoPt(0, 0.874, (pad || 0.018) + 0.006)] })), mix(color, '#000000', 0.18), null, 0.6);
  }
  function collar(X, color) { ring(X, -0.03, 0.021, color, { a0: 0.2, a1: TAU - 0.2, n: 24, rs: 7 }); }
  // blotches in three colours, for the field kit: big enough to read as camouflage from across a room
  function camo(P, v0, v1, n, seed, px) {
    var r = rng(seed), cols = [C.mossDark, C.earth, C.sand], i, k;
    P.clip(function () { for (i = 0; i < n; i++) { var u = (i + r()) / n, v = lerp(v0, v1, (i * 0.618 + 0.25 * r()) % 1), d = r() * PI, col = cols[i % 3]; for (k = -1; k <= 1; k++) P.dot(u + k * Math.cos(d) * px * 0.8 / P.r.w * P.k, v + k * Math.sin(d) * px * 0.55 / P.r.h * P.k, px * (k ? 0.62 : 0.8) * (0.8 + 0.4 * r()), col); } });
  }

  var LIST = WP.GUARDWEAR = [];
  function outfit(id, later, en, es, o) { o.id = id; o.later = later; o.name = en[0]; o.line = en[1]; o.es = { name: es[0], line: es[1] }; LIST.push(o); }

  outfit('uniform', false,
    ['Uniform', 'Slate wool, an oxblood collar and brass buttons polished on Sundays. Comes with the job.'],
    ['Uniforme', 'Lana pizarra, cuello granate y botones de latón que se pulen los domingos. Viene con el puesto.'], {
      colors: { top: C.slate, bottom: C.slateDark, sleeve: C.slate, leg: C.slateDark },
      build: { trouser: 1, trouserR: 0.013, arm: { cuff: 0.0125 }, shoe: SHOE },
      paint: { arm: function (P) { P.band(P.s(1), P.s(0.86), C.ox); P.band(P.s(0.87), P.s(0.845), C.brass); }, leg: function (P) { P.rect(0.7, 0, 0.8, 1, C.ox); } },
      wear: function (X, me) {
        // a tunic, belted, with a stand-up collar
        var reg = X.region(300, 130, C.slate), P = reg.P, c = C.slateDark;
        P.band(0, 0.035, c);
        P.line([[0.42, 0], [0.44, 0.8]], 1.6, c); P.line([[0.58, 0], [0.56, 0.8]], 1.6, c); P.band(0.8, 0.815, c); P.dot(0.44, 0.36, 2.6, C.brass); P.dot(0.56, 0.36, 2.6, C.brass);
        [[0.1, 1], [0.9, -1]].forEach(function (q) { P.rect(q[0] - 0.045, 0.2, q[0] + 0.045, 0.215, c); P.rect(q[0] - 0.045, 0.24, q[0] + 0.045, 0.34, mix(C.slate, '#000000', 0.1)); });       // pockets
        X.add(X.layer({ y0: function (a) { return 0.33 + 0.02 * Math.cos(a); }, y1: X.round.join - 0.03, a0: 0.03, a1: TAU - 0.03, hang: 0.55, rings: 11, segs: 30, pad: function (k) { return 0.02 + 0.012 * (1 - k); } }), reg.r);
        ring(X, -0.035, 0.026, C.ox, { a0: 0.16, a1: TAU - 0.16, n: 24, rs: 7 });
        belt(X, 0.545, 0.021, C.rubber, C.brass);
        X.sym(X.cling(X.xf(X.ball({ rx: 0.05, ry: 0.014, rz: 0.036, rings: 6, segs: 10 }), { p: X.on(0.845, PI / 2, -0.012), r: [0, 0, -0.75] })), C.ox, null, 0.7);                     // epaulettes
        me.buttons[1].forEach(function (x) { buttons(X, me.buttons[0], x, C.brass, me.buttons[2]); });
        // a peaked cap: band, crown, peak, badge
        var y = me.cap.y, r = me.cap.r || [-0.07, 0, 0], h = X.m.head, yy = h.cy + y, rr = X.headRx(yy);
        hat(X, y, [[1.0, -0.012], [1.035, 0], [1.035, 0.044], [1.0, 0.05]], C.oxDark, { r: r });
        hat(X, y, [[1.0, 0.04], [1.2, 0.07], [1.26, 0.092], [1.2, 0.116], [0.7, 0.13], [0.02, 0.134]], C.ox, { r: r });
        X.add(X.xf(X.ball({ rx: rr * 0.86, ry: 0.01, rz: 0.1, rings: 6, segs: 16 }), { p: [0, yy + 0.005, h.cz + rr * 0.86], r: [0.3, 0, 0] }), C.rubber, 'head');
        X.add(X.xf(X.ball({ rx: 0.024, ry: 0.029, rz: 0.01, rings: 6, segs: 10 }), { p: [0, yy + 0.072, h.cz + rr * 1.16], r: [-0.25, 0, 0] }), C.brass, 'head', 0.7);
      }
    });

  outfit('desk', true,
    ['Front desk', 'A knitted vest, a green eyeshade and the keys to every cupboard. Nobody gets past without signing in.'],
    ['Recepción', 'Chaleco de punto, visera verde y las llaves de todos los armarios. Nadie pasa sin firmar.'], {
      colors: { top: C.shirt, sleeve: C.shirt, bottom: C.greyDark, leg: C.greyDark },
      build: { waist: 0.36, trouser: 1, trouserR: 0.012, arm: { sleeve: 0.54, cuff: 0.02 }, shoe: { color: C.bark, sole: C.rubber } },
      paint: {
        torso: function (P) { P.band(P.y(0.5), P.y(0.905), C.shirt); P.line([[0.5, P.y(0.5)], [0.5, P.y(0.9)]], 1.4, mix(C.shirt, '#3b4050', 0.3)); },
        arm: function (P) { P.band(P.s(0.54), P.s(0.5), mix(C.shirt, '#3b4050', 0.18)); }, leg: function (P) { P.line([[0.5, 0], [0.5, 1]], 1.4, mix(C.greyDark, '#000000', 0.25)); }
      },
      wear: function (X) {
        // the vest: ribbed hem, a deep V and a cable down each side
        var v = X.region(300, 120, C.wine), P = v.P, i, k; P.band(0, 0.09, mix(C.wine, '#000000', 0.2)); for (i = 0; i < 44; i++) P.rect(i / 44, 0, i / 44 + 0.007, 0.09, mix(C.wine, '#ffffff', 0.12));
        [0.13, 0.3, 0.5, 0.7, 0.87].forEach(function (u) { for (k = 0; k < 9; k++) { P.line([[u - 0.012, 0.12 + k * 0.098], [u + 0.012, 0.17 + k * 0.098]], 1.8, mix(C.wine, '#ffffff', 0.2)); P.line([[u + 0.012, 0.12 + k * 0.098], [u - 0.012, 0.17 + k * 0.098]], 1.8, mix(C.wine, '#000000', 0.2)); } });
        P.rect(0, 0, 0.012, 1, mix(C.wine, '#ffffff', 0.14)); P.rect(0.988, 0, 1, 1, mix(C.wine, '#ffffff', 0.14));
        X.add(X.layer({ y0: 0.4, y1: 0.85, a0: function (q) { return Math.max(0.004, (q - 0.5) * 0.95); }, a1: function (q) { return TAU - Math.max(0.004, (q - 0.5) * 0.95); }, hang: 0.5, rings: 14, segs: 32, pad: 0.022 }), v.r);
        collar(X, C.white); tie(X, C.mustard, 0.7, 0.012);
        // the pass on its cord, and a pencil
        strap(X, [[0.875, 0.85], [0.8, 0.5], [0.655, 0.26]], 0.006, C.teal, 0.032); strap(X, [[0.875, -0.85], [0.8, -0.35], [0.655, 0.2]], 0.006, C.teal, 0.032);
        box(X, 0.61, 0.23, 0.034, [0.036, 0.046, 0.007], C.white); box(X, 0.622, 0.21, 0.041, [0.013, 0.016, 0.004], C.slate, 2.4); box(X, 0.585, 0.24, 0.041, [0.024, 0.005, 0.003], C.ox);
        // keys on the hip away from the torch
        var side = this.side, q = X.on(0.5, -side * 0.62, 0.05); X.add(X.cling(X.xf(X.tube([[0.024, 0, 0], [0, 0.024, 0], [-0.024, 0, 0], [0, -0.024, 0]], 0.005, { rs: 5, closed: true }), { p: q, r: [0, -side * 0.62, 0] })), C.brass, null, 0.4);
        [-0.42, 0, 0.42].forEach(function (t, n) { X.add(X.cling(X.xf(X.ball({ rx: 0.0085, ry: 0.034, rz: 0.005, sq: 3, rings: 6, segs: 8 }), { p: [q[0] + Math.sin(t) * 0.05, q[1] - 0.02 - Math.cos(t) * 0.034, q[2] + 0.004], r: [0, 0, t] })), n % 2 ? C.silver : C.brass, null, 0.5); });
        // the eyeshade: a band and a wide green peak
        var h = X.m.head, yy = h.cy + 0.098, rr = X.headRx(yy);
        hat(X, 0.098, [[1.04, -0.016], [1.1, -0.01], [1.1, 0.016], [1.03, 0.022]], C.bottle, { r: [-0.1, 0, 0] });
        X.add(X.xf(X.ball({ rx: rr * 1.02, ry: 0.009, rz: 0.13, rings: 6, segs: 18 }), { p: [0, yy + 0.004, h.cz + rr * 0.9], r: [0.26, 0, 0] }), mix(C.bottle, '#7fe0a0', 0.4), 'head');
      }
    });

  outfit('tactical', true,
    ['Tactical team', 'Helmet, goggles and nine pouches. Seven of them hold snacks.'],
    ['Táctico', 'Casco, gafas y nueve bolsillos. Siete llevan algo de picar.'], {
      under: true,
      colors: { top: C.night, sleeve: C.night, bottom: C.night, leg: C.night, hand: C.rubber },
      build: { trouser: 1, trouserR: 0.018, arm: { cuff: 0.016 }, shoe: BOOT },
      paint: {
        arm: function (P) { P.band(P.s(1), P.s(0.93), C.rubber); P.dot(0, P.s(0.54), 8, C.greyDark); P.dot(1, P.s(0.54), 8, C.greyDark); },
        leg: function (P) { P.rect(0.28, P.s(0.62), 0.72, P.s(0.4), C.greyDark); P.rect(0.34, P.s(0.57), 0.66, P.s(0.45), mix(C.greyDark, '#ffffff', 0.15)); P.band(P.s(0.55), P.s(0.52), C.rubber); }
      },
      wear: function (X) {
        // the plate vest: two shoulder straps, stitched loops, a square chest
        var dark = C.nightDark, v = X.region(300, 110, dark), P = v.P, i; for (i = 1; i < 6; i++) P.band(i / 6 - 0.011, i / 6 + 0.011, mix(dark, '#ffffff', 0.13)); for (i = 0; i < 30; i++) P.rect(i / 30, 0.12, i / 30 + 0.004, 0.88, mix(dark, '#000000', 0.35));
        P.rect(0.38, 0.56, 0.62, 0.83, C.greyDark); P.rect(0.39, 0.58, 0.61, 0.81, C.night);       // the panel on the back
        X.add(X.layer({ y0: 0.47, y1: function (a) { return 0.79 - 0.05 * Math.pow(Math.sin(a), 4); }, rings: 9, segs: 32, pad: function (k) { return 0.03 + 0.012 * Math.sin(k * PI); } }), v.r);
        [1, -1].forEach(function (k) { strap(X, [[0.77, k * 0.55], [0.87, k * 0.72], [0.895, k * 1.5], [0.87, k * 2.4], [0.77, k * 2.6]], 0.026, dark, 0.014); });
        belt(X, 0.462, 0.022, C.rubber, C.greyDark, 0.034);
        [-0.62, -0.31, 0, 0.31, 0.62].forEach(function (a) { box(X, 0.555, a, 0.052, [0.042, 0.047, 0.024], C.greyDark); box(X, 0.585, a, 0.062, [0.044, 0.018, 0.02], mix(C.greyDark, '#ffffff', 0.12)); });
        [2.5, 2.95, -2.95, -2.5].forEach(function (a) { box(X, 0.55, a, 0.052, [0.05, 0.05, 0.024], C.greyDark); });
        ring(X, -0.02, 0.03, C.nightDark, { rs: 8 });
        // the radio on the shoulder
        box(X, 0.79, -0.5, 0.05, [0.022, 0.036, 0.016], C.rubber); X.add(X.cling(X.tube([X.on(0.82, -0.52, 0.05), X.on(0.9, -0.62, 0.055)], 0.006, { rs: 5 })), C.rubber, null, 0.5);
        // the helmet: a shell with the face left open, a rim, and goggles pushed up
        var h = X.m.head, g = h.cy + 0.13, n = 24, pts = [], j;
        bob(X, { front: 0.082, down: -0.045, pad: 0.046, part: 0.44, steep: 3 }, C.night);
        for (j = 0; j < n; j++) { var a = j / n * TAU - PI; pts.push(X.on(g - 0.02 * (1 - Math.cos(a)) / 2, a, 0.05)); }
        X.add(X.tube(pts, 0.015, { rs: 6, closed: true }), C.rubber, 'head', 0.4);
        [1, -1].forEach(function (k) { var q = X.on(g + 0.006, k * 0.36, 0.055); X.add(X.xf(X.ball({ rx: 0.062, ry: 0.043, rz: 0.026, sq: 2.8, rings: 7, segs: 14 }), { p: q, r: [-0.5, k * 0.36, 0] }), C.rubber, 'head', 0.7); q = X.on(g + 0.008, k * 0.36, 0.07); X.add(X.xf(X.ball({ rx: 0.047, ry: 0.029, rz: 0.018, sq: 2.6, rings: 7, segs: 12 }), { p: q, r: [-0.5, k * 0.36, 0] }), C.turquoise, 'head', 0.3); });
      }
    });

  outfit('soldier', true,
    ['Field kit', 'Woodland camouflage, worn indoors, in front of white walls. It has not helped yet.'],
    ['De campaña', 'Camuflaje de bosque, bajo techo y delante de paredes blancas. Todavía no ha servido de nada.'], {
      colors: { top: C.sand, sleeve: C.moss, bottom: C.moss, leg: C.moss },
      build: { trouser: 0.9, trouserR: 0.02, arm: { cuff: 0.016 }, shoe: { kind: 'boot', color: C.bark, sole: C.rubber, w: 0.15 } },
      paint: {
        torso: function (P) { P.band(P.y(0.4), P.y(0.905), C.sand); }, arm: function (P) { camo(P, 0, 1, 15, 5, 9); P.band(P.s(1), P.s(0.95), C.mossDark); }, leg: function (P) { camo(P, 0, 1, 16, 9, 9); }
      },
      wear: function (X) {
        // the jacket: open at the neck, four flapped pockets
        var j = X.region(300, 130, C.moss), P = j.P; camo(P, 0, 1, 66, 3, 10); P.rect(0, 0, 0.013, 1, C.mossDark); P.rect(0.987, 0, 1, 1, C.mossDark); P.band(0, 0.03, C.mossDark);
        X.add(X.layer({ y0: function (a) { return 0.34 + 0.02 * Math.cos(a); }, y1: 0.87, a0: function (k) { return Math.max(0.01, (k - 0.62) * 0.95); }, a1: function (k) { return TAU - Math.max(0.01, (k - 0.62) * 0.95); }, hang: 0.55, rings: 13, segs: 32, pad: function (k) { return 0.022 + 0.01 * (1 - k); } }), j.r);
        [1, -1].forEach(function (k) { [[0.7, 0.4, 0.034, 0.036], [0.44, 0.5, 0.046, 0.034]].forEach(function (q) { if (q[0] > 0.6 && k > 0) return; box(X, q[0], k * q[1], q[2], [0.05, q[3], 0.012], C.moss); box(X, q[0] + q[3] * 0.8, k * q[1], q[2] + 0.004, [0.053, 0.013, 0.013], C.mossDark); }); });
        belt(X, 0.545, 0.022, C.sand, C.brass, 0.036);
        // tags on a chain
        strap(X, [[0.885, 0.7], [0.83, 0.22], [0.765, 0.03]], 0.0045, C.silver, 0.014); strap(X, [[0.885, -0.7], [0.83, -0.22], [0.765, -0.03]], 0.0045, C.silver, 0.014);
        X.add(X.cling(X.xf(X.ball({ rx: 0.014, ry: 0.022, rz: 0.004, sq: 2.6, rings: 5, segs: 9 }), { p: X.on(0.742, 0.02, 0.026), r: [-0.4, 0, 0.12] })), C.silver, null, 0.5);
        // the pack, with a blanket rolled on top
        box(X, 0.66, PI, 0.085, [0.17, 0.145, 0.075], C.moss, 3.4); box(X, 0.745, PI, 0.096, [0.175, 0.06, 0.077], C.mossDark, 3.2); box(X, 0.6, PI, 0.155, [0.1, 0.06, 0.026], C.mossDark, 3.6);
        [1, -1].forEach(function (k) { box(X, 0.69, PI + k * 0.24, 0.166, [0.011, 0.05, 0.012], C.sand); strap(X, [[0.6, k * 1.25], [0.76, k * 0.86], [0.87, k * 0.98], [0.895, k * 1.7], [0.84, k * 2.5]], 0.02, C.mossDark, 0.034); });
        var b = X.on(0.86, PI, 0.09); X.add(X.cling(X.xf(X.ball({ rx: 0.2, ry: 0.056, rz: 0.056, sq: 3, rings: 8, segs: 14 }), { p: b })), C.sand, null, 0.8);
        [1, -1].forEach(function (k) { X.add(X.cling(X.xf(X.ball({ rx: 0.013, ry: 0.061, rz: 0.061, sq: 2.6, rings: 7, segs: 12 }), { p: [b[0] + k * 0.1, b[1], b[2]] })), C.bark, null, 0.5); });
        // a beret pulled down over one ear
        var h = X.m.head, rr = X.headRx(h.cy + 0.115);
        hat(X, 0.105, [[1.03, -0.01], [1.07, 0], [1.07, 0.018], [1.03, 0.026]], C.oxDark, { r: [-0.08, 0, 0.06] });
        X.add(X.xf(X.warp(X.ball({ rx: rr * 1.36, ry: 0.09, rz: rr * 1.26, rings: 9, segs: 22 }), function (x, y, z) { return [x, y - (x < 0 ? 0.9 * x * x : 0), z]; }), { p: [-0.022, h.cy + 0.156, h.cz - 0.012], r: [-0.06, 0, 0.15] }), C.ox, 'head');
        X.add(X.xf(X.ball({ rx: 0.02, ry: 0.024, rz: 0.008, rings: 6, segs: 10 }), { p: [0.075, h.cy + 0.158, h.cz + rr * 1.17], r: [-0.2, 0.35, 0] }), C.brass, 'head', 0.6);
      }
    });

  outfit('bodyguard', true,
    ['Bodyguard', 'Black suit, dark glasses, one curly wire. Treats every painting like a visiting president.'],
    ['Guardaespaldas', 'Traje negro, gafas oscuras y un cable en espiral. Trata cada cuadro como a un presidente de visita.'], {
      colors: { top: C.white, sleeve: C.nightDark, bottom: C.nightDark, leg: C.nightDark },
      build: { trouser: 1, trouserR: 0.012, arm: { cuff: 0.014 }, shoe: { color: '#17181c', sole: C.ink } },
      paint: {
        torso: function (P) { P.band(P.y(0.4), P.y(0.905), C.white); P.line([[0.5, P.y(0.5)], [0.5, P.y(0.9)]], 1.2, C.silver); }, arm: function (P) { P.band(P.s(1), P.s(0.95), C.white); }, leg: function (P) { P.line([[0.5, 0], [0.5, 1]], 1.4, '#0f1115'); }
      },
      wear: function (X) {
        var d = C.nightDark, lap = C.night, j = X.region(300, 130, d), P = j.P;
        P.poly([[0, 0.42], [0.04, 0.66], [0.062, 0.7], [0.052, 0.76], [0.06, 1], [0, 1]], lap); P.poly([[1, 0.42], [0.96, 0.66], [0.938, 0.7], [0.948, 0.76], [0.94, 1], [1, 1]], lap);                  // lapels
        P.line([[0.04, 0.6], [0.062, 0.7], [0.052, 0.76]], 1.4, C.grey); P.line([[0.96, 0.6], [0.938, 0.7], [0.948, 0.76]], 1.4, C.grey);
        [0.11, 0.89].forEach(function (u) { P.rect(u - 0.045, 0.27, u + 0.045, 0.31, lap); }); P.line([[0.5, 0], [0.5, 0.95]], 1.4, '#0f1115');
        X.add(X.layer({ y0: function (a) { return 0.33 + 0.05 * Math.pow(Math.max(0, Math.cos(a)), 6); }, y1: 0.878, a0: function (k) { return 0.004 + Math.max(0, k - 0.42) * 0.62; }, a1: function (k) { return TAU - 0.004 - Math.max(0, k - 0.42) * 0.62; }, hang: 0.6, rings: 13, segs: 32, pad: function (k) { return 0.024 + 0.008 * (1 - k); } }), j.r);
        collar(X, C.white); tie(X, C.ink, 0.6, 0.014); buttons(X, [0.545, 0.475], 0, C.ink, 0.014);
        // dark glasses
        specs(X, { rx: 0.05, ry: 0.037, r: 0.0085, color: '#17181c', pad: 0.036 });
        var e = X.m.eye; [1, -1].forEach(function (k) { X.add(X.xf(X.ball({ rx: 0.05, ry: 0.037, rz: 0.011, sq: 2.3, rings: 8, segs: 16 }), { p: [k * e.x, e.y, X.headPt(e.x, e.y) + 0.036], r: [-0.05, k * 0.34, 0] }), '#17181c', 'head', 0.3); X.add(X.xf(X.ball({ rx: 0.014, ry: 0.0055, rz: 0.003, rings: 5, segs: 8 }), { p: [k * e.x - 0.016, e.y + 0.014, X.headPt(e.x, e.y) + 0.0475 + k * 0.006], r: [0, k * 0.34, 0.6] }), C.greyDark, 'head', 0); });
        // the wire from ear to collar
        var h = X.m.head, pts = [], i; for (i = 0; i <= 46; i++) { var t = i / 46, y = lerp(h.cy - 0.035, X.round.join - 0.01, t), q = X.on(y, -1.5 - 0.25 * t, 0.016 + 0.009 * Math.sin(i * 1.25)); pts.push([q[0], y, q[2] + 0.011 * Math.cos(i * 1.25)]); }
        X.add(X.tube(pts, 0.0048, { rs: 5 }), C.white, 'head', 0.4); X.add(X.xf(X.ball({ rx: 0.013, ry: 0.018, rz: 0.016, rings: 6, segs: 8 }), { p: X.on(h.cy - 0.025, -1.5, 0.016) }), C.white, 'head', 0.5);
      }
    });

  outfit('hero', true,
    ['Captain Frame', 'A cape, a mask and a gold frame on the chest. Nobody asked for this, and everyone feels safer.'],
    ['Capitán Marco', 'Capa, antifaz y un marco dorado en el pecho. Nadie lo pidió, y todos se sienten más seguros.'], {
      colors: { top: C.jade, sleeve: C.jade, bottom: C.plum, leg: C.jade, sock: C.gold, sockTop: 0.62, hand: C.gold },
      build: { waist: 0.27, trouser: 0, arm: { cuff: 0.004 }, shoe: { kind: 'boot', color: C.gold, sole: C.mustardDark, w: 0.15 } },
      face: { brow: undefined },
      paint: {
        torso: function (P) {
          var y0 = 0.62, y1 = 0.8, w = 0.095, m = 0.71, i;
          function q(x0, a, x1, b, col) { P.poly([P.at(x0, a), P.at(x1, a), P.at(x1, b), P.at(x0, b)], col); }
          q(-w - 0.007, y0 - 0.007, w + 0.007, y1 + 0.007, C.jadeDark); q(-w, y0, w, y1, C.gold); q(-w + 0.02, y0 + 0.02, w - 0.02, y1 - 0.02, C.mustardDark); q(-w + 0.027, y0 + 0.027, w - 0.027, y1 - 0.027, C.cream);
          // in the frame, a watching eye
          var top = [], bot = []; for (i = 0; i <= 12; i++) { var t = i / 12 * 2 - 1; top.push(P.at(t * 0.054, m + 0.03 * (1 - t * t))); bot.unshift(P.at(t * 0.054, m - 0.026 * (1 - t * t))); }
          P.poly(top.concat(bot), C.plum); var c = P.at(0, m + 0.002); P.dot(c[0], c[1], 5.2, C.gold); P.dot(c[0], c[1], 2.8, C.ink);
        },
        arm: function (P) { P.band(P.s(1), P.s(0.66), C.gold); P.band(P.s(0.69), P.s(0.64), C.mustardDark); }, leg: function (P) { P.band(P.s(0.65), P.s(0.6), C.mustardDark); },
        // the mask, painted on under the eyes so the ink beads stand out on it
        head: function (P, f) {
          var up = [], low = [], i, a, q, eye = Math.abs(P.at(f.eyeX, f.eyeY)[0] - 0.5) * TAU;       // eye: how far round the head each eye sits
          for (i = -30; i <= 30; i++) { a = i / 30 * 1.9; q = Math.abs(a); up.push([0.5 + a / TAU, P.y(f.eyeY + (q < 1 ? 0.043 - 0.016 * Math.exp(-q * q * 60) - 0.024 * q * q : 0.019))]); low.unshift([0.5 + a / TAU, P.y(f.eyeY - Math.max(0.004, 0.044 * (1 - Math.pow((q - eye) / 0.5, 2))))]); }
          P.poly(up.concat(low), C.gold);
        }
      },
      wear: function (X) {
        belt(X, 0.5, 0.022, C.gold, C.plum, 0.012);
        // the cape: hangs from the shoulders, clear of the arms, and spreads in folds towards the hem
        var c = X.region(260, 130, C.plum), i; for (i = 0; i < 9; i++) c.P.line([[(i + 0.5) / 9, 0], [0.5 + ((i + 0.5) / 9 - 0.5) * 0.9, 0.9]], 2.4, C.plumDark); c.P.band(0, 0.045, C.gold);
        X.add(X.layer({ y0: function (a) { return 0.2 + 0.02 * Math.cos(a * 2); }, y1: 0.885, a0: function (k) { return 1.95 - 0.95 * Math.pow(k, 5); }, a1: function (k) { return TAU - 1.95 + 0.95 * Math.pow(k, 5); }, hang: 1, rings: 14, segs: 36, pad: function (k, a) { return 0.03 + (1 - k) * (0.075 + 0.026 * Math.sin(a * 9)); } }), c.r);
        ring(X, -0.028, 0.024, C.gold, { rs: 8, dip: 0.015 });
        X.add(X.cling(X.xf(X.ball({ rx: 0.03, ry: 0.03, rz: 0.014, sq: 3.4, rings: 6, segs: 10 }), { p: [0, 0.852, X.torsoPt(0, 0.852, 0.03)], r: [-0.4, 0, PI / 4] })), C.plum, null, 0.6);
        X.sym(X.xf(X.ball({ rx: 0.012, ry: 0.05, rz: 0.03, rings: 6, segs: 8 }), { p: onArm(X, 0.86), r: [0, 0, 0.5] }), C.gold, 'foreL', 0.6);                                                       // a fin on each gauntlet
      }
    });
  function onArm(X, k) { var a = X.arm([X.m.sh.x, lerp(X.m.sh.y || X.m.elbowY, X.m.wristY, k), X.m.sh.z]); return [a[0] + 0.062, a[1], a[2]]; }

  // ------------------------------------------------------------------ putting one on
  function find(id) { return LIST.filter(function (o) { return o.id === id; })[0]; }
  WP.dressGuard = function (id, me) {
    var o = find(id) || LIST[0], p = o.paint || {}, face = {}, k;
    for (k in me.face) face[k] = me.face[k];
    return {
      shape: me.shape, skin: me.skin, hair: me.hairCol, gait: me.gait, colors: o.colors, build: o.build, face: face,
      paint: { torso: p.torso, arm: function (P) { if (p.arm) p.arm(P); armband(P); }, leg: p.leg, head: function (P, f) { if (me.skinMarks) me.skinMarks(P, f); if (p.head) p.head(P, f); } },
      extras: function (X) { me.hair(X, o.under); o.side = me.belt > 0 ? 1 : -1; o.wear(X, me); me.trim && me.trim(X); badge(X, o.badge); torch(X, me.belt); }
    };
  };
  WP.guardWear = function () { var id = null; try { id = localStorage.getItem('wetpaint:guard'); } catch (e) {} return find(id) ? id : LIST[0].id; };
})();
