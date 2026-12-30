// Reads a whole row of handwriting at once. A second, larger neural network (weights in words-data.js) looks along the row and says,
// step by step, which letter is there, so letters that touch or lean on each other help one another. `Vision.guess` uses it to work
// out the words, then `Vision.align` finds each letter. Everything runs in the page: nothing is sent anywhere.
const Words = (() => {
  const bytes = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)), CH = [...WORDS.all], NC = CH.length + 1, STEP = 256;
  const net = (() => {
    const w = new Int8Array(bytes(WORDS.w).buffer), f = new Float32Array(bytes(WORDS.f).buffer); let a = 0, b = 0;
    return WORDS.layers.map(l => {
      const v = new Float32Array(l.o * l.n); for (let i = 0; i < l.o; i++) for (let j = 0; j < l.n; j++) v[i * l.n + j] = w[a + i * l.n + j] * f[b + i];
      a += v.length; const bias = f.slice(b + l.o, b + 2 * l.o); b += 2 * l.o; return { ...l, w: v, b: bias };
    });
  })();
  // The same sums as reader.js, over STEP places of the picture at a time
  const big = Math.max(...net.filter(l => l.t !== 'd').map(l => l.n)), wide = Math.max(...net.map(l => l.o));
  const fast = (() => {
    try {
      const m = Reader.kernel(), at0 = 65536; let at = at0 + big * STEP + wide * STEP; const conv = new Map(), need = at + net.reduce((a, l) => a + l.w.length + l.b.length, 0);
      m.m.grow(Math.max(0, Math.ceil(need * 4 / 65536) - m.m.buffer.byteLength / 65536)); const F = new Float32Array(m.m.buffer), out = at0 + big * STEP;
      for (const l of net) if (l.t !== 'd') { F.set(l.w, at); const w = at; at += l.w.length; F.set(l.b, at); const b = at; at += l.b.length; conv.set(l, { w: w * 4, b: b * 4 }); }
      return { X: F.subarray(at0, out), Y: F.subarray(out, out + wide * STEP), run(l) { const c = conv.get(l); m.f(at0 * 4, c.w, c.b, out * 4, l.n, l.o, STEP); } };
    } catch { return null; }
  })();
  const slow = { X: new Float32Array(big * STEP), Y: new Float32Array(wide * STEP), run(l) {
    const { X, Y } = this;
    for (let q = 0, a = 0; q < l.o; q++, a += STEP) {
      Y.fill(l.b[q], a, a + STEP); for (let c = 0; c < l.n; c++) for (let i = 0, w = l.w[q * l.n + c], x = c * STEP; i < STEP; i++) Y[a + i] += w * X[x + i];
      for (let i = a; i < a + STEP; i++) if (Y[i] < 0) Y[i] = 0;
    }
  } };
  function conv(l, p) {
    const { X, Y, run } = fast || slow, [kh, kw] = l.k, [sh, sw] = l.s, [ph, pw] = l.p, H = ((p.H + 2 * ph - kh) / sh | 0) + 1, W = ((p.W + 2 * pw - kw) / sw | 0) + 1, n = H * W, o = new Float32Array(l.o * n);
    for (let s = 0; s < n; s += STEP) {
      const m = Math.min(STEP, n - s); let r = 0;
      for (let c = 0; c < p.C; c++) for (let j = 0; j < kh; j++) for (let i = 0; i < kw; i++, r += STEP)
        for (let k = 0; k < m;) { // one stretch of a line at a time
          const y = (s + k) / W | 0, x = s + k - y * W, e = Math.min(m - k, W - x), v = y * sh - ph + j; if (v < 0 || v >= p.H) { X.fill(0, r + k, r + k + e); k += e; continue; }
          const b = (c * p.H + v) * p.W, u = x * sw - pw + i;
          if (sw === 1 && u >= 0 && u + e <= p.W) X.set(p.x.subarray(b + u, b + u + e), r + k); else for (let z = 0; z < e; z++) { const q = u + z * sw; X[r + k + z] = q >= 0 && q < p.W ? p.x[b + q] : 0; }
          k += e;
        }
      (fast || slow).run(l); for (let q = 0; q < l.o; q++) o.set(Y.subarray(q * STEP, q * STEP + m), q * n + s);
    }
    return { x: o, C: l.o, H, W };
  }
  function along(l, p) { // each feature on its own, along the row
    const { W } = p, o = new Float32Array(p.C * W), k = l.n, d = l.d, h = (k >> 1) * d;
    for (let c = 0; c < p.C; c++) for (let j = 0; j < k; j++) { const w = l.w[c * k + j], s = j * d - h, a = Math.max(0, -s), e = Math.min(W, W - s), b = c * W; for (let i = a; i < e; i++) o[b + i] += w * p.x[b + i + s]; }
    return { ...p, x: o };
  }
  // A strip (Vision.strip: 56 px high) to log chances, one row of NC numbers for every 4 px. 0 is "nothing new here".
  function run(s) {
    let p = { x: s.v, C: 1, H: s.h, W: s.w }, keep;
    for (const l of net) {
      if (l.t === 'd') { keep = p; p = along(l, p); }
      else if (l.t === 'o') { // last: no cut at 0
        const { W, C, x } = p, o = new Float32Array(W * NC);
        for (let t = 0; t < W; t++) { let m = -1e9, z = 0; for (let q = 0; q < NC; q++) { let a = l.b[q]; for (let c = 0; c < C; c++) a += l.w[q * C + c] * x[c * W + t]; o[t * NC + q] = a; if (a > m) m = a; } for (let q = 0; q < NC; q++) z += Math.exp(o[t * NC + q] - m); z = m + Math.log(z); for (let q = 0; q < NC; q++) o[t * NC + q] -= z; }
        return { o, T: W, NC };
      } else { p = conv(l, p); if (keep) { for (let i = 0; i < p.x.length; i++) p.x[i] += keep.x[i]; keep = null; } }
    }
  }
  // How common a word is in English, as a log chance. The list is in order, commonest first.
  const RANK = new Map((WORDS.words || '').split(' ').map((w, i) => [w, i])), rank = w => RANK.get(w) ?? (w.endsWith("'s") ? RANK.get(w.slice(0, -2)) * 8 : NaN);
  // Words that often follow each other ("have been"), and how much likelier that makes the second one. START comes before the first word.
  const START = -1, PAIR = new Map(); { const p = bytes(WORDS.pairs || ''); let i = 0, a = START - 1, b = 0; const num = () => { let v = 0, k = 1, c; do { c = p[i++]; v += (c & 127) * k; k *= 128; } while (c > 127); return v; }; while (i < p.length) { const d = num(); if (d) { a += d; b = -1; } b += num(); PAIR.set((a + 1) * 65536 + b, p[i++] / 25); } }
  const word = (w, prev) => { const i = rank(w); return i >= 0 ? Math.log(.1 / (i + 3)) + Words.tune.pair * (prev >= START ? PAIR.get((prev + 1) * 65536 + i) ?? -.4 : 0) : -1e9; };
  const add = (a, b) => a < b ? b + Math.log1p(Math.exp(a - b)) : a + Math.log1p(Math.exp(b - a)), LETTER = /[a-z']/i;
  // The likeliest text for a row, weighing what the network saw against how English is spelt
  function text(r) {
    const { low, next } = Reader, { a: A, word: B, len, beam, cut } = Words.tune, { o, T } = r, L = CH.map(low), UP = CH.map(c => c >= 'A' && c <= 'Z'), LO = CH.map(c => c >= 'a' && c <= 'z'), IN = CH.map(c => LETTER.test(c));
    const root = { ch: -1, up: null, a: 0, b: 0, w: '', wl: 0, lm: 0, n: 0, cap: 0, p: START, kids: new Map(), id: 0 }; let ids = 1;
    const bare = w => w.replace(/^'+|'+$/g, ''), then = (h, c) => /[.!?:]/.test(CH[c]) ? START : CH[c] !== ' ' ? NaN : h.w ? rank(bare(h.w)) : h.p;
    const close = h => { if (!h.w) return h.lm; const k = word(bare(h.w), h.p); return k < -1e8 ? h.lm : h.lm - h.wl + add(Math.log(B) + k, Math.log(1 - B) + h.wl); }; // a word in the list counts as a whole
    const kid = (h, c) => {
      let k = h.kids.get(c); if (k) return k; const l = L[c], end = !IN[c], s = -next(h.a, h.b, l), base = end ? close(h) : h.lm, first = !h.w;
      const odd = (UP[c] ? first ? 1.2 : h.cap === 2 ? .5 : 3 : LO[c] && h.cap === 2 && h.w.length > 1 ? 1.5 : 0) + (/[@$%+=/*#]/.test(CH[c]) ? 1.5 : 0) + (/\d/.test(CH[c]) && !first ? 2 : 0);
      k = { ch: c, up: h, a: h.b, b: l, w: end ? '' : h.w + CH[c].toLowerCase(), wl: end ? 0 : h.wl + s, lm: base + s - odd, n: h.n + 1, cap: end ? 0 : UP[c] ? 2 : 1, p: end ? then(h, c) : h.p, kids: new Map(), id: ids++ }; h.kids.set(c, k); return k;
    };
    let H = [{ h: root, b: 0, n: -1e9 }];
    for (let t = 0; t < T; t++) {
      const q = t * NC, C = []; for (let c = 1; c < NC; c++) if (o[q + c] > cut) C.push(c - 1); const M = new Map(), get = h => { let e = M.get(h.id); if (!e) M.set(h.id, e = { h, b: -1e9, n: -1e9 }); return e; };
      for (const e of H) {
        const all = add(e.b, e.n), s = get(e.h); s.b = add(s.b, all + o[q]); if (e.h.ch >= 0) s.n = add(s.n, e.n + o[q + e.h.ch + 1]);
        for (const c of C) { const from = c === e.h.ch ? e.b : all; if (from < -1e8) continue; const k = get(kid(e.h, c)); k.n = add(k.n, from + o[q + c + 1]); }
      }
      H = [...M.values()]; for (const e of H) e.s = add(e.b, e.n) + A * e.h.lm + len * e.h.n; H.sort((a, b) => b.s - a.s); H.length = Math.min(H.length, beam);
    }
    for (const e of H) e.s = add(e.b, e.n) + A * close(e.h) + len * e.h.n; H.sort((a, b) => b.s - a.s); const out = []; for (let h = H[0].h; h.up; h = h.up) out.unshift(h.ch); return out;
  }
  // Where each letter of a known text is along the row, and how sure the network is of it: p as it says itself, q softened, because it is right a little less often than it says
  function place(r, C) {
    const { o, T } = r, n = C.length * 2 + 1, sym = i => i % 2 ? C[i >> 1] + 1 : 0; let D = new Float64Array(n).fill(-1e9); const K = []; D[0] = o[0]; if (n > 1) D[1] = o[sym(1)];
    for (let t = 1; t < T; t++) { const E = new Float64Array(n), k = new Uint8Array(n); for (let i = 0; i < n; i++) { let b = D[i], j = 0; if (i && D[i - 1] > b) { b = D[i - 1]; j = 1; } if (i > 1 && i % 2 && C[i >> 1] !== C[(i >> 1) - 1] && D[i - 2] > b) { b = D[i - 2]; j = 2; } E[i] = b + o[t * NC + sym(i)]; k[i] = j; } K.push(k); D = E; }
    let i = n > 1 && D[n - 2] > D[n - 1] ? n - 2 : n - 1; const out = C.map(c => ({ c: CH[c], t0: 1e9, t1: -1, p: -1e9 })); if (D[i] < -1e8) return null;
    for (let t = T - 1; t >= 0; t--) { if (i % 2) { const e = out[i >> 1]; e.t0 = t; e.t1 = Math.max(e.t1, t); const v = o[t * NC + sym(i)]; if (v > e.p) { e.p = v; e.at = t; } } if (t) i -= K[t - 1][i]; }
    const S = Words.tune.soft; for (const e of out) { const at = e.at * NC; let z = 0; for (let q = 0; q < NC; q++) z += Math.exp(o[at + q] / S); e.q = e.p / S - Math.log(z); }
    return out;
  }
  function read(s) { const r = run(s), C = text(r), p = place(r, C) || []; return { text: C.map(c => CH[c]).join('').trim(), at: p }; }
  return { run, text, place, read, CH, NC };
})();
Words.tune = { a: .9, word: .95, len: .7, beam: 80, cut: -6, pair: 1, soft: 2.2 }; // how much spelling counts against what the network saw, tuned on real photos
