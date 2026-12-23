/*
 * Agent 00X's missions: `node e63334287a3deaa3/blacktie/tests/mission-check.js [part]`. Each part is a fault that was found
 * by playing and must not come back.
 *   checkpoint  a checkpoint belongs to one run of one mission, and a retry keeps the time, kills and "seen" it had
 *   road        cars arrive on the viaduct (not under it), climb the coast road at speed, and the tunnel floors are whole
 *   runs        Continue after a reload, best times on the mission list, silence while paused, Esc in Settings, old and
 *               broken saves, and a spare car when there is none in the chase
 *   stealth     somebody sneaking up behind a guard can take them down; walking up normally is noticed
 *   quiet       a suppressed shot kills somebody who has noticed nothing, and only a witness raises the alarm
 */
const { ok, page, run } = require('./lib');
run({
  async quiet(b) {
    const p = await page(b), r = await p.evaluate(() => {
      const t = window.__RP__, o = {}; RP._noDraw = true;
      // one shot at a guard of this type; `by` is a second guard 8 m off, looking at him ('sees') or away ('back')
      const shot = (type, region, supp, by, calm) => {
        t.start('villa'); const P = RP.G.player, G = RP.G.guards, g = G.filter(x => x.type === type)[0]; G.forEach(x => { if (x !== g) x.alive = false; });
        P.pos.set(-60, 60, -60); g.pos.set(-150, 16.5, -20); g.patrol = null; g.state = calm === false ? 'combat' : 'idle';
        let w = null; if (by) { w = G.filter(x => x !== g && x.type === 'sentry')[0]; w.alive = true; w.patrol = null; w.state = 'idle'; w.pos.set(-150, 16.5, -12); w.yaw = by === 'sees' ? Math.PI : 0; }
        const d = RP.Weapons.eff('corsa', supp ? { suppressor: true } : {});
        g.actor && g.takeDamage(d.dmg * (region === 'head' ? 3 : 1), { from: P, dir: new THREE.Vector3(0, 0, 1), point: g.pos.clone(), region: region, weapon: d, bullet: true, force: 1 });
        return [g.alive, w && w.state, RP.Alert.level];
      };
      const S = RP.settings; S.difficulty = 'hard';
      o.head = shot('sentry', 'head', true); o.chest = shot('sentry', 'torso', true); o.leg = shot('sentry', 'leg', true); o.loud = shot('sentry', 'head', false); o.awake = shot('sentry', 'head', true, null, false);
      o.plate = shot('elite', 'torso', true); o.elite = shot('elite', 'head', true); o.sees = shot('sentry', 'head', true, 'sees'); o.back = shot('sentry', 'head', true, 'back');
      // three quiet kills in a row leave the mission unseen; once the alarm is up, kills raise it as before
      t.start('villa'); for (let i = 0; i < 3; i++) RP.Alert.event('kill'); o.three = [RP.Alert.level, RP.G.mission.unseen]; RP.Alert.set(1); RP.Alert.event('kill'); RP.Alert.event('kill'); o.up = RP.Alert.level;
      const elites = d => { S.difficulty = d; t.start('villa'); return RP.G.guards.filter(g => g.type === 'elite').length; }; o.study = ['easy', 'normal', 'hard'].map(elites); return o;
    });
    ok(!r.head[0] && !r.chest[0] && !r.elite[0], 'a suppressed head or chest shot kills a guard who has noticed nothing', r);
    ok(r.leg[0] && r.plate[0] && r.loud[0] && r.awake[0], 'a leg, an armoured chest, a loud gun or a guard already fighting does not', r);
    ok(r.sees[1] === 'combat' && r.back[1] === 'idle' && r.back[2] === 0, 'only somebody who could see the kill reacts', r);
    ok(r.three[0] === 0 && r.three[1] === true && r.up === 2, 'kills nobody noticed keep the mission unseen', r); ok(r.study.join() === '0,0,1', 'the elite in the study is for Hard', r.study);
  },
  async checkpoint(b) {
    const p = await page(b), r = await p.evaluate(() => {
      const t = window.__RP__, R = RP.Run, o = {}, at = (x, y, z) => { const P = RP.G.player; P.pos.set(x, y, z); P.fallStart = y; };
      t.start('villa'); t.sim(120); at(-171, 20.4, 8); t.step(4); o.garden = [RP.G.mission.step, R.cp];
      t.start('piazza'); o.fresh = [R.cp, R.cpPos]; t.start('piazza', R.cp || 0); const q = RP.G.player.pos; o.where = [q.x, q.z, RP.G.mission.step];
      t.start('villa'); t.sim(120); at(-171, 20.4, 8); t.step(4); t.start('free'); t.start('free', R.cp || 0); t.step(30); o.free = [RP.G.mission.step, !!RP.G.objPos, RP.G.mission.def.steps.length];
      // results stay true through a retry
      t.start('villa'); RP.G.player.kills = 3; RP.G.player.shots = 10; RP.G.player.hits = 4; R.stats.takedowns = 2; RP.G.mission.unseen = false; RP.G.time = 100; at(-171, 20.4, 8); t.step(4); o.cp = R.cp;
      t.sim(60); t.start('villa', R.cp); const P = RP.G.player; o.kept = [Math.round(RP.G.time), P.kills, P.shots, P.hits, R.stats.takedowns, RP.G.mission.unseen];
      RP.save.done = {}; RP.G.mission.hasLedger = true; t.step(2); at(-178, 3, 84); t.step(4); o.over = RP.G.over; o.rec = RP.save.done.villa;
      t.start('villa', 0); o.again = [Math.round(RP.G.time), RP.G.player.kills, RP.G.mission.unseen, R.cp]; return o;
    });
    ok(r.garden[0] === 1 && r.garden[1] === 1, 'the garden is a checkpoint', r.garden); ok(r.fresh[0] === 0 && !r.fresh[1], 'a new mission forgets the last one’s checkpoint', r.fresh);
    ok(Math.hypot(r.where[0] - 0.5, r.where[1] - 11) < 1 && r.where[2] === 0, 'restarting Saint’s Square starts in the square', r.where); ok(r.free[0] === 0 && r.free[1], 'free roam keeps its objective', r.free);
    ok(JSON.stringify(r.kept) === '[100,3,10,4,2,false]', 'a retry keeps time, kills, shots, hits, takedowns and seen', r.kept);
    ok(r.over && r.rec && r.rec.best >= 100 && !r.rec.ghost, 'no false best time or Ghost after a retry', [r.over, r.rec]); ok(JSON.stringify(r.again) === '[0,0,true,0]', 'a fresh start is fresh', r.again);
  },
  async told(b) {
    // the radio's smoke is what the throw key throws; a tip that fits how you fell; the goal's marker keeps off the title
    const p = await page(b, { w: 844, h: 390, touch: true }), r = await p.evaluate(() => {
      const t = window.__RP__, o = {}, G = RP.G, mark = () => document.getElementById('objMark').classList.contains('on'); t.start('villa'); t.step(20); o.card = [document.getElementById('card').classList.contains('on'), mark()]; t.sim(400); o.after = [document.getElementById('card').classList.contains('on'), mark()];
      const n = k => G.player.inv[k].reserve; o.was = [n('smoke'), n('frag')]; window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyG', bubbles: true })); t.step(5); window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyG', bubbles: true })); t.step(40); o.now = [n('smoke'), n('frag')];
      o.tips = []; for (let i = 0; i < 4; i++) { t.start('chase'); t.step(5); G.player.godT = 0; G.player.graceT = 0; G.player.takeDamage(1e5, {}); t.step(200); o.tips.push(document.getElementById('resRows').innerText); } return o;
    });
    ok(r.card[0] && !r.card[1] && !r.after[0] && r.after[1], 'the marker waits for the title to go', r); ok(r.was[0] - r.now[0] === 1 && r.was[1] === r.now[1], 'smoke first in Lemon Light', r); ok(r.tips.every(s => s && !/bends|from the car/.test(s)), 'fell on foot: no driving tip', r.tips);
  },
  async road(b) {
    const p = await page(b), r = await p.evaluate(() => {
      const t = window.__RP__, W = RP.W, o = { hills: [] }; t.start('chase');
      const L = RP.map.driveLine, road = x => { for (let i = 1; i < L.length; i++) if (L[i][0] >= x && L[i - 1][0] < x) { const k = (x - L[i - 1][0]) / (L[i][0] - L[i - 1][0]), m = j => L[i - 1][j] + (L[i][j] - L[i - 1][j]) * k; return { x, z: m(1), y: m(2), yaw: Math.atan2(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1]) }; } };
      // the retry after the viaduct, and a chaser arriving on it
      const s = road(880), P = RP.G.player; P.pos.set(s.x, s.y, s.z); RP.Run.cp = 3; RP.Run.cpPos = P.pos.clone(); RP.Run.cpYaw = 0; t.start('chase', 3);
      const v = RP.Vehicles.list.filter(v => v.type === 'spider' && !v.traffic).sort((a, c) => Math.abs(a.pos.x - 880) - Math.abs(c.pos.x - 880))[0]; o.via = [v.pos.x, v.pos.y, s.y]; const c = RP.Vehicles.chaser(30); o.chaser = [c.pos.x, c.pos.y, road(c.pos.x).y];
      // up the hill at x 72 and 98, on the road, foot down
      [[62, 76], [90, 104]].forEach(h => { t.start('chase'); RP.Traffic.clear(); const a = road(h[0]), P = RP.G.player; P.pos.set(a.x, a.y, a.z); const c = RP.Vehicles.spawn('spider', a.x, a.z, a.yaw, '#8f1d22', a.y);
        t.sim(30); P.pos.copy(c.pos); RP.Vehicles.enter(P, c); t.sim(30); c.pos.set(a.x, a.y, a.z); c.yaw = a.yaw; c.v = 19; let slow = 99, n = 0; RP._noDraw = true; t.move(0, 1);
        for (; n < 150 && c.pos.x < h[1]; n++) { const w = road(c.pos.x + 9); let e = Math.atan2(w.x - c.pos.x, w.z - c.pos.z) - c.yaw; e = Math.atan2(Math.sin(e), Math.cos(e)); t.move(Math.max(-1, Math.min(1, -e * 3)), 1); t.step(1); slow = Math.min(slow, c.v); }
        RP._noDraw = false; o.hills.push([h[0], +c.pos.x.toFixed(1), +slow.toFixed(1), +c.hp.toFixed(1), n, P.vehicle === c]); t.move(0, 0); });
      // no holes in either lane, tunnels included (the bridge is a deck, not land)
      let worst = [0]; for (let x = 60; x < 1370; x += 0.5) { const a = road(x); if (!a) continue; for (const l of [-2.6, 0, 2.6]) { const X = x + Math.cos(a.yaw) * l, Z = a.z - Math.sin(a.yaw) * l, g = W.ground(X, Z, a.y + 1).y, d = a.y - g; if (d > worst[0]) worst = [+d.toFixed(2), +X.toFixed(1), +Z.toFixed(1)]; } } o.worst = worst; return o;
    });
    ok(Math.abs(r.via[1] - r.via[2]) < 1.5, 'after the viaduct the car waits on the road', r.via); ok(Math.abs(r.chaser[1] - r.chaser[2]) < 1.5, 'a chaser arrives on the road', r.chaser);
    r.hills.forEach(h => ok(h[1] > h[0] + 11 && h[2] > 13 && h[3] > 99, 'uphill at x ' + h[0] + ' without stopping or damage', h)); ok(r.worst[0] < 0.8, 'the road has no holes', r.worst);
  },
  async runs(b) {
    let p = await page(b, { init: () => { if (!sessionStorage.seen) { sessionStorage.seen = 1; localStorage.setItem('blacktie:save', JSON.stringify({ v: 1 })); } } });
    ok(await p.evaluate(() => JSON.stringify(RP.save.done) === '{}' && document.getElementById('btnGoOn').hidden), 'a save without missions loads, and there is nothing to continue');
    let r = await p.evaluate(() => {
      const t = window.__RP__, o = {}, $ = id => document.getElementById(id), shown = () => [...document.querySelectorAll('.screen:not([hidden])')].map(x => x.id).join(); RP.Audio.init(); const c = RP.Audio.ctx; const calls = []; c.suspend = () => { calls.push('off'); return Promise.resolve(); }; c.resume = () => { calls.push('on'); return Promise.resolve(); }; let st = 'running'; Object.defineProperty(c, 'state', { get: () => calls.length ? (calls[calls.length - 1] === 'off' ? 'suspended' : 'running') : st });
      RP.save.done.villa = { done: true, best: 125 }; $('btnPlay').click(); o.list = $('missionList').innerText;
      t.start('chase'); o.playing = c.state; const P = RP.G.player, car = RP.Vehicles.list.filter(v => v.type === 'spider' && !v.traffic).sort((a, c) => a.pos.distanceTo(P.pos) - c.pos.distanceTo(P.pos))[0], d = Math.atan2(car.pos.x - P.pos.x, car.pos.z - P.pos.z); o.facing = Math.abs(Math.atan2(Math.sin(d - P.yaw), Math.cos(d - P.yaw)));
      t.step(5); RP.emit('wantPause'); o.paused = [c.state, shown()]; $('pSettings').click(); t.press('pause', true); t.step(1); t.press('pause', false); t.step(1); o.esc = [shown(), RP.G.paused]; t.press('pause', true); t.step(1); t.press('pause', false); t.step(1); o.esc2 = [shown(), RP.G.paused, c.state];
      // no car anywhere near: one comes
      const L = RP.map.driveLine, a = L.filter(q => q[0] > 200)[0]; P.pos.set(a[0], a[2], a[1]); RP.G.mission.step = 1; RP.Traffic.clear(); RP.Traffic.on = false; RP.Vehicles.list.slice().forEach(v => RP.Vehicles.remove(v)); RP.G.guards = []; RP._noDraw = true; const near = () => RP.Vehicles.list.filter(v => !v.ai && !v.ty.water).map(v => [Math.round(v.pos.distanceTo(P.pos)), +Math.abs(v.pos.y - a[2]).toFixed(1)]); t.step(300); o.early = near().length; t.step(300); o.spare = near(); o.mark = !!RP.G.objPos && RP.G.mission.spare && RP.G.objPos.distanceTo(RP.G.mission.spare.pos) < 3; t.step(700); o.one = near().length; RP._noDraw = false;
      // and a mission left at a checkpoint
      t.start('villa'); RP.G.time = 80; const P2 = RP.G.player; P2.kills = 2; P2.pos.set(-171, 20.4, 8); t.step(4); o.cp = RP.Run.cp; return o; });
    ok(/Completed · Best 2:05/i.test(r.list), 'the list shows a best time without a reload', r.list.slice(0, 200)); ok(r.facing < 0.35, 'the coast road starts facing the car', r.facing);
    ok(r.playing !== 'suspended' && r.paused[0] === 'suspended' && r.paused[1] === 'pause', 'paused is silent', [r.playing, r.paused]); ok(r.esc[0] === 'pause' && r.esc[1], 'Esc in Settings goes back to the pause menu', r.esc); ok(r.esc2[0] === '' && !r.esc2[1] && r.esc2[2] === 'running', 'and again goes on, with sound', r.esc2);
    ok(r.early === 0 && r.spare.length === 1 && r.spare[0][0] < 70 && r.spare[0][1] < 6 && r.mark && r.one === 1, 'no car near in the chase: one comes, marked, and only one', [r.early, r.spare, r.mark, r.one]);
    await p.reload(); await p.waitForFunction('window.__ready', null, { timeout: 90000 });
    r = await p.evaluate(() => { const b = document.getElementById('btnGoOn'), o = { text: b.hidden ? '' : b.textContent, focus: document.activeElement === b }; b.click(); window.__RP__.step(2); const P = RP.G.player; o.at = [RP.G.mission.id, RP.G.mission.step, Math.round(P.pos.x), Math.round(P.pos.z), Math.round(RP.G.time), P.kills]; document.getElementById('pQuit').click(); document.getElementById('pYes').click(); o.gone = b.hidden; sessionStorage.setItem('blacktie:run', '{"v":1,"id":"villa","cp":9,"pos":"x"}'); return o; });
    ok(/Continue: Lemon Light/.test(r.text) && r.focus && JSON.stringify(r.at) === '["villa",1,-171,8,80,2]', 'after a reload, Continue goes on from the checkpoint', r); ok(r.gone, 'quitting forgets it');
    await p.reload(); await p.waitForFunction('window.__ready', null, { timeout: 90000 }); ok(await p.evaluate(() => { document.getElementById('btnGoOn').click(); return RP.G.mission.step === 0 && RP.G.mission.id === 'villa'; }), 'a broken note starts the mission from the beginning');
  },
  async stealth(b) {
    const p = await page(b), r = await p.evaluate(() => {
      const t = window.__RP__, go = (sneak, i, front) => {
        if (!i) { t.start('piazza'); } RP.G.guards.forEach(g => { g.alive = false; g.ghost = true; g.actor.root.visible = false; }); t.step(130); const P = RP.G.player, a = i * 0.785;
        const g = RP.AI.spawnGuard('sentry', { x: -8, z: 18, yaw: a }); g.yaw = a; const f = front ? -1 : 1; P.pos.set(-8 - Math.sin(a) * 4 * f, 2.6, 18 - Math.cos(a) * 4 * f); P.yaw = a; P.stealth = sneak; RP.Cam.reset(P); RP.Cam.yaw = a; let seen = 0, td = false;
        for (let n = 0, ready = -1; n < 420 && !td; n++) { P.hp = 100; RP.Cam.yaw = P.yaw = Math.atan2(g.pos.x - P.pos.x, g.pos.z - P.pos.z); g.yaw = a; t.move(0, g.pos.distanceTo(P.pos) > 1.25 ? 1 : 0); t.step(1); if (RP.Player.takedownTarget(P)) { if (ready < 0) ready = n; } if (ready >= 0 && n - ready >= 15) t.press('fire', true); if (P.state === 'takedown') td = true; if (g.aware > 0.7) { seen = 1; if (!sneak) break; } }
        t.press('fire', false); t.move(0, 0); return [td, seen, +g.pos.distanceTo(P.pos).toFixed(2)]; };
      const o = { sneak: [], walk: [], front: [] }; RP._noDraw = true; for (let i = 0; i < 8; i++) o.sneak.push(go(true, i)); for (let i = 0; i < 4; i++) o.walk.push(go(false, i)); for (let i = 0; i < 4; i++) o.front.push(go(true, i, true)); return o;
    });
    const n = r.sneak.filter(x => x[0]).length; ok(n >= 7, 'a quarter of a second late is still in time, sneaking up from behind: ' + n + ' of 8', r.sneak); ok(r.walk.every(x => x[1] && !x[0]), 'walking up without sneaking is noticed', r.walk); ok(r.front.every(x => x[1] && !x[0]), 'sneaking up from the front is seen', r.front);
  }
});
