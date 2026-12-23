/*
 * carkit.js: road cars and wheels for the site's three.js games, made in code. Load it after modelkit.js; it adds to MK.
 *
 *   MK.car(spec)     one car as { geo, tail, wheels: [{ x, y, z, r, w, front }], spec, tris }
 *                    geo is the whole body in one geometry (paint, glass, lights, trim), tail the rear lights on their own
 *                    so a game can brighten them when braking. Draw both with MK.mat({ env }).
 *   MK.wheel(opts)   one wheel turning round the x axis, the same from both sides, so a game can use one InstancedMesh
 *   MK.buggy(spec)   an open dune buggy with a roll cage, a driver and long suspension, given back the same way as MK.car
 *   MK.racer(spec)   an open-wheel racing car with wings, sidepods and a halo
 *   MK.kart(spec)    a toy go-kart with a driver, as two shapes: one to paint and one in its own colours
 *   MK.CARS          ready shapes: hatch, compact, sedan, exec, coupe, gt, muscle, suv, offroad, pickup, van, super, hyper,
 *                    concept, convertible, classic
 *
 * Metres, wheels standing on y = 0, the car's middle at x = z = 0, nose to +z. MK.car({ kind: 'coupe', paint: '#e2322a' })
 * is enough; anything in the ready shape can be changed (L, W, wr ...). How a body is made: a skin over cross-sections
 * from tail to nose. Each section runs up the side, over the shoulder and across the top; `top` is the outline seen from
 * the side ([z, y] points: boot, belt line, bonnet), `bot` the lower edge, and the wheel arches are cut as true circles.
 * The cabin is a second skin going up from the belt line, with the windows as cells of it, so glass edges are sharp.
 */
