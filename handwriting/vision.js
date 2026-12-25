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

  // ---- photo to ink map ----
  function ink(cv) {
    const W = cv.width, H = cv.height, d = cv.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, W, H).data;
    const g = new Uint8Array(W * H), hist = new Uint32Array(256);
    for (let i = 0; i < g.length; i++) { g[i] = d[i * 4] * .5 + d[i * 4 + 1] * .4 + d[i * 4 + 2] * .1; hist[g[i]]++; }
    let s = 0, m = 0; while ((s += hist[m]) < g.length / 2) m++;
    if (m < 90) for (let i = 0; i < g.length; i++) g[i] = 255 - g[i]; // light pen on dark paper
    const B = Math.max(16, Math.round(Math.max(W, H) / 60)), bw = Math.ceil(W / B), bh = Math.ceil(H / B), bg = new Float32Array(bw * bh);
    for (let by = 0; by < bh; by++) for (let bx = 0; bx < bw; bx++) {
      const h = new Uint16Array(256); let n = 0;
      for (let y = by * B; y < Math.min(H, by * B + B); y += 2) for (let x = bx * B; x < Math.min(W, bx * B + B); x += 2) { h[g[y * W + x]]++; n++; }
      let k = 255, q = 0; while (k > 0 && (q += h[k]) < n * .2) k--;
      bg[by * bw + bx] = k;
    }
    const sm = new Float32Array(bw * bh);
    for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) {
      const a = []; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const X = x + i, Y = y + j; if (X >= 0 && Y >= 0 && X < bw && Y < bh) a.push(bg[Y * bw + X]); }
      a.sort((p, q) => q - p); sm[y * bw + x] = a[Math.floor(a.length * .3)];
    }
    const v = new Float32Array(W * H), dh = new Uint32Array(101); let tot = 0;
    for (let y = 0; y < H; y++) {
      const fy = clamp((y + .5) / B - .5, 0, bh - 1), y0 = fy | 0, y1 = Math.min(bh - 1, y0 + 1), ty = fy - y0;
      for (let x = 0; x < W; x++) {
        const fx = clamp((x + .5) / B - .5, 0, bw - 1), x0 = fx | 0, x1 = Math.min(bw - 1, x0 + 1), tx = fx - x0;
        const b = (sm[y0 * bw + x0] * (1 - tx) + sm[y0 * bw + x1] * tx) * (1 - ty) + (sm[y1 * bw + x0] * (1 - tx) + sm[y1 * bw + x1] * tx) * ty;
        const q = clamp(1 - g[y * W + x] / Math.max(b, 20), 0, 1); v[y * W + x] = q;
        if (q > .15) { dh[(q * 100) | 0]++; tot++; }
      }
    }
    let q = 0, k = 100; while (k > 15 && (q += dh[k]) < tot * .12) k--;
    return { v, W, H, level: clamp(k / 100 * .5, .13, .6) };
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
    const cut = b.x0 + best, id = P.nextId++, L = [], R = [], A = { ids: b.ids, n: 0, x0: 1e9, y0: 1e9, x1: 0, y1: 0, line: b.line, ch: '' }, B = { ...A, ids: [id] };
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
  function align(I, P, text, R) {
    const rows = text.split('\n').filter(l => l.trim()), T = rows.map(l => [...l].filter(c => c.trim()));
    const apart = l => l.trim().split(/\s+/).every(w => [...w].length === 1); // letters written separately never touch
    if (!T.length || !P.boxes.length) return P.boxes;
    P.boxes.forEach(b => { b.ch = ''; });
    const flat = T.flat(), exp = flat.filter(c => R[c]).map(c => R[c].b - R[c].t);
    let u = med(P.boxes.map(b => b.y1 - b.y0)) / (med(exp) || 500);
    const lines = [...new Set(P.boxes.map(b => b.line))], byLine = l => P.boxes.filter(b => b.line === l).sort((a, b) => a.x0 - b.x0);
    const cost = (b, base, U, chs) => {
      const r = R.of(chs); if (!r) return .8;
      const bw = (b.x1 - b.x0) / U, bt = (b.y0 - base) / U, bb = (b.y1 - base) / U;
      const e = Math.min(1.2, Math.abs(Math.log((bw + 60) / (r.w + 60)))) * .7 + Math.min(1.2, (Math.abs(bt - r.t) + Math.abs(bb - r.b)) / 420) * .7;
      const g = b.g ||= (() => { const c = crop(I, P, b, 0); for (let i = 0; i < c.v.length; i++) c.v[i] = c.v[i] >= I.level ? 1 : 0; return grid(c.v, c.w, c.h); })();
      let s = 0; for (let i = 0; i < g.length; i++) s += g[i] * r.g[i];
      return e + (1 - Math.max(0, s)) * .7;
    };
    const solve = (B, C, M, sep) => {
      const n = B.length, m = C.length, D = Array.from({ length: n + 1 }, () => new Float64Array(m + 1).fill(1e9)), K = Array.from({ length: n + 1 }, () => new Array(m + 1)); D[0][0] = 0;
      const J = {}; const mg = (i, k) => k === 1 ? B[i] : J[i + '_' + k] ||= B.slice(i + 1, i + k).reduce(join, B[i]);
      for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) {
        const d = D[i][j]; if (d > 1e8) continue;
        const put = (a, b, c) => { if (d + c < D[a][b]) { D[a][b] = d + c; K[a][b] = [i, j]; } };
        if (i < n) put(i + 1, j, B[i].n < P.U * P.U * .03 ? .6 : 1.25);
        if (j < m) put(i, j + 1, 1.2);
        for (let k = 1; k <= 3 && i + k <= n && j < m; k++) {
          if (k > 1 && (B[i + k - 1].line !== B[i].line || B[i + k - 1].x0 - B[i + k - 2].x1 > P.U * .45)) break;
          const b = mg(i, k), base = M.base(b), U = M.unit(b); put(i + k, j + 1, cost(b, base, U, [C[j]]) + (k - 1) * .4);
        }
        if (i < n && !sep) for (let k = 2; k <= 4 && j + k <= m; k++) put(i + 1, j + k, cost(B[i], M.base(B[i]), M.unit(B[i]), C.slice(j, j + k)) + (k - 1) * .3);
      }
      const out = []; let i = n, j = m;
      while (i || j) { const [a, b] = K[i][j]; if (i > a) { const q = { ...mg(a, i - a), ch: C.slice(b, j).join(''), e: j > b ? (D[i][j] - D[a][b]) / (j - b) : 0 }; out.unshift(q); } i = a; j = b; }
      return { out, c: D[n][m] };
    };
    let M = { unit: () => u, base: b => med(byLine(b.line).map(q => q.y1)) };
    { const c = {}; lines.forEach(l => c[l] = med(byLine(l).map(q => q.y1))); M = { unit: () => u, base: b => c[b.line] }; }
    let res;
    for (let pass = 0; pass < 3; pass++) {
      const L = lines.map(byLine), whole = L.length === T.length ? { c: 1e9 } : solve(L.flat(), flat, M, rows.every(apart));
      // pair photo rows with text rows, allowing either side to have extras
      const n = L.length, m = T.length, S = L.map(b => T.map((t, j) => solve(b, t, M, apart(rows[j]))));
      const D = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(1e9)), K = {}; D[0][0] = 0;
      for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) {
        const put = (a, b, c) => { if (D[i][j] + c < D[a][b]) { D[a][b] = D[i][j] + c; K[a + '_' + b] = [i, j]; } };
        if (i < n) put(i + 1, j, L[i].length * .9); if (j < m) put(i, j + 1, T[j].length * 1.1); if (i < n && j < m) put(i + 1, j + 1, S[i][j].c);
      }
      if (whole.c < D[n][m] - 2) res = whole.out;
      else { res = []; let i = n, j = m; while (i || j) { const [a, b] = K[i + '_' + j]; if (a < i) res.unshift(...(b < j ? S[a][b].out : L[a].map(q => ({ ...q, ch: '' })))); i = a; j = b; } }
      M = metrics(res, R);
    }
    // touching letters: cut them apart where the join is thin
    const done = [];
    const cutUp = b => {
      const c = [...b.ch]; if (c.length < 2) return done.push(b);
      const w = c.map(k => (R[k]?.w || 300) + 40), fr = w[0] / w.reduce((a, q) => a + q, 0);
      const s = split(I, P, b, fr, Math.max(.08, fr - .2), Math.min(.92, fr + .2));
      if (!s) return done.push(b);
      s[0].ch = c[0]; s[1].ch = c.slice(1).join(''); done.push(s[0]); cutUp(s[1]);
    };
    res.forEach(cutUp); done.forEach(b => delete b.g);
    return P.boxes = done;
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
    if (!opt.straight) { const a = skew(ink(cv)); if (Math.abs(a) >= .5) cv = rotate(cv, -a); }
    const I = ink(cv); I.level = clamp(I.level * (opt.pick || 1), .05, .9);
    const r = ruled(I), lines = opt.lines ?? r.on; if (lines) erase(I, r.kill);
    return { cv, I, P: pieces(I), lines };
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
  return { trace, shape, box, fontHand, path, outline, refs, read, align, split, join, metrics, glyph, rotate, crop, mk };
})();
