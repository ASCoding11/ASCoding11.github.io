/*
 * Long Hunt: every sound, made with Web Audio (no files). LH.audio.start() on the first tap or key; then the named calls.
 * LH.audio.volume(0..1), LH.audio.place(id, time, wind) sets the background for a hunt, LH.audio.quiet(true) fades it out.
 */
(function () {
'use strict';
window.LH = window.LH || {};
let C = null, out, sfx, amb, echo, noiseB, vol = .8, bed = [], timer = 0, where = null, hush = false, heart = 0;
const rnd = (a, b) => a + (b - a) * Math.random();
function start() {
  if (C) { if (C.state === 'suspended') C.resume().catch(() => {}); return; } const K = window.AudioContext || window.webkitAudioContext; if (!K) return;
  try { C = new K(); } catch (e) { return; }
  out = C.createDynamicsCompressor(); out.threshold.value = -14; out.ratio.value = 5; const m = C.createGain(); m.gain.value = vol; out.connect(m); m.connect(C.destination); out.master = m; sfx = C.createGain(); sfx.connect(out); amb = C.createGain(); amb.gain.value = 0; amb.connect(out);
  const n = C.sampleRate * 2; noiseB = C.createBuffer(1, n, C.sampleRate); const d = noiseB.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  // the valley's echo: a few late, dull repeats in a wash
  // (it's made after the first sound, one side at a time: a phone needs a while for it. What only falls away is multiplied down from the sample before)
  const R = C.sampleRate, L = R * 3.4 | 0, ir = C.createBuffer(2, L, R), side = (ch) => { const q = ir.getChannelData(ch), es = [[.32 + ch * .05, .8, .05], [.71 - ch * .06, .5, .09], [1.18 + ch * .07, .34, .14], [1.9, .16, .22]].map(([e, g, w]) => ({ i: Math.floor(e * R) + 1, v: g * .55 * Math.exp(-((Math.floor(e * R) + 1) / R - e) / w), k: Math.exp(-1 / R / w) })), k0 = Math.exp(-1.5 / R); let lp = 0, d = .1; for (let i = 0; i < L; i++) { const t = i / R; let a = t < 1 / 9 ? d * t * 9 : d; d *= k0; for (let j = 0; j < 4; j++) { const e = es[j]; if (i >= e.i) { a += e.v; e.v *= e.k; } } lp += (Math.random() * 2 - 1 - lp) * (.32 / (1 + t * 1.3)); q[i] = lp * a; } };
  setTimeout(() => { side(0); setTimeout(() => { side(1); echo.buffer = ir; }, 60); }, 120);
  echo = C.createConvolver(); const eg = C.createGain(); eg.gain.value = .9; echo.connect(eg); eg.connect(out); if (where) place(...where);
}
function env(g, t, a, peak, d, end) { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(end || .0008, t + a + d); }
function noise(t, o) { const s = C.createBufferSource(), f = C.createBiquadFilter(), g = C.createGain(); s.buffer = noiseB; s.loop = true; f.type = o.type || 'bandpass'; f.frequency.setValueAtTime(o.f, t); if (o.f2) f.frequency.exponentialRampToValueAtTime(o.f2, t + o.d); f.Q.value = o.q || .8; env(g, t, o.a || .002, o.g, o.d); s.connect(f); f.connect(g); g.connect(o.to || sfx); if (o.wet) { const w = C.createGain(); w.gain.value = o.wet; g.connect(w); w.connect(echo); } s.start(t, Math.random()); s.stop(t + (o.a || 0) + o.d + .05); }
function tone(t, o) { const s = C.createOscillator(), g = C.createGain(); s.type = o.type || 'sine'; s.frequency.setValueAtTime(o.f, t); if (o.f2) s.frequency.exponentialRampToValueAtTime(o.f2, t + (o.ft || o.d)); env(g, t, o.a || .003, o.g, o.d); s.connect(g); g.connect(o.to || sfx); if (o.wet) { const w = C.createGain(); w.gain.value = o.wet; g.connect(w); w.connect(echo); } s.start(t); s.stop(t + (o.a || 0) + o.d + .05); }
const on = () => C && C.state === 'running', now = (d) => C.currentTime + (d || 0);
const A = {
  start, get ready() { return !!C; },
  volume(v) { vol = v; if (out) out.master.gain.setTargetAtTime(v, C.currentTime, .05); },
  suspend(v) { if (C) (v ? C.suspend() : C.resume()).catch(() => {}); },
  shot(m) { if (!on()) return; const t = now(), k = [1, .62, .42, .28][m || 0], wet = [1, .5, .3, .16][m || 0]; noise(t, { type: 'highpass', f: m ? 900 : 1500, d: m ? .07 : .05, g: 1.5 * k }); noise(t, { type: 'lowpass', f: m ? 1400 : 5200, f2: 180, d: m ? .2 : .34, g: 1.7 * k, wet }); tone(t, { f: 150, f2: 42, d: .26, g: 1.5 * k, wet: wet * .5 }); if (m) noise(t, { f: 2600, q: 1.4, d: .12, g: .35 }); },
  bolt(d) { if (!on()) return; const t = now(), c = (at, f, g) => { noise(t + at, { f, q: 3.5, d: .035, g }); tone(t + at, { type: 'triangle', f: f * .5, f2: f * .35, d: .04, g: g * .25 }); }; c(d * .12, 2300, .45); noise(t + d * .26, { f: 1500, f2: 2600, q: 1.6, d: d * .18, g: .16 }); c(d * .46, 1700, .6); noise(t + d * .56, { f: 2500, f2: 1400, q: 1.6, d: d * .18, g: .16 }); c(d * .77, 1500, .65); c(d * .9, 2700, .45); tone(t + d * .5 + .3, { f: 4200, f2: 3900, d: .1, g: .035 }); },
  dry() { if (!on()) return; noise(now(), { f: 3200, q: 5, d: .03, g: .5 }); },
  load(d) { if (!on()) return; const t = now(); noise(t + d * .2, { f: 1300, q: 3, d: .05, g: .5 }); noise(t + d * .34, { f: 700, q: 1, d: .12, g: .14 }); noise(t + d * .72, { f: 1000, q: 2.5, d: .06, g: .75 }); tone(t + d * .72, { f: 210, f2: 120, d: .07, g: .35 }); },
  thud(d, big) { if (!on()) return; const t = now(d); noise(t, { type: 'lowpass', f: 700, f2: 160, d: .12, g: big ? .5 : .35, wet: .15 }); tone(t, { f: big ? 95 : 130, f2: 50, d: .14, g: .4 }); },
  dirt(d) { if (!on()) return; noise(now(d), { f: 900, f2: 300, q: .7, d: .16, g: .2, wet: .1 }); }, wood(d) { if (!on()) return; const t = now(d); noise(t, { f: 1500, q: 2.5, d: .05, g: .4, wet: .2 }); tone(t, { type: 'triangle', f: 330, f2: 210, d: .07, g: .22 }); }, rock(d) { if (!on()) return; const t = now(d); tone(t, { type: 'triangle', f: 2600, f2: 900, d: .4, g: .1, wet: .4 }); noise(t, { f: 3400, q: 3, d: .05, g: .3, wet: .2 }); }, splash(d) { if (!on()) return; noise(now(d), { f: 1100, f2: 2600, q: .6, a: .03, d: .35, g: .22, wet: .1 }); },
  whistle() { if (!on()) return; const t = now(); tone(t, { f: 1750, f2: 2450, ft: .16, a: .02, d: .2, g: .12, wet: .35 }); tone(t + .24, { f: 2400, f2: 1500, ft: .3, a: .02, d: .34, g: .12, wet: .35 }); },
  beat(k) { if (!on()) return; const t = now(); tone(t, { f: 62, f2: 42, d: .12, g: .5 * k }); tone(t + .16, { f: 54, f2: 38, d: .12, g: .34 * k }); },
  breath(inn) { if (!on()) return; noise(now(), { f: inn ? 900 : 700, f2: inn ? 1500 : 380, q: .8, a: inn ? .12 : .05, d: inn ? .3 : .55, g: .05 }); },
  fly(d) { if (!on()) return; const t = now(); noise(t, { f: 500, f2: 1500, q: 2, a: d * .3, d: d * .7, g: .16 }); },
  click() { if (!on()) return; noise(now(), { f: 1900, q: 4, d: .03, g: .2 }); tone(now(), { type: 'triangle', f: 520, f2: 430, d: .05, g: .06 }); },
  good(n) { if (!on()) return; const t = now(); [392, 494, 587, 784].slice(0, n || 2).forEach((f, i) => pluck(t + i * .085, f, .16)); }, coin() { if (!on()) return; const t = now(); pluck(t, 880, .1); pluck(t + .07, 1318, .1); },
  win() { if (!on()) return; const t = now(); [[0, 196], [0, 294], [.14, 392], [.28, 494], [.42, 587], [.42, 784]].forEach(([d, f]) => pluck(t + d, f, .2)); }, lose() { if (!on()) return; const t = now(); [[0, 294], [.2, 262], [.42, 196], [.42, 233]].forEach(([d, f]) => pluck(t + d, f, .18)); },
  growl(d) { if (!on()) return; const t = now(d), s = C.createOscillator(), l = C.createOscillator(), lg = C.createGain(), f = C.createBiquadFilter(), g = C.createGain(); s.type = 'sawtooth'; s.frequency.setValueAtTime(88, t); s.frequency.linearRampToValueAtTime(56, t + .8); l.frequency.value = 27; lg.gain.value = 22; l.connect(lg); lg.connect(s.frequency); f.type = 'lowpass'; f.frequency.value = 520; env(g, t, .12, .3, .8); s.connect(f); f.connect(g); g.connect(sfx); g.connect(echo); s.start(t); l.start(t); s.stop(t + 1.1); l.stop(t + 1.1); },
  howl(d) { if (!on()) return; const t = now(d), s = C.createOscillator(), g = C.createGain(), f = C.createBiquadFilter(), p = rnd(.92, 1.1); s.type = 'triangle'; s.frequency.setValueAtTime(290 * p, t); s.frequency.linearRampToValueAtTime(520 * p, t + .5); s.frequency.setValueAtTime(520 * p, t + 1.3); s.frequency.linearRampToValueAtTime(330 * p, t + 2.4); f.type = 'lowpass'; f.frequency.value = 900; g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(.05, t + .5); g.gain.setValueAtTime(.05, t + 1.5); g.gain.linearRampToValueAtTime(.0001, t + 2.5); s.connect(f); f.connect(g); g.connect(echo); const w = C.createGain(); w.gain.value = .3; g.connect(w); w.connect(sfx); s.start(t); s.stop(t + 2.6); },
  honk(k) { if (!on()) return; const t = now(rnd(0, .2)), duck = k === 'duck', n = duck ? 3 : 1; for (let i = 0; i < n; i++) { const s = C.createOscillator(), f = C.createBiquadFilter(), g = C.createGain(), q = t + i * .17, p = rnd(.93, 1.07); s.type = 'sawtooth'; s.frequency.setValueAtTime((duck ? 330 : 300) * p, q); s.frequency.linearRampToValueAtTime((duck ? 250 : 430) * p, q + .07); s.frequency.linearRampToValueAtTime((duck ? 210 : 350) * p, q + .2); f.type = 'bandpass'; f.frequency.value = duck ? 1300 : 950; f.Q.value = 2.2; env(g, q, .02, .06, duck ? .12 : .22); s.connect(f); f.connect(g); g.connect(sfx); const w = C.createGain(); w.gain.value = .5; g.connect(w); w.connect(echo); s.start(q); s.stop(q + .4); } },
  place, quiet(v) { hush = v; if (C && amb) amb.gain.setTargetAtTime(v ? .25 : 1, C.currentTime, .4); }
};
function pluck(t, f, g) { tone(t, { type: 'triangle', f, d: .7, g, wet: .12 }); tone(t, { f: f * 2, d: .25, g: g * .35 }); noise(t, { f: f * 4, q: 2, d: .02, g: g * .5 }); }
// ---------- the background: wind that breathes, and whatever lives there calling now and then ----------
function place(id, time, wind, wet) {
  where = [id, time, wind, wet]; if (!C) return; for (const b of bed) try { b.stop(); } catch (e) {} bed = []; clearTimeout(timer); amb.gain.setTargetAtTime(hush ? .25 : 1, C.currentTime, .8);
  const layer = (f, q, g, rate, dep, type) => { const s = C.createBufferSource(), fl = C.createBiquadFilter(), a = C.createGain(), l = C.createOscillator(), lg = C.createGain(); s.buffer = noiseB; s.loop = true; fl.type = type || 'bandpass'; fl.frequency.value = f; fl.Q.value = q; a.gain.value = g; l.frequency.value = rate; lg.gain.value = g * dep; l.connect(lg); lg.connect(a.gain); s.connect(fl); fl.connect(a); a.connect(amb); s.start(0, Math.random()); l.start(); bed.push(s, l); };
  const w = Math.abs(wind || 0); layer(id === 'frost' ? 460 : 320, .6, .035 + w * .011, .09, .6); layer(id === 'frost' ? 900 : 700, 2.2, .008 + w * .005, .053, .9); if (id !== 'frost') layer(3600, .7, .006 + w * .0015, .13, .7); if (wet) layer(2400, .4, .06, .2, .1, 'highpass'); if (id === 'marsh' && !wet) layer(1500, .5, .004, .3, .5);
  const night = time === 'night' || time === 'dusk', call = () => { timer = setTimeout(call, rnd(900, night ? 2600 : 4200)); if (!on() || document.hidden || wet && Math.random() < .7) return; const t = now(), P = C.createStereoPanner ? C.createStereoPanner() : null, g = C.createGain(); g.gain.value = rnd(.25, .8); if (P) { P.pan.value = rnd(-.9, .9); g.connect(P); P.connect(amb); } else g.connect(amb); const to = g;
    if (id === 'frost') { if (Math.random() < .3) { for (let i = 0; i < 3; i++) tone(t + i * .28, { type: 'sawtooth', f: rnd(560, 620), f2: 430, d: .17, g: .014, to, wet: .6 }); } return; }
    if (night && Math.random() < .8) { if (id === 'marsh' && Math.random() < .6) { const f = rnd(110, 190); for (let i = 0; i < 2 + Math.random() * 3; i++) { tone(t + i * .3, { type: 'square', f, f2: f * 1.2, d: .12, g: .018, to }); } } else { const f = rnd(3900, 4700); for (let i = 0; i < 9; i++) tone(t + i * .055, { f, d: .03, g: .02, to }); } return; }
    if (id === 'plains') { const f = rnd(700, 1100); for (let i = 0; i < 5; i++) tone(t + i * .13, { f: f * (1 - i * .04), f2: f * .8, d: .1, g: .03, to, wet: .15 }); return; }
    const f = rnd(2100, 3600), n = 2 + Math.random() * 5 | 0; for (let i = 0; i < n; i++) tone(t + i * rnd(.09, .16), { f: f * rnd(.86, 1.16), f2: f * rnd(.75, 1.3), a: .012, d: .08, g: .035, to, wet: .15 }); }; timer = setTimeout(call, 900);
}
LH.audio = A;
})();
