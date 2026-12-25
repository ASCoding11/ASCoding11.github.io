/*
 * Longspur: every sound, made in the browser as it is needed (no sound files). Gunshots with an echo that rolls off
 * across the basin, reloads, ricochets, hooves and boots, wind, crickets at night, the river, camp fires, and a few
 * plucked strings when the country opens up or a fight starts.
 *
 *   LS.audio.wake()    start sound (browsers only allow it after a click, a key or a tap)
 *   LS.audio.apply()   read the Sound and Music sliders again (LS.save.set.vol / .music)
 *
 * It listens for 'sfx' (name, detail, x, y, z, by) and a few story events. Sounds with a place are quieter and duller
 * with distance and sit left or right of the camera. While Steady is on, everything but the music is muffled.
 * The music is put together from a five-note scale by chance, so no two rides hear the same thing and no tune is copied.
 */
(function () {
'use strict';
const LS = window.LS, { clamp, lerp, smooth, land, gfx } = LS, PI = Math.PI, rnd = Math.random;
const audio = LS.audio = { ctx: null, on: false };
let ctx = null, master, sfx, mus, duck, echo, noiseB, plucks = {}, windG, windF, crickG, riverG, fireG, tense, tenseG, hoofT = 0, hoofN = 0, songT = 6, phrase = null, phraseI = 0, phraseT = 0, fightK = 0, calmT = 0;
const set = () => LS.save.set, now = () => ctx.currentTime;

function noise(sec) { const n = Math.floor(ctx.sampleRate * sec), b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; return b; }
// a plucked string (Karplus-Strong), worked out once per note
function pluck(freq) { const key = Math.round(freq * 10); if (plucks[key]) return plucks[key]; const sr = ctx.sampleRate, n = Math.floor(sr * 2.6), b = ctx.createBuffer(1, n, sr), d = b.getChannelData(0), N = Math.max(2, Math.round(sr / freq)), ring = new Float32Array(N); let lp = 0;
  for (let i = 0; i < N; i++) { lp += ((Math.random() * 2 - 1) - lp) * 0.55; ring[i] = lp; } let p = 0, prev = 0; for (let i = 0; i < n; i++) { const v = ring[p], nx = (v + prev) * 0.4982; prev = v; ring[p] = nx; d[i] = v * Math.min(1, i / 40); p = (p + 1) % N; } return (plucks[key] = b); }
function env(g, t, a, peak, dcy, end) { g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + a); g.gain.exponentialRampToValueAtTime(end || 0.0001, t + a + dcy); }
// where a sound sits: [gain, pan, how dull]
const P = [1, 0, 0];
function place(x, y, z, reach) { if (x == null) { P[0] = 1; P[1] = 0; P[2] = 0; return P; } const c = gfx.cam.position, dx = x - c.x, dz = z - c.z, d = Math.hypot(dx, dz, (y || c.y) - c.y), yaw = LS.player ? LS.player.yaw : 0; P[0] = 1 / (1 + (d / (reach || 22)) * (d / (reach || 22))); P[1] = d < 0.5 ? 0 : clamp((dx * Math.cos(yaw) - dz * Math.sin(yaw)) / d, -1, 1) * 0.8; P[2] = smooth(20, 320, d); return P; }
function out(g, pan, bus) { let n = g; if (pan && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = pan; g.connect(p); n = p; } n.connect(bus || sfx); return n; }
function burst(t, dur, type, f0, f1, q, peak, pan, bus, att) { const s = ctx.createBufferSource(); s.buffer = noiseB; s.loop = true; s.loopStart = rnd() * 1.5; const f = ctx.createBiquadFilter(); f.type = type; f.Q.value = q || 0.7; f.frequency.setValueAtTime(f0, t); if (f1) f.frequency.exponentialRampToValueAtTime(f1, t + dur); const g = ctx.createGain(); env(g, t, att || 0.002, peak, dur); s.connect(f); f.connect(g); out(g, pan, bus); s.start(t, rnd() * 1.5); s.stop(t + dur + (att || 0.002) + 0.05); return g; }
function tone(t, dur, type, f0, f1, peak, pan, bus, att) { const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t); if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + dur); const g = ctx.createGain(); env(g, t, att || 0.003, peak, dur); o.connect(g); out(g, pan, bus); o.start(t); o.stop(t + dur + (att || 0.003) + 0.05); return o; }
function string(t, freq, peak, pan, bus, dur) { const s = ctx.createBufferSource(); s.buffer = pluck(freq); const g = ctx.createGain(); g.gain.setValueAtTime(peak, t); g.gain.setTargetAtTime(0.0001, t + (dur || 1.6), 0.35); const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 2600; s.connect(f); f.connect(g); out(g, pan, bus || mus); s.start(t); s.stop(t + (dur || 1.6) + 1.6); }

