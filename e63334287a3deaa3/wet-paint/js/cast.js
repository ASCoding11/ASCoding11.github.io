/*
 * Wet Paint: the cast (WP.CAST). Four visitors and two guards, everyone in the museum. Each one is the round base body
 * (basebody.js) with its own colours, face, hair, clothes and walk. The four visitors are a fixed set: every museum, every
 * day, is full of a dozen exact doubles of each, and a thief is one more copy: only what they do gives them away.
 * Don't add a fifth lightly: the fewer looks there are, the better everybody hides. (Six spares are in sparecast.js.)
 *
 *   WP.CAST                       the list, in line-up order: { id, name, role: 'visitor' | 'guard', tag, bio, walk, look, es, make() }
 *   WP.castMember(id, wear)       a full description for WP.Figure.create(), on the body shape saved on basebody.html.
 *                                 wear: a guard's outfit, from guardwear.js (the museum uniform if left out)
 *   WP.castShape()                that saved shape (or the standard one)
 *   WP.TAILOR                     the helpers below, for guardwear.js and sparecast.js
 *
 * An entry's `make()` gives the changes to the base body:
 *   shape    small differences in size: metres added to the base shape's numbers (height, belly, head)
 *   skin, hair, colors, face, paint, extras, gait     as in figure.js; `build` is merged over the base body's
 *
 * CLOTHES are layers of cloth over the ball (X.layer), hats sit on the head's own outline (hat(), below), and anything
 * laid on the body bends with it (X.cling). Heights are metres on the standard body: hem of a coat 0.33, widest part of
 * the belly 0.585, where the head meets the body 0.90, eyes 1.05, crown 1.24. y() below scales them to another body.
 *
 * Every name, face, outfit and line here is our own.
 */
