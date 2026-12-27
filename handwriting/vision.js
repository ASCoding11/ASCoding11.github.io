// Turns a photo of handwriting into letter shapes. No page code in here.
// Units: a letter shape uses 1000 units per em, x-height about 450, y down, baseline at 0.
const Vision = (() => {
  const mk = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const med = a => { if (!a.length) return 0; const s = [...a].sort((x, y) => x - y); return s[s.length >> 1]; };

  // ---- tracing: grey map (0..1) to smooth outlines at a level ----
  function trace(v, w, h, level) {
    const at = (x, y) => (x < 0 || y < 0 || x >= w || y >= h) ? 0 : v[y * w + x];
    const next = new Map();
    const key = (x, y, vert) => ((y + 1) * (w + 2) + x + 1) * 2 + vert;
    const pts = new Map();
    const edge = (x0, y0, x1, y1) => {
      const vert = y0 !== y1 ? 1 : 0, k = key(Math.min(x0, x1), Math.min(y0, y1), vert);
      if (!pts.has(k)) {
        const a = at(x0, y0), b = at(x1, y1), t = a === b ? .5 : (level - a) / (b - a);
        pts.set(k, [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t]);
      }
      return k;
    };
    for (let y = -1; y < h; y++) for (let x = -1; x < w; x++) {
      const a = at(x, y) >= level, b = at(x + 1, y) >= level, c = at(x + 1, y + 1) >= level, d = at(x, y + 1) >= level;
      const n = a + b + c + d;
      if (!n || n === 4) continue;
      const T = () => edge(x, y, x + 1, y), R = () => edge(x + 1, y, x + 1, y + 1), B = () => edge(x, y + 1, x + 1, y + 1), L = () => edge(x, y, x, y + 1);
      const go = (p, q) => next.set(p, q);
      // ink stays on the right of the direction of travel
      if (a && !b && !c && !d) go(T(), L());
      else if (!a && b && !c && !d) go(R(), T());
      else if (!a && !b && c && !d) go(B(), R());
      else if (!a && !b && !c && d) go(L(), B());
      else if (a && b && !c && !d) go(R(), L());
      else if (!a && b && c && !d) go(B(), T());
      else if (!a && !b && c && d) go(L(), R());
      else if (a && !b && !c && d) go(T(), B());
      else if (!a && b && c && d) go(L(), T());
      else if (a && !b && c && d) go(T(), R());
      else if (a && b && !c && d) go(R(), B());
      else if (a && b && c && !d) go(B(), L());
      else if (a && c) { go(T(), R()); go(B(), L()); }
      else { go(L(), T()); go(R(), B()); }
    }
    const out = [];
    while (next.size) {
      const s = next.keys().next().value; let k = s; const c = [];
      while (next.has(k)) { const n = next.get(k); next.delete(k); c.push(pts.get(k)); k = n; }
      if (c.length > 5) out.push(c);
    }
    return out;
  }
  function thin(p, eps) { // Ramer-Douglas-Peucker on a closed ring
    const n = p.length; let far = 0, best = -1;
    p.forEach((q, i) => { const d = Math.hypot(q[0] - p[0][0], q[1] - p[0][1]); if (d > best) { best = d; far = i; } });
    const keep = new Uint8Array(n + 1), q = [...p, p[0]]; keep[0] = keep[far] = keep[n] = 1;
    const st = [[0, far], [far, n]];
    while (st.length) {
      const [a, b] = st.pop(); let m = 0, mi = 0;
      const dx = q[b][0] - q[a][0], dy = q[b][1] - q[a][1], L = Math.hypot(dx, dy) || 1e-6;
      for (let i = a + 1; i < b; i++) {
        const d = L < 1e-3 ? Math.hypot(q[i][0] - q[a][0], q[i][1] - q[a][1]) : Math.abs(dy * (q[i][0] - q[a][0]) - dx * (q[i][1] - q[a][1])) / L;
        if (d > m) { m = d; mi = i; }
      }
      if (m > eps) { keep[mi] = 1; st.push([a, mi], [mi, b]); }
    }
    return q.slice(0, n).filter((_, i) => keep[i]);
  }
  // outlines in pixels to a stored shape; base = baseline y in px, u = px per unit
  function shape(contours, base, u) {
    let x0 = 1e9, x1 = -1e9;
    contours.forEach(c => c.forEach(p => { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); }));
    const c = contours.map(k => thin(k, .3)).filter(k => k.length > 2)
      .map(k => k.flatMap(p => [Math.round((p[0] - x0) / u), Math.round((p[1] - base) / u)]));
    return { w: Math.round((x1 - x0) / u), c };
  }
  function box(g) {
    let t = 1e9, b = -1e9;
    g.c.forEach(c => { for (let i = 1; i < c.length; i += 2) { t = Math.min(t, c[i]); b = Math.max(b, c[i]); } });
    return { t, b };
  }

  // ---- reference letters from a typeface: used as the sample hand and to recognise shapes ----
  function fontHand(family, chars, hasText) {
    const S = 200, c = mk(S * 2, S * 2), x = c.getContext('2d', { willReadFrequently: true });
    const grab = ch => {
      x.fillStyle = '#fff'; x.fillRect(0, 0, S * 2, S * 2); x.fillStyle = '#000'; x.font = `${S}px ${family}`;
      x.fillText(ch, S * .4, S * 1.3);
      const d = x.getImageData(0, 0, S * 2, S * 2).data, v = new Float32Array(S * S * 4);
      for (let i = 0; i < v.length; i++) v[i] = 1 - d[i * 4] / 255;
      return trace(v, S * 2, S * 2, .5);
    };
    const xs = grab('x'); let t = 1e9; xs.forEach(k => k.forEach(p => t = Math.min(t, p[1])));
    const u = (S * 1.3 - t) / 450, out = {};
    for (const ch of chars) { const k = grab(ch); if (k.length) out[ch] = [shape(k, S * 1.3, u)]; }
    return out;
  }
  const path = g => {
    const p = new Path2D();
    for (const c of g.c) {
      const n = c.length / 2, X = i => c[(i % n) * 2], Y = i => c[(i % n) * 2 + 1];
      p.moveTo((X(0) + X(1)) / 2, (Y(0) + Y(1)) / 2);
      for (let i = 1; i <= n; i++) p.quadraticCurveTo(X(i), Y(i), (X(i) + X(i + 1)) / 2, (Y(i) + Y(i + 1)) / 2);
      p.closePath();
    }
    return p;
  };
  const N = 12;
  function grid(v, w, h) { // coarse picture of a shape, squeezed to N x N
    const o = new Float32Array(N * N), n = new Float32Array(N * N);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const k = ((y * N / h) | 0) * N + ((x * N / w) | 0); o[k] += v[y * w + x]; n[k]++; }
    let m = 0; for (let i = 0; i < o.length; i++) { o[i] = n[i] ? o[i] / n[i] : 0; m += o[i]; } m /= o.length;
    let s = 0; for (let i = 0; i < o.length; i++) { o[i] -= m; s += o[i] ** 2; } s = Math.sqrt(s) || 1;
    return o.map(q => q / s);
  }
  const pad = mk(96, 96);
  function ref(gs) { // what one letter, or a few written side by side, should look like
    const x = pad.getContext('2d', { willReadFrequently: true }), bs = gs.map(box), t = Math.min(...bs.map(b => b.t)), b = Math.max(...bs.map(b => b.b));
    const w = gs.reduce((a, g) => a + g.w + 40, -40), sx = 96 / Math.max(1, w), sy = 96 / Math.max(1, b - t); let X = 0;
    x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, 96, 96);
    for (const g of gs) { x.setTransform(sx, 0, 0, sy, X * sx, -t * sy); x.fill(path(g)); X += g.w + 40; }
    const d = x.getImageData(0, 0, 96, 96).data, v = new Float32Array(9216);
    for (let i = 0; i < 9216; i++) v[i] = d[i * 4 + 3] / 255;
    return { w, t, b, g: grid(v, 96, 96) };
  }
  function refs(hand) {
    const r = {}, joined = {}; for (const ch in hand) r[ch] = ref([hand[ch][0]]);
    Object.defineProperty(r, 'of', { value: chs => chs.length === 1 ? r[chs[0]] : chs.every(c => r[c]) ? joined[chs.join('')] ||= ref(chs.map(c => hand[c][0])) : null });
    return r;
  }

  // ---- find the sheet of paper ----
  // First by its four straight sides. Works on a small copy with the ink filled in: every step in brightness or colour votes for the
  // straight line it could lie on, and of all four-sided shapes those lines make, the biggest with a real edge all the way round wins.
  function sides(cv) {
    const m = 300, k = m / Math.max(cv.width, cv.height), w = Math.round(cv.width * k), h = Math.round(cv.height * k), n = w * h, c = mk(w, h), x = c.getContext('2d', { willReadFrequently: true });
    x.imageSmoothingQuality = 'high'; x.drawImage(cv, 0, 0, w, h); const d = x.getImageData(0, 0, w, h).data, L = new Float32Array(n), R = new Float32Array(n), U = new Float32Array(n);
    for (let i = 0; i < n; i++) { const r = d[i * 4], g = d[i * 4 + 1], b = d[i * 4 + 2]; L[i] = Math.log(r * .3 + g * .6 + b * .1 + 12); R[i] = Math.log((r + 16) / (g + 16)) * 2; U[i] = Math.log((b + 16) / (g + 16)) * 2; }
    let at = Int32Array.from(L, (_, i) => i); // which small square stands for each place, once the ink is filled in
    const pick = (r, s) => { for (const [dx, dy] of [[1, 0], [0, 1]]) { const o = new Int32Array(n); for (let y = 0; y < h; y++) for (let q = 0; q < w; q++) { let b = at[y * w + q]; for (let j = -r; j <= r; j++) { const X = q + dx * j, Y = y + dy * j; if (X >= 0 && Y >= 0 && X < w && Y < h) { const z = at[Y * w + X]; if (L[z] * s > L[b] * s) b = z; } } o[y * w + q] = b; } at = o; } };
    pick(3, 1); pick(3, -1); const soft = a => { const o = new Float32Array(n); for (let y = 1; y < h - 1; y++) for (let q = 1; q < w - 1; q++) { let s = 0; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) s += a[at[(y + j) * w + q + i]]; o[y * w + q] = s / 9; } return o; }, S = [L, R, U].map(soft);
    const E = new Float32Array(n), A = new Float32Array(n), all = [], G = S.map(a => { const X = new Float32Array(n), Y = new Float32Array(n); for (let y = 2; y < h - 2; y++) for (let q = 2; q < w - 2; q++) { const i = y * w + q; X[i] = a[i + 2] - a[i - 2]; Y[i] = a[i + 2 * w] - a[i - 2 * w]; } return [X, Y]; }); // strength and direction of every step
    for (let y = 3; y < h - 3; y++) for (let q = 3; q < w - 3; q++) { const i = y * w + q; let gx = 0, gy = 0, best = 0; for (const g of G) { const X = g[0][i], Y = g[1][i], e = Math.hypot(X, Y); if (e > best) { best = e; gx = X; gy = Y; } } E[i] = best; A[i] = Math.atan2(gy, gx); if (best > .04) all.push(best); }
    if (all.length < 200) return null; const T = .07, NA = 180, NR = Math.ceil(Math.hypot(w, h)), H = new Float32Array(NA * NR * 2);
    for (let y = 3; y < h - 3; y++) for (let q = 3; q < w - 3; q++) { const i = y * w + q; if (E[i] < T) continue; const a0 = Math.round(A[i] * 180 / Math.PI); for (let j = -6; j <= 6; j++) { const a = (a0 + j + 360) % 180, t = a * Math.PI / 180, r = Math.round(q * Math.cos(t) + y * Math.sin(t)) + NR; H[a * NR * 2 + r] += Math.min(E[i], .25); } }
    const top = up => { // the clearest lines, upright or level
      const p = []; for (let a = 0; a < NA; a++) { if ((Math.abs(a - 90) > 45) !== up) continue; for (let r = 1; r < NR * 2 - 1; r++) { const q = H[a * NR * 2 + r] + .5 * (H[a * NR * 2 + r - 1] + H[a * NR * 2 + r + 1]); if (q > 1.5) p.push([q, a, r - NR]); } }
      p.sort((a, b) => b[0] - a[0]); const o = []; for (const l of p) { if (o.every(q => { const s = Math.abs(q[1] - l[1]), t = Math.min(s, 180 - s), r = s > 90 ? Math.abs(q[2] + l[2]) : Math.abs(q[2] - l[2]); return t > 6 || r > 7; })) o.push(l); if (o.length > 11) break; } return o;
    };
    const cross = (p, q) => { const a = p[1] * Math.PI / 180, b = q[1] * Math.PI / 180, D = Math.sin(b - a); return Math.abs(D) < .3 ? null : [(p[2] * Math.sin(b) - q[2] * Math.sin(a)) / D, (q[2] * Math.cos(a) - p[2] * Math.cos(b)) / D]; };
    const held = (p, q) => { let s = 0; const dx = q[0] - p[0], dy = q[1] - p[1], len = Math.hypot(dx, dy) || 1, nx = -dy / len, ny = dx / len; for (let i = 1; i < 40; i++) { let e = 0; for (let j = -2; j <= 2; j++) { const X = Math.round(p[0] + dx * i / 40 + nx * j), Y = Math.round(p[1] + dy * i / 40 + ny * j); if (X > 0 && Y > 0 && X < w && Y < h) { const z = Y * w + X; if (Math.abs(Math.cos(A[z]) * nx + Math.sin(A[z]) * ny) > .85) e = Math.max(e, E[z]); } } if (e > T * .7) s++; } return s / 39; };
    // How firm a side is: the steps along it all go the same way (a grainy desk's go both ways and cancel out).
    const firm = (p, q) => { const dx = q[0] - p[0], dy = q[1] - p[1], len = Math.hypot(dx, dy) || 1, nx = -dy / len, ny = dx / len, N = 48, s = [0, 0, 0]; for (let i = 1; i < N; i++) { const X = Math.round(p[0] + dx * i / N), Y = Math.round(p[1] + dy * i / N); if (X < 2 || Y < 2 || X > w - 3 || Y > h - 3) continue; const z = Y * w + X; for (let c = 0; c < 3; c++) s[c] += Math.max(-.2, Math.min(.2, G[c][0][z] * nx + G[c][1][z] * ny)); } return Math.hypot(...s) / (N - 1); };
    const grip = q => { const s = q.map((p, i) => firm(p, q[(i + 1) % 4])); return s.reduce((a, b) => a + b) / 4 + Math.min(...s); };
    const V = top(true), F = top(false), memo = new Map(), good = [];
    for (let a = 0; a < V.length; a++) for (let b = a + 1; b < V.length; b++) for (let e = 0; e < F.length; e++) for (let f = e + 1; f < F.length; f++) {
      const q = [cross(V[a], F[e]), cross(V[b], F[e]), cross(V[b], F[f]), cross(V[a], F[f])]; if (q.some(p => !p || p[0] < -2 || p[1] < -2 || p[0] > w + 2 || p[1] > h + 2)) continue;
      const z = area(q); if (z < n * .12 || z > n * .96) continue;
      if (!q.every((p, i) => { const s = q[(i + 3) % 4], t = q[(i + 1) % 4], u = [s[0] - p[0], s[1] - p[1]], v = [t[0] - p[0], t[1] - p[1]], U = Math.hypot(...u), W = Math.hypot(...v); return U > 25 && W > 25 && Math.abs(u[0] * v[0] + u[1] * v[1]) / (U * W) < .4; })) continue;
      const s = q.map((p, i) => held(p, q[(i + 1) % 4])), low = Math.min(...s), mean = s.reduce((a, b) => a + b) / 4; if (low > .6 && mean > .78) good.push({ q, s: grip(q) });
    }
    if (!good.length) return null; good.sort((a, b) => b.s - a.s); good.length = Math.min(good.length, 10);
    for (const g of good) for (let d = 4; d >= .5; d /= 2) for (let go = true, t = 0; go && t < 12; t++) { // slide each side, then each corner, to where it holds best
      go = false; const best = (Q) => { const s = grip(Q); if (s > g.s + 1e-4) { g.s = s; g.q = Q; go = true; } };
      for (let i = 0; i < 4; i++) { const j = (i + 1) % 4, a = g.q[i], b = g.q[j], len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / len * d, ny = (b[0] - a[0]) / len * d; for (const [u, v] of [[1, 1], [-1, -1], [1, 0], [-1, 0], [0, 1], [0, -1]]) best(g.q.map((p, o) => o === i ? [a[0] + nx * u, a[1] + ny * u] : o === j ? [b[0] + nx * v, b[1] + ny * v] : p)); }
    }
    for (const g of good) g.z = area(g.q); const S0 = Math.max(...good.map(g => g.s)), g = good.filter(g => g.s > S0 * .85).sort((a, b) => b.z - a.z)[0]; if (g.s < .06) return null;
    return { quad: g.q.map(p => p.map(v => (v + .5) / k)) };
  }
  // Failing that, by its colour.
  // Splits the photo into small squares and spreads from each to its neighbours while the paper's colour carries on. A shadow only
  // makes paper darker, so a change of brightness alone is let through unless it is big. Returns the outline, or null when the
  // paper fills the picture or nothing looks like a sheet.
  function paper(cv) {
    const s = sides(cv); if (s) return s;
    const W = cv.width, H = cv.height, B = Math.max(4, Math.round(Math.max(W, H) / 150)), w = Math.floor(W / B), h = Math.floor(H / B), n = w * h;
    const d = cv.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, W, H).data, L = new Float32Array(n), R = new Float32Array(n), U = new Float32Array(n), st = Math.max(1, B / 6 | 0);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { // the paper between the pen strokes: mean colour of each square's brighter part
      const a = []; for (let j = 0; j < B; j += st) for (let i = 0; i < B; i += st) { const k = ((y * B + j) * W + x * B + i) * 4; a.push([d[k] * .5 + d[k + 1] * .4 + d[k + 2] * .1, k]); }
      a.sort((p, q) => q[0] - p[0]); const m = Math.max(1, a.length * .3 | 0); let r = 1, g = 1, b = 1; for (let i = 0; i < m; i++) { r += d[a[i][1]]; g += d[a[i][1] + 1]; b += d[a[i][1] + 2]; }
      const k = y * w + x; L[k] = Math.log((r * .5 + g * .4 + b * .1) / m + 4); R[k] = Math.log((r / m + 12) / (g / m + 12)); U[k] = Math.log((b / m + 12) / (g / m + 12));
    }
    // Easy-going first. If that runs over the paper's edge onto a desk of nearly the same colour, look harder, but then only
    // believe a clean sheet with square corners, since a shadow could have cut the paper in two.
    for (const [i, lim] of [[.4, .15], [.22, .1], [.13, .08], [.08, .06]].entries()) { const r = sheet(...lim, i > 0); if (r) return r; }
    return null;
    function sheet(bright, tint, strict) {
    const lab = new Int32Array(n), q = new Int32Array(n); let id = 0, best = null;
    for (let s = 0; s < n; s++) {
      if (lab[s]) continue; let a = 0, e = 1, mr = R[s], mu = U[s]; lab[s] = ++id; q[0] = s;
      while (a < e) {
        const p = q[a++], x = p % w, y = p / w | 0; mr += (R[p] - mr) / Math.min(a, 400); mu += (U[p] - mu) / Math.min(a, 400);
        for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const X = x + i, Y = y + j; if (X < 0 || Y < 0 || X >= w || Y >= h) continue; const k = Y * w + X; if (lab[k]) continue;
          const hue = Math.max(Math.abs(R[k] - R[p]), Math.abs(U[k] - U[p]));
          if (hue < .09 && Math.max(Math.abs(R[k] - mr), Math.abs(U[k] - mu)) < .2 && Math.abs(L[k] - L[p]) < (hue < .04 ? bright : tint)) { lab[k] = id; q[e++] = k; }
        }
      }
      if (e < n * .08) continue; if (best && e < best.e) { let l = 0; for (let i = 0; i < e; i++) l += L[q[i]]; if (l / e < best.l + .7) continue; }
      const pts = []; for (let i = 0; i < e; i++) { const x = q[i] % w, y = q[i] / w | 0; let c = 0; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) c += x + a < 0 || y + b < 0 || x + a >= w || y + b >= h || lab[(y + b) * w + x + a] !== id; if (c > 1) pts.push([x, y]); }
      const u = hull(pts), A = area(u); let l = 0; for (let i = 0; i < e; i++) l += L[q[i]]; l /= e; if (A > 0 && e / A > .8 && (!best || l > best.l - .7)) best = { e, u, A, l, s }; // (a dark desk is never the paper when there is a much lighter sheet)
    }
    if (!best || best.A > w * h * .93) return null;
    // Far lighter than everything around it (more than any shadow makes): that is the sheet, even when the photo cuts part of it off
    let ol = 0, on = 0; const mine = lab[best.s]; for (let k = 0; k < n; k++) if (lab[k] !== mine) { ol += L[k]; on++; } const clear = on > n * .1 && best.l - ol / on > .9;
    let u = best.u; while (u.length > 24) u = drop(u); // fewer corners, then the biggest four-sided shape inside
    let quad = null, qa = 0; const m = u.length;
    for (let a = 0; a < m; a++) for (let b = a + 1; b < m; b++) for (let c = b + 1; c < m; c++) for (let e = c + 1; e < m; e++) { const z = area([u[a], u[b], u[c], u[e]]); if (z > qa) { qa = z; quad = [u[a], u[b], u[c], u[e]]; } }
    const out = p => p.map(([x, y]) => [(x + .5) * B, (y + .5) * B]), inside = quad && quad.every(([x, y]) => x > .5 && y > .5 && x < w - 1.5 && y < h - 1.5);
    const four = inside && best.A / qa < 1.07 && quad.every((p, i) => { const a = quad[(i + 3) % 4], b = quad[(i + 1) % 4], u = [a[0] - p[0], a[1] - p[1]], v = [b[0] - p[0], b[1] - p[1]]; return Math.abs(u[0] * v[0] + u[1] * v[1]) / (Math.hypot(...u) * Math.hypot(...v)) < (strict ? .3 : .5); });
    return four ? { quad: out(quad), hull: out(best.u) } : strict && !clear ? null : { hull: out(best.u), quad: null };
    }
  }
  const area = p => { let a = 0; p.forEach(([x, y], i) => { const [X, Y] = p[(i + 1) % p.length]; a += x * Y - X * y; }); return Math.abs(a) / 2; };
  const hull = pts => {
    pts.sort((a, b) => a[0] - b[0] || a[1] - b[1]); const half = p => { const o = []; for (const q of p) { while (o.length > 1 && (o.at(-1)[0] - o.at(-2)[0]) * (q[1] - o.at(-2)[1]) - (o.at(-1)[1] - o.at(-2)[1]) * (q[0] - o.at(-2)[0]) <= 0) o.pop(); o.push(q); } o.pop(); return o; };
    return pts.length < 3 ? pts : [...half(pts), ...half([...pts].reverse())];
  };
  const drop = p => { let k = 0, v = 1e9; p.forEach((q, i) => { const a = area([p.at(i - 1), q, p[(i + 1) % p.length]]); if (a < v) { v = a; k = i; } }); return p.filter((_, i) => i !== k); };
  function solve8(A) { // Gauss, for the 8 numbers of a perspective map
    const n = 8; for (let i = 0; i < n; i++) { let p = i; for (let r = i + 1; r < n; r++) if (Math.abs(A[r][i]) > Math.abs(A[p][i])) p = r; [A[i], A[p]] = [A[p], A[i]]; for (let r = 0; r < n; r++) if (r !== i) { const f = A[r][i] / A[i][i]; for (let c = i; c <= n; c++) A[r][c] -= f * A[i][c]; } }
    return A.map((r, i) => r[n] / r[i]);
  }
  const persp = (from, to) => { const A = []; from.forEach(([x, y], i) => { const [X, Y] = to[i]; A.push([x, y, 1, 0, 0, 0, -x * X, -y * X, X], [0, 0, 0, x, y, 1, -x * Y, -y * Y, Y]); }); const h = solve8(A); return (x, y) => { const k = h[6] * x + h[7] * y + 1; return [(h[0] * x + h[1] * y + h[2]) / k, (h[3] * x + h[4] * y + h[5]) / k]; }; };
  function flatten(cv, quad, max) { // the sheet seen from straight above
    const c = quad.reduce((a, p) => [a[0] + p[0] / 4, a[1] + p[1] / 4], [0, 0]); let q = [...quad].sort((a, b) => Math.atan2(a[1] - c[1], a[0] - c[0]) - Math.atan2(b[1] - c[1], b[0] - c[0]));
    const s = q.reduce((b, p, i) => p[0] + p[1] < q[b][0] + q[b][1] ? i : b, 0); q = [...q.slice(s), ...q.slice(0, s)]; // top left first, then clockwise
    const D = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), w0 = Math.max(D(q[0], q[1]), D(q[3], q[2])), h0 = Math.max(D(q[0], q[3]), D(q[1], q[2])), k = Math.min(1.5, max / Math.max(w0, h0)), w = Math.round(w0 * k), h = Math.round(h0 * k), m = Math.max(w, h) * .006;
    const to = [[-m, -m], [w + m, -m], [w + m, h + m], [-m, h + m]], back = persp(to, q), W = cv.width, H = cv.height, S = cv.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, W, H).data;
    const o = mk(w, h), x = o.getContext('2d', { willReadFrequently: true }), im = x.createImageData(w, h), d = im.data;
    for (let Y = 0, t = 0; Y < h; Y++) for (let X = 0; X < w; X++, t += 4) {
      const [a, b] = back(X, Y), px = clamp(a, 0, W - 1.01), py = clamp(b, 0, H - 1.01), x0 = px | 0, y0 = py | 0, fx = px - x0, fy = py - y0, i = (y0 * W + x0) * 4, j = i + W * 4;
      for (let c = 0; c < 3; c++) d[t + c] = (S[i + c] * (1 - fx) + S[i + 4 + c] * fx) * (1 - fy) + (S[j + c] * (1 - fx) + S[j + 4 + c] * fx) * fy; d[t + 3] = 255;
    }
    x.putImageData(im, 0, 0); return { cv: o, map: persp(q, to) };
  }

  // ---- photo to ink map ----
  function ink(cv) {
    const W = cv.width, H = cv.height, d = cv.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, W, H).data;
    const g = new Uint8Array(W * H); for (let i = 0; i < g.length; i++) g[i] = d[i * 4] * .3 + d[i * 4 + 1] * .6 + d[i * 4 + 2] * .1; // red and blue ink both come out dark
    // a third of the size is plenty to find the paper's own brightness
    const B = 3, bw = Math.ceil(W / B), bh = Math.ceil(H / B); let bg = new Float32Array(bw * bh);
    for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) { let s = 0, n = 0; for (let j = y * B; j < Math.min(H, y * B + B); j++) for (let i = x * B; i < Math.min(W, x * B + B); i++) { s += g[j * W + i]; n++; } bg[y * bw + x] = s / n; }
    let up = 0, dn = 0; const at = cv.keep && mk(1, 1).getContext('2d'); // light pen on dark paper: the marks stand out upwards (what lies around the sheet doesn't count)
    for (let y = 0; y + 16 < bh; y += 16) for (let x = 0; x + 16 < bw; x += 16) { if (at && !at.isPointInPath(cv.keep, (x + 8) * B, (y + 8) * B)) continue; const a = []; for (let j = 0; j < 16; j += 2) for (let i = 0; i < 16; i += 2) a.push(bg[(y + j) * bw + x + i]); a.sort((p, q) => p - q); const m = a[32], u = (a[62] - m) / (m + 20), l = (m - a[1]) / (m + 20); if (u > .15 || l > .15) u > l ? up += u : dn += l; }
    if (up > dn * 1.5) { for (let i = 0; i < g.length; i++) g[i] = 255 - g[i]; bg = bg.map(q => 255 - q); }
    // fill in the strokes: brightest nearby, then darkest of those. A shadow's edge stays where it is, so it is not taken for ink.
    const slide = (a, r, pick) => {
      const o = new Float32Array(a.length), t = new Float32Array(a.length);
      for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) { let m = a[y * bw + x]; for (let i = Math.max(0, x - r); i <= Math.min(bw - 1, x + r); i++) m = pick(m, a[y * bw + i]); t[y * bw + x] = m; }
      for (let x = 0; x < bw; x++) for (let y = 0; y < bh; y++) { let m = t[y * bw + x]; for (let i = Math.max(0, y - r); i <= Math.min(bh - 1, y + r); i++) m = pick(m, t[i * bw + x]); o[y * bw + x] = m; }
      return o;
    };
    const soft = (a, r) => { const o = new Float32Array(a.length), t = new Float32Array(a.length); for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) { let s = 0, n = 0; for (let i = Math.max(0, x - r); i <= Math.min(bw - 1, x + r); i++) { s += a[y * bw + i]; n++; } t[y * bw + x] = s / n; } for (let x = 0; x < bw; x++) for (let y = 0; y < bh; y++) { let s = 0, n = 0; for (let i = Math.max(0, y - r); i <= Math.min(bh - 1, y + r); i++) { s += t[i * bw + x]; n++; } o[y * bw + x] = s / n; } return o; };
    const rad = Math.max(4, Math.round(Math.max(bw, bh) / 90)), sm = soft(slide(slide(soft(bg, 1), rad, Math.max), rad, Math.min), 2);
    const v = new Float32Array(W * H);
    for (let y = 0; y < H; y++) {
      const fy = clamp((y + .5) / B - .5, 0, bh - 1), y0 = fy | 0, y1 = Math.min(bh - 1, y0 + 1), ty = fy - y0;
      for (let x = 0; x < W; x++) {
        const fx = clamp((x + .5) / B - .5, 0, bw - 1), x0 = fx | 0, x1 = Math.min(bw - 1, x0 + 1), tx = fx - x0;
        const b = (sm[y0 * bw + x0] * (1 - tx) + sm[y0 * bw + x1] * tx) * (1 - ty) + (sm[y1 * bw + x0] * (1 - tx) + sm[y1 * bw + x1] * tx) * ty;
        const q = clamp(1 - g[y * W + x] / Math.max(b, 20), 0, 1); v[y * W + x] = q;
      }
    }
    return setLevel({ v, W, H });
  }
  function setLevel(I) { // half as dark as the darkest eighth of the ink
    const dh = new Uint32Array(101); let tot = 0, q = 0, k = 100; for (const x of I.v) if (x > .15) { dh[(x * 100) | 0]++; tot++; }
    while (k > 15 && (q += dh[k]) < tot * .12) k--; I.level = clamp(k / 100 * .5, .13, .6); return I;
  }
  function even(I) { // faint pencil beside a dark pen: bring each part of the page up to the strength of the rest
    const { v, W, H } = I, T = Math.max(40, Math.round(Math.max(W, H) / 16)), w = Math.ceil(W / T), h = Math.ceil(H / T), s = new Float32Array(w * h), G = I.level * 2;
    for (let b = 0; b < h; b++) for (let a = 0; a < w; a++) {
      const n = new Uint32Array(101); let tot = 0; for (let y = b * T; y < Math.min(H, b * T + T); y++) for (let x = a * T; x < Math.min(W, a * T + T); x++) { const q = v[y * W + x]; if (q > .11) { n[q * 100 | 0]++; tot++; } }
      if (tot < T * T * .004) continue; let k = 100, q = 0; while (k > 11 && (q += n[k]) < tot * .12) k--; s[b * w + a] = k / 100;
    }
    const g = s.map((_, i) => { const x = i % w, y = i / w | 0; let m = 0; for (let j = -1; j < 2; j++) for (let k = -1; k < 2; k++) if (x + k >= 0 && x + k < w && y + j >= 0 && y + j < h) m = Math.max(m, s[(y + j) * w + x + k] * (j ? .8 : 1)); return m ? clamp(G / m, 1, 2.4) : 1; });
    if (g.every(q => q < 1.15)) return;
    for (let y = 0; y < H; y++) { const fy = clamp((y + .5) / T - .5, 0, h - 1), y0 = fy | 0, y1 = Math.min(h - 1, y0 + 1), ty = fy - y0; for (let x = 0; x < W; x++) { const k = y * W + x; if (v[k] < .02) continue; const fx = clamp((x + .5) / T - .5, 0, w - 1), x0 = fx | 0, x1 = Math.min(w - 1, x0 + 1), tx = fx - x0; v[k] = Math.min(1, v[k] * ((g[y0 * w + x0] * (1 - tx) + g[y0 * w + x1] * tx) * (1 - ty) + (g[y1 * w + x0] * (1 - tx) + g[y1 * w + x1] * tx) * ty)); } }
  }
  function skew(I) {
    const pts = []; for (let y = 0; y < I.H; y += 3) for (let x = 0; x < I.W; x += 3) if (I.v[y * I.W + x] > I.level) pts.push([x, y]);
    if (pts.length < 40) return 0;
    const st = Math.max(1, Math.floor(pts.length / 15000)); let best = 0, bv = -1;
    for (let a = -10; a <= 10; a += .5) {
      const s = Math.sin(a * Math.PI / 180), c = Math.cos(a * Math.PI / 180), h = new Map();
      for (let i = 0; i < pts.length; i += st) { const k = Math.round((pts[i][1] * c - pts[i][0] * s) / 4); h.set(k, (h.get(k) || 0) + 1); }
      let e = 0; h.forEach(n => e += n * n); e *= 1 - Math.abs(a) * .004;
      if (e > bv) { bv = e; best = a; }
    }
    return best;
  }
  function rotate(cv, deg) {
    const r = deg * Math.PI / 180, s = Math.abs(Math.sin(r)), c = Math.abs(Math.cos(r));
    const o = mk(Math.round(cv.width * c + cv.height * s), Math.round(cv.width * s + cv.height * c)), x = o.getContext('2d', { willReadFrequently: true });
    const p = cv.getContext('2d').getImageData(cv.width >> 1, 2, 1, 1).data;
    x.fillStyle = `rgb(${p[0]},${p[1]},${p[2]})`; x.fillRect(0, 0, o.width, o.height);
    x.translate(o.width / 2, o.height / 2); x.rotate(r); x.drawImage(cv, -cv.width / 2, -cv.height / 2);
    return o;
  }
  // Long thin horizontal runs are printed lines. Keep the parts where a pen stroke crosses.
  function ruled(I) {
    const { v, W, H, level } = I, min = Math.max(70, W / 14), kill = [], lv = level * .6;
    let len = 0;
    for (let y = 0; y < H; y++) for (let x = 0; x < W;) {
      if (v[y * W + x] < lv) { x++; continue; }
      const s = x; let gap = 0, e = x;
      while (x < W && gap < 5) { if (v[y * W + x] >= lv) { e = x + 1; gap = 0; } else gap++; x++; }
      x = e; if (x - s >= min) { kill.push([y, s, x]); len += x - s; }
    }
    return { kill, on: len > W * 3 };
  }
  function erase(I, kill) {
    const { v, W, H } = I, m = new Uint8Array(W * H), lv = I.level;
    for (const [y, a, b] of kill) for (let x = a; x < b; x++) m[y * W + x] = 1;
    const T = Math.max(3, Math.round(W / 220));
    for (const [y, a, b] of kill) for (let x = a; x < b; x++) {
      let u = y, d = y; while (u >= 0 && m[u * W + x]) u--; while (d < H && m[d * W + x]) d++;
      if (d - u - 1 > T * 2) continue;
      const up = u - 2 >= 0 && v[(u - 2) * W + x] > lv, dn = d + 2 < H && v[(d + 2) * W + x] > lv;
      if (!(up && dn)) for (let k = Math.max(0, u - (up ? 0 : 1)); k <= Math.min(H - 1, d + (dn ? 0 : 1)); k++) if (m[k * W + x] || v[k * W + x] < lv * 1.4) v[k * W + x] *= .001;
    }
  }

  // ---- ink map to pieces ----
  function pieces(I) {
    const { v, W, H, level } = I, lab = new Int32Array(W * H), comps = [null], st = new Int32Array(W * H);
    for (let i = 0; i < v.length; i++) {
      if (lab[i] || v[i] < level) continue;
      const id = comps.length; let n = 0, sum = 0, sp = 0, x0 = W, y0 = H, x1 = 0, y1 = 0; st[sp++] = i; lab[i] = id;
      while (sp) {
        const p = st[--sp], x = p % W, y = (p / W) | 0; n++; sum += v[p];
        if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
        for (let j = -1; j < 2; j++) for (let k = -1; k < 2; k++) {
          const X = x + k, Y = y + j; if (X < 0 || Y < 0 || X >= W || Y >= H) continue;
          const q = Y * W + X; if (!lab[q] && v[q] >= level) { lab[q] = id; st[sp++] = q; }
        }
      }
      comps.push({ id, n, dark: sum / n, x0, y0, x1: x1 + 1, y1: y1 + 1 });
    }
    let C = comps.filter(c => c && c.n > 8 && c.dark > level * 1.2 && !(c.x0 < 2 || c.y0 < 2 || c.x1 > W - 2 || c.y1 > H - 2) && c.x1 - c.x0 < W * .5 && c.y1 - c.y0 < H * .5);
    const hs = C.filter(c => c.n > 30).map(c => Math.max(c.y1 - c.y0, (c.x1 - c.x0) * .6)).sort((a, b) => a - b);
    // typical letter height, weighted towards the bigger marks so that specks do not count
    let tot = hs.reduce((a, b) => a + b, 0), acc = 0, U = hs[0] || 20; for (const h of hs) { acc += h; if (acc >= tot * .45) { U = h; break; } }
    C = C.filter(c => c.n > U * U * .004 && Math.max(c.x1 - c.x0, c.y1 - c.y0) > U * .07 && c.y1 - c.y0 < U * 6);
    const big = C.filter(c => c.y1 - c.y0 > U * .45).sort((a, b) => a.x0 - b.x0), lines = [];
    for (const c of big) {
      let best = null, bo = .3;
      for (const L of lines) {
        const r = L.slice(-4), t = med(r.map(q => q.y0)), b = med(r.map(q => q.y1)), o = (Math.min(b, c.y1) - Math.max(t, c.y0)) / Math.min(b - t, c.y1 - c.y0);
        if (o > bo) { bo = o; best = L; }
      }
      best ? best.push(c) : lines.push([c]);
    }
    const mid = L => med(L.map(c => (c.y0 + c.y1) / 2)); lines.sort((a, b) => mid(a) - mid(b));
    // one row can come out as two when its marks sit high and low, like ! ? ' and , ; (
    const same = (a, b) => {
      if (mid(b) - mid(a) < U * .85) return true;
      const t = L => Math.min(...L.map(c => c.y0)), e = L => Math.max(...L.map(c => c.y1));
      return Math.min(a.length, b.length) < 5 && Math.min(e(a), e(b)) - Math.max(t(a), t(b)) > .5 * Math.min(e(a) - t(a), e(b) - t(b));
    };
    for (let i = 1; i < lines.length; i++) if (same(lines[i - 1], lines[i])) { lines[i - 1].push(...lines[i]); lines.splice(i, 1); i--; }
    for (const c of C) if (!big.includes(c)) {
      const y = (c.y0 + c.y1) / 2, x = (c.x0 + c.x1) / 2; let best = null, bd = U * 1.6;
      for (const L of lines) {
        const near = [...L].sort((a, b) => Math.abs(a.x0 - x) - Math.abs(b.x0 - x)).slice(0, 5), t = Math.min(...near.map(q => q.y0)), b = med(near.map(q => q.y1));
        const d = y < t ? t - y : y > b ? (y - b) * 1.3 : 0; if (d < bd) { bd = d; best = L; }
      }
      if (best) best.push(c); else if (c.n > U * U * .02) lines.push([c]);
    }
    lines.sort((a, b) => mid(a) - mid(b));
    const boxes = [];
    lines.forEach((L, line) => {
      let b = L.map(c => ({ ids: [c.id], n: c.n, x0: c.x0, y0: c.y0, x1: c.x1, y1: c.y1, line, ch: '' }));
      for (let again = true; again;) {
        again = false; b.sort((p, q) => p.x0 - q.x0);
        out: for (let i = 0; i < b.length; i++) for (let j = i + 1; j < Math.min(b.length, i + 5); j++) {
          const p = b[i], q = b[j], o = Math.min(p.x1, q.x1) - Math.max(p.x0, q.x0), s = Math.min(p.x1 - p.x0, q.x1 - q.x0);
          const sm = p.n < q.n ? p : q, bg = sm === p ? q : p, dot = sm.y1 <= bg.y0 + U * .12 && sm.y1 - sm.y0 < U * .5 && bg.x1 - bg.x0 < U * .75;
          const gap = Math.max(p.y0, q.y0) - Math.min(p.y1, q.y1);
          if (gap < U * 1.1 && (o >= s * .6 || (dot && o > -U * .22))) { b[i] = join(p, q); b.splice(j, 1); again = true; break out; }
        }
      }
      boxes.push(...b);
    });
    return { lab, boxes, U, count: lines.length, nextId: comps.length };
  }
  const join = (p, q) => ({ ids: [...p.ids, ...q.ids], n: p.n + q.n, x0: Math.min(p.x0, q.x0), y0: Math.min(p.y0, q.y0), x1: Math.max(p.x1, q.x1), y1: Math.max(p.y1, q.y1), line: p.line, ch: p.ch || q.ch });
  function crop(I, P, b, pad) {
    const w = b.x1 - b.x0 + pad * 2, h = b.y1 - b.y0 + pad * 2, o = new Float32Array(w * h), ok = new Set(b.ids);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const X = b.x0 - pad + x, Y = b.y0 - pad + y; if (X < 0 || Y < 0 || X >= I.W || Y >= I.H) continue;
      const k = Y * I.W + X, l = P.lab[k]; if (!l || ok.has(l)) o[y * w + x] = l ? I.v[k] : Math.min(I.v[k], I.level * .98);
    }
    return { v: o, w, h };
  }
  function split(I, P, b, fr, lo = .2, hi = .8) { // cut a piece at its thinnest column near fr
    const w = b.x1 - b.x0, ok = new Set(b.ids); let best = -1, bv = 1e9;
    for (let x = Math.round(w * lo); x < w * hi; x++) {
      let n = 0; for (let y = b.y0; y < b.y1; y++) if (ok.has(P.lab[y * I.W + b.x0 + x])) n++;
      const s = n + Math.abs(x / w - fr) * (b.y1 - b.y0) * .3; if (s < bv) { bv = s; best = x; }
    }
    if (best < 1) return null;
    P.ready = null; const cut = b.x0 + best, id = P.nextId++, L = [], R = [], A = { ids: b.ids, n: 0, x0: 1e9, y0: 1e9, x1: 0, y1: 0, line: b.line, ch: '' }, B = { ...A, ids: [id] };
    for (let y = b.y0; y < b.y1; y++) for (let x = b.x0; x < b.x1; x++) {
      const k = y * I.W + x; if (!ok.has(P.lab[k])) continue;
      const t = x < cut ? A : B; if (t === B) P.lab[k] = id;
      t.n++; t.x0 = Math.min(t.x0, x); t.x1 = Math.max(t.x1, x + 1); t.y0 = Math.min(t.y0, y); t.y1 = Math.max(t.y1, y + 1);
    }
    return A.n && B.n ? [A, B] : null;
  }

  // ---- match pieces to known text ----
  // Per-line scale and baseline, from what each labelled letter should look like
  function metrics(boxes, R) {
    const all = [], per = {};
    for (const b of boxes) if (b.ch && [...b.ch].every(c => R[c])) {
      const r = [...b.ch].map(c => R[c]), t = Math.min(...r.map(q => q.t)), m = Math.max(...r.map(q => q.b));
      if (m - t > 250) { const e = { b, t, m, u: (b.y1 - b.y0) / (m - t) }; all.push(e); (per[b.line] ||= []).push(e); }
    }
    const u = med(all.map(e => e.u)) || .1, line = {};
    for (const l in per) {
      const uL = per[l].length > 5 ? clamp(med(per[l].map(e => e.u)), u * .75, u * 1.3) : u;
      const p = per[l].map(e => [(e.b.x0 + e.b.x1) / 2, e.b.y1 - e.m * uL]);
      const s = []; if (p.length > 5) for (let i = 0; i < p.length; i++) for (let j = i + 1; j < p.length; j++) if (p[j][0] - p[i][0] > 60 * uL * 10) s.push((p[j][1] - p[i][1]) / (p[j][0] - p[i][0]));
      const k = s.length > 5 ? clamp(med(s), -.12, .12) : 0;
      line[l] = { u: uL, k, c: med(p.map(q => q[1] - k * q[0])) };
    }
    return { u, line, base: b => { const L = line[b.line]; return L ? L.c + L.k * (b.x0 + b.x1) / 2 : b.y1; }, unit: b => line[b.line]?.u || u };
  }

  // ---- pieces to letters ----
  // Every row is cut into small parts wherever a letter could end. The reader (reader.js) says what each part, or a few parts side
  // by side, could be, and the best way through the whole row wins.
  const TALL = () => Reader.tall;
  function fit(list, P) { // height of a small letter and the line it stands on, per row, from marks we are fairly sure of
    const e = []; for (const { b, c, w } of list) { const t = TALL()[c]; if (t && t[1] - t[0] > .7) e.push({ b, w, xh: (b.y1 - b.y0) / (t[1] - t[0]), t }); }
    const xh = e.length > 2 ? med(e.map(q => q.xh)) : P.U * .62, line = {}, ks = []; const by = {}; e.forEach(q => (by[q.b.line] ||= []).push(q));
    for (const l in by) { const p = by[l].map(q => [(q.b.x0 + q.b.x1) / 2, q.b.y1 - q.t[1] * xh]); for (let i = 0; i < p.length; i++) for (let j = i + 1; j < p.length; j++) if (Math.abs(p[j][0] - p[i][0]) > xh * 5) ks.push((p[j][1] - p[i][1]) / (p[j][0] - p[i][0])); }
    const k0 = ks.length > 8 ? clamp(med(ks), -.12, .12) : 0;
    for (const l in by) {
      const q = by[l], X = q.length > 5 ? clamp(med(q.map(a => a.xh)), xh * .8, xh * 1.25) : xh, p = q.map(a => [(a.b.x0 + a.b.x1) / 2, a.b.y1 - a.t[1] * X]), s = [];
      for (let i = 0; i < p.length; i++) for (let j = i + 1; j < p.length; j++) if (Math.abs(p[j][0] - p[i][0]) > xh * 5) s.push((p[j][1] - p[i][1]) / (p[j][0] - p[i][0]));
      const k = s.length > 12 ? clamp(med(s), k0 - .04, k0 + .04) : k0; if (q.length > 1) line[l] = { xh: X, k, c: med(p.map(a => a[1] - k * a[0])) };
    }
    for (const b of P.boxes) if (!line[b.line]) { const B = P.boxes.filter(q => q.line === b.line && q.y1 - q.y0 > xh * .6); line[b.line] = { xh, k: k0, c: med((B.length ? B : [b]).map(q => q.y1 - k0 * (q.x0 + q.x1) / 2)) }; }
    return { xh, line };
  }
  function look(I, P, b, F) { // what the reader makes of one mark
    const c = crop(I, P, b, 0), L = F?.line[b.line], v = Reader.patch(c.v, c.w, c.h, I.level); if (!L) return Reader.run(v, null);
    const y = L.c + L.k * (b.x0 + b.x1) / 2; return Reader.run(v, [(b.y0 - y) / L.xh, (b.y1 - y) / L.xh, (b.x1 - b.x0) / L.xh]);
  }
  function penWidth(I, P) { let n = 0, e = 0; const { W, H } = I, l = P.lab; for (let y = 1; y < H - 1; y += 2) for (let x = 1; x < W - 1; x++) { const k = y * W + x; if (l[k]) { n++; if (!l[k - 1] || !l[k + 1] || !l[k - W] || !l[k + W]) e++; } } return e ? Math.max(1.5, 2 * n / e) : 3; }
  function lean(I, P, xh) { // how far the writing leans, as x per y: the lean that gives the clearest gaps between strokes
    const { W } = I, pts = []; for (const b of P.boxes) if (b.y1 - b.y0 > xh * 1.2) for (let y = b.y0; y < b.y1; y += 2) for (let x = b.x0; x < b.x1; x += 2) if (P.lab[y * W + x]) pts.push(x, y - b.y1);
    if (pts.length < 400) return 0; let best = 0, bv = -1; const st = 2 * Math.max(1, Math.floor(pts.length / 24000));
    for (let s = -.5; s <= .81; s += .1) { const h = new Map(); for (let i = 0; i < pts.length; i += st) { const k = Math.round((pts[i] + pts[i + 1] * s) / 3); h.set(k, (h.get(k) || 0) + 1); } let e = 0; h.forEach(n => e += n * n); e *= 1 - Math.abs(s - .1) * .05; if (e > bv) { bv = e; best = s; } }
    return best;
  }
  function chop(I, P, b, xh, pen, s) { // one mark to parts, cut where the ink is thin
    const { W } = I, ok = new Set(b.ids), h = b.y1 - b.y0, off = Math.ceil(Math.abs(s) * h) + 1, w = b.x1 - b.x0 + off * 2, n = new Float32Array(w), X = (x, y) => Math.round(x - b.x0 + (y - b.y1) * s) + off;
    if (b.x1 - b.x0 < xh * .5) return [{ ...b }];
    for (let y = b.y0; y < b.y1; y++) for (let x = b.x0; x < b.x1; x++) if (ok.has(P.lab[y * W + x])) n[X(x, y)] += Math.min(1, I.v[y * W + x] / I.level / 1.8);
    let lo = n.findIndex(q => q), hi = w - 1; while (hi > lo && !n[hi]) hi--; const m = n.map((q, i) => (q * 2 + (n[i - 1] || 0) + (n[i + 1] || 0)) / 4), cand = [];
    for (let i = lo + Math.round(xh * .16); i < hi - xh * .16; i++) if (m[i] < pen * Reader.tune.thin + 1) { let r = 0; for (let j = -Math.ceil(xh * .12); j <= xh * .12; j++) if ((m[i + j] ?? 0) < m[i]) r++; if (r < 2) cand.push([m[i], i]); }
    cand.sort((a, q) => a[0] - q[0]); const cut = []; for (const [, i] of cand) if (cut.every(c => Math.abs(c - i) > xh * Reader.tune.near)) cut.push(i);
    if (!cut.length) return [{ ...b }]; cut.sort((a, q) => a - q);
    const parts = [...cut, 0].map((_, i) => ({ ids: [P.nextId++], n: 0, x0: 1e9, y0: 1e9, x1: 0, y1: 0, line: b.line, ch: '' }));
    b.ids = parts.map(p => p.ids[0]);
    for (let y = b.y0; y < b.y1; y++) for (let x = b.x0; x < b.x1; x++) {
      const k = y * W + x; if (!ok.has(P.lab[k])) continue; const c = X(x, y); let i = 0; while (i < cut.length && c >= cut[i]) i++;
      const t = parts[i]; P.lab[k] = t.ids[0]; t.n++; t.x0 = Math.min(t.x0, x); t.x1 = Math.max(t.x1, x + 1); t.y0 = Math.min(t.y0, y); t.y1 = Math.max(t.y1, y + 1);
    }
    return parts.filter(p => p.n);
  }
  function prepare(I, P, apart) { // rows of parts, with a memory of what the reader said about each group of them
    if (P.ready && P.ready.apart === apart) return P.ready;
    const sure = list => list.map(([b, o]) => { let m = 0; o.forEach((v, i) => { if (v > o[m]) m = i; }); return { b, c: Reader.ALL[m], w: Math.exp(o[m]) }; }).filter(q => q.c && q.w > .45);
    let F = fit(sure(P.boxes.map(b => [b, look(I, P, b, null)])), P); F = fit(sure(P.boxes.map(b => [b, look(I, P, b, F)])), P);
    // Quotes and dots can come out as a row of their own, just above or below the row they belong to
    let moved = false; for (const l of new Set(P.boxes.map(b => b.line))) {
      const S = P.boxes.filter(b => b.line === l), X = F.xh; if (S.length > 5 || S.some(b => b.y1 - b.y0 > X * .9)) continue; let to = null, bd = 1e9;
      for (const m in F.line) if (+m !== l) {
        const L = F.line[m], d = S.map(b => ((b.y0 + b.y1) / 2 - L.c - L.k * (b.x0 + b.x1) / 2) / L.xh), O = P.boxes.filter(b => b.line === +m && b.y1 - b.y0 > X * .9);
        if (O.length && d.every(v => v > -2 && v < .45) && S.every(b => O.every(o => Math.min(o.x1, b.x1) - Math.max(o.x0, b.x0) < X * .2))) { const c = Math.abs(med(d) + .75); if (c < bd) { bd = c; to = +m; } }
      }
      if (to !== null) { S.forEach(b => { b.line = to; }); moved = true; }
    }
    if (moved) F = fit(sure(P.boxes.map(b => [b, look(I, P, b, F)])), P);
    const pen = penWidth(I, P), s = apart ? 0 : lean(I, P, F.xh), rows = [...new Set(P.boxes.map(b => b.line))].map(l => {
      const B = P.boxes.filter(b => b.line === l); return B.flatMap(b => apart && b.x1 - b.x0 < F.xh * 1.4 ? [{ ...b }] : chop(I, P, b, F.xh, pen, s)).sort((a, b) => a.x0 + a.x1 - b.x0 - b.x1);
    }), mem = rows.map(() => new Map());
    const seg = (r, i, k) => { // parts i to i+k-1 of row r as one letter, or null when they are too far apart
      const key = i * 8 + k; if (mem[r].has(key)) return mem[r].get(key); const B = rows[r].slice(i, i + k); let b = null;
      if (k === 1) b = { ...B[0], ids: [...B[0].ids] };
      else { const p = seg(r, i, k - 1), q = B[k - 1]; if (p && q.x0 - p.b.x1 < F.xh * .5 && Math.max(p.b.x1, q.x1) - Math.min(p.b.x0, q.x0) < F.xh * 3.2) b = join(p.b, q); }
      const o = b && { b, get p() { const v = look(I, P, b, F); Object.defineProperty(o, 'p', { value: v }); return v; } }; mem[r].set(key, o); return o;
    };
    return P.ready = { F, rows, seg, apart };
  }
  // A whole row as one long picture for the word reader: small letters 16 px high, standing on px 38 of 56
  function strip(I, P, R, L) {
    const pad = 10, H = 56, BASE = 38, u = L.xh / 16, x0 = Math.min(...R.map(b => b.x0)), x1 = Math.max(...R.map(b => b.x1)), w = Math.ceil((x1 - x0) / u) + pad * 2;
    const ok = new Set(R.flatMap(b => b.ids)), { W, v, level } = I, m = 1 / (2 * level), at = (x, y) => { if (x < 0 || y < 0 || x >= W || y >= I.H) return 0; const k = y * W + x, l = P.lab[k]; if (l) return ok.has(l) ? Math.min(1, v[k] * m) : 0; if (v[k] < level * .3 || v[k] >= level) return 0; for (const d of [-1, 1, -W, W, -W - 1, 1 - W, W - 1, W + 1]) if (ok.has(P.lab[k + d])) return v[k] * m; return 0; }; // (the soft edge of a mark, but not specks or the edges of other rows)
    const X = i => x0 + (i - pad) * u, o = new Float32Array(w * H), y0 = Math.floor(Math.min(L.c + L.k * x0, L.c + L.k * x1) - BASE * u) - 1, h = Math.ceil(H * u + Math.abs(L.k * (x1 - x0))) + 3, row = new Float32Array(w * h);
    for (let y = 0; y < h; y++) for (let i = 0; i < w; i++) { const s = X(i), e = s + u; let a = 0; for (let x = Math.floor(s); x < e; x++) a += at(x, y0 + y) * (Math.min(e, x + 1) - Math.max(s, x)); row[y * w + i] = a / u; }
    for (let i = 0; i < w; i++) { const b = L.c + L.k * X(i) - y0; for (let j = 0; j < H; j++) { const s = b + (j - BASE) * u, e = s + u; let a = 0; for (let y = Math.max(0, Math.floor(s)); y < e && y < h; y++) a += row[y * w + i] * (Math.min(e, y + 1) - Math.max(s, y)); o[j * w + i] = a / u; } }
    return { v: o, w, h: H, to: x => (x - x0) / u + pad };
  }
  const KMAX = 6, twin = c => { const f = c === c.toLowerCase() ? c.toUpperCase() : c.toLowerCase(); return f !== c ? [f, ...{ S: ['5'], Z: ['2'], O: ['0'], I: ['1'], l: ['1'] }[c] || []] : { 0: ['O', 'o'], 1: ['l', 'I', '/'], 2: ['Z', 'z'], 5: ['S', 's'], 9: ['g', 'q'], '/': ['1', 'l'], "'": [','], ',': ["'"], '(': ['C', 'c'] }[c] || []; };
  const heavy = k => 1 + (k - 1) * Reader.tune.k; // a letter made of many parts counts for more, or big wrong letters would win
  const junk = (P, b) => b.n < P.U * P.U * .03 ? 1.5 : Reader.tune.skip;
  // The text is known: walk along it and the parts together
  function align(I, P, text) {
    const T = [...text].filter(c => c.trim()), apart = text.split('\n').filter(l => l.trim()).every(l => l.trim().split(/\s+/).every(w => [...w].length === 1));
    if (!T.length || !P.boxes.length) return P.boxes; P.boxes.forEach(b => { b.ch = ''; });
    const ready = prepare(I, P, apart); return P.boxes = tidy(walk(P, ready, ready.rows.map((_, r) => r), T));
  }
  // Rows `use` against the letters T. `near(j, box)` adds a cost when we also know roughly where letter j should be.
  function walk(P, { rows, seg }, use, T, near) {
    const m = T.length, A = [], IX = Reader.IX; use.forEach(r => rows[r].forEach((_, i) => A.push([r, i]))); const n = A.length;
    const [D, K] = [() => new Float64Array(m + 1).fill(1e9), () => new Array(m + 1)].map(f => [0, 1].map(() => Array.from({ length: n + 1 }, f))); D[0][0][0] = 0; // (the second of each: in a stretch of text nobody wrote. Starting one costs, going on is cheap, so one long stretch beats many short ones)
    const cost = (s, c) => { if (!(c in IX)) return 3; let q = Math.exp(s.p[IX[c]]); for (const t of twin(c)) q += .25 * Math.exp(s.p[IX[t]]); return Math.min(7, -Math.log(q + 1e-4)); };
    for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) for (const g of [0, 1]) {
      const d = D[g][i][j]; if (d > 1e8) continue; const put = (a, b, c, z = 0) => { if (d + c < D[z][a][b]) { D[z][a][b] = d + c; K[z][a][b] = [i, j, g]; } };
      if (j < m) put(i, j + 1, g ? Reader.tune.on : Reader.tune.open, 1); if (i >= n) continue; const [r, x] = A[i]; put(i + 1, j, junk(P, rows[r][x]), g);
      if (j < m) for (let k = 1; k <= KMAX && x + k <= rows[r].length; k++) { const s = seg(r, x, k); if (!s) break; put(i + k, j + 1, cost(s, T[j]) * heavy(k) + (near ? near(j, s.b) : 0)); }
    }
    const out = []; let i = n, j = m, g = +(D[1][n][m] < D[0][n][m]);
    while (i || j) { const [a, b, was] = K[g][i][j]; if (i > a) { const [r, x] = A[a], s = seg(r, x, i - a); out.unshift(j > b ? { ...s.b, ch: T[b], e: cost(s, T[b]), j: b } : { ...s.b, ch: '', e: 0 }); } i = a; j = b; g = was; }
    return out;
  }
  const tidy = B => { B.sort((a, b) => a.line - b.line || a.x0 - b.x0); return B; };
  // The text is not known: read it. English spelling helps to choose between letters that look alike.
  function guess(I, P, apart = false) {
    if (!P.boxes.length) return { text: '', boxes: [] }; const { F, rows, seg } = prepare(I, P, apart), lines = [], all = [], { next, low, ALL, JUNK, tune } = Reader;
    const lm = apart ? 0 : tune.lm;
    if (!apart && typeof Words !== 'undefined') { // whole words: the word reader says what is there and where, then each letter is matched to its marks
      rows.forEach((R, r) => {
        const L = F.line[R[0].line], s = strip(I, P, R, L), q = Words.read(s), at = q.at.filter(a => a.c.trim()), ok = at.some(a => /[a-z0-9]/i.test(a.c) && a.p > -.7), T = ok ? at.map(a => a.c) : []; if (ok) lines.push(q.text); // (a row of table edge or printed line has no sure letter in it)
        const near = (j, b) => { const c = s.to((b.x0 + b.x1) / 2) / 16, a = at[j].t0 / 4, e = (at[j].t1 + 1) / 4; return 3 * Math.min(2, Math.max(0, a - c - .25, c - e - .25)); };
        const B = T.length ? walk(P, { rows, seg }, [r], T, near) : R.map(b => ({ ...b, ch: '', e: 0 })); for (const b of B) if (b.ch) b.e = Math.max(b.e, -at[b.j].p); all.push(...B);
      });
      return { text: lines.join('\n'), boxes: tidy(all) };
    }
    rows.forEach((R, r) => {
      const n = R.length, xh = F.line[R[0].line].xh, gaps = []; for (let i = 1; i < n; i++) gaps.push(Math.max(0, R[i].x0 - Math.max(...R.slice(Math.max(0, i - 4), i).map(q => q.x1))) / xh);
      const g = gaps.filter(v => v > .08).sort((a, b) => a - b); let T = .6, bv = -1; // where small gaps end and spaces begin
      for (let i = 1; i < g.length; i++) { const A = g.slice(0, i), B = g.slice(i), ma = A.reduce((a, b) => a + b, 0) / A.length, mb = B.reduce((a, b) => a + b, 0) / B.length, v = A.length * B.length * (mb - ma) ** 2; if (v > bv) { bv = v; T = (g[i - 1] + g[i]) / 2; } }
      T = clamp(T, .4, 1);
      const beam = Array.from({ length: n + 1 }, () => new Map()); beam[0].set('', { s: 0, a: 0, b: 0, up: 1, from: null });
      const add = (i, h) => { const k = h.a + ' ' + h.b + ' ' + h.up, o = beam[i].get(k); if (!o || h.s < o.s) beam[i].set(k, h); };
      for (let i = 0; i < n; i++) {
        const H = [...beam[i].values()].sort((a, b) => a.s - b.s).slice(0, tune.beam), gap = i ? gaps[i - 1] : 0; if (!H.length) continue;
        for (const h of H) add(i + 1, { ...h, s: h.s + junk(P, R[i]) * 1.6, from: h, seg: null, gap: Math.max(h.gap || 0, i ? gap : 0) });
        for (let k = 1; k <= KMAX && i + k <= n; k++) {
          const s = seg(r, i, k); if (!s) break; const o = s.p, top = []; for (let c = 0; c < JUNK; c++) if (o[c] > -7) top.push(c); top.sort((a, b) => o[b] - o[a]); top.length = Math.min(top.length, 8);
          for (const h of H) {
            const G = Math.max(gap, h.seg === null ? h.gap || 0 : 0), z = (G - T) / .12, sp = Math.log(1 + Math.exp(-z)), no = Math.log(1 + Math.exp(z));
            for (const c of top) {
              const ch = ALL[c], l = low(ch), isUp = ch >= 'A' && ch <= 'Z', E = -o[c] * heavy(k), odd = lm ? (/[@$%+=/*#]/.test(ch) ? 2.5 : 0) : 0;
              const go = (space, a, b, first, cost) => add(i + k, { s: h.s + E + odd + cost + lm * next(a, b, l) + (lm ? (isUp ? first ? 1.2 : h.up === 2 ? .8 : 3.2 : /[a-z]/.test(ch) && h.up === 2 && !first ? .7 : 0) : 0), a: b, b: l, up: isUp ? 2 : 0, from: h, seg: s, ch, c, space });
              if (h.from) { go(true, h.b, 0, true, sp + lm * next(h.a, h.b, 0)); go(false, h.a, h.b, false, no); } else go(false, 0, 0, true, 0);
            }
          }
        }
      }
      let h = [...beam[n].values()].sort((a, b) => a.s - b.s)[0], t = ''; const B = [];
      while (h?.from) { if (h.seg) { t = (h.space ? ' ' : '') + h.ch + t; B.unshift({ ...h.seg.b, ch: h.ch, e: -h.seg.p[h.c] }); } h = h.from; }
      if (t) lines.push(t.trim()); const used = new Set(B.flatMap(b => b.ids)); for (const b of R) if (!b.ids.some(q => used.has(q))) B.push({ ...b, ch: '', e: 0 }); all.push(...B);
    });
    return { text: lines.join('\n'), boxes: tidy(all) };
  }

  function glyph(I, P, b, M) {
    const c = crop(I, P, b, 3); let { v, w, h } = c;
    const s = new Float32Array(w * h); // a light blur takes out the pixel steps and camera noise
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      let a = 0, n = 0; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const X = x + i, Y = y + j, k = (i ? 1 : 2) * (j ? 1 : 2); n += k; if (X >= 0 && Y >= 0 && X < w && Y < h) a += v[Y * w + X] * k; }
      s[y * w + x] = a / n;
    }
    const k = trace(s, w, h, I.level * .85); if (!k.length) return null;
    return shape(k, M.base(b) - b.y0 + 3, M.unit(b));
  }
  function read(cv, opt = {}) { // photo to pieces, straightened
    const maps = [], put = c => { const m = Math.max(c.width, c.height); if (m <= MAX && m > 1400) return c; const k = Math.min(2, MAX / m), o = mk(Math.round(c.width * k), Math.round(c.height * k)); o.getContext('2d', { willReadFrequently: true }).drawImage(c, 0, 0, o.width, o.height); maps.push((x, y) => [x * k, y * k]); return o; };
    if (!opt.straight) {
      const p = paper(put(cv)); maps.length = 0;
      if (p) {
        const m = Math.max(cv.width, cv.height), k = m <= MAX && m > 1400 ? 1 : 1 / Math.min(2, MAX / m);
        if (p.quad) { const f = flatten(cv, p.quad.map(q => q.map(v => v * k)), MAX); cv = f.cv; maps.push(f.map); }
        else { // not a clean four-sided sheet: blank out what is around it
          cv = put(cv); const o = mk(cv.width, cv.height), x = o.getContext('2d', { willReadFrequently: true }), t = new Path2D(); x.drawImage(cv, 0, 0); p.hull.forEach(([a, b], i) => i ? t.lineTo(a, b) : t.moveTo(a, b)); t.closePath(); o.keep = t; cv = o;
        }
      } else cv = put(cv);
      const keep = cv.keep, I0 = ink(cv); mask(I0, keep, cv); const a = skew(I0);
      if (Math.abs(a) >= .5) { const w = cv.width / 2, h = cv.height / 2, r = -a * Math.PI / 180, s = Math.sin(r), c = Math.cos(r); cv = rotate(cv, -a); const w2 = cv.width / 2, h2 = cv.height / 2; maps.push((x, y) => [(x - w) * c - (y - h) * s + w2, (x - w) * s + (y - h) * c + h2]); const k = new Path2D(), all = new Path2D(); all.rect(0, 0, w * 2, h * 2); k.addPath(keep || all, new DOMMatrix([c, s, -s, c, w2 - w * c + h * s, h2 - w * s - h * c])); cv.keep = k; }
      else cv.keep = keep;
    }
    const I = ink(cv); mask(I, cv.keep, cv);
    const r = ruled(I), lines = opt.lines ?? r.on; if (lines) { erase(I, r.kill); setLevel(I); } even(I); I.level = clamp(I.level * (opt.pick || 1), .05, .9);
    return { cv, I, P: pieces(I), lines, map: (x, y) => maps.reduce((p, f) => f(...p), [x, y]) };
  }
  const MAX = 2200;
  function mask(I, keep, cv) { // no ink outside the sheet, nor right at its edge
    if (!keep) return; const m = mk(I.W, I.H), x = m.getContext('2d', { willReadFrequently: true }); x.fill(keep); x.globalCompositeOperation = 'destination-out'; x.lineWidth = Math.max(I.W, I.H) / 70; x.stroke(keep);
    const d = x.getImageData(0, 0, I.W, I.H).data; for (let i = 0; i < I.v.length; i++) if (d[i * 4 + 3] < 128) I.v[i] = 0; setLevel(I);
  }
  const outline = g => { // same curve as path(), as text for SVG
    let s = ''; const f = v => Math.round(v);
    for (const c of g.c) {
      const n = c.length / 2, X = i => c[(i % n) * 2], Y = i => c[(i % n) * 2 + 1];
      s += `M${f((X(0) + X(1)) / 2)} ${f((Y(0) + Y(1)) / 2)}`;
      for (let i = 1; i <= n; i++) s += `Q${X(i)} ${Y(i)} ${f((X(i) + X(i + 1)) / 2)} ${f((Y(i) + Y(i + 1)) / 2)}`;
      s += 'Z';
    }
    return s;
  };
  return { trace, shape, box, fontHand, path, outline, refs, read, align, guess, prepare, strip, look, split, join, metrics, glyph, rotate, crop, mk };
})();
