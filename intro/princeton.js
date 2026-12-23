/*
 * The intro film's Princeton set (see intro/ in README.md): Nassau Hall across its front lawn late on an autumn
 * afternoon, the two bronze tigers by its steps, and, 600 m off to one side so neither shows in the other's shot,
 * Blair Arch at the top of its stairs with the sun going down behind it.
 * Built from the kit's parts at real sizes (metres). These are our own models made from memory of the buildings'
 * main lines (a long three-storey sandstone hall with a pedimented middle and a cupola; a square gate tower with
 * eight-sided corner turrets over a wide flight of steps), not surveys, and nothing here is copied from a
 * photograph or a plan.
 *
 * The world: x to the right, y up, z towards the camera. Nassau Hall's front is the plane z = 0.
 */
(function (G) {
  'use strict';
  var K = G.ASKit, PI = Math.PI;

  var MAPLE = { h: 17, trunk: 0.36, fork: 0.27, spread: [0.5, 0.6, 0.75, 0.9], up: 0.14, droop: 0.12, levels: 4, kids: [5, 3, 3, 3], ratio: 0.72, leaves: 5.0, card: 1.4, taper: 0.6, leaf: 'leafM',
    tints: [[0.74, 0.17, 0.012], [0.86, 0.27, 0.016], [0.58, 0.07, 0.012], [0.9, 0.4, 0.03], [0.8, 0.2, 0.014]] };
  var ELM = { h: 24, trunk: 0.52, fork: 0.3, spread: [0.4, 0.52, 0.72, 0.85], up: 0.13, droop: 0.2, levels: 4, kids: [5, 3, 3, 3], ratio: 0.73, leaves: 4.6, card: 1.55, taper: 0.6, leaf: 'leafE',
    tints: [[0.55, 0.43, 0.05], [0.62, 0.45, 0.045], [0.42, 0.4, 0.06], [0.28, 0.33, 0.055], [0.66, 0.36, 0.04]] };
  var OAK = { h: 21, trunk: 0.5, fork: 0.26, spread: [0.6, 0.62, 0.78, 0.9], up: 0.1, droop: 0.1, levels: 4, kids: [5, 3, 3, 3], ratio: 0.74, leaves: 4.6, card: 1.5, taper: 0.62, leaf: 'leafO',
    tints: [[0.42, 0.2, 0.04], [0.5, 0.26, 0.04], [0.34, 0.13, 0.03], [0.3, 0.27, 0.05]] };
  var IVY = [[0.07, 0.13, 0.035], [0.1, 0.17, 0.04], [0.055, 0.1, 0.03], [0.42, 0.05, 0.03], [0.5, 0.16, 0.03], [0.13, 0.18, 0.04]];
  var LITTER = [[0.7, 0.3, 0.04], [0.78, 0.42, 0.05], [0.5, 0.12, 0.03], [0.62, 0.46, 0.08], [0.36, 0.2, 0.07], [0.8, 0.52, 0.1]];
  var TAN = [0.84, 0.7, 0.52];   // dressed stone the colour of the walls, for lintels, sills and steps

  function copy(o, more) { var c = {}, k; for (k in o) c[k] = o[k]; for (k in more) c[k] = more[k]; return c; }

  // A double-hung sash window with white glazing bars, a stone lintel over it and a sill under it
  function sash(o) {
    o = o || {};
    return function (b, op) {
      var w = op.w, h = op.h, half = w / 2, cols = o.cols || 3, rows = o.rows === undefined ? 2 : o.rows, zf = -0.2, fr = 0.055, i, j;
      b.push();
      b.set('trim'); b.tint(TAN[0], TAN[1], TAN[2]);
      if (!o.plain) { b.box(-half - 0.17, h, 0, half + 0.17, h + 0.3, 0.035, 'z'); b.box(-half - 0.1, -0.13, -0.2, half + 0.1, 0, 0.07); }
      b.set('paint'); b.tint(1);
      b.box(-half, 0, zf - 0.05, -half + fr, h, zf + 0.04, 'x'); b.box(half - fr, 0, zf - 0.05, half, h, zf + 0.04, 'X');
      b.box(-half + fr, h - fr, zf - 0.05, half - fr, h, zf + 0.04, 'xXY'); b.box(-half + fr, 0, zf - 0.05, half - fr, fr * 0.9, zf + 0.04, 'xXy');
      var n = o.plain ? 1 : 2, sh = (h - 2 * fr) / n;
      for (var s = 0; s < n; s++) {
        var y0 = fr + s * sh, y1 = y0 + sh, z = zf - (s === 0 && n > 1 ? 0.035 : 0);   // the upper sash sits outside the lower
        b.box(-half + fr, y0, z - 0.02, half - fr, y0 + 0.04, z + 0.015, 'xX'); b.box(-half + fr, y1 - 0.04, z - 0.02, half - fr, y1, z + 0.015, 'xX');
        b.box(-half + fr, y0 + 0.04, z - 0.02, -half + fr + 0.035, y1 - 0.04, z + 0.015, 'yY'); b.box(half - fr - 0.035, y0 + 0.04, z - 0.02, half - fr, y1 - 0.04, z + 0.015, 'yY');
        var gw = w - 2 * fr - 0.07, gh = sh - 0.08;
        if (b.detail > 0) {
          for (i = 1; i < cols; i++) { var x = -half + fr + 0.035 + gw * i / cols; b.box(x - 0.011, y0 + 0.04, z - 0.012, x + 0.011, y1 - 0.04, z + 0.012, 'yYz'); }
          for (j = 1; j < rows; j++) { var y = y0 + 0.04 + gh * j / rows; b.box(-half + fr + 0.035, y - 0.011, z - 0.012, half - fr - 0.035, y + 0.011, z + 0.012, 'xXz'); }
        }
        b.set('pane'); b.tint(1, 1, 1, o.lit || 0);
        b.uvo = (Math.abs(b.m[3] * 0.37 + b.m[7] * 0.61 + s * 0.4) % 1) * 3; b.uvp = b.uvo * 1.7;
        b.quad(-half + fr, y0, z - 0.008, half - fr, y0, z - 0.008, half - fr, y1, z - 0.008, -half + fr, y1, z - 0.008);
        b.uvo = 0; b.uvp = 0;
        b.set('paint'); b.tint(1);
      }
      b.pop();
    };
  }
  // a round-headed window with a fan of bars in its head
  function archSash(o) {
    o = o || {};
    return function (b, op) {
      var A = K.Arch(op), out = A.outline(10), zf = -0.22, half = op.w / 2, i;
      b.push();
      b.set('trim'); b.tint(TAN[0], TAN[1], TAN[2]);
      // a moulded stone surround standing a little proud of the wall
      b.extrude(K.offsetPts(out, 0.22), [K.offsetPts(out, 0.001)], 0, 0.07, { chamfer: 0.02, back: false });
      b.box(-half - 0.3, -0.16, -0.2, half + 0.3, 0, 0.12);
      b.set('paint'); b.tint(1);
      b.extrude(out, [K.offsetPts(out, -0.07)], zf - 0.04, zf + 0.03, { sides: false });
      b.box(-half + 0.07, A.spring - 0.03, zf - 0.02, half - 0.07, A.spring + 0.03, zf + 0.02, 'xX');
      b.box(-0.016, 0.07, zf - 0.015, 0.016, A.spring, zf + 0.015, 'yY');
      for (i = 1; i < 3; i++) b.box(-half + 0.07, 0.07 + (A.spring - 0.07) * i / 3 - 0.012, zf - 0.012, half - 0.07, 0.07 + (A.spring - 0.07) * i / 3 + 0.012, zf + 0.012, 'xX');
      for (i = 1; i < 4; i++) { var a = i / 4 * PI, r = half - 0.07; b.push(); b.move(0, A.spring, zf); b.roll(a - PI / 2); b.box(-0.012, 0, -0.012, 0.012, r, 0.012, 'yY'); b.pop(); }
      b.set('pane'); b.tint(1, 1, 1, o.lit || 0); b.uvo = 0.37; b.uvp = 0.81;
      b.extrude(K.offsetPts(out, -0.05), [], zf - 0.02, zf - 0.008, { sides: false });
      b.pop();
    };
  }

  // one of the bronze tigers, lying with its head up, facing +z, about 3 m from nose to tail
  function tiger(b) {
    var S = b.detail > 1 ? 14 : 10, s;
    b.push(); b.set('bronze'); b.tint(1);
    b.loft([{ p: [0, 0.33, -1.3], r: 0.04 }, { p: [0, 0.36, -1.12], r: [0.3, 0.27] }, { p: [0, 0.38, -0.8], r: [0.4, 0.35] }, { p: [0, 0.37, -0.3], r: [0.38, 0.33] }, { p: [0, 0.42, 0.2], r: [0.38, 0.37] },
      { p: [0, 0.52, 0.58], r: [0.34, 0.4] }, { p: [0, 0.74, 0.84], r: [0.26, 0.3] }, { p: [0, 0.98, 0.98], r: [0.215, 0.235] }, { p: [0, 1.12, 1.06], r: [0.2, 0.2] }], S, {});
    b.loft([{ p: [0, 1.13, 0.9], r: 0.09 }, { p: [0, 1.15, 1.0], r: [0.23, 0.22] }, { p: [0, 1.14, 1.16], r: [0.25, 0.225] }, { p: [0, 1.1, 1.3], r: [0.2, 0.18] }, { p: [0, 1.05, 1.42], r: [0.135, 0.115] }, { p: [0, 1.03, 1.52], r: [0.11, 0.085] }], S, { capEnd: true });
    for (s = -1; s <= 1; s += 2) {
      b.push(); b.move(s * 0.17, 1.3, 1.07); b.roll(-s * 0.3); b.prism(6, 0.075, 0.02, 0, 0.12, 0, 'Y'); b.pop();                          // ears
      b.loft([{ p: [s * 0.3, 0.44, 0.4], r: 0.17 }, { p: [s * 0.31, 0.22, 0.72], r: 0.14 }, { p: [s * 0.31, 0.13, 1.05], r: [0.115, 0.1] }, { p: [s * 0.31, 0.1, 1.5], r: [0.12, 0.085] }, { p: [s * 0.31, 0.085, 1.66], r: [0.1, 0.06] }], 8, { capEnd: true });   // forelegs stretched out
      b.loft([{ p: [s * 0.34, 0.3, -1.08], r: 0.1 }, { p: [s * 0.42, 0.36, -0.86], r: [0.2, 0.3] }, { p: [s * 0.45, 0.33, -0.55], r: [0.2, 0.3] }, { p: [s * 0.44, 0.2, -0.3], r: [0.14, 0.17] }, { p: [s * 0.46, 0.1, 0.0], r: [0.1, 0.09] }, { p: [s * 0.46, 0.08, 0.22], r: [0.09, 0.06] }], 8, { capEnd: true });   // haunches
    }
    b.loft([{ p: [0, 0.3, -1.2], r: 0.08 }, { p: [0.25, 0.14, -1.38], r: 0.07 }, { p: [0.6, 0.08, -1.2], r: 0.06 }, { p: [0.72, 0.07, -0.8], r: 0.055 }, { p: [0.66, 0.07, -0.4], r: 0.045 }], 6, { capEnd: true });   // the tail, curled along one side
    b.pop();
  }

  /* ---------- Nassau Hall ---------- */
  function nassau(b) {
    var R = K.RNG(17), i, f, k;
    var L = 54, D = 16.5, EV = 12.3, PW = 7.8, PJ = 0.8, T = 0.6, WW = 1.08;
    var FL = [[2.5, 2.2], [5.9, 2.2], [9.3, 1.9]];
    b.group('nassau');

    function courses(x0, x1) {   // the water table and the bands between the floors
      b.set('trim'); b.tint(TAN[0], TAN[1], TAN[2]);
      b.box(x0, 0, 0, x1, 1.45, 0.12, 'zy'); b.quad(x0, 1.45, 0.12, x1, 1.45, 0.12, x1, 1.62, 0, x0, 1.62, 0);
      b.course(x0, x1, 5.35, 0.2, 0.06); b.course(x0, x1, 8.75, 0.2, 0.06);
    }
    function cornice(x0, x1) {   // painted wood under the eaves, with a row of small blocks
      b.set('paint'); b.tint(1);
      b.run([[0, EV - 0.62], [0.1, EV - 0.62], [0.1, EV - 0.46], [0.16, EV - 0.4], [0.16, EV - 0.26], [0.4, EV - 0.26], [0.4, EV - 0.14], [0.5, EV - 0.02], [0.5, EV + 0.1], [0, EV + 0.1]], x0, x1);
      if (b.detail > 0) for (var x = x0 + 0.2; x < x1 - 0.2; x += 0.46) b.box(x, EV - 0.4, 0.16, x + 0.17, EV - 0.26, 0.36, 'zY');
    }
    function wing(x0, len, bays, seed) {
      var bw = len / bays, ops = [], avoid = [];
      b.push(); b.move(x0, 0, 0);
      for (i = 0; i < bays; i++) {
        var x = (i + 0.5) * bw;
        ops.push({ x: x, y: 0.52, w: 0.9, h: 0.6, type: 'flat', fill: sash({ plain: true, rows: 1 }) });
        avoid.push([x - 0.6, 0.3, x + 0.6, 1.3]);
        for (f = 0; f < 3; f++) {
          ops.push({ x: x, y: FL[f][0], w: WW, h: FL[f][1], type: 'flat', fill: sash({ lit: R() < 0.16 ? 0.45 + R() * 0.4 : 0 }) });
          avoid.push([x - WW / 2 - 0.22, FL[f][0] - 0.25, x + WW / 2 + 0.22, FL[f][0] + FL[f][1] + 0.4]);
        }
      }
      b.set('sand'); b.tint(1);
      b.wall(len, EV, T, ops, { sides: false });
      courses(0, len); cornice(0, len);
      K.ivy(b, 0.2, len - 0.2, 0.1, 11.6, { seed: seed, avoid: avoid, cover: 0.62, tints: IVY, step: 0.27, scale: 0.075 });
      b.pop();
    }
    wing(-L / 2, L / 2 - PW / 2, 11, 5);
    wing(PW / 2, L / 2 - PW / 2, 11, 9);

    // the middle, standing forward under a pediment: the arched door, a tall arched window over it with a balcony
    b.push(); b.move(-PW / 2, 0, PJ);
    var c = PW / 2, side = 2.75, pops = [
      { x: c, y: 1.5, w: 2.3, h: 4.0, type: 'two', k: 0.5, fill: K.doorFill({ recess: 0.55, orders: 3, rgb: TAN, tint: 0.5 }) },
      { x: c, y: 6.25, w: 1.75, h: 3.3, type: 'two', k: 0.5, fill: archSash({ lit: 0.5 }) },
      { x: c, y: 10.0, w: WW, h: 1.5, type: 'flat', fill: sash({}) }
    ];
    for (k = -1; k <= 1; k += 2) {
      pops.push({ x: c + k * side, y: 0.52, w: 0.9, h: 0.6, type: 'flat', fill: sash({ plain: true, rows: 1 }) });
      for (f = 0; f < 3; f++) pops.push({ x: c + k * side, y: FL[f][0], w: WW * 0.92, h: FL[f][1], type: 'flat', fill: sash({ lit: f === 0 && k > 0 ? 0.6 : 0 }) });
    }
    b.set('sand'); b.tint(1);
    b.wall(PW, EV, T, pops, { sides: false });
    b.quad(0, 0, -PJ, 0, 0, 0, 0, EV, 0, 0, EV, -PJ); b.quad(PW, 0, 0, PW, 0, -PJ, PW, EV, -PJ, PW, EV, 0);   // its cheeks
    courses(0, PW); cornice(-0.1, PW + 0.1);
    // quoins up the corners
    b.set('trim'); b.tint(TAN[0], TAN[1], TAN[2]);
    for (i = 0; i < 16; i++) for (k = 0; k < 2; k++) { var qw = (i % 2) ? 0.62 : 0.4, qy = 1.7 + i * 0.64; b.box(k ? PW - qw : -0.03, qy, 0, k ? PW + 0.03 : qw, qy + 0.56, 0.035, 'z'); }
    // the balcony under the arched window: a stone slab on brackets with an iron rail
    b.box(c - 1.7, 6.0, 0, c + 1.7, 6.2, 0.95, 'z');
    for (k = -1; k <= 1; k += 2) { b.push(); b.move(c + k * 1.3, 0, 0); b.run([[0, 5.3], [0.12, 5.3], [0.75, 5.86], [0.8, 6.0], [0, 6.0]], -0.11, 0.11); b.pop(); }
    b.set('iron'); b.tint(1);
    b.box(c - 1.66, 7.05, 0.86, c + 1.66, 7.1, 0.91); b.box(c - 1.66, 6.28, 0.87, c + 1.66, 6.31, 0.9);
    for (i = 0; i <= 22; i++) { var bx = c - 1.64 + i * 3.28 / 22; b.box(bx - 0.012, 6.2, 0.875, bx + 0.012, 7.05, 0.9, 'yY'); }
    for (k = -1; k <= 1; k += 2) { b.box(c + k * 1.66 - 0.025, 6.2, 0.02, c + k * 1.66 + 0.025, 7.1, 0.91); }
    // the pediment, with its round window
    var PH = 2.05, tri = [[-0.45, 0], [PW + 0.45, 0], [c, PH + 0.24]];
    b.push(); b.move(0, EV + 0.1, 0);
    b.set('sand'); b.tint(1);
    b.extrude([[0, 0], [PW, 0], [c, PH]], [K.circlePts(c, PH * 0.4, 0.5, 20)], -T, 0, { sides: false, holeTint: 0.75 });
    b.set('paint'); b.tint(1);
    b.extrude(K.circlePts(c, PH * 0.4, 0.6, 20), [K.circlePts(c, PH * 0.4, 0.47, 20)], -0.12, 0.05, { chamfer: 0.015 });
    b.box(c - 0.47, PH * 0.4 - 0.014, -0.2, c + 0.47, PH * 0.4 + 0.014, -0.17); b.box(c - 0.014, PH * 0.4 - 0.47, -0.2, c + 0.014, PH * 0.4 + 0.47, -0.17);
    b.set('pane'); b.tint(1, 1, 1, 0); b.extrude(K.circlePts(c, PH * 0.4, 0.5, 20), [], -0.22, -0.2, { sides: false });
    b.set('paint'); b.tint(1);
    var rl = Math.hypot(c + 0.45, PH + 0.24), ra = Math.atan2(PH + 0.24, c + 0.45);
    for (k = -1; k <= 1; k += 2) {   // the raking cornice up each slope
      b.push(); b.move(k < 0 ? -0.45 : PW + 0.45, 0, 0); if (k > 0) b.mirror(); b.roll(ra);
      b.run([[-T - 0.1, -0.02], [0.5, -0.02], [0.5, 0.1], [0.4, 0.22], [-T - 0.1, 0.22]], -0.05, rl + 0.05);
      b.pop();
    }
    // its roof, running back into the main one
    b.set('slate'); b.tint(1);
    b.quad(PW + 0.45, 0.2, 0.45, PW + 0.45, 0.2, -5.4, c, PH + 0.44, -5.4, c, PH + 0.44, 0.45);
    b.quad(-0.45, 0.2, -5.4, -0.45, 0.2, 0.45, c, PH + 0.44, 0.45, c, PH + 0.44, -5.4);
    b.pop();
    void tri;
    b.pop();

    // the ends and the back
    b.set('sand'); b.tint(1);
    for (k = -1; k <= 1; k += 2) {
      var eops = [];
      for (i = 0; i < 5; i++) for (f = 0; f < 3; f++) eops.push({ x: (i + 0.5) * D / 5, y: FL[f][0], w: WW, h: FL[f][1], type: 'flat', fill: sash({}) });
      b.push(); b.move(k * L / 2, 0, k > 0 ? 0 : -D); b.turn(k * PI / 2);
      b.set('sand'); b.tint(1); b.wall(D, EV, T, eops, { sides: false }); courses(0, D); cornice(0, D);
      b.pop();
    }
    b.set('sand'); b.tint(0.9); b.quad(L / 2, 0, -D, -L / 2, 0, -D, -L / 2, EV, -D, L / 2, EV, -D);

    // the roof: slate, hipped, with a few chimneys, and the cupola over the middle
    var pitch = 28 * PI / 180;
    b.push(); b.move(-L / 2, EV + 0.1, -D / 2);
    b.set('slate'); b.tint(1);
    var rh = b.hipRoof(L, D, pitch, { eave: 0.5 });
    b.set('lead'); b.tint(0.9); b.run([[-0.16, rh - 0.06], [0.16, rh - 0.06], [0.08, rh + 0.06], [-0.08, rh + 0.06]], D / 2 + 0.5, L - D / 2 - 0.5);
    b.set('sand'); b.tint(0.95);
    [8.5, 17.5, L - 17.5, L - 8.5].forEach(function (x) { b.push(); b.move(x, rh - 1.5, -1.9); b.chimney(1.5, 0.9, 2.6, 2, { potKey: 'tile' }); b.pop(); });
    b.pop();

    var ry = EV + 0.1 + rh;
    b.push(); b.move(0, ry - 1.3, -D / 2);
    // the base, sitting astride the ridge
    b.set('paint'); b.tint(0.97, 0.95, 0.9);
    b.box(-2.3, 0, -2.3, 2.3, 3.2, 2.3, 'y');
    b.set('paint'); b.tint(1);
    for (k = 0; k < 4; k++) {
      b.push(); b.turn(k * PI / 2); b.move(0, 0, 2.3);
      b.run([[0, 2.9], [0.1, 2.9], [0.22, 3.08], [0.22, 3.22], [0, 3.22]], -2.52, 2.52);
      // panels sunk in each face
      b.tint(0.9, 0.88, 0.83); b.box(-1.7, 0.9, 0, 1.7, 2.6, 0.03, 'z'); b.tint(1);
      b.pop();
    }
    // the clock stage
    b.move(0, 3.22, 0);
    b.tint(0.97, 0.95, 0.9); b.box(-1.95, 0, -1.95, 1.95, 3.5, 1.95, 'y'); b.tint(1);
    for (k = 0; k < 4; k++) {
      b.push(); b.turn(k * PI / 2); b.move(0, 0, 1.95);
      b.set('paint'); b.tint(1);
      b.run([[0, 3.2], [0.1, 3.2], [0.26, 3.4], [0.26, 3.56], [0, 3.56]], -2.21, 2.21);
      b.box(-1.95, 0, 0, -1.6, 3.2, 0.07, 'z'); b.box(1.6, 0, 0, 1.95, 3.2, 0.07, 'z');           // corner pilasters
      b.extrude(K.circlePts(0, 1.7, 1.22, 28), [K.circlePts(0, 1.7, 1.08, 28)], 0, 0.09, { chamfer: 0.02, back: false });
      b.tint(0.93, 0.9, 0.8); b.extrude(K.circlePts(0, 1.7, 1.08, 28), [], 0, 0.035, { sides: false });   // the dial
      b.set('iron'); b.tint(1);
      for (i = 0; i < 12; i++) { b.push(); b.move(0, 1.7, 0.04); b.roll(i / 12 * PI * 2); b.box(-0.022, 0.84, 0, 0.022, 1.02, 0.012, 'z'); b.pop(); }
      b.push(); b.move(0, 1.7, 0.05); b.roll(-(4 + 37 / 60) / 12 * PI * 2); b.box(-0.035, -0.12, 0, 0.035, 0.6, 0.014, 'z'); b.pop();   // 4:37, a late afternoon
      b.push(); b.move(0, 1.7, 0.065); b.roll(-37 / 60 * PI * 2); b.box(-0.022, -0.16, 0, 0.022, 0.92, 0.012, 'z'); b.pop();
      b.pop();
    }
    // the open belfry: eight piers with round arches between, a dark room inside
    b.move(0, 3.56, 0);
    b.set('paint'); b.tint(1);
    var br = 1.78, bh = 3.9, face = 2 * br * Math.sin(PI / 8), ap = br * Math.cos(PI / 8);
    b.prism(8, br + 0.14, br + 0.14, 0, 0.3, PI / 8, 'Y');
    for (k = 0; k < 8; k++) {
      b.push(); b.turn(k * PI / 4); b.move(-face / 2, 0.3, ap);
      b.set('paint'); b.tint(1);
      b.wall(face, bh - 0.3, 0.3, [{ x: face / 2, y: 0.25, w: face - 0.62, h: bh - 1.25, type: 'two', k: 0.5 }], { sides: false, holeTint: 0.9 });
      b.box(-0.02, 0, 0, 0.17, bh - 0.3, 0.06, 'z'); b.box(face - 0.17, 0, 0, face + 0.02, bh - 0.3, 0.06, 'z');
      // a low rail across each opening
      b.box(0.3, 0.25, -0.2, face - 0.3, 0.33, -0.14); b.box(0.3, 0.95, -0.2, face - 0.3, 1.02, -0.14);
      for (i = 0; i < 5; i++) b.box(0.4 + i * (face - 0.8) / 4 - 0.02, 0.33, -0.19, 0.4 + i * (face - 0.8) / 4 + 0.02, 0.95, -0.15, 'yY');
      b.pop();
    }
    b.set('dark'); b.tint(0.4); b.prism(8, br - 0.35, br - 0.35, 0.3, bh, PI / 8, '');
    b.set('paint'); b.tint(1);
    b.lathe([[br + 0.06, bh - 0.02], [br + 0.3, bh + 0.16], [br + 0.3, bh + 0.3], [br + 0.12, bh + 0.36]], 8, true, PI / 8);
    // the dome, its lantern and the gilded vane
    b.set('lead'); b.tint(0.5, 0.8, 0.68);
    var dome = [], N = b.detail > 1 ? 12 : 7;
    for (i = 0; i <= N; i++) { var a = i / N * PI / 2 * 0.94; dome.push([(br + 0.1) * Math.cos(a), bh + 0.36 + Math.sin(a) * 2.35]); }
    b.lathe(dome, b.detail > 1 ? 24 : 16);
    var dy = bh + 0.36 + Math.sin(PI / 2 * 0.94) * 2.35;
    b.set('paint'); b.tint(1); b.lathe([[0.36, dy - 0.08], [0.36, dy + 0.6], [0.46, dy + 0.66], [0.46, dy + 0.74]], 8, true, PI / 8);
    b.set('lead'); b.tint(0.5, 0.8, 0.68); b.lathe([[0.46, dy + 0.74], [0.3, dy + 1.0], [0.1, dy + 1.25], [0.05, dy + 1.6]], 12);
    b.set('gold'); b.tint(1);
    b.push(); b.move(0, dy + 1.7, 0); b.ball(0.16, 10); b.pop();
    b.cyl(0.022, 0.016, dy + 1.8, dy + 3.1, 6);
    b.push(); b.move(0, dy + 2.5, 0); b.ball(0.09, 8); b.pop();
    b.push(); b.move(0, dy + 2.95, 0); b.turn(0.5); b.box(-0.5, -0.02, -0.008, 0.12, 0.02, 0.008); b.tri(-0.5, 0, 0, -0.74, 0.11, 0, -0.74, -0.11, 0); b.tri(-0.5, 0, 0, -0.74, -0.11, 0, -0.74, 0.11, 0); b.tri(0.12, 0.16, 0, 0.12, -0.16, 0, 0.42, 0, 0); b.tri(0.12, -0.16, 0, 0.12, 0.16, 0, 0.42, 0, 0); b.pop();
    b.pop();

    // the steps up to the door, and the tigers either side of them
    b.set('trim'); b.tint(TAN[0] * 0.92, TAN[1] * 0.92, TAN[2] * 0.92);
    b.box(-2.7, 0, PJ - 0.05, 2.7, 1.5, PJ + 1.0, 'yz');
    b.push(); b.move(0, 0, PJ + 1.0 + 9 * 0.34); b.steps(-2.7, 2.7, 9, 1.5 / 9, 0.34); b.pop();
    for (k = -1; k <= 1; k += 2) {
      b.push(); if (k < 0) b.mirror();
      b.set('trim'); b.tint(TAN[0], TAN[1], TAN[2]);
      b.box(2.7, 0, PJ - 0.05, 3.5, 2.0, PJ + 1.5, 'y'); b.box(2.64, 2.0, PJ - 0.05, 3.56, 2.14, PJ + 1.56);
      b.box(2.7, 0, PJ + 1.5, 3.95, 1.05, PJ + 4.75, 'y'); b.box(2.64, 1.05, PJ + 1.44, 4.01, 1.2, PJ + 4.81);
      b.box(2.64, 0, PJ + 1.44, 4.01, 0.22, PJ + 4.81, 'y');
      b.push(); b.move(3.32, 1.2, PJ + 3.05); tiger(b); b.pop();
      b.pop();
    }
  }

  function nassauGrounds(b) {
    var R = K.RNG(31), i;
    b.group('nground');
    b.set('lawn'); b.tint(1);
    b.quad(-320, 0, 300, 300, 0, 300, 300, 0, -240, -320, 0, -240);
    b.set('pathB'); b.tint(1);
    function strip(x0, z0, x1, z1) { b.quad(x0, 0.025, z1, x1, 0.025, z1, x1, 0.025, z0, x0, 0.025, z0); }
    strip(-2.5, 6.6, 2.5, 280);        // the walk up from the gate
    strip(-30, 5.6, 30, 8.4);          // along the front
    strip(-90, 40, 90, 43);            // the cross walk
    strip(-44, 8.4, -41.5, 43); strip(41.5, 8.4, 44, 43);
    b.set('lawn'); b.tint(0.6, 0.58, 0.46);
    b.quad(-2.9, 0.012, 280, -2.5, 0.012, 280, -2.5, 0.012, 43, -2.9, 0.012, 43); b.quad(2.5, 0.012, 280, 2.9, 0.012, 280, 2.9, 0.012, 43, 2.5, 0.012, 43);
    b.tint(1);

    b.group('nprops');
    [[-4.3, 12], [4.3, 12], [-31.5, 7], [31.5, 7], [-46, 41.5], [46, 41.5]].forEach(function (p) { b.push(); b.move(p[0], 0, p[1]); K.lamp(b); b.pop(); });

    // great trees over the lawn, kept clear of the middle so the cupola stands against the sky
    var spots = [
      [-12.5, 62, ELM, 25], [11.5, 68, ELM, 24], [-10.5, 96, MAPLE, 18], [13, 100, OAK, 21], [-16, 30, MAPLE, 16], [17.5, 27, ELM, 23],
      [-27, 48, OAK, 21], [29, 52, MAPLE, 18], [-36, 22, ELM, 24], [37, 20, OAK, 20], [-24, 80, ELM, 24], [26, 84, MAPLE, 17],
      [-48, 64, MAPLE, 18], [50, 66, ELM, 24], [-56, 30, OAK, 21], [58, 34, MAPLE, 17], [-40, 104, OAK, 21], [42, 108, ELM, 23],
      [-8.5, 126, ELM, 24], [9.5, 132, MAPLE, 17], [-70, 54, ELM, 24], [72, 50, OAK, 21], [-22, 12, MAPLE, 13], [23.5, 11, MAPLE, 12]
    ];
    b.group('ntrees');
    spots.forEach(function (sp, n) {
      b.push(); b.move(sp[0], 0, sp[1]); b.turn(R() * 6.28);
      K.tree(b, copy(sp[2], { h: sp[3] * (0.94 + R() * 0.12) }), 900 + n * 7);
      b.pop();
    });
    b.group('nfar');
    var far = { leaves: 2.2, card: 2.3, levels: 3, kids: [5, 4, 3], barkTo: 1 };
    for (i = 0; i < 46; i++) {
      var x = -150 + i / 46 * 300 + (R() - 0.5) * 6, z = -30 - R() * 46;
      var kind = R.pick([ELM, MAPLE, OAK, ELM]), h = 15 + R() * 8;
      if (Math.abs(x) < 16) { h = 11 + R() * 3; z -= 20; }
      b.push(); b.move(x, 0, z); b.turn(R() * 6.28); K.tree(b, copy(kind, copy(far, { h: h })), 1300 + i * 3); b.pop();
    }
    for (i = 0; i < 40; i++) {
      var sd = i % 2 ? 1 : -1, zz = -10 + Math.floor(i / 2) * 15 + R() * 8, xx = sd * (88 + R() * 50);
      b.push(); b.move(xx, 0, zz); b.turn(R() * 6.28); K.tree(b, copy(R.pick([ELM, MAPLE, OAK]), copy(far, { h: 17 + R() * 8 })), 1500 + i * 3); b.pop();
    }

    b.group('nnear');
    function under(x, z) { var d = 1e9; for (var j = 0; j < spots.length; j++) d = Math.min(d, Math.hypot(x - spots[j][0], z - spots[j][1])); return 0.16 + 0.84 * (1 - K.sstep(4, 14, d)) + 0.45 * (1 - K.sstep(0, 1.5, Math.abs(Math.abs(x) - 2.7))); }
    K.litter(b, -30, 44, 30, 134, 40000, { seed: 19, tints: LITTER, where: under, size: 1.2 });
    K.litter(b, -40, 8, 40, 40, 14000, { seed: 20, tints: LITTER, where: under, size: 1.3 });
    K.litter(b, -2.5, 44, 2.5, 126, 2200, { seed: 21, tints: LITTER, size: 1.15, y: 0.022 });
    K.grass(b, [[-3.4, 124], [-2.8, 110]], 1.4, 4.2, 300, { seed: 8, keep: function (x) { return Math.abs(x) > 2.62; } });
    K.falling(b, -24, 0, 62, 24, 14, 128, 620, { seed: 26, tints: LITTER });
  }

  /* ---------- Blair Arch ---------- */
  // everything here is in the arch's own frame: the steps rise towards -z, the lower ground is y = 0
  function blair(b) {
    var R = K.RNG(57), i, k, f;
    var UP = 5.0, TW = 14.4, half = TW / 2, TH = 27.5, T = 1.0, AW = 7.0, AH = 8.6, top = UP + TH;
    var arch = { x: half, y: UP - 0.4, w: AW, h: AH + 0.4, type: 'four', rise: 2.3 }, A = K.Arch(arch);
    b.group('blair');

    // the tower's four walls
    function face(kk) {
      var ops = [];
      if (kk === 0 || kk === 2) {
        ops.push(arch);
        ops.push({ x: half, y: UP + 11.6, w: 4.6, h: 6.4, type: 'four', rise: 1.1, fill: K.gothic({ lights: 4, transom: 0.5, recess: 0.4, lit: kk === 0 ? 0.75 : 0 }) });
        ops.push({ x: half - 1.9, y: UP + 20.6, w: 1.5, h: 3.5, type: 'two', k: 1.05, fill: K.gothic({ lights: 2, recess: 0.35, lit: kk === 0 ? 0.5 : 0 }) });
        ops.push({ x: half + 1.9, y: UP + 20.6, w: 1.5, h: 3.5, type: 'two', k: 1.05, fill: K.gothic({ lights: 2, recess: 0.35 }) });
      } else {
        ops.push({ x: half, y: UP + 20.6, w: 1.5, h: 3.5, type: 'two', k: 1.05, fill: K.gothic({ lights: 2, recess: 0.35 }) });
        ops.push({ x: half, y: UP + 13.4, w: 1.4, h: 3.0, type: 'two', k: 1.05, fill: K.gothic({ lights: 2, recess: 0.35 }) });
      }
      return ops;
    }
    for (k = 0; k < 4; k++) {
      b.push(); b.turn(k * PI / 2); b.move(-half, 0, half);
      b.set('schist'); b.tint(1);
      b.wall(TW, top, T, face(k), { sides: false, holeTint: 0.9 });
      b.set('trim'); b.tint(1);
      b.course(1.2, TW - 1.2, UP + 10.6, 0.3, 0.14); b.course(1.2, TW - 1.2, UP + 19.6, 0.26, 0.12); b.course(1.2, TW - 1.2, top - 0.3, 0.34, 0.18);
      if (k === 0 || k === 2) {
        // the arch's mouldings: three orders stepping in, and a label over the lot
        var out = K.shift(A.outline(14), half, UP - 0.4);
        for (i = 0; i < 3; i++) {
          b.tint(1 - i * 0.05);
          b.extrude(K.offsetPts(out, 0.42 - i * 0.2), [K.offsetPts(out, 0.22 - i * 0.2)], -0.3 * (i + 1), 0.12 - i * 0.14, { sides: false, chamfer: 0.04 });
        }
        b.tint(1);
        // a band of shields over the arch
        b.box(half - 4.4, UP + AH + 0.9, 0, half + 4.4, UP + AH + 2.3, 0.07, 'z');
        for (i = -3; i <= 3; i++) { b.push(); b.move(half + i * 1.2, UP + AH + 1.05, 0.07); b.tint(0.9); b.extrude([[-0.36, 1.05], [-0.36, 0.42], [0, 0], [0.36, 0.42], [0.36, 1.05]], [], 0, 0.06, { chamfer: 0.02, back: false }); b.pop(); }
        b.tint(1);
      }
      b.set('schist'); b.tint(1);
      b.push(); b.move(1.3, top, 0); b.battlement(TW - 2.6, 0.6, { base: 0.9, merlon: 1.1, mw: 1.25, cw: 0.8 }); b.pop();
      b.pop();
    }
    // the eight-sided turrets at the corners
    for (k = 0; k < 4; k++) {
      b.push(); b.move((k === 0 || k === 3 ? -1 : 1) * (half - 0.1), 0, (k < 2 ? 1 : -1) * (half - 0.1));
      b.set('schist'); b.tint(1);
      b.turret(1.75, top + 3.4, { bands: [UP + 10.6, UP + 19.6, top - 0.3, top + 3.3], slits: [UP + 3, UP + 8, UP + 14, UP + 22, top + 0.8], top: 'cren' });
      b.pop();
    }
    b.set('lead'); b.tint(0.8); b.quad(-half, top + 0.1, half, half, top + 0.1, half, half, top + 0.1, -half, -half, top + 0.1, -half);

    // the way through: side walls, a ribbed stone ceiling following the arch
    var zf = half - T, zb = -half + T, hd = A.head(14), xs = AW / 2, sp = UP - 0.4 + A.spring;
    b.set('schist'); b.tint(0.92);
    b.quad(xs, UP, zb, xs, UP, zf, xs, sp, zf, xs, sp, zb); b.quad(-xs, UP, zf, -xs, UP, zb, -xs, sp, zb, -xs, sp, zf);
    b.set('trim'); b.tint(0.88);
    for (i = 0; i < hd.length - 1; i++) { var p = hd[i], q = hd[i + 1]; b.quad(p[0], UP - 0.4 + p[1], zf, q[0], UP - 0.4 + q[1], zf, q[0], UP - 0.4 + q[1], zb, p[0], UP - 0.4 + p[1], zb); }
    b.tint(1);
    for (f = 0; f < 4; f++) {   // ribs across the ceiling
      var rz = zf - 0.6 - f * (zf - zb - 1.2) / 3;
      for (i = 0; i < hd.length - 1; i++) {
        var p0 = hd[i], p1 = hd[i + 1], y0 = UP - 0.4 + p0[1], y1 = UP - 0.4 + p1[1], cx = (p0[0] + p1[0]) / 2, cy = (y0 + y1) / 2 - 3, d = 0.26;
        var n0 = Math.hypot(p0[0], y0 - cy + 3 - 3) || 1; void n0;
        // each piece hangs a little below the ceiling, towards the middle of the passage
        var i0x = p0[0] * (1 - d / Math.max(1, Math.abs(p0[0]) + 2)), i1x = p1[0] * (1 - d / Math.max(1, Math.abs(p1[0]) + 2));
        b.quad(i0x, y0 - d, rz + 0.18, i1x, y1 - d, rz + 0.18, i1x, y1 - d, rz - 0.18, i0x, y0 - d, rz - 0.18);
        b.quad(p0[0], y0, rz + 0.18, p1[0], y1, rz + 0.18, i1x, y1 - d, rz + 0.18, i0x, y0 - d, rz + 0.18);
        b.quad(p1[0], y1, rz - 0.18, p0[0], y0, rz - 0.18, i0x, y0 - d, rz - 0.18, i1x, y1 - d, rz - 0.18);
        void cx;
      }
    }
    // a lantern hanging in the passage
    b.set('iron'); b.tint(1); b.box(-0.012, UP + AH - 2.3, -0.012, 0.012, UP + AH - 0.2, 0.012);
    b.push(); b.move(0, UP + AH - 3.2, 0); b.prism(6, 0.26, 0.3, 0.86, 0.9, 0, 'yY'); b.prism(6, 0.3, 0.05, 0.9, 1.1, 0, ''); b.prism(6, 0.2, 0.26, -0.04, 0, 0, 'yY');
    b.set('glass'); b.tint(1, 1, 1, 0.3); b.prism(6, 0.19, 0.25, 0, 0.86, 0, ''); b.pop();

    // the stairs: three flights between stone cheeks, a landing before the arch
    var rise = UP / 32, tread = 0.36, land = 1.8, zTop = half + 1.7, sx = 5.6;
    var Z0 = zTop + 10 * tread + land + 11 * tread + land + 11 * tread;
    b.set('trim'); b.tint(0.86, 0.85, 0.82);
    b.push(); b.move(0, 0, Z0); b.steps(-sx, sx, 11, rise, tread); b.pop();
    b.box(-sx, 0, Z0 - 11 * tread - land, sx, 11 * rise, Z0 - 11 * tread, 'y');
    b.push(); b.move(0, 11 * rise, Z0 - 11 * tread - land); b.steps(-sx, sx, 11, rise, tread); b.pop();
    b.box(-sx, 0, Z0 - 22 * tread - 2 * land, sx, 22 * rise, Z0 - 22 * tread - land, 'y');
    b.push(); b.move(0, 22 * rise, Z0 - 22 * tread - 2 * land); b.steps(-sx, sx, 10, rise, tread); b.pop();
    b.box(-sx, 0, -half, sx, UP, zTop, 'y');                                   // the top landing and the floor of the passage
    b.set('pathB'); b.tint(1); b.quad(-xs, UP + 0.01, zf + 1.0, xs, UP + 0.01, zf + 1.0, xs, UP + 0.01, zb - 1.0, -xs, UP + 0.01, zb - 1.0);
    for (k = -1; k <= 1; k += 2) {
      b.push(); if (k < 0) b.mirror();
      b.set('schist'); b.tint(1);
      b.run([[Z0 + 1.0, 0], [Z0 + 1.0, 1.0], [zTop, UP + 1.05], [half - 0.4, UP + 1.05], [half - 0.4, 0]], sx, sx + 0.8);
      b.set('trim'); b.tint(1);
      b.run([[Z0 + 1.1, 1.0], [Z0 + 1.1, 1.16], [zTop, UP + 1.21], [half - 0.4, UP + 1.21], [half - 0.4, UP + 1.05], [zTop, UP + 1.05]], sx - 0.06, sx + 0.86);
      // a pier at the foot with a lantern on it
      b.set('schist'); b.tint(1); b.box(sx - 0.25, 0, Z0 + 1.0, sx + 1.05, 2.3, Z0 + 2.3, 'y');
      b.set('trim'); b.tint(1); b.box(sx - 0.33, 2.3, Z0 + 0.92, sx + 1.13, 2.5, Z0 + 2.38); b.taper(sx - 0.25, 2.5, Z0 + 1.0, sx + 1.05, 2.75, Z0 + 2.3, 0.3, 0.3, 'y');
      b.push(); b.move(sx + 0.4, 2.7, Z0 + 1.65); b.scale(0.62); K.lamp(b); b.pop();
      b.pop();
    }

    // the ranges either side, up on the higher ground, with a storey of wall below them
    b.group('bwings');
    var wing = { len: 46, bays: 9, floors: [[1.5, 2.3, 2.0], [5.3, 2.3, 2.0]], eave: 8.8, depth: 12.5, roof: 'slate', pitch: 52, gables: [1, 5], gw: 7.2, key: 'schist', ivy: 0.42, ivyTo: 8, ivyTints: IVY, lit: 0.6, chimneys: 3 };
    for (k = -1; k <= 1; k += 2) {
      var wx = k < 0 ? -half - 46 + 0.2 : half - 0.2;
      b.push(); b.move(wx, UP, half - 3.2); K.range(b, copy(wing, { seed: k < 0 ? 61 : 67, gables: k < 0 ? [2, 6] : [2, 6], door: k < 0 ? 4 : 4 })); b.pop();
      b.push(); b.move(wx, 0, half - 3.2);
      var lops = [];
      for (i = 0; i < 9; i++) lops.push({ x: (i + 0.5) * 46 / 9, y: 1.4, w: 1.7, h: 1.9, type: 'flat', fill: K.mullion({ lights: 3, rows: 1, lit: R() < 0.5 ? 0.6 : 0 }) });
      b.set('schist'); b.tint(0.96); b.wall(46, UP, 0.6, lops, { sides: false });
      b.set('trim'); b.tint(1); b.course(0, 46, UP, 0.24, 0.1); b.box(0, 0, 0, 46, 0.7, 0.15, 'zy');
      K.ivy(b, 0.3, 45.7, 0.1, 4.6, { seed: k < 0 ? 71 : 73, cover: 0.5, tints: IVY, step: 0.3, avoid: lops.map(function (o) { return [o.x - 1.05, 1.1, o.x + 1.05, 3.6]; }) });
      b.pop();
      // the bank carries on as a plain retaining wall
      b.push(); b.move(k < 0 ? -half - 46 - 150 : half + 46, 0, half - 3.2); b.set('schist'); b.tint(0.9); b.wall(150.2, UP, 0.6, [], { sides: false }); b.set('trim'); b.tint(1); b.course(0, 150.2, UP + 0.2, 0.3, 0.12); b.pop();
    }

    // ground: the paved foot of the stairs, lawns, the court beyond the arch
    b.group('bground');
    b.set('lawn'); b.tint(1);
    b.quad(-220, 0, 240, 220, 0, 240, 220, 0, half - 3.2, -220, 0, half - 3.2);
    b.quad(-220, UP, half - 3.4, 220, UP, half - 3.4, 220, UP, -420, -220, UP, -420);
    b.set('pathB'); b.tint(1);
    b.quad(-10, 0.025, 120, 10, 0.025, 120, 10, 0.025, Z0 - 0.3, -10, 0.025, Z0 - 0.3);
    b.quad(-60, 0.025, Z0 + 12, 60, 0.025, Z0 + 12, 60, 0.025, Z0 + 8.5, -60, 0.025, Z0 + 8.5);
    b.quad(-2.6, UP + 0.025, zb - 0.9, 2.6, UP + 0.025, zb - 0.9, 2.6, UP + 0.025, -150, -2.6, UP + 0.025, -150);
    b.quad(-70, UP + 0.025, -24, 70, UP + 0.025, -24, 70, UP + 0.025, -27, -70, UP + 0.025, -27);

    b.group('btrees');
    var low = [[-21, 32, MAPLE, 16], [22, 35, MAPLE, 17], [-33, 22, OAK, 19], [35, 24, ELM, 22], [-19, 62, ELM, 22], [20.5, 66, OAK, 20], [-42, 48, MAPLE, 16], [44, 52, MAPLE, 17], [-17, 96, OAK, 20], [18, 100, ELM, 23], [-58, 28, ELM, 22], [60, 30, OAK, 20], [-38, 84, MAPLE, 17], [40, 88, MAPLE, 16]];
    low.forEach(function (sp, n) { b.push(); b.move(sp[0], 0, sp[1]); b.turn(R() * 6.28); K.tree(b, copy(sp[2], { h: sp[3] * (0.94 + R() * 0.12) }), 2100 + n * 7); b.pop(); });
    var high = [[-13, -22, MAPLE, 15], [14, -30, MAPLE, 16], [-26, -44, ELM, 21], [27, -52, OAK, 19], [-11, -66, OAK, 18], [12.5, -78, ELM, 20], [-38, -20, OAK, 19], [40, -24, MAPLE, 16], [-50, -60, ELM, 22], [52, -66, MAPLE, 17], [-20, -100, MAPLE, 16], [22, -108, ELM, 21]];
    high.forEach(function (sp, n) { b.push(); b.move(sp[0], UP, sp[1]); b.turn(R() * 6.28); K.tree(b, copy(sp[2], { h: sp[3] * (0.94 + R() * 0.12) }), 2300 + n * 7); b.pop(); });
    b.group('bfar');
    var far = { leaves: 2.2, card: 2.3, levels: 3, kids: [5, 4, 3], barkTo: 1 };
    for (i = 0; i < 40; i++) {
      var sd = i % 2 ? 1 : -1, x = sd * (66 + R() * 90), z = 90 - Math.floor(i / 2) * 13 + R() * 8;
      b.push(); b.move(x, z < half - 3.2 ? UP : 0, z); b.turn(R() * 6.28); K.tree(b, copy(R.pick([ELM, MAPLE, OAK]), copy(far, { h: 16 + R() * 8 })), 2500 + i * 3); b.pop();
    }
    // a long range closing the far side of the court, low enough for the sun to clear its roof
    b.push(); b.move(-70, UP, -150); K.range(b, { len: 140, bays: 24, floors: [[1.5, 2.3, 2.0], [5.3, 2.3, 2.0]], eave: 8.4, depth: 12, roof: 'slate', pitch: 50, gables: [3, 9, 14, 20], gw: 7, key: 'schist', ivy: 0.3, ivyTo: 7, ivyTints: IVY, seed: 83, lit: 0.5, chimneys: 6 }); b.pop();

    b.group('bnear');
    function under(x, z) { var d = 1e9; for (var j = 0; j < low.length; j++) d = Math.min(d, Math.hypot(x - low[j][0], z - low[j][1])); return 0.2 + 0.8 * (1 - K.sstep(4, 14, d)); }
    K.litter(b, -26, Z0, 26, 100, 40000, { seed: 23, tints: LITTER, where: under, size: 1.25, y: 0.02 });
    K.falling(b, -26, 0, 22, 26, 14, 86, 520, { seed: 27, tints: LITTER });
  }

  K.sets.princeton = function (detail) {
    var b = new K.Builder(detail), at = { x: 600, y: 0, z: 0, rot: 0 };
    nassau(b); nassauGrounds(b);
    b.push(); b.move(at.x, at.y, at.z); blair(b); b.pop();
    return { b: b, meta: { locals: { blair: at } } };
  };
})(typeof self !== 'undefined' ? self : this);
