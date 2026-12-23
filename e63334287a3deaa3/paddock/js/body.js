/*
 * Full Paddock: the body maker. Turns the outline of a car (shapes.js) into a smooth shell with its details drawn on.
 * Load after three.js, ../modelkit.js and ../carkit.js.
 *
 * Two halves:
 *  1. The shell. A skin over cross-sections from tail to nose. Every section runs from the sill up the side (with a
 *     crease and wheel arches cut as true circles), over the shoulder, up the side glass and across the top. The
 *     glasshouse is part of the same skin, so pillars flow into the wings as they do on a real car.
 *  2. The drawing. Windows, lamps, grilles, door gaps, badges and stickers are drawn with a pen on a picture that is laid
 *     onto the shell from five sides (left, right, top, front, back), so edges are crisp and cost no triangles. Where
 *     nothing is drawn the picture is clear and the paint shows, so one picture serves every colour. A second picture
 *     the same shape holds glow (red), roughness (green) and metal (blue).
 *  Loose parts (mirrors, wings, exhausts) are in the same mesh: they point at a small swatch of plain colour in the
 *  picture, or at a clear spot to take the paint. So a whole car but for its wheels is one draw call.
 */
(function () {
  'use strict';
  const T = window.THREE, MK = window.MK, { clamp, lerp, smooth, bump } = MK, PI = Math.PI;
  const smin = (a, b, k) => { const h = clamp(0.5 + 0.5 * (b - a) / k, 0, 1); return lerp(b, a, h) - k * h * (1 - h); }, smax = (a, b, k) => -smin(-a, -b, k);
  const PAINT = { paint: 1 };

  /* ---------- the shell as maths ---------- */
  function surface(s, r) {
    const zF = s.L / 2, zR = -s.L / 2, hw = s.W / 2, wb = [zF - s.fo, zF - s.fo - s.wb], C = MK.curve, asc = (p) => p.slice().sort((a, b) => a[0] - b[0]);
    const yE = C(asc(s.top)), yC = C(asc(s.belt)), sill = typeof s.sill === 'number' ? () => s.sill : C(asc(s.sill)), cb = s.cab, pl = Object.assign({ f: 0.62, fw: 0.70, r: 0.40, rw: 0.80, n: 2.2, tf: 0.03, tr: 0.02 }, s.plan);
    const rnd = (u, w, n) => 1 - (1 - w) * (1 - Math.pow(Math.max(0, 1 - Math.pow(clamp(u, 0, 1), n)), 1 / n));
    const wide = (z) => hw * rnd((z - zF + pl.f) / pl.f, pl.fw, pl.n) * rnd((zR + pl.r - z) / pl.r, pl.rw, pl.n) * (1 - (z > 0 ? pl.tf : pl.tr) * (z / zF) * (z / zF)) * (1 - (s.waist || 0) * bump(z - (wb[0] + wb[1]) / 2, 0.75));
    const Ra = r * (s.arch || 1.10) + 0.012, wy = r, qc = s.qc || 0.62, nz = C(s.nose || [[0, 0.10], [0.4, 0], [0.7, 0.10], [1, 0.3]]), tl = C(s.tail || [[0, 0.12], [0.4, 0], [0.8, 0.04], [1.1, 0.1]]);
    const ry = s.edge || 0.07, endE = (z) => { const u = clamp(1 - (zF - z) / (ry * 2.2), 0, 1), w = clamp(1 - (z - zR) / (ry * 1.6), 0, 1); return ry * (1 - Math.sqrt(1 - u * u * 0.98)) + ry * 0.8 * (1 - Math.sqrt(1 - w * w * 0.98)); };
    const tuck = s.tuck == null ? 0.07 : s.tuck, sh = s.shoulder == null ? 0.05 : s.shoulder, sc = s.scallop || 0;
    const flank = (q) => q > qc ? -sh * Math.pow((q - qc) / (1 - qc), 1.7) : -tuck * Math.pow((qc - q) / qc, 2.1) - sc * Math.sin(clamp((qc - q) / qc, 0, 1) * PI) * (1 - Math.pow((qc - q) / qc, 3));
    const arch = (z) => { let y = 0; for (const w of wb) { const d = Math.abs(z - w); if (d < Ra) y = Math.max(y, wy + Math.sqrt(Ra * Ra - d * d)); } return y; };
    const fl = s.flare || [0.02, 0.03], bulge = (z, y) => { let b = 0; for (let i = 0; i < 2; i++) { const d = Math.hypot(z - wb[i], y - wy) - Ra; b += fl[i] * Math.exp(-Math.pow(Math.max(0, d) / (s.flareW || 0.16), 1.5)); } return b; };
    const yTop = (z) => yC(z) - endE(z) * 0.9, yBot = (z) => sill(z) + endE(z) * 0.7;
    // sideways bows: the middle of the nose, the windscreen and the tail sit further out than their edges
    const bo = C([[zR, -(s.bowR || 0.10)], ...(cb ? [[cb.z[3] + 0.001, -(cb.br || 0.12)], [cb.z[2], -(cb.br || 0.12) * 0.8], [(cb.z[1] + cb.z[2]) / 2, 0], [cb.z[1], (cb.bf || 0.2) * 0.75], [cb.z[0], cb.bf || 0.2]] : [[0, 0]]), [zF, s.bowF || 0.16]].filter((p, i, a) => !i || p[0] > a[i - 1][0] + 0.005));
    const fin = (x, y, z, lim) => { const k = smooth(zF - 0.55, zF, z), b = smooth(zR + 0.5, zR, z); let zz = z - nz(y) * k + tl(y) * b; const u = clamp(1 - (x / lim) * (x / lim), 0, 1); zz += bo(z) * u; return [x, y, zz]; };
    const sideX = (z, y) => { const b = yBot(z), t = yTop(z), q = clamp((y - b) / (t - b), 0, 1); return wide(z) + flank(q) + bulge(z, y); };
    const side = (z, y, sg, off) => { const w = sideX(z, y); return fin((sg || 1) * (w + (off || 0)), y, z, w); };
    const H = cb ? Math.max(...cb.roof.map((p) => p[1])) : 0, roof = cb ? C([[cb.z[3], yE(cb.z[3]) - 0.01], [lerp(cb.z[3], cb.z[2], 0.5), lerp(yE(cb.z[3]), cb.roof[cb.roof.length - 1][1], 0.5) + (cb.curveR == null ? 0.03 : cb.curveR)], ...asc(cb.roof), [lerp(cb.z[0], cb.z[1], 0.5), lerp(yE(cb.z[0]), cb.roof[0][1], 0.5) + (cb.curveF == null ? 0.022 : cb.curveF)], [cb.z[0], yE(cb.z[0]) - 0.01]]) : null;
    const xBf = cb ? (Array.isArray(cb.wb) ? C(asc(cb.wb)) : () => cb.wb) : null, xRf = cb ? (Array.isArray(cb.wr) ? C(asc(cb.wr)) : () => cb.wr) : () => 0.8;
    const xB = (z) => cb ? xBf(z) * hw : wide(z) * 0.86, yB = (z) => Math.min(yC(z), yE(z) + 0.05) + ((cb && cb.up) || 0), inCab = (z) => cb && z < cb.z[0] && z > cb.z[3];
    const gh = (z) => inCab(z) ? clamp((roof(z) - yB(z)) / (H - yB(z)), 0, 1) : 0, xS = (z) => { const h = gh(z), b = xB(z); return b - (b - xRf(z) * hw) * Math.pow(h, 1.25); };
    const deck = (x, z) => { const w = sideX(z, yTop(z)), u = clamp(Math.abs(x) / w, 0, 1), e = yE(z) - endE(z), c = yTop(z); let y = e + (c - e) * Math.pow(u, c > e ? (s.dish || 2.2) : (s.crown || 2.6)); if (s.fend) for (const f of s.fend) y += f.h * bump(z - f.z, f.l) * bump(Math.abs(x) - f.x, f.w); if (s.dome) y += s.dome.h * bump(x, s.dome.w) * smooth(s.dome.z[0] - 0.25, s.dome.z[0], z) * smooth(s.dome.z[1] + 0.3, s.dome.z[1], z); return y; };
    const topY = (x, z) => { let y = deck(x, z); if (inCab(z)) { const b = xB(z), rr = xRf(z) * hw, u = clamp((b - Math.abs(x)) / Math.max(0.02, b - rr), 0, 3), ys = yB(z) + (H - yB(z)) * Math.pow(u, 0.8), t = smin(roof(z) - (cb.dome || 0.03) * Math.pow(Math.abs(x) / rr, 2), ys, 0.05); y = smax(y, t, 0.012); } return y; };
    const over = (z, x, off) => { const w = sideX(z, yTop(z)); return fin(x, topY(x, z) + (off || 0), z, w); };
    // a point of the nose (or tail) seen from the front: on the flat of the face, or round the corner if it is further out
    const faceAt = (end) => (x, y, off) => { const z1 = end > 0 ? zF : zR; let z = z1; const ax = Math.abs(x); if (ax > sideX(z1, y)) { let a = z1, b = z1 - end * 1.3; for (let i = 0; i < 22; i++) { const m = (a + b) / 2; if (sideX(m, y) < ax) a = m; else b = m; } z = b; } let p; if (y > topY(x, z) + 0.002) { let a = z, b = z - end * 1.6; for (let i = 0; i < 22; i++) { const m = (a + b) / 2; if (topY(x, m) < y) a = m; else b = m; } z = b; } p = fin(x, y, z, Math.max(ax, sideX(z, y))); p[2] += end * (off || 0); return p; };
    return { s, zF, zR, hw, wb, Ra, wy, r, wide, sideX, side, over, topY, deck, yE, yC, yTop, yBot, arch, xB, xS, yB, roof, gh, H, inCab, front: faceAt(1), back: faceAt(-1), qc };
  }

  /* ---------- the shell as triangles ---------- */
  function shell(S, D) {
    const { zF, zR, wb, Ra, wy, s } = S, cb = s.cab, step = [0.34, 0.19, 0.10][D], st = [];
    for (let z = zR; z < zF; z += step) st.push(z);
    for (const e of [[0], [0, 0.012, 0.04, 0.10, 0.2, 0.36], [0, 0.005, 0.016, 0.035, 0.06, 0.10, 0.15, 0.22, 0.30, 0.42]][D]) st.push(zR + e, zF - e); if (!D) st.push(zF - 0.05, zF - 0.16, zR + 0.05, zR + 0.14);
    for (const w of wb) { const b = S.yBot(w), a0 = Math.asin(clamp((b - wy) / Ra, -1, 1)), ch = Math.cos(a0) * Ra, n = [6, 12, 20][D]; st.push(w - ch - 0.01, w + ch + 0.01); if (D) st.push(w - ch - 0.05, w + ch + 0.05); for (let i = 0; i <= n; i++) st.push(w + Math.cos(lerp(a0, PI - a0, i / n)) * Ra * 0.9996); }
    if (cb) { const e = D ? 0.02 : 0; for (const z of cb.z) st.push(z - e, z + e); if (D > 1) for (const z of [cb.z[1], cb.z[2]]) st.push(z - 0.055, z + 0.055); }
    if (s.pit) for (const z of [s.pit.z[0], s.pit.z[1]]) st.push(z - 0.006, z + 0.006); if (s.step) for (const z of s.step) st.push(z);
    st.sort((a, b) => a - b); const Z = st.filter((z, i) => z >= zR - 1e-6 && z <= zF + 1e-6 && (!i || z - st[i - 1] > (D ? 0.0035 : 0.008)));
    const qc = S.qc, Q = [[0, qc * 0.5, qc, 1], [0, 0.07, qc * 0.42, qc * 0.8, qc, lerp(qc, 1, 0.45), 0.94, 1], [0, 0.03, 0.10, qc * 0.34, qc * 0.62, qc * 0.86, qc * 0.965, qc, lerp(qc, 1, 0.10), lerp(qc, 1, 0.36), lerp(qc, 1, 0.66), 0.95, 0.985, 1]][D];
    const shelf = [[1], [0.5, 1], [0.12, 0.5, 0.9, 1]][D], ng = [2, 4, 7][D], nt = [2, 5, 8][D];
    const rows = [], info = [];
    for (const z of Z) {
      const b = S.yBot(z), t = S.yTop(z), ar = S.arch(z), row = [], xc = S.sideX(z, t), xb = Math.min(S.xB(z), xc * 0.985), h = S.gh(z), xs = lerp(xb * 0.72, S.xS(z), smooth(0, 0.12, h));
      for (const q of Q) { const y = Math.min(Math.max(lerp(b, t, q), ar), t - (q < 1 ? 0.004 * (1 - q) : 0)); row.push(S.side(z, y)); }
      const X = []; for (const k of shelf) X.push(lerp(xc, xb, k)); for (let i = 1; i <= ng; i++) { const u = i / ng; X.push(lerp(xb, xs, D ? 1 - Math.pow(1 - u, 1.5) : u)); } if (D) X.push(xs - 0.02, xs - 0.05); for (let i = 1; i <= nt; i++) X.push(lerp(xs - (D ? 0.05 : 0), 0, i / nt));
      for (const x of X) { const p = S.over(z, Math.max(0, x)); if (s.pit && z > s.pit.z[0] && z < s.pit.z[1] && x < s.pit.x) p[1] = Math.min(p[1], s.pit.y); row.push(p); }
      const n = row.length; for (let k = n - 2; k >= 0; k--) row.push([-row[k][0], row[k][1], row[k][2]]); rows.push(row); info.push(z);
    }
    const parts = [grid(rows, false)];
    // the nose and tail, closed with a bowed face
    for (const e of [1, -1]) { const h = rows[e > 0 ? rows.length - 1 : 0], n = (h.length + 1) / 2, nx = [4, 10, 16][D], R = [], z = e > 0 ? zF : zR; for (let k = 0; k < n; k++) { const p = h[k], r = []; for (let j = 0; j <= nx; j++) { const x = p[0] * (1 - 2 * j / nx); r.push(k >= Q.length ? S.over(z, x) : (() => { const w = S.sideX(z, p[1]); const f = e > 0 ? S.front(x, p[1]) : S.back(x, p[1]); return Math.abs(x) >= w - 1e-6 ? [x, p[1], p[2]] : f; })()); } R.push(r); } parts.push(grid(R, e > 0)); }
    // under the car and inside the arches
    const dark = []; dark.push(grid(rows.map((r) => [r[0], r[r.length - 1]]), true));
    for (const w of wb) for (const g of [1, -1]) { const n = [6, 12, 20][D], a0 = Math.asin(clamp((S.yBot(w) - wy) / Ra, -1, 1)), A = [], B = [], E = []; for (let i = 0; i <= n; i++) { const a = lerp(a0, PI - a0, i / n), z = w + Math.cos(a) * Ra, y = wy + Math.sin(a) * Ra, p = S.side(z, y, g), xi = g * (S.hw - 0.34); A.push(p); B.push([xi, y, z]); E.push([xi, Math.min(y, wy * 0.4), w]); } dark.push(grid([A, B], g > 0), grid([B, E], g > 0)); }
    return { parts, dark, rows, Z };
  }
  // a sheet of points with smooth normals
  function grid(rows, flip) {
    const R = rows.length, C = rows[0].length, P = new Float32Array(R * C * 3), N = new Float32Array(R * C * 3), idx = []; rows.forEach((r, i) => r.forEach((p, j) => { const o = (i * C + j) * 3; P[o] = p[0]; P[o + 1] = p[1]; P[o + 2] = p[2]; }));
    const tri = (a, b, c) => { const A = a * 3, B = b * 3, K = c * 3, ux = P[B] - P[A], uy = P[B + 1] - P[A + 1], uz = P[B + 2] - P[A + 2], vx = P[K] - P[A], vy = P[K + 1] - P[A + 1], vz = P[K + 2] - P[A + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx, l = Math.hypot(x, y, z); if (l < 1e-9) return; const w = 1 / Math.sqrt(l); for (const o of [A, B, K]) { N[o] += x * w; N[o + 1] += y * w; N[o + 2] += z * w; } idx.push(a, b, c); };
    for (let i = 0; i < R - 1; i++) for (let j = 0; j < C - 1; j++) { const a = i * C + j, b = a + 1, c = a + C + 1, d = a + C; if (flip) { tri(a, c, b); tri(a, d, c); } else { tri(a, b, c); tri(a, c, d); } }
    // points that sit on top of each other share a normal, so no seam shows
    const key = new Map(); for (let i = 0; i < R * C; i++) { const o = i * 3, k = Math.round(P[o] * 2000) + ',' + Math.round(P[o + 1] * 2000) + ',' + Math.round(P[o + 2] * 2000), q = key.get(k); if (q) q.push(i); else key.set(k, [i]); }
    for (const q of key.values()) if (q.length > 1) { let x = 0, y = 0, z = 0; for (const i of q) { x += N[i * 3]; y += N[i * 3 + 1]; z += N[i * 3 + 2]; } for (const i of q) { N[i * 3] = x; N[i * 3 + 1] = y; N[i * 3 + 2] = z; } }
    for (let i = 0; i < N.length; i += 3) { const l = Math.hypot(N[i], N[i + 1], N[i + 2]) || 1; N[i] /= l; N[i + 1] /= l; N[i + 2] /= l; }
    return { P, N, idx };
  }

  /* ---------- the pen ---------- */
  class Pen {
    constructor(S, size) {
      this.S = S; const s = S.s, pad = 0.04, Lz = s.L + pad * 2, Hy = (s.maxH || S.H || 1.1) + 0.06, Wx = s.W + (s.flareW ? 0.2 : 0.12); const k = this.k = size / Lz, sw = this.sw = Math.max(8, Math.round(size / 64)); this.w = size; const hs = Math.ceil(Hy * k), wt = Math.ceil(Wx * k); this.h = hs * 3 + wt + sw * 2; this.hs = hs; this.wt = wt; this.Wx = Wx; this.Hy = Hy; this.pad = pad;
      const mk = () => { const c = document.createElement('canvas'); c.width = this.w; c.height = this.h; const g = c.getContext('2d'); g.lineJoin = 'round'; g.lineCap = 'round'; return g; }; this.a = mk(); this.b = mk(); this.n = 0; this.sws = new Map();
      const zF = S.zF, zR = S.zR; this.V = { // left, right, top, front, back: from metres to picture
        L: (x, y, z) => [(zF + pad - z) * k, hs - y * k], R: (x, y, z) => [(z - zR + pad) * k, hs * 2 - y * k], T: (x, y, z) => [(zF + pad - z) * k, hs * 2 + (Wx / 2 - x) * k], F: (x, y, z) => [(Wx / 2 + x) * k, hs * 3 + wt - y * k], B: (x, y, z) => [(Wx / 2 - x) * k + Math.ceil(Wx * k) + 2, hs * 3 + wt - y * k] };
      this.box = { L: [0, 0, size, hs], R: [0, hs, size, hs], T: [0, hs * 2, size, wt], F: [0, hs * 2 + wt, Math.ceil(Wx * k), hs], B: [Math.ceil(Wx * k) + 2, hs * 2 + wt, Math.ceil(Wx * k), hs] };
    }
    static css(e, r, m) { return 'rgb(' + Math.round((e || 0) * 255) + ',' + Math.round(clamp(r == null ? 0.5 : r, 0.03, 1) * 255) + ',' + Math.round((m || 0) * 255) + ')'; }
    // draw a list of 3D points as an outline on the views named; st: { c colour (null: take it back to paint), r, m, e, line width in metres }
    poly(pts, views, st) {
      for (const v of views) { const f = this.V[v], b = this.box[v]; for (const [g, col] of [[this.a, st.c], [this.b, Pen.css(st.e, st.r, st.m)]]) { g.save(); g.beginPath(); g.rect(...b); g.clip(); if (st.c === null) { g.globalCompositeOperation = 'destination-out'; } g.beginPath(); pts.forEach((p, i) => { const q = f(p[0], p[1], p[2]); if (i) g.lineTo(q[0], q[1]); else g.moveTo(q[0], q[1]); }); g.fillStyle = g.strokeStyle = st.c === null ? '#000' : col; if (st.a != null) g.globalAlpha = st.a; if (st.line) { g.lineWidth = Math.max(0.8, st.line * this.k); if (st.close) g.closePath(); g.stroke(); } else { g.closePath(); g.fill(); if (st.round) { g.lineWidth = st.round * 2 * this.k; g.stroke(); } } g.restore(); } }
    }
    // a soft light-to-dark wash over what is already drawn inside an outline (reflections in glass, lamp bowls)
    wash(pts, views, stops, dir) { for (const v of views) { const f = this.V[v], g = this.a, q = pts.map((p) => f(p[0], p[1], p[2])); let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const p of q) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); } g.save(); g.beginPath(); g.rect(...this.box[v]); g.clip(); const l = dir === 'x' ? g.createLinearGradient(x0, 0, x1, 0) : g.createLinearGradient(0, y0, 0, y1); stops.forEach((s) => l.addColorStop(s[0], s[1])); g.fillStyle = l; g.beginPath(); q.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); g.fill(); g.restore(); } }
    // words and numbers, upright as seen by someone standing on that side. at: metres [z, y] on a side, [x, z] on top, [x, y] on an end
    text(v, str, at, size, st) {
      const p = v === 'L' || v === 'R' ? [0, at[1], at[0]] : v === 'T' ? [at[0], 0, at[1]] : [at[0], at[1], 0], q = this.V[v](...p); for (const [g, col] of [[this.a, st.c], [this.b, Pen.css(st.e, st.r, st.m)]]) { g.save(); g.beginPath(); g.rect(...this.box[v]); g.clip(); g.translate(q[0], q[1]); if (v === 'T') g.scale(1, -1), g.rotate(st.turn == null ? PI / 2 : st.turn); if (st.skew) g.transform(1, 0, -st.skew, 1, 0, 0); g.font = (st.w || '800') + ' ' + (size * this.k) + 'px ' + (st.f || '"Barlow Condensed","Arial Narrow",Arial,sans-serif'); g.textAlign = st.align || 'center'; g.textBaseline = 'middle'; if (st.edge) { g.lineWidth = st.edgeW * this.k; g.strokeStyle = g === this.a ? st.edge : col; g.strokeText(str, 0, 0, st.max ? st.max * this.k : undefined); } g.fillStyle = col; g.fillText(str, 0, 0, st.max ? st.max * this.k : undefined); g.restore(); }
    }
    swatch(c, r, m, e) { if (c === PAINT) return [this.w - 3, this.h - 3]; const key = [c, r, m, e].join(); let q = this.sws.get(key); if (!q) { const i = this.n++, sw = this.sw, per = Math.floor(this.w / sw) - 1, x = (i % per) * sw, y = this.h - sw * 2 + Math.floor(i / per) * sw; this.a.fillStyle = c; this.a.fillRect(x, y, sw, sw); this.b.fillStyle = Pen.css(e, r, m); this.b.fillRect(x, y, sw, sw); this.sws.set(key, q = [x + sw / 2, y + sw / 2]); } return q; }
  }

  /* ---------- putting a car together ---------- */
  function build(spec, r, D, size, finish) {
    const S = surface(spec, r), sk = shell(S, D), pen = new Pen(S, size), pos = [], nor = [], uv = [], ao = [], idx = [], zF = S.zF, zR = S.zR;
    const shadeAt = (x, y, z, ny) => { let k = lerp(0.62, 1, smooth(0.10, 0.46, y)); if (ny < 0) k *= 1 + ny * 0.45; return k; };
    const vert = (px, py, pz, nx, ny, nz, u, v, k) => { pos.push(px, py, pz); nor.push(nx, ny, nz); uv.push(u / pen.w, 1 - v / pen.h); ao.push(k); return pos.length / 3 - 1; };
    // the shell: each triangle takes the view it faces most
    for (const g of sk.parts) { const map = new Map(), { P, N } = g; for (let i = 0; i < g.idx.length; i += 3) { const q = [g.idx[i], g.idx[i + 1], g.idx[i + 2]]; let nx = 0, ny = 0, nz = 0, z = 0; for (const a of q) { nx += N[a * 3]; ny += N[a * 3 + 1]; nz += N[a * 3 + 2]; z += P[a * 3 + 2] / 3; } const ax = Math.abs(nx) * 1.02, ay = ny * 1.06, az = Math.abs(nz) * (Math.abs(z) > S.zF - 0.9 ? 1.25 : 0.95), v = az > ax && az > ay ? (nz > 0 ? 'F' : 'B') : ay > ax ? 'T' : nx > 0 ? 'L' : 'R', f = pen.V[v];
        for (const a of q) { const k = v + a; let o = map.get(k); if (o == null) { const A = a * 3, t = f(P[A], P[A + 1], P[A + 2]); o = vert(P[A], P[A + 1], P[A + 2], N[A], N[A + 1], N[A + 2], t[0], t[1], shadeAt(P[A], P[A + 1], P[A + 2], N[A + 1])); map.set(k, o); } idx.push(o); } } }
    const loose = (P, N, I, sw, k) => { const o = pos.length / 3; for (let i = 0; i < P.length; i += 3) vert(P[i], P[i + 1], P[i + 2], N[i], N[i + 1], N[i + 2], sw[0], sw[1], k == null ? shadeAt(P[i], P[i + 1], P[i + 2], N[i + 1]) : k); if (I) for (let i = 0; i < I.length; i++) idx.push(o + I[i]); else for (let i = 0; i < P.length / 3; i++) idx.push(o + i); };
    if (!spec.bare) { const blk = pen.swatch('#0a0b0d', 0.95, 0); for (const g of sk.dark) loose(g.P, g.N, g.idx, blk, 1); } else { pos.length = nor.length = uv.length = ao.length = idx.length = 0; }
    // a loose part from modelkit: put(shape, colour or FPBody.PAINT, roughness, metal, glow)
    const put = (g, c, rr, m, e) => { if (!g) return; const p = g.attributes.position.array, n = g.attributes.normal.array; loose(p, n, g.index ? g.index.array : null, pen.swatch(c, rr == null ? 0.6 : rr, m || 0, e || 0)); };
    const both = (f) => { f(1); f(-1); };
    finish({ S, pen, put, both, D, r });
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(nor), 3)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(uv), 2)); g.setAttribute('ao', new T.BufferAttribute(new Float32Array(ao), 1)); g.setIndex(pos.length / 3 > 65535 ? new T.BufferAttribute(new Uint32Array(idx), 1) : new T.BufferAttribute(new Uint16Array(idx), 1)); g.computeBoundingSphere();
    return { geo: g, pen, S, tris: idx.length / 3 };
  }
  // the pictures as textures
  function maps(pen, aniso) { const tx = (c, srgb) => { const t = new T.CanvasTexture(c); if (srgb) t.encoding = T.sRGBEncoding; t.premultiplyAlpha = true; t.anisotropy = aniso || 4; t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; return t; }; return { map: tx(pen.a.canvas, true), surf: tx(pen.b.canvas, false) }; }
  /* the material: paint where the picture is clear. uniforms: paint colour, brake 0..1, head 0..1, flake (how metallic) */
  function material(mp, o) {
    const m = new T.MeshStandardMaterial({ color: '#ffffff', roughness: 1, metalness: 1, envMapIntensity: o.env == null ? 1 : o.env }), U = m.userData.U = { uMap: { value: mp.map }, uSurf: { value: mp.surf }, uPaint: { value: new T.Color() }, uPS: { value: new T.Vector2(o.rough == null ? 0.30 : o.rough, o.flake == null ? 0.30 : o.flake) }, uBrake: { value: 0 }, uHead: { value: 0 }, uWet: { value: 0 } };
    U.uPaint.value.setRGB(...MK.rgb(o.paint));
    m.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, U);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float ao; varying vec2 vUvP; varying float vAo;').replace('#include <uv_vertex>', '#include <uv_vertex>\nvUvP = uv; vAo = ao;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uMap, uSurf; uniform vec3 uPaint; uniform vec2 uPS; uniform float uBrake, uHead; varying vec2 vUvP; varying float vAo;')
        .replace('#include <map_fragment>', 'vec4 tC = texture2D(uMap, vUvP); vec4 tS = texture2D(uSurf, vUvP); diffuseColor.rgb = (tC.rgb + (1.0 - tC.a) * uPaint) * vAo;')
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(tS.g + (1.0 - tS.a) * uPS.x, 0.04, 1.0);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = tS.b + (1.0 - tS.a) * uPS.y;')
        .replace('#include <emissivemap_fragment>', 'float eT = smoothstep(0.72, 0.95, tS.r), eH = smoothstep(0.25, 0.42, tS.r) * (1.0 - smoothstep(0.55, 0.72, tS.r)); totalEmissiveRadiance = tC.rgb * (eT * (0.16 + uBrake * 1.9) + eH * (0.22 + uHead * 2.4));')
        .replace('#include <aomap_fragment>', '#include <aomap_fragment>\nreflectedLight.indirectSpecular *= vAo;'); };
    m.customProgramCacheKey = () => 'fpbody'; return m;
  }
  window.FPBody = { surface, build, maps, material, grid, Pen, PAINT };
})();
