/*
 * Idle Garage Tycoon's barn finds: the six cars of the old barn as shapes (GH.Wrecks), made in code with ../modelkit.js and ../carkit.js. The rules
 * are in barn.js, the work on them in barnview.js, and models.js asks shape() for a finished one.
 *
 *   W.shape(id, looks)   the finished body as { geo, tail } like MK.car's; its wheels are drawn by models.js. looks: paint and
 *                        seat (colors), detail, glass, shine
 *   W.parts(id, looks)   the same body apart: { parts: { paint, second, trim, seat, glass, lamp }, tail, spec }
 *   W.pieces(id, kind)   what a job puts on: kind 'engine', 'bed' or 'wheels'. Each { name, geo, c: its middle, after: [pieces
 *                        that must be on first] }, in the car's own space (the engine's in the stand's). W.block(id): the bare engine.
 *   W.junk(id)           what lies on the wreck: [kind, x, z, turn]; W.toy(kind) one of them
 * How many pieces a job has must match D.WRECKS (test.js checks). Metres, nose to +z, wheels standing on y = 0.
 */
(function (root) {
  'use strict';
  var GH = root.GH, W = {}, PI = Math.PI, MK = root.MK;
  var CH = { r: 0.16, m: 0.95 }, ST = { r: 0.38, m: 0.7 }, IR = { r: 0.6, m: 0.45 }, RB = { r: 0.85 }, WD = { r: 0.85 }, PM = { r: 0.24, m: 0.12 };
  var both = function (f) { return [1, -1].map(f); }, flat = function (a) { return [].concat.apply([], a); };
  function at(g, x, y, z, rx, ry, rz, s) { return MK.at(g, x, y, z, rx, ry, rz, s); }
  function col(g, c, m) { return MK.paint(g, c, m || RB); }
  function disc(r, w, n) { return MK.wheelTurn([[0, -w / 2], [r * 0.9, -w / 2], [r, -w * 0.3], [r, w * 0.3], [r * 0.9, w / 2], [0, w / 2]], n || 18); }
  function drum(r, h, n) { return MK.turn([[0, 0], [r * 0.94, 0], [r, h * 0.06], [r, h * 0.94], [r * 0.94, h], [0, h]], n || 16); }

  // ---------- the six bodies
  /* size: what models.js measures, drives and parks by (B there); spec: MK.car's, or make(looks, put) for a body of its own;
     add(put, c, looks): bodywork on top of the ready shape; wheel: MK.wheel's looks */
  var CARS = {
    wren: {
      size: { L: 2.75, W: 1.46, clr: 0.2, nose: 0.35, noseH: 0.5, hood: 0.72, belt: 0.88, deck: 0.86, tail: 0.3, tailH: 0.5, roof: 1.42, cab: [0.95, 0.3, -0.55, -1.1], wr: 0.25, wb: [0.88, -0.84] },
      spec: { kind: 'compact', L: 2.75, W: 1.46, H: 1.42, ww: 0.17, top: [[-1.375, 0.58], [-1.2, 0.76], [-0.7, 0.89], [0.1, 0.90], [0.7, 0.83], [1.1, 0.70], [1.375, 0.50]], bot: 0.2, cab: { z: [0.96, 0.34, -0.5, -1.12], w: [0.92, 0.62], b: [-0.16] }, lamp: 'round', rear: 'round', doors: [0.42, -0.42], chrome: true, haunch: 0.05, second: '#fff4e0', lower: '#fff4e0' },
      wheel: { rim: 'steel', c: '#fff4e0' }
    },
    magpie: {
      size: { L: 4.6, W: 1.86, clr: 0.42, nose: 0.2, noseH: 0.8, hood: 1.12, belt: 1.12, deck: 1.05, tail: 0.02, tailH: 0.8, roof: 1.78, cab: [0.72, 0.42, -0.5, -0.66], wr: 0.4, wb: [1.42, -1.36], bed: true },
      spec: { kind: 'pickup', L: 4.6, W: 1.86, H: 1.78, ww: 0.24, top: [[-2.3, 0.98], [-2.2, 1.01], [-0.6, 1.02], [0.4, 1.12], [1.3, 1.13], [1.95, 1.09], [2.3, 0.96]], bot: 0.4, cab: { z: [0.86, 0.5, -0.48, -0.66], w: [0.84, 0.70], b: [] }, lamp: 'round', rear: 'round', grille: 'chrome', doors: [0.62, -0.5], bed: [-2.16, -0.78, 0.4], clad: false, square: 0, haunch: 0.1, chrome: true },
      wheel: { rim: 'steel', c: '#f3e7cf', knob: true }
    },
    sandpiper: {
      size: { L: 3.5, W: 2.1, clr: 0.4, nose: 0.4, noseH: 0.6, hood: 0.86, belt: 0.86, deck: 0.8, tail: 0.3, tailH: 0.6, roof: 1.72, cab: [0.4, 0.1, -0.5, -0.7], wr: 0.45, wb: [1.15, -1.15], open: true },
      buggy: { L: 3.5, W: 2.1, H: 1.72, wb: [1.15, -1.15], wr: 0.45, ww: 0.4, driver: false, second: '#fff4e0', lower: '#fff4e0', trim: '#e9edf2' },
      wheel: { rim: 'five', c: '#fff4e0', knob: true }
    },
    flamingo: {
      size: { L: 5.3, W: 1.98, clr: 0.24, nose: 0.4, noseH: 0.6, hood: 0.9, belt: 0.92, deck: 0.94, tail: 0.1, tailH: 0.6, roof: 1.26, cab: [0.7, 0.4, -0.8, -1.1], wr: 0.35, wb: [1.62, -1.56], open: true },
      spec: { kind: 'convertible', L: 5.3, W: 1.98, H: 1.3, ww: 0.24, top: [[-2.65, 0.84], [-2.4, 0.93], [-1.4, 0.94], [0, 0.90], [1.0, 0.91], [2.1, 0.86], [2.65, 0.72]], bot: 0.24, cab: { z: [0.86, 0.36, -0.9, -1.4], w: [0.84, 0.72], b: [] }, lamp: 'twin', rear: 'none', grille: 'chrome', doors: [0.6, -0.7], open: [-1.3, 0.72, 0.42], chrome: true, second: '#fff4e0', lower: '#fff4e0' },
      add: function (put, c, k) {
        both(function (s) {   // tail fins, each with a pointed light under its tip
          var x = s * c.hw * 0.86;
          put(at(MK.box(0.56, 0.18, 0.46, 0.06, 2), s * 0.34, 0.62, -0.86), k.seat, { r: 0.65 }); put(at(MK.box(0.56, 0.42, 0.14, 0.06, 2), s * 0.34, 0.82, -1.12, -0.18), k.seat, { r: 0.65 });
          put(at(MK.slab([[0.9, 0.0], [-1.0, 0.0], [-1.12, 0.34], [-0.94, 0.40], [0.2, 0.1]], 0.085, 0.025), x, c.topC(-1.6) - 0.05, -1.6, 0, -PI / 2, 0), k.paint, PM);
        });
      },
      tail: function () { return both(function (s) { return col(at(MK.ball(0.055, 0.075, 0.12, 12), s * 0.85, 1.05, -2.64), '#e01b22', { r: 0.2, e: 0.55 }); }).concat(both(function (s) { return col(at(MK.box(0.34, 0.09, 0.05, 0.02), s * 0.58, 0.66, -2.6), '#e01b22', { r: 0.2, e: 0.55 }); })); },
      wheel: { rim: 'dish', c: '#e4e8ee' }
    },
    firecrest: {
      size: { L: 4.1, W: 1.72, clr: 0.24, nose: 0.3, noseH: 0.6, hood: 0.86, belt: 0.86, deck: 0.8, tail: 0.9, tailH: 0.45, roof: 1.05, cab: [0.2, 0.1, -0.4, -0.6], wr: 0.37, wb: [1.36, -1.22], open: true },
      make: firecrest, wheel: { rim: 'wire', c: '#d9dfe6', size: 0.8 }
    },
    nightjar: {
      size: { L: 5.4, W: 1.92, clr: 0.18, nose: 0.9, noseH: 0.4, hood: 0.66, belt: 0.74, deck: 0.8, tail: 0.6, tailH: 0.5, roof: 1.14, cab: [0.9, 0.1, -0.6, -2.0], wr: 0.35, wb: [1.66, -1.5], covers: true },
      spec: { kind: 'gt', L: 5.4, W: 1.92, H: 1.14, ww: 0.22, top: [[-2.7, 0.44], [-2.3, 0.62], [-1.5, 0.76], [-0.4, 0.78], [0.8, 0.76], [1.7, 0.72], [2.35, 0.58], [2.7, 0.40]], bot: 0.15, cab: { z: [0.98, 0.16, -0.7, -2.15], w: [0.72, 0.44], b: [-0.5] }, lamp: 'round', rear: 'round', grille: 'oval', doors: [0.55, -0.6], haunch: 0.06 },
      wheel: { rim: 'aero', c: '#cfd6de' }
    }
  };

  // a round old single-seater: a long loft for the body, the driver's seat open in the middle, wheels out on arms
  var FIRE = [[2.0, 0.60, 0.14, 0.16, 0.15], [1.9, 0.60, 0.22, 0.21, 0.20], [1.4, 0.60, 0.30, 0.26, 0.24], [0.5, 0.60, 0.36, 0.30, 0.27], [-0.1, 0.60, 0.40, 0.30, 0.28], [-0.7, 0.60, 0.40, 0.30, 0.28], [-1.3, 0.62, 0.32, 0.28, 0.25], [-1.8, 0.62, 0.17, 0.17, 0.16], [-2.05, 0.62, 0.06, 0.07, 0.06]].map(function (r) { return { z: r[0], y: r[1], w: r[2], f: r[3], b: r[4], n: 2.3 }; });
  function firecrest(k, put) {
    var D = k.detail, seg = [14, 22, 30][D], tube = function (p, r, c, m) { put(MK.tube(p, r, D ? 7 : 5, { straight: true }), c || '#8d949d', m || ST); };
    // the body stops where the cockpit starts and goes on behind it; two cheeks close the sides
    var ringAt = function (z) { for (var i = 0; i < FIRE.length - 1; i++) { var a = FIRE[i], b = FIRE[i + 1]; if (z <= a.z && z >= b.z) { var u = (a.z - z) / (a.z - b.z), o = { n: 2.3 }; ['y', 'w', 'f', 'b'].forEach(function (q) { o[q] = a[q] + (b[q] - a[q]) * u; }); o.z = z; return o; } } };
    var cut = function (z0, z1) { return [ringAt(z0)].concat(FIRE.filter(function (r) { return r.z < z0 - 0.05 && r.z > z1 + 0.05; }), [ringAt(z1)]); }, C0 = 0.12, C1 = -0.86;
    put(MK.loft(cut(1.99, C0), { axis: 'z', seg: seg, sub: D + 1, cap: 'flat' }), k.paint, PM); put(MK.loft(cut(C1, -2.04), { axis: 'z', seg: seg, sub: D + 1, cap: ['flat', 'round'] }), k.paint, PM);
    put(MK.patch(cut(C0 + 0.02, C1 - 0.02), { a: [-PI * 1.06, PI * 0.06], t: [0, 1], grid: [seg, 8], off: 0 }), k.paint, PM);
    put(at(MK.box(0.66, 0.04, 1.0, 0.01), 0, 0.42, -0.36), '#17191d'); put(at(MK.box(0.62, 0.34, 0.03, 0.01), 0, 0.6, C0 - 0.02), '#17191d'); put(at(MK.box(0.62, 0.36, 0.03, 0.01), 0, 0.6, C1 + 0.02), '#17191d');
    var rim = []; for (var i = 0; i <= 24; i++) { var a = i / 24 * PI * 2, z = -0.37 + 0.5 * Math.cos(a); rim.push([0.375 * Math.sin(a) * (1 - 0.1 * Math.max(0, Math.cos(a))), 0.735 + 0.03 * Math.cos(a * 2) + (Math.cos(a) > 0 ? 0.07 * Math.cos(a) : 0.1 * -Math.cos(a)), z]); } put(MK.tube(rim, 0.035, D ? 7 : 5, { straight: true }), k.paint, PM);
    put(at(MK.box(0.5, 0.16, 0.46, 0.06, 2), 0, 0.5, -0.4), k.seat, { r: 0.65 }, 'seat'); put(at(MK.box(0.5, 0.52, 0.14, 0.06, 2), 0, 0.76, -0.72, -0.2), k.seat, { r: 0.65 }, 'seat');
    put(at(MK.ball(0.11, 0.1, 0.24, 14), 0, 0.92, -1.0), k.paint, PM);   // the head fairing
    // the nose: a grille of upright bars in a bright ring, louvres and a strap on the bonnet
    put(at(disc(0.155, 0.02, seg), 0, 0.605, 2.02, 0, PI / 2), '#101216'); var ring = []; for (i = 0; i <= 20; i++) { a = i / 20 * PI * 2; ring.push([0.165 * Math.cos(a), 0.605 + 0.175 * Math.sin(a), 2.03]); } put(MK.tube(ring, 0.018, 6, { straight: true }), '#e4e8ee', CH);
    for (i = -3; i <= 3 && D; i++) put(at(MK.cube(0.012, 0.3 * Math.sqrt(1 - i * i / 14), 0.014, 0), i * 0.04, 0.605, 2.035), '#c9d0d8', CH);
    if (D) both(function (s) { for (var q = 0; q < 6; q++) put(at(MK.cube(0.02, 0.15, 0.035, 0.006), s * (0.315 + q * 0.004), 0.72 - q * 0.002, 1.2 - q * 0.12, 0, 0, s * 0.62), '#17191d'); });
    var strap = []; for (i = 0; i <= 12; i++) { a = PI * 0.02 + PI * 0.96 * i / 12; strap.push([0.345 * Math.cos(a), 0.6 + 0.295 * Math.sin(a), 0.62]); } put(MK.tube(strap, 0.02, 5, { straight: true }), '#6a3f22');
    // axles and springs
    [1.36, -1.22].forEach(function (z) { both(function (s) { tube([[s * 0.2, 0.5, z], [s * 0.72, 0.4, z]], 0.028); tube([[s * 0.24, 0.42, z + 0.34], [s * 0.7, 0.36, z]], 0.018); tube([[s * 0.24, 0.42, z - 0.34], [s * 0.7, 0.36, z]], 0.018); put(at(disc(0.13, 0.08, 14), s * 0.68, 0.37, z), '#5a616b', ST); }); });
    put(at(MK.box(0.5, 0.05, 0.05, 0.02), 0, 0.46, -2.0), '#8d949d', ST);
  }

  function build(id, k) {
    var c = CARS[id], out = [], r; k = Object.assign({ detail: 1, paint: '#cc3333', seat: GH.DATA.BARN.seats[0] }, k);
    if (c.make) {
      var by = {}; c.make(k, function (g, cl, m, t) { t = t || (cl === k.paint ? 'paint' : 'trim'); (by[t] = by[t] || []).push(col(g, cl, m)); });
      r = { parts: {}, tail: null }; Object.keys(by).forEach(function (t) { r.parts[t] = MK.join(by[t]); }); return r;
    }
    var o = Object.assign({ paint: k.paint, detail: k.detail, seat: k.seat, parts: true, shine: k.shine || PM }, c.size && { wb: c.size.wb, wr: c.size.wr }, c.spec || c.buggy); if (k.glass) o.glass = k.glass;
    if (c.add) o.extra = function (put, q) { c.add(put, q, k); };
    r = c.buggy ? MK.buggy(o) : MK.car(o);
    if (c.tail) { r.tail.dispose(); r.tail = MK.join(c.tail()); }
    void out; return r;
  }
  W.CARS = CARS; W.parts = build;
  W.shape = function (id, k) {
    var r = build(id, k), P = r.parts, list = Object.keys(P).map(function (t) { return P[t]; });
    ['bed', 'wheels'].forEach(function (kind) { W.pieces(id, kind, k).forEach(function (p) { if (p.geo && !p.wheel && !p.own) list.push(p.geo); }); });
    return { geo: MK.join(list), tail: r.tail || new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([], 3)) };
  };
  W.wheel = function (id, detail, c, rim) { var s = CARS[id].size, w = CARS[id].wheel, o = CARS[id].spec || CARS[id].buggy || {}; return MK.wheel(Object.assign({ r: s.wr, w: o.ww || 0.17, sides: 1, detail: detail }, w, c ? { c: c } : {}, rim ? { rim: rim } : {})); };

  // ---------- pieces
  function piece(name, list, o) { var g = list && (Array.isArray(list) ? MK.join(flat(list)) : list), c = [0, 0, 0]; if (g) { g.computeBoundingBox(); var b = g.boundingBox; c = [(b.min.x + b.max.x) / 2, (b.min.y + b.max.y) / 2, (b.min.z + b.max.z) / 2]; } return Object.assign({ name: name, geo: g, c: c, after: [] }, o); }
  // the four wheels, and what else this car gets with them; `own`: part of the body already (its glass and lamps), shown when it goes on
  var MORE = {
    wren: function () { return [glass('Bubble roof'), lamps('Headlights'), tails('Tail lights'), piece('Luggage rack', [rack(0.86, -1.02)])]; },
    magpie: function () { return [glass('Windows'), lamps('Headlights'), tails('Tail lights'), bumper('Front bumper', 0.62, 2.36, 1.7)]; },
    sandpiper: function () { return [lamps('Headlights'), tails('Tail lights'), piece('Flag', [col(MK.tube([[0.5, 0.9, -1.4], [0.5, 1.8, -1.46], [0.5, 2.5, -1.6]], 0.012, 5), '#e9edf2', ST), col(at(MK.slab([[0, 0], [0.42, 0.12], [0, 0.26]], 0.012), 0.5, 2.24, -1.56, 0, PI / 2), '#ff3d5e')]), piece('Surfboard', board())]; },
    flamingo: function () { return [glass('Windscreen'), lamps('Headlights'), tails('Tail lights'), bumper('Front bumper', 0.42, 2.66, 1.8), bumper('Back bumper', 0.42, -2.68, 1.8)]; },
    firecrest: function () {
      var shield = []; for (var i = 0; i <= 8; i++) { var a = PI * (0.12 + 0.76 * i / 8); shield.push([0.3 * Math.cos(a), 0.17 * Math.sin(a)]); }
      return [piece('Windscreen', [col(at(MK.slab(shield, 0.012), 0, 0.84, 0.1, -0.5), '#5a7f96', { r: 0.05, m: 0.6 })]), piece('Steering wheel', [col(at(new THREE.TorusGeometry(0.15, 0.016, 7, 20).deleteAttribute('uv'), 0, 0.86, -0.16, -0.35), '#5a3a22'), col(MK.tube([[0, 0.86, -0.16], [0, 0.72, 0.1]], 0.014, 5, { straight: true }), '#c9d0d8', ST)]),
        piece('Long exhaust', [col(MK.tube([[0.36, 0.72, 0.9], [0.5, 0.7, 0.7], [0.52, 0.66, -0.2], [0.5, 0.62, -1.4], [0.44, 0.6, -2.1]], 0.045, 8), '#d3d9e0', CH)].concat([0, 1, 2, 3].map(function (i) { return col(MK.tube([[0.3, 0.74, 1.24 - i * 0.16], [0.42, 0.75, 1.1 - i * 0.14], [0.5, 0.7, 0.72 - i * 0.05]], 0.026, 6), '#d3d9e0', CH); }))), numbers()];
    },
    nightjar: function () {
      return [glass('Windows'), lamps('Headlights'), tails('Tail lights'), piece('Tail fin', [col(at(MK.slab([[1.3, 0], [-1.0, -0.2], [-1.12, 0.36], [-0.86, 0.42], [0.1, 0.24]], 0.06, 0.02), 0, 0.82, -1.62, 0, -PI / 2), '#c9d0d8', CH)]),
        piece('Wheel covers', both(function (s) { return col(at(MK.slab(halfMoon(0.385), 0.03, 0.01), s * 0.945, 0.35, -1.5, 0, PI / 2), '#c9d0d8', { r: 0.22, m: 0.8 }); }))];
    }
  };
  function glass(n) { return piece(n, null, { own: 'glass' }); } function lamps(n) { return piece(n, null, { own: 'lamp' }); } function tails(n) { return piece(n, null, { own: 'tail' }); }
  function halfMoon(r) { var p = []; for (var i = 0; i <= 16; i++) { var a = -0.42 + (PI + 0.84) * i / 16; p.push([r * Math.cos(a), r * Math.sin(a)]); } return p; }
  function bumper(n, y, z, w) { var s = Math.sign(z), p = []; for (var i = -5; i <= 5; i++) p.push([i / 5 * w / 2, y, z - s * 0.2 * Math.pow(Math.abs(i) / 5, 2.4)]); return piece(n, [col(MK.tube(p, 0.06, 9), '#e4e8ee', CH)].concat(both(function (q) { return col(at(MK.ball(0.07, 0.11, 0.08, 10), q * w * 0.27, y + 0.02, z + s * 0.02), '#e4e8ee', CH); }))); }
  function rack(y, z) { var l = [], c = '#e4e8ee'; [-0.3, 0, 0.3].forEach(function (x) { l.push(col(MK.tube([[x, y + 0.02, z + 0.22], [x, y + 0.03, z - 0.24]], 0.012, 5, { straight: true }), c, CH)); }); l.push(col(at(MK.box(0.6, 0.2, 0.36, 0.04), 0, y + 0.14, z), '#a8622c', WD)); both(function (s) { l.push(col(at(MK.cube(0.035, 0.215, 0.375, 0.01), s * 0.17, y + 0.14, z), '#5a3218', WD)); }); l.push(col(MK.tube([[-0.08, y + 0.24, z], [-0.07, y + 0.29, z], [0.07, y + 0.29, z], [0.08, y + 0.24, z]], 0.012, 5), '#5a3218', WD)); return l; }
  function board() { var p = []; for (var i = 0; i <= 20; i++) { var a = i / 20 * PI * 2; p.push([0.26 * Math.sin(a) * (1 - 0.12 * Math.cos(a)), 1.05 * Math.cos(a)]); } return [col(at(MK.slab(p, 0.06, 0.025), 0.02, 1.83, -0.1, PI / 2), '#28c7d8', { r: 0.25 }), col(at(MK.box(0.05, 0.066, 2.0, 0.01), 0.02, 1.83, -0.1), '#fff4e0', { r: 0.25 }), col(at(MK.slab([[0, 0], [0.16, 0], [0.02, 0.15]], 0.02), 0.02, 1.86, -0.98, 0, PI / 2), '#ff7a1a')]; }
  function numbers() {   // a white disc with a 7 on each side of the tail
    return piece('Number discs', flat(both(function (s) { var x = s * 0.33, y = 0.72, z = -1.12, t = s * 0.3; return [col(at(disc(0.17, 0.02, 22), x, y, z, 0, s * 0.18, t), '#ffffff'), col(at(MK.cube(0.03, 0.03, 0.15, 0), x + s * 0.004, y + 0.07, z, 0, s * 0.18, t), '#16181d'), col(at(MK.cube(0.03, 0.2, 0.035, 0), x + s * 0.004, y - 0.012, z - s * 0.03, -s * 0.38, s * 0.18, t), '#16181d')]; })));
  }
  W.pieces = function (id, kind, k) {
    if (kind === 'engine') return engine(ENGINES[id]);
    if (kind === 'bed') return id === 'magpie' ? planks() : [];
    if (kind !== 'wheels') return [];
    var s = CARS[id].size, g = k && k.wheels ? W.wheel(id, 1) : null, tr = s.W / 2 - 0.15;
    var w = [[1, 0, 'Front wheel'], [-1, 0, 'Front wheel'], [1, 1, 'Back wheel'], [-1, 1, 'Back wheel']].map(function (p) { return piece(p[2], g && at(g.clone(), p[0] * tr, s.wr, s.wb[p[1]], 0, p[0] < 0 ? PI : 0), { wheel: true, c: [p[0] * tr, s.wr, s.wb[p[1]]] }); });
    return w.concat(MORE[id]());
  };
  function planks() {   // the Magpie's bed: three boards a side and a tailgate
    var out = [], C = ['#c98a4b', '#b97a3e', '#d39a5c'];
    both(function (s) { for (var i = 0; i < 3; i++) out.push(piece('Side board', [col(at(MK.box(0.045, 0.13, 1.42, 0.015), s * 0.84, 1.12 + i * 0.16, -1.47), C[(i + (s > 0 ? 0 : 1)) % 3], WD)].concat(i === 2 ? [-0.6, 0, 0.6].map(function (z) { return col(at(MK.cube(0.05, 0.5, 0.07, 0.01), s * 0.8, 1.26, -1.47 + z), '#8a5a2e', WD); }) : []), { after: i ? [(s > 0 ? 0 : 3) + i - 1] : [] })); });
    out.push(piece('Tailgate', [col(at(MK.box(1.62, 0.42, 0.05, 0.015), 0, 1.24, -2.2), C[0], WD)].concat(both(function (s) { return col(at(MK.cube(0.07, 0.44, 0.07, 0.01), s * 0.5, 1.24, -2.2), '#8a5a2e', WD); })))); return out;
  }

  // ---------- engines: a block on a stand and the parts that go on it, in the order they can go
  var ENGINES = { wren: 'one', magpie: 'four', sandpiper: 'boxer', flamingo: 'vee', firecrest: 'six', nightjar: 'twelve' };
  function fins(x, y, z, r, n, lean) { var l = []; for (var i = 0; i < n; i++) l.push(col(at(drum(r, 0.018, 16), x + (lean || 0) * i * 0.045, y + i * 0.045, z), '#aeb6c0', ST)); l.push(col(at(drum(r * 0.78, n * 0.045, 14), x, y, z), '#8d949d', IR)); return l; }
  function pipe(p, r) { return col(MK.tube(p, r || 0.03, 8), '#c98a4b', { r: 0.35, m: 0.6 }); }
  function carb(x, y, z) { return [col(at(MK.box(0.16, 0.12, 0.16, 0.03), x, y, z), '#c9a24b', ST), col(at(drum(0.05, 0.08, 12), x, y + 0.06, z), '#aeb6c0', ST)]; }
  function trumpets(x, y, zs) { return flat(zs.map(function (z) { return [col(at(MK.turn([[0.026, 0], [0.026, 0.09], [0.05, 0.15], [0.044, 0.15], [0.02, 0.09], [0.02, 0]], 12), x, y, z), '#e4e8ee', CH)]; })); }
  function fan(y, z, r, c) { var l = [col(at(disc(0.045, 0.08, 12), 0, y, z, 0, PI / 2), '#3a3f48', ST)]; for (var i = 0; i < 5; i++) { var a = i / 5 * PI * 2; l.push(col(at(at(MK.box(0.07, r, 0.014, 0.005), 0, r * 0.55, 0, 0, 0.5), 0, y, z, 0, 0, a), c || '#e8a63a', { r: 0.4 })); } return l; }
  function row(n, step) { var o = []; for (var i = 0; i < n; i++) o.push((n - 1) / 2 * step - i * step); return o; }
  function cover(x, y, len, c, rz, w) { return [col(at(MK.box(w || 0.2, 0.09, len, 0.035, 2), x, y, 0, 0, 0, rz || 0), c, { r: 0.3, m: 0.25 })]; }
  function block(kind) {
    var C = '#5d6570', l = [], len = { one: 0.3, four: 0.78, boxer: 0.62, vee: 0.82, six: 1.12, twelve: 1.2 }[kind];
    if (kind === 'one') l.push(col(at(disc(0.2, 0.3, 22), 0, 0.2, 0), C, IR)); else l.push(col(at(MK.box(kind === 'boxer' ? 0.36 : 0.34, 0.3, len, 0.04), 0, 0.17, 0), C, IR), col(at(MK.box(0.24, 0.12, len * 0.9, 0.05), 0, 0.0, 0), '#3f454e', IR));
    if (kind === 'four' || kind === 'six') l.push(col(at(MK.box(0.24, 0.14, len, 0.02), 0, 0.38, 0), C, IR));
    if (kind === 'vee' || kind === 'twelve') both(function (s) { l.push(col(at(MK.box(0.2, 0.2, len * 0.96, 0.02), s * 0.17, 0.36, 0, 0, 0, -s * 0.7), C, IR)); });
    l.push(col(at(disc(0.14, 0.08, 20), 0, 0.17, -len / 2 - 0.04, 0, PI / 2), '#8d949d', ST)); return { geo: MK.join(l), len: len };
  }
  W.block = function (id) { return block(ENGINES[id]); };
  function engine(kind) {
    var len = block(kind).len, F = len / 2, zs;
    if (kind === 'one') return [
      piece('Crank', [col(at(disc(0.13, 0.06, 18), 0.2, 0.2, 0), '#c9d0d8', ST), col(MK.tube([[0.23, 0.2, 0], [0.32, 0.2, 0]], 0.03, 8, { straight: true }), '#c9d0d8', ST)]), piece('Piston', [col(at(drum(0.075, 0.1, 16), 0, 0.46, 0), '#d9dfe6', ST), col(MK.tube([[0, 0.3, 0], [0, 0.47, 0]], 0.025, 8, { straight: true }), '#aeb6c0', ST)]),
      piece('Cylinder', fins(0, 0.4, 0, 0.15, 6), { after: [1] }), piece('Cylinder head', fins(0, 0.67, 0, 0.16, 3).concat([col(at(drum(0.09, 0.06, 14), 0, 0.8, 0), '#d8342b', PM)]), { after: [2] }), piece('Carburettor', carb(-0.24, 0.52, 0).concat([col(MK.tube([[-0.18, 0.52, 0], [-0.08, 0.54, 0]], 0.03, 8, { straight: true }), '#aeb6c0', ST)]), { after: [2] }),
      piece('Exhaust', [pipe([[0.12, 0.5, 0.02], [0.26, 0.5, 0.06], [0.3, 0.3, 0.12], [0.3, 0.12, -0.1], [0.3, 0.1, -0.42]], 0.036)], { after: [2] }), piece('Fan', [col(at(disc(0.2, 0.07, 22), -0.2, 0.2, 0), '#2fa8a0', PM)].concat(row(6, 1).map(function (x, i) { return col(at(MK.box(0.02, 0.05, 0.13, 0.005), -0.245, 0.2 + 0.1 * Math.sin(i / 6 * PI * 2), 0.1 * Math.cos(i / 6 * PI * 2), i / 6 * -PI * 2), '#fff4e0'); })))];
    if (kind === 'four') { zs = row(4, 0.18); return [
      piece('Pistons', zs.map(function (z) { return col(at(drum(0.065, 0.1, 14), 0, 0.42, z), '#d9dfe6', ST); })), piece('Cylinder head', [col(at(MK.box(0.25, 0.12, len, 0.02), 0, 0.52, 0), '#8d949d', IR)].concat(zs.map(function (z) { return col(at(drum(0.018, 0.07, 8), 0.1, 0.57, z), '#ffffff'); })), { after: [0] }), piece('Rocker cover', cover(-0.02, 0.62, len * 0.92, '#2f8f4e'), { after: [1] }),
      piece('Exhaust pipes', zs.map(function (z) { return pipe([[0.12, 0.5, z], [0.24, 0.48, z], [0.27, 0.32, z * 0.5 - 0.1]], 0.028); }).concat([pipe([[0.27, 0.34, 0.1], [0.27, 0.24, -0.2], [0.26, 0.1, -0.55]], 0.04)]), { after: [1] }), piece('Carburettor', carb(-0.24, 0.54, 0).concat([col(MK.tube([[-0.18, 0.52, 0], [-0.1, 0.52, 0]], 0.035, 8, { straight: true }), '#aeb6c0', ST)]), { after: [1] }), piece('Air filter', [col(at(drum(0.12, 0.09, 18), -0.24, 0.68, 0), '#17191d', { r: 0.4 })], { after: [4] }),
      piece('Fan', fan(0.3, F + 0.08, 0.2)), piece('Oil filter', [col(at(disc(0.055, 0.14, 14), -0.24, 0.22, -0.2), '#e8a63a', { r: 0.35 })])]; }
    if (kind === 'boxer') { return [
      piece('Left cylinders', flat([0.15, -0.15].map(function (z) { return at(MK.join(fins(0, 0, 0, 0.12, 5)), 0.18, 0.18, z, 0, 0, -PI / 2); }))), piece('Right cylinders', flat([0.15, -0.15].map(function (z) { return at(MK.join(fins(0, 0, 0, 0.12, 5)), -0.18, 0.18, z, 0, 0, PI / 2); }))),
      piece('Left cover', [col(at(MK.box(0.08, 0.18, 0.5, 0.03), 0.45, 0.18, 0), '#ffd21f', PM)], { after: [0] }), piece('Right cover', [col(at(MK.box(0.08, 0.18, 0.5, 0.03), -0.45, 0.18, 0), '#ffd21f', PM)], { after: [1] }),
      piece('Fan housing', [col(at(disc(0.22, 0.12, 24), 0, 0.52, -0.16, 0, PI / 2), '#2b2f36', { r: 0.4 }), col(at(MK.box(0.4, 0.18, 0.12, 0.04), 0, 0.38, -0.16), '#2b2f36', { r: 0.4 })].concat(fan(0.52, -0.24, 0.17, '#c9d0d8'))), piece('Carburettor', carb(0, 0.4, 0.16)), piece('Air filter', [col(at(drum(0.12, 0.09, 18), 0, 0.54, 0.16), '#ff7a1a', { r: 0.35 })], { after: [5] }),
      piece('Twin pipes', flat(both(function (s) { return [pipe([[s * 0.3, 0.06, 0.15], [s * 0.3, -0.02, -0.05], [s * 0.22, 0.02, -0.4], [s * 0.18, 0.2, -0.56]], 0.036), col(at(MK.turn([[0.05, 0], [0.065, 0.2], [0.05, 0.2]], 12), s * 0.18, 0.18, -0.56), '#e4e8ee', CH)]; })), { after: [0, 1] })]; }
    if (kind === 'vee' || kind === 'twelve') {
      var n = kind === 'vee' ? 4 : 6, lean = 0.7, c = kind === 'vee' ? '#d8342b' : '#e4e8ee'; zs = row(n, len / n * 0.98);
      var bank = function (s, x, y) { return [s * (0.17 + y * Math.sin(lean) + x * Math.cos(lean)), 0.36 + y * Math.cos(lean) - x * Math.sin(lean)]; };   // along and across a bank of cylinders
      var head = function (s) { var p = bank(s, 0, 0.17); return [col(at(MK.box(0.2, 0.12, len * 0.96, 0.02), p[0], p[1], 0, 0, 0, -s * lean), '#8d949d', IR)]; }, cov = function (s) { var p = bank(s, 0, 0.27); return cover(p[0], p[1], len * 0.9, c, -s * lean, 0.18); };
      var out = [piece('Left head', head(1)), piece('Right head', head(-1)), piece('Left cover', cov(1), { after: [0] }), piece('Right cover', cov(-1), { after: [1] })];
      var pipes = function (s) { var p = bank(s, 0.1, 0.16); return zs.map(function (z) { return pipe([[p[0], p[1], z], [p[0] + s * 0.12, p[1] - 0.04, z], [s * 0.46, 0.18, z * 0.6 - 0.12]], 0.024); }).concat([pipe([[s * 0.46, 0.2, 0.2], [s * 0.46, 0.12, -0.2], [s * 0.42, 0.04, -len * 0.62]], 0.04)]); };
      out.push(piece('Left pipes', pipes(1), { after: [0] }), piece('Right pipes', pipes(-1), { after: [1] }));
      if (kind === 'vee') out.push(piece('Intake', [col(at(MK.box(0.2, 0.1, len * 0.7, 0.03), 0, 0.5, 0), '#aeb6c0', ST)].concat(carb(0, 0.6, 0)), { after: [0, 1] }), piece('Air cleaner', [col(at(drum(0.21, 0.09, 26), 0, 0.72, 0), '#e4e8ee', CH), col(at(drum(0.03, 0.12, 8), 0, 0.72, 0), '#d8342b', PM)], { after: [6] }), piece('Fan', fan(0.3, F + 0.09, 0.22)));
      else out.push(piece('Trumpets', flat([trumpets(0.05, 0.5, zs), trumpets(-0.05, 0.5, zs), [col(at(MK.box(0.2, 0.06, len * 0.9, 0.02), 0, 0.49, 0), '#5d6570', IR)]]), { after: [0, 1] }), piece('Supercharger', [col(at(disc(0.19, 0.22, 26), 0, 0.3, F + 0.14, 0, PI / 2), '#c9d0d8', ST), col(at(disc(0.12, 0.26, 20), 0, 0.3, F + 0.15, 0, PI / 2), '#8d949d', IR)]), piece('Air pipe', [pipe([[0.16, 0.36, F + 0.16], [0.3, 0.6, F + 0.05], [0.12, 0.72, F * 0.5], [0, 0.72, 0]], 0.05)], { after: [6, 7] }));
      return out;
    }
    zs = row(6, 0.175);   // 'six': long and thin, with its pipes down one side and trumpets down the other
    return [piece('Pistons', zs.map(function (z) { return col(at(drum(0.062, 0.1, 14), 0, 0.42, z), '#d9dfe6', ST); })), piece('Cylinder head', [col(at(MK.box(0.27, 0.12, len, 0.02), 0, 0.52, 0), '#8d949d', IR)], { after: [0] }), piece('Left cam cover', cover(0.08, 0.61, len * 0.95, '#e4e8ee', 0, 0.12), { after: [1] }), piece('Right cam cover', cover(-0.08, 0.61, len * 0.95, '#e4e8ee', 0, 0.12), { after: [1] }),
      piece('Spark plugs', zs.map(function (z) { return col(at(drum(0.016, 0.09, 8), 0, 0.6, z), '#ffffff'); }).concat([col(MK.tube(zs.map(function (z) { return [0, 0.7, z]; }), 0.012, 5), '#d8342b')]), { after: [2, 3] }), piece('Six pipes', zs.map(function (z) { return pipe([[0.13, 0.5, z], [0.25, 0.52, z - 0.03], [0.32, 0.44, z - 0.16]], 0.026); }).concat([pipe([[0.32, 0.46, 0.42], [0.33, 0.42, -0.2], [0.32, 0.4, -0.72]], 0.042)]), { after: [1] }),
      piece('Trumpets', flat([0.29, 0, -0.29].map(function (z) { return at(MK.join(trumpets(0, 0, [0.05, -0.05]).concat(carb(0, -0.05, 0))), -0.24, 0.5, z, 0, 0, 0.9); })), { after: [1] }), piece('Magneto', [col(at(disc(0.07, 0.2, 16), -0.24, 0.2, 0.3, 0, PI / 2), '#17191d', { r: 0.4 }), col(at(drum(0.05, 0.08, 12), -0.24, 0.24, 0.3), '#c98a4b', WD)]), piece('Water pump', [col(at(disc(0.09, 0.1, 18), 0, 0.3, F + 0.05, 0, PI / 2), '#c9a24b', ST), pipe([[0.05, 0.34, F + 0.06], [0.14, 0.5, F + 0.02], [0.08, 0.6, F - 0.1]], 0.026)])];
  }

  // ---------- junk
  var JUNK = {
    wren: [['hay', 0, 0.1, 0.4], ['blanket', 0, 0.9, 0], ['hen', 0.1, -0.45, 0.6], ['tyre', 1.05, 0.6, 0.3], ['bucket', -0.95, 0.7, 0], ['ivy', 0.55, -0.9, 0], ['box', -1.0, -0.5, 0.5], ['plank', 0.95, -0.4, 0.1], ['ivy', -0.5, -1.0, 1]],
    magpie: [['hay', 0.35, -1.5, 0.2], ['hay', -0.35, -1.25, 1.4], ['hen', 0, -0.05, 2.2], ['churn', 0.3, -1.95, 0], ['ivy', 0.6, 1.5, 0], ['ivy', -0.5, 1.8, 1], ['tyre', 1.2, 1.2, 0.3], ['plank', -1.2, 0.2, 0], ['box', -1.2, -1.4, 0.4], ['blanket', 0, 1.2, 0.1]],
    sandpiper: [['crab', 0.1, 1.0, 0.5], ['bucket', 0.1, -0.25, 0], ['weed', 0.45, 0.5, 0], ['weed', -0.4, -0.9, 1], ['net', 0, -0.4, 0], ['box', 1.35, 0, 0.3], ['plank', -1.35, 0.1, 0.1], ['weed', -0.1, 1.4, 2], ['tyre', 1.3, 1.0, 0.2]],
    flamingo: [['hay', 0.4, 0, 0.2], ['hay', -0.4, -0.7, 1.2], ['hen', 0, 1.7, 0.4], ['blanket', 0, -1.9, 0], ['ivy', 0.8, -1.4, 0], ['ivy', -0.8, 1.9, 1], ['churn', -1.3, 0.8, 0], ['tyre', 1.3, 1.4, 0.3], ['box', 1.35, -0.6, 0.6], ['plank', -1.35, -1.2, 0]],
    firecrest: [['blanket', 0, 1.0, 0], ['bucket', 0, -0.4, 0], ['hen', 0, -1.3, 1], ['ivy', 0.25, 0.3, 0], ['ivy', -0.25, 1.5, 1], ['tyre', 1.0, 0.1, 0.4], ['tyre', -1.0, -0.2, 0.2], ['box', 0.95, -1.9, 0.3], ['plank', -1.0, 1.3, 0]],
    nightjar: [['blanket', 0, 1.6, 0], ['blanket', 0, -1.6, 0.1], ['hen', 0, -0.2, 0.7], ['ivy', 0.7, 0.6, 0], ['ivy', -0.7, -1.1, 1], ['hay', 0.1, 0.45, 0.6], ['churn', 1.25, 1.2, 0], ['tyre', -1.25, 0.6, 0.3], ['box', -1.25, -1.3, 0.2], ['plank', 1.25, -0.8, 0]]
  };
  W.junk = function (id) { return JUNK[id]; };
  var TOY = {};
  W.toy = function (kind) {
    if (TOY[kind]) return TOY[kind];
    var l = [], i, a;
    if (kind === 'hay') { l.push(col(MK.box(0.62, 0.36, 0.42, 0.05), function (x, y, z) { return (Math.round(x * 60) + Math.round(z * 40)) % 2 ? '#e8bf4f' : '#d8a636'; }, WD)); both(function (s) { l.push(col(at(MK.cube(0.02, 0.375, 0.435, 0.005), s * 0.16, 0, 0), '#a8622c')); }); }
    if (kind === 'blanket') { var p = []; for (i = 0; i <= 8; i++) p.push([]); l.push(col(MK.blob(18, 10, function (d) { return [d[0] * 0.62, d[1] * 0.05 + 0.03 * Math.sin(d[0] * 9) * Math.cos(d[2] * 7) - 0.12 * Math.pow(Math.abs(d[0]), 3), d[2] * 0.42]; }), function (x, y, z) { return (Math.floor(x * 7 + 50) + Math.floor(z * 7 + 50)) % 2 ? '#c2413a' : '#f0d9b0'; })); }
    if (kind === 'tyre') l.push(at(col(MK.wheelTurn([[0.17, -0.09], [0.27, -0.1], [0.31, -0.06], [0.31, 0.06], [0.27, 0.1], [0.17, 0.09]], 22), '#22242b', { r: 0.9 }), 0, 0, 0, 0, 0, PI / 2));
    if (kind === 'bucket' || kind === 'churn') { var r = kind === 'churn' ? [[0, 0], [0.17, 0], [0.18, 0.36], [0.1, 0.46], [0.1, 0.52], [0.13, 0.54], [0, 0.55]] : [[0, 0], [0.12, 0], [0.17, 0.3], [0.185, 0.3], [0.185, 0.32], [0.155, 0.31], [0.11, 0.03], [0, 0.03]]; l.push(col(at(MK.turn(r, 18), 0, -0.2, 0), kind === 'churn' ? '#b8c2d0' : '#4d7dff', ST)); }
    if (kind === 'box') { l.push(col(MK.box(0.44, 0.34, 0.36, 0.02), '#c98a4b', WD)); [-0.1, 0.1].forEach(function (y) { l.push(col(at(MK.cube(0.46, 0.05, 0.38, 0.005), 0, y, 0), '#a8622c', WD)); }); }
    if (kind === 'plank') { l.push(col(at(MK.box(0.16, 0.035, 1.5, 0.01), 0, 0, 0), '#b98a55', WD), col(at(MK.box(0.16, 0.035, 1.3, 0.01), 0.1, 0.04, 0.05, 0, 0.16), '#a07445', WD)); }
    if (kind === 'ivy' || kind === 'weed') { var g = kind === 'ivy' ? ['#3fae4a', '#2f8f3e', '#63c95a'] : ['#2f7f5a', '#3f9a5e', '#6aa84a'], R = MK.rand(kind.length * 7 + 3); for (i = 0; i < 16; i++) { a = R() * PI * 2; var d = Math.sqrt(R()) * 0.3; l.push(col(at(MK.ball(0.075 + R() * 0.05, 0.03, 0.06 + R() * 0.05, 7), Math.cos(a) * d, 0.02 + R() * 0.07, Math.sin(a) * d * 1.3, R() - 0.5, R() * 3, R() - 0.5), g[i % 3], WD)); } }
    if (kind === 'net') { for (i = -3; i <= 3; i++) { l.push(col(MK.tube([[i * 0.13, 0.02, -0.42], [i * 0.13, 0.06, 0], [i * 0.13, 0.02, 0.42]], 0.01, 4), '#d8c49a'), col(MK.tube([[-0.42, 0.02, i * 0.13], [0, 0.06, i * 0.13], [0.42, 0.02, i * 0.13]], 0.01, 4), '#d8c49a')); } both(function (s) { l.push(col(at(MK.ball(0.06, 0.06, 0.06, 10), s * 0.4, 0.05, 0.4), '#ff7a1a')); }); }
    if (kind === 'crab') { l.push(col(MK.ball(0.17, 0.09, 0.13, 14), '#ff5a36', { r: 0.4 })); both(function (s) { l.push(col(at(MK.ball(0.075, 0.05, 0.06, 10), s * 0.2, 0.04, 0.13), '#ff5a36', { r: 0.4 }), col(at(MK.ball(0.028, 0.028, 0.028, 8), s * 0.05, 0.12, 0.08), '#ffffff'), col(at(MK.ball(0.014, 0.014, 0.014, 6), s * 0.05, 0.125, 0.105), '#16181d')); for (var q = 0; q < 3; q++) l.push(col(MK.tube([[s * 0.13, 0, -0.06 + q * 0.06], [s * 0.24, 0.03, -0.09 + q * 0.07], [s * 0.28, -0.08, -0.1 + q * 0.08]], 0.014, 5), '#e0452a')); }); }
    if (kind === 'hen') {
      l.push(col(MK.blob(16, 12, function (d) { return [d[0] * 0.15, d[1] * 0.15 + (d[2] < 0 ? -d[2] * 0.07 : 0), d[2] * 0.21]; }), '#fff4e0'), col(at(MK.ball(0.085, 0.1, 0.085, 12), 0, 0.17, 0.15), '#fff4e0'), col(at(MK.ball(0.02, 0.05, 0.06, 8), 0, 0.27, 0.15), '#e8322a'), col(at(MK.ball(0.02, 0.035, 0.02, 8), 0, 0.1, 0.23), '#e8322a'), col(at(MK.turn([[0, 0.07], [0.03, 0], [0, 0]], 8), 0, 0.165, 0.22, PI / 2), '#ffb02e'), col(at(MK.box(0.06, 0.2, 0.13, 0.03), 0, 0.14, -0.22, -0.6), '#e9d5b0'));
      both(function (s) { l.push(col(at(MK.ball(0.013, 0.016, 0.01, 6), s * 0.065, 0.19, 0.2), '#16181d'), col(at(MK.ball(0.035, 0.08, 0.13, 10), s * 0.145, 0.02, -0.02), '#f0dcb8'), col(MK.tube([[s * 0.05, -0.12, 0], [s * 0.05, -0.22, 0.01], [s * 0.05, -0.22, 0.07]], 0.012, 5, { straight: true }), '#ffb02e')); });
    }
    return (TOY[kind] = MK.join(l));
  };

  if (GH) GH.Wrecks = W;
  if (typeof module !== 'undefined' && module.exports) module.exports = W;
})(typeof window !== 'undefined' ? window : globalThis);