(function () {
  'use strict';
  var WP = window.WP = window.WP || {}, Fig = WP.Figure, BASE = WP.BASE;
  var PI = Math.PI, TAU = PI * 2, mix = Fig.mix;
  function lerp(a, b, k) { return a + (b - a) * k; }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function rng(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; var t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  // the cast's palette: every colour anyone wears is named here
  var C = {
    white: '#f7f3ea', cream: '#efe3c8', ink: '#2a2730', coal: '#3a3740', slate: '#4e5463', slateDark: '#3b4050', ox: '#8e2f3a', oxDark: '#6c2330', brass: '#d9a93f',
    olive: '#6f7a3e', oliveDark: '#565f30', khaki: '#c4ab74', khakiDark: '#a28a57', sage: '#96ac84', bark: '#6b4a32', leather: '#94603a',
    plum: '#6b2f63', plumDark: '#54234e', turquoise: '#25a6a1', peach: '#f6c4a4', pearl: '#f8f1e4', gold: '#e2b23e', lips: '#c4314b',
    mustard: '#d9a035', mustardDark: '#b98326', wine: '#7d2b3f', bottle: '#2f6b4c', denim: '#4a6ea8', denimDark: '#38568a', straw: '#ecc774', strawDark: '#cfa350',
    check: '#d8453b', welly: '#3f8a52', orange: '#f0822e', violet: '#6a4bb0', teal: '#1f8f8a', tealDark: '#17716d', mint: '#bfe3d3',
    yellow: '#f6c52e', yellowDark: '#d9a51c', navy: '#2d3f6b', pink: '#f3a6b4', pinkPale: '#fbdfe0', flour: '#fffdf6', grey: '#8b8d97', greyDark: '#6d6f7a',
    tartan: '#b5303c', lilac: '#b7a0dc', lilacDark: '#967cc2', rose: '#e86a86', silver: '#d3d6dd', rubber: '#26282e', brown: '#4d3222', shirt: '#c6dae8', night: '#333947', nightDark: '#22262f', moss: '#6d7a45', mossDark: '#4b5631', earth: '#7d6547', sand: '#bfae80', jade: '#1e8a6e', jadeDark: '#14604c', chestnut: '#8a4a28', ginger: '#c96a2c', raven: '#231f29', copper: '#a8432a'
  };
  WP.CASTPAL = C;

  // ------------------------------------------------------------------ shared pieces
  // The clothes, hair and faces below are measured on a body 0.75 m wide with a head 0.44 m wide (the base body's first
  // size). DRAWN holds those halves: onHead() and castMember() bring everything down or up to the body in use.
  var DRAWN = { belly: 0.375, head: 0.22 };
  // a part placed on the head: p is metres from the middle of the head on the body it was drawn for
  function onHead(X, part, p, r, s) { var h = X.m.head, k = h.ry / 0.2215, w = h.rx / 0.2215; s = s === undefined ? [1, 1, 1] : typeof s === 'number' ? [s, s, s] : s; return X.xf(part, { p: [p[0] * w, h.cy + p[1] * k, h.cz + p[2] * w], r: r, s: [s[0] * w, s[1] * k, s[2] * w] }); }
  // hat: a turned shape sat on the head at height h (metres above the middle of the head). prof is [radius / head radius there, y]
  function hat(X, h, prof, color, o) {
    o = o || {}; var y0 = X.m.head.cy + h, rr = X.headRx(y0), p = X.lathe(prof.map(function (q) { return [q[0] * rr, q[1]]; }), { segs: o.segs || 24, depth: o.depth || 0.98 });
    if (o.warp) X.warp(p, o.warp);
    return X.add(X.xf(p, { p: [o.x || 0, y0, X.m.head.cz + (o.z || 0)], r: o.r || [0, 0, 0] }), color, 'head', o.ow);
  }
  // a lumpy ball: hair, wool, fluff
  function lump(X, o, seed, amp, f) {
    var r = rng(seed), a = [r() * 9, r() * 9, r() * 9];
    return X.warp(X.ball(o), function (x, y, z) { var l = Math.sqrt(x * x + y * y + z * z) || 1, u = x / l * f, v = y / l * f, w = z / l * f, n = 1 + amp * (Math.sin(u * 2.1 + a[0]) * Math.cos(v * 2.7 + a[1]) + 0.6 * Math.sin(w * 3.1 + a[2] + u)); return [x * n, y * n, z * n]; });
  }
  // glasses: two rims that follow the face, a bridge, and arms back to the sides of the head
  function specs(X, o) {
    var e = X.m.eye, n = 16, pad = o.pad || 0.02, h = X.m.head, y0 = e.y + (o.y || 0);
    function z(x, y) { var lim = X.headRx(y) * 0.92; return X.headPt(clamp(x, -lim, lim), y) + pad; }
    [1, -1].forEach(function (k) {
      var pts = [];
      for (var i = 0; i < n; i++) { var a = i / n * TAU, c = Math.cos(a), sn = Math.sin(a), x = k * (e.x + c * o.rx), y = y0 + sn * (o.half && sn > 0 ? o.ry * 0.12 : o.ry); pts.push([x, y, z(x, y)]); }
      X.add(X.tube(pts, o.r, { closed: true, rs: 5 }), o.color, 'head', 0.3);
    });
    var bx = e.x - o.rx;
    X.add(X.tube([[-bx, y0, z(bx, y0)], [0, y0 + 0.008, z(0, y0) + 0.002], [bx, y0, z(bx, y0)]], o.r, { rs: 5 }), o.color, 'head', 0.3);
    var xs = e.x + o.rx, q = X.on(y0 + 0.004, 1.62, 0.008);
    X.sym(X.tube([[xs, y0, z(xs, y0)], X.on(y0 + 0.002, 1.12, 0.014), q], o.r * 0.9, { rs: 5 }), o.color, 'head', 0.3);
  }
  // moustache: one half drawn out from under the nose, mirrored. droop lets it hang, curl turns the tip up
  function tache(X, o) {
    var pts = [], i;
    for (i = 0; i <= 8; i++) { var t = i / 8, x = 0.004 + t * o.w, y = X.m.mouthY + o.y - (o.droop || 0) * t * t + (o.curl || 0) * Math.pow(t, 3.2); pts.push([x, y, X.headPt(x, y) + o.r0 * 0.5]); }
    X.sym(X.tube(pts, function (t) { return lerp(o.r0, o.r1, Math.pow(t, 1.3)); }, { rs: 7 }), o.color, 'head', 0.6);
  }
  // a beard: hair laid on the lower face, from ear to ear, leaving the mouth clear
  function beard(X, o) {
    var h = X.m.head, my = X.m.mouthY, w = o.w || 1.32;
    return X.add(X.layer({ a0: -w, a1: w, rings: 7, segs: 26,
      y1: function (a) { var k = Math.abs(a) / w; return lerp(my + (o.lip || 0.026), h.cy + (o.ear || 0.05), Math.pow(k, 1.5)); },
      y0: function (a) { var k = Math.abs(a) / w; return lerp(my - o.len, h.cy - 0.0, Math.pow(k, 2.2)) + 0.008 * Math.sin(a * (o.waves || 15)); },
      pad: function (k, a) { var q = Math.abs(a) / w; return (o.pad || 0.045) * Math.sin(Math.min(1, k * 1.05 + 0.32) * PI * 0.72 + 0.2) * (1 - 0.65 * q * q) + 0.006 * Math.sin(a * (o.waves || 15) + k * 5) * (1 - q); } }), o.color, null, 0.8);
  }
  // buttons down a line on the body: x metres left of centre
  function buttons(X, ys, x, color, r) { ys.forEach(function (y) { X.add(X.cling(X.xf(X.ball({ rx: r || 0.013, ry: r || 0.013, rz: 0.007, rings: 5, segs: 8 }), { p: [x, y, X.torsoPt(x, y, 0.026)], r: [y < X.round.wide ? 0.3 : -0.35, Math.asin(clamp(x / X.headRx(y), -1, 1)), 0] })), color, null, 0.45); }); }
  // a strap: a flat band over the body through these [height, angle] points
  function strap(X, pts, w, color, pad) {
    var P = [], i, j, n = 7;
    for (i = 0; i < pts.length - 1; i++) for (j = 0; j < n; j++) { var k = j / n; P.push(X.on(lerp(pts[i][0], pts[i + 1][0], k), lerp(pts[i][1], pts[i + 1][1], k), pad || 0.012)); }
    P.push(X.on(pts[pts.length - 1][0], pts[pts.length - 1][1], pad || 0.012));
    return X.add(X.cling(X.tube(P, w, { rs: 6 })), color, null, 0.5);
  }
  // a ring of cloth where the head meets the body: collars, scarves, ruffs. r = how thick, dy = up or down from the join
  function ring(X, dy, r, color, o) {
    o = o || {}; var P = [], n = o.n || 26, i, a0 = o.a0 === undefined ? -PI : o.a0, a1 = o.a1 === undefined ? PI : o.a1, shut = o.a0 === undefined;
    for (i = 0; i < n + (shut ? 0 : 1); i++) { var a = lerp(a0, a1, i / n), y = X.round.join + dy - (o.dip || 0) * Math.pow(0.5 + 0.5 * Math.cos(a), 2); P.push(X.on(y, a, (o.pad === undefined ? r * 0.4 : o.pad))); }
    return X.add(X.cling(X.tube(P, typeof r === 'function' ? r : o.lumps ? function (t) { return r * (1 + 0.14 * Math.sin(t * o.lumps * TAU) + 0.08 * Math.sin(t * o.lumps * 2.3 * TAU + 1)); } : r, { rs: o.rs || 8, closed: shut })), color, null, o.ow);
  }
  // a scarf's or a tie's hanging end: a flat strip lying on the belly
  function tail(X, y0, y1, a, w, r, tilt, pad) {
    var rings = [], i; for (i = 0; i <= 8; i++) { var k = i / 8, y = lerp(y1, y0, k), q = X.on(y, a + (tilt || 0) * (1 - k), pad || 0.014); rings.push({ x: q[0], y: y, z: q[2], rx: w * (i === 0 ? 0.92 : 1), rz: 0.011, v: k }); }
    rings.unshift({ x: rings[0].x, y: y1 - 0.004, z: rings[0].z, rx: 1e-5, rz: 1e-5, v: 0 });
    return X.add(X.cling(X.loft(rings, 10)), r, null, 0.7);
  }
  // hair that covers the back and sides of the head, down to `down` metres below the middle of it, with a hairline over the brow
  function bob(X, o, color) {
    var h = X.m.head;
    return X.add(X.layer({ rings: 14, segs: 30,
      y1: function () { return h.cy + h.ry - 0.0004; },
      y0: function (a) { var k = (1 - Math.cos(a)) / 2; return h.cy + lerp(o.front, o.down, Math.min(1, Math.pow(k / (o.part || 0.42), o.steep || 3))) + (o.wave || 0) * Math.sin(a * 9); },
      pad: function (k, a) { return (o.pad || 0.02) + (o.fall || 0) * Math.pow(1 - k, 1.5) * Math.min(1, (1 - Math.cos(a))); } }), color, o.stiff === false ? null : 'head', o.ow);
  }
  WP.TAILOR = { lerp: lerp, clamp: clamp, rng: rng, onHead: onHead, hat: hat, lump: lump, specs: specs, tache: tache, beard: beard, buttons: buttons, strap: strap, ring: ring, tail: tail, bob: bob, add: add };

  // ------------------------------------------------------------------ the cast
  var CAST = WP.CAST = [];
  function add(id, name, role, words, es, make) { CAST.push({ id: id, name: name, role: role, tag: words[0], bio: words[1], walk: words[2], look: words[3], es: { tag: es[0], bio: es[1], walk: es[2], look: es[3] }, make: make }); }

  add('fenwick', 'Fenwick', 'visitor',
    ['The Birdwatcher', 'Came in for the heron in the landscape room and has now identified every bird in the building. There are thirty-one.', 'Slow and careful, as if something might fly off.', 'Leans in, sure that he saw a wing move.'],
    ['El observador de aves', 'Entró por la garza de la sala de paisajes y ya identificó todas las aves del edificio. Son treinta y una.', 'Lento y con cuidado, como si algo fuera a salir volando.', 'Se inclina, seguro de que vio moverse un ala.'],
    function () {
      return {
        shape: { height: 0.02 }, skin: '#efc3a0', hair: C.ginger, colors: { top: C.sage, bottom: C.bark, leg: C.cream, sock: C.cream },
        build: { trouser: 0.5, trouserR: 0.012, shoe: { color: C.leather, sole: C.brown, kind: 'boot' } },
        face: { eyeR: 1.45, eyeX: 0.07, brow: [0.062, 0.011, 0.004], browY: 0.066, browCol: C.ginger, nose: { kind: 'ball', r: 0.036, w: 1.05 }, noseCol: '#dd8a68', noseY: -0.032, mouthY: -0.092, mouthW: 0.07, blush: '#f09a7c' },
        paint: { torso: function (P) { P.vstripes(46, mix(C.sage, '#000000', 0.09), 0.4, P.y(0.42), P.y(0.905)); P.band(P.y(0.4), P.y(0.425), C.leather); }, arm: function (P) { P.band(P.s(1), P.s(0.9), mix(C.sage, '#000000', 0.2)); } },
        extras: function (X) {
          beard(X, { len: 0.075, color: C.ginger, pad: 0.06, waves: 17 }); tache(X, { w: 0.075, y: 0.026, r0: 0.02, r1: 0.007, droop: 0.022, color: C.ginger });
          bob(X, { front: 0.13, down: -0.05, pad: 0.014, part: 0.35 }, C.ginger);
          // a wide-brimmed field hat, dipped at the front, with a cord and a feather
          hat(X, 0.112, [[0.98, 0], [1.62, -0.012], [1.66, -0.004], [1.6, 0.008], [1.06, 0.022], [1.0, 0.07], [0.92, 0.125], [0.7, 0.152], [0.02, 0.158]], C.olive, { segs: 28, r: [0.04, 0, 0.03], warp: function (x, y, z) { var l = Math.sqrt(x * x + z * z); return [x, y + (l > 0.24 ? -0.03 * Math.cos(Math.atan2(x, z) * 2) * (l - 0.24) / 0.1 : 0), z]; } });
          hat(X, 0.137, [[1.075, 0], [1.1, 0.008], [1.09, 0.026], [1.06, 0.032]], C.bark, { r: [0.04, 0, 0.03] });
          X.add(onHead(X, X.ball({ rx: 0.016, ry: 0.085, rz: 0.006, rings: 8, segs: 8 }), [0.205, 0.215, 0.03], [0.15, 0, -0.5]), C.turquoise, 'head', 0.7);
          // the field vest: open at the front, four pockets
          var v = X.region(300, 110, C.khaki), P = v.P;
          P.band(0, 0.05, C.khakiDark); P.rect(0, 0, 0.012, 1, C.khakiDark); P.rect(0.988, 0, 1, 1, C.khakiDark);
          [0.075, 0.925].forEach(function (u) { [[0.16, 0.42], [0.6, 0.78]].forEach(function (q) { P.rect(u - 0.045, q[0], u + 0.045, q[1], mix(C.khaki, '#ffffff', 0.18)); P.rect(u - 0.05, q[1] - 0.03, u + 0.05, q[1] + 0.035, C.khakiDark); P.dot(u, q[1], 1.8, C.brass); }); });
          P.band(0.8, 0.825, C.khakiDark); P.line([[0.5, 0.05], [0.5, 0.8]], 1.6, C.khakiDark); P.rect(0.42, 0.3, 0.58, 0.6, mix(C.khaki, '#ffffff', 0.14)); P.rect(0.415, 0.55, 0.585, 0.62, C.khakiDark); P.dot(0.5, 0.585, 2.2, C.brass);        // the back: a yoke, a seam and a map pocket
          X.add(X.layer({ y0: 0.4, y1: 0.86, a0: function (k) { return 0.42 - 0.12 * k; }, a1: function (k) { return TAU - 0.42 + 0.12 * k; }, hang: 0.5, rings: 9, segs: 30, pad: function (k) { return 0.026; } }), v.r);
          // binoculars on a strap round the neck
          X.pivot('dangle', X.on(0.86, 0, 0.02), 0.2);
          strap(X, [[0.9, 1.6], [0.885, 0.8], [0.79, 0.16]], 0.007, C.ink, 0.034); strap(X, [[0.9, -1.6], [0.885, -0.8], [0.79, -0.16]], 0.007, C.ink, 0.034);
          var bz = X.torsoPt(0, 0.735, 0.045);
          [1, -1].forEach(function (k) { X.add(X.cling(X.xf(X.lathe([[0.001, 0], [0.034, 0.001], [0.036, 0.05], [0.028, 0.06], [0.026, 0.092], [0.022, 0.094], [0.001, 0.094]], { segs: 12 }), { p: [k * 0.037, 0.69, bz], r: [0.1, 0, k * 0.08] })), C.rubber, null, 0.7); X.add(X.cling(X.xf(X.lathe([[0.027, 0], [0.034, 0.004], [0.034, 0.016], [0.027, 0.02]], { segs: 10 }), { p: [k * 0.0395, 0.722, bz + 0.003], r: [0.1, 0, k * 0.08] })), C.brass, null, 0.3); });
          X.add(X.cling(X.xf(X.ball({ rx: 0.022, ry: 0.012, rz: 0.012, rings: 5, segs: 8 }), { p: [0, 0.745, bz] })), C.brass, null, 0.5);
        },
        gait: { cadence: 1.35, stride: 0.46, sway: 0.022, admire: 'lean', smile: 0.4, toe: 0.16 }
      };
    });

  add('juniper', 'Juniper', 'visitor',
    ['The Gardener', 'Waters the courtyard on Thursdays and stays for the still lifes. Has notes on how those flowers were arranged.', 'Big, cheerful stomps. Wellies do not do quiet.', 'Hands on her hips, sizing up the flowers.'],
    ['La jardinera', 'Riega el patio los jueves y se queda por las naturalezas muertas. Tiene opiniones sobre cómo pusieron esas flores.', 'Pisotones grandes y alegres. Las botas de agua no saben ir en silencio.', 'Manos en la cintura, evaluando las flores.'],
    function () {
      return {
        shape: { height: -0.03 }, skin: '#f6d0ae', hair: C.copper, colors: { top: C.check, bottom: C.denim, sleeve: C.check, leg: C.denim },
        build: { waist: 0.4, trouser: 1, trouserR: 0.014, arm: { sleeve: 0.62, cuff: 0.016 }, shoe: { color: C.welly, sole: C.cream, kind: 'boot', w: 0.16 } },
        face: { eyeR: 1.7, eyeX: 0.08, lash: 0.018, brow: [0.045, 0.007, 0.002], browY: 0.068, browCol: C.copper, nose: { kind: 'ball', r: 0.024 }, noseCol: '#ea9070', noseY: -0.03, mouthY: -0.084, mouthW: 0.1, blush: '#f5917a' },
        paint: {
          torso: function (P) { gingham(P, P.y(0.6), P.y(0.905), 26, 7); var yb = P.y(0.62); P.band(yb - 0.012, yb, C.denimDark); P.rect(0.375, yb - 0.05, 0.625, P.y(0.83), C.denim); P.rect(0.44, P.y(0.67), 0.56, P.y(0.76), C.denimDark); P.rect(0.45, P.y(0.678), 0.55, P.y(0.748), mix(C.denim, '#ffffff', 0.14)); P.line([[0.5, P.y(0.6)], [0.5, 0]], 1.4, C.denimDark); },
          arm: function (P) { gingham(P, P.s(0.6), 1, 5, 5); },
          leg: function (P) { P.line([[0.75, 0], [0.75, 1]], 1.4, C.denimDark); },
          head: function (P, f) { freckles(P, f, '#cf8458'); }
        },
        extras: function (X) {
          var h = X.m.head;
          bob(X, { front: 0.115, down: -0.06, pad: 0.018, part: 0.4 }, C.copper);
          // plaits over the shoulders
          [1, -1].forEach(function (k) {
            for (var i = 0; i < 6; i++) { var y = h.cy - 0.075 - i * 0.047, a = k * lerp(1.28, 0.72, i / 5); X.add(X.cling(X.xf(X.ball({ rx: 0.036 - i * 0.0015, ry: 0.031, rz: 0.03, rings: 6, segs: 9 }), { p: X.on(y, a, 0.03), r: [0, a, i % 2 ? 0.35 : -0.35] })), C.copper, null, 0.7); }
            X.add(X.cling(X.xf(X.ball({ rx: 0.022, ry: 0.014, rz: 0.022, rings: 5, segs: 8 }), { p: X.on(h.cy - 0.352, k * 0.69, 0.03) })), C.yellow, null, 0.6);
            X.add(X.cling(X.xf(X.ball({ rx: 0.026, ry: 0.034, rz: 0.022, rings: 6, segs: 8 }), { p: X.on(h.cy - 0.385, k * 0.67, 0.03) })), C.copper, null, 0.7);
          });
          // sun hat: wide straw brim, a red band and a daisy
          var b = X.region(150, 60, C.straw); b.P.hstripes(0, 1, 12, C.strawDark, 0.22);
          hat(X, 0.105, [[0.98, 0], [1.72, -0.028], [1.76, -0.02], [1.7, -0.008], [1.05, 0.022], [1.02, 0.08], [0.9, 0.13], [0.6, 0.156], [0.02, 0.162]], b.r, { segs: 28, r: [-0.13, 0, 0], z: -0.015, warp: function (x, y, z) { var l = Math.sqrt(x * x + z * z); return [x, y + (l > 0.24 ? 0.014 * Math.sin(Math.atan2(x, z) * 5) * (l - 0.24) / 0.12 : 0), z]; } });
          hat(X, 0.13, [[1.07, -0.004], [1.1, 0.004], [1.09, 0.032], [1.05, 0.038]], C.check, { r: [-0.13, 0, 0], z: -0.015 });
          for (var i = 0; i < 6; i++) { var t = i / 6 * TAU; X.add(onHead(X, X.ball({ rx: 0.02, ry: 0.02, rz: 0.008, rings: 5, segs: 7 }), [0.115 + Math.cos(t) * 0.026, 0.158 + Math.sin(t) * 0.026, 0.188], [0, 0.5, 0]), C.white, 'head', 0.4); }
          X.add(onHead(X, X.ball({ rx: 0.016, ry: 0.016, rz: 0.012, rings: 5, segs: 8 }), [0.117, 0.158, 0.196], [0, 0.5, 0]), C.yellow, 'head', 0.4);
          // dungaree straps and brass buttons
          strap(X, [[0.815, 0.36], [0.89, 0.5], [0.905, 1.0]], 0.017, C.denim, 0.008); strap(X, [[0.815, -0.36], [0.89, -0.5], [0.905, -1.0]], 0.017, C.denim, 0.008);
          strap(X, [[0.905, 1.0], [0.88, 2.2], [0.6, 2.95]], 0.017, C.denim, 0.008); strap(X, [[0.905, -1.0], [0.88, -2.2], [0.6, -2.95]], 0.017, C.denim, 0.008);
          [1, -1].forEach(function (k) { X.add(X.cling(X.xf(X.ball({ rx: 0.018, ry: 0.018, rz: 0.008, rings: 5, segs: 9 }), { p: X.on(0.808, k * 0.355, 0.022), r: [-0.6, k * 0.35, 0] })), C.brass, null, 0.5); });
        },
        gait: { cadence: 1.8, stride: 0.6, knee: 1.15, kneeLift: 0.2, bounce: 0.02, sway: 0.03, armSwing: 0.7, admire: 'hips', smile: 0.85, toe: 0.26 }
      };
    });

  add('umberto', 'Umberto', 'visitor',
    ['The Football Fan', 'Came to town for the match, got the date wrong by a week, and decided to see the sights. Go Harbour Rovers.', 'Swaggers like they won. They did not play.', 'Throws his arms up at a good one. Goal.'],
    ['El hincha', 'Vino a la ciudad por el partido, se equivocó de semana y decidió hacer turismo. Vamos, Harbour Rovers.', 'Camina como si hubieran ganado. No jugaron.', 'Levanta los brazos ante uno bueno. Gol.'],
    function () {
      return {
        shape: { height: 0.05, belly: 0.01 }, skin: '#dba67c', hair: C.brown, colors: { top: C.white, bottom: C.navy, sleeve: C.white, leg: C.navy },
        build: { trouser: 1, trouserR: 0.014, arm: { cuff: 0.012 }, shoe: { color: C.grey, sole: C.white } },
        face: { eyeR: 1.45, eyeX: 0.078, brow: [0.075, 0.015, 0.002], browY: 0.058, browCol: C.brown, nose: { kind: 'ball', r: 0.038, h: 1.1 }, noseCol: '#c97a55', noseY: -0.03, mouthY: -0.1, mouthW: 0.09, blush: '#dd7f5f' },
        paint: { torso: function (P) { P.band(P.y(0.4), P.y(0.905), C.white); }, arm: function (P) { P.band(P.s(1), P.s(0.92), C.teal); P.band(P.s(0.86), P.s(0.82), C.teal); }, leg: function (P) { P.line([[0.75, 0], [0.75, 1]], 1.4, mix(C.navy, '#000000', 0.3)); } },
        extras: function (X) {
          var h = X.m.head, i;
          bob(X, { front: 0.12, down: -0.04, pad: 0.014, part: 0.4 }, C.brown);
          tache(X, { w: 0.088, y: 0.028, r0: 0.023, r1: 0.006, droop: 0.01, curl: 0.016, color: C.brown });
          // bobble hat
          var k = X.region(140, 70, C.teal); k.P.band(0.28, 0.44, C.white); k.P.band(0.62, 0.76, C.white); k.P.vstripes(26, mix(C.teal, '#000000', 0.12), 0.3, 0, 0.2);
          hat(X, 0.075, [[1.02, -0.004], [1.07, 0.004], [1.07, 0.044], [1.045, 0.052], [1.02, 0.09], [0.9, 0.15], [0.6, 0.195], [0.02, 0.212]], k.r, { r: [-0.08, 0, 0] });
          X.add(onHead(X, lump(X, { rx: 0.066, ry: 0.066, rz: 0.066, rings: 9, segs: 14 }, 4, 0.07, 6), [0, 0.32, -0.028]), C.white, 'head');
          // a padded gilet, quilted in rows
          var g = X.region(300, 120, C.orange); g.P.rect(0, 0, 0.012, 1, mix(C.orange, '#000000', 0.25)); g.P.rect(0.988, 0, 1, 1, mix(C.orange, '#000000', 0.25)); for (i = 1; i < 6; i++) g.P.band(i / 6 - 0.012, i / 6 + 0.012, mix(C.orange, '#000000', 0.2));
          X.add(X.layer({ y0: 0.4, y1: 0.87, a0: function (q) { return 0.24 + 0.1 * q; }, a1: function (q) { return TAU - 0.24 - 0.1 * q; }, hang: 0.5, rings: 24, segs: 28, pad: function (q) { return 0.016 + 0.026 * Math.sqrt(Math.abs(Math.sin(q * 6 * PI))); } }), g.r);
          // the scarf: wound once, both ends down the front
          var sc = X.region(60, 160, C.white); sc.P.hstripes(0, 1, 7, C.teal, 0.5);
          ring(X, -0.03, 0.043, C.teal, { rs: 9, lumps: 3 });
          tail(X, 0.875, 0.5, 0.2, 0.05, sc.r, 0.14, 0.05); tail(X, 0.875, 0.6, -0.12, 0.05, sc.r, -0.16, 0.05);
          X.add(X.cling(X.xf(X.ball({ rx: 0.062, ry: 0.05, rz: 0.036, rings: 7, segs: 12 }), { p: X.on(0.862, 0.08, 0.036) })), C.teal, null, 0.8);
        },
        gait: { cadence: 1.5, stride: 0.56, sway: 0.05, twist: 0.2, armOut: 0.16, armSwing: 0.55, chin: -0.05, admire: 'goal', smile: 0.75, toe: 0.3 }
      };
    });

  add('beata', 'Beata', 'visitor',
    ['The Knitter', 'Eleven grandchildren, eleven jumpers a winter. Studies the abstract room for patterns and drops the occasional stitch.', 'A shuffle, with her bag swinging.', 'Nose nearly on the canvas, counting stitches.'],
    ['La tejedora', 'Once nietos, once suéteres cada invierno. Estudia la sala abstracta en busca de patrones y se le escapa algún punto.', 'Arrastra los pies y el bolso se balancea.', 'La nariz casi en el lienzo, contando puntos.'],
    function () {
      return {
        shape: { height: -0.08, belly: 0.005 }, skin: '#f0c9ac', hair: C.silver, colors: { top: C.rose, bottom: C.rose, sleeve: C.lilac, leg: C.cream, skirt: C.rose, sock: C.cream },
        build: { trouser: 0, arm: { cuff: 0.018 }, skirt: { from: 0.36, to: 0.13, r: 0.43, rz: 0.42, curve: 0.7, swing: 0.7 }, shoe: { color: C.bark, sole: C.brown } },
        face: { eyeR: 1.35, eyeX: 0.076, brow: [0.045, 0.008, 0.004], browY: 0.082, browCol: C.silver, nose: { kind: 'ball', r: 0.028 }, noseCol: '#e59880', noseY: -0.036, mouthY: -0.09, mouthW: 0.075, blush: '#f29a90' },
        paint: {
          torso: function (P) { flowers(P, 0.1, P.y(0.9), 40, 3); }, skirt: function (P) { flowers(P, 0, 1, 34, 7); P.band(0, 0.05, C.white); },
          arm: function (P) { cable(P, 6); P.band(P.s(1), P.s(0.92), C.lilacDark); }
        },
        extras: function (X) {
          var h = X.m.head, i;
          bob(X, { front: 0.125, down: -0.05, pad: 0.026, part: 0.46, steep: 2.4, wave: 0.004 }, C.silver);
          // a big bun with the needles kept in it
          X.add(onHead(X, lump(X, { rx: 0.115, ry: 0.1, rz: 0.105, rings: 11, segs: 18 }, 12, 0.045, 4), [0, 0.235, -0.09]), C.silver, 'head');
          [1, -1].forEach(function (k) { X.add(onHead(X, X.tube([[-k * 0.15, 0.17, -0.06], [k * 0.2, 0.35, -0.12]], 0.0085, { rs: 6 }), [0, 0, 0]), C.bottle, 'head', 0.6); X.add(onHead(X, X.ball({ rx: 0.02, ry: 0.02, rz: 0.02, rings: 6, segs: 8 }), [k * 0.21, 0.355, -0.122]), C.yellow, 'head', 0.6); });
          specs(X, { rx: 0.062, ry: 0.058, r: 0.009, color: C.ox, pad: 0.028 });
          // a chunky cardigan
          var c = X.region(300, 120, C.lilac); cable(c.P, 40); c.P.band(0, 0.08, C.lilacDark); c.P.rect(0, 0, 0.02, 1, C.lilacDark); c.P.rect(0.98, 0, 1, 1, C.lilacDark); [0.1, 0.9].forEach(function (u) { c.P.rect(u - 0.05, 0.18, u + 0.05, 0.4, mix(C.lilac, '#ffffff', 0.12)); c.P.rect(u - 0.05, 0.36, u + 0.05, 0.4, C.lilacDark); });
          X.add(X.layer({ y0: 0.4, y1: 0.875, a0: function (k) { return 0.3 + 0.08 * k; }, a1: function (k) { return TAU - 0.3 - 0.08 * k; }, hang: 0.6, rings: 10, segs: 30, pad: 0.03 }), c.r);
          ring(X, -0.04, 0.026, C.lilacDark, { a0: 0.42, a1: TAU - 0.42, n: 24 });
          // the knitting bag, on her left arm
          var o = X.arm([X.m.sh.x, lerp(X.m.elbowY, X.m.wristY, 0.55), X.m.sh.z]); X.pivot('bag', o, 0.18);
          X.add(X.xf(X.tube([[-0.06, -0.15, 0], [-0.05, -0.04, 0], [0, 0.012, 0], [0.05, -0.04, 0], [0.06, -0.15, 0]], 0.009, { rs: 6 }), { p: o, r: [0, PI / 2, 0] }), C.leather, 'bag', 0.6);
          var bg = X.region(70, 50, C.teal); flowers(bg.P, 0, 1, 7, 5);
          X.add(X.xf(X.ball({ rx: 0.1, ry: 0.078, rz: 0.06, sq: 2.7, rings: 8, segs: 16 }), { p: [o[0], o[1] - 0.2, o[2]], r: [0, PI / 2, 0] }), bg.r, 'bag');
          X.add(X.xf(lump(X, { rx: 0.05, ry: 0.045, rz: 0.045, rings: 7, segs: 10 }, 2, 0.05, 6), { p: [o[0], o[1] - 0.125, o[2] + 0.028] }), C.rose, 'bag', 0.7);
        },
        gait: { cadence: 1.7, stride: 0.34, sway: 0.018, stoop: 0.12, armSwing: 0.3, elbow: 0.6, admire: 'squint', smile: 0.65, toe: 0.14 }
      };
    });

  // The two guards: the face, the hair and the walk are theirs, the clothes come from guardwear.js. `hair(X, under)` puts their
  // hair on, less anything that would poke through a helmet; `trim` is what they wear whatever the outfit; belt is the side the torch hangs.
  add('hobbs', 'Chief Hobbs', 'guard',
    ['Head of Security', 'Has walked these rooms every night for twenty-six years and knows every creak in the floor. New creaks make him suspicious.', 'Slow, heavy, and never the way you expect.', 'Feet planted, thumbs in his belt, watching the people and not the paintings.'],
    ['Jefe de seguridad', 'Recorre estas salas cada noche desde hace veintiséis años y conoce cada crujido del suelo. Los crujidos nuevos le dan mala espina.', 'Lento, pesado y nunca por donde esperas.', 'Pies plantados, pulgares en el cinturón, mirando a la gente y no a los cuadros.'],
    function (wear) {
      return WP.dressGuard(wear, {
        shape: { height: 0.08, belly: 0.015 }, skin: '#e7b592', hairCol: C.grey, belt: -1.15, cap: { y: 0.12 }, buttons: [[0.8, 0.71, 0.625, 0.46], [0.075, -0.075], 0.0145],
        face: { eyeR: 1.3, eyeX: 0.072, brow: [0.078, 0.016, -0.007], browY: 0.052, browCol: C.grey, nose: { kind: 'ball', r: 0.04, h: 0.95 }, noseCol: '#cf7c5e', noseY: -0.03, mouthY: -0.108, mouthW: 0.06, blush: '#dc8468' },
        hair: function (X) { bob(X, { front: 0.12, down: -0.05, pad: 0.012, part: 0.42 }, C.grey); },
        trim: function (X) { tache(X, { w: 0.098, y: 0.034, r0: 0.033, r1: 0.014, droop: 0.05, color: C.grey }); },
        gait: { cadence: 1.25, stride: 0.52, sway: 0.045, drop: 0.05, lean: -0.02, armOut: 0.12, armSwing: 0.3, admire: 'belt', smile: -0.2, toe: 0.28 }
      });
    });

  add('vale', 'Officer Vale', 'guard',
    ['The Night Shift', 'First month on the job and already has three theories about the missing teaspoons. One of them is good.', 'Fast and springy, and suddenly round the corner.', 'Up on her toes to see over everyone.'],
    ['El turno de noche', 'Lleva un mes en el puesto y ya tiene tres teorías sobre las cucharitas perdidas. Una es buena.', 'Rápida y ligera, y de pronto a la vuelta de la esquina.', 'De puntillas para ver por encima de todos.'],
    function (wear) {
      return WP.dressGuard(wear, {
        shape: { height: 0.01, belly: -0.015 }, skin: '#c98c62', hairCol: C.copper, belt: 1.15, cap: { y: 0.11, r: [-0.12, 0, 0.09] }, buttons: [[0.8, 0.72, 0.64, 0.46], [0.03], 0.0135],
        face: { eyeR: 1.65, eyeX: 0.078, lash: 0.016, brow: [0.052, 0.009, -0.004], browY: 0.062, browCol: C.copper, nose: { kind: 'ball', r: 0.025 }, noseCol: '#b06a45', noseY: -0.032, mouthY: -0.086, mouthW: 0.075, blush: '#c96a4c' },
        skinMarks: function (P, f) { freckles(P, f, '#8f5636'); },
        hair: function (X, under) {
          var i, r = rng(21);
          bob(X, { front: 0.12, down: -0.05, pad: under ? 0.012 : 0.02, part: 0.42 }, C.copper);
          for (i = 0; i < 17; i++) { var up = i % 2, a = lerp(1.2, TAU - 1.2, i / 16), q = 0.05 + 0.024 * r(), y = 0.03 * (r() - 0.5), z = 0.012 * r(); if (under && up) continue; X.add(X.xf(lump(X, { rx: q, ry: q * 0.95, rz: q * 0.9, rings: 7, segs: 10 }, i + 3, 0.09, 4), { p: X.on(X.m.head.cy + (up ? 0.062 : under ? -0.055 : -0.03) + y, a, 0.03 + z) }), C.copper, 'head', 0.7); }
        },
        gait: { cadence: 2.0, stride: 0.56, bounce: 0.022, sway: 0.02, armSwing: 0.65, elbow: 0.45, lean: 0.05, admire: 'tiptoe', smile: 0.35 }
      });
    });

  // ------------------------------------------------------------------ patterns
  function gingham(P, v0, v1, nu, nv) { var c = P.c; c.save(); c.globalAlpha = 0.45; P.band(v0, v1, C.white); P.vstripes(nu, C.white, 0.5, v0, v1); P.hstripes(v0, v1, nv, C.white, 0.5); c.restore(); }
  function flowers(P, v0, v1, n, seed) { var r = rng(seed), i, k; for (i = 0; i < n; i++) { var u = (i + 0.3 + 0.5 * r()) / n, v = lerp(v0, v1, (i * 0.618 + 0.2 * r()) % 1), px = 2.6, col = i % 3 ? C.white : C.yellow; for (k = 0; k < 5; k++) { var a = k / 5 * TAU; P.dot(u + Math.cos(a) * px * 0.95 / P.r.w * P.k, v + Math.sin(a) * px * 0.95 / P.r.h * P.k, px * 0.72, col); } P.dot(u, v, px * 0.6, i % 3 ? C.yellow : C.ox); } }
  function cable(P, n) { var d = C.lilacDark; for (var i = 0; i < n; i++) { var u = (i + 0.5) / n; if (i % 2) P.rect(u - 0.12 / n, 0, u + 0.12 / n, 1, mix(C.lilac, d, 0.55)); else for (var j = 0; j < 9; j++) P.line([[u - 0.28 / n, j / 9 + 0.015], [u + 0.28 / n, j / 9 + 0.09]], 1.5, mix(C.lilac, d, 0.8)); } }
  function freckles(P, f, col) { var r = rng(11); for (var i = 0; i < 14; i++) { var k = i % 2 ? 1 : -1, q = P.at(k * (0.05 + r() * 0.075), f.eyeY - 0.045 - r() * 0.04); P.dot(q[0], q[1], 1.3, col); } }

  // ------------------------------------------------------------------ putting one together
  WP.castShape = function () {
    var out = {}, k, saved; for (k in BASE.SHAPE) out[k] = BASE.SHAPE[k];
    try { saved = JSON.parse(localStorage.getItem('wetpaint:baseshape') || 'null'); } catch (e) {}
    if (saved && saved.v === BASE.VERSION) for (k in BASE.SHAPE) if (typeof saved[k] === 'number' && isFinite(saved[k])) out[k] = clamp(saved[k], BASE.RANGE[k][0], BASE.RANGE[k][1]);
    return out;
  };
  var made = {};
  WP.castMember = function (id, wear) {
    var key = wear ? id + '-' + wear : id; if (made[key]) return made[key];
    var e = CAST.filter(function (c) { return c.id === id; })[0]; if (!e) return null;
    var o = e.make(wear), shape = WP.castShape(), k; for (k in o.shape || {}) shape[k] += o.shape[k];
    var d = BASE.base(shape, 'cast-' + key), b = o.build || {};
    d.name = e.name; d.role = e.role; d.who = id; d.wear = wear; d.skin = o.skin; d.hair = o.hair; d.ink = undefined;
    d.colors = Object.assign({}, o.colors); d.colors.hand = d.colors.hand || o.skin;
    Object.keys(b).forEach(function (n) { d.build[n] = b[n] && typeof b[n] === 'object' && !Array.isArray(b[n]) && d.build[n] ? Object.assign({}, d.build[n], b[n]) : b[n]; });
    if (!b.arm || b.arm.sleeve === undefined) d.build.arm.sleeve = 1;
    d.face = Object.assign({}, d.face, { browCol: undefined, noseCol: undefined, lip: undefined }, o.face);
    var kb = shape.belly / DRAWN.belly, kh = shape.head / DRAWN.head, f = d.face, s = d.build.skirt;
    f.eyeX *= kh; f.mouthW *= kh; f.mouthY *= kh; f.noseY *= kh; f.brow = [f.brow[0] * kh, f.brow[1], f.brow[2]];
    if (s) { s.r *= kb; s.rz *= kb; }
    d.gait = Object.assign({}, d.gait, o.gait); d.paint = o.paint; d.extras = o.extras;
    return (made[key] = d);
  };
})();
