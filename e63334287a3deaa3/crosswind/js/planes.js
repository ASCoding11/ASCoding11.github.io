/* Crosswind aircraft seen from outside: lofted fuselages, true airfoil wings and tails with hinged surfaces, gear, engines,
   props, glazing and painted liveries. Body axes (nose -z, right +x, up +y), origin at the centre of mass, sizes from CW.SPEC.
   CW.Planes.build(id) -> { root, wingEye, setInside(on), update(craft|null, dt), still(), dispose() }; CW.Planes.side(id, w, h).
   CW.Planes.geo holds the small shape and material helpers that cockpit.js uses too. */
(function () {
  'use strict';
  const P = CW.Planes = {};
  const PI = Math.PI, DEG = CW.DEG, { clamp, lerp, smooth } = CW;
  const V = (x, y, z) => new THREE.Vector3(x, y, z);

  // ---------------------------------------------------------------- shapes
  // a sheet through rows of [x, y, z, u, v]. out: a direction the face should look (else away from each row's middle)
  function grid(rows, out) {
    const nr = rows.length, nc = rows[0].length, pos = new Float32Array(nr * nc * 3), uv = new Float32Array(nr * nc * 2), idx = [];
    for (let i = 0; i < nr; i++) for (let j = 0; j < nc; j++) { const p = rows[i][j], k = i * nc + j; pos.set([p[0], p[1], p[2]], k * 3); uv.set([p[3] || 0, p[4] || 0], k * 2); }
    for (let i = 0; i < nr - 1; i++) for (let j = 0; j < nc - 1; j++) { const a = i * nc + j, b = a + nc; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    const n = g.attributes.normal.array; let s = 0;
    for (let i = 0; i < nr; i++) { let cx = 0, cy = 0, cz = 0; for (const p of rows[i]) { cx += p[0]; cy += p[1]; cz += p[2]; }
      for (let j = 0; j < nc; j++) { const p = rows[i][j], k = (i * nc + j) * 3; s += out ? n[k] * out[0] + n[k + 1] * out[1] + n[k + 2] * out[2] : n[k] * (p[0] - cx / nc) + n[k + 1] * (p[1] - cy / nc) + n[k + 2] * (p[2] - cz / nc); } }
    if (s < 0) { const ix = g.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t; } g.computeVertexNormals(); }
    return g;
  }
  // a solid colour part: r roughness, m metalness, e own light
  const paint = (g, col, r, m, e) => { if (!g.attributes.normal) g.computeVertexNormals(); if (!g.index) g.setIndex(Array.from({ length: g.attributes.position.count }, (_, i) => i)); return MK.paint(g, col, { r: r == null ? 0.6 : r, m: m || 0, e: e || 0 }); };
  const Y = new THREE.Vector3(0, 1, 0);
  // a round bar from a to b. sx, sz flatten it (streamlined struts)
  function rod(a, b, r, col, o) {
    o = o || {}; const A = V(...a), d = V(...b).sub(A), l = d.length(), g = new THREE.CylinderGeometry(o.r2 == null ? r : o.r2, r, l, o.seg || 8, 1, !!o.open);
    g.scale(o.sx || 1, 1, o.sz || 1); g.translate(0, l / 2, 0); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(Y, d.normalize())); g.translate(A.x, A.y, A.z); return paint(g, col, o.r, o.m, o.e);
  }
  const box = (w, h, d, x, y, z, col, o) => { o = o || {}; const g = MK.box(w, h, d, o.round == null ? Math.min(w, h, d) * 0.25 : o.round, 2); if (o.rx || o.ry || o.rz) MK.at(g, 0, 0, 0, o.rx, o.ry, o.rz); g.translate(x, y, z); g.computeVertexNormals(); return paint(g, col, o.r, o.m, o.e); };
  const ball = (rx, ry, rz, x, y, z, col, o) => { o = o || {}; const g = new THREE.SphereGeometry(1, o.seg || 14, Math.max(6, (o.seg || 14) * 0.6 | 0)); g.scale(rx, ry, rz); g.translate(x, y, z); return paint(g, col, o.r, o.m, o.e); };
  // turned round the z axis: profile points [radius, z]
  function lathe(prof, seg, x, y, z, col, r, m) { const g = new THREE.LatheGeometry(prof.map(p => new THREE.Vector2(p[0], p[1])), seg); g.rotateX(PI / 2); g.translate(x, y, z); return paint(g, col, r, m); }
  // a smooth pod along z through stations [z, y, halfWidth, halfHeight]
  function pod(st, x, col, r, m, seg) {
    const rows = st.map(s => { const row = []; for (let j = 0; j <= (seg || 16); j++) { const a = j / (seg || 16) * PI * 2; row.push([x + Math.sin(a) * s[2], s[1] + Math.cos(a) * s[3], s[0]]); } return row; });
    return paint(grid(rows), col, r, m);
  }
  // NACA thickness (half, as a share of chord) at chord fraction f
  const yt = (f, t) => 5 * t * (0.2969 * Math.sqrt(f) - 0.126 * f - 0.3516 * f * f + 0.2843 * f * f * f - 0.1015 * f * f * f * f) + 0.0015 * f;
  /* a slice (chord fractions f0..f1) of an aerofoil surface through stations { p: leading edge [x, y, z], c: chord, t: thickness
     ratio, n: thickness direction, m: camber }. uvf(station, f, upper) -> [u, v] */
  function surf(st, f0, f1, uvf, n) {
    n = n || 14; const parts = [], rows = [], tails = [], nose = f0 > 0.001;
    const at = (s, f, up, shift) => { const nn = s.n || [0, 1, 0], h = ((s.m || 0) * 4 * f * (1 - f) + (up ? 1 : up === 0 ? 0 : -1) * yt(f, s.t)) * s.c, uv = uvf ? uvf(s, f, up !== false) : [0, 0]; return [s.p[0] + nn[0] * h, s.p[1] + nn[1] * h, s.p[2] + f * s.c + nn[2] * h + (shift || 0), uv[0], uv[1]]; };
    for (const s of st) {
      const row = [], fs = []; for (let i = 0; i <= n; i++) fs.push(f0 + (f1 - f0) * (1 - Math.cos(i / n * PI / 2)));
      for (let i = n; i >= 0; i--) row.push(at(s, fs[i], true));
      if (nose) row.push(at(s, f0, 0, -yt(f0, s.t) * s.c));       // a rounded hinge edge
      for (let i = nose ? 0 : 1; i <= n; i++) row.push(at(s, fs[i], false));
      rows.push(row); tails.push([at(s, f1, true), at(s, f1, false)]);
    }
    parts.push(grid(rows)); parts.push(grid(tails, [0, 0, 1]));
    for (const k of [0, st.length - 1]) {                     // the two ends
      const row = rows[k], h = row.length, up = [], lo = [], mid = st[k], o = st[k ? k - 1 : 1];
      for (let i = 0; i <= n; i++) { up.push(row[n - i]); lo.push(row[h - 1 - n + i]); }
      parts.push(grid([up, lo], [mid.p[0] - o.p[0], mid.p[1] - o.p[1], 0]));
    }
    return MK.join(parts);
  }

  // ---------------------------------------------------------------- materials
  // the world patches every material through the prototype's onBeforeCompile (haze, cloud shadow): our own must call it too
  const base = function (s) { THREE.Material.prototype.onBeforeCompile.call(this, s); };
  // solid colours, with roughness, metal and own light carried per vertex. glow: a uniform for night lighting
  function solid(o) {
    const m = new THREE.MeshStandardMaterial(Object.assign({ vertexColors: true, roughness: 1, metalness: 1 }, o)), glow = { value: new THREE.Color(0, 0, 0) };      // a colour: cockpit fill by day, lamps by night
    m.userData.glow = glow;
    m.onBeforeCompile = function (s) {
      base.call(this, s); s.uniforms.uGlow = glow;
      s.vertexShader = 'attribute vec3 surf;\nvarying vec3 vSurf;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vSurf = surf;');
      s.fragmentShader = 'varying vec3 vSurf;\nuniform vec3 uGlow;\n' + s.fragmentShader
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = vSurf.x;')
        .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n metalnessFactor = vSurf.y;')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * (vec3(vSurf.z) + uGlow);');
    };
    m.customProgramCacheKey = () => 'cw-solid';
    return m;
  }
  P.geo = { grid, paint, rod, box, ball, lathe, pod, surf, solid, V };

  // ---------------------------------------------------------------- painting
  const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  function smoothAt(st, z) {      // fuselage stations [z, top, bottom, halfW, nTop, nBottom], smoothly in between
    const n = st.length - 1; let i = 0; while (i < n - 1 && z > st[i + 1][0]) i++;
    const a = st[i], b = st[i + 1], h = b[0] - a[0], t = clamp((z - a[0]) / h, 0, 1), t2 = t * t, t3 = t2 * t, out = [z];
    const slope = (k, j) => { const p = st[Math.max(0, k - 1)], q = st[Math.min(n, k + 1)], c = st[k]; const d0 = k ? (c[j] - p[j]) / (c[0] - p[0]) : (q[j] - c[j]) / (q[0] - c[0]), d1 = k < n ? (q[j] - c[j]) / (q[0] - c[0]) : d0; if (d0 * d1 <= 0) return 0; const m = (d0 + d1) / 2, lim = 3 * Math.min(Math.abs(d0), Math.abs(d1)); return clamp(m, -lim, lim); };
    for (let j = 1; j < 6; j++) out[j] = (2 * t3 - 3 * t2 + 1) * a[j] + (t3 - 2 * t2 + t) * h * slope(i, j) + (-2 * t3 + 3 * t2) * b[j] + (t3 - t2) * h * slope(i + 1, j);
    return out;
  }
  const spow = (v, e) => v < 0 ? -Math.pow(-v, e) : Math.pow(v, e);

  /* the fuselage: one skin, drawn from the side on to a canvas (right side on the top half, left below, so that letters read
     on both). Returns meshes for the z ranges between `cuts`, and the box of the painting */
  function hull(st, cuts, sides) {
    const zs = []; for (let i = 0; i < st.length - 1; i++) { const a = st[i][0], b = st[i + 1][0], k = Math.max(2, Math.ceil((b - a) / (st[st.length - 1][0] - st[0][0]) * 70)); for (let j = 0; j < k; j++) zs.push(a + (b - a) * j / k); }
    for (const c of cuts) if (!zs.some(z => Math.abs(z - c) < 1e-3)) zs.push(c); zs.push(st[st.length - 1][0]); zs.sort((a, b) => a - b);
    let y0 = 1e9, y1 = -1e9; for (const s of st) { y0 = Math.min(y0, s[2]); y1 = Math.max(y1, s[1]); }
    const z0 = zs[0], z1 = zs[zs.length - 1], box = { z0, z1, y0: y0 - 0.02, y1: y1 + 0.02 }, ranges = [z0, ...cuts, z1], out = ranges.slice(1).map(() => []);
    for (const side of [1, -1]) {
      const rows = zs.map(z => { const [, top, bot, w, nt, nb] = smoothAt(st, z), mid = (top + bot) / 2, half = (top - bot) / 2, row = [];
        for (let j = 0; j <= sides; j++) { const a = j / sides * PI, c = Math.cos(a), e = 2 / (c >= 0 ? nt : nb), y = mid + half * spow(c, e), u = side > 0 ? (z1 - z) / (z1 - z0) : (z - z0) / (z1 - z0);
          row.push([side * w * spow(Math.sin(a), e), y, z, u, (y - box.y0) / (box.y1 - box.y0) * 0.5 + (side > 0 ? 0.5 : 0)]); }
        return row; });
      // one grid for the whole side (so the shading has no steps), then cut into ranges that share it
      const g = grid(rows, null), nrm = g.attributes.normal, nc = sides + 1;
      for (let i = 0; i < zs.length; i++) for (const j of [0, sides]) { const k = i * nc + j, y = nrm.getY(k), z = nrm.getZ(k), l = Math.hypot(y, z) || 1; nrm.setXYZ(k, 0, y / l, z / l); }
      const ix = g.index.array;
      for (let r = 0; r < ranges.length - 1; r++) {
        const part = []; for (let t = 0; t < ix.length; t += 6) { const row = Math.floor(Math.min(ix[t], ix[t + 1], ix[t + 2]) / nc); if (zs[row] >= ranges[r] - 1e-4 && zs[row] < ranges[r + 1] - 1e-4) for (let q = 0; q < 6; q++) part.push(ix[t + q]); }
        const sub = new THREE.BufferGeometry(); for (const k of ['position', 'normal', 'uv']) sub.setAttribute(k, g.attributes[k]); sub.setIndex(part); out[r].push(sub);
      }
      // close the two ends
      for (const i of [0, zs.length - 1]) { const r = i ? ranges.length - 2 : 0, row = rows[i], cy = (row[0][1] + row[sides][1]) / 2, mid = row.map(p => [0, cy, p[2] + (i ? 0.02 : -0.02), p[3], p[4]]); out[r].push(grid([row, mid], [0, 0, i ? 1 : -1])); }
    }
    return { parts: out, box };
  }

  // a painter for one side of the fuselage canvas, speaking metres
  function painter(ctx, box, side, W, H) {
    const L = box.z1 - box.z0, X = z => side > 0 ? (box.z1 - z) / L * W : (z - box.z0) / L * W, Yc = y => (box.y1 - y) / (box.y1 - box.y0) * H / 2 + (side > 0 ? 0 : H / 2), sy = H / 2 / (box.y1 - box.y0), sx = W / L;
    const path = pts => { ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(X(p[0]), Yc(p[1])) : ctx.moveTo(X(p[0]), Yc(p[1]))); };
    const o = { X, Y: Yc, sx, sy,
      poly(pts, fill, stroke, w) { path(pts); ctx.closePath(); if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = Math.max(1, (w || 0.01) * sy); ctx.stroke(); } },
      // corners rounded off by r metres
      win(pts, fill, stroke, w, r) { const n = pts.length, R = r || 0.06; ctx.save(); ctx.scale(sx, sy); const x = z => X(z) / sx, y = v => Yc(v) / sy; ctx.beginPath(); for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n], c = pts[(i + 2) % n]; if (!i) ctx.moveTo((x(a[0]) + x(b[0])) / 2, (y(a[1]) + y(b[1])) / 2); ctx.arcTo(x(b[0]), y(b[1]), x(c[0]), y(c[1]), R); } ctx.closePath(); ctx.restore(); if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = Math.max(1, w * sy); ctx.stroke(); } },
      line(pts, col, w) { path(pts); ctx.strokeStyle = col; ctx.lineWidth = Math.max(1, w * sy); ctx.stroke(); },
      curve(a, c, b, col, w) { ctx.beginPath(); ctx.moveTo(X(a[0]), Yc(a[1])); ctx.quadraticCurveTo(X(c[0]), Yc(c[1]), X(b[0]), Yc(b[1])); ctx.strokeStyle = col; ctx.lineWidth = w * sy; ctx.stroke(); },
      rivets(a, b, gap) { const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / gap)); ctx.fillStyle = 'rgba(20,30,40,.3)'; for (let i = 0; i <= n; i++) ctx.fillRect(X(a[0] + (b[0] - a[0]) * i / n) - 1, Yc(a[1] + (b[1] - a[1]) * i / n) - 1, 2, 2); },
      seam(z) { o.line([[z, box.y0], [z, box.y1]], 'rgba(20,30,40,.22)', 0.006); o.rivets([z + (box.z1 - box.z0) / W * 6, box.y0], [z + (box.z1 - box.z0) / W * 6, box.y1], (box.y1 - box.y0) / 45); },
      text(s, z, y, h, col, font) { ctx.save(); ctx.translate(X(z), Yc(y)); ctx.scale(sx / sy, 1); ctx.fillStyle = col; ctx.font = (font || '700 ') + (h * sy * 1.35) + 'px B612,Verdana,sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(s, 0, 0); ctx.restore(); },
      dirt(z, y, rz, ry, col, n, rnd) { ctx.fillStyle = col; for (let i = 0; i < n; i++) { const a = rnd() * PI * 2, r = Math.sqrt(rnd()); ctx.beginPath(); ctx.ellipse(X(z + Math.cos(a) * r * rz), Yc(y + Math.sin(a) * r * ry), 1 + rnd() * 3, 1 + rnd() * 2, 0, 0, PI * 2); ctx.fill(); } } };
    return o;
  }

  // ---------------------------------------------------------------- the three aircraft as numbers
  const PRIMER = {
    st: [[-1.95, 0.13, -0.36, 0.33, 2.5, 2.8], [-1.82, 0.2, -0.45, 0.45, 2.6, 3], [-1.25, 0.26, -0.56, 0.54, 2.8, 3.4], [-0.86, 0.3, -0.61, 0.57, 3, 3.6], [-0.42, 0.8, -0.63, 0.59, 2.8, 3.8], [-0.15, 0.93, -0.63, 0.6, 3, 3.8], [0.6, 0.94, -0.6, 0.58, 3, 3.6], [1.2, 0.8, -0.52, 0.52, 2.6, 3.2], [1.95, 0.46, -0.36, 0.37, 2.4, 2.8], [3.1, 0.34, -0.23, 0.23, 2.3, 2.6], [4.5, 0.29, -0.08, 0.13, 2.2, 2.4], [5.7, 0.25, 0.07, 0.035, 2, 2]],
    cuts: [-0.86, 1.9],
    windows: [[[-0.79, 0.37], [-0.62, 0.72], [-0.42, 1.2], [-0.29, 1.2], [-0.29, 0.42], [-0.55, 0.38]], [[-0.2, 0.31], [-0.2, 0.79], [0.5, 0.82], [0.52, 0.31]], [[0.63, 0.31], [0.62, 0.8], [1.08, 0.74], [1.28, 0.34]], [[1.38, 0.43], [1.27, 1.2], [1.78, 0.9], [1.82, 0.44]]],
    // wing: [x, leading edge z, chord, thickness]
    wing: { plan: [[0, -0.6, 1.63, 0.12], [2.6, -0.6, 1.63, 0.12], [5.22, -0.46, 1.17, 0.11]], tip: 0.28, y: 0.89, dih: 0.03, camber: 0.022, flap: [0.66, 2.75, 0.72], ail: [2.8, 4.95, 0.74] },
    tail: { y: 0.2, plan: [[0, 4.55, 1.2, 0.09], [1.5, 4.88, 0.82, 0.08]], tip: 0.22, hinge: 0.6 },
    fin: { plan: [[0.22, 4.05, 1.75], [0.46, 4.62, 1.2], [1.3, 5.28, 0.78]], tip: 0.13, hinge: 0.6, t: 0.09 },
    prop: { z: -1.98, y: -0.08, blades: 2 }
  };
  const TUSSOCK = {
    st: [[-1.76, 0.18, -0.29, 0.27, 2.6, 2.8], [-1.55, 0.26, -0.4, 0.36, 3, 3.2], [-0.95, 0.3, -0.5, 0.39, 3.5, 4], [-0.68, 0.33, -0.54, 0.4, 3.5, 4], [-0.3, 0.93, -0.56, 0.4, 3.2, 4.5], [0, 1.02, -0.56, 0.4, 3.5, 4.5], [1.1, 1.0, -0.5, 0.37, 3.5, 4], [1.65, 0.87, -0.4, 0.31, 2.6, 3.6], [3, 0.57, -0.14, 0.19, 2.3, 3], [4.2, 0.33, 0.03, 0.1, 2.2, 2.4], [4.72, 0.3, 0.13, 0.03, 2, 2]],
    cuts: [-0.95, 1.65],
    windows: [[[-0.63, 0.34], [-0.34, 1.2], [-0.16, 1.2], [-0.18, 0.3]], [[-0.1, 0.16], [-0.1, 0.86], [0.5, 0.86], [0.5, 0.16]], [[0.58, 0.18], [0.58, 0.86], [1.06, 0.84], [1.12, 0.2]], [[1.2, 0.3], [1.2, 0.78], [1.54, 0.6], [1.54, 0.34]]],
    wing: { plan: [[0, -0.55, 1.6, 0.115], [4.75, -0.55, 1.6, 0.115]], tip: 0.62, y: 0.97, dih: 0.018, camber: 0.03, flap: [0.45, 2.55, 0.74], ail: [2.6, 4.7, 0.76] },
    tail: { y: 0.25, plan: [[0, 3.92, 1.05, 0.06], [1.0, 4.05, 0.92, 0.06]], tip: 0.45, hinge: 0.55 },
    fin: { plan: [[0.3, 3.75, 1.2], [0.68, 4.1, 0.84], [0.98, 4.3, 0.62]], tip: 0.2, hinge: 0.52, t: 0.06 },
    prop: { z: -1.82, y: -0.05, blades: 2 }
  };
  const ISOBAR = {
    st: [[-16.7, -0.32, -0.72, 0.22, 2, 2], [-16.52, 0.02, -1.02, 0.6, 2, 2], [-16.1, 0.4, -1.38, 1.05, 2, 2], [-15.4, 0.82, -1.68, 1.47, 2, 2], [-14.6, 1.48, -1.86, 1.72, 2, 2], [-13.4, 1.9, -1.99, 1.9, 2, 2], [-11.3, 2.05, -2.05, 1.975, 2, 2], [8.3, 2.05, -2.05, 1.975, 2, 2], [12, 2.03, -1.55, 1.75, 2, 2], [16, 1.88, -0.25, 1.15, 2, 2], [19.2, 1.66, 0.72, 0.55, 2, 2], [20.87, 1.42, 1.08, 0.16, 2, 2]],
    cuts: [], windows: [],
    wing: { plan: [[0, -4.15, 7.2, 0.14], [1.9, -3.15, 6.2, 0.13], [6.4, -0.9, 3.9, 0.11], [17.0, 4.4, 1.5, 0.1]], tip: 0.05, y: -1.25, dih: 0.0875, camber: 0.015, slat: 0.1, flaps: [[2.05, 6.38, 0.72], [6.45, 12.75, 0.73]], ail: [12.85, 16.1, 0.74], spoilers: [[2.3, 6.2], [6.6, 9.5], [9.6, 12.4]] },
    tail: { y: 0.95, plan: [[0, 15.0, 4.3, 0.09], [6.22, 19.35, 1.25, 0.09]], tip: 0.05, hinge: 0.68, dih: 0.105 },
    fin: { plan: [[1.6, 11.3, 6.5], [3.0, 13.2, 4.9], [8.56, 17.75, 2.15]], tip: 0.05, hinge: 0.68, t: 0.09 }
  };
  const SHAPE = { primer: PRIMER, tussock: TUSSOCK, isobar: ISOBAR };
  P.shape = SHAPE;

  const interp = (plan, x, k) => { let i = 0; while (i < plan.length - 2 && x > plan[i + 1][0]) i++; const a = plan[i], b = plan[i + 1]; return lerp(a[k], b[k], (x - a[0]) / (b[0] - a[0])); };

  // ---------------------------------------------------------------- the liveries
  const PAINT = {
    primer: {
      base: '#f3f4f2', rough: 0.5, metal: 0.02,
      side(p, ctx, rnd) {
        p.poly([[-2, -1], [-2, -0.2], [-0.6, -0.22], [1.2, -0.14], [3.6, 0.04], [5.8, 0.2], [5.8, -1]], '#18919a');
        p.curve([-2, -0.11], [1.4, -0.14], [5.8, 0.34], '#18919a', 0.035);
        for (const z of [-1.55, -0.9, 0.57, 1.33, 2.4, 3.3, 4.3]) p.seam(z);
        p.rivets([1.3, 0.1], [5.4, 0.2], 0.09); p.rivets([-0.85, -0.45], [1.9, -0.32], 0.07);
        p.win([[-0.24, -0.45], [-0.26, 0.86], [0.55, 0.9], [0.6, -0.42]], null, 'rgba(20,35,45,.55)', 0.012, 0.12);
        p.poly([[0.38, 0.2], [0.5, 0.2], [0.5, 0.16], [0.38, 0.16]], '#444a50');
        p.text('MC-PRM', 2.55, 0.08, 0.2, '#14284B'); p.text('PRIMER 180', -1.3, -0.04, 0.065, '#3a4654');
        // the cowling: split line, cooling inlets, a chipped front edge
        p.line([[-1.95, -0.1], [-0.9, -0.14]], 'rgba(20,30,40,.35)', 0.008);
        p.dirt(0.1, -0.5, 0.3, 0.06, 'rgba(90,80,60,.35)', 60, rnd);
        ctx.globalAlpha = 0.14; p.poly([[-1.3, -0.52], [2.6, -0.34], [2.6, -0.4], [-1.3, -0.64]], '#3b2c18'); ctx.globalAlpha = 1;
      },
      wing(c) {
        c.fill('#f3f4f2'); for (const s of [-1, 1]) c.span(s * 4.92, s * 6, '#E2583E', 0, 1);
        for (let x = -5; x <= 5; x += 0.46) c.rib(x, 'rgba(30,40,55,.2)', true);
        for (const f of [0.22, 0.5, 0.71]) c.stringer(f, 'rgba(30,40,55,.18)', true);
        c.span(-1.16, -1.04, 'rgba(60,64,70,.8)', 0.3, 0.36);      // the filler cap
        c.text('MC-PRM', -2.9, 0.5, 0.55, '#14284B', 'under');
        c.tail('#f3f4f2'); c.fin('#f3f4f2', '#E2583E', 0.73);
      }
    },
    tussock: {
      base: '#2F5D45', rough: 0.8, metal: 0.02,
      side(p, ctx, rnd) {
        p.poly([[-0.9, -0.02], [-0.05, -0.3], [3.2, 0.06], [4.9, 0.2], [4.9, 0.3], [3.2, 0.24], [0, -0.04]], '#EFE6CF');
        p.line([[-1.76, 0.02], [-0.7, 0.04], [0.1, -0.16], [4.8, 0.19]], '#EFE6CF', 0.03);
        for (const y of [0.33, 0.07, -0.18, -0.4]) { p.line([[-0.65, y], [1.7, y], [4.7, 0.19 + y * 0.12]], 'rgba(255,255,240,.14)', 0.014); p.line([[-0.65, y - 0.016], [1.7, y - 0.016], [4.7, 0.175 + y * 0.12]], 'rgba(0,0,0,.2)', 0.01); }
        for (const z of [1.65, 2.35, 3.05, 3.7]) p.line([[z, -0.6], [z + 0.3, 0.8]], 'rgba(0,0,0,.12)', 0.012);
        p.seam(-1.55); p.seam(-0.72);
        p.text('MC-TSK', 2.25, 0.34, 0.14, '#EFE6CF'); p.text('TUSSOCK', -1.2, -0.08, 0.06, '#EFE6CF');
        p.win([[-0.14, -0.46], [-0.14, 0.14], [0.52, 0.14], [0.52, -0.44]], null, 'rgba(0,0,0,.45)', 0.012, 0.06);
        p.dirt(-0.2, -0.46, 1.1, 0.12, 'rgba(110,88,58,.55)', 420, rnd); p.dirt(3.9, 0.05, 0.9, 0.14, 'rgba(110,88,58,.45)', 220, rnd); p.dirt(-1.55, -0.1, 0.1, 0.18, 'rgba(160,160,150,.25)', 18, rnd);
      },
      wing(c) {
        c.fill('#EFE6CF', '#2F5D45'); for (const s of [-1, 1]) c.span(s * 4.6, s * 6, '#2F5D45', 0, 1);
        for (let x = -5.1; x <= 5.1; x += 0.3) c.rib(x, 'rgba(70,60,30,.28)');
        for (const f of [0.06, 0.3]) c.stringer(f, 'rgba(70,60,30,.22)');
        c.text('MC-TSK', -2.7, 0.5, 0.55, '#EFE6CF', 'under');
        c.tail('#2F5D45', '#EFE6CF'); c.fin('#2F5D45', null, 0);
      }
    },
    isobar: {
      base: '#EEF1F2', rough: 0.26, metal: 0.18,
      side(p, ctx, rnd) {
        p.poly([[-17, -1.05], [21, -1.05], [21, -2.2], [-17, -2.2]], '#c3c9ce');
        // the indigo tail, and its four isobars sweeping on to the body
        ctx.fillStyle = '#2B2F77'; ctx.beginPath(); ctx.moveTo(p.X(10.2), p.Y(2.2)); ctx.quadraticCurveTo(p.X(12.6), p.Y(-0.4), p.X(16.5), p.Y(-1.3)); ctx.lineTo(p.X(21), p.Y(-1.3)); ctx.lineTo(p.X(21), p.Y(2.2)); ctx.fill();
        for (let i = 0; i < 4; i++) p.curve([5.2 + i * 1.5, 2.2], [9.5 + i * 1.5, -0.7 + i * 0.12], [18 + i, -0.75 + i * 0.34], i < 2 ? '#2B2F77' : '#fff', 0.11 - i * 0.012);
        for (let z = -10.4; z < 11.6; z += 0.533) { if (Math.abs(z + 0.9) < 0.4 || Math.abs(z - 0.5) < 0.3) continue; p.win([[z, 0.3], [z, 0.63], [z + 0.23, 0.63], [z + 0.23, 0.3]], '#1c2733', '#8d98a2', 0.025, 0.1); }
        const door = (z, w, y0, y1) => p.win([[z, y0], [z, y1], [z + w, y1], [z + w, y0]], null, 'rgba(60,70,85,.6)', 0.035, 0.22);
        door(-12, 0.85, -0.55, 1.35); door(12, 0.85, -0.45, 1.35); door(-1.15, 0.55, -0.05, 1.05); door(0.25, 0.55, -0.05, 1.05); door(-9.4, 1.8, -1.85, -0.6); door(6.2, 1.8, -1.85, -0.6);
        for (const z of [-12.6, -7, -3.2, 3.4, 8.8, 13.5, 17.5]) p.seam(z);
        p.line([[-13, -0.62], [14, -0.62]], 'rgba(40,50,60,.2)', 0.012); p.rivets([-12.8, 1.55], [9.5, 1.55], 0.16);
        p.text('Saltway', -7.6, 1.32, 0.62, '#2B2F77', 'italic 700 '); p.text('MC-ISO', 8.6, -0.42, 0.4, '#2B2F77');
        p.dirt(2.8, -1.7, 2.4, 0.3, 'rgba(70,70,70,.2)', 500, rnd); p.dirt(20.4, 1.25, 0.5, 0.18, 'rgba(40,36,30,.6)', 120, rnd);
      },
      wing(c) {
        c.fill('#cdd3d8'); c.stringer(0.02, '#e9edf0', false, 0.05);
        for (const x of [-14, -11, -8, -5, 5, 8, 11, 14]) c.rib(x, 'rgba(50,60,70,.25)', true);
        for (const f of [0.16, 0.55, 0.7]) c.stringer(f, 'rgba(50,60,70,.25)', true);
        for (const s of [-1, 1]) c.span(s * 2.2, s * 6.2, 'rgba(120,128,136,.35)', 0.15, 0.62);
        c.text('MC-ISO', -10.5, 0.45, 1.2, '#2B2F77', 'under');
        c.tail('#d9dee2'); c.fin('#2B2F77', null, 0, true);
      }
    }
  };

  // the wings' and tails' sheet: wing tops, wing bottoms, tailplane, fin, each in a strip
  const ATLAS = { top: [0, 0.34], under: [0.34, 0.62], tail: [0.62, 0.8], fin: [0.8, 1] };
  function atlas(id, half, W, H) {
    const c = canvas(W, H), x = c.getContext('2d'), px = v => (v + half) / (2 * half) * W, strip = k => [ATLAS[k][0] * H, (ATLAS[k][1] - ATLAS[k][0]) * H];
    const both = f => { for (const k of ['top', 'under']) f(k, ...strip(k)); };
    PAINT[id].wing({
      fill(top, under) { both((k, y, h) => { x.fillStyle = k === 'under' && under ? under : top; x.fillRect(0, y, W, h); }); },
      span(a, b, col, f0, f1) { both((k, y, h) => { x.fillStyle = col; x.fillRect(Math.min(px(a), px(b)), y + f0 * h, Math.abs(px(b) - px(a)), (f1 - f0) * h); }); },
      rib(v, col, rivet) { both((k, y, h) => { x.fillStyle = col; x.fillRect(px(v), y, 2, h); if (rivet) for (let q = 4; q < h; q += 9) x.fillRect(px(v) + 5, y + q, 2, 2); else { x.fillStyle = 'rgba(255,255,255,.35)'; x.fillRect(px(v) + 2, y, 3, h); } }); },
      stringer(f, col, rivet, w) { both((k, y, h) => { x.fillStyle = col; x.fillRect(0, y + f * h, W, w ? w * h : 2); if (rivet) for (let q = 4; q < W; q += 10) x.fillRect(q, y + f * h + 5, 2, 2); }); },
      text(s, v, f, hm, col, k) { const [y, h] = strip(k); x.save(); x.translate(px(v), y + f * h); x.scale(1, -1); x.fillStyle = col; x.font = '700 ' + (hm / 1.6 * h) + 'px B612,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.scale(W / (2 * half) * hm / (hm / 1.6 * h) * 0.66, 1); x.fillText(s, 0, 0); x.restore(); },
      tail(col, tip) { const [y, h] = strip('tail'); x.fillStyle = col; x.fillRect(0, y, W, h); x.fillStyle = 'rgba(30,40,55,.2)'; for (let q = 0; q < W; q += W / 26) x.fillRect(q, y, 2, h); for (const f of [0.3, 0.62]) x.fillRect(0, y + f * h, W, 2); if (tip) { x.fillStyle = tip; x.fillRect(0, y + h * 0.3, W, h * 0.12); } },
      fin(col, top, from, iso) { const [y, h] = strip('fin'); x.fillStyle = col; x.fillRect(0, y, W, h);      // u is along the chord, v up the fin
        if (top) { x.fillStyle = top; x.fillRect(0, y, W, h * (1 - from)); }
        if (iso) { x.strokeStyle = '#fff'; for (let i = 0; i < 4; i++) { x.lineWidth = h * (0.05 - i * 0.007); x.beginPath(); x.moveTo(-20, y + h * (0.98 - i * 0.14)); x.quadraticCurveTo(W * 0.6, y + h * (0.86 - i * 0.17), W * (0.86 - i * 0.02), y - h * 0.05 + i * h * 0.02); x.stroke(); } }
        x.fillStyle = 'rgba(20,30,45,.25)'; for (let q = 0.14; q < 1; q += 0.17) x.fillRect(0, y + q * h, W, 2); x.fillRect(W * 0.3, y, 2, h); }
    });
    return c;
  }

  // ---------------------------------------------------------------- one landing light for the whole game: it lives in the world's scene, so shaders never change
  let spot = null;
  function landingLight() {
    if (!spot) { spot = new THREE.SpotLight(0xfff1d8, 0, 420, 0.3, 0.6, 1); spot.name = 'landingLight'; }
    if (spot.parent !== CW.World.scene) CW.World.scene.add(spot, spot.target);
    return spot;
  }

  // ---------------------------------------------------------------- building
  P.build = function (id) {
    const S = CW.SPEC[id], A = SHAPE[id], L = PAINT[id], jet = S.jet, low = CW.S.quality === 0, rnd = CW.rand(id.length * 97), own = [];
    const keep = x => { own.push(x); return x; };
    const root = new THREE.Group(), inside = [];      // inside: what the cockpit view hides
    const mesh = (g, m, to, hidden) => { const o = new THREE.Mesh(keep(g), m); o.castShadow = o.receiveShadow = true; (to || root).add(o); if (hidden) inside.push(o); return o; };
    const tw = (low ? 1024 : 2048) * (jet ? 2 : 1), th = low ? 512 : 1024, ah = jet && !low ? 2048 : th;

    // ---- the painted skin
    const h = hull(A.st, A.cuts, low ? 20 : jet ? 36 : 30), skinC = canvas(tw, th), sx = skinC.getContext('2d'), glassC = canvas(tw / 2, th / 2), gx = glassC.getContext('2d');
    sx.fillStyle = L.base; sx.fillRect(0, 0, tw, th);
    for (const side of [1, -1]) {
      sx.save(); sx.beginPath(); sx.rect(0, side > 0 ? 0 : th / 2, tw, th / 2); sx.clip();
      const p = painter(sx, h.box, side, tw, th); L.side(p, sx, rnd);
      if (!jet) { const q = painter(gx, h.box, side, tw / 2, th / 2);
        for (const w of A.windows) { p.win(w, null, id === 'tussock' ? '#1d2a22' : '#2b3238', 0.055); sx.globalCompositeOperation = 'destination-out'; p.win(w, '#000'); sx.globalCompositeOperation = 'source-over'; q.win(w, 'rgba(150,196,188,.2)'); } }
      sx.restore();
    }
    const skinMat = keep(new THREE.MeshStandardMaterial({ map: keep(CW.tex(skinC)), roughness: L.rough, metalness: L.metal, alphaTest: jet ? 0 : 0.5, side: THREE.DoubleSide }));
    // the inside of the skin is dark trim
    skinMat.onBeforeCompile = function (s) { base.call(this, s); s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n if (!gl_FrontFacing) diffuseColor.rgb = vec3(0.045, 0.048, 0.05);'); };
    skinMat.customProgramCacheKey = () => 'cw-skin';
    skinMat.shadowSide = THREE.BackSide;
    const glassMat = jet ? null : keep(new THREE.MeshStandardMaterial({ map: keep(CW.tex(glassC)), transparent: true, depthWrite: false, roughness: 0.03, metalness: 0.5 }));
    // ranges: nose (stays in the cockpit view), cabin and tail
    h.parts.forEach((list, i) => { const hide = jet || i === 1; for (const g of list) mesh(g, skinMat, root, hide); });
    if (!jet) for (const g of h.parts[1]) { const o = mesh(g, glassMat, root, true); o.castShadow = false; o.renderOrder = 2; }

    // ---- wings and tails
    const half = S.span / 2, wingC = atlas(id, half, low ? 1024 : 2048, ah), wingTex = keep(CW.tex(wingC)), bend = { value: 0 };
    const wingMat = keep(new THREE.MeshStandardMaterial({ map: wingTex, roughness: L.rough, metalness: L.metal }));
    // the airliner's wing bends up in flight: each vertex carries how much
    wingMat.onBeforeCompile = function (s) { base.call(this, s); s.uniforms.uBend = bend; s.vertexShader = 'attribute float bw;\nuniform float uBend;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n transformed.y += uBend * bw;'); };
    wingMat.customProgramCacheKey = () => 'cw-wing';
    const bendable = (g, on) => { const p = g.attributes.position, w = new Float32Array(p.count); if (on) for (let i = 0; i < p.count; i++) w[i] = Math.pow(Math.max(0, Math.abs(p.getX(i)) - 2) / (half - 2), 2); g.setAttribute('bw', new THREE.BufferAttribute(w, 1)); return g; };
    const join = list => { const g = MK.join(list); g.deleteAttribute('color'); g.deleteAttribute('surf'); return g; };
    const uvSpan = strips => (s, f, up) => { const k = ATLAS[strips || (up ? 'top' : 'under')]; return [(s.p[0] + half) / (2 * half), 1 - lerp(k[0], k[1], f)]; };
    const W = A.wing, wy = x => W.y + Math.abs(x) * W.dih;
    const wst = (x, c) => { const ax = Math.abs(x), chord = interp(W.plan, ax, 2) * (c || 1), le = interp(W.plan, ax, 1) + interp(W.plan, ax, 2) * (1 - (c || 1)) * 0.45; return { p: [x, wy(x), le], c: chord, t: interp(W.plan, ax, 3) * (c ? 0.4 + 0.6 * c : 1), m: W.camber }; };
    const span = (s, a, b) => { const xs = [a]; for (const r of W.plan) if (r[0] > a + 0.05 && r[0] < b - 0.05) xs.push(r[0]); xs.push(b); const out = []; for (let i = 0; i < xs.length - 1; i++) { const n = Math.ceil((xs[i + 1] - xs[i]) / (jet ? 2 : 0.8)); for (let j = 0; j < n; j++) out.push(wst(s * lerp(xs[i], xs[i + 1], j / n))); } out.push(wst(s * b)); return out; };
    const end = W.plan[W.plan.length - 1][0];
    const tipSt = s => { const out = []; for (let i = 0; i <= 6; i++) { const a = i / 6 * PI / 2, st = wst(s * end, Math.max(0.12, Math.cos(a * 0.98))); st.p[0] = s * (end + Math.sin(a) * W.tip); st.p[1] = wy(end + Math.sin(a) * W.tip); out.push(st); } return out; };
    const moving = [];      // { mesh, axis, kind, side }
    const hinged = (g, a, b, kind, side, mat) => { g.translate(-a[0], -a[1], -a[2]); const o = mesh(g, mat || wingMat); o.receiveShadow = false; o.position.set(...a); const m = { o, axis: V(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(), kind, side, at: V(...a) }; if (m.axis.x < -0.5) m.axis.negate(); moving.push(m); return m; };
    const hp = (st, f) => [st.p[0], st.p[1] + (st.m || 0) * 4 * f * (1 - f) * st.c, st.p[2] + f * st.c];
    const fixed = [], N = low ? 9 : 15;
    for (const s of [-1, 1]) {
      const f0 = W.slat || 0, cut = [];      // [from, to, trailing hinge or 1]
      const flaps = W.flaps || [W.flap], ail = W.ail;
      cut.push([0, flaps[0][0] - 0.02, 1, 0]); for (const f of flaps) cut.push([f[0] - 0.02, f[1] + 0.02, f[2], f0]); cut.push([flaps[flaps.length - 1][1] + 0.02, ail[0] - 0.02, ail[2], f0]); cut.push([ail[0] - 0.02, ail[1] + 0.02, ail[2], f0]); cut.push([ail[1] + 0.02, end, 1, f0]);
      for (const c of cut) if (c[1] - c[0] > 0.03) fixed.push(surf(span(s, c[0], c[1]), jet ? c[3] : 0, c[2] < 1 ? c[2] - 0.008 : 1, uvSpan(), N));
      fixed.push(surf(tipSt(s), 0, 1, uvSpan(), N));
      const flapKind = jet ? 'fowler' : 'flap';
      flaps.forEach(f => { const st = span(s, f[0], f[1]); hinged(bendable(surf(st, f[2] + 0.006, 1, uvSpan(), 8), jet), hp(st[0], f[2]), hp(st[st.length - 1], f[2]), flapKind, s); });
      { const st = span(s, ail[0], ail[1]); hinged(bendable(surf(st, ail[2] + 0.006, 1, uvSpan(), 8), jet), hp(st[0], ail[2]), hp(st[st.length - 1], ail[2]), 'ail', s); }
      if (jet) {
        const st = span(s, 2.3, 16.6); hinged(bendable(surf(st, 0, f0 - 0.012, uvSpan(), 8), true), hp(st[0], f0), hp(st[st.length - 1], f0), 'slat', s);
        for (const sp of W.spoilers) { const st2 = span(s, sp[0], sp[1]), rows = [0.6, 0.64, 0.68, 0.715].map(f => st2.map(q => { const uv = uvSpan()(q, f, true); return [q.p[0], q.p[1] + ((q.m || 0) * 4 * f * (1 - f) + yt(f, q.t)) * q.c + 0.015, q.p[2] + f * q.c, uv[0], uv[1]]; }));
          const g = bendable(grid(rows, [0, 1, 0]), true), a = rows[0][0], b = rows[0][rows[0].length - 1]; hinged(g, [a[0], a[1], a[2]], [b[0], b[1], b[2]], 'spoiler', s); }
      }
    }
    // tailplane and elevators
    const T = A.tail, tst = (x, c) => { const ax = Math.abs(x), chord = interp(T.plan, ax, 2), le = interp(T.plan, ax, 1); c = c || 1; return { p: [x, T.y + ax * (T.dih || 0), le + chord * (1 - c) * 0.45], c: chord * c, t: interp(T.plan, ax, 3) * (0.4 + 0.6 * c) }; };
    const tEnd = T.plan[T.plan.length - 1][0], tuv = uvSpan('tail');
    for (const s of [-1, 1]) {
      const root0 = 0.04, st = [tst(s * root0), tst(s * tEnd * 0.5), tst(s * tEnd)], tip = [];
      for (let i = 0; i <= 5; i++) { const a = i / 5 * PI / 2, q = tst(s * tEnd, Math.max(0.15, Math.cos(a * 0.98))); q.p[0] = s * (tEnd + Math.sin(a) * T.tip); tip.push(q); }
      fixed.push(surf(st, 0, T.hinge - 0.01, tuv, N)); fixed.push(surf(tip, 0, T.hinge - 0.01, tuv, N));
      const e = [tst(s * 0.12), tst(s * tEnd * 0.5), tst(s * tEnd)]; const g = MK.join([surf(e, T.hinge + 0.01, 1, tuv, 8), surf(tip, T.hinge + 0.01, 1, tuv, 8)]);
      hinged(bendable(g, false), hp(e[0], T.hinge), hp(e[2], T.hinge), 'elev', s);
    }
    // fin and rudder
    { const F = A.fin, y0 = F.plan[0][0], yEnd = F.plan[F.plan.length - 1][0], fz = (y, k) => interp(F.plan, y, k);
      const fuv = (s, f) => [f, 1 - lerp(ATLAS.fin[1], ATLAS.fin[0], clamp((s.p[1] - y0) / (yEnd + F.tip - y0), 0, 1))];
      const at = (y, c) => { c = c || 1; const ch = fz(y, 2); return { p: [0, y, fz(y, 1) + ch * (1 - c) * 0.5], c: ch * c, t: F.t * (0.4 + 0.6 * c), n: [1, 0, 0] }; };
      const st = [], tip = []; for (let i = 0; i < F.plan.length - 1; i++) for (let j = 0; j < 5; j++) st.push(at(lerp(F.plan[i][0], F.plan[i + 1][0], j / 5))); st.push(at(yEnd));
      for (let i = 0; i <= 5; i++) { const a = i / 5 * PI / 2, q = at(yEnd, Math.max(0.2, Math.cos(a * 0.98))); q.p[1] = yEnd + Math.sin(a) * F.tip; tip.push(q); }
      fixed.push(surf(st, 0, F.hinge - 0.01, fuv, N)); fixed.push(surf(tip, 0, F.hinge - 0.01, fuv, N));
      const r = jet ? st : st.filter(q => q.p[1] >= fz(F.plan[1][0], 0) - 0.3); const g = MK.join([surf(r, F.hinge + 0.01, 1, fuv, 8), surf(tip, F.hinge + 0.01, 1, fuv, 8)]);
      hinged(bendable(g, false), hp(r[0], F.hinge), hp(r[r.length - 1], F.hinge), 'rud', 1);
    }
    mesh(bendable(join(fixed), jet), wingMat).receiveShadow = false;

    // ---- everything painted in plain colours
    const mat = keep(solid()), bits = [], cabin = [], wingBits = [];
    const WHITE = '#e9ebe9', METAL = '#aeb4ba', DARK = '#23262a', RUBBER = '#141516';
    function wheel(r, w, hub) {
      const rim = r * 0.52, prof = [[rim, -w / 2], [r * 0.82, -w / 2], [r * 0.95, -w * 0.42], [r, -w * 0.2], [r, w * 0.2], [r * 0.95, w * 0.42], [r * 0.82, w / 2], [rim, w / 2]];
      const list = [lathe(prof, low ? 16 : 24, 0, 0, 0, RUBBER, 0.92), lathe([[0, -w * 0.36], [rim * 0.55, -w * 0.4], [rim, -w * 0.3], [rim, w * 0.3], [rim * 0.55, w * 0.4], [0, w * 0.36]], 18, 0, 0, 0, hub || METAL, 0.4, 0.7)];
      for (const g of list) g.rotateY(PI / 2);
      for (let i = 0; i < 5; i++) { const a = i / 5 * PI * 2; for (const s of [-1, 1]) list.push(ball(0.012, r * 0.04, r * 0.04, s * w * 0.41, Math.cos(a) * rim * 0.45, Math.sin(a) * rim * 0.45, DARK, { seg: 6 })); }
      return MK.join(list);
    }
    const legs = [];      // { g: group, wheels: [], r, steer, retract }
    function leg(i, axle, struts, wheels, o) {
      const g = new THREE.Group(), piv = o.pivot || [0, 0, 0]; root.add(g); const inner = new THREE.Group(); g.add(inner); g.position.set(...piv);
      inner.position.set(-piv[0], -piv[1], -piv[2]);
      if (low) { for (const w of wheels) { const t = wheel(S.gear[i].r, w[1], o.hub); t.translate(axle[0] + w[0], axle[1], axle[2]); struts.push(t); } wheels = []; }
      if (struts.length) mesh(MK.join(struts), mat, inner);
      const hub = new THREE.Group(); hub.position.set(...axle); inner.add(hub);
      const ws = wheels.map(w => { const m = mesh(wheel(S.gear[i].r, w[1], o.hub), mat, hub); m.position.x = w[0]; return m; });
      legs.push({ i, g, inner, hub, ws, r: S.gear[i].r, piv, steer: o.steer || 0, retract: o.retract });
    }
    const G = S.gear, axle = i => [G[i].x, G[i].y + G[i].r, G[i].z];

    // the pilot and the seats, for the two small ones
    function crew(x, y, z) {
      cabin.push(box(0.4, 0.62, 0.12, x, y - 0.42, z + 0.27, '#3b4149', { rx: -0.12, r: 0.9 }), box(0.42, 0.1, 0.42, x, y - 0.7, z + 0.08, '#3b4149', { r: 0.9 }),
        ball(0.17, 0.27, 0.12, x, y - 0.38, z + 0.14, '#31506b', { r: 0.85 }), ball(0.1, 0.118, 0.11, x, y - 0.02, z + 0.11, '#b98466', { r: 0.6 }), ball(0.106, 0.07, 0.115, x, y + 0.06, z + 0.12, '#3a2a1c', { r: 0.8 }),
        ball(0.035, 0.06, 0.055, x - 0.115, y - 0.02, z + 0.11, DARK, { r: 0.4 }), ball(0.035, 0.06, 0.055, x + 0.115, y - 0.02, z + 0.11, DARK, { r: 0.4 }), rod([x - 0.11, y + 0.04, z + 0.11], [x, y + 0.135, z + 0.11], 0.012, DARK), rod([x + 0.11, y + 0.04, z + 0.11], [x, y + 0.135, z + 0.11], 0.012, DARK),
        rod([x - 0.17, y - 0.23, z + 0.14], [x - 0.2, y - 0.45, z - 0.1], 0.045, '#31506b'), rod([x + 0.17, y - 0.23, z + 0.14], [x + 0.2, y - 0.45, z - 0.1], 0.045, '#31506b'), rod([x - 0.2, y - 0.45, z - 0.1], [x - 0.08, y - 0.4, z - 0.34], 0.035, '#b98466'), rod([x + 0.2, y - 0.45, z - 0.1], [x + 0.08, y - 0.4, z - 0.34], 0.035, '#b98466'));
    }
    function cabinStuff(z0, w, sill) {      // the panel's back, floor, back wall: what is seen through the glass
      cabin.push(box(w * 0.94, 0.3, 0.22, 0, sill - 0.14, z0 + 0.08, '#1b1d20', { r: 0.9 }), box(w * 0.7, 0.04, 1.5, 0, -0.4, z0 + 0.8, '#2b2e32', { r: 0.9 }), box(w * 0.92, 0.55, 0.08, 0, -0.1, z0 + 2.05, '#4a4f56', { r: 0.9 }));
    }

    if (id === 'primer') {
      crew(-0.27, 0.46, -0.12); cabin.push(box(0.4, 0.55, 0.12, 0.27, -0.0, 0.22, '#3b4149', { r: 0.9 }), box(0.9, 0.5, 0.14, 0, -0.05, 0.95, '#3b4149', { r: 0.9 }));
      cabinStuff(-0.8, 0.96, 0.27);
      for (const s of [-1, 1]) {
        bits.push(rod([s * 0.55, -0.5, 0.05], [s * 2.62, wy(2.62) - 0.06, 0.02], 0.085, WHITE, { sx: 0.34, r: 0.35, m: 0.1 }));
        // window posts and the windscreen's edge
        cabin.push(rod([s * 0.53, 0.86, -0.26], [s * 0.55, 0.28, -0.24], 0.022, '#d9dcda'), rod([s * 0.53, 0.84, 0.57], [s * 0.55, 0.28, 0.57], 0.022, '#d9dcda'));
        // cowl inlets, exhaust, cabin step
        bits.push(ball(0.105, 0.052, 0.012, s * 0.18, -0.02, -1.968, '#050607', { r: 1 }), paint(new THREE.TorusGeometry(0.1, 0.022, 8, 24).scale(1.12, 0.58, 1).translate(s * 0.18, -0.02, -1.975), '#e9ebe9', 0.3, 0.05));
      }
      bits.push(rod([0.24, -0.5, -1.45], [0.26, -0.72, -1.3], 0.03, '#5a524a', { r: 0.6, m: 0.8 }));
      // the main gear: a spring steel leg to a wheel in a fairing
      for (const i of [1, 2]) { const s = G[i].x < 0 ? -1 : 1, a = axle(i);
        leg(i, a, [rod([s * 0.44, -0.55, 0.33], [a[0] - s * 0.11, a[1] + 0.02, a[2]], 0.055, WHITE, { r2: 0.035, sz: 1.5, sx: 0.55, r: 0.3 }),
          pod([[a[2] - 0.34, a[1] + 0.06, 0.02, 0.02], [a[2] - 0.2, a[1] + 0.09, 0.1, 0.12], [a[2], a[1] + 0.115, 0.12, 0.145], [a[2] + 0.22, a[1] + 0.11, 0.095, 0.115], [a[2] + 0.5, a[1] + 0.08, 0.012, 0.02]], a[0], '#0F6E78', 0.3, 0.1)], [[0, 0.15]], {}); }
      { const a = axle(0); leg(0, a, [rod([0, -0.45, -1.36], [0, a[1] + 0.3, a[2]], 0.042, '#c7ccd1', { r: 0.2, m: 0.9 }), rod([0, a[1] + 0.34, a[2]], [-0.095, a[1], a[2]], 0.025, METAL, { m: 0.7, r: 0.4 }), rod([0, a[1] + 0.34, a[2]], [0.095, a[1], a[2]], 0.025, METAL, { m: 0.7, r: 0.4 }),
        pod([[a[2] - 0.3, a[1] + 0.1, 0.02, 0.02], [a[2] - 0.17, a[1] + 0.12, 0.1, 0.1], [a[2], a[1] + 0.13, 0.12, 0.12], [a[2] + 0.18, a[1] + 0.12, 0.09, 0.09], [a[2] + 0.38, a[1] + 0.1, 0.012, 0.012]], 0, '#0F6E78', 0.3, 0.1)], [[0, 0.13]], { steer: -1, pivot: [0, a[1], a[2]] }); }
      bits.push(rod([0, 0.93, 0.95], [0, 1.25, 1.12], 0.008, DARK), rod([0, 1.42, 5.55], [0, 1.6, 5.75], 0.006, DARK), rod([-0.9, wy(0.9) + 0.02, -0.5], [-0.9, wy(0.9) - 0.04, -0.75], 0.008, DARK));
    } else if (id === 'tussock') {
      crew(0, 0.6, -0.17); cabin.push(box(0.36, 0.5, 0.1, 0, 0.1, 0.75, '#4a4a3c', { r: 0.9 }), box(0.6, 0.3, 0.4, 0, -0.15, 1.3, '#6d6248', { r: 1 }));
      cabinStuff(-0.66, 0.68, 0.3);
      const TUBE = '#2F5D45';
      for (const s of [-1, 1]) {
        const a = [s * 2.55, wy(2.55) - 0.09, -0.12], b = [s * 2.55, wy(2.55) - 0.08, 0.62];
        bits.push(rod([s * 0.37, -0.48, -0.24], a, 0.05, TUBE, { sx: 0.45, r: 0.4 }), rod([s * 0.37, -0.46, 0.08], b, 0.045, TUBE, { sx: 0.45, r: 0.4 }),
          rod([s * 1.55, 0.29, -0.17], [s * 1.55, wy(1.55) - 0.08, -0.15], 0.018, TUBE), rod([s * 1.55, 0.3, 0.44], [s * 1.55, wy(1.55) - 0.08, 0.5], 0.018, TUBE));
        cabin.push(rod([s * 0.34, 0.32, -0.66], [s * 0.34, 0.98, -0.28], 0.018, TUBE), rod([s * 0.38, 0.98, -0.14], [s * 0.39, 0.1, -0.12], 0.018, TUBE), rod([s * 0.37, 0.96, 0.54], [s * 0.38, 0.1, 0.54], 0.016, TUBE));
        // tail bracing wires, the exhaust
        bits.push(rod([s * 1.15, 0.27, 4.4], [0, 0.95, 4.55], 0.006, METAL, { seg: 4, m: 0.8 }), rod([s * 1.15, 0.23, 4.4], [0, 0.06, 4.45], 0.006, METAL, { seg: 4, m: 0.8 }),
          ball(0.09, 0.075, 0.035, s * 0.14, -0.02, -1.775, DARK, { r: 0.8 }));
      }
      bits.push(rod([0.3, -0.42, -1.3], [0.42, -0.66, -1.05], 0.032, '#6b5c4c', { r: 0.55, m: 0.8 }));
      for (const i of [1, 2]) { const s = G[i].x < 0 ? -1 : 1, a = axle(i), in_ = [a[0] - s * 0.19, a[1], a[2]];
        leg(i, a, [rod([s * 0.36, -0.47, -0.78], in_, 0.035, TUBE, { r: 0.4 }), rod([s * 0.36, -0.49, -0.12], in_, 0.035, TUBE, { r: 0.4 }), rod([s * 0.05, -0.62, -0.45], in_, 0.028, TUBE),
          rod([s * 0.4, -0.55, -0.45], [s * 0.54, -0.84, -0.47], 0.055, DARK, { r: 0.9 }), rod(in_, a, 0.045, METAL, { m: 0.8, r: 0.4 })], [[0, 0.3]], { hub: '#c9c2aa' }); }
      { const a = axle(0); leg(0, a, [rod([0, 0.05, 4.2], [0, a[1] + 0.2, a[2] - 0.1], 0.03, '#3a3d40', { sx: 2.2, sz: 0.5, m: 0.8, r: 0.4 }), rod([0, a[1] + 0.2, a[2] - 0.1], [0, a[1] + 0.17, a[2]], 0.028, DARK), rod([-0.055, a[1] + 0.17, a[2]], [0.055, a[1] + 0.17, a[2]], 0.018, DARK), rod([-0.055, a[1] + 0.17, a[2]], [-0.055, a[1], a[2]], 0.014, '#8d9296', { m: 0.8 }), rod([0.055, a[1] + 0.17, a[2]], [0.055, a[1], a[2]], 0.014, '#8d9296', { m: 0.8 })], [[0, 0.075]], { steer: 1, pivot: [0, a[1], a[2]] }); }
      bits.push(rod([0, 1.1, 0.9], [0, 1.45, 1.1], 0.007, DARK), rod([-2.0, wy(2) - 0.02, -0.52], [-2.0, wy(2) - 0.06, -0.8], 0.007, DARK));
    } else {
      // engines: nacelle, lip, fan, core and pylon
      const fanGeo = () => { const list = []; for (let i = 0; i < 22; i++) { const a = i / 22 * PI * 2, g = new THREE.BoxGeometry(0.14, 0.6, 0.018); g.rotateY(0.65); g.translate(0, 0.54, 0); g.rotateZ(a); list.push(paint(g, '#8d959e', 0.35, 0.85)); }
        list.push(lathe([[0, -0.52], [0.12, -0.42], [0.22, -0.24], [0.28, 0]], 20, 0, 0, 0, '#cfd4d9', 0.3, 0.7)); const sw = []; for (let i = 0; i <= 20; i++) { const t = i / 20, a = t * 4.2, r = 0.03 + t * 0.2; sw.push(V(Math.cos(a) * r, Math.sin(a) * r, -0.5 + t * 0.34 - 0.012)); } list.push(paint(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(sw), 20, 0.018, 4), '#ffffff', 0.5)); return MK.join(list); };
      for (const e of S.engineAt) {
        const x = e.x, y = e.y, z = -4.6, seg = low ? 24 : 40;
        bits.push(lathe([[1.06, -2.02], [1.15, -1.75], [1.2, -1.0], [1.2, -0.1], [1.12, 0.7], [0.98, 1.35], [0.9, 1.5], [0.86, 1.45]], seg, x, y, z, '#e4e8ea', 0.28, 0.2),
          lathe([[0.9, -2.14], [0.95, -2.22], [1.01, -2.2], [1.06, -2.02]], seg, x, y, z, '#F3D54A', 0.3, 0.3),
          lathe([[0.86, -1.5], [0.87, -1.9], [0.86, -2.05], [0.9, -2.14]], seg, x, y, z, '#b9c0c6', 0.22, 0.9),
          lathe([[0.87, -1.5], [0.87, -1.0], [0.1, -0.95]], seg, x, y, z, '#22262b', 0.7, 0.3),
          lathe([[0.86, 1.45], [0.82, 0.9], [0.5, 0.9]], seg, x, y, z, '#1a1c1f', 0.8, 0.2),
          lathe([[0.62, 0.9], [0.55, 1.9], [0.42, 2.35], [0.38, 2.3]], seg, x, y, z, '#8a8078', 0.35, 0.95), lathe([[0.36, 1.7], [0.3, 2.3], [0.0, 2.85]], seg, x, y, z, '#6f6862', 0.4, 0.9));
        const fan = mesh(fanGeo(), mat); fan.position.set(x, y, z - 1.55); moving.push({ o: fan, kind: 'fan', side: x < 0 ? 0 : 1 });
        const s = x < 0 ? -1 : 1;
        bits.push(paint(surf([{ p: [x, y + 1.0, z - 0.7], c: 2.9, t: 0.1, n: [1, 0, 0] }, { p: [x, wy(5.75) - 0.12, -1.55], c: 3.6, t: 0.08, n: [1, 0, 0] }], 0, 1, null, 10), '#d5dadd', 0.3, 0.2));
        // flap track fairings under the wing
        for (const fx of [4.2, 8.4, 11.4]) wingBits.push(pod([[interp(W.plan, fx, 1) + interp(W.plan, fx, 2) * 0.55, wy(fx) - 0.3, 0.03, 0.04], [interp(W.plan, fx, 1) + interp(W.plan, fx, 2) * 0.8, wy(fx) - 0.42, 0.15, 0.2], [interp(W.plan, fx, 1) + interp(W.plan, fx, 2) * 1.2, wy(fx) - 0.3, 0.02, 0.03]], s * fx, '#cdd3d8', 0.35, 0.2, 10));
        // the wingtip fence, above and below
        const tz = interp(W.plan, end, 1);
        wingBits.push(paint(surf([{ p: [s * 17.07, wy(17) - 0.62, tz + 1.3], c: 0.45, t: 0.05, n: [1, 0, 0] }, { p: [s * 17.07, wy(17), tz - 0.1], c: 1.75, t: 0.05, n: [1, 0, 0] }, { p: [s * 17.07, wy(17) + 0.88, tz + 1.35], c: 0.55, t: 0.05, n: [1, 0, 0] }], 0, 1, null, 8), '#2B2F77', 0.3, 0.2));
      }
      // wing-to-body fairing
      bits.push(pod([[-5.5, -1.5, 0.2, 0.1], [-3.5, -1.55, 1.9, 0.65], [0, -1.55, 2.18, 0.7], [3.2, -1.5, 1.95, 0.6], [5.6, -1.35, 0.2, 0.1]], 0, '#c3c9ce', 0.3, 0.2, 28));
      // the flight deck: six panes lying on the skin, given as [z, degrees round from the top]
      { const on = (z, a, lift) => { const [, top, bot, w] = smoothAt(A.st, z), c = Math.cos(a * DEG), sn = Math.sin(a * DEG), h = (top - bot) / 2; return [sn * (w + lift), (top + bot) / 2 + c * (h + lift), z - lift * 0.5]; };
        const pane = (q, lift, grow, col, r, m) => { const c = [q.reduce((t, p) => t + p[0], 0) / 4, q.reduce((t, p) => t + p[1], 0) / 4];
          for (const side of [-1, 1]) { const k = q.map(p => [c[0] + (p[0] - c[0]) * grow, c[1] + (p[1] - c[1]) * grow]), rows = [];
            for (let i = 0; i <= 6; i++) { const row = []; for (let j = 0; j <= 8; j++) { const u = i / 6, v = j / 8, z = lerp(lerp(k[0][0], k[1][0], u), lerp(k[3][0], k[2][0], u), v), a = lerp(lerp(k[0][1], k[1][1], u), lerp(k[3][1], k[2][1], u), v); row.push(on(z, side * a, lift)); } rows.push(row); }
            bits.push(paint(grid(rows), col, r, m)); } };
        for (const q of [[[-15.38, 3], [-14.62, 3], [-14.34, 36], [-15.0, 49]], [[-14.93, 52], [-14.3, 39], [-13.82, 44], [-14.22, 64]], [[-14.14, 65], [-13.73, 46], [-13.34, 50], [-13.55, 65]]]) { pane(q, 0.008, 1.1, '#41484f', 0.35, 0.5); pane(q, 0.016, 1, '#0d141c', 0.06, 0.7); } }
      // gear
      { const a = axle(0); leg(0, a, [rod([0, -1.55, -11.7], [0, a[1] + 0.55, a[2]], 0.13, '#d8dce0', { r: 0.4, m: 0.3 }), rod([0, a[1] + 0.6, a[2]], [0, a[1], a[2]], 0.085, '#cfd3d8', { m: 0.95, r: 0.15 }), rod([-0.34, a[1], a[2]], [0.34, a[1], a[2]], 0.07, METAL, { m: 0.8 }),
          rod([0, a[1] + 0.9, a[2] + 0.08], [0, -1.75, a[2] + 1.1], 0.05, '#d8dce0'), box(0.2, 0.14, 0.12, 0, a[1] + 0.95, a[2] - 0.17, '#fff8e8', { e: 0.3 })], [[-0.27, 0.22], [0.27, 0.22]], { pivot: [0, -1.65, -11.7], retract: 'nose', steer: -1 }); }
      for (const i of [1, 2]) { const s = G[i].x < 0 ? -1 : 1, a = axle(i), top = [a[0], wy(3.8) - 0.25, a[2]];
        leg(i, a, [rod(top, [a[0], a[1] + 0.6, a[2]], 0.2, '#d8dce0', { r: 0.4, m: 0.3 }), rod([a[0], a[1] + 0.65, a[2]], a, 0.13, '#cfd3d8', { m: 0.95, r: 0.15 }), rod([a[0] - 0.47, a[1], a[2]], [a[0] + 0.47, a[1], a[2]], 0.1, METAL, { m: 0.8 }),
          rod([a[0], a[1] + 0.7, a[2]], [a[0] - s * 1.5, -1.4, a[2]], 0.07, '#d8dce0'), box(0.07, 1.15, 0.72, a[0] + s * 0.3, a[1] + 1.2, a[2], '#e4e8ea', { round: 0.03, r: 0.3 })], [[-0.43, 0.42], [0.43, 0.42]], { pivot: top, retract: s < 0 ? 'left' : 'right' }); }
      // nose gear doors
      for (const s of [-1, 1]) { const g = box(0.035, 0.62, 1.5, 0, -0.31, 0, '#e4e8ea', { round: 0.012, r: 0.3 }), o = mesh(g, mat); o.position.set(s * 0.42, -1.86, -11.9); moving.push({ o, kind: 'door', side: s }); }
      bits.push(rod([0, 2.04, -5], [0, 2.45, -4.6], 0.04, '#d8dce0', { sx: 0.3 }), rod([0, -2.04, -6], [0, -2.38, -5.7], 0.04, '#d8dce0', { sx: 0.3 }), lathe([[0.13, 0], [0.15, 0.25], [0.1, 0.28]], 16, 0, 1.25, 20.75, '#6f6862', 0.4, 0.9));
    }
    if (bits.length) mesh(MK.join(bits), mat);
    if (cabin.length) { mesh(MK.join(cabin), mat, root, true); }
    if (wingBits.length) mesh(MK.join(wingBits), mat);

    // ---- the propeller: blades at idle, a soft disc when turning fast
    let prop = null, disc = null, discMat = null;
    if (A.prop) {
      const R = S.propR, list = [], Z = A.prop.z;
      for (let b = 0; b < 2; b++) {
        const rows = [], N2 = 10;
        for (let i = 0; i <= N2; i++) { const t = i / N2, r = 0.09 + (R - 0.09) * t, c = i === N2 ? 0.02 : 0.085 + 0.085 * Math.sin(Math.min(1, t * 1.25) * PI * 0.8), tw2 = 0.95 - t * 0.68, th2 = c * (0.3 - t * 0.22), row = [];
          for (let j = 0; j <= 8; j++) { const a = j / 8 * PI * 2, u = Math.cos(a) * c / 2, v = Math.sin(a) * th2 / 2; row.push([u * Math.cos(tw2) - v * Math.sin(tw2), r, u * Math.sin(tw2) + v * Math.cos(tw2)]); }
          rows.push(row); }
        const g = grid(rows); if (b) g.rotateZ(PI);
        const pg = paint(g, DARK, 0.35, 0.5); const col = pg.attributes.color, p = pg.attributes.position; const tipC = MK.rgb('#e8e8e2'); for (let i = 0; i < p.count; i++) if (Math.hypot(p.getX(i), p.getY(i)) > R - 0.09) col.setXYZ(i, ...tipC);
        list.push(pg);
      }
      prop = mesh(MK.join(list), mat); prop.position.set(0, A.prop.y, Z);
      const spinner = mesh(lathe([[0, -0.24], [0.06, -0.21], [0.12, -0.13], [0.155, -0.03], [0.16, 0.05]], 28, 0, 0, 0, id === 'primer' ? '#0F6E78' : '#c9ced2', 0.25, 0.5), mat); spinner.position.copy(prop.position);
      moving.push({ o: spinner, kind: 'spin' });
      const dc = canvas(256, 256), d = dc.getContext('2d'); d.translate(128, 128);
      for (let i = 0; i < 360; i += 2) { const a = i * DEG, k = Math.pow(Math.abs(Math.cos(a)), 6); d.strokeStyle = 'rgba(70,74,80,' + (0.07 + 0.32 * k) + ')'; d.lineWidth = 3; d.beginPath(); d.moveTo(Math.cos(a) * 18, Math.sin(a) * 18); d.lineTo(Math.cos(a) * 120, Math.sin(a) * 120); d.stroke(); }
      d.strokeStyle = 'rgba(235,232,215,.35)'; d.lineWidth = 7; d.beginPath(); d.arc(0, 0, 121, 0, PI * 2); d.stroke();
      discMat = keep(new THREE.MeshBasicMaterial({ map: keep(CW.tex(dc)), transparent: true, depthWrite: false, side: THREE.DoubleSide, opacity: 0.55 }));
      disc = new THREE.Mesh(keep(new THREE.CircleGeometry(R, 48)), discMat); disc.position.set(0, A.prop.y, Z); disc.visible = false; disc.renderOrder = 3; root.add(disc);
    }

    // ---- lights
    const lamps = [], sun = { dir: {} }; let dusk = -1;
    const glow = () => { CW.sunAt(CW.wx.hour, sun); const n = sun.moon ? 1 : 1 - smooth(0, 0.2, sun.el); if (Math.abs(n - dusk) < 0.02) return; dusk = n; for (const [m, c, k] of lamps) m.color.copy(c).multiplyScalar(lerp(0.8, k, n)); };
    const lamp = (col, k, pos, r) => { const m = keep(new THREE.MeshBasicMaterial()); m.color.copy(CW.lin(col)); lamps.push([m, m.color.clone(), k]); const o = new THREE.Mesh(keep(new THREE.SphereGeometry(r, 8, 6)), m); o.position.set(...pos); root.add(o); return o; };
    const r = jet ? 0.07 : 0.028, tipZ = interp(W.plan, end, 1) + 0.25, tipY = wy(half), F = A.fin, fTop = F.plan[F.plan.length - 1];
    const nav = [lamp('#ff2418', 3, [-half + r, tipY, tipZ], r), lamp('#10ff60', 2.4, [half - r, tipY, tipZ], r), lamp('#ffffff', 2.5, jet ? [0, 1.25, 21.05] : [0, A.st[A.st.length - 1][1] - 0.07, A.st[A.st.length - 1][0] + 0.06], r * 0.8)];
    const beacon = [lamp('#ff1a10', 6, [0, fTop[0] + F.tip + r * 0.6, fTop[1] + fTop[2] * 0.6], r)]; if (jet) beacon.push(lamp('#ff1a10', 6, [0, -2.14, 0.5], r));
    const strobe = [lamp('#ffffff', 9, [-half + r, tipY, tipZ + r * 3], r), lamp('#ffffff', 9, [half - r, tipY, tipZ + r * 3], r)];
    const landing = [lamp('#fff3d8', 5, jet ? [-2.5, wy(2.5), interp(W.plan, 2.5, 1) - 0.06] : [-2.2, wy(2.2), interp(W.plan, 2.2, 1) - 0.02], r), lamp('#fff3d8', 5, jet ? [2.5, wy(2.5), interp(W.plan, 2.5, 1) - 0.06] : [-2.45, wy(2.45), interp(W.plan, 2.45, 1) - 0.02], r)];
    const light = landingLight(), fwd = V(0, 0, 0);
    let time = 0, isInside = false, gearPos = 1, flapDeg = 0, lit = false;

    function pose(o, dt) {
      const k = o ? o : null, ail = k ? k.ail : 0, elev = k ? k.elev : 0, rud = k ? k.rud : 0, spo = k ? k.spoiler : 0, flap = flapDeg = k ? k.flapDeg : 0;
      gearPos = S.retract ? (k ? k.gearPos : 1) : 1;
      for (const m of moving) {
        let a = 0;
        if (m.kind === 'ail') a = -ail * m.side * 20 * DEG;
        else if (m.kind === 'elev') a = -elev * 24 * DEG;
        else if (m.kind === 'rud') a = rud * 24 * DEG;
        else if (m.kind === 'flap') a = flap * DEG;
        else if (m.kind === 'fowler') { a = flap * DEG; const f = flap / 40; m.o.position.set(m.at.x, m.at.y - 0.12 * f, m.at.z + 0.5 * f); }
        else if (m.kind === 'slat') { const f = Math.min(1, flap / 18); m.o.position.set(m.at.x, m.at.y - 0.2 * f, m.at.z - 0.3 * f); continue; }
        else if (m.kind === 'spoiler') a = -spo * 45 * DEG;
        else if (m.kind === 'door') { m.o.rotation.z = m.side * smooth(0, 0.25, gearPos) * 1.45; continue; }
        else if (m.kind === 'fan') { if (k) m.o.rotation.z += dt * Math.min(9, (k.n1[m.side] || 0) * 14); continue; }
        else if (m.kind === 'spin') { if (prop) m.o.rotation.z = prop.rotation.z; continue; }
        m.o.quaternion.setFromAxisAngle(m.axis, a);
      }
      for (const l of legs) {
        const squash = k ? k.legs[l.i] || 0 : 0;
        l.inner.position.y = -l.piv[1] + squash;
        if (l.steer) l.hub.rotation.y = (k ? k.steer : 0) * l.steer;
        if (k && k.onGround) for (const w of l.ws) w.rotation.x -= k.gs / l.r * dt % (PI * 2);
        if (l.retract) { const up = 1 - gearPos; if (l.retract === 'nose') l.g.rotation.x = up * 1.75; else l.g.rotation.z = (l.retract === 'left' ? 1 : -1) * up * 1.45; l.g.visible = gearPos > 0.03; }
      }
    }
    const model = {
      root,
      wingEye: jet ? { x: -3.6, y: 1.5, z: 8.5 } : { x: -1.5, y: 1.75, z: 2.6 },
      setInside(on) { isInside = on; for (const o of inside) o.visible = !on; },
      still() { pose(null, 0); bend.value = 0; if (disc) { disc.visible = false; prop.visible = true; } for (const l of [...nav, ...beacon, ...strobe, ...landing]) l.visible = false; light.intensity = 0; lit = false; },
      update(craft, dt) {
        time += dt;
        if (!craft) return;
        const o = craft.out; pose(o, dt);
        if (jet) bend.value = CW.damp(bend.value, o.onGround ? 0.1 : clamp(o.g, 0, 2.2) * 0.85, 3, dt);
        if (prop) { const rpm = o.rpm[0], fast = rpm > 900; prop.visible = !fast; disc.visible = fast;
          if (fast) { disc.rotation.z += dt * 2.3; prop.rotation.z = 0.7; discMat.opacity = (0.4 + 0.2 * (1 - smooth(900, 2500, rpm))) * (isInside ? 0.35 : 1); } else prop.rotation.z += rpm / 60 * PI * 2 * dt * 0.45; }
        glow(); const L2 = o.lights, t = time % 1.2;
        if (discMat) discMat.color.setScalar(lerp(1, 0.07, Math.max(0, dusk)));      // the disc only shows the light that falls on it
        for (const l of nav) l.visible = L2.nav; for (const l of beacon) l.visible = L2.beacon && time % 1 < 0.14;
        for (const l of strobe) l.visible = L2.strobe && (t < 0.05 || (t > 0.14 && t < 0.19));
        lit = L2.landing && gearPos > 0.5; for (const l of landing) l.visible = lit;
        light.intensity = lit ? 2.2 : 0;
        if (lit) { fwd.set(0, -0.09, -1).applyQuaternion(craft.quat); light.position.set(craft.pos.x, craft.pos.y, craft.pos.z); light.target.position.set(craft.pos.x + fwd.x * 100, craft.pos.y + fwd.y * 100, craft.pos.z + fwd.z * 100); light.target.updateMatrixWorld(); }
      },
      dispose() { light.intensity = 0; for (const x of own) x.dispose(); root.clear(); }
    };
    model.still();
    return model;
  };

  // ---------------------------------------------------------------- the side view for the menu: ink on clear, the three to one scale
  P.side = function (id, w, h) {
    const S = CW.SPEC[id], A = SHAPE[id], c = canvas(w, h), x = c.getContext('2d'), k = w / 40, len = S.tailZ - S.noseZ;
    const top = (A.fin.plan[A.fin.plan.length - 1][0] + A.fin.tip), bottom = S.gear[1].y, k2 = Math.min(k, h * 0.92 / (top - bottom));
    const X = z => (w - len * k2) / 2 + (z - S.noseZ) * k2, Yc = y => h * 0.96 - (y - bottom) * k2, ink = CW.COL.ink;
    const path = pts => { x.beginPath(); pts.forEach((p, i) => i ? x.lineTo(X(p[0]), Yc(p[1])) : x.moveTo(X(p[0]), Yc(p[1]))); x.closePath(); };
    x.lineJoin = 'round'; x.strokeStyle = ink; x.lineWidth = Math.max(1, w / 500);
    const zs = []; for (let i = 0; i <= 60; i++) zs.push(lerp(A.st[0][0], A.st[A.st.length - 1][0], i / 60));
    const hullPts = zs.map(z => [z, smoothAt(A.st, z)[1]]).concat(zs.slice().reverse().map(z => [z, smoothAt(A.st, z)[2]]));
    x.fillStyle = ink;
    path(A.fin.plan.map(r => [r[1], r[0]]).concat([[A.fin.plan[A.fin.plan.length - 1][1] + 0.2, top], [A.fin.plan[A.fin.plan.length - 1][1] + A.fin.plan[A.fin.plan.length - 1][2], A.fin.plan[A.fin.plan.length - 1][0]], [A.fin.plan[0][1] + A.fin.plan[0][2], A.fin.plan[0][0]]])); x.fill();
    path(hullPts); x.fill();
    // windows and the wing are cut out in paper lines
    x.fillStyle = CW.COL.paper; for (const win of A.windows) { path(win.map(p => [p[0], Math.min(p[1], smoothAt(A.st, p[0])[1] - 0.06)])); x.fill(); }
    if (S.jet) { for (let z = -10.4; z < 11.6; z += 0.533) x.fillRect(X(z), Yc(0.66), 0.22 * k2, 0.36 * k2); path([[-15.1, 1.02], [-14.6, 1.45], [-13.5, 1.6], [-13.6, 1.1]]); x.fill(); }
    x.strokeStyle = CW.COL.paper; x.fillStyle = ink;
    const W = A.wing, le = interp(W.plan, S.jet ? 3 : 1, 1), ch = interp(W.plan, S.jet ? 3 : 1, 2), wy = W.y + (S.jet ? 0.25 : 0);
    x.beginPath(); x.moveTo(X(le), Yc(wy)); x.bezierCurveTo(X(le + ch * 0.1), Yc(wy + ch * 0.11), X(le + ch * 0.5), Yc(wy + ch * 0.07), X(le + ch), Yc(wy)); x.quadraticCurveTo(X(le + ch * 0.3), Yc(wy - ch * 0.04), X(le), Yc(wy)); x.fill(); x.stroke();
    x.strokeStyle = ink; x.lineWidth = Math.max(1, 0.09 * k2);
    for (const g of S.gear) { const up = g.id === 'tail' ? 0.05 : g.y + g.r; x.beginPath(); x.moveTo(X(g.z), Yc(up)); x.lineTo(X(g.z + (g.id === 'tail' ? -0.3 : 0)), Yc(S.jet ? -1.6 : g.id === 'tail' ? 0.1 : -0.45)); x.stroke(); x.beginPath(); x.arc(X(g.z), Yc(g.y + g.r), g.r * k2, 0, PI * 2); x.fill(); }
    if (S.jet) { path([[-6.8, -0.55], [-6.4, -0.42], [-4, -0.45], [-2.5, -0.8], [-2.5, -2.35], [-4.2, -2.75], [-6.5, -2.7], [-6.8, -2.5]]); x.fill(); x.strokeStyle = CW.COL.paper; x.lineWidth = 1; x.stroke(); }
    else { x.lineWidth = Math.max(1, 0.06 * k2); x.beginPath(); x.moveTo(X(A.prop.z - 0.08), Yc(A.prop.y + S.propR)); x.lineTo(X(A.prop.z - 0.08), Yc(A.prop.y - S.propR)); x.stroke(); }
    return c;
  };
})();
