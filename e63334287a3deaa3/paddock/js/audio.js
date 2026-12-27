/*
 * Full Paddock: all the sound, made in code. Every car's engine is built from its `snd` numbers in cars.js: how many
 * cylinders, how unevenly they fire, how deep, how raspy, how much gear whine. The nearest rivals get engines too, with
 * their distance, side and passing whoosh. Tyres sing before they let go, which is the best warning a driver has. The wind and
 * the roar of the tyres on the road grow with speed, a bridge overhead whooshes past, and people murmur beside a full bank.
 */
(function () {
  'use strict';
  const { clamp, lerp, smooth } = window.FP, PI = Math.PI;
  let AC = null, out = null, me = null, near = [], tyre = null, dirt = null, wind = null, rumble = null, scrape = null, rainN = null, road = null, crowd = null, hear = { L: 1, over: [], people: [] }, was = -1, vol = 0.8, mute = false, nb = null, live = false, waves = new Map();
  const gain = (v, to) => { const g = AC.createGain(); g.gain.value = v; g.connect(to); return g; };
  const filt = (type, f, q, to) => { const b = AC.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.connect(to); return b; };
  const loop = (to) => { const s = AC.createBufferSource(); s.buffer = nb; s.loop = true; s.connect(to); s.start(0, Math.random()); return s; };
  const set = (p, v, t) => p.setTargetAtTime(v, AC.currentTime, t || 0.04);
  function noise() { const n = AC.sampleRate * 2, b = AC.createBuffer(1, n, AC.sampleRate), d = b.getChannelData(0); let p = 0; for (let i = 0; i < n; i++) { p = p * 0.2 + (Math.random() * 2 - 1) * 0.8; d[i] = p; } return b; }
  // two turns of the crank: one push per cylinder. Uneven firing moves the pushes about, which is the burble of a big V8
  function wave(s) {
    const key = [s.cyl, s.uneven, s.rasp].join(); if (waves.has(key)) return waves.get(key);
    const N = 64, re = new Float32Array(N), im = new Float32Array(N), c = s.cyl, un = s.uneven || 0, off = [0, 0.32, -0.12, 0.22, -0.30, 0.10, -0.2, 0.26, 0.05, -0.15], amp = [1, 0.8, 1.12, 0.72, 1.06, 0.88, 1.15, 0.78, 1, 0.9];
    for (let k = 1; k < N; k++) for (let q = 0; q < c; q++) { const a = 2 * PI * k * (q + off[q % 10] * un * 0.75) / c, w = lerp(1, amp[q % 10], 0.25 + 0.75 * un) * Math.exp(-k / (c * lerp(1.7, 3.6, s.rasp || 0))); re[k] += Math.cos(a) * w; im[k] += Math.sin(a) * w; }
    const w = AC.createPeriodicWave(re, im); waves.set(key, w); return w;
  }
  function engine(to) {
    const pan = AC.createStereoPanner ? AC.createStereoPanner() : null; if (pan) pan.connect(to); const g = gain(0, pan || to), lp = filt('lowpass', 900, 0.7, g), body = filt('peaking', 180, 0.9, lp), bite = filt('peaking', 2200, 1.0, body), sh = AC.createWaveShaper(), c = new Float32Array(257); body.gain.value = 6; for (let i = 0; i < 257; i++) { const x = i / 128 - 1; c[i] = Math.tanh(x * 2.4 + 0.12) - 0.119; } sh.curve = c; sh.connect(bite);
    const a = AC.createOscillator(), b = AC.createOscillator(); a.connect(gain(0.44, sh)); b.connect(gain(0.24, sh)); b.detune.value = 8; a.start(); b.start(); const ng = gain(0, lp), nf = filt('bandpass', 700, 0.7, ng); loop(nf); const wo = AC.createOscillator(), wg = gain(0, g); wo.type = 'triangle'; wo.connect(wg); wo.start(); const wo2 = AC.createOscillator(), wg2 = gain(0, g); wo2.connect(wg2); wo2.start();
    return { g, lp, body, bite, a, b, ng, nf, wo, wg, wo2, wg2, pan, key: '' };
  }
  // snd: the car's numbers, rpm, thr 0..1, v m/s, red the redline, amp loudness, bend: pitch shift from passing
  function run(e, snd, rpm, thr, v, red, amp, bend, side) {
    bend = bend || 1; if (e.pan && side != null) set(e.pan.pan, side, 0.05);
    if (snd.ev) { set(e.a.frequency, 20, 0.02); e.a.setPeriodicWave && e.key !== 'ev' && (e.key = 'ev'); set(e.ng.gain, 0.05 + 0.05 * smooth(5, 40, v)); set(e.nf.frequency, 500 + v * 12); set(e.wo.frequency, (90 + v * 21) * bend, 0.03); set(e.wo2.frequency, (190 + v * 52) * bend, 0.03); set(e.wg.gain, 0.16 * lerp(0.35, 1, thr) * smooth(0, 6, v)); set(e.wg2.gain, 0.06 * lerp(0.2, 1, thr) * smooth(4, 24, v)); set(e.lp.frequency, 5200); set(e.bite.gain, -14); set(e.g.gain, amp * 0.55); e.sil = 1; set(e.body.gain, 0); e.a.detune.value = -9000; e.b.detune.value = -9000; return; }
    const key = [snd.cyl, snd.uneven, snd.rasp].join(); if (e.key !== key) { e.key = key; const w = wave(snd); e.a.setPeriodicWave(w); e.b.setPeriodicWave(w); e.a.detune.value = 0; e.b.detune.value = 8; }
    const f = Math.max(5, rpm / 120) * bend, r = rpm / red; set(e.a.frequency, f, 0.016); set(e.b.frequency, f * 1.0025, 0.016); set(e.body.frequency, lerp(260, 95, snd.deep || 0), 0.1); set(e.body.gain, lerp(3, 10, snd.deep || 0), 0.1); set(e.bite.gain, lerp(-4, 9, snd.rasp || 0) * (0.35 + 0.65 * thr) * (0.4 + r * 0.7));
    set(e.lp.frequency, (260 + rpm * lerp(0.10, 0.34, thr) * lerp(1.0, 1.7, snd.rasp || 0) + 600 * thr) * lerp(1.1, 0.75, snd.deep || 0)); set(e.ng.gain, 0.02 + 0.09 * thr * (1 - 0.4 * (snd.rasp || 0)), 0.05); set(e.nf.frequency, 260 + rpm * 0.13, 0.05);
    set(e.wo.frequency, (120 + v * 34) * bend, 0.03); set(e.wg.gain, 0.10 * (snd.whine || 0) * smooth(4, 30, v)); set(e.wg2.gain, 0); set(e.g.gain, amp * lerp(0.50, 1, thr) * (0.62 + 0.38 * r), 0.04);
  }
  const S = {
    get on() { return !!AC && AC.state === 'running'; },
    start() {
      if (AC) { if (AC.state === 'suspended' && !mute && !document.hidden) AC.resume(); return; } const C = window.AudioContext || window.webkitAudioContext; if (!C) return; try { AC = new C({ latencyHint: 'interactive' }); } catch (e) { return; }
      const cp = AC.createDynamicsCompressor(); cp.threshold.value = -15; cp.ratio.value = 5; cp.connect(AC.destination); out = gain(mute ? 0 : vol, cp); nb = noise(); me = engine(out); near = [engine(out), engine(out)];
      tyre = { g: gain(0, out) }; { const hp = filt('highpass', 420, 0.4, tyre.g); tyre.f1 = filt('bandpass', 880, 8, hp); tyre.f2 = filt('bandpass', 1330, 10, hp); loop(gain(2.6, tyre.f1)); loop(gain(1.8, tyre.f2)); }
      dirt = { g: gain(0, out) }; { dirt.f = filt('bandpass', 700, 0.5, dirt.g); loop(dirt.f); } rumble = { g: gain(0, out) }; { const f = filt('lowpass', 220, 1.2, rumble.g), o = AC.createOscillator(); o.type = 'square'; o.frequency.value = 40; rumble.o = o; o.connect(f); o.start(); }
      wind = { g: gain(0, out) }; { wind.f = filt('lowpass', 500, 0.5, wind.g); loop(wind.f); } scrape = { g: gain(0, out) }; loop(filt('bandpass', 2600, 1.4, scrape.g)); rainN = { g: gain(0, out) }; loop(filt('highpass', 1800, 0.4, rainN.g));
      road = { g: gain(0, out) }; { road.f = filt('bandpass', 180, 0.6, road.g); loop(gain(2.2, road.f)); } crowd = { g: gain(0, out) }; { crowd.f = filt('bandpass', 620, 1.1, crowd.g); loop(crowd.f); }
    },
    set(v, m) { vol = v; mute = m; if (out) { set(out.gain, m ? 0 : v, 0.03); if (!m && AC.state === 'suspended') AC.resume(); } },
    // where on the lap (metres from the line) there is something overhead and where people stand: h { L: lap, over: [s], people: [[from, to, how many 0..1]] }
    place(h) { hear = h; was = -1; },
    // every frame while driving. c the car heard from inside, others [{ snd, rpm, red, thr, v, d, side, rel }] nearest first, wet 0..1, in: inside the car
    drive(c, others, wet, inside) {
      if (!AC) return; live = true; const s = c.s, t = AC.currentTime, cut = c.shiftT > 0 ? 0.1 : c.lim ? 0.45 + 0.45 * Math.sin(t * 150) : 1; run(me, s.c.snd, c.rpm, (c.gear < 0 ? c.brk : c.thr) * cut * (c.tcf < 1 ? 0.5 + 0.5 * c.tcf : 1), Math.abs(c.u), s.red, (inside ? 0.40 : 0.33) * (c.shiftT > 0 ? 0.6 : 1), 1, 0);
      const sl = Math.max(c.sl[0], c.sl[1], c.sl[2], c.sl[3]), gr = c.off > 0 && c.sf ? Math.max(c.sf[0], c.sf[1], c.sf[2], c.sf[3]) > 2 : false, sp = Math.hypot(c.u, c.v), song = smooth(0.86, 1.5, sl) * smooth(3, 11, sp) * (gr ? 0.2 : 1) * (1 - wet * 0.65); set(tyre.g.gain, song * 0.22); const f = 800 + 260 * smooth(1, 2.4, sl) + sp * 2.2 + 24 * Math.sin(t * 11); set(tyre.f1.frequency, f); set(tyre.f2.frequency, f * 1.51);
      let kerb = 0, soft = 0; for (let q = 0; q < 4; q++) { if (c.sf[q] === 1) kerb = 1; if (c.sf[q] > 2) soft += c.sf[q] === 4 ? 0.36 : 0.24; } set(dirt.g.gain, clamp(soft, 0, 1) * 0.4 * smooth(1, 18, sp), 0.05); set(dirt.f.frequency, 420 + sp * 16, 0.08); set(rumble.g.gain, kerb * 0.20 * smooth(3, 14, sp), 0.02); set(rumble.o.frequency, 14 + sp * 1.2, 0.04);
      set(wind.g.gain, (0.15 * smooth(5, 45, sp) + 0.12 * smooth(35, 95, sp)) * (s.c.c === 'single' ? 1.4 : 1), 0.1); set(wind.f.frequency, 260 + sp * 15, 0.1); set(road.g.gain, c.air > 0.08 ? 0 : (0.13 * smooth(2, 40, sp) + 0.05 * smooth(35, 95, sp)) * (gr ? 0.3 : 1) * (inside ? 1.25 : 1), 0.08); set(road.f.frequency, 95 + sp * 5.5, 0.08);
      // what the lap has to offer: a whoosh under anything overhead, and people, louder the nearer and the more of them
      { const L = hear.L, at = ((c.dist % L) + L) % L, wrap = (q) => q - Math.round(q / L) * L, go = wrap(at - was); if (was >= 0 && go && Math.abs(go) < 20) for (const o of hear.over) { const q = wrap(o - was) * Math.sign(go); if (q > 0 && q <= Math.abs(go)) S.hiss(0.16 * smooth(8, 50, sp), 380 + sp * 5, clamp(9 / Math.max(8, sp), 0.14, 0.7), 0.5); } was = at; let k = 0; for (const [a, b, m] of hear.people) { const d = at < a ? Math.min(a - at, at + L - b) : at > b ? Math.min(at - b, a + L - at) : 0; k = Math.max(k, m * smooth(90, 0, d)); } set(crowd.g.gain, k * 0.075 * (0.8 + 0.2 * Math.sin(t * 1.7) * Math.sin(t * 0.6)) * (inside ? 0.7 : 1), 0.25); set(crowd.f.frequency, 600 + 90 * Math.sin(t * 2.3), 0.2); } set(scrape.g.gain, clamp(c.scr || 0, 0, 1) * 0.22, 0.03); set(rainN.g.gain, wet * 0.045, 0.2);
      for (let i = 0; i < 2; i++) { const o = others[i]; if (o) run(near[i], o.snd, o.rpm, o.thr, o.v, o.red, 0.24 * smooth(75, 5, o.d), clamp(1 - o.rel / 343, 0.8, 1.25), clamp(o.side, -0.85, 0.85)); else set(near[i].g.gain, 0, 0.1); }
    },
    quiet() { if (!AC || !live) return; live = false; for (const x of [me, near[0], near[1], tyre, dirt, rumble, wind, scrape, rainN, road, crowd]) set(x.g.gain, 0, 0.07); },
    // a short blip of a car's engine for the garage: idle, up, and back
    blip(snd, red) { if (!AC || mute) return; const e = me, t0 = AC.currentTime; live = false; if (S.bt) clearInterval(S.bt); S.bt = setInterval(() => { const u = AC.currentTime - t0; if (u > 1.7 || live) { clearInterval(S.bt); S.bt = 0; if (!live) set(e.g.gain, 0, 0.12); return; } const k = u < 0.5 ? smooth(0.12, 0.5, u) : 1 - smooth(0.55, 1.6, u); run(e, snd, lerp(red * 0.14, red * 0.86, k), u > 0.12 && u < 0.52 ? 1 : 0.12, k * 26, red, 0.30, 1, 0); }, 16); },
    tone(f, d, v, type, to, at) { if (!AC || mute) return; const t = AC.currentTime + (at || 0), o = AC.createOscillator(), g = AC.createGain(); o.type = type || 'sine'; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0004, t + d); o.connect(g); g.connect(out); o.start(t); o.stop(t + d + 0.03); },
    hiss(v, f, d, q, at) { if (!AC || mute) return; const t = AC.currentTime + (at || 0), s = AC.createBufferSource(), g = AC.createGain(), b = AC.createBiquadFilter(); s.buffer = nb; b.type = 'bandpass'; b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(f * 0.4, t + d); b.Q.value = q || 0.8; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0005, t + d); s.connect(b); b.connect(g); g.connect(out); s.start(t, Math.random()); s.stop(t + d + 0.05); },
    ui() { S.hiss(0.07, 3400, 0.035, 1.4); S.tone(340, 0.04, 0.03, 'triangle'); }, no() { S.tone(180, 0.15, 0.08, 'square', 130); }, buy() { S.hiss(0.09, 5200, 0.12, 2); [587, 880].forEach((f, i) => S.tone(f, 0.28, 0.08, 'triangle', 0, 0.05 + i * 0.09)); },
    gain() { S.tone(523, 0.16, 0.06, 'triangle'); S.tone(784, 0.24, 0.06, 'triangle', 0, 0.08); }, lose() { S.tone(392, 0.16, 0.05, 'triangle'); S.tone(294, 0.24, 0.05, 'triangle', 0, 0.08); },
    light(go) { S.tone(go ? 880 : 440, go ? 0.7 : 0.22, 0.12, 'triangle'); S.tone(go ? 1760 : 880, go ? 0.5 : 0.12, 0.03, 'sine'); }, shift(race) { S.hiss(race ? 0.12 : 0.06, race ? 1500 : 800, 0.06, 0.7); },
    crash(v) { const k = clamp(v / 13, 0.1, 1); S.hiss(0.5 * k, 850, 0.10 + 0.32 * k, 0.6); S.tone(110, 0.16 + 0.16 * k, 0.4 * k, 'sine', 40); if (k > 0.3) S.hiss(0.14 * k, 4600, 0.4, 3, 0.03); }, lap(best) { (best ? [659, 880, 1175] : [659, 784]).forEach((f, i) => S.tone(f, 0.26, 0.07, 'triangle', 0, i * 0.09)); }, bad() { S.tone(300, 0.22, 0.07, 'triangle', 220); }, medal() { [523, 659, 784, 1046, 1318].forEach((f, i) => S.tone(f, 0.55, 0.08, 'triangle', 0, i * 0.10)); }
  };
  document.addEventListener('visibilitychange', () => { if (AC) { if (document.hidden) AC.suspend(); else if (!mute) AC.resume(); } });
  window.Snd = S;
})();
