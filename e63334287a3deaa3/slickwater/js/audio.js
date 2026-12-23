/* Slickwater: audio. Every sound is synthesized with the Web Audio API: oscillators, two noise buffers made once
   when the context is made, filters and envelopes. No sound files.

   SW.audio = { play(name, opts), ctx, setVolume(v) }
     play(name, { x, z, vol, pitch, dur }) plays a one-shot. With x/z it is panned and attenuated from the camera.
     Names: crash bump horn door step thud ui-move ui-select heat-up heat-lost objective mission-done mission-fail cash
     setVolume(v) sets SW.settings.vol (0..1, the caller saves) and applies it; the slider is squared into gain.
     ctx is null until the first pointerdown, keydown or touchend (browsers block sound before a gesture).

   Mixing graph (audio-design skill, translated to Web Audio):
     engine -> engineDuck -\
     amb    -> ambDuck    --+-> game (state gate) -\
     sfx    ---------------/                        +-> master (settings.vol squared) -> compressor -> soft clip -> out
     ui     ---------------------------------------/     (master is SW.audio.out: the music joins there, from music.js)
   The game gate closes in 'pause' and when the tab is hidden; UI stays live so menu blips are heard. After a pause
   has been quiet for a moment the context itself is suspended. The duck buses dip engine and ambience under
   stingers (mission-done, mission-fail, heat-up, a big crash) and recover over about a second.

   What this file reads (all optional): SW.player.{mode, vehicle, pos, vel}, veh.{type, spec.topSpeed, speed, yaw,
   vel, pos, ctrl.throttle, ctrl.handbrake, slip, siren}, SW.vehicles.list, SW.R.camera, SW.city.chunkAt(),
   SW.settings.vol, SW.state. Events: state, game:start, respawn, player:enter, player:exit, veh:crash, veh:hitped,
   horn, step, heat:change, heat:lost, mission:objective, mission:done, mission:fail, cash. */
