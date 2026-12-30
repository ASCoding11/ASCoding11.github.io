/* Crosswind sound, all made here: engines (piston and jet), wind over the airframe, wheels, warnings, rain and thunder,
   the small clicks of the interface and a quiet pad on the title. One mix, calm at cruise. Silent unless flying (pad aside). */
(function () {
  'use strict';
  const A = CW.audio = {}, { clamp, KT } = CW;
  let ac = null, master, engine, world, ui, boom, noise, loops = null, live = 0, gearT = 0, hornT = 0, thunderT = 12, onApron = false, rnd = CW.rand(7);

  const gain = (v, to) => { const g = ac.createGain(); g.gain.value = v; g.connect(to); live++; return g; };
  const filter = (type, f, to, q) => { const n = ac.createBiquadFilter(); n.type = type; n.frequency.value = f; if (q) n.Q.value = q; n.connect(to); live++; return n; };
  const osc = (type, f, to) => { const o = ac.createOscillator(); o.type = type; o.frequency.value = f; o.connect(to); o.start(); live++; return o; };
  const hiss = to => { const s = ac.createBufferSource(); s.buffer = noise; s.loop = true; s.connect(to); s.start(0, rnd() * 1.5); live++; return s; };
  const set = (p, v, t) => p.setTargetAtTime(v, ac.currentTime, t || 0.08);

  function build() {
    if (ac) return; const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    try { ac = new C(); } catch (e) { return; }
    master = ac.createGain(); const comp = ac.createDynamicsCompressor(); master.connect(comp); comp.connect(ac.destination); live += 2;
    engine = gain(0, master); world = gain(0, master); ui = gain(0.7, master); boom = gain(1, master);
    noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = noise.getChannelData(0), r = CW.rand(3); for (let i = 0; i < d.length; i++) d[i] = r() * 2 - 1;
    const layer = (to, type, f, q) => { const g = gain(0, to), fl = filter(type, f, g, q); return { g, fl }; };
    const L = loops = {};
    // the piston's firing note and two harmonics through one low pass, with the prop's beat on top
    L.fire = gain(0, engine); L.fireLp = filter('lowpass', 500, L.fire, 1);
    L.f1 = osc('sawtooth', 40, L.fireLp); L.f2 = osc('square', 80, gain(0.35, L.fireLp)); L.f3 = osc('sawtooth', 20.3, gain(0.6, L.fireLp));
    L.prop = layer(engine, 'bandpass', 160, 1.5); hiss(L.prop.fl);
    // the jet: fan whine, core rumble and roar
    L.whine = gain(0, engine); L.w1 = osc('sine', 600, L.whine); L.w2 = osc('triangle', 910, gain(0.4, L.whine));
    L.rumble = layer(engine, 'lowpass', 180); hiss(L.rumble.fl); L.roar = layer(engine, 'bandpass', 700, 0.6); hiss(L.roar.fl);
    L.wind = layer(world, 'bandpass', 500, 0.5); hiss(L.wind.fl);
    L.roll = layer(world, 'lowpass', 300); hiss(L.roll.fl);
    L.rain = layer(world, 'highpass', 2500); hiss(L.rain.fl);
    L.squeal = layer(world, 'bandpass', 2400, 14); hiss(L.squeal.fl);
    // warnings keep their own path so the engine slider does not hide them
    L.horn = gain(0, ui); const hl = filter('lowpass', 1800, L.horn); L.h1 = osc('sawtooth', 410, hl);
    L.pad = gain(0, ui); const pl = filter('lowpass', 700, L.pad); for (const f of [110, 164.81, 220.4, 277.18]) osc('sine', f, pl);
  }

  // one-shots: everything they make is let go of when they end
  function tone(f, at, len, vol, type, to) {
    const t = ac.currentTime + at, g = ac.createGain(), o = ac.createOscillator(); o.type = type || 'sine'; o.frequency.value = f; o.connect(g); g.connect(to || ui);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0008, t + len); o.start(t); o.stop(t + len + 0.02); live += 2; o.onended = () => { o.disconnect(); g.disconnect(); live -= 2; };
    return o;
  }
  function burst(type, f, at, len, vol, q, to) {
    const t = ac.currentTime + at, g = ac.createGain(), fl = ac.createBiquadFilter(), s = ac.createBufferSource(); s.buffer = noise; fl.type = type; fl.frequency.value = f; fl.Q.value = q || 0.7; s.connect(fl); fl.connect(g); g.connect(to || world);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + Math.min(0.05, len / 4)); g.gain.exponentialRampToValueAtTime(0.0008, t + len); s.start(t, rnd()); s.stop(t + len + 0.02); live += 3; s.onended = () => { s.disconnect(); fl.disconnect(); g.disconnect(); live -= 3; };
  }
  const SOUNDS = {
    paper: () => burst('highpass', 3000, 0, 0.07, 0.06, 0.7, ui),
    tick: () => { burst('bandpass', 2600, 0, 0.09, 0.3, 3, ui); tone(880, 0.02, 0.18, 0.08); },
    call: () => tone(980, 0, 0.14, 0.16),
    chime: () => { tone(660, 0, 0.8, 0.12); tone(523, 0.25, 0.9, 0.12); },
    apoff: () => { tone(988, 0, 0.18, 0.18, 'triangle'); tone(784, 0.18, 0.18, 0.18, 'triangle'); tone(659, 0.36, 0.3, 0.18, 'triangle'); },
    switch: () => burst('bandpass', 1500, 0, 0.04, 0.35, 4, ui),
    flaps: () => { const o = tone(230, 0, 1.6, 0.06, 'sawtooth', world); o.frequency.linearRampToValueAtTime(250, ac.currentTime + 1.5); burst('lowpass', 500, 0, 1.6, 0.12); },
    gear: () => { burst('lowpass', 250, 0, 0.3, 0.9); burst('bandpass', 700, 0.1, 2.6, 0.12); burst('lowpass', 200, 2.7, 0.35, 0.9); },
    chirp: v => { burst('bandpass', 1700, 0, 0.12 + v * 0.2, 0.25 + v * 0.5, 6); burst('lowpass', 140, 0, 0.3, 0.3 + v * 0.8); },
    crash: () => { burst('lowpass', 400, 0, 1.8, 1.2, 0.7, boom); burst('bandpass', 1200, 0.05, 0.9, 0.5, 1, boom); },
    thunder: () => { burst('lowpass', 120, 0, 3.5, 0.9); burst('lowpass', 70, 0.6, 3, 0.9); },
    gull: () => { for (let i = 0; i < 3; i++) { const o = tone(1500, i * 0.28, 0.2, 0.025, 'triangle', world); o.frequency.exponentialRampToValueAtTime(900, ac.currentTime + i * 0.28 + 0.2); } },
    bell: () => { tone(1180, 0, 0.5, 0.02, 'sine', world); tone(1490, 0.33, 0.4, 0.015, 'sine', world); }
  };
  A.play = (name, v) => { if (ac && ac.state === 'running' && SOUNDS[name] && !CW.S.mute) SOUNDS[name](v || 0); };
  A.count = () => live;

  function quiet() { if (!ac) return; const t = ac.currentTime; for (const n of [engine, world, loops.horn]) { n.gain.cancelScheduledValues(t); n.gain.setTargetAtTime(0, t, 0.03); } }
  A.silence = () => { quiet(); if (ac) set(loops.pad.gain, 0, 0.2); };
  A.reset = () => { gearT = 0; hornT = 0; thunderT = 12; };

  A.init = () => {
    const start = () => { build(); if (ac && ac.state !== 'running' && ac.state !== 'closed') ac.resume().catch(() => 0); };      // 'suspended', or 'interrupted' after a call on an iPhone
    for (const n of ['pointerdown', 'keydown', 'touchend']) addEventListener(n, start, true);
    document.addEventListener('click', e => { if (ac && e.target.closest && e.target.closest('#screens button')) A.play('paper'); });
    CW.on('touchdown', e => A.play('chirp', clamp(-e.vs / 3, 0, 1)));
    CW.on('flaps', () => A.play('flaps')); CW.on('gear', () => A.play('gear'));
    for (const n of ['lights', 'parkBrake', 'engine']) CW.on(n, () => A.play('switch'));
    CW.on('autopilot', e => A.play(e.on ? 'switch' : 'apoff'));
    CW.on('crash', () => { quiet(); A.play('crash'); });
    CW.on('begin', () => { const s = CW.sim; onApron = false; if (s.spec && s.spec.jet) A.play('chime'); });
    CW.on('state', e => { if (!ac) return; if (e.to !== 'play') quiet(); });
  };

  A.frame = (dt, sim) => {
    if (!ac) return; const state = CW.state(), S = CW.S, t = ac.currentTime;
    set(master.gain, S.mute || document.hidden ? 0 : S.vol, 0.05);
    set(loops.pad.gain, state === 'menu' ? 0.018 : 0, 0.8);
    const c = sim.craft;
    if (state !== 'play' || !c || sim.dead) { if (engine.gain.value > 0.001) quiet(); return; }
    const L = loops, o = c.out, sp = sim.spec, inside = CW.inside();
    // indoors everything outside is 8 dB down and duller
    set(engine.gain, S.engineVol * (inside ? 0.45 : 1)); set(world.gain, inside ? 0.7 : 1);
    const v = o.tas || 0, windy = clamp(v / (sp.jet ? 130 : 70), 0, 1.3);
    if (sp.jet) {
      const n1 = o.engines[0] || o.engines[1] ? (o.n1[0] + o.n1[1]) / 2 : 0;
      set(L.fire.gain, 0); set(L.prop.g.gain, 0);
      set(L.w1.frequency, 260 + n1 * n1 * 1900, 0.2); set(L.w2.frequency, 395 + n1 * n1 * 2850, 0.2); set(L.whine.gain, n1 * (inside ? 0.035 : 0.09));
      set(L.rumble.g.gain, n1 * n1 * 0.9); set(L.roar.g.gain, n1 * n1 * n1 * 0.5 + (o.spoiler || 0) * windy * 0.15);
    } else {
      const rpm = o.engines[0] ? o.rpm[0] : 0, f = Math.max(8, rpm / 30), rough = c.id === 'tussock' ? 1.35 : 1, on = rpm > 100 ? 1 : 0;
      set(L.f1.frequency, f); set(L.f2.frequency, f * 2.01); set(L.f3.frequency, f * 0.5); set(L.fireLp.frequency, 220 + (o.power || 0) * 900 + rpm * 0.12);
      set(L.fire.gain, on * (0.16 + (o.power || 0) * 0.2) * rough); set(L.prop.fl.frequency, 60 + rpm * 0.07); set(L.prop.g.gain, on * (0.1 + (o.power || 0) * 0.45));
      set(L.whine.gain, 0); set(L.rumble.g.gain, 0); set(L.roar.g.gain, 0);
    }
    set(L.wind.fl.frequency, 250 + v * 8); set(L.wind.g.gain, windy * windy * (0.45 + (o.gearPos && sp.retract ? 0.15 : 0) + (o.flapDeg || 0) / 120) + (o.buffet || 0) * 0.3);
    const hard = o.surface === 'asphalt' ? 0 : 1;
    set(L.roll.fl.frequency, hard ? 180 : 420); set(L.roll.g.gain, o.onGround ? clamp(o.gs / 30, 0, 1) * (hard ? 1.1 : 0.55) : 0);
    set(L.squeal.g.gain, o.onGround && c.controls.brake > 0.7 && o.gs > 8 ? 0.06 : 0);
    set(L.rain.g.gain, CW.wx.rain * (inside ? 0.25 : 0.12));
    // the stall horn: the trainer has a reed, the airliner a two-note tone; the bush plane tells you by feel
    const warn = !o.onGround && (o.warn || o.stalled), over = sp.jet && o.ias > sp.v.ne;
    hornT += dt; set(L.horn.gain, (warn && c.id !== 'tussock') || over ? (c.id === 'primer' ? 0.12 : hornT % 0.4 < 0.22 ? 0.14 : 0) : 0, 0.01); set(L.h1.frequency, over ? 660 : c.id === 'primer' ? 410 + (hornT % 0.1) * 200 : 520);
    if ((o.buffet || 0) > 0.4 && (gearT -= dt) <= 0) { gearT = 0.12 + rnd() * 0.1; burst('lowpass', 90, 0, 0.14, o.buffet * 0.8); }
    if (CW.wx.storm && (thunderT -= dt) <= 0) { thunderT = 9 + rnd() * 16; A.play('thunder'); }
    // the places have their own voices, heard standing or low down
    if (o.agl < 30 && o.gs < 25 && sim.field && (sim.field.id === 'gannet' || sim.field.id === 'highstone') && rnd() < dt * 0.15) A.play(sim.field.id === 'gannet' ? 'gull' : 'bell');
  };
})();
