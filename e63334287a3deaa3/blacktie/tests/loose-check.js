/*
 * Agent 00X: things players ran into, each as it happened. `node e63334287a3deaa3/blacktie/tests/loose-check.js [part]`.
 *   getout   out of a car beside a wall, all along the coast road: never through it, never over the edge; and off a launch where it was boarded
 *   launch   Three Cases: a launch you sailed away in is not a wrecked one; a wrecked one at the pier still loses
 *   swim     on a phone a swimmer is offered a launch alongside and gets in by a tap; a car is not offered
 *   roam     free roam goes on after a reload: the guards who are down, the clock, armour and attachments
 *   vault    over the viaduct's wall is a fall, not a jump cut; over a low wall on level ground is a vault as before
 *   phone    Reload and Throw at the wheel, on three screens; the weapon cards never lie over the results or the title
 *   second   with a thumb on the stick, another finger's tap works: the small map, Pause, a weapon card, a menu's buttons; each once
 *   laptop   a touch screen on a laptop with a mouse is a computer: keys, mouse look, no phone buttons
 *   away     another app over the game: paused when you come back, in play and nowhere else; the graphics taken away and given back: the same picture
 *            as before, not a dark town; never given back: a page that says so, with Reload
 *   mercy    a mission's own aim (`acc`) counts for the marksman too; each fall in the same place makes their hits hurt less, not on Hard
 */
