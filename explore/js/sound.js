/*
 * Explore: what you hear (see explore/ in README.md). Wind, leaves, birds by day and crickets by night, small waves
 * where there is a shore, your own steps on stone or grass, and a tower bell that strikes the hour. All of it is made with Web Audio; there are no recordings.
 */
(function (G) {
  'use strict';
  const EX = G.EX = G.EX || {}, C = G.AudioContext || G.webkitAudioContext;
  EX.Sound = function () {
    const A = this; let ac = null, out = null, wind = null, windF = null, leaf = null, wave = null, wash = null, noise = null, nextBird = 0, nextCricket = 0, on = false;
    const make = () => {
      ac = new C(); out = ac.createGain(); out.gain.value = 0; const cmp = ac.createDynamicsCompressor(); out.connect(cmp); cmp.connect(ac.destination);
      noise = ac.createBuffer(1, ac.sampleRate * 4, ac.sampleRate); const d = noise.getChannelData(0); let a = 0, b = 0, c = 0; for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; a = 0.997 * a + w * 0.029; b = 0.985 * b + w * 0.032; c = 0.95 * c + w * 0.048; d[i] = (a + b + c + w * 0.05) * 0.9; } for (let i = 0; i < 4000; i++) { const t = i / 4000; d[i] = d[i] * t + d[d.length - 4000 + i] * (1 - t); }
      const loop = (type, f, q, g) => { const s = ac.createBufferSource(), l = ac.createBiquadFilter(), v = ac.createGain(); s.buffer = noise; s.loop = true; s.loopEnd = 4 - 4000 / ac.sampleRate; l.type = type; l.frequency.value = f; l.Q.value = q; v.gain.value = g; s.connect(l); l.connect(v); v.connect(out); s.start(0, Math.random() * 3); return [v, l]; };
      [wind, windF] = loop('lowpass', 420, 0.3, 0.16); [leaf] = loop('bandpass', 4200, 0.5, 0.02); [wave] = loop('lowpass', 520, 0.2, 0); [wash] = loop('bandpass', 1500, 0.4, 0);
    };
    A.on = v => { if (!C) return; if (v && !ac) make(); on = v; if (!ac) return; if (v && ac.state === 'suspended') ac.resume(); out.gain.cancelScheduledValues(ac.currentTime); out.gain.setTargetAtTime(v ? 0.55 : 0, ac.currentTime, 0.25); };
    A.rest = v => { if (ac && on) v ? ac.suspend() : ac.resume(); };
    const chirp = (t, f, pan, vol) => { const o = ac.createOscillator(), g = ac.createGain(), p = ac.createStereoPanner ? ac.createStereoPanner() : null; o.type = 'sine'; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * (0.72 + Math.random() * 0.7), t + 0.07); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.11); o.connect(g); if (p) { p.pan.value = pan; g.connect(p); p.connect(out); } else g.connect(out); o.start(t); o.stop(t + 0.13); };
    A.step = (kind, run) => {   // a footfall: a soft knock, and the scuff of what it lands on
      if (!on || !ac) return; const t = ac.currentTime, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), hard = kind === 'stone', v = (run ? 0.42 : 0.24) * (0.8 + Math.random() * 0.4); s.buffer = noise; f.type = 'bandpass'; f.frequency.value = (hard ? 900 : kind === 'leaves' ? 3800 : 520) * (0.85 + Math.random() * 0.3); f.Q.value = hard ? 1.1 : 0.6; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.008); g.gain.exponentialRampToValueAtTime(0.001, t + (hard ? 0.09 : kind === 'leaves' ? 0.24 : 0.15)); s.connect(f); f.connect(g); g.connect(out); s.start(t, Math.random() * 3); s.stop(t + 0.3);
    };
    A.bell = (n, vol) => {   // a big bell: a hum, a strike note and the partials between them, each dying at its own pace
      if (!on || !ac) return; for (let k = 0; k < n; k++) { const t = ac.currentTime + 0.1 + k * 2.1; [[0.5, 1, 7], [1, 0.8, 5], [1.19, 0.6, 4], [1.5, 0.35, 3], [2, 0.6, 2.6], [2.67, 0.25, 1.6], [3.01, 0.2, 1.2], [4.1, 0.12, 0.7]].forEach(q => { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = 196 * q[0] * (1 + (Math.random() - 0.5) * 0.002); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(q[1] * vol * 0.16, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + q[2]); o.connect(g); g.connect(out); o.start(t); o.stop(t + q[2] + 0.1); }); }
    };
    // called now and then with the height of the sun (degrees), how open the sky is here (0 to 1), how high up you are, and how near the
    // sea is (0 to 1)
    A.tick = (el, open, up, season, sea) => {
      if (!on || !ac) return; const t = ac.currentTime, gust = 0.5 + 0.5 * Math.sin(t * 0.21) * Math.sin(t * 0.083 + 1); wind.gain.setTargetAtTime(0.07 + gust * 0.12 + Math.min(1, up / 60) * 0.22, t, 0.8); windF.frequency.setTargetAtTime(260 + gust * 340 + up * 3, t, 0.8); leaf.gain.setTargetAtTime((0.008 + gust * 0.03) * (1.15 - open), t, 0.7);
      if (sea > 0 || wave.live) { const s = Math.max(0, Math.sin(t * 0.83) * 0.6 + Math.sin(t * 1.31 + 2) * 0.4), k = (sea || 0) * (0.25 + 0.75 * s); wave.live = sea > 0; wave.gain.setTargetAtTime(k * 0.16, t, 0.35); wash.gain.setTargetAtTime(k * s * 0.05, t + 0.25, 0.4); }   // each wave swells, then breaks
      if (el > 1 && up < 50 && t > nextBird) { nextBird = t + 1.5 + Math.random() * (season === 'spring' ? 4 : 9); const f = 2300 + Math.random() * 2600, pan = Math.random() * 2 - 1, v = 0.012 + Math.random() * 0.03, n = 2 + (Math.random() * 5 | 0), gap = 0.09 + Math.random() * 0.12; for (let i = 0; i < n; i++) chirp(t + 0.05 + i * gap, f * (0.94 + Math.random() * 0.12), pan, v); }
      if (el < -1 && up < 40 && season !== 'spring' && t > nextCricket) { nextCricket = t + 0.55 + Math.random() * 0.5; for (let i = 0; i < 3; i++) chirp(t + 0.02 + i * 0.045, 4300, 0.5, 0.006); }
    };
  };
})(window);
