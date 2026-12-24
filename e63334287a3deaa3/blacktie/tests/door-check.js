/*
 * Agent 00X, mission 5, The Blue Door (js/door.js): `node e63334287a3deaa3/blacktie/tests/door-check.js [part]`.
 *   high, harbour  somebody at the controls (door-bot.js) plays it by each way, from the last checkpoint after a fall. TRIES=5 for more, FPS=30, SKILL=clumsy, BOOK=1.
 *                  In every tick of it: Nora takes no step into anybody's view, never appears or vanishes on screen, and never stands about when she should come
 *   idle           standing still, at the start and at each step of either way: the mission is lost, with a reason
 *   follow         she keeps up with a walk and a run, at 60, 30 and 15 frames a second; what she does against the clock comes to the same numbers
 *   room           waiting or coming, she is never in your way: stairs, an arch, a lane
 *   press          one press of Use: keyboard, gamepad and finger, and she says which she heard
 *   caught         seen coming, a clock of 30 s or more, freed by a blow; out of time once, and twice; nothing hurts her
 *   lamp           the man with the lamp in the last stand: stopped, nobody comes; let him finish, and one comes for you, one for her, with less time to
 *                  free her, but the mission is not over. Who has given up on her does not call her out again at once, nor over and over in a gunfight
 *   keep           what a checkpoint, a retry and a reload remember; damaged ones; and the mission can be finished from every one
 *   end            the same last scene for both ways; nothing of the mission is left in the next
 *   wreck          the launch she is already in, wrecked with you still ashore: lost at once, not minutes later
 *   quiet          subtitles off: what it can't be played without is still written
 *   lines, fit     Spanish for every line; four screens, two languages, nothing on top of anything
 * SHOTS=<folder> keeps pictures; ONLY=<width> tries one screen.
 */
const { ok, page, run } = require('./lib'), fs = require('fs'), path = require('path');
const BOT = fs.readFileSync(path.join(__dirname, 'door-bot.js'), 'utf8'), SRC = fs.readFileSync(path.join(__dirname, '../js/door.js'), 'utf8');
const TRIES = +process.env.TRIES || 1, FPS = +process.env.FPS || 60, SKILL = process.env.SKILL || 'good', SHOTS = process.env.SHOTS;
const fresh = `window.fresh = (step, own) => { RP.Run.cp = 0; RP.Run.cpPos = null; RP.Run.cpS = own ? { time: 0, takedowns: 0, kills: 0, shots: 0, hits: 0, own } : null; ['sprint', 'interact', 'fire', 'aim', 'stealth'].forEach(a => __RP__.press(a, false)); __RP__.move(0, 0); __RP__.start('door', step); return RP.G.mission; };
  window.put = (e, x, z, y) => { e.pos.set(x, RP.W.ground(x, z, y).y, z); e.fallStart = e.pos.y; e.path = null; };
  window.alone = () => { RP.G.guards.forEach(g => { g.alive = false; }); RP.G.guards.length = 0; };`;
