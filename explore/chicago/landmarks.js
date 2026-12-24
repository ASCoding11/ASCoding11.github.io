/*
 * Explore: the University of Chicago's best-known buildings, modelled by hand (see explore/ in README.md). Their outlines,
 * heights and roof lines were read off the 3D Elevation Program's laser survey; the detail is our own reading of how they
 * look. Runs in the Web Worker. Each function takes the town being built, the building's record and its number.
 */
(function (G) {
  'use strict';
  const EX = G.EX, K = G.ASKit, P = EX.parts, L = EX.landmarks, PI = Math.PI, stand = P.stand, g = P.gothic;
  const LIME = [0.76, 0.76, 0.77], PALE = [0.95, 0.94, 0.90], SHADE = [0.86, 0.85, 0.82];

  /* ---------- small parts ---------- */
  const lime = (b, v) => { b.set('lime'); v = v || 1; b.tint(LIME[0] * v, LIME[1] * v, LIME[2] * v); };
  const trim = (b, v) => { b.set('trim'); v = v || 1; b.tint(PALE[0] * v, PALE[1] * v, PALE[2] * v); };
  const open = (T, F, at) => at.forEach(q => T.doors.push(F(q[0], q[1])));   // keeps the shrubs off the way in
  const outline = (T, B) => B.p.forEach(r => r.forEach((p, i) => { const q = r[(i + 1) % r.length]; T.solidWalls.push([p[0], p[1], q[0], q[1]]); }));
  const flat = o => K.mullion(Object.assign({ recess: 0.3 }, o));
  const door = o => K.doorFill(Object.assign({ recess: 0.5, orders: 3 }, o));
  // draw on the east (k = 1) or west (k = -1) side of something running back from z = 0: half wide, from u0 on for len
  const side = (b, k, half, u0, len, f) => { b.push(); if (k > 0) { b.move(half, 0, -u0); b.turn(PI / 2); } else { b.move(-half, 0, -(u0 + len)); b.turn(-PI / 2); } f(); b.pop(); };
  // the foot of a wall: a course that steps out and slopes back
  const foot = (b, x0, x1, h) => { trim(b, 0.95); b.box(x0, -1.6, 0, x1, h, 0.2, 'zy'); b.quad(x0, h, 0.2, x1, h, 0.2, x1, h + 0.28, 0, x0, h + 0.28, 0); };
  // a tall belfry opening full of stone louvres
  const louvre = (b, op) => {
    const A = K.Arch(op), out = A.outline(b.detail > 1 ? 10 : 6), n = Math.floor((A.spring - 0.3) / 0.7), H = op.w / 2 - 0.12;
    trim(b); b.extrude(out, [K.offsetPts(out, -0.16)], -0.6, -0.3, { sides: false, chamfer: 0.03 }); b.box(-0.09, 0, -0.55, 0.09, op.h - 0.5, -0.34, 'yz');
    b.set('dark'); b.tint(0.4); b.extrude(K.offsetPts(out, -0.1), [], -1.05, -0.95, { sides: false }); trim(b, 0.82);
    for (let i = 0; i < n; i++) { const y = 0.3 + i * 0.7; b.quad(-H, y, -0.42, H, y, -0.42, H, y + 0.48, -0.88, -H, y + 0.48, -0.88); b.quad(-H, y - 0.08, -0.42, H, y - 0.08, -0.42, H, y, -0.42, -H, y, -0.42); }
  };
  // a crouching stone beast, looking out along x, on y = 0
  const beast = (b, k) => {
    b.push(); b.scale(k); const n = b.detail > 1 ? 9 : 7;
    b.loft([{ p: [-0.42, 0.16, 0], r: 0.05 }, { p: [-0.34, 0.24, 0], r: [0.17, 0.17] }, { p: [-0.12, 0.34, 0], r: [0.17, 0.21] }, { p: [0.1, 0.46, 0], r: [0.16, 0.2] }, { p: [0.24, 0.64, 0], r: [0.12, 0.13] }, { p: [0.34, 0.78, 0], r: [0.14, 0.14] }, { p: [0.5, 0.76, 0], r: [0.11, 0.1] }, { p: [0.62, 0.72, 0], r: 0.05 }], n, { capEnd: true });
    for (let s = -1; s <= 1; s += 2) {
      b.loft([{ p: [0.12, 0.42, s * 0.15], r: 0.09 }, { p: [0.26, 0.2, s * 0.19], r: 0.07 }, { p: [0.4, 0.05, s * 0.17], r: 0.06 }], 6, { capEnd: true });
      b.loft([{ p: [-0.26, 0.26, s * 0.16], r: 0.13 }, { p: [-0.06, 0.16, s * 0.24], r: 0.1 }, { p: [0.02, 0.04, s * 0.22], r: 0.06 }], 6, { capEnd: true });
      b.push(); b.move(0.3, 0.88, s * 0.09); b.prism(4, 0.05, 0.01, 0, 0.16, 0, 'y'); b.pop();
    }
    b.pop();
  };

  /*
   * A broad Gothic tower on a rectangle: hx and hz are half its sides, h its height to the parapet. o: { win(side) ->
   * openings with x from the middle, bands, tr (the corner turrets' radius), th (their height), slits, front(side) }
   */
  const keep = (b, o) => {
    for (let k = 0; k < 4; k++) {
      const hw = k % 2 ? o.hz : o.hx, hd = k % 2 ? o.hx : o.hz; b.push(); b.turn(k * PI / 2); b.move(-hw, 0, hd); lime(b);
      b.quad(0, -1.6, 0, hw * 2, -1.6, 0, hw * 2, 0, 0, 0, 0, 0); b.wall(hw * 2, o.h, 0.9, o.win(k).map(q => Object.assign({}, q, { x: q.x + hw })), { sides: false, holeTint: 0.85 });
      foot(b, o.tr, hw * 2 - o.tr, 1.1); trim(b); o.bands.forEach(y => b.course(0, hw * 2, y, 0.32, 0.15)); if (o.front) o.front(k, hw);
      // the parapet: a panelled band, then battlements
      trim(b, 0.94); if (b.detail > 0) for (let i = 0, n = Math.round(hw * 1.6); i < n; i++) b.box((i + 0.5) * hw * 2 / n - 0.07, o.h - 1.15, 0, (i + 0.5) * hw * 2 / n + 0.07, o.h - 0.1, 0.08, 'z');
      lime(b); b.push(); b.move(0, o.h, 0); b.battlement(hw * 2, 0.55, { base: 0.75, merlon: 1.0, mw: 1.15, cw: 0.75 }); b.pop(); b.pop();
    }
    b.set('lead'); b.tint(0.8); b.quad(-o.hx, o.h - 0.4, o.hz, o.hx, o.h - 0.4, o.hz, o.hx, o.h - 0.4, -o.hz, -o.hx, o.h - 0.4, -o.hz);
    [[-1, 1], [1, 1], [1, -1], [-1, -1]].forEach(c => { b.push(); b.move(c[0] * (o.hx - o.tr * 0.55), 0, c[1] * (o.hz - o.tr * 0.55)); lime(b); b.prism(8, o.tr + 0.18, o.tr + 0.18, -1.6, 1.2, PI / 8, 'Y'); b.turret(o.tr, o.th, { bands: o.bands.concat(o.h + 0.2, o.th - 0.5), top: 'cren' }); if (o.slits && b.detail > 0) { b.set('dark'); b.tint(0.45); const rr = o.tr * Math.cos(PI / 8) + 0.012; o.slits.forEach((y, i) => { for (let k = i % 2; k < 8; k += 2) { b.push(); b.turn(k * PI / 4); b.quad(-0.09, y, rr, 0.09, y, rr, 0.09, y + 1.3, rr, -0.09, y + 1.3, rr); b.pop(); } }); } b.pop(); });
  };

  /* ---------- Harper Memorial Library ---------- */
  L.harper = (T, B) => {
    const ox = 8.95, oy = -79.65, dg = 179.13, F = P.frame(ox, oy, dg), b = T.cell(ox, oy + 10).b, X = 21.4, D = 20.4, H = 24.0, RG = 28.3, n = 7, bw = X * 2 / n, R = K.RNG(41); outline(T, B); stand(b, ox, oy, B.g, dg);
    // the two long fronts: two floors of rooms, then the reading room behind a row of tall windows
    for (let k = 0; k < 2; k++) {
      b.push(); if (k) { b.move(0, 0, -D); b.turn(PI); } b.move(-X, 0, 0); const ops = [];
      for (let i = 0; i < n; i++) {
        const x = (i + 0.5) * bw, mid = i === 3 && k === 0;
        ops.push(mid ? { x, y: 0.02, w: 3.0, h: 4.7, type: 'four', rise: 1.0, fill: door({ orders: 4, recess: 0.62 }) } : { x, y: 1.7, w: 3.1, h: 2.9, type: 'four', rise: 0.5, fill: g({ lights: 4, recess: 0.3, lit: R() < 0.3 ? 0.35 : 0 }) });
        ops.push({ x, y: 6.3, w: 3.3, h: 2.9, type: 'flat', fill: flat({ lights: 5, rows: 2, lit: R() < 0.3 ? 0.35 : 0 }) });
        ops.push({ x, y: 11.4, w: 4.1, h: 10.2, type: 'four', rise: 1.35, fill: g({ lights: 5, transom: 0.5, recess: 0.42, lit: 0.1 + R() * 0.12 }) });
      }
      lime(b); b.quad(0, -1.6, 0, X * 2, -1.6, 0, X * 2, 0, 0, 0, 0, 0); b.wall(X * 2, H, 0.8, ops, { sides: false, holeTint: 0.85 }); foot(b, 0, 3 * bw + (k ? bw : 0.9), 1.0); if (!k) foot(b, 4 * bw - 0.9, X * 2, 1.0); else foot(b, 4 * bw, X * 2, 1.0);
      trim(b); b.course(0, X * 2, 5.6, 0.26, 0.12); b.course(0, X * 2, 10.5, 0.32, 0.16); b.course(0, X * 2, H - 1.35, 0.24, 0.11);
      for (let i = 0; i < n; i++) { b.push(); b.move((i + 0.5) * bw, 9.45, 0); trim(b, 0.96); b.box(-1.6, 0, 0, 1.6, 0.68, 0.04, 'z'); trim(b, 0.84); for (let q = -2; q <= 2; q++) b.box(q * 0.62 - 0.22, 0.1, 0.04, q * 0.62 + 0.22, 0.58, 0.08, 'z'); b.pop(); }
      for (let i = 1; i < n; i++) { b.push(); b.move(i * bw, 0, 0); lime(b); b.box(-0.56, -1.6, 0, 0.56, 0, 1.3, 'zy'); const top = b.buttress(1.12, [[6.0, 1.3], [5.2, 1.05], [9.4, 0.7]]); b.box(-0.42, top - 0.6, 0, 0.42, H + 1.2, 0.42, 'zy'); trim(b); b.move(0, H + 1.2, 0.1); b.pinnacle(0.76, 1.3, 2.2); b.pop(); }
      lime(b); b.push(); b.move(0, H, 0); b.battlement(X * 2, 0.55, { base: 0.7, merlon: 0.85, mw: 1.05, cw: 0.7 }); b.pop(); b.pop();
    }
    b.set('tile'); b.tint(1); b.quad(-X, H + 0.1, -0.6, X, H + 0.1, -0.6, X, RG, -D / 2, -X, RG, -D / 2); b.quad(X, H + 0.1, -D + 0.6, -X, H + 0.1, -D + 0.6, -X, RG, -D / 2, X, RG, -D / 2); b.set('tile'); b.tint(0.9); b.push(); b.move(0, 0, -D / 2); b.run([[-0.2, RG - 0.1], [0.2, RG - 0.1], [0.12, RG + 0.14], [-0.12, RG + 0.14]], -X, X); b.pop();
    // the porch on the side of the quadrangles
    b.push(); b.move(-1.6, 0, -D); b.turn(PI); const PW = 3.3, PH = 9.6; b.push(); b.move(-PW, 0, 2.6); lime(b); b.quad(0, -1.6, 0, PW * 2, -1.6, 0, PW * 2, 0, 0, 0, 0, 0); b.wall(PW * 2, PH, 0.6, [{ x: PW, y: 0.02, w: 2.9, h: 4.4, type: 'four', rise: 0.95, fill: door({ orders: 3 }) }, { x: PW, y: 5.7, w: 3.4, h: 2.9, type: 'four', rise: 0.6, fill: g({ lights: 4, recess: 0.3, lit: 0.3 }) }], { sides: false });
    trim(b); b.course(0, PW * 2, 5.2, 0.24, 0.12); lime(b); b.push(); b.move(0, PH, 0); b.battlement(PW * 2, 0.45, { merlon: 0.7 }); b.pop(); b.pop(); lime(b); b.box(-PW, -1.6, 0, PW, PH, 2.0, 'zZyY'); [-1, 1].forEach(s => { b.push(); b.move(s * PW, 0, s > 0 ? 2.6 : 0); b.turn(s * PI / 2); b.quad(0, -1.6, 0, 2.6, -1.6, 0, 2.6, PH, 0, 0, PH, 0); b.move(0, PH, 0); b.battlement(2.6, 0.45, { merlon: 0.7 }); b.pop(); b.push(); b.move(s * (PW - 0.4), 0, 2.6); b.buttress(0.8, [[5, 0.8], [3.8, 0.5]]); b.pop(); });
    b.set('lead'); b.tint(0.8); b.quad(-PW, PH, 2.6, PW, PH, 2.6, PW, PH, 0, -PW, PH, 0); b.pop();
    // the towers, each with its own turrets
    [-1, 1].forEach(s => {
      b.push(); b.move(s * 29.75, 0, -9.95);
      keep(b, { hx: 8.35, hz: 10.0, h: 33.6, tr: 2.05, th: 39.4, bands: [5.6, 10.5, 23.4, 32.2], slits: [3.4, 8, 15, 20, 27, 35.4], win: k => {
        const wide = k % 2, o = [], x = wide ? 4.4 : 3.2, lit = k === 0 ? 0.2 : 0, way = k === 2;   // the way in is from the quadrangles
        [-1, 1].forEach(e => { if (!(way && e * s > 0)) o.push({ x: e * x, y: 1.7, w: 2.9, h: 3.1, type: 'four', rise: 0.5, fill: g({ lights: 3, recess: 0.32, lit }) }); else o.push({ x: e * x, y: 0.02, w: 2.6, h: 4.5, type: 'two', k: 0.8, fill: door({}) }); o.push({ x: e * x, y: 6.4, w: 2.9, h: 2.9, type: 'flat', fill: flat({ lights: 4, rows: 2, lit }) }); });
        [-1, 1].forEach(e => o.push({ x: e * x, y: 11.6, w: wide ? 4.0 : 3.5, h: 10.0, type: 'four', rise: 1.2, fill: g({ lights: 4, transom: 0.5, recess: 0.42, lit: lit * 0.6 }) }));
        [-1, 1].forEach(e => o.push({ x: e * x, y: 24.8, w: 2.9, h: 6.4, type: 'two', k: 0.85, fill: g({ lights: 2, transom: 0.46, recess: 0.45 }) })); return o;
      }, front: (k, hw) => { b.push(); b.move(hw, 0, 0); lime(b); b.buttress(1.0, [[10.5, 0.9], [13, 0.6], [8.6, 0.35]]); b.push(); b.move(0, 33.6, -0.25); trim(b); b.box(-0.5, 0, -0.35, 0.5, 2.0, 0.35, 'y'); b.move(0, 2.0, 0); b.pinnacle(0.85, 1.1, 2.4); b.pop(); b.pop(); } });
      b.pop();
    });
    b.pop(); open(T, F, [[0, 1.5], [-1.6, -24], [-28, -21.8], [24, -21.8]]);
  };

  /* ---------- Rockefeller Memorial Chapel ---------- */
  L.rockefeller = (T, B) => {
    const ox = 220.55, oy = -46.4, dg = 178.9, F = P.frame(ox, oy, dg), b = T.cell(ox, oy + 40).b, W = 8.45, AW = 10.1, EV = 25.6, RG = 30.4, LEN = 78.6, t0 = 41.8, t1 = 56.4, stone = v => lime(b, v), cream = v => trim(b, v); stand(b, ox, oy, B.g, dg);
    // one of the great buttresses: down to the ground outside the aisle, stepping in as it climbs to a pinnacle
    const prop = (w, out) => { stone(); b.box(-w / 2, -1.6, 0, w / 2, 0, out, 'zy'); b.buttress(w, [[10.6, out], [12.2, out * 0.55]], { steep: 1.7 }); b.push(); b.move(0, 22, 0); b.box(-w * 0.32, 0, 0, w * 0.32, EV + 1.0 - 22, 0.55, 'zy'); cream(); b.move(0, EV + 1.0 - 22, 0.1); b.pinnacle(1.05, 1.2, 2.4); b.pop();
      if (b.detail > 0) { b.push(); b.move(0, 11.6, out * 0.55); b.set('dark'); b.tint(0.5); b.box(-0.42, 0, 0, 0.42, 2.7, 0.02, 'z'); cream(0.96); b.box(-0.6, -0.3, 0, 0.6, 0, 0.5, 'z'); b.tri(-0.6, 2.7, 0.3, 0.6, 2.7, 0.3, 0, 3.6, 0.3); b.box(-0.6, 0, 0, -0.42, 2.7, 0.3, 'z'); b.box(0.42, 0, 0, 0.6, 2.7, 0.3, 'z'); b.push(); b.move(0, 0, 0.24); cream(0.9); P.figure(b, 1.25); b.pop(); b.pop(); } };
    // a run of bays along a side: the low aisle under a lean-to roof, the great windows over it, and the props between
    const bays = (k, u0, u1, at, props, ww) => {
      side(b, k, AW, u0, u1 - u0, () => { const len = u1 - u0, f = u => k > 0 ? u - u0 : u1 - u, ops = []; at.forEach(u => [-1, 0, 1].forEach(d => ops.push({ x: f(u) + d * 2.1, y: 2.3, w: 1.25, h: 3.0, type: 'two', k: 1, fill: g({ lights: 1, recess: 0.4 }) }))); stone(); b.quad(0, -1.6, 0, len, -1.6, 0, len, 0, 0, 0, 0, 0); b.wall(len, 7.0, 0.7, ops, { sides: true }); foot(b, 0, len, 1.2); cream(); b.course(0, len, 6.4, 0.3, 0.16); b.box(0, 7.0, -0.6, len, 7.3, 0.14, 'y'); b.set('lead'); b.tint(0.75); b.quad(0, 7.25, -0.3, len, 7.25, -0.3, len, 8.5, W - AW, 0, 8.5, W - AW); });
      side(b, k, W, u0, u1 - u0, () => { const len = u1 - u0, f = u => k > 0 ? u - u0 : u1 - u, ops = at.map((u, i) => ({ x: f(u), y: 1.4, w: ww[i], h: 14.2, type: 'two', k: 0.85, fill: g({ lights: ww[i] > 5 ? 4 : 3, transom: 0.5, recess: 0.6, frame: 0.18, lit: 0.08 }) })); b.push(); b.move(0, 8, 0); stone(); b.wall(len, EV - 8, 1.1, ops, { sides: false, holeTint: 0.84 }); b.pop(); cream(); b.course(0, len, EV - 0.5, 0.4, 0.2); stone(); b.push(); b.move(0, EV, 0); b.battlement(len, 0.6, { base: 1.0, merlon: 0.45, mw: 1.5, cw: 0.5 }); b.pop();
        props.forEach(u => { b.push(); b.move(f(u), 0, 0); prop(2.9, 2.9); b.pop(); }); });
    };
    [1, -1].forEach(k => { bays(k, 3.2, t0, [12.6, 25.4, 37.2], [6.2, 19.0, 31.9], [6.6, 6.6, 6.0]); bays(k, t1, LEN, k > 0 ? [73.2] : [62.4, 73.2], [68.2], k > 0 ? [5.6] : [6.0, 5.6]); });
    // the roof
    b.set('slate'); b.tint(0.86, 0.84, 0.82); const rf = (x, s) => s > 0 ? b.quad(W - 0.6, EV + 0.2, -0.9, W - 0.6, EV + 0.2, -LEN + 6, 0, RG, -LEN + 10, 0, RG, -0.9) : b.quad(-W + 0.6, EV + 0.2, -LEN + 6, -W + 0.6, EV + 0.2, -0.9, 0, RG, -0.9, 0, RG, -LEN + 10); rf(0, 1); rf(0, -1); b.tri(W - 0.6, EV + 0.2, -LEN + 6, -W + 0.6, EV + 0.2, -LEN + 6, 0, RG, -LEN + 10); b.set('lead'); b.tint(0.8); b.quad(-W, EV + 0.1, -LEN + 6.4, W, EV + 0.1, -LEN + 6.4, W, EV + 0.1, -LEN + 0.3, -W, EV + 0.1, -LEN + 0.3); b.push(); b.turn(PI / 2); b.run([[-0.2, RG - 0.1], [0.2, RG - 0.1], [0.12, RG + 0.14], [-0.12, RG + 0.14]], 0.9, LEN - 10); b.pop();

    // the south front: the great window over the door, and a line of figures climbing the gable
    { const out = [[0, 0], [W * 2, 0], [W * 2, EV], [W, RG + 0.5], [0, EV]]; b.push(); b.move(-W, 0, 0); stone(); b.quad(0, -1.6, 0, W * 2, -1.6, 0, W * 2, 0, 0, 0, 0, 0);
      b.wall(W * 2, EV, 1.2, [{ x: W, y: 10.0, w: 8.8, h: 15.6, type: 'two', k: 0.9, fill: g({ lights: 6, transom: 0.47, recess: 0.75, frame: 0.22, lit: 0.1 }) }], { outline: out, sides: false, holeTint: 0.82 }); const l = Math.hypot(W, RG + 0.5 - EV), a = Math.atan2(RG + 0.5 - EV, W);
      for (let k = -1; k <= 1; k += 2) { b.push(); b.move(W + k * W, EV, 0); if (k > 0) b.mirror(); b.roll(a); cream(); b.box(0, 0.0, -1.3, l + 0.1, 0.42, 0.3); b.box(0, -0.5, 0, l, -0.32, 0.3, 'z');
        for (let i = 0; i < 7; i++) { b.push(); b.move(1.75 + i * (l - 2.4) / 7, 0.42, -0.35); b.roll(-a); cream(0.9); b.box(-0.3, -0.3, -0.3, 0.3, 0.08, 0.3, 'y'); b.move(0, 0.08, 0); P.figure(b, 0.98, i % 3 === 1); b.pop(); } b.pop(); }
      cream(); b.box(W - 0.55, RG + 0.4, -0.95, W + 0.55, RG + 1.5, 0.25, 'y'); b.push(); b.move(W, RG + 1.5, -0.35); cream(0.92); P.figure(b, 1.25, true); b.pop(); b.pop();
      // the door, deep in its porch
      b.push(); b.move(-5.1, 0, 1.35); stone(); b.quad(0, -1.6, 0, 10.2, -1.6, 0, 10.2, 0, 0, 0, 0, 0); b.wall(10.2, 8.4, 1.35, [{ x: 5.1, y: 0.12, w: 5.0, h: 6.9, type: 'two', k: 0.78, fill: door({ recess: 1.1, orders: 6 }) }], { sides: true }); foot(b, 0, 2.5, 1.2); foot(b, 7.7, 10.2, 1.2); cream(); b.course(0, 10.2, 8.2, 0.34, 0.18); b.box(0, 8.4, -1.35, 10.2, 8.75, 0.12, 'yz'); if (b.detail > 0) for (let i = 0; i < 17; i++) b.box(0.3 + i * 0.6 - 0.06, 7.2, 0, 0.3 + i * 0.6 + 0.06, 7.86, 0.07, 'z'); b.pop();
      // the props on either side of it, and the square turrets at the corners
      for (let k = -1; k <= 1; k += 2) {
        b.push(); b.move(k * 5.75, 0, 0); stone(); b.box(-0.75, -1.6, 0, 0.75, 0, 2.0, 'zy'); b.buttress(1.5, [[9.0, 2.0], [6.6, 1.45], [9.6, 0.75]]); b.pop();
        b.push(); b.move(k * 7.6, 0, -1.4); stone(); b.box(-1.65, -1.6, -1.65, 1.65, 19, 1.65, 'yY'); b.taper(-1.65, 19, -1.65, 1.65, 19.8, 1.65, 0.25, 0.25, 'yY'); b.box(-1.4, 19.8, -1.4, 1.4, 29.6, 1.4, 'yY'); cream(); b.box(-1.52, 29.3, -1.52, 1.52, 29.65, 1.52); b.move(0, 29.65, 0);
        for (let f = 0; f < 4; f++) { b.push(); b.turn(f * PI / 2); b.push(); b.move(0, -7.4, 1.4); b.set('dark'); b.tint(0.5); b.box(-0.5, 0, 0, 0.5, 4.2, 0.02, 'z'); cream(0.96); b.box(-0.72, -0.3, 0, 0.72, 0, 0.42, 'z'); b.tri(-0.72, 4.2, 0.24, 0.72, 4.2, 0.24, 0, 5.4, 0.24); b.box(-0.72, 0, 0, -0.5, 4.2, 0.22, 'z'); b.box(0.5, 0, 0, 0.72, 4.2, 0.22, 'z'); b.move(0, 0, 0.18); cream(0.9); P.figure(b, 1.7); b.pop(); cream(); b.move(-1.05, 0, 1.05); b.pinnacle(0.52, 1.1, 1.9); b.pop(); }
        b.pinnacle(1.5, 1.5, 3.4); b.pop();
        // two more buttresses turn each corner
        b.push(); b.move(k * 7.6, 0, 0.2); stone(); b.box(-1.0, -1.6, 0, 1.0, 0, 1.9, 'zy'); b.buttress(2.0, [[11.6, 1.9], [7.0, 0.9]]); b.pop();
        b.push(); b.move(k * 9.2, 0, -1.4); b.turn(k * PI / 2); stone(); b.box(-1.0, -1.6, 0, 1.0, 0, 1.9, 'zy'); b.buttress(2.0, [[11.6, 1.9], [7.0, 0.9]]); b.pop();
      } }

    // the north end, over the altar
    b.push(); b.move(0, 0, -LEN); b.turn(PI); b.push(); b.move(-W, 0, 0); stone(); b.quad(0, -1.6, 0, W * 2, -1.6, 0, W * 2, 0, 0, 0, 0, 0); b.wall(W * 2, EV, 1.1, [{ x: W, y: 8.4, w: 8.2, h: 15.4, type: 'two', k: 0.88, fill: g({ lights: 5, transom: 0.47, recess: 0.6, frame: 0.2 }) }], { sides: false }); foot(b, 0, W * 2, 1.2); cream(); b.course(0, W * 2, 7.4, 0.3, 0.16); b.course(0, W * 2, EV - 0.5, 0.4, 0.2); stone(); b.move(0, EV, 0); b.battlement(W * 2, 0.6, { base: 1.0, merlon: 0.45, mw: 1.5, cw: 0.5 }); b.pop(); [-1, 1].forEach(s => { b.push(); b.move(s * 6.6, 0, 0); prop(2.1, 1.7); b.pop(); b.push(); b.move(s * W, 0, -1.4); b.turn(s * PI / 2); prop(2.1, 2.2); b.pop(); }); b.pop();

    // the west transept
    side(b, -1, 15.6, t0, t1 - t0, () => { const w = t1 - t0, d = 15.6 - W; stone(); b.quad(0, -1.6, 0, w, -1.6, 0, w, 0, 0, 0, 0, 0); b.wall(w, EV, 1.1, [{ x: w / 2, y: 9.2, w: 7.0, h: 14.4, type: 'two', k: 0.85, fill: g({ lights: 5, transom: 0.48, recess: 0.6, lit: 0.08 }) }, { x: w / 2, y: 0.1, w: 2.7, h: 4.6, type: 'two', k: 0.85, fill: door({ recess: 0.7 }) }], { sides: false }); foot(b, 0, w / 2 - 1.8, 1.2); foot(b, w / 2 + 1.8, w, 1.2); cream(); b.course(0, w, 7.6, 0.3, 0.16); b.course(0, w, EV - 0.5, 0.4, 0.2);
      [0, 1].forEach(e => { b.push(); b.move(e ? w : 0, 0, e ? 0 : -d); b.turn(e ? PI / 2 : -PI / 2); stone(); b.quad(0, -1.6, 0, d, -1.6, 0, d, 0, 0, 0, 0, 0); b.wall(d, EV, 0.8, [{ x: d / 2, y: 12, w: 2.4, h: 9.6, type: 'two', k: 1.05, fill: g({ lights: 2, transom: 0.5, recess: 0.5 }) }], { sides: false }); cream(); b.course(0, d, 7.6, 0.3, 0.16); b.course(0, d, EV - 0.5, 0.4, 0.2); stone(); b.push(); b.move(0, EV, 0); b.battlement(d, 0.6, { base: 1.0, merlon: 0.45, mw: 1.5, cw: 0.5 }); b.pop(); b.pop(); });
      stone(); b.push(); b.move(0, EV, 0); b.battlement(w, 0.6, { base: 1.0, merlon: 0.45, mw: 1.5, cw: 0.5 }); b.pop(); b.set('lead'); b.tint(0.78); b.quad(0, EV - 0.5, 0, w, EV - 0.5, 0, w, EV - 0.5, -d - 0.5, 0, EV - 0.5, -d - 0.5);
      [1.25, w - 1.25].forEach((x, i) => { b.push(); b.move(x, 0, 0); prop(2.3, 1.5); b.pop(); b.push(); b.move(i ? w : 0, 0, -1.25); b.turn(i ? PI / 2 : -PI / 2); prop(2.3, 1.5); b.pop(); }); });
    side(b, 1, W, t0, t1 - t0, () => { const w = t1 - t0; stone(); b.quad(0, 20, 0, w, 20, 0, w, EV, 0, 0, EV, 0); b.move(0, EV, 0); b.battlement(w, 0.6, { base: 1.0, merlon: 0.45, mw: 1.5, cw: 0.5 }); });

    // the bell tower, over the east transept
    b.push(); b.move(13.25, 0, -49.5); const LO = 7.0, HI = 5.35, Y1 = 26.4, TH = 57.4, PT = 60.4;
    for (let k = 0; k < 4; k++) {
      b.push(); b.turn(k * PI / 2);
      b.push(); b.move(-LO, 0, LO); stone(); b.quad(0, -1.6, 0, LO * 2, -1.6, 0, LO * 2, 0, 0, 0, 0, 0); const low = k === 1 ? [{ x: LO, y: 0.1, w: 2.6, h: 4.6, type: 'two', k: 0.85, fill: door({ recess: 0.7 }) }, { x: LO, y: 9.4, w: 4.6, h: 13.4, type: 'two', k: 0.9, fill: g({ lights: 3, transom: 0.48, recess: 0.6 }) }] : [{ x: LO, y: 10.4, w: 1.7, h: 5.2, type: 'two', k: 1.15, fill: g({ lights: 1, recess: 0.5 }) }, { x: LO, y: 18.4, w: 1.7, h: 5.2, type: 'two', k: 1.15, fill: g({ lights: 1, recess: 0.5 }) }];
      b.wall(LO * 2, Y1, 1.0, low, { sides: false }); if (k === 1) { foot(b, 0, LO - 1.7, 1.2); foot(b, LO + 1.7, LO * 2, 1.2); } else foot(b, 0, LO * 2, 1.2); cream(); b.course(0, LO * 2, 8.0, 0.32, 0.17); b.course(0, LO * 2, Y1, 0.36, 0.2); cream(0.92); b.quad(0, Y1, 0.05, LO * 2, Y1, 0.05, LO + HI, Y1 + 2.6, HI - LO, LO - HI, Y1 + 2.6, HI - LO); b.pop();
      // the bell stage: two tall louvred openings, a panelled band and the parapet
      b.push(); b.move(-HI, Y1 + 1.2, HI); stone(); const Z = Y1 + 1.2; b.wall(HI * 2, TH - Z, 1.2, [-1, 1].map(s => ({ x: HI + s * 1.72, y: 33.2 - Z, w: 2.5, h: 19.2, type: 'two', k: 1.2, fill: louvre })).concat([-1, 1].map(s => ({ x: HI + s * 1.72, y: 29.2 - Z, w: 0.9, h: 2.6, type: 'two', k: 1.2, fill: g({ lights: 1, recess: 0.4 }) }))), { sides: false, holeTint: 0.8 });
      cream(); b.course(0, HI * 2, 32.5 - Z, 0.34, 0.2); b.course(0, HI * 2, 53.6 - Z, 0.3, 0.16); b.course(0, HI * 2, TH - 0.2 - Z, 0.42, 0.26); b.box(HI - 0.28, 32.5 - Z, 0, HI + 0.28, 53.3 - Z, 0.32, 'yz'); for (let i = 0; i < 9; i++) b.box(HI - 3.2 + i * 0.8 - 0.07, 53.7 - Z, 0, HI - 3.2 + i * 0.8 + 0.07, TH - 0.6 - Z, 0.1, 'z');
      stone(); b.push(); b.move(HI - 3.7, TH - Z, 0); b.battlement(7.4, 0.55, { base: 0.9, merlon: 0.9, mw: 0.95, cw: 0.6 }); b.pop(); b.pop();
      // two buttresses to a side, stepping in all the way up
      [-1, 1].forEach(s => { b.push(); b.move(s * 4.75, 0, HI); stone(); b.box(-1.15, -1.6, 0, 1.15, 0, 3.0, 'zy'); b.buttress(2.3, [[16, 3.0], [17.4, 2.45], [11, 1.65], [8.4, 1.0]], { steep: 2 }); if (b.detail > 0) { b.move(0, 34.6, 1.65); cream(0.96); b.tri(-0.8, 3.6, 0.12, 0.8, 3.6, 0.12, 0, 5.2, 0.12); b.box(-0.8, 0, 0, -0.6, 3.6, 0.12, 'z'); b.box(0.6, 0, 0, 0.8, 3.6, 0.12, 'z'); b.box(-0.8, -0.2, 0, 0.8, 0, 0.2, 'z'); } b.pop(); });
      b.pop();
    }
    [[-1, 1], [1, 1], [1, -1], [-1, -1]].forEach(c => { b.push(); b.move(c[0] * 4.75, 0, c[1] * 4.75); stone(); b.box(-1.35, 50, -1.35, 1.35, PT, 1.35, 'yY'); cream(); b.box(-1.5, PT - 0.3, -1.5, 1.5, PT, 1.5); for (let k = 0; k < 4; k++) { b.push(); b.turn(k * PI / 2); cream(0.96); [-0.6, 0, 0.6].forEach(x => b.box(x - 0.08, PT - 3.4, 1.35, x + 0.08, PT - 0.5, 1.45, 'z')); cream(); b.move(-1.12, PT, 1.12); b.pinnacle(0.5, 0.8, 1.5); b.pop(); } b.move(0, PT, 0); b.pinnacle(1.0, 0.8, 1.7); b.pop(); });
    b.set('lead'); b.tint(0.8); { const y = TH - 0.2, q = HI - 0.6; for (let k = 0; k < 4; k++) { b.push(); b.turn(k * PI / 2); b.tri(-q, y, q, q, y, q, 0, y + 3.2, 0); b.pop(); } b.quad(-HI, y - 0.02, HI, HI, y - 0.02, HI, HI, y - 0.02, -HI, -HI, y - 0.02, -HI); } b.pop();

    // the vestry range beyond the tower, and the way in at the south-east corner
    side(b, 1, 17.2, t1, 12.6, () => { const w = 12.6, d = 17.2 - W; stone(); b.quad(0, -1.6, 0, w, -1.6, 0, w, 0, 0, 0, 0, 0); b.wall(w, 10.6, 0.7, [0, 1, 2].map(i => ({ x: 2.3 + i * 4, y: 1.6, w: 2.2, h: 2.6, type: 'four', rise: 0.4, fill: g({ lights: 3, recess: 0.35 }) })).concat([0, 1, 2].map(i => ({ x: 2.3 + i * 4, y: 6.0, w: 2.2, h: 3.0, type: 'four', rise: 0.4, fill: g({ lights: 3, recess: 0.35, lit: i === 1 ? 0.3 : 0 }) }))), { sides: false }); foot(b, 0, w, 1.1); cream(); b.course(0, w, 5.2, 0.26, 0.13); b.course(0, w, 10.5, 0.3, 0.18); b.set('slate'); b.tint(0.86, 0.84, 0.82); b.quad(-0.1, 10.5, 0.2, w, 10.5, 0.2, w, 17, -4.4, -0.1, 17, -4.4); b.quad(w, 13, -d, -0.1, 13, -d, -0.1, 17, -4.4, w, 17, -4.4);
      b.push(); b.move(w, 0, 0); b.turn(PI / 2); stone(); b.extrude([[0, -1.6], [d, -1.6], [d, 13.2], [4.4, 17.5], [0, 10.9]], [], -0.6, 0, { sides: true }); b.push(); b.move(4.4, 0, 0); b.push(); b.move(0, 6, 0.01); g({ lights: 3, recess: 0.0 })(b, { w: 2.4, h: 3.4, type: 'two', k: 0.8 }); b.pop(); b.pop(); b.pop(); });
    { b.push(); b.move(13.4, 0, -2.6); const w = 6.6, d = 5.6, h = 4.7; b.push(); b.move(-w / 2, 0, 0); stone(); b.quad(0, -1.6, 0, w, -1.6, 0, w, 0, 0, 0, 0, 0); b.wall(w, h, 0.6, [{ x: w / 2, y: 0.1, w: 2.3, h: 3.5, type: 'two', k: 0.75, fill: door({}) }], { sides: false }); b.push(); b.move(0, h, 0); b.battlement(w, 0.4, { merlon: 0.35, base: 0.5 }); b.pop(); b.pop(); b.push(); b.move(w / 2, 0, 0); b.turn(PI / 2); stone(); b.quad(0, -1.6, 0, d, -1.6, 0, d, 0, 0, 0, 0, 0); b.wall(d, h, 0.6, [{ x: d / 2, y: 1.5, w: 2.4, h: 2.2, type: 'four', rise: 0.5, fill: g({ lights: 3, recess: 0.35 }) }], { sides: false }); b.move(0, h, 0); b.battlement(d, 0.4, { merlon: 0.35, base: 0.5 }); b.pop(); b.push(); b.move(-w / 2, 0, -d); b.turn(PI); b.move(-w, 0, 0); stone(); b.quad(0, -1.6, 0, w, -1.6, 0, w, h, 0, 0, h, 0); b.move(0, h, 0); b.battlement(w, 0.4, { merlon: 0.35, base: 0.5 }); b.pop(); b.set('lead'); b.tint(0.8); b.quad(-w / 2, h, 0, w / 2, h, 0, w / 2, h, -d, -w / 2, h, -d); b.pop(); }
    b.pop();
    P.block(T, F, [[-10.8, 1.6], [-5.1, 1.6], [-5.1, 0.7], [5.1, 0.7], [5.1, 1.6], [10.8, 1.6], [10.8, -2.6], [16.8, -2.6], [16.8, -8.3], [12, -8.3], [12, -41], [20.8, -41], [20.8, -57.6], [17.4, -57.6], [17.4, -69.2], [11.4, -69.2], [11.4, -79.8], [-11.4, -79.8], [-11.4, -57.8], [-17.2, -57.8], [-17.2, -40.4], [-12, -40.4], [-12, -4], [-10.8, -4]]);
    open(T, F, [[-3, 3], [0, 3], [3, 3], [13.4, -1], [22, -49.5], [-18.6, -49.1]]);
  };

  /* ---------- Cobb Gate ---------- */
  L.gate = (T, B) => {
    const ox = 1.75, oy = 292.5, dg = 359.0, F = P.frame(ox, oy, dg), b = T.cell(ox, oy - 8).b, W = 5.0, D = 5.15, EV = 6.0, RG = 12.2, aw = 4.7, ah = 6.3, A = K.Arch({ w: aw, h: ah, type: 'two', k: 0.72 }), hd = A.head(b.detail > 1 ? 14 : 9); stand(b, ox, oy, B.g, dg);
    // the archway cut through a slab whose top edge is given from right to left
    const slab = (top, z0, z1, back) => b.extrude([[-top[0][0], -1.2], [-aw / 2, -1.2], ...hd.slice().reverse().map(q => [q[0], q[1]]), [aw / 2, -1.2], [top[0][0], -1.2], ...top], [], z0, z1, { sides: true, back });
    lime(b); slab([[W - 0.15, EV], [0, RG], [-W + 0.15, EV]], -D + 0.8, D - 0.8, false);
    b.set('tile'); b.tint(1); [-1, 1].forEach(s => { b.push(); if (s < 0) b.mirror(); b.quad(W + 0.25, EV - 0.1, D - 0.7, W + 0.25, EV - 0.1, -D + 0.7, 0, RG + 0.28, -D + 0.7, 0, RG + 0.28, D - 0.7); b.pop(); });
    // ribs across the vault
    trim(b, 0.9); for (let i = -2; i <= 2; i++) { const h2 = K.offsetPts([[-aw / 2, 0]].concat(hd.slice().reverse(), [[aw / 2, 0]]), 0.001), inn = h2.map(q => [q[0] * 0.93, q[1] * 0.965]); b.push(); b.move(0, 0, i * 1.7); b.extrude(h2.concat(inn.slice().reverse()), [], -0.14, 0.14, { back: true }); b.pop(); }
    // both fronts: the gable with a row of beasts climbing it, tracery over the arch
    [0, 1].forEach(k => {
      b.push(); if (k) b.turn(PI); lime(b); slab([[W, 8.2], [1.05, 12.9], [1.05, 13.4], [-1.05, 13.4], [-1.05, 12.9], [-W, 8.2]], D - 0.8, D, true); b.move(0, 0, D);
      const hood = [[-aw / 2, 0.02]].concat(hd.slice().reverse(), [[aw / 2, 0.02]]); [[0.02, 0.34, 0.24], [0.4, 0.62, 0.12]].forEach(r => { const p = K.offsetPts([[-aw / 2, -9]].concat(hood, [[aw / 2, -9]]), r[0]).slice(1, -1), q = K.offsetPts([[-aw / 2, -9]].concat(hood, [[aw / 2, -9]]), r[1]).slice(1, -1); trim(b); b.extrude(p.concat(q.slice().reverse()), [], 0, r[2], { chamfer: 0.03 }); });
      // a row of blind panels, then a niche high in the gable
      trim(b, 0.96); if (b.detail > 0) for (let q = -1; q <= 1; q += 2) { b.push(); if (q < 0) b.mirror(); b.extrude([[0.72, 7.2], [3.5, 7.2], [3.5, 8.75], [0.72, 11.95]], [1.12, 1.78, 2.44, 3.1].map((x, i) => K.shift(K.Arch({ w: 0.5, h: 3.7 - i * 0.78, type: 'two', k: 0.9 }).outline(5), x, 7.38)), 0, 0.12, { chamfer: 0.02, holeTint: 0.8 }); b.pop(); } b.box(-3.5, 7.05, 0, 3.5, 7.2, 0.16, 'z'); b.box(-0.55, 8.0, 0, 0.55, 8.15, 0.42, 'z'); b.set('dark'); b.tint(0.55); b.box(-0.42, 8.15, 0, 0.42, 10.3, 0.02, 'z'); trim(b, 0.96); b.tri(-0.6, 10.3, 0.3, 0.6, 10.3, 0.3, 0, 11.6, 0.3); b.box(-0.6, 8.15, 0, -0.42, 10.3, 0.3, 'z'); b.box(0.42, 8.15, 0, 0.6, 10.3, 0.3, 'z'); b.push(); b.move(0, 8.15, 0.2); trim(b, 0.88); P.figure(b, 0.98); b.pop();
      const l = Math.hypot(W - 1.05, 4.7), a = Math.atan2(4.7, W - 1.05); for (let s = -1; s <= 1; s += 2) {
        b.push(); if (s < 0) b.mirror(); b.move(W, 8.2, 0); b.push(); b.mirror(); b.roll(a); trim(b); b.box(-0.2, 0, -0.95, l + 0.1, 0.26, 0.2); b.pop(); for (let i = 0; i < 4; i++) { const u = (i + 0.55) / 4.2; b.push(); b.move(-u * (W - 1.05), u * 4.7 + 0.26, -0.35); trim(b, 0.92); b.box(-0.3, -0.35, -0.3, 0.36, 0.06, 0.3, 'y'); b.move(0, 0.06, 0); beast(b, 1.02); b.pop(); } b.pop();
        b.push(); b.move(s * (W - 0.1), 0, -0.45); lime(b); b.box(-0.62, -1.2, -0.62, 0.62, 5.8, 0.75, 'y'); b.box(-0.5, 5.8, -0.5, 0.5, 8.6, 0.5, 'y'); trim(b); b.quad(-0.62, 5.8, 0.75, 0.62, 5.8, 0.75, 0.5, 6.4, 0.5, -0.5, 6.4, 0.5); b.box(-0.6, 8.4, -0.6, 0.6, 8.65, 0.6); b.move(0, 8.65, 0); b.pinnacle(0.72, 1.0, 2.2); b.pop();
        b.push(); b.move(s * (aw / 2 + 0.95), 0, 0); lime(b); b.box(-0.35, -1.2, 0, 0.35, 0, 0.62, 'zy'); b.buttress(0.7, [[3.4, 0.62], [3.2, 0.36]]); b.pop(); }
      trim(b); b.box(-1.15, 13.4, -0.95, 1.15, 13.65, 0.15); b.push(); b.move(0, 13.65, -0.4); b.pinnacle(0.8, 0.5, 1.5); b.pop(); b.pop();
    });
    // the low wings on either side
    [-1, 1].forEach(s => { b.push(); if (s < 0) b.mirror(); const x0 = W, x1 = s > 0 ? 5.9 + W : 5.6 + W, hz = 2.7, ev = 4.2, rg = 6.2, w = x1 - x0;
      [0, 1].forEach(k => { b.push(); if (k) { b.move(x1, 0, -hz); b.turn(PI); } else b.move(x0, 0, hz); lime(b); b.quad(0, -1.2, 0, w, -1.2, 0, w, 0, 0, 0, 0, 0); b.wall(w, ev, 0.5, [0.27, 0.73].map(f => ({ x: w * f, y: 1.3, w: 1.7, h: 2.2, type: 'four', rise: 0.4, fill: g({ lights: 2, recess: 0.3, lit: 0.2 }) })), { sides: false }); foot(b, 0, w, 0.6); trim(b); b.course(0, w, ev, 0.24, 0.14); b.pop(); });
      b.set('tile'); b.tint(1); b.quad(x0 - 0.6, ev, hz + 0.25, x1 + 0.1, ev, hz + 0.25, x1 + 0.1, rg, 0, x0 - 0.6, rg, 0); b.quad(x1 + 0.1, ev, -hz - 0.25, x0 - 0.6, ev, -hz - 0.25, x0 - 0.6, rg, 0, x1 + 0.1, rg, 0); b.pop(); });
    b.pop();
    [-1, 1].forEach(s => { P.wall(T, F, [s * aw / 2, D], [s * aw / 2, -D]); P.wall(T, F, [s * aw / 2, D], [s * (W + 0.6), D]); P.wall(T, F, [s * aw / 2, -D], [s * (W + 0.6), -D]); P.wall(T, F, [s * W, 2.7], [s * (W + 5.9), 2.7]); P.wall(T, F, [s * W, -2.7], [s * (W + 5.9), -2.7]); P.wall(T, F, [s * (W + 0.6), D], [s * W, 2.7]); P.wall(T, F, [s * (W + 0.6), -D], [s * W, -2.7]); });
    const n = F(0, D), m = F(0, -D); T.passages.push([n[0], n[1], m[0], m[1], aw]);
  };

  /* ---------- Mitchell Tower ---------- */
  L.mitchell = (T, B) => {
    const ox = 107.05, oy = 298.7, dg = 1.0, b = T.cell(ox, oy).b; outline(T, B); stand(b, ox, oy, B.g, dg); const hx = 3.7, hz = 4.45, H = 33.4;
    for (let k = 0; k < 4; k++) {
      const hw = k % 2 ? hz : hx, hd = k % 2 ? hx : hz, x = hw; b.push(); b.turn(k * PI / 2); b.move(-hw, 0, hd); lime(b); b.quad(0, -1.6, 0, hw * 2, -1.6, 0, hw * 2, 0, 0, 0, 0, 0);
      const ops = [k === 0 ? { x, y: 0.02, w: 2.6, h: 4.6, type: 'two', k: 0.78, fill: door({ orders: 4 }) } : { x, y: 1.8, w: 1.6, h: 2.6, type: 'four', rise: 0.4, fill: g({ lights: 2 }) }, { x, y: 7.2, w: 2.3, h: 3.6, type: 'four', rise: 0.5, fill: g({ lights: 3, recess: 0.3, lit: 0.25 }) }, { x, y: 13.6, w: 1.5, h: 2.8, type: 'four', rise: 0.4, fill: g({ lights: 2 }) }, { x, y: 18.4, w: 1.5, h: 2.8, type: 'four', rise: 0.4, fill: g({ lights: 2 }) }];
      [-1, 1].forEach(s => ops.push({ x: x + s * 1.18, y: 23.6, w: 1.75, h: 7.0, type: 'two', k: 0.95, fill: louvre })); b.wall(hw * 2, H, 0.8, ops, { sides: false, holeTint: 0.84 });
      trim(b); [5.6, 12.2, 17.2, 22.6, H - 1.2].forEach(y => b.course(0, hw * 2, y, 0.28, 0.13)); trim(b, 0.96); for (let i = 0; i < 8; i++) b.box((i + 0.5) * hw / 4 - 0.05, H - 1.1, 0, (i + 0.5) * hw / 4 + 0.05, H - 0.1, 0.07, 'z');
      lime(b); b.push(); b.move(0, H, 0); b.battlement(hw * 2, 0.45, { base: 0.8, merlon: 0.95, mw: 0.8, cw: 0.55 }); b.pop(); b.push(); b.move(hw, H, -0.2); trim(b); b.box(-0.36, 0, -0.3, 0.36, 2.0, 0.3, 'y'); b.move(0, 2.0, 0); b.pinnacle(0.66, 1.3, 2.6); b.pop(); b.pop();
    }
    b.set('lead'); b.tint(0.8); b.quad(-hx, H - 0.8, hz, hx, H - 0.8, hz, hx, H - 0.8, -hz, -hx, H - 0.8, -hz);
    [[-1, 1], [1, 1], [1, -1], [-1, -1]].forEach(c => { b.push(); b.move(c[0] * (hx - 0.05), 0, c[1] * (hz - 0.05)); lime(b); b.prism(8, 1.25, 1.25, -1.6, 1.0, PI / 8, 'Y'); b.turret(1.1, 35.4, { bands: [5.6, 12.2, 17.2, 22.6, H - 1.2, 35], top: 'spire', capH: 4.2 }); trim(b); for (let k = 0; k < 8; k += 1) { b.push(); b.turn(k * PI / 4); b.move(0, 35.4, 1.0); b.prism(4, 0.16, 0.02, 0, 1.3, PI / 4, 'y'); b.pop(); } b.pop(); }); b.pop();
    open(T, P.frame(ox, oy, dg), [[0, 6]]);
  };

  /* ---------- the Mansueto Library: a glass dome over an underground store ---------- */
  L.mansueto = (T, B) => {
    const ox = -98.9, oy = 374.3, dg = 174, a = 18.0, c = 36.2, H = 11.7, b = T.cell(ox, oy).b, F = P.frame(ox, oy, dg); stand(b, ox, oy, B.g, dg);
    // a point of the dome from a point of a flat net laid over it, so that every pane comes out about the same size
    const ax = 23.8, az = 40.5, at = (u, v, up) => { const X = u / ax, Z = v / az, q = Math.min(1, Math.hypot(X, Z)), s = q < 1e-6 ? PI / 2 : Math.sin(q * PI / 2) / q, y = Math.cos(q * PI / 2), px = X * s, pz = Z * s, n = [px / a, y / H, pz / c], l = Math.hypot(...n), k = (up || 0) / l; return [px * a + n[0] * k, 0.35 + y * H + n[1] * k, pz * c + n[2] * k]; };
    const S = 1.5, inQ = p => (p[0] / ax) ** 2 + (p[1] / az) ** 2, clip = poly => { const o = []; poly.forEach((p, i) => { const q = poly[(i + 1) % poly.length], ip = inQ(p) <= 1, iq = inQ(q) <= 1; if (ip) o.push(p); if (ip !== iq) { let lo = ip ? p : q, hi = ip ? q : p; for (let k = 0; k < 18; k++) { const m = [(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2]; if (inQ(m) <= 1) lo = m; else hi = m; } o.push(lo); } }); return o; }, R = K.RNG(20);
    const bar = (p, q, w) => { const A = at(p[0], p[1], 0.05), C = at(q[0], q[1], 0.05), m = at((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, 1), m0 = at((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, 0), n = [m[0] - m0[0], m[1] - m0[1], m[2] - m0[2]], d = [C[0] - A[0], C[1] - A[1], C[2] - A[2]], l = Math.hypot(...d); if (l < 0.05) return; const s = [(d[1] * n[2] - d[2] * n[1]) / l * w, (d[2] * n[0] - d[0] * n[2]) / l * w, (d[0] * n[1] - d[1] * n[0]) / l * w]; b.quad(A[0] + s[0], A[1] + s[1], A[2] + s[2], C[0] + s[0], C[1] + s[1], C[2] + s[2], C[0] - s[0], C[1] - s[1], C[2] - s[2], A[0] - s[0], A[1] - s[1], A[2] - s[2]); };
    for (let i = -32; i <= 32; i++) for (let j = -32; j <= 32; j++) {
      const u = (i + j) * S, v = (i - j) * S, sq = [[u, v + S], [u + S, v], [u, v - S], [u - S, v]]; if (Math.abs(u) > ax + S || Math.abs(v) > az + S) continue; const p = clip(sq); if (p.length < 3) continue;
      const t = 0.9 + R() * 0.1; b.set('pane'); b.tint(t, t, t, 0.1 + R() * 0.06); const w = p.map(q => at(q[0], q[1])); for (let k = 1; k + 1 < w.length; k++) b.tri(...w[0], ...w[k], ...w[k + 1]);
      b.set('panel'); b.tint(0.95); for (let k = 0; k < 2; k++) { const e = clip([sq[k], sq[k + 1]]); if (e.length > 1) bar(e[0], e[1], 0.055); }
    }
    // the stone kerb it stands on, and a band of steel along its foot
    const ring = (k, y, n) => { const o = []; for (let i = 0; i < n; i++) { const t = i / n * PI * 2; o.push([Math.sin(t) * (a + k), y, Math.cos(t) * (c + k)]); } return o; }, N = b.detail > 1 ? 72 : 48, strip = (p, q) => p.forEach((e, i) => { const j = (i + 1) % N; b.quad(...e, ...p[j], ...q[j], ...q[i]); });
    b.set('panel'); b.tint(0.8); strip(ring(0.1, 0.2, N), ring(0.02, 0.75, N)); b.set('concrete'); b.tint(0.95); strip(ring(1.5, -0.8, N), ring(1.5, 0.3, N)); strip(ring(1.5, 0.3, N), ring(0, 0.3, N));
    // the glass passage to the big library next door
    { const p = F(0, 0), Q = (x, y) => { const s = Math.sin(dg * PI / 180), k = Math.cos(dg * PI / 180), dx = x - p[0], dy = y - p[1]; return [-k * dx + s * dy, s * dx + k * dy]; }, A = Q(-82.6, 381.2), C = Q(-71.4, 395.4), dx = C[0] - A[0], dz = C[1] - A[1], l = Math.hypot(dx, dz); b.push(); b.move(A[0], 0, A[1]); b.turn(Math.atan2(-dz, dx)); b.set('pane'); b.tint(1, 1, 1, 0.2); b.box(0, 0, -1.9, l, 3.7, 1.9, 'yYxX'); b.set('panel'); b.tint(0.85); b.box(-0.3, 3.7, -2.15, l + 0.3, 4.1, 2.15); b.box(0, -0.6, -1.95, l, 0.25, 1.95, 'y'); for (let i = 0; i <= 8; i++) [-1.93, 1.93].forEach(z => b.box(i * l / 8 - 0.04, 0.2, z - 0.05, i * l / 8 + 0.04, 3.7, z + 0.05)); b.pop(); }
    b.pop(); outline(T, B);
  };

  /* ---------- the Robie House ---------- */
  L.robie = (T, B) => {
    const ox = 309, oy = 127, dg = 179.1, F = P.frame(ox, oy, dg), b = T.cell(ox, oy).b; stand(b, ox, oy, B.g, dg);
    const BR = [0.80, 0.76, 0.64];
    // long thin bricks: the brick picture stretched sideways and squeezed
    const roman = f => { b.set('brick'); const B0 = b.buf, n = B0.n; b.tint(...BR); f(); for (let i = n; i < B0.n; i++) { B0.uv[i * 2] *= 0.62; B0.uv[i * 2 + 1] *= 1.45; } };
    const brick = (x0, y0, z0, x1, y1, z1, skip) => roman(() => b.box(x0, y0, z0, x1, y1, z1, skip)), cap = (x0, z0, x1, z1, y, o) => { trim(b, 0.93); o = o === undefined ? 0.09 : o; b.box(x0 - o, y, z0 - o, x1 + o, y + 0.17, z1 + o); };
    // a wall with its stone coping
    const pier = (x0, z0, x1, z1, y1) => { brick(x0, -1.4, z0, x1, y1, z1, 'yY'); cap(x0, z0, x1, z1, y1); };
    // a row of narrow art-glass casements along x, on the face at z, facing out
    const lights = (x0, x1, y0, y1, z, n, lit) => { const w = (x1 - x0) / n; b.set('pane'); b.tint(1, 1, 1, lit || 0); b.quad(x0, y0, z - 0.1, x1, y0, z - 0.1, x1, y1, z - 0.1, x0, y1, z - 0.1); b.set('wood'); b.tint(0.62, 0.5, 0.4); b.box(x0, y1 - 0.09, z - 0.12, x1, y1 + 0.02, z + 0.04); b.box(x0, y0 - 0.02, z - 0.12, x1, y0 + 0.08, z + 0.05); for (let i = 0; i <= n; i++) b.box(x0 + i * w - 0.06, y0, z - 0.12, x0 + i * w + 0.06, y1, z + 0.04, 'yY');
      if (b.detail > 0) { b.set('iron'); b.tint(0.8); for (let i = 0; i < n; i++) { const c = x0 + (i + 0.5) * w, h = y1 - y0, e = w * 0.3; [[-e, 0.5, 0, 0.9], [0, 0.9, e, 0.5], [e, 0.5, 0, 0.1], [0, 0.1, -e, 0.5]].forEach(q => { const p0 = [c + q[0], y0 + q[1] * h], p1 = [c + q[2], y0 + q[3] * h], dx = p1[0] - p0[0], dy = p1[1] - p0[1], l = Math.hypot(dx, dy), nx = -dy / l * 0.011, ny = dx / l * 0.011; b.quad(p0[0] - nx, p0[1] - ny, z - 0.09, p1[0] - nx, p1[1] - ny, z - 0.09, p1[0] + nx, p1[1] + ny, z - 0.09, p0[0] + nx, p0[1] + ny, z - 0.09); }); b.box(c - 0.01, y0 + 0.08, z - 0.09, c + 0.01, y1 - 0.09, z - 0.08, 'z'); } } };
    // the same on the other faces
    const turned = (cx, cz, ang, f) => { b.push(); b.move(cx, 0, cz); b.turn(ang); f(); b.pop(); };
    // a low hipped roof with a deep plain soffit and a thin edge
    const roof = (x0, x1, z0, z1, y, pitch) => { const wx = x1 - x0, wz = z1 - z0, e = 0.26, h = Math.min(wx, wz) / 2 * pitch, m = Math.min(wx, wz) / 2, cx = [x0 + m, x1 - m], cz = [z0 + m, z1 - m], a = wx > wz ? [cx[0], (z0 + z1) / 2] : [(x0 + x1) / 2, cz[0]], c = wx > wz ? [cx[1], (z0 + z1) / 2] : [(x0 + x1) / 2, cz[1]], Y = y + e, T2 = Y + h;
      b.set('stucco'); b.tint(0.92, 0.85, 0.7); b.quad(x0, y, z0, x1, y, z0, x1, y, z1, x0, y, z1); b.set('wood'); b.tint(0.55, 0.45, 0.37); b.box(x0, y, z0, x1, Y, z1, 'yY'); b.set('tile'); b.tint(0.82, 0.8, 0.82);
      if (wx > wz) { b.quad(x0, Y, z1, x1, Y, z1, c[0], T2, c[1], a[0], T2, a[1]); b.quad(x1, Y, z0, x0, Y, z0, a[0], T2, a[1], c[0], T2, c[1]); b.tri(x0, Y, z0, x0, Y, z1, a[0], T2, a[1]); b.tri(x1, Y, z1, x1, Y, z0, c[0], T2, c[1]); } else { b.quad(x1, Y, z1, x1, Y, z0, a[0], T2, a[1], c[0], T2, c[1]); b.quad(x0, Y, z0, x0, Y, z1, c[0], T2, c[1], a[0], T2, a[1]); b.tri(x0, Y, z1, x1, Y, z1, c[0], T2, c[1]); b.tri(x1, Y, z0, x0, Y, z0, a[0], T2, a[1]); } };
    const E = 5.0, UP = 7.75;
    // the long south range: rooms at ground level behind the balcony, the living and dining rooms above
    brick(-11.4, -1.4, -9.0, 12.6, 2.4, -2.0, 'yY'); lights(-9.6, 10.8, 0.7, 2.1, -1.92, 20, 0.05); b.set('concrete'); b.tint(0.8); b.box(-11.6, 2.4, -9.0, 12.8, 2.72, -0.6);
    pier(-8.6, -0.9, 9.8, -0.55, 3.55); pier(-8.95, -2.0, -8.0, -0.4, 3.75); pier(9.2, -2.0, 10.15, -0.4, 3.75); brick(-8.6, 2.0, -0.9, 9.8, 2.6, -0.55, 'Y'); [-8.3, 9.5].forEach(x => brick(x - 0.5, -1.4, -1.9, x + 0.5, 2.4, -0.5, 'yY'));
    b.set('stucco'); b.tint(0.86, 0.8, 0.68); b.box(-11.3, 2.7, -8.9, 12.5, E, -2.1, 'yYZ'); lights(-7.2, 8.4, 2.75, 4.85, -2.0, 14, 0.22); [-7.9, 9.1].forEach(x => brick(x - 0.7, 2.7, -2.5, x + 0.7, E, -1.7, 'yY')); lights(-11.2, -8.6, 3.3, 4.85, -2.06, 3, 0.15); lights(9.8, 12.4, 3.3, 4.85, -2.06, 3, 0.15); brick(-11.35, 2.7, -2.5, -8.6, 3.2, -1.98, 'y'); brick(9.8, 2.7, -2.5, 12.55, 3.2, -1.98, 'y');
    // the pointed bays at each end, and the porch under the long west eave
    [[-11.35, -1], [12.55, 1]].forEach(e => { const s = e[1], x = e[0], tip = 2.0, z0 = -3.1, z1 = -7.9, zm = (z0 + z1) / 2, l = Math.hypot(tip, (z0 - z1) / 2), an = Math.atan2(tip, (z0 - z1) / 2);
      roman(() => { b.extrude(s > 0 ? [[x, -z0], [x, -z1], [x + tip, -zm]].map(q => [q[0], q[1]]) : [[x, -z0], [x - tip, -zm], [x, -z1]], [], 0, 0.001, { front: false, sides: false }); [[z0, zm, 0], [zm, z1, 1]].forEach(q => { const xa = q[2] ? x + s * tip : x, xb = q[2] ? x : x + s * tip; if (s > 0) b.quad(xa, -1.4, q[0], xb, -1.4, q[1], xb, 3.1, q[1], xa, 3.1, q[0]); else b.quad(xb, -1.4, q[1], xa, -1.4, q[0], xa, 3.1, q[0], xb, 3.1, q[1]); }); });
      [0, 1].forEach(k => { turned(x + s * tip / 2, k ? (zm + z1) / 2 : (z0 + zm) / 2, s * (PI / 2 + (k ? 1 : -1) * (an)), () => lights(-l / 2, l / 2, 3.15, 4.85, 0.1, 3, 0.2)); }); });
    pier(-16.2, -8.6, -15.6, -1.4, 2.0); pier(-15.6, -1.8, -11.4, -1.4, 2.0); pier(-15.6, -8.6, -11.4, -8.2, 2.0); [[-15.5, -2.4], [-15.5, -8.2]].forEach(q => pier(q[0] - 0.55, q[1] - 0.4, q[0] + 0.55, q[1] + 0.6, 3.1));
    roof(-18.2, 17.2, -10.0, -0.2, E, 0.3);
    // the rooms on top, under two roofs that cross
    brick(-1.0, E, -9.4, 7.4, 6.2, -2.0, 'yY'); trim(b, 0.93); b.box(-1.08, 6.2, -9.4, 7.48, 6.36, -1.92); b.set('stucco'); b.tint(0.86, 0.8, 0.68); b.box(-0.95, 6.3, -9.4, 7.35, UP, -2.06, 'yY'); lights(-0.7, 7.1, 6.4, 7.6, -1.95, 9, 0.18); turned(7.45, -5.5, PI / 2, () => lights(-3.0, 3.0, 6.4, 7.6, 0, 7, 0.1)); turned(-1.05, -4.2, -PI / 2, () => lights(-1.9, 1.9, 6.4, 7.6, 0, 4, 0.1));
    brick(-4.6, -1.4, -15.0, 9.9, 6.2, -9.0, 'yY'); trim(b, 0.93); b.box(-4.68, 6.2, -15.08, 9.98, 6.36, -9.0); b.set('stucco'); b.tint(0.86, 0.8, 0.68); b.box(-4.55, 6.3, -14.95, 9.85, UP - 0.2, -9.0, 'yYZ'); turned(2.6, -15.02, PI, () => { lights(-6.4, 6.4, 6.4, 7.45, 0, 14, 0.12); lights(-6.4, -1.5, 3.0, 4.6, 0, 5, 0.15); lights(1.5, 6.4, 3.0, 4.6, 0, 5, 0.1); });
    roof(-6.0, 11.4, -15.9, -7.6, UP - 0.2, 0.27); roof(-2.3, 8.7, -13.0, -0.5, UP, 0.3);
    // the great chimney
    brick(-3.0, 4.4, -9.3, -0.4, 10.4, -3.9, 'yY'); cap(-3.0, -9.3, -0.4, -3.9, 10.4, 0.14); b.set('dark'); b.tint(0.5); b.box(-2.7, 10.57, -9.0, -0.7, 10.6, -4.2, 'y');
    // the garage and servants' wing at the back
    brick(9.9, -1.4, -15.0, 23.6, 4.3, -9.8, 'yY'); b.set('wood'); b.tint(0.6, 0.48, 0.38); [11.6, 15.0, 18.4].forEach(x => { b.box(x, -0.2, -9.8, x + 2.8, 2.2, -9.72, 'z'); for (let i = 1; i < 5; i++) b.box(x + i * 0.56 - 0.02, -0.2, -9.72, x + i * 0.56 + 0.02, 2.2, -9.7, 'z'); }); lights(10.6, 22.8, 3.0, 4.15, -9.72, 12, 0.08); roof(8.9, 24.6, -15.9, -8.9, 4.3, 0.26);
    // the low garden walls towards the street, with their long stone copings and broad shallow urns
    pier(-7.4, 2.2, 8.4, 2.6, 1.0); pier(8.4, 1.9, 11.0, 3.5, 1.5); pier(-9.8, 1.9, -7.4, 3.5, 1.5); pier(11.0, 2.2, 22.6, 2.6, 0.75); pier(22.3, -9.0, 22.7, 2.2, 1.5); pier(-9.8, -1.4, -9.4, 1.9, 1.0);
    [[9.7, 2.7], [-8.6, 2.7]].forEach(q => { b.push(); b.move(q[0], 1.67, q[1]); trim(b, 0.93); b.lathe([[0.34, 0], [0.4, 0.12], [0.7, 0.26], [0.95, 0.42], [0.98, 0.56], [0.86, 0.56], [0.7, 0.44], [0.01, 0.4]], b.detail > 1 ? 22 : 14); b.pop(); });
    b.pop();
    P.block(T, F, [[-16.2, -1.2], [-9.8, -1.2], [-9.8, 3.5], [-7.4, 3.5], [-7.4, 2.6], [8.4, 2.6], [8.4, 3.5], [11, 3.5], [11, 2.6], [22.7, 2.6], [22.7, -9], [23.8, -9], [23.8, -15.2], [-4.8, -15.2], [-4.8, -9.2], [-16.2, -9.2]]);
  };

  /* ---------- the Ratner Athletics Center ---------- */
  L.ratner = (T, B, no) => {
    T.building(Object.assign({}, B, { tw: [] }), no); const b = T.cell(-190, 612).b;
    // two halls under long curving roofs of metal: heights across each hall, from west to east, and the wall under them
    [[-196.4, 625.4, 692.0, [[0, 11.0], [6, 11.1], [12, 11.4], [17, 12.4], [22, 13.8], [27, 14.6], [32, 13.8], [37, 12.6], [41, 11.4], [45.6, 10.0]]], [-235.6, 531.6, 574.6, [[0, 11.0], [8, 11.3], [15, 12.4], [22, 14.2], [29, 15.8], [36, 16.5], [43, 15.7], [50, 13.8], [57, 11.8], [63.4, 9.4]]]].forEach(q => {
      const [x0, y0, y1, pf] = q, len = y1 - y0, W = pf[pf.length - 1][0], over = 1.6, yAt = x => { let i = 1; while (i < pf.length - 1 && pf[i][0] < x) i++; const p = pf[i - 1], c = pf[i], t = (x - p[0]) / (c[0] - p[0]); return p[1] + (c[1] - p[1]) * t; };
      b.push(); b.move(x0, B.g, -y0); b.turn(PI * 1.0 / 180); b.set('panel'); b.tint(0.92); for (let i = 1; i < pf.length; i++) { const p = pf[i - 1], c = pf[i]; b.quad(p[0], p[1] + 0.55, over, c[0], c[1] + 0.55, over, c[0], c[1] + 0.55, -len - over, p[0], p[1] + 0.55, -len - over); b.quad(c[0], c[1], over, p[0], p[1], over, p[0], p[1], -len - over, c[0], c[1], -len - over); b.quad(p[0], p[1], over, c[0], c[1], over, c[0], c[1] + 0.55, over, p[0], p[1] + 0.55, over); b.quad(c[0], c[1], -len - over, p[0], p[1], -len - over, p[0], p[1] + 0.55, -len - over, c[0], c[1] + 0.55, -len - over); }
      b.quad(W, pf[pf.length - 1][1], over, W, pf[pf.length - 1][1], -len - over, W, pf[pf.length - 1][1] + 0.55, -len - over, W, pf[pf.length - 1][1] + 0.55, over); b.quad(0, pf[0][1], -len - over, 0, pf[0][1], over, 0, pf[0][1] + 0.55, over, 0, pf[0][1] + 0.55, -len - over);
      // glass between the flat roof below and the curve, held by slim posts
      [0, -len].forEach((z, e) => { const lo = 9.3, o = pf.map(p => [p[0], p[1]]); b.set('pane'); b.tint(1, 1, 1, 0.12); for (let i = 1; i < o.length; i++) { const p = o[i - 1], c = o[i]; if (e) b.quad(c[0], lo, z, p[0], lo, z, p[0], p[1], z, c[0], c[1], z); else b.quad(p[0], lo, z, c[0], lo, z, c[0], c[1], z, p[0], p[1], z); } b.set('paint'); b.tint(0.9); for (let x = 0.2; x < W; x += 3.2) b.box(x - 0.07, lo, z - 0.08, x + 0.07, yAt(x), z + 0.08, 'yY'); b.box(0, lo + 1.7, z - 0.06, W, lo + 1.8, z + 0.06); });
      [0, W].forEach((x, e) => { const h = yAt(x); b.set('pane'); b.tint(1, 1, 1, 0.12); if (e) b.quad(x, 9.3, 0, x, 9.3, -len, x, h, -len, x, h, 0); else b.quad(x, 9.3, -len, x, 9.3, 0, x, h, 0, x, h, -len); }); b.pop();
    });
  };

  /* ---------- Bond Chapel: five bays of tall windows, a big one at each end ---------- */
  L.bond = (T, B) => {
    const ox = -75.75, oy = 8.35, dg = 271, F = P.frame(ox, oy, dg), b = T.cell(-61, 8).b, W = 5.35, LEN = 28.5, EV = 12.4, RG = 14.6, R = K.RNG(26), n = 5, bw = LEN / n; outline(T, B); stand(b, ox, oy, B.g, dg);
    const angel = k => { trim(b, 0.92); b.box(-0.24, -0.22, -0.2, 0.24, 0, 0.2, 'y'); P.figure(b, k, false); };
    for (let e = 0; e < 2; e++) {   // the two ends: the west one looks out from behind the altar, the east one has the door
      b.push(); if (e) { b.move(0, 0, -LEN); b.turn(PI); } b.move(-W, 0, 0); lime(b); b.quad(0, -1.6, 0, W * 2, -1.6, 0, W * 2, 0, 0, 0, 0, 0);
      const ops = [{ x: W, y: e ? 6.0 : 3.7, w: 5.6, h: e ? 6.6 : 8.9, type: 'two', k: 0.92, fill: g({ lights: 5, transom: e ? 0 : 0.42, recess: 0.6, frame: 0.16, lit: 0.12 }) }]; if (e) ops.push({ x: W, y: 0.02, w: 2.5, h: 4.0, type: 'two', k: 0.8, fill: door({ orders: 4 }) });
      b.wall(W * 2, EV, 0.9, ops, { outline: [[0, 0], [W * 2, 0], [W * 2, EV + 0.5], [W, RG + 1.2], [0, EV + 0.5]], sides: false, holeTint: 0.82 }); foot(b, 0, W - (e ? 2.2 : 0), 1.1); foot(b, W + (e ? 2.2 : 0), W * 2, 1.1); trim(b); b.course(0, W * 2, e ? 5.2 : 3.0, 0.28, 0.14);
      const a = Math.atan2(RG + 0.7 - EV, W), l = Math.hypot(W, RG + 0.7 - EV); [-1, 1].forEach(k => { b.push(); b.move(W + k * W, EV + 0.5, 0); if (k > 0) b.mirror(); b.roll(a); trim(b); b.box(-0.1, 0, -0.95, l + 0.05, 0.3, 0.2); b.pop(); b.push(); b.move(W + k * (W - 0.75), 0, 0); lime(b); b.box(-0.55, -1.6, 0, 0.55, 0, 1.2, 'zy'); const t = b.buttress(1.1, [[5.6, 1.2], [4.2, 0.8]]); b.box(-0.42, t - 0.5, 0, 0.42, EV + 1.0, 0.4, 'zy'); trim(b); b.move(0, EV + 1.0, 0.05); b.pinnacle(0.8, 1.0, 2.2); b.pop(); });
      trim(b); b.box(W - 0.3, RG + 1.2, -0.7, W + 0.3, RG + 1.6, 0.1, 'y'); b.push(); b.move(W, RG + 1.6, -0.3); if (e) b.pinnacle(0.4, 0.4, 1.2); else P.figure(b, 0.75, true); b.pop(); b.pop();
    }
    [1, -1].forEach(k => side(b, k, W, 0, LEN, () => {
      const ops = []; for (let i = 0; i < n; i++) ops.push({ x: (i + 0.5) * bw, y: 3.7, w: 3.1, h: 7.4, type: 'two', k: 0.9, fill: g({ lights: 3, transom: 0.4, recess: 0.5, lit: 0.08 + R() * 0.1 }) });
      lime(b); b.quad(0, -1.6, 0, LEN, -1.6, 0, LEN, 0, 0, 0, 0, 0); b.wall(LEN, EV, 0.8, ops, { sides: false, holeTint: 0.83 }); foot(b, 0, LEN, 1.1); trim(b); b.course(0, LEN, 3.0, 0.28, 0.14); b.course(0, LEN, EV - 0.5, 0.34, 0.18);
      if (b.detail > 0) for (let i = 0; i < n * 6; i++) { trim(b, 0.9); b.box((i + 0.5) * LEN / (n * 6) - 0.16, EV - 0.9, 0, (i + 0.5) * LEN / (n * 6) + 0.16, EV - 0.62, 0.17, 'z'); }   // a row of small carvings under the parapet
      for (let i = 1; i < n; i++) { b.push(); b.move(i * bw, 0, 0); lime(b); b.box(-0.45, -1.6, 0, 0.45, 0, 1.25, 'zy'); b.buttress(0.9, [[5.2, 1.25], [4.6, 0.8]]); b.move(0, 10.6, 0.5); if (b.detail > 0) angel(0.62); b.pop(); }
      lime(b); b.push(); b.move(0, EV, 0); b.battlement(LEN, 0.5, { base: 0.55, merlon: 0.6, mw: 1.0, cw: 0.7 }); b.pop();
    }));
    b.set('slate'); b.tint(0.85); b.quad(W - 0.4, EV + 0.1, -0.7, W - 0.4, EV + 0.1, -LEN + 0.7, 0, RG, -LEN + 0.7, 0, RG, -0.7); b.quad(-W + 0.4, EV + 0.1, -LEN + 0.7, -W + 0.4, EV + 0.1, -0.7, 0, RG, -0.7, 0, RG, -LEN + 0.7); b.pop(); open(T, F, [[0, -LEN - 1.5]]);
  };

  /* ---------- the Law School's library: a glass tower folded like a fan ---------- */
  L.law = (T, B) => {
    const b = T.cell(54, -392).b, r = B.p[0], y0 = B.g, F0 = 3.35, dark = b => { b.set('panel'); b.tint(0.36, 0.39, 0.43); }, stone = b => { b.set('concrete'); b.tint(1.0, 0.99, 0.95); }, glaze = b => { b.set('pane'); b.tint(0.92, 0.97, 1, 0.1); }, list = [[-1.2, 0.35, stone]];
    for (let i = 0; i < 6; i++) { const a = 0.35 + i * F0; list.push([a, a + (i ? 0.62 : 0.2), dark], [a + (i ? 0.62 : 0.2), a + F0, glaze]); } list.push([20.45, 20.75, dark]); P.bands(b, r, y0, list); outline(T, B);
    dark(b); r.forEach(p => { b.push(); b.move(p[0], y0, -p[1]); b.prism(6, 0.085, 0.085, 0.3, 20.7, 0, ''); b.pop(); });   // a rib at every fold
    const slab = (a, c, d, e, h0, h1) => { const q = [[a, d], [c, d], [c, e], [a, e]].map(p => [p[0] + (p[1] + 392) * 0.018, p[1] + (p[0] - 54) * 0.018]); P.bands(b, q, y0, [[h0, h1, stone]]); stone(b); P.lid(b, q, y0 + h1); P.ledge(b, q, y0 + h0, 0, -3, true); };
    slab(33.0, 77.0, -414.6, -370.2, 20.7, 21.3); slab(36.5, 73.5, -410.5, -376.5, 21.3, 23.6); slab(46, 64, -409.5, -399, 23.6, 25.6);
    // Pevsner's bronze by the pool: sheets that twist from edge to edge, ruled with straight lines
    { const x = 54, y = -333.5, c = T.cell(x, y).b, F = P.frame(x, y, 0); stand(c, x, y, T.ground(x, y), 0); c.set('granite'); c.tint(0.5); c.box(-1.3, -0.5, -0.8, 1.3, 0.5, 0.8, 'y'); c.set('gold'); const N = c.detail > 1 ? 30 : 16, M = 5;
      for (let s = 0; s < 2; s++) { const at = (u, v) => { const w = u * PI, up = 0.5 + 3.1 * u, a = s * PI + 0.5 + u * 1.9, r = 1.25 * Math.sin(w * 0.94 + 0.18), q = -a * 0.55 + 0.4, k = 0.42 * Math.sin(w); return [Math.sin(a) * r * v + Math.sin(q) * k * (1 - v), up + (v - 0.5) * 0.9 * Math.sin(w), Math.cos(a) * r * v * 0.8 + Math.cos(q) * k * (1 - v)]; };
        for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const p = at(i / N, j / M), q = at((i + 1) / N, j / M), m = at((i + 1) / N, (j + 1) / M), k = at(i / N, (j + 1) / M), t = i % 2 ? 0.4 : 0.43; c.tint(t, t * 0.78, t * 0.52); c.quad(...p, ...q, ...m, ...k); c.quad(...k, ...m, ...q, ...p); } }
      c.pop(); P.block(T, F, [[-1.3, -0.8], [1.3, -0.8], [1.3, 0.8], [-1.3, 0.8]]); }
  };

  /* ---------- the Booth School's Harper Center: long level bands of stone and glass round a glass garden ---------- */
  L.booth = (T, B) => {
    const b = T.cell(342, 36).b, y0 = B.g, st = b => lime(b, 1.16), gl = b => { b.set('pane'); b.tint(0.9, 0.94, 1, 0.12); }, cap = b => trim(b, 0.98), turn = (x, y) => [x + (y - 36) * 0.018, y - (x - 342) * -0.018 * 0.98]; outline(T, B);
    // each block: its box on the map, the height of its roof, and how far that roof reaches out
    const block = (x0, x1, a, c, h, over) => {
      const r = [turn(x0, a), turn(x1, a), turn(x1, c), turn(x0, c)], fl = Math.max(1, Math.round(h / 4.3)), s = h / fl, list = [[-1.4, 0.45, st]]; for (let i = 0; i < fl; i++) { const f = i * s; list.push([f + (i ? 0 : 0.45), f + (i ? 0.95 : 0.6), st], [f + (i ? 0.95 : 0.6), f + s * 0.74, gl, -0.32, 1.45], [f + s * 0.74, f + s - (i === fl - 1 ? 0.42 : 0), st]); }
      list.push([h - 0.42, h, cap, over]); P.bands(b, r, y0, list); b.set('concrete'); b.tint(0.86); P.lid(b, K.offsetPts(r, over), y0 + h); };
    block(306.3, 323.6, 22.6, 90.6, 13, 0.7); block(293.4, 306.3, 73.6, 85.8, 9, 0.9); block(300.2, 306.3, 25, 73.6, 5, 0.6); block(307.4, 323.8, 14.2, 22.6, 9, 0.9); block(323.6, 357.4, 30.4, 41.4, 13, 0.5);
    block(323.6, 387.4, 73, 91.6, 18, 0.7); block(314, 383.4, 91.6, 98.2, 10, 1.1); block(318, 366, 98.2, 101.4, 5.4, 0.7); block(343, 356, 75.4, 82, 22.4, 0.2);
    block(357.4, 376.6, -9.6, 73, 21.6, 0.7); block(358.4, 366, 40, 55.4, 26, 0.3); block(376.6, 389.6, -2.6, 91.6, 10, 1.1); block(376.6, 383.2, 28, 73, 13.2, 0.5); block(357.6, 377.6, -17.4, -9.6, 9.4, 0.9); block(377.6, 390.4, -16.6, -2.6, 6.2, 0.7); block(359.4, 377.8, -30.4, -17.4, 5.2, 0.6);
    // the glass garden: walls of glass, and a roof of four square funnels on curving steel ribs
    { const x0 = 325.6, x1 = 356.9, a = 41.5, c = 72.7, H = 25.2, r = [turn(x0, a), turn(x1, a), turn(x1, c), turn(x0, c)], steel = b => { b.set('panel'); b.tint(0.95); }; P.bands(b, r, y0, [[0.3, H - 0.5, gl, 0, 2.6], [H - 0.5, H + 0.15, steel, 0.12]]);
      const w = (x1 - x0) / 4, N = b.detail > 1 ? 9 : 6, drop = t => 7.8 * Math.pow(t, 1.9); b.push(); b.move(turn((x0 + x1) / 2, (a + c) / 2)[0], y0 + H, -turn((x0 + x1) / 2, (a + c) / 2)[1]); b.turn(-0.018);
      [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(q => { b.push(); b.move(q[0] * w, 0, q[1] * w); for (let k = 0; k < 4; k++) { b.push(); b.turn(k * PI / 2);
        for (let i = 0; i < N; i++) { const t0 = i / N, t1 = (i + 1) / N * 0.97, s0 = w * (1 - t0), s1 = w * (1 - t1), h0 = -drop(t0), h1 = -drop(t1); gl(b); b.quad(-s0, h0, s0, -s1, h1, s1, s1, h1, s1, s0, h0, s0); b.quad(-s0, h0, -s0, s0, h0, -s0, s1, h1, -s1, -s1, h1, -s1); steel(b); [[-1, -1], [-0.33, -0.33], [0.33, 0.33]].forEach(e => { const p = e[0] * s0, m = e[1] * s1; b.quad(p - 0.07, h0 + 0.05, s0, m - 0.07, h1 + 0.05, s1, m + 0.07, h1 + 0.05, s1, p + 0.07, h0 + 0.05, s0); }); b.quad(-s1, h1 + 0.05, s1 + 0.05, s1, h1 + 0.05, s1 + 0.05, s1, h1 + 0.05, s1 - 0.05, -s1, h1 + 0.05, s1 - 0.05); } b.pop(); }
        b.pop(); }); b.pop(); }
  };

  /* ---------- International House's tower ---------- */
  L.ihouse = (T, B) => {
    const ox = 729.5, oy = -23, b = T.cell(ox, oy).b, R = K.RNG(32), from = [29, 32, 0, 29]; outline(T, B); stand(b, ox, oy, B.g, 179.1);
    keep(b, { hx: 6.9, hz: 7.4, h: 42.6, tr: 1.35, th: 45.4, bands: [26.6, 38.2], win: k => { const o = []; for (let i = 0; i < 11; i++) { const y = 1.3 + i * 3.7; if (y < from[k] || y > 37) continue; [-1, 0, 1].forEach(e => o.push({ x: e * 3.4, y, w: 1.7, h: 2.1, type: 'flat', fill: flat({ lights: 2, rows: 1, lit: R() < 0.3 ? 0.35 : 0 }) })); } [-1, 0, 1].forEach(e => o.push({ x: e * 3.4, y: 38.9, w: 1.7, h: 2.6, type: 'two', k: 0.8, fill: g({ lights: 2, recess: 0.3 }) })); return o; },
      front: (k, hw) => { [-1.7, 1.7].forEach(x => { b.push(); b.move(hw + x, from[k] ? from[k] - 1 : 0, 0); lime(b); b.box(-0.3, 0, 0, 0.3, 43.9 - (from[k] ? from[k] - 1 : 0), 0.35, 'zy'); trim(b); b.move(0, 43.9 - (from[k] ? from[k] - 1 : 0), 0); b.pinnacle(0.55, 0.6, 1.5); b.pop(); }); } }); b.pop();
  };

  /* ---------- the Logan Center's tower: thin slabs of buff stone with windows wherever a room wanted one ---------- */
  L.logan = (T, B) => {
    const ox = -324.7, oy = -332.8, b = T.cell(ox, oy).b, R = K.RNG(74), HX = 9.8, HZ = 15.2, H = 46.6; outline(T, B); stand(b, ox, oy, B.g, 181); const buff = v => { b.set('lime'); b.tint(0.92 * v, 0.84 * v, 0.7 * v); };
    for (let k = 0; k < 4; k++) {
      const hw = k % 2 ? HZ : HX, hd = k % 2 ? HX : HZ, ops = [], n = k % 2 ? 7 : 4, w = hw * 2 / n; b.push(); b.turn(k * PI / 2); b.move(-hw, 0, hd);
      for (let f = k === 3 ? 3 : 0; f < 10; f++) for (let i = 0; i < n; i++) { const p = R(); if (p < 0.46) continue; const big = p > 0.86 && i < n - 1; ops.push({ x: (i + (big ? 1 : 0.5)) * w, y: 0.7 + f * 4.15, w: big ? w * 1.7 : w * 0.62, h: big ? 3.1 : 2.3 + R() * 0.7, type: 'flat', fill: flat({ lights: big ? 4 : 2, rows: 1, hood: false, recess: 0.35, lit: R() < 0.3 ? 0.4 : 0 }) }); if (big) i++; }
      ops.push({ x: k % 2 ? hw * 0.7 : hw, y: 42.4, w: k % 2 ? hw * 1.05 : hw * 1.7, h: 3.2, type: 'flat', fill: flat({ lights: 8, rows: 1, hood: false, recess: 0.4, lit: 0.35 }) });   // the place to perform at the top
      buff(1); b.quad(0, -1.6, 0, hw * 2, -1.6, 0, hw * 2, 0, 0, 0, 0, 0); b.wall(hw * 2, H, 0.7, ops, { sides: false, holeTint: 0.8 }); buff(0.86); for (let y = 4.15; y < H; y += 4.15) b.box(0, y - 0.05, 0, hw * 2, y + 0.05, 0.03, 'z');
      if (b.detail > 0) [[k % 2 ? 0.3 : 0.62, 5], [k % 2 ? 0.74 : 0.28, 8]].forEach((q, i) => { if (k === 3 && i === 0) return; const x = q[0] * hw * 2, y = q[1] * 4.15 + 0.3; b.set('pane'); b.tint(1, 1, 1, 0.2); b.box(x - 1.9, y, 0, x + 1.9, y + 3.3, 1.3, 'z'); b.set('panel'); b.tint(0.5); b.box(x - 2.0, y - 0.14, 0, x + 2.0, y, 1.4, 'z'); b.box(x - 2.0, y + 3.3, 0, x + 2.0, y + 3.44, 1.4, 'z'); [-1.94, 0, 1.94].forEach(e => b.box(x + e - 0.05, y, 1.25, x + e + 0.05, y + 3.3, 1.36)); }); b.pop();
    }
    b.set('concrete'); b.tint(0.85); b.quad(-HX, H - 0.4, HZ, HX, H - 0.4, HZ, HX, H - 0.4, -HZ, -HX, H - 0.4, -HZ); buff(0.95); b.box(-8.4, H - 0.5, -13.4, 1.5, H + 4.4, 12.0, 'y'); b.pop();
  };

  /* ---------- the rest: poles and cables, sculpture, lamps ---------- */
  L.extra = [T => {
    const at = (x, y) => T.cell(x, y).b;

    // Ratner Athletics Center hangs its roofs from masts: white poles with a fan of cables to either side
    [[-194.1, 681.6, 31, 13.6, 10.5], [-193.5, 658.7, 31, 13.6, 10.5], [-192.9, 635.8, 31, 13.6, 10.5], [-225.2, 563.8, 38, 16, 11.5], [-224.6, 540.8, 38, 16, 11.5]].forEach(q => {
      const [x, y, h, r1, r0] = q, b = at(x, y), g0 = T.ground(x, y); stand(b, x, y, g0, 181); b.set('stucco'); b.tint(1.0, 1.0, 0.98); b.lathe([[0.42, r0 - 3], [0.46, r0 + 6], [0.4, h * 0.7], [0.16, h]], 12); b.prism(8, 0.5, 0.5, r0, r0 + 0.5, PI / 8, 'Y');
      const cable = (x0, y0, x1, y1) => { const l = Math.hypot(x1 - x0, y1 - y0); b.push(); b.move(x0, y0, 0); b.roll(Math.atan2(y1 - y0, x1 - x0)); b.set('stucco'); b.tint(0.95); b.box(0, -0.035, -0.035, l, 0.035, 0.035, 'xX'); b.pop(); };
      cable(0, h - 0.6, (h - r1) * 1.15, r1); cable(0, h - 2.4, (h - r1) * 0.74, r1 - 0.8); cable(0, h - 4.2, (h - r1) * 0.38, r1 - 1.8); cable(0, h - 0.6, -(h - r0) * 0.5, r0 - 0.6); cable(0, h - 2.4, -(h - r0) * 0.3, r0 - 0.4); b.pop();
    });

    // Carl Linnaeus on the Midway: a tall granite pedestal on steps, with a block at each corner
    { const x = 8, y = -119.4, b = at(x, y), g0 = T.ground(x, y); stand(b, x, y, g0, 0); const gr = v => { b.set('granite'); b.tint(0.82 * v, 0.79 * v, 0.76 * v); }; gr(0.96); for (let i = 0; i < 4; i++) b.box(-3.9 + i * 0.42, i ? i * 0.17 : -0.6, -3.9 + i * 0.42, 3.9 - i * 0.42, (i + 1) * 0.17, 3.9 - i * 0.42, 'y');
      gr(1); b.box(-1.35, 0.68, -1.35, 1.35, 1.5, 1.35, 'y'); b.taper(-1.35, 1.5, -1.35, 1.35, 1.75, 1.35, 0.2, 0.2, 'y'); b.box(-1.1, 1.75, -1.1, 1.1, 5.1, 1.1, 'yY'); b.box(-1.18, 4.75, -1.18, 1.18, 4.95, 1.18); b.taper(-1.1, 5.1, -1.1, 1.1, 5.1, 1.1, 0, 0); b.box(-1.32, 5.1, -1.32, 1.32, 5.4, 1.32); b.box(-0.95, 5.4, -0.95, 0.95, 5.85, 0.95, 'y');
      [[-1, 1], [1, 1], [1, -1], [-1, -1]].forEach(c => { b.push(); b.move(c[0] * 1.75, 0.68, c[1] * 1.75); b.box(-0.55, 0, -0.55, 0.55, 1.9, 0.55, 'y'); b.box(-0.65, 1.9, -0.65, 0.65, 2.1, 0.65); b.box(-0.45, 2.1, -0.45, 0.45, 2.3, 0.45, 'y'); b.pop(); });
      b.set('bronze'); b.tint(0.72, 0.8, 0.7); b.move(0, 5.85, 0); P.figure(b, 2.05); b.pop(); P.block(T, P.frame(x, y, 0), [[-2.7, -2.7], [2.7, -2.7], [2.7, 2.7], [-2.7, 2.7]]); }

    // on Ellis Avenue, where the first reactor stood: a dark bronze dome on heavy legs, about four metres high
    { const x = -112, y = 432.3, b = at(x, y), g0 = T.ground(x, y); stand(b, x, y, g0, 260); b.set('granite'); b.tint(0.5); b.prism(24, 2.5, 2.5, -0.5, 0.22, 0, 'Y'); b.set('gold'); b.tint(0.2, 0.165, 0.18); b.move(0, 0.22, 0);
      b.lathe([[0.02, 3.72], [0.55, 3.66], [1.02, 3.42], [1.34, 3.0], [1.46, 2.5], [1.4, 2.12], [1.16, 1.92], [0.7, 1.86], [0.02, 1.84]].reverse(), b.detail > 1 ? 32 : 20); b.lathe([[1.35, 0], [1.42, 0.2], [1.3, 0.42], [0.9, 0.5], [0.02, 0.5]], b.detail > 1 ? 28 : 18);
      [0.5, 1.75, 3.0, 4.1, 5.35].forEach((a, i) => { const s = Math.sin(a), c = Math.cos(a); b.loft([{ p: [s * 1.02, 0.35, c * 1.02], r: [0.36, 0.3] }, { p: [s * 0.86, 0.95, c * 0.86], r: [0.24, 0.2] }, { p: [s * 0.88, 1.5, c * 0.88], r: [0.26, 0.24] }, { p: [s * 0.98, 2.05, c * 0.98], r: [0.44, 0.34] }], 10, {}); }); b.pop(); P.block(T, P.frame(x, y, 260), [[-1.9, -1.9], [1.9, -1.9], [1.9, 1.9], [-1.9, 1.9]]); }

    // the ice rink on the Midway, out of season: a bare slab inside white boards, with a gate towards its warming house
    { const x0 = 34.6, x1 = 95.8, y0 = -213.2, y1 = -183.2, r = 8.5, b = at(65, -198), o = [], g0 = Math.max(...[[40, -190], [65, -198], [90, -206], [65, -186]].map(p => T.ground(p[0], p[1]))) + 0.04;
      [[x1 - r, y1 - r, 0], [x0 + r, y1 - r, 1], [x0 + r, y0 + r, 2], [x1 - r, y0 + r, 3]].forEach(q => { for (let i = 0; i <= 6; i++) { const a = (q[2] + i / 6) * PI / 2; o.push([q[0] + Math.cos(a) * r, q[1] + Math.sin(a) * r]); } if (q[2] === 0) o.push([71, y1], [67.5, y1]); });
      b.set('concrete'); b.tint(0.96, 0.99, 1.0); P.lid(b, o, g0); b.set('stucco'); b.tint(0.95); P.skin(b, o, g0 - 0.5, g0, 0.1);
      o.forEach((p, i) => { const q = o[(i + 1) % o.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (p[0] === 71) return; b.push(); b.move(p[0], g0, -p[1]); b.turn(Math.atan2(q[1] - p[1], q[0] - p[0])); b.set('stucco'); b.tint(1); b.box(-0.02, 0, -0.09, l + 0.02, 1.12, 0.09, 'yY'); b.set('paint'); b.tint(0.72, 0.62, 0.2); b.box(0, 0.02, -0.11, l, 0.2, 0.0, 'yYxXz'); b.set('paint'); b.tint(0.42, 0.1, 0.12); b.box(-0.03, 1.12, -0.12, l + 0.03, 1.19, 0.12);
        if (Math.abs(p[0] - q[0]) < 0.1 || l < 3) { b.set('panel'); b.tint(0.6); for (let k = 0; k < Math.max(1, Math.round(l / 2.2)); k++) b.box(k * 2.2 - 0.03, 1.19, -0.03, k * 2.2 + 0.03, 2.5, 0.03, 'y'); b.box(0, 2.46, -0.03, l, 2.52, 0.03); } b.pop(); T.solidWalls.push([p[0], p[1], q[0], q[1]]); });
      [[41.5, 1], [55, 1], [74, 1], [87, 1], [41.5, 0], [55, 0], [73.5, 0], [87, 0]].forEach(q => { const y = q[1] ? y1 + 1.2 : y0 - 1.2, h = 11; b.push(); b.move(q[0], T.ground(q[0], y), -y); if (q[1]) b.turn(0); else b.turn(PI); b.set('iron'); b.tint(1); b.prism(8, 0.13, 0.08, 0, h, 0, ''); b.box(-0.9, h - 0.12, -0.05, 0.9, h, 0.05); b.set('panel'); b.tint(0.5); [-0.8, 0.8].forEach(k => b.box(k - 0.3, h, -0.1, k + 0.3, h + 0.45, 0.35)); b.pop(); T.solidWalls.push([q[0] - 0.12, y, q[0] + 0.12, y]); }); }

    // the fountain in Hutchinson Court
    { const x = 74.4, y = 248.9, b = at(x, y), g0 = T.ground(x, y); stand(b, x, y, g0, 180); trim(b, 0.92); b.lathe([[0.5, 0], [0.5, 0.5], [0.34, 0.62], [0.3, 1.05], [0.42, 1.12], [1.05, 1.38], [1.12, 1.5], [1.0, 1.5], [0.86, 1.4], [0.02, 1.36]], 24); b.lathe([[0.16, 1.36], [0.14, 1.9], [0.22, 1.96], [0.5, 2.1], [0.52, 2.18], [0.44, 2.18], [0.02, 2.1]], 16); b.pop(); }

    // Botany Pond: boulders along its edge and the little stone bridge
    { const pond = T.place.areas.filter(a => a[0] === 'water' && a[1][0].length === 31)[0], b = at(23, 256), R = K.RNG(1922), A = [9.0, 251.6], C = [16.1, 257.3], near = (x, y) => { const dx = C[0] - A[0], dy = C[1] - A[1], l = Math.hypot(dx, dy), t = ((x - A[0]) * dx + (y - A[1]) * dy) / l, o = Math.abs((x - A[0]) * dy - (y - A[1]) * dx) / l; return t > -0.6 && t < l + 0.6 && o < 1.9; };
      if (pond) { const r = pond[1][0]; r.forEach((p, i) => { const q = r[(i + 1) % r.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(1, Math.round(l / 0.85)); for (let k = 0; k < n; k++) { const f = (k + 0.5) / n, x = p[0] + (q[0] - p[0]) * f + (R() - 0.5) * 0.3, y = p[1] + (q[1] - p[1]) * f + (R() - 0.5) * 0.3; if (near(x, y)) continue; if (R() < 0.16) continue; const s = 0.34 + R() * R() * 0.6, v = 0.3 + R() * 0.16, tl = 0.55 + R() * 0.7, lx = 0.8 + R() * 0.7; b.push(); b.move(x, T.ground(x, y) - 0.05, -y); b.turn(R() * 6.3); b.roll((R() - 0.5) * 0.3); b.set('stucco'); b.tint(v, v * 0.97, v * 0.9); b.loft([{ p: [0, -0.3, 0], r: [s * lx, s * 0.8] }, { p: [0.02, 0.1 * tl, 0], r: [s * 1.14 * lx, s * 0.92] }, { p: [0.05 * R(), (0.34 + R() * 0.14) * tl, 0.03], r: [s * (0.86 + R() * 0.2) * lx, s * 0.74] }, { p: [0.06, (0.46 + R() * 0.16) * tl, 0], r: [s * 0.5 * lx, s * 0.38] }], 5 + (R() * 3 | 0), { capEnd: true, flat: true }); b.pop(); } for (let k = 0, m = Math.max(1, Math.ceil(l / 0.6)); k < m; k++) { const u = [k / m, (k + 1) / m].map(f => [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f]); if (!near(...u[0]) && !near(...u[1])) T.solidWalls.push([...u[0], ...u[1]]); } }); }   // nobody walks into the water, except over the bridge
      // the bridge: a low arch with solid parapets
      const l = Math.hypot(C[0] - A[0], C[1] - A[1]), mx = (A[0] + C[0]) / 2, my = (A[1] + C[1]) / 2, dg = Math.atan2(C[0] - A[0], C[1] - A[1]) * 180 / PI, g0 = T.ground(mx, my), H = l / 2, up = x => 0.95 - 0.8 * (x / H) ** 2, F = P.frame(mx, my, dg); stand(b, mx, my, g0, dg); const N = 12;
      for (let i = 0; i < N; i++) { const z0 = -H + i * l / N, z1 = z0 + l / N, y0 = up(z0), y1 = up(z1); b.set('concrete'); b.tint(0.78, 0.76, 0.74); b.quad(-1.15, y0, z1 - l / N, -1.15, y1, z1, 1.15, y1, z1, 1.15, y0, z0); [-1, 1].forEach(s => { b.push(); if (s < 0) b.mirror(); lime(b, 1.1); const a0 = Math.max(-0.4, 0.55 - 0.9 * (z0 / (H * 0.72)) ** 2), a1 = Math.max(-0.4, 0.55 - 0.9 * (z1 / (H * 0.72)) ** 2); b.quad(1.5, a1, z1, 1.5, a0, z0, 1.5, y0 + 0.72, z0, 1.5, y1 + 0.72, z1); b.quad(1.15, y0, z0, 1.15, y1, z1, 1.15, y1 + 0.72, z1, 1.15, y0 + 0.72, z0); trim(b, 0.95); b.quad(1.08, y0 + 0.86, z0, 1.08, y1 + 0.86, z1, 1.57, y1 + 0.86, z1, 1.57, y0 + 0.86, z0); b.quad(1.57, y1 + 0.7, z1, 1.57, y0 + 0.7, z0, 1.57, y0 + 0.86, z0, 1.57, y1 + 0.86, z1); b.quad(1.08, y0 + 0.7, z0, 1.08, y1 + 0.7, z1, 1.08, y1 + 0.86, z1, 1.08, y0 + 0.86, z0); b.pop(); }); }
      [-1, 1].forEach(e => [-1, 1].forEach(s => { b.push(); b.move(s * 1.33, 0, e * H); lime(b, 1.1); b.box(-0.3, -0.5, -0.3, 0.3, 1.1, 0.3, 'y'); trim(b, 0.95); b.box(-0.36, 1.1, -0.36, 0.36, 1.25, 0.36); b.pop(); })); b.pop();
      for (let i = 0; i < 6; i++) { const z0 = -H + i * l / 6, z1 = z0 + l / 6; P.deck(T, mx, my, dg, -1.15, 1.15, z0, z1, g0 + up(z0), g0 + up(z1)); } [-1, 1].forEach(s => P.wall(T, F, [s * 1.33, -H], [s * 1.33, H])); }

    P.rims(T, { skip: (x, y) => Math.hypot(x - 23, y - 257) < 8 || y < -300, max: 1400 }); P.rims(T, { skip: (x, y) => y > -300, max: 1400, h: 0.15 });   // the Law School's pool lies level with its plaza
    P.furnish(T, { box: [-240, 380, -430, 330], gap: 27, bench: 3, skip: (x, y) => x > 28 && x < 101 && y > -217 && y < -180 || Math.hypot(x - 126, y - 326) < 9 });
  }];
})(typeof self !== 'undefined' ? self : this);
