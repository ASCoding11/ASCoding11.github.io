/* Slickwater audio check. Renders scenarios offline through the real audio.js graph (SW.audio._attach with an
   OfflineAudioContext) and measures the rendered samples: no clipping, no NaN, sound where expected, silence when
   paused, no clicks when the engine starts and stops, engine pitch rising with speed, panning following a passing
   siren. Then boots the page with a real AudioContext and checks unlock, pause suspend and zero errors.
   Usage: serve the repo root (python3 -m http.server 8818), then  node tests/audio-check.js   (BASE to override). Exit 1 on failure. */
const { chromium } = require('/opt/node-tools/node_modules/playwright');
const BASE = process.env.BASE || 'http://localhost:8818';
const URL = BASE + '/e63334287a3deaa3/slickwater/?test&manual&only=audio';

(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
  const p = await b.newPage(); const errs = [];
  p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); }); p.on('pageerror', (e) => errs.push(String(e)));
  await p.addInitScript(() => { try { localStorage.setItem('slickwater:preview', '1'); } catch (e) {} });
  await p.goto(URL);
  await p.waitForFunction('window.__ready', null, { timeout: 30000 });

  const R = await p.evaluate(async () => {
    const SW = window.SW, sys = SW.systems.find((s) => s.name === 'audio'), SR = 44100, STEP = 1 / 50;
    __sw.start();
    const V3 = (x, z) => ({ x: x, y: 0, z: z });
    const cam = SW.R.camera;
    function setCam(x, z) { cam.position.set(x, 3, z); cam.lookAt(x, 0, z + 10); cam.updateMatrixWorld(true); }  // looks +Z: right is -X
    function car(type, x, z, o) { return Object.assign({ type: type, spec: { topSpeed: 40 }, pos: V3(x, z), vel: V3(0, 0), yaw: 0, speed: 0, ctrl: { throttle: 0, steer: 0, brake: 0, handbrake: false }, siren: false }, o || {}); }
    async function render(dur, solo, script) {
      SW.audio.debug.solo = solo;
      const ctx = new OfflineAudioContext(2, Math.ceil(dur * SR), SR);
      SW.audio._attach(ctx); sys.reset();
      const n = Math.floor(dur / STEP), log = [];
      for (let i = 1; i < n; i++) { const t = i * STEP; ctx.suspend(t).then(() => { script(t, log); sys.frame(STEP, 0); ctx.resume(); }); }
      script(0, log); sys.frame(STEP, 0);
      const buf = await ctx.startRendering();
      return { L: buf.getChannelData(0), R: buf.getChannelData(1), log: log };
    }
    const S = (t) => Math.floor(t * SR);
    function stats(r, t0, t1) {
      let peak = 0, sum = 0, nan = 0, jump = 0, sl = 0, sr = 0; const a = S(t0), z = Math.min(S(t1), r.L.length);
      for (let i = a; i < z; i++) { const l = r.L[i], q = r.R[i]; if (l !== l || q !== q) { nan++; continue; }
        peak = Math.max(peak, Math.abs(l), Math.abs(q)); sum += l * l + q * q; sl += l * l; sr += q * q;
        if (i > a) jump = Math.max(jump, Math.abs(l - r.L[i - 1]), Math.abs(q - r.R[i - 1])); }
      const c = Math.max(1, z - a);
      return { peak: +peak.toFixed(4), rms: +Math.sqrt(sum / (2 * c)).toFixed(5), dbfs: +(20 * Math.log10(Math.sqrt(sum / (2 * c)) + 1e-9)).toFixed(1), nan: nan, jump: +jump.toFixed(4), lr: +(Math.sqrt(sl / c) / (Math.sqrt(sr / c) + 1e-9)).toFixed(2) };
    }
    function peakHz(r, t0, t1, lo, hi) {        // DFT magnitude scan of the mid channel, 1 Hz steps, Hann window
      const a = S(t0), n = S(t1) - a; let best = 0, bf = 0;
      for (let f = lo; f <= hi; f += 1) { let re = 0, im = 0; const w = 2 * Math.PI * f / SR;
        for (let i = 0; i < n; i += 2) { const h = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / n), x = (r.L[a + i] + r.R[a + i]) * h; re += x * Math.cos(w * i); im += x * Math.sin(w * i); }
        const m = re * re + im * im; if (m > best) { best = m; bf = f; } }
      return bf;
    }
    const out = {};
    const start = SW.city.start, X = start.x, Z = start.z;

    // 1. engine: on foot, enter, idle, full throttle up through the gears, lift, exit (engine bus solo)
    {
      const veh = car('sedan', X, Z + 7);
      SW.player = { pos: V3(X, Z), vel: V3(0, 0), yaw: 0, mode: 'foot', vehicle: null };
      setCam(X, Z - 7);
      const r = await render(8, ['engine'], (t, log) => {
        if (t >= 0.5 && t < 7) { SW.player.mode = 'car'; SW.player.vehicle = veh; } else { SW.player.mode = 'foot'; SW.player.vehicle = null; }
        veh.ctrl.throttle = t >= 2 && t < 6 ? 1 : 0;
        if (t >= 2 && t < 6) veh.speed = Math.min(40, (t - 2) * 7.9); else if (t >= 6) veh.speed = Math.max(0, veh.speed - 0.3);
        veh.vel.z = veh.speed;
        const d = SW.audio.debug.eng; if (Math.abs(t - 1.8) < 0.011 || Math.abs(t - 5.6) < 0.011) log.push([t, d.f, d.gear]);
      });
      out.engine = { before: stats(r, 0, 0.48), enter: stats(r, 0.5, 0.56), idle: stats(r, 1.2, 1.9), full: stats(r, 4.8, 5.8), exitWin: stats(r, 7.0, 7.3), after: stats(r, 7.7, 8), running: stats(r, 1.2, 6.9),
        idleHz: peakHz(r, 1.3, 1.8, 15, 400), fullHz: peakHz(r, 5.3, 5.6, 15, 400), set: r.log };
    }
    // 1b. van and coupe characters at the same speed (debug fundamental only, engine bus solo)
    {
      const res = {};
      for (const ty of ['van', 'coupe', 'hatch']) {
        const veh = car(ty, X, Z + 7, { speed: 20 }); veh.ctrl.throttle = 1;
        SW.player = { pos: V3(X, Z), vel: V3(0, 0), yaw: 0, mode: 'car', vehicle: veh };
        const r = await render(1.5, ['engine'], (t, log) => { if (Math.abs(t - 1.4) < 0.011) log.push(SW.audio.debug.eng.f); });
        res[ty] = { f: Math.round(r.log[0]), s: stats(r, 0.8, 1.5) };
      }
      out.types = res;
    }
    // 1c. skid: handbrake at speed with sideways velocity, compared with straight driving
    {
      const veh = car('hatch', X, Z + 7, { speed: 18 });
      SW.player = { pos: V3(X, Z), vel: V3(0, 0), yaw: 0, mode: 'car', vehicle: veh };
      const r = await render(3, ['engine'], (t) => { veh.vel.z = 18; veh.vel.x = t >= 1.5 ? 7 : 0; veh.ctrl.handbrake = t >= 1.5; });
      out.skid = { straight: stats(r, 1.0, 1.5), sliding: stats(r, 2.3, 3) };
    }
    // 2. siren and traffic pass: a patrol car with its siren crosses in front from -X... and three traffic cars
    {
      SW.player = { pos: V3(X, Z), vel: V3(0, 0), yaw: 0, mode: 'foot', vehicle: null };
      setCam(X, Z);
      const pat = car('cruiser', X + 150, Z + 15, { siren: true, speed: 35 });
      const cars = [car('sedan', X - 30, Z + 8, { speed: 11 }), car('van', X + 40, Z - 8, { speed: 11 }), car('hatch', X, Z + 50, { speed: 9 }), car('coupe', X, Z - 55, { speed: 12 })];
      SW.vehicles = { list: [pat].concat(cars) };
      const r = await render(9, ['sfx', 'engine'], (t) => {
        pat.pos.x = X + 150 - 35 * t; pat.vel.x = -35;     // moves toward -X: from the left of a +Z-looking camera (-X is right) ... see below
        cars[0].pos.x = X - 30 + 11 * t; cars[0].vel.x = 11; cars[1].pos.x = X + 40 - 11 * t; cars[1].vel.x = -11;
      });
      // camera looks +Z, so its right is -X: the car starts at +X (left), ends at -X (right)
      out.siren = { early: stats(r, 1.0, 2.5), mid: stats(r, 4.0, 4.6), late: stats(r, 6.5, 8.0), whole: stats(r, 0, 9) };
      SW.vehicles = undefined;
    }
    // 3. every one-shot, one after another, near the listener
    {
      SW.player = { pos: V3(X, Z), vel: V3(0, 0), yaw: 0, mode: 'foot', vehicle: null }; setCam(X, Z);
      const names = ['crash', 'bump', 'horn', 'door', 'step', 'thud', 'ui-move', 'ui-select', 'heat-up', 'heat-lost', 'objective', 'mission-done', 'mission-fail', 'cash'];
      const gap = 0.9, at = {};
      names.forEach((nm, i) => { at[nm] = 0.3 + i * gap; });
      const r = await render(0.3 + names.length * gap + 0.4, ['sfx', 'ui'], (t) => {
        names.forEach((nm) => { if (Math.abs(t - at[nm]) < STEP / 2) SW.audio.play(nm, { x: X + 4, z: Z + 6, vol: 1, running: true }); });
      });
      out.oneshots = {}; names.forEach((nm) => { out.oneshots[nm] = stats(r, at[nm], at[nm] + gap - 0.05); });
      // repeat variation: two crashes render differently
      const r2 = await render(1.6, ['sfx'], (t) => { if (Math.abs(t - 0.1) < 0.01 || Math.abs(t - 0.9) < 0.01) SW.audio.play('step', { x: X + 2, z: Z + 2 }); });
      out.variation = [stats(r2, 0.1, 0.5), stats(r2, 0.9, 1.3)];
      // positional: a crash 30 m to the camera's right (-X) is right-heavy and quieter than one at 4 m
      const r3 = await render(1.2, ['sfx'], (t) => { if (Math.abs(t - 0.1) < 0.01) SW.audio.play('crash', { x: X - 30, z: Z + 3, vol: 1 }); });
      out.crashRight = stats(r3, 0.1, 1.0);
      out.crashFar = await (async () => { const r4 = await render(1.2, ['sfx'], (t) => { if (Math.abs(t - 0.1) < 0.01) SW.audio.play('crash', { x: X + 400, z: Z, vol: 1 }); }); return stats(r4, 0, 1.2); })();
    }
    // 4. each district's ambience (amb solo), 3 s each, measured after the cross-fade
    {
      out.amb = {}; const CH = SW.city.CH, want = { docks: null, downtown: null, oldtown: null, heights: null, park: null };
      for (let j = 0; j < SW.city.N; j++) for (let i = 0; i < SW.city.N; i++) { const d = SW.city.district(i, j); if (want[d] === null) want[d] = [i * CH + CH / 2, j * CH + CH / 2]; }
      for (const d in want) {
        SW.player = { pos: V3(want[d][0], want[d][1]), vel: V3(0, 0), yaw: 0, mode: 'foot', vehicle: null }; setCam(want[d][0], want[d][1]);
        const r = await render(3.5, ['amb'], () => {});
        out.amb[d] = Object.assign(stats(r, 1.5, 3.5), { heard: SW.audio.debug.district, startJump: stats(r, 0, 0.3).jump });
      }
      // cross-fade docks -> downtown: no gap and no jump
      const a = want.docks, c = want.downtown;
      SW.player = { pos: V3(a[0], a[1]), vel: V3(0, 0), yaw: 0, mode: 'foot', vehicle: null };
      const r = await render(5, ['amb'], (t) => { if (t >= 1.5) { SW.player.pos.x = c[0]; SW.player.pos.z = c[1]; } });
      let minR = 1; for (let k = 1.6; k < 4.8; k += 0.2) minR = Math.min(minR, stats(r, k, k + 0.2).rms);
      out.xfade = { minRms: +minR.toFixed(5), jump: stats(r, 1.5, 4.5).jump };
    }
    // 5. pause: engine at speed, ambience, a siren; pause at 1.0 s -> silence. Then title: ambience only, quiet.
    {
      const veh = car('coupe', X, Z + 7, { speed: 25, siren: true }); veh.ctrl.throttle = 1;
      SW.player = { pos: V3(X, Z), vel: V3(0, 0), yaw: 0, mode: 'car', vehicle: veh }; SW.vehicles = { list: [veh] };
      const r = await render(3, null, (t) => { if (t >= 1.0 && SW.state !== 'pause') { SW.state = 'pause'; SW.emit('state', 'pause', 'play'); } });
      out.pause = { playing: stats(r, 0.4, 1.0), paused: stats(r, 1.8, 3.0) };
      const r2 = await render(3, null, (t) => { if (t >= 0.05 && SW.state !== 'title') { SW.state = 'title'; SW.emit('state', 'title', 'pause'); } });
      out.title = stats(r2, 1.5, 3);
      SW.state = 'play'; SW.emit('state', 'play', 'title');
      SW.vehicles = undefined;
    }
    // 6. worst case: full-throttle coupe, two sirens close, five big crashes at once and the mission stinger
    {
      const veh = car('coupe', X, Z + 7, { speed: 30 }); veh.ctrl.throttle = 1; veh.ctrl.handbrake = true;
      const p1 = car('cruiser', X + 3, Z + 5, { siren: true, speed: 10 }), p2 = car('cruiser', X - 3, Z + 9, { siren: true, speed: 10 });
      SW.player = { pos: V3(X, Z), vel: V3(0, 0), yaw: 0, mode: 'car', vehicle: veh }; SW.vehicles = { list: [veh, p1, p2] };
      const r = await render(3, null, (t) => {
        if (Math.abs(t - 1) < 0.01) { for (let i = 0; i < 5; i++) SW.audio.play('crash', { x: X + i, z: Z + 2, vol: 1.5 }); SW.audio.play('mission-done'); SW.audio.play('horn'); }
      });
      out.stress = stats(r, 0, 3);
      // duck: the engine sits lower under the mission-done stinger than just before it
      const r2 = await render(3, ['engine'], (t) => { if (Math.abs(t - 1.2) < 0.01) SW.audio.play('mission-done'); });
      out.duck = { before: stats(r2, 0.8, 1.2).rms, under: stats(r2, 1.5, 1.8).rms };
      SW.vehicles = undefined;
    }
    SW.audio.debug.solo = null;
    return out;
  });

  // ---- live page with a real AudioContext: unlocked by a key press, suspended in pause, zero errors
  const live = await p.evaluate(() => ({ ctxBefore: !!(window.SW.audio && window.SW.audio.ctx && !window.SW.audio.ctx.startRendering) }));
  await p.goto(URL); await p.waitForFunction('window.__ready', null, { timeout: 30000 });
  await p.evaluate(() => { __sw.start(); __sw.step(5); });
  const beforeGesture = await p.evaluate(() => !!SW.audio.ctx);
  await p.keyboard.press('KeyW');
  await p.waitForTimeout(300);
  live.afterGesture = await p.evaluate(() => { __sw.step(10); return SW.audio.ctx && SW.audio.ctx.state; });
  live.beforeGesture = beforeGesture;
  await p.evaluate(() => { SW.game.pause(); __sw.step(2); });
  await p.waitForTimeout(1900);
  live.paused = await p.evaluate(() => { __sw.step(20); return SW.audio.ctx.state; });
  await p.evaluate(() => { SW.game.resume(); __sw.step(2); });
  await p.waitForTimeout(400);
  live.resumed = await p.evaluate(() => { __sw.step(20); return SW.audio.ctx.state; });
  live.errors = await p.evaluate(() => SW.errors.slice());
  await b.close();

  // ---- checks
  const fails = [], ok = (c, msg) => { if (!c) fails.push(msg); };
  const all = [];
  const walk = (o, path) => { if (o && typeof o === 'object') { if ('peak' in o) all.push([path, o]); else for (const k in o) walk(o[k], path + '.' + k); } };
  walk(R, 'R');
  for (const [path, s] of all) { ok(s.peak < 1.0, path + ' clips: peak ' + s.peak); ok(s.nan === 0, path + ' has NaN'); }
  const E = R.engine;
  ok(E.before.rms < 1e-4, 'engine audible before entering the car ' + E.before.rms);
  ok(E.idle.rms > 0.01, 'idle engine too quiet ' + E.idle.rms);
  ok(E.full.rms > E.idle.rms * 1.5, 'full throttle not louder than idle');
  ok(E.fullHz > E.idleHz * 1.8, 'engine pitch does not rise with speed: ' + E.idleHz + ' -> ' + E.fullHz + ' Hz');
  ok(E.set.length === 2 && E.set[1][1] > E.set[0][1] * 2, 'engine set frequency does not rise');
  ok(E.enter.jump <= E.running.jump * 1.05 + 0.002, 'click on entering: jump ' + E.enter.jump + ' vs running ' + E.running.jump);
  ok(E.exitWin.jump <= E.running.jump * 1.05 + 0.002, 'click on exit: jump ' + E.exitWin.jump + ' vs running ' + E.running.jump);
  ok(E.enter.jump < 0.02 && E.exitWin.jump < 0.05, 'engine start/stop sample jump too big');
  ok(E.after.rms < 1e-3, 'engine still sounding after exit ' + E.after.rms);
  ok(R.types.van.f < R.types.hatch.f && R.types.hatch.f < R.types.coupe.f, 'van not lower than hatch than coupe');
  ok(R.skid.sliding.rms > R.skid.straight.rms * 1.15, 'no skid layer when sliding');
  ok(R.siren.mid.rms > 0.02, 'siren pass too quiet ' + R.siren.mid.rms);
  ok(R.siren.mid.rms > R.siren.early.rms && R.siren.mid.rms > R.siren.late.rms, 'siren not loudest when closest');
  ok(R.siren.early.lr > 1.2 && R.siren.late.lr < 0.83, 'siren panning does not follow it across: L/R ' + R.siren.early.lr + ' -> ' + R.siren.late.lr);
  for (const nm in R.oneshots) ok(R.oneshots[nm].rms > (nm === 'step' ? 0.001 : 0.004), 'one-shot ' + nm + ' silent: rms ' + R.oneshots[nm].rms);
  ok(R.variation[0].peak !== R.variation[1].peak, 'two steps rendered identically');
  ok(R.crashRight.lr < 0.8, 'crash on the right not right-heavy: L/R ' + R.crashRight.lr);
  ok(R.crashRight.peak < R.oneshots.crash.peak, 'far crash not quieter');
  ok(R.crashFar.rms < 1e-5, 'crash past maxDist audible');
  for (const d in R.amb) { const a = R.amb[d]; ok(a.heard === d, 'ambience district ' + d + ' read as ' + a.heard); ok(a.rms > 0.001, 'ambience ' + d + ' silent ' + a.rms); ok(a.dbfs < -26, 'ambience ' + d + ' too loud ' + a.dbfs + ' dBFS'); }
  ok(R.xfade.minRms > 0.0007, 'ambience cross-fade drops out ' + R.xfade.minRms);
  ok(R.pause.playing.rms > 0.02 && R.pause.paused.rms < 1e-4, 'not silent in pause: ' + R.pause.paused.rms);
  ok(R.title.rms > 1e-4 && R.title.dbfs < -38, 'title ambience missing or too loud ' + R.title.dbfs);
  ok(R.duck.under < R.duck.before * 0.8, 'engine not ducked under mission-done');
  ok(!live.beforeGesture, 'AudioContext made before any gesture');
  ok(live.afterGesture === 'running', 'context not running after a key press: ' + live.afterGesture);
  ok(live.paused === 'suspended', 'context not suspended in pause: ' + live.paused);
  ok(live.resumed === 'running', 'context not resumed: ' + live.resumed);
  ok(live.errors.length === 0 && errs.filter((e) => !/fonts|ERR_|404|favicon/.test(e)).length === 0, 'errors: ' + JSON.stringify(live.errors.concat(errs)));

  console.log(JSON.stringify({ engine: E, types: R.types, skid: R.skid, siren: R.siren, oneshots: R.oneshots, crashRight: R.crashRight, amb: R.amb, xfade: R.xfade, pause: R.pause, title: R.title, stress: R.stress, duck: R.duck, live: live }, null, 1));
  if (fails.length) { console.log('FAIL\n- ' + fails.join('\n- ')); process.exit(1); }
  console.log('PASS audio-check');
})().catch((e) => { console.error(e); process.exit(1); });