// ---------- the sounds ----------
const GUNS = { revolver: [1500, 150, 0.16, 0.9], rifle: [2300, 190, 0.2, 1], shot: [900, 110, 0.26, 1.15] };   // crack Hz, thump Hz, length, level
function shot(gun, x, y, z, by) {
  const G = GUNS[gun] || GUNS.revolver, mine = by && LS.player && by === LS.player.a, p = place(mine ? null : x, y, z, 70), t = now(), v = G[3] * (mine ? 0.6 : 0.6 * p[0] + 0.015), pan = p[1], far = p[2];
  if (v < 0.004) return; const top = lerp(G[0], 420, far);
  burst(t, G[2] * (1 + far), 'bandpass', top * 1.6, top * 0.35, 0.6, v * 1.1, pan); tone(t, G[2] * 1.4, 'sine', G[1], 42, v * 0.9 * (1 - far * 0.5), pan);
  if (far < 0.5) burst(t, 0.03, 'highpass', 3200, 0, 0.7, v * 0.5 * (1 - far * 2), pan);
  burst(t + 0.02, 1.5 + far, 'lowpass', lerp(900, 380, far), 160, 0.5, v * 0.28, pan, echo, 0.03);   // the report rolling away
  if (mine) { duck.gain.cancelScheduledValues(t); duck.gain.setValueAtTime(0.55, t); duck.gain.linearRampToValueAtTime(1, t + 0.5); }
}
const SFX = {
  shot, reload(k) { const t = now(), n = k === 'shot' ? 2 : k === 'rifle' ? 4 : 5, gap = k === 'shot' ? 0.5 : 0.24; burst(t, 0.05, 'bandpass', 1900, 900, 2, 0.4); for (let i = 0; i < n; i++) { burst(t + 0.22 + i * gap, 0.035, 'bandpass', 2600 + rnd() * 500, 1400, 3, 0.36); tone(t + 0.22 + i * gap, 0.04, 'triangle', 760, 420, 0.07); } },
  reloaded(k) { const t = now(); burst(t, 0.06, 'bandpass', 1300, 600, 2, 0.45); tone(t, 0.06, 'triangle', 300, 170, 0.14); if (k === 'rifle') burst(t + 0.13, 0.07, 'bandpass', 1700, 800, 2, 0.4); },
  empty() { const t = now(); burst(t, 0.025, 'bandpass', 3000, 2000, 4, 0.45); tone(t, 0.03, 'square', 950, 700, 0.05); },
  ricochet(kind, x, y, z) { const p = place(x, y, z, 30), t = now(), v = p[0]; if (v < 0.01) return; if (kind === 'solid' && rnd() < 0.45) { const f = 1700 + rnd() * 1300; tone(t, 0.32, 'sine', f, f * 0.42, 0.15 * v, p[1]); burst(t, 0.05, 'bandpass', 2400, 1200, 1.2, 0.3 * v, p[1]); } else if (kind === 'water') burst(t, 0.22, 'bandpass', 1500, 500, 0.8, 0.4 * v, p[1]); else burst(t, 0.09, 'lowpass', 1100, 300, 0.7, 0.4 * v, p[1]); },
  whizz() { const t = now(), pan = rnd() < 0.5 ? -0.7 : 0.7; burst(t, 0.16, 'bandpass', 3800, 900, 4, 0.6, pan, sfx, 0.02); },
  draw() { burst(now(), 0.11, 'bandpass', 900, 2200, 0.8, 0.16, 0, sfx, 0.03); },
  mount() { const t = now(); burst(t, 0.16, 'lowpass', 500, 160, 0.7, 0.5, 0, sfx, 0.02); burst(t + 0.14, 0.2, 'bandpass', 480, 700, 6, 0.2, 0, sfx, 0.05); },
  dismount() { const t = now(); burst(t + 0.12, 0.1, 'lowpass', 420, 140, 0.7, 0.34); tone(t + 0.12, 0.09, 'sine', 95, 50, 0.22); },
  whistle() { const t = now(), o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(1500, t); o.frequency.exponentialRampToValueAtTime(2500, t + 0.16); o.frequency.setValueAtTime(2500, t + 0.24); o.frequency.exponentialRampToValueAtTime(1750, t + 0.5); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.13, t + 0.03); g.gain.setValueAtTime(0.13, t + 0.42); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.55); o.connect(g); g.connect(sfx); g.connect(echo); o.start(t); o.stop(t + 0.6); burst(t, 0.5, 'bandpass', 2300, 2000, 3, 0.02); },
  drink() { const t = now(); for (let i = 0; i < 3; i++) tone(t + i * 0.2, 0.11, 'sine', 230 - i * 20, 120, 0.16, 0, sfx, 0.02); burst(t + 0.62, 0.2, 'bandpass', 700, 1500, 1, 0.04, 0, sfx, 0.08); },
  skin() { const t = now(); for (let i = 0; i < 3; i++) burst(t + i * 0.26, 0.2, 'bandpass', 1500, 2600, 1.5, 0.22, 0, sfx, 0.06); },
  bite() { const t = now(); tone(t, 0.3, 'sawtooth', 150, 70, 0.14, 0, sfx, 0.03); burst(t, 0.26, 'bandpass', 700, 300, 1, 0.22, 0, sfx, 0.02); },
  steadyOn() { const t = now(); burst(t, 0.6, 'lowpass', 2400, 160, 1.5, 0.2, 0, master, 0.02); tone(t, 0.5, 'sine', 70, 44, 0.3, 0, master, 0.02); },
  steadyOff() { burst(now(), 0.35, 'lowpass', 220, 2200, 1.5, 0.12, 0, master, 0.05); },
  knock(k, x, y, z) { const p = place(x, y, z, 30), t = now(), v = p[0] * k; if (v < 0.01) return; const f = 95 + rnd() * 50; tone(t, 0.16, 'sine', f * 1.7, f, 0.5 * v, p[1]); burst(t, 0.09, 'lowpass', 900, 220, 0.8, 0.5 * v, p[1]); },      // something wooden landing: k 0..1
  glass(d, x, y, z) { const p = place(x, y, z, 35), t = now(), v = p[0]; burst(t, 0.2, 'highpass', 3500, 6000, 0.7, 0.3 * v, p[1]); for (let i = 0; i < 4; i++) tone(t + i * 0.03 + rnd() * 0.03, 0.2, 'sine', 2600 + rnd() * 3400, 0, 0.05 * v, p[1]); },
  coin() { const t = now(); tone(t, 0.25, 'sine', 2350, 0, 0.09); tone(t + 0.07, 0.4, 'sine', 3140, 0, 0.09); tone(t, 0.1, 'triangle', 4700, 0, 0.03); },
  ok() { tone(now(), 0.12, 'triangle', 620, 760, 0.08); }, ui() { const t = now(); burst(t, 0.03, 'bandpass', 2300, 1500, 2.5, 0.2); tone(t, 0.04, 'triangle', 520, 380, 0.06); },
  talk() { burst(now(), 0.07, 'bandpass', 1200, 2000, 1, 0.1, 0, sfx, 0.02); },
  done() { const t = now(), S = [220, 277.2, 329.6, 440]; S.forEach((f, i) => string(t + i * 0.16, f, 0.3, (i - 1.5) * 0.2, mus, 2.2)); },
  hurt() { const t = now(); tone(t, 0.14, 'sine', 120, 60, 0.4); burst(t, 0.1, 'lowpass', 700, 200, 0.7, 0.3); },
  step(kind) { const t = now(), wood = kind === 'wood'; burst(t, wood ? 0.07 : 0.06, wood ? 'bandpass' : 'lowpass', wood ? 320 + rnd() * 80 : 700 + rnd() * 300, wood ? 180 : 200, wood ? 2.2 : 0.7, wood ? 0.3 : 0.26); if (wood) tone(t, 0.06, 'sine', 120, 70, 0.09); },
  hoof(k, pan, wood) { const t = now(); burst(t, 0.05, 'bandpass', wood ? 520 : 300 + rnd() * 120, wood ? 240 : 120, wood ? 3 : 1.1, 0.2 * k, pan); tone(t, 0.05, 'sine', 105 + rnd() * 20, 55, 0.13 * k, pan); },
  snort() { const p = place(null), t = now(); burst(t, 0.28, 'bandpass', 520, 260, 1.2, 0.3, 0, sfx, 0.03); burst(t + 0.05, 0.2, 'lowpass', 180, 90, 2, 0.2, 0, sfx, 0.02); }
};

