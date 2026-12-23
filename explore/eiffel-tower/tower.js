/*
 * Explore: the Eiffel Tower (see explore/ in README.md). Built from the figures in Gustave Eiffel's own book about it, "La tour de
 * trois cents mètres" (1900): how high each floor and each panel of the legs is, how wide the legs are and how they lean, how
 * the girders cross. Where the book says nothing, how it looks in photographs decided. Runs in the Web Worker.
 *
 * The tower stands square on the map: x runs to the north-east, y north-west to the river, and a third number is the height.
 * One leg and one side are worked out and then turned to make the others: k counts quarter turns.
 */
(function (G) {
  'use strict';
  const EX = G.EX, K = G.ASKit, P = EX.parts, L = EX.landmarks, PI = Math.PI, Z = 1.6; L.extra = L.extra || [];

  /* ---------- the outline ---------- */
  const E1 = 57.63, E2 = 115.73, E3 = 276.13, FOOT = 4.57;
  // half the width of the tower at height h, measured to the middle of its outer uprights: straight to the first floor, then curving in
  const CURVE = (() => { const t = []; let w = 30.75, h = 57; while (h < 115.7) { t.push([h, w]); w -= (0.345 - 0.185 * (h - 57) / 58.7) * 0.5; h += 0.5; } while (h < 300) { t.push([h, w]); w -= (0.0488 + 0.0842 * Math.exp(-(h - 115.7) / 39.5)) * 0.5; h += 0.5; } return t; })();
  const lerp = (t, h) => { let i = 1; while (i < t.length - 1 && t[i][0] < h) i++; const [a, u] = t[i - 1], [b, v] = t[i]; return u + (v - u) * Math.max(0, Math.min(1, (h - a) / (b - a))); };
  const O = h => h <= 48.5 ? 56.2 - 0.5025 * (h - 4.5) : h <= 55.5 ? 34.1 - 0.393 * (h - 48.5) : h <= 57 ? 31.35 - 0.4 * (h - 55.5) : Math.max(5, lerp(CURVE, h));
  // how wide a leg is between its uprights; above JOIN the four have grown together
  const JOIN = 192, LEG = h => lerp([[0, 15], [57, 15], [100.2, 11.32], [115.7, 10.41], [125, 10.2], [150, 8.9], [170, 8.0], [JOIN, O(JOIN)]], h), IN = h => Math.max(0, O(h) - LEG(h));
  const UP = h => h < 57 ? 0.84 : h < 116 ? 0.76 : h < 192 ? 0.62 : 0.5;      // the uprights themselves
  // the levels where the crosses meet the uprights
  const LOW = [FOOT, 15.57, 26.57, 37.57, 48.2], MID = [58.2, 68.9, 79.9, 90.9, 101.0, 110.7], HIGH = (() => { const o = [115.9]; let h = 115.9; for (let i = 0; i < 24; i++) { const s = 11.3 - (11.3 - 5.6) * i / 20; h += Math.max(5.4, s); if (h > 266) break; o.push(h); } o.push(268.2); return o; })();

  /* ---------- paint ---------- */
  // the yellow-brown of the coat begun in 2019, as Eiffel had it in 1907; darker at the foot than at the top, so that it looks even against the sky
  const paint = h => { const k = 0.80 + 0.42 * Math.max(0, Math.min(1, h / 290)); return [0.362 * k, 0.224 * k, 0.108 * k]; }, DARK = [0.10, 0.055, 0.03];
  const turn = (k, p) => k === 0 ? p : k === 1 ? [-p[1], p[0], p[2]] : k === 2 ? [-p[0], -p[1], p[2]] : [p[1], -p[0], p[2]], w3 = (k, p) => { const q = turn(k, p); return [q[0], q[2], -q[1]]; };
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b, s) => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = a => Math.hypot(a[0], a[1], a[2]), unit = a => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], mid = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

  function Iron(T, name, k) {   // a pencil that draws iron in quarter turn k
    const b = T.cell(0, 0).b, own = T.cells[name] || (T.cells[name] = { w: new EX.Walls(), b: new K.Builder(T.detail) }), B = own.b, F = T.lace(0, 0, name), I = this; I.k = k; I.b = B; I.lace = F; I.T = T;
    // a flat plate, its rivets running along from a to d; both sides if two is set
    I.plate = (a, c, d, e, tn, key) => {
      const p = [a, c, d, e].map(q => w3(k, q)), u = sub(p[1], p[0]), v = sub(p[3], p[0]), n = unit(cross(u, v)), lu = len(u), lv = len(v), S = K.SIZES[key || 'rivet'] || 1; B.set(key || 'rivet'); B.tint(tn[0], tn[1], tn[2], tn.length > 3 ? tn[3] : key === 'pane' ? 0.05 : undefined); const uv = [[0, 0], [lu, 0], [lu, lv], [0, lv]];
      [0, 1, 2, 0, 2, 3].forEach(i => B.vert(p[i][0], p[i][1], p[i][2], n[0], n[1], n[2], uv[i][0] / S, uv[i][1] / S));
    };
    // a wall of glass n panes wide: after dark each pane glows a little differently, brighter near the ceiling lights
    I.glass = (a, c, d, e, n, tn) => {
      const mix = (u, v) => [0, 1, 2].map(i => (a[i] * (1 - u) + c[i] * u) * (1 - v) + (e[i] * (1 - u) + d[i] * u) * v), row = [[0, 0.012], [0.24, 0.02], [0.31, 0.034], [1, 0.062]];
      for (let i = 0; i < n; i++) { const g = 0.6 + 0.7 * ((i * 0.618 + a[0] * 0.37 + 90) % 1); for (let k = 0; k < 3; k++) { const p = mix(i / n, row[k][0]), q = mix((i + 1) / n, row[k][0]), r = mix((i + 1) / n, row[k + 1][0]), s = mix(i / n, row[k + 1][0]); I.plate(p, q, r, s, [...tn, g * (k === 1 ? 0.028 : (row[k][1] + row[k + 1][1]) / 2)], 'pane'); } }
    };
    I.both = (a, c, d, e, tn, key) => { I.plate(a, c, d, e, tn, key); I.plate(c, a, e, d, tn, key); };
    // an upright box from p to q, a wide at the foot and c at the head, its sides facing the map's axes
    I.post = (p, q, a, c, tn, key) => { const s = [[-1, -1], [1, -1], [1, 1], [-1, 1]], f = (o, w, i) => [o[0] + s[i][0] * w / 2, o[1] + s[i][1] * w / 2, o[2]]; for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; I.plate(f(p, a, i), f(p, a, j), f(q, c, j), f(q, c, i), tn, key); } };
    const axes = (p, q, n) => { const t = unit(sub(q, p)), m = unit(add(n, t, -dot(n, t))); return [t, m, cross(t, m)]; };
    // a solid bar from p to q, w across and d deep, d along n
    I.bar = (p, q, n, w, d, tn, key) => { const [, m, s] = axes(p, q, n), c = (o, i, j) => add(add(o, s, i * w / 2), m, j * d / 2), e = [[-1, 1], [1, 1], [1, -1], [-1, -1]]; for (let i = 0; i < 4; i++) { const u = e[i], v = e[(i + 1) % 4]; I.plate(c(p, ...v), c(p, ...u), c(q, ...u), c(q, ...v), tn, key); } };
    // a laced girder from p to q: four faces of crossed bars between angles, w across and d deep (0: a single face), d along n; sh: how thick its bars are, as a share of its width
    I.girder = (p, q, n, w, d, tn, sh, kind) => {
      const [, m, s] = axes(p, q, n), l = len(sub(q, p)), c = (o, i, j) => w3(k, add(add(o, s, i * w / 2), m, j * d / 2)), g = (a, e, w_, u) => F.face(c(p, ...a), c(p, ...e), c(q, ...e), c(q, ...a), 0, 0, 1, Math.max(1, Math.round(l / w_)), kind || 0, u, tn); sh = sh || 0.12; if (!d) { g([-1, 0], [1, 0], w, sh); return; }
      g([-1, 1], [1, 1], w, sh); g([1, -1], [-1, -1], w, sh); g([1, 1], [1, -1], d, sh * w / d); g([-1, -1], [-1, 1], d, sh * w / d);
    };
    I.net = (a, c, d, e, cell, sh, tn) => F.face(w3(k, a), w3(k, c), w3(k, d), w3(k, e), 0, 0, len(sub(c, a)) / cell, len(sub(e, a)) / cell, 4, sh, tn);
    I.rail = (a, c, h, tn, gap, sh, kind) => F.face(w3(k, a), w3(k, c), w3(k, [c[0], c[1], c[2] + h]), w3(k, [a[0], a[1], a[2] + h]), 0, 0, len(sub(c, a)) / (gap || 0.14), 1, kind || 2, sh || 0.16, tn);
    I.wall = (p, q, lo, hi) => { const a = turn(k, [...p, 0]), c = turn(k, [...q, 0]); T.solidWalls.push(lo === undefined ? [a[0], a[1], c[0], c[1]] : [a[0], a[1], c[0], c[1], lo, hi]); };
    // somewhere to walk, flat or sloping, from p to q and w to either side
    I.deck = (p, q, w) => { const a = turn(k, p), c = turn(k, q), l = Math.hypot(c[0] - a[0], c[1] - a[1]); (T.decks = T.decks || []).push([a[0], a[1], (c[0] - a[0]) / l, (c[1] - a[1]) / l, -w, w, 0, l, a[2], c[2], Math.hypot(w, l) + 1]); };
  }

  /* ---------- a leg ---------- */
  // its four uprights, from the outer corner round: which edge of the leg each stands on, as shares of the leg's width
  const CORNER = [[0, 0], [1, 0], [1, 1], [0, 1]], node = (i, h) => { const c = CORNER[i], o = O(h), l = LEG(h); return [o - c[0] * l, o - c[1] * l, h]; }, FACE = [[0, 1, [0, 1, 0.45]], [1, 2, [-1, 0, -0.45]], [2, 3, [0, -1, -0.45]], [3, 0, [1, 0, 0.45]]];
  function leg(T, k) {
    const A = new Iron(T, 'tw-low' + k, k), M = new Iron(T, 'tw-mid' + k, k), det = T.detail;
    const panels = (I, lv, w, d, sh, half) => {
      for (let j = 1; j < lv.length; j++) {
        const h0 = lv[j - 1], h1 = lv[j], tn = paint((h0 + h1) / 2), u = UP(h0);
        for (let i = 0; i < 4; i++) { const n = Math.max(1, Math.round((h1 - h0) / 6)); for (let m = 0; m < n; m++) I.post(node(i, h0 + (h1 - h0) * m / n), node(i, h0 + (h1 - h0) * (m + 1) / n), u, u, tn); }
        FACE.forEach(([p, q, n], fi) => {
          const a0 = node(p, h0), c0 = node(q, h0), a1 = node(p, h1), c1 = node(q, h1), ins = 0.03; I.girder(mid(a0, c1, ins), mid(a0, c1, 1 - ins), n, w, d, tn, sh); I.girder(mid(c0, a1, ins), mid(c0, a1, 1 - ins), n, w, d, tn, sh);
          I.girder(mid(a1, c1, ins), mid(a1, c1, 1 - ins), n, w * 1.25, d, tn, sh); if (half) I.girder(mid(mid(a0, a1, 0.5), mid(c0, c1, 0.5), ins), mid(mid(a0, a1, 0.5), mid(c0, c1, 0.5), 1 - ins), n, w * 0.8, d * 0.8, tn, sh);
          // plates where the bars cross and where they meet the uprights
          const x = mid(mid(a0, a1, 0.5), mid(c0, c1, 0.5), 0.5), nn = unit(n), s = unit(sub(c0, a0)), t = unit(cross(nn, s)), e = d / 2 + 0.012, r = w * 1.15; [1, -1].forEach(z => { const o = add(x, nn, e * z), q = [[-r, 0], [0, -r], [r, 0], [0, r]].map(v => add(add(o, s, v[0]), t, v[1])); if (z < 0) q.reverse(); I.plate(...q, tn); });
          if (det > 0) [[a1, 1], [c1, -1]].forEach(([o, g]) => { const f = add(o, nn, e), z = 1.5 * w / 0.8, q = [[0, -z], [z * g, -z * 0.55], [z * g, z * 0.55], [0, z]].map(v => add(add(f, s, v[0]), t, v[1])); const c = cross(sub(q[1], q[0]), sub(q[3], q[0])); if (dot(c, nn) < 0) q.reverse(); I.plate(...q, tn); });
        });
        // braces across the inside of the leg
        const c = [0, 1, 2, 3].map(i => node(i, h1)); if (k !== 2) I.girder(c[0], c[2], [0, 0, 1], w * 0.7, d * 0.7, tn, sh * 1.2); if (k !== 2) I.girder(c[1], c[3], [0, 0, 1], w * 0.7, d * 0.7, tn, sh * 1.2);
      }
    };
    panels(A, LOW, 0.92, 0.74, 0.115, true); panels(M, MID, 0.78, 0.62, 0.125, false);
    // the leg carried on up behind the deep belts, below the first floor and the second
    [[A, 48.2, 58.2], [M, 110.7, 115.9]].forEach(([I, h0, h1]) => { const tn = paint(h0), n = 3; for (let i = 0; i < 4; i++) for (let m = 0; m < n; m++) I.post(node(i, h0 + (h1 - h0) * m / n), node(i, h0 + (h1 - h0) * (m + 1) / n), UP(h0), UP(h0), tn); });
    // the stone shoe: four sloping cushions, on the walls that hide them (base, below)
    const S = A.b; for (let i = 0; i < 4; i++) { const p = node(i, FOOT), q = node(i, FOOT - 1.6); A.post([q[0], q[1], 3.2], [p[0], p[1], FOOT + 0.1], 3.0, 1.7, [0.84, 0.78, 0.68], 'pale'); A.post(p, node(i, FOOT + 0.9), 1.35, 1.0, paint(0)); }
  }

  /* ---------- the walls round the feet ---------- */
  const B0 = 36.2, B1 = 61.8, WAY = [46.8, 51.2, 2.9];
  function base(T, k) {
    const I = new Iron(T, 'tw-base' + k, k), b = I.b, s1 = [0.92, 0.85, 0.74], s2 = [0.80, 0.735, 0.63], q = [[B0, B0], [B1, B0], [B1, B1], [B0, B1]], c = (B0 + B1) / 2;
    // walls all the way round, o metres out from the middle of the stone; in the south leg (k = 2) with a way through to the stairs, WAY[0] to WAY[1] along the side that faces the middle and WAY[2] high
    const ring = (o, y0, y1, tn, key, o2) => {
      o2 = o2 === undefined ? o : o2; for (let i = 0; i < 4; i++) {
        const f = (e, d, y) => [c + (e[0] - c) * (1 + d / 12.8), c + (e[1] - c) * (1 + d / 12.8), y], a = q[i], e = q[(i + 1) % 4], put = (g, h, z0, z1) => { const p = (t, d, y) => { const u = f(a, d, y), v = f(e, d, y); if (t === null) return u; if (t === 1) return v; return [t, u[1], y]; }, m = (z0 - y0) / (y1 - y0), n = (z1 - y0) / (y1 - y0), d0 = o + (o2 - o) * m, d1 = o + (o2 - o) * n; I.plate(p(g, d0, z0), p(h, d0, z0), p(h, d1, z1), p(g, d1, z1), tn, key || 'lime'); };
        if (k !== 2 || i || y0 >= WAY[2]) put(null, 1, y0, y1); else { const t = Math.min(y1, WAY[2]); put(null, WAY[0], y0, t); put(WAY[1], 1, y0, t); if (y1 > t) put(null, 1, t, y1); }
      }
    }, flat = (o, i, y) => { for (let n = 0; n < 4; n++) { const f = (e, d) => [c + (e[0] - c) * (1 + d / 12.8), c + (e[1] - c) * (1 + d / 12.8), y], a = q[n], e = q[(n + 1) % 4]; I.plate(f(a, o), f(e, o), f(e, i), f(a, i), s1, 'pale'); } };
    ring(0.35, -0.5, 0.75, s2, 'granite'); ring(0.35, 0.75, 0.85, s2, 'granite', 0); ring(0, 0.85, 3.35, s1); ring(0, 3.35, 3.5, s1, 'pale', 0.35); ring(0.35, 3.5, 3.8, s1, 'pale'); ring(0.35, 3.8, 3.95, s1, 'pale', 0.2); flat(0.2, -4.2, 3.95);
    if (k !== 2) ring(-4.2, 3.95, 3.4, s1, 'pale'); else {   // the yard the stairs start in, and the passage to it
      for (let i = 0; i < 4; i++) { const m = 8.6, r = [[-m, -m], [m, -m], [m, m], [-m, m]].map(v => [c + v[0], c + v[1]]), a = r[(i + 1) % 4], e = r[i]; if (i) I.plate([...a, -0.4], [...e, -0.4], [...e, 3.95], [...a, 3.95], s2, 'lime'); else { I.plate([...a, -0.4], [WAY[1], a[1], -0.4], [WAY[1], a[1], 3.95], [...a, 3.95], s2, 'lime'); I.plate([WAY[0], a[1], -0.4], [...e, -0.4], [...e, 3.95], [WAY[0], a[1], 3.95], s2, 'lime'); I.plate([WAY[1], a[1], WAY[2]], [WAY[0], a[1], WAY[2]], [WAY[0], a[1], 3.95], [WAY[1], a[1], 3.95], s2, 'lime'); I.wall([a[0], a[1]], [WAY[1], a[1]], -5, 4.2); I.wall([WAY[0], a[1]], [e[0], e[1]], -5, 4.2); } if (i) I.wall(a, e, -5, 4.2); }
      const y0 = B0 - 0.35, y1 = c - 8.6; I.plate([WAY[0], y0, -0.4], [WAY[0], y1, -0.4], [WAY[0], y1, WAY[2]], [WAY[0], y0, WAY[2]], s2, 'lime'); I.plate([WAY[1], y1, -0.4], [WAY[1], y0, -0.4], [WAY[1], y0, WAY[2]], [WAY[1], y1, WAY[2]], s2, 'lime'); I.plate([WAY[0], y0, WAY[2]], [WAY[0], y1, WAY[2]], [WAY[1], y1, WAY[2]], [WAY[1], y0, WAY[2]], s1, 'pale'); [0, 1].forEach(i => I.wall([WAY[i], y0], [WAY[i], y1], -5, 4.2));
    }
    // raised joints down each wall, and the arched ways in on the two sides that face the middle
    for (let i = 0; i < 4; i++) { const a = q[i], e = q[(i + 1) % 4], n = [(e[1] - a[1]) / 25.6, -(e[0] - a[0]) / 25.6, 0], t = [(e[0] - a[0]) / 25.6, (e[1] - a[1]) / 25.6, 0]; const door = i === 0 || i === 3; if (k === 2 && !i) continue; const at = (u, z, o) => [a[0] + t[0] * u + n[0] * o, a[1] + t[1] * u + n[1] * o, z];
      [0.6, 6.2, 19.4, 25].forEach(u => { [[u - 0.55, u + 0.55]].forEach(([x0, x1]) => { const o = 0.14; I.plate(at(x0, 0.8, o), at(x1, 0.8, o), at(x1, 3.4, o), at(x0, 3.4, o), s1, 'pale'); I.plate(at(x0, 0.8, 0), at(x0, 0.8, o), at(x0, 3.4, o), at(x0, 3.4, 0), s1, 'pale'); I.plate(at(x1, 0.8, o), at(x1, 0.8, 0), at(x1, 3.4, 0), at(x1, 3.4, o), s1, 'pale'); }); });
      const gl = (x0, x1, y0, y1) => { I.plate(at(x0 - 0.18, y0 - 0.1, 0.03), at(x1 + 0.18, y0 - 0.1, 0.03), at(x1 + 0.18, y1 + 0.18, 0.03), at(x0 - 0.18, y1 + 0.18, 0.03), s1, 'pale'); I.plate(at(x0, y0, 0.05), at(x1, y0, 0.05), at(x1, y1, 0.05), at(x0, y1, 0.05), [1, 1, 1], 'pane'); for (let x = x0; x < x1 + 0.01; x += (x1 - x0) / 4) I.bar(at(x, y0, 0.07), at(x, y1, 0.07), n, 0.05, 0.05, DARK, 'iron'); };
      if (door) { gl(9.6, 16, 0.1, 2.9); [[7.6, 9], [16.6, 18]].forEach(v => gl(v[0], v[1], 1.0, 2.7)); } else [[2.2, 4.6], [8, 11], [14.6, 17.6], [21, 23.4]].forEach(v => gl(v[0], v[1], 1.3, 2.7)); }
    const e = 0.35 / 12.8 * 12.8, a = B0 - e, d = B1 + e; [[[a, a], [d, a]], [[d, a], [d, d]], [[d, d], [a, d]], [[a, d], [a, a]]].forEach((v, i) => { if (k === 2 && !i) { I.wall(v[0], [WAY[0], a], -5, 4.2); I.wall([WAY[1], a], v[1], -5, 4.2); } else I.wall(v[0], v[1], -5, 4.2); });
    // inside the walls: planting round the machine rooms
    if (k !== 2) I.plate([B0 + 4, B0 + 4, 3.42], [B1 - 4, B0 + 4, 3.42], [B1 - 4, B1 - 4, 3.42], [B0 + 4, B1 - 4, 3.42], [0.5, 0.5, 0.5], 'gravel');
  }

  /* ---------- a side: the arch, the deep belts, the galleries ---------- */
  const NAMES = ['SEGUIN LALANDE TRESCA PONCELET BRESSE LAGRANGE BELANGER CUVIER LAPLACE DULONG CHASLES LAVOISIER AMPERE CHEVREUL FLACHAT NAVIER LEGENDRE CHAPTAL', 'JAMIN GAY-LUSSAC FIZEAU SCHNEIDER LE_CHATELIER BERTHIER BARRAL DE_DION GOÜIN JOUSSELIN BROCA BECQUEREL CORIOLIS CAIL TRIGER GIFFARD PERRIER STURM', 'CAUCHY BELGRAND REGNAULT FRESNEL DE_PRONY VICAT EBELMEN COULOMB POINSOT FOUCAULT DELAUNAY MORIN HAÜY COMBES THENARD ARAGO POISSON MONGE', 'PETIET DAGUERRE WURTZ LE_VERRIER PERDONNET DELAMBRE MALUS BREGUET POLONCEAU DUMAS CLAPEYRON BORDA FOURIER BICHAT SAUVAGE PELOUZE CARNOT LAME'].map(s => s.split(' ').map(t => t.replace('_', ' ')));
  const EDGE1 = 35.3, EDGE2 = 20.1, CUT2 = 5.2;
  // a bracket under a gallery: from the face of the belt at height h0, swinging out to y1 at height h1
  function bracket(I, x, y0, h0, y1, h1, w, tn) {
    const m = I.T.detail > 0 ? 6 : 3, pt = t => { const a = t * PI / 2; return [y0 + (y1 - y0) * (1 - Math.cos(a)), h0 + (h1 - h0) * Math.sin(a)]; }; let p = pt(0);
    for (let j = 1; j <= m; j++) { const q = pt(j / m), a = [x - w / 2, p[0], p[1]], c = [x - w / 2, q[0], q[1]], u = [x + w / 2, 0, 0]; I.plate([u[0], p[0], p[1]], a, c, [u[0], q[0], q[1]], tn); [[x - w / 2, 1], [x + w / 2, -1]].forEach(([xx, s]) => { const g = [[xx, p[0], p[1]], [xx, q[0], q[1]], [xx, q[0], h1], [xx, p[0], h1]]; if (s < 0) g.reverse(); I.plate(...g, tn); }); p = q; }
  }
  function side(T, k) {
    const A = new Iron(T, 'tw-low' + k, k), M = new Iron(T, 'tw-mid' + k, k), det = T.detail, N = [0, 1, 0.45];
    const face = (x, h, o) => [x, O(h) + (o || 0), h], tn = paint(40), t5 = paint(53);
    // the arch: two rings in the slope of the side, laced between, with a lighter frill outside them
    const R = 37.16, HC = 2.24, W1 = 2.7, W2 = 4.5, F0 = 0.42, F1 = -1.0, m = det > 0 ? 64 : 32, at = (a, r, o) => { const x = -Math.cos(a) * r, h = HC + Math.sin(a) * r; return [x, O(h) + o, h]; }, a0 = 0.055, a1 = PI - 0.055;
    for (let j = 0; j < m; j++) {
      const u = a0 + (a1 - a0) * j / m, v = a0 + (a1 - a0) * (j + 1) / m, st = tn, f = (r0, r1, o, ti) => A.plate(at(u, r0, o), at(v, r0, o), at(v, r1, o), at(u, r1, o), ti || st), soff = (r, w0, w1, dn) => { const g = [at(u, r, w0), at(v, r, w0), at(v, r, w1), at(u, r, w1)]; if (dn) g.reverse(); A.plate(...g, st); };
      const up = Math.sin((u + v) / 2) * R > 4;
      [F0, F1].forEach((o, i) => { f(R, R + 0.34, o); if (i) A.plate(at(v, R, o), at(u, R, o), at(u, R + 0.34, o), at(v, R + 0.34, o), st); f(R + W1 - 0.3, R + W1, o); });
      soff(R, F0 + 0.03, F1 - 0.03, false); soff(R + 0.34, F0, F1, true); soff(R + W1, F0 + 0.08, F1 - 0.08, true); soff(R + W1 - 0.3, F0, F1, false);
      const cells = det > 0 ? 1 : 2, q = (r0, r1, o, kind, u0, u1, sh, t) => A.lace.face(...[at(u, r0, o), at(v, r0, o), at(v, r1, o), at(u, r1, o)].map(e => w3(k, e)), u0, 0, u1, 1, kind, sh, t || st);
      // crossed bars between the rings: the pattern runs along the arch, so it is turned on its side
      [F0 - 0.02, F1 + 0.02].forEach(o => A.lace.face(w3(k, at(u, R + 0.2, o)), w3(k, at(u, R + W1 - 0.2, o)), w3(k, at(v, R + W1 - 0.2, o)), w3(k, at(v, R + 0.2, o)), 0, j * cells * 32 / m * 1.5, 1, (j + 1) * cells * 32 / m * 1.5, 0, 0.13, st));
      if (up) { q(R + W1, R + W2, F0 - 0.35, 3, j * 192 / m, (j + 1) * 192 / m, 0.17, st); f(R + W2 - 0.12, R + W2 + 0.1, F0 - 0.32); soff(R + W2 + 0.1, F0 - 0.2, F0 - 0.5, true); }
    }
    // struts that fill in between the arch and the leg and belt it leans against
    for (let x = -30; x <= 30; x += 2.5) { const r = Math.sqrt(Math.max(0, (R + W2) ** 2 - x * x)), h0 = HC + r, top = 48.1; if (h0 < top - 0.4 && IN(h0) > Math.abs(x) - 0.4) { let hh = top; while (hh > h0 && IN(hh) < Math.abs(x) - 0.2) hh -= 0.4; if (hh - h0 > 0.5) A.girder(face(x, h0, 0.05), face(x, hh, 0.05), N, 0.42, 0.24, tn, 0.16); } }
    // the belt below the first floor: crossed flat bars over the whole width, front and back, between heavy chords
    const belt = (I, h0, h1, off, cell, sh, x, tt, ch) => { const a = x(h0), c = x(h1), y = h => O(h) + off; I.net([-a, y(h0), h0], [a, y(h0), h0], [c, y(h1), h1], [-c, y(h1), h1], cell, sh, tt); [[h0, a], [h1, c]].forEach(([h, e]) => I.bar([-e - ch / 2, y(h), h], [e + ch / 2, y(h), h], [0, 0, 1], ch * 0.9, ch, tt)); };
    const wide = h => O(h) + 0.2; belt(A, 48.2, 55.6, 0.40, 1.95, 0.115, wide, t5, 0.62); belt(A, 48.2, 55.6, -0.42, 1.95, 0.115, wide, t5, 0.5); [-1, 1].forEach(s => { for (let h = 0; h < 2; h++) { const z = h ? 55.6 : 48.2; A.girder([-O(z), O(z), z], [O(z), O(z), z], [0, 0, 1], 0.84, 0.5, t5, 0.14); } });
    for (let j = 0; j <= 16; j++) { const e = j / 16 * 2 - 1; A.bar([e * wide(48.2), O(48.2) + 0.44, 48.2], [e * wide(55.6), O(55.6) + 0.44, 55.6], N, 0.26, 0.1, t5); }
    // and its fellow between the inner corners of the legs
    const inn = h => IN(h); A.net([-inn(48.2), inn(48.2), 48.2], [inn(48.2), inn(48.2), 48.2], [inn(55.6), inn(55.6), 55.6], [-inn(55.6), inn(55.6), 55.6], 1.95, 0.12, t5); [48.2, 55.6].forEach(z => A.bar([-inn(z), inn(z), z], [inn(z), inn(z), z], [0, 0, 1], 0.6, 0.6, t5));

    /* the first floor's gallery: brackets, the frieze with the names between them, and the edge of the floor */
    const y0 = O(55.6) + 0.4, yf = 32.75, n1 = 18, bay = EDGE1 * 2 / n1, tf = paint(57); for (let j = 0; j <= n1; j++) bracket(A, Math.max(-EDGE1 + 0.2, Math.min(EDGE1 - 0.2, -EDGE1 + j * bay)), O(51.6) + 0.45, 51.6, EDGE1 - 0.1, 57.0, 0.34, tf);
    A.plate([-yf, yf, 55.25], [yf, yf, 55.25], [yf, yf, 56.95], [-yf, yf, 56.95], tf, 'paint'); A.plate([yf, yf, 55.25], [-yf, yf, 55.25], [-yf, y0, 55.25], [yf, y0, 55.25].map(v => v), tf); [55.32, 56.88].forEach(h => A.bar([-yf, yf + 0.05, h], [yf, yf + 0.05, h], [0, 0, 1], 0.12, 0.14, tf));
    // the underside of the walk and its edge
    A.plate([EDGE1, yf, 57.0], [-EDGE1, yf, 57.0], [-EDGE1, EDGE1, 57.0], [EDGE1, EDGE1, 57.0], tf, 'paint'); A.plate([-EDGE1, EDGE1, 56.95], [EDGE1, EDGE1, 56.95], [EDGE1, EDGE1, 57.75], [-EDGE1, EDGE1, 57.75], tf); A.bar([-EDGE1 - 0.1, EDGE1 + 0.06, 57.72], [EDGE1 + 0.1, EDGE1 + 0.06, 57.72], [0, 0, 1], 0.2, 0.14, tf); A.bar([-EDGE1 - 0.05, EDGE1 + 0.03, 57.0], [EDGE1 + 0.05, EDGE1 + 0.03, 57.0], [0, 0, 1], 0.16, 0.14, tf);
    A.rail([-EDGE1, EDGE1, E1], [EDGE1, EDGE1, E1], 1.16, tf, 0.13, 0.18, 2); A.net([-EDGE1, EDGE1 - 0.02, E1 + 1.16], [EDGE1, EDGE1 - 0.02, E1 + 1.16], [EDGE1, EDGE1 - 0.5, E1 + 2.5], [-EDGE1, EDGE1 - 0.5, E1 + 2.5], 0.11, 0.055, tf); for (let j = 0; j <= n1; j++) { const x = -EDGE1 + j * bay; A.bar([x, EDGE1, E1], [x, EDGE1 - 0.02, E1 + 1.2], [0, 1, 0], 0.09, 0.09, tf); A.bar([x, EDGE1 - 0.02, E1 + 1.2], [x, EDGE1 - 0.5, E1 + 2.5], [0, 1, 0], 0.06, 0.06, tf); } A.bar([-EDGE1, EDGE1 - 0.5, E1 + 2.5], [EDGE1, EDGE1 - 0.5, E1 + 2.5], [0, 0, 1], 0.06, 0.06, tf);
    A.wall([-EDGE1 + 0.35, EDGE1 - 0.35], [EDGE1 - 0.35, EDGE1 - 0.35], E1 - 1, E1 + 4);
    // the 72 names, 18 to a side, in letters 60 cm high
    const cw = [0, 1, 2, 3][k], d0 = w3(k, [1, 0, 0]), o0 = w3(k, [0, 0, 0]), r = [-(d0[0] - o0[0]), 0, -(d0[2] - o0[2])], bw = yf * 2 / n1; NAMES[cw].forEach((t, j) => { const at0 = w3(k, [yf - (j + 0.5) * bw, yf + 0.03, 56.1]); (T.labels = T.labels || []).push({ t: [t], at: at0, r, u: [0, 1, 0], w: bw - 0.7, h: 0.95, px: 56, size: 0.80, col: '#d8b36a', font: '700 100px "Helvetica Neue", Arial, sans-serif', gap: 0.04 }); });

    /* the second floor */
    const t2 = paint(113), w2 = h => O(h) + 0.2; belt(M, 110.7, 115.0, 0.36, 1.45, 0.12, w2, t2, 0.5); belt(M, 110.7, 115.0, -0.36, 1.45, 0.12, w2, t2, 0.4); for (let j = 0; j <= 12; j++) { const e = j / 12 * 2 - 1; M.bar([e * w2(110.7), O(110.7) + 0.38, 110.7], [e * w2(115), O(115) + 0.38, 115], N, 0.22, 0.08, t2); }
    { const z0 = 110.7, z1 = 115.0; M.net([-IN(z0), IN(z0), z0], [IN(z0), IN(z0), z0], [IN(z1), IN(z1), z1], [-IN(z1), IN(z1), z1], 1.45, 0.12, t2); [z0, z1].forEach(z => M.bar([-IN(z), IN(z), z], [IN(z), IN(z), z], [0, 0, 1], 0.45, 0.45, t2)); }
    const c2 = EDGE2 - CUT2, n2 = 11, yy = O(112.6) + 0.4; for (let j = 0; j <= n2; j++) bracket(M, -c2 + j * 2 * c2 / n2, yy, 112.4, EDGE2 - 0.1, 115.1, 0.24, t2);
    const eg = (I, a, c, h, z) => { I.plate([a[0], a[1], h], [c[0], c[1], h], [c[0], c[1], z], [a[0], a[1], z], t2); I.wall([a[0] * 0.985, a[1] * 0.985], [c[0] * 0.985, c[1] * 0.985], E2 - 1, E2 + 3.3); I.rail([a[0], a[1], E2], [c[0], c[1], E2], 1.16, t2, 0.13, 0.18); const s = 0.975; I.net([a[0], a[1], E2 + 1.16], [c[0], c[1], E2 + 1.16], [c[0] * s, c[1] * s, E2 + 2.7], [a[0] * s, a[1] * s, E2 + 2.7], 0.11, 0.055, t2); I.bar([a[0], a[1], z], [c[0], c[1], z], [0, 0, 1], 0.18, 0.18, t2); I.bar([a[0] * s, a[1] * s, E2 + 2.7], [c[0] * s, c[1] * s, E2 + 2.7], [0, 0, 1], 0.06, 0.06, t2); };
    eg(M, [-c2, EDGE2], [c2, EDGE2], 115.05, 115.85); eg(M, [c2, EDGE2], [EDGE2, c2], 115.05, 115.85); M.plate([c2, yy, 115.08], [-c2, yy, 115.08], [-c2, EDGE2, 115.08], [c2, EDGE2, 115.08], t2, 'paint'); M.plate([EDGE2, c2, 115.08], [yy, yy, 115.08], [c2, EDGE2, 115.08], [(EDGE2 + c2) / 2, (EDGE2 + c2) / 2, 115.08], t2, 'paint');
    M.plate([yy, yy, 115.08], [EDGE2, c2, 115.08], [EDGE2 - 0.01, c2 - 0.01, 115.08], [yy, c2 - 0.6, 115.08], t2, 'paint');
  }

  /* ---------- from the second floor to the top ---------- */
  function shaft(T, k) {
    const I = new Iron(T, 'tw-top' + k, k), N = [0, 1, 0.08];
    for (let j = 1; j < HIGH.length; j++) {
      const h0 = HIGH[j - 1], h1 = HIGH[j], tn = paint((h0 + h1) / 2), u = UP(h0), two = h1 > JOIN - 2, w = h0 < 160 ? 0.66 : h0 < 200 ? 0.52 : 0.42, d = w * 0.8, X = h => two ? [-O(h), 0, O(h)] : [-O(h), -IN(h), IN(h), O(h)], a = X(h0), c = X(h1), y0 = O(h0), y1 = O(h1);
      const n = h1 - h0 > 8 ? 2 : 1; for (let m = 0; m < n; m++) { const e0 = h0 + (h1 - h0) * m / n, e1 = h0 + (h1 - h0) * (m + 1) / n, p = X(e0), q = X(e1); for (let i = 1; i < p.length; i++) I.post([p[i], O(e0), e0], [q[i], O(e1), e1], i === p.length - 1 ? u : u * (two ? 0.8 : 0.92), i === p.length - 1 ? u : u * (two ? 0.8 : 0.92), tn); if (!two) I.post([IN(e0), IN(e0), e0], [IN(e1), IN(e1), e1], u * 0.9, u * 0.9, tn); }
      for (let i = 1; i < a.length; i++) {
        const wide = a[i] - a[i - 1]; if (wide < 0.9) continue; const p0 = [a[i - 1], y0, h0], p1 = [a[i], y0, h0], q0 = [c[i - 1], y1, h1], q1 = [c[i], y1, h1], big = !two && i === 2, ww = big ? w * 1.05 : w, s = 0.03; I.girder(mid(p0, q1, s), mid(p0, q1, 1 - s), N, ww, d, tn, 0.13); I.girder(mid(p1, q0, s), mid(p1, q0, 1 - s), N, ww, d, tn, 0.13); I.girder(q0, q1, N, w * 1.15, d, tn, 0.13);
        const x = mid(mid(p0, p1, 0.5), mid(q0, q1, 0.5), 0.5), r = w * 1.2, e = d / 2 + 0.012; I.plate([x[0] - r, x[1] + e, x[2]], [x[0], x[1] + e, x[2] - r], [x[0] + r, x[1] + e, x[2]], [x[0], x[1] + e, x[2] + r], tn);
      }
      // the sides of the legs that face the gap between them
      if (!two && IN(h0) > 0.9) [0, 1].forEach(z => { const f = h => z ? [[O(h), IN(h), h], [IN(h), IN(h), h]] : [[IN(h), O(h), h], [IN(h), IN(h), h]], p = f(h0), q = f(h1), nn = z ? [0, -1, 0] : [-1, 0, 0]; I.girder(p[0], q[1], nn, w * 0.8, d * 0.8, tn, 0.14); I.girder(p[1], q[0], nn, w * 0.8, d * 0.8, tn, 0.14); I.girder(q[0], q[1], nn, w, d * 0.8, tn, 0.14); });
      // a brace across, to the middle where the lifts run
      I.girder([O(h1), O(h1), h1], [2.6, 2.6, h1], [0, 0, 1], w * 0.6, w * 0.4, tn, 0.16);
      I.girder([-2.6, 2.6, h0], [2.6, 2.6, h1], [0, 1, 0], 0.3, 0.2, tn, 0.2); I.girder([-2.6, 2.6, h1], [2.6, 2.6, h1], [0, 1, 0], 0.4, 0.3, tn, 0.2);
    }
    const tn = paint(200); for (let h = E2; h < 268; h += 24) I.post([2.6, 2.6, h], [2.6, 2.6, Math.min(268, h + 24)], 0.34, 0.34, tn); I.post([0, 2.6, E2], [0, 2.6, 268], 0.26, 0.26, tn);
    // the half-way platform, where the old lifts changed over
    const z = 196.3, o = O(z) + 1.0; I.plate([-o, o, z], [-o, 0, z], [0, 0, z], [o, o, z], paint(196), 'steel'); I.plate([o, o, z - 0.2], [0, 0, z - 0.2], [-o, 0, z - 0.2], [-o, o, z - 0.2], paint(196), 'steel'); I.plate([-o, o, z - 0.35], [o, o, z - 0.35], [o, o, z + 0.05], [-o, o, z + 0.05], paint(196)); I.rail([-o, o, z], [o, o, z], 1.1, paint(196), 0.14, 0.18);
  }

  /* ---------- the third floor and the top ---------- */
  const E3B = 279.95, R3 = 8.28, C3 = 3.3;      // the glassed-in floor, the open one above it, and the shape of both: a square with its corners cut
  const eight = (r, c, h) => [[r - c, r, h], [r, r - c, h]];
  function crown(T, k) {
    const I = new Iron(T, 'tw-top' + k, k), tn = paint(280), O3 = [[-(R3 - C3), R3], [R3 - C3, R3], [R3, R3 - C3]], seg = [[O3[0], O3[1]], [O3[1], O3[2]]], lift = (e, h, s) => [e[0] * (s || 1), e[1] * (s || 1), h];
    // the shaft goes on up inside, and curved brackets carry the wider floor
    I.post([O(268.2), O(268.2), 268.2], [O(276), O(276), 276], 0.5, 0.5, tn); I.girder([-5, 5, 268.4], [5, 5, 275.6], [0, 1, 0], 0.4, 0.3, tn, 0.15); I.girder([5, 5, 268.4], [-5, 5, 275.6], [0, 1, 0], 0.4, 0.3, tn, 0.15); [-4.9, -2.5, 0, 2.5].forEach(x => bracket(I, x, 5.1, 268.6, R3 - 0.1, 275.7, 0.2, tn)); I.b.set('rivet');
    { const m = 6; let p = [5.1, 268.6]; for (let j = 1; j <= m; j++) { const a = j / m * PI / 2, q = [5.1 + (6.63 - 5.1) * (1 - Math.cos(a)), 268.6 + 7.1 * Math.sin(a)]; I.both([p[0] + 0.1, p[0] - 0.1, p[1]], [q[0] + 0.1, q[0] - 0.1, q[1]], [q[0] + 0.1, q[0] - 0.1, 275.7], [p[0] + 0.1, p[0] - 0.1, 275.7], tn); p = q; } }
    seg.forEach(([a, c], i) => {
      I.plate(lift(c, 275.7), lift(a, 275.7), [0, 0, 275.7], [0, 0, 275.7], tn, 'paint'); I.plate(lift(a, 275.65), lift(c, 275.65), lift(c, 276.6), lift(a, 276.6), tn); I.bar(lift(a, 276.6, 1.004), lift(c, 276.6, 1.004), [0, 0, 1], 0.14, 0.14, tn);
      // the windows all round, sloping glass between iron posts
      const l = Math.hypot(c[0] - a[0], c[1] - a[1]), n = Math.max(3, Math.round(l / 1.25)), P3 = (t, h, s) => lift([a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t], h, s); for (let j = 0; j < n; j++) { I.bar(P3(j / n, 276.6), P3(j / n, 278.75), [0, 1, 0], 0.12, 0.12, tn); T.clear().quad(...w3(k, P3(j / n, 276.65)), ...w3(k, P3((j + 1) / n, 276.65)), ...w3(k, P3((j + 1) / n, 278.7)), ...w3(k, P3(j / n, 278.7))); }
      I.plate(P3(0, 278.7), P3(1, 278.7), P3(1, 279.95), P3(0, 279.95), tn); I.plate(P3(1, 278.75, 0.985), P3(0, 278.75, 0.985), P3(0, 279.7, 0.985), P3(1, 279.7, 0.985), [0.5, 0.36, 0.2], 'paint'); I.plate(P3(1, 276.1, 0.985), P3(0, 276.1, 0.985), P3(0, 276.62, 0.985), P3(1, 276.62, 0.985), [0.42, 0.28, 0.15], 'paint'); I.bar(P3(0, 279.98, 1.01), P3(1, 279.98, 1.01), [0, 0, 1], 0.2, 0.2, tn);
      // the open deck above: a rail, and a cage of fine net that leans in overhead
      I.rail(P3(0, E3B, 0.985), P3(1, E3B, 0.985), 1.2, tn, 0.12, 0.18); I.net(P3(0, E3B + 1.2, 0.985), P3(1, E3B + 1.2, 0.985), P3(1, E3B + 2.9, 0.9), P3(0, E3B + 2.9, 0.9), 0.075, 0.075, tn); const s = Math.max(2, Math.round(l / 2.4)); for (let j = 0; j < s; j++) { I.bar(P3(j / s, E3B, 0.985), P3(j / s, E3B + 1.2, 0.985), [0, 1, 0], 0.07, 0.07, tn); I.bar(P3(j / s, E3B + 1.2, 0.985), P3(j / s, E3B + 2.9, 0.9), [0, 1, 0], 0.05, 0.05, tn); } I.bar(P3(0, E3B + 2.9, 0.9), P3(1, E3B + 2.9, 0.9), [0, 0, 1], 0.06, 0.06, tn);
      I.wall([a[0] * 0.955, a[1] * 0.955], [c[0] * 0.955, c[1] * 0.955], 275, 284);
    });
    // rooms in the middle of both floors
    const box = (r, h0, h1, t, key) => { I.plate([-r, r, h0], [r, r, h0], [r, r, h1], [-r, r, h1], t, key || 'paint'); }; box(3.6, E3, 279.7, [0.40, 0.26, 0.13]); if (k !== 2) box(3.7, E3B, 283.2, tn, 'rivet'); I.plate([-4.1, 4.1, 283.2], [4.1, 4.1, 283.2], [4.1, 4.1, 283.6], [-4.1, 4.1, 283.6], tn); I.plate([4.1, 4.1, 283.2], [-4.1, 4.1, 283.2], [0, 0, 283.2], [0, 0, 283.2], tn); I.plate([-4.1, 4.1, 283.6], [4.1, 4.1, 283.6], [0, 0, 283.75], [0, 0, 283.75], tn, 'steel'); I.wall([-3.75, 3.75], [3.75, 3.75], 275, 284);
    [-2.4, 0, 2.4].forEach(x => { if (k !== 2) I.plate([x - 0.75, 3.74, E3B + 0.1], [x + 0.75, 3.74, E3B + 0.1], [x + 0.75, 3.74, E3B + 2.2], [x - 0.75, 3.74, E3B + 2.2], [1, 1, 1], 'pane'); I.plate([x - 0.75, 3.64, E3 + 0.1], [x + 0.75, 3.64, E3 + 0.1], [x + 0.75, 3.64, E3 + 2.1], [x - 0.75, 3.64, E3 + 2.1], [1, 1, 1], 'pane'); });
    I.rail([-4.0, 4.0, 283.7], [4.0, 4.0, 283.7], 1.0, tn, 0.14, 0.18);
    // the four arches of the lantern, corner to corner, and the drum they hold up
    { let p = null; for (let j = 0; j <= 12; j++) { const a = j / 12 * PI / 2 * 0.93, r = 1.3 + 3.9 * Math.cos(a), h = 283.6 + 12.2 * Math.sin(a), q = [r * 0.72, r * 0.72, h]; if (p) { I.girder(p, q, [1, 1, 0.3], 0.7, 0.55, tn, 0.15); } p = q; } }
    { let p = null; for (let j = 0; j <= 10; j++) { const a = j / 10 * PI / 2 * 0.95, r = 1.2 + 2.6 * Math.cos(a), h = 283.6 + 11.4 * Math.sin(a), q = [0, r, h]; if (p) I.bar(p, q, [0, 1, 0.3], 0.16, 0.2, tn); p = q; } }
    box(1.5, 283.6, 291, tn, 'rivet'); box(1.7, 291, 296, tn, 'rivet'); [287.5, 291, 295.6].forEach((h, i) => { const r = [2.9, 2.5, 2.3][i]; I.plate([-r, r, h], [r, r, h], [0, 0, h], [0, 0, h], tn, 'steel'); I.plate([r, r, h - 0.12], [-r, r, h - 0.12], [0, 0, h - 0.12], [0, 0, h - 0.12], tn, 'steel'); I.rail([-r, r, h], [r, r, h], 1.0, tn, 0.14, 0.2); });
    // dishes and aerials on the way up
    const b = I.b; if (T.detail > 0) [[288.6, 2.6, 0.7], [292.4, 2.3, 0.55]].forEach(([h, y, r]) => { b.push(); const c = w3(k, [k % 2 ? 0.8 : -0.6, y, h]); b.move(...c); b.turn(Math.atan2(...[w3(k, [0, 1, 0])[0], w3(k, [0, 1, 0])[2]])); b.pitch(PI / 2); b.set('paint'); b.tint(0.75, 0.74, 0.7); b.cyl(r, r, 0, 0.3, 16); b.pop(); });
  }
  function mast(T) {   // television and radio aerials, to 330 m
    const I = new Iron(T, 'tw-top0', 0), b = I.b, tn = paint(300), part = (r0, r1, h0, h1, n, t, key) => { b.push(); b.set(key || 'paint'); b.tint(...t); b.prism(n, r0, r1, h0, h1, PI / n, 'Yy'); b.pop(); }, W = [0.78, 0.77, 0.74];
    part(1.9, 1.9, 295.6, 299.6, 16, tn, 'rivet'); part(2.2, 2.2, 299.6, 299.9, 16, tn, 'rivet'); part(1.0, 0.8, 299.9, 303.6, 12, tn, 'rivet');
    [[303.6, 308.4, 0.78], [308.8, 313.4, 0.70], [313.8, 318.4, 0.62], [318.8, 322.4, 0.48]].forEach(([a, c, r]) => { part(r + 0.12, r + 0.12, a - 0.3, a, 8, tn); part(r, r, a, c, 8, W); part(r + 0.12, r + 0.12, c, c + 0.12, 8, tn); if (T.detail > 0) for (let h = a + 0.3; h < c - 0.6; h += 1.15) for (let j = 0; j < 4; j++) { b.push(); b.turn(j * PI / 2); b.set('paint'); b.tint(0.86, 0.85, 0.82); b.box(-r * 0.62, h, r * 0.86, r * 0.62, h + 0.95, r + 0.2); b.pop(); } });
    part(0.26, 0.2, 322.4, 327, 8, tn); part(0.09, 0.05, 327, 330, 6, W); for (let j = 0; j < 4; j++) I.b.push(), I.b.turn(j * PI / 2), I.b.set('iron'), I.b.tint(0.5), I.b.box(-0.02, 298, 1.95, 0.02, 303.2, 1.99), I.b.pop();
    // the thing itself, for the map and the sky's light
  }

  L.tower = (T, B) => { for (let k = 0; k < 4; k++) { base(T, k); leg(T, k); side(T, k); shaft(T, k); crown(T, k); } mast(T); if (L.floors) L.floors(T, { Iron, paint, O, IN, LEG, UP, E1, E2, E3, E3B, EDGE1, EDGE2, CUT2, R3, C3, w3, turn, mid, DARK, B0, B1 }); };
  ['chaillot', 'carousel', 'kiosk', 'bandstand', 'ecole'].forEach(k => { L[k] = L[k] || (() => {}); });
})(typeof self !== 'undefined' ? self : this);
