/*
 * Wet Paint: the cast (WP.CAST). Ten visitors and two guards, everyone in the museum. Each one is the round base body
 * (basebody.js) with its own colours, face, hair, clothes and walk. On any one day the museum is full of only a few of
 * them (LOOKS in crowd.js), a dozen copies of each, exactly alike. A thief is one more copy: only what they do gives them away.
 *
 *   WP.CAST                       the list, in line-up order: { id, name, role: 'visitor' | 'guard', tag, bio, walk, look, es, make() }
 *   WP.castMember(id)             a full description for WP.Figure.create(), on the body shape saved on basebody.html
 *   WP.castShape()                that saved shape (or the standard one)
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
    tartan: '#b5303c', lilac: '#b7a0dc', lilacDark: '#967cc2', rose: '#e86a86', silver: '#d3d6dd', rubber: '#26282e', brown: '#4d3222', chestnut: '#8a4a28', ginger: '#c96a2c', raven: '#231f29', copper: '#a8432a'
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
  // the museum's uniform: a slate tunic with an oxblood collar, brass and a belt, and a cap to match
  function uniform(X, o) {
    var c = this.colors, reg = X.region(300, 130, c.top), P = reg.P;
    P.band(0, 0.035, c.dark); 
    P.line([[0.42, 0], [0.44, 0.8]], 1.6, c.dark); P.line([[0.58, 0], [0.56, 0.8]], 1.6, c.dark); P.band(0.8, 0.815, c.dark); P.dot(0.44, 0.36, 2.6, C.brass); P.dot(0.56, 0.36, 2.6, C.brass);
    [[0.1, 1], [0.9, -1]].forEach(function (q) { P.rect(q[0] - 0.045, 0.2, q[0] + 0.045, 0.215, c.dark); P.rect(q[0] - 0.045, 0.24, q[0] + 0.045, 0.34, mix(c.top, '#000000', 0.1)); });       // pockets
    X.add(X.layer({ y0: function (a) { return 0.33 + 0.02 * Math.cos(a); }, y1: X.round.join - 0.03, a0: 0.03, a1: TAU - 0.03, hang: 0.55, rings: 11, segs: 30, pad: function (k) { return 0.02 + 0.012 * (1 - k); } }), reg.r);
    ring(X, -0.035, 0.026, C.ox, { a0: 0.16, a1: TAU - 0.16, n: 24, rs: 7 });
    strap(X, [[0.545, -PI], [0.545, -PI / 2], [0.545, 0], [0.545, PI / 2], [0.545, PI]], 0.021, C.rubber, 0.03);
    X.add(X.cling(X.xf(X.ball({ rx: 0.036, ry: 0.028, rz: 0.012, sq: 4, rings: 6, segs: 10 }), { p: [0, 0.545, X.torsoPt(0, 0.545, 0.05)] })), C.brass, null, 0.6);
    X.sym(X.cling(X.xf(X.ball({ rx: 0.05, ry: 0.014, rz: 0.036, rings: 6, segs: 10 }), { p: X.on(0.845, PI / 2, -0.012), r: [0, 0, -0.75] })), C.ox, null, 0.7);                     // epaulettes
    var b = X.on(0.76, 0.42, 0.034); X.add(X.cling(X.xf(X.ball({ rx: 0.026, ry: 0.032, rz: 0.009, rings: 6, segs: 10 }), { p: b, r: [-0.5, 0.42, 0] })), C.brass, null, 0.6);      // badge
  }
  function cap(X, o) {                               // peaked cap: band, crown, peak, badge
    var y = o.y || 0.115, r = o.r || [-0.07, 0, 0], z = o.z || 0;
    hat(X, y, [[1.0, -0.012], [1.035, 0], [1.035, 0.044], [1.0, 0.05]], C.oxDark, { r: r, z: z });
    hat(X, y, [[1.0, 0.04], [1.2, 0.07], [1.26, 0.092], [1.2, 0.116], [0.7, 0.13], [0.02, 0.134]], C.ox, { r: r, z: z });
    var h = X.m.head, yy = h.cy + y, rr = X.headRx(yy);
    X.add(X.xf(X.ball({ rx: rr * 0.86, ry: 0.01, rz: 0.1, rings: 6, segs: 16 }), { p: [0, yy + 0.005, h.cz + z + rr * 0.86], r: [0.3, 0, 0] }), C.rubber, 'head');
    X.add(X.xf(X.ball({ rx: 0.024, ry: 0.029, rz: 0.01, rings: 6, segs: 10 }), { p: [0, yy + 0.072, h.cz + z + rr * 1.16], r: [-0.25, 0, 0] }), C.brass, 'head', 0.7);
  }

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

  add('magnolia', 'Magnolia', 'visitor',
    ['The Opera Fan', 'Dressed for the opera, which starts at eight. The museum has better acoustics, and she has been asked not to test them again.', 'Glides, chin up, as though there is a carpet.', 'A hand on her heart. She may sing.'],
    ['La aficionada a la ópera', 'Vestida para la ópera, que empieza a las ocho. El museo tiene mejor acústica, y ya le pidieron que no la pruebe otra vez.', 'Se desliza, mentón en alto, como si hubiera alfombra.', 'Una mano en el corazón. Puede que cante.'],
    function () {
      return {
        shape: { height: 0.03, belly: 0.005 }, skin: '#8d5636', hair: C.raven, colors: { top: C.plum, bottom: C.plum, leg: '#8d5636', hand: C.pearl, sleeve: '#8d5636', skirt: C.plum },
        build: { arm: { sleeve: 0 }, skirt: { from: 0.42, to: 0.1, r: 0.45, rz: 0.44, curve: 0.7, swing: 0.75 }, shoe: { color: C.gold, sole: C.plumDark, kind: 'point' } },
        face: { eyeR: 1.6, eyeX: 0.076, lash: 0.026, brow: [0.05, 0.0065, 0.006], browY: 0.07, nose: { kind: 'ball', r: 0.027, w: 1.15 }, noseCol: '#7a4429', noseY: -0.036, mouthY: -0.088, mouthW: 0.062, lip: C.lips, lipR: 0.012, blush: '#b8553f' },
        paint: {
          arm: function (P) { P.band(0, P.s(0.55), C.pearl); P.band(P.s(0.57), P.s(0.53), mix(C.pearl, '#000000', 0.1)); },       // long gloves
          skirt: function (P) { P.vstripes(22, C.plumDark, 0.18); P.band(0, 0.06, C.gold); }
        },
        extras: function (X) {
          var h = X.m.head, i, a;
          // turban: a big soft wrap with a twist at the front, a brooch and a feather
          bob(X, { front: 0.1, down: -0.02, pad: 0.012, part: 0.4 }, C.raven);
          var w = X.region(120, 70, C.turquoise); for (i = 0; i < 7; i++) w.P.line([[0, i / 6 + 0.1], [0.3, i / 6 - 0.06], [0.5, i / 6 + 0.02], [0.7, i / 6 - 0.06], [1, i / 6 + 0.1]], 1.7, mix(C.turquoise, '#000000', 0.24));
          X.add(X.warp(onHead(X, X.ball({ rx: 0.252, ry: 0.15, rz: 0.25, rings: 12, segs: 26 }), [0, 0.17, -0.02], [-0.2, 0, 0]), function (x, y, z) { var n = 1 + 0.022 * Math.sin(y * 95 + Math.abs(x) * 24); return [x * n, y, h.cz + (z - h.cz) * n]; }), w.r, 'head');
          X.add(onHead(X, X.ball({ rx: 0.05, ry: 0.075, rz: 0.04, rings: 8, segs: 12 }), [0, 0.19, 0.212], [-0.3, 0, 0.1]), mix(C.turquoise, '#ffffff', 0.16), 'head');
          X.add(onHead(X, X.ball({ rx: 0.024, ry: 0.03, rz: 0.014, rings: 6, segs: 10 }), [0, 0.19, 0.25], [-0.2, 0, 0]), C.gold, 'head', 0.6);
          var f = []; for (i = 0; i <= 8; i++) { a = i / 8; f.push([0.01 + 0.06 * a * a, 0.23 + 0.2 * a - 0.03 * a * a * a, 0.215 - 0.17 * a * a]); }
          X.add(onHead(X, X.tube(f, function (t) { return 0.008 + 0.032 * Math.sin(Math.min(1, t * 1.02) * PI) * (0.4 + t * 0.6); }, { rs: 7 }), [0, 0, 0]), C.peach, 'head', 0.8);
          X.sym(X.xf(X.ball({ rx: 0.018, ry: 0.026, rz: 0.018, rings: 6, segs: 8 }), { p: X.on(h.cy - 0.055, 1.5, 0.014) }), C.gold, 'head', 0.6);
          // pearls, and a fluffy stole off the shoulders
          for (i = 0; i < 15; i++) { a = lerp(-1.25, 1.25, i / 14); var y = X.round.join - 0.035 - 0.05 * Math.cos(a) * Math.cos(a); X.add(X.cling(X.xf(X.ball({ rx: 0.0165, ry: 0.0165, rz: 0.0165, rings: 5, segs: 7 }), { p: X.on(y, a, 0.012) })), C.pearl, null, 0.4); }
          var st = [], j, t; for (j = 0; j <= 9; j++) { t = 1 - j / 9; st.push(X.on(X.round.join - 0.085 - 0.27 * t, 0.5 - 0.1 * Math.sin(t * PI * 0.8), 0.028)); }
          for (j = 1; j < 30; j++) { a = lerp(0.5, TAU - 0.5, j / 30); st.push(X.on(X.round.join - 0.085 + 0.02 * Math.pow(Math.sin(a), 2) - 0.03 * (0.5 - 0.5 * Math.cos(a)), a, 0.03 + 0.045 * Math.pow(Math.sin(a), 4))); }
          for (j = 9; j >= 0; j--) { t = 1 - j / 9; st.push(X.on(X.round.join - 0.085 - 0.27 * t, -0.5 + 0.1 * Math.sin(t * PI * 0.8), 0.028)); }
          st = new THREE.CatmullRomCurve3(st.map(function (q) { return new THREE.Vector3(q[0], q[1], q[2]); })).getSpacedPoints(84).map(function (v) { return [v.x, v.y, v.z]; });
          X.add(X.cling(X.warp(X.tube(st, function (q) { return 0.05 * (1 - 0.35 * Math.pow(Math.abs(q * 2 - 1), 10)); }, { rs: 9 }), function (x, y, z) { var v = 0.011 * Math.sin(x * 61 + y * 47) + 0.009 * Math.sin(z * 73 - y * 58 + 1) + 0.007 * Math.sin((x + z) * 97); return [x * (1 + v * 2.2), y + v, z * (1 + v * 2.2)]; })), C.mint);
          X.belt(0.6, 0.045, 0.012, C.gold, null, 0.6);
        },
        gait: { cadence: 1.4, stride: 0.44, bounce: 0.004, sway: 0.03, twist: 0.14, chin: -0.08, armOut: 0.12, admire: 'heart', smile: 0.7 }
      };
    });

  add('quill', 'Professor Quill', 'visitor',
    ['The Lecturer', 'Will explain any picture in the building to anyone standing near it. He is right about four times in ten.', 'Quick little steps, late for a lecture he gave yesterday.', 'Points at the important bit, then at another one.'],
    ['El catedrático', 'Explica cualquier cuadro del edificio a quien tenga cerca. Acierta unas cuatro veces de cada diez.', 'Pasitos rápidos, tarde para una clase que dio ayer.', 'Señala la parte importante, y luego otra.'],
    function () {
      return {
        shape: { height: 0.04, belly: -0.01 }, skin: '#f3cdb2', hair: C.white, colors: { top: C.wine, bottom: C.brown, sleeve: C.mustard, leg: C.brown },
        build: { trouser: 1, trouserR: 0.012, arm: { cuff: 0.012 }, shoe: { color: C.chestnut, sole: C.brown } },
        face: { eyeR: 1.35, eyeX: 0.078, brow: [0.07, 0.014, 0.006], browY: 0.078, browCol: C.white, nose: { kind: 'cone', len: 0.095, r: 0.027, droop: 0.12 }, noseCol: '#e59c82', noseY: -0.022, mouthY: -0.098, mouthW: 0.07, blush: '#f0a08c' },
        paint: {
          torso: function (P) { P.band(P.y(0.4), P.y(0.905), C.wine); P.band(P.y(0.862), P.y(0.905), C.white); P.poly([[0.44, P.y(0.9)], [0.56, P.y(0.9)], [0.5, P.y(0.72)]], C.white); },
          arm: function (P) { P.dot(0.0, P.s(0.5), 9, C.leather); P.dot(1.0, P.s(0.5), 9, C.leather); P.band(P.s(1), P.s(0.95), C.white); tweed(P, C.mustard, 9, 14); }
        },
        extras: function (X) {
          var i, r = rng(5), h = X.m.head;
          // a cloud of white hair that has never met a comb
          bob(X, { front: 0.135, down: -0.05, pad: 0.03, part: 0.4 }, C.white);
          [[0, 0.215, 0.12, 0.085, 0.06], [0.085, 0.24, 0.04, 0.1, 0.085], [-0.09, 0.235, 0.05, 0.095, 0.08], [0.01, 0.275, -0.03, 0.12, 0.09], [0.19, 0.15, 0.03, 0.09, 0.1], [-0.195, 0.145, 0.025, 0.092, 0.1], [0.225, 0.04, -0.02, 0.075, 0.095], [-0.23, 0.035, -0.02, 0.075, 0.09], [0.12, 0.19, -0.13, 0.11, 0.11], [-0.12, 0.185, -0.135, 0.115, 0.11], [0.0, 0.1, -0.21, 0.12, 0.12], [0.15, 0.03, -0.17, 0.09, 0.1], [-0.15, 0.025, -0.17, 0.09, 0.1]].forEach(function (q, n) {
            X.add(onHead(X, lump(X, { rx: q[3], ry: q[4], rz: q[3], rings: 8, segs: 12 }, n + 2, 0.1, 3.4), [q[0], q[1], q[2]], [0.3 * r(), r(), 0.4 * (r() - 0.5)]), C.white, 'head', 0.8);
          });
          specs(X, { rx: 0.05, ry: 0.05, r: 0.0065, color: C.brass, half: true, y: -0.012, pad: 0.034 });
          tache(X, { w: 0.05, y: 0.03, r0: 0.015, r1: 0.005, droop: 0.012, color: C.white });
          // tweed jacket, bow tie
          var j = X.region(300, 130, C.mustard); tweed(j.P, C.mustard, 44, 12); j.P.rect(0, 0, 0.014, 1, C.mustardDark); j.P.rect(0.986, 0, 1, 1, C.mustardDark); [0.1, 0.9].forEach(function (u) { j.P.rect(u - 0.05, 0.26, u + 0.05, 0.31, C.mustardDark); });
          j.P.poly([[0, 0.5], [0.045, 0.82], [0.05, 1], [0, 1]], C.mustardDark); j.P.poly([[1, 0.5], [0.955, 0.82], [0.95, 1], [1, 1]], C.mustardDark);
          X.add(X.layer({ y0: function (a) { return 0.35 + 0.05 * Math.pow(Math.max(0, Math.cos(a)), 6); }, y1: 0.875, a0: function (k) { return 0.16 + 0.3 * k; }, a1: function (k) { return TAU - 0.16 - 0.3 * k; }, hang: 0.6, rings: 11, segs: 30, pad: function (k) { return 0.024 + 0.006 * (1 - k); } }), j.r);
          buttons(X, [0.68, 0.61, 0.54], 0, C.brass, 0.012);
          bow(X, 0.885, C.bottle, 0.066);
        },
        gait: { cadence: 2.1, stride: 0.42, bounce: 0.012, lean: 0.07, armSwing: 0.32, elbow: 0.7, admire: 'point', smile: 0.5 }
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

  add('kofi', 'Kofi', 'visitor',
    ['The DJ', 'Plays three nights a week and naps in the reading room in between. The headphones are on. The music is not.', 'Every step lands on the beat. Which beat is up to him.', 'Nods along, as if the painting has a rhythm.'],
    ['El DJ', 'Pincha tres noches por semana y entre medias duerme la siesta en la sala de lectura. Lleva los auriculares puestos. Sin música.', 'Cada paso cae al ritmo. Cuál, lo decide él.', 'Mueve la cabeza, como si el cuadro tuviera ritmo.'],
    function () {
      return {
        shape: { height: -0.01, belly: -0.005 }, skin: '#6f4529', hair: C.raven, colors: { top: C.orange, bottom: C.teal, sleeve: C.orange, leg: C.teal },
        build: { trouser: 0.95, trouserR: 0.018, arm: { cuff: 0.014 }, shoe: { color: C.white, sole: C.orange, kind: 'boot', w: 0.165 } },
        face: { eyeR: 1.5, eyeX: 0.076, brow: [0.056, 0.01, 0.003], browY: 0.064, nose: { kind: 'ball', r: 0.031, w: 1.25, h: 0.85 }, noseCol: '#8a583a', noseY: -0.032, mouthY: -0.09, mouthW: 0.095, lip: '#2b140e', lipR: 0.008 },
        paint: {
          torso: function (P) { zigzag(P, P.y(0.34), P.y(0.9)); },
          arm: function (P) { zigzag(P, P.s(0.94), 1, 5); P.band(P.s(1), P.s(0.93), C.violet); },
          leg: function (P) { P.rect(0.71, 0, 0.79, 1, C.white); }
        },
        extras: function (X) {
          var h = X.m.head;
          X.add(onHead(X, lump(X, { rx: 0.31, ry: 0.25, rz: 0.27, rings: 14, segs: 24 }, 3, 0.03, 4), [0, 0.165, -0.075], [-0.25, 0, 0]), C.raven, 'head');
          // headphones: an arc over the hair, big cups on the ears
          var P = [], i; for (i = 0; i <= 16; i++) { var a = lerp(-0.06, PI + 0.06, i / 16); P.push([Math.cos(a) * 0.318, 0.05 + Math.sin(a) * 0.375, -0.055]); }
          X.add(onHead(X, X.tube(P, 0.017, { rs: 7 }), [0, 0, 0]), C.yellow, 'head', 0.8);
          X.sym(X.xf(X.ball({ rx: 0.045, ry: 0.082, rz: 0.075, sq: 2.6, rings: 8, segs: 14 }), { p: [0.258 * h.rx / 0.2215, h.cy + 0.02, h.cz - 0.02], r: [0, 0, 0.1] }), C.yellow, 'head');
          X.sym(X.xf(X.ball({ rx: 0.018, ry: 0.052, rz: 0.048, rings: 6, segs: 12 }), { p: [0.258 * h.rx / 0.2215 + 0.042, h.cy + 0.024, h.cz - 0.02], r: [0, 0, 0.1] }), C.violet, 'head', 0.7);
          X.add(X.xf(X.ball({ rx: 0.034, ry: 0.024, rz: 0.018, rings: 6, segs: 10 }), { p: [0, X.m.mouthY - 0.036, X.headPt(0, X.m.mouthY - 0.036) + 0.004] }), C.raven, 'head', 0.7);
          ring(X, -0.03, 0.026, C.violet, { rs: 8 });
          X.belt(0.345, 0.05, 0.02, C.violet, null, 0.8);
        },
        gait: { cadence: 1.55, stride: 0.5, bounce: 0.03, sway: 0.045, drop: 0.05, headBob: 0.09, armSwing: 0.6, admire: 'nod', smile: 0.6 }
      };
    });

  add('dunn', 'Skipper Dunn', 'visitor',
    ['The Old Sailor', 'Forty years at sea. Has stood before the shipwreck painting for an hour, and says that is not how you do it.', 'Rolls from side to side. The floor has not moved.', 'Rocks on his heels, hands behind him, unconvinced by the waves.'],
    ['El viejo marinero', 'Cuarenta años en el mar. Lleva una hora ante el cuadro del naufragio y dice que así no se hace.', 'Se balancea de lado a lado. El suelo no se ha movido.', 'Se mece sobre los talones, manos atrás, sin creerse las olas.'],
    function () {
      return {
        shape: { height: -0.02, belly: 0.012 }, skin: '#e8b08c', hair: C.white, colors: { top: C.navy, bottom: C.navy, sleeve: C.yellow, leg: C.navy },
        build: { trouser: 0.7, trouserR: 0.012, arm: { cuff: 0.022, flare: 0.01 }, shoe: { color: C.rubber, sole: C.grey, kind: 'boot', w: 0.165 } },
        face: { eyeR: 1.3, eyeX: 0.07, brow: [0.07, 0.013, -0.004], browY: 0.058, browCol: C.white, nose: { kind: 'ball', r: 0.042, h: 0.9 }, noseCol: '#d8694c', noseY: -0.036, mouthY: -0.105, mouthW: 0.06, blush: '#e07a5c' },
        paint: { torso: function (P) { P.hstripes(P.y(0.4), P.y(0.905), 9, C.white, 0.42); }, arm: function (P) { P.band(P.s(1), P.s(0.88), C.yellowDark); } },
        extras: function (X) {
          var h = X.m.head;
          beard(X, { len: 0.12, lip: 0.02, color: C.white, pad: 0.05, waves: 13, w: 1.4, ear: 0.09 }); tache(X, { w: 0.066, y: 0.032, r0: 0.021, r1: 0.009, droop: 0.03, color: C.white });
          bob(X, { front: 0.12, down: -0.06, pad: 0.014, part: 0.42 }, C.white);
          // sou'wester: the brim is short in front and long down the back
          hat(X, 0.095, [[0.98, 0], [1.42, -0.02], [1.46, -0.012], [1.4, 0.0], [1.05, 0.022], [1.02, 0.07], [0.9, 0.12], [0.6, 0.15], [0.02, 0.158]], C.yellow, { segs: 28, r: [-0.14, 0, 0], warp: function (x, y, z) { var l = Math.sqrt(x * x + z * z), b = l > 0.215 ? (l - 0.215) / 0.09 : 0, k = 0.5 - 0.5 * Math.cos(Math.atan2(x, z)); return [x * (1 + 0.06 * b * k), y - 0.075 * b * k * k + 0.02 * b * (1 - k), z - 0.1 * b * k * k * (z < 0 ? 1 : 0)]; } });
          hat(X, 0.118, [[1.075, -0.002], [1.1, 0.006], [1.09, 0.022], [1.06, 0.028]], C.yellowDark, { r: [-0.14, 0, 0] });
          // the oilskin: hangs from the belly, open at the top over a striped jersey
          var j = X.region(300, 130, C.yellow); j.P.band(0, 0.04, C.yellowDark); j.P.rect(0, 0, 0.02, 1, C.yellowDark); j.P.rect(0.98, 0, 1, 1, C.yellowDark); j.P.band(0.76, 0.785, C.yellowDark); j.P.line([[0.5, 0.04], [0.5, 0.76]], 1.8, C.yellowDark); [0.1, 0.9].forEach(function (u) { j.P.rect(u - 0.055, 0.2, u + 0.055, 0.38, mix(C.yellow, '#ffffff', 0.14)); j.P.rect(u - 0.06, 0.34, u + 0.06, 0.4, C.yellowDark); });
          X.add(X.layer({ y0: function (a) { return 0.27 + 0.012 * Math.sin(a * 7); }, y1: 0.885, a0: function (k) { return 0.1 + 0.42 * Math.pow(k, 3); }, a1: function (k) { return TAU - 0.1 - 0.42 * Math.pow(k, 3); }, hang: 1, rings: 12, segs: 32, pad: function (k) { return 0.026 + 0.035 * (1 - k) * (1 - k); } }), j.r);
          ring(X, -0.035, 0.03, C.yellow, { a0: 0.62, a1: TAU - 0.62, n: 24 });
          [0.7, 0.59, 0.48].forEach(function (y) { var z = X.torsoPt(0, y, 0.045) + (y < X.round.wide ? 0.008 : 0); X.add(X.cling(X.xf(X.ball({ rx: 0.045, ry: 0.012, rz: 0.011, rings: 6, segs: 10 }), { p: [0, y, z] })), C.bark, null, 0.5); });
        },
        gait: { cadence: 1.3, stride: 0.5, sway: 0.065, drop: 0.09, twist: 0.08, armOut: 0.14, armSwing: 0.3, admire: 'heels', smile: 0.2, toe: 0.32 }
      };
    });

  add('lotte', 'Lotte', 'visitor',
    ['The Baker', 'On her break from the café kitchen. Everything she touches ends up with a little flour on it, the bench included.', 'Brisk and bouncy, one eye on the clock.', 'Tilts her head. It needs ten more minutes.'],
    ['La panadera', 'En su descanso de la cocina del café. Todo lo que toca acaba con un poco de harina, el banco también.', 'Ágil y saltarina, con un ojo en el reloj.', 'Inclina la cabeza. Le faltan diez minutos.'],
    function () {
      return {
        shape: { height: -0.05, belly: 0.008, head: 0.004 }, skin: '#f8d3b8', hair: C.chestnut, colors: { top: C.pinkPale, bottom: C.grey, sleeve: C.pinkPale, leg: C.grey },
        build: { trouser: 1, trouserR: 0.012, arm: { sleeve: 0.5, cuff: 0.024 }, shoe: { color: C.white, sole: C.grey } },
        face: { eyeR: 1.75, eyeX: 0.08, lash: 0.018, brow: [0.04, 0.007, 0.004], browY: 0.07, browCol: C.chestnut, nose: { kind: 'ball', r: 0.022 }, noseCol: '#ee9b86', noseY: -0.03, mouthY: -0.082, mouthW: 0.085, blush: '#f7808a' },
        paint: {
          torso: function (P) { P.vstripes(34, C.pink, 0.45, 0.1, P.y(0.9)); P.band(0, P.y(0.42), C.grey); },
          arm: function (P) { P.vstripes(8, C.pink, 0.45, P.s(0.44), 1); P.band(P.s(0.5), P.s(0.43), C.white); },
          leg: function (P) { P.vstripes(8, C.greyDark, 0.2); P.hstripes(0, 1, 10, C.greyDark, 0.2); },
          head: function (P, f) { var q = P.at(-0.12, f.eyeY - 0.06); P.dot(q[0], q[1], 5, C.flour); P.dot(q[0] + 0.012, q[1] + 0.012, 3, C.flour); }
        },
        extras: function (X) {
          var h = X.m.head, i;
          bob(X, { front: 0.105, down: -0.045, pad: 0.02, part: 0.42 }, C.chestnut);
          X.add(onHead(X, lump(X, { rx: 0.085, ry: 0.08, rz: 0.075, rings: 9, segs: 14 }, 8, 0.05, 3), [0, -0.01, -0.27]), C.chestnut, 'head');
          // toque: a tall band and a puffy top that flops to one side
          hat(X, 0.105, [[1.0, -0.01], [1.05, 0], [1.03, 0.09], [0.98, 0.098]], C.white, { r: [-0.1, 0, 0.04] });
          X.add(X.warp(onHead(X, X.ball({ rx: 0.245, ry: 0.115, rz: 0.235, rings: 12, segs: 30 }), [-0.02, 0.27, -0.03], [-0.1, 0, 0.12]), function (x, y, z) { var a = Math.atan2(x, z - h.cz), n = 1 + 0.045 * Math.sin(a * 9); return [x * n, y, h.cz + (z - h.cz) * n]; }), C.white, 'head');
          // apron: bib and skirt over the front, ties round the back with a bow
          var ap = X.region(170, 130, C.white); ap.P.band(0, 0.035, C.pink); ap.P.rect(0.3, 0.2, 0.7, 0.42, mix(C.white, '#c9b9a0', 0.35)); ap.P.rect(0.31, 0.21, 0.69, 0.41, C.white); [[0.62, 0.62, 7], [0.4, 0.7, 5], [0.7, 0.12, 6]].forEach(function (q) { ap.P.dot(q[0], q[1], q[2], mix(C.white, '#cdbfa8', 0.4)); });
          X.add(X.layer({ y0: function (a) { return 0.3 + 0.05 * a * a; }, y1: 0.86, a0: function (k) { return -lerp(1.3, 0.5, Math.pow(clamp((k - 0.3) / 0.35, 0, 1), 1)); }, a1: function (k) { return lerp(1.3, 0.5, Math.pow(clamp((k - 0.3) / 0.35, 0, 1), 1)); }, hang: 0.9, rings: 12, segs: 18, pad: 0.022 }), ap.r);
          strap(X, [[0.56, 1.2], [0.56, 2.2], [0.56, PI]], 0.014, C.white, 0.012); strap(X, [[0.56, -1.2], [0.56, -2.2], [0.56, -PI]], 0.014, C.white, 0.012);
          [1, -1].forEach(function (k) { X.add(X.cling(X.xf(X.ball({ rx: 0.075, ry: 0.036, rz: 0.018, rings: 6, segs: 10 }), { p: X.on(0.575, PI - k * 0.2, 0.026), r: [0, k * 0.2, k * -0.3] })), C.white, null, 0.7); });
          for (i = 0; i < 2; i++) strap(X, [[0.845, (i ? -1 : 1) * 0.42], [0.885, (i ? -1 : 1) * 0.62], [0.905, (i ? -1 : 1) * 1.3], [0.9, (i ? -1 : 1) * PI]], 0.016, C.white, 0.014);
        },
        gait: { cadence: 2.1, stride: 0.5, bounce: 0.026, sway: 0.024, armSwing: 0.55, elbow: 0.5, admire: 'tilt', smile: 0.8 }
      };
    });

  add('wren', 'Wren', 'visitor',
    ['The Violinist', 'Early for rehearsal and hiding from the conductor. The case holds a violin. Mostly.', 'Neat, even steps, exactly in four-four.', 'Still as a statue, then a tiny bow.'],
    ['La violinista', 'Llegó temprano al ensayo y se esconde del director. En el estuche hay un violín. Casi siempre.', 'Pasos limpios e iguales, en cuatro por cuatro exacto.', 'Quieta como una estatua, y luego una pequeña reverencia.'],
    function () {
      return {
        shape: { height: 0.0, belly: -0.02, head: 0.002 }, skin: '#f3d2ae', hair: C.raven, colors: { top: C.ink, bottom: C.ink, sleeve: C.ink, leg: C.ink, skirt: C.tartan },
        build: { trouser: 1, skirt: { from: 0.38, to: 0.16, r: 0.43, rz: 0.42, curve: 0.75, swing: 0.75 }, shoe: { color: C.ox, sole: C.ink } },
        face: { eyeR: 1.6, eyeX: 0.074, lash: 0.02, brow: [0.045, 0.0065, 0.0], browY: 0.062, nose: { kind: 'ball', r: 0.021 }, noseCol: '#e8ab84', noseY: -0.032, mouthY: -0.082, mouthW: 0.05, blush: '#f0a58c' },
        paint: { torso: function (P) { P.vstripes(40, '#36323d', 0.4, P.y(0.5), P.y(0.9)); }, arm: function (P) { P.vstripes(9, '#36323d', 0.4); }, skirt: function (P) { tartan(P); } },
        extras: function (X) {
          var h = X.m.head, i;
          // hair swept up into a high ponytail with a big ribbon; a parted fringe and a long strand either side of the face
          bob(X, { front: 0.135, down: -0.055, pad: 0.015, part: 0.42, steep: 2.4 }, C.raven);
          [1, -1].forEach(function (k) {
            X.add(X.layer({ a0: k > 0 ? 0.06 : -1.12, a1: k > 0 ? 1.12 : -0.06, rings: 5, segs: 12, y1: function () { return h.cy + 0.16; }, y0: function (a) { return h.cy + 0.088 + 0.045 * Math.pow(1 - Math.min(1, Math.abs(a) / 0.95), 2) + 0.006 * Math.sin(a * 14); }, pad: 0.026 }), C.raven, 'head', 0.6);
            var P = [], j; for (j = 0; j <= 8; j++) P.push(X.on(h.cy + 0.13 - 0.235 * j / 8, k * lerp(1.1, 0.98, Math.sin(j / 8 * PI)), 0.024)); X.add(X.tube(P, function (t) { return 0.03 * (1 - 0.6 * t * t); }, { rs: 7 }), C.raven, 'head', 0.7);
          });
          var ty = h.cy + 0.205, tz = h.cz - 0.115; X.pivot('tail', [0, ty, tz], 0.32);
          X.add(X.tube([[0, ty - 0.03, tz + 0.03], [0, ty + 0.05, tz - 0.035], [0, ty + 0.045, tz - 0.12], [0, ty - 0.05, tz - 0.185], [0.01, ty - 0.18, tz - 0.2], [0.02, ty - 0.33, tz - 0.17]], function (t) { return 0.036 + 0.036 * Math.sin(Math.min(1, t * 1.1) * PI) - 0.024 * t * t; }, { rs: 10 }), C.raven, 'tail');
          X.sym(X.xf(X.warp(X.ball({ rx: 0.085, ry: 0.05, rz: 0.024, rings: 7, segs: 12 }), function (x, y, z) { return [x, y * (0.4 + 0.8 * (x / 0.085 + 1) / 2), z]; }), { p: [0.078, ty + 0.055, tz - 0.012], r: [0, 0.15, 0.32] }), C.tartan, 'head', 0.8);
          X.add(X.xf(X.ball({ rx: 0.03, ry: 0.034, rz: 0.03, rings: 6, segs: 10 }), { p: [0, ty + 0.048, tz - 0.01] }), '#8c222d', 'head', 0.7);
          ring(X, -0.012, 0.028, C.ink, { rs: 8, pad: 0.004 });
          X.belt(0.56, 0.034, 0.012, C.ox, null, 0.6);
          // the violin case across her back, on a strap
          var by = 0.7, part = X.loft([[-0.3, 0.004, 0.02], [-0.295, 0.075, 0.045], [-0.2, 0.115, 0.05], [-0.09, 0.075, 0.05], [0.0, 0.092, 0.05], [0.07, 0.05, 0.046], [0.27, 0.036, 0.042], [0.3, 0.004, 0.02]].map(function (q) { return { y: q[0], rx: q[1], rz: q[2], sq: 2.6 }; }), 18), bz = -X.torsoAt(by).rz - 0.055;
          X.add(X.xf(part, { p: [0.02, by, bz], r: [0.16, 0, -0.62] }), C.chestnut, 'chest');
          X.add(X.xf(X.ball({ rx: 0.03, ry: 0.012, rz: 0.012, rings: 5, segs: 8 }), { p: [0.02, by - 0.02, bz - 0.055], r: [0.16, 0, -0.62] }), C.brass, 'chest', 0.6);
          strap(X, [[0.88, 0.95], [0.72, 0.1], [0.56, -0.9], [0.52, -1.7]], 0.013, C.chestnut, 0.012); strap(X, [[0.88, 0.95], [0.9, 1.6], [0.82, 2.4]], 0.013, C.chestnut, 0.012);
        },
        gait: { cadence: 1.75, stride: 0.46, sway: 0.012, drop: 0.015, armSwing: 0.3, admire: 'bow', smile: 0.35, toe: 0.05 }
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

  add('hobbs', 'Chief Hobbs', 'guard',
    ['Head of Security', 'Has walked these rooms every night for twenty-six years and knows every creak in the floor. New creaks make him suspicious.', 'Slow, heavy, and never the way you expect.', 'Feet planted, thumbs in his belt, watching the people and not the paintings.'],
    ['Jefe de seguridad', 'Recorre estas salas cada noche desde hace veintiséis años y conoce cada crujido del suelo. Los crujidos nuevos le dan mala espina.', 'Lento, pesado y nunca por donde esperas.', 'Pies plantados, pulgares en el cinturón, mirando a la gente y no a los cuadros.'],
    function () {
      return {
        shape: { height: 0.08, belly: 0.015 }, skin: '#e7b592', hair: C.grey, colors: { top: C.slate, bottom: C.slateDark, sleeve: C.slate, leg: C.slateDark, dark: C.slateDark },
        build: { trouser: 1, trouserR: 0.014, arm: { cuff: 0.013 }, shoe: { color: C.rubber, sole: '#15161a' } },
        face: { eyeR: 1.3, eyeX: 0.072, brow: [0.078, 0.016, -0.007], browY: 0.052, browCol: C.grey, nose: { kind: 'ball', r: 0.04, h: 0.95 }, noseCol: '#cf7c5e', noseY: -0.03, mouthY: -0.108, mouthW: 0.06, blush: '#dc8468' },
        paint: { arm: guardArm, leg: function (P) { P.rect(0.7, 0, 0.8, 1, C.ox); } },
        extras: function (X) {
          bob(X, { front: 0.12, down: -0.05, pad: 0.012, part: 0.42 }, C.grey);
          uniform.call(this, X); cap(X, { y: 0.12 });
          tache(X, { w: 0.098, y: 0.034, r0: 0.033, r1: 0.014, droop: 0.05, color: C.grey });
          buttons(X, [0.8, 0.71, 0.625, 0.46], 0.075, C.brass, 0.0145); buttons(X, [0.8, 0.71, 0.625, 0.46], -0.075, C.brass, 0.0145);
          torch(X, -1.15);
        },
        gait: { cadence: 1.25, stride: 0.52, sway: 0.045, drop: 0.05, lean: -0.02, armOut: 0.12, armSwing: 0.3, admire: 'belt', smile: -0.2, toe: 0.28 }
      };
    });

  add('vale', 'Officer Vale', 'guard',
    ['The Night Shift', 'First month on the job and already has three theories about the missing teaspoons. One of them is good.', 'Fast and springy, and suddenly round the corner.', 'Up on her toes to see over everyone.'],
    ['El turno de noche', 'Lleva un mes en el puesto y ya tiene tres teorías sobre las cucharitas perdidas. Una es buena.', 'Rápida y ligera, y de pronto a la vuelta de la esquina.', 'De puntillas para ver por encima de todos.'],
    function () {
      return {
        shape: { height: 0.01, belly: -0.015 }, skin: '#c98c62', hair: C.copper, colors: { top: C.slate, bottom: C.slateDark, sleeve: C.slate, leg: C.slateDark, dark: C.slateDark },
        build: { trouser: 1, trouserR: 0.012, arm: { cuff: 0.012 }, shoe: { color: C.rubber, sole: '#15161a' } },
        face: { eyeR: 1.65, eyeX: 0.078, lash: 0.016, brow: [0.052, 0.009, -0.004], browY: 0.062, browCol: C.copper, nose: { kind: 'ball', r: 0.025 }, noseCol: '#b06a45', noseY: -0.032, mouthY: -0.086, mouthW: 0.075, blush: '#c96a4c' },
        paint: { arm: guardArm, leg: function (P) { P.rect(0.7, 0, 0.8, 1, C.ox); }, head: function (P, f) { freckles(P, f, '#8f5636'); } },
        extras: function (X) {
          var i, r = rng(21);
          bob(X, { front: 0.12, down: -0.05, pad: 0.02, part: 0.42 }, C.copper);
          for (i = 0; i < 17; i++) { var up = i % 2, a = lerp(1.2, TAU - 1.2, i / 16), q = 0.05 + 0.024 * r(); X.add(X.xf(lump(X, { rx: q, ry: q * 0.95, rz: q * 0.9, rings: 7, segs: 10 }, i + 3, 0.09, 4), { p: X.on(X.m.head.cy + (up ? 0.062 : -0.03) + 0.03 * (r() - 0.5), a, 0.03 + 0.012 * r()) }), C.copper, 'head', 0.7); }
          uniform.call(this, X); cap(X, { y: 0.11, r: [-0.12, 0, 0.09] });
          buttons(X, [0.8, 0.72, 0.64, 0.46], 0.03, C.brass, 0.0135);
          // a whistle on a chain, and a radio at the shoulder
          strap(X, [[0.875, -0.75], [0.8, -0.62], [0.74, -0.4]], 0.0055, C.brass, 0.03);
          X.add(X.cling(X.xf(X.ball({ rx: 0.03, ry: 0.018, rz: 0.018, rings: 6, segs: 10 }), { p: X.on(0.73, -0.36, 0.04), r: [0, 0, 0.3] })), C.silver, null, 0.6);
          torch(X, 1.15);
        },
        gait: { cadence: 2.0, stride: 0.56, bounce: 0.022, sway: 0.02, armSwing: 0.65, elbow: 0.45, lean: 0.05, admire: 'tiptoe', smile: 0.35 }
      };
    });

  // ------------------------------------------------------------------ patterns
  function guardArm(P) { P.band(P.s(1), P.s(0.86), C.ox); P.band(P.s(0.87), P.s(0.845), C.brass); }
  function torch(X, a) {                             // on the belt
    var q = X.on(0.545, a, 0.055); X.add(X.cling(X.xf(X.lathe([[0.001, -0.075], [0.019, -0.074], [0.019, 0.025], [0.03, 0.045], [0.031, 0.068], [0.001, 0.07]], { segs: 12 }), { p: q })), C.rubber, null, 0.7);
    X.add(X.cling(X.xf(X.lathe([[0.026, 0], [0.027, 0.003], [0.001, 0.004]], { segs: 12 }), { p: [q[0], q[1] + 0.07, q[2]] })), C.yellow, null, 0);
  }
  function bow(X, y, color, w) {
    [1, -1].forEach(function (k) { X.add(X.cling(X.xf(X.warp(X.ball({ rx: w, ry: 0.042, rz: 0.02, rings: 7, segs: 12 }), function (x, yy, z) { var t = (x * k / w + 1) / 2; return [x, yy * (0.35 + 0.9 * t), z]; }), { p: [k * w * 0.85, y, X.torsoPt(k * 0.05, y, 0.028)], r: [-0.2, k * 0.25, 0] })), color, null, 0.7); });
    X.add(X.cling(X.xf(X.ball({ rx: 0.021, ry: 0.025, rz: 0.02, rings: 6, segs: 9 }), { p: [0, y, X.torsoPt(0, y, 0.036)] })), mix(color, '#000000', 0.2), null, 0.6);
  }
  function tweed(P, col, nu, nv) { var a = mix(col, '#000000', 0.14), b = mix(col, '#ffffff', 0.2); P.clip(function () { for (var i = 0; i < nu; i++) P.rect(i / nu, 0, i / nu + 0.0032, 1, i % 4 ? a : b); for (var j = 0; j < nv; j++) P.band(j / nv, j / nv + 0.008, j % 3 ? a : b); }); }
  function gingham(P, v0, v1, nu, nv) { var c = P.c; c.save(); c.globalAlpha = 0.45; P.band(v0, v1, C.white); P.vstripes(nu, C.white, 0.5, v0, v1); P.hstripes(v0, v1, nv, C.white, 0.5); c.restore(); }
  function zigzag(P, v0, v1, n) {
    var cols = [C.violet, C.white, C.orange, C.yellow], nz = n || 13, rows = 7, i, j;
    for (j = -1; j <= rows; j++) { var y = v0 + (v1 - v0) * j / rows, h = (v1 - v0) / rows, pts = []; for (i = 0; i <= nz * 2; i++) pts.push([i / (nz * 2), y + (i % 2 ? h * 0.9 : 0)]); for (i = nz * 2; i >= 0; i--) pts.push([i / (nz * 2), y + h * 0.55 + (i % 2 ? h * 0.9 : 0)]); band(P, v0, v1, pts, cols[(j + 4) % 4]); }
  }
  function band(P, v0, v1, pts, col) { P.poly(pts.map(function (p) { return [p[0], clamp(p[1], v0, v1)]; }), col); }
  function tartan(P) { P.vstripes(16, '#7f1f2b', 0.34); P.c.save(); P.c.globalAlpha = 0.6; P.hstripes(0, 1, 4, '#7f1f2b', 0.36); P.c.restore(); for (var i = 0; i < 16; i++) P.rect((i + 0.64) / 16, 0, (i + 0.68) / 16, 1, C.yellow); [0.17, 0.42, 0.67, 0.92].forEach(function (v) { P.band(v, v + 0.018, C.yellow); }); P.band(0, 0.03, C.ink); }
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
  WP.castMember = function (id) {
    if (made[id]) return made[id];
    var e = CAST.filter(function (c) { return c.id === id; })[0]; if (!e) return null;
    var o = e.make(), shape = WP.castShape(), k; for (k in o.shape || {}) shape[k] += o.shape[k];
    var d = BASE.base(shape, 'cast-' + id), b = o.build || {};
    d.name = e.name; d.role = e.role; d.skin = o.skin; d.hair = o.hair; d.ink = undefined;
    d.colors = Object.assign({}, o.colors); d.colors.hand = d.colors.hand || o.skin;
    Object.keys(b).forEach(function (n) { d.build[n] = b[n] && typeof b[n] === 'object' && !Array.isArray(b[n]) && d.build[n] ? Object.assign({}, d.build[n], b[n]) : b[n]; });
    if (!b.arm || b.arm.sleeve === undefined) d.build.arm.sleeve = 1;
    d.face = Object.assign({}, d.face, { browCol: undefined, noseCol: undefined, lip: undefined }, o.face);
    var kb = shape.belly / DRAWN.belly, kh = shape.head / DRAWN.head, f = d.face, s = d.build.skirt;
    f.eyeX *= kh; f.mouthW *= kh; f.mouthY *= kh; f.noseY *= kh; f.brow = [f.brow[0] * kh, f.brow[1], f.brow[2]];
    if (s) { s.r *= kb; s.rz *= kb; }
    d.gait = Object.assign({}, d.gait, o.gait); d.paint = o.paint; d.extras = o.extras;
    return (made[id] = d);
  };
})();
