/*
 * Curb Club: all sound, made in code with Web Audio. Four short original tunes (written here as notes, no samples and no
 * one else's songs) and the noises of a board. CA.start() after the first click; CA.set({ sfx, mus }) 0..1.
 */
(function () {
'use strict';
const CA = window.CA = { on: false, vol: { sfx: 0.8, mus: 0.5 } }; let ctx = null, master, sfx, mus, noise, roll, grd, wind, song = null, next = 0, stp = 0, timer = 0, fuzz;
const hz = (n) => 440 * Math.pow(2, (n - 69) / 12);
CA.start = () => {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; } const A = window.AudioContext || window.webkitAudioContext; if (!A) return; try { ctx = new A(); } catch (e) { return; }
  master = ctx.createDynamicsCompressor(); master.threshold.value = -14; master.ratio.value = 5; master.connect(ctx.destination); sfx = ctx.createGain(); mus = ctx.createGain(); sfx.connect(master); const mud = ctx.createBiquadFilter(), air = ctx.createBiquadFilter(); mud.type = 'peaking'; mud.frequency.value = 190; mud.Q.value = 0.7; mud.gain.value = -5; air.type = 'highshelf'; air.frequency.value = 1500; air.gain.value = 6; mus.connect(mud); mud.connect(air); air.connect(master); // laptop and phone speakers barely play the low end
  CA.set({});
  noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const d = noise.getChannelData(0); let q = 0; for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const loop = (type, f, Q) => { const s = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noise; s.loop = true; fl.type = type; fl.frequency.value = f; fl.Q.value = Q; g.gain.value = 0; s.connect(fl); fl.connect(g); g.connect(sfx); s.start(); return { f: fl, g }; };
  roll = loop('bandpass', 300, 0.8); wind = loop('bandpass', 700, 0.4); grd = loop('bandpass', 2600, 3); const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 180; const og = ctx.createGain(); og.gain.value = 0; o.connect(og); og.connect(grd.f); o.start(); grd.o = o; grd.og = og;
  fuzz = ctx.createWaveShaper(); const c = new Float32Array(1024); for (let i = 0; i < 1024; i++) { const x = i / 511.5 - 1; c[i] = Math.tanh(x * 7) * 0.8; } fuzz.curve = c; const cab = ctx.createBiquadFilter(); cab.type = 'lowpass'; cab.frequency.value = 5200; const fg = ctx.createGain(); fg.gain.value = 0.42; const pres = ctx.createBiquadFilter(); pres.type = 'peaking'; pres.frequency.value = 2200; pres.Q.value = 0.8; pres.gain.value = 7; fuzz.connect(cab); cab.connect(pres); pres.connect(fg); fg.connect(mus); CA.on = true; if (CA.want != null) CA.play(CA.want);
  document.addEventListener('visibilitychange', () => { if (document.hidden) ctx.suspend(); else ctx.resume(); });
};
CA.set = (v) => { Object.assign(CA.vol, v); if (!ctx) return; sfx.gain.setTargetAtTime(CA.vol.sfx * 0.9, ctx.currentTime, 0.03); mus.gain.setTargetAtTime(CA.vol.mus * 0.55, ctx.currentTime, 0.05); };
const env = (g, t, a, v, d) => { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); };
function tone(type, f, f2, t, v, d, to, a) { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d); env(g, t, a || 0.004, v, d); o.connect(g); g.connect(to || sfx); o.start(t); o.stop(t + d + 0.1); }
function hiss(type, f, Q, t, v, d, to, f2) { const s = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noise; fl.type = type; fl.frequency.setValueAtTime(f, t); if (f2) fl.frequency.exponentialRampToValueAtTime(f2, t + d); fl.Q.value = Q; env(g, t, 0.002, v, d); s.connect(fl); fl.connect(g); g.connect(to || sfx); s.start(t, Math.random()); s.stop(t + d + 0.1); }
CA.fx = (n, k) => {
  if (!ctx || ctx.state !== 'running') return; const t = ctx.currentTime; k = k == null ? 1 : k;
  if (n === 'pop') { hiss('bandpass', 1500, 1.2, t, 0.9, 0.07); tone('triangle', 260, 90, t, 0.5, 0.09); hiss('highpass', 4000, 0.5, t, 0.3, 0.03); }
  if (n === 'land') { hiss('lowpass', 900, 0.7, t, 0.35 + k * 0.55, 0.1 + k * 0.08); tone('sine', 150, 52, t, 0.4 + k * 0.4, 0.14); hiss('bandpass', 2400, 1.2, t + 0.012, 0.6, 0.05); }
  if (n === 'caught') { hiss('bandpass', 2100, 1.4, t, 1, 0.05); tone('triangle', 520, 300, t, 0.28, 0.05); } if (n === 'flip') hiss('bandpass', 900, 0.8, t, 0.7, 0.2, null, 3000); if (n === 'grind') { hiss('bandpass', 3000, 2, t, 0.8, 0.09); tone('square', 420, 300, t, 0.14, 0.1); }
  if (n === 'wall') { hiss('lowpass', 500, 0.6, t, 0.9, 0.12); tone('sine', 110, 50, t, 0.6, 0.12); } if (n === 'bail') { for (let i = 0; i < 4; i++) { hiss('lowpass', 700 - i * 90, 0.7, t + i * 0.13, 0.9 - i * 0.18, 0.12); tone('triangle', 300 - i * 40, 80, t + 0.05 + i * 0.16, 0.25, 0.08); } }
  if (n === 'letter') [76, 80, 83, 88].forEach((q, i) => tone('square', hz(q), 0, t + i * 0.06, 0.2, 0.16)); if (n === 'item') [71, 78].forEach((q, i) => tone('square', hz(q), 0, t + i * 0.07, 0.2, 0.18)); if (n === 'goal') [64, 68, 71, 76, 80, 83].forEach((q, i) => { tone('square', hz(q), 0, t + i * 0.075, 0.13, 0.3); tone('triangle', hz(q - 12), 0, t + i * 0.075, 0.2, 0.3); });
  if (n === 'gap') [69, 76, 81].forEach((q, i) => tone('sawtooth', hz(q), 0, t + i * 0.05, 0.2, 0.22)); if (n === 'bank') tone('triangle', hz(64 + Math.min(20, k)), hz(76 + Math.min(20, k)), t, 0.32, 0.16); if (n === 'hot') { hiss('bandpass', 500, 1, t, 0.4, 0.5, null, 5000); [64, 71, 76].forEach((q) => tone('sawtooth', hz(q), 0, t + 0.1, 0.09, 0.6)); } if (n === 'sig') { [52, 59, 64, 71].forEach((q, i) => tone('sawtooth', hz(q), hz(q + 12), t + i * 0.02, 0.1, 0.6)); hiss('bandpass', 700, 0.8, t, 0.5, 0.6, null, 6000); }
  if (n === 'tick') tone('square', 880, 0, t, 0.12, 0.05); if (n === 'horn') { tone('sawtooth', 233, 0, t, 0.25, 0.9); tone('sawtooth', 294, 0, t, 0.25, 0.9); } if (n === 'ui') tone('square', 520, 660, t, 0.13, 0.05); if (n === 'bad') tone('sawtooth', 220, 110, t, 0.2, 0.35);
};
// the wheels, the rail and the wind follow the skater every frame
CA.ride = (o) => { if (!ctx) return; const t = ctx.currentTime, s = o.speed || 0, G = (n, v) => n.gain.setTargetAtTime(v, t, 0.03); G(roll.g, o.st === 'ground' ? Math.min(0.42, s * 0.03) * (o.man ? 0.6 : 1) : 0); roll.f.frequency.setTargetAtTime(160 + s * 34 + (o.wood ? -40 : 60), t, 0.05); G(wind.g, o.st === 'air' ? Math.min(0.2, s * 0.012) : 0); wind.f.frequency.setTargetAtTime(400 + s * 60, t, 0.1); const g = o.st === 'grind'; G(grd.g, g ? (o.metal ? 0.36 : 0.22) : 0); G(grd.og, g && o.metal ? 0.5 : 0); grd.f.frequency.setTargetAtTime((o.metal ? 2500 : 900) + s * 60, t, 0.05); grd.o.frequency.setTargetAtTime(150 + s * 9 + Math.random() * 14, t, 0.02); };