// ---------- the bed: wind, crickets, river, fire, and the strings ----------
function loop(type, freq, q, gain) { const s = ctx.createBufferSource(); s.buffer = noiseB; s.loop = true; const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q; const g = ctx.createGain(); g.gain.value = gain; s.connect(f); f.connect(g); g.connect(sfx); s.start(0, rnd()); return [g, f]; }
const SCALE = [110, 130.8, 146.8, 164.8, 196, 220, 261.6, 293.7, 329.6, 392, 440];   // A minor, five notes to the octave
function newPhrase(tense) { const n = tense ? 4 : 3 + Math.floor(rnd() * 4), out = []; let i = tense ? 0 : 3 + Math.floor(rnd() * 4); for (let k = 0; k < n; k++) { i = clamp(i + Math.floor(rnd() * 5) - 2, tense ? 0 : 2, tense ? 4 : SCALE.length - 1); out.push([SCALE[i], tense ? 0.42 : [0.55, 0.55, 0.85, 1.1][Math.floor(rnd() * 4)]]); } if (!tense) out.push([SCALE[[0, 2, 5][Math.floor(rnd() * 3)]], 1.6]); return out; }
function music(dt) {
  const pl = LS.player, a = pl && pl.a, title = LS.state === 'title'; let fight = 0;
  if (LS.state === 'play' && a && LS.life) for (const g of LS.life.gangs) for (const o of g) if (!o.dead && o.data.state === 'fight' && Math.hypot(o.x - a.x, o.z - a.z) < 130) { fight = 1; break; }
  fightK = lerp(fightK, fight, 1 - Math.exp(-dt * (fight ? 2.5 : 0.5))); tenseG.gain.setTargetAtTime(0.06 * fightK, now(), 0.3);
  if (LS.state !== 'play' && !title) return;
  if (phrase) { phraseT -= dt; if (phraseT <= 0) { const q = phrase[phraseI++]; if (!q) { phrase = null; songT = fightK > 0.5 ? 1.2 + rnd() * 1.5 : title ? 5 + rnd() * 6 : 16 + rnd() * 26; return; } const t = now() + 0.03; string(t, q[0], fightK > 0.5 ? 0.3 : 0.24, rnd() * 0.5 - 0.25, mus, q[1] * 1.8); if (fightK < 0.5 && rnd() < 0.35) string(t + 0.02, q[0] * 1.5, 0.11, 0.3, mus, q[1] * 1.5); phraseT = q[1]; } return; }
  songT -= dt; if (songT <= 0) { phrase = newPhrase(fightK > 0.5); phraseI = 0; phraseT = 0; }
}
function bed(dt) {
  const pl = LS.player, a = pl && pl.a, c = gfx.cam.position, t = now(), play = LS.state === 'play', sky = LS.sky, night = sky ? sky.night : 0, m = a && a.mount;
  const sp = m ? m.v : a ? a.sp : 0, open = smooth(14, 80, c.y) * 0.5 + 0.5, gust = 0.5 + 0.5 * Math.sin(LS.time.real * 0.23) * Math.sin(LS.time.real * 0.071);
  windG.gain.setTargetAtTime((play || LS.state === 'title' ? 0.13 + 0.12 * gust : 0.05) * open + smooth(6, 14, sp) * 0.07, t, 0.4); windF.frequency.setTargetAtTime(380 + 300 * gust + sp * 40, t, 0.5);
  const rd = land.riverDist ? land.riverDist(c.x, c.z) : 999; riverG.gain.setTargetAtTime(play ? 0.2 * (1 - smooth(4, 60, rd)) : 0, t, 0.5);
  crickG.gain.setTargetAtTime(play || LS.state === 'title' ? 0.022 * smooth(0.45, 0.9, night) * (0.6 + 0.4 * Math.sin(LS.time.real * 17)) : 0, t, 0.05);
  let fd = 999; if (LS.town) for (const f of LS.town.fires) fd = Math.min(fd, Math.hypot(f.x - c.x, f.z - c.z)); fireG.gain.setTargetAtTime(play ? 0.18 * (1 - smooth(2, 22, fd)) : 0, t, 0.3); if (play && fd < 16 && rnd() < dt * 7) burst(t, 0.02, 'highpass', 2500 + rnd() * 2500, 0, 1, 0.16 * (1 - fd / 16));
  if (!play || !a || a.dead) return;
  if (m) { // hoofbeats: the faster the gait, the closer together and the more of them to a stride
    const v = Math.abs(m.v); if (v > 0.4) { hoofT -= dt; if (hoofT <= 0) { const gal = v > 10, can = v > 6, trot = v > 3, stride = gal ? 0.42 : can ? 0.5 : trot ? 0.34 : 0.56, pat = gal ? [0.07, 0.07, 0.07, stride - 0.21] : can ? [0.11, 0.11, stride - 0.22] : trot ? [stride] : [stride]; SFX.hoof(0.6 + 0.4 * smooth(2, 12, v), (hoofN % 2 ? 0.2 : -0.2), LS.col.kind === 'wood'); hoofT += pat[hoofN % pat.length]; hoofN++; } } else hoofT = 0;
  }
  // other riders close by
  if (LS.folk) for (const h of LS.folk.mounts) { if (h === m || h.dead || !h.rider || Math.abs(h.v) < 3) continue; const d = Math.hypot(h.x - c.x, h.z - c.z); if (d < 70 && rnd() < dt * (3 + Math.abs(h.v) * 0.5)) { const p = place(h.x, h.y, h.z, 26); SFX.hoof(p[0] * 0.8, p[1], false); } }
}

