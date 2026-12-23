/*
 * Plays the missions in the real game, with the bot from story-bot.js at the controls: it finds doors in walls, spots inside buildings, cars that
 * get stuck on real corners, lines nobody hears. A web server on the repo's root first (tests/play.js).
 *   node tests/story-play.js borrowed-time            from the start     node tests/story-play.js borrowed-time 3   from step 3
 *   node tests/story-play.js borrowed-time all        each checkpoint, `MAX` s of the game each (default 60), four pages at once
 *   WRECK=20 the car you are in is finished after 20 s: does the mission still go on?
 *   Q=medium (it plays on Low otherwise), ES=1 in Spanish,
 *   OUT=/tmp/shots/ (pictures, one a step), MAX=600 s of the game, V=1 prints what is said, TRIES=0 stops at the first loss (3: it tries again from the checkpoint, like a player), PICK=1,0 the answers to give, PLAN=quiet the way chosen before, TRACE=tail how that car is driving, every 5 s
 */
const { chromium } = require('playwright'), path = require('path'), E = process.env, [id, from] = process.argv.slice(2), OUT = E.OUT || '/tmp/story_';
async function run(b, at, max) {
  let wrecked = false; const out = [], errs = [], c = await b.newContext({ viewport: { width: +(E.W || 960), height: +(E.H || 540) } }), p = await c.newPage(); if (E.ES) await p.addInitScript(() => localStorage.setItem('lang:v1', 'es')); p.on('pageerror', e => errs.push(e.stack.slice(0, 500))); p.on('console', m => { if (m.type() === 'error' && !/en\.json|404/.test(m.text())) errs.push(m.text().slice(0, 400)); });
  await p.goto(`http://localhost:${E.PORT || 8971}/e63334287a3deaa3/slickwater/?test&q=${E.Q || 'low'}`); await p.waitForFunction('window.__ready', null, { timeout: 400000 }); await p.addScriptTag({ path: path.join(__dirname, 'story-bot.js') });
  await p.evaluate(async ([id, at, pick, plan]) => {
    const R = __RP__, G = RP.G, K = RP.Story, T = RP.Talk; document.getElementById('fade').style.transition = 'none'; await R.start('new'); if (RP.Rooms) RP.Rooms.now = true; if (RP.Run.cur) RP.Run.quit(); const L = window.LOG = []; window.SAID = []; RP.on('waited', (who, key, t) => L.push('WAITED ' + t.toFixed(0) + ' s for ' + who + ' in ' + key)); RP.on('line', l => { if (l) SAID.push([Math.round(G.time - W.t0), l.name, l.text]); });
    RP.In.keys = {}; const key = (n, on) => { R.press(n, on); }, W = window.WATCH = { x: 0, z: 0, t: 0, t0: 0, jumps: 0 };
    const real = () => {
      const stop = () => { R.move(0, 0); key('sprint', false); };
      const walk = (to, most) => {
        to = K.at(to.pos || to); const p = G.player; if (p.vehicle) { R.move(0, p.vehicle.v > 0.5 ? -1 : 0); if (Math.abs(p.vehicle.v) < 0.8) RP.Vehicles.exit(p); return true; } const dx = to.x - p.pos.x, dz = to.z - p.pos.z, d = Math.hypot(dx, dz); const floor = to.y != null && Math.abs(to.y - p.pos.y) > 2; if (d < 0.9 && !floor) { stop(); return false; }
        // doors in the way, as somebody pressing the key would
        const doors = () => RP.Rooms && RP.Rooms.list.forEach(r => { if (r.st === 'in') r.partL.forEach(d => { if (d.kind !== 'door' || d.want || d.locked || !d.boxes.length) return; const o = d.boxes[0][1], a = r.at(o.x, 0, o.z); if (Math.hypot(a.x - p.pos.x, a.z - p.pos.z) < 1.4) d.open(1, p.pos); }); }); doors();
        // another floor: to the foot of that room's stairs, up them point by point, and on (r.stairs)
        const rm = RP.Rooms && RP.Rooms.list.find(r => { if (r.st !== 'in' || !r.def.stairs) return false; const q = r.loc(to.x, to.z), h = r.loc(p.pos.x, p.pos.z), b = r.bbox; return [q, h].some(v => v.x > b.min.x && v.x < b.max.x && v.z > 0 && v.z < b.max.z); });
        if (rm && !W.up && to.y != null && Math.abs(to.y - p.pos.y) > 2) W.up = { L: rm.stairs(to.y < p.pos.y), i: 0, t: G.time };
        if (W.up) { const u = W.up, q = u.L[u.i]; if (G.time - u.t > 60) { L.push('NO WAY up or down the stairs of ' + rm.id); W.up = null; p.pos.set(to.x, to.y, to.z); return true; }
          if (Math.hypot(q.x - p.pos.x, q.z - p.pos.z) < 0.4) { if (++u.i === u.L.length) W.up = null; return true; }
          if (u.i) { RP.Cam.yaw = Math.atan2(q.x - p.pos.x, q.z - p.pos.z); R.move(0, 0.7); key('sprint', false); W.t = G.time; W.b = 1e9; return true; }
          to = { x: q.x, y: 0.15, z: q.z }; if (u.L[0].y > 2) to.y = p.pos.y; }
        // round the walls by the game's own path finder; W.b: the nearest we have been to this goal, and when
        const k = Math.round(to.x) + ',' + Math.round(to.z); if (W.goal !== k) { W.goal = k; W.b = d; W.t = G.time; W.P = null; W.pt = 0; } if (d < W.b - 1) { W.b = d; W.t = G.time; }
        if (G.time > W.pt) { W.pt = G.time + 2.5; let gx = to.x, gz = to.z; if (d > 60) { const r = RP.Roads.route(p.pos.x, p.pos.z, to.x, to.z), Q = r && r.P; if (Q) { let l = 0, i = 2; for (; i < Q.length - 2 && l < 45; i += 2) l += Math.hypot(Q[i] - Q[i - 2], Q[i + 1] - Q[i - 1]); gx = Q[i]; gz = Q[i + 1]; } }
          const P = d > 1.6 && RP.W.path(p.pos.x, p.pos.z, gx, gz, 20000, p.pos.y); W.P = P && P.length ? P : null; if (P) W.no = ''; W.pi = 0; W.lastPi = -1; if (!P && d > 1.6) W.no = k; }
        let ax = to.x, az = to.z; if (W.P) { while (W.pi < W.P.length - 1 && Math.hypot(W.P[W.pi].x - p.pos.x, W.P[W.pi].z - p.pos.z) < 0.8) W.pi++; const q = W.P[W.pi]; if (q && !(W.pi === W.P.length - 1 && Math.hypot(q.x - p.pos.x, q.z - p.pos.z) < 0.8)) { ax = q.x; az = q.z; } }
        RP.Cam.yaw = Math.atan2(ax - p.pos.x, az - p.pos.z); R.move(0, most ? 0.45 : 1); key('sprint', !most && d > 12);
        if (G.time - W.t > (W.no === k ? 9 : 25)) { L.push((W.no === k ? 'NO WAY' : 'WALL') + ' walking to ' + k + ' from ' + Math.round(p.pos.x) + ',' + Math.round(p.pos.z) + ' (' + d.toFixed(0) + ' m)'); p.pos.set(to.x, RP.W.ground(to.x, to.z, (to.y || p.pos.y) + 1.6).y, to.z); W.goal = ''; W.no = ''; }
        return true;
      };
      const drive = (to, speed, near) => {
        const p = G.player; if (p.vehicle && p.vehicle.dead) { K.halt(p.vehicle); RP.Vehicles.exit(p); return; } if (!p.vehicle) { const v = Object.values(K.now.cars).concat(RP.Vehicles.list.filter(v => !v.driver && !v.driven && !v.traffic && !v.ty.air && !v.ty.water && K.off(v) < 60)).filter(v => (!v.driven || v.driven.key) && !v.dead).sort((a, b) => K.off(a) - K.off(b))[0]; if (!v) return walk(to); if (K.off(v) > 3.2) return walk(v.pos); K.sit(v); return; }
        const v = p.vehicle, k = String(to.x || to) + speed; if (!v.driven || v.driven.key !== k) K.drive(K.now, v, { to, speed: speed || 14, wild: 0.8, near: near == null ? 4 : near }).key = k;
        if (Math.hypot(v.pos.x - W.x, v.pos.z - W.z) > 3) { W.x = v.pos.x; W.z = v.pos.z; W.t = G.time; } else if (G.time - W.t > 14 && v.driven && v.driven.dist > 12) { L.push('STUCK driving at ' + Math.round(v.pos.x) + ',' + Math.round(v.pos.z)); W.jumps++; W.t = G.time; const P = v.driven.P, i = Math.min(P.length - 2, v.driven.i + 2); const q = RP.Roads.snap(P[i], P[i + 1], v.yaw) || { x: P[i], z: P[i + 1] }; K.put(v, { x: q.x, y: q.y, z: q.z, yaw: Math.atan2(P[i] - v.pos.x, P[i + 1] - v.pos.z) }); } return true;
      };
      const use = (id, most) => { const o = RP.Use.all[K.now.id + '.' + id]; if (!o) return false; if (G.player.vehicle && Math.hypot(K.to(typeof o.at === 'function' ? o.at() : o.at)) < 1.5) { key('interact', o.hold ? !!RP.Use.armed || (W.n = (W.n || 0) + 1) % 4 < 2 : (W.n = (W.n || 0) + 1) % 8 < 4); return false; } if (o.when && !o.when(G.player) && Math.hypot(K.to(typeof o.at === 'function' ? o.at() : o.at)) < 1.5) { stop(); return true; } const a = typeof o.at === 'function' ? o.at() : o.at, d = Math.hypot(a.x - G.player.pos.x, a.z - G.player.pos.z); if (d > 1.9 || a.y != null && Math.abs(a.y - G.player.pos.y) > 2 && RP.Rooms.of(a.x, a.z, a.y + 0.5)) { key('interact', false); walk(a, typeof most === 'number' ? most : 0); } else { stop(); key('interact', o.hold ? !!RP.Use.armed || (W.n = (W.n || 0) + 1) % 4 < 2 : (W.n = (W.n || 0) + 1) % 8 < 4); } return true; };
      return { drive, walk, use };
    };
    const B = window.BOTS = STORYBOT({ G, K, T, RP, DT: 1 / 60, real }), picks = pick ? pick.split(',').map(Number) : (B.PICK[id] || []).slice(); window.TICK = n => {
      for (let i = 0; i < n; i++) {
        const mm = RP.Run.cur; if (!mm || G.over) return false; if (G.loading) return true; if (G.player && RP.Rooms && RP.Rooms.list.some(r => r.st === 'coming' && r.d < 12)) { RP.sys.get('rooms').frame(.016, .016, false); return 'room'; } const s = mm.def.steps[mm.step], p = G.player;
        if (T.choice && T.choice.time - T.choice.left > 1.5 || T.choice && !T.choice.time) T.pick(picks.length ? picks.shift() : T.choice.def); if (p.vehicle && !p.vehicle.driven) p.vehicle.ctl = null; if (!K.locked && !K.going && B.BOT[id][s.id]) { key('interact', false); B.BOT[id][s.id](mm); } else { R.move(p.vehicle ? 0 : 0, 0); key('interact', false); }
        if (RP.In.keys && RP.In.keys.interact) { key('interact', true); RP.In.keys.interact = false; } if (p.vehicle) { const v = p.vehicle, u = v.ctl || { brake: 1 }; R.move(-(u.steer || 0), u.brake > 0 ? v.v > 0.3 ? -Math.max(0.3, u.brake) : 0 : u.throttle || 0); } p.hp = Math.max(p.hp, 60); RP._noDraw = true; R.tick(); RP._noDraw = false;
        if (RP.Run.cur && RP.Run.cur.step !== mm.shownStep) { mm.shownStep = RP.Run.cur.step; return 'step'; }
      } return true;
    };
    let a = RP.missions.list[id].at; a = typeof a === 'function' ? a() : RP.PLACES[a] || a; const s0 = RP.Roads.snap(a.x, a.z); await R.go(s0 ? s0.x : a.x, s0 ? s0.z : a.z, 0); R.sim(5); const pl = plan || (RP.missions.list[id].steps[at] || {}).plan, mem = { 'golden-gull': 'gull', 'forty-seven': 'stones' }[id]; if (pl && mem) { const q = RP.part('story'); q[mem] = Object.assign({ pics: { lift: true, sky: true, list: true, gull: true } }, q[mem], { plan: pl }); } W.t0 = G.time; W.t = G.time; RP.Run.start(id, at);
  }, [id, at, E.PICK || '', E.PLAN || '']);
  p.on('framenavigated', f => { if (f === p.mainFrame()) { console.log('PAGE WENT TO ' + f.url()); } }); p.on('crash', () => { console.log('PAGE CRASHED'); process.exit(3); });
  const cdp = await c.newCDPSession(p); await cdp.send('Debugger.enable');
  let step = '', tries = 0, shots = 0, t = 0, last = 0, said = 0, how = 'time up'; const t0 = Date.now();
  while (t < max) {
    // (a page that does not come back: where it is going round)
    const stuck = setTimeout(async () => { try { cdp.on('Debugger.paused', e => { console.log(out.join('\n')); console.log('HANGS in ' + e.callFrames.slice(0, 8).map(f => f.functionName + ' ' + f.url.split('/').slice(-2).join('/') + ':' + (f.location.lineNumber + 1) + ':' + f.location.columnNumber).join(' < ')); process.exit(3); }); await cdp.send('Debugger.pause'); } catch (e) { console.log(e.message); } }, 100000);
    const s = await p.evaluate(() => { const a = performance.now(); let r = true; while (r === true && performance.now() - a < 400) r = TICK(20); const mm = RP.Run.cur, G = RP.G; return { r, step: mm && mm.def.steps[mm.step] && mm.def.steps[mm.step].id, t: G.time - WATCH.t0, over: G.over, why: RP.Run.why, L: LOG.splice(0), S: SAID.splice(0), pos: G.player && [G.player.pos.x | 0, +G.player.pos.y.toFixed(1), G.player.pos.z | 0], car: G.player && G.player.vehicle && G.player.vehicle.type, e: RP.sys.errors.splice(0) }; }); clearTimeout(stuck);
    if (E.TRACE === 'me' && Math.floor(s.t) !== Math.floor(t)) out.push('   ' + Math.round(s.t) + ' me ' + await p.evaluate(() => { const p = RP.G.player, W = WATCH, near = RP.Rooms.list.filter(r => r.st !== 'far')[0], q = near ? near.loc(p.pos.x, p.pos.z) : { x: 0, z: 0 }; return `${near ? near.id + ' ' + near.st : ''} ${q.x.toFixed(1)} ${(p.pos.y - .15).toFixed(1)} ${q.z.toFixed(1)} goal ${W.goal} up ${W.up ? W.up.i : '-'} path ${W.P ? W.P.length : '-'} keys ${Object.keys(RP.In.keys)}`; }));
    if (E.TRACE && E.TRACE !== 'me' && Math.floor(s.t / 3) !== Math.floor(t / 3)) out.push('   ' + Math.round(s.t) + ' ' + await p.evaluate(n => { const v = RP.Run.cur && RP.Run.cur.cars[n], p = RP.G.player, d = v && v.driven, c = v && v.ctl || {}; return v ? `${n} ${v.pos.x.toFixed(0)},${v.pos.z.toFixed(0)} v${v.v.toFixed(1)} yaw ${v.yaw.toFixed(2)} thr ${(c.throttle || 0).toFixed(1)} br ${(c.brake || 0).toFixed(1)} st ${(c.steer || 0).toFixed(1)} me ${p.pos.x.toFixed(0)},${p.pos.z.toFixed(0)} ${d ? 'i' + d.i + '/' + (d.P || []).length + ' to ' + (d.P || []).slice(d.i, d.i + 4).map(Math.round) + ' end ' + (d.P || []).slice(-2).map(Math.round) + ' stuck ' + d.stuck.toFixed(1) + ' back ' + d.back.toFixed(1) + ' pause ' + (d.o.pause || 0).toFixed(1) : 'halted'}` : 'none'; }, E.TRACE));
    if (E.WRECK && !wrecked && s.t > +E.WRECK && s.car) { wrecked = true; out.push('   WRECKED: ' + await p.evaluate(() => { const v = RP.G.player.vehicle || RP.G.player.car; if (!v) return 'no car'; v.hp = 0; v.dead = true; v.deadT = 0; v.willBurn = false; RP.on('toast', x => LOG.push('TOAST ' + x)); return v.type; })); }
    s.L.forEach(l => out.push('   ' + l)); s.e.forEach(l => errs.push(String(l).slice(0, 500))); if (E.V) s.S.forEach(l => out.push('   ' + l.join('  '))); t = s.t;
    // a picture of every step, a few seconds in (when its fade is over), SHOTS=n takes that many more, 6 s apart
    if (s.step !== step) { if (step) out.push(`${step} ${Math.round(t - last)} s, at ${s.pos} ${s.car || ''}`); step = s.step; last = t; shots = 0; }
    if (step && t - last > 3.5 + shots * 6 && shots <= (+E.SHOTS || 0)) { const f = `${OUT}${id}-${at}-${step}${shots ? '-' + shots : ''}.jpg`; shots++; await p.evaluate(() => { for (let i = 0; i < 12; i++) TICK(1); __RP__.step(1); }); await p.screenshot({ path: f, type: 'jpeg', quality: 80, timeout: 25000 }).catch(() => out.push('   no picture of ' + step)); }
    if (s.over && tries < (E.TRIES == null ? 3 : +E.TRIES)) { tries++; out.push('   LOST in ' + step + ': ' + s.why + ', at ' + s.pos + '. Try again (' + tries + ')'); await p.evaluate(async () => { const w = ms => new Promise(r => setTimeout(r, ms)); for (let i = 0; i < 90; i++) __RP__.step(1 / 60); await w(1500); for (const id of ['screen-results', 'results']) { const e = document.getElementById(id); if (e) e.classList.remove('on'); } RP.G.paused = false; if (RP.G.over) { document.getElementById('resRetry').onclick(); } }); await p.waitForFunction(() => { if (RP.Run.cur && !RP.G.loading && !RP.G.over) return true; return false; }, null, { timeout: 200000, polling: 500 }).catch(() => out.push('   the retry never came back')); step = ''; last = t; continue; }
    if (s.over) { how = 'LOST in ' + step + ': ' + s.why; break; } if (!s.step) { how = tries ? 'finished, after ' + tries + ' tries more' : 'finished'; break; }
    if (Date.now() - t0 > (E.REAL || 100) * 1000) { how = 'real time up in ' + step + ' at ' + s.pos + ' ' + s.r + ' ' + JSON.stringify(await p.evaluate(() => RP.Rooms.list.filter(r => r.st !== 'far').map(r => [r.id, r.st, r.why, r.d | 0]))); break; } if (s.r === 'room' || !s.L.length && s.r === true && t === s.t0) await p.waitForTimeout(50);
  }
  if (how !== 'finished') out.push('   ' + await p.evaluate(() => {
    const K = RP.Story, G = RP.G, T = RP.Talk, mm = RP.Run.cur, p = G.player; if (!mm) return 'no mission'; const o = {}; for (const k in mm) if (Array.isArray(mm[k]) && typeof mm[k][0] === 'number') o[k] = mm[k].map(n => +n.toFixed(1)); else if (['number', 'boolean', 'string'].includes(typeof mm[k])) o[k] = typeof mm[k] === 'number' ? +mm[k].toFixed(1) : mm[k];
    const d = q => { q = K.at(typeof q === 'function' ? q() : q); return q ? Math.round(q.x) + ',' + Math.round(q.z) + ' ' + Math.hypot(q.x - p.pos.x, q.z - p.pos.z).toFixed(1) + ' m' : '?'; };
    return JSON.stringify({ mm: o, said: Object.keys(mm.said).join(' '), uses: mm.uses.map(u => u + ' ' + (RP.Use.all[u] ? d(RP.Use.all[u].at) + (RP.Use.all[u].when && !RP.Use.all[u].when(p) ? ' (not now)' : '') : 'gone')), prompt: RP.HUD.interact, going: !!K.going, locked: !!K.locked, busy: T.busy(), choice: !!T.choice, player: [G.player.pos.y.toFixed(1), JSON.stringify(WATCH.up && { i: WATCH.up.i, L: WATCH.up.L.length }), p.state, p.cur, Math.round(p.hp)], cars: Object.keys(mm.cars).map(k => k + ' ' + d(mm.cars[k].pos) + ' v' + (mm.cars[k].v || 0).toFixed(1) + (mm.cars[k].dead ? ' DEAD' : '')), men: Object.keys(mm.men).slice(0, 8).map(k => k + ' ' + d(mm.men[k].pos) + (mm.men[k].alive === false ? ' down' : '')) });
  }).catch(e => 'no state: ' + e.message));
  out.push(`== ${id} from ${at}: ${how}, ${Math.round(t)} s of the game in ${Math.round((Date.now() - t0) / 1000)} s`); errs.length && out.push(...[...new Set(errs)].slice(0, 6).map(e => 'ERROR ' + e)); await c.close(); return out.join('\n');
}
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  if (from === 'all') { let n = +(E.STEPS || 9), at = [...Array(n).keys()].slice(+(E.SKIP || 0)); await Promise.all([0, 1, 2].map(async () => { while (at.length) console.log(await run(b, at.shift(), +(E.MAX || 60)).catch(e => 'BROKE ' + e.message)); })); } else console.log(await run(b, +(from || 0), +(E.MAX || 900)));
  await b.close();
})();
