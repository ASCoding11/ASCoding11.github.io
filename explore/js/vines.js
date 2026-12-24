/*
 * Explore: ivy and other plants that climb a building's walls (see explore/ in README.md). Only a place with `vines` in its
 * place.js loads this file. The first half runs in the worker, after the buildings and their doors: it grows leaves over the
 * walls asked for and keeps them off windows, doors and archways, the way a gardener clips them. The second half runs on the
 * page: it paints the leaves and gives them their colour for the season.
 *
 * vines: [{ n: the building's name on the map, kind: 'english' | 'boston' | 'hydrangea',
 *           cover: how much of the wall it has taken, 0 to 1 (0.5: about half way up, in patches; 1: up to the eaves),
 *           face: [compass direction the wall looks, how many degrees either side], or leave it out for every wall,
 *           clear: [[x, y, half width, height], ...], places on the wall to keep free besides its windows and doors }]
 * A wall that fits more than one entry of the same building goes to the first.
 */
(function (G) {
  'use strict';
  const EX = G.EX = G.EX || {}, K = G.ASKit, PI = Math.PI, clamp = K.clamp, lerp = K.lerp, sstep = K.sstep, fbm = K.fbm;
  // id: its row in the picture and in the colours; size: how wide one card of leaves is (m); deep: how far it stands off the wall
  // where it is thick; near: how close its leaves are let come to a window's stone; flat: how closely the leaves lie to the wall
  const KINDS = {
    english: { id: 0, size: 0.44, deep: 0.17, near: 0.05, flat: 0.45 },
    boston: { id: 1, size: 0.50, deep: 0.08, near: 0.02, flat: 0.75 },
    hydrangea: { id: 2, size: 0.46, deep: 0.30, near: 0.08, flat: 0.3 }
  }, BARK = 3;

  /* ---------- growing it (in the worker) ---------- */
  if (EX.Town) {
    const TP = EX.Town.prototype, S = EX.surf;
    // build.js writes down the walls of the buildings marked here
    TP.vined = function () { this.place.vines.forEach(v => this.place.buildings.forEach(B => { if (B.n === v.n) B.vine = []; })); };

    // the windows of one stretch of wall, each with the stone round it: the sums the walls' own material does (surfaces.js, facade)
    function windows(A, q, put) {
      const s0 = q[5], s1 = q[6], o = q[9], L = q[10], H = q[11]; if (L <= 0) return;
      let bays = Math.floor((L - 0.5) / A.bay + 0.25); if (bays < 1) { if (L > A.bay * 0.62) bays = 1; else return; }
      const bw = L / bays, nf = 1 + Math.floor((H - A.gf - 0.25) / A.fh + 0.12);
      for (let fl = 0; fl < nf; fl++) {
        const y0 = fl ? A.gf + (fl - 1) * A.fh : 0, W = A.win[fl ? (fl > nf - 1.5 && nf > 2.5 ? 2 : 1) : 0], w = W[1], y = y0 + W[3]; let h = W[2]; if (y + h > H - 0.28) h = H - 0.4 - y;
        if (h < 0.7 || w > bw - 0.02) continue;
        for (let k = 0; k < bays; k++) { const x = o + (k + 0.5) * bw; if (x > s0 && x < s1) put(x - w / 2 - W[6], y - 0.17, x + w / 2 + W[6], y + h + W[6]); }
      }
    }

    TP.vines = function () {
      const T = this, D = T.detail, step = D > 1 ? 0.26 : D > 0 ? 0.33 : 0.48, cells = {}; T.grown = [];
      T.place.vines.forEach((v, vi) => T.place.buildings.forEach((B, no) => {
        if (B.n !== v.n || !B.vine) return;
        const kind = KINDS[v.kind], A = S.FA[B.s] || S.FA.brick, seed = no * 3.71 % 97, walls = new Map(); let run = 0;
        B.vine.forEach(q => {
          const id = q[0] + ' ' + q[1] + ' ' + q[2]; let w = walls.get(id); if (!w) { walls.set(id, w = { id, x: q[0], y: q[1], tx: q[2], ty: q[3], L: q[4], run, top: 0, keep: [] }); run += q[4]; }
          if (q.length < 9) { w.keep.push([q[5] - q[6] / 2 - 0.34, -9, q[5] + q[6] / 2 + 0.34, q[7] + 0.36]); return; }
          w.top = Math.max(w.top, q[11]); windows(A, q, (a, b, c, d) => w.keep.push([a, b, c, d]));
        });
        walls.forEach(w => {
          const nx = w.ty, ny = -w.tx, off = v.face ? Math.abs(((Math.atan2(nx, ny) * 180 / PI - v.face[0]) % 360 + 540) % 360 - 180) : 0; if (w.L < 0.5 || off > (v.face ? v.face[1] : 1) || B.vine[w.id]) return; B.vine[w.id] = 1;
          const along = (x, y) => [(x - w.x) * w.tx + (y - w.y) * w.ty, (x - w.x) * nx + (y - w.y) * ny], low = s => T.ground(w.x + w.tx * s + nx * 0.3, w.y + w.ty * s + ny * 0.3) - B.g;
          T.doors.forEach(d => { const q = along(d[0], d[1]); if (q[0] > -2 && q[0] < w.L + 2 && q[1] > -0.5 && q[1] < 3.6) w.keep.push([q[0] - 1.42, -9, q[0] + 1.42, low(q[0]) + 4.1]); });
          (v.clear || []).forEach(d => { const q = along(d[0], d[1]); if (Math.abs(q[1]) < 3) w.keep.push([q[0] - d[2], -9, q[0] + d[2], low(q[0]) + d[3]]); });
          grow(w, v, kind, seed, nx, ny, low);
        });

        function grow(w, v, kind, seed, nx, ny, low) {
          const R = K.RNG(Math.round(w.run * 10) + no * 101 + 7), H = w.top - 0.32, cx = w.x + w.tx * w.L / 2, cy = w.y + w.ty * w.L / 2, id = Math.floor(cx / 60) + '_' + Math.floor(cy / 60), out = cells[id] || (cells[id] = { p: [], n: [], u: [], c: [] }), c0 = v.cover;
          // how well it does at a point: above 0 there are leaves. It comes up from the ground in broad fans, with gaps
          const thrive = (s, y, lo) => {
            const u = w.run + s, hf = (y - lo) / (H - lo), top = c0 + (fbm(u * 0.10 + seed, 2.3, 2) - 0.5) * 0.95 * (1.15 - Math.abs(c0 - 0.5)) + (fbm(u * 0.6 + seed * 2, 7.7, 2) - 0.5) * 0.36;
            return (top - hf) * 2.2 + (fbm(u * 0.42 + seed, y * 0.35 + 40, 3) - 0.5) * 1.2 + 0.3 * Math.pow(1 - hf, 4);
          };
          const thick = (s, y) => fbm((w.run + s) * 1.15 + seed, y * 1.0 + 9, 3);
          // how far a point is from the nearest thing to keep clear of
          const room = (s, y) => { let d = 9; for (const k of w.keep) { const a = Math.max(k[0] - s, s - k[2]), b = Math.max(k[1] - y, y - k[3]), e = a > 0 && b > 0 ? Math.hypot(a, b) : Math.max(a, b); if (e < d) d = e; } return d; };
          // the leaves that hang together with the ground, on a grid: a clump cut off by windows or bare wall would float there, so it is left out
          const G0 = 0.3, nc = Math.ceil(w.L / G0) + 1, nr = Math.ceil((H + 3) / G0) + 1, on = new Uint8Array(nc * nr), at = (s, y) => { const i = Math.round(s / G0), j = Math.round((y + 2.5) / G0); return i < 0 || j < 0 || i >= nc || j >= nr ? 0 : on[i + j * nc]; }, todo = [];
          for (let i = 0; i < nc; i++) { const s = Math.min(w.L, i * G0), lo = low(s); for (let j = 0; j < nr; j++) { const y = j * G0 - 2.5; if (y < lo - G0 || y > H + G0 || thrive(s, y, lo) < 0 || room(s, y) < kind.near + 0.1) continue; const foot = y < lo + 0.9; on[i + j * nc] = foot ? 2 : 1; if (foot) todo.push(i + j * nc); } }
          while (todo.length) { const c = todo.pop(), i = c % nc, j = (c - i) / nc; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { const e = c + a + b * nc; if (i + a < 0 || i + a >= nc || j + b < 0 || j + b >= nr || on[e] !== 1) continue; on[e] = 2; todo.push(e); } }
          // one card: its middle (s along the wall, y up, z out), half its width and height, how it is turned and tilted, its picture, and how light it is
          const card = (s, y, z, hw, hh, turn, tip, side, cell, row, shade, flip) => {
            const l = Math.hypot(1, tip, side), N = [side / l, tip / l, 1 / l], rl = Math.hypot(N[2], N[0]), r0 = [N[2] / rl, 0, -N[0] / rl], u0 = [N[1] * r0[2], N[2] * r0[0] - N[0] * r0[2], -N[1] * r0[0]], c = Math.cos(turn), q = Math.sin(turn);
            const r = [0, 1, 2].map(i => r0[i] * c + u0[i] * q), u = [0, 1, 2].map(i => u0[i] * c - r0[i] * q), f = flip ? -1 : 1; z = Math.max(z, Math.abs(u[2]) * hh + Math.abs(r[2]) * hw + 0.012);
            const n = [N[0] * 0.45, N[1] * 0.45 + 0.08, N[2] * 0.6 + 0.4], nl = Math.hypot(...n), a = R() * 255, b = R() * 255, e = 0.004;
            [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(k => {
              const p = [0, 1, 2].map(i => r[i] * k[0] * hw * f + u[i] * k[1] * hh), S1 = s + p[0], Z = z + p[2];
              out.p.push(w.x + w.tx * S1 + nx * Z, B.g + y + p[1], -(w.y + w.ty * S1 + ny * Z)); out.n.push(Math.round((w.tx * n[0] + nx * n[2]) / nl * 127), Math.round(n[1] / nl * 127), Math.round(-(w.ty * n[0] + ny * n[2]) / nl * 127), 0);
              out.u.push(Math.round(((cell + (k[0] + 1) / 2 * (1 - 2 * e) + e) / 4) * 65535), Math.round(((3 - row + (k[1] + 1) / 2 * (1 - 2 * e) + e) / 4) * 65535)); out.c.push(a, b, clamp(shade, 0, 1.25) * 200, row * 60);
            });
          };
          // two passes: a dark bed of leaves close to the wall, then the leaves in the light
          for (let pass = 0; pass < 2; pass++) {
            const st = step * (pass ? 1 : 1.55), half = kind.size / 2 * st / 0.26 * (pass ? 1 : 0.92);
            for (let s = st * 0.3; s < w.L; s += st) {
              const lo = low(s); for (let y = lo + st * 0.25; y < H; y += st) {
                const a = clamp(s + (R() - 0.5) * st, 0.05, w.L - 0.05), h = y + (R() - 0.5) * st, m = thrive(a, h, lo), r1 = R(), r2 = R(), r3 = R(), r4 = R(); if (m < (pass ? 0 : 0.12) || at(a, h) < 2) continue;
                const d = room(a, h); if (d < kind.near + 0.05) continue; const k = sstep(0, 0.5, m), t = thick(a, h), hw = Math.min(half * lerp(0.72, 1.12, r1) * lerp(0.6, 1, k), d - kind.near + 0.03, H + 0.25 - h); if (hw < 0.1) continue;
                const body = kind.deep * k * sstep(0, 0.45, d) * (0.25 + 1.5 * sstep(0.25, 0.75, t));
                if (!pass) { card(a, h, 0.02 + body * 0.35, hw, hw, (r2 - 0.5) * 1.2, 0.12, 0, 0, kind.id, 0.30 + 0.16 * r4, r4 > 0.5); continue; }
                // the mass is lumpy: a card leans with the lump it sits on, and hollows are darker
                const gs = (thick(a + 0.12, h) - t) * kind.deep * 9, gy = (thick(a, h + 0.12) - t) * kind.deep * 9;
                card(a, h, 0.03 + body * (0.6 + 0.4 * r2), hw, hw, (r3 - 0.5) * 0.9, (0.18 + 0.34 * r4) * (1 - kind.flat * 0.6) - gy, (r2 - 0.5) * 0.7 * (1 - kind.flat * 0.6) - gs, r1 < 0.16 ? 0 : r2 < 0.5 ? 1 : 2, kind.id, lerp(0.56, 1.02, sstep(0.2, 0.72, t)) * lerp(0.93, 1.05, r4) * lerp(0.86, 1, k), r3 > 0.5);
              }
            }
          }
          // young shoots feeling their way out over the bare wall
          const gap = step * 1.25; for (let s = 0.1; s < w.L; s += gap) { const lo = low(s); for (let y = lo + 0.3; y < H - 0.2; y += gap) { const a = clamp(s + (R() - 0.5) * gap, 0.1, w.L - 0.1), h = y + (R() - 0.5) * gap, m = thrive(a, h, lo), r1 = R(), r2 = R(), r3 = R(); if (m < -0.16 || m > 0.1 || r1 > 0.42) continue; const hh = lerp(0.2, 0.42, r2), d = room(a, h); if (d < hh * 0.8 || h + hh > H || at(a, h - hh * 0.8) < 2) continue; card(a, h, 0.02, hh * 0.5, hh, (r3 - 0.5) * 1.5, 0.06, 0, 3, kind.id, 0.95, r1 > 0.2); } }
          // old stems, thick at the foot
          for (let s = 0.4 + R(); s < w.L; s += 0.9 + R() * 1.6) { const lo = low(s); if (thrive(s, lo + 0.8, lo) < 0.05 || room(s, lo + 0.6) < 0.15) continue; climb(s, lo - 0.1, (R() - 0.5) * 0.4, lerp(0.014, 0.032, R()), 3 + Math.floor(R() * 7), lo); }
          function climb(s, y, lean, wd, n, lo) {
            for (let i = 0; i < n; i++) {
              lean = clamp(lean + (R() - 0.5) * 0.7, -0.9, 0.9); const l = 0.42, s1 = s + Math.sin(lean) * l, y1 = y + Math.cos(lean) * l; if (s1 < 0.05 || s1 > w.L - 0.05 || y1 > H || room((s + s1) / 2, (y + y1) / 2) < 0.06 || thrive(s1, y1, lo) < -0.05) return;
              card((s + s1) / 2, (y + y1) / 2, 0.016 + wd * 0.5, wd, l * 0.54, -lean, 0, 0, i % 4, BARK, 0.7 + 0.4 * R(), false); wd *= 0.88; if (wd > 0.012 && R() < 0.3) climb(s1, y1, lean + (R() < 0.5 ? 0.8 : -0.8), wd * 0.7, 2 + Math.floor(R() * 4), lo); s = s1; y = y1;
            }
          }
        }
      }));
      Object.keys(cells).forEach(id => {
        const c = cells[id], n = c.p.length / 12; if (!n) return; const idx = new Uint32Array(n * 6); for (let i = 0; i < n; i++) idx.set([i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3], i * 6);
        T.grown.push({ pos: new Float32Array(c.p), nrm: new Int8Array(c.n), uv: new Uint16Array(c.u), col: new Uint8Array(c.c), idx });
      });
    };
  }

  /* ---------- drawing it (on the page) ---------- */
  // Each kind's three colours in a season, laid over near-white leaves: two that take turns in drifts across the wall, and one
  // for a leaf here and there. English ivy stays green all year; Boston ivy turns scarlet before it drops.
  const BROWN = [[0.105, 0.075, 0.05], [0.14, 0.105, 0.07], [0.09, 0.07, 0.05]];
  const COLOURS = {
    summer: [[[0.070, 0.128, 0.024], [0.100, 0.172, 0.030], [0.165, 0.250, 0.055]], [[0.085, 0.180, 0.036], [0.110, 0.225, 0.044], [0.160, 0.270, 0.060]], [[0.090, 0.170, 0.042], [0.120, 0.215, 0.050], [0.170, 0.260, 0.075]], BROWN],
    spring: [[[0.076, 0.138, 0.025], [0.115, 0.200, 0.034], [0.205, 0.315, 0.062]], [[0.150, 0.270, 0.050], [0.200, 0.310, 0.060], [0.300, 0.230, 0.080]], [[0.140, 0.250, 0.052], [0.190, 0.300, 0.066], [0.240, 0.330, 0.090]], BROWN],
    autumn: [[[0.068, 0.118, 0.022], [0.096, 0.154, 0.028], [0.155, 0.185, 0.045]], [[0.420, 0.050, 0.030], [0.560, 0.130, 0.036], [0.200, 0.190, 0.045]], [[0.420, 0.330, 0.055], [0.560, 0.430, 0.075], [0.190, 0.240, 0.060]], BROWN]
  };
  // half of each leaf's outline, from the stalk to the tip and as shares of its length: [the bend, then the point], the points staying sharp
  const LEAF = [
    [[0.20, 0.13, 0.50, 0.00], [0.33, -0.17, 0.52, -0.42], [0.25, -0.50, 0, -1]],
    [[0.30, 0.20, 0.55, -0.06], [0.72, -0.34, 0.56, -0.74], [0.36, -0.60, 0.27, -0.62], [0.17, -0.80, 0, -1]],
    [[0.34, 0.14, 0.42, -0.24], [0.44, -0.70, 0, -1]]
  ], VEIN = [[[0.44, -0.03], [0.44, -0.40]], [[0.42, -0.12], [0.46, -0.62]], [[0.32, -0.24], [0.32, -0.46], [0.24, -0.66]]];

  // Four pictures for each kind: three of leaves lying over one another like tiles, tips down, and one shoot. Painted three times:
  // in colour, in white for the cut-out, and as the way each half of each leaf faces.
  function paint(T, Q, R) {
    const px = Q > 1 ? 384 : Q > 0 ? 256 : 192, n = px * 4, mk = () => { const c = document.createElement('canvas'); c.width = c.height = n; return c.getContext('2d', { willReadFrequently: true }); }, col = mk(), cut = mk(), nor = mk();
    col.fillStyle = 'rgb(120,122,112)'; cut.fillStyle = '#000'; nor.fillStyle = 'rgb(128,128,255)'; [col, cut, nor].forEach(c => c.fillRect(0, 0, n, n));
    const facing = (x, y) => { const l = Math.hypot(x, y, 1); return `rgb(${Math.round((x / l * 0.5 + 0.5) * 255)},${Math.round((y / l * 0.5 + 0.5) * 255)},${Math.round((1 / l * 0.5 + 0.5) * 255)})`; };
    const outline = (c, k, l, side) => { const q = LEAF[k]; c.beginPath(); c.moveTo(0, 0); if (side >= 0) q.forEach(a => c.quadraticCurveTo(a[0] * l, a[1] * l, a[2] * l, a[3] * l)); else c.lineTo(0, -l); if (side <= 0) for (let i = q.length - 1; i >= 0; i--) { const a = q[i], e = i ? q[i - 1] : [0, 0, 0, 0]; c.quadraticCurveTo(-a[0] * l, a[1] * l, -e[2] * l, e[3] * l); } c.closePath(); };
    const leaf = (k, x, y, rot, l, v, warm, tx, ty) => {
      [col, cut, nor].forEach(c => { c.save(); c.translate(x, y); c.rotate(rot); });
      cut.fillStyle = '#fff'; outline(cut, k, l, 0); cut.fill();
      const tone = (m, a) => `rgba(${Math.round(clamp(v * m * (1 + warm), 0, 1) * 255)},${Math.round(clamp(v * m, 0, 1) * 255)},${Math.round(clamp(v * m * (1 - warm), 0, 1) * 255)},${a === undefined ? 1 : a})`, g = col.createLinearGradient(-l * 0.4, 0, l * 0.4, -l * 0.7);
      g.addColorStop(0, tone(0.8)); g.addColorStop(0.55, tone(1)); g.addColorStop(1, tone(1.12)); col.shadowColor = 'rgba(8,10,4,0.85)'; col.shadowBlur = l * 0.16; col.shadowOffsetY = l * 0.05; col.fillStyle = g; outline(col, k, l, 0); col.fill(); col.shadowColor = 'transparent';
      col.strokeStyle = tone(k === 0 ? 1.5 : 1.26, k === 0 ? 0.7 : 0.5); col.lineWidth = Math.max(0.7, l * 0.022); col.beginPath(); col.moveTo(0, 0); col.lineTo(0, -l * 0.94); VEIN[k].forEach((q, i) => [-1, 1].forEach(s => { const y0 = k === 2 ? q[1] * l * 0.72 : 0; col.moveTo(0, y0); col.lineTo(s * q[0] * l, q[1] * l); })); col.stroke();
      // the halves fold up a little from the rib; canvas y runs down, the picture's up
      const c = Math.cos(rot), s = Math.sin(rot); [-1, 1].forEach(h => { const a = -h * 0.34, wx = a * c + tx, wy = -a * s + ty; nor.fillStyle = facing(wx, wy); outline(nor, k, l, h); nor.fill(); });
      [col, cut, nor].forEach(q => q.restore());
    };
    const line = (x0, y0, x1, y1, w, colour) => { [[col, colour], [cut, '#fff']].forEach(q => { q[0].strokeStyle = q[1]; q[0].lineWidth = w; q[0].lineCap = 'round'; q[0].beginPath(); q[0].moveTo(x0, y0); q[0].lineTo(x1, y1); q[0].stroke(); }); };
    for (let k = 0; k < 4; k++) for (let cell = 0; cell < 4; cell++) {
      const rnd = K.RNG(211 + k * 29 + cell * 7), ox = cell * px, oy = k * px; [col, cut, nor].forEach(c => { c.save(); c.beginPath(); c.rect(ox, oy, px, px); c.clip(); c.translate(ox, oy); });
      if (k === BARK) { cut.fillStyle = '#fff'; cut.fillRect(0, 0, px, px); for (let i = 0; i < 70; i++) { const x = rnd() * px, v = Math.round((0.45 + 0.55 * rnd()) * 255); col.strokeStyle = `rgba(${v},${v},${v},0.6)`; col.lineWidth = px * (0.01 + 0.05 * rnd()); col.beginPath(); col.moveTo(x, -5); col.quadraticCurveTo(x + (rnd() - 0.5) * px * 0.3, px / 2, x + (rnd() - 0.5) * px * 0.2, px + 5); col.stroke(); } const g = nor.createLinearGradient(0, 0, px, 0); g.addColorStop(0, facing(-1.4, 0)); g.addColorStop(0.5, facing(0, 0)); g.addColorStop(1, facing(1.4, 0)); nor.fillStyle = g; nor.fillRect(0, 0, px, px); }
      else if (cell === 3) {
        let x = px * 0.5, y = px * 0.99; const st = [[x, y]]; for (let i = 0; i < 9; i++) { x += (rnd() - 0.5) * px * 0.1; y -= px * 0.093; st.push([x, y]); } for (let i = 1; i < st.length; i++) line(...st[i - 1], ...st[i], px * (0.02 - i * 0.0012), 'rgb(150,122,92)');
        for (let i = 1; i < st.length; i++) { const f = i / st.length, l = px * lerp([0.24, 0.26, 0.2][k], 0.08, f), h = i % 2 ? 1 : -1, a = h * (1.25 - 0.5 * f + (rnd() - 0.5) * 0.4), x1 = st[i][0] + Math.sin(a) * l * 0.35, y1 = st[i][1] - Math.cos(a) * l * 0.35; line(...st[i], x1, y1, px * 0.008, 'rgb(170,150,110)'); leaf(k, x1, y1, a + h * 0.35, l, 0.72 + 0.28 * rnd(), (rnd() - 0.5) * 0.12, (rnd() - 0.5) * 0.4, 0.15); }
      } else {
        // the first is a thick bed; the other two are looser, so that the leaves of cards behind show between theirs and no card stands out as one
        const l0 = px * [0.215, 0.29, 0.21][k], m = [[7, 5, 7], [5, 4, 5]][cell ? 1 : 0][k], spots = [];
        for (let i = 0; i < m; i++) for (let j = 0; j < m; j++) { const x = (i + 0.5 + (rnd() - 0.5) * 1.1) / m, y = (j + 0.5 + (rnd() - 0.5) * 1.1) / m, rim = Math.max(Math.abs(x - 0.5), Math.abs(y - 0.5)); if (cell && rnd() < 0.12 || rim > 0.36 && rnd() < 0.35) continue; spots.push([x, y, rnd()]); }
        spots.sort((a, b) => a[2] - b[2]).forEach((q, i) => {
          const l = l0 * lerp(0.6, 1.12, rnd()), x = clamp(q[0] * px, l * 0.5, px - l * 0.5), y = clamp(q[1] * px - l * 0.45, l * 0.12, px - l * 1.02), f = i / spots.length;
          leaf(k, x, y, PI + (rnd() - 0.5) * 1.7, l, lerp(0.56, 0.9, Math.pow(f, 0.7)) * lerp(0.8, 1.1, rnd()), (rnd() - 0.5) * 0.16, (rnd() - 0.5) * 0.8, (rnd() - 0.5) * 0.7 + 0.1);
        });
      }
      [col, cut, nor].forEach(c => c.restore());
    }
    const turn = (c, alpha) => { const d = c.getImageData(0, 0, n, n).data, o = new Uint8Array(d.length); if (alpha) { const a = alpha.getImageData(0, 0, n, n).data; for (let i = 0; i < d.length; i += 4) d[i + 3] = a[i]; } for (let y = 0; y < n; y++) o.set(d.subarray(y * n * 4, (y + 1) * n * 4), (n - 1 - y) * n * 4); const t = new T.DataTexture(o, n, n, T.RGBAFormat, T.UnsignedByteType); t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.anisotropy = Math.min(8, R.capabilities.getMaxAnisotropy()); t.needsUpdate = true; return t; };
    return { map: turn(col, cut), normalMap: turn(nor), n };
  }

  EX.Vines = function (W, T, list) {
    const V = this, S = EX.surf, tex = paint(T, W.quality, W.renderer), colours = { value: Array.from({ length: 12 }, () => new T.Vector3()) }, drop = function () { this.array = null; };
    const mat = S.patch(new T.MeshStandardMaterial({ map: tex.map, normalMap: tex.normalMap, roughness: 0.6, metalness: 0, vertexColors: true, side: T.DoubleSide, alphaTest: 0.4, alphaToCoverage: true }), {
      key: 'vine', ivy: 1, cut: tex.n / 2, crown: 0.22, spec: 0.6, uniforms: { uVine: colours },
      // a card's colour: which of its kind's colours, by drifts across the wall and by chance
      vert: ['uniform vec3 uVine[12];\n', 'vec3 vw = (mWI * vec4(transformed, 1.0)).xyz; int vk = int(color.a * 4.25 + 0.5) * 3; float vd = texture2D(uNoise, vec2(vw.x + vw.z, vw.y * 1.4) * 0.043).r; vec3 vc = mix(uVine[vk], uVine[vk + 1], smoothstep(0.32, 0.68, vd * 0.6 + color.r * 0.4)); vc = mix(vc, uVine[vk + 2], smoothstep(0.80, 0.98, color.g * 0.72 + (1.0 - vd) * 0.4)); vColor = vec4(vc * color.b * 1.275 * 1.35, 1.0);\n']
    });
    mat.envMapIntensity = 0.4;
    V.season = s => { (COLOURS[s] || COLOURS.summer).forEach((k, i) => k.forEach((c, j) => colours.value[i * 3 + j].set(...c))); };
    V.season(W.season); V.cards = 0;
    list.forEach(o => {
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(o.pos, 3)); g.setAttribute('normal', new T.BufferAttribute(o.nrm, 4, true)); g.setAttribute('uv', new T.BufferAttribute(o.uv, 2, true)); g.setAttribute('color', new T.BufferAttribute(o.col, 4, true)); g.setIndex(new T.BufferAttribute(o.idx, 1)); g.computeBoundingSphere(); V.cards += o.idx.length / 6;
      for (const k in g.attributes) g.attributes[k].onUpload(drop); g.index.onUpload(drop); const m = new T.Mesh(g, mat); m.matrixAutoUpdate = false; m.name = 'vines'; W.scene.add(m);
    });
  };
})(typeof self !== 'undefined' ? self : this);
