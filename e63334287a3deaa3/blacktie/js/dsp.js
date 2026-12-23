/* Agent 00X: the sound toolkit (RP.DSP). Pure functions on Float32Arrays: noise, filters, envelopes, struck metal and wood,
 * thumps, grit, a small reverb, seamless loops; and Kit(sr, seed), which binds a sample rate and a seeded random to short
 * names so the recipes in sfx.js read like a list of layers. The first part is WWII: Frontline's own library
 * (../../ironveil/js/audio.js), copied as it is; the second part is what this game adds for its recordings.
 * Needs no browser: tools/sfx/render.js runs it in Node. */
(function () {
  'use strict';
  const W = typeof window !== 'undefined' ? window : globalThis;
  const RP = W.RP = W.RP || {};
  const PI = Math.PI, TAU = PI * 2;
  const mkRng = RP.rng || function (seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

  const D = {};
  D.hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
  D.noise = (n, rnd) => { const b = new Float32Array(n); for (let i = 0; i < n; i++) b[i] = rnd() * 2 - 1; return b; };

  // RBJ cookbook biquad coefficients, written into C as [b0, b1, b2, a1, a2] (already divided by a0)
  const C = new Float64Array(5);
  D.coef = (type, f, q, db, sr) => {
    f = clamp(f, 10, sr * 0.45);
    const w = TAU * f / sr, cs = Math.cos(w), al = Math.sin(w) / (2 * (q || 0.707));
    let b0, b1, b2, a0, a1, a2;
    if (type === 'lp') { b1 = 1 - cs; b0 = b2 = b1 / 2; a0 = 1 + al; a1 = -2 * cs; a2 = 1 - al; }
    else if (type === 'hp') { b1 = -(1 + cs); b0 = b2 = (1 + cs) / 2; a0 = 1 + al; a1 = -2 * cs; a2 = 1 - al; }
    else if (type === 'bp') { b0 = al; b1 = 0; b2 = -al; a0 = 1 + al; a1 = -2 * cs; a2 = 1 - al; }
    else { const A = Math.pow(10, (db || 0) / 40); b0 = 1 + al * A; b1 = -2 * cs; b2 = 1 - al * A; a0 = 1 + al / A; a1 = -2 * cs; a2 = 1 - al / A; }   // 'pk'
    C[0] = b0 / a0; C[1] = b1 / a0; C[2] = b2 / a0; C[3] = a1 / a0; C[4] = a2 / a0;
    return C;
  };
  // filter in place. st (optional) = [z1, z2] carried in and out
  D.biquad = (buf, type, f, q, db, sr, st) => {
    D.coef(type, f, q, db, sr);
    const b0 = C[0], b1 = C[1], b2 = C[2], a1 = C[3], a2 = C[4];
    let z1 = st ? st[0] : 0, z2 = st ? st[1] : 0;
    for (let i = 0, n = buf.length; i < n; i++) { const x = buf[i], y = b0 * x + z1; z1 = b1 * x - a1 * y + z2; z2 = b2 * x - a2 * y; buf[i] = y; }
    if (st) { st[0] = z1; st[1] = z2; }
    return buf;
  };
  // the same filter for a loop: prime the state on the end of the buffer so the output is periodic too
  D.biquadLoop = (buf, type, f, q, db, sr) => {
    const m = Math.min(buf.length, 16384), st = [0, 0];
    D.biquad(buf.slice(buf.length - m), type, f, q, db, sr, st);
    return D.biquad(buf, type, f, q, db, sr, st);
  };
  // time-varying biquad: fn(i) gives the frequency at sample i; coefficients are refreshed every 32 samples
  D.sweep = (buf, type, fn, q, sr) => {
    let z1 = 0, z2 = 0, b0 = 0, b1 = 0, b2 = 0, a1 = 0, a2 = 0;
    for (let i = 0, n = buf.length; i < n; i++) {
      if ((i & 31) === 0) { D.coef(type, fn(i), q, 0, sr); b0 = C[0]; b1 = C[1]; b2 = C[2]; a1 = C[3]; a2 = C[4]; }
      const x = buf[i], y = b0 * x + z1; z1 = b1 * x - a1 * y + z2; z2 = b2 * x - a2 * y; buf[i] = y;
    }
    return buf;
  };
  // exponential decay with a linear attack (both in seconds)
  D.decay = (buf, tau, att, sr) => {
    const na = Math.round((att || 0) * sr), k = Math.exp(-1 / (tau * sr));
    let e = 1;
    for (let i = 0, n = buf.length; i < n; i++) { if (i < na) buf[i] *= i / na; else { buf[i] *= e; e *= k; } }
    return buf;
  };
  // piecewise-linear envelope through [[time, value], ...]
  D.envPts = (buf, pts, sr) => {
    let p = 0;
    for (let i = 0, n = buf.length; i < n; i++) {
      const t = i / sr;
      while (p < pts.length - 2 && t >= pts[p + 1][0]) p++;
      const a = pts[p], b = pts[p + 1], u = clamp((t - a[0]) / Math.max(1e-9, b[0] - a[0]), 0, 1);
      buf[i] *= a[1] + (b[1] - a[1]) * u;
    }
    return buf;
  };
  // sine whose pitch falls (or rises) from f0 to f1 with time constant tf
  D.chirp = (n, f0, f1, tf, sr) => {
    const b = new Float32Array(n), k = Math.exp(-1 / (tf * sr));
    let ph = 0, d = f0 - f1;
    for (let i = 0; i < n; i++) { b[i] = Math.sin(ph); ph += TAU * (f1 + d) / sr; d *= k; }
    return b;
  };
  // modal synthesis: a sum of decaying sines, each a two-pole resonator. modes = [[freq, tau, amp], ...]
  D.modal = (n, modes, sr) => {
    const b = new Float32Array(n);
    for (let m = 0; m < modes.length; m++) {
      const f = modes[m][0]; if (f > sr * 0.45) continue;
      const w = TAU * f / sr, r = Math.exp(-1 / (modes[m][1] * sr)), c1 = 2 * r * Math.cos(w), c2 = r * r;
      let y2 = 0, y1 = modes[m][2] * r * Math.sin(w);
      if (n > 1) b[1] += y1;
      for (let i = 2; i < n; i++) { const y = c1 * y1 - c2 * y2; y2 = y1; y1 = y; b[i] += y; }
    }
    return b;
  };
  // add amp * sin(w * i + ph) to buf, by rotating a unit vector (no Math.sin per sample)
  D.addSine = (buf, w, ph, amp) => {
    const cw = Math.cos(w), sw = Math.sin(w);
    let s = Math.sin(ph) * amp, c = Math.cos(ph) * amp;
    for (let i = 0, n = buf.length; i < n; i++) { buf[i] += s; const t = s * cw + c * sw; c = c * cw - s * sw; s = t; }
    return buf;
  };
  // per-sample loops live in plain functions like these, not in the generator recipes: V8 runs loops inside a
  // generator body much more slowly
  D.mul = (a, b) => { for (let i = 0, n = Math.min(a.length, b.length); i < n; i++) a[i] *= b[i]; return a; };
  D.map = (a, fn) => { for (let i = 0, n = a.length; i < n; i++) a[i] = fn(a[i], i); return a; };
  D.clip = (buf, drive) => { for (let i = 0, n = buf.length; i < n; i++) buf[i] = Math.tanh(buf[i] * drive); return buf; };
  D.peak = (buf) => { let p = 0; for (let i = 0, n = buf.length; i < n; i++) { const a = buf[i] < 0 ? -buf[i] : buf[i]; if (a > p) p = a; } return p; };
  D.norm = (buf, to) => { const p = D.peak(buf); if (p > 1e-9) { const g = (to || 1) / p; for (let i = 0, n = buf.length; i < n; i++) buf[i] *= g; } return buf; };
  D.mix = (dst, src, g, off) => { off = off || 0; const n = Math.min(src.length, dst.length - off); for (let i = off < 0 ? -off : 0; i < n; i++) dst[off + i] += src[i] * g; return dst; };
  D.mixWrap = (dst, src, g, off) => { const N = dst.length; let p = ((off % N) + N) % N; for (let i = 0, n = Math.min(src.length, N); i < n; i++) { dst[p] += src[i] * g; if (++p === N) p = 0; } return dst; };
  // sparse random impulses (rate per second), for rain patter, grit, debris and crackle. pw > 1 makes most of them quiet
  D.grains = (n, rate, rnd, sr, pw) => {
    const b = new Float32Array(n), p = rate / sr;
    let i = -Math.log(1 - rnd()) / p;
    while (i < n) { b[i | 0] = (rnd() < 0.5 ? -1 : 1) * Math.pow(rnd(), pw || 1); i += 1 - Math.log(1 - rnd()) / p; }
    return b;
  };
  // a small Schroeder reverb (4 damped combs + 2 allpasses) for outdoor tails. Returns a new buffer the same length
  D.reverb = (buf, sr, rt, damp, wet, scale) => {
    const n = buf.length, out = new Float32Array(n), dl = [0.0297, 0.0371, 0.0411, 0.0437];
    scale = scale || 1;
    for (let c = 0; c < 4; c++) {
      const m = Math.max(2, Math.round(dl[c] * scale * sr)), g = Math.pow(10, -3 * dl[c] * scale / rt), line = new Float32Array(m);
      let p = 0, lp = 0;
      for (let i = 0; i < n; i++) { const y = line[p]; lp = y + (lp - y) * damp; line[p] = buf[i] + lp * g; out[i] += y; if (++p === m) p = 0; }
    }
    const ap = [0.005, 0.0017];
    for (let c = 0; c < 2; c++) {
      const m = Math.max(2, Math.round(ap[c] * scale * sr)), line = new Float32Array(m);
      let p = 0;
      for (let i = 0; i < n; i++) { const x = out[i], y = line[p] - 0.7 * x; line[p] = x + 0.7 * y; out[i] = y; if (++p === m) p = 0; }
    }
    for (let i = 0; i < n; i++) out[i] = buf[i] + out[i] * wet * 0.25;
    return out;
  };
  // make a seamless loop of n samples from a buffer of n + x: the extra tail is crossfaded (equal power) into the head
  D.loopify = (buf, n) => {
    const x = buf.length - n, out = buf.slice(0, n);
    for (let i = 0; i < x; i++) { const u = i / x * PI / 2; out[i] = buf[i] * Math.sin(u) + buf[n + i] * Math.cos(u); }
    return out;
  };
  D.fade = (buf, ni, no) => {
    const n = buf.length; ni = Math.min(ni, n >> 1); no = Math.min(no, n >> 1);
    for (let i = 0; i < ni; i++) buf[i] *= 0.5 - 0.5 * Math.cos(PI * i / ni);
    for (let i = 0; i < no; i++) buf[n - 1 - i] *= 0.5 - 0.5 * Math.cos(PI * i / no);
    return buf;
  };
  // remove DC without lifting the ends off zero: subtract the mean under a Hann window
  D.dc = (buf) => {
    const n = buf.length; let m = 0;
    for (let i = 0; i < n; i++) m += buf[i];
    m /= n;
    for (let i = 0; i < n; i++) buf[i] -= m * (1 - Math.cos(TAU * i / (n - 1)));
    return buf;
  };

  // A kit binds the sample rate and the seeded random to short names, so recipes read like a list of layers.
  // Layer helpers (nz, th, mo, metal) return buffers normalised to peak 1, so the gains in the recipes are the mix.
  function Kit(sr, seed) {
    const rnd = mkRng(seed);
    const k = {
      sr: sr, rnd: rnd,
      n: (sec) => Math.max(16, Math.round(sec * sr)),
      r: (a, b) => a + (b - a) * rnd(),
      j: (x, p) => x * (1 + (rnd() * 2 - 1) * (p === undefined ? 0.08 : p)),
      buf: (sec) => new Float32Array(k.n(sec)),
      noise: (sec) => D.noise(k.n(sec), rnd),
      lp: (b, f, q) => D.biquad(b, 'lp', f, q, 0, sr),
      hp: (b, f, q) => D.biquad(b, 'hp', f, q, 0, sr),
      bp: (b, f, q) => D.biquad(b, 'bp', f, q, 0, sr),
      pk: (b, f, q, db) => D.biquad(b, 'pk', f, q, db, sr),
      // sweep f0 -> f1: exponential across the buffer, or with time constant tau if given
      sweep: (b, type, f0, f1, q, tau) => {
        const n = b.length, lr = Math.log(f1 / f0);
        return D.sweep(b, type, tau ? (i) => f1 + (f0 - f1) * Math.exp(-i / (tau * sr)) : (i) => f0 * Math.exp(lr * i / n), q, sr);
      },
      dec: (b, tau, att) => D.decay(b, tau, att, sr),
      env: (b, pts) => D.envPts(b, pts, sr),
      add: (dst, src, g, at) => D.mix(dst, src, g, Math.round((at || 0) * sr)),
      clip: D.clip, norm: D.norm,
      grains: (sec, rate, pw) => D.grains(k.n(sec), rate, rnd, sr, pw),
      rev: (b, rt, damp, wet, scale) => D.reverb(b, sr, rt, damp, wet, scale),
      // filtered noise burst
      nz: (sec, type, f, q, tau, att) => D.norm(D.biquad(D.decay(k.noise(sec), tau, att, sr), type, f, q, 0, sr)),
      // pitch-dropping sine thump
      th: (sec, f0, f1, tf, tau, att) => D.norm(D.decay(D.chirp(k.n(sec), f0, f1, tf, sr), tau, att === undefined ? 0.0008 : att, sr)),
      mo: (sec, modes) => D.norm(D.modal(k.n(sec), modes, sr)),
      // struck metal or wood: partials at f * ratios, the higher ones quieter and shorter
      metal: (sec, f, ratios, tau, fall) => {
        const m = [];
        for (let i = 0; i < ratios.length; i++) m.push([f * ratios[i] * k.j(1, 0.03), tau / (1 + i * (fall === undefined ? 0.45 : fall)), 1 / (1 + i * 0.35)]);
        return k.mo(sec, m);
      }
    };
    return k;
  }

  // ------------------------------------------------------------------ what the recordings need
  // the same sound at another speed (and so another pitch): rate 1.1 = 10% higher and shorter. Cubic between the samples
  D.rate = (b, rate) => {
    if (!b || Math.abs(rate - 1) < 1e-4) return b ? b.slice() : b;
    const n = Math.max(1, Math.floor((b.length - 1) / rate)), o = new Float32Array(n), m = b.length - 1;
    for (let i = 0; i < n; i++) {
      const p = i * rate, j = p | 0, u = p - j, a = b[j > 0 ? j - 1 : 0], c = b[j], d = b[j < m ? j + 1 : m], e = b[j + 1 < m ? j + 2 : m];
      o[i] = c + 0.5 * u * (d - a + u * (2 * a - 5 * c + 4 * d - e + u * (3 * (c - d) + e - a)));
    }
    return o;
  };
  // squash: loud moments down towards the quiet ones, following the level with an attack and a release (seconds)
  D.squash = (b, thr, ratio, att, rel, sr) => {
    const ka = Math.exp(-1 / (att * sr)), kr = Math.exp(-1 / (rel * sr)), pw = 1 / ratio - 1;
    let e = 0;
    for (let i = 0, n = b.length; i < n; i++) { const x = b[i] < 0 ? -b[i] : b[i]; e = x > e ? x + (e - x) * ka : x + (e - x) * kr; if (e > thr) b[i] *= Math.pow(e / thr, pw); }
    return b;
  };
  // how loud it is over a window (seconds): the loudest root mean square, after the ear's own curve (a high shelf and a low cut, as in ITU-R BS.1770)
  D.loud = (b, win, sr) => {
    const x = D.biquad(D.biquad(b.slice(), 'hp', 60, 0.5, 0, sr), 'pk', 4500, 0.4, 4, sr), w = Math.max(1, Math.min(b.length, Math.round(win * sr)));
    let s = 0, m = 0;
    for (let i = 0; i < x.length; i++) { s += x[i] * x[i]; if (i >= w) s -= x[i - w] * x[i - w]; if (s > m) m = s; }
    return 10 * Math.log10(m / w + 1e-12);
  };

  RP.DSP = { D, Kit, clamp, smooth, mkRng };
})();