audio.apply = function () { if (!ctx) return; const s = set(); master.gain.setTargetAtTime(clamp(s.vol, 0, 1) * 0.9, now(), 0.05); mus.gain.setTargetAtTime(clamp(s.music, 0, 1) * 0.8, now(), 0.05); };
audio.wake = function () {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume().catch(() => {}); return; } const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
  try { ctx = audio.ctx = new AC(); } catch (e) { return; }
  const lim = ctx.createDynamicsCompressor(); lim.threshold.value = -9; lim.knee.value = 6; lim.ratio.value = 12; lim.attack.value = 0.002; lim.release.value = 0.18; lim.connect(ctx.destination);
  master = ctx.createGain(); master.connect(lim); duck = ctx.createGain(); duck.connect(master); mus = ctx.createGain(); mus.connect(duck);
  const muf = ctx.createBiquadFilter(); muf.type = 'lowpass'; muf.frequency.value = 18000; muf.connect(master); audio.muffle = muf; sfx = ctx.createGain(); sfx.connect(muf);
  // one long, dull, fed-back delay stands in for the basin answering a shot
  echo = ctx.createGain(); const dl = ctx.createDelay(1.2), fb = ctx.createGain(), lp = ctx.createBiquadFilter(); dl.delayTime.value = 0.43; fb.gain.value = 0.34; lp.type = 'lowpass'; lp.frequency.value = 1100; echo.connect(dl); dl.connect(lp); lp.connect(fb); fb.connect(dl); lp.connect(sfx);
  noiseB = noise(2.5); [windG, windF] = loop('lowpass', 500, 0.4, 0); [riverG] = loop('bandpass', 900, 0.5, 0); [fireG] = loop('lowpass', 240, 0.8, 0);
  const co = ctx.createOscillator(), co2 = ctx.createOscillator(); co.type = 'sine'; co.frequency.value = 4300; co2.type = 'sine'; co2.frequency.value = 4720; crickG = ctx.createGain(); crickG.gain.value = 0; co.connect(crickG); co2.connect(crickG); crickG.connect(sfx); co.start(); co2.start();
  tense = ctx.createOscillator(); tense.type = 'sawtooth'; tense.frequency.value = 55; const tf = ctx.createBiquadFilter(); tf.type = 'lowpass'; tf.frequency.value = 170; tenseG = ctx.createGain(); tenseG.gain.value = 0; tense.connect(tf); tf.connect(tenseG); tenseG.connect(mus); tense.start();
  audio.on = true; audio.apply(); if (ctx.state === 'suspended') ctx.resume().catch(() => {});
};
audio.play = function (name, a, x, y, z, by) { if (!audio.on || ctx.state !== 'running' || !SFX[name]) return; try { SFX[name](a, x, y, z, by); } catch (e) {} };
LS.on('sfx', audio.play);
LS.on('hurt', (a) => { if (LS.player && a === LS.player.a) audio.play('hurt'); });
// your own footfalls, each on the frame the captured step lands (motion.js), on boards or on dirt
LS.on('step', (who) => { const p = LS.player && LS.player.a; if (who === p && !p.dead && !p.mount && LS.state === 'play') audio.play('step', LS.col.ground(p.x, p.z, p.y + 0.4) > LS.land.h(p.x, p.z) + 0.12 ? 'wood' : 'dirt'); });
LS.on('jobStart', () => { songT = 1.5; }); LS.on('began', () => { songT = 4; });
LS.on('horseDown', () => audio.play('snort'));
for (const ev of ['pointerdown', 'keydown', 'touchend']) addEventListener(ev, () => audio.wake(), { passive: true });
document.addEventListener('visibilitychange', () => { if (ctx) { if (document.hidden) ctx.suspend().catch(() => {}); else ctx.resume().catch(() => {}); } });
LS.system({ name: 'audio', order: 70, always: true,
  frame(dt) { if (!audio.on || ctx.state !== 'running' || dt <= 0) return; const pl = LS.player; audio.muffle.frequency.setTargetAtTime(lerp(18000, 700, pl ? pl.steadyK || 0 : 0), now(), 0.08); bed(Math.min(dt, 0.1)); music(Math.min(dt, 0.1)); }
});
})();
