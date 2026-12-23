/* WWII: Frontline: the skin of your own hands and sleeves (December 2026). gunmodel.js says where every finger goes and how
   thick it is; this file grows one closed leather glove over those bones. Until then each finger was its own tube with a ball
   for a knuckle, and the hand read as a bunch of sausages.

   MO.glove.skin() collects bones: capsules and balls (metres) in groups. Group 0 is the palm and wrist, and each finger is a
   group of its own. mesh(h) fills a grid of h metre cells with the distance to them (a group's bones melt into each other, a
   finger melts into the palm at its root, two fingers side by side only touch), and draws the surface with one vertex to each
   cell it crosses (surface nets), so knuckles, webs and the ball of the thumb come out as one skin. Each vertex also carries
   how closed in it is (dark between the fingers), read from the same grid. on() finds the point of the skin under a point
   outside it: gunmodel.js lays the glove's seams with it.
   MO.glove.sleeve() is the forearm: a wool tube with folds pushed into it, deepest where the cloth bunches above the cuff.
   The guns share the same two hands, so gunmodel.js keeps each skin (a hand takes about a tenth of a second to grow). */
(function () {
  'use strict';
  const MO = window.MO, V3 = THREE.Vector3, FAR = 0.02, G = MO.glove = {};
  const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
  // value noise in 3D, 0 to 1, the same every time
  const hash = (x, y, z) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1274126177); h = Math.imul(h ^ (h >>> 13), 1103515245); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; };
  function noise(x, y, z) {
    const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), s = (t) => t * t * (3 - 2 * t), u = s(x - i), v = s(y - j), w = s(z - k), L = (a, b, t) => a + (b - a) * t;
    return L(L(L(hash(i, j, k), hash(i + 1, j, k), u), L(hash(i, j + 1, k), hash(i + 1, j + 1, k), u), v), L(L(hash(i, j, k + 1), hash(i + 1, j, k + 1), u), L(hash(i, j + 1, k + 1), hash(i + 1, j + 1, k + 1), u), v), w);
  }
  G.noise = noise;

  class Skin {
    constructor() { this.g = [[]]; this.k = [0.011]; this.f = null; }
    /* a capsule from a to b, ra and rb thick at its ends; mod(t) adds to its thickness along the way (creases) */
    cap(q, a, b, ra, rb, mod) { while (this.g.length <= q) { this.g.push([]); this.k.push(0.004); } this.g[q].push([a, b, ra, rb, mod || null]); return this; }
    ball(q, p, r) { return this.cap(q, p, p, r, r); }
    /* the group's distance, melted together, over the part of the grid each bone reaches */
    fill(q, D) {
      const F = this.f, h = F.h, k = this.k[q]; D.fill(FAR);
      for (const [a, b, ra, rb, mod] of this.g[q]) {
        const R = Math.max(ra, rb) + FAR * 0.8, dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, l2 = dx * dx + dy * dy + dz * dz;
        const x0 = Math.max(0, Math.floor((Math.min(a.x, b.x) - R - F.x) / h)), x1 = Math.min(F.nx - 1, Math.ceil((Math.max(a.x, b.x) + R - F.x) / h));
        const y0 = Math.max(0, Math.floor((Math.min(a.y, b.y) - R - F.y) / h)), y1 = Math.min(F.ny - 1, Math.ceil((Math.max(a.y, b.y) + R - F.y) / h));
        const z0 = Math.max(0, Math.floor((Math.min(a.z, b.z) - R - F.z) / h)), z1 = Math.min(F.nz - 1, Math.ceil((Math.max(a.z, b.z) + R - F.z) / h));
        for (let z = z0; z <= z1; z++) for (let y = y0; y <= y1; y++) for (let x = x0, i = (z * F.ny + y) * F.nx + x0; x <= x1; x++, i++) {
          const px = F.x + x * h - a.x, py = F.y + y * h - a.y, pz = F.z + z * h - a.z, t = l2 > 0 ? Math.min(1, Math.max(0, (px * dx + py * dy + pz * dz) / l2)) : 0;
          const ex = px - dx * t, ey = py - dy * t, ez = pz - dz * t, d = Math.sqrt(ex * ex + ey * ey + ez * ez) - (ra + (rb - ra) * t) - (mod ? mod(t) : 0);
          if (d < FAR) D[i] = smin(D[i], d, k); } }
    }
    grow(h, melt) {
      let x0 = 1e9, y0 = 1e9, z0 = 1e9, x1 = -1e9, y1 = -1e9, z1 = -1e9;
      for (const g of this.g) for (const [a, b, ra, rb] of g) { const r = Math.max(ra, rb) + h * 3 + 0.002; for (const p of [a, b]) { x0 = Math.min(x0, p.x - r); y0 = Math.min(y0, p.y - r); z0 = Math.min(z0, p.z - r); x1 = Math.max(x1, p.x + r); y1 = Math.max(y1, p.y + r); z1 = Math.max(z1, p.z + r); } }
      const F = this.f = { h: h, x: x0, y: y0, z: z0, nx: Math.ceil((x1 - x0) / h) + 1, ny: Math.ceil((y1 - y0) / h) + 1, nz: Math.ceil((z1 - z0) / h) + 1 }, n = F.nx * F.ny * F.nz;
      const body = new Float32Array(n), one = new Float32Array(n), all = F.d = new Float32Array(n); this.fill(0, body); all.set(body);
      for (let q = 1; q < this.g.length; q++) { this.fill(q, one); for (let i = 0; i < n; i++) if (one[i] < FAR) { const d = smin(body[i], one[i], melt); if (d < all[i]) all[i] = d; } }
      // leather is never quite smooth: a shallow, uneven swell
      for (let z = 0, i = 0; z < F.nz; z++) for (let y = 0; y < F.ny; y++) for (let x = 0; x < F.nx; x++, i++) if (Math.abs(all[i]) < 0.006) all[i] += 0.0011 * (noise((F.x + x * h) * 95, (F.y + y * h) * 95, (F.z + z * h) * 95) - 0.5);
      return this;
    }
    // the distance at any point (metres), read between the grid's corners
    at(x, y, z) {
      const F = this.f, u = (x - F.x) / F.h, v = (y - F.y) / F.h, w = (z - F.z) / F.h, i = Math.floor(u), j = Math.floor(v), k = Math.floor(w); if (i < 0 || j < 0 || k < 0 || i >= F.nx - 1 || j >= F.ny - 1 || k >= F.nz - 1) return FAR;
      const a = u - i, b = v - j, c = w - k, D = F.d, o = (k * F.ny + j) * F.nx + i, Y = F.nx, Z = F.nx * F.ny, L = (p, q, t) => p + (q - p) * t;
      return L(L(L(D[o], D[o + 1], a), L(D[o + Y], D[o + Y + 1], a), b), L(L(D[o + Z], D[o + Z + 1], a), L(D[o + Z + Y], D[o + Z + Y + 1], a), b), c);
    }
    normal(p, out) { const e = this.f.h * 0.8; return out.set(this.at(p.x + e, p.y, p.z) - this.at(p.x - e, p.y, p.z), this.at(p.x, p.y + e, p.z) - this.at(p.x, p.y - e, p.z), this.at(p.x, p.y, p.z + e) - this.at(p.x, p.y, p.z - e)).normalize(); }
    // from p along dir (a unit vector) to the skin; null if it is not met within 6 cm
    on(p, dir) { const q = p.clone(); for (let i = 0, s = 0; i < 90 && s < 0.06; i++) { const d = this.at(q.x, q.y, q.z); if (d < 0.00015) return q; const st = Math.min(0.004, Math.max(0.0003, d * 0.8)); q.addScaledVector(dir, st); s += st; } return null; }
    /* the surface as separate triangles: position, normal, uv in metres (each triangle laid flat along its main axis) and a
       brightness in the colour */
    mesh() {
      const F = this.f, D = F.d, nx = F.nx, ny = F.ny, nz = F.nz, Y = nx, Z = nx * ny, id = new Int32Array(nx * ny * nz).fill(-1), P = [], C8 = [0, 1, Y, Y + 1, Z, Z + 1, Z + Y, Z + Y + 1];
      const E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
      for (let z = 0; z < nz - 1; z++) for (let y = 0; y < ny - 1; y++) for (let x = 0; x < nx - 1; x++) {
        const o = z * Z + y * Y + x; let m = 0; for (let c = 0; c < 8; c++) if (D[o + C8[c]] < 0) m |= 1 << c; if (m === 0 || m === 255) continue;
        let sx = 0, sy = 0, sz = 0, n = 0;
        for (const [a, b] of E) { const da = D[o + C8[a]], db = D[o + C8[b]]; if ((da < 0) === (db < 0)) continue; const t = da / (da - db); sx += (a & 1) + ((b & 1) - (a & 1)) * t; sy += ((a >> 1) & 1) + (((b >> 1) & 1) - ((a >> 1) & 1)) * t; sz += ((a >> 2) & 1) + (((b >> 2) & 1) - ((a >> 2) & 1)) * t; n++; }
        id[o] = P.length; P.push(new V3(F.x + (x + sx / n) * F.h, F.y + (y + sy / n) * F.h, F.z + (z + sz / n) * F.h)); }
      const N = P.map((p) => { const n = this.normal(p, new V3()); for (let i = 0; i < 2; i++) p.addScaledVector(n, -this.at(p.x, p.y, p.z) * 0.9); return this.normal(p, n); });
      const S = P.map((p, i) => { const n = N[i], a = this.at(p.x + n.x * 0.005, p.y + n.y * 0.005, p.z + n.z * 0.005) / 0.005, b = this.at(p.x + n.x * 0.011, p.y + n.y * 0.011, p.z + n.z * 0.011) / 0.011;
        return (0.34 + 0.66 * MO.sat(Math.min(a, b) * 1.05)) * (0.93 + 0.14 * noise(p.x * 60 + 9, p.y * 60, p.z * 60)); });      // (dark in the folds, a little uneven all over)
      const pos = [], nor = [], uv = [], col = [], e1 = new V3(), e2 = new V3();
      const tri = (a, b, c) => { e1.subVectors(P[b], P[a]); e2.subVectors(P[c], P[a]); e1.cross(e2); const ax = Math.abs(e1.x), ay = Math.abs(e1.y), az = Math.abs(e1.z);
        for (const i of [a, b, c]) { const p = P[i], n = N[i]; pos.push(p.x, p.y, p.z); nor.push(n.x, n.y, n.z); col.push(S[i], 0, 0); if (ay >= ax && ay >= az) uv.push(p.x, p.z); else if (ax >= az) uv.push(p.z, p.y); else uv.push(p.x, p.y); } };
      const quad = (a, b, c, d, flip) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (flip) { tri(a, c, b); tri(a, d, c); } else { tri(a, b, c); tri(a, c, d); } };
      for (let z = 1; z < nz - 1; z++) for (let y = 1; y < ny - 1; y++) for (let x = 1; x < nx - 1; x++) { const o = z * Z + y * Y + x, s = D[o] < 0;
        if (s !== D[o + 1] < 0) quad(id[o - Y - Z], id[o - Z], id[o], id[o - Y], !s);
        if (s !== D[o + Y] < 0) quad(id[o - 1 - Z], id[o - 1], id[o], id[o - Z], !s);
        if (s !== D[o + Z] < 0) quad(id[o - 1 - Y], id[o - Y], id[o], id[o - 1], !s); }
      return geo(pos, nor, uv, col);
    }
  }
  function geo(pos, nor, uv, col) { const g = new THREE.BufferGeometry(), A = (a, n) => new THREE.BufferAttribute(new Float32Array(a), n); g.setAttribute('position', A(pos, 3)); g.setAttribute('normal', A(nor, 3)); g.setAttribute('uv', A(uv, 2)); g.setAttribute('color', A(col, 3)); return g; }
  G.skin = () => new Skin();
  // how fine the skin's grid is (metres): finer on High, coarser on Low
  G.cell = () => ({ high: 0.0026, medium: 0.003 }[MO.R.Q.name] || 0.0042);

  /* a skin through closed rings of points (each counter-clockwise about the way they go), smooth, laid out with its uv in
     metres round and along it; shade(i, j) is how bright each point is */
  G.tube = (R, shade) => {
    const n = R[0].length, m = R.length - 1, pos = [], nor = [], uv = [], col = [], nn = [], e1 = new V3(), e2 = new V3(), V = [0]; let w = 0;
    for (const r of R) for (let j = 0; j < n; j++) w += r[j].distanceTo(r[(j + 1) % n]) / R.length;
    for (let i = 0; i < m; i++) V.push(V[i] + R[i][0].distanceTo(R[i + 1][0]));
    for (let i = 0; i <= m; i++) { nn.push([]); for (let j = 0; j < n; j++) { e1.subVectors(R[Math.min(m, i + 1)][j], R[Math.max(0, i - 1)][j]); e2.subVectors(R[i][(j + 1) % n], R[i][(j + n - 1) % n]); nn[i].push(e2.clone().cross(e1).normalize()); } }
    const put = (i, j) => { const J = j % n, q = R[i][J], v = nn[i][J]; pos.push(q.x, q.y, q.z); nor.push(v.x, v.y, v.z); uv.push(j / n * w, V[i]); col.push(shade(i, J), 0, 0); };
    for (let i = 0; i < m; i++) for (let j = 0; j < n; j++) { put(i, j); put(i, j + 1); put(i + 1, j + 1); put(i, j); put(i + 1, j + 1); put(i + 1, j); }
    return geo(pos, nor, uv, col);
  };

  /* the sleeve: from p along d (len metres), S across it. r(u) gives its two half widths. The folds are ridges that run round
     the arm and slant, bunched together above the cuff and loose further up; their hollows are darker */
  G.sleeve = (p, d, S0, len, r) => {
    const lo = MO.R.Q.name === 'low', n = lo ? 20 : 36, m = lo ? 34 : 64, S = S0.clone().addScaledVector(d, -S0.dot(d)).normalize(), N = d.clone().cross(S), R = [], H = [];
    for (let i = 0; i <= m; i++) { const u = i / m, s = u * len, [a, b] = r(u), row = [], hr = []; R.push(row); H.push(hr);
      for (let j = 0; j < n; j++) { const f = j / n * Math.PI * 2, c = Math.cos(f), q = Math.sin(f), w = noise(c * 1.3 + 5, q * 1.3 + 7, s * 9), w2 = noise(c * 0.9 + 1, q * 0.9 + 3, s * 5 + 4);
        const fold = (k, sl, ph) => { const t = Math.sin(s * k + sl * c + sl * 0.7 * q + w * 5 + ph); return Math.pow(0.5 + 0.5 * t, 2.2); };
        const bunch = Math.exp(-Math.pow((u - 0.13) / 0.16, 2)), k = MO.smooth(0.0, 0.05, u), hh = k * (0.0052 * bunch * fold(210, 1.1, 0) + (0.0016 + 0.0042 * w2) * fold(95, 1.8, 2) - 0.0022);
        hr.push(hh); row.push(p.clone().addScaledVector(d, s + 0.35 * hh).addScaledVector(S, c * (a + hh)).addScaledVector(N, q * (b + hh))); } }
    return G.tube(R, (i, j) => { const around = (H[i][(j + 1) % n] + H[i][(j + n - 1) % n] + H[Math.max(0, i - 2)][j] + H[Math.min(m, i + 2)][j]) / 4; return 0.5 + 0.5 * MO.sat(0.86 + (H[i][j] - around) * 190 + H[i][j] * 26); });
  };
})();
