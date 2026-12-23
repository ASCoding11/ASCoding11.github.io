/*
 * The intro film's Chicago set (see intro/ in README.md): Harper Memorial Library across a lawn at sunrise, with
 * the red-roofed Gothic ranges of the quadrangles either side of it, and Rockefeller Chapel 320 m to the east.
 * Built from the kit's parts at real sizes (metres). These are our own models made from memory of the buildings'
 * main lines (two unlike towers and a row of great reading-room windows; a long buttressed nave under one tall
 * tower), not surveys, and nothing here is copied from a photograph or a plan.
 *
 * The world: x to the east, y up, z to the south (towards the camera). Harper's front is the plane z = 0.
 */
(function (G) {
  'use strict';
  var K = G.ASKit, PI = Math.PI;

  var ELM = { h: 23, trunk: 0.5, fork: 0.3, spread: [0.4, 0.52, 0.72, 0.85], up: 0.13, droop: 0.2, levels: 4, kids: [5, 3, 3, 3], ratio: 0.73, leaves: 4.6, card: 1.55, taper: 0.6, leaf: 'leafE',
    tints: [[0.15, 0.24, 0.045], [0.2, 0.29, 0.05], [0.25, 0.31, 0.055], [0.36, 0.36, 0.06], [0.5, 0.4, 0.06]] };
  var ELM_GOLD = { h: 20, trunk: 0.42, fork: 0.28, spread: [0.45, 0.55, 0.72, 0.85], up: 0.12, droop: 0.18, levels: 4, kids: [5, 3, 3, 3], ratio: 0.73, leaves: 4.4, card: 1.5, taper: 0.6, leaf: 'leafE',
    tints: [[0.52, 0.42, 0.055], [0.6, 0.44, 0.05], [0.42, 0.4, 0.06], [0.3, 0.33, 0.06]] };
  var IVY = [[0.3, 0.028, 0.03], [0.4, 0.045, 0.035], [0.22, 0.02, 0.025], [0.46, 0.13, 0.04], [0.09, 0.15, 0.04], [0.34, 0.04, 0.03]];
  var LITTER = [[0.62, 0.46, 0.08], [0.56, 0.38, 0.06], [0.3, 0.17, 0.07], [0.5, 0.3, 0.06], [0.42, 0.09, 0.05], [0.66, 0.52, 0.12]];

  function copy(o, more) { var c = {}, k; for (k in o) c[k] = o[k]; for (k in more) c[k] = more[k]; return c; }

  // a square tower: four walls with the same openings, corner turrets, string courses and battlements
  function tower(b, o) {
    var w = o.w, h = o.h, half = w / 2, t = 0.9, k, i;
    for (k = 0; k < 4; k++) {
      b.push(); b.turn(k * PI / 2); b.move(-half, 0, half);
      b.set(o.key || 'lime'); b.tint(1);
      b.wall(w, h, t, o.faces(k), { sides: false });
      b.set('trim');
      for (i = 0; i < o.courses.length; i++) b.course(o.tr, w - o.tr, o.courses[i], 0.22, 0.1);
      // a base that steps out
      b.box(o.tr - 0.2, 0, 0, w - o.tr + 0.2, 0.9, 0.22, 'zy'); b.quad(o.tr - 0.2, 0.9, 0.22, w - o.tr + 0.2, 0.9, 0.22, w - o.tr + 0.2, 1.2, 0, o.tr - 0.2, 1.2, 0);
      b.set(o.key || 'lime');
      b.push(); b.move(o.tr * 0.7, h, 0); b.battlement(w - o.tr * 1.4, 0.55, { base: 0.7, merlon: 0.95, mw: 1.05, cw: 0.7 }); b.pop();
      b.pop();
    }
    // the corner turrets
    for (k = 0; k < 4; k++) {
      var sx = k === 0 || k === 3 ? -1 : 1, sz = k < 2 ? 1 : -1;
      b.push(); b.move(sx * (half - 0.15), 0, sz * (half - 0.15)); b.set(o.key || 'lime'); b.tint(1);
      b.turret(o.tr, h + o.trUp, { bands: o.courses.concat([h + 0.1]), slits: o.slits, top: o.top, capH: o.capH, capKey: 'lead', capBottom: false });
      b.pop();
    }
    // a flat lead roof inside the parapet
    b.set('lead'); b.tint(0.8); b.quad(-half, h + 0.1, half, half, h + 0.1, half, half, h + 0.1, -half, -half, h + 0.1, -half);
  }

  /* ---------- Harper Memorial Library ---------- */
  function harper(b) {
    var R = K.RNG(41), i, bays = 7, L = 46, bw = L / bays, H = 22.4, t = 0.75;
    b.group('harper');
    // the middle: ground floor, a floor of offices, then the great reading room behind seven tall windows
    b.push(); b.move(-L / 2, 0, 0);
    var ops = [];
    for (i = 0; i < bays; i++) {
      var x = (i + 0.5) * bw, mid = i === 3;
      if (mid) ops.push({ x: x, y: 0.45, w: 3.4, h: 5.6, type: 'two', k: 0.8, fill: K.doorFill({ recess: 0.62, orders: 4 }) });
      else ops.push({ x: x, y: 1.9, w: 2.7, h: 3.3, type: 'four', rise: 0.55, fill: K.gothic({ lights: 3, recess: 0.22, lit: R() < 0.4 ? 0.5 : 0 }) });
      ops.push({ x: x, y: 7.5, w: 2.9, h: 2.7, type: 'flat', fill: K.mullion({ lights: 4, rows: 2, lit: R() < 0.3 ? 0.4 : 0 }) });
      ops.push({ x: x, y: 11.9, w: 3.9, h: 8.2, type: 'four', rise: 1.25, fill: K.gothic({ lights: 4, transom: 0.44, recess: 0.3, lit: R() < 0.55 ? 0.22 + R() * 0.2 : 0 }) });
    }
    b.set('lime'); b.tint(1);
    b.wall(L, H, t, ops, { sides: false });
    b.set('trim');
    b.box(0, 0, 0, L, 1.0, 0.2, 'zy'); b.quad(0, 1.0, 0.2, L, 1.0, 0.2, L, 1.3, 0, 0, 1.3, 0);
    b.course(0, L, 6.55, 0.2, 0.09); b.course(0, L, 11.2, 0.24, 0.11); b.course(0, L, 21.0, 0.2, 0.09);
    // carved panels in a band under the parapet
    for (i = 0; i < bays; i++) { b.push(); b.move((i + 0.5) * bw, 21.15, 0); b.tint(0.97); b.box(-1.5, 0, 0, 1.5, 0.85, 0.05, 'z'); b.tint(0.8); for (var q = -2; q <= 2; q++) b.box(q * 0.56 - 0.2, 0.14, 0.05, q * 0.56 + 0.2, 0.7, 0.085, 'z'); b.pop(); }
    b.tint(1);
    // buttresses between the bays, each ending in a pinnacle above the parapet
    for (i = 1; i < bays; i++) {
      b.push(); b.move(i * bw, 0, 0); b.set('lime');
      var top = b.buttress(1.05, [[7.2, 1.25], [7.0, 0.95], [6.4, 0.62]]);
      b.box(-0.42, top - 0.4, 0, 0.42, H + 1.5, 0.42, 'zy');
      b.set('trim'); b.move(0, H + 1.5, 0.12); b.pinnacle(0.78, 1.5, 2.7);
      b.pop();
    }
    b.set('lime'); b.push(); b.move(0, H, 0); b.battlement(L, 0.55, { base: 0.62, merlon: 0.85, mw: 1.0, cw: 0.66 }); b.pop();
    // a low lead roof behind the parapet, and a plain back so the building is solid
    b.set('lead'); b.tint(0.85); b.push(); b.move(0, H + 0.2, -8.2); b.gableRoof(L, 15.4, 0.3, { ridge: false }); b.pop();
    b.set('lime'); b.tint(0.9); b.quad(L, 0, -16, 0, 0, -16, 0, H + 1, -16, L, H + 1, -16);
    b.pop();

    // the towers: the west one battlemented all the way up, the east one under lead caps
    var faces = function (west) {
      return function (k) {
        var o = [], c = 5.6, lit = k === 0 ? 0.3 : 0;
        if (k === 0 && west) o.push({ x: c, y: 0.45, w: 2.5, h: 4.6, type: 'two', k: 0.85, fill: K.doorFill({ recess: 0.55, orders: 3 }) });
        else o.push({ x: c, y: 2.2, w: 2.7, h: 4.6, type: 'two', k: 0.95, fill: K.gothic({ lights: 3, recess: 0.3, lit: lit }) });
        o.push({ x: c, y: 10.4, w: 2.5, h: 4.6, type: 'four', rise: 0.8, fill: K.gothic({ lights: 3, recess: 0.3, transom: 0.5 }) });
        o.push({ x: c - 1.55, y: 19.2, w: 1.15, h: 4.6, type: 'two', k: 1.3, fill: K.gothic({ lights: 1, recess: 0.3 }) });
        o.push({ x: c + 1.55, y: 19.2, w: 1.15, h: 4.6, type: 'two', k: 1.3, fill: K.gothic({ lights: 1, recess: 0.3 }) });
        o.push({ x: c, y: 28.0, w: 4.6, h: 8.6, type: 'two', k: 0.92, fill: K.gothic({ lights: 4, transom: 0.46, recess: 0.36, lit: west && k === 0 ? 0.25 : 0 }) });
        return o;
      };
    };
    b.push(); b.move(-28.6, 0, -4.2);
    tower(b, { w: 11.2, h: 38.5, faces: faces(true), courses: [9.2, 17.6, 26.6, 37.6], tr: 1.55, trUp: 3.6, top: 'cren', slits: [4, 12, 20, 29, 34] });
    b.pop();
    b.push(); b.move(28.6, 0, -4.2);
    tower(b, { w: 11.2, h: 38.5, faces: faces(false), courses: [9.2, 17.6, 26.6, 37.6], tr: 1.55, trUp: 2.4, top: 'ogee', capH: 4.6, slits: [4, 12, 20, 29, 34] });
    b.pop();

    // the ranges either side, under red tile
    b.group('wings');
    b.push(); b.move(-34.4 - 46, 0, -2.4);
    K.range(b, { len: 46, bays: 9, floors: [[1.7, 2.5, 2.2], [5.6, 2.5, 2.2], [9.5, 2.3, 2.0]], eave: 13.2, depth: 14, roof: 'tile', pitch: 50, gables: [2, 6], gw: 7.4, ivy: 0.6, ivyTo: 11, ivyTints: IVY, seed: 3, lit: 0.22, door: 4 });
    b.pop();
    b.push(); b.move(34.4, 0, -2.4);
    K.range(b, { len: 46, bays: 9, floors: [[1.7, 2.5, 2.2], [5.6, 2.5, 2.2], [9.5, 2.3, 2.0]], eave: 13.2, depth: 14, roof: 'tile', pitch: 50, gables: [1, 5], gw: 7.4, ivy: 0.55, ivyTo: 10, ivyTints: IVY, seed: 8, lit: 0.22, door: 3 });
    b.pop();
  }

  /* ---------- Rockefeller Chapel ---------- */
  // a belfry opening: a tall lancet filled with stone louvres
  function louvre(b, op) {
    var A = K.Arch(op), out = A.outline(8), i, n = Math.floor((A.spring - 0.3) / 0.62);
    b.set('trim'); b.tint(1);
    b.extrude(out, [K.offsetPts(out, -0.16)], -0.55, -0.3, { sides: false, chamfer: 0.03 });
    b.set('dark'); b.tint(0.4); b.extrude(K.offsetPts(out, -0.1), [], -1.0, -0.9, { sides: false });
    b.set('trim'); b.tint(0.82);
    for (i = 0; i < n; i++) { var y = 0.3 + i * 0.62; b.quad(-op.w / 2 + 0.14, y, -0.42, op.w / 2 - 0.14, y, -0.42, op.w / 2 - 0.14, y + 0.42, -0.86, -op.w / 2 + 0.14, y + 0.42, -0.86); b.quad(-op.w / 2 + 0.14, y - 0.07, -0.42, op.w / 2 - 0.14, y - 0.07, -0.42, op.w / 2 - 0.14, y, -0.42, -op.w / 2 + 0.14, y, -0.42); }
    b.tint(1);
  }
  function chapel(b) {
    var i, k, W2 = 11.2, H = 24.5, LEN = 80, pitch = 0.78, t = 1.1, ridge = H + Math.tan(pitch) * W2;
    b.group('chapel');
    // the south front: a great window over the door, between two massive piers, under a gable lined with figures
    b.push(); b.move(-W2, 0, 0);
    var out = [[0, 0], [W2 * 2, 0], [W2 * 2, H], [W2, ridge + 0.5], [0, H]];
    b.set('lime'); b.tint(1);
    b.wall(W2 * 2, H, t, [
      { x: W2, y: 0.5, w: 4.8, h: 7.6, type: 'two', k: 0.85, fill: K.doorFill({ recess: 1.0, orders: 5 }) },
      { x: W2, y: 9.6, w: 9.6, h: 16.6, type: 'two', k: 0.98, fill: K.gothic({ lights: 6, transom: 0.47, recess: 0.6, frame: 0.2, lit: 0.12 }) }
    ], { outline: out, sides: false });
    b.set('trim');
    b.box(0, 0, 0, W2 * 2, 1.3, 0.3, 'zy'); b.quad(0, 1.3, 0.3, W2 * 2, 1.3, 0.3, W2 * 2, 1.7, 0, 0, 1.7, 0);
    b.course(0, W2 * 2, 8.9, 0.3, 0.14);
    // the coping up the gable, the figures in their niches below it, and the cross
    var L = Math.hypot(W2, ridge + 0.5 - H), ang = Math.atan2(ridge + 0.5 - H, W2);
    for (k = -1; k <= 1; k += 2) {
      b.push(); b.move(W2 + k * W2, H, 0); if (k > 0) { b.turn(PI); b.move(0, 0, t); } b.roll(ang);
      b.set('trim'); b.tint(1); b.box(-0.2, 0, -t - 0.1, L + 0.1, 0.3, 0.16);
      for (i = 0; i < 7; i++) {
        var u = 1.7 + i * (L - 2.6) / 7;
        b.push(); b.move(u, -0.25, k > 0 ? -t : 0); b.roll(-ang); if (k > 0) { b.turn(PI); }
        b.set('dark'); b.tint(0.5); b.box(-0.36, -1.75, 0.0, 0.36, -0.1, 0.02, 'z');
        b.set('trim'); b.tint(0.95); b.box(-0.46, -1.9, 0, 0.46, -1.75, 0.16, 'z'); b.tri(-0.46, -0.1, 0.1, 0.46, -0.1, 0.1, 0, 0.5, 0.1); b.box(-0.46, -1.75, 0, -0.36, -0.1, 0.1, 'z'); b.box(0.36, -1.75, 0, 0.46, -0.1, 0.1, 'z');
        b.tint(0.88); b.push(); b.move(0, -1.72, 0.1); b.lathe([[0.17, 0], [0.19, 0.5], [0.15, 0.95], [0.2, 1.08], [0.1, 1.22], [0.12, 1.38], [0.0, 1.5]], 6); b.pop();
        b.pop();
      }
      b.pop();
    }
    b.push(); b.move(W2, ridge + 0.8, -t / 2); b.set('trim'); b.tint(1); b.box(-0.22, 0, -0.22, 0.22, 0.9, 0.22); b.box(-0.13, 0.9, -0.13, 0.13, 3.2, 0.13); b.box(-0.8, 2.1, -0.13, 0.8, 2.36, 0.13); b.pop();
    b.pop();
    // the two great piers at the corners of the front
    for (k = -1; k <= 1; k += 2) {
      b.push(); b.move(k * (W2 + 0.6), 0, -1.2); b.set('lime'); b.tint(1);
      b.box(-2.2, 0, -2.2, 2.2, 17, 2.2, 'y'); b.taper(-2.2, 17, -2.2, 2.2, 18, 2.2, 0.35, 0.35, 'yY');
      b.box(-1.85, 18, -1.85, 1.85, 26.5, 1.85, 'yY'); b.taper(-1.85, 26.5, -1.85, 1.85, 27.4, 1.85, 0.35, 0.35, 'yY');
      b.box(-1.5, 27.4, -1.5, 1.5, 31, 1.5, 'yY');
      b.set('trim'); b.box(-2.32, 0, -2.32, 2.32, 1.3, 2.32, 'y'); b.box(-1.6, 30.7, -1.6, 1.6, 31.05, 1.6);
      // a niche with a figure high on each face, then the crown of pinnacles
      for (var f = 0; f < 4; f++) {
        b.push(); b.turn(f * PI / 2); b.move(0, 19.5, 1.85);
        b.set('dark'); b.tint(0.5); b.box(-0.55, 0, 0, 0.55, 4.2, 0.02, 'z');
        b.set('trim'); b.tint(0.95); b.box(-0.7, -0.25, 0, 0.7, 0, 0.3, 'z'); b.tri(-0.7, 4.2, 0.12, 0.7, 4.2, 0.12, 0, 5.3, 0.12); b.box(-0.7, 0, 0, -0.55, 4.2, 0.12, 'z'); b.box(0.55, 0, 0, 0.7, 4.2, 0.12, 'z');
        b.tint(0.88); b.push(); b.move(0, 0, 0.16); b.lathe([[0.3, 0], [0.34, 1.2], [0.26, 2.3], [0.36, 2.6], [0.17, 2.9], [0.2, 3.25], [0.0, 3.5]], 7); b.pop();
        b.pop();
      }
      b.set('trim'); b.tint(1);
      b.push(); b.move(0, 31, 0); b.pinnacle(1.5, 2.6, 5.2);
      for (var c = 0; c < 4; c++) { b.push(); b.move((c % 2 ? 1 : -1) * 1.15, 0, (c < 2 ? 1 : -1) * 1.15); b.pinnacle(0.55, 1.2, 2.2); b.pop(); }
      b.pop();
      b.pop();
    }
    // the two buttresses beside the great window
    for (k = -1; k <= 1; k += 2) { b.push(); b.move(k * 5.9, 0, 0); b.set('lime'); b.tint(1); var bt = b.buttress(1.25, [[9, 1.7], [8.5, 1.25], [7.2, 0.8]]); b.set('trim'); b.move(0, bt, 0.2); b.pinnacle(0.8, 1.4, 2.4); b.pop(); }

    // the long sides: five tall windows between deep buttresses, then the transept
    for (k = -1; k <= 1; k += 2) {
      b.push(); b.move(k * W2, 0, k < 0 ? -LEN : -3.4); b.turn(k * PI / 2);   // the wall runs along local +x and faces outwards
      var len = LEN - 3.4, ops = [], bw = 9.6, nb = 5, x0 = k < 0 ? len - 5 - nb * bw : 5;
      for (i = 0; i < nb; i++) {
        var xb = x0 + (i + 0.5) * bw;
        ops.push({ x: xb, y: 9.2, w: 4.6, h: 13.2, type: 'two', k: 0.95, fill: K.gothic({ lights: 3, transom: 0.48, recess: 0.5, lit: i % 2 ? 0.1 : 0 }) });
        ops.push({ x: xb, y: 2.6, w: 2.2, h: 2.4, type: 'flat', fill: K.mullion({ lights: 3, rows: 1 }) });
      }
      b.set('lime'); b.tint(1); b.wall(len, H, t, ops, { sides: false });
      b.set('trim'); b.box(0, 0, 0, len, 1.3, 0.3, 'zy'); b.quad(0, 1.3, 0.3, len, 1.3, 0.3, len, 1.7, 0, 0, 1.7, 0); b.course(0, len, 8.5, 0.3, 0.14); b.course(0, len, H - 0.5, 0.3, 0.14);
      for (i = 0; i <= nb; i++) {
        b.push(); b.move(x0 + i * bw, 0, 0); b.set('lime'); b.tint(1);
        var tp = b.buttress(1.6, [[9, 2.9], [8.2, 2.2], [6.8, 1.5]]);
        b.box(-0.6, tp - 0.3, 0, 0.6, H + 1.6, 0.6, 'zy');
        b.set('trim'); b.move(0, H + 1.6, 0.15); b.pinnacle(1.0, 1.9, 3.4);
        b.pop();
      }
      b.set('lime'); b.push(); b.move(0, H, 0); b.battlement(len, 0.6, { base: 0.9, merlon: 0.6, mw: 1.3, cw: 0.5 }); b.pop();
      // the transept: a gabled arm standing out near the far end
      var tx = k < 0 ? 5 + 7 : len - 5 - 7 - 0;
      b.push(); b.move(tx - 7.5, 0, 4.4); b.set('lime'); b.tint(1);
      b.wall(15, H, t, [{ x: 7.5, y: 8.4, w: 6.4, h: 14, type: 'two', k: 0.96, fill: K.gothic({ lights: 4, transom: 0.47, recess: 0.5 }) }, { x: 7.5, y: 0.5, w: 2.6, h: 4.6, type: 'two', k: 0.85, fill: K.doorFill({ recess: 0.7, orders: 3 }) }], { sides: true });
      b.quad(0, 0, -4.4, 0, 0, 0, 0, H, 0, 0, H, -4.4); b.quad(15, 0, 0, 15, 0, -4.4, 15, H, -4.4, 15, H, 0);
      b.push(); b.move(7.5, H, 0); var th = b.gable(15, pitch, t, [{ x: 0, y: 1.2, w: 1.4, h: 3.2, type: 'two', k: 1.2, fill: K.gothic({ lights: 1 }) }], {}); b.pop();
      b.set('slate'); b.quad(15.2, H, 0, 15.2, H, -4.4 - 4, 7.5, H + Math.tan(pitch) * 7.5, -4.4 - Math.tan(pitch) * 7.5 / Math.tan(pitch), 7.5, H + Math.tan(pitch) * 7.5, 0); b.quad(-0.2, H, -4.4 - 4, -0.2, H, 0, 7.5, H + Math.tan(pitch) * 7.5, 0, 7.5, H + Math.tan(pitch) * 7.5, -4.4 - 7.5);
      for (i = 0; i < 2; i++) { b.push(); b.move(i ? 15 : 0, 0, -0.4); b.turn(i ? PI / 4 : -PI / 4); b.set('lime'); var t2 = b.buttress(1.4, [[9, 2.2], [8, 1.6], [6.6, 1.0]]); b.set('trim'); b.move(0, t2, 0.2); b.pinnacle(0.9, 1.6, 2.8); b.pop(); }
      b.pop();
      b.pop();
    }
    // the roof and the north end
    b.set('slate'); b.tint(0.95); b.push(); b.move(0, H + 0.3, -1.0); b.turn(PI / 2); b.gableRoof(LEN - 1, W2 * 2 - 0.6, pitch, {}); b.pop();
    b.set('lime'); b.tint(1); b.push(); b.move(W2, 0, -LEN); b.turn(PI); b.wall(W2 * 2, H, t, [{ x: W2, y: 10, w: 7, h: 13, type: 'two', k: 0.98, fill: K.gothic({ lights: 5, transom: 0.47, recess: 0.5 }) }], { outline: out, sides: false }); b.pop();

    // the tower, standing at the north-east
    b.push(); b.move(W2 + 2.5, 0, -62);
    var TW = 12.4, TH = 55, half = TW / 2;
    for (k = 0; k < 4; k++) {
      b.push(); b.turn(k * PI / 2); b.move(-half, 0, half);
      b.set('lime'); b.tint(1);
      b.wall(TW, TH, 1.3, [
        { x: half - 2.05, y: 33.5, w: 2.5, h: 17.5, type: 'two', k: 1.25, fill: louvre },
        { x: half + 2.05, y: 33.5, w: 2.5, h: 17.5, type: 'two', k: 1.25, fill: louvre },
        { x: half, y: 24.5, w: 1.5, h: 4.4, type: 'two', k: 1.2, fill: K.gothic({ lights: 1, recess: 0.4 }) },
        { x: half, y: 13, w: 1.3, h: 3.6, type: 'two', k: 1.2, fill: K.gothic({ lights: 1, recess: 0.4 }) },
        { x: half, y: 3, w: 1.3, h: 3.2, type: 'two', k: 1.2, fill: K.gothic({ lights: 1, recess: 0.4 }) }
      ], { sides: false });
      b.set('trim'); b.course(0, TW, 10.5, 0.3, 0.14); b.course(0, TW, 21.5, 0.3, 0.14); b.course(0, TW, 32.2, 0.34, 0.18); b.course(0, TW, TH - 0.4, 0.4, 0.22);
      b.box(0, 0, 0, TW, 1.3, 0.3, 'zy');
      // blind tracery over the belfry openings
      b.tint(0.97); for (i = 0; i < 6; i++) { b.push(); b.move(1.6 + i * 1.84, 51.8, 0); b.box(-0.07, 0, 0, 0.07, 2.4, 0.09, 'z'); b.pop(); }
      b.tint(1);
      // a buttress at each end of the face, stepping back as it climbs
      for (i = 0; i < 2; i++) { b.push(); b.move(i ? TW - 0.9 : 0.9, 0, 0); b.set('lime'); var tb = b.buttress(1.8, [[12, 2.4], [11, 1.9], [11, 1.4], [10.5, 0.9], [9.5, 0.45]], { steep: 2.2 }); b.pop(); }
      b.set('lime'); b.push(); b.move(1.2, TH, 0); b.battlement(TW - 2.4, 0.7, { base: 1.1, merlon: 1.1, mw: 1.1, cw: 0.7 }); b.pop();
      // a small pinnacle in the middle of each side
      b.set('trim'); b.push(); b.move(half, TH + 2.2, -0.35); b.pinnacle(0.8, 1.6, 3.0); b.pop();
      b.pop();
    }
    for (k = 0; k < 4; k++) {   // the four corner pinnacles
      b.push(); b.move((k === 0 || k === 3 ? -1 : 1) * (half - 0.4), TH, (k < 2 ? 1 : -1) * (half - 0.4));
      b.set('lime'); b.tint(1); b.box(-1.1, -0.2, -1.1, 1.1, 2.4, 1.1, 'y');
      b.set('trim'); b.move(0, 2.4, 0); b.pinnacle(1.9, 3.4, 6.4);
      for (var c2 = 0; c2 < 4; c2++) { b.push(); b.move((c2 % 2 ? 1 : -1) * 0.95, 0, (c2 < 2 ? 1 : -1) * 0.95); b.pinnacle(0.5, 1.6, 2.4); b.pop(); }
      b.pop();
    }
    b.set('lead'); b.tint(0.8); b.quad(-half, TH + 0.1, half, half, TH + 0.1, half, half, TH + 0.1, -half, -half, TH + 0.1, -half);
    b.pop();
  }

  /* ---------- the ground, the walks and everything growing ---------- */
  function grounds(b) {
    var i, R = K.RNG(77);
    b.group('ground');
    b.set('lawn'); b.tint(1);
    b.quad(-420, 0, 320, 760, 0, 320, 760, 0, -260, -420, 0, -260);
    b.set('pathC'); b.tint(1);
    function strip(x0, z0, x1, z1) { b.quad(x0, 0.025, z1, x1, 0.025, z1, x1, 0.025, z0, x0, 0.025, z0); }
    strip(-2.3, 5, 2.3, 300);                       // the walk up to Harper's door
    strip(-82, 0.4, 82, 5.4);                       // the terrace along the front
    strip(-110, 46, 110, 49.6);                     // the cross walk
    strip(-110, 150, 440, 154.5);                   // the far walk, running east to the chapel
    b.push(); b.move(0, 0.03, 47.8); b.prism(12, 7.5, 7.5, 0, 0, 0, 'Y'); b.pop();   // where the walks meet
    strip(317.6, 1.2, 322.4, 150);                  // the chapel's own walk
    strip(296, 1.0, 344, 6.5);
    // kerbs of darker turf worn along the main walk
    b.set('lawn'); b.tint(0.62, 0.6, 0.5);
    b.quad(-2.75, 0.012, 300, -2.3, 0.012, 300, -2.3, 0.012, 55.3, -2.75, 0.012, 55.3); b.quad(2.3, 0.012, 300, 2.75, 0.012, 300, 2.75, 0.012, 55.3, 2.3, 0.012, 55.3);
    b.tint(1);

    // lamps along the walk
    b.group('props');
    for (i = 0; i < 4; i++) for (var s = -1; s <= 1; s += 2) { b.push(); b.move(s * 3.3, 0, 12 + i * 18); K.lamp(b); b.pop(); }
    for (i = 0; i < 4; i++) { b.push(); b.move(314.5 + (i % 2) * 11, 0, 16 + i * 22); K.lamp(b); b.pop(); }

    // trees: elms standing clear of the towers, more of them in front of the ranges, a few close to the camera
    var spots = [
      [-14.5, 101, 24, 1], [23.5, 99, 22, 0], [-19, 68, 23, 0], [17.5, 70, 22, 1], [-46, 82, 23, 0], [44, 86, 22, 0],
      [-52, 30, 21, 0], [-70, 24, 22, 1], [-39, 22, 19, 0], [50, 28, 21, 0], [68, 22, 22, 0], [40, 20, 18, 1],
      [-84, 60, 23, 0], [82, 62, 22, 1], [-64, 110, 24, 0], [66, 112, 22, 0], [-30, 128, 23, 0], [34, 130, 22, 1],
      [-100, 22, 22, 0], [102, 20, 23, 0], [-112, 84, 22, 1], [114, 80, 21, 0]
    ];
    b.group('trees');
    spots.forEach(function (sp, n) {
      b.push(); b.move(sp[0], 0, sp[1]); b.turn(R() * 6.28);
      K.tree(b, copy(sp[3] ? ELM_GOLD : ELM, { h: sp[2] * (0.94 + R() * 0.12) }), 100 + n * 7);
      b.pop();
    });
    // the chapel's lawn
    var cs = [[354, 60, 23, 1], [384, 35, 22, 0], [396, 70, 23, 0], [364, 104, 22, 1], [402, 104, 21, 0], [290, 40, 22, 0], [276, 12, 23, 1], [300, 84, 22, 0], [262, 60, 22, 0],
      [284, -34, 22, 0], [262, -70, 23, 1], [292, -104, 22, 0], [318, -124, 23, 0], [348, -120, 22, 1], [372, -96, 23, 0], [386, -52, 22, 0], [398, -14, 21, 1], [410, 30, 22, 0], [250, 100, 22, 0], [240, 30, 23, 0], [244, -30, 22, 1], [330, -150, 24, 0], [380, -140, 23, 0], [420, -80, 22, 0], [428, 70, 22, 1]];
    b.group('trees2');
    cs.forEach(function (sp, n) {
      b.push(); b.move(sp[0], 0, sp[1]); b.turn(R() * 6.28);
      K.tree(b, copy(sp[3] ? ELM_GOLD : ELM, { h: sp[2] * (0.94 + R() * 0.12) }), 300 + n * 11);
      b.pop();
    });
    // a far line of trees and plain buildings, to close the view behind and to the sides
    b.group('far');
    var far = copy(ELM, { leaves: 2.2, card: 2.3, levels: 3, kids: [5, 4, 3], h: 22, barkTo: 1 });
    for (i = 0; i < 44; i++) {
      var a = i / 44, x = -230 + a * 720 + (R() - 0.5) * 9, z = -44 - R() * 40;
      if (x > 230 && x < 440) continue;
      b.push(); b.move(x, 0, z); b.turn(R() * 6.28); K.tree(b, copy(far, { h: 19 + R() * 7, tints: R() < 0.3 ? ELM_GOLD.tints : ELM.tints }), 500 + i * 3); b.pop();
    }
    for (i = 0; i < 26; i++) {
      var sd = i % 2 ? 1 : -1, zz = 10 + Math.floor(i / 2) * 24 + R() * 8, xx = sd * (150 + R() * 40);
      if (sd > 0) xx = 150 + R() * 36;
      b.push(); b.move(xx, 0, zz); b.turn(R() * 6.28); K.tree(b, copy(far, { h: 19 + R() * 7, tints: R() < 0.3 ? ELM_GOLD.tints : ELM.tints }), 700 + i * 3); b.pop();
    }
    // behind the chapel, from the west round to the north-east: a thick belt of trees and two more ranges
    for (i = 0; i < 80; i++) {
      var an = (165 + i / 80 * 170 + (R() - 0.5) * 2) * PI / 180, rr = 135 + R() * 80;
      b.push(); b.move(326 + Math.cos(an) * rr, 0, -30 + Math.sin(an) * rr); b.turn(R() * 6.28); K.tree(b, copy(far, { h: 19 + R() * 8, tints: R() < 0.35 ? ELM_GOLD.tints : ELM.tints }), 1900 + i * 3); b.pop();
    }
    b.push(); b.move(196, 0, -74); K.range(b, { len: 84, bays: 14, floors: [[1.7, 2.5, 2.2], [5.6, 2.5, 2.2], [9.5, 2.3, 2.0]], eave: 13.2, depth: 14, roof: 'tile', pitch: 50, gables: [2, 7, 11], gw: 7.4, ivy: 0.5, ivyTo: 10, ivyTints: IVY, seed: 31, lit: 0.18, door: 5 }); b.pop();
    b.push(); b.move(372, 0, -150); K.range(b, { len: 84, bays: 14, floors: [[1.7, 2.5, 2.2], [5.6, 2.5, 2.2], [9.5, 2.3, 2.0]], eave: 13.2, depth: 14, roof: 'tile', pitch: 50, gables: [3, 8, 12], gw: 7.4, ivy: 0.5, ivyTo: 10, ivyTints: IVY, seed: 33, lit: 0.18, door: 6 }); b.pop();
    // side ranges of the quadrangle, seen through the trees
    b.push(); b.move(-128, 0, 16); b.turn(PI / 2); b.move(-110, 0, 0);
    K.range(b, { len: 110, bays: 16, floors: [[1.7, 2.5, 2.2], [5.6, 2.5, 2.2], [9.5, 2.3, 2.0]], eave: 13.2, depth: 14, roof: 'tile', pitch: 50, gables: [3, 8, 12], gw: 7.4, ivy: 0.5, ivyTo: 10, ivyTints: IVY, seed: 21, lit: 0.18, door: 6 });
    b.pop();
    b.push(); b.move(128, 0, 16); b.turn(-PI / 2);
    K.range(b, { len: 110, bays: 16, floors: [[1.7, 2.5, 2.2], [5.6, 2.5, 2.2], [9.5, 2.3, 2.0]], eave: 13.2, depth: 14, roof: 'tile', pitch: 50, gables: [4, 9, 13], gw: 7.4, ivy: 0.5, ivyTo: 10, ivyTints: IVY, seed: 22, lit: 0.18, door: 7 });
    b.pop();

    // leaves on the ground, thick under the near trees and along the walk's edge; grass where the camera starts low
    b.group('near');
    function under(x, z) { var d = 1e9; for (var j = 0; j < spots.length; j++) d = Math.min(d, Math.hypot(x - spots[j][0], z - spots[j][1])); return 0.12 + 0.88 * (1 - K.sstep(4, 14, d)) + 0.5 * (1 - K.sstep(0, 1.6, Math.abs(Math.abs(x) - 2.6))); }
    K.litter(b, -30, 66, 36, 140, 26000, { seed: 9, tints: LITTER, where: under, size: 1.15 });
    K.litter(b, -90, 6, 90, 60, 16000, { seed: 10, tints: LITTER, where: under, size: 1.3 });
    K.litter(b, 340, 20, 400, 96, 22000, { seed: 12, tints: LITTER, where: function (x, z) { var d = 1e9; for (var j = 0; j < cs.length; j++) d = Math.min(d, Math.hypot(x - cs[j][0], z - cs[j][1])); return 0.15 + 0.85 * (1 - K.sstep(4, 15, d)); }, size: 1.2 });
    K.grass(b, [[5.5, 128], [4.6, 118], [3.4, 110]], 2.6, 6.5, 420, { seed: 4, keep: function (x) { return Math.abs(x) > 2.45; } });
    K.grass(b, [[384, 84], [376, 68]], 2.2, 5.5, 300, { seed: 6 });
    K.falling(b, -16, 0, 84, 20, 14, 132, 320, { seed: 14, tints: LITTER });
    K.falling(b, 350, 0, 40, 392, 14, 86, 260, { seed: 15, tints: LITTER });
  }

  K.sets.chicago = function (detail) {
    var b = new K.Builder(detail);
    harper(b);
    b.push(); b.move(320, 0, 0); chapel(b); b.pop();
    grounds(b);
    return { b: b, meta: {} };
  };
})(typeof self !== 'undefined' ? self : this);