const { ok, page, run } = require('./lib');
const finger = async p => { const c = await p.context().newCDPSession(p); return (type, pts) => c.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y, id]) => ({ x, y, id })) }); };
const mid = (p, s) => p.evaluate(s => { const r = document.querySelector(s).getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, s);
// what is open: given a moment to become what is wanted
const screen = async (p, want) => { let q; for (let i = 0; i < 15; i++) { q = await now(p); if (want == null || q === want) break; await p.waitForTimeout(120); } return q; };
const now = p => p.evaluate(() => { __RP__.step(2); const s = document.querySelector('.screen:not([hidden])'); return document.getElementById('wheel').classList.contains('on') ? 'wheel' : s ? s.id : ''; });
run({
  async getout(b) {
    const p = await page(b), r = await p.evaluate(() => {
      const t = __RP__, G = RP.G, V = RP.Vehicles, W = RP.W; t.start('chase'); RP._noDraw = true; t.step(5); V.clear(); RP.Traffic.clear(); RP.Traffic.update = () => {}; RP.AI.step = RP.AI.stepCivs = () => {};   // (no traffic: the car is put down 40 m further on each time, now and then right where somebody drove by)
      const P = G.player, L = RP.map.driveLine, v = V.spawn('spider', 30, 17, 0, '#ffffff', 3), bad = []; let n = 0, acc = 0;
      P.hp = 1e9;
      for (let i = 1; i < L.length; i++) { const a = L[i - 1], c = L[i], len = Math.hypot(c[0] - a[0], c[1] - a[1]), yaw = Math.atan2(c[0] - a[0], c[1] - a[1]);
        for (; acc < len; acc += 40) { const f = acc / len; for (const side of [1, -1]) {
          Object.assign(v, { dead: false, hp: 1e6, yaw, v: 0, vy: 0, air: false, slip: 0, steer: 0, pitch: 0, roll: 0, driver: null }); v.pos.set(a[0] + (c[0] - a[0]) * f, a[2] + (c[2] - a[2]) * f, a[1] + (c[1] - a[1]) * f);
          // sideways until something stops it
          const sx = Math.cos(yaw) * side, sz = -Math.sin(yaw) * side; V.syncBox(v); let hit = false; v.box.off = true;
          for (let d = 0; d < 9; d += 0.1) { if (W.blocked(v.pos.x + sx * (v.ty.wid / 2 + 0.05), v.pos.y + 0.1, v.pos.z + sz * (v.ty.wid / 2 + 0.05), 0.1, 1)) { hit = true; break; } v.pos.x += sx * 0.1; v.pos.z += sz * 0.1; v.pos.y = W.ground(v.pos.x, v.pos.z, v.pos.y + 0.3, 0.3).y; }
          v.box.off = false; V.syncBox(v); if (!hit) continue; n++;
          P.vehicle = v; v.driver = P; RP.Player.setState(P, 'drive'); P.then = null; P.pos.copy(v.pos); V.exit(P); const y0 = v.pos.y; t.step(12); const y = P.pos.y, off = v.box.off; v.box.off = true; const stuck = W.blocked(P.pos.x, P.pos.y + 0.1, P.pos.z, 0.28, 1.4) || !!P.vehicle, over = (P.pos.x - v.pos.x) * sx + (P.pos.z - v.pos.z) * sz > v.ty.wid / 2 + 1.1; v.box.off = off;
          if (y < y0 - 1.2 || stuck || over) bad.push([Math.round(v.pos.x), Math.round(v.pos.z), side, +(y - y0).toFixed(1), stuck ? 'stuck' : '', over ? 'through' : '']);
        } } acc -= len; }
      // the launch at the pier: on, and off again where it lies
      t.start('free'); t.step(5); const off = []; V.list.filter(o => o.ty.water).forEach(o => { const Q = G.player, D = o.pos.clone(), yaw0 = o.yaw; Q.hp = 1e9; let tried = 0, on = 0, out = 0; const no = [];
        for (let a = 0; a < 16; a++) for (const R of [1.6, 2.2, 3, 3.8]) { const x = D.x + Math.sin(a * Math.PI / 8) * R, z = D.z + Math.cos(a * Math.PI / 8) * R, g = W.ground(x, z, D.y + 2.4, 0.1); if (g.water || g.box === o.box || W.blocked(x, g.y + 0.1, z, 0.3, 1.5)) continue;
          o.pos.copy(D); o.yaw = yaw0; o.v = 0; o.driver = null; Q.vehicle = null; Q.then = null; Q.trav = null; RP.Player.setState(Q, 'move'); Q.pos.set(x, g.y, z); Q.vel.set(0, 0, 0); Q.st = 1; if (V.near(Q) !== o) continue; tried++;
          if (V.enter(Q, o)) on++; t.step(100); V.exit(Q); t.step(150); if (!Q.vehicle && Q.state === 'move') out++; else no.push([Math.round(x), Math.round(z), Q.state]); } off.push({ at: Math.round(D.x), tried, on, out, no: no.slice(0, 4) }); });
      return { n, bad, off };
    });
    console.log('getout', r.n, r.bad.length, JSON.stringify(r.bad.slice(0, 10)), JSON.stringify(r.off)); ok(r.n > 60, 'cars were left against walls', r.n); ok(!r.bad.length, 'out of a car on the near side of the wall', r.bad.slice(0, 12)); ok(r.off.some(o => o.tried) && r.off.every(o => o.on === o.tried && o.out === o.tried), 'off a launch where it was boarded', r.off);
  },
  async launch(b) {
    const p = await page(b), r = await p.evaluate(() => {
      const t = __RP__, V = RP.Vehicles, go = f => { t.start('job-cases'); RP._noDraw = true; t.step(5); const G = RP.G, m = G.mission, k = m.def.steps.findIndex(s => s.boat), at = m.def.steps[k].at, L = V.list.filter(v => v.ty.water), mine = L.slice().sort((a, b) => Math.hypot(a.pos.x - at.x, a.pos.z - at.z) - Math.hypot(b.pos.x - at.x, b.pos.z - at.z))[0]; G.player.hp = 1e9; RP.AI.step = () => {}; m.def = Object.assign({}, m.def, { steps: m.def.steps.map((s, i) => i < k ? Object.assign({}, s, { check: () => true }) : s) }); for (let i = 0; i < k + 1 && m.step < k; i++) t.step(1); f(mine, G.player, L); t.step(60); return [k, m.step, !!m.losing]; };
      const far = v => { v.pos.x = -178; v.pos.z = 88; V.syncBox(v); };
      return { away: go((v, P) => { far(v); }), beside: go((v, P) => { far(v); P.pos.set(-178, 1, 84); }), wreck: go(v => { V.harm(v, 1e6); }), none: go((v, P, L) => { far(v); L.forEach(o => V.harm(o, 1e6)); }), elsewhere: go((v, P) => { far(v); V.harm(v, 1e6); }) };
    });
    console.log('launch', JSON.stringify(r)); ok(!r.away[2] && !r.beside[2], 'sailed away in: nothing is lost', r); ok(r.wreck[2] && r.none[2], 'wrecked at the pier, or every one of them: lost', r); ok(r.away[1] === r.away[0], 'at the step that needs it', r);
  },
  async swim(b) {
    const p = await page(b, { w: 844, h: 390, touch: true }); await p.evaluate(() => { const t = __RP__, G = RP.G; t.start('free'); RP._noDraw = true; t.step(5); RP.AI.step = () => {}; const v = window.LV = RP.Vehicles.list.find(o => o.ty.water), P = G.player; P.hp = 1e9;
      // on the seaward side of it, in deep water
      const c = Math.cos(v.yaw), s = Math.sin(v.yaw); let best = null; for (const sd of [1, -1]) { const x = v.pos.x + sd * (v.ty.wid / 2 + 0.8) * c, z = v.pos.z - sd * (v.ty.wid / 2 + 0.8) * s; if (!best || RP.W.ground(x, z, 0.3).y < best[1]) best = [[x, z], RP.W.ground(x, z, 0.3).y]; } P.pos.set(best[0][0], RP.W.water - 1.3, best[0][1]); RP.Player.startSwim(P); t.step(5); });
    const a = await p.evaluate(() => { const e = document.getElementById('tUse'); return [RP.G.player.state, e.classList.contains('show'), e.textContent]; }); ok(a[0] === 'swim' && a[1] && /launch|Marea/i.test(a[2]), 'the launch is offered in the water', a);
    if (a[1]) { const q = await mid(p, '#tUse'); await p.touchscreen.tap(q[0], q[1]); } await p.evaluate(() => __RP__.step(4)); const c = await p.evaluate(() => [RP.G.player.state, !!(RP.G.player.vehicle && RP.G.player.vehicle.ty.water)]); ok(c[0] === 'drive' && c[1], 'and a tap gets in', c);
    const d = await p.evaluate(() => { const t = __RP__, P = RP.G.player; t.start('free'); t.step(5); const Q = RP.G.player, v = RP.Vehicles.list.find(o => !o.ty.water); Q.pos.set(v.pos.x + 1.4, RP.W.water - 1.3, v.pos.z); const y = v.pos.y; v.pos.y = Q.pos.y; RP.Player.setState(Q, 'swim'); RP.HUD.interact = null; RP.Vehicles.update(0); const said = RP.HUD.interact; v.pos.y = y; return said; }); ok(!d, 'a car is not', d);
  },
  async roam(b) {
    const p = await page(b), did = await p.evaluate(() => { const t = __RP__, G = RP.G; t.start('free'); RP._noDraw = true; t.step(600); const P = G.player; P.hp = 1e9; P.armour = 63; P.inv.corsa = P.inv.corsa || { mag: 5, reserve: 9 }; P.inv.corsa.mods = { muzzle: 'silencer' }; const up = G.guards.filter(g => g.no != null); up.slice(0, 3).forEach(g => g.takeDamage(1e6, { by: P })); t.step(30); window.dead = up.filter(g => !g.alive).map(g => g.no); return { n: up.length, down: dead, time: G.time, kills: P.kills, kept: !!JSON.parse(sessionStorage.getItem('blacktie:run')).roam }; });
    ok(did.down.length === 3 && did.kept, 'kept as soon as they fall', did); await p.evaluate(() => __RP__.step(300));
    for (const how of ['reload', 'graphics']) {
      const was = await p.evaluate(() => RP.G.time);
      if (how === 'reload') await p.reload(); else await Promise.all([p.waitForNavigation(), p.evaluate(() => { setTimeout(() => RP.R.setQuality('low'), 10); })]);
      await p.waitForFunction('window.__ready', null, { timeout: 90000 }); await p.click('#btnGoOn'); const r = await p.evaluate(() => { const G = RP.G, P = G.player, at = [P.pos.x, P.pos.y, P.pos.z]; RP._noDraw = true; const time = G.time; __RP__.step(30); return { id: G.mission.id, down: G.guards.filter(g => g.no != null && !g.alive).map(g => g.no), time, kills: P.kills, armour: P.armour, mods: P.inv.corsa && P.inv.corsa.mods, alive: P.alive, state: P.state, at, seen: G.guards.filter(g => g.alive && g.sees).length, card: document.getElementById('card').innerText }; });
      console.log('roam', how, JSON.stringify(r)); ok(r.id === 'free' && r.down.join() === did.down.join() && r.kills === did.kills, how + ': the same guards are down', [r, did]); ok(Math.abs(r.time - was) < 0.6 && was > did.time + 4, how + ': the clock goes on', [r.time, was]); ok(r.armour >= 63 && r.mods && r.mods.muzzle === 'silencer', how + ': armour and attachments', r); ok(r.alive && r.state === 'move' && !r.seen, how + ': on your feet, somewhere safe', r);
    }
    // a new start, and quitting, forget it; and nonsense in the store is a fresh start
    const f = await p.evaluate(() => { const t = __RP__, G = RP.G, n = () => G.guards.filter(g => g.no != null && !g.alive).length, o = {}; t.start('free'); o.fresh = [n(), Math.round(G.time)]; document.getElementById('resMenu').onclick(); dispatchEvent(new Event('pagehide')); o.left = sessionStorage.getItem('blacktie:run'); o.bad = [{ x: 'a', z: 1 }, 7, {}].map(w => { sessionStorage.setItem('blacktie:run', JSON.stringify({ v: 1, id: 'free', cp: 0, roam: w, s: { down: 4 } })); document.getElementById('btnGoOn').onclick(); return [n(), G.player.alive, isFinite(G.player.pos.x)]; }); t.start('villa'); t.step(5); dispatchEvent(new Event('pagehide')); o.villa = JSON.parse(sessionStorage.getItem('blacktie:run')).roam; return o; });
    ok(f.fresh.join() === '0,0' && f.left === null && f.bad.every(q => q[0] === 0 && q[1] && q[2]) && !f.villa, 'a new start and quitting forget it; missions keep their checkpoints', f);
  },
  async vault(b) {
    const p = await page(b), r = await p.evaluate(() => {
      const t = __RP__, G = RP.G, W = RP.W, L = RP.map.driveLine, out = []; t.start('free'); RP._noDraw = true; t.step(5); RP.AI.step = () => {}; const P = G.player;
      const jump = (x, y, z, yaw, fps) => { P.hp = 1e9; P.alive = true; RP.Player.setState(P, 'move'); P.trav = null; P.vel.set(0, 0, 0); P.speed = 0; P.pos.set(x, y, z); P.yaw = yaw; RP.Cam.yaw = yaw; t.step(20); P.yaw = yaw; const y0 = P.pos.y; t.press('jump', true); t.step(1, 1 / fps); t.press('jump', false); const st = P.state; let most = 0, air = 0, n = 0, prev = P.pos.y, low = prev; while (n++ < 12 * fps && (n < 0.4 * fps || P.state === 'vault' || P.state === 'air')) { t.step(1, 1 / fps); most = Math.max(most, (prev - P.pos.y) * fps); if (P.state === 'air') air += 1 / fps; prev = P.pos.y; low = Math.min(low, prev); if (air > 0.4 && !P.vel.y) return { st, drop: +(y0 - low).toFixed(1), fastest: Math.round(most), air: +air.toFixed(2), end: 'on the rocks', secs: +(n / fps).toFixed(1) }; }   // (a deadly fall, and he can't die here)
        return { st, drop: +(y0 - low).toFixed(1), fastest: Math.round(most), air: +air.toFixed(2), end: P.state, secs: +(n / fps).toFixed(1) }; };
      // walls with a long way down behind them, along the coast road
      let low = null; for (let i = 1; i < L.length && (out.length < 5 || !low); i++) { const a = L[i - 1], c = L[i], len = Math.hypot(c[0] - a[0], c[1] - a[1]), yaw = Math.atan2(c[0] - a[0], c[1] - a[1]);
        for (let u = 0; u < len; u += 15) for (const side of [1, -1]) { const w = yaw + side * Math.PI / 2, sx = Math.sin(w), sz = Math.cos(w), f = u / len; let x = a[0] + (c[0] - a[0]) * f, z = a[1] + (c[1] - a[1]) * f, y = a[2] + (c[2] - a[2]) * f, d = 0; for (; d < 9; d += 0.1) { if (W.blocked(x + sx * 0.1, y + 0.4, z + sz * 0.1, 0.35, 1.2)) break; x += sx * 0.1; z += sz * 0.1; y = W.ground(x, z, y + 0.3, 0.3).y; }
          if (d >= 9) continue; const g = W.ground(x + sx * 1.9, z + sz * 1.9, y + 1.3).y, deep = +(y - g).toFixed(1); if (deep >= 8 ? out.length > 4 || out.length && Math.hypot(out[out.length - 1].at[0] - x, out[out.length - 1].at[1] - z) < 25 : low || deep > 1 || deep < -0.3) continue;
          const all = [60, 30, 15].map(f => jump(x, y, z, w, f)); if (all[0].st !== 'vault') continue; if (deep >= 8) out.push({ at: [Math.round(x), Math.round(z)], deep, all }); else low = all; } }
      return { out, low };
    });
    console.log('vault', JSON.stringify(r)); ok(r.out.length >= 2, 'walls with a drop were found', r.out.length); const V = r.out.flatMap(o => o.all.map(a => Object.assign({ deep: o.deep, at: o.at }, a))).filter(a => a.st === 'vault'); ok(V.length >= 6, 'and vaulted', r.out);
    ok(V.every(a => a.air > 0.6 && a.fastest < 45 && a.end !== 'air'), 'over it they fall, for as long as a fall takes, and land', V.filter(a => !(a.air > 0.6 && a.fastest < 45 && a.end !== 'air'))); ok(r.low && r.low.every(a => a.st === 'vault' && a.end === 'move' && a.air < 0.1), 'a wall on level ground is vaulted as before', r.low);
  },
  async phone(b) {
    for (const [w, h] of [[390, 844], [844, 390], [667, 375], [568, 320]]) {
      const p = await page(b, { w, h, touch: true }), n = w + 'x' + h; await p.evaluate(() => { const t = __RP__, G = RP.G; t.start('free'); RP._noDraw = true; t.step(5); RP.AI.step = () => {}; const P = G.player, v = RP.Vehicles.list.find(o => !o.ty.water); P.inv.corsa = { mag: 3, reserve: 40 }; RP.Player.equip(P, 'corsa', true); P.pos.set(v.pos.x + 1.4, v.pos.y, v.pos.z); P.st = 1; RP.Vehicles.enter(P, v); t.step(120); });
      const r = await p.evaluate(() => { const L = ['tFire', 'tAim', 'tGo', 'tStop', 'tHand', 'tReload', 'tThrow', 'tPause', 'tWheel', 'tUse', 'tMap'].map(id => { const e = document.getElementById(id), q = e.getBoundingClientRect(); return { id, on: q.width > 0, x: q.left + q.width / 2, y: q.top + q.height / 2, r: Math.min(q.width, q.height) / 2, w: q.width, h: q.height, in: q.left >= 0 && q.top >= 0 && q.right <= innerWidth && q.bottom <= innerHeight }; }); const hit = []; L.forEach((a, i) => L.slice(i + 1).forEach(c => { if (!a.on || !c.on) return;   // (each is a round button, or a pill: a line with a radius)
          const gap = (u, v) => Math.max(0, Math.abs(u.x - v.x) - (u.w / 2 - u.r) - (v.w / 2 - v.r)); if (Math.hypot(gap(a, c), Math.max(0, Math.abs(a.y - c.y) - (a.h / 2 - a.r) - (c.h / 2 - c.r))) < a.r + c.r - 0.5) hit.push(a.id + ' ' + c.id); })); return { off: L.filter(e => !e.on || !e.in).map(e => e.id), hit, small: L.filter(e => e.w < 40).map(e => e.id) }; });
      ok(!r.off.includes('tReload') && !r.off.includes('tThrow') && !r.off.length, n + ' every button at the wheel is on the screen', r); ok(!r.hit.length, n + ' and none lies on another', r.hit);
      if (process.env.SHOTS) { await p.evaluate(() => { RP._noDraw = false; __RP__.step(3); }); await p.screenshot({ path: `${process.env.SHOTS}/drive-${n}.png`, timeout: 120000 }); await p.evaluate(() => { RP._noDraw = true; }); }
      if (!r.off.includes('tReload')) { const q = await mid(p, '#tReload'); await p.touchscreen.tap(q[0], q[1]); await p.waitForTimeout(200); const g = await p.evaluate(() => { __RP__.step(3); const on = !!RP.G.player.reload; __RP__.step(240); return [on, RP.G.player.inv.corsa.mag]; }); ok(g[0] && g[1] > 3, n + ' a tap on Reload loads the gun', g); }
      // the weapon cards open as a mission ends, and as it is left
      const end = async f => { const q = await mid(p, '#tWheel'); await p.touchscreen.tap(q[0], q[1]); const a = await screen(p, 'wheel'); await p.evaluate(f); return [a, await screen(p), await p.evaluate(() => RP.G.scale)]; };
      const a = await end(() => { RP.Run.lose('Mission failed'); RP.G.mission.def = Object.assign({}, RP.G.mission.def, { safe: null }); __RP__.step(900); }); ok(a[0] === 'wheel' && a[1] === 'results' && a[2] === 1, n + ' the cards are gone at the results', a); await p.evaluate(() => { __RP__.start('villa'); __RP__.step(5); }); const c = await end(() => { document.getElementById('resMenu').onclick(); }); ok(c[0] === 'wheel' && c[1] === 'title', n + ' and at the title', c); await p.context().close();
    }
  },
  async second(b) {
    const p = await page(b, { w: 844, h: 390, touch: true }), T = await finger(p); await p.evaluate(() => { __RP__.start('villa'); RP._noDraw = true; __RP__.step(5); RP.AI.step = () => {}; window.clicks = []; document.addEventListener('click', e => { const b = e.target.closest('button'); clicks.push(b ? b.id || b.dataset.id : '-'); }); });
    const S = [120, 300, 1], hold = async () => { await T('touchStart', [S]); await T('touchMove', [[120, 260, 1]]); }, tap = async (s, want, wait = 60) => { const q = await mid(p, s); await T('touchStart', [[120, 260, 1], [q[0], q[1], 2]]); await p.waitForTimeout(wait); await T('touchEnd', [[q[0], q[1], 2]]); await p.waitForTimeout(120); return screen(p, want); }, up = async () => { await T('touchEnd', [[120, 260, 1]]); await p.waitForTimeout(450); await screen(p); };
    await hold(); ok(await p.evaluate(() => { __RP__.step(20); return RP.G.player.speed > 1; }), 'the stick is held');
    ok(await tap('#tMap', 'map') === 'map', 'the small map opens'); ok(await tap('#mapBack', '') === '', 'the map shuts'); ok(await tap('#tPause', 'pause') === 'pause', 'Pause opens'); ok(await tap('#pResume', '') === '', 'and goes on'); await up(); await hold();
    ok(await tap('#tWheel', 'wheel') === 'wheel', 'the weapons open'); const id = await p.evaluate(() => [...document.querySelectorAll('.wcard')].map(e => e.dataset.id).find(k => k !== RP.G.player.cur && k !== RP.G.player.throwId)); const is = await tap('.wcard[data-id="' + id + '"]', ''); const cur = await p.evaluate(() => { __RP__.step(60); return [RP.G.player.cur, RP.G.player.throwId]; }); ok(is === '' && cur.includes(id), 'a card is taken', [is, id, cur]);
    ok(await tap('#tWheel', 'wheel') === 'wheel' && await tap('#wClose', '') === '', 'and Close shuts them'); await up(); const all = await p.evaluate(() => clicks.splice(0)); ok(all.join() === ['tMap', 'mapBack', 'tPause', 'pResume', id, 'wClose'].join(), 'each once, and nothing under them', all);
    // one finger alone still clicks once; a finger that slides off, or two on a button of the game's own, click nothing
    const q = await mid(p, '#tPause'); await p.touchscreen.tap(q[0], q[1]); await p.waitForTimeout(100); ok(await screen(p, 'pause') === 'pause' && (await p.evaluate(() => clicks.splice(0))).join() === 'tPause', 'one finger: one click'); const z = await mid(p, '#pResume'); await p.touchscreen.tap(z[0], z[1]); await p.waitForTimeout(100); ok(await screen(p) === '', 'and back');
    await hold(); await T('touchStart', [[120, 260, 1], [q[0], q[1], 2]]); await T('touchMove', [[120, 260, 1], [q[0] - 120, q[1] + 90, 2]]); await T('touchEnd', [[q[0] - 120, q[1] + 90, 2]]); await p.waitForTimeout(100); ok(await screen(p) === '', 'a finger that slides off Pause does not press it'); await up();
  },
  async laptop(b) {
    // (the emulation a browser offers makes every touch screen a phone: this is a laptop as it describes itself)
    const p = await page(b, { w: 1366, h: 768, init: () => { Object.defineProperty(Navigator.prototype, 'maxTouchPoints', { get: () => 10 }); window.ontouchstart = null; const mm = window.matchMedia; window.matchMedia = q => /any-pointer: *coarse/.test(q) ? Object.assign(Object.create(null), { matches: true, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }) : mm.call(window, q); } });
    const r = await p.evaluate(() => { const t = __RP__; t.start('free'); RP._noDraw = true; t.step(5); let asked = 0; const v = document.getElementById('view'); v.requestPointerLock = () => { asked++; }; const test = RP.test; RP.test = false; RP.lockPointer(); RP.test = test; return [navigator.maxTouchPoints, RP.touch, document.body.classList.contains('touch'), document.getElementById('touch').hidden, asked]; });
    ok(r.join() === '10,false,false,true,1', 'a computer: no phone buttons, and the mouse is asked for', r);
    const a = await p.evaluate(() => [RP.Cam.yaw, RP.G.player.pos.x, RP.G.player.pos.z]); await p.mouse.move(600, 400); await p.mouse.move(760, 400, { steps: 4 }); await p.keyboard.down('w'); await p.evaluate(() => __RP__.step(60)); await p.keyboard.up('w'); const c = await p.evaluate(() => [RP.Cam.yaw, RP.G.player.pos.x, RP.G.player.pos.z]); ok(Math.abs(c[0] - a[0]) > 0.05, 'the mouse looks', [a, c]); ok(Math.hypot(c[1] - a[1], c[2] - a[2]) > 1, 'W walks', [a, c]);
    const k = {}; for (const [key, what] of [['Tab', 'wheel'], ['r', 'reload'], ['c', 'stealth'], ['Space', 'jump'], ['e', 'interact'], ['f', 'enter'], ['q', 'cover'], ['g', 'throw'], ['t', 'melee'], ['v', 'camera'], ['x', 'prev'], ['1', 'slot1']]) { await p.keyboard.down(key); k[what] = await p.evaluate(w => { RP.In.update(1 / 60); return RP.In.down(w); }, what); await p.keyboard.up(key); await p.evaluate(() => { RP.In.update(1 / 60); RP.In.clearEdges(); }); } ok(Object.values(k).every(Boolean), 'every key answers', k);
  },
  async away(b) {
    const p = await page(b, { w: 568, h: 320, touch: true }), hide = on => p.evaluate(on => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => on }); document.dispatchEvent(new Event('visibilitychange')); }, on);
    ok(await screen(p) === 'title', 'the title is up'); await hide(true); await hide(false); ok(await screen(p) === 'title', 'and stays when you have been away');
    await p.evaluate(() => { __RP__.start('piazza'); __RP__.step(60); }); await hide(true); ok(await p.evaluate(() => RP.G.paused), 'the game stops when you leave the page'); await hide(false); ok(await screen(p, 'pause') === 'pause', 'and is paused when you are back');
    await p.evaluate(() => { document.getElementById('pResume').click(); __RP__.step(3); RP.Run.lose('Mission failed'); __RP__.step(300); }); await hide(true); await hide(false); ok(await screen(p, 'results') === 'results', 'the results stay up');
    // how bright the picture is, in nine parts
    const look = () => p.evaluate(() => { const R = RP.R, gl = R.renderer.getContext(); window.requestAnimationFrame = () => 0; RP.G.paused = false; __RP__.step(1); __RP__.sim(1); const w = gl.drawingBufferWidth, h = gl.drawingBufferHeight, px = new Uint8Array(w * h * 4); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px); const s = Array(9).fill(0); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4; s[Math.floor(y * 3 / h) * 3 + Math.floor(x * 3 / w)] += px[i] + px[i + 1] + px[i + 2]; } return s.map(v => Math.round(v / (w * h / 3))); });
    await p.evaluate(() => { __RP__.start('piazza'); __RP__.step(30); RP.AI.step = RP.AI.stepCivs = () => {}; }); await look(); const a = await look();
    await p.evaluate(() => { RP.G.paused = false; window.cut = RP.R.renderer.getContext().getExtension('WEBGL_lose_context'); cut.loseContext(); }); await p.waitForTimeout(400);
    ok(await p.evaluate(() => RP.R.lost && RP.G.paused && !document.getElementById('glost').classList.contains('on')), 'the graphics go: the game waits, and says nothing yet');
    await p.waitForFunction(() => document.getElementById('glost').classList.contains('on'), null, { timeout: 20000 }).catch(() => {}); ok(await p.evaluate(() => { const r = document.getElementById('glostGo').getBoundingClientRect(); return document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2).id === 'glostGo' && r.bottom < innerHeight; }), 'not back after some seconds: Reload, where a thumb can reach it');
    await p.evaluate(() => cut.restoreContext()); await p.waitForFunction(() => !RP.R.lost && !document.getElementById('glost').classList.contains('on'), null, { timeout: 60000 }).catch(() => {}); ok(await p.evaluate(() => !document.getElementById('glost').classList.contains('on')), 'back after all: the page goes');
    await look(); const c = await look(); ok(a.every((v, i) => v > 20 && Math.abs(v - c[i]) < 12 + v * 0.08), 'and the picture is as it was', { a, c });
  },
  async mercy(b) {
    const p = await page(b), r = await p.evaluate(() => {
      const t = __RP__, G = RP.G, out = {}; RP._noDraw = true; RP.settings.difficulty = 'normal';
      const fall = () => { G.player.hp = 1; G.player.godT = 0; G.player.takeDamage(500, {}); t.step(200); document.getElementById('resRetry').click(); t.step(2); return +RP.Run.mercy().toFixed(2); };
      t.start('piazza'); t.step(2); out.first = RP.Run.mercy(); out.falls = [fall(), fall(), fall(), fall()]; RP.settings.difficulty = 'hard'; out.hard = RP.Run.mercy(); RP.settings.difficulty = 'normal';
      // the marksman of the second fight, at somebody standing still in the open: with the aim that fight asks for, and with his own
      const shots = acc => { t.start('piazza'); RP.G.mission.def.shooters = 0; const m = G.mission, P = G.player; m.step = 1; m.waveGuards = []; P.pos.set(0, 5, -20); P.pos.y = RP.W.ground(0, -20, 6).y; for (const g of G.guards) g.alive = false; G.guards.length = 0; m.def = Object.assign({}, m.def, { steps: m.def.steps.map(s => Object.assign({}, s, { check: () => false })) });
        const g = RP.AI.arrive('marksman', { x: 27.5, z: -36, y: 13 }, { post: true }); if (acc) g.ty = Object.assign({}, g.ty, { acc }); let n = 0, hit = 0; const f = RP.Combat.fire; RP.Combat.fire = function (who, o, d) { if (who === g) { n++; const c = P.pos.clone(); c.y += 1.2; const v = c.sub(o), k = v.dot(d); if (v.sub(d.clone().multiplyScalar(k)).length() < 0.5) hit++; } return f.apply(this, arguments); };
        const x = P.pos.x, z = P.pos.z; for (let i = 0; i < 60 * 240 && n < 40; i++) { P.hp = 100; P.pos.x = x; P.pos.z = z; t.step(1); } RP.Combat.fire = f; return { n, hit: +(hit / n).toFixed(2) }; };
      out.own = shots(0); out.eased = shots(0.35); return out;
    });
    ok(r.first === 1 && r.falls.join() === '0.8,0.6,0.4,0.4' && r.hard === 1, 'each fall in the same place helps, up to a point, and never on Hard', r);
    ok(r.own.n >= 20 && r.eased.n >= 20 && r.eased.hit < r.own.hit - 0.2, 'a mission that asks for a poorer marksman gets one', r);
  }
});