(function () {
  'use strict';
  const SW = window.SW;
  const T = SW.TUNING.audio = {
    bus: { engine: 0.9, sfx: 1, amb: 1, ui: 0.9 },    // linear gain of each bus when open
    lvl: { engine: 0.25, tyre: 0.14, skid: 1.1, siren: 0.42, pass: 0.3 },   // linear levels of the continuous voices, set by measurement (tests/audio-check.js)
    titleAmb: 0.3,            // ambience level on the title screen, fraction of play
    fadeIn: 0.1, fadeOut: 0.14,   // s, time constants of the engine fade on enter and exit (no clicks)
    xfade: 0.55,              // s, time constant of the district cross-fade (settles in about 2 s)
    gears: [0, 0.14, 0.32, 0.52, 0.75, 1.02],   // fraction of top speed where each fake gear ends
    shiftDrop: 0.42,          // rpm fraction a gear starts at after an upshift
    rpmK: 9, loadK: 7,        // 1/s, smoothing of rpm and throttle load
    topSpeed: 40,             // m/s, used when a vehicle has no spec.topSpeed
    passR: 60, passMax: 3,    // m, voices: other cars heard passing
    sirenR: 280, sirenMax: 2, // m, voices
    sirenLo: 700, sirenHi: 1040, sirenRate: 1.19,   // Hz, Hz, lo-hi cycles a second (Slickwater's own two-tone)
    refDist: 12, maxDist: 150,    // m: a positional one-shot is at half level at refDist, unheard past maxDist
    duck: 0.5,                // gain of engine and ambience under a stinger
    comp: { threshold: -14, knee: 10, ratio: 4, attack: 0.004, release: 0.25 },   // dB, dB, :1, s, s
    clip: 0.8,                // linear level where the safety soft clip starts bending (ceiling 0.98)
    voices: 14,               // pooled positional one-shot voices
    vary: { pitch: 0.045, vol: 0.14 }   // random +- fraction on every one-shot so repeats differ
  };
  /* Engine character per vehicle type: idle and redline Hz of the firing tone, sub-octave level, base lowpass Hz,
     extra lowpass Hz at full load, drive into the shaper, rasp (band noise) level, output level, horn Hz. */
  const CARS = {
    hatch:   { idle: 40, red: 172, sub: 0.3,  lp: 520, lpLoad: 1500, drive: 1.6, rasp: 0.18, vol: 0.8,  horn: 415 },
    sedan:   { idle: 34, red: 150, sub: 0.4,  lp: 460, lpLoad: 1300, drive: 1.4, rasp: 0.12, vol: 0.85, horn: 370 },
    coupe:   { idle: 42, red: 205, sub: 0.3,  lp: 640, lpLoad: 2300, drive: 3.2, rasp: 0.42, vol: 0.85, horn: 440 },
    pickup:  { idle: 30, red: 128, sub: 0.55, lp: 400, lpLoad: 1100, drive: 2.0, rasp: 0.2,  vol: 0.9,  horn: 330 },
    van:     { idle: 26, red: 112, sub: 0.65, lp: 340, lpLoad: 900,  drive: 1.3, rasp: 0.1,  vol: 0.9,  horn: 294 },
    cruiser: { idle: 33, red: 160, sub: 0.45, lp: 500, lpLoad: 1600, drive: 2.2, rasp: 0.2,  vol: 0.88, horn: 392 }
  };
  const AMB = ['docks', 'downtown', 'oldtown', 'heights', 'park'];

  const A = SW.audio = { ctx: null, play: play, setVolume: setVolume, debug: { solo: null, eng: { f: 0, rpm: 0, gear: 0, on: 0 }, district: null } };
  let ctx = null, offline = false, N = null, hidden = false, uiUntil = 0, volT = 0, idleT = 0;
  let rpm = 0, load = 0, engOn = false, curType = '', ch = CARS.sedan, district = null, distT = 0, gullT = 4;
  let hornV = null, lastCrashT = -1, lastCrashV = 0;
  const lastPlay = {};
  const L = { x: 0, z: 0, rx: 1, rz: 0, vx: 0, vz: 0 };     // the listener: camera position, right vector, velocity

  // ---------- small helpers
  const fin = (v) => typeof v === 'number' && v === v && v !== Infinity && v !== -Infinity;
  function set(p, v, tc) { if (fin(v)) p.setTargetAtTime(v, ctx.currentTime, tc); }
  function holdAt(p, t) { if (p.cancelAndHoldAtTime) p.cancelAndHoldAtTime(t); else { const v = p.value; p.cancelScheduledValues(t); p.setValueAtTime(v, t); } }
  const gain = (v, to) => { const n = ctx.createGain(); n.gain.value = v; if (to) n.connect(to); return n; };
  const bq = (type, f, q, to) => { const n = ctx.createBiquadFilter(); n.type = type; n.frequency.value = f; if (q !== undefined) n.Q.value = q; if (to) n.connect(to); return n; };
  const osc = (type, f, to) => { const n = ctx.createOscillator(); n.type = type; n.frequency.value = f; if (to) n.connect(to); return n; };
  const pan = (to) => { const n = ctx.createStereoPanner ? ctx.createStereoPanner() : ctx.createGain(); if (!n.pan) n.pan = null; if (to) n.connect(to); return n; };
  function noiseSrc(to, rate) { const s = ctx.createBufferSource(); s.buffer = N.noise; s.loop = true; if (rate) s.playbackRate.value = rate; if (to) s.connect(to); return s; }
  function startLoop(src) { src.start(ctx.currentTime, src.buffer ? Math.random() * (src.buffer.duration - 0.1) : 0); return src; }
  const rnd = (a) => 1 + (Math.random() * 2 - 1) * a;
  const semi = (base, n) => base * Math.pow(2, n / 12);

  // ---------- the graph, built once per context. Tests call A._attach(new OfflineAudioContext(...)).
  function attach(c) {
    ctx = c; A.ctx = c; offline = typeof c.startRendering === 'function';
    const t0 = c.currentTime, sr = c.sampleRate;
    const n = N = {};
    // noise: 4 s of stereo white noise, two independent channels, made once
    const len = Math.floor(sr * 4); n.noise = c.createBuffer(2, len, sr);
    for (let k = 0; k < 2; k++) { const d = n.noise.getChannelData(k); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1; }
    n.short = c.createBuffer(1, Math.floor(sr * 0.5), sr);
    { const d = n.short.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }

    // master: soft clip curve maps [-2, 2] (after a 0.5 pre-gain) to [-0.98, 0.98], straight below T.clip
    const shaper = c.createWaveShaper(), CN = 2049, curve = new Float32Array(CN), k0 = T.clip, room = 0.98 - k0;
    for (let i = 0; i < CN; i++) { const a = (i / (CN - 1)) * 4 - 2, m = Math.abs(a); curve[i] = Math.sign(a) * (m <= k0 ? m : k0 + room * Math.tanh((m - k0) / room)); }
    shaper.curve = curve; shaper.oversample = '2x';
    const pre = gain(0.5); pre.connect(shaper); shaper.connect(c.destination);
    const comp = c.createDynamicsCompressor();
    comp.threshold.value = T.comp.threshold; comp.knee.value = T.comp.knee; comp.ratio.value = T.comp.ratio; comp.attack.value = T.comp.attack; comp.release.value = T.comp.release;
    comp.connect(pre);
    n.master = gain(0, comp); n.master.gain.setTargetAtTime(volGain(), t0, 0.08);   // fade in from silence
    A.out = n.master;                       // music.js plays into here: past the game gate, under Volume and the compressor
    n.game = gain(0, n.master);
    n.ui = gain(T.bus.ui, n.master);
    n.engDuck = gain(1, n.game); n.ambDuck = gain(1, n.game);
    n.eng = gain(0, n.engDuck); n.amb = gain(0, n.ambDuck); n.sfx = gain(0, n.game);

    buildEngine(n); buildPass(n); buildSirens(n); buildAmb(n);
    n.pool = [];
    for (let i = 0; i < T.voices; i++) { const g = gain(1, n.sfx), p = pan(g); n.pool.push({ p: p, g: g, until: 0 }); }
    n.uiVoice = { p: pan(n.ui), g: null, until: 0 };
    rpm = 0; load = 0; engOn = false; curType = ''; district = null; distT = 0; hornV = null; lastCrashT = -1;
    for (const k in lastPlay) delete lastPlay[k];
    applyState(SW.state);
  }

  // ---------- the player's engine, tyres and skid
  function buildEngine(n) {
    const E = n.E = {};
    E.voice = gain(0, n.eng);
    E.lp = bq('lowpass', 500, 0.9, E.voice);
    E.post = gain(0.5, E.lp);
    E.shape = ctx.createWaveShaper();
    const cv = new Float32Array(1025); for (let i = 0; i < cv.length; i++) { const x = (i / 1024) * 2 - 1; cv[i] = Math.tanh(2.2 * x) / Math.tanh(2.2); }
    E.shape.curve = cv; E.shape.connect(E.post);
    E.drive = gain(1, E.shape);
    E.mix = gain(0.5, E.drive);
    E.o1 = osc('sawtooth', 40, E.mix); E.o2 = osc('sawtooth', 40, E.mix); E.o2.detune.value = 9;
    E.subG = gain(0.4, E.mix); E.sub = osc('triangle', 20, E.subG);
    // rasp: band noise around a high harmonic, opened by throttle
    E.raspG = gain(0, E.voice); E.raspF = bq('bandpass', 400, 2.5, E.raspG); E.raspN = noiseSrc(E.raspF);
    // firing pulse: a slow amplitude wobble at the firing rate / 2 keeps the tone from sounding like a pure buzz
    E.am = gain(0.12); E.amO = osc('sine', 20, E.am); E.am.connect(E.post.gain);
    // tyres: rolling noise, and a squeal band for skids
    E.tyre = gain(0, n.eng); E.tyreF = bq('lowpass', 300, 0.7, E.tyre); E.tyreN = noiseSrc(E.tyreF, 0.9);
    E.skid = gain(0, n.eng); E.skidF = bq('bandpass', 1100, 5, E.skid); E.skidN = noiseSrc(E.skidF);
    E.skidL = gain(60); E.skidLO = osc('sine', 5.3, E.skidL); E.skidL.connect(E.skidF.frequency);
    [E.o1, E.o2, E.sub, E.amO, E.skidLO].forEach((o) => o.start());
    [E.raspN, E.tyreN, E.skidN].forEach(startLoop);
  }
  function applyChar(type) {
    curType = type; ch = CARS[type] || CARS.sedan;
    const E = N.E, t = ctx.currentTime;
    E.subG.gain.setTargetAtTime(ch.sub, t, 0.05);
  }
  const running = () => SW.state === 'play' && !(SW.hud && SW.hud.mapOpen && SW.hud.mapOpen());      // the big map holds the game still (main.js), so engines and sirens stop too
  function engineFrame(dt) {
    const E = N.E, P = SW.player, veh = P && P.mode === 'car' && P.vehicle;
    const on = !!veh && running();
    if (on && veh.type !== curType && !engOn) applyChar(veh.type);
    if (on !== engOn) { engOn = on; if (on) { rpm = 0.15; load = 0; } }
    if (!on) {
      set(E.voice.gain, 0, T.fadeOut); set(E.tyre.gain, 0, T.fadeOut); set(E.skid.gain, 0, T.fadeOut);
      A.debug.eng.on = 0; return;
    }
    const top = (veh.spec && veh.spec.topSpeed) || T.topSpeed, spd = Math.abs(fin(veh.speed) ? veh.speed : 0);
    const c = veh.ctrl || null, thr = c && fin(c.throttle) ? Math.abs(c.throttle) : 0;
    const s = Math.min(1.2, spd / top), G = T.gears;
    let g = 0; while (g < G.length - 2 && s >= G[g + 1]) g++;
    let r = SW.sat((s - G[g]) / (G[g + 1] - G[g]));
    r = g === 0 ? r * 0.85 : T.shiftDrop + (1 - T.shiftDrop) * r;
    if (veh.speed < -0.5) r = Math.min(r, 0.7);
    r = Math.max(r, thr * (spd < 3 ? 0.35 : 0.08));          // revving against the brakes or pulling away
    rpm = SW.damp(rpm, SW.sat(r), T.rpmK, dt); load = SW.damp(load, thr, T.loadK, dt);
    const f = ch.idle + (ch.red - ch.idle) * rpm * (1 + 0.05 * load);
    set(E.o1.frequency, f, 0.03); set(E.o2.frequency, f, 0.03); set(E.sub.frequency, f * 0.5, 0.03); set(E.amO.frequency, f * 0.5, 0.03);
    set(E.lp.frequency, ch.lp + ch.lpLoad * (0.35 * rpm + 0.65 * load), 0.05);
    set(E.drive.gain, 1 + (ch.drive - 1) * (0.3 + 0.7 * load), 0.05);
    set(E.raspF.frequency, f * 7, 0.05); set(E.raspG.gain, ch.rasp * 0.5 * load * (0.3 + rpm), 0.05);
    set(E.voice.gain, T.lvl.engine * ch.vol * (0.5 + 0.28 * load + 0.22 * rpm), T.fadeIn);
    // tyres
    set(E.tyreF.frequency, 250 + 1400 * Math.min(1, s), 0.08);
    set(E.tyre.gain, T.lvl.tyre * Math.pow(Math.min(1, s), 1.4), 0.08);
    let slip = 0;
    if (fin(veh.slip)) slip = SW.sat(Math.abs(veh.slip));
    else {
      if (veh.vel && fin(veh.yaw)) { const lat = Math.abs(veh.vel.x * -Math.cos(veh.yaw) + veh.vel.z * Math.sin(veh.yaw)); slip = SW.sat((lat - 1.5) / 4); }
      if (c && c.handbrake && spd > 5) slip = Math.max(slip, SW.sat((spd - 4) / 12));
    }
    if (spd < 2) slip *= spd / 2;
    set(E.skidF.frequency, 950 + 300 * Math.min(1, s), 0.1);
    set(E.skid.gain, T.lvl.skid * slip, 0.06);
    const d = A.debug.eng; d.f = f; d.rpm = rpm; d.gear = g; d.on = 1;
  }

  // ---------- other cars passing (shared layer) and patrol sirens
  function buildPass(n) {
    n.pass = [];
    for (let i = 0; i < T.passMax; i++) {
      const v = { veh: null, keep: false };
      v.p = pan(n.eng); v.g = gain(0, v.p); v.lp = bq('lowpass', 400, 0.7, v.g);
      v.nG = gain(0.6, v.lp); v.n = noiseSrc(v.nG, 0.8 + 0.1 * i);
      v.oG = gain(0.35, v.lp); v.o = osc('sawtooth', 50, v.oG); v.o.start(); startLoop(v.n);
      n.pass.push(v);
    }
  }
  function buildSirens(n) {
    n.sir = [];
    const mid = (T.sirenLo + T.sirenHi) / 2, depth = (T.sirenHi - T.sirenLo) / 2;
    for (let i = 0; i < T.sirenMax; i++) {
      const v = { veh: null, keep: false };
      v.p = pan(n.sfx); v.g = gain(0, v.p); v.air = bq('lowpass', 5000, 0.5, v.g); v.tone = bq('peaking', 1500, 1.2, v.air); v.tone.gain.value = 4;
      v.mix = gain(0.5, v.tone);
      v.o1 = osc('sawtooth', mid, v.mix); v.o2G = gain(0.6, v.mix); v.o2 = osc('square', mid * 0.5, v.o2G);
      // the two-tone step: a square LFO, smoothed by a low lowpass into a short glide, drives both oscillators
      v.lfo = osc('square', T.sirenRate); v.lfoLP = bq('lowpass', 11, 0); v.lfo.connect(v.lfoLP);
      v.dep = gain(depth); v.lfoLP.connect(v.dep); v.dep.connect(v.o1.frequency);
      v.dep2 = gain(depth * 0.5); v.lfoLP.connect(v.dep2); v.dep2.connect(v.o2.frequency);
      v.vib = gain(9); v.vibO = osc('sine', 5.7 + i * 0.4, v.vib); v.vib.connect(v.o1.detune);
      const t = ctx.currentTime + i * 0.23;
      v.o1.start(); v.o2.start(); v.lfo.start(t); v.vibO.start();
      n.sir.push(v);
    }
  }
  const passC = new Array(T.passMax).fill(null), passD = new Array(T.passMax).fill(0);
  const sirC = new Array(T.sirenMax).fill(null), sirD = new Array(T.sirenMax).fill(0);
  function insert(arr, dist, cnt, veh, d2) {          // keep the cnt nearest, sorted, no allocation
    let k = cnt < arr.length ? cnt : arr.length - 1;
    if (cnt >= arr.length && d2 >= dist[k]) return cnt;
    while (k > 0 && dist[k - 1] > d2) { arr[k] = arr[k - 1]; dist[k] = dist[k - 1]; k--; }
    arr[k] = veh; dist[k] = d2; return cnt < arr.length ? cnt + 1 : cnt;
  }
  function assign(slots, cand, cnt) {                 // sticky: a car keeps its voice while it stays among the nearest
    for (let i = 0; i < slots.length; i++) { const s = slots[i]; s.keep = false; for (let j = 0; j < cnt; j++) if (cand[j] === s.veh) { s.keep = true; cand[j] = null; } }
    for (let i = 0; i < slots.length; i++) { const s = slots[i]; if (s.keep) continue; s.veh = null; for (let j = 0; j < cnt; j++) if (cand[j]) { s.veh = cand[j]; cand[j] = null; s.fresh = true; break; } }
  }
  // place a point: sets out.pan (-1..1), out.gain (0..1), out.air (0..1, 1 near), out.cents (doppler)
  const PL = { pan: 0, gain: 0, air: 1, cents: 0 };
  function placeAt(x, z, ref, max, vel) {
    const dx = x - L.x, dz = z - L.z, d = Math.sqrt(dx * dx + dz * dz) || 0.001;
    PL.pan = d < 1.5 ? 0 : SW.clamp((dx * L.rx + dz * L.rz) / d, -1, 1) * Math.min(1, d / 6) * 0.85;
    PL.gain = d > max ? 0 : ref / (ref + d) * SW.sat((max - d) / (max * 0.25));
    PL.air = SW.sat(1 - d / (max * 1.2));
    PL.cents = 0;
    if (vel) { const vr = ((vel.x - L.vx) * dx + (vel.z - L.vz) * dz) / d; PL.cents = SW.clamp(-vr * 5.05, -160, 160); }   // 1731 / 343 cents per m/s
    return PL;
  }
  function trafficFrame() {
    const list = SW.vehicles && SW.vehicles.list, P = SW.player, mine = P && P.mode === 'car' ? P.vehicle : null;
    let pc = 0, sc = 0;
    for (let i = 0; i < passC.length; i++) passC[i] = null;
    for (let i = 0; i < sirC.length; i++) sirC[i] = null;
    if (list && running()) {
      const pr2 = T.passR * T.passR, sr2 = T.sirenR * T.sirenR;
      for (let i = 0; i < list.length; i++) {
        const v = list[i]; if (!v || !v.pos) continue;
        const d2 = SW.dist2(v.pos.x, v.pos.z, L.x, L.z);
        if (v.siren && d2 < sr2) sc = insert(sirC, sirD, sc, v, d2);
        if (v !== mine && d2 < pr2 && Math.abs(v.speed || 0) > 1) pc = insert(passC, passD, pc, v, d2);
      }
    }
    assign(N.pass, passC, pc); assign(N.sir, sirC, sc);
    for (let i = 0; i < N.pass.length; i++) {
      const s = N.pass[i], v = s.veh;
      if (!v) { set(s.g.gain, 0, 0.25); continue; }
      const p = placeAt(v.pos.x, v.pos.z, 10, T.passR, v.vel), spd = Math.abs(v.speed || 0), tc = s.fresh ? 0.25 : 0.08;
      const big = v.type === 'van' || v.type === 'pickup' ? 0.8 : 1;
      if (s.p.pan) set(s.p.pan, p.pan, tc);
      set(s.g.gain, T.lvl.pass * p.gain * SW.sat(spd / 14), tc);
      set(s.lp.frequency, (250 + spd * 28) * (0.5 + 0.5 * p.air), 0.1);
      set(s.o.frequency, (32 + spd * 2.6) * big, 0.1); set(s.o.detune, p.cents, 0.1);
      s.fresh = false;
    }
    for (let i = 0; i < N.sir.length; i++) {
      const s = N.sir[i], v = s.veh;
      if (!v) { set(s.g.gain, 0, 0.12); continue; }
      const p = v === mine ? placeAt(L.x, L.z, 10, T.sirenR, null) : placeAt(v.pos.x, v.pos.z, 25, T.sirenR, v.vel), tc = s.fresh ? 0.1 : 0.06;
      if (s.p.pan) set(s.p.pan, p.pan, tc);
      set(s.g.gain, T.lvl.siren * p.gain, tc);
      set(s.air.frequency, 1200 + 5000 * p.air * p.air, 0.1);
      set(s.o1.detune, p.cents, 0.08); set(s.o2.detune, p.cents, 0.08);
      s.fresh = false;
    }
  }

  // ---------- ambience by district
  function buildAmb(n) {
    const M = n.A = {}, lfo = (f, depth, param) => { const g = gain(depth); g.connect(param); const o = osc('sine', f, g); o.start(ctx.currentTime + Math.random() * 2); return o; };
    const layer = (k) => (M[k] = gain(0, n.amb));
    // docks: low water wash that swells slowly
    { const g = layer('docks'), sw = gain(0.6, g), f = bq('lowpass', 420, 0.5, sw); startLoop(noiseSrc(f, 0.7)); lfo(0.11, 0.35, sw.gain); lfo(0.043, 120, f.frequency); M.docksOut = g; }
    // downtown: broadband city hum, a low rumble and a band of distant traffic
    { const g = layer('downtown'), sw = gain(0.85, g), a = bq('lowpass', 160, 0.5, gain(1.2, sw)), b = bq('bandpass', 900, 0.6, gain(0.35, sw)); startLoop(noiseSrc(a)); startLoop(noiseSrc(b, 1.1)); lfo(0.07, 0.15, sw.gain); }
    // oldtown and heights: quiet light wind
    { const g = layer('oldtown'), w = gain(0.6, g), f = bq('bandpass', 520, 0.8, w); startLoop(noiseSrc(f, 0.95)); lfo(0.09, 160, f.frequency); lfo(0.05, 0.3, w.gain); }
    { const g = layer('heights'), w = gain(0.6, g), f = bq('bandpass', 700, 0.9, w); startLoop(noiseSrc(f, 1.05)); lfo(0.12, 260, f.frequency); lfo(0.06, 0.35, w.gain); }
    // park: leaves, gentle high noise swells on two slow LFOs
    { const g = layer('park'), w = gain(0.4, g), lp = bq('lowpass', 5200, 0.5, w), hp = bq('highpass', 1600, 0.5, lp); startLoop(noiseSrc(hp, 1)); lfo(0.07, 0.22, w.gain); lfo(0.19, 0.12, w.gain); }
    M.levels = { docks: 0.075, downtown: 0.08, oldtown: 0.08, heights: 0.06, park: 0.04 };   // set by measurement: about -42 dBFS each
  }
  function ambFrame(dt) {
    distT -= dt;
    if (distT <= 0) {
      distT = 0.5;
      const P = SW.player, x = P && P.pos ? P.pos.x : L.x, z = P && P.pos ? P.pos.z : L.z;
      const c = SW.city && SW.city.chunkAt ? SW.city.chunkAt(x, z) : null;
      const d = c ? c.district : (SW.city && SW.city.district ? SW.city.district(Math.floor(x / SW.city.CH), Math.floor(z / SW.city.CH)) : 'downtown');
      if (d !== district) {
        const first = district === null; district = d; A.debug.district = d;
        for (let i = 0; i < AMB.length; i++) { const k = AMB[i]; set(N.A[k].gain, k === d ? N.A.levels[k] : 0, first ? 0.2 : T.xfade); }
      }
    }
    if (district === 'docks' && SW.state === 'play') { gullT -= dt; if (gullT <= 0) { gullT = 7 + Math.random() * 12; gull(); } }
  }
  function gull() {                         // a distant sea-bird-like chirp, two or three calls, panned off to one side
    const t = ctx.currentTime + 0.05, p = pan(N.amb), g = gain(0.05, p), f = bq('lowpass', 2600, 0.5, g), n = 2 + (Math.random() * 2 | 0), base = 1500 * rnd(0.12);
    if (p.pan) p.pan.value = (Math.random() * 2 - 1) * 0.8;
    for (let i = 0; i < n; i++) {
      const s = t + i * (0.2 + Math.random() * 0.06), o = osc('triangle', base, null), e = gain(0, f);
      o.connect(e);
      o.frequency.setValueAtTime(base * 0.9, s); o.frequency.exponentialRampToValueAtTime(base * 1.55, s + 0.05); o.frequency.exponentialRampToValueAtTime(base * 0.85, s + 0.16);
      e.gain.setValueAtTime(0, s); e.gain.linearRampToValueAtTime(1, s + 0.02); e.gain.setTargetAtTime(0, s + 0.09, 0.03);
      o.start(s); o.stop(s + 0.35);
    }
  }

  // ---------- one-shots
  /* tone: one oscillator through its own envelope. f1 (optional) glides from f0 over glide s. hold s at full, then an
     exponential decay with time constant dec. */
  function tone(dst, t, type, f0, f1, glide, amp, att, hold, dec, detune) {
    const o = ctx.createOscillator(), e = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + glide);
    if (detune) o.detune.value = detune;
    e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(amp, t + att); e.gain.setValueAtTime(amp, t + att + hold); e.gain.setTargetAtTime(0, t + att + hold, dec);
    o.connect(e); e.connect(dst); o.start(t); o.stop(t + att + hold + dec * 8 + 0.02);
    return t + att + hold + dec * 8;
  }
  function noiseHit(dst, t, type, f0, f1, glide, q, amp, att, dec) {
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), e = ctx.createGain(), end = att + dec * 8;
    s.buffer = end < 0.45 ? N.short : N.noise; f.type = type; f.Q.value = q;
    f.frequency.setValueAtTime(f0, t); if (f1) f.frequency.exponentialRampToValueAtTime(f1, t + glide);
    e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(amp, t + att); e.gain.setTargetAtTime(0, t + att, dec);
    s.connect(f); f.connect(e); e.connect(dst);
    s.start(t, Math.random() * Math.max(0, s.buffer.duration - end - 0.05)); s.stop(t + end + 0.02);
    return t + end;
  }
  const SND = {
    crash(d, t, p, a) {
      let e = noiseHit(d, t, 'lowpass', 5200 * p, 260, 0.45, 0.8, 0.6 * a, 0.002, 0.11);
      e = Math.max(e, tone(d, t, 'sine', 110 * p, 38, 0.25, 0.75 * a, 0.004, 0.02, 0.09));
      const m = [287, 451, 703, 1130];
      for (let i = 0; i < m.length; i++) e = Math.max(e, tone(d, t + 0.005 * i, 'triangle', m[i] * p * rnd(0.06), 0, 0, 0.07 * a, 0.002, 0, 0.12 + 0.05 * i));
      e = Math.max(e, noiseHit(d, t + 0.07 + Math.random() * 0.04, 'bandpass', 2600 * p, 1800, 0.2, 1.5, 0.28 * a, 0.002, 0.06));   // debris
      if (a > 0.45) e = Math.max(e, noiseHit(d, t + 0.16, 'highpass', 3500, 0, 0, 0.7, 0.12 * a, 0.004, 0.05));               // glass-ish tinkle
      return e;
    },
    bump(d, t, p, a) { return Math.max(tone(d, t, 'sine', 125 * p, 62, 0.08, 0.55 * a, 0.003, 0, 0.045), noiseHit(d, t, 'lowpass', 1100 * p, 400, 0.05, 0.7, 0.2 * a, 0.002, 0.025)); },
    door(d, t, p, a) {
      let e = noiseHit(d, t, 'highpass', 2800 * p, 0, 0, 0.7, 0.18 * a, 0.001, 0.008);          // latch
      e = Math.max(e, noiseHit(d, t + 0.42, 'bandpass', 1900 * p, 0, 0, 1.2, 0.16 * a, 0.001, 0.01));
      e = Math.max(e, tone(d, t + 0.43, 'sine', 160 * p, 72, 0.07, 0.5 * a, 0.003, 0, 0.045));  // the shut
      return Math.max(e, noiseHit(d, t + 0.43, 'lowpass', 700 * p, 0, 0, 0.7, 0.18 * a, 0.002, 0.03));
    },
    step(d, t, p, a, o) {
      const run = o && o.running;
      return Math.max(noiseHit(d, t, 'bandpass', (run ? 900 : 650) * p, (run ? 600 : 450) * p, 0.03, 1.1, (run ? 0.11 : 0.065) * a, 0.002, run ? 0.022 : 0.016),
        tone(d, t, 'sine', 95 * p, 60, 0.03, (run ? 0.09 : 0.05) * a, 0.002, 0, 0.012));
    },
    thud(d, t, p, a) { return Math.max(tone(d, t, 'sine', 90 * p, 46, 0.14, 0.6 * a, 0.004, 0, 0.07), noiseHit(d, t, 'lowpass', 600 * p, 250, 0.1, 0.7, 0.3 * a, 0.003, 0.05)); },
    horn(d, t, p, a, o) {
      if (o && typeof o.seq === 'function') return o.seq(ctx, d, t, a);          // a horn from the Locker (locker.js) plays itself
      if (o && o.seq) {                                  // a garage horn: o.seq = [[Hz, start s, length s], ...]
        let end = t;
        for (const n of o.seq) {
          const s = t + n[1], q = s + n[2], lp2 = ctx.createBiquadFilter(), e2 = ctx.createGain(); lp2.type = 'lowpass'; lp2.frequency.value = 2200; lp2.connect(e2); e2.connect(d);
          const a1 = osc('square', n[0] * p, lp2), a2 = osc('sawtooth', n[0] * 1.26 * p, lp2);
          e2.gain.setValueAtTime(0, s); e2.gain.linearRampToValueAtTime(0.11 * a, s + 0.012); e2.gain.setValueAtTime(0.11 * a, q); e2.gain.linearRampToValueAtTime(0, q + 0.05);
          a1.start(s); a2.start(s); a1.stop(q + 0.08); a2.stop(q + 0.08); if (q > end) end = q;
        }
        return end + 0.06;
      }
      const f = ((o && o.pitch) || 392) * p, dur = (o && o.dur) || 0.32, lp = ctx.createBiquadFilter(), e = ctx.createGain();
      lp.type = 'lowpass'; lp.frequency.value = 2200; lp.connect(e); e.connect(d);
      const o1 = osc('square', f, lp), o2 = osc('sawtooth', f * 1.26, lp);
      o2.detune.value = 6;
      e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(0.11 * a, t + 0.012); e.gain.setValueAtTime(0.11 * a, t + dur); e.gain.linearRampToValueAtTime(0, t + dur + 0.05);
      o1.start(t); o2.start(t); o1.stop(t + dur + 0.08); o2.stop(t + dur + 0.08);
      hornV = { e: e, o1: o1, o2: o2, amp: 0.11 * a, end: t + dur, src: o && o.src };
      return t + dur + 0.06;
    },
    'ui-move'(d, t, p, a) { return tone(d, t, 'triangle', 880, 0, 0, 0.2 * a, 0.003, 0.01, 0.025); },
    'ui-select'(d, t, p, a) { return Math.max(tone(d, t, 'triangle', 659, 0, 0, 0.2 * a, 0.003, 0.03, 0.03), tone(d, t + 0.065, 'triangle', 988, 0, 0, 0.2 * a, 0.003, 0.04, 0.05)); },
    'heat-up'(d, t, p, a) {
      const lp = bq('lowpass', 2400, 0.7, d); let e = 0;
      e = Math.max(e, tone(lp, t, 'square', 440, 0, 0, 0.09 * a, 0.004, 0.09, 0.03), tone(lp, t, 'sawtooth', 440, 0, 0, 0.05 * a, 0.004, 0.09, 0.03, 8));
      e = Math.max(e, tone(lp, t + 0.13, 'square', 659, 0, 0, 0.09 * a, 0.004, 0.12, 0.05), tone(lp, t + 0.13, 'sawtooth', 659, 0, 0, 0.05 * a, 0.004, 0.12, 0.05, 8));
      return e;
    },
    'heat-lost'(d, t, p, a) {
      const n = [784, 659, 523], h = [0.08, 0.08, 0.25]; let e = 0;
      for (let i = 0; i < 3; i++) e = Math.max(e, tone(d, t + i * 0.15, 'triangle', n[i], 0, 0, 0.17 * a, 0.006, h[i], i === 2 ? 0.12 : 0.04));
      return e;
    },
    objective(d, t, p, a) {
      let e = tone(d, t, 'sine', 1047, 0, 0, 0.13 * a, 0.003, 0, 0.12);
      e = Math.max(e, tone(d, t, 'sine', 2615, 0, 0, 0.035 * a, 0.002, 0, 0.04));
      e = Math.max(e, tone(d, t + 0.1, 'sine', 1397, 0, 0, 0.13 * a, 0.003, 0, 0.18), tone(d, t + 0.1, 'sine', 3490, 0, 0, 0.03 * a, 0.002, 0, 0.05));
      return e;
    },
    'mission-done'(d, t, p, a) {           // Slickwater's own stinger: a quick climb to a held bright chord
      const lp = bq('lowpass', 3200, 0.7, d), C5 = 523.25, seq = [[0, 0], [0.085, 4], [0.17, 7], [0.27, 11]]; let e = 0;
      for (let i = 0; i < seq.length; i++) {
        const f = semi(C5, seq[i][1]);
        e = Math.max(e, tone(lp, t + seq[i][0], 'square', f, 0, 0, 0.045 * a, 0.004, 0.05, 0.03), tone(lp, t + seq[i][0], 'triangle', f, 0, 0, 0.09 * a, 0.004, 0.05, 0.03));
      }
      const ch = [12, 7, 4, -12], tc = t + 0.36;
      for (let i = 0; i < ch.length; i++) {
        const f = semi(C5, ch[i]);
        e = Math.max(e, tone(lp, tc, 'triangle', f, 0, 0, (i === 0 ? 0.1 : 0.065) * a, 0.006, 0.32, 0.16), tone(lp, tc, 'square', f, 0, 0, 0.025 * a, 0.006, 0.32, 0.12, 5));
      }
      return e;
    },
    'mission-fail'(d, t, p, a) {
      const lp = bq('lowpass', 1500, 0.7, d), A3 = 220, seq = [[0, 7, 0.12], [0.18, 3, 0.12], [0.36, 0, 0.42]]; let e = 0;
      for (let i = 0; i < seq.length; i++) {
        const f = semi(A3, seq[i][1]), last = i === 2;
        e = Math.max(e, tone(lp, t + seq[i][0], 'triangle', f, last ? f * 0.97 : 0, 0.5, 0.16 * a, 0.008, seq[i][2], last ? 0.15 : 0.04),
          tone(lp, t + seq[i][0], 'sawtooth', f, last ? f * 0.97 : 0, 0.5, 0.04 * a, 0.008, seq[i][2], last ? 0.15 : 0.04, -7));
      }
      return e;
    },
    cash(d, t, p, a) {
      let e = tone(d, t, 'sine', 1568, 0, 0, 0.11 * a, 0.002, 0.01, 0.03);
      e = Math.max(e, tone(d, t + 0.075, 'sine', 2093, 0, 0, 0.12 * a, 0.002, 0.02, 0.07), tone(d, t + 0.075, 'triangle', 3170, 0, 0, 0.025 * a, 0.002, 0, 0.03));
      return e;
    }
  };
  const UI = { 'ui-move': 1, 'ui-select': 1, 'heat-up': 1, 'heat-lost': 1, objective: 1, 'mission-done': 1, 'mission-fail': 1, cash: 1 };
  const DUCK = { 'mission-done': 1.3, 'mission-fail': 1.1, 'heat-up': 0.4, objective: 0.3 };
  const NOVARY = { 'ui-move': 1, 'ui-select': 1, 'heat-up': 1, 'heat-lost': 1, objective: 1, 'mission-done': 1, 'mission-fail': 1, cash: 1 };

  function play(name, opts) {
    try {
      if (!ctx || !N || !SND[name]) return false;
      if (hidden) return false;
      const now = ctx.currentTime, o = opts || {}, ui = !!UI[name];
      if (!ui && !o.preview && SW.state !== 'play' && SW.state !== 'caught' && SW.state !== 'down') return false;      // preview: trying a horn in the garage
      if (lastPlay[name] !== undefined && now - lastPlay[name] < (name === 'step' ? 0.06 : 0.04) && name !== 'crash') return false;
      lastPlay[name] = now;
      let a = fin(o.vol) ? SW.clamp(o.vol, 0, 1.5) : 1, p = 1;
      if (!NOVARY[name]) { p = rnd(T.vary.pitch); a *= rnd(T.vary.vol); }
      // a horn already sounding from the same source is held on instead of restarted
      if (name === 'horn' && hornV && now < hornV.end + 0.02 && hornV.src === o.src) {
        const end = now + ((o.dur) || 0.25), e = hornV.e.gain;
        holdAt(e, now); e.setValueAtTime(hornV.amp, now + 0.005); e.setValueAtTime(hornV.amp, end); e.linearRampToValueAtTime(0, end + 0.05);
        hornV.o1.stop(end + 0.08); hornV.o2.stop(end + 0.08); hornV.end = end; return true;
      }
      let v;
      if (ui || o.preview) { v = N.uiVoice; if (!offline) { uiUntil = performance.now() + (o.preview ? 1900 : 1500); if (ctx.state === 'suspended') ctx.resume(); } }
      else {
        v = N.pool[0];
        for (let i = 1; i < N.pool.length; i++) if (N.pool[i].until < v.until) v = N.pool[i];
        let pn = 0, g = 1;
        if (fin(o.x) && fin(o.z)) { const pl = placeAt(o.x, o.z, T.refDist, T.maxDist, null); pn = pl.pan; g = pl.gain; if (g < 0.003) return false; }
        if (v.p.pan) { holdAt(v.p.pan, now); v.p.pan.setValueAtTime(pn, now); }
        holdAt(v.g.gain, now); v.g.gain.setValueAtTime(g, now);
      }
      const end = SND[name](v.p, now + 0.005, p, a, o);
      v.until = end;
      if (DUCK[name]) duck(DUCK[name]);
      if (name === 'crash' && a > 0.6) duck(0.5);
      return true;
    } catch (e) { if (SW.errors.length < 50) SW.errors.push('audio.play ' + name + ': ' + e); return false; }
  }
  function duck(hold) {
    const t = ctx.currentTime;
    for (const p of [N.engDuck.gain, N.ambDuck.gain]) { holdAt(p, t); p.setTargetAtTime(T.duck, t, 0.04); p.setTargetAtTime(1, t + hold, 0.35); }
  }

  // ---------- state, volume, visibility, unlocking
  function volGain() { const v = SW.settings && fin(+SW.settings.vol) ? SW.sat(+SW.settings.vol) : 0.8; return v * v; }
  function setVolume(v) { if (SW.settings && fin(+v)) SW.settings.vol = SW.sat(+v); if (ctx) set(N.master.gain, volGain(), 0.05); }
  function busOn(name) { const s = A.debug.solo; return !s || s.indexOf(name) >= 0; }
  function applyState(s) {
    if (!ctx || !N) return;
    const play = s === 'play', title = s === 'title' || s === 'boot', end = s === 'caught' || s === 'down', paused = s === 'pause' || hidden;
    set(N.game.gain, paused ? 0 : 1, 0.05);
    set(N.eng.gain, play && busOn('engine') ? T.bus.engine : 0, 0.1);
    set(N.sfx.gain, (play || end) && busOn('sfx') ? T.bus.sfx : 0, 0.1);
    set(N.amb.gain, busOn('amb') ? (title ? T.bus.amb * T.titleAmb : play || end ? T.bus.amb : 0) : 0, 0.3);
    set(N.ui.gain, busOn('ui') ? T.bus.ui : 0, 0.05);
  }
  function idleCheck() {                     // suspend a real context while nothing should be heard
    if (!ctx || offline) return;
    const need = !hidden && (SW.state !== 'pause' || performance.now() < uiUntil || !!(SW.music && SW.music.wants()));
    try { if (need && ctx.state === 'suspended') ctx.resume(); else if (!need && ctx.state === 'running') ctx.suspend(); } catch (e) {}
  }
  function unlock() {
    if (ctx) { idleCheck(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try { attach(new AC({ latencyHint: 'interactive' })); if (ctx.state === 'suspended') ctx.resume(); }
    catch (e) { ctx = null; A.ctx = null; N = null; }
  }
  A._attach = (c) => attach(c);             // tests: build the whole graph on a given (offline) context

  function onState(s, old) {
    if (!ctx) return;
    applyState(s);
    if (s === 'pause') play('ui-move');
    else if (s === 'play' && (old === 'title' || old === 'pause')) play('ui-select');
    else if (s === 'title' && old && old !== 'boot') play('ui-move');
    else if ((s === 'caught' || s === 'down') && !(SW.mission && SW.mission.active)) play('mission-fail', { vol: 0.7 });
    if (!offline) { if (s === 'play' || s === 'title') idleCheck(); else setTimeout(idleCheck, 400); }
  }
  const posOf = (o) => (o && o.pos ? o.pos : o && fin(o.x) ? o : null);
  function init() {
    hidden = !!document.hidden;
    ['pointerdown', 'keydown', 'touchend'].forEach((ev) => window.addEventListener(ev, unlock, true));
    document.addEventListener('visibilitychange', () => {
      hidden = document.hidden;
      if (!ctx) return;
      applyState(SW.state);
      if (offline) return;
      try { if (hidden) ctx.suspend(); else idleCheck(); } catch (e) {}
    });
    SW.on('state', onState);
    SW.on('veh:crash', (veh, other, cs) => {
      if (!ctx) return;
      const v = fin(cs) ? cs : 8, now = ctx.currentTime, p = posOf(veh);
      if (now - lastCrashT < 0.12 && v <= lastCrashV * 1.3) return;      // one contact, many steps: one sound
      lastCrashT = now; lastCrashV = v;
      if (v >= 5) play('crash', { x: p && p.x, z: p && p.z, vol: SW.clamp(0.25 + v / 22, 0.3, 1.1) });
      else if (v >= 1.2) play('bump', { x: p && p.x, z: p && p.z, vol: SW.clamp(v / 5, 0.25, 1) });
    });
    SW.on('veh:hitped', (veh, ped, spd) => { const p = posOf(ped) || posOf(veh); play('thud', { x: p && p.x, z: p && p.z, vol: SW.clamp(0.4 + (spd || 5) / 20, 0.4, 1) }); });
    SW.on('horn', (src) => {
      const p = posOf(src), mine = SW.player && SW.player.mode === 'car' && src === SW.player.vehicle;
      const ty = src && src.type && CARS[src.type];
      play('horn', { x: mine || !p ? undefined : p.x, z: mine || !p ? undefined : p.z, pitch: ty ? ty.horn : 392, src: src || null, dur: 0.3, seq: src && src.hornSeq });
    });
    SW.on('player:enter', (veh) => { const p = posOf(veh); play('door', { x: p && p.x, z: p && p.z, vol: 0.9 }); });
    SW.on('officer:out', (a) => play('door', { x: a.x, z: a.z, vol: 0.9, pitch: 0.95 }));
    SW.on('player:exit', (veh) => { const p = posOf(veh) || posOf(SW.player); play('door', { x: p && p.x, z: p && p.z, vol: 0.9, pitch: 0.95 }); });
    SW.on('step', (x, z, running) => { if (x && typeof x === 'object') { running = x.running; z = x.z; x = x.x; } play('step', { x: x, z: z, running: !!running }); });
    SW.on('heat:change', (lvl, old) => { if (fin(lvl) && fin(old) && lvl > old) play('heat-up'); });
    SW.on('heat:lost', () => play('heat-lost'));
    SW.on('mission:objective', () => play('objective'));
    SW.on('mission:done', () => play('mission-done'));
    SW.on('mission:fail', () => play('mission-fail'));
    SW.on('cash', (amt) => { if (!(fin(amt) && amt <= 0)) play('cash'); });
  }
  function reset() {
    rpm = 0; load = 0; gullT = 4 + Math.random() * 6; distT = 0; lastCrashT = -1;
    if (ctx && hornV) { try { holdAt(hornV.e.gain, ctx.currentTime); hornV.e.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.04); } catch (e) {} hornV = null; }
  }
  function listener() {
    const cam = SW.R && SW.R.camera, P = SW.player;
    if (cam) {
      L.x = cam.position.x; L.z = cam.position.z;
      const e = cam.matrixWorld.elements, l = Math.sqrt(e[0] * e[0] + e[2] * e[2]);
      if (l > 1e-4) { L.rx = e[0] / l; L.rz = e[2] / l; }
    } else if (P && P.pos) { L.x = P.pos.x; L.z = P.pos.z; }
    const vel = P && (P.mode === 'car' && P.vehicle && P.vehicle.vel ? P.vehicle.vel : P.vel);
    L.vx = vel && fin(vel.x) ? vel.x : 0; L.vz = vel && fin(vel.z) ? vel.z : 0;
  }
  function frame(dt) {
    if (!ctx || !N || hidden) return;
    if (!fin(dt) || dt <= 0) dt = 1 / 60;
    volT -= dt; if (volT <= 0) { volT = 1; set(N.master.gain, volGain(), 0.1); }
    idleT -= dt; if (idleT <= 0) { idleT = 0.25; idleCheck(); }
    if (!offline && ctx.state !== 'running') return;
    listener(); engineFrame(dt); trafficFrame(); ambFrame(dt);
  }
  SW.system({ name: 'audio', order: 90, init: init, reset: reset, frame: frame });
})();