const open = async (b, o) => { const p = await page(b, o); await p.evaluate(BOT + ';' + fresh); await p.evaluate(() => { RP._noDraw = true; BOT.tune(); }); return p; };
const OWN = (way, o) => Object.assign({ way, caught: 0, lost: 0, book: false, down: [] }, o);
const way = w => async b => {
  const p = await open(b); let won = 0;
  for (let n = 0; n < TRIES; n++) {
    const r = await p.evaluate(o => { fresh(); const r = BOT.series(o); delete r.last; return r; }, { way: w, fps: FPS, skill: SKILL, book: !!process.env.BOOK });
    console.log('RUN', w, SKILL, FPS, n + 1, JSON.stringify(r)); if (r.won) won++;
    ok(r.won && (r.way === w || process.env.BOOK), w + ': won, with a checkpoint or two', r); ok(!r.into.length, w + ': no step of hers into anybody’s view', r.into); ok(!r.pops.length, w + ': she never appears or vanishes on screen', r.pops); ok(r.stall < 3, w + ': she never stands about', [r.stall, r.stallAt]); if (process.env.BOOK) ok(r.book, w + ': with the book', r.book);
  }
  ok(won === TRIES, w + ': won every time', [won, TRIES]);
};
// every hint door.js gives besides those of its steps
const HINTS = [...fs.readFileSync(path.join(__dirname, '../js/door.js'), 'utf8').matchAll(/(?:aim\(m, |HUD\.objective\()'(?:[^'\\]|\\.)*', '((?:[^'\\]|\\.)*)'/g)].map(q => q[1].replace(/\\'/g, "'")).filter(Boolean);
run({
  high: way('high'), harbour: way('harbour'),
  async idle(b) {
    const p = await open(b);
    for (const [name, step, own] of [['at the start', 0], ['on the front', 1], ['at the choice', 2], ['on the terrace', 3, 'high'], ['on the back stairs', 4, 'high'], ['at the beach', 5, 'high'], ['by the arch', 3, 'harbour'], ['on the quay', 4, 'harbour'], ['on the mole', 5, 'harbour'], ['at the helm', 6, 'high']]) {
      const r = await p.evaluate(([step, own]) => { fresh(step, own); const t = __RP__, G = RP.G; let i = 0; for (; !G.over && i < 900 * 30; i++) t.step(1, 1 / 30); t.step(100); return { s: Math.round(i / 30), over: G.over, title: document.getElementById('resTitle').textContent, rows: document.getElementById('results').innerText.replace(/\n+/g, ' | ').slice(0, 170), own: G.mission.own }; }, [step, own ? OWN(own) : null]);
      console.log('idle', name, r.s + ' s', r.title, '|', JSON.stringify(r.own)); ok(r.over && !/complete/i.test(r.title) && r.s < 600, 'doing nothing ' + name + ' loses', r);
    }
  },
  async follow(b) {
    const p = await open(b), out = {};
    for (const fps of [60, 30, 15]) out[fps] = await p.evaluate(fps => {
      const t = __RP__, G = RP.G, dt = 1 / fps, o = {}, nav = {};
      const goes = (key, step, own, pts, sprint) => {
        const m = fresh(step, own), P = G.player, c = m.tl.nora; m.def.reinforce = m.reinforce = []; alone(); P.pos.set(pts[0][0], RP.W.ground(pts[0][0], pts[0][1], pts[0][2]).y, pts[0][1]); P.fallStart = P.pos.y; put(c, pts[0][0] - 1, pts[0][1], pts[0][2]); c.mode = 'come'; m.tl.trail.length = 0; const T = G.time; let i = 1, far = 0, sum = 0, n = 0;
        for (let k = 0; k < 240 * fps && i < pts.length; k++) { alone(); m.tl.slack = m.tl.idle = 0; const q = pts[i]; nav.pos = P.pos; const mv = RP.AI.goTo(nav, q[0], q[1], dt), a = Math.atan2(mv.dx, mv.dz); t.look(-RP.M.clamp(RP.M.wrap(a - RP.Cam.yaw), -4 * dt, 4 * dt) / BOT.k, 0); const e = RP.M.wrap(a - RP.Cam.yaw); t.press('sprint', !!sprint); t.move(-Math.sin(e), Math.cos(e)); t.step(1, dt); if (Math.hypot(P.pos.x - q[0], P.pos.z - q[1]) < 1.6) { i++; nav.path = null; } const d = c.pos.distanceTo(P.pos); far = Math.max(far, d); sum += d; n++; }
        t.move(0, 0); t.press('sprint', false); const s = G.time - T; t.step(5 * fps, dt); o[key] = { there: i === pts.length, s: +s.toFixed(1), far: +far.toFixed(1), mean: +(sum / n).toFixed(1), jumps: m.tl.jumps, end: +c.pos.distanceTo(P.pos).toFixed(1) };
      };
      const H = { way: 'high', caught: 0, lost: 0, book: true, down: [] }, up = [[24, -4.4, 5], [33, -3, 8], [46, -3, 11], [50, -43, 13]], dn = [[33, -46, 13], [18, -54, 9], [-4, -57.5, 7], [-16.5, -28.5, 5], [-31, -20, 4], [-32, 7, 3], [-14.5, 24, 2]], sea = [[0.5, -4, 5], [0.5, 10, 3], [17, 24, 2], [30, 26.5, 2]];
      for (const s of [0, 1]) { goes('up' + (s ? ' run' : ''), 3, H, up, s); goes('down' + (s ? ' run' : ''), 4, H, dn, s); goes('quay' + (s ? ' run' : ''), 3, Object.assign({}, H, { way: 'harbour' }), sea, s); }
      // against the clock: being seen, calling out, walking off with her, the lock
      const held = (sec, f, set) => { const m = fresh(3, H), tl = m.tl, c = tl.nora, P = G.player; alone(); m.reinforce = []; Math.random = RP.M.rng(5); P.godT = 1e9; tl.safe = 0; put(P, 46, -3, 11); put(c, 48, -3, 11); set(m, tl, c, P); t.step(Math.round(sec * fps), dt); return +(f(m, tl, c) || 0).toFixed(3); };
      const guard = (x, z, y, yaw) => { const g = RP.AI.spawnGuard('sentry', { x, z, y, yaw }, { weapon: 'corsa' }); g.no = null; return g; };
      const watcher = (tl, c) => { put(c, 50, -43, 13); const g = guard(38, -43.6, 13, Math.PI / 2); g.brain = () => { g.state = 'idle'; g.yaw = Math.PI / 2; }; return g; };
      o.clock = { meter: held(1, (m, tl) => tl.meter, (m, tl, c) => { c.mode = 'wait'; c.brain = () => {}; watcher(tl, c); }), fades: held(3, (m, tl) => tl.meter, (m, tl) => { tl.meter = 0.8; }),
        runs: held(6, (m, tl) => tl.clock, (m, tl, c) => { RP.Door.grab(m, guard(50, -3, c.pos.y, 0)); }), led: held(6, (m, tl) => Math.hypot(tl.nora.pos.x - 50, tl.nora.pos.z + 3), (m, tl, c) => { RP.Door.grab(m, guard(50, -3, c.pos.y, 0)); }),
        lock: held(7, (m, tl) => tl.lock, (m, tl, c, P) => { tl.sent = 9; c.mode = 'lock'; tl.berth = { pos: { x: 50, y: c.pos.y, z: -3 }, yaw: 0 }; RP.G.mission.def.steps[3].check = tl._c = RP.G.mission.def.steps[3].check; }) };
      return o;
    }, fps);
    for (const f of [60, 30, 15]) { console.log(f, JSON.stringify(out[f])); for (const k in out[f]) { if (k === 'clock') continue; const r = out[f][k]; ok(r.there, k + ' at ' + f + ': the way can be walked', r); ok(r.far < 14 && r.end < 4.5, k + ' at ' + f + ': she keeps up', r); } }
    ok(out[60].clock.meter > 0.1 && out[60].clock.meter < 0.95 && out[60].clock.fades < 0.8 && out[60].clock.led > 3, 'being seen, let be, led away: each takes its time', out[60].clock);
    for (const k in out[60].clock) for (const f of [30, 15]) ok(Math.abs(out[f].clock[k] - out[60].clock[k]) <= Math.max(0.04, Math.abs(out[60].clock[k]) * 0.05), k + ' at ' + f + ' as at 60', [out[60].clock[k], out[f].clock[k]]);
  },
  async room(b) {
    const p = await open(b), r = await p.evaluate(() => {
      const t = __RP__, G = RP.G, o = {}, nav = {};
      // from a to b with her standing exactly in the way, and without her
      const walk = (a, z, mode) => { const m = fresh(3, { way: 'high', caught: 0, lost: 0, book: true, down: [] }), P = G.player, c = m.tl.nora; m.reinforce = []; alone(); put(P, a[0], a[1], a[2]); const mid = RP.W.path(a[0], a[1], z[0], z[1], 4000, P.pos.y) || [], q = mid[Math.floor(mid.length / 2)] || { x: (a[0] + z[0]) / 2, z: (a[1] + z[1]) / 2 }; if (mode) { put(c, q.x, q.z, a[2]); c.mode = mode; c.spot = null; } else { c.brain = () => {}; put(c, 200, -200, 40); c.ko = true; }
        nav.path = null; let i = 0; for (; i < 20 * 60; i++) { alone(); nav.pos = P.pos; const mv = RP.AI.goTo(nav, z[0], z[1], 1 / 60), an = Math.atan2(mv.dx, mv.dz); RP.Cam.yaw = an; t.move(0, 1); t.step(1); if (Math.hypot(P.pos.x - z[0], P.pos.z - z[1]) < 1) break; } t.move(0, 0); return +(i / 60).toFixed(1); };
      for (const [k, a, z] of [['steps', [27.5, 6, 3.4], [25, -2, 5]], ['arch', [0.5, -5, 5], [0.5, 9, 3]], ['back stairs', [27, -3, 6], [38, -3, 9]], ['lane', [18, -54, 9], [4, -57.5, 7]]]) o[k] = { free: walk(a, z, ''), wait: walk(a, z, 'wait'), come: walk(a, z, 'come'), held: walk(a, z, 'fetch') };
      // told to wait in the middle of a narrow place, she goes to where there is room
      const m = fresh(3, { way: 'high', caught: 0, lost: 0, book: true, down: [] }), c = m.tl.nora; m.reinforce = []; alone(); o.moved = [[0.5, -1, 4], [32, -3, 8]].map(q => { c.mode = 'come'; put(c, q[0], q[1], q[2]); put(G.player, q[0], q[1] + 1.5, q[2]); m.tl.trail.length = 0; t.step(2); const n0 = RP.Door.room(c.pos.x, c.pos.z, c.pos.y); t.press('interact', true); t.step(2); t.press('interact', false); t.step(240); return [c.mode, n0, RP.Door.room(c.pos.x, c.pos.z, c.pos.y)]; });
      // a parked car on the front between her and a man after her, and between her and you: they come round it
      o.car = [60, 15].map(fps => { const m = fresh(4, { way: 'high', caught: 0, lost: 0, book: true, down: ['passage', 'porch', 'bend', 'street', 'arcade', 'foot'] }), c = m.tl.nora, P = G.player, q = []; alone(); m.reinforce = []; RP.Vehicles.list.filter(v => !v.ty.water && Math.hypot(v.pos.x + 24, v.pos.z - 14) < 14).forEach(v => { v.pos.set(200, 50, -200); }); const V = RP.Vehicles.spawn(Object.keys(RP.Vehicles.TYPES).find(k => !RP.Vehicles.TYPES[k].water && RP.Vehicles.TYPES[k].len < 5), -24, 14, Math.PI / 2);
        for (const mode of ['chase', 'come']) { alone(); put(P, -24, 17.4, 3); put(c, -24, mode === 'chase' ? 16.6 : 11.4, 3); m.tl.trail.length = 0; c.mode = mode === 'chase' ? 'wait' : 'come'; let g = null; if (mode === 'chase') { g = RP.AI.spawnGuard('sentry', { x: -24, z: 11.4, y: 2.6, yaw: 0 }, { weapon: 'corsa' }); g.no = null; m.tl.safe = 0; RP.Door.spotted(m, g); } let i = 0; for (; i < 20 * fps; i++) { P.godT = 1e9; t.step(1, 1 / fps); if (mode === 'chase' ? c.mode === 'held' : Math.hypot(c.pos.x - P.pos.x, c.pos.z - P.pos.z) < 3.2 && c.pos.z > 15) break; } q.push(+(i / fps).toFixed(1)); if (!V || !(Math.hypot(V.pos.x + 24, V.pos.z - 14) < 1)) q.push(99); if (g) { g.alive = false; m.tl.captor = m.tl.after = null; c.mode = 'come'; } } return q; });
      // sat down in the launch on its chain, or while she is held: ashore again, at the mole as at the beach
      o.boat = ['harbour', 'high'].map(w => ['lock', 'held'].map(k => { const m = fresh(5, { way: w, caught: 0, lost: 0, book: true, down: ['h1', 'h2', 'h4', 'h5', 'passage', 'porch', 'bend', 'street', 'arcade', 'foot'] }), P = G.player, c = m.tl.nora; m.reinforce = []; t.step(90); alone(); const v = RP.Vehicles.list.filter(v => v.ty.water && !v.dead).sort((a, b) => a.pos.distanceTo(P.pos) - b.pos.distanceTo(P.pos))[0]; if (k === 'held') { m.tl.open = true; const g = RP.AI.spawnGuard('sentry', { x: c.pos.x + 1, z: c.pos.z, y: c.pos.y, yaw: 0 }, { weapon: 'corsa' }); g.no = null; RP.Door.grab(m, g); } P.st = 1; const on = RP.Vehicles.enter(P, v); let i = 0; for (; i < 300 && (P.vehicle || P.state !== 'move' || !P.onGround || P.pos.y < 0.9); i++) t.step(1); t.step(20); return [on, !P.vehicle, P.state, P.pos.y > 0.9, +(i / 60).toFixed(1)]; }));
      // down in the gully between the square and the houses: she climbs out, and so does a man after her
      o.gully = [60, 15].map(fps => ['come', 'chase'].map(k => { const m = fresh(3, { way: 'high', caught: 0, lost: 0, book: true, down: [] }), c = m.tl.nora, P = G.player; m.reinforce = []; alone(); m.tl.safe = 0; put(P, 6, -9.5, 5); P.yaw = RP.Cam.yaw = Math.PI; put(c, k === 'come' ? 6.6 : 6, k === 'come' ? -1.7 : -6.5, 4.6); m.tl.trail.length = 0; c.mode = k === 'come' ? 'come' : 'wait'; if (k === 'chase') { const g = RP.AI.spawnGuard('sentry', { x: 6.6, z: -1.7, y: 4.3, yaw: Math.PI }, { weapon: 'corsa' }); g.no = null; RP.Door.spotted(m, g); } let i = 0; const y0 = (k === 'come' ? c : G.guards[0]).pos.y; for (; i < 20 * fps; i++) { P.godT = 1e9; RP.Cam.yaw = 0; t.step(1, 1 / fps); if (k === 'come' ? c.pos.distanceTo(P.pos) < 3.2 : c.mode === 'held') break; } return [+(i / fps).toFixed(1), +y0.toFixed(1), m.tl.jumps]; }));
      // she backs out of a man's view behind a corner while you go on: she stays there until the way round it is clear, and does not run out into his view again
      o.corner = [[-7.6, -53.6, -13, -31], [-7.6, -53.6, -6, -47], [-5, -53.6, -6, -47], [-8, -56, -6, -47]].map(([x, z, ex, ez]) => { const m = fresh(4, { way: 'high', caught: 0, lost: 0, book: false, down: ['passage', 'porch'] }), c = m.tl.nora, P = G.player, h = RP.W.nav.h[RP.W.navCell(x, z)], nav = { pos: P.pos }; m.reinforce = []; put(P, x + 0.4, z, h); put(c, x, z, h); m.tl.trail.length = 0; let n = 0; for (let i = 0; i < 270; i++) { const a = c.pos.clone(); P.godT = 1e9; const mv = RP.AI.goTo(nav, ex, ez, 1 / 30); RP.Cam.yaw = Math.atan2(mv.dx, mv.dz); t.move(0, mv.d > 1 ? 1 : 0); t.press('sprint', true); t.step(1, 1 / 30); if (!m.tl.after && c.pos.distanceTo(a) < 1 && RP.Door.eyed(c.pos.x, c.pos.y, c.pos.z) && !RP.Door.eyed(a.x, a.y, a.z)) n++; }   /* her own step did it: where she stood before it is out of his view */ t.move(0, 0); t.press('sprint', false); return n; });
      // townspeople who ran from a fight and stopped in the mouth of the lane down to the front: they let you by, and go home
      o.folk = ['idle', 'cower'].map(st => { fresh(4, { way: 'high', caught: 0, lost: 0, book: true, down: ['passage', 'porch', 'bend', 'street', 'arcade', 'foot'] }); alone(); G.mission.reinforce = []; const P = G.player, f = G.civilians.filter(e => !e.brain).slice(0, 3); put(P, -30.4, -22, 5); [[-31, -17.9], [-30.4, -18.1], [-29.7, -18]].forEach((q, i) => { put(f[i], q[0], q[1], 5); f[i].talk = false; f[i].state = st; f[i].cowerT = 60; f[i].fear = 3; });
        let i = 0; for (; i < 20 * 60; i++) { alone(); RP.Cam.yaw = 0; t.move(0, 1); t.step(1); if (P.pos.z > -15) break; } t.move(0, 0); put(P, 46, -4, 11); for (let k = 0; k < 150 * 60; k += 60) { alone(); t.step(60); } return [+(i / 60).toFixed(1), Math.max(...f.map(e => Math.hypot(e.pos.x - e.home.x, e.pos.z - e.home.z)))]; }); return o;
    });
    console.log('room', JSON.stringify(r)); for (const k of ['steps', 'arch', 'back stairs', 'lane']) ok(r[k].free < 19 && r[k].wait < r[k].free + 0.8 && r[k].come < r[k].free + 0.8 && r[k].held < r[k].free + 0.8, k + ': she is never in the way', r[k]);
    ok(r.car.every(q => q.length === 2 && q[0] < 9 && q[1] < 9), 'a parked car in between: a man after her and she herself come round it', r.car);
    ok(r.boat.flat().every(q => q[0] && q[1] && q[2] === 'move' && q[3]), 'nobody is left sitting in the launch without her', r.boat);
    ok(r.corner.every(n => n === 0), 'out of his view behind a corner she does not run back into it', r.corner);
    ok(r.gully.flat().every(q => q[0] < 12 && q[1] < 4.6 && !q[2]), 'she climbs out of a gully, and so does a man after her', r.gully);
    ok(r.folk.every(q => q[0] < 8 && q[1] < 4), 'three townspeople filling a lane let you by, and go home', r.folk);
    ok(r.moved.every(q => q[0] === 'wait' && q[2] >= q[1]), 'told to wait, she goes where there is room', r.moved);
  },
  async press(b) {
    for (const [name, o] of [['keyboard', {}], ['gamepad', {}], ['touch', { touch: true, w: 844, h: 390 }]]) {
      const p = await open(b, o), out = [];
      await p.evaluate(name => { RP._fake = null; RP._fakeMove = null; const m = fresh(1); alone(); RP.HUD.subs = []; if (name === 'gamepad') { window.gp = { connected: true, id: 'pad', index: 0, mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) }; navigator.getGamepads = () => [gp]; } __RP__.step(3); }, name);
      for (let i = 0; i < 4; i++) {
        const press = on => p.evaluate(([name, on]) => { if (name === 'gamepad') gp.buttons[3] = { pressed: on, value: on ? 1 : 0 }; else if (name === 'keyboard') window.dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { code: 'KeyE', bubbles: true, cancelable: true })); else { const el = document.getElementById('tUse'), q = el.getBoundingClientRect(), T = new Touch({ identifier: 7, target: el, clientX: q.x + q.width / 2, clientY: q.y + q.height / 2 }); if (document.elementFromPoint(q.x + q.width / 2, q.y + q.height / 2) !== el && !el.contains(document.elementFromPoint(q.x + q.width / 2, q.y + q.height / 2))) window.covered = true; el.dispatchEvent(new TouchEvent(on ? 'touchstart' : 'touchend', { bubbles: true, cancelable: true, touches: on ? [T] : [], targetTouches: on ? [T] : [], changedTouches: [T] })); } }, [name, on]);
        if (i === 2) await p.evaluate(() => { const P = RP.G.player; RP.Vehicles.spawn('spider', P.pos.x + 1.9, P.pos.z, 0, '#8f1d22', P.pos.y); });   // (and with a car to get into right beside you)
        const was = await p.evaluate(() => { __RP__.step(2, 1 / 30); return [RP.G.mission.tl.nora.mode, RP.HUD.interact]; }); await press(true); await p.evaluate(() => __RP__.step(4, 1 / 30)); await press(false);
        out.push(was.concat(await p.evaluate(() => { __RP__.step(6, 1 / 30); const s = RP.HUD.subs.map(s => s.text).filter(s => /^Nora/.test(s)).pop() || ''; const e = document.getElementById('tUse'); return [RP.G.mission.tl.nora.mode, s, !window.covered, document.getElementById('dtag-nora') ? document.getElementById('dtag-nora').textContent : '']; })));
      }
      console.log('press', name, JSON.stringify(out)); ok(out.every((q, i) => q[0] === (i % 2 ? 'wait' : 'come') && q[2] === (i % 2 ? 'come' : 'wait') && /^Nora, /.test(q[1])), name + ': one press, wait; another, come', out); ok(out.every(q => q[2] === 'wait' ? /wait/i.test(q[3]) : /coming|way/i.test(q[3])), name + ': she says which', out.map(q => q[3])); ok(out.every(q => q[4]), name + ': nothing lies over the button'); ok(await p.evaluate(() => !!RP.Vehicles.near(RP.G.player) && !RP.G.player.vehicle), name + ': the press is hers, not the car\'s'); await p.context().close();
    }
  },
  async caught(b) {
    const p = await open(b), r = await p.evaluate(() => {
      const t = __RP__, G = RP.G, o = {}, V3 = THREE.Vector3, H = { way: 'high', caught: 0, lost: 0, book: true, down: [] }; let said = [], calls = []; RP.on('sub', s => said.push(s)); RP.on('callout', s => calls.push(s));
      const begin = () => { const m = fresh(3, H), c = m.tl.nora; m.reinforce = []; alone(); m.tl.safe = 0; put(G.player, 57, -43, 13); G.player.godT = 1e9; put(c, 50, -43, 13); c.brain0 = c.brain; m.tl.trail.length = 0; const g = RP.AI.spawnGuard('sentry', { x: 36, z: -44, y: 13, yaw: 1.6 }, { weapon: 'corsa' }); g.no = null; said = []; calls = []; return { m, c, g, tl: m.tl }; };
      const till = (f, max) => { let i = 0; for (; i < max * 60 && !f(); i++) t.step(1); return +(i / 60).toFixed(2); };
      // how it comes: a call, a mark over his head, a run; not before
      let q = begin(); q.c.mode = 'wait'; RP.Door.spotted(q.m, q.g); t.step(6); o.call = { said: said.slice(), calls: calls.slice(), mark: q.g.callT > 0, line: q.tl.line, tag: document.getElementById('dtag-nora').textContent };
      o.warned = till(() => q.c.mode === 'held', 30); o.clock = q.tl.clock; o.count = q.m.own.caught; o.heldLine = q.tl.line; o.heldSay = said.slice(-3); t.step(30); o.heldTag = document.getElementById('dtag-nora').textContent;
      RP.settings.difficulty = 'hard'; const q1 = begin(); RP.Door.grab(q1.m, q1.g); o.hard = q1.tl.clock; RP.settings.difficulty = 'normal';
      // freed by a blow, by a shot that passes where she stands, and by a takedown
      const how = f => { const q = begin(); RP.Door.grab(q.m, q.g); t.step(60); f(q); t.step(5); return [q.c.mode, q.tl.captor == null, q.c.alive]; }, hit = (q, i) => q.g.takeDamage(i.d || 12, Object.assign({ from: G.player, dir: new V3(0, 0, 1), point: q.g.pos.clone().setY(q.g.pos.y + 1.2) }, i));
      o.blow = how(q => hit(q, { melee: true })); o.shot = how(q => hit(q, { d: 40 })); o.takedown = how(q => { q.g.takeDamage(9999, { from: G.player, takedown: true, melee: true, dir: new V3(0, 0, 1), point: q.g.pos.clone() }); });
      // the player presses the button for it
      q = begin(); RP.Door.grab(q.m, q.g); t.step(30); put(G.player, q.g.pos.x - Math.sin(q.g.yaw), q.g.pos.z - Math.cos(q.g.yaw), q.g.pos.y); G.player.yaw = RP.Cam.yaw = q.g.yaw; t.press('fire', true); t.step(3); t.press('fire', false); t.step(120); o.fists = q.c.mode;
      // one who had given her up for a fight, calm again, sees her: he comes for her as well, and it ends
      q = begin(); q.c.mode = 'wait'; q.g.seeks = true; q.g.brain = null; q.g.mode = 'post'; RP.Door.spotted(q.m, q.g); o.again = [!!q.g.brain, till(() => q.c.mode === 'held', 30)];
      // out of time: once she gets away and hides, the second time it is over
      q = begin(); RP.Door.grab(q.m, q.g); o.first = till(() => q.c.mode === 'hide', 70); o.hides = [q.m.own.lost, G.over, G.objPos && q.c.hide && Math.hypot(q.c.hide.x - q.g.pos.x, q.c.hide.z - q.g.pos.z) > 3]; t.step(600); put(G.player, q.c.pos.x + 1.5, q.c.pos.z, q.c.pos.y); t.step(20); o.found = q.c.mode; RP.Door.grab(q.m, q.g.alive ? q.g : RP.AI.spawnGuard('sentry', q.c.pos, {})); o.second = till(() => G.over, 70); o.over = document.getElementById('results').innerText.replace(/\n+/g, ' | ').slice(0, 200);
      // nothing hurts her
      q = begin(); q.g.alive = false; const at = q.c.pos.clone(); q.c.takeDamage(999, { from: G.player, point: q.c.pos.clone(), dir: new V3(1, 0, 0) }); if (RP.Combat.explode) RP.Combat.explode(q.c.pos.clone(), { from: G.player }); t.step(30); o.blast = [q.c.alive, q.c.mode, !q.c.actor.rag]; q.c.pos.y += 9; t.step(240); o.fall = [q.c.alive, q.c.mode, +(q.c.pos.y - at.y).toFixed(1)];
      const v = RP.Vehicles.spawn('sedan', q.c.pos.x, q.c.pos.z - 6, 0) || null; if (v) { v.v = 14; t.step(90); } o.car = [!!v, q.c.alive, q.c.mode, !q.c.actor.rag]; return o;
    });
    console.log('caught', JSON.stringify(r)); ok(/That is her/.test(r.call.said.join()) && r.call.calls.length && r.call.mark && /after Nora/.test(r.call.line) && /Seen/.test(r.call.tag), 'she is seen: a line, a callout, a mark over him, and her tag', r.call); ok(r.warned > 2, 'and it takes him a while to reach her', r.warned);
    ok(r.clock >= 30 && r.hard >= 30 && r.count === 1 && /\d+ s/.test(r.heldLine) && /\d+ s/.test(r.heldTag), '30 seconds or more to free her, and they are shown', [r.clock, r.hard, r.heldLine, r.heldTag]); for (const k of ['blow', 'shot', 'takedown']) ok(r[k][0] === 'come' && r[k][1] && r[k][2], k + ' frees her', r[k]); ok(r.fists === 'come', 'and so does the player’s own fist', r.fists);
    ok(r.again[0] && r.again[1] > 2 && r.again[1] < 25, 'one who had lost her can see her again, and comes', r.again);
    ok(r.first >= 30 && r.hides[0] === 1 && !r.hides[1] && r.hides[2], 'out of time once: she gets away and hides', [r.first, r.hides]); ok(r.found === 'come', 'found again, she comes', r.found); ok(/taken Nora/i.test(r.over), 'the second time it is over', [r.second, r.over]);
    ok(r.blast[0] && r.blast[1] === 'come' && r.blast[2] && r.fall[0] && Math.abs(r.fall[2]) < 1.5 && r.car[1] && r.car[3], 'no shot, blast, fall or car does anything to her', [r.blast, r.fall, r.car]);
  },
  async lamp(b) {
    const p = await open(b), r = await p.evaluate(() => {
      const t = __RP__, G = RP.G, o = {}, V3 = THREE.Vector3; let calls = []; RP.on('callout', s => calls.push(s)); const n = s => calls.filter(c => c.includes(s)).length, till = (f, max) => { let i = 0; for (; i < max * 60 && !f(); i++) t.step(1); return i / 60; };
      // Nora at the lock, everybody else sent off, and the lamp due
      const stand = diff => { RP.settings.difficulty = diff || 'normal'; const m = fresh(5, { way: 'high', caught: 0, lost: 0, book: true, down: [] }), c = m.tl.nora; m.reinforce = []; alone(); G.player.godT = 1e9; m.tl.safe = 1e9; put(G.player, -14.5, 33, 0.4); put(c, -14.5, 31.5, 0.6); m.tl.trail.length = 0; calls = []; o.at = (o.at || []).concat(till(() => c.mode === 'lock', 20)); m.tl.sent = 99; return m; };
      const lit = m => { m.tl.lock = 31; till(() => m.tl.lampMan && m.tl.lampMan.lit, 40); return m.tl.lampMan; };
      let m = stand(), g = lit(m); o.lit = [!!g, n('signalling')]; g.takeDamage(12, { from: G.player, melee: true, dir: new V3(0, 0, 1), point: g.pos.clone().setY(g.pos.y + 1.2) }); m.tl.lamps = 9; t.step(60 * 14); o.stopped = [n('No signal'), n('He has signalled'), G.guards.filter(e => e.alive).length, !!m.tl.called, G.over];
      o.left = {}; for (const d of ['easy', 'normal', 'hard']) { m = stand(d); g = lit(m); m.tl.lamps = 9; const took = till(() => !m.tl.lampMan, 30); const you = [], her = []; till(() => { G.guards.forEach(e => { if (e === g || !e.alive) return; if (!e.seeks && e.state === 'combat' && you.indexOf(e) < 0) you.push(e); if (e.seeks && her.indexOf(e) < 0) her.push(e); }); return her.length && you.length > (d === 'easy' ? 0 : 1); }, 14); const over = G.over || !!m.losing; if (!m.tl.captor) { if (m.tl.after) m.tl.after = null; RP.Door.grab(m, her[0] || g); } o.left[d] = [Math.round(took), you.length, her.length, n('He has signalled'), over, m.tl.total]; }
      m = stand('easy'); lit(m); till(() => m.tl.called, 30); G.player.godT = 0; G.player.hp = 1; RP.Run.lose(); t.step(200); o.tip = document.getElementById('resRows').textContent;
      m = stand(); RP.Door.grab(m, lit(m)); o.clock = m.tl.total; RP.settings.difficulty = 'normal';
      // somebody who lost her: quiet for a while, then as sharp as before
      const see = () => { const m = fresh(3, { way: 'high', caught: 0, lost: 0, book: true, down: [] }), c = m.tl.nora; m.reinforce = []; alone(); m.tl.safe = 0; put(G.player, 57, -43, 13); G.player.godT = 1e9; put(c, 50, -43, 13); m.tl.trail.length = 0; c.mode = 'wait'; const g = RP.AI.spawnGuard('sentry', { x: 40, z: -44, y: 13, yaw: 1.6 }, { weapon: 'corsa' }); g.no = null; calls = []; return { m, c, g }; };
      let q = see(); RP.Door.spotted(q.m, q.g); till(() => q.g.mode === 'chase', 5); q.c.mode = 'hide'; q.c.hide = q.c.pos.clone(); t.step(2); q.c.mode = 'come'; q.c.spot = null; o.gave = q.m.tl.after === null; put(q.g, 40, -44, 13); q.g.home = q.g.pos.clone(); q.g.looks = [1.6]; calls = []; G.player.graceT = 1e9; t.step(60 * 14); o.quiet = n('He has seen Nora'); o.again = till(() => n('He has seen Nora') > 0, 25);
      // shots all the time beside him: he has those to think about
      q = see(); q.g.looks = [1.6]; for (let i = 0; i < 60 * 15; i++) { if (i % 12 === 0) RP.Combat.noise(q.g.pos, 40, 'shot', G.player); t.step(1); } o.loud = n('He has seen Nora'); return o; });
    console.log('lamp', JSON.stringify(r)); ok(r.lit[0] && r.lit[1] === 1, 'he comes, and you are told when he lights it', r.lit); ok(r.stopped[0] === 1 && !r.stopped[1] && !r.stopped[2] && !r.stopped[3] && !r.stopped[4], 'stopped: nobody comes for it', r.stopped);
    for (const [d, s, k, y] of [['easy', 12, 30, 1], ['normal', 8, 18, 2], ['hard', 7, 14, 2]]) { const v = r.left[d]; ok(Math.abs(v[0] - s) <= 1 && v[1] === y && v[2] >= 1 && v[3] === 1 && !v[4] && v[5] === k, d + ': let him finish, and they come for you, and one for her, with ' + k + ' s to free her; nothing is lost yet', v); } ok(/man with the lamp/.test(r.tip), 'and if that was the end of it, the results say so', r.tip); ok(r.clock > 40, 'no signal, no hurry', r.clock);
    ok(r.gave && !r.quiet && r.again < 25, 'who gave up on her does not call her out again at once', [r.gave, r.quiet, r.again]); ok(r.loud <= 1, 'nor over and over in a gunfight', r.loud);
  },
  async keep(b) {
    const p = await open(b); let r = await p.evaluate(() => {
      const t = __RP__, G = RP.G, o = {}, down = g => g.takeDamage(9999, { from: G.player, takedown: true, melee: true, dir: new THREE.Vector3(0, 0, 1), point: g.pos.clone() });
      let m = fresh(2); const P = G.player; P.godT = 1e9; m.own.caught = 1; m.own.lost = 1; m.own.book = true; down(m.tl.men.court); for (const id in m.tl.men) if (id !== 'court') put(m.tl.men[id], 200, -200, 40); put(P, 33, -2.5, 8); put(m.tl.nora, 31, -2.5, 8); t.step(20); o.three = [m.step, RP.Run.cp, RP.Run.cpS.own]; const g = m.tl.men.passage; down(g); m.own.caught = 2;
      t.start('door', RP.Run.cp); m = G.mission; t.step(2); o.again = [m.step, m.own, Object.keys(m.tl.men).sort().join(), m.tl.nora.mode, Math.round(m.tl.nora.pos.distanceTo(G.player.pos)), m.tl.mesh.visible, m.tl.held.visible];
      const keep = RP.Run.cpS; o.bad = [null, 7, [], {}, { way: 'x', caught: 'a', lost: 99, book: 'yes', down: 5 }, { way: 'harbour', caught: NaN, lost: -3, book: 1, down: [1, null, 'h1'] }].map(k => { RP.Run.cpS = Object.assign({}, keep, { own: k }); t.start('door', 3); t.step(20); const q = G.mission.own; return G.mission.step >= 3 && !G.over && /^(high|harbour)$/.test(q.way) && q.lost < 2 && Array.isArray(q.down) && typeof q.book === 'boolean' && isFinite(q.caught); }); RP.Run.cpS = keep; t.start('door', 3); t.step(3); return o; });
    console.log('keep', JSON.stringify(r)); ok(r.three[0] === 3 && r.three[1] === 3 && r.three[2].way === 'high' && r.three[2].caught === 1 && r.three[2].lost === 1 && r.three[2].book && r.three[2].down.join() === 'court', 'the checkpoint has the way, the times caught, the book and who is down', r.three); ok(r.again[0] === 3 && r.again[1].caught === 1 && !/court/.test(r.again[2]) && /passage/.test(r.again[2]) && r.again[3] === 'come' && r.again[4] < 6 && !r.again[5] && r.again[6], 'a retry takes it back', r.again); ok(r.bad.every(Boolean), 'a damaged one still starts', r.bad);
    await p.reload({ timeout: 120000 }); await p.waitForFunction('window.__ready', null, { timeout: 120000 }); let q = await p.evaluate(() => { document.getElementById('btnGoOn').click(); __RP__.step(3); const m = RP.G.mission; return [m.id, m.step, m.own]; }); ok(q[0] === 'door' && q[1] === 3 && q[2].way === 'high' && q[2].lost === 1 && q[2].book, 'and so does a reload', q);
    // the reloaded run, and one from every checkpoint, to the end
    await p.evaluate(BOT + ';' + fresh); q = await p.evaluate(() => { RP._noDraw = true; BOT.k = 0.0022; const r = BOT.series({ way: 'high', fps: 30, cont: true, keepGoing: true }); delete r.last; return r; }); console.log('reloaded', JSON.stringify(q)); ok(q.won, 'the reloaded one is finished', q); await p.evaluate(() => BOT.tune());
    for (const w of ['high', 'harbour']) for (const s of [1, 2, 3, 4, 5]) { q = await p.evaluate(([w, s, own]) => { fresh(s, own); const r = BOT.series({ way: w, fps: 30, from: s }); delete r.last; return r; }, [w, s, s > 2 ? OWN(w, { caught: 1, lost: 1 }) : OWN('')]); console.log('from', w, s, JSON.stringify(q)); ok(q.won && q.way === w, 'from checkpoint ' + s + ', ' + w + ': finished', q); }
  },
  async end(b) {
    const p = await open(b), r = await p.evaluate(() => {
      const t = __RP__, G = RP.G, o = { ends: {} }, tune = JSON.stringify(RP.TUNING), left = () => { let n = 0; RP.R.scene.traverse(x => { if (x.userData && x.userData.is === 'door') n++; }); return n; }; let said = []; RP.on('sub', s => said.push(s));
      for (const w of ['high', 'harbour']) { fresh(6, { way: w, caught: 0, lost: 0, book: true, down: [] }); said = []; const r = BOT.run({ way: w, cont: true, max: 120 }); o.ends[w] = { won: r.won, said: said.filter(s => /^(Nora|Radio)/.test(s)), over: r.result }; }
      o.now = []; o.left = []; const ids = RP.missions.order.slice(); for (const S of [0, 3]) { if (S) { fresh(3, { way: 'high', caught: 0, lost: 0, book: true, down: [] }); t.step(20); } else { fresh(); BOT.run({ slice: 1, max: 60, at: (S, tl) => tl.knock > 1.2 }); } o.now.push([left(), document.querySelectorAll('.dtag').length, S || RP.G.mission.tl.leaf.visible]); t.start('villa'); t.step(5); o.left.push([left(), document.querySelectorAll('.dtag').length, G.civilians.some(c => c.name === 'Nora'), G.guards.some(g => g.brain || g.seeks), RP.Vehicles.list.some(v => v.ty.water && Math.hypot(v.pos.x + 14.5, v.pos.z - 37.3) < 3), document.getElementById('tail').classList.contains('on'), JSON.stringify(RP.TUNING) === tune, RP.Run.interact == null]); } o.ids = ids; return o;
    });
    console.log('end', JSON.stringify(r)); ok(r.ends.high.won && r.ends.harbour.won, 'the last scene ends the mission, either way', r.ends); ok(r.ends.high.said.length >= 9 && r.ends.high.said.join() === r.ends.harbour.said.join(), 'the same words for both', r.ends); ok(r.now[0][0] >= 1 && r.now[0][2] === true && r.now[1][0] >= 2 && r.now[1][1] >= 1 && r.left.every(q => q[0] === 0 && q[1] === 0 && !q.slice(2, 6).some(Boolean) && q[6]), 'nothing of it is left in the next mission, left with her door open or on the way', [r.now, r.left]); ok(r.ids.indexOf('door') === r.ids.indexOf('tail') + 1, 'after the fourth', r.ids);
  },
  async wreck(b) {
    const p = await open(b);
    for (const way of ['high', 'harbour']) for (const mode of ['hop', 'aboard']) {
      const r = await p.evaluate(([mode, own]) => {
        const m = fresh(5, own), t = __RP__, G = RP.G, tl = m.tl, c = tl.nora, P = G.player; alone(); P.godT = 1e9; t.step(30);
        const v = RP.Vehicles.list.filter(q => q.ty.water && !q.dead).sort((a, b) => a.pos.distanceTo(P.pos) - b.pos.distanceTo(P.pos))[0]; tl.boat = v; tl.open = true; c.mode = mode; c.t = 1; if (mode === 'aboard') c.alive = false; t.step(5);
        const before = !!m.losing || !!G.over; v.dead = true; v.hp = 0; let i = 0; for (; !G.over && i < 600; i++) t.step(1); t.step(60); return { before, s: +(i / 60).toFixed(1), over: !!G.over, title: document.getElementById('resTitle').textContent };
      }, [mode, OWN(way)]);
      ok(!r.before && r.over && r.s < 6 && r.title === 'Launch wrecked', way + ', ' + mode + ': her launch wrecked is lost at once', r);
    }
  },
  async quiet(b) {
    const p = await open(b), r = await p.evaluate(() => {
      const t = __RP__, G = RP.G, o = {}; RP.settings.subtitles = false; const on = () => { RP.HUD.update(0.016, G.player); return RP.HUD.subs.map(s => s.text); };
      let m = fresh(1); alone(); let all = []; const go = n => { for (let i = 0; i < n; i++) { t.step(20); on().forEach(s => { if (!all.includes(s)) all.push(s); }); } }; go(30); o.one = all; all = []; m = fresh(2); alone(); go(40); o.two = all; all = []; m = fresh(3, { way: 'high', caught: 0, lost: 0, book: true, down: [] }); alone(); t.step(5); const g = RP.AI.spawnGuard('sentry', { x: m.tl.nora.pos.x, z: m.tl.nora.pos.z, y: m.tl.nora.pos.y }, {}); RP.Door.spotted(m, g); t.step(3); on().forEach(s => all.push(s)); RP.Door.grab(m, g); go(12); o.three = all; RP.settings.subtitles = true; return o; });
    console.log('quiet', JSON.stringify(r)); ok(/The steps, on the left/.test(r.one.join()) && /Tell her to wait/.test(r.one.join()), 'the way and the button', r.one); ok(/Two ways/.test(r.two.join()) && /flower pot/.test(r.two.join()), 'the choice and the book', r.two); ok(/That is her/.test(r.three.join()) && /They have her/.test(r.three.join()), 'seen and caught', r.three);
  },
  async lines(b) {
    const p = await page(b, { init: `localStorage.setItem('lang:v1','es')` }), said = [...SRC.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/'((?:[^'\\\n]|\\.)*)'/g)].map(m => m[1].replace(/\\'/g, "'")).filter(s => /^[A-Z][^;{}=]* [^;=]*$/.test(s)).map(s => s.replace(/^(Radio|Nora|Sentry): /, ''));
    const r = await p.evaluate(l => ({ none: l.filter(s => RP.t(s) === s), subs: RP.missions.list.door.steps.map(s => s.sub).filter(s => typeof s === 'object') }), said); console.log('lines', said.length); ok(said.length > 80 && !r.none.length, 'every line has Spanish', r.none);
    ok(r.subs.length >= 3 && r.subs.every(s => s.keys && s.pad && s.touch && !/\btap\b/i.test(s.keys) && !/press E|\bE\b/i.test(s.pad + s.touch)), 'each hint has the keys, the pad and the touch of it', r.subs.length);
  },
  async fit(b) {
    for (const lang of ['en', 'es']) for (const [w, h, touch] of [[1366, 768, 0], [844, 390, 1], [667, 375, 1], [390, 844, 1]].filter(q => !process.env.ONLY || q[0] === +process.env.ONLY)) {
      const p = await open(b, { w, h, touch, init: `localStorage.setItem('lang:v1','${lang}')` }), at = `${w}x${h} ${lang}: `, shot = async n => { if (!SHOTS) return; await p.evaluate(() => { RP._noDraw = false; if (RP.G.running && !RP.G.paused && !RP.G.over) __RP__.step(1); RP._noDraw = true; }); await p.screenshot({ path: `${SHOTS}/door-${n}-${w}-${lang}.png`, timeout: 120000 }); };
      await p.addStyleTag({ content: '*{transition:none!important}' }); await p.waitForTimeout(1500);
      for (const [n, step, own] of [['knock', 0], ['steps', 1], ['choose', 2], ['terrace', 3, 'high'], ['stairs', 4, 'high'], ['quay', 3, 'harbour'], ['lock', 5, 'high'], ['seen', 3, 'high'], ['held', 3, 'high'], ['behind', 3, 'high'], ['hide', 3, 'high'], ['sea', 6, 'high']]) {
        const r = await p.evaluate(([n, step, own]) => {
          const t = __RP__, G = RP.G, m = fresh(step, own), tl = m.tl, c = tl.nora, P = G.player, bad = []; P.godT = 1e9; if (/seen|held|behind|hide|terrace/.test(n)) { m.reinforce = []; alone(); tl.safe = 0; put(P, 46, -4, 11); put(c, n === 'behind' ? 45 : 47, n === 'behind' ? 2 : -9, 11); P.yaw = 3.1; RP.Cam.yaw = 3.1; }
          if (/seen|held/.test(n)) { const g = RP.AI.spawnGuard('sentry', { x: 47, z: -15, y: 12, yaw: 0 }, { weapon: 'corsa' }); g.no = null; t.step(5); if (n === 'seen') RP.Door.spotted(m, g); else RP.Door.grab(m, g); } if (n === 'hide') { t.step(5); c.hide = { x: 40, z: -30, y: 13 }; c.mode = 'hide'; RP.HUD.objective('Go to Nora', 'She has slipped away from him and is hiding at the marker.'); }
          t.step(n === 'seen' ? 20 : 60 + (step === 2 ? 60 : 0)); const cases = [''].concat(n === 'steps' ? ['say'] : []);
          for (const k of cases) {
            if (k === 'say') { RP.HUD.subs = []; RP.emit('sub', 'Nora: You are late. Not the front: they are coming along it. The steps, on the left.', 4, true); t.step(1); } RP._noDraw = false; t.step(1); tl.rects = null; t.step(2); RP._noDraw = true;
            const seen = e => { for (let x = e; x && x.nodeType === 1; x = x.parentElement) { const s = getComputedStyle(x); if (s.display === 'none' || s.visibility === 'hidden' || +s.opacity < 0.05) return false; } return true; }, ink = e => { const g = document.createRange(); g.selectNodeContents(e); const q = g.getBoundingClientRect(); return q.width ? q : e.getBoundingClientRect(); };
            const L = ['objective', 'tail', 'minimap', 'subs', 'prompt', 'callout', 'card', 'wName', 'speed', 'tWheel', 'tUse', 'tPause', 'tFire', 'tAim', 'tJump', 'tStealth', 'tMelee', 'dtag-nora', 'dtag-up', 'dtag-sea', 'dtag-book'].map(i => document.getElementById(i)).filter(e => e && seen(e)).map(e => [e.id, /^(objective|subs|card|callout|wName|prompt)$/.test(e.id) ? ink(e) : e.getBoundingClientRect()]).filter(q => q[1].width > 2 && q[1].height > 2);
            L.forEach((a, i) => { if (a[1].left < -1 || a[1].right > innerWidth + 1 || a[1].top < -1 || a[1].bottom > innerHeight + 1) bad.push(a[0] + ' off the screen'); L.slice(i + 1).forEach(b => { if (/^t[A-Z]/.test(a[0]) && /^t[A-Z]/.test(b[0])) return; const x = Math.min(a[1].right, b[1].right) - Math.max(a[1].left, b[1].left), y = Math.min(a[1].bottom, b[1].bottom) - Math.max(a[1].top, b[1].top); if (x > 1 && y > 1) bad.push(a[0] + ' on ' + b[0]); }); });
            if (step && step < 6 && !L.some(q => q[0] === 'tail')) bad.push('no line'); if (/held|seen|hide/.test(n) && !L.some(q => q[0] === 'dtag-nora')) bad.push('no tag on her');
          }
          return [...new Set(bad)];
        }, [n, step, own ? OWN(own) : null]); ok(!r.length, at + n, r); await shot(n);
      }
      await p.evaluate(() => { const m = RP.G.mission; m.tl.bye = 0; __RP__.step(90); }); const r = await p.evaluate(() => { const c = document.querySelector('#results .card').getBoundingClientRect(); return [RP.G.over, c.left >= 0, c.right <= innerWidth + 1, document.querySelectorAll('#resGoals .goal').length]; }); ok(r[0] && r[1] && r[2] && r[3] === 3, at + 'the results', r); await shot('won');
      if (w === 390) { const r = await p.evaluate(src => { fresh(1); __RP__.step(90); const out = [], e = document.querySelector('#objective span'), all = new Set(); RP.G.mission.def.steps.forEach(q => all.add(q.sub && q.sub.touch || q.sub)); for (const q of src) all.add(q); all.forEach(q => { if (!q) return; e.textContent = RP.t(q); const g = document.createRange(); g.selectNodeContents(e); const n = new Set([...g.getClientRects()].map(c => Math.round(c.top))).size; if (n > 3 || !n) out.push(n + ' ' + e.textContent); }); return { n: all.size, out }; }, HINTS); ok(r.n > 8 && !r.out.length, at + 'every hint is three lines at most', r); }
      await p.context().close();
    }
  }
});
