/*
 * Wet Paint: the cast (WP.CAST). Four visitors and two guards, all boys, everyone in the museum. Each one is the base body
 * (basebody.js) with its own colours, face, hair, clothes and walk. The visitors wear plain clothes: a tee, a hoodie, a jumper. The four visitors are a fixed set: every museum, every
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
 * CLOTHES are layers of cloth over the body (X.layer; tee() below), hair hugs the head (X.hug; crop() and curls() below), hats
 * sit on the head's own outline (hat()), and anything laid on the body bends with it (X.cling). Heights are metres on the
 * standard body: hem of a shirt 0.36, widest part 0.39, shoulders 0.82, where the head meets the body 0.90, eyes 1.03, crown 1.24.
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
    tartan: '#b5303c', lilac: '#b7a0dc', lilacDark: '#967cc2', rose: '#e86a86', silver: '#d3d6dd', rubber: '#26282e', brown: '#4d3222', shirt: '#c6dae8', night: '#333947', nightDark: '#22262f', moss: '#6d7a45', mossDark: '#4b5631', earth: '#7d6547', sand: '#bfae80', jade: '#1e8a6e', jadeDark: '#14604c', chestnut: '#8a4a28', ginger: '#c96a2c', raven: '#231f29', copper: '#a8432a',
    royal: '#2f6bd3', royalDark: '#2558b3', cape: '#d8342f', capeDark: '#a82427', sun: '#f4bf32',
    sky: '#58a9e8', jeans: '#3f5f94', jeansDark: '#324d7a', tomato: '#dc4f4a', tomatoDark: '#b93d3c', charcoal: '#474b57', leaf: '#4fa56b', leafDark: '#3d8755', chino: '#cdb68d', chinoDark: '#b39b71', chalk: '#f5f5f2', marl: '#c9ced6', harbour: '#34466f', trainer: '#fbfaf6', sole: '#e3e1da', hazel: '#8a5a35', soot: '#2a2528', carrot: '#c8642f'
  };
  WP.CASTPAL = C;

  // ------------------------------------------------------------------ shared pieces
  // The clothes, hair and faces below are measured on a body 0.75 m wide with a head 0.44 m wide (the base body's first
  // size). DRAWN holds those halves: onHead() and castMember() bring everything down or up to the body in use.
  var DRAWN = { belly: 0.274, head: 0.2 };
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
  // ---- hair, modelled as one soft piece. crop: short hair. front, side, back: where its edge runs, in metres above the middle of
  // the head; part: how much higher the edge is on his left than on his right (a side parting); pad: how thick; and up to three
  // `swell`s: [angle, height, how far round, how far up, how much thicker]
  function near2(x, w) { return Math.exp(-Math.pow(x / w, 2)); }
  function turn(a, b) { var d = a - b; return Math.atan2(Math.sin(d), Math.cos(d)); }
  function edge(X, o) {
    var h = X.m.head, k = h.ry / 0.215;
    return function (a) {
      var q = Math.abs(a), w = clamp((q - (o.wide || 0.8)) / 0.38, 0, 1), v = clamp((q - 1.62) / 0.5, 0, 1); w = w * w * (3 - 2 * w); v = v * v * (3 - 2 * v);
      return h.cy + k * lerp(lerp(o.front + (o.part || 0) * Math.sin(a) + (o.wave || 0) * Math.cos(a * (o.waves || 7)), o.side, w), o.back, v);
    };
  }
  function crop(X, o, color) {
    var h = X.m.head, k = h.ry / 0.215, part = X.hug({ y0: edge(X, o), rings: o.rings || 16, segs: o.segs || 44, lip: o.lip, pad: function (t, a, y) {
      var p = o.pad, v = (y - h.cy) / k; (o.swell || []).forEach(function (s) { p += s[4] * near2(turn(a, s[0]) * (v > 0.17 ? 1 - Math.min(0.85, (v - 0.17) / 0.05) : 1), s[2]) * near2(v - s[1], s[3]); });
      p *= 1 - (o.taper === undefined ? 0.45 : o.taper) * clamp((Math.abs(a) - 1.1) / 0.8, 0, 1) * (1 - clamp(t / 0.45, 0, 1));       // cut close at the nape and over the ears
      return (p + (o.lock || 0) * Math.sin(a * (o.locks || 9) + v * 14) * Math.min(1, (0.215 - v) / 0.08)) * k; } });
    return X.add(part, color, 'head');
  }
  // curls: the same, bunched into soft round lumps
  function curls(X, o, color) {
    var h = X.m.head, n = o.n || 46, r = o.r || 0.36, C2 = [], i, t, y; for (i = 0; i < n; i++) { y = 1 - 1.55 * (i + 0.5) / n; t = i * 2.39996; C2.push([Math.sqrt(1 - y * y) * Math.sin(t), y, Math.sqrt(1 - y * y) * Math.cos(t)]); }
    return X.add(X.hug({ y0: edge(X, o), rings: 26, segs: 60, lip: 0.1, pad: function (k, a, yy) {
      var v = clamp((yy - h.cy) / h.ry, -1, 1), c = Math.sqrt(1 - v * v), x = c * Math.sin(a), z = c * Math.cos(a), best = 0; C2.forEach(function (q) { var d = Math.sqrt(Math.pow(x - q[0], 2) + Math.pow(v - q[1], 2) + Math.pow(z - q[2], 2)); if (d < r) best = Math.max(best, Math.sqrt(1 - d * d / (r * r))); });
      return o.pad + o.lump * best; } }), color, 'head');
  }
  // tee: a shirt, jumper or hoodie: cloth hanging from the shoulders to y0, with a round neck. rib paints a knitted band at the hem
  function tee(X, o) {
    var r = X.region(300, 110, o.color), P = r.P; if (o.paint) o.paint(P); if (o.rib) { P.band(0, 0.1, o.rib); }
    X.add(X.layer({ y0: o.y0 || 0.365, y1: function (a) { return (o.y1 || 0.882) - (o.dip === undefined ? 0.02 : o.dip) * Math.pow(0.5 + 0.5 * Math.cos(a), 3); }, hang: o.hang === undefined ? 0.6 : o.hang, rings: 14, segs: 36,
      pad: function (k) { return (o.pad || 0.013) * (0.55 + 0.45 * Math.min(1, (1 - k) * 6)) + (o.loose || 0.003) * (1 - k); } }), r.r).gloss = o.gloss === undefined ? 0.1 : o.gloss;
    return r;
  }
  // collar: a soft ring of cloth round the neck
  function collar(X, r, color, o) { o = o || {}; return ring(X, o.dy === undefined ? -0.018 : o.dy, r, color, { rs: 10, n: 36, dip: o.dip === undefined ? 0.02 : o.dip, pad: o.pad === undefined ? r * 0.15 : o.pad }); }
  WP.TAILOR = { crop: crop, curls: curls, tee: tee, collar: collar, lerp: lerp, clamp: clamp, rng: rng, onHead: onHead, hat: hat, lump: lump, specs: specs, tache: tache, beard: beard, buttons: buttons, strap: strap, ring: ring, tail: tail, bob: bob, add: add };

  // ------------------------------------------------------------------ the cast
  var CAST = WP.CAST = [];
  function add(id, name, role, words, es, make) { CAST.push({ id: id, name: name, role: role, tag: words[0], bio: words[1], walk: words[2], look: words[3], es: { tag: es[0], bio: es[1], walk: es[2], look: es[3] }, make: make }); }

  // ---- four visitors in plain clothes
  add('milo', 'Milo', 'visitor',
    ['Blue tee, jeans', 'Came in to get out of the rain. It stopped an hour ago and he is still here.', 'An easy stroll.', 'A hand to his chin, head on one side.'],
    ['Camiseta azul, vaqueros', 'Entró para escapar de la lluvia. Paró hace una hora y ahí sigue.', 'Un paseo tranquilo.', 'La mano en la barbilla, la cabeza ladeada.'],
    function () {
      return {
        skin: '#f3c6a2', hair: C.hazel, colors: { top: C.sky, bottom: C.jeans, sleeve: C.sky, leg: C.jeans },
        build: { trouser: 1, trouserR: 0.006, cloth: 0.012, arm: { sleeve: 0.5, cuff: 0.013, flare: 0.006 }, shoe: { color: C.trainer, sole: C.sole } },
        face: { eyeR: 1.95, eyeX: 0.071, brow: [0.048, 0.0085, -0.007], arch: 0.008, grin: 0.021, browY: 0.071, nose: { kind: 'ball', r: 0.021 }, noseY: -0.042, mouthY: -0.08, mouthW: 0.078, blush: '#f2ab92', ear: 1 },
        paint: { torso: wearTrousers(C.jeans) , leg: function (P) { P.band(0, 0.07, C.jeansDark); } },
        extras: function (X) {
          tee(X, { color: C.sky }); collar(X, 0.0095, mix(C.sky, '#1d4f86', 0.22));
          crop(X, { front: 0.1, part: 0.03, side: 0.0, back: -0.085, pad: 0.021, swell: [[-0.35, 0.13, 0.75, 0.06, 0.03], [0.6, 0.17, 0.9, 0.06, 0.012]], lock: 0.0035, locks: 8 }, C.hazel);
        },
        gait: { cadence: 1.7, stride: 0.52, sway: 0.022, admire: 'tilt', smile: 0.6, toe: 0.16 }
      };
    });

  add('dev', 'Dev', 'visitor',
    ['Red hoodie, joggers', 'Here for a school project due tomorrow. Has written the date and the word \u201cart\u201d.', 'Slow and loose, hands swinging.', 'Hands behind him, rocking on his heels.'],
    ['Sudadera roja, pantalón deportivo', 'Vino por un trabajo de clase para mañana. Lleva escrita la fecha y la palabra «arte».', 'Lento y relajado, balanceando los brazos.', 'Las manos a la espalda, meciéndose sobre los talones.'],
    function () {
      return {
        shape: { height: 0.015 }, skin: '#a8683f', hair: C.soot, colors: { top: C.tomato, bottom: C.charcoal, sleeve: C.tomato, leg: C.charcoal },
        build: { trouser: 0.93, trouserR: 0.008, hem: -0.004, cloth: 0.016, arm: { sleeve: 0.98, cuff: 0.012 }, shoe: { color: C.trainer, sole: C.marl } },
        face: { eyeR: 1.95, eyeX: 0.071, brow: [0.05, 0.009, -0.006], arch: 0.008, grin: 0.022, browY: 0.071, nose: { kind: 'ball', r: 0.0225 }, noseY: -0.042, mouthY: -0.082, mouthW: 0.085, blush: '#bb6f4c', ear: 1 },
        paint: { torso: wearTrousers(C.charcoal), arm: function (P) { P.band(P.s(0.98), P.s(0.86), C.tomatoDark); } },
        extras: function (X) {
          tee(X, { color: C.tomato, y0: 0.35, pad: 0.018, loose: 0.01, rib: C.tomatoDark, paint: function (P) { P.poly([[0.385, 0.13], [0.615, 0.13], [0.585, 0.42], [0.415, 0.42]], mix(C.tomato, C.tomatoDark, 0.45)); } });
          // the hood, down: a roll of cloth, thin in front and thick behind
          ring(X, -0.004, function (t) { return 0.02 + 0.026 * Math.pow(Math.abs(t - 0.5) * 2, 1.4); }, C.tomato, { n: 44, rs: 12, dip: 0.035, pad: 0.004 });
          X.add(X.melt(X.cling(X.xf(X.ball({ rx: 0.15, ry: 0.1, rz: 0.062, sq: 2.3, rings: 14, segs: 26 }), { p: X.on(0.805, PI, 0.004), r: [0.16, 0, 0] })), { near: 0.03, pad: 0.016 }), C.tomato, null, 1);
          [1, -1].forEach(function (k) { X.add(X.cling(X.tube([X.on(0.856, k * 0.2, 0.024), X.on(0.81, k * 0.21, 0.024), X.on(0.755 + (k > 0 ? 0 : 0.012), k * 0.2, 0.022)], 0.0052, { rs: 7 })), C.chalk, null, 0.3); });
          curls(X, { front: 0.105, side: 0.03, back: -0.07, pad: 0.014, lump: 0.03 }, C.soot);
        },
        gait: { cadence: 1.55, stride: 0.52, sway: 0.03, twist: 0.16, armSwing: 0.55, admire: 'heels', smile: 0.5, toe: 0.2 }
      };
    });

  add('theo', 'Theo', 'visitor',
    ['Green jumper, glasses', 'Reads every label from start to finish, then reads the fire notice.', 'Small, tidy steps.', 'Leans in close to see the brushwork.'],
    ['Jersey verde, gafas', 'Lee cada cartela de principio a fin y luego lee el aviso de incendios.', 'Pasos cortos y ordenados.', 'Se acerca mucho para ver las pinceladas.'],
    function () {
      return {
        shape: { height: -0.015 }, skin: '#f7d3b8', hair: C.carrot, colors: { top: C.leaf, bottom: C.chino, sleeve: C.leaf, leg: C.chino },
        build: { trouser: 1, trouserR: 0.006, cloth: 0.014, arm: { sleeve: 0.98, cuff: 0.01 }, shoe: { color: C.leather, sole: C.brown } },
        face: { eyeR: 1.8, eyeX: 0.071, brow: [0.046, 0.008, -0.006], arch: 0.008, grin: 0.02, browY: 0.079, nose: { kind: 'ball', r: 0.02 }, noseY: -0.044, mouthY: -0.084, mouthW: 0.066, blush: '#f5b098', ear: 1 },
        paint: { torso: wearTrousers(C.chino), arm: function (P) { P.band(P.s(0.98), P.s(0.89), C.leafDark); }, leg: function (P) { P.band(0, 0.08, C.chinoDark); } },
        extras: function (X) {
          tee(X, { color: C.leaf, y0: 0.355, pad: 0.015, loose: 0.007, rib: C.leafDark }); collar(X, 0.017, C.leafDark);
          crop(X, { front: 0.12, part: -0.012, side: 0.02, back: -0.075, pad: 0.018, swell: [[0.1, 0.155, 0.7, 0.05, 0.04]], lock: 0.004, locks: 7 }, C.carrot);
          specs(X, { rx: 0.047, ry: 0.045, r: 0.0058, color: '#3a3440', pad: 0.016 });
        },
        gait: { cadence: 1.85, stride: 0.46, sway: 0.018, admire: 'lean', smile: 0.45, toe: 0.12 }
      };
    });

  add('sam', 'Sam', 'visitor',
    ['White tee, shorts', 'Lost his family in the Grand Gallery and is not looking very hard.', 'Bouncy, a little too quick for a museum.', 'Hands on his hips, not sure about this one.'],
    ['Camiseta blanca, pantalón corto', 'Perdió a su familia en la Gran galería y no la busca con muchas ganas.', 'A saltitos, un poco rápido para un museo.', 'Las manos en la cintura, sin acabar de convencerse.'],
    function () {
      return {
        shape: { height: -0.03 }, skin: '#eab98d', hair: C.raven, colors: { top: C.chalk, bottom: C.harbour, sleeve: C.chalk, leg: '#eab98d', sock: C.chalk, sockTop: 0.8 },
        build: { trouser: 0.5, trouserR: 0.014, hem: 0.006, legR: [0.12, 0.094, 0.084], cloth: 0.012, arm: { sleeve: 0.5, cuff: 0.013, flare: 0.006 }, shoe: { color: C.harbour, sole: C.trainer } },
        face: { eyeR: 1.95, eyeX: 0.072, brow: [0.045, 0.0085, -0.008], arch: 0.008, grin: 0.021, browY: 0.069, nose: { kind: 'ball', r: 0.0195 }, noseY: -0.042, mouthY: -0.08, mouthW: 0.082, blush: '#eba07c', ear: 1 },
        paint: { torso: wearTrousers(C.harbour) },
        extras: function (X) {
          tee(X, { color: C.chalk }); collar(X, 0.0095, C.marl);
          crop(X, { front: 0.082, wide: 0.95, side: -0.012, back: -0.095, pad: 0.03, wave: 0.004, waves: 11, swell: [[0, 0.1, 1.1, 0.07, 0.006]], lock: 0.003, locks: 10 }, C.raven);
        },
        gait: { cadence: 1.9, stride: 0.54, bounce: 0.02, sway: 0.02, admire: 'hips', smile: 0.7, toe: 0.2 }
      };
    });

  // The two guards: the face, the hair and the walk are theirs, the clothes come from guardwear.js. `hair(X, under)` puts their
  // hair on, less anything that would poke through a helmet; `trim` is what they wear whatever the outfit; belt is the side the torch hangs.
  add('hobbs', 'Chief Hobbs', 'guard',
    ['Head of Security', 'Twenty-six years on these floors. He knows every creak, and new creaks make him suspicious.', 'Slow, heavy, and never the way you expect.', 'Feet planted, thumbs in his belt, watching the people and not the paintings.'],
    ['Jefe de seguridad', 'Veintiséis años en estas salas. Conoce cada crujido del suelo, y los nuevos le dan mala espina.', 'Lento, pesado y nunca por donde esperas.', 'Pies plantados, pulgares en el cinturón, mirando a la gente y no a los cuadros.'],
    function (wear) {
      return WP.dressGuard(wear, {
        shape: { height: 0.07, belly: 0.012, chest: 0.01 }, skin: '#e9b896', hairCol: C.greyDark, belt: -1.15, cap: { y: 0.1 },
        face: { eyeR: 1.75, eyeX: 0.069, brow: [0.062, 0.0125, -0.006], browY: 0.056, nose: { kind: 'ball', r: 0.027, h: 0.95 }, noseY: -0.04, mouthY: -0.1, mouthW: 0.05, blush: '#dc8468', ear: 1.05 },
        hair: function (X) { crop(X, { front: 0.12, side: 0.0, back: -0.08, pad: 0.014 }, C.greyDark); },
        trim: function (X) { tache(X, { w: 0.066, y: 0.028, r0: 0.0185, r1: 0.008, droop: 0.022, color: C.greyDark }); },
        gait: { cadence: 1.25, stride: 0.52, sway: 0.045, drop: 0.05, lean: -0.02, armOut: 0.12, armSwing: 0.3, admire: 'belt', smile: -0.2, toe: 0.28 }
      });
    });

  add('vale', 'Officer Vale', 'guard',
    ['The Night Shift', 'First month on the job and already has three theories about the missing teaspoons. One of them is good.', 'Fast and springy, and suddenly round the corner.', 'Up on his toes to see over everyone.'],
    ['El turno de noche', 'Lleva un mes en el puesto y ya tiene tres teorías sobre las cucharitas perdidas. Una es buena.', 'Rápido y ligero, y de pronto a la vuelta de la esquina.', 'De puntillas para ver por encima de todos.'],
    function (wear) {
      return WP.dressGuard(wear, {
        shape: { height: 0.02, belly: -0.012 }, skin: '#c98f66', hairCol: C.soot, belt: 1.15, cap: { y: 0.1, r: [-0.1, 0, 0.05] },
        face: { eyeR: 1.95, eyeX: 0.07, brow: [0.054, 0.0098, -0.004], browY: 0.064, nose: { kind: 'ball', r: 0.0215 }, noseY: -0.042, mouthY: -0.082, mouthW: 0.07, blush: '#c96a4c', ear: 1 },
        hair: function (X, under) { crop(X, under ? { front: 0.12, side: 0.01, back: -0.07, pad: 0.012 } : { front: 0.115, part: 0.015, side: 0.01, back: -0.075, pad: 0.016, swell: [[-0.1, 0.16, 0.8, 0.05, 0.03]], lock: 0.003 }, C.soot); },
        gait: { cadence: 2.0, stride: 0.56, bounce: 0.022, sway: 0.02, armSwing: 0.65, elbow: 0.45, lean: 0.05, admire: 'tiptoe', smile: 0.35 }
      });
    });

  // trousers, as painted on the body under the hem of a shirt
  function wearTrousers(c) { return function (P) { P.band(0, P.y(0.44), c); }; }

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
