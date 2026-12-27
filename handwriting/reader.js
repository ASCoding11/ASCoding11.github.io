// Reads handwritten letters. A small neural network (weights in reader-data.js) says what one mark is; the rest finds the best way
// to cut a row of writing into letters. Everything runs in the page: nothing is sent anywhere.
const Reader = (() => {
  const S = 32, bytes = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  const ALL = [...READER.all], IX = Object.fromEntries(ALL.map((c, i) => [c, i])), JUNK = ALL.length;
  const tri = bytes(READER.tri), LET = ' abcdefghijklmnopqrstuvwxyz0.,\'-"', LN = LET.length;
  const net = (() => { // unpack: whole-number weights times one scale per output
    const w = new Int8Array(bytes(READER.w).buffer), f = new Float32Array(bytes(READER.f).buffer); let a = 0, b = 0;
    return READER.layers.map(l => {
      const v = new Float32Array(l.o * l.n); for (let i = 0; i < l.o; i++) for (let j = 0; j < l.n; j++) v[i * l.n + j] = w[a + i * l.n + j] * f[b + i];
      a += v.length; const bias = f.slice(b + l.o, b + 2 * l.o); b += 2 * l.o; return { ...l, w: v, b: bias };
    });
  })();
  // The heavy sums, four at a time in WebAssembly (about 5 times as quick). A browser without it uses the plain version below.
  // For each output q and place i: b[q] + the sum over t of w[q][t] * x[t][i], and nothing below 0
  const kernel = () => new WebAssembly.Instance(new WebAssembly.Module(bytes("AGFzbQEAAAABCwFgB39/f39/f38AAwIBAAUDAQAoBwkCAW0CAAFmAAAKxAIBwQICBH8FeyAGQQJ0IQYDQEEAIQcDQCAC/QkCACEMIAwhDSAMIQ4gDCEPIAAgB2ohCSABIQogBCEIA0AgCv0JAgAhCyAMIAsgCf0ABAD95gH95AEhDCANIAsgCf0ABBD95gH95AEhDSAOIAsgCf0ABCD95gH95AEhDiAPIAsgCf0ABDD95gH95AEhDyAJIAZqIQkgCkEEaiEKIAhBAWsiCA0ACyAD/QwAAAAAAAAAAAAAAAAAAAAAIAz96wH9CwQAIAP9DAAAAAAAAAAAAAAAAAAAAAAgDf3rAf0LBBAgA/0MAAAAAAAAAAAAAAAAAAAAACAO/esB/QsEICAD/QwAAAAAAAAAAAAAAAAAAAAAIA/96wH9CwQwIANBwABqIQMgB0HAAGoiByAGSQ0ACyAKIQEgAkEEaiECIAVBAWsiBQ0ACws="))).exports;
  const fast = (() => {
    try {
      const m = kernel(), F = new Float32Array(m.m.buffer); let at = 65536; // the first quarter megabyte is for the picture going through
      const conv = net.filter(l => l.t !== 'f').map(l => { F.set(l.w, at); const w = at; at += l.w.length; F.set(l.b, at); const b = at; at += l.b.length; return { w: w * 4, b: b * 4 }; });
      return { X: F.subarray(0, 32768), run: (n, T, O, mm) => { m.f(0, conv[n].w, conv[n].b, 32768 * 4, T, O, mm); return F.slice(32768, 32768 + O * mm); } };
    } catch { return null; }
  })();
  const slow = { X: new Float32Array(32768), run(n, T, O, mm) {
    const l = net[n], X = this.X, o = new Float32Array(O * mm);
    for (let q = 0, a = 0; q < O; q++, a += mm) {
      for (let i = 0; i < mm; i++) o[a + i] = l.b[q];
      for (let c = 0; c < T; c++) for (let i = 0, w = l.w[q * T + c], x = c * mm; i < mm; i++) o[a + i] += w * X[x + i];
      for (let i = a; i < a + mm; i++) if (o[i] < 0) o[i] = 0;
    }
    return o;
  } };
  function run(img, geo) { // 32 x 32 picture and where it sits on its row, to log chances for ALL and "not one letter"
    let x = img, C = 1, N = S; const sums = fast || slow, X = sums.X;
    for (const [n, l] of net.entries()) {
      if (l.t === 'f') break;
      const k = l.k, s = l.s, p = l.p, M = ((N + 2 * p - k) / s | 0) + 1, mm = M * M;
      for (let c = 0, r = 0; c < C; c++) for (let j = 0; j < k; j++) for (let i = 0; i < k; i++, r += mm) // the picture shifted to each place in the k x k window
        for (let y = 0; y < M; y++) { const Y = y * s - p + j, R = r + y * M, B = (c * N + Y) * N + i - p, in_ = Y >= 0 && Y < N; for (let z = 0; z < M; z++) { const Z = z * s - p + i; X[R + z] = in_ && Z >= 0 && Z < N ? x[B + z * s] : 0; } }
      x = sums.run(n, C * k * k, l.o, mm); C = l.o; N = M;
    }
    const full = (l, x, relu) => { const o = new Float32Array(l.o); for (let q = 0; q < l.o; q++) { let a = l.b[q]; for (let i = 0; i < l.n; i++) a += l.w[q * l.n + i] * x[i]; o[q] = relu && a < 0 ? 0 : a; } return o; };
    const [lg, lf, lo] = net.slice(-3), g = geo ? [...geo.map(v => Math.max(-4, Math.min(4, v))), 1] : [0, 0, 0, 0];
    const z = new Float32Array(x.length + lg.o); z.set(x); z.set(full(lg, g, true), x.length);
    const o = full(lo, full(lf, z, true)); let m = -1e9; for (const v of o) m = Math.max(m, v); let t = 0; for (const v of o) t += Math.exp(v - m); t = m + Math.log(t);
    return o.map(v => v - t);
  }
  // A mark cut out of the ink map, brought to 28 px on its longer side in the middle of 32 x 32
  function patch(v, w, h, level) {
    const k = 28 / Math.max(w, h), nw = Math.max(1, Math.round(w * k)), nh = Math.max(1, Math.round(h * k)), o = new Float32Array(S * S), X = (S - nw) >> 1, Y = (S - nh) >> 1, m = 1 / (2 * level);
    const at = (x, y) => Math.min(1, v[y * w + x] * m);
    if (k < 1) { // average what falls in each square
      const sx = w / nw, sy = h / nh, row = new Float32Array(nw * h);
      for (let y = 0; y < h; y++) for (let i = 0; i < nw; i++) { let a = 0; const s = i * sx, e = Math.min(w, s + sx); for (let x = s | 0; x < e; x++) a += at(x, y) * (Math.min(e, x + 1) - Math.max(s, x)); row[y * nw + i] = a / (e - s); }
      for (let j = 0; j < nh; j++) { const s = j * sy, e = Math.min(h, s + sy); for (let y = s | 0; y < e; y++) { const f = (Math.min(e, y + 1) - Math.max(s, y)) / (e - s); for (let i = 0; i < nw; i++) o[(Y + j) * S + X + i] += row[y * nw + i] * f; } }
    } else for (let j = 0; j < nh; j++) for (let i = 0; i < nw; i++) {
      const fx = Math.max(0, Math.min(w - 1, (i + .5) * w / nw - .5)), fy = Math.max(0, Math.min(h - 1, (j + .5) * h / nh - .5)), x = fx | 0, y = fy | 0, x1 = Math.min(w - 1, x + 1), y1 = Math.min(h - 1, y + 1), a = fx - x, b = fy - y;
      o[(Y + j) * S + X + i] = (at(x, y) * (1 - a) + at(x1, y) * a) * (1 - b) + (at(x, y1) * (1 - a) + at(x1, y1) * a) * b;
    }
    return o;
  }
  // How likely c is after a and b in English (0 is certain). Anything that is not a letter counts as one of a few signs.
  const low = c => { c = c.toLowerCase(); const i = LET.indexOf(c); return i >= 0 ? i : /\d/.test(c) ? 27 : /[!?]/.test(c) ? 28 : /[;:]/.test(c) ? 29 : 32; };
  const next = (a, b, c) => tri[(a * LN + b) * LN + c] / 20;
  return { run, patch, kernel, ALL, IX, JUNK, low, next, tall: READER.tall };
})();
Reader.tune = { k: .5, lm: .5, skip: 4, open: 4.5, on: 1.5, beam: 24, thin: 3, near: .2 };