// ---------- music ----------
// Each song: beats a minute, a chord root per bar (midi), and patterns of 16 steps. d drums: k kick, s snare, h hat, o open hat.
const SONGS = [
  { n: 'Last Bell', bpm: 172, roots: [40, 40, 43, 45, 40, 40, 47, 45], minor: 1, d: ['k.h.s.h.k.k.s.h.', 'k.h.s.hkk.h.s.o.'], bass: 'x.x.x.x.x.x.x.x.', gtr: 'x..xx.x.x..xx.x.', lead: [[0, 7, 0, 10, 0, 7, 0, 5], [0, 7, 0, 12, 0, 10, 0, 7]], lt: 'square', ls: 2 },
  { n: 'Night Bus', bpm: 104, roots: [45, 45, 41, 43], minor: 1, d: ['k.hhs.hhk.khs.hh', 'k.hks.hhk.khs.oh'], bass: 'x..x..x.x.x...xo', gtr: 'x..x..x.x..x..x.', lead: [[12, 0, 10, 7, 0, 5, 7, 0], [12, 0, 15, 12, 0, 10, 7, 0]], lt: 'triangle', ls: 2, clean: 1 },
  { n: 'Forklift Waltz', bpm: 152, roots: [38, 38, 41, 36, 38, 38, 45, 43], minor: 1, d: ['k..ks..hk.kks..h', 'k..ks.k.k.k.s.ss'], bass: 'x..xx..xx.xxx..x', gtr: 'xxx.xxx.xxx.x.x.', lead: [[0, 0, 7, 8, 0, 7, 3, 0], [0, 0, 7, 8, 0, 12, 10, 7]], lt: 'sawtooth', ls: 2 },
  { n: 'Sea Level', bpm: 186, roots: [43, 38, 40, 36], minor: 0, d: ['k.h.s.h.k.h.s.h.', 'k.h.s.h.k.k.s.s.'], bass: 'xxxxxxxxxxxxxxxx', gtr: 'x.x.x.xxx.x.x.xx', lead: [[12, 14, 16, 0, 14, 12, 7, 0], [12, 14, 16, 19, 0, 16, 14, 12]], lt: 'square', ls: 2 }
];
CA.SONGS = SONGS;
function drum(c, t) { if (c === 'k') tone('sine', 150, 42, t, 0.8, 0.16, mus), hiss('bandpass', 3200, 1, t, 0.16, 0.012, mus); else if (c === 's') { hiss('bandpass', 1900, 0.7, t, 0.6, 0.14, mus); tone('triangle', 210, 120, t, 0.35, 0.09, mus); } else if (c === 'h') hiss('highpass', 7800, 0.6, t, 0.16, 0.035, mus); else if (c === 'o') hiss('highpass', 7000, 0.6, t, 0.2, 0.2, mus); }
function strum(root, minor, t, d, clean) { for (const [n, v] of clean ? [[12, 0.05], [12 + (minor ? 3 : 4), 0.05], [19, 0.05]] : [[0, 0.14], [7, 0.12], [12, 0.09]]) { for (const det of clean ? [0] : [-5, 6]) { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = clean ? 'square' : 'sawtooth'; o.frequency.value = hz(root + n + (clean ? 12 : 0)); o.detune.value = det; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + 0.004); g.gain.setTargetAtTime(0.0001, t + d * 0.7, 0.03); o.connect(g); g.connect(clean ? mus : fuzz); o.start(t); o.stop(t + d + 0.2); } } }
function pump() {
  if (!ctx || ctx.state !== 'running' || !song) return; const S = song, q = 60 / S.bpm / 4; if (next < ctx.currentTime - 0.3) next = ctx.currentTime + 0.05;
  while (next < ctx.currentTime + 0.22) {
    const bar = Math.floor(stp / 16), i = stp % 16, sec = Math.floor(bar / 8) % 4, root = S.roots[bar % S.roots.length], t = next, dr = S.d[bar % 4 === 3 ? 1 : 0][i]; // four sections of eight bars: riff, tune, breakdown, tune
    if (sec !== 2 || bar % 8 > 3) drum(dr, t); else if (i % 4 === 0) drum(i % 8 ? 's' : 'k', t); if (i === 0 && bar % 8 === 0) hiss('highpass', 5200, 0.4, t, 0.3, 1.1, mus);
    if (S.bass[i] !== '.') tone('triangle', hz(root - 12 + 12 * (S.bass[i] === 'o')), 0, t, 0.32, q * (S.clean ? 3.2 : 1.7), mus), tone('sawtooth', hz(root), 0, t, 0.1, q * (S.clean ? 2.8 : 1.4), mus); if (S.gtr[i] === 'x' && !(sec === 2 && bar % 8 < 4)) strum(root, S.minor, t, q * 1.3, S.clean);
    if (sec % 2 === 1 && i % S.ls === 0) { const l = S.lead[bar % 2][i / S.ls]; if (l) { tone(S.lt, hz(root + 24 + l), 0, t, 0.1, q * 2.4, mus, 0.01); tone(S.lt, hz(root + 24 + l) * 1.004, 0, t + 0.02, 0.05, q * 2.2, mus, 0.01); } }
    next += q; stp++;
  }
}
CA.play = (i) => { CA.want = i; if (!ctx) return; if (song === SONGS[i]) return; song = SONGS[i]; stp = 0; next = ctx.currentTime + 0.1; clearInterval(timer); timer = setInterval(pump, 60); };
CA.stop = () => { CA.want = null; song = null; clearInterval(timer); };
})();
