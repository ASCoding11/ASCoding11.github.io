/*
 * Slide Squad: all the sound, made in code. An engine whose note comes from the car's cylinders and revs, a turbo that
 * whistles up and sneezes, tyres that howl by how hard they are sliding, wind, and the small sounds of scoring.
 */
(function () {
  'use strict';
  const { clamp, lerp, smooth } = window.DR; let AC = null, out = null, eng = null, near = null, tyre = null, scrape = null, wind = null, turbo, roar, tow = null, vol = 0.8, mute = false, noiseB = null, live = false;

  function noise() { const n = AC.sampleRate * 2, b = AC.createBuffer(1, n, AC.sampleRate), d = b.getChannelData(0); let p = 0; for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; p = p * 0.2 + w * 0.8; d[i] = p; } return b; }
  const gain = (v, to) => { const g = AC.createGain(); g.gain.value = v; g.connect(to); return g; };
  const filt = (type, f, q, to) => { const b = AC.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.connect(to); return b; };
  const loop = (to) => { const s = AC.createBufferSource(); s.buffer = noiseB; s.loop = true; s.connect(to); s.start(0, Math.random()); return s; };
  // one engine cycle: a pulse for each cylinder, each a little different, so it burbles instead of buzzing
  function wave(cyl) { const N = 48, re = new Float32Array(N), im = new Float32Array(N), un = [1, 0.86, 1.08, 0.92, 1.04, 0.88, 1.06, 0.95, 1.02, 0.9]; for (let k = 1; k < N; k++) for (let c = 0; c < cyl; c++) { const a = 2 * Math.PI * k * c / cyl, w = un[c % 10] * Math.exp(-k / (cyl * 2.6)) * (0.55 + 0.45 * Math.sin(k * 0.9 + 1)); re[k] += Math.cos(a) * w; im[k] += Math.sin(a) * w; } return AC.createPeriodicWave(re, im); }
  function engine(to) { // wave -> grit -> exhaust filter
    const g = gain(0, to), lp = filt('lowpass', 900, 0.8, g), sh = AC.createWaveShaper(), c = new Float32Array(257); for (let i = 0; i < 257; i++) { const x = i / 128 - 1; c[i] = Math.tanh(x * 2.6 + 0.15) - 0.14; } sh.curve = c; sh.connect(lp); const pk = filt('peaking', 240, 1.1, sh); pk.gain.value = 7;
    const a = AC.createOscillator(), b = AC.createOscillator(), ga = gain(0.42, pk), gb = gain(0.22, pk); a.connect(ga); b.connect(gb); b.detune.value = 9; a.start(); b.start(); const ng = gain(0, lp), nf = filt('bandpass', 700, 0.7, ng); loop(nf); return { g, lp, a, b, ng, nf, cyl: 0 };
  }
  function setEngine(e, cyl, rpm, thr, v) { const t = AC.currentTime; if (e.cyl !== cyl) { e.cyl = cyl; const w = wave(cyl); e.a.setPeriodicWave(w); e.b.setPeriodicWave(w); } const f = Math.max(5, rpm / 120); e.a.frequency.setTargetAtTime(f, t, 0.02); e.b.frequency.setTargetAtTime(f * 1.003, t, 0.02); e.lp.frequency.setTargetAtTime(280 + rpm * lerp(0.10, 0.34, thr) + 500 * thr, t, 0.04); e.ng.gain.setTargetAtTime(0.03 + 0.10 * thr, t, 0.05); e.nf.frequency.setTargetAtTime(300 + rpm * 0.12, t, 0.05); e.g.gain.setTargetAtTime(v * lerp(0.55, 1, thr), t, 0.05); }

  const S = {
    get on() { return !!AC && AC.state === 'running'; },
    start() { if (AC) { if (AC.state === 'suspended' && !mute) AC.resume(); return; } const C = window.AudioContext || window.webkitAudioContext; if (!C) return; try { AC = new C({ latencyHint: 'interactive' }); } catch (e) { return; }
      const cp = AC.createDynamicsCompressor(); cp.threshold.value = -14; cp.ratio.value = 5; cp.connect(AC.destination); out = gain(mute ? 0 : vol, cp); noiseB = noise();
      eng = engine(out); near = engine(out);
      tyre = { g: gain(0, out) }; { const hp = filt('highpass', 380, 0.4, tyre.g); tyre.f1 = filt('bandpass', 820, 7, hp); tyre.f2 = filt('bandpass', 1240, 9, hp); tyre.f3 = filt('bandpass', 430, 1.0, tyre.g); const a = gain(2.4, tyre.f1), b = gain(1.7, tyre.f2), c = gain(0.5, tyre.f3); loop(a); loop(b); loop(c); tyre.o = AC.createOscillator(); tyre.o.type = 'sawtooth'; tyre.og = gain(0, tyre.f1); tyre.o.connect(tyre.og); tyre.o.start(); }
      scrape = { g: gain(0, out) }; { const f = filt('bandpass', 2300, 0.8, scrape.g); scrape.f = f; loop(f); }
      wind = { g: gain(0, out) }; { const f = filt('lowpass', 500, 0.5, wind.g); wind.f = f; loop(f); }
      roar = { g: gain(0, out) }; { const f = filt('lowpass', 1100, 1.2, roar.g), b = filt('bandpass', 180, 0.8, roar.g); roar.f = f; loop(f); loop(b); }
      tow = { g: gain(0, out) }; { const f = filt('bandpass', 1400, 1.6, tow.g); loop(f); }
      turbo = { g: gain(0, out), o: AC.createOscillator() }; turbo.o.type = 'sine'; turbo.o.connect(turbo.g); turbo.o.start(); },
    set(v, m) { vol = v; mute = m; if (out) { out.gain.setTargetAtTime(m ? 0 : v, AC.currentTime, 0.03); if (!m && AC.state === 'suspended') AC.resume(); } },
    // every frame while driving: c is the car, soft the surface (0 tarmac, 1 ice, 0.5 wet), n the loudest other car {rpm, cyl, d, slide}
    drive(c, soft, n) { if (!AC) return; live = true; const t = AC.currentTime, sp = c.sp; setEngine(eng, sp.cyl, c.rpm, c.shiftT > 0 ? 0 : c.thr, 0.30 * (c.lim ? 0.75 + 0.25 * Math.sin(t * 160) : 1));
      const sl = clamp(Math.max(c.slideR * 0.5, c.slideF * 0.35), 0, 1) * smooth(2, 7, c.v + Math.abs(c.spin) * 0.35), k = sl * (1 - soft); tyre.g.gain.setTargetAtTime(k * 0.30, t, 0.045); const f = 690 + 210 * clamp(c.v / 25, 0, 1.4) + 160 * clamp(c.slideR / 4, 0, 1) + 30 * Math.sin(t * 9); tyre.f1.frequency.setTargetAtTime(f, t, 0.05); tyre.f2.frequency.setTargetAtTime(f * 1.52, t, 0.05); tyre.o.frequency.setTargetAtTime(f, t, 0.05); tyre.og.gain.setTargetAtTime(k * 0.20, t, 0.05);
      scrape.g.gain.setTargetAtTime(sl * soft * 0.34 + c.off * 0.12 * clamp(c.v / 12, 0, 1), t, 0.05); scrape.f.frequency.setTargetAtTime(soft > 0.8 ? 1500 + 900 * sl : 2900, t, 0.1); wind.g.gain.setTargetAtTime(0.16 * smooth(10, 50, c.v), t, 0.1); wind.f.frequency.setTargetAtTime(300 + c.v * 16, t, 0.1);
      turbo.g.gain.setTargetAtTime(sp.lag ? 0.022 * c.boost * c.boost : 0, t, 0.05); turbo.o.frequency.setTargetAtTime(2600 + 5200 * c.boost, t, 0.06); if (c.blow) { c.blow = 0; S.hiss(0.22, 5200, 0.24); }
      if (n) { const g = 0.18 * smooth(70, 6, n.d); setEngine(near, n.cyl, n.rpm, 0.7, g); } else near.g.gain.setTargetAtTime(0, t, 0.1); },
    // boost has two parts: the kick as it lights, then a roar for as long as it burns, cut short when you let go
    boost(k) { if (!(k > 0)) { S.hiss(0.16, 2600, 0.16, 1.2); return; } S.tone(150, 0.34, 0.5 * k, 'sine', 38); S.tone(90, 0.5, 0.22 * k, 'sawtooth', 320); S.hiss(0.5 * k, 700, 0.28, 0.5); S.hiss(0.22 * k, 3400, 0.5, 1.5, 0.04); },
    roar(on, v, draft) { if (!AC || !roar) return; const t = AC.currentTime; roar.g.gain.setTargetAtTime(on ? 0.34 : 0, t, on ? 0.05 : 0.03); roar.f.frequency.setTargetAtTime(700 + (v || 0) * 18, t, 0.08); tow.g.gain.setTargetAtTime(!on && draft > 0.3 ? 0.11 * Math.min(1, draft) : 0, t, 0.15); },
    quiet() { if (!AC || !live) return; live = false; const t = AC.currentTime; for (const x of [eng, near, tyre, scrape, wind, turbo, roar, tow]) x.g.gain.setTargetAtTime(0, t, 0.06); },
    tone(f, d, v, type, to, at) { if (!AC || mute) return; const t = AC.currentTime + (at || 0), o = AC.createOscillator(), g = AC.createGain(); o.type = type || 'sine'; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0004, t + d); o.connect(g); g.connect(out); o.start(t); o.stop(t + d + 0.03); },
    hiss(v, f, d, q, at) { if (!AC || mute) return; const t = AC.currentTime + (at || 0), s = AC.createBufferSource(), g = AC.createGain(), b = AC.createBiquadFilter(); s.buffer = noiseB; b.type = 'bandpass'; b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(f * 0.4, t + d); b.Q.value = q || 0.8; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0005, t + d); s.connect(b); b.connect(g); g.connect(out); s.start(t, Math.random()); s.stop(t + d + 0.05); },
    ui() { S.tone(520, 0.06, 0.07, 'triangle', 700); }, buy() { [523, 659, 784, 1046].forEach((f, i) => S.tone(f, 0.22, 0.09, 'triangle', 0, i * 0.06)); S.hiss(0.05, 6000, 0.2, 1, 0.1); }, no() { S.tone(190, 0.16, 0.10, 'square', 130); },
    link(n) { const f = 392 * Math.pow(2, Math.min(n, 14) * 2 / 12 / 1.4); S.tone(f, 0.16, 0.10, 'triangle'); S.tone(f * 1.5, 0.2, 0.06, 'sine', 0, 0.05); }, clip() { S.tone(1318, 0.25, 0.10, 'sine'); S.tone(1976, 0.3, 0.06, 'sine', 0, 0.04); }, wall() { S.hiss(0.10, 3600, 0.25, 2); S.tone(880, 0.12, 0.06, 'triangle', 1100); },
    bank(p) { const n = p > 8000 ? 4 : p > 2500 ? 3 : 2; for (let i = 0; i < n; i++) S.tone([523, 784, 1046, 1318][i], 0.3, 0.09, 'triangle', 0, i * 0.07); }, lose() { S.tone(330, 0.5, 0.10, 'sawtooth', 90); }, count(go) { S.tone(go ? 988 : 494, go ? 0.5 : 0.16, 0.12, 'square'); },
    crash(v) { const k = clamp(v / 12, 0.12, 1); S.hiss(0.55 * k, 900, 0.10 + 0.32 * k, 0.6); S.tone(120, 0.18 + 0.15 * k, 0.4 * k, 'sine', 42); if (k > 0.35) S.hiss(0.14 * k, 5200, 0.4, 3, 0.03); }, cone() { S.tone(300, 0.10, 0.16, 'triangle', 130); S.hiss(0.10, 1500, 0.07); },
    medal() { [523, 659, 784, 1046, 1318, 1568].forEach((f, i) => S.tone(f, 0.5, 0.09, 'triangle', 0, i * 0.09)); }
  };
  document.addEventListener('visibilitychange', () => { if (AC) { if (document.hidden) AC.suspend(); else if (!mute) AC.resume(); } });
  window.Snd = S;
})();
