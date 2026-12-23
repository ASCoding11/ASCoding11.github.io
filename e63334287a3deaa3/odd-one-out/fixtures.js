/*
 * Props vs Hunters: what the furniture that is part of a map is DRAWN as (index.html loads this after props.js).
 *
 *   const F = window.PHFix(LOOK, S, { rng, shade });       LOOK = PHLook(...) from props.js, S = the shape maker shared with Chromaflage
 *   F.make('counter', w, h, d, opts, hi)  -> [{ k: material name, g: geometry }, ...]
 *
 * The plain boxes a map is built from (Builder.box in index.html) are still what players bump into and what stops a shot. A box
 * given look: [name, face, opts] isn't drawn itself: this file draws a piece of furniture that fills the same space, solid where
 * the box is solid, so nobody seems to be hit (or missed) through something you can see through. look: 0 is a box that is part of a
 * neighbour's drawing. Shapes here are w across, h up and d deep, stand on y = 0 with their middle at x = z = 0, and face +z.
 *
 * Nothing here can be a disguise (those are in props.js), so these may be as plain or as fancy as they like.
 */
window.PHFix = function (LOOK, S, H) {
  'use strict';
  const PI = Math.PI, TAU = PI * 2, sin = Math.sin, cos = Math.cos, abs = Math.abs, max = Math.max, min = Math.min, round = Math.round, rng = H.rng, tint = H.shade;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), lerp = (a, b, t) => a + (b - a) * t, smooth = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
  const { rbox, turn, curve, sweep, tube, slab, front, lying, roundRect } = S, { Look, blend, ball, pic, axle, stud, sheet, four } = LOOK.kit;
  const pick = (r, a) => a[Math.floor(r() * a.length)];

  // ---------- pieces ----------
  // bands between two rectangles lying one inside the other, both facing +z: A and B are [x0, y0, x1, y1, z]; o: how the band faces, outward and forward
  const band = (g, A, B, out, fwd) => {
    const C = (R) => [[R[0], R[1]], [R[2], R[1]], [R[2], R[3]], [R[0], R[3]]], a = C(A), b = C(B), D = [[0, -1], [1, 0], [0, 1], [-1, 0]];
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4, n = [D[i][0] * out, D[i][1] * out, fwd], p = g.v(a[i][0], a[i][1], A[4], ...n), q = g.v(a[j][0], a[j][1], A[4], ...n), r = g.v(b[j][0], b[j][1], B[4], ...n), s = g.v(b[i][0], b[i][1], B[4], ...n); g.q(p, q, r, s); }
  };
  const field = (g, R) => g.q(g.v(R[0], R[1], R[4], 0, 0, 1), g.v(R[2], R[1], R[4], 0, 0, 1), g.v(R[2], R[3], R[4], 0, 0, 1), g.v(R[0], R[3], R[4], 0, 0, 1));
  // a door or a panel facing +z: its back at z, t thick; a frame fw wide round a field sunk by dp (fw 0: a plain one)
  const panel = (g, x0, y0, x1, y1, z, t, fw, dp) => {
    const e = S.hi ? min(.004, t * .4) : 0, A = (i, zz) => [x0 + i, y0 + i, x1 - i, y1 - i, zz]; band(g, A(0, z), A(0, z + t - e), 1, 0); if (e) band(g, A(0, z + t - e), A(e, z + t), .7, .7);
    if (!fw) return field(g, A(e, z + t)); const q = S.hi ? dp * 1.1 : dp * .5; band(g, A(e, z + t), A(fw, z + t), 0, 1); band(g, A(fw, z + t), A(fw + q, z + t - dp), -.7, .7); field(g, A(fw + q, z + t - dp));
  };
  // a picture frame round w by h (its inside), the middle at (0, y), its back at z and t thick, fw wide
  const rim = (g, w, h, y, z, t, fw) => { const a = [-w / 2 - fw, y - h / 2 - fw, w / 2 + fw, y + h / 2 + fw], b = [-w / 2, y - h / 2, w / 2, y + h / 2], R = (q, zz) => [...q, zz], e = S.hi ? min(.006, t * .4, fw * .3) : 0, i = (q, k) => [q[0] + k, q[1] + k, q[2] - k, q[3] - k]; band(g, R(a, z), R(a, z + t - e), 1, 0); if (e) band(g, R(a, z + t - e), R(i(a, e), z + t), .7, .7); band(g, R(i(a, e), z + t), R(b, z + t), 0, 1); band(g, R(b, z + t), R(b, z), -1, 0); };
  // a bar handle on two posts, facing +z: up: standing, else lying
  const pull = (g, x, y, z, len, up) => { const r = .006, a = len / 2; if (up) rbox(g, x - r, y - a, z + .018, x + r, y + a, z + .03, .004, S.hi ? 1 : 0); else rbox(g, x - a, y - r, z + .018, x + a, y + r, z + .03, .004, S.hi ? 1 : 0); if (S.hi) for (const e of [-1, 1]) { const px = up ? x : x + e * (a - .015), py = up ? y + e * (a - .015) : y; rbox(g, px - .004, py - .004, z - .002, px + .004, py + .004, z + .02, 0, 0, { skip: [4, 5] }); } };
  // do something on each of the four sides of a w by d block: fn(length, how far out, which) with +z facing out
  const TURN = [0, PI / 2, PI, -PI / 2], around = (g, w, d, fn) => { for (let s = 0; s < 4; s++) { const st = g.n; fn(s % 2 ? d : w, (s % 2 ? w : d) / 2, s); if (s) g.move(st, { ry: TURN[s] }); } };
  // a lumpy strip of leaves or soil: rows of points across (f(v) gives [out, up]) carried along x, pushed about by a fixed pattern
  const lump = (x, y, z) => .5 * sin(x * 5.1 + z * 2.3) * cos(y * 6.3 - x * 1.7) + .32 * sin(x * 11.7 - y * 9.1 + z * 4) + .18 * cos(x * 23 + y * 17 - z * 19);

  // ---------- cupboards, counters, desks and tables ----------
  // the faces a side can have. W long, from y0 to y1, its back at z
  const FACE = {
    plain: (g, W, y0, y1, z, o) => panel(g, -W / 2, y0, W / 2, y1, z, o.ft, 0, 0),
    panel: (g, W, y0, y1, z, o) => { const n = max(1, round(W / (o.pw || .9))); g.grain = 1; for (let i = 0; i < n; i++) panel(g, -W / 2 + i * W / n + .002, y0, -W / 2 + (i + 1) * W / n - .002, y1, z, o.ft, min(.075, W / n * .2, (y1 - y0) * .2), .009); g.grain = 0; },
    slats: (g, W, y0, y1, z, o) => { const n = max(2, round(W / ((S.hi ? 1 : 2) * (o.sw || .075)))), s = W / n; g.grain = 1; for (let i = 0; i < n; i++) { const a = -W / 2 + i * s; rbox(g, a + s * .07, y0, z, a + s * .93, y1, z + o.ft, .006, S.hi ? 1 : 0, { skip: [5, 3, 2] }); } g.grain = 0; },
    doors: (g, W, y0, y1, z, o, P) => {
      const n = max(1, round(W / (o.dw || .5))), s = W / n, top = o.drawer ? .15 : 0;
      for (let i = 0; i < n; i++) { const a = -W / 2 + i * s, x0 = a + .003, x1 = a + s - .003; if (o.gap && o.gap[0] < x1 - .05 && o.gap[1] > x0 + .05) continue; g.grain = 1; panel(g, x0, y0 + .003, x1, y1 - top - .003, z, o.ft, o.flat ? 0 : .055, .007); g.grain = 0; if (top) { panel(g, x0, y1 - top + .003, x1, y1 - .004, z, o.ft, 0, 0); P.push([(x0 + x1) / 2, y1 - top / 2, z + o.ft, min(.16, s * .4), 0]); } const inX = (n === 1 || i % 2 === 0) ? x1 - .035 : x0 + .035; P.push([inX, o.low ? y0 + .13 : y1 - top - .13, z + o.ft, .14, 1]); }
    },
    drawers: (g, W, y0, y1, z, o, P) => { const n = max(1, round(W / (o.dw || .8))), m = o.rows || 3, s = W / n, q = (y1 - y0) / m; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = -W / 2 + i * s, b = y0 + j * q; panel(g, a + .004, b + .004, a + s - .004, b + q - .004, z, o.ft, 0, 0); P.push([a + s / 2, b + q * .62, z + o.ft, min(.2, s * .4), 0]); } },
  };
  // a block of furniture. c its colour, m its material, front / side / back: a face from the list above; top: the worktop (tc, tm, t thick, lip how far it stands out), kick: the plinth it stands on
  const F = {};
  const block = (L, w, h, d, o) => {
    const c = o.c, m = o.m || 'pvWood', t = o.t == null ? .035 : o.t, k = o.kick == null ? .075 : o.kick, lip = o.lip == null ? .014 : o.lip, y1 = h - t, P = [[], [], [], []]; o.ft = o.ft || .018; const i = lip + o.ft;
    L.add(m, tint(c, -.12), (g) => rbox(g, -w / 2 + i, k, -d / 2 + i, w / 2 - i, y1, d / 2 - i, 0, 0, { skip: o.up ? [] : [2] }));
    if (k) L.add('pvMatte', o.kc || tint(c, -.6), (g) => rbox(g, -w / 2 + i + .03, 0, -d / 2 + i + .03, w / 2 - i - .03, k + .002, d / 2 - i - .03, 0, 0, { skip: [2, 3] }));
    const f = [o.front || 'panel', o.side || 'panel', o.back || 'panel', o.side || 'panel'];
    L.add(m, c, (g) => around(g, w, d, (W, D, s) => { if (f[s] !== 'none') FACE[f[s]](g, W - i * 2 + (s % 2 ? 0 : o.ft * 2), k + (k ? .004 : 0), y1 - .003, D - i, o, P[s]); }), { shift: o.shift || 0 });
    if (P.some((q) => q.length)) L.add('pvMetal', o.hc || '#c3c8cf', (g) => around(g, w, d, (W, D, s) => { for (const q of P[s]) pull(g, ...q); }));
    if (t) L.add(o.tm || 'pvWood', o.tc || tint(c, .1), (g) => { rbox(g, -w / 2, y1, -d / 2, w / 2, h, d / 2, min(.014, t * .42), 2); }, { shift: .3 });
  };
  const STONE = { tm: 'pvStone', tc: '#f8f5ee', t: .045, lip: .022 };
  F.block = block;
  F.counter = (L, w, h, d, o) => { block(L, w, h, d, Object.assign({ c: '#7a5033', front: 'panel', pw: .62, ft: .022, kick: .1 }, STONE, o)); const c = o.trim || '#c9a24a'; L.add('pvMetal', c, (g) => around(g, w, d, (W, D) => { rbox(g, -W / 2 + .03, .1, D - .03, W / 2 - .03, .115, D - .014, .003, S.hi ? 1 : 0); }), { k: .9 }); };
  // kitchen cupboards: framed doors with a row of drawers above. o.up: they hang on the wall; o.oven: where along the front (x) an oven and its hob go
  F.kitchen = (L, w, h, d, o) => {
    // the oven takes the place of the cupboard nearest to where it was asked for
    const n = max(1, round((w - .064) / .5)), dw = (w - .064) / n, x = o.oven == null ? null : -w / 2 + .032 + (Math.floor((o.oven + w / 2 - .032) / dw) + .5) * dw, e = dw / 2 - .003, q = Object.assign({ c: '#f3f0e8', m: 'pvSatin', dw: .5, drawer: !o.up, low: !!o.up, front: 'doors', back: o.both ? 'doors' : 'plain', side: 'panel', pw: 2, kc: '#4a4640' }, o.up ? { t: .02, tc: '#e8e4da', tm: 'pvSatin', kick: 0, lip: 0 } : STONE, o); if (x != null) q.gap = [x - e, x + e]; block(L, w, h, d, q); if (x == null) return;
    const z = d / 2 - .04; L.add('pvMetal', '#b9bec6', (g) => { rbox(g, x - e, .08, z - .01, x + e, h - .05, z + .018, .004, 1); }); L.add('pvGloss', '#15171c', (g) => { panel(g, x - e + .04, .2, x + e - .04, h - .26, z + .018, .006, 0, 0); rbox(g, x - .29, h - .001, -d / 2 + .1, x + .29, h + .006, d / 2 - .07, .004, 1); });
    L.add('pvMetal', '#e3e6ea', (g) => { pull(g, x, h - .215, z + .018, .38, 0); for (let i = 0; i < 5; i++) stud(g, x - .17 + i * .085, h - .115, z + .018, '+z', .017, .02, 10); }); L.add('pvSatin', '#5d626b', (g) => { for (const [a, b, r] of [[-.14, -.1, .085], [.14, -.1, .065], [-.14, .1, .065], [.14, .1, .085]]) for (const k of [1, .6]) turn(g, [[r * k - .004, h + .0062], [r * k - .003, h + .007], [r * k, h + .007], [r * k + .001, h + .0062]], 18, { x: x + a, z: b + .01 }); });
  };
  // a table whose top stands on a panelled box (a shop's display table, a desk's back, a boardroom table)
  F.display = (L, w, h, d, o) => block(L, w, h, d, Object.assign({ c: '#d6bb92', front: 'panel', t: .045, lip: .05, kick: .09, pw: .8 }, o));
  F.chest = (L, w, h, d, o) => block(L, w, h, d, Object.assign({ c: '#c9a374', front: 'drawers', side: 'plain', back: 'plain', t: .03, lip: .008, kick: .06 }, o));
  F.media = (L, w, h, d, o) => { block(L, w, h, d, Object.assign({ c: '#6b4428', front: 'slats', side: 'plain', back: 'plain', t: .03, lip: .006, kick: .06, sw: .05 }, o)); };
  // a manager's desk: a panelled front, and drawers either side of where your knees go (+z is the side you sit at)
  F.desk = (L, w, h, d, o) => {
    const c = o.c || '#6b4428', t = .045, z = d / 2 - .035; block(L, w, h, d, Object.assign({ c, front: 'none', back: 'panel', side: 'panel', t, lip: .025, kick: .07 }, o)); const k = w * .27, P = [];
    L.add('pvWood', c, (g) => { for (const e of [-1, 1]) { const st = g.n; FACE.drawers(g, k, .08, h - t - .004, z - .018, { ft: .018, rows: 3 }, P); g.move(st, { x: e * (w / 2 - k / 2 - .04) }); } }); L.add('pvMatte', '#1f150e', (g) => panel(g, -w / 2 + k + .05, .08, w / 2 - k - .05, h - t - .004, z - .02, .003, 0, 0));
    L.add('pvMetal', '#c9a24a', (g) => { for (const e of [-1, 1]) { const st = g.n; for (const q of P.slice(0, 3)) pull(g, ...q); g.move(st, { x: e * (w / 2 - k / 2 - .04) }); } }); L.add('pvSatin', '#2f5a43', (g) => rbox(g, -.42, h - .001, d / 2 - .52, .42, h + .004, d / 2 - .06, .003, 1), { flat: 1 });
  };
  F.board = (L, w, h, d, o) => {   // the boardroom table: a long top with a dark inlay and cable lids down its middle
    block(L, w, h, d, Object.assign({ c: '#6b4428', front: 'panel', t: .05, lip: .11, kick: .1, pw: 1 }, o)); L.add('pvWood', '#8a5c38', (g) => { const y = h + .0012; for (const e of [-1, 1]) { rbox(g, -w / 2 + .16, h - .002, e * (d / 2 - .19) - .012, w / 2 - .16, y, e * (d / 2 - .19) + .012, 0, 0, { skip: [3] }); rbox(g, e * (w / 2 - .172) - .012, h - .002, -d / 2 + .2, e * (w / 2 - .172) + .012, y, d / 2 - .2, 0, 0, { skip: [3] }); } });
    L.add('pvMetal', '#8f959e', (g) => { for (const x of [-w * .3, 0, w * .3]) rbox(g, x - .16, h - .002, -.06, x + .16, h + .004, .06, .003, 1); }); L.add('pvMatte', '#15161a', (g) => { for (const x of [-w * .3, 0, w * .3]) rbox(g, x - .13, h, -.006, x + .13, h + .0052, .006, 0, 0, { skip: [3] }); });
  };
  // a plain top with a softened edge (o.legs: a table on four legs), and the steel end panel of a desk
  F.top = (L, w, h, d, o) => { L.add(o.m || 'pvWood', o.c || '#d9b88c', (g) => rbox(g, -w / 2, 0, -d / 2, w / 2, h, d / 2, min(.01, h * .3), 1), { shift: o.shift || 0 }); if (o.port && S.hi) L.add('pvMatte', '#26282e', (g) => turn(g, [[.032, h - .001], [.034, h + .003], [.026, h + .004], [.024, h + .001], [0, h + .001]], 12, { x: o.port, z: -d / 2 + .09 })); };
  F.end = (L, w, h, d, o) => { const a = w > d ? 0 : 1, W = max(w, d), t = min(w, d); L.add('pvSatin', o.c || '#3a3e47', (g) => { const st = g.n; rbox(g, -W / 2, .02, -t / 2, W / 2, h, t / 2, .006, 1); for (const e of [-1, 1]) turn(g, [[.014, 0], [.016, .004], [.016, .02]], 8, { x: e * (W / 2 - .05) }); if (a) g.move(st, { ry: PI / 2 }); }); };
  F.leg = (L, w, h, d, o) => L.add('pvWood', o.c || '#c9a374', (g) => { g.grain = 1; rbox(g, -w / 2, 0, -d / 2, w / 2, h, d / 2, .006, 1); });
  // the low screen between two rows of desks: cloth in a thin metal frame
  F.screen = (L, w, h, d) => {
    const n = max(1, round(w)), s = w / n, E = S.hi ? 1 : 0; L.add('pvCloth', '#33639f', (g) => { for (let i = 0; i < n; i++) for (const e of [1, -1]) { const st = g.n, a = -w / 2 + i * s; panel(g, a + .02, .1, a + s - .02, h - .035, 0, d / 2 - .006, 0, 0); if (e < 0) g.move(st, { ry: PI }); } });
    L.add('pvMetal', '#c6cbd2', (g) => { rbox(g, -w / 2, h - .035, -d / 2, w / 2, h, d / 2, .008, E); rbox(g, -w / 2, .06, -d / 2, w / 2, .1, d / 2, .006, E); for (let i = 0; i <= n; i++) { const x = clamp(-w / 2 + i * s, -w / 2 + .02, w / 2 - .02); rbox(g, x - .02, .02, -d / 2, x + .02, h - .03, d / 2, .006, E, { skip: [2, 3] }); } }); L.add('pvMatte', '#26282e', (g) => { for (const x of [-w / 2 + .05, 0, w / 2 - .05]) rbox(g, x - .03, 0, -d / 2 - .05, x + .03, .022, d / 2 + .05, .006, E); });
  };

  // ---------- shelves with things on them ----------
  const BOOKS = ['#b23a34', '#2c5886', '#38764a', '#d9a441', '#6a4585', '#e4dac2', '#25303f', '#3f9a94', '#c86f3a', '#8b2f4b'];
  const books = (L, x0, x1, y, H, z, dep, r, by) => {
    let x = x0 + .008;
    while (x < x1 - .05) {
      const k = r();
      if (k < .06) { x += .06 + r() * .12; continue; }                                               // a gap
      if (k < .1 && x1 - x > .3) { let q = y; const n = 2 + Math.floor(r() * 3); for (let i = 0; i < n; i++) { const t = .025 + r() * .03, w = .19 + r() * .06; by[Math.floor(r() * BOOKS.length)].push([x, q, z - dep + .02, x + w, q + t, z - .01 - r() * .02]); q += t; } x += .27; continue; }   // a few lying flat
      const n = 1 + Math.floor(r() * 5), c = Math.floor(r() * BOOKS.length), w = .03 + r() * r() * .05, h = min(H - .03, H * (.62 + r() * .3)), b = r() < .5;   // some that match: a set
      for (let i = 0; i < n && x + w < x1; i++) {
        const q = b ? c : Math.floor(r() * BOOKS.length), B = by[q], l = B[B.length - 1]; if (b && i && !S.hi) l[3] += w;    // (from far away a set is one block)
        else B.push([x, y, z - dep, x + w - .0015, y + (b ? h : min(H - .03, H * (.6 + r() * .33))), z - .012 - (b ? .008 : r() * .025), 1]); x += w;
      }
    }
  };
  const putBooks = (L, by) => {
    const lab = []; by.forEach((B, c) => { if (B.length) L.add('pvSatin', BOOKS[c], (g) => { for (const b of B) {
      const [x0, y0, z0, x1, y1, z1, up] = b; g.q(g.v(x0, y1, z1, 0, 1, 0), g.v(x1, y1, z1, 0, 1, 0), g.v(x1, y1, z0, 0, 1, 0), g.v(x0, y1, z0, 0, 1, 0)); if (S.hi || x1 - x0 > .1) for (const [x, n] of [[x0, -1], [x1, 1]]) { const p = g.v(x, y0, z0, n, 0, 0), q = g.v(x, y0, z1, n, 0, 0), s = g.v(x, y1, z1, n, 0, 0), t = g.v(x, y1, z0, n, 0, 0); if (n < 0) g.q(p, q, s, t); else g.q(q, p, t, s); }
      // the spine, with a paler label let into it
      const f = (a, e) => field(g, [x0, a, x1, e, z1]);
      if (up && S.hi && (x1 - x0) > .034) { const a = lerp(y0, y1, .66), e = lerp(y0, y1, .84); f(y0, a); f(e, y1); lab.push([x0, a, x1, e, z1]); } else f(y0, y1);
    } }, { flat: 1, k: (x, y, z, nx, ny) => (ny > .5 ? 1.05 : abs(nx) > .8 ? .7 : 1) }); }); if (lab.length) L.add('pvSatin', '#efdca6', (g) => { for (const R of lab) field(g, R); }, { flat: 1 });
  };
  const TOYS = ['#e63946', '#ffd23f', '#3a86ff', '#12c492', '#ff8fab', '#8a4be0', '#ff8a2b'];
  // one thing from a toy shelf, at most H tall, standing at (x, y, z); returns how wide it is
  const toy = (T, x, y, z, H, r) => {
    const k = r(), c = Math.floor(r() * 7), c2 = (c + 1 + Math.floor(r() * 5)) % 7, add = (q, fn) => T[q].push(fn), W = 7;   // colour 7 is white, 8 dark
    if (k < .46) { const w = .2 + r() * .22, h = min(H, .2 + r() * .28), d = .2; add(c, (g) => { rbox(g, x, y, z - d, x + w, y + h, z, 0, 0, { skip: [3, 5] }); }); add(c2, (g) => { panel(g, x + w * .1, y + h * .1, x + w * .9, y + h * .3, z, .004, 0, 0); }); const round1 = r() < .5; if (!S.hi) return w + .03; add(W, (g) => { const st = g.n; turn(g, [[min(w, h) * .24, 0, 1], [min(w, h) * .24, .005, 1], [0, .005]], S.hi ? 12 : 6); g.move(st, { rx: PI / 2, x: x + w / 2, y: y + h * .63, z }); }); add(c2, (g) => { const st = g.n, q = min(w, h) * .2, a = []; if (round1) for (let i = 0; i < 10; i++) { const t = i / 10 * TAU + PI / 2, R = i % 2 ? q * .45 : q; a.push([cos(t) * R, sin(t) * R]); } else a.push([-q * .75, -q * .5], [q * .75, -q * .5], [q * .75, q * .1], [q * .3, q * .1], [q * .1, q * .55], [-q * .5, q * .55], [-q * .75, q * .1]); slab(g, a, front(0), .009, 0, 0); g.move(st, { x: x + w / 2, y: y + h * .63, z }); }); return w + .03; }
    if (k < .6) { const R = min(H * .46, .1 + r() * .05); add(c, (g) => ball(g, x + R, y + R, z - R - .01, R, R, R, 11)); if (S.hi) add(W, (g) => turn(g, [[R * 1.004, -R * .16], [R * 1.012, 0], [R * 1.004, R * .16]], 16, { x: x + R, y: y + R, z: z - R - .01 })); return R * 2 + .03; }
    if (k < .74) { const n = 5, R = .085; for (let i = 0; i < n; i++) { const a = R * (1 - i * .13), h = .045, b = y + .02 + i * h; if (b + h > y + H) break; add((c + i) % 7, (g) => turn(g, [[a * .72, b], [a, b + h * .5], [a * .72, b + h, 1], [0, b + h]], 10, { x: x + R, z: z - R - .02 })); } add(W, (g) => turn(g, [[R, y, 1], [R, y + .02, 1], [0, y + .02]], 10, { x: x + R, z: z - R - .02 })); add(c, (g) => ball(g, x + R, min(y + H - .02, y + .27), z - R - .02, .028, .03, .028, 7)); return R * 2 + .035; }
    if (k < .86) { const s = .11; const P = [[0, 0], [s * 1.06, 0], [s * .5, 1]]; P.forEach(([a, b], i) => { if ((b + 1) * s > H) return; add((c + i * 2) % 7, (g) => rbox(g, x + a, y + b * s, z - s - .02, x + a + s, y + b * s + s - .002, z - .02, .008, 1)); add(W, (g) => panel(g, x + a + s * .22, y + b * s + s * .22, x + a + s * .78, y + b * s + s * .78, z - .02, .002, 0, 0)); }); return s * 2.1 + .03; }
    const w = .3, h = .1; add(c, (g) => { rbox(g, x, y + .035, z - .16, x + w, y + h, z - .02, .018, 1); rbox(g, x + w * .24, y + h - .01, z - .15, x + w * .76, y + h + .06, z - .03, .02, 1); }); add(8, (g) => { for (const a of [.2, .8]) for (const e of [z - .165, z - .03]) axle(g, [[.034, 0, 1], [.034, .016, 1], [0, .016]], 9, 'z', x + w * a, y + .034, e); }); add(W, (g) => { panel(g, x + w * .3, y + h + .008, x + w * .49, y + h + .045, z - .03, .002, 0, 0); panel(g, x + w * .52, y + h + .008, x + w * .71, y + h + .045, z - .03, .002, 0, 0); }); return w + .04;
  };
  const SCREENS = ['screenA', 'laptop', 'tv', 'thread', 'patch'];
  // the same for an electronics shop
  const gadget = (T, x, y, z, H, r) => {
    const k = r(), add = (q, fn) => T[q].push(fn), c = [7, 8, 9, 2, 0][Math.floor(r() * 5)];
    if (k < .4) { const w = .16 + r() * .2, h = min(H, .16 + r() * .24), d = .18, q = c === 7 || c === 9 ? 8 : 7; add(c, (g) => rbox(g, x, y, z - d, x + w, y + h, z, 0, 0, { skip: [3, 5] })); add(q, (g) => { rbox(g, x + w * .2, y + h * .36, z, x + w * .8, y + h * .86, z + .004, .003, S.hi ? 1 : 0); panel(g, x + w * .1, y + h * .1, x + w * .55, y + h * .15, z, .001, 0, 0); }); if (S.hi) add(q === 8 ? 2 : 8, (g) => { const a = min(w * .2, h * .16); rbox(g, x + w * .5 - a, y + h * .61 - a, z + .003, x + w * .5 + a, y + h * .61 + a, z + .007, .003, 1); }); if (S.hi) add(q === 8 ? 7 : 9, (g) => { const a = min(w * .2, h * .16) * .8; panel(g, x + w * .5 - a, y + h * .61 - a * .3, x + w * .5 + a, y + h * .61 + a, z + .007, .0015, 0, 0); }); return w + .03; }
    if (k < .6) { const w = .26, h = .17, s = Math.floor(r() * 3); add(8, (g) => { const st = g.n; rbox(g, -w / 2, 0, -.006, w / 2, h, .006, .005, 1); g.move(st, { rx: -.22, x: x + w / 2, y: y + .012, z: z - .05 }); rbox(g, x + w * .35, y, z - .13, x + w * .65, y + .012, z - .02, .004, 1); }); T.scr.push([s, (g) => { const st = g.n; pic(g, w - .02, h - .02, 0, h / 2, .0068); g.move(st, { rx: -.22, x: x + w / 2, y: y + .012, z: z - .05 }); }]); return w + .06; }
    if (k < .76) { const R = .055, h = min(H, .16 + r() * .08); add(8, (g) => turn(g, [[R * .9, y, 1], [R, y + .008], [R, y + h - .012], [R * .88, y + h], [0, y + h - .004]], 14, { x: x + R, z: z - R - .02 })); T.lit.push((g) => turn(g, [[R + .001, y + h - .034], [R + .002, y + h - .03], [R + .001, y + h - .026]], 14, { x: x + R, z: z - R - .02 })); return R * 2 + .04; }
    if (k < .9) { const R = .075, m = x + R + .01, b = y + .2; if (H < .27) return .1; add(c === 8 ? 7 : c, (g) => { tube(g, Array.from({ length: S.hi ? 11 : 6 }, (_, i, n = S.hi ? 10 : 5) => { const a = PI * i / n; return [m + cos(a) * R, b + sin(a) * R * .9, z - .08]; }), .008, 6); for (const e of [-1, 1]) axle(g, [[.034, 0, 1], [.036, .012], [.026, .026], [0, .027]], 12, e > 0 ? '-x' : 'x', m + e * R * 1.05, b - .02, z - .08); }); add(8, (g) => { turn(g, [[.05, y, 1], [.05, y + .008], [.008, y + .014], [.007, b + R * .85], [0, b + R * .86]], 10, { x: m, z: z - .08 }); }); return R * 2 + .08; }
    add(8, (g) => { rbox(g, x, y, z - .09, x + .13, y + .085, z - .03, .012, 2); rbox(g, x + .035, y + .08, z - .08, x + .095, y + .105, z - .04, .006, 1); axle(g, [[.036, 0, 1], [.036, .05], [.03, .056, 1], [.026, .046], [0, .044]], 16, 'z', x + .065, y + .042, z - .032); }); add(9, (g) => rbox(g, x + .1, y + .084, z - .07, x + .12, y + .09, z - .05, .002, 0)); return .17;
  };
  const GEAR = TOYS.concat(['#f6f4ee', '#24272f', '#9aa1ad']);
  // a wall of shelves. what: 'books', 'toys' or 'tech'; c the wood; rows; both: open on both sides
  F.shelf = (L, w, h, d, o) => {
    const c = o.c || '#7a4b2a', m = o.m || 'pvWood', t = .03, base = .08, n = max(1, round(w / (o.bay || 1.3))), s = (w - t) / n, rows = o.rows || 5, rh = (h - base - t) / rows, sides = o.both ? [0, PI] : [0], dep = (o.both ? d / 2 : d) - .02, r = rng(o.seed || 7), zf = d / 2;
    L.add(m, c, (g) => {
      g.grain = 1; for (let i = 0; i <= n; i++) rbox(g, -w / 2 + i * s, 0, -d / 2, -w / 2 + i * s + t, h - .002, zf - (i % n ? .008 : 0), .004, S.hi ? 1 : 0, { skip: [3] }); g.grain = 0; rbox(g, -w / 2 - .0, h - t, -d / 2, w / 2, h, zf, .006, 1);
      for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) { const y = base + j * rh; rbox(g, -w / 2 + i * s + t, y - .024, -d / 2 + .004, -w / 2 + (i + 1) * s, y, zf - .012, 0, 0, { skip: j ? [0, 1] : [0, 1, 3] }); }
    }); L.add(m, tint(c, -.5), (g) => { const z = o.both ? 0 : -d / 2 + .008; rbox(g, -w / 2 + .01, base, z - .006, w / 2 - .01, h - t, z + .006, 0, 0, { skip: [0, 1, 2, 3] }); for (const e of o.both ? [-1, 1] : [1]) rbox(g, -w / 2 + .01, 0, e * (zf - .05), w / 2 - .01, base - .02, e * (zf - .04), 0, 0, { skip: [0, 1, 2, 3] }); });
    for (const ry of sides) {
      if (o.what === 'books') { const by = BOOKS.map(() => []); for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) books(L, -w / 2 + i * s + t, -w / 2 + (i + 1) * s, base + j * rh, rh - .024, zf - .012, min(dep - .02, .21), r, by); if (ry) by.forEach((B) => B.forEach((b) => { b.back = 1; })); const was = L.add; if (ry) L.add = function (a, b, fn, e) { return was.call(L, a, b, (g) => { fn(g); g.move(0, { ry }); }, Object.assign({}, e, { k: e && e.k ? (x, y, z, nx, ny, nz) => e.k(-x, y, -z, -nx, ny, -nz) : undefined })); }; putBooks(L, by); if (ry) delete L.add; continue; }
      const T = GEAR.map(() => []); T.scr = []; T.lit = []; const make = o.what === 'tech' ? gadget : toy;
      for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) { const x1 = -w / 2 + (i + 1) * s - .02; let x = -w / 2 + i * s + t + .03; while (x < x1 - .1) { const keep = [...T.map((q) => q.length), T.scr.length, T.lit.length], q = make(T, x, base + j * rh, zf - .03 - r() * .03, rh - .06, r); if (x + q > x1 + .03) { T.forEach((a, e) => { a.length = keep[e]; }); T.scr.length = keep[T.length]; T.lit.length = keep[T.length + 1]; break; } x += q + r() * .03 + (S.hi ? 0 : .06); } }
      const turnIt = (list) => (g) => { for (const f of list) f(g); if (ry) g.move(0, { ry }); };
      T.forEach((list, q) => { if (list.length) L.add('pvSatin', GEAR[q], turnIt(list), { flat: 1, k: (x, y, z, nx, ny) => (ny < -.5 ? .6 : abs(nx) > .8 ? .82 : 1) }); }); if (T.lit.length) L.add('pvLit', '#4fd8ff', turnIt(T.lit)); for (const [q, f] of T.scr) L.print(SCREENS[q], turnIt([f]), { m: 'pvScreen', flat: 1 });
    }
  };
  // a warehouse rack: a punched steel post, and a shelf (two beams with boards between them)
  F.post = (L, w, h, d, o) => { L.add('pvSatin', o.c || '#3b5f8f', (g) => { rbox(g, -w / 2, .012, -d / 2, w / 2, h, d / 2, .008, 1); rbox(g, -w / 2 - .02, 0, -d / 2 - .02, w / 2 + .02, .014, d / 2 + .02, .004, 1); }); if (S.hi) L.add('pvMatte', '#14233a', (g) => around(g, w, d, (W, D) => { for (let y = .14; y < h - .05; y += .15) for (const x of W > .09 ? [-.22, .22] : [0]) pic(g, .016, .032, x * W, y, D + .0008); })); };
  F.deck = (L, w, h, d, o) => {
    L.add('pvSatin', o.c || '#e07a2b', (g) => { for (const e of [-1, 1]) rbox(g, -w / 2, h - .055, e * (d / 2 - .022) - .022, w / 2, h, e * (d / 2 - .022) + .022, .006, 1); for (const e of [-1, 1]) rbox(g, e * (w / 2 - .02) - .02, h - .05, -d / 2 + .04, e * (w / 2 - .02) + .02, h - .004, d / 2 - .04, 0, 0, { skip: [4, 5] }); });
    L.add('pvWood', '#d2ae7c', (g) => { const n = max(1, round(w / 1.2)), s = (w - .08) / n; for (let i = 0; i < n; i++) rbox(g, -w / 2 + .04 + i * s + .002, h - .03, -d / 2 + .042, -w / 2 + .04 + (i + 1) * s - .002, h - .004, d / 2 - .042, 0, 0, { skip: [0, 1, 4, 5] }); });
  };
  // a rack of computers, open (well, glazed) front and back
  F.server = (L, w, h, d) => {
    const n = max(1, round(w / .65)), s = w / n, u = S.hi ? 15 : 8, y0 = .1, q = (h - .16) / u, r = rng(4), lit = [[], [], []];
    L.add('pvSatin', '#1c1f27', (g) => { rbox(g, -w / 2, 0, -d / 2 + .03, w / 2, h, d / 2 - .03, .006, 1, { skip: [3] }); for (const e of [0, PI]) { const st = g.n; for (let i = 0; i < n; i++) { const st2 = g.n; rim(g, s - .07, h - .11, h / 2 - .01, d / 2 - .031, .03, .032); g.move(st2, { x: -w / 2 + (i + .5) * s }); } if (e) g.move(st, { ry: e }); } });
    L.add('pvSatin', '#3a404d', (g) => { for (const e of [0, PI]) { const st = g.n; for (let i = 0; i < n; i++) for (let j = 0; j < u; j++) { const x = -w / 2 + i * s, a = x + .045, b = x + s - .045, y = y0 + j * q; if ((i * 5 + j * 3 + (e ? 2 : 0)) % 11 === 0) continue; panel(g, a, y + .004, b, y + q - .004, d / 2 - .03, .012, 0, 0); } if (e) g.move(st, { ry: e }); } }, { flat: 1 });
    for (const e of [0, PI]) for (let i = 0; i < n; i++) for (let j = 0; j < u; j++) { if ((i * 5 + j * 3 + (e ? 2 : 0)) % 11 === 0) continue; const x = -w / 2 + i * s + .07, y = y0 + (j + .5) * q; for (let k = 0; k < (S.hi ? 4 : 2); k++) lit[r() < .7 ? 0 : r() < .5 ? 1 : 2].push([e, x + k * .035, y + q * .12, .016, .012]); if (j % 3 === 1) lit[2].push([e, x + s * .5, y, .15, .012]); }
    lit.forEach((B, k) => L.add('pvLit', ['#3cff8f', '#ffd23f', '#3ec6ff'][k], (g) => { for (const e of [0, PI]) { const st = g.n; for (const b of B) if (b[0] === e) pic(g, b[3], b[4], b[1], b[2], d / 2 - .0165); if (e) g.move(st, { ry: e }); } }));
    if (S.hi) L.add('pvMatte', '#0c0e12', (g) => { for (const e of [0, PI]) { const st = g.n; for (let i = 0; i < n; i++) for (let j = 0; j < u; j++) if ((i * 5 + j * 3 + (e ? 2 : 0)) % 11 && (i + j) % 3) for (let k = 0; k < 3; k++) pic(g, .2, .008, -w / 2 + (i + .64) * s, y0 + (j + .3 + k * .2) * q, d / 2 - .0172); if (e) g.move(st, { ry: e }); } });
  };
  F.locker = (L, w, h, d, o) => {
    const c = o.c || '#5b7bd5', z = d / 2 - .02; L.add('pvSatin', tint(c, -.15), (g) => { rbox(g, -w / 2 + .001, .06, -d / 2, w / 2 - .001, h, z, .006, 1); }); L.add('pvMatte', '#22283a', (g) => { rbox(g, -w / 2 + .01, 0, -d / 2, w / 2 - .01, .06, z - .03, 0, 0, { skip: [2, 3] }); });
    L.add('pvSatin', c, (g) => { panel(g, -w / 2 + .018, .08, w / 2 - .018, h - .02, z, .018, .03, .006); }); L.add('pvMatte', tint(c, -.6), (g) => { for (const y of [.3, h - .3]) for (let i = 0; i < 5; i++) panel(g, -w * .22, y + i * .03, w * .22, y + i * .03 + .01, z + .0125, .001, 0, 0); });
    L.add('pvMetal', '#ccd2da', (g) => { rbox(g, w * .3 - .018, h * .5 - .07, z + .012, w * .3 + .018, h * .5 + .07, z + .02, .006, 1); rbox(g, w * .3 - .006, h * .5 - .03, z + .018, w * .3 + .006, h * .5 + .045, z + .036, .004, 1); panel(g, -.05, h - .115, .05, h - .075, z + .012, .003, 0, 0); });
  };

  // ---------- the house ----------
  F.bed = (L, w, h, d, o) => {
    const c = o.c || '#8b5a33', fr = o.frame || .45, mt = o.top || .62, z1 = d / 2, m = z1 - d, wear = o.quilt || 'pvPlaid', q0 = m + d * (o.fold || .37);
    block(L, w, fr, d - .1, { c, front: 'drawers', side: 'drawers', back: 'none', rows: 1, dw: 1.05, t: 0, kick: .08, lip: 0, hc: '#c9a24a' }); for (const b of L.by.values()) if (!b.bed) { b.bed = 1; for (let i = 2; i < b.p.length; i += 3) b.p[i] += .05; }
    if (h > mt) L.add('pvWood', c, (g) => { const st = g.n, N = S.hi ? 14 : 6, out = [[-w / 2, 0], [w / 2, 0]]; for (let i = N; i >= 0; i--) { const x = lerp(-w / 2, w / 2, i / N); out.push([x, h - .1 + .1 * Math.pow(cos((i / N - .5) * PI), .6)]); } slab(g, out, front(m), .1, .012, .004); g.grain = 1; for (let i = 0; i < 3; i++) { const a = -w / 2 + .1 + i * (w - .2) / 3; panel(g, a + .02, mt - .05, a + (w - .2) / 3 - .02, h - .15, m + .1, .012, .03, .006); } g.move(st, {}); });
    L.add('pvCloth', '#f5f1e8', (g) => rbox(g, -w / 2 + .04, fr - .005, m + (h > mt ? .1 : .03), w / 2 - .04, mt, z1 - .04, .045, 3, { crown: [0, .004, 0], stand: 1 }), { flat: 1 });
    // the quilt: over the top and down both sides and the foot, a little rumpled, its top edge turned back
    const T = mt + .02, drop = min(.24, mt - .3), W = w / 2 + .012, Z = z1 + .01, path = (u) => { const a = drop + .05, l = W * 2 + a * 2, s = u * l; if (s < a) return [-W, T - a + s]; if (s > l - a) return [W, T - (s - (l - a))]; return [-W + (s - a), T]; }, soft = (x, y) => { const e = .05, dx = max(0, abs(x) - (W - e)), dy = T - y; if (dx > 0 && dy < e) { const k = Math.hypot(dx, e - dy) || 1; return [Math.sign(x) * (W - e + dx / k * e), T - e + (e - dy) / k * e]; } return [x, y]; };
    L.add(wear, o.qc || '#ffffff', (g) => sheet(g, 22, 12, (u, v) => { let [x, y] = path(1 - u); [x, y] = soft(x, y); let z = lerp(Z, q0, v); const hang = smooth(T - .02, T - drop, y); x += Math.sign(x) * hang * .014 * sin(z * 17); y += (1 - hang) * (.006 * sin(x * 7 + z * 3) * cos(z * 5) + .004); if (v < .08) y = min(y, T - .02); return [x, y, z]; }, .02, { lo: .6 }), { flat: 1, k: (x, y, z) => .8 + .2 * smooth(T - drop, T, y) });
    L.add(wear, o.qc || '#ffffff', (g) => sheet(g, 12, 6, (u, v) => [lerp(-W + .02, W - .02, u) + 0, T + .012 - v * (drop + .02) + .006 * sin(u * 19) * v - .02 * smooth(.25, 0, v) , Z + .012 * smooth(0, .25, v) - .035 * smooth(.25, 0, v)], .014, { lo: .6 }), { flat: 1, k: (x, y) => .78 + .2 * smooth(T - drop, T, y) });
    L.add('pvCloth', o.sheet || '#ffffff', (g) => rbox(g, -W + .01, T + .002, q0 - .02, W - .01, T + .026, q0 + .2, .012, 3, { crown: [0, .004, 0] }), { flat: 1 });
  };
  F.fridge = (L, w, h, d) => {
    const c = '#e9edf1', z = d / 2 - .075, s = h * .36; L.add('pvSatin', tint(c, -.1), (g) => rbox(g, -w / 2, .05, -d / 2, w / 2, h - .012, z, .012, 1)); L.add('pvMatte', '#2b2e35', (g) => { rbox(g, -w / 2 + .02, 0, -d / 2 + .02, w / 2 - .02, .06, z + .02, 0, 0); rbox(g, -w / 2 + .012, .06, z - .001, w / 2 - .012, h - .02, z + .012, 0, 0, { skip: [5] }); });
    L.add('pvGloss', c, (g) => { rbox(g, -w / 2, .06, z + .01, w / 2, h - s - .006, d / 2 - .022, .02, 3, { crown: [0, 0, .006] }); rbox(g, -w / 2, h - s + .006, z + .01, w / 2, h, d / 2 - .022, .02, 3, { crown: [0, 0, .006] }); });
    L.add('pvMetal', '#aeb4bd', (g) => { for (const [a, b] of [[.62, h - s - .06], [h - s + .06, h - .16]]) { tube(g, curve([[w * .36, a, d / 2 - .025], [w * .36, a + .02, d / 2 - .004], [w * .36, b - .02, d / 2 - .004], [w * .36, b, d / 2 - .025]], 3), .012, 8); } });
    const y = h - s - .3; [['#ffd23f', -.2, .1, .1, .06], ['#ff7a90', -.06, .16, .08, -.09], ['#7cc6ff', -.22, -.06, .09, -.04]].forEach(([q, x, b, e, a]) => L.add('pvMatte', q, (g) => { const st = g.n; panel(g, -e / 2, -e / 2, e / 2, e / 2, 0, .0025, 0, 0); g.move(st, { rz: a, x, y: y + b, z: d / 2 - .0165 }); })); L.add('pvSatin', '#d9443a', (g) => { for (const [x, b] of [[-.2, .14], [-.06, .19], [-.22, -.025]]) stud(g, x, y + b, d / 2 - .014, '+z', .011, .007, 9); });
  };
  // the car in the garage: a square-cut family saloon, nose toward +z. It fills the two boxes it stands in for (body .3 to 1.05, cab to 1.6)
  F.car = (L, w, h, d, o) => {
    const c = o.c || '#d23b3b', W = w / 2, N = d / 2, R = .335, ax = [-1.5, 1.5], sideways = (g, st) => g.move(st, { ry: -PI / 2 });   // outlines are drawn nose to the right (u = z, v = y), then turned
    const arch = (z) => { const o2 = [], n = S.hi ? 12 : 7; for (let i = n; i >= 0; i--) { const a = i / n * PI; o2.push([z + cos(PI - a) * -.4, max(.27, R + sin(a) * .4)]); } return o2; };
    const under = [[-N + .06, .3], ...arch(ax[0]).reverse().map((p) => p), ...arch(ax[1]).reverse(), [N - .08, .3]], order = (a) => a.sort((p, q) => 0);
    const body = order([[-N + .05, .27], ...arch(ax[0]).sort((p, q) => p[0] - q[0]), ...arch(ax[1]).sort((p, q) => p[0] - q[0]), [N - .07, .27], [N - .005, .4], [N, .74], [N - .05, .94], [N - .16, .985], [1.12, 1.045], [-1.32, 1.05], [-N + .1, 1.02], [-N + .012, .96], [-N, .5]]);
    // the body: one solid cut along that outline, narrowed a little at nose, tail and shoulder
    const shape = (p) => { const e = abs(p[0]) > W - .1 ? 1 : .94, k = 1 - .075 * smooth(1.65, N, abs(p[2])) - .03 * smooth(.72, 1.05, p[1]) - .05 * smooth(.42, .27, p[1]); p[0] *= k; return e; };
    L.add('pvGloss', c, (g) => { const st = g.n; slab(g, body, front(-W), w, .035, .035); sideways(g, st); const P = g.P, p = [0, 0, 0]; for (let i = st * 3; i < P.length; i += 3) { p[0] = P[i]; p[1] = P[i + 1]; p[2] = P[i + 2]; shape(p); P[i] = p[0]; } if (S.hi) for (const z of ax) for (const e of [-1, 1]) { const q = Array.from({ length: 13 }, (_, i) => { const a = i / 12 * PI; return [e * (W - .008), max(.3, R + sin(a) * .415), z + cos(a) * .415]; }); tube(g, q, .02, 6); } });
    // the cab: glass, with a roof and pillars in the body colour
    const cab = [[-1.3, 1.03], [1.2, 1.03], [.82, 1.56], [.74, 1.585], [-.98, 1.585], [-1.06, 1.56]], in2 = (g, st, a) => { sideways(g, st); const P = g.P; for (let i = st * 3; i < P.length; i += 3) P[i] *= 1 - .13 * smooth(1.03, 1.6, P[i + 1]) - (a || 0); };
    L.add('pvGloss', '#1a222c', (g) => { const st = g.n; slab(g, cab, front(-.8), 1.6, .02, .02); in2(g, st); });
    L.add('pvGloss', c, (g) => {
      let st = g.n; slab(g, [[-1.07, 1.545], [.83, 1.545], [.76, 1.592], [.6, 1.6], [-.84, 1.6], [-1, 1.592]], front(-.815), 1.63, .03, .03); in2(g, st);
      for (const e of [-1, 1]) for (const [a, b, t] of [[1.22, .8, .05], [.02, -.02, .06], [-1.33, -1.05, .12]]) { st = g.n; sweep(g, [[e * .805, 1.03, a], [e * .7, 1.57, b]], S.barSec(.03, t, .006), { side: [1, 0, 0] }); }
      for (const e of [-1, 1]) rbox(g, e * (W + .03) - .07, 1.03, .86, e * (W + .03) + .07, 1.13, .96, .025, 2);
    });
    L.add('pvMatte', '#17181c', (g) => {   // wheel wells, sills, bumpers' rubber, the lines round the doors
      for (const z of ax) for (const e of [-1, 1]) { const st = g.n; turn(g, [[.4, -.3, 1], [.4, .0, 1]].concat([[0, 0]]), 20); g.move(st, { rz: -e * PI / 2, x: e * (W - .16), y: R, z }); } rbox(g, -W + .12, .24, -N + .14, W - .12, .32, N - .14, 0, 0);
      const ln = (y0, z0, y1, z1, t) => { for (const e of [-1, 1]) { const x = e * (W * (1 - .03 * smooth(.72, 1.05, (y0 + y1) / 2)) + .0008), q = [[x, y0, z0 - t], [x, y0, z0 + t], [x, y1, z1 + t], [x, y1, z1 - t]].map((p) => g.v(p[0], p[1], p[2], e, 0, 0)); if (e > 0) g.q(q[1], q[0], q[3], q[2]); else g.q(...q); } }; for (const [a, b] of [[1, .93], [.0, .0], [-.98, -1.02]]) { ln(.42, a, .74, b, .004); ln(.74, b, 1.02, b, .004); }
      for (const [z, e] of [[N, 1], [-N, -1]]) rbox(g, -W * .86, .43, z - e * .06, W * .86, .56, z + e * .012, .012, 2);
    });
    L.add('pvMetal', '#c7ccd4', (g) => {   // door handles, grille, window line, wheels
      for (const e of [-1, 1]) { for (const z of [.12, -.86]) rbox(g, e * (W * .985) - .012, .86, z, e * (W * .985) + .016, .885, z + .15, .006, 1); rbox(g, e * (W * .955) - .012, 1.035, -1.32, e * (W * .955) + .004, 1.05, 1.18, .003, 1); }
      rbox(g, -.5, .62, N - .06, .5, .8, N + .006, .012, 2); for (const z of ax) for (const e of [-1, 1]) { let st = g.n; turn(g, [[.215, 0, 1], [.222, .012], [.205, .02], [.19, .006], [.075, .012], [.06, .022], [0, .024]], 22); for (let k = 0; k < 5; k++) { const a = k / 5 * TAU, s2 = g.n; rbox(g, -.028, .002, .05, .028, .02, .2, .006, 1); g.move(s2, { ry: a }); } g.move(st, { rz: -e * PI / 2, x: e * (W + .04), y: R, z }); }
    });
    L.add('pvMatte', '#0e0f12', (g) => { for (let i = 0; i < 5; i++) rbox(g, -.47, .642 + i * .03, N + .003, .47, .656 + i * .03, N + .0075, 0, 0, { skip: [0, 1, 2, 3, 5] }); for (const z of ax) for (const e of [-1, 1]) for (let k = 0; k < 5; k++) { const a = (k + .5) / 5 * TAU, st = g.n; turn(g, [[.045, 0, 1], [0, .003]], 8, { x: sin(a) * .14, z: cos(a) * .14 }); g.move(st, { rz: -e * PI / 2, x: e * (W + .051), y: R, z }); } });
    L.add('pvMatte', '#1b1c20', (g) => { for (const z of ax) for (const e of [-1, 1]) { const st = g.n; turn(g, [[.2, -.2, 1], [.3, -.2], [.33, -.17], [R, -.13], [R, -.03], [.325, 0], [.29, .014], [.225, .012], [.2, .004, 1]], 26); g.move(st, { rz: -e * PI / 2, x: e * (W + .036), y: R, z }); } });
    L.add('pvGlow', '#fff6dc', (g) => { for (const e of [-1, 1]) rbox(g, e * .7 - .16, .64, N - .06, e * .7 + .16, .8, N + .004, .02, 2); }); L.add('pvGloss', '#b01f22', (g) => { for (const e of [-1, 1]) rbox(g, e * .68 - .16, .68, -N - .006, e * .68 + .16, .86, -N + .06, .015, 2); }); L.add('pvGloss', '#ff9a2b', (g) => { for (const e of [-1, 1]) { rbox(g, e * .68 - .16, .63, -N - .005, e * .68 + .16, .672, -N + .05, .008, 1); rbox(g, e * .7 - .16, .6, N - .05, e * .7 + .16, .634, N + .003, .008, 1); } });
    L.add('pvSatin', '#f3f1e8', (g) => { rbox(g, -.26, .45, N + .008, .26, .55, N + .016, .004, 1); rbox(g, -.26, .68, -N - .008, .26, .79, -N + .02, .004, 1); }); L.add('pvSatin', '#2c4f8f', (g) => { for (let i = 0; i < 6; i++) { const x = -.2 + i * .072 + (i > 2 ? .03 : 0); rbox(g, x, .47, N + .015, x + .038, .53, N + .0175, 0, 0, { skip: [0, 1, 2, 3, 5] }); rbox(g, x, .705, -N - .0095, x + .038, .765, -N - .007, 0, 0, { skip: [0, 1, 2, 3, 4] }); } });
  };

  // ---------- the mall ----------
  F.kiosk = (L, w, h, d) => {
    block(L, w, h, d, { c: '#17b094', m: 'pvSatin', front: 'slats', side: 'slats', back: 'slats', sw: .11, ft: .016, t: .045, lip: .03, tm: 'pvStone', tc: '#f8f5ee', kick: .14, kc: '#3a2a1c' }); L.add('pvMetal', '#d9b25a', (g) => around(g, w, d, (W, D) => { for (const y of [.15, h - .085]) rbox(g, -W / 2 + .025, y, D - .034, W / 2 - .025, y + .022, D - .014, .005, 1); }));
    L.add('pvWood', '#7a5033', (g) => { for (const e of [-1, 1]) for (const x of [-w / 2 + .42, w / 2 - .42]) { let st = g.n; turn(g, [[.17, 0, 1], [.2, 0, 1], [.2, .03, 1], [.17, .03, 1], [.17, 0, 1]], 20); for (let k = 0; k < 4; k++) { const s2 = g.n; rbox(g, -.012, .006, -.175, .012, .022, .175, 0, 0); g.move(s2, { ry: k / 4 * PI }); } turn(g, [[.04, 0, 1], [.04, .036], [0, .044]], 10); g.move(st, { rx: e * PI / 2, x, y: .2, z: e * (d / 2 - .02) }); } });
  };
  // a cloth awning that slopes toward +z (o.hip: both ways, like a stall's roof), striped, with a scalloped edge
  F.awning = (L, w, h, d, o) => {
    const A = o.a || '#ff7a1a', B = o.b || '#fff8ec', n = round(w / .4) | 1, s = w / n, rise = o.hip ? .3 : h, z0 = o.hip ? 0 : -d / 2, z1 = d / 2, sag = (t) => t * (1 - t) * .12, val = .17;
    for (const [c, odd] of [[A, 0], [B, 1]]) L.add('pvCloth', c, (g) => { for (const ry of o.hip ? [0, PI] : [0]) { const st = g.n; for (let i = odd; i < n; i += 2) { const x0 = -w / 2 + i * s, x1 = x0 + s; sheet(g, 1, S.hi ? 4 : 2, (u, v) => [lerp(x0, x1, u), lerp(.02, rise, v) - sag(v), lerp(z1, z0, v)], .012, { lo: 1 }); const e = S.hi ? 6 : 3, a = []; for (let k = 0; k <= e; k++) { const q = k / e * PI; a.push([(x0 + x1) / 2 - cos(q) * s / 2, .02 - val + .07 - sin(q) * .07]); } a.push([x1, .03], [x0, .03]); slab(g, a, front(z1 - .004), .01, 0, 0); } if (ry) g.move(st, { ry }); } }, { flat: 1, k: (x, y, z, nx, ny) => (ny < -.4 ? .72 : 1) });
    L.add('pvMetal', '#b9bfc8', (g) => { if (o.hip) { for (const e of [-1, 1]) { tube(g, [[e * (w / 2 - .02), .012, -d / 2], [e * (w / 2 - .02), rise - .02, 0], [e * (w / 2 - .02), .012, d / 2]], .016, 6); tube(g, [[-w / 2, .012, e * (d / 2 - .02)], [w / 2, .012, e * (d / 2 - .02)]], .014, 6); } tube(g, [[-w / 2, rise - .02, 0], [w / 2, rise - .02, 0]], .016, 6); } else { tube(g, [[-w / 2, .0, z1 - .03], [w / 2, .0, z1 - .03]], .02, 6); for (let i = 0; i <= 3; i++) tube(g, [[lerp(-w / 2 + .1, w / 2 - .1, i / 3), -.35, z0], [lerp(-w / 2 + .1, w / 2 - .1, i / 3), .0, z1 - .03]], .016, 6); } });
  };
  F.pole = (L, w, h, d) => { L.add('pvMetal', '#c3c8cf', (g) => turn(g, [[w * .9, 0, 1], [w * .9, .012], [w * .5, .03], [w * .42, .05], [w * .42, h]], 12)); };
  // a stone trough of plants. fill: 'mulch' (bark chips) or 'bed' (low leaves)
  const GREEN = ['#4f9443', '#5fae4f', '#3f7d3a', '#75bf5c'];
  const greens = (L, list, len, w, r, pal) => { pal = pal || GREEN; const by = pal.map(() => []); for (const p of list) by[Math.floor(r() * 4)].push(p); by.forEach((q, i) => { if (q.length) L.add('pvLeaf', pal[i], (g) => { for (const [x, y, z, dx, dy, dz, k] of q) S.leaf(g, [x, y, z], [dx, dy, dz], len * (k || 1), w * (k || 1), .35, r, { twist: (r() - .5) * .8 }); }, { flat: 1, k: (x, y, z, a, b, c2) => .9 }); }); };
  F.planter = (L, w, h, d, o) => {
    const c = o.c || '#7b808a', R = .07, y = h - .035, r = rng(o.seed || 5), nx = max(4, round(w / .22)), nz = max(3, round(d / .22));
    if (o.wood) { L.add('pvWood', c, (g) => { around(g, w, d, (W, D) => { const n = max(1, Math.floor(h / .14)); for (let i = 0; i < n; i++) rbox(g, -W / 2 + .001, i * h / n + .002, D - .05, W / 2 - .001, (i + 1) * h / n - .003, D, .007, 1); }); }); L.add('pvWood', tint(c, -.2), (g) => { for (const [x, z] of four(w - .09, d - .09)) rbox(g, x - .045, 0, z - .045, x + .045, h + .02, z + .045, .008, 1); }); }
    else L.add('pvStone', c, (g) => { around(g, w, d, (W, D) => { const p = [[W / 2 - .03, 0, D - .03], [W / 2, .07, D], [W / 2 - .012, h - .1, D - .012], [W / 2, h - .085, D], [W / 2, h - .008, D], [W / 2 - .01, h, D - .01], [W / 2 - R, h, D - R], [W / 2 - R, h - .06, D - R]]; for (let i = 0; i < p.length - 1; i++) { const [a, b, z] = p[i], [a2, b2, z2] = p[i + 1], l = Math.hypot(b2 - b, z2 - z) || 1, n = [0, -(z2 - z) / l, (b2 - b) / l]; g.q(g.v(-a, b, z, ...n), g.v(a, b, z, ...n), g.v(a2, b2, z2, ...n), g.v(-a2, b2, z2, ...n)); } }); });
    const soil = o.fill === 'bed' ? '#3f5e2f' : '#5c4130'; L.add('pvStone', soil, (g) => { const st = g.n, a = w / 2 - R * .8, b = d / 2 - R * .8; for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) { const x = lerp(-a, a, i / nx), z = lerp(-b, b, j / nz), e = 1 - Math.pow(max(abs(x) / a, abs(z) / b), 4); g.v(x, y + (.03 + .016 * lump(x * 2, 0, z * 3)) * e, z, 0, 1, 0); } for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const q = st + i * (nz + 1) + j; g.q(q, q + 1, q + nz + 2, q + nz + 1); } g.soft(st); }, { flat: 1 });
    const A = w - R * 2 - .1, B = d - R * 2 - .1, N = round(A * B * (S.hi ? 34 : 6)); if (o.fill === 'bed') { const P = []; for (let i = 0; i < N * 2.2; i++) { const x = (r() - .5) * A, z = (r() - .5) * B, t = r() * TAU; P.push([x, y + .015, z, sin(t) * .8, .5 + r() * .6, cos(t) * .8, .8 + r() * .5]); } greens(L, P, .13, .055, r); }
    else for (const c2 of ['#7a5638', '#8c6846', '#4a3222']) L.add('pvMatte', c2, (g) => { for (let i = 0; i < N * .5; i++) { const st = g.n, s = .02 + r() * .025; rbox(g, -s, 0, -s * .45, s, .009, s * .45, 0, 0, { skip: [3] }); g.move(st, { rx: (r() - .5) * .5, ry: r() * PI, rz: (r() - .5) * .5, x: (r() - .5) * A, y: y + .024, z: (r() - .5) * B }); } }, { flat: 1 });
  };
  F.plinth = (L, w, h, d, o) => L.add('pvStone', o.c || '#e4dfd4', (g) => { rbox(g, -w / 2, 0, -d / 2, w / 2, h * .62, d / 2, .006, 1, { stand: 1 }); rbox(g, -w / 2 + .02, h * .6, -d / 2 + .02, w / 2 - .02, h, d / 2 - .02, .018, 2, { stand: 1 }); });
  // the fountain: a round basin with a rolled rim and a stepped column with two bowls, water running down it (the pool itself is index.html's)
  F.fountain = (L, w, h) => {
    const R = w / 2; L.add('pvStone', '#e0dacd', (g) => { turn(g, [[R - .02, 0, 1], [R, .02], [R, .09], [R - .04, .13], [R - .1, .16], [R - .115, .4], [R - .09, .44], [R - .03, .47], [R - .01, .52], [R - .02, .58], [R - .07, .605], [R - .24, .605], [R - .3, .58], [R - .31, .4, 1]], S.hi ? 64 : 36);
      turn(g, [[.42, .4], [.42, .66], [.38, .7], [.28, .73], [.2, .8], [.17, .95], [.2, 1.02], [.16, 1.05], [.24, 1.1], [.42, 1.17], [.45, 1.21], [.43, 1.23], [.38, 1.21], [.2, 1.19], [.12, 1.22], [.09, 1.35], [.1, 1.5], [.08, 1.53], [.15, 1.58], [.27, 1.64], [.285, 1.675], [.265, 1.69], [.22, 1.67], [.06, 1.66], [.05, 1.76], [.07, 1.8], [.075, 1.86], [.05, 1.92], [0, 1.95]], 28); });
    L.add('pvGloss', '#a8dcf0', (g) => { turn(g, [[.4, 1.215], [0, 1.218]], 24); turn(g, [[.24, 1.68], [0, 1.682]], 20); for (const [r0, y0, r1, y1, n] of [[.275, 1.685, .36, 1.22, 8], [.44, 1.225, .72, .635, 12]]) for (let k = 0; k < n; k++) { const a = (k + .5) / n * TAU, p = []; for (let i = 0; i <= 5; i++) { const t = i / 5, q = lerp(r0, r1, Math.pow(t, .75)); p.push([sin(a) * q, lerp(y0 + .012, y1, t * t), cos(a) * q]); } tube(g, p, .011, 5, { size: (t) => [lerp(.8, 1.25, t), lerp(.8, 1.25, t)] }); } }, { flat: 1 });
    L.add('pvGloss', '#dff4fb', (g) => { for (let k = 0; k < 12; k++) { const a = (k + .5) / 12 * TAU; for (const q of [.05, .09]) turn(g, [[q - .008, .64], [q, .648], [q + .008, .64]], 10, { x: sin(a) * .72, z: cos(a) * .72 }); } }, { flat: 1 });
  };

  // ---------- outdoors ----------
  // boards nailed side by side to two rails, with a post every so often. o.at: how far along the fence this length starts
  F.fence = (L, w, h, d) => {
    const n = max(1, round(w / (S.hi ? .15 : .36))), s = w / n, top = h - .02, r = rng(round(w * 100) + round(h * 10));
    L.add('pvWood', '#efe7d8', (g) => { g.grain = 1; for (let i = 0; i < n; i++) { const a = -w / 2 + i * s + .004, b = a + s - .008, y = top - r() * .018, e = min(.035, s * .2), z = .028; const o = [[a, .03], [b, .03], [b, y - e], [b - e, y], [a + e, y], [a, y - e]]; for (const q of [1, -1]) { const v = o.map((p) => g.v(p[0], p[1], q * z, 0, 0, q)); for (const [x, y2, z2] of [[0, 1, 2], [0, 2, 5], [5, 2, 3], [5, 3, 4]]) if (q > 0) g.t(v[x], v[y2], v[z2]); else g.t(v[x], v[z2], v[y2]); } for (const [i0, i1, nx, ny] of [[2, 3, .7, .7], [3, 4, 0, 1], [4, 5, -.7, .7]]) g.q(g.v(o[i0][0], o[i0][1], z, nx, ny, 0), g.v(o[i0][0], o[i0][1], -z, nx, ny, 0), g.v(o[i1][0], o[i1][1], -z, nx, ny, 0), g.v(o[i1][0], o[i1][1], z, nx, ny, 0)); } g.grain = 0; }, { k: (x) => .93 + .07 * sin(Math.floor((x + w / 2) / s) * 2.4) });
    L.add('pvWood', '#cfc4b0', (g) => { for (const y of [h * .24, h * .76]) rbox(g, -w / 2, y - .04, -.06, w / 2, y + .04, .06, .006, S.hi ? 1 : 0, { skip: [0, 1] }); rbox(g, -w / 2, .03, -.004, w / 2, h - .08, .004, 0, 0, { skip: [0, 1, 2, 3] }); }, { k: .82 });
    L.add('pvWood', '#e6dcc9', (g) => { const m = max(1, round(w / 2.6)); g.grain = 1; for (let i = 0; i < m; i++) { const x = -w / 2 + (i + .5) * w / m; rbox(g, x - .055, 0, -.075, x + .055, h - .02, .075, .008, 1, { stand: 1 }); rbox(g, x - .07, h - .025, -.09, x + .07, h + .005, .09, .01, 1); const st = g.n; turn(g, [[.085, h + .005], [0, h + .045]], 4, { x }); void st; } });
  };
  // a clipped hedge: a lumpy block of leaves with single leaves standing out of it. o.at: where along the whole hedge this length starts; o.l, o.r: is this end open to see
  F.hedge = (L, w, h, d, o) => {
    const at = o.at || 0, nx = max(3, round(w / (S.hi ? .17 : .4))), q = S.hi ? 1 : 0, sec = [[d / 2 - .05, 0], [d / 2, .12], ...(q ? [[d / 2, h * .32]] : []), [d / 2, h * .55], ...(q ? [[d / 2, h * .8]] : []), [d / 2 - .03, h - .1], [d / 2 - .13, h - .01], ...(q ? [[d * .2, h]] : []), [0, h], ...(q ? [[-d * .2, h]] : []), [-d / 2 + .13, h - .01], [-d / 2 + .03, h - .1], ...(q ? [[-d / 2, h * .8]] : []), [-d / 2, h * .55], ...(q ? [[-d / 2, h * .32]] : []), [-d / 2, .12], [-d / 2 + .05, 0]], M = sec.length, r = rng(31 + round(at * 7));
    const put = (x, z, y, k) => { const e = .055 * lump(x + at, y * 1.3, z * 1.2) - .02, l = Math.hypot(z, y - h * .5) || 1; return [x, max(0, y + (y > .1 ? e * (y - h * .5) / l : 0)) * k + (1 - k) * h * .5, (z + e * z / l) * k]; };
    const X = []; if (o.l !== 0) X.push([-w / 2, 0], [-w / 2 + .005, .82], [-w / 2 + .07, .96]); for (let i = o.l !== 0 ? 1 : 0; i <= nx - (o.r !== 0 ? 1 : 0); i++) X.push([-w / 2 + i * w / nx, 1]); if (o.r !== 0) X.push([w / 2 - .07, .96], [w / 2 - .005, .82], [w / 2, 0]);
    L.add('pvHedge', '#ffffff', (g) => { const st = g.n; for (const [x, k] of X) for (const [z, y] of sec) { const p = put(x, z, y, k); g.v(p[0], p[1], p[2], 0, 0, 0); } for (let i = 0; i < X.length - 1; i++) for (let j = 0; j < M - 1; j++) { const a = st + i * M + j, b = a + M; g.q(a, b, b + 1, a + 1); } g.soft(st); }, { k: (x, y) => .62 + .42 * smooth(0, h, y) });
    const P = [], N = round(w * (S.hi ? 26 : 8)); for (let i = 0; i < N; i++) { const x = (r() - .5) * (w - .1), t = r(), a = (t < .5 ? (r() < .5 ? 1 : -1) * (PI * .5 - r() * .25) : (r() - .5) * 1.6), y = t < .5 ? h * (.25 + r() * .72) : h - .02, z = t < .5 ? Math.sign(a) * (d / 2 - .03) : (r() - .5) * (d - .2), b = (r() - .5) * 1.6; P.push([x, y, z, b, .5 + r() * .5, (t < .5 ? Math.sign(a) * .8 : (r() - .5)), .8 + r() * .5]); }
    greens(L, P, .12, .06, r, ['#4a8c4f', '#3b7d44', '#5a9c58', '#2f6b3a']);
  };
  // a round tree: a trunk that forks into the crown, and a crown of leafy lumps about r = 1.5 from its middle at y = 3.1
  F.tree = (L, w, h, d, o) => {
    const r = rng(o.seed || 3), K = [[0, .1, 0, 1.12], [.62, -.18, .3, .84], [-.6, -.1, .36, .86], [.1, -.22, -.68, .84], [-.42, .5, -.32, .78], [.46, .52, -.1, .74], [0, .62, .4, .7]];
    L.add('pvWood', '#80593a', (g) => { g.grain = 1; tube(g, curve([[0, 0, 0], [.02, .8, .01], [-.02, 1.6, -.01], [0, 2.5, 0]], 3), .17, 10, { size: (t) => { const k = 1.35 - .35 * smooth(0, .14, t) - .3 * t; return [k, k]; } }); for (const [a, b] of [[.3, .5], [2.4, .55], [4.3, .45]]) tube(g, curve([[0, 1.75, 0], [sin(a) * .22, 2.2, cos(a) * .22], [sin(a) * .8, 2.75, cos(a) * .8]], 3), .075, 7, { size: (t) => [1 - t * .5, 1 - t * .5] }); });
    L.add('pvHedge', '#ffffff', (g) => { for (const [x, y, z, R] of K) { const st = g.n, m = S.hi ? 12 : 7, n = S.hi ? 16 : 9; for (let i = 0; i <= m; i++) for (let j = 0; j <= n; j++) { const a = i / m * PI, t = (j % n) / n * TAU, p = [sin(a) * sin(t), cos(a), sin(a) * cos(t)], k = R * (1 + .075 * lump(p[0] * 1.6 + x, p[1] * 1.6 + y, p[2] * 1.6 + z)); g.v(x + p[0] * k, 3.1 + y + p[1] * k * .94, z + p[2] * k, 0, 0, 0); } for (let i = 0; i < m; i++) for (let j = 0; j < n; j++) { const q = st + i * (n + 1) + j; g.q(q, q + n + 1, q + n + 2, q + 1); } g.soft(st); } }, { flat: 1, k: (x, y) => .6 + .45 * smooth(1.9, 4.5, y) });
    const P = [], N = S.hi ? 420 : 130; for (let i = 0; i < N; i++) { const [x, y, z, R] = K[i % K.length], a = Math.acos(1 - 2 * r()), t = r() * TAU, p = [sin(a) * sin(t), cos(a), sin(a) * cos(t)], q = [x + p[0] * R, 3.1 + y + p[1] * R * .94, z + p[2] * R]; if (K.some((k) => k !== K[i % K.length] && Math.hypot(q[0] - k[0], q[1] - 3.1 - k[1], q[2] - k[2]) < k[3] * .97)) continue; P.push([...q, p[0] + (r() - .5) * .8, p[1] * .4 + .1, p[2] + (r() - .5) * .8, .8 + r() * .6]); }
    greens(L, P, .17, .085, r, ['#4a8c4f', '#3b7d44', '#68ab5e', '#2f6b3a']);
  };
  // a jungle thicket: a block of leaves with rounded, lumpy sides. o.sides: which of them can be seen, by compass (s e n w: +z +x -z -x), o.at: any number, so no two look the same
  F.thicket = (L, w, h, d, o) => {
    const at = o.at || 0, R = .16, r = rng(77 + round(at * 13)), q = S.hi ? .34 : .85, lo = [-w / 2, -1, -d / 2], hi = [w / 2, h, d / 2];
    const out = (p) => { const c = p.map((v, i) => clamp(v, lo[i] + R, hi[i] - R)), n = p.map((v, i) => v - c[i]), l = Math.hypot(...n) || 1, k = R + .075 * lump(p[0] * .8 + at, p[1] * .7, p[2] * .8 + at) - .02; return c.map((v, i) => v + n[i] / l * k); };
    const lines = (a, b) => { const m = max(1, round((b - a - R * 2) / q)), A = [a, a + R * .5]; for (let i = 0; i <= m; i++) A.push(a + R + (b - a - R * 2) * i / m); A.push(b - R * .5, b); return A; }, sides = o.sides || 'senw', leafs = [];
    L.add('pvBush', '#ffffff', (g) => { for (let s = 0; s < 4; s++) { if (sides.indexOf('senw'[s]) < 0) continue; const W = s % 2 ? d : w, D = (s % 2 ? w : d) / 2, X = lines(-W / 2, W / 2), Y = [0, h * .1].concat(lines(h * .1 - R, h).slice(3)), c = [1, 0, -1, 0][s], e = [0, 1, 0, -1][s], st = g.n;
      for (const x of X) for (const y of Y) { const p = out([x * c + D * e, y, D * c - x * e]); g.v(p[0], y ? p[1] : 0, p[2], 0, 0, 0); } for (let i = 0; i < X.length - 1; i++) for (let j = 0; j < Y.length - 1; j++) { const a = st + i * Y.length + j, b = a + Y.length; g.q(a, b, b + 1, a + 1); } g.soft(st);
      const N = round(W * h * (S.hi ? 7 : 1.6)); for (let i = 0; i < N; i++) { const x = (r() - .5) * (W - .2), y = .15 + r() * (h - .25), p = out([x * c + D * e, y, D * c - x * e]), b = (r() - .5) * 1.5; leafs.push([p[0], p[1], p[2], e * .8 + c * b, .35 - r() * .7, c * .8 - e * b, .7 + r() * .7]); } }
      const st = g.n, X = lines(-w / 2, w / 2), Z = lines(-d / 2, d / 2); for (const x of X) for (const z of Z) { const p = out([x, h, z]); g.v(p[0], p[1], p[2], 0, 1, 0); } for (let i = 0; i < X.length - 1; i++) for (let j = 0; j < Z.length - 1; j++) { const a = st + i * Z.length + j; g.q(a, a + 1, a + Z.length + 1, a + Z.length); } g.soft(st);
    }, { shift: at * .37, k: (x, y) => .6 + .42 * smooth(0, h * .8, y) }); greens(L, leafs, .27, .13, r, ['#3f8f46', '#57a850', '#357a40', '#6fbf58']);
  };
  // a ridge tent: w across, h high, d along the ridge, its door at +z
  F.tent = (L, w, h, d, o) => {
    const c = o.c || '#f0792a', W = w / 2, Z = d / 2, dk = tint(c, -.32), slope = (e) => (u, v) => { const t = e > 0 ? 1 - v : v, k = sin(t * PI) * .05 * (.6 + .4 * sin(u * PI)); return [e * (lerp(W, .02, e > 0 ? v : 1 - v) - k), lerp(.03, h, e > 0 ? v : 1 - v) - .06 * sin(u * PI) * (e > 0 ? v : 1 - v) - k * .6, e > 0 ? lerp(Z, -Z, u) : lerp(Z, -Z, u)]; };
    L.add('pvCloth', c, (g) => { sheet(g, 8, 6, slope(1), .02); sheet(g, 8, 6, slope(-1), .02); slab(g, [[-W + .02, .02], [W - .02, .02], [0, h - .01]], front(-Z + .01), .02, 0, 0); });
    L.add('pvCloth', tint(c, -.06), (g) => { const f = (a) => slab(g, a, front(Z - .035), .02, 0, 0); f([[-W + .02, .02], [-W * .34, .02], [-.0, h * .8], [0, h - .01]]); f([[W * .34, .02], [W - .02, .02], [0, h - .01], [0, h * .8]]); });
    L.add('pvMatte', '#2a2119', (g) => slab(g, [[-W * .36, .02], [W * .36, .02], [0, h * .82]], front(Z - .06), .01, 0, 0)); L.add('pvSatin', '#f3e9d6', (g) => { for (const e of [-1, 1]) tube(g, [[e * W * .345, .03, Z - .008], [0, h * .8, Z - .008]], .012, 5); });
    L.add('pvCloth', tint(c, .12), (g) => { for (const e of [-1, 1]) for (const y of [.42]) { const st = g.n; axle(g, [[.02, 0, 1], [.055, .02], [.055, .4], [.02, .42, 1]], 8, 'x', 0, 0, 0); g.move(st, { rz: e < 0 ? .95 : PI - .95, x: e * W * .42, y: y * .6, z: Z + .015 }); } });
    L.add('pvSatin', dk, (g) => { for (const e of [-1, 1]) for (const k of [0, .33, .67, 1]) { const f = slope(e), p = Array.from({ length: S.hi ? 7 : 4 }, (_, i, n = S.hi ? 6 : 3) => { const q = f(k * .98 + .01, i / n); return [q[0] + e * .012, q[1] + .008, q[2]]; }); tube(g, p, .013, 5); } tube(g, [[0, h + .005, -Z - .01], [0, h - .05, 0], [0, h + .005, Z + .01]].map((p) => [p[0], p[1] - .0, p[2]]), .022, 6); for (const e of [-1, 1]) { const st = g.n; rbox(g, -.0, .0, -Z, .035, .12, Z, .004, 1); g.move(st, { rz: e * .62, x: e * (W - .005) - (e > 0 ? .0 : .03), y: 0 }); } });
    L.add('pvMetal', '#b9bec6', (g) => { for (const e of [-1, 1]) { tube(g, [[0, 0, e * (Z + .03)], [0, h + .07, e * (Z + .03)]], .016, 7); for (const a of [-1, 1]) { const x = a * (W * .45), z = e * (Z + .5); turn(g, [[.009, 0], [.009, .1], [.02, .105], [.018, .12], [0, .122]], 6, { x, z }); } } }); L.add('pvSatin', '#f7f2e4', (g) => { for (const e of [-1, 1]) for (const a of [-1, 1]) tube(g, [[0, h + .04, e * (Z + .03)], [a * W * .45, .1, e * (Z + .5)]], .005, 4); });
  };
  F.slatbench = (L, w, h, d) => { L.add('pvWood', '#a8713f', (g) => { const n = 4, s = d / n; for (let i = 0; i < n; i++) rbox(g, -w / 2, h - .04, -d / 2 + i * s + .008, w / 2, h, -d / 2 + (i + 1) * s - .008, .01, 1); rbox(g, -w / 2 + .08, .1, -d / 2 + .05, w / 2 - .08, h - .06, d / 2 - .05, .006, 1); }); L.add('pvSatin', '#34373f', (g) => { const n = max(2, round(w / 1.4)); for (let i = 0; i < n; i++) { const x = lerp(-w / 2 + .12, w / 2 - .12, i / (n - 1)); rbox(g, x - .025, 0, -d / 2 + .02, x + .025, h - .04, d / 2 - .02, .006, 1); } }); };

  // ---------- on the walls and the ceiling: frames round the flat pictures that K.deco() hangs ----------
  // the picture is w by h with its middle at (0, h / 2) and its face at z = d / 2
  F.frame = (L, w, h, d, o) => {
    const z = -d / 2, y = h / 2, k = o.kind;
    if (k === 'win') {
      L.add('pvSatin', '#fbfaf5', (g) => { rim(g, w - .03, h - .03, y, z, d + .045, .1); rbox(g, -w / 2 - .14, -.1, z, w / 2 + .14, -.055, z + d + .11, .008, 1); rbox(g, -.022, .01, z + d - .01, .022, h - .01, z + d + .026, .005, 1, { skip: [2, 3, 5] }); rbox(g, -w / 2 + .01, y - .02, z + d - .01, w / 2 - .01, y + .02, z + d + .022, .005, 1, { skip: [0, 1, 5] }); }); return;
    }
    if (k === 'shop') { L.add('pvMetal', '#c9ced6', (g) => { rim(g, w - .02, h - .02, y, z, d + .05, .06); const n = max(1, round(w / 1.6)); for (let i = 1; i < n; i++) rbox(g, -w / 2 + i * w / n - .02, .01, z + d - .02, -w / 2 + i * w / n + .02, h - .01, z + d + .035, .006, 1, { skip: [2, 3, 5] }); }); L.add('pvSatin', '#5b6069', (g) => panel(g, -w / 2 - .06, -.5, w / 2 + .06, -.06, z, d + .02, .07, .012)); return; }
    if (k === 'tv') { L.add('pvGloss', '#111318', (g) => { rim(g, w - .01, h - .01, y, z + d - .035, .048, .022); rbox(g, -w * .3, h * .1, z - .02, w * .3, h * .7, z + .002, .01, 1); }); L.add('pvSatin', '#1d2026', (g) => { rbox(g, -.06, -.1, z - .03, .06, .02, z + .01, .006, 1); rbox(g, -.42, -.07 - .0, -.13, .42, -.052, .13, .006, 1); }); return; }
    if (k === 'board') { L.add('pvMetal', '#c3c8cf', (g) => { rim(g, w - .02, h - .02, y, z, d + .02, .035); rbox(g, -w * .3, -.045, z, w * .3, -.03, z + d + .09, .004, 1); }); [['#1f4fd1', -.3], ['#d12f2f', -.12], ['#1b1b1b', .1], ['#2a9d4f', .3]].forEach(([c, x]) => L.add('pvSatin', c, (g) => axle(g, [[.007, 0, 1], [.009, .01], [.009, .1], [.006, .125], [0, .126]], 8, 'x', x, -.021, z + d + .05))); return; }
    // a sign: a box with a rim, and lamps on bent arms over it
    const c = o.c || '#2b2f38'; L.add('pvSatin', c, (g) => rim(g, w - .03, h - .03, y, z, d + .075, .05)); if (o.lamps === 0) return; const n = max(2, round(w / 1.6)), A = (i) => -w / 2 + (i + .5) * w / n;
    L.add('pvMetal', '#c9a24a', (g) => { for (let i = 0; i < n; i++) { const x = A(i); tube(g, curve([[x, h - .02, z + .02], [x, h + .2, z + .1], [x, h + .24, z + .3], [x, h + .16, z + .42]], 4), .011, 6); const st = g.n; turn(g, [[.026, .05], [.03, .02], [.05, 0], [.095, -.07], [.098, -.078], [.09, -.075], [.045, -.004], [0, .0]], 14); g.move(st, { rx: .5, x, y: h + .15, z: z + .43 }); } }); L.add('pvLit', '#fff3cf', (g) => { for (let i = 0; i < n; i++) ball(g, A(i), h + .115, z + .405, .032, .032, .032, 9); });
  };
  F.troffer = (L, w, h, d) => L.add('pvSatin', '#f3f2ee', (g) => { const st = g.n; rim(g, w - .01, d - .01, 0, 0, .035, .05); g.move(st, { rx: PI / 2, y: h }); if (S.hi) for (const x of [-w / 6, w / 6]) rbox(g, x - .008, h - .022, -d / 2, x + .008, h, d / 2, 0, 0, { skip: [2, 4, 5] }); }, { flat: 1, k: 1.04 });

  // long things are drawn in lengths, so that only the lengths in view cost anything
  F.fence.cut = 6.5; F.hedge.cut = 5; F.shelf.cut = 5.3; F.kitchen.cut = 0;
  const made = new Map();
  return {
    F, has: (id) => !!F[id],
    make(id, w, h, d, o, hi) {
      const key = [id, w.toFixed(3), h.toFixed(3), d.toFixed(3), JSON.stringify(o || 0), hi ? 1 : 0].join(); if (made.has(key)) return made.get(key);
      const was = S.hi; S.hi = !!hi; const L = new Look(o && o.off ? -1 : .12); try { F[id](L, w, h, d, Object.assign({}, o)); } finally { S.hi = was; }
      const out = [...L.by].map(([k, b]) => ({ k, b })); made.set(key, out); return out;
    },
    clear() { made.clear(); },
  };
};