(function () {
  'use strict';
  const T = window.THREE, MK = window.MK;
  if (!T || !MK || MK.car) return;
  const { clamp, lerp, smooth, bump } = MK, PI = Math.PI;

  // A game with its own materials (team paint, clear coat, decals) asks for `parts: true` and gets the pieces apart
  // instead of one shape: paint, second (the accent colour), glass, trim (everything else, coloured per vertex), lamp.
  const tag = (g, t) => { g.userData.tag = t; return g; };
  function split(list) { const by = {}, res = {}; for (const g of list) (by[g.userData.tag || 'trim'] = by[g.userData.tag || 'trim'] || []).push(g); for (const k in by) res[k] = MK.join(by[k]); return res; }
  // a curve through [x, y] points that never overshoots them
  function curve(pts) {
    const n = pts.length - 1, X = pts.map((p) => p[0]), Y = pts.map((p) => p[1]), d = [], m = [];
    for (let i = 0; i < n; i++) d.push((Y[i + 1] - Y[i]) / (X[i + 1] - X[i] || 1e-6));
    for (let i = 0; i <= n; i++) { const a = d[i - 1], b = d[i]; m.push(a == null ? b : b == null ? a : a * b <= 0 ? 0 : 2 * a * b / (a + b)); }
    return (x) => {
      if (x <= X[0]) return Y[0]; if (x >= X[n]) return Y[n];
      let i = 0; while (x > X[i + 1]) i++;
      const h = X[i + 1] - X[i], u = (x - X[i]) / h, u2 = u * u, u3 = u2 * u;
      return (2 * u3 - 3 * u2 + 1) * Y[i] + (u3 - 2 * u2 + u) * h * m[i] + (-2 * u3 + 3 * u2) * Y[i + 1] + (u3 - u2) * h * m[i + 1];
    };
  }
  // A sheet of rows x cols points, split into pieces by what each cell is made of. Normals are worked out over the whole
  // sheet first, so a window sits in the bodywork without a visible crease, but its edge is sharp.
  function sheet(rows, kindAt, flip) {
    const R = rows.length, C = rows[0].length, N = new Float32Array(R * C * 3), at = (i, j) => (i * C + j) * 3, P = (i, j) => rows[i][j];
    const add = (a, b, c, ia, ib, ic) => {
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2]; let x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
      if (flip) { x = -x; y = -y; z = -z; } for (const k of [ia, ib, ic]) { N[k] += x; N[k + 1] += y; N[k + 2] += z; }
    };
    for (let i = 0; i < R - 1; i++) for (let j = 0; j < C - 1; j++) { const a = P(i, j), b = P(i, j + 1), c = P(i + 1, j + 1), d = P(i + 1, j); add(a, b, c, at(i, j), at(i, j + 1), at(i + 1, j + 1)); add(a, c, d, at(i, j), at(i + 1, j + 1), at(i + 1, j)); }
    const out = {};
    for (let i = 0; i < R - 1; i++) for (let j = 0; j < C - 1; j++) {
      const k = kindAt(i, j); if (!k) continue; const o = out[k] || (out[k] = { pos: [], nor: [], idx: [], map: {} });
      const v = (r, c) => { const id = r * C + c; if (o.map[id] != null) return o.map[id]; const p = P(r, c), q = at(r, c), l = Math.hypot(N[q], N[q + 1], N[q + 2]) || 1; o.pos.push(p[0], p[1], p[2]); o.nor.push(N[q] / l, N[q + 1] / l, N[q + 2] / l); return (o.map[id] = o.pos.length / 3 - 1); };
      const a = v(i, j), b = v(i, j + 1), c = v(i + 1, j + 1), d = v(i + 1, j); if (flip) o.idx.push(a, c, b, a, d, c); else o.idx.push(a, b, c, a, c, d);
    }
    const res = {};
    for (const k in out) { const o = out[k], g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(o.pos), 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(o.nor), 3)); g.setIndex(o.idx); res[k] = g; }
    return res;
  }
  MK.sheet = sheet; MK.curve = curve;

  /* The ready shapes. L length, W width, H roof height, wb [front, rear] axle z, wr wheel radius, ww wheel width,
   * top [[z, y], ...] tail to nose, bot lowest edge (a number or points), cab { z: [windscreen foot, windscreen top,
   * rear window top, rear window foot], w: [width at the belt, at the roof] as shares of W/2, b: middle door pillar z },
   * lamp / rear: head and tail light shapes, grille, and extras (wing, lip, scoop, rails, spare, bar, bed, open, clad). */
  const S = MK.CARS = {
    hatch: { L: 3.9, W: 1.72, H: 1.5, wb: [1.24, -1.24], wr: 0.31, top: [[-1.95, 0.90], [-1.7, 0.97], [-0.6, 0.95], [0.9, 0.92], [1.5, 0.85], [1.95, 0.74]], bot: 0.24, cab: { z: [0.98, 0.28, -1.32, -1.82], w: [0.90, 0.72], b: [-0.32] }, lamp: 'oval', rear: 'tall', doors: [0.62, -0.32, -1.08] },
    compact: { L: 3.6, W: 1.66, H: 1.52, wb: [1.16, -1.16], wr: 0.29, top: [[-1.8, 0.88], [-1.6, 0.95], [-0.4, 0.94], [0.85, 0.92], [1.4, 0.85], [1.8, 0.74]], bot: 0.24, cab: { z: [0.98, 0.18, -1.1, -1.68], w: [0.92, 0.70], b: [-0.42] }, lamp: 'round', rear: 'round', doors: [0.6, -0.42] },
    sedan: { L: 4.6, W: 1.82, H: 1.45, wb: [1.42, -1.36], wr: 0.33, top: [[-2.3, 0.90], [-2.05, 0.97], [-1.3, 0.97], [0, 0.94], [1.0, 0.92], [1.8, 0.85], [2.3, 0.74]], bot: 0.22, cab: { z: [1.02, 0.28, -0.92, -1.62], w: [0.88, 0.70], b: [-0.28] }, lamp: 'slim', rear: 'wide', doors: [0.68, -0.28, -1.05] },
    exec: { L: 5.05, W: 1.9, H: 1.47, wb: [1.6, -1.5], wr: 0.36, top: [[-2.52, 0.92], [-2.3, 1.0], [-1.4, 1.01], [0, 0.98], [1.1, 0.96], [2.0, 0.91], [2.52, 0.80]], bot: 0.22, cab: { z: [1.12, 0.34, -1.0, -1.75], w: [0.88, 0.70], b: [-0.3] }, lamp: 'slim', rear: 'wide', grille: 'chrome', doors: [0.76, -0.3, -1.2], chrome: true },
    coupe: { L: 4.4, W: 1.86, H: 1.29, wb: [1.4, -1.3], wr: 0.34, top: [[-2.2, 0.86], [-1.95, 0.94], [-1.2, 0.91], [0, 0.84], [0.9, 0.82], [1.7, 0.74], [2.2, 0.61]], bot: 0.18, cab: { z: [0.86, 0.02, -0.72, -1.78], w: [0.86, 0.66], b: [-0.62] }, lamp: 'slim', rear: 'wide', doors: [0.55, -0.62], lip: true },
    gt: { L: 4.7, W: 1.92, H: 1.28, wb: [1.5, -1.38], wr: 0.36, top: [[-2.35, 0.82], [-2.1, 0.92], [-1.3, 0.91], [-0.3, 0.85], [0.6, 0.83], [1.6, 0.78], [2.35, 0.62]], bot: 0.18, cab: { z: [0.56, -0.24, -0.86, -1.95], w: [0.84, 0.64], b: [-0.85] }, lamp: 'oval', rear: 'round', doors: [0.3, -0.85], grille: 'oval', haunch: 0.03 },
    muscle: { L: 4.85, W: 1.94, H: 1.33, wb: [1.56, -1.4], wr: 0.36, top: [[-2.42, 0.92], [-2.3, 0.98], [-1.6, 0.98], [-0.3, 0.93], [0.5, 0.93], [1.9, 0.89], [2.42, 0.82]], bot: 0.22, cab: { z: [0.5, -0.12, -0.95, -1.85], w: [0.86, 0.68], b: [-0.8] }, lamp: 'twin', rear: 'bar', grille: 'wide', doors: [0.25, -0.8], scoop: true, haunch: 0.03, square: 1 },
    suv: { L: 4.6, W: 1.92, H: 1.74, wb: [1.42, -1.36], wr: 0.39, top: [[-2.3, 1.08], [-2.1, 1.14], [-0.6, 1.12], [1.05, 1.09], [1.8, 1.05], [2.3, 0.95]], bot: 0.36, cab: { z: [1.1, 0.42, -1.66, -2.1], w: [0.90, 0.72], b: [-0.3, -1.2] }, lamp: 'slim', rear: 'tall', grille: 'wide', doors: [0.72, -0.3, -1.15], rails: true, clad: true },
    offroad: { L: 4.3, W: 1.96, H: 1.98, wb: [1.36, -1.3], wr: 0.46, ww: 0.3, top: [[-2.15, 1.24], [-2.05, 1.28], [0.8, 1.27], [1.9, 1.22], [2.15, 1.14]], bot: 0.52, cab: { z: [0.94, 0.66, -1.92, -2.06], w: [0.94, 0.84], b: [-0.25, -1.1] }, lamp: 'round', rear: 'tall', grille: 'slots', doors: [0.6, -0.25, -1.05], spare: true, bar: true, clad: true, square: 1 },
    pickup: { L: 5.3, W: 1.98, H: 1.86, wb: [1.74, -1.62], wr: 0.42, ww: 0.28, top: [[-2.65, 1.16], [-2.55, 1.19], [-0.6, 1.19], [1.3, 1.17], [2.3, 1.12], [2.65, 1.04]], bot: 0.44, cab: { z: [1.28, 0.66, -0.42, -0.62], w: [0.90, 0.76], b: [0.16] }, lamp: 'square', rear: 'tall', grille: 'wide', doors: [0.98, 0.16, -0.56], bed: [-2.5, -0.74, 0.46], clad: true, square: 1 },
    van: { L: 4.9, W: 1.96, H: 2.05, wb: [1.56, -1.5], wr: 0.35, top: [[-2.45, 1.12], [-2.35, 1.16], [0.9, 1.14], [1.9, 1.08], [2.45, 0.90]], bot: 0.3, cab: { z: [1.86, 1.1, -2.28, -2.4], w: [0.96, 0.84], b: [0.3, -0.95] }, lamp: 'square', rear: 'tall', doors: [1.2, 0.3, -0.95], square: 1 },
    super: { L: 4.5, W: 2.0, H: 1.14, wb: [1.42, -1.34], wr: 0.35, ww: 0.3, top: [[-2.25, 0.84], [-1.95, 0.93], [-1.2, 0.88], [-0.4, 0.77], [0.7, 0.73], [1.6, 0.64], [2.25, 0.48]], bot: 0.13, cab: { z: [1.12, 0.1, -0.5, -1.85], w: [0.80, 0.56], b: [-0.52] }, lamp: 'blade', rear: 'thin', doors: [0.62, -0.52], intakes: true, wing: 1, haunch: 0.05 },
    hyper: { L: 4.7, W: 2.04, H: 1.1, wb: [1.5, -1.4], wr: 0.36, ww: 0.32, top: [[-2.35, 0.82], [-2.0, 0.92], [-1.2, 0.86], [-0.4, 0.73], [0.8, 0.69], [1.7, 0.60], [2.35, 0.43]], bot: 0.11, cab: { z: [1.2, 0.2, -0.35, -1.9], w: [0.76, 0.52], b: [-0.42] }, lamp: 'blade', rear: 'thin', doors: [0.66, -0.42], intakes: true, wing: 2, fin: true, haunch: 0.06 },
    concept: { L: 4.9, W: 2.0, H: 1.16, wb: [1.62, -1.5], wr: 0.38, ww: 0.28, top: [[-2.45, 0.76], [-2.1, 0.86], [-1.0, 0.83], [0.6, 0.77], [1.7, 0.68], [2.45, 0.52]], bot: 0.14, cab: { z: [1.7, 0.3, -0.7, -2.2], w: [0.82, 0.54], b: [] }, lamp: 'line', rear: 'line', doors: [0.8, -0.7], glassRoof: true },
    convertible: { L: 4.45, W: 1.86, H: 1.22, wb: [1.42, -1.32], wr: 0.34, top: [[-2.22, 0.84], [-1.95, 0.93], [-1.1, 0.91], [0, 0.86], [0.9, 0.84], [1.7, 0.77], [2.22, 0.64]], bot: 0.18, cab: { z: [0.84, 0.3, -0.7, -1.2], w: [0.84, 0.70], b: [] }, lamp: 'oval', rear: 'wide', doors: [0.55, -0.6], open: [-1.05, 0.7, 0.42] },
    classic: { L: 4.3, W: 1.7, H: 1.45, wb: [1.34, -1.22], wr: 0.34, top: [[-2.15, 0.74], [-1.9, 0.89], [-1.2, 0.95], [0, 0.93], [0.9, 0.94], [1.7, 0.89], [2.15, 0.76]], bot: 0.26, cab: { z: [0.86, 0.36, -0.76, -1.5], w: [0.84, 0.66], b: [-0.3] }, lamp: 'round', rear: 'round', grille: 'chrome', doors: [0.6, -0.3], chrome: true, haunch: 0.04 }
  };

  /* opts on top of the shape: paint, roof (roof colour), trim (dark lower trim), glass, rim, stripe: { c, x: [offsets], w },
   * flash: { c, q: [low, high] } a band along the sides, lower: a second colour for the lower half (two-tone),
   * extra(put, body) to add parts of your own,
   * detail 0 (far away or phones), 1, 2 (looked at close up), shine { r, m } of the paint, wheels false for none */
  MK.car = function (o) {
    o = o || {};
    const base = Object.assign({}, S[o.kind] || S.sedan), kz = o.L ? o.L / base.L : 1, ky = o.H ? o.H / base.H : 1;
    if (kz !== 1 || ky !== 1) { // a different length or height stretches the ready shape with it
      const zs = (a) => a && a.map((v) => v * kz), zy = (a) => a.map((p) => [p[0] * kz, p[1] * ky]);
      base.top = zy(base.top); base.bot = typeof base.bot === 'number' ? base.bot * ky : zy(base.bot); base.wb = zs(base.wb); base.doors = zs(base.doors);
      base.cab = Object.assign({}, base.cab, { z: zs(base.cab.z), b: zs(base.cab.b) }); for (const k of ['bed', 'open']) if (base[k]) base[k] = [base[k][0] * kz, base[k][1] * kz, base[k][2] * ky];
    }
    const s = Object.assign({ ww: 0.24, detail: 1, paint: '#d8342b', trim: '#15181d', glass: '#101a26', grille: 'slim' }, base, o);
    const BX = s.detail ? MK.box : (w, h, d) => new T.BoxGeometry(w, h, d).deleteAttribute('uv'), BL = (x, y, z, n) => MK.ball(x, y, z, s.detail ? n : 8); // far away, plain boxes do
    const D = s.detail, L = s.L, hw = s.W / 2, zF = L / 2, zR = -L / 2, sq = s.square ? 1 : 0, out = [], tail = [], put = (g, c, m) => { if (g) out.push(tag(MK.paint(g, c, m), m === GL ? 'glass' : m && m.e >= 0.3 ? 'lamp' : c === s.paint ? 'paint' : s.second && c === s.second ? 'second' : 'trim')); };
    const PM = s.shine || { r: 0.26, m: 0.35 }, TR = { r: 0.7, m: 0.1 }, GL = { r: 0.05, m: 0.75 }, CH = { r: 0.16, m: 0.95 }, dark = s.trim, cut = MK.mix(s.paint, '#000000', 0.72), lampC = '#fff6dc';
    // ---- outlines ----
    const topC = curve(s.top), botC = typeof s.bot === 'number' ? curve([[zR, s.bot + 0.14], [zR + 0.5, s.bot], [zF - 0.55, s.bot], [zF, s.bot + 0.07]]) : curve(s.bot);
    const tpF = sq ? 0.05 : 0.10, tpR = sq ? 0.03 : 0.07, rc = sq ? 0.16 : 0.34, hau = s.haunch || 0.012;
    const wide = (z) => hw * (1 - tpF * Math.pow(clamp((z - 0.2) / (zF - 0.2), 0, 1), 2.2) - tpR * Math.pow(clamp((-z - 0.2) / (zF - 0.2), 0, 1), 2.4)) + hau * (bump(z - s.wb[1], 0.55) + 0.7 * bump(z - s.wb[0], 0.5)) - hau;
    const ends = (z) => { const d = Math.min(z - zR, zF - z), u = clamp(1 - d / rc, 0, 1); return 1 - Math.sqrt(1 - u * u * 0.96); }; // rounds the corners seen from above
    const bowF = (sq ? 0.07 : 0.17), bowR = sq ? 0.03 : 0.08;
    const crown = (z) => 0.055 + 0.03 * smooth(zF - 0.9, zF, z);
    const flank = curve([[0, 0.925], [0.12, 0.965], [0.40, 1.0], [0.66, 0.992], [0.86, 0.972], [1, 0.945]]);
    const wy = s.wr, Ra = s.wr * (s.clad ? 1.17 : 1.12);
    const arch = (z) => { let y = 0; for (const w of s.wb) { const d = Math.abs(z - w); if (d < Ra) y = Math.max(y, wy + Math.sqrt(Ra * Ra - d * d)); } return y; };
    const secn = (z) => { const e = ends(z), w = wide(z) - e * rc * 0.46, t = topC(z) - e * 0.055, b = botC(z) + e * 0.05; let ed = t - crown(z); for (const a of s.wb) ed += Math.max(0, wy + Ra + 0.05 - (topC(a) - crown(a))) * bump(z - a, Ra * 1.25); return { w, t, b, ed, e }; };
    const push = (x, z) => { const k = z > 0 ? smooth(zF - 0.7, zF, z) * bowF : smooth(zR + 0.7, zR, z) * -bowR; return z - k * (x / hw) * (x / hw); }; // nose and tail bow outwards
    // a point on the side: q from 0 (sill) to 1 (shoulder)
    const side = (z, q, sg, off) => { const c = secn(z), x = c.w * flank(q) + (off || 0); return [sg * x, lerp(c.b, c.ed, q), push(x, z)]; };
    const over = (z, x, off) => { const c = secn(z), x1 = c.w * flank(1), n = sq ? 3.6 : 2.7, k = clamp(Math.abs(x) / x1, 0, 1), dome = s.scoop ? 0.02 * bump(x, 0.3) * smooth(0.5, 0.8, z) : 0; return [x, (c.ed > c.t ? lerp(c.t, c.ed, smooth(0.30, 0.98, k)) : c.ed + (c.t - c.ed) * Math.pow(1 - Math.pow(k, n), 1 / n)) + dome + (off || 0), push(x, z)]; }; // (low bonnets dip between the wings)
    // ---- the body skin ----
    const st = [], step = [0.34, 0.22, 0.14][D], na = [4, 6, 9][D];
    for (let z = zR; z < zF; z += step) st.push(z); st.push(zF);
    for (const e of [0.02, 0.06, 0.13, 0.22]) st.push(zR + e, zF - e);
    for (const w of s.wb) { const b = botC(w), ch = Math.sqrt(Math.max(0, Ra * Ra - (wy - b) * (wy - b))), a0 = Math.asin(clamp((b - wy) / Ra, -1, 1)); st.push(w - ch - 0.012, w + ch + 0.012); for (let i = 0; i <= na * 2; i++) { const a = lerp(a0, PI - a0, i / (na * 2)); st.push(w + Math.cos(a) * Ra * 0.9995); } }
    const pit = s.bed || s.open; if (pit) st.push(pit[0] - 0.012, pit[0], pit[1], pit[1] + 0.012);
    st.sort((a, b) => a - b); const Z = st.filter((z, i) => i === 0 || i === st.length - 1 || z - st[i - 1] > 0.004); // (keeps both sides of a step)
    const ns = [4, 6, 8][D], nt = [4, 6, 8][D], half = [];
    const pitX = 0.80, rows = [], srf = [];
    for (let i = 0; i < Z.length; i++) {
      const z = clamp(Z[i], zR, zF), c = secn(z), ar = arch(z), y0 = Math.max(c.b, Math.min(ar, c.ed - 0.03)), r = [], inPit = pit && z >= pit[0] - 0.001 && z <= pit[1] + 0.001;
      for (let k = 0; k <= ns; k++) { const y = lerp(y0, c.ed, k / ns), q = (y - c.b) / (c.ed - c.b || 1), x = c.w * flank(q); r.push([x, y, push(x, z)]); }
      const x1 = c.w * flank(1);
      for (let k = 1; k <= nt; k++) { // across the top to the middle
        let x; if (pit) x = k === 1 ? x1 * 0.95 : k === 2 ? x1 * pitX : k === 3 ? x1 * (pitX - 0.004) : x1 * pitX * (1 - (k - 3) / (nt - 3)) * 0.99; else x = x1 * Math.pow(Math.cos(k / nt * PI / 2), 0.8);
        const p = over(z, k === nt ? 0 : x); if (inPit && k >= 3) p[1] -= pit[2]; r.push(p);
      }
      const row = r.map((p) => [p[0], p[1], p[2]]); for (let k = r.length - 2; k >= 0; k--) row.push([-r[k][0], r[k][1], r[k][2]]);
      rows.push(row); srf.push({ z, inPit });
    }
    const C = rows[0].length, low = sq || s.clad ? (D ? 2 : 1) : 1, mid = ns + nt, two = s.lower ? ns >> 1 : 0; // (two-tone: the rows of the side painted the second colour)
    const body = sheet(rows, (i, j) => { const k = j < mid ? j : C - 2 - j; if (pit && k >= ns + 2 && srf[i].inPit !== srf[i + 1].inPit) return k >= ns + 2 ? 'pit' : 'paint'; if (pit && k >= ns + 2 && srf[i].inPit && srf[i + 1].inPit) return 'pit'; if (k < low && s.clad) return 'trim'; return k < two ? 'lower' : 'paint'; }, false);
    const stripe = s.stripe, sx = stripe ? stripe.x || [0] : null, sw = stripe ? (stripe.w || 0.3) / 2 : 0;
    put(body.paint, s.paint, PM); put(body.lower, s.lower, PM); put(body.trim, dark, TR); put(body.pit, s.open ? '#2a2320' : '#1b1e23', { r: 0.9 });
    // nose and tail: a bowed panel closing the last section
    const face = (z, sg) => {
      const c = secn(z), R = [], nx = [6, 8, 12][D]; const h = rows[sg > 0 ? rows.length - 1 : 0].slice(0, mid + 1);
      for (const p of h) { const r = []; for (let j = 0; j <= nx; j++) { const x = p[0] * (1 - 2 * j / nx); r.push([x, p[1], push(x, z)]); } R.push(r); }
      const g = sheet(R, (i) => i < two ? 'lower' : 'paint', sg > 0); put(g.paint, s.paint, PM); put(g.lower, s.lower, PM);
    };
    face(zF, 1); face(zR, -1);
    put(sheet(rows.map((r) => [r[0], r[r.length - 1]]), () => 'u', true).u, '#0a0c0f', { r: 0.95 });
    // the floor, arch linings, and a lip round each arch
    put(MK.at(new T.BoxGeometry(2 * (hw - s.ww - 0.1), 0.16, L * 0.9).deleteAttribute('uv'), 0, s.bot + 0.12, 0), '#0a0c0f', { r: 0.95 });
    for (const w of s.wb) for (const sg of [1, -1]) {
      const n = [5, 8, 12][D] * 2, A = [], B2 = [], pts = [], b = botC(w), a0 = Math.asin(clamp((b - wy) / Ra, -1, 1));
      for (let i = 0; i <= n; i++) { const a = lerp(a0, PI - a0, i / n), y = wy + Math.sin(a) * Ra, z = w + Math.cos(a) * Ra, c = secn(z), q = clamp((y - c.b) / (c.ed - c.b), 0, 1), x = c.w * flank(q); A.push([sg * (x - 0.004), y, push(x, z)]); const xi = hw - s.ww - 0.12; B2.push([sg * xi, Math.min(y, over(z, xi)[1] - 0.03), z]); pts.push([sg * (x + (s.clad ? 0.012 : 0.001)), y, push(x, z)]); }
      const g = sheet([A, B2], () => 'w', sg > 0); put(g.w, '#0b0d10', { r: 0.95 });
      const wall = sheet([B2, B2.map((p) => [p[0], wy * 0.6, w + (p[2] - w) * 0.6])], () => 'w', sg > 0); put(wall.w, '#08090b', { r: 0.95 });
      if (D) put(MK.tube(pts, s.clad ? 0.045 : 0.015, 5, { straight: true }), s.clad ? dark : s.paint, s.clad ? TR : PM);
    }
    // ---- the cabin ----
    const cb = s.cab, zc = cb.z, beltAt = (z) => topC(clamp(z, zR, zF)) - 0.02, y1 = s.H - 0.045, wbx = hw * cb.w[0], wrx = hw * cb.w[1];
    const wins = [];
    if (!s.open) {
      const rows2 = [], cols = [], nF = [4, 6, 8][D], nR = nF, nS = D ? 2 : 1, rn = 0.15;
      // columns, going round: 'f' windscreen, 'p' pillar, 's' side glass, 'r' rear window
      const pill = (cb.b || []).slice().sort((a, b) => b - a), segs = [];
      const Hs = [[0, 0], [0.13, 1], [0.5, 1], [0.86, 1], [1, 0]]; if (!D) Hs.splice(2, 1);
      const frame = (t) => { // the outline of the cabin at height t
        const e = t * t * 0.25 + t * 0.75, za = lerp(zc[0], zc[1], t + 0.10 * Math.sin(t * PI)), zd = lerp(zc[3], zc[2], t + 0.10 * Math.sin(t * PI)), w = lerp(wbx, wrx, e), bf = 0.16 * (sq ? 0.4 : 1), br = 0.10 * (sq ? 0.4 : 1), P = [], K = [];
        const zA = za - bf, zD = zd + br, x0 = w * (1 - rn * 0.75), dz = Math.min(0.13, (zA - zD) * 0.2);
        for (let i = 0; i <= nF; i++) { const u = 1 - 2 * i / nF; P.push([u * x0, za - bf * u * u]); if (i < nF) K.push('f'); }        // left to right across the windscreen
        const cor = (xa, z0, xb, z1, kind) => { for (let i = 1; i <= (D ? 2 : 1); i++) { const a = i / (D ? 2 : 1) * PI / 2; P.push([lerp(xa, xb, Math.sin(a)), lerp(z0, z1, 1 - Math.cos(a))]); K.push(kind); } };
        cor(-x0, zA, -w, zA - dz, 'p');
        const sideTo = (z0, z1, kind, n) => { for (let i = 1; i <= n; i++) { P.push([-w, lerp(z0, z1, i / n)]); K.push(kind); } };
        const zS = zA - dz, zE = zD + dz; let z = zS;
        for (const b of pill) { const q = clamp(b, zE + 0.1, zS - 0.1); sideTo(z, q + 0.03, 's', nS); sideTo(q + 0.03, q - 0.03, 'p', 1); z = q - 0.03; }
        sideTo(z, zE, 's', nS); cor(-w, zE, -x0, zD, 'p');
        for (let i = 1; i <= nR; i++) { const u = -1 + 2 * i / nR; P.push([u * x0, zd + br * u * u]); K.push('r'); }
        cor(x0, zD, w, zE, 'p'); z = zE; const back = pill.slice().reverse();
        const sideUp = (z0, z1, kind, n) => { for (let i = 1; i <= n; i++) { P.push([w, lerp(z0, z1, i / n)]); K.push(kind); } };
        for (const b of back) { const q = clamp(b, zE + 0.1, zS - 0.1); sideUp(z, q - 0.03, 's', nS); sideUp(q - 0.03, q + 0.03, 'p', 1); z = q + 0.03; }
        sideUp(z, zS, 's', nS); cor(w, zS, x0, zA, 'p');
        return { P, K, w };
      };
      let K = null; const Y = (t, z) => lerp(beltAt(z), y1, t), kinds = [];
      for (let i = 0; i < Hs.length; i++) { const f = frame(Hs[i][0]); K = f.K; rows2.push(f.P.map((p) => [p[0], Y(Hs[i][0], p[1]), p[1]])); kinds.push(Hs[i][1] && Hs[i + 1] && Hs[i + 1][1] ? 'win' : 'body'); }
      // the roof closes over in three steps, a little domed
      const lastR = rows2[rows2.length - 1], cz = (zc[1] + zc[2]) / 2, ks = [[0.94, 0.022], [0.7, 0.038], [0.36, 0.045], [0, 0.046]];
      for (const [k, up] of ks) { rows2.push(lastR.map((p) => [p[0] * k, y1 + up, lerp(cz, p[2], k)])); kinds.push('roof'); }
      const cab = sheet(rows2, (i, j) => { const kd = kinds[i]; if (kd === 'win') return K[j] === 'p' ? (s.pillar === 'dark' ? 'trim' : j > 0 && K[j] === 'p' && isMid(j) ? 'trim' : 'paint') : K[j] === 's' && cb.solid && midZ(i, j) < cb.solid ? 'paint' : 'glass'; if (i >= Hs.length - 1) return s.glassRoof && i > Hs.length - 1 ? 'glass' : 'roof'; return 'paint'; }, true);
      function isMid(j) { return K[j - 1] === 's' && K[j + 1] === 's'; }
      function midZ(i, j) { return rows2[i][j][2]; }
      put(cab.paint, s.paint, PM); put(cab.glass, s.glass, GL); put(cab.trim, dark, { r: 0.3, m: 0.3 }); put(cab.roof, s.roof || s.paint, PM);
    }
    // ---- lines and small parts on the sides ----
    const strip = (pts, w, dir, c, m) => { const A = pts.map((p) => [p[0] - dir[0] * w, p[1] - dir[1] * w, p[2] - dir[2] * w]), B = pts.map((p) => [p[0] + dir[0] * w, p[1] + dir[1] * w, p[2] + dir[2] * w]); return { A, B, c, m }; };
    if (D) for (const sg of [1, -1]) {
      const lines = [], dr = s.doors || [], q0 = s.clad ? 0.30 : 0.10;
      for (const z of dr) { const p = []; for (let i = 0; i <= 8; i++) { const q = lerp(q0, 1, i / 8), pt = side(z, q, sg, 0.0035); if (pt[1] > arch(z) + 0.02) p.push(pt); } if (p.length > 1) lines.push(strip(p, 0.0055, [0, 0, 1], cut)); }
      if (dr.length > 1) { const p = [], z0 = dr[0], z1 = dr[dr.length - 1]; for (let i = 0; i <= 12; i++) { const z = lerp(z0, z1, i / 12), pt = side(z, q0, sg, 0.0035); if (pt[1] > arch(z) + 0.01) p.push(pt); } if (p.length > 1) lines.push(strip(p, 0.0055, [0, 1, 0], cut)); }
      for (const l of lines) { const g = sheet([l.A, l.B], () => 'l', false).l; const N = g.attributes.normal.array; let m = 0; for (let i = 0; i < N.length; i += 3) m += N[i] * sg; if (m < 0) { const ix = g.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t; } for (let i = 0; i < N.length; i++) N[i] = -N[i]; } put(g, l.c, { r: 0.8 }); }
      const nd = dr.length > 2 ? 2 : 1; for (let i = 0; i < nd && dr.length > 1; i++) { const p = side(dr[i + 1] + 0.16, 0.80, sg, 0.012); put(MK.at(BX(0.024, 0.026, 0.17, 0.010), p[0], p[1], p[2]), s.chrome ? '#e4e8ee' : MK.mix(s.paint, '#000000', 0.25), s.chrome ? CH : PM); }
      if (s.chrome) { const p = []; for (let i = 0; i <= 10; i++) { const z = lerp(zc[0] - 0.32, zc[3] + 0.26, i / 10); p.push([sg * (hw * cb.w[0] + 0.012), beltAt(z) + 0.055, z]); } put(MK.tube(p, 0.010, 4, { straight: true }), '#e9edf2', CH); }
      // mirrors
      const mz = zc[0] - 0.40, my = topC(mz) + 0.095, mx = hw * cb.w[0]; put(MK.at(BX(0.17, 0.115, 0.09, 0.035, D > 1 ? 2 : 1), sg * (mx + 0.115), my, mz, 0, sg * -0.15), s.mirror || s.paint, PM); put(MK.at(BX(0.10, 0.035, 0.05, 0.012), sg * (mx + 0.03), my - 0.05, mz), dark, TR);
      // sills
      if (!s.clad && D) { const n = 8, za = s.wb[1] + Ra + 0.03, zb = s.wb[0] - Ra - 0.03, p = []; for (let i = 0; i <= n; i++) { const q = side(lerp(za, zb, i / n), 0.02, sg, 0.004); p.push(q); } put(MK.tube(p, 0.028, 5, { straight: true }), dark, TR); }
      if (s.intakes) { const p = side(-0.62 * kz, 0.62, sg, -0.02); put(MK.at(BX(0.07, 0.20 * Math.min(1, kz + 0.2), 0.46 * kz, 0.03), p[0], p[1], p[2], 0, sg * 0.10, 0), '#0b0d10', { r: 0.9 }); }
    }
    if (D && !s.bed) for (const z of [zc[0] + 0.05, zc[3] - 0.06]) { if (z > zF - 0.4 || z < zR + 0.25 || (s.open && z < 0) || (z > 0 && s.intakes)) continue; const A = [], B = []; for (let i = 0; i <= 10; i++) { const x = lerp(-0.80, 0.80, i / 10) * hw, p = over(z + (z > 0 ? 0.05 : -0.04), x, 0.004); A.push([p[0], p[1], p[2] - 0.006]); B.push([p[0], p[1], p[2] + 0.006]); } put(sheet([A, B], () => 'l', true).l, cut, { r: 0.8 }); }
    // racing stripes follow the bodywork
    if (stripe) for (const x0 of sx) {
      const lay = (z0, z1, f, n) => { const A = [], B = []; for (let i = 0; i <= n; i++) { const z = lerp(z0, z1, i / n); A.push(f(z, x0 - sw)); B.push(f(z, x0 + sw)); } put(sheet([A, B], () => 'l', true).l, stripe.c, PM); };
      const f = (z, x) => over(z, x, 0.005); if (!s.open) { lay(zF - 0.10, zc[0] + 0.02, f, 12); if (!s.bed) lay(zc[3] - 0.02, zR + 0.09, f, 6); lay(zc[1] - 0.10, zc[2] + 0.06, (z, x) => [x, s.H + 0.006 - 0.02 * Math.pow(Math.abs(x) / wrx, 2), z], 6); } else lay(zF - 0.10, s.open[1] + 0.05, f, 10);
    }
    if (s.flash) for (const sg of [1, -1]) { // a band along the sides
      const n = 26, q = s.flash.q || [0.42, 0.56]; let A = [], B = []; const end = () => { if (A.length > 1) put(sheet([A, B], () => 'l', sg > 0).l, s.flash.c, PM); A = []; B = []; };
      for (let i = 0; i <= n; i++) { const z = lerp(zR + 0.30, zF - 0.34, i / n), a = side(z, q[0], sg, 0.004); if (a[1] < arch(z) + 0.02) { end(); continue; } A.push(a); B.push(side(z, q[1], sg, 0.004)); } end();
    }
    // ---- nose ----
    const front = (x, y, out2) => { const t = secn(zF), k = Math.atan(2 * bowF * x / (hw * hw)); return { z: push(x, zF) + (out2 || 0), ry: k }; };
    const nT = secn(zF).ed, nB = secn(zF).b, nH = nT - nB, lamp = s.lamp;
    const plate = (g, x, y, off, c, m, rear) => { const f = rear ? { z: push(x, zR) - (off || 0), ry: PI + Math.atan(2 * bowR * x / (hw * hw)) * -1 } : front(x, y, off); put(MK.at(g, x, y, f.z, 0, f.ry), c, m); };
    const W2 = secn(zF).w;
    if (lamp === 'round' || lamp === 'oval' || lamp === 'twin') {
      const r = lamp === 'twin' ? 0.075 : lamp === 'oval' ? 0.10 : 0.115, ys = nB + nH * (lamp === 'oval' ? 0.74 : 0.70), xs = lamp === 'twin' ? [0.62, 0.84] : [0.74];
      for (const sg of [1, -1]) for (const x of xs) { const X = sg * x * W2, ey = lamp === 'oval' ? 1.5 : 1; plate(BL(r * 1.18 * ey, r * 1.18, 0.07, 14), X, ys, -0.015, s.chrome || lamp === 'round' ? '#cfd6de' : '#171a20', s.chrome || lamp === 'round' ? CH : TR); plate(BL(r * ey, r, 0.075, 14), X, ys, 0.004, lampC, { r: 0.12, m: 0, e: 0.55 }); }
    } else {
      const K = { slim: [0.36, 0.085, 0.72, 0.72], square: [0.30, 0.19, 0.76, 0.70], blade: [0.42, 0.045, 0.68, 0.74], line: [W2 * 1.7, 0.022, 0, 0.72] }[lamp] || [0.34, 0.1, 0.72, 0.7];
      for (const sg of K[2] ? [1, -1] : [1]) { const X = sg * K[2] * W2, ys = nB + nH * K[3]; if (K[2]) plate(MK.at(BX(K[0] + 0.03, K[1] + 0.03, 0.10, 0.02), 0, 0, 0, 0, 0, sg * (lamp === 'blade' ? 0.16 : lamp === 'slim' ? 0.07 : 0)), X, ys, -0.034, '#14171c', { r: 0.25, m: 0.4 }); plate(MK.at(BX(K[0], K[1], 0.10, 0.02), 0, 0, 0, 0, 0, sg * (lamp === 'blade' ? 0.16 : lamp === 'slim' ? 0.07 : 0)), X, ys, -0.028, lampC, { r: 0.12, m: 0, e: lamp === 'line' ? 1.2 : 0.6 }); }
    }
    const gy = nB + nH * 0.62, gr = s.grille;
    if (gr === 'wide' || gr === 'chrome' || gr === 'slots') {
      const gw = gr === 'chrome' ? 0.62 : W2 * (gr === 'wide' ? 1.0 : 1.02), gh = nH * (gr === 'chrome' ? 0.36 : 0.30); if (gr === 'chrome') plate(BX(gw + 0.05, gh + 0.05, 0.05, 0.02), 0, gy, -0.012, '#dfe4ea', CH); plate(BX(gw, gh, 0.05, 0.02), 0, gy, -0.004, '#0c0e12', { r: 0.6 });
      const nb = gr === 'wide' ? 3 : 7; for (let i = 0; i < nb && D; i++) if (gr === 'wide') plate(BX(gw * 0.96, 0.014, 0.05, 0.005), 0, gy + gh * ((i + 1) / (nb + 1) - 0.5), 0.006, '#59616c', { r: 0.35, m: 0.8 }); else plate(BX(gr === 'slots' ? 0.05 : 0.014, gh * 0.86, 0.05, 0.006), gw * ((i + 0.5) / nb - 0.5) * 0.94, gy, 0.006, gr === 'slots' ? s.paint : '#c9d0d8', gr === 'slots' ? PM : CH);
    } else if (gr === 'oval') plate(BL(0.36, 0.13, 0.05, 16), 0, nB + nH * 0.45, 0, '#0c0e12', { r: 0.6 }); else if (lamp !== 'line') plate(BX(W2 * 0.9, 0.045, 0.05, 0.015), 0, nB + nH * 0.66, -0.008, '#0c0e12', { r: 0.6 });
    plate(BX(W2 * (s.intakes ? 1.5 : 1.15), nH * 0.22, 0.05, 0.02), 0, nB + nH * 0.20, -0.006, '#0c0e12', { r: 0.7 });
    if (s.clad || sq) { plate(BX(W2 * 1.86, 0.10, 0.14, 0.03), 0, nB + nH * 0.36, -0.02, s.kind === 'muscle' || s.chrome ? '#dfe4ea' : dark, s.chrome || o.kind === 'muscle' ? CH : TR); }
    if (D) plate(BX(0.44, 0.105, 0.02, 0.006), 0, nB + nH * (s.clad || sq ? 0.36 : s.intakes ? 0.40 : 0.34), s.clad || sq ? 0.058 : 0.012, '#eef0f2', { r: 0.6 });
    // ---- tail ---- (rear lights are kept apart)
    const rs = secn(zR), rB = rs.b, rT = rs.ed, rH = rT - rB, rW = rs.w, lampR = (g, x, y, off) => { const f = push(x, zR) - (off || 0); tail.push(MK.paint(MK.at(g, x, y, f, 0, PI - Math.atan(2 * bowR * x / (hw * hw))), '#e01b22', { r: 0.2, m: 0, e: 0.55 })); };
    const RR = s.rear;
    if (RR === 'round') for (const sg of [1, -1]) for (const x of o.kind === 'gt' ? [0.56, 0.80] : [0.74]) { plate(BL(0.10, 0.10, 0.05, 14), sg * x * rW, rB + rH * 0.68, -0.012, '#14171c', TR, true); lampR(BL(0.082, 0.082, 0.05, 14), sg * x * rW, rB + rH * 0.68, 0.0); }
    else if (RR === 'bar' || RR === 'thin' || RR === 'line') { const h = RR === 'bar' ? 0.13 : RR === 'thin' ? 0.05 : 0.022, y = rB + rH * (RR === 'bar' ? 0.70 : 0.76); plate(BX(rW * 1.82, h + 0.05, 0.06, 0.02), 0, y, -0.02, '#101216', TR, true); if (RR === 'bar') for (const sg of [1, -1]) for (const x of [0.42, 0.62, 0.82]) lampR(BX(0.15, h, 0.06, 0.02), sg * x * rW, y, -0.004 + bowR * x * x); else lampR(BX(rW * 1.74, h, 0.06, 0.012), 0, y, -0.010); }
    else for (const sg of [1, -1]) { const w = RR === 'wide' ? 0.40 : 0.15, h = RR === 'wide' ? 0.12 : rH * 0.42, x = sg * (rW * 0.96 - w / 2), y = rB + rH * (RR === 'wide' ? 0.72 : 0.66); lampR(BX(w, h, 0.07, 0.025), x, y, -0.020); }
    if (!s.bed && RR !== 'bar' && RR !== 'line') plate(BX(0.48, 0.14, 0.03, 0.02), 0, rB + rH * 0.62, -0.010, MK.mix(s.paint, '#000000', 0.45), PM, true); plate(BX(0.44, 0.105, 0.02, 0.006), 0, rB + rH * (s.bed || RR === 'bar' ? 0.36 : 0.62), 0.008, '#eef0f2', { r: 0.6 }, true);
    plate(BX(rW * 1.5, rH * 0.22, 0.05, 0.02), 0, rB + rH * 0.13, -0.004, '#0e1013', { r: 0.7 }, true);
    if (s.clad || sq) plate(BX(rW * 1.88, 0.11, 0.14, 0.03), 0, rB + rH * 0.32, -0.03, s.chrome || o.kind === 'muscle' ? '#dfe4ea' : dark, s.chrome || o.kind === 'muscle' ? CH : TR, true);
    if (!s.clad && RR !== 'line') for (const sg of [1, -1]) put(MK.at(MK.wheelTurn([[0.028, -0.06], [0.042, -0.06], [0.042, 0.06], [0.028, 0.06]], D ? 12 : 8), sg * rW * (s.intakes ? 0.22 : 0.62), rB + rH * 0.10, zR + 0.0, 0, PI / 2), '#aab1ba', CH);
    // ---- extras ----
    if (s.lip) { const p = []; for (let i = 0; i <= 8; i++) { const x = lerp(-0.82, 0.82, i / 8) * rW; const q = over(zR + 0.14, x, 0.028); p.push([q[0], q[1], q[2]]); } put(MK.tube(p, 0.024, 6, { straight: true }), s.paint, PM); }
    if (s.wing) { const w = s.wing === 2 ? 1.02 : 0.94, y = topC(zR + 0.35) + (s.wing === 2 ? 0.26 : 0.18), z = zR + 0.26; put(MK.at(MK.loft([{ x: -hw * w, w: 0.17, f: 0.018, b: 0.012 }, { x: hw * w, w: 0.17, f: 0.018, b: 0.012 }], { axis: 'x', seg: 12, sub: D ? 4 : 1, cap: 'flat' }), 0, y, z, -0.12), s.wingC || s.paint, PM); for (const sg of [1, -1]) { put(MK.at(BX(0.022, 0.13, 0.38, 0.008), sg * hw * w, y + 0.005, z), s.wingC || dark, TR); put(MK.at(BX(0.035, y - topC(z) + 0.05, 0.13, 0.012), sg * hw * 0.55, (y + topC(z)) / 2, z + 0.01, 0.18), dark, TR); } }
    if (s.fin) put(MK.at(MK.slab([[0, 0], [1.15, 0], [1.12, 0.26], [0.9, 0.28]], 0.03, 0.008), 0, s.H - 0.18, -0.55, 0, PI / 2), s.paint, PM);
    if (s.scoop) { put(MK.loft([{ z: 0.86, y: topC(0.86), w: 0.17, f: 0.02, b: 0.05, n: 4 }, { z: 1.0, y: topC(1.0), w: 0.21, f: 0.075, b: 0.05, n: 4 }, { z: 1.42, y: topC(1.42), w: 0.20, f: 0.07, b: 0.05, n: 4 }], { axis: 'z', seg: 14, sub: 2, cap: 'flat' }), s.paint, PM); put(MK.at(BX(0.32, 0.055, 0.02, 0.01), 0, topC(1.42) + 0.036, 1.425), '#0b0d10', { r: 0.8 }); }
    if (s.rails) for (const sg of [1, -1]) { const p = []; for (let i = 0; i <= 6; i++) p.push([sg * wrx * 0.88, s.H - 0.02 + 0.05 * Math.sin(Math.min(1, i / 1.2, (6 - i) / 1.2) * PI / 2), lerp(zc[1] - 0.12, zc[2] + 0.1, i / 6)]); put(MK.tube(p, 0.017, 5, { straight: true }), '#c4cbd3', CH); }
    if (s.bar) { put(MK.at(BX(1.1, 0.10, 0.08, 0.02), 0, s.H + 0.035, zc[1] - 0.16), dark, TR); for (let i = 0; i < 6; i++) put(MK.at(BX(0.15, 0.07, 0.02, 0.008), (i - 2.5) * 0.175, s.H + 0.035, zc[1] - 0.115), lampC, { r: 0.2, e: 0.5 }); }
    if (s.spare) { const y = rB + rH * 0.72; const g = MK.wheel({ r: s.wr * 0.92, w: 0.22, detail: 0 }); out.push(MK.at(g, 0.1, y, zR - 0.14, 0, PI / 2)); }
    if (s.open) { // windscreen frame, seats, wheel and dash
      const wx = hw * cb.w[0] - 0.02, yb = beltAt(zc[0]), yt = s.H - 0.02, P = [[wx, yb, zc[0] - 0.14], [wx * 0.92, yt - 0.04, zc[1] - 0.10], [wx * 0.8, yt, zc[1] - 0.04], [0, yt + 0.01, zc[1]], [-wx * 0.8, yt, zc[1] - 0.04], [-wx * 0.92, yt - 0.04, zc[1] - 0.10], [-wx, yb, zc[0] - 0.14]];
      put(MK.tube(P, 0.024, 6, { sub: D ? 3 : 1 }), dark, { r: 0.35, m: 0.4 }); const A = [], B = []; for (let i = 0; i <= 8; i++) { const u = 1 - i / 4; A.push([u * wx * 0.98, yb, zc[0] - 0.14 * u * u]); B.push([u * wx * 0.88, yt - 0.02 - 0.02 * u * u, zc[1] - 0.09 * u * u]); }
      const g1 = sheet([A, B], () => 'g', false).g, g2 = sheet([A, B], () => 'g', true).g; put(g1, '#1d2b3b', GL); put(g2, '#1d2b3b', GL);
      const fl = topC(0) - s.open[2], seat = s.seat || '#8a3b22'; for (const sg of [1, -1]) { put(MK.at(BX(0.48, 0.16, 0.5, 0.06, 2), sg * 0.38, fl + 0.12, -0.12), seat, { r: 0.65 }); put(MK.at(BX(0.46, 0.60, 0.15, 0.06, 2), sg * 0.38, fl + 0.42, -0.40, -0.18), seat, { r: 0.65 }); put(MK.at(BX(0.26, 0.17, 0.11, 0.05, 2), sg * 0.38, fl + 0.78, -0.47, -0.12), seat, { r: 0.65 }); }
      put(MK.at(BX(wx * 1.86, 0.2, 0.34, 0.06, 2), 0, topC(0.6) - 0.09, s.open[1] - 0.16), '#1a1c20', { r: 0.8 }); const wh = new T.TorusGeometry(0.165, 0.018, 6, 16); wh.deleteAttribute('uv'); put(MK.at(wh, 0.38, topC(0.3) - 0.02, 0.32, -0.45), '#15171b', { r: 0.6 });
    }
    if (o.extra) o.extra((g, c, m) => put(g, c, m), { side, over, front, topC, secn, zF, zR, hw, beltAt, dark, PM, TR, CH, tail });
    const wheels = []; for (const [i, z] of s.wb.entries()) for (const sg of [1, -1]) wheels.push({ x: sg * (hw - s.ww / 2 - 0.03), y: s.wr, z, r: s.wr, w: s.ww, front: i === 0 });
    if (o.parts) return { parts: split(out), tail: MK.join(tail), wheels, spec: s };
    const g = MK.join(out), t = MK.join(tail);
    return { geo: g, tail: t, wheels, spec: s, tris: (g.index.count + t.index.count) / 3 };
  };

  /* An open buggy: a painted nose, side panels and tail on a frame of steel tubes, a seat with a driver, an engine out in
   * the open and long arms out to big wheels. L, W (over the wheels), H, wb, wr, ww as for a car; paint, trim (the tubes),
   * second (springs and helmet), stripe { c, x: [offsets], w } along the nose, lower (colour of the side panels), seat,
   * driver false for an empty seat, detail 0..2 */
  MK.buggy = function (o) {
    const s = Object.assign({ L: 3.5, W: 2.2, H: 1.72, wb: [1.15, -1.15], wr: 0.46, ww: 0.42, paint: '#2f9bff', trim: '#1d2027', second: '#f3efe6', seat: '#2b2f38', driver: true, detail: 1 }, o);
    const D = s.detail, out = [], tail = [], put = (g, c, m) => { if (g) out.push(tag(MK.paint(g, c, m), m && m.e >= 0.3 ? 'lamp' : c === s.paint ? 'paint' : c === s.second ? 'second' : 'trim')); }, PM = s.shine || { r: 0.26, m: 0.3 }, TB = { r: 0.38, m: 0.55 }, TR = { r: 0.75, m: 0.05 }, ST = { r: 0.25, m: 0.9 }, dark = s.trim;
    const kz = s.L / 3.5, y0 = s.wr * 0.86, top = s.H, tseg = D ? 8 : 5, BX = D ? MK.box : (w, h, d) => new T.BoxGeometry(w, h, d).deleteAttribute('uv'), seg = [12, 20, 28][D];
    const bar = (pts, r, c, m, o2) => put(MK.tube(pts, r || 0.033, tseg, o2 || (D ? { sub: 4 } : { straight: true })), c || dark, m || TB), both = (f) => { f(1); f(-1); };
    const F = (x, y, z) => [x, y, z * kz];
    // the hull: a pan under the seat, a rounded nose, and a painted tail over the engine's sides
    put(MK.at(BX(0.96, 0.12, 2.5 * kz, 0.04), 0, y0 - 0.04, -0.15 * kz), '#14161a', TR);
    const NR = [[0.42, 0.24, 0.52, 0.26, 0.24, 3.2], [0.85, 0.23, 0.49, 0.25, 0.23, 3.0], [1.3, 0.17, 0.40, 0.19, 0.17, 2.8], [1.66, 0.11, 0.30, 0.11, 0.10, 2.6]];
    put(MK.loft(NR.map((r) => ({ z: r[0] * kz, y: y0 + r[1], w: r[2], f: r[3], b: r[4], n: r[5] })), { axis: 'z', seg, sub: D + 1, cap: 'round' }), s.paint, PM);
    if (s.stripe) for (const x0 of s.stripe.x || [0]) { // laid on the nose
      const h = (s.stripe.w || 0.2) / 2, tp = MK.curve(NR.map((r) => [r[0] * kz, y0 + r[1] + r[3]])), hw = MK.curve(NR.map((r) => [r[0] * kz, r[2]])), A = [], B = [], y = (x, z) => tp(z) - 0.25 * (1 - Math.pow(1 - Math.pow(Math.min(0.98, Math.abs(x) / hw(z)), 3), 1 / 3)) + 0.006;
      for (let i = 0; i <= 12; i++) { const z = lerp(0.44, 1.68, i / 12) * kz; A.push([x0 - h, y(x0 - h, z), z]); B.push([x0 + h, y(x0 + h, z), z]); } put(sheet([A, B], () => 'l', false).l, s.stripe.c, PM);
    }
    both((g) => { // side panels, the cockpit edge and the tail
      put(MK.at(MK.slab([[-0.62 * kz, 0], [0.46 * kz, 0], [0.50 * kz, 0.40], [0.10 * kz, 0.34], [-0.42 * kz, 0.40], [-0.66 * kz, 0.30]], 0.07, D ? 0.02 : 0), g * 0.50, y0, 0, 0, -PI / 2), s.lower || s.paint, PM);
      put(MK.at(MK.slab([[-1.5 * kz, 0.26], [-0.66 * kz, 0.02], [-0.66 * kz, 0.40], [-1.05 * kz, 0.50], [-1.58 * kz, 0.42]], 0.05, D ? 0.015 : 0), g * 0.42, y0, 0, 0, -PI / 2), s.lower || s.paint, PM);
      // the cage: one hoop behind the seat, a bar from the nose over the roof to the tail on each side
      bar([F(g * 0.50, y0 + 0.36, 0.52), F(g * 0.47, top - 0.10, 0.10), F(g * 0.45, top - 0.02, -0.08), F(g * 0.46, top - 0.02, -0.42), F(g * 0.46, top - 0.12, -0.60), F(g * 0.42, y0 + 0.46, -1.46)], 0.034);
      bar([F(g * 0.52, y0 + 0.06, -0.56), F(g * 0.47, top - 0.05, -0.52)], 0.032, null, null, { straight: true });
      bar([F(g * 0.53, y0 + 0.40, 0.44), F(g * 0.56, y0 + 0.52, 0.0), F(g * 0.52, y0 + 0.52, -0.54)], 0.026);
      if (D) bar([F(g * 0.50, y0 + 0.50, -0.55), F(g * 0.44, top - 0.10, -0.62)], 0.018, null, null, { straight: true });
      // lamps on the nose, and the arms and spring at each wheel
      const lx = g * 0.27, lz = 1.33 * kz, ly = y0 + 0.40; put(MK.at(MK.wheelTurn([[0.02, -0.07], [0.075, -0.05], [0.10, 0.0], [0.105, 0.03], [0.095, 0.045]], D ? 14 : 8), lx, ly, lz, 0, -PI / 2), '#23262d', TR); put(MK.at(MK.ball(0.09, 0.09, 0.03, D ? 12 : 8), lx, ly, lz + 0.045), '#fff6dc', { r: 0.15, e: 0.75 });
      for (const z of s.wb) { const f = z > 0, xi = f ? 0.34 : 0.40, xo = s.W / 2 - s.ww * 0.85, zz = z / kz, dy = y0 + 0.02;
        for (const d of [-0.17, 0.17]) { bar([F(g * xi, dy, zz + d), [g * xo, s.wr * 0.86, z]], 0.024, null, null, { straight: true }); if (D) bar([F(g * xi, dy + 0.20, zz + d * 0.7), [g * xo, s.wr * 1.18, z]], 0.018, null, null, { straight: true }); }
        put(MK.at(MK.wheelTurn([[0.0, -0.09], [0.07, -0.09], [0.07, 0.09], [0.0, 0.09]], D ? 10 : 6), g * xo, s.wr, z), '#3a3f48', ST);
        const a = [g * (xi + 0.05), y0 + (f ? 0.52 : 0.66), z * (f ? 0.94 : 0.96)], b = [g * (xo - 0.12), s.wr * 0.98, z], at = (t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
        bar([a, b], 0.018, '#c9d0d8', ST, { straight: true });
        if (D) { const p = [], q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize()), v = new T.Vector3(); for (let i = 0; i <= 40; i++) { const c = at(0.12 + 0.62 * i / 40), w = i / 40 * PI * 2 * 5; v.set(Math.cos(w) * 0.052, 0, Math.sin(w) * 0.052).applyQuaternion(q); p.push([c[0] + v.x, c[1] + v.y, c[2] + v.z]); } put(MK.tube(p, 0.013, 5, { straight: true }), s.second || '#e8b21c', { r: 0.35 }); }
        else put(MK.tube([at(0.12), at(0.74)], 0.05, 6, { straight: true }), s.second || '#e8b21c', { r: 0.4 });
      }
      tail.push(MK.paint(MK.at(BX(0.13, 0.10, 0.05, 0.02), g * 0.42, y0 + 0.36, -1.6 * kz), '#ff2a35', { r: 0.25, e: 0.55 }));
    });
    // cross bars, a roof plate with a light bar, bumpers
    bar([F(-0.47, top - 0.05, -0.52), F(0.47, top - 0.05, -0.52)], 0.032, null, null, { straight: true }); bar([F(-0.46, top - 0.06, 0.02), F(0.46, top - 0.06, 0.02)], 0.03, null, null, { straight: true });
    if (D) { bar([F(-0.50, y0 + 0.14, -0.56), F(0.46, top - 0.12, -0.53)], 0.022, null, null, { straight: true }); }
    put(MK.at(BX(0.86, 0.035, 0.46 * kz, 0.015), 0, top + 0.005, -0.25 * kz), s.paint, PM);
    put(MK.at(BX(0.74, 0.085, 0.07, 0.02), 0, top + 0.02, 0.05 * kz), '#1b1e24', TR); for (let i = 0; i < 5; i++) put(MK.at(BX(0.115, 0.06, 0.02, 0.01), (i - 2) * 0.14, top + 0.02, 0.05 * kz + 0.038), '#fff6dc', { r: 0.2, e: 0.6 });
    bar([F(-0.40, y0 + 0.02, 1.52), F(-0.36, y0 - 0.02, 1.80), F(0.36, y0 - 0.02, 1.80), F(0.40, y0 + 0.02, 1.52)], 0.034); bar([F(-0.24, y0 - 0.02, 1.80), F(-0.20, y0 + 0.24, 1.70), F(0.20, y0 + 0.24, 1.70), F(0.24, y0 - 0.02, 1.80)], 0.026);
    bar([F(-0.44, y0 + 0.30, -1.5), F(-0.36, y0 + 0.12, -1.72), F(0.36, y0 + 0.12, -1.72), F(0.44, y0 + 0.30, -1.5)], 0.032);
    // the engine: a block, two banks with fins, a fan drum, and two pipes swept up
    const ez = -1.12 * kz; put(MK.at(BX(0.42, 0.34, 0.56, 0.04), 0, y0 + 0.20, ez), '#6d747e', { r: 0.45, m: 0.7 });
    both((g) => { for (let i = 0; i < (D ? 5 : 2); i++) put(MK.at(BX(0.20, D ? 0.028 : 0.07, 0.44, 0.008), g * 0.27, y0 + 0.16 + i * (D ? 0.05 : 0.12), ez, 0, 0, g * 0.35), '#9aa2ac', ST); bar([[g * 0.30, y0 + 0.14, ez - 0.1], [g * 0.30, y0 + 0.16, ez - 0.42], [g * 0.22, y0 + 0.62, ez - 0.52], [g * 0.22, y0 + 0.74, ez - 0.66]], D ? [0.036, 0.036, 0.042, 0.055] : 0.045, '#d3d9e0', ST); });
    put(MK.at(MK.wheelTurn([[0.03, -0.09], [0.17, -0.09], [0.19, -0.05], [0.19, 0.05], [0.17, 0.09], [0.03, 0.09]], D ? 18 : 10), 0, y0 + 0.50, ez + 0.02, 0, PI / 2), '#2a2e36', { r: 0.5, m: 0.4 }); put(MK.at(MK.ball(0.10, 0.07, 0.10, D ? 12 : 8), 0, y0 + 0.70, ez + 0.02), s.second || '#e8b21c', { r: 0.4 });
    // the seat, the steering wheel, and whoever is driving
    put(MK.at(BX(0.50, 0.16, 0.50, 0.06, 2), 0, y0 + 0.12, -0.16), s.seat, TR); put(MK.at(BX(0.50, 0.74, 0.14, 0.06, 2), 0, y0 + 0.48, -0.44, -0.16), s.seat, TR);
    const wh = new T.TorusGeometry(0.15, 0.018, D ? 7 : 4, D ? 18 : 9); wh.deleteAttribute('uv'); put(MK.at(wh, 0, y0 + 0.52, 0.30, -0.5), '#14161a', TR); bar([[0, y0 + 0.51, 0.30], [0, y0 + 0.34, 0.60]], 0.018, null, null, { straight: true });
    if (s.driver) {
      const suit = s.suit || '#e9edf3', cy = y0 + 0.20, z0 = -0.26, SU = { r: 0.8 }, hs = [10, 16, 22][D];
      put(MK.loft([{ y: cy, z: z0 + 0.04, w: 0.19, f: 0.14, b: 0.13 }, { y: cy + 0.22, z: z0, w: 0.19, f: 0.13, b: 0.12 }, { y: cy + 0.40, z: z0 - 0.04, w: 0.22, f: 0.13, b: 0.11 }, { y: cy + 0.49, z: z0 - 0.05, w: 0.13, f: 0.08, b: 0.08 }, { y: cy + 0.56, z: z0 - 0.04, w: 0.065, f: 0.065, b: 0.065 }], { seg: hs, sub: D + 1, cap: 'flat' }), suit, SU);
      both((g) => { put(MK.tube([[g * 0.20, cy + 0.41, z0 - 0.04], [g * 0.29, cy + 0.25, z0 + 0.14], [g * 0.24, cy + 0.27, z0 + 0.32], [g * 0.14, cy + 0.33, 0.27]], [0.066, 0.056, 0.048, 0.04], D ? 9 : 6, { sub: D ? 4 : 1 }), suit, SU); put(MK.ball(0.048, 0.05, 0.05, 8).translate(g * 0.14, cy + 0.335, 0.285), '#1b1e24', TR); put(MK.tube([[g * 0.10, cy + 0.04, z0 + 0.08], [g * 0.15, cy + 0.16, z0 + 0.44], [g * 0.13, y0 + 0.10, 0.62]], [0.085, 0.07, 0.05], D ? 8 : 6, { sub: D ? 4 : 1 }), suit, SU); if (D) put(MK.tube([[g * 0.09, cy + 0.50, z0 + 0.02], [g * 0.10, cy + 0.36, z0 + 0.105], [g * 0.09, cy + 0.12, z0 + 0.15]], 0.022, 5), '#15171b', TR); });
      const hy = cy + 0.71, hz = z0 - 0.0, hel = s.helmet || s.second || '#f3efe6'; put(MK.blob(hs, Math.round(hs * 0.7), (d) => [d[0] * 0.150, hy + d[1] * (d[1] > 0 ? 0.160 : 0.150), hz + d[2] * (d[2] > 0 ? 0.185 : 0.175) + (d[1] < -0.2 && d[2] > 0 ? 0.03 : 0)]), (x, y, z) => z > hz + 0.055 && y > hy - 0.055 && y < hy + 0.065 ? '#0e1218' : Math.abs(x) < 0.03 && y > hy + 0.02 ? s.paint : hel, { r: 0.22, m: 0.1 });
    }
    if (o && o.extra) o.extra(put, { y0, top, tail });
    const wheels = []; s.wb.forEach((z, i) => both((g) => wheels.push({ x: g * (s.W / 2 - s.ww / 2), y: s.wr, z, r: s.wr, w: s.ww, front: i === 0 })));
    if (s.parts) return { parts: split(out), tail: MK.join(tail), wheels, spec: s };
    const g = MK.join(out), t = MK.join(tail); return { geo: g, tail: t, wheels, spec: s, tris: (g.index.count + t.index.count) / 3 };
  };

  // A wing: sections along x, each { x, y, z: middle, c: chord, a: how far the back edge is tipped up, t: thickness, k: how
  // much it is hollowed on top }. The front edge is toward +z.
  function foil(st, m) {
    const rows = st.map((q) => {
      const th = q.t == null ? 0.1 : q.t, k = q.k == null ? 0.07 : q.k, ca = Math.cos(q.a || 0), sa = Math.sin(q.a || 0), P = [];
      for (let i = 0; i <= 2 * m; i++) { // from the back edge over the top to the front edge, and back underneath
        const up = i <= m, u = up ? 1 - i / m : i / m - 1, s = u * u * (3 - 2 * u) * 0.4 + u * 0.6, h = th * (1.48 * Math.sqrt(s) - 0.63 * s - 1.76 * s * s + 1.42 * s * s * s - 0.5 * s * s * s * s);
        const v = (up ? h : -h) - k * Math.sin(PI * s), w = 0.5 - s; P.push([q.x, q.y + (v * ca - w * sa) * q.c, q.z + (w * ca + v * sa) * q.c]);
      }
      return P;
    });
    const right = st[1].x > st[0].x, g = sheet(rows, () => 'w', right).w, ends = [];
    for (const last of [false, true]) {
      const r = rows[last ? rows.length - 1 : 0], idx = [];
      for (let i = 0; i < m; i++) { const A = i, B = i + 1, C = 2 * m - i - 1, E = 2 * m - i; if (last === right) idx.push(A, C, B, A, E, C); else idx.push(A, B, C, A, C, E); }
      const e = new T.BufferGeometry(); e.setAttribute('position', new T.BufferAttribute(new Float32Array(r.flat()), 3)); e.setIndex(idx); e.computeVertexNormals(); ends.push(e);
    }
    return MK.join([g, ...ends]);
  }
  MK.foil = foil;

  /* An open-wheel racing car, 6.1 m long and 2 m wide: nose and tub, sidepods, engine cover with its air intake and fin, a
   * halo, wings, floor and suspension. The driver's helmet, the wheels and the flap of the rear wing are left to the game,
   * because they move. body (tub, pods, engine cover), team (endplates, fin, mirrors), second (wings and stripes),
   * carbon and cam are colours; list true gives { list, rings, wheels } instead of one shape: the pieces unpainted (white,
   * darker where little light gets in), each named by userData.tag, for a game that paints them itself; rings are the
   * lofts of the nose, the sidepod (left) and the engine cover, for MK.patch. detail 0..2 */
  MK.racer = function (o) {
    const s = Object.assign({ body: '#d61f2c', team: null, second: '#ffd21f', carbon: '#23262c', cam: '#101012', detail: 1 }, o), D = s.detail, out = [];
    const FIN = { body: { r: 0.24, m: 0.2 }, team: { r: 0.26, m: 0.2 }, second: { r: 0.26, m: 0.2 }, carbon: { r: 0.5, m: 0.25 }, cam: { r: 0.4 } };
    const put = (g, t) => {
      MK.paint(g, s.list ? '#ffffff' : s[t] || s.body, FIN[t]);
      const P = g.attributes.position.array, N = g.attributes.normal.array, C = g.attributes.color.array;
      for (let i = 0; i < P.length; i += 3) { const k = lerp(0.5, 1, smooth(0.06, 0.42, P[i + 1])) * (1 - 0.35 * Math.max(0, -N[i + 1])); C[i] *= k; C[i + 1] *= k; C[i + 2] *= k; }
      out.push(tag(g, t));
    }, both = (f) => { f(1); f(-1); }, seg = [10, 18, 28][D], sub = [1, 2, 3][D], flat = D ? 0.006 : 0;
    const bar = (p, r, t, o2) => put(MK.tube(p, r, D ? 7 : 4, o2 || { straight: true }), t || 'carbon');
    const side = (pts, d, x, t) => put(MK.at(MK.slab(pts.map((p) => [-p[0], p[1]]), d, D ? Math.min(0.006, d / 3) : 0), x, 0, 0, 0, PI / 2), t); // an upright plate from [z, y] points
    const lie = (pts, d, y, t) => put(MK.at(MK.slab(pts, d, D ? 0.006 : 0), 0, y, 0, PI / 2), t);                                        // a flat one from [x, z] points
    // the nose, the tub and the sides of the cockpit
    const nose = [[3.17, 0.245, 0.07, 0.03, 0.03, 2.3], [3.04, 0.25, 0.115, 0.055, 0.05, 2.5], [2.5, 0.32, 0.15, 0.085, 0.085, 2.7], [1.95, 0.405, 0.2, 0.13, 0.13, 2.9], [1.4, 0.45, 0.265, 0.175, 0.2, 3.1], [0.85, 0.46, 0.335, 0.215, 0.27, 3.2], [0.5, 0.46, 0.385, 0.225, 0.31, 3.2], [-0.1, 0.46, 0.415, 0.22, 0.32, 3.2], [-0.55, 0.46, 0.4, 0.2, 0.32, 3]].map((r) => ({ z: r[0], y: r[1], w: r[2], f: r[3], b: r[4], n: r[5] }));
    put(MK.loft(nose, { axis: 'z', seg: seg + 2, sub, cap: ['round', 'flat'] }), 'body');
    put(MK.patch(nose, { wide: 0.075, t: [0.06, 0.66], grid: [D ? 4 : 2, D ? 14 : 6], off: 0.004 }), 'second');
    { // the padded edge of the cockpit, with the dark of the seat inside it
      const n = [8, 14, 20][D], P = []; for (let i = 0; i <= n; i++) { const a = -PI / 2 + i / n * PI * 2, z = 0.15 + 0.49 * Math.sin(a); P.push([0.275 * Math.cos(a) * (1 - 0.18 * Math.max(0, Math.sin(a))), lerp(0.79, 0.685, smooth(-0.34, 0.5, z)), z]); }
      put(MK.tube(P, 0.052, D ? 8 : 5, { straight: true }), 'body');
      const h = P.slice(0, n).map((p) => [p[0] * 0.98, p[2]]); put(MK.at(MK.slab(h, 0.02, 0), 0, 0.695, 0, PI / 2), 'carbon');
    }
    // the engine cover: the intake over the driver's head, sweeping down to the gearbox, and the fin on it
    const cover = [[-0.25, 1.0, 0.13, 0.125, 0.12, 2.2, 2.2], [-0.42, 0.93, 0.165, 0.205, 0.34, 2.1, 2.4], [-0.8, 0.72, 0.29, 0.37, 0.4, 1.7, 3], [-1.3, 0.6, 0.305, 0.37, 0.34, 1.6, 3], [-1.8, 0.52, 0.225, 0.29, 0.24, 1.7, 2.6], [-2.25, 0.47, 0.135, 0.17, 0.13, 2, 2], [-2.48, 0.46, 0.085, 0.09, 0.08, 2, 2]].map((r) => ({ z: r[0], y: r[1], w: r[2], f: r[3], b: r[4], n: r[5], nb: r[6] }));
    put(MK.loft(cover, { axis: 'z', seg, sub, cap: ['flat', 'round'] }), 'body');
    put(MK.loft([{ z: -0.243, y: 1.0, w: 0.105, f: 0.1, b: 0.095 }, { z: -0.246, y: 1.0, w: 0.105, f: 0.1, b: 0.095 }], { axis: 'z', seg, sub: 1, cap: 'flat' }), 'carbon');
    side([[-0.72, 1.02], [-1.0, 1.045], [-2.28, 0.93], [-2.3, 0.6], [-1.3, 0.85]], 0.02, 0, 'team');
    put(MK.at(MK.box(0.2, 0.055, 0.13, 0.02), 0, 1.185, -0.4), 'cam'); put(MK.at(MK.box(0.04, 0.06, 0.08, 0.01), 0, 1.14, -0.4), 'carbon');
    bar([[0, 0.58, -2.15], [0, 0.655, -2.56]], D ? [0.05, 0.058] : 0.055); put(MK.at(MK.box(0.11, 0.13, 0.62, D ? 0.03 : 0), 0, 0.52, -2.61, -0.05), 'carbon'); // the exhaust, and the crash box the rear light sits on
    const pod = [[0.67, 0.6, 0.5, 0.185, 0.135, 0.12, 3.2], [0.6, 0.61, 0.5, 0.215, 0.16, 0.14, 3.4], [0.35, 0.635, 0.49, 0.25, 0.175, 0.19, 3.5], [-0.15, 0.645, 0.46, 0.265, 0.17, 0.25, 3.5], [-0.7, 0.57, 0.4, 0.235, 0.145, 0.24, 3.2], [-1.2, 0.43, 0.34, 0.19, 0.105, 0.2, 2.8], [-1.75, 0.3, 0.29, 0.13, 0.07, 0.15, 2.4], [-2.1, 0.22, 0.27, 0.08, 0.05, 0.1, 2.2]].map((r) => ({ z: r[0], x: r[1], y: r[2], w: r[3], f: r[4], b: r[5], n: r[6] }));
    both((g) => {
      const mir = (q) => g > 0 ? q : MK.at(q, 0, 0, 0, 0, 0, 0, -1, 1, 1);
      put(mir(MK.loft(pod, { axis: 'z', seg, sub, cap: ['flat', 'round'] })), 'body');
      put(mir(MK.loft([0.671, 0.674].map((z) => ({ z, x: 0.6, y: 0.5, w: 0.155, f: 0.105, b: 0.09, n: 3.2 })), { axis: 'z', seg, sub: 1, cap: 'flat' })), 'carbon'); // the inlet
      put(mir(MK.patch(pod, { a: [PI * 0.33, PI * 0.6], t: [0.16, 0.74], grid: [D ? 4 : 2, D ? 10 : 4], off: 0.005 })), 'second');
      // mirrors, turning vanes and the front wing's endplates
      put(MK.at(D ? MK.ball(0.105, 0.05, 0.055, D > 1 ? 12 : 8) : MK.box(0.19, 0.08, 0.08, 0), g * 0.56, 0.81, 0.68), 'team'); bar([[g * 0.5, 0.79, 0.68], [g * 0.33, 0.65, 0.72]], 0.014);
      side([[1.2, 0.12], [1.08, 0.4], [0.86, 0.5], [0.8, 0.12]], 0.02, g * 0.56, 'carbon'); if (D) side([[1.34, 0.12], [1.26, 0.3], [1.08, 0.36], [1.04, 0.12]], 0.016, g * 0.46, 'carbon');
      side([[3.12, 0.07], [3.09, 0.17], [2.94, 0.29], [2.6, 0.36], [2.5, 0.34], [2.5, 0.07]], 0.022, g * 0.985, 'team');
      side([[-2.17, 1.17], [-2.93, 1.17], [-2.95, 1.1], [-2.95, 0.78], [-2.8, 0.54], [-2.46, 0.5], [-2.26, 0.7], [-2.16, 0.95]], 0.04, g * 0.585, 'team');
      bar([[g * 0.06, 0.5, -2.3], [g * 0.07, 0.86, -2.2], [g * 0.07, 1.06, -2.27], [g * 0.07, 1.03, -2.42]], 0.02, 'carbon', D ? { sub: 3 } : { straight: true });
      // suspension: two wishbones and a push rod at each corner, and a brake drum
      const F = [g * 0.7, 0.52, 1.85], f = [g * 0.7, 0.23, 1.85], R = [g * 0.65, 0.54, -1.72], r = [g * 0.65, 0.23, -1.72], th = D ? 0.017 : 0.024;
      bar([[g * 0.18, 0.5, 2.12], F], th); bar([[g * 0.24, 0.53, 1.5], F], th); bar([[g * 0.16, 0.31, 2.16], f], th); bar([[g * 0.24, 0.3, 1.45], f], th);
      bar([[g * 0.16, 0.5, -1.42], R], th); bar([[g * 0.12, 0.46, -2.15], R], th); bar([[g * 0.2, 0.22, -1.42], r], th); bar([[g * 0.14, 0.22, -2.15], r], th); bar([[g * 0.1, 0.38, -1.72], [g * 0.66, 0.38, -1.72]], 0.032);
      if (D) { bar([[g * 0.22, 0.6, 1.74], [g * 0.68, 0.27, 1.85]], 0.015); bar([[g * 0.18, 0.41, 2.2], [g * 0.69, 0.37, 2.02]], 0.014); for (const [z, y, x] of [[1.85, 0.36, 0.665], [-1.72, 0.38, 0.62]]) put(MK.at(MK.wheelTurn([[0, -0.05], [0.17, -0.05], [0.19, -0.02], [0.19, 0.06]], 14), g * x, y, z, 0, g > 0 ? 0 : PI), 'carbon'); }
    });
    // the halo: a hoop round the driver's head on one leg in front
    { const H = [[0.32, 0.84, -0.33], [0.35, 0.905, -0.02], [0.355, 0.915, 0.36], [0.315, 0.91, 0.6], [0.17, 0.905, 0.72], [0, 0.9, 0.745]], P = H.concat(H.slice(0, 5).reverse().map((p) => [-p[0], p[1], p[2]])); bar(P, 0.027, 'carbon', { sub: D ? 3 : 1 }); bar([[0, 0.9, 0.745], [0, 0.65, 0.95]], D ? [0.024, 0.034] : 0.03); }
    // the floor, its raised edges, and the diffuser at the back
    const hf = [[0.28, 1.12], [0.62, 1.0], [0.78, 0.66], [0.79, -1.12], [0.6, -1.32], [0.53, -1.5], [0.5, -2.05]]; lie(hf.concat(hf.slice().reverse().map((p) => [-p[0], p[1]])), 0.035, 0.11, 'carbon');
    both((g) => bar([[g * 0.78, 0.14, 0.64], [g * 0.8, 0.15, -0.3], [g * 0.785, 0.15, -1.1]], 0.02));
    put(MK.at(MK.box(1.02, 0.028, 0.78, flat), 0, 0.225, -2.34, 0.32), 'carbon'); for (const x of D ? [-0.51, -0.3, -0.1, 0.1, 0.3, 0.51] : [-0.51, 0.51]) side([[-1.98, 0.1], [-2.68, 0.17], [-2.72, 0.35]], 0.016, x, 'carbon');
    // the wings: three pieces in front, one and the beam at the back (the flap over it is the game's)
    const m = [3, 5, 8][D], sp = (q) => q.slice(1).reverse().map((p) => Object.assign({}, p, { x: -p.x })).concat(q);
    put(foil(sp([{ x: 0, y: 0.165, z: 3.05, c: 0.3, a: 0.02 }, { x: 0.22, y: 0.15, z: 3.03, c: 0.34, a: 0.05 }, { x: 0.5, y: 0.115, z: 2.98, c: 0.36, a: 0.1 }, { x: 0.8, y: 0.125, z: 2.93, c: 0.35, a: 0.1 }, { x: 0.98, y: 0.13, z: 2.9, c: 0.34, a: 0.08 }]), m), 'second');
    both((g) => {
      put(foil([{ x: 0.19, y: 0.22, z: 2.84, c: 0.17, a: 0.12 }, { x: 0.45, y: 0.195, z: 2.77, c: 0.22, a: 0.34 }, { x: 0.8, y: 0.2, z: 2.71, c: 0.22, a: 0.36 }, { x: 0.98, y: 0.2, z: 2.69, c: 0.2, a: 0.34 }].map((q) => Object.assign(q, { x: g * q.x })), m), 'second');
      put(foil([{ x: 0.19, y: 0.245, z: 2.72, c: 0.12, a: 0.15 }, { x: 0.45, y: 0.275, z: 2.61, c: 0.17, a: 0.52 }, { x: 0.8, y: 0.285, z: 2.55, c: 0.17, a: 0.55 }, { x: 0.98, y: 0.275, z: 2.54, c: 0.15, a: 0.5 }].map((q) => Object.assign(q, { x: g * q.x })), m), 'carbon');
      bar([[g * 0.075, 0.15, 3.0], [g * 0.075, 0.25, 2.98]], 0.012);
    });
    put(foil(sp([{ x: 0, y: 1.0, z: -2.42, c: 0.44, a: 0.12, t: 0.12, k: 0.1 }, { x: 0.3, y: 1.0, z: -2.42, c: 0.44, a: 0.14, t: 0.12, k: 0.1 }, { x: 0.57, y: 1.02, z: -2.42, c: 0.4, a: 0.1, t: 0.12, k: 0.1 }]), m + 1), 'second');
    for (const [y, z, a] of D ? [[0.44, -2.5, 0.15], [0.52, -2.62, 0.45]] : [[0.47, -2.52, 0.3]]) put(foil([{ x: -0.57, y, z, c: 0.2, a }, { x: 0.57, y, z, c: 0.2, a }], m), 'carbon');
    const wheels = [[0.88, 0.36, 1.85, 0.36, 0.38, true], [0.86, 0.38, -1.72, 0.38, 0.46, false]].flatMap((w) => [1, -1].map((g) => ({ x: g * w[0], y: w[1], z: w[2], r: w[3], w: w[4], front: w[5] })));
    if (s.list) return { list: out, rings: { nose, pod, cover }, wheels };
    const g = MK.join(out); return { geo: g, wheels, rings: { nose, pod, cover }, tris: g.index.count / 3 };
  };

  /* A toy go-kart with a big-headed driver, 4.3 m long and 2.7 m wide over the wheels (radius 0.52, at x 1.2, z 1.2 and -1.15).
   * Always given back as two shapes: paint (left white, so one material's colour paints it) and trim (everything else, in
   * its own colours). second (stripes), trim, suit, visor, steel, lamp and tail are colours, driver false leaves the seat
   * empty and 'only' gives just the driver (hips at y 1.16, z -0.42), bare true leaves off the shape of the wing at the back, detail 0..2 */
  MK.kart = function (o) {
    const s = Object.assign({ second: '#f6f4ff', trim: '#2e2942', suit: '#cdc7e0', glove: '#3a3458', visor: '#17132c', steel: '#a5a1b8', engine: '#575070', lamp: '#fff3b0', tail: '#ff3b4e', driver: true, detail: 1 }, o);
    const D = s.detail, P = [], X = [], PM = { r: 0.24, m: 0.1 }, WH = { r: 0.28 }, TR = { r: 0.62 }, ST = { r: 0.3, m: 0.5 }, seg = [10, 18, 28][D], sub = [1, 2, 3][D], ts = [4, 7, 10][D];
    const ao = (g) => { const p = g.attributes.position.array, N = g.attributes.normal.array, C = g.attributes.color.array; for (let i = 0; i < p.length; i += 3) { const k = lerp(0.62, 1, smooth(0.3, 0.95, p[i + 1])) * (1 - 0.3 * Math.max(0, -N[i + 1])); C[i] *= k; C[i + 1] *= k; C[i + 2] *= k; } return g; };
    const paint = (g) => P.push(ao(MK.paint(g, '#ffffff', PM))), put = (g, c, m) => X.push(ao(MK.paint(g, c, m || TR))), both = (f) => { f(1); f(-1); };
    const bar = (p, r, c, m, o2) => put(MK.tube(p, r, ts, o2 || (D ? { sub: 3 } : { straight: true })), c || s.trim, m), bx = (w, h, d, r) => D ? MK.box(w, h, d, r) : new T.BoxGeometry(w, h, d).deleteAttribute('uv');
    const ringsOf = (a) => a.map((r) => ({ z: r[0], y: r[1], w: r[2], f: r[3], b: r[4], n: r[5], x: r[6] || 0 }));
    // the body in one piece, from the tail over the cockpit to the nose, with a stripe down the nose
    const body = ringsOf([[-1.3, 0.76, 0.56, 0.24, 0.24, 3.4], [-0.95, 0.74, 0.78, 0.38, 0.28, 3.6], [-0.2, 0.74, 0.86, 0.43, 0.3, 3.8], [0.5, 0.74, 0.8, 0.44, 0.3, 3.6], [1.0, 0.73, 0.63, 0.36, 0.28, 3.2], [1.5, 0.7, 0.54, 0.25, 0.24, 3], [1.98, 0.64, 0.4, 0.12, 0.16, 2.8]]);
    paint(MK.loft(body, { axis: 'z', seg: seg + 4, sub, cap: ['round', 'round'], round: 0.4 }));
    put(MK.patch(body, { wide: 0.15, t: [0.62, 0.985], grid: [D ? 4 : 2, D ? 9 : 5], off: 0.012 }), s.second, WH);
    { // the padded edge of the cockpit and the dark of the seat inside it
      const n = [10, 16, 22][D], L = []; for (let i = 0; i < n; i++) { const a = i / n * PI * 2, c = Math.cos(a), q = Math.sin(a); L.push([0.6 * Math.sign(c) * Math.pow(Math.abs(c), 0.7), 1.17, -0.3 + 0.68 * Math.sign(q) * Math.pow(Math.abs(q), 0.7)]); }
      put(MK.tube(L.concat([L[0]]), 0.075, ts, { straight: true }), s.trim); put(MK.at(MK.slab(L.map((p) => [p[0], p[2]]), 0.04, 0), 0, 1.16, 0, PI / 2), '#17132c', { r: 0.9 });
    }
    // the panel in front of the wheel, with a round number plate on it
    paint(MK.at(MK.slab([[-0.5, -0.05], [0.5, -0.05], [0.44, 0.34], [0.3, 0.5], [-0.3, 0.5], [-0.44, 0.34]], 0.1, D ? 0.03 : 0), 0, 1.12, 0.72, -0.5));
    put(MK.at(MK.at(MK.turn([[0.19, 0], [0.19, 0.025], [0, 0.025]], [10, 18, 24][D]), 0, 0, 0, PI / 2), 0, 1.12 + 0.24 * Math.cos(0.5) + 0.05 * Math.sin(0.5), 0.72 - 0.24 * Math.sin(0.5) + 0.05 * Math.cos(0.5), -0.5), s.second, WH);
    // the floor, a wide bumper in front with two lamps, side pods with a stripe, and a bar round the back
    put(MK.at(bx(1.7, 0.12, 3.3, 0.04), 0, 0.44, 0), s.trim);
    const fr = [-1.24, -1.0, -0.5, 0.5, 1.0, 1.24].map((x) => ({ x, y: 0.56, z: 2.02 - 0.16 * x * x, w: Math.abs(x) > 1.1 ? 0.12 : 0.17, f: Math.abs(x) > 1.1 ? 0.14 : 0.2, b: Math.abs(x) > 1.1 ? 0.14 : 0.18, n: 3 }));
    paint(MK.loft(fr, { axis: 'x', seg: seg - 2, sub: sub, cap: 'round' })); put(MK.patch(fr, { axis: 'x', a: [PI * 0.62, PI * 0.38], t: [0.02, 0.98], grid: [D ? 2 : 1, D ? 12 : 6], off: 0.014 }), s.second, WH);
    const pod = ringsOf([[-0.52, 0.74, 0.17, 0.2, 0.22, 3], [-0.25, 0.75, 0.24, 0.25, 0.26, 3.2], [0.25, 0.75, 0.24, 0.24, 0.26, 3.2], [0.56, 0.72, 0.16, 0.16, 0.2, 3]]);
    both((g) => {
      const at = (q, x, y, z) => MK.at(q, g * x, y, z);
      paint(at(MK.loft(pod, { axis: 'z', seg: seg - 2, sub, cap: 'round' }), 1.1, 0, 0)); put(at(MK.patch(pod, { a: [PI * 0.4, PI * 0.6], t: [0.06, 0.94], grid: [2, D ? 6 : 3], off: 0.014 }), 1.1, 0, 0), s.second, WH);
      put(MK.at(MK.at(MK.turn([[0.15, -0.06], [0.17, 0.0], [0.15, 0.05], [0.125, 0.055]], [10, 16, 20][D]), 0, 0, 0, PI / 2), g * 0.62, 0.66, 2.1), s.trim); put(at(MK.ball(0.125, 0.125, 0.05, [6, 10, 14][D]), 0.62, 0.66, 2.15), s.lamp, { r: 0.2, e: 0.5 });
      bar([[g * 0.5, 0.62, 1.2], [g * 1.0, 0.54, 1.2]], 0.07, s.steel, ST, { straight: true }); bar([[g * 0.4, 0.6, -1.15], [g * 1.0, 0.56, -1.15]], 0.09, s.steel, ST, { straight: true });
      put(MK.at(bx(0.4, 0.17, 0.08, 0.03), g * 0.72, 0.8, -1.86), s.tail, { r: 0.25, e: 0.45 }); put(MK.at(bx(0.5, 0.27, 0.12, 0.04), g * 0.72, 0.8, -1.8), s.trim);
      // exhausts, swept out of the engine
      bar([[g * 0.22, 0.98, -1.35], [g * 0.42, 0.95, -1.5], [g * 0.44, 0.88, -1.72], [g * 0.45, 0.86, -2.02]], D ? [0.085, 0.09, 0.1, 0.125] : 0.11, s.steel, ST); put(at(MK.ball(0.09, 0.09, 0.012, D ? 10 : 6), 0.45, 0.86, -2.026), '#17132c', { r: 0.9 });
      // the wing's posts and end plates
      if (!s.bare) { put(MK.at(MK.slab([[1.28, 0.84], [1.5, 0.84], [1.78, 1.8], [1.5, 1.8]].map((p) => [p[0], p[1]]), 0.12, D ? 0.02 : 0), g * 0.62, 0, 0, 0, PI / 2), s.trim); paint(MK.at(MK.slab([[1.2, 1.72], [1.32, 2.02], [1.98, 2.1], [2.08, 1.96], [2.04, 1.62], [1.36, 1.58]], 0.09, D ? 0.03 : 0), g * 1.31, 0, 0, 0, PI / 2)); }
    });
    bar([[-1.02, 0.6, -1.7], [-0.95, 0.6, -1.95], [0, 0.6, -2.0], [0.95, 0.6, -1.95], [1.02, 0.6, -1.7]], 0.09, s.trim, TR);
    if (!s.bare) { const w = (x0, t, dy) => foil([-x0, 0, x0].map((x) => ({ x, y: 1.83 + dy, z: -1.63, c: 0.84, a: 0.13, t, k: 0.06 })), [4, 6, 9][D]); paint(w(1.29, 0.17, 0)); put(w(0.24, 0.19, 0.008), s.second, WH); }
    // the engine behind the seat: a finned block with a chrome filter on top
    put(MK.at(bx(0.66, 0.42, 0.5, 0.06), 0, 1.02, -1.42), s.engine, { r: 0.5, m: 0.4 }); for (let i = 0; i < (D ? 4 : 2); i++) put(MK.at(bx(0.78, D ? 0.045 : 0.07, 0.6, 0.015), 0, 1.09 + i * (D ? 0.085 : 0.17), -1.42), s.steel, ST);
    put(MK.at(MK.turn([[0, 0], [0.17, 0], [0.19, 0.03], [0.19, 0.12], [0.17, 0.15], [0, 0.16]], [10, 16, 22][D]), 0, 1.4, -1.42), s.steel, ST);
    // the seat, and the steering wheel on its column
    put(MK.loft([{ y: 1.05, z: -0.88, w: 0.5, f: 0.1, b: 0.1, n: 4 }, { y: 1.45, z: -0.97, w: 0.5, f: 0.1, b: 0.1, n: 4 }, { y: 1.78, z: -1.04, w: 0.38, f: 0.09, b: 0.09, n: 3.4 }], { seg: seg - 2, sub, cap: 'round' }), s.trim, { r: 0.7 });
    { const wh = new T.TorusGeometry(0.29, 0.055, [4, 6, 8][D], [10, 18, 26][D]); wh.deleteAttribute('uv'); put(MK.at(wh, 0, 1.47, 0.3, -0.75), s.trim); put(MK.at(MK.at(MK.turn([[0, 0], [0.1, 0], [0.1, 0.05], [0, 0.06]], D ? 14 : 8), 0, 0, 0, PI / 2 + PI), 0, 1.47, 0.3, -0.75), s.second, WH); both((g) => bar([[g * 0.08, 1.47, 0.3], [g * 0.27, 1.47, 0.3]], 0.035, s.steel, ST, { straight: true })); bar([[0, 1.45, 0.33], [0, 1.2, 0.62]], 0.05, s.steel, ST, { straight: true }); }
    if (s.driver === 'only') { P.length = 0; X.length = 0; }
    if (s.driver) {
      const SU = { r: 0.85 }, hy = 2.02, hz = -0.46;
      put(MK.loft([{ y: 1.08, z: -0.5, w: 0.36, f: 0.25, b: 0.22, n: 2.4 }, { y: 1.32, z: -0.52, w: 0.37, f: 0.25, b: 0.22, n: 2.4 }, { y: 1.5, z: -0.55, w: 0.4, f: 0.21, b: 0.2, n: 2.3 }, { y: 1.62, z: -0.54, w: 0.24, f: 0.17, b: 0.17 }, { y: 1.72, z: -0.5, w: 0.17, f: 0.16, b: 0.16 }], { seg, sub: sub + 1, cap: 'flat' }), (x, y) => y > 1.6 ? s.glove : s.suit, SU);
      both((g) => {
        put(MK.tube([[g * 0.33, 1.5, -0.55], [g * 0.53, 1.36, -0.32], [g * 0.5, 1.33, 0.0], [g * 0.29, 1.5, 0.23]], [0.125, 0.12, 0.105, 0.09], ts + 1, { sub: [1, 3, 5][D] }), s.suit, SU);
        put(MK.at(MK.ball(0.12, 0.115, 0.125, [5, 8, 12][D]), g * 0.28, 1.52, 0.27), s.glove);
        bar([[g * 0.17, 1.58, -0.36], [g * 0.18, 1.38, -0.27], [g * 0.14, 1.18, -0.25]], 0.045, s.trim, TR); // belts
      });
      // the helmet: painted, with a chin, a wrapped visor, a stripe over the top and a rubber edge
      const el = (d, k) => { const j = d[1] < 0 && d[2] > 0 ? 0.09 * Math.min(1, -d[1] * 1.6) * d[2] : 0; return [d[0] * 0.5 * k * (1 - 0.14 * Math.max(0, -d[1])), hy + d[1] * (d[1] > 0 ? 0.52 : 0.46) * k, hz + (d[2] * (d[2] > 0 ? 0.54 : 0.55) + j) * k]; };
      paint(MK.blob([12, 20, 30][D], [8, 14, 20][D], (d) => el(d, 1)));
      const skin = (a0, a1, e0, e1, k, nu, nv, round) => { const rows = []; for (let i = 0; i <= nv; i++) { const r = []; for (let j = 0; j <= nu; j++) { const u = j / nu * 2 - 1, v = i / nv, q = round ? Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(u), round))) : 1, a = lerp(a0, a1, (u + 1) / 2), m = (e0 + e1) / 2, e = m + (lerp(e0, e1, v) - m) * q; r.push(el([Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)], k)); } rows.push(r); } return MK.sheet(rows, () => 'v', false).v; };
      put(skin(-1.32, 1.32, -0.3, 0.52, 1.012, [10, 18, 26][D], D ? 5 : 3, 7), s.trim); put(skin(-1.22, 1.22, -0.22, 0.44, 1.035, [10, 18, 26][D], D ? 5 : 3, 7), s.visor, { r: 0.08, m: 0.25 });
      { const rows = [], n = [7, 13, 18][D]; for (let i = 0; i <= n; i++) { const e = lerp(0.56, 2.75, i / n); rows.push([-1, -0.34, 0.34, 1].map((u) => { const x = u * 0.17; return el([x, Math.sin(e) * Math.sqrt(1 - x * x), Math.cos(e) * Math.sqrt(1 - x * x)], 1.012); })); } put(MK.sheet(rows, () => 'v', false).v, s.second, WH); }
      if (D) both((g) => put(MK.at(MK.at(MK.turn([[0, 0], [0.075, 0], [0.07, 0.03], [0, 0.035]], 12), 0, 0, 0, 0, 0, -g * PI / 2), g * 0.495, hy + 0.06, hz + 0.12), s.steel, ST));
    }
    const wheels = [[1.2, 1.2, true], [1.25, -1.15, false]].flatMap((w) => [1, -1].map((g) => ({ x: g * w[0], y: 0.52, z: w[1], r: 0.52, w: 0.5, front: w[2] })));
    const p = MK.join(P), t = MK.join(X); return { paint: p, trim: t, wheels, tris: (p.index.count + t.index.count) / 3 };
  };

  /* r radius, w width, rim: 'five' | 'multi' | 'steel' | 'dish' | 'turbine' | 'aero' | 'wire', c rim colour, tyre colour,
   * parts true for { tyre, rim, dark } apart, knob true for off-road tread, detail 0..2, hub colour, metal how metallic the rim is (0.85), sides 1 for a wheel only seen from its +x side (half the
   * triangles; turn it round for the other side of the car) */
  MK.wheel = function (o) {
    o = Object.assign({ r: 0.33, w: 0.24, rim: 'five', c: '#c9d0d8', tyre: '#17181b', detail: 1 }, o);
    const r = o.r, h = o.w / 2, D = o.detail, seg = [14, 22, 32][D], G = [], ri = r * (o.size || 0.68), add = (g, c, m) => G.push(tag(MK.paint(g, c, m), c === o.tyre ? 'tyre' : c === o.c ? 'rim' : 'dark')), M = { r: 0.28, m: o.metal == null ? 0.85 : o.metal };
    add(MK.wheelTurn([[ri * 0.98, -h * 0.86], [ri * 1.02, -h * 0.97], [r * 0.86, -h], [r * 0.955, -h * 0.90], [r * 0.99, -h * 0.70], [r, -h * 0.4], [r, h * 0.4], [r * 0.99, h * 0.70], [r * 0.955, h * 0.90], [r * 0.86, h], [ri * 1.02, h * 0.97], [ri * 0.98, h * 0.86]], seg, { crease: 30 }), o.tyre, { r: 0.92 });
    if (o.knob) { const n = [12, 18, 24][D]; for (let i = 0; i < n; i++) for (const sg of [1, -1]) { const a = (i + (sg > 0 ? 0.5 : 0)) / n * PI * 2; add(MK.at(MK.at(new T.BoxGeometry(h * 0.85, r * 0.09, r * 0.16).deleteAttribute('uv'), sg * h * 0.52, r * 1.0, 0), 0, 0, 0, a), o.tyre, { r: 0.95 }); } }
    if (o.sides === 1) add(MK.wheelTurn([[ri * 0.99, -h * 0.80], [0, -h * 0.70]], seg), '#111317', { r: 0.8 });
    for (const sg of o.sides === 1 ? [1] : [1, -1]) {
      const turn = (p, c, m) => add(MK.wheelTurn(p.map((q) => [q[0], sg * q[1]]), seg, { crease: 30 }), c, m);
      turn([[ri * 1.0, h * 0.90], [ri * 0.97, h * 0.96], [ri * 0.92, h * 0.92], [ri * 0.89, h * 0.35]], o.c, M);                     // the lip and barrel
      if (o.rim === 'steel' || o.rim === 'dish' || o.rim === 'aero') {
        turn(o.rim === 'dish' ? [[ri * 0.9, h * 0.40], [ri * 0.55, h * 0.36], [ri * 0.36, h * 0.70], [ri * 0.12, h * 0.80], [0, h * 0.80]] : o.rim === 'aero' ? [[ri * 0.93, h * 0.92], [ri * 0.5, h * 1.02], [0, h * 1.04]] : [[ri * 0.9, h * 0.55], [ri * 0.62, h * 0.74], [ri * 0.40, h * 0.60], [ri * 0.24, h * 0.74], [0, h * 0.76]], o.c, M);
        if (o.rim === 'steel') for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2; add(MK.at(MK.ball(0.006, ri * 0.085, ri * 0.085, 6), sg * h * 0.72, Math.cos(a) * ri * 0.70, Math.sin(a) * ri * 0.70), '#0c0d10', { r: 0.9 }); }
        if (o.rim === 'aero') for (let i = 0; i < 5; i++) { const a = i / 5 * PI * 2; add(MK.at(MK.box(0.012, ri * 0.52, ri * 0.09, 0.005), sg * h * 0.99, Math.cos(a) * ri * 0.56, Math.sin(a) * ri * 0.56, a), '#14161a', { r: 0.6 }); }
      } else {
        turn([[ri * 0.9, h * 0.30], [0, h * 0.28]], '#111317', { r: 0.7, m: 0.3 });                                              // dark behind the spokes
        if (D) turn([[ri * 0.66, h * 0.31], [ri * 0.66, h * 0.36], [ri * 0.2, h * 0.36]], '#8d949d', { r: 0.35, m: 0.9 });                 // the brake disc
        const n = o.rim === 'five' ? 5 : o.rim === 'turbine' ? 9 : o.rim === 'wire' ? (D ? 16 : 10) : 10, sw = o.rim === 'five' ? 0.30 : o.rim === 'turbine' ? 0.17 : o.rim === 'wire' ? 0.035 : 0.12, lean = o.rim === 'turbine' ? 0.32 : 0;
        for (let i = 0; i < n; i++) {
          const a = i / n * PI * 2, w0 = ri * sw * (o.rim === 'five' ? 0.8 : 1), w1 = ri * sw, g = MK.loft([{ y: ri * 0.13, x: sg * h * 0.74, z: 0, w: h * 0.10, f: w0 / 2, n: 5 }, { y: ri * 0.55, x: sg * h * 0.72, z: lean * ri * 0.16, w: h * 0.09, f: w0 / 2 * 0.86, n: 5 }, { y: ri * 0.93, x: sg * h * 0.76, z: lean * ri * 0.5, w: h * 0.09, f: w1 / 2, n: 5 }], { axis: 'y', seg: D > 1 ? 10 : 8, sub: 1, cap: 'none', turn: PI / 8 }), gb = D ? null : MK.at(new T.BoxGeometry(h * 0.18, ri * 0.82, w1 * 0.9).deleteAttribute('uv'), sg * h * 0.74, ri * 0.52, lean * ri * 0.25, lean * -0.3);
          add(MK.at(gb || g, 0, 0, 0, a), o.c, M);
        }
        turn([[ri * 0.24, h * 0.60], [ri * 0.23, h * 0.84], [ri * 0.17, h * 0.90], [0, h * 0.91]], o.hub || o.c, M);
        if (D && o.rim === 'five') for (let i = 0; i < 5; i++) { const a = (i + 0.5) / 5 * PI * 2; add(MK.at(MK.ball(0.008, ri * 0.028, ri * 0.028, 5), sg * h * 0.88, Math.cos(a) * ri * 0.145, Math.sin(a) * ri * 0.145), '#3a3f46', { r: 0.4, m: 0.8 }); }
      }
    }
    return o.parts ? split(G) : MK.join(G);
  };
})();
