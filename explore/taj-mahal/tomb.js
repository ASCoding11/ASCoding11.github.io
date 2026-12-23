/*
 * Explore, the Taj Mahal: the tomb from outside (see explore/ in README.md): the marble platform and its stairs, the four fronts, the
 * dome with its kiosks, and the minarets. Runs in the Web Worker after marble.js. Its rooms are in inside.js.
 *
 * The sizes are the measured ones: the platform 95.5 m square and 5.95 m high, the tomb 56.9 m square with its corners cut off,
 * 27 m to the top of the great fronts and 68 m to the tip of the spike, minarets of 43 m. All four fronts are the same.
 */
(function (G) {
  'use strict';
  const EX = G.EX, L = EX.landmarks, P = EX.parts, K = G.ASKit, X = L.extra, J = L.TAJ, PI = Math.PI, TAU = PI * 2, { white, black, arch, rect, frame } = J;
  const TP = J.TERRACE, H0 = J.PLINTH, S = 47.75;      // half the platform
  const TB = J.TOMB = { half: 28.45, cut: 7.0, back: 23.1, bay: 27.85, roof: 20.6, drum: 12.35, spring: 35.05 };      // half the tomb, how much its corners lose, how far from the middle the back wall of each great arch stands
  const net = b => b.set('vault').tint(0.647, 0.636, 0.614), pave = b => b.set('plinthpave').tint(0.676, 0.669, 0.65);

  // a doorway or a screen of pierced marble, in the wall at z = 0, its sill on y = 0
  const screen = (b, x, y, w, h, o) => { o = o || {}; const a = arch(w, h, x, y); b.set('jali').tint(0.691, 0.68, 0.661); b.extrude(K.openingPts(a, 8), [], -0.34, -0.26, { sides: false }); white(b, 0.97); J.archRim(b, a, 0.13, 0.07, 9); if (o.bars !== false) { const n = o.n || 3; for (let i = 1; i < n; i++) b.box(x - w / 2 + w * i / n - 0.05, y, -0.30, x - w / 2 + w * i / n + 0.05, y + K.Arch(a).yAt(-w / 2 + w * i / n), -0.16, 'yY'); [0.36, 0.66].forEach(f => b.box(x - w / 2, y + h * f - 0.05, -0.30, x + w / 2, y + h * f + 0.05, -0.16, 'xX')); } };
  TB.screen = screen;
  // the foot of every wall: flowers carved in the marble inside a border of coloured stone
  const dado = (T, b, x0, x1, y0, h, z, n) => { const s = (x1 - x0) / n; white(b, 0.99); for (let i = 0; i < n; i++) { const a = x0 + s * i + 0.10, c = x0 + s * (i + 1) - 0.10; frame(b, a, y0 + 0.08, c, y0 + h - 0.08, 0.05, z + 0.03); if (T.detail > 0) J.art(T, b, 'plant', (a + c) / 2, y0 + h / 2, z + 0.012, Math.min(c - a - 0.24, h * 0.8), h - 0.42, 90); } };
  TB.dado = dado;

  // a niche two floors high beside the great arch or on a cut corner: w: its frame, in the plane z = 0; deep: a half-round plan
  function bay(T, b, w, deep, cap) {
    const aw = Math.min(5.9, w * 0.62), f = aw / 2 + 0.95, LO = { y: 0.95, h: 8.5 }, UP = { y: 11.75, h: 7.3 }, ops = [LO, UP].map(q => arch(aw, q.h, 0, q.y)), hw = w / 2; white(b);
    b.extrude(rect(-hw, 0, hw, 20.0), ops.map(a => K.openingPts(a, b.detail > 1 ? 16 : 9)), -0.5, 0, { sides: false, holeTint: 0.95 });
    b.box(-hw, 0, 0, hw, 0.95, 0.16, 'yz'); b.box(-hw, 0.95, 0, hw, 1.05, 0.09, 'yz'); [10.32, 11.05].forEach(y => b.box(-hw, y, 0, hw, y + 0.13, 0.12, 'zxX'));
    ops.forEach((a, k) => {
      const A = K.Arch(a), y1 = a.y + a.h + 0.86; white(b, 0.985); frame(b, -f, a.y - (k ? 0.0 : 0), f, y1, 0.30, 0.07, 0); black(b); frame(b, -f + 0.36, a.y, f - 0.36, y1 - 0.36, 0.045, 0.02, 0); white(b, 0.99); J.archRim(b, a, 0.16, 0.08, b.detail > 1 ? 16 : 9); J.spandrels(T, b, a, 'spand', 0.012, 70);
      const D = deep ? [[aw / 2, 0], [aw / 2, -0.7], [aw * 0.23, -2.5]] : [[aw / 2, 0], [aw / 2, -2.3]], bk = deep ? aw * 0.46 : aw;
      J.niche(b, a, D, { wall: q => white(q, 0.94), vault: net, floor: q => white(q, 0.86), zc: -0.4, back: (q, l, sp) => { const ww = Math.min(l * 0.62, 2.5); if (k) screen(q, l / 2, 0.75, ww, sp * 0.96); else { screen(q, l / 2, 0, ww, Math.min(sp * 0.92, 4.5)); } white(q, 0.97); q.box(0, sp - 0.16, 0, l, sp, 0.09, 'zxX'); }, side: deep ? (q, l, sp) => { white(q, 0.97); J.archRim(q, arch(l * 0.58, sp * 0.74, l / 2, 0.8), 0.07, 0.05, 7); q.box(0, sp - 0.16, 0, l, sp, 0.09, 'zxX'); } : null });
      if (k) { b.set('jali').tint(0.691, 0.68, 0.661); b.box(-aw / 2, a.y + 0.05, -0.36, aw / 2, a.y + 0.72, -0.26, 'xXyY'); white(b); b.box(-aw / 2, a.y + 0.72, -0.40, aw / 2, a.y + 0.82, -0.22, 'xX'); }
    });
    dado(T, b, -hw + 0.05, -aw / 2 - 0.28, 1.1, 1.35, 0, 1); dado(T, b, aw / 2 + 0.28, hw - 0.05, 1.1, 1.35, 0, 1);
    J.parapet(b, -hw - (cap || 0), hw + (cap || 0), 20.0, 2.3, 1.1, white, {}); b.box(-hw, 19.55, 0, hw, 20.02, 0.16, 'zxX');
  }
  const FR = [180, 270, 0, 90], NAME = ['s', 'w', 'n', 'e'];

  /* ---------- the four fronts ---------- */
  X.push(T => {
    const det = T.detail;
    FR.forEach((deg, k) => {
      const b = J.cell(T, 'tomb:' + NAME[k]), hw = 10.75, z1 = TB.half + 0.35, flat = TB.half - TB.cut, zb = z1 - TB.back; P.stand(b, 0, 0, H0, deg);
      // the great front
      b.push(); b.move(0, 0, z1); const a = arch(12.7, 20.9, 0, 0), top = 24.75; white(b); b.extrude(rect(-hw, 0, hw, top), [K.openingPts(a, det > 1 ? 26 : 13)], -0.7, 0, { sides: false, holeTint: 0.95 });
      J.niche(b, a, [[6.35, 0], [6.35, -1.5], [3.35, -zb]], { wall: q => white(q, 0.95), vault: net, floor: null, t: 0.5,
        holes: l => [K.openingPts(arch(3.1, 5.6, l / 2, 0), 9)],
        back: (q, l, sp) => { white(q, 0.98); J.archRim(q, arch(3.1, 5.6, l / 2, 0), 0.22, 0.10, 10); frame(q, l / 2 - 2.35, 0, l / 2 + 2.35, 7.2, 0.24, 0.10, 0); J.spandrels(T, q, arch(3.1, 5.6, l / 2, 0), 'spand', 0.012, 80); q.box(0, 7.55, 0, l, 7.95, 0.16, 'zxX'); if (T.detail > 0) J.art(T, q, 'band', l / 2, 7.75, 0.17, l - 0.1, 0.36, 70); screen(q, l / 2, 8.5, 3.4, sp - 8.75, { n: 4 }); black(q); frame(q, l / 2 - 2.5, 8.3, l / 2 + 2.5, sp - 0.05, 0.06, 0.03, 0); dado(T, q, 0.06, l / 2 - 2.4, 0.15, 1.3, 0, 1); dado(T, q, l / 2 + 2.4, l - 0.06, 0.15, 1.3, 0, 1); },
        side: (q, l, sp) => { const w = Math.min(3.1, l * 0.62); [[0.0, 6.3], [8.35, sp - 8.9]].forEach(([y, h], i) => { const c = arch(w, h, l / 2, y + 0.4); white(q, 0.98); J.archRim(q, c, 0.14, 0.09, 9); frame(q, l / 2 - w / 2 - 0.7, y + 0.1, l / 2 + w / 2 + 0.7, y + h + 1.0, 0.16, 0.07, 0); J.spandrels(T, q, c, 'spand', 0.012, 70); if (i) screen(q, l / 2, y + 0.4, w, h); else { white(q, 0.9); q.extrude(K.openingPts(c, 9), [], -0.4, 0.015, { sides: false }); if (T.detail > 0) J.art(T, q, 'plant', l / 2, y + 1.6, 0.03, 1.5, 2.0, 80); } }); q.box(0, 7.55, 0, l, 7.95, 0.16, 'zxX'); if (T.detail > 0) J.art(T, q, 'band', l / 2, 7.75, 0.17, l - 0.1, 0.36, 70); } });
      // the frame of verses: up the right side, across, and down the left
      const xb = 7.95, yb = 23.0, B = 1.02, F0 = 1.15; white(b, 1.02); black(b); [[xb - B / 2 - 0.10, 0.045], [xb + B / 2 + 0.10, 0.045]].forEach(([x, w]) => { const y = x > xb ? yb + B / 2 + 0.10 : yb - B / 2 - 0.10; for (const s of [-1, 1]) b.box(s * x - w / 2, F0, 0, s * x + w / 2, y + w / 2, 0.018, 'zy'); b.box(-x, y - w / 2, 0, x, y + w / 2, 0.018, 'z'); });
      const n = NAME[k]; J.art(T, b, n + '0', xb, F0 + 10.85, 0.014, 21.4, B, 113, -PI / 2); J.art(T, b, n + '1', 0, yb, 0.014, 14.7, B, 113); J.art(T, b, n + '2', -xb, F0 + 10.85, 0.014, 21.4, B, 113, PI / 2);
      white(b, 0.99); J.archRim(b, a, 0.20, 0.13, det > 1 ? 26 : 13); black(b); J.archRim(b, arch(13.2, 21.25, 0, 0), 0.05, 0.02, det > 1 ? 24 : 12); J.spandrels(T, b, arch(12.7, 20.9, 0, 0), 'spand', 0.014, 100);
      white(b, 0.985); frame(b, -hw + 0.85, 0, hw - 0.85, top - 0.18, 0.22, 0.12, 0); b.box(-hw, 0, 0, -6.6, 0.95, 0.2, 'yz'); b.box(6.6, 0, 0, hw, 0.95, 0.2, 'yz');
      J.parapet(b, -hw, hw, top, 2.35, 1.0, white, {}); b.box(-hw, top - 0.12, 0, hw, top + 0.1, 0.2, 'zxX');
      // its sides and back, above the roof beside it
      white(b, 0.98); for (const s of [-1, 1]) { b.push(); b.move(s * hw, 0, 0); b.turn(s * PI / 2); b.pop(); b.quad(s * hw, 0, s > 0 ? 0 : -(z1 - TB.bay) - 0.2, s * hw, 0, s > 0 ? -(z1 - TB.bay) - 0.2 : 0, s * hw, 22.3, s > 0 ? -(z1 - TB.bay) - 0.2 : 0, s * hw, 22.3, s > 0 ? 0 : -(z1 - TB.bay) - 0.2); }
      const DP = 5.4; b.box(-hw, 20.4, -DP, hw, 27.1, -0.9, 'yZ'); b.box(-hw, 22.2, -1.0, hw, 27.1, -0.9, 'yzZY'); b.pop();
      // the bays on either side, and half of the cut corner's two
      const bw = flat - hw; for (const s of [-1, 1]) { b.push(); b.move(s * (hw + bw / 2), 0, TB.bay); bay(T, b, bw, false); b.pop(); }
      { b.push(); const c = (TB.half + flat) / 2, w = TB.cut * Math.SQRT2; b.turn(PI / 4); b.move(0, 0, c * Math.SQRT2 - (TB.half - TB.bay) * 1.2); bay(T, b, w + 0.5, true); b.pop(); }
      // the shafts at every edge
      for (const s of [-1, 1]) { J.shaft(b, s * (hw - 0.02), z1 - 0.12, 0.40, 0, 27.2, 5.0); J.shaft(b, s * flat, TB.bay + 0.05, 0.36, 0, 22.4, 4.4); }
      b.pop();
    });
    // the floor of the great arches, and steps up into them; what holds people out of the walls
    const F = T.solidWalls, half = TB.half + 0.35, hw = 10.75, flat = TB.half - TB.cut, by = TB.bay;
    FR.forEach((deg, k) => { const Q = P.frame(0, 0, deg), W = (a, c) => { const p = Q(...a), q = Q(...c); F.push([p[0], p[1], q[0], q[1], H0 - 1, H0 + 30]); }; W([6.35, half], [hw, half]); W([-6.35, half], [-hw, half]); W([hw, half], [hw, by]); W([-hw, half], [-hw, by]); W([hw, by], [flat, by]); W([-hw, by], [-flat, by]); W([flat, by], [by, flat]); W([6.35, half], [6.35, half - 1.5]); W([-6.35, half], [-6.35, half - 1.5]); W([6.35, half - 1.5], [3.35, TB.back]); W([-6.35, half - 1.5], [-3.35, TB.back]); if (k) W([-3.35, TB.back], [3.35, TB.back]); else { W([-3.35, TB.back], [-1.55, TB.back]); W([1.55, TB.back], [3.35, TB.back]); } });
  });

  /* ---------- the roof, the dome and its kiosks ---------- */
  X.push(T => {
    const b = J.cell(T, 'tomb:dome'), det = T.detail; b.push(); b.move(0, H0, 0); white(b, 0.9); const f = TB.half - TB.cut, h = TB.half - 0.5; b.push(); b.move(0, TB.roof, 0); b.pitch(-PI / 2); b.extrude([[-f, -h], [f, -h], [h, -f], [h, f], [f, h], [-f, h], [-h, f], [-h, -f]], [K.circlePts(0, 0, 10.8, 40)], -0.3, 0, { sides: false }); b.pop();
    const R = TB.drum, y0 = TB.spring, seg = det > 1 ? 112 : 56; white(b); b.lathe([[R + 1.0, TB.roof], [R + 1.0, TB.roof + 1.3], [R + 0.7, TB.roof + 1.6]], seg); b.lathe([[R + 0.02, TB.roof + 1.6], [R, y0 - 3.4]], seg);
    // the bands at the head of the drum: inlay between two mouldings, and a rope of marble on top
    b.lathe([[R, y0 - 3.4], [R + 0.22, y0 - 3.32], [R + 0.22, y0 - 3.12], [R + 0.06, y0 - 3.05]], seg); b.lathe([[R + 0.06, y0 - 3.05], [R + 0.06, y0 - 1.45]], seg); b.lathe([[R + 0.06, y0 - 1.45], [R + 0.26, y0 - 1.38], [R + 0.26, y0 - 1.18], [R + 0.08, y0 - 1.08]], seg); b.lathe(J.curve([[R + 0.08, y0 - 1.08], [R + 0.34, y0 - 0.95], [R + 0.52, y0 - 0.62], [R + 0.40, y0 - 0.24], [R + 0.12, y0 - 0.06], [R + 0.02, y0]], det > 1 ? 14 : 8), seg);
    if (det > 0) { const n = 40, w = TAU * (R + 0.08) / n; for (let i = 0; i < n; i++) { b.push(); b.turn(i / n * TAU); J.art(T, b, 'band', 0, y0 - 2.25, R + 0.105, w * 0.998, 1.05, 46); b.pop(); } white(b); for (let i = 0; i < 96; i++) { b.push(); b.turn(i / 96 * TAU); b.move(0, y0 - 0.60, R + 0.44); b.roll(0.55); b.ball(0.33, det > 1 ? 8 : 6, 0.62); b.pop(); } }
    b.push(); b.move(0, y0, 0); J.onion(b, { r: 13.95, h: 23.4, seg, steps: det > 1 ? 54 : 26, lotus: det > 0 ? 32 : 0, lo: 0.805, finial: 9.75, moon: true }); b.pop();
    // four kiosks with domes of their own, one over each corner room
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) { b.push(); b.move(sx * 15.6, TB.roof, sy * 15.6); white(b); b.prism(8, 5.4, 5.4, 0, 1.5, PI / 8, 'Y'); b.prism(8, 5.55, 5.55, 1.3, 1.5, PI / 8, 'yY'); b.move(0, 1.5, 0); J.chhatri(b, 4.05, 5.9, { step: 0.12, eave: 1.35, col: 0.075, dome: { r: 4.15, h: 5.7, lotus: det > 0 ? 20 : 0, finial: 2.6, seg: det > 1 ? 44 : 20 } }); b.pop(); }
    b.pop();
  });

  /* ---------- the platform ---------- */
  const NB = 5.35, NC = 8;      // the eight-sided foot of each minaret
  const ST = TB.STAIR = { x: 12.1, z: S + 3.1, in: 1.55, t0: S + 0.55, t1: S + 2.55, run: 8.9 };      // the stairs on the south side: two flights, left and right of one door
  X.push(T => {
    const b = J.cell(T, 'plinth'), det = T.detail, Hh = H0 - TP;
    // the top: one patterned floor, with holes where the tomb stands and where the stairs come up
    const oct = (x, y, r) => { const o = []; for (let i = 0; i < 8; i++) { const a = PI / 8 + i / 8 * TAU; o.push([x + Math.cos(a) * r, y + Math.sin(a) * r]); } return o; }, out = [[-S, -S], [-ST.x, -S], [-ST.x, -ST.z], [ST.x, -ST.z], [ST.x, -S], [S, -S], [S, S], [-S, S]], f = TB.half - TB.cut, h = TB.half - 0.4, hole = [[-f, -h], [f, -h], [h, -f], [h, f], [f, h], [-f, h], [-h, f], [-h, -f]], pit = [[-ST.in - ST.run, -ST.t1], [ST.in + ST.run, -ST.t1], [ST.in + ST.run, -ST.t0], [-ST.in - ST.run, -ST.t0]];
    b.push(); b.move(0, H0, 0); b.pitch(-PI / 2); pave(b); b.extrude(out, [hole, pit], -0.3, 0, { sides: false }); for (const sx of [-1, 1]) for (const sy of [-1, 1]) b.extrude(oct(sx * S, sy * S, NB), [], -0.3, 0.012, { sides: false }); b.pop();
    // its sides: a row of blind arches in frames, a moulded foot and head
    const side = (len, arches, blank) => { white(b); b.quad(0, 0, 0, len, 0, 0, len, Hh, 0, 0, Hh, 0); b.box(0, 0, 0, len, 0.42, 0.24, 'yzxX'); b.box(0, 0.42, 0, len, 0.52, 0.12, 'yzxX'); b.box(0, Hh - 0.34, 0, len, Hh - 0.12, 0.16, 'zxX'); b.box(0, Hh - 0.12, 0, len, Hh, 0.26, 'zxX'); if (blank) return; const n = arches, s = len / n; for (let i = 0; i < n; i++) { const x = s * (i + 0.5), w = s * 0.62, a = arch(w, Hh - 1.75, x, 0.72); white(b, 0.985); frame(b, x - s / 2 + 0.12, 0.62, x + s / 2 - 0.12, Hh - 0.5, 0.13, 0.06, 0.1); if (det > 0) { b.extrude(rect(x - s / 2 + 0.36, 0.72, x + s / 2 - 0.36, Hh - 0.72), [J.lobes(w, Hh - 1.75, x, 0.76, det > 1 ? 9 : 5)], 0, 0.055, { holeTint: 0.9 }); J.art(T, b, 'plant', x, 2.05, 0.02, w * 0.7, 1.9, 60); } else J.archRim(b, a, 0.09, 0.05, 6); } };
    FR.forEach((deg, k) => { const e = S - NB * 0.93; P.stand(b, 0, 0, TP, deg); if (k) { b.move(-e, 0, S); side(e * 2, 22); } else { b.push(); b.move(-e, 0, S); side(e - ST.x, 8); b.pop(); b.push(); b.move(ST.x, 0, S); side(e - ST.x, 8); b.pop(); } b.pop(); });
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (let i = 0; i < NC; i++) { const deg = i * 45, u = Math.sin(deg * PI / 180) * sx + Math.cos(deg * PI / 180) * sy; if (u < -0.1) continue; const len = 2 * NB * Math.sin(PI / 8); P.stand(b, sx * S, sy * S, TP, deg); b.move(-len / 2, 0, NB * Math.cos(PI / 8)); side(len, 1); b.pop(); }
    // the low wall round the edge
    const rail = (x0, x1, z) => { white(b, 0.98); b.box(x0, 0, z - 0.34, x1, 0.12, z, 'yxX'); b.set('jali').tint(0.698, 0.691, 0.673); b.box(x0, 0.12, z - 0.26, x1, 0.62, z - 0.08, 'yYxX'); white(b); b.box(x0, 0.62, z - 0.32, x1, 0.76, z - 0.02, 'xX'); const n = Math.max(1, Math.round((x1 - x0) / 2.6)); for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n; b.box(x - 0.11, 0, z - 0.35, x + 0.11, 0.92, z + 0.01, 'y'); } };
    FR.forEach((deg, k) => { const e = S - NB * 0.93; P.stand(b, 0, 0, H0, deg); if (k) rail(-e, e, S); else { rail(-e, -ST.x, S); rail(ST.x, e, S); rail(-ST.x, ST.x, ST.z); } b.pop(); }); for (const s of [-1, 1]) { P.stand(b, s * ST.x, -S, H0, s > 0 ? 90 : 270); b.push(); b.move(s > 0 ? -3.1 : 0, 0, 0); rail(0, 3.1, 0); b.pop(); b.pop(); }
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (let i = 0; i < NC; i++) { const deg = i * 45, u = Math.sin(deg * PI / 180) * sx + Math.cos(deg * PI / 180) * sy; if (u < -0.1) continue; const len = 2 * NB * Math.sin(PI / 8); P.stand(b, sx * S, sy * S, H0, deg); rail(-len / 2, len / 2, NB * Math.cos(PI / 8)); b.pop(); }
    // the corner towers' feet join the rail with half a side each
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const [deg, q] of [[sx > 0 ? 270 : 90, sx > 0 ? -sy : sy], [sy > 0 ? 180 : 0, sy > 0 ? sx : -sx]]) { const len = NB * Math.sin(PI / 8); P.stand(b, sx * S, sy * S, H0, deg); rail(q > 0 ? 0 : -len, q > 0 ? len : 0, NB * Math.cos(PI / 8)); b.pop(); }
    // the block the stairs run in: a doorway in the middle, steps going up both ways behind the wall
    P.stand(b, 0, 0, TP, 180); const da = arch(2.3, 3.5, 0, 0); b.push(); b.move(0, 0, ST.z); white(b); b.extrude(rect(-ST.x, 0, ST.x, Hh), [K.openingPts(da, 10)], -(ST.z - ST.t1), 0, { sides: false, holeTint: 0.9 }); white(b, 0.985); J.archRim(b, da, 0.16, 0.09, 10); frame(b, -2.1, 0, 2.1, 4.75, 0.2, 0.09, 0); J.spandrels(T, b, da, 'spand', 0.012, 80); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const x = s * (3.7 + i * 3.0); frame(b, x - 1.38, 0.62, x + 1.38, Hh - 0.5, 0.13, 0.06, 0.1); if (det > 0) { b.extrude(rect(x - 1.14, 0.72, x + 1.14, Hh - 0.72), [J.lobes(1.86, Hh - 1.75, x, 0.76, det > 1 ? 9 : 5)], 0, 0.055, { holeTint: 0.9 }); J.art(T, b, 'plant', x, 2.05, 0.02, 1.3, 1.9, 60); } } b.box(-ST.x, 0, 0, -1.2, 0.42, 0.24, 'yzxX'); b.box(1.2, 0, 0, ST.x, 0.42, 0.24, 'yzxX'); b.box(-ST.x, Hh - 0.12, 0, ST.x, Hh, 0.26, 'zxX'); b.pop();
    for (const s of [-1, 1]) { b.push(); b.move(s * ST.x, 0, 0); b.turn(s * PI / 2); white(b); s > 0 ? b.quad(-ST.z, 0, 0, -S, 0, 0, -S, Hh, 0, -ST.z, Hh, 0) : b.quad(S, 0, 0, ST.z, 0, 0, ST.z, Hh, 0, S, Hh, 0); b.pop(); }
    white(b, 0.9); b.quad(-ST.in - ST.run, 0, ST.t0, ST.in + ST.run, 0, ST.t0, ST.in + ST.run, Hh, ST.t0, -ST.in - ST.run, Hh, ST.t0); b.quad(ST.in + ST.run, 1.1, ST.t1, 1.15, 0, ST.t1, 1.15, Hh, ST.t1, ST.in + ST.run, Hh, ST.t1); b.quad(-1.15, 0, ST.t1, -ST.in - ST.run, 0, ST.t1, -ST.in - ST.run, Hh, ST.t1, -1.15, Hh, ST.t1); b.quad(1.15, 3.4, ST.t1, -1.15, 3.4, ST.t1, -1.15, Hh, ST.t1, 1.15, Hh, ST.t1); pave(b); b.quad(-ST.in, 0.02, ST.t1, ST.in, 0.02, ST.t1, ST.in, 0.02, ST.t0, -ST.in, 0.02, ST.t0); b.quad(-1.15, 0.02, ST.z, 1.15, 0.02, ST.z, 1.15, 0.02, ST.t1, -1.15, 0.02, ST.t1);
    const n = 33; for (const s of [-1, 1]) { b.push(); b.move(s * (ST.in + ST.run), Hh, (ST.t0 + ST.t1) / 2); b.turn(s * -PI / 2); b.move(0, -Hh, 0); b.push(); b.move(0, 0, ST.run); white(b, 0.92); b.steps(-1, 1, n, Hh / n, ST.run / n); b.pop(); b.pop(); }
    const well = (x0, x1, z) => { white(b); b.box(x0, Hh, z - 0.13, x1, Hh + 0.85, z + 0.13, 'y'); }; well(-ST.in - ST.run, ST.in + ST.run, ST.t0 - 0.13); well(-ST.in - ST.run, ST.in + ST.run, ST.t1 + 0.13); b.pop();
    // where you can walk, and what stops you
    const D = T.decks = T.decks || []; D.push({ p: [out.map(q => q.slice()), pit], h: H0 }); for (const sx of [-1, 1]) for (const sy of [-1, 1]) D.push([sx * S, sy * S, NB - 0.3, H0]);
    for (const s of [-1, 1]) P.deck(T, s * ST.in, -(ST.t0 + ST.t1) / 2, s > 0 ? 90 : 270, -1.0, 1.0, 0, ST.run, TP, H0); D.push({ p: [[[-ST.in, -ST.z - 0.6], [ST.in, -ST.z - 0.6], [ST.in, -ST.t0], [-ST.in, -ST.t0]]], h: TP + 0.02 });
    const W = T.solidWalls, up = [H0 - 0.6, H0 + 2.2], lo = [TP - 1.5, H0 - 0.7], e = S - NB * 0.93, wall = (a, c, q) => W.push([a[0], a[1], c[0], c[1], q[0], q[1]]), both = (a, c) => { wall(a, c, up); wall(a, c, lo); };
    both([-e, S], [e, S]); both([S, -e], [S, e]); both([-S, -e], [-S, e]); for (const s of [-1, 1]) { both([s * e, -S], [s * ST.x, -S]); both([s * ST.x, -S], [s * ST.x, -ST.z]); wall([s * ST.x, -ST.z], [s * 1.15, -ST.z], lo); wall([s * 1.15, -ST.z], [s * 1.15, -ST.t1], lo); wall([s * 1.15, -ST.t1], [s * (ST.in + ST.run), -ST.t1], [TP - 1, H0 + 2.2]); } wall([-ST.x, -ST.z], [ST.x, -ST.z], up); wall([-ST.in - ST.run, -ST.t0], [ST.in + ST.run, -ST.t0], [TP - 1, H0 + 2.2]);
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) { const o = oct(sx * S, sy * S, NB), m = oct(sx * S, sy * S, 3.1); for (let i = 0; i < 8; i++) { const p = o[i], q = o[(i + 1) % 8], mx = (p[0] + q[0]) / 2 - sx * S, my = (p[1] + q[1]) / 2 - sy * S; if (mx * sx + my * sy > -0.5) both(p, q); else if (Math.abs(mx) < 0.1 || Math.abs(my) < 0.1) { const c = Math.abs(mx) < 0.1 ? 0 : 1, far = (c ? p[1] * sy > q[1] * sy : p[0] * sx > q[0] * sx) ? p : q; both([(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], far); } wall(m[i], m[(i + 1) % 8], [H0 - 1, H0 + 45]); } }
  });

  /* ---------- the minarets ---------- */
  const minaret = (T, b, x, y) => {
    const det = T.detail, seg = det > 1 ? 32 : 16, r0 = 2.78, r1 = 1.98, h1 = 33.6, rr = h => r0 + (r1 - r0) * h / h1; b.push(); b.move(x, H0, -y); { const a = Math.atan2(x, -y); b.turn(a); b.pitch(0.006); b.turn(-a); }
    white(b); b.lathe([[r0 + 0.55, 0], [r0 + 0.55, 0.5], [r0 + 0.35, 0.62], [r0 + 0.35, 1.0], [r0 + 0.12, 1.15], [r0 + 0.1, 1.3]], seg); const lv = [12.1, 23.1, h1], shaft = (a, c) => { b.set('minar').tint(0.661, 0.65, 0.632); b.lathe([[rr(a), a], [rr(c), c]], seg); };
    shaft(1.3, lv[0] - 1.5); shaft(lv[0] + 0.1, lv[1] - 1.5); shaft(lv[1] + 0.1, lv[2] - 1.5);
    lv.forEach((h, i) => { const r = rr(h), R = r + 1.22 - i * 0.06, n = det > 1 ? 24 : 12; white(b); b.lathe([[r, h - 1.55], [r + 0.12, h - 1.5], [r + 0.12, h - 1.35], [r + 0.02, h - 1.3], [r + 0.02, h - 0.28]], seg); for (let k = 0; k < n; k++) { b.push(); b.turn(k / n * TAU); b.run([[r, h - 1.28], [r + 0.20, h - 1.2], [r + 0.32, h - 0.86], [r + 0.62, h - 0.74], [r + 0.78, h - 0.44], [R - 0.12, h - 0.30], [R - 0.12, h - 0.24], [r, h - 0.24]], -0.085, 0.085); b.pop(); } b.lathe([[r, h - 0.25], [R - 0.05, h - 0.25], [R, h - 0.2], [R, h], [r, h]], seg, true); b.set('jali').tint(0.698, 0.691, 0.673); b.lathe([[R - 0.10, h], [R - 0.10, h + 0.88]], seg); b.lathe([[R - 0.17, h + 0.88], [R - 0.17, h]], seg); white(b); b.lathe([[R - 0.17, h + 0.88], [R - 0.05, h + 0.88], [R - 0.05, h + 0.98], [R - 0.22, h + 0.98], [R - 0.22, h + 0.88], [R - 0.17, h + 0.88]], seg, true);
      if (i < 2) for (const q of [0, 1]) { b.push(); b.turn(q * PI + i * 1.57 + 0.4); b.move(0, h, r - 0.04); b.set('makrana').tint(0.0367, 0.0353, 0.0331); b.extrude(K.openingPts(arch(0.85, 2.0), 7), [], -0.05, 0.05, { sides: false }); white(b); J.archRim(b, arch(0.85, 2.0), 0.12, 0.10, 7); b.pop(); } });
    b.push(); b.move(0, h1, 0); J.chhatri(b, 1.86, 3.35, { step: 0.12, eave: 0.95, col: 0.085, dome: { r: 1.95, h: 2.75, lotus: det > 0 ? 14 : 0, finial: 1.9 } }); b.pop(); b.pop();
  };
  X.push(T => { [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach((q, i) => minaret(T, J.cell(T, 'minar:' + i), q[0] * S, q[1] * S)); });
})(typeof self !== 'undefined' ? self : this);
