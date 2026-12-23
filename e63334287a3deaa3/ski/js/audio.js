/*
 * Powder Flip: every sound, made in code. Wind that rises with speed, edges on snow and ice, a hush in the air, the landing, a bell,
 * and quiet music whose layers arrive one by one as your multiplier climbs.
 */
(function () {
  'use strict';
  const PF = window.PF, { clamp, lerp } = PF;
  let ac = null, out, sfx, mus, lp, wind, wG, wF, edge, eG, eF, rail, rG, buf, vol = { music: 0.7, sfx: 0.9 }, next = 0, beat = 0, heat = 0, on = false;
  const A = PF.Audio = {
    get ready() { return !!ac; },
    start() {
      if (ac) { if (ac.state === 'suspended') ac.resume(); return; } const C = window.AudioContext || window.webkitAudioContext; if (!C) return; try { ac = new C(); } catch (e) { return; }
      const comp = ac.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4; out = ac.createGain(); out.gain.value = 1.65; out.connect(comp); comp.connect(ac.destination); sfx = ac.createGain(); sfx.connect(out); mus = ac.createGain(); lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 9000; mus.connect(lp); lp.connect(out);
      buf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = buf.getChannelData(0); let b = 0; for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; b = b * 0.96 + w * 0.04; d[i] = w * 0.5 + b * 2.2; }
      const loop = (type, f, q) => { const s = ac.createBufferSource(); s.buffer = buf; s.loop = true; const F = ac.createBiquadFilter(); F.type = type; F.frequency.value = f; F.Q.value = q; const g = ac.createGain(); g.gain.value = 0; s.connect(F); F.connect(g); g.connect(sfx); s.start(0, Math.random()); return [F, g]; };
      [wF, wG] = loop('bandpass', 400, 0.7); [eF, eG] = loop('bandpass', 2600, 0.6); [, rG] = loop('bandpass', 1500, 5); A.volume(vol); next = ac.currentTime + 0.1; on = true;
      // an echo off the far side of the valley
      const dl = ac.createDelay(1), fb = ac.createGain(), dg = ac.createGain(); dl.delayTime.value = 0.36; fb.gain.value = 0.36; dg.gain.value = 0.3; A.echo = dl; dl.connect(fb); fb.connect(dl); dl.connect(dg); dg.connect(mus);
    },
    volume(v) { vol = Object.assign(vol, v); if (ac) { sfx.gain.setTargetAtTime(vol.sfx, ac.currentTime, 0.05); mus.gain.setTargetAtTime(vol.music * 0.5, ac.currentTime, 0.05); } },
    hold(h) { if (ac) { if (h) ac.suspend(); else ac.resume(); } },
    // every frame: speed, how hard the edges bite, on the snow or not, ice, on a rail, multiplier
    tick(v, cut, air, ice, sl, mult, playing) {
      if (!ac || ac.state !== 'running') return; const t = ac.currentTime, k = clamp(v / 34, 0, 1.2), set = (p, x, c) => p.setTargetAtTime(x, t, c);
      set(wG.gain, playing ? (air ? 0.035 + 0.10 * k * k : 0.03 + 0.26 * k * k) : 0.02, air ? 0.18 : 0.12); set(wF.frequency, air ? 260 + 300 * k : 320 + 900 * k, 0.15);
      set(eG.gain, playing && !air && !sl ? (0.018 + 0.05 * k + cut * 0.30) * (ice > 0.5 ? 0.7 : 1) : 0, 0.05); set(eF.frequency, lerp(1900 + cut * 1500, 5200, ice), 0.08); set(eF.Q, ice > 0.5 ? 3.5 : 0.6, 0.1); set(rG.gain, sl ? 0.3 : 0, 0.03);
      set(lp.frequency, !playing ? 2400 : air ? 1300 : 9000, air ? 0.12 : 0.3); heat += ((playing ? mult : 1) - heat) * 0.02; music(t);
    },
    land(into, q) { if (!ac) return; const k = clamp(into / 14, 0.15, 1); thump(130 - 40 * k, 0.28, 0.75 * k); noise(700, 0.8, 0.32, 0.5 * k, 'lowpass'); if (q === 2) { note(1174.7, 0.5, 0.05, 'sine'); note(1760, 0.7, 0.035, 'sine', 0.05); } if (!q) noise(3200, 2, 0.4, 0.25, 'bandpass'); },
    pop(lip) { if (!ac) return; noise(1300, 0.7, 0.16, 0.24, 'bandpass'); thump(170, 0.1, 0.25); if (lip) note(587.3, 0.25, 0.05, 'triangle'); },
    trick(m) { if (!ac) return; const s = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21]; const f = 587.3 * Math.pow(2, s[Math.min(9, m - 1)] / 12); note(f, 0.5, 0.09, 'triangle'); note(f * 1.5, 0.6, 0.05, 'sine', 0.07); },
    rot(n) { if (ac) note(440 * Math.pow(2, Math.min(n, 9) * 2 / 12), 0.12, 0.035, 'sine'); }, grab() { if (ac) noise(2400, 3, 0.06, 0.3, 'bandpass'); },
    bell() { if (!ac) return; for (const [r, g, t] of [[1, 0.16, 2.4], [2.76, 0.08, 1.5], [5.4, 0.045, 0.8], [0.5, 0.06, 2]]) note(830 * r, t, g, 'sine'); },
    rail(k) { if (ac) { note(k === 'log' ? 190 : k === 'ice' ? 1300 : 520, 0.25, 0.14, 'triangle'); noise(2000, 2, 0.08, 0.4, 'bandpass'); } },
    crash(why) { if (!ac) return; thump(75, 0.5, 1); noise(420, 0.6, 0.9, 0.7, 'lowpass'); if (/tree|house/.test(why)) thump(210, 0.12, 0.6); note(293.7, 1.4, 0.07, 'triangle', 0.15); note(220, 1.8, 0.07, 'triangle', 0.4); },
    goal() { if (ac) [587.3, 740, 880, 1174.7].forEach((f, i) => note(f, 0.5, 0.07, 'triangle', i * 0.08)); }, click() { if (ac) note(660, 0.07, 0.05, 'sine'); }, close() { if (ac) noise(1000, 1.5, 0.22, 0.3, 'bandpass'); }
  };
  function note(f, len, g, type, at, to) { const t = ac.currentTime + (at || 0), o = ac.createOscillator(), a = ac.createGain(); o.type = type; o.frequency.value = f; a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(g, t + 0.008); a.gain.exponentialRampToValueAtTime(0.0004, t + len); o.connect(a); a.connect(to || sfx); o.start(t); o.stop(t + len + 0.05); }
  function thump(f, len, g) { const t = ac.currentTime, o = ac.createOscillator(), a = ac.createGain(); o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 0.35, t + len); a.gain.setValueAtTime(g, t); a.gain.exponentialRampToValueAtTime(0.001, t + len); o.connect(a); a.connect(sfx); o.start(t); o.stop(t + len + 0.05); }
  function noise(f, q, len, g, type) { const t = ac.currentTime, s = ac.createBufferSource(), F = ac.createBiquadFilter(), a = ac.createGain(); s.buffer = buf; F.type = type; F.frequency.setValueAtTime(f, t); F.frequency.exponentialRampToValueAtTime(f * 0.5, t + len); F.Q.value = q; a.gain.setValueAtTime(g, t); a.gain.exponentialRampToValueAtTime(0.001, t + len); s.connect(F); F.connect(a); a.connect(sfx); s.start(t, Math.random()); s.stop(t + len + 0.05); }

  // ---------- the music: four slow chords in D, 80 beats a minute, a plucked line over them ----------
  const D = 146.83, st = (n) => D * Math.pow(2, n / 12), CH = [[0, 7, 14, 16, 21], [-3, 4, 12, 14, 19], [-7, 5, 9, 12, 16], [-5, 2, 9, 14, 19]], BASS = [0, -3, -7, -5], LINE = [0, 2, 4, 1, 3, 2, 4, 3, 0, 3, 2, 4, 1, 4, 3, 2];
  function pad(f, t, len, g) { const o = ac.createOscillator(), o2 = ac.createOscillator(), a = ac.createGain(), F = ac.createBiquadFilter(); F.type = 'lowpass'; F.frequency.value = 900; o.type = 'triangle'; o2.type = 'sawtooth'; o.frequency.value = f; o2.frequency.value = f * 1.004; const g2 = ac.createGain(); g2.gain.value = 0.22; a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(g, t + len * 0.35); a.gain.linearRampToValueAtTime(0, t + len * 1.15); o.connect(a); o2.connect(g2); g2.connect(a); a.connect(F); F.connect(mus); o.start(t); o2.start(t); o.stop(t + len * 1.2); o2.stop(t + len * 1.2); }
  function pluck(f, t, g, len) { const o = ac.createOscillator(), o2 = ac.createOscillator(), a = ac.createGain(), b = ac.createGain(); o.type = 'sine'; o2.type = 'sine'; o.frequency.value = f; o2.frequency.value = f * 3.01; b.gain.setValueAtTime(g * 0.3, t); b.gain.exponentialRampToValueAtTime(0.0004, t + len * 0.3); a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(g, t + 0.006); a.gain.exponentialRampToValueAtTime(0.0004, t + len); o.connect(a); o2.connect(b); for (const q of [a, b]) { q.connect(mus); q.connect(A.echo); } o.start(t); o2.start(t); o.stop(t + len); o2.stop(t + len); }
  function music(now) {
    if (vol.music <= 0.01) { next = now + 0.1; return; } if (next < now - 0.5) next = now + 0.05; const E = 0.375;
    while (next < now + 0.25) {
      const b = beat % 64, c = CH[(b >> 4) % 4], t = next, h = heat;
      if (b % 16 === 0) for (const n of c.slice(0, 4)) pad(st(n + (n < 3 ? 12 : 0)), t, 16 * E, 0.055);
      if (b % 2 === 0 || h > 2.4) { const n = c[LINE[b % 16]]; pluck(st(n + 12), t, (b % 4 === 0 ? 0.13 : 0.085) * (0.7 + 0.3 * Math.min(1, h / 3)), 1.3); }
      if (h > 1.7 && (b % 8 === 0 || (h > 3.4 && b % 8 === 5))) pluck(st(BASS[(b >> 4) % 4] - 12), t, 0.26, 1.4);
      if (h > 3.2 && b % 2 === 1) { const s = ac.createBufferSource(), F = ac.createBiquadFilter(), a = ac.createGain(); s.buffer = buf; F.type = 'highpass'; F.frequency.value = 6500; a.gain.setValueAtTime(0.05, t); a.gain.exponentialRampToValueAtTime(0.0005, t + 0.07); s.connect(F); F.connect(a); a.connect(mus); s.start(t, Math.random()); s.stop(t + 0.1); }
      if (h > 4.6 && b % 4 === 2) { const o = ac.createOscillator(), a = ac.createGain(); o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(45, t + 0.12); a.gain.setValueAtTime(0.22, t); a.gain.exponentialRampToValueAtTime(0.001, t + 0.2); o.connect(a); a.connect(mus); o.start(t); o.stop(t + 0.22); }
      if (h > 5.8 && b % 4 === 3) pluck(st(c[4 - (b >> 2) % 3] + 24), t, 0.07, 1.6);
      beat++; next += E;
    }
  }
})();
