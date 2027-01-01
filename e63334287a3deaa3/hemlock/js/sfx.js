/*
 * Starving Trials: sound. Everything is synthesised with Web Audio (no sound files): blade whooshes, the clang of a block,
 * the ring of a parry, a thud for a hit, the bell that tolls when a contender falls, wolves, and a quiet bed of wind,
 * birds by day, crickets at night, quiet music (score, below), rain under a stormfront, and the roar of a flash flood's whirlpool. Sounds with a position get quieter with distance and pan left or right.
 * Nothing plays until the player clicks or taps (browsers require that); Sfx.unlock() is called from the menu.
 */
(function () {
  'use strict';
  const HK = window.HK;
  const S = HK.Sfx = {};
  let ctx = null, master = null, noiseBuf = null, amb = null, held = false;
  const lis = { x: 0, y: 0, z: 0, yaw: 0 };
  S.unlock = function () {
    if (ctx) { if (ctx.state !== 'running' && ctx.state !== 'closed' && !held) { const p = ctx.resume(); if (p && p.catch) p.catch(() => {}); } return; }      // (an iPhone calls it 'interrupted' after a call)
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctx = new AC();
      // the slider is squared (even steps then sound like even steps), and a limiter sits last so a pile-up of sounds
      // in a big fight can't clip
      master = ctx.createGain(); master.gain.value = HK.settings.volume * HK.settings.volume;
      const lim = ctx.createDynamicsCompressor();
      lim.threshold.value = -9; lim.knee.value = 6; lim.ratio.value = 12; lim.attack.value = 0.003; lim.release.value = 0.3;
      master.connect(lim); lim.connect(ctx.destination);
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      ambience();
    } catch (e) { ctx = null; }
  };
  // hold everything where it is (a solo match paused, or the page out of sight) and let it go on after (main.js)
  S.hold = function (on) {
    if (on === held) return;
    held = on;
    if (ctx) { const p = on ? ctx.suspend() : ctx.resume(); if (p && p.catch) p.catch(() => {}); }
  };
  S.state = () => ctx ? ctx.state : 'none';
  S.setVolume = v => { if (master) master.gain.value = v * v; };
  S.listener = function (x, y, z, yaw) { lis.x = x; lis.y = y; lis.z = z; lis.yaw = yaw; };

  // where a sound goes: straight to the master, or through a gain and pan worked out from its position
  function out(x, y, z, vol, range) {
    const g = ctx.createGain();
    let v = vol;
    if (x != null) {
      const dx = x - lis.x, dz = z - lis.z, d = Math.hypot(dx, dz, (y || 0) - lis.y);
      v *= Math.max(0, 1 - d / (range || 45)) ** 1.6;
      if (v < 0.004) return null;
      g.gain.value = v;
      if (ctx.createStereoPanner) {
        const p = ctx.createStereoPanner(), a = Math.atan2(dx, dz) - lis.yaw;
        p.pan.value = Math.max(-1, Math.min(1, -Math.sin(a) * Math.min(1, d / 4)));
        g.connect(p); p.connect(master);
        return g;
      }
    } else g.gain.value = v;
    g.connect(master);
    return g;
  }
  function tone(dst, type, f0, f1, dur, vol, at) {
    const t = ctx.currentTime + (at || 0), o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t);
    if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(dst); o.start(t); o.stop(t + dur + 0.02);
  }
  function noise(dst, ftype, f0, f1, q, dur, vol, at) {
    const t = ctx.currentTime + (at || 0), s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noiseBuf; s.loop = true;
    f.type = ftype; f.Q.value = q; f.frequency.setValueAtTime(f0, t);
    if (f1 !== f0) f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + Math.min(0.03, dur * 0.3)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(dst); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02);
  }
  const R = (a, b) => a + Math.random() * (b - a);
  const SOUNDS = {
    swing(d) { noise(d, 'bandpass', R(500, 700), R(1700, 2300), 1.2, 0.2, 0.5); },
    hit(d) { tone(d, 'sine', 130, 55, 0.14, 0.9); noise(d, 'lowpass', 1400, 300, 0.7, 0.12, 0.7); },
    block(d) { const f = R(1500, 1900); tone(d, 'triangle', f, f * 0.98, 0.22, 0.4); tone(d, 'square', f * 1.52, f * 1.5, 0.12, 0.12); noise(d, 'highpass', 3000, 3000, 0.5, 0.06, 0.5); },
    parry(d) { const f = R(2300, 2700); tone(d, 'triangle', f, f * 0.99, 0.6, 0.5); tone(d, 'sine', f * 1.51, f * 1.5, 0.5, 0.3); tone(d, 'square', f * 2.02, f * 2, 0.1, 0.1); noise(d, 'highpass', 4000, 4000, 0.5, 0.05, 0.6); },
    clash(d) { const f = R(1100, 1400); tone(d, 'triangle', f, f * 0.97, 0.35, 0.5); tone(d, 'square', f * 1.34, f * 1.3, 0.2, 0.16); noise(d, 'highpass', 2500, 2500, 0.5, 0.08, 0.6); },
    thunk(d) { tone(d, 'sine', 210, 90, 0.09, 0.8); noise(d, 'bandpass', 1800, 900, 2, 0.05, 0.5); },
    loose(d) { tone(d, 'triangle', 250, 105, 0.16, 0.5); noise(d, 'bandpass', 900, 2600, 1, 0.22, 0.35); },
    draw(d) { tone(d, 'sawtooth', 70, 96, 0.5, 0.08); },
    // a blade drawn from its scabbard or sheath: a rising scrape and a faint ring
    unsheathe(d) { noise(d, 'bandpass', 2400, 5600, 1.6, 0.26, 0.2); tone(d, 'triangle', R(3000, 3400), R(2800, 3100), 0.34, 0.045, 0.06); },
    throw(d) { noise(d, 'bandpass', 400, 1500, 1, 0.3, 0.5); },
    eat(d) { for (let i = 0; i < 3; i++) noise(d, 'bandpass', R(900, 1500), R(600, 900), 2, 0.09, 0.4, i * 0.3 + 0.1); },
    cloth(d) { noise(d, 'bandpass', 1200, 700, 0.8, 0.5, 0.2); },
    pick(d) { tone(d, 'sine', 520, 760, 0.07, 0.25); },
    drop(d) { tone(d, 'sine', 150, 80, 0.09, 0.4); },
    guard(d) { noise(d, 'bandpass', 2400, 1500, 2, 0.07, 0.2); },
    jump(d) { noise(d, 'lowpass', 500, 300, 0.7, 0.08, 0.2); },
    land(d) { tone(d, 'sine', 100, 50, 0.12, 0.6); noise(d, 'lowpass', 600, 200, 0.7, 0.1, 0.4); },
    climb(d) { noise(d, 'bandpass', 800, 500, 2, 0.12, 0.25); },
    step(d) { noise(d, 'lowpass', R(500, 800), 250, 0.8, 0.07, 0.16); },
    // wet ground: a soft thud and a short suck as the foot comes up
    squelch(d) { noise(d, 'lowpass', R(420, 600), 200, 1.2, 0.09, 0.2); noise(d, 'bandpass', R(1100, 1500), R(450, 650), 4, 0.07, 0.09, 0.03); },
    splash(d) { noise(d, 'bandpass', R(700, 1100), R(300, 450), 1.1, 0.14, 0.26); noise(d, 'highpass', R(2200, 2800), R(3600, 4400), 0.7, 0.09, 0.07, 0.03); },
    hurt(d) { tone(d, 'sawtooth', 190, 120, 0.2, 0.25); },
    bell(d) { tone(d, 'sine', 196, 195, 3.2, 0.45); tone(d, 'sine', 392.5, 391, 2.6, 0.3); tone(d, 'sine', 588, 586, 1.8, 0.16); tone(d, 'sine', 1041, 1038, 1, 0.07); },
    horn(d) { tone(d, 'sawtooth', 110, 112, 1.5, 0.22); tone(d, 'sawtooth', 164.8, 166, 1.5, 0.16); tone(d, 'triangle', 220, 222, 1.5, 0.2); },
    tick(d) { tone(d, 'sine', 660, 660, 0.09, 0.3); },
    howl(d) { const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(310, t); o.frequency.linearRampToValueAtTime(540, t + 0.5); o.frequency.linearRampToValueAtTime(500, t + 1.2); o.frequency.linearRampToValueAtTime(380, t + 1.9);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.5, t + 0.25); g.gain.setValueAtTime(0.5, t + 1.2); g.gain.exponentialRampToValueAtTime(0.0001, t + 2); o.connect(g); g.connect(d); o.start(t); o.stop(t + 2.05); },
    snarl(d) { noise(d, 'bandpass', 380, 240, 3, 0.32, 0.9); tone(d, 'sawtooth', 95, 70, 0.3, 0.3); },
    grunt(d) { tone(d, 'sawtooth', 88, 60, 0.28, 0.5); noise(d, 'lowpass', 400, 200, 1, 0.25, 0.4); },
    yelp(d) { tone(d, 'sine', 760, 380, 0.22, 0.4); },
    win() { S.score(-1); winTune(); },
    ui(d) { tone(d, 'sine', 440, 520, 0.05, 0.2); },
    // ---- the arena's dangers (arena.js)
    alarm(d) { tone(d, 'sawtooth', 146.8, 146.8, 0.55, 0.17); tone(d, 'triangle', 293.7, 293.7, 0.55, 0.16); tone(d, 'sawtooth', 110, 109, 1.3, 0.2, 0.6); tone(d, 'triangle', 220, 218, 1.3, 0.18, 0.6); },
    charge(d) { noise(d, 'highpass', 1800, 6500, 0.8, 1.05, 0.22); tone(d, 'square', 70, 210, 1.05, 0.05); },
    thunder(d) { noise(d, 'highpass', 1400, 900, 0.5, 0.14, 1); noise(d, 'lowpass', 300, 60, 0.6, 2.6, 1); noise(d, 'lowpass', 140, 45, 0.6, 3.2, 0.7, 0.25); tone(d, 'sine', 62, 34, 2, 0.6); },
    hiss(d) { noise(d, 'highpass', 2400, 5200, 0.6, 1.8, 0.3); },
    geyser(d) { noise(d, 'bandpass', 420, 1500, 0.7, 1.5, 0.85); noise(d, 'lowpass', 160, 90, 0.7, 0.9, 0.7); },
    fire(d) { noise(d, 'lowpass', 320, 170, 0.7, 0.5, 0.42); for (let i = 0; i < 5; i++) noise(d, 'bandpass', R(1700, 4300), R(1200, 2600), 3, 0.035, 0.6, R(0, 0.34)); },
    caw(d) { const f = R(520, 700), n = Math.random() < 0.4 ? 2 : 1; for (let i = 0; i < n; i++) { tone(d, 'sawtooth', f, f * 0.72, 0.17, 0.26, i * 0.24); noise(d, 'bandpass', 1500, 1100, 2.5, 0.15, 0.3, i * 0.24); } },
    flutter(d) { for (let i = 0; i < 5; i++) noise(d, 'lowpass', R(600, 900), 300, 0.8, 0.05, 0.4, i * 0.07); },
    douse(d) { noise(d, 'highpass', 3200, 700, 0.6, 0.55, 0.4); },
    // the eye of a whirlpool (arena.js): a slosh, and a run of bubbles bursting, each one rising in pitch
    gurgle(d) {
      noise(d, 'lowpass', R(500, 700), R(200, 260), 1.2, R(0.35, 0.5), 0.5);
      const n = 3 + Math.floor(Math.random() * 4);
      for (let i = 0; i < n; i++) { const f = R(170, 420); tone(d, 'sine', f, f * R(1.4, 1.9), R(0.04, 0.09), 0.45, i * R(0.05, 0.11)); }
    },
    // a tree in a gale: it groans (a slow rasp of wood on wood), cracks at the root, and comes down through its branches
    creak(d) {
      const t = ctx.currentTime, o = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain();
      o.type = 'sawtooth'; o.frequency.setValueAtTime(R(26, 34), t); o.frequency.linearRampToValueAtTime(R(13, 18), t + 1.1); o.frequency.linearRampToValueAtTime(R(30, 40), t + 1.9);
      f.type = 'bandpass'; f.Q.value = 5; f.frequency.setValueAtTime(R(520, 700), t); f.frequency.linearRampToValueAtTime(R(360, 460), t + 1.9);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.6, t + 0.3); g.gain.setValueAtTime(0.6, t + 1.5); g.gain.exponentialRampToValueAtTime(0.0001, t + 2);
      o.connect(f); f.connect(g); g.connect(d); o.start(t); o.stop(t + 2.05);
    },
    crack(d) { noise(d, 'highpass', 2600, 1800, 0.7, 0.09, 1); tone(d, 'square', 520, 140, 0.12, 0.22); noise(d, 'bandpass', 900, 480, 1.5, 0.6, 0.6, 0.05); noise(d, 'bandpass', 500, 1400, 0.8, 1.3, 0.3, 0.1); },
    crash(d) {
      tone(d, 'sine', 75, 33, 0.75, 0.95); noise(d, 'lowpass', 700, 90, 0.6, 1.4, 0.9); noise(d, 'bandpass', 2300, 900, 0.8, 1.1, 0.55, 0.03);
      for (let i = 0; i < 6; i++) noise(d, 'bandpass', R(1500, 3200), R(900, 1600), 3, 0.05, 0.5, R(0.02, 0.55));
    },
    // a supply crate: a bright rising call when one is on its way, the thump of it landing, the lid going and the flare
    chime(d) { [[587.3, 0], [784, 0.2], [1174.7, 0.4]].forEach(([f, at]) => { tone(d, 'sine', f, f, 1.5, 0.2, at); tone(d, 'triangle', f * 2, f * 2, 0.7, 0.05, at); tone(d, 'sine', f * 2.76, f * 2.74, 0.4, 0.03, at); }); },
    thud(d) { tone(d, 'sine', 96, 40, 0.4, 0.95); noise(d, 'lowpass', 900, 160, 0.8, 0.3, 0.8); for (let i = 0; i < 4; i++) noise(d, 'bandpass', R(900, 1600), R(500, 800), 3, 0.06, 0.3, 0.1 + i * 0.07); },
    rustle(d) { const n = 2 + (Math.random() * 3 | 0); for (let i = 0; i < n; i++) noise(d, 'bandpass', R(2200, 3800), R(1300, 2400), 0.9, R(0.07, 0.15), R(0.12, 0.2), i * R(0.04, 0.08)); noise(d, 'lowpass', 700, 300, 0.7, 0.12, 0.05); },
    pop(d) { noise(d, 'bandpass', 1900, 900, 1.5, 0.08, 0.75); tone(d, 'square', 380, 150, 0.1, 0.16); noise(d, 'highpass', 2800, 4800, 0.7, 1.4, 0.22, 0.12); },
    // a stampede: an ox bellowing (a low rasping call that rises and falls) and somebody going under the hooves
    bellow(d) {
      const t = ctx.currentTime, o = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain(), f0 = R(88, 120), len = R(0.8, 1.3);
      o.type = 'sawtooth'; o.frequency.setValueAtTime(f0 * 0.8, t); o.frequency.linearRampToValueAtTime(f0 * 1.12, t + len * 0.35); o.frequency.linearRampToValueAtTime(f0 * 0.7, t + len);
      f.type = 'bandpass'; f.Q.value = 2.2; f.frequency.setValueAtTime(380, t); f.frequency.linearRampToValueAtTime(620, t + len * 0.4); f.frequency.linearRampToValueAtTime(330, t + len);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.7, t + 0.12); g.gain.setValueAtTime(0.7, t + len * 0.7); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
      o.connect(f); f.connect(g); g.connect(d); o.start(t); o.stop(t + len + 0.05);
      noise(d, 'bandpass', 500, 300, 1.5, len * 0.8, 0.12);
    },
    trample(d) { tone(d, 'sine', 90, 38, 0.35, 0.95); noise(d, 'lowpass', 900, 150, 0.8, 0.3, 0.9); for (let i = 0; i < 4; i++) tone(d, 'sine', R(60, 85), 35, 0.12, 0.6, 0.08 + i * R(0.07, 0.11)); }
  };
  const recent = [];
  const RANGE = { howl: 220, bell: 1e9, horn: 1e9, snarl: 40, hit: 40, block: 55, parry: 60, clash: 60, swing: 25, loose: 40, thunk: 35,
    alarm: 1e9, bellow: 160, trample: 60, thunder: 430, charge: 50, hiss: 55, geyser: 90, fire: 80, caw: 100, flutter: 30, douse: 30, gurgle: 70, creak: 70, crack: 150, crash: 190, chime: 1e9, thud: 130, pop: 60, rustle: 24, step: 26, splash: 30, squelch: 26, unsheathe: 24 };
  S.play = function (name, x, y, z, vol) {
    if (!ctx || ctx.state !== 'running' || !SOUNDS[name]) return;
    // out of earshot (a quieter sound carries less far): not played, and not counted below either, so a crowd running
    // far off can't crowd out a blow up close
    const range = (RANGE[name] || 45) * (vol != null && vol < 1 ? Math.sqrt(vol) : 1);
    if (x != null && Math.hypot(x - lis.x, z - lis.z, (y || 0) - lis.y) >= range) return;
    // no more than 14 sounds in any tenth of a second (footsteps no more than 5 of them), and never the same one twice
    // within 30 ms
    const now = performance.now(), foot = name === 'step' || name === 'splash' || name === 'squelch';
    while (recent.length && now - recent[0].t > 100) recent.shift();
    if (recent.length >= 14 && !/bell|horn|win|parry|alarm|thunder|crash/.test(name)) return;
    if (foot && recent.filter(r => r.n === 'step' || r.n === 'splash' || r.n === 'squelch').length >= 5) return;
    if (recent.some(r => r.n === name && now - r.t < 30)) return;
    recent.push({ n: name, t: now });
    const d = out(x, y, z, vol == null ? 1 : vol, range);
    if (d) SOUNDS[name](d);
  };
  // a quiet bed: wind always, birds by day, crickets at night
  function ambience() {
    const src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    src.buffer = noiseBuf; src.loop = true; f.type = 'lowpass'; f.frequency.value = 420; g.gain.value = 0.05;
    src.connect(f); f.connect(g); g.connect(master); src.start();
    // the rumble of a stampede (arena.js), silent until there is one
    const rs = ctx.createBufferSource(), rf = ctx.createBiquadFilter(), rg = ctx.createGain();
    rs.buffer = noiseBuf; rs.loop = true; rf.type = 'lowpass'; rf.frequency.value = 110; rf.Q.value = 0.9; rg.gain.value = 0;
    rs.connect(rf); rf.connect(rg); rg.connect(master); rs.start();
    // rain under a stormfront (arena.js): a muffled hiss as it comes near, that opens out and fills in once it is overhead
    const ws = ctx.createBufferSource(), wh = ctx.createBiquadFilter(), wl = ctx.createBiquadFilter(), wg = ctx.createGain();
    ws.buffer = noiseBuf; ws.loop = true; wh.type = 'highpass'; wh.frequency.value = 380; wl.type = 'lowpass'; wl.frequency.value = 1600; wg.gain.value = 0;
    ws.connect(wh); wh.connect(wl); wl.connect(wg); wg.connect(master); ws.start(0, Math.random());
    // a flash flood (arena.js): water pouring in as it rises, then the churning roar of the whirlpool
    const fs = ctx.createBufferSource(), ff = ctx.createBiquadFilter(), fg = ctx.createGain();
    fs.buffer = noiseBuf; fs.loop = true; ff.type = 'bandpass'; ff.frequency.value = 520; ff.Q.value = 0.7; fg.gain.value = 0;
    fs.connect(ff); ff.connect(fg); fg.connect(master); fs.start(0, Math.random());
    amb = { wind: g, f, t: 0, next: 2, rumble: rg, hoof: 0, rain: wg, rainF: wl, patter: 0, flood: fg, floodF: ff };
  }
  S.tick = function (dt, night, active) {
    if (!ctx || !amb || ctx.state !== 'running') return;
    amb.t += dt;
    // inside a gale (arena.js) the wind roars and gusts, and gets higher in pitch
    const gk = active ? (HK.Arena.gale || 0) : 0, gu = 0.6 + 0.25 * Math.sin(amb.t * 1.3) + 0.15 * Math.sin(amb.t * 3.7);
    amb.wind.gain.value = (0.04 + 0.025 * Math.sin(amb.t * 0.23) + 0.015 * Math.sin(amb.t * 0.71)) * (active ? 1 : 0.6) + 0.3 * gk * gu;
    amb.f.frequency.value = 420 + 650 * gk * gu;
    // a stampede: a rumble that grows as it comes, and hooves drumming when it is close
    const hk = active ? (HK.Arena.herd || 0) : 0;
    amb.rumble.gain.value = 0.9 * hk * (0.85 + 0.15 * Math.sin(amb.t * 9.5));
    if (hk > 0.25 && (amb.hoof -= dt) <= 0) {
      amb.hoof = R(0.035, 0.09) / hk;
      const d = out(null, 0, 0, 0.32 * hk * hk);
      tone(d, 'sine', R(55, 85), 34, R(0.08, 0.14), 1);
    }
    // rain: far off, a low hiss; overhead, bright and loud, with drops pattering on the leaves close by
    const rk = active ? (HK.Arena.dark || 0) : 0, rn = active ? (HK.Arena.rainFar || 0) : 0;
    amb.rain.gain.value = 0.18 * Math.max(rk, 0.4 * rn * rn);
    amb.rainF.frequency.value = 1300 + 5200 * rk;
    if (rk > 0.25 && (amb.patter -= dt) <= 0) {
      amb.patter = R(0.025, 0.1) / rk;
      const d = out(null, 0, 0, 0.07 * rk), f = R(1300, 5200);
      noise(d, 'bandpass', f, f * 0.75, 3.5, R(0.015, 0.045), 1);
    }
    // a flash flood: louder the nearer, and churning (the pitch wanders)
    const fk = active ? (HK.Arena.floodNear || 0) : 0;
    amb.flood.gain.value = 0.24 * fk * (0.85 + 0.15 * Math.sin(amb.t * 2.3));
    amb.floodF.frequency.value = 480 + 140 * Math.sin(amb.t * 0.9) + 90 * Math.sin(amb.t * 2.7);
    amb.next -= dt;
    if (amb.next <= 0 && active) {
      if (night > 0.5) {
        amb.next = 0.5 + Math.random() * 1.2;
        const d = out(null, 0, 0, 0.05);
        for (let i = 0; i < 4; i++) tone(d, 'sine', 4300, 4300, 0.035, 1, i * 0.07);
      } else {
        amb.next = 2.5 + Math.random() * 7;
        const d = out(null, 0, 0, 0.045), f = R(2200, 3600), n = 2 + Math.floor(Math.random() * 3);
        for (let i = 0; i < n; i++) tone(d, 'sine', f * R(0.9, 1.1), f * R(1.1, 1.4), 0.09, 1, i * 0.13);
      }
    }
  };
  // ---------- the music, written here note by note and played softly under everything else ----------
  // An eighth note at a time, a fifth of a second ahead, so a slow frame never makes it stumble. Four bars of eight go round (BARS: the chord's
  // notes, in semitones from the D below middle C). In the calm: a soft chord, a few plucked notes, and after two times round a rest, so the forest is
  // heard. As the fog comes (k to 1): a low drum, a bass, then a hurried figure over it, and no rests. S.score(-1) stops it.
  const BARS = [[0, 7, 12, 15], [-4, 3, 8, 12], [3, 10, 15, 19], [-2, 5, 10, 14]], hz = n => 146.83 * Math.pow(2, n / 12), EIGHTH = 0.42;
  let mus = null, step = 0, nextAt = 0, tense = 0, lastPluck = 2;
  function pad(f, t, dur, vol) { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'triangle'; o.frequency.value = f; o.detune.value = R(-6, 6); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + dur * 0.35); g.gain.linearRampToValueAtTime(0.0001, t + dur); o.connect(g); g.connect(mus); o.start(t); o.stop(t + dur + 0.05); }
  const musicVol = () => 1.1 * Math.pow(HK.settings.music == null ? 0.5 : HK.settings.music, 2);
  S.setMusic = () => { if (mus) mus.gain.setTargetAtTime(musicVol(), ctx.currentTime, 0.1); };
  function musicOn() { if (!mus) { mus = ctx.createGain(); mus.gain.value = musicVol(); const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 2600; mus.connect(f); f.connect(master); } return mus; }
  S.score = function (k) {
    if (!ctx || ctx.state !== 'running') return;
    if (k < 0) { nextAt = 0; step = 0; tense = 0; return; }
    if (!(musicVol() > 0.0005)) return;
    musicOn(); const now = ctx.currentTime; if (!nextAt || nextAt < now - 0.5) nextAt = now + 0.3;
    while (nextAt < now + 0.2) {
      tense += (k - tense) * 0.12;
      const at = nextAt - now, i = step % 8, bar = BARS[(step >> 3) % 4], round = (step >> 5) % 3, rest = round === 2 && tense < 0.15;
      if (!rest) {
        if (i === 0) for (const n of bar.slice(0, 3)) pad(hz(n), nextAt, EIGHTH * 9, 0.07);
        if (tense < 0.6 && (i === 0 || Math.random() < 0.3)) { lastPluck = Math.max(0, Math.min(3, lastPluck + (Math.random() < 0.5 ? -1 : 1))); tone(mus, 'sine', hz(bar[lastPluck] + 12), hz(bar[lastPluck] + 12), 1.4, 0.16, at); }
      }
      if (tense > 0.2 && (i === 0 || i === 3 || tense > 0.7 && i === 6)) tone(mus, 'sine', 92, 48, 0.32, 0.6 * tense, at);
      if (tense > 0.35 && i % 2 === 0) tone(mus, 'triangle', hz(bar[0] - 12), hz(bar[0] - 12), 0.34, 0.34 * tense, at);
      if (tense > 0.55) tone(mus, 'triangle', hz(bar[[1, 2, 3, 2][i % 4]]), hz(bar[[1, 2, 3, 2][i % 4]]), 0.22, 0.2 * tense, at);
      step++; nextAt += EIGHTH * (1 - 0.32 * tense);
    }
  };
  // the match won: a short tune that climbs and comes to rest on a bright chord (heard with the music off too, as the old one was)
  function winTune() {
    const d = out(null, 0, 0, 0.75), N = [[0, 0], [7, 0.2], [12, 0.4], [16, 0.6], [14, 1.0], [16, 1.2], [19, 1.4], [24, 1.8]];
    for (const [n, a] of N) { tone(d, 'triangle', hz(n), hz(n), 0.9, 0.24, a); tone(d, 'sine', hz(n + 12), hz(n + 12), 0.6, 0.07, a); }
    for (const n of [0, 7, 12, 16]) tone(d, 'triangle', hz(n), hz(n), 3, 0.12, 1.8);
    tone(d, 'sine', 92, 48, 0.5, 0.5, 0); tone(d, 'sine', 92, 48, 0.6, 0.55, 1.8);
  }
  S.musicAt = () => ({ step, tense, on: !!mus, vol: mus ? mus.gain.value : 0 });      // (for the tests)
  HK.on('sfx', S.play);
  HK.on('swing', c => S.play('swing', c.pos.x, c.pos.y + 1.2, c.pos.z));
  HK.on('bell', () => S.play('bell'));
  HK.on('go', () => S.play('horn'));
})();
