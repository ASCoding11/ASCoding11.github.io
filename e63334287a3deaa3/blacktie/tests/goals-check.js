/*
 * Agent 00X's extra goals (js/goals.js): `node e63334287a3deaa3/blacktie/tests/goals-check.js [part]`. Every goal is earned,
 * and every one that can be broken is broken, by playing or through the game's own shots, blasts, cars and alarms.
 *   party   Lemon Light, on foot from the start with the game's own controls: past the guards to the guests, nobody the wiser
 *   villa   Lemon Light's other two; what a checkpoint, a retry and a reload remember
 *   piazza  Saint's Square, and a rifle fired before a checkpoint stays fired
 *   chase   Coast Road: the helicopter shot down with the car gun, a saloon taken from its crew and driven, no shots at all
 *   free, jobs   the rest
 *   saves   old and damaged saves; kept once earned; nobody without the Locker is told about looks
 *   looks   every goal and medal together give no look
 *   fit     the mission list, the pause screen (kept, lost, still possible) and the results, wrecks too, in both languages, at four sizes; the list by arrow keys
 * SHOTS=<folder> keeps pictures.
 */
const { ok, page, run } = require('./lib');
const HELP = () => {
  const t = window.__RP__, G = RP.G; RP._noDraw = true; localStorage.removeItem('blacktie:save'); RP.save = { v: 1, done: {} };
  window.Q = {
    has: (m, id) => RP.Goals.has(m, id), lines: [], said: s => Q.lines.filter(x => x.includes(s)).length,
    tap(a, n) { t.press(a, true); t.step(n || 2); t.press(a, false); t.step(2); },
    at(x, y, z) { const P = G.player; P.pos.set(x, y, z); P.fallStart = y; }, end() { const m = G.mission, S = m.def.steps; m.step = S.length - 1; if (S[m.step].enter) S[m.step].enter(m); },
    // walk to a place by the stick, sneaking or not, looking where you go; jump what stops you
    go(x, z, sneak) {
      const P = G.player; if (P.stealth !== !!sneak) Q.tap('stealth', 1); let was = P.pos.clone();
      for (let i = 0; i < 1500 && Math.hypot(P.pos.x - x, P.pos.z - z) > 0.5 && P.alive; i++) { RP.Cam.yaw = Math.atan2(x - P.pos.x, z - P.pos.z); t.move(0, 1); t.step(1); if (i % 90 === 89) { if (was.distanceTo(P.pos) < 0.6) Q.tap('jump'); was = P.pos.clone(); } } t.move(0, 0); t.step(5);
    },
    until(f, max) { for (let i = 0; i < max && !f(); i += 3) t.step(3); return f(); },
    // aim at a point (asked for afresh each frame) and pull the trigger until done() or the shots run out
    fire(at, done, shots) { RP.settings.targeting = 'free'; t.press('aim', true); t.step(30); for (let k = 0; k < shots && !done(); k++) { for (let i = 0; i < (k ? 4 : 15); i++) { const v = at(), q = RP.R.camera.position; RP.Cam.yaw = Math.atan2(v.x - q.x, v.z - q.z); RP.Cam.pitch = Math.atan2(v.y - q.y, Math.hypot(v.x - q.x, v.z - q.z)); t.step(1); } Q.tap('fire', 1); if (!at.cont) t.step(10); } t.press('aim', false); t.step(8); },
    head: g => () => g.actor.head(new THREE.Vector3()).add(new THREE.Vector3(0, 0.03, 0)),
    sees: g => { const P = G.player.pos; return g.alive && RP.W.los(P.x, P.y + 1.4, P.z, g.pos.x, g.pos.y + 1.6, g.pos.z) && g.pos.distanceTo(P) < 28; },
    wreck(v) { for (let i = 0; i < 99 && !v.dead; i++) v.box.onHit(null, null, { dmg: 60 }); },
    down: (g, info) => g.takeDamage(9999, Object.assign({ from: G.player, dir: new THREE.Vector3(0, 0, 1), point: g.pos.clone() }, info)),
    results() { t.step(80); return { title: document.getElementById('resTitle').textContent, goals: [...document.querySelectorAll('#resGoals .goal')].map(e => (e.classList.contains('on') ? '+' : e.classList.contains('off') ? 'x' : '-') + (e.querySelector('b') ? e.querySelector('b').textContent.toLowerCase() : '')).join() }; }
  };
  RP.on('toast', s => { if (/^Goal/.test(s)) Q.lines.push(s); });
};
const open = async (b, o) => { const p = await page(b, o); await p.evaluate(HELP); return p; };
const again = async p => { await p.reload({ timeout: 120000 }); await p.waitForFunction('window.__ready', null, { timeout: 90000 }); };
run({
  async party(b) {
    const p = await open(b); let r;
    // (three goes: the patrols wander, and a person would have a second try as well)
    for (let n = 0; n < 3; n++) { r = await p.evaluate(() => {
      const t = window.__RP__; RP.save.goals = undefined; t.start('villa'); const m = RP.G.mission, G = RP.G.guards, P = RP.G.player, gate = G[4], one = G[2], two = G[3], walk = G[6], snap = (g, n) => { if (Q.until(() => Q.sees(g) || !m.unseen, n) && m.unseen) Q.fire(Q.head(g), () => !g.alive, 4); };
      Q.go(-144.5, -11.5); Q.go(-146, -13, true); Q.until(() => one.speed > 0.5 && Math.sin(one.moveYaw) < -0.8 && one.pos.x < -158 && one.pos.x > -168, 6000); Q.go(-154, -9, true); Q.until(() => !m.unseen || Q.sees(gate) && [one, two].every(g => g.pos.distanceTo(gate.pos) > 17), 6000); snap(gate, 60);   // the service gate's man, in view from here and with nobody near enough to see him go down
      Q.go(-166, -3, true); snap(one, 1500); Q.go(-171, 3, true); Q.go(-172, 9, true); snap(two, 1500); const early = Q.has('villa', 'guests');
      Q.go(-180, 14, true); Q.go(-187, 20, true); Q.until(() => Math.sin(walk.moveYaw) > 0.8 && walk.pos.z > 54 && walk.pos.x < -166 && walk.speed > 0.5, 6000); Q.go(-187, 34, true); Q.go(-187, 46, true); Q.go(-183.6, 56.9, true); t.step(140);   // round the house behind the terrace's patrol
      return { early, got: Q.has('villa', 'guests'), unseen: m.unseen, step: m.step, time: Math.round(RP.G.time), said: Q.said('Goal earned: Stand'), saved: /guests/.test(localStorage.getItem('blacktie:save')) };
    }); console.log('party', JSON.stringify(r)); if (r.got) break; }
    ok(r.got && r.unseen && !r.early && r.step === 1, 'among the guests, unseen, before the ledger', r); ok(r.said >= 1 && r.saved, 'said once and saved at once', r);
    r = await p.evaluate(() => {
      const t = window.__RP__, o = {}, stand = f => { RP.save.goals = undefined; t.start('villa'); RP.G.guards.forEach(g => { g.alive = false; }); Q.at(-171, 20.4, 8); t.step(4); f(RP.G.mission); const c = RP.G.civilians[0]; c.state = 'idle'; for (let i = 0; i < 180; i++) { Q.at(c.pos.x + 1, c.pos.y, c.pos.z); t.step(1); } return Q.has('villa', 'guests'); };
      o.fine = stand(() => {}); o.seen = stand(m => { m.unseen = false; }); o.late = stand(m => { m.hasLedger = true; }); return o;
    });
    ok(r.fine && !r.seen && !r.late, 'not once seen, and not with the ledger already taken', r);
  },
  async villa(b) {
    const p = await open(b), r = await p.evaluate(() => {
      const t = window.__RP__, o = {}, V = RP.G, fin = () => { V.mission.hasLedger = true; Q.at(-177, 24.2, 21); t.step(3); Q.at(-178, 3.2, 84); t.step(3); return V.over; }, garden = () => { Q.at(-171, 20.4, 8); t.step(4); }, off = () => V.guards.forEach(g => { g.alive = false; });
      const fresh = () => { RP.save.goals = undefined; Q.lines = []; t.start('villa'); };
      // out again without a hand on anybody
      fresh(); garden(); off(); o.over = fin(); o.hands = Q.has('villa', 'hands'); o.res = Q.results();
      // one man down breaks it, once, in one line; kept through the checkpoint, the retry and the finish
      fresh(); Q.down(V.guards[0], { bullet: true, weapon: RP.Weapons.DEFS.corsa }); Q.down(V.guards[1], {}); o.lost = Q.said('Goal lost: Leave'); garden(); o.cp = RP.Run.cp; t.start('villa', RP.Run.cp); off(); fin(); o.mended = Q.has('villa', 'hands'); o.res2 = Q.results();
      // broken after the checkpoint, then tried again from it: whole again, because that part is played again
      fresh(); garden(); Q.down(V.guards[3], {}); t.start('villa', RP.Run.cp); off(); fin(); o.redo = Q.has('villa', 'hands');
      // the alarm for real: a loud shot, then out of sight until they give up
      fresh(); V.graceT = 0; RP.G.player.graceT = 0; garden(); const a = V.guards[3]; RP.Combat.noise(a.pos, 80, 'shot', V.player); Q.until(() => RP.Alert.level > 0, 240);   // (the first to hear it needs a second or two to call it in)
      o.up = RP.Alert.level; V.mission.reinforce = false; Q.at(-60, RP.W.ground(-60, 26, 60).y, 26); for (let i = 0; i < 400 && RP.Alert.level; i++) t.step(30); o.quiet = [RP.Alert.level, Math.round(V.time)]; o.notYet = Q.has('villa', 'lose'); fin(); o.lose = Q.has('villa', 'lose');
      // still ringing at the end: no. Never rung: no.
      fresh(); garden(); off(); RP.Alert.set(1); fin(); o.ringing = Q.has('villa', 'lose'); fresh(); garden(); off(); fin(); o.never = Q.has('villa', 'lose');
      // the alarm up at the checkpoint, and a retry that starts in the quiet: that is not losing them
      fresh(); Q.at(-150, 16.6, -10); RP.Alert.set(1); garden(); t.start('villa', RP.Run.cp); o.calm = RP.Alert.level; off(); fin(); o.cheat = Q.has('villa', 'lose');
      // lost before the checkpoint: that counts, retry or not
      fresh(); RP.Alert.set(1); t.step(2); RP.Alert.set(0); garden(); t.start('villa', RP.Run.cp); off(); fin(); o.fair = Q.has('villa', 'lose');
      // for the reload: a man down, then the checkpoint
      fresh(); RP.writeSave(); Q.down(V.guards[0], {}); garden(); return o;
    });
    console.log('villa', JSON.stringify(r)); ok(r.over && r.hands && r.res.goals === 'xlost,+new,-', 'nobody touched: earned at the finish and marked new', r.res); ok(r.lost === 1 && !r.mended && r.res2.goals === 'xlost,xlost,-', 'a guard down breaks it, said once, and a checkpoint retry does not mend it', r); ok(r.redo, 'broken after the checkpoint: the retry plays that part again');
    ok(r.up > 0 && r.quiet[0] === 0 && !r.notYet && r.lose, 'alarm raised by a shot, lost by hiding, earned on leaving', r); ok(!r.ringing && !r.never && r.calm === 0 && !r.cheat && r.fair, 'not while it rings, not if it never rang, not by a retry in the quiet', r);
    await again(p); const q = await p.evaluate(H => { const t = window.__RP__; document.getElementById('btnGoOn').click(); t.step(2); const o = [RP.G.mission.step]; RP.G.guards.forEach(g => { g.alive = false; }); RP.G.mission.hasLedger = true; RP.G.player.pos.set(-177, 24.2, 21); t.step(3); RP.G.player.pos.set(-178, 3.2, 84); t.step(3); o.push(RP.G.over, RP.Goals.has('villa', 'hands')); return o; });
    ok(q[0] === 1 && q[1] && !q[2], 'nor does a reload', q);
    // a checkpoint kept from before the goals, or a damaged one, has nothing to vouch for the "without" goals
    for (const g of ['none', 'x', 5, { lost: 'hands' }]) { await p.evaluate(g => { RP.save.goals = undefined; RP.writeSave(); const c = { time: 50, takedowns: 0, kills: 0, shots: 0, hits: 0, unseen: true }; if (g !== 'none') c.goals = g; sessionStorage.setItem('blacktie:run', JSON.stringify({ v: 1, id: 'villa', cp: 1, pos: [-171, 20.4, 8], yaw: 0, s: c })); }, g); await again(p); const k = await p.evaluate(() => { const t = window.__RP__; document.getElementById('btnGoOn').click(); RP.G.guards.forEach(g => { g.alive = false; }); RP.G.mission.hasLedger = true; RP.G.player.pos.set(-177, 24.2, 21); t.step(3); RP.G.player.pos.set(-178, 3.2, 84); t.step(3); return [RP.G.over, RP.Goals.has('villa', 'hands')]; }); ok(k[0] && !k[1], 'a checkpoint that remembers ' + JSON.stringify(g), k); }
  },
  async piazza(b) {
    const p = await open(b), r = await p.evaluate(() => {
      const t = window.__RP__, o = {}, V = RP.G, S = id => Q.has('piazza', id), calm = () => V.guards.forEach(g => { g.stagger = 1e9; g.fireCd = 1e9; g.nadeT = 1e9; }), W = RP.Weapons.DEFS;
      const fresh = () => { RP.save.goals = undefined; Q.lines = []; t.start('piazza'); V.player.godT = 1e9; Q.at(0.5, 5.2, -4); t.step(3); calm(); }, men = () => { for (let i = 0; i < 200 && V.mission.next; i++) t.step(5); }, wave = () => { men(); const n = V.mission.step; for (let i = 0; i < 4 && V.mission.step === n; i++) { V.guards.forEach(g => { if (g.alive) g.takeDamage(9999, {}); }); t.step(3); } calm(); }, done = () => { V.guards.forEach(g => { g.alive = false; }); Q.end(); Q.at(30, 13.1, -20); t.step(260); return V.over; };
      const gun = id => { RP.Player.equip(V.player, id, true); t.step(40); Q.tap('fire', 3); t.step(10); };
      fresh(); gun('corsa'); o.shots = V.player.shots; wave(); wave(); wave(); o.over = done(); o.pistol = S('pistol');
      fresh(); gun('corsa'); gun('tern'); gun('tern'); o.lost = Q.said('Goal lost: Fire'); wave(); o.cp = RP.Run.cp; t.start('piazza', RP.Run.cp); done(); o.mended = S('pistol');
      fresh(); wave(); gun('breaker'); t.start('piazza', RP.Run.cp); done(); o.redo = S('pistol');
      // a real grenade between two men, then one at a man on his own, then two men with one each
      const pair = (d, n) => { fresh(); const L = V.guards.filter(g => g.alive); L.forEach((g, i) => { g.pos.set(i < 2 ? -1 + i * d : 40, i < 2 ? 5 : 60, -24); g.hp = 100; g.armour = 0; }); for (let i = 0; i < n; i++) RP.Combat.throwProj('frag', V.player, new THREE.Vector3(i ? -1 + d : n > 1 ? -1 : -1 + d / 2, 5.6, -24), new THREE.Vector3(0, 0, 0), Object.assign({}, W.frag, { fuse: 0.5 + i * 0.5 })); t.step(80); return S('nade'); };
      o.two = pair(4, 1); o.one = pair(16, 1); o.each = pair(16, 2);
      // by hand: the game's own punches at tired men, out in the open (some of them come in by an alley, with a wall beside them); bullets don't count, and what is done by the checkpoint is remembered
      const punch = () => { const P = V.player, g = V.guards.filter(g => g.alive)[0]; g.hp = 5; g.armour = 0; g.pos.set(-1, 5, -24); RP.Player.equip(P, 'fists', true); t.step(30); for (let i = 0; i < 40 && g.alive; i++) { P.pos.set(g.pos.x, g.pos.y, g.pos.z + 1); P.yaw = RP.Cam.yaw = Math.PI; t.press('fire', i % 2 === 0); t.step(6); } t.press('fire', false); return !g.alive; };
      fresh(); V.guards.slice(0, 4).forEach(g => Q.down(g, { bullet: true, weapon: W.corsa })); o.shot = S('close');
      fresh(); o.fists = [punch(), punch()]; o.notTwo = S('close'); wave(); t.start('piazza', RP.Run.cp); V.player.godT = 1e9; men(); calm(); o.fists.push(punch()); o.close = S('close'); return o;
    });
    console.log('piazza', JSON.stringify(r)); ok(r.shots > 0 && r.over && r.pistol, 'only a pistol fired', r); ok(r.lost === 1 && r.cp > 0 && !r.mended && r.redo, 'a rifle fired breaks it, said once, for good once past a checkpoint', r);
    ok(r.two && !r.one && !r.each, 'two men with one grenade: not one, and not one each', r); ok(!r.shot && r.fists.every(Boolean) && !r.notTwo && r.close, 'three men by hand, over a retry', r);
  },
  async chase(b) {
    const p = await open(b), r = await p.evaluate(() => {
      const t = window.__RP__, o = {}, V = RP.G, S = id => Q.has('chase', id), fresh = () => { RP.save.goals = undefined; Q.lines = []; t.start('chase'); V.player.godT = 1e9; V.player.hp = 100; RP.Traffic.on = false; RP.Traffic.clear(); }, out = () => { Q.end(); Q.at(1360, 0, 200); t.step(3); return V.over; }, L = RP.map.driveLine, i = L.findIndex(a => a[0] > 200), a = L[i];
      fresh(); o.over = out(); o.hush = S('hush'); o.res = Q.results(); fresh(); RP.Player.equip(V.player, 'corsa', true); t.step(40); Q.tap('fire', 3); t.step(5); o.lost = Q.said('Goal lost: Reach'); out(); o.broken = S('hush');
      // the helicopter, called in by the alarm and shot down with the SMG
      fresh(); Q.at(a[0], a[2], a[1]); const P = V.player; P.inv.vespa.reserve = 1e4; RP.Player.equip(P, 'vespa', true); V.mission.step = 0; Q.until(() => { RP.Alert.set(4); RP.Alert.seen(P.pos); return RP.Heli.h && RP.Heli.h.state === 'orbit'; }, 4000); const h = RP.Heli.h; o.heli = !!h && !S('heli');
      RP.settings.targeting = 'free'; t.press('aim', true); for (let n = 0; n < 6000 && !S('heli'); n++) { const c = h.pos, q = RP.R.camera.position; RP.Cam.yaw = Math.atan2(c.x - q.x, c.z - q.z); RP.Cam.pitch = Math.atan2(c.y - q.y, Math.hypot(c.x - q.x, c.z - q.z)); t.press('fire', true); t.step(1); RP.Alert.set(4); RP.Alert.seen(P.pos); P.pos.set(a[0], P.pos.y, a[1]); } t.press('fire', false); t.press('aim', false); o.shotDown = S('heli') && P.shots;
      // a saloon pulls up for a man on foot, its crew get out, and it is there for the taking
      fresh(); const Z = V.player; Q.at(a[0], a[2], a[1]); V.mission.step = 0; const c = RP.Vehicles.chaser(45); Q.until(() => c.ai.out, 2400); o.out = c.ai.out; t.step(60); V.guards.forEach(g => { if (g.alive) g.takeDamage(9999, {}); }); o.hp = Math.round(c.hp);
      const s = Math.sin(c.yaw), k = Math.cos(c.yaw), d = c.ty.wid / 2 + 0.7; Z.pos.set(c.pos.x + k * d, c.pos.y, c.pos.z - s * d); t.step(20); Q.tap('interact'); o.in = Z.vehicle === c; for (o.climb = 0; RP.G.time < Z.busyT && o.climb < 90; o.climb++) t.step(1); const x0 = c.pos.clone(), R = RP.Pursuit.road(); for (let n = 0; n < 120; n++) { const q = R.at(R.where(c.pos, null, {}).s + 9, 0, {}); t.move(-RP.M.clamp(RP.M.wrap(Math.atan2(q.x - c.pos.x, q.z - c.pos.z) - c.yaw) * 2.5, -1, 1), 1); t.step(1); } t.move(0, 0); o.drives = [Math.round(c.v), Math.round(c.pos.distanceTo(x0))]; o.early = S('saloon');
      const town = v => { v.pos.set(1450, 20.2, -56); v.v = 0; t.step(3); return S('saloon'); }; V.mission.step = 3; o.saloon = town(c); fresh(); const sp = RP.Vehicles.spawn('spider', a[0], a[1], 0, null, a[2]); Q.at(a[0], a[2], a[1]); t.step(30); RP.Vehicles.enter(V.player, sp); V.mission.step = 3; o.spider = town(sp);
      // not while the crew is still in it
      fresh(); Q.at(a[0], a[2], a[1]); const w = RP.Vehicles.chaser(45); w.pos.copy(V.player.pos).add(new THREE.Vector3(1.6, 0, 0)); o.crewed = RP.Vehicles.near(V.player) === w; return o;
    });
    console.log('chase', JSON.stringify(r)); ok(r.over && r.hush && r.res.goals === '+new,-,xlost', 'to sea without a shot', r.res); ok(r.lost === 1 && !r.broken, 'one shot breaks it', r); ok(r.heli && r.shotDown > 20, 'the helicopter comes, and falls to the SMG', r);
    ok(r.out && r.in && r.hp > 0 && r.climb < 70 && r.drives[0] > 8 && r.drives[1] > 8, 'a saloon can be taken from its crew, and drives', r); ok(!r.early && r.saloon && !r.spider && !r.crewed, 'into the town in it; a Spider does not count, nor can a full one be taken', r);
  },
  async free(b) {
    const p = await open(b), r = await p.evaluate(() => {
      const t = window.__RP__, o = {}, V = RP.G, S = id => Q.has('free', id), D = RP.Weapons.DEFS, fresh = () => { RP.save.goals = undefined; Q.lines = []; t.start('free'); V.player.godT = 1e9; t.step(30); }, villa = () => V.mission.bounty.filter(g => g.post.x < -125);
      fresh(); const far = V.guards.filter(g => g.post.x > -125), gun = id => ({ bullet: true, weapon: D[id] }); [gun('corsa'), gun('bastion'), gun('vespa'), { melee: true, weapon: D.tern }, { explosion: true }, gun('gale')].forEach((k, i) => Q.down(far[i], k)); o.five = S('kinds'); Q.down(far[6], gun('longreach')); o.kinds = S('kinds');
      // the villa, by the game's own takedown (what a hand on the shoulder from behind calls)
      fresh(); o.men = villa().length; villa().forEach((g, i, L) => { if (i === L.length - 1) o.three = S('villa'); RP.AI.takenDown(g, V.player); }); o.villa = S('villa'); fresh(); villa().forEach((g, i) => { RP.AI.takenDown(g, V.player); if (i === 1) { RP.Alert.set(1); RP.Alert.set(0); } }); o.alarm = S('villa'); o.lost = Q.said('Goal lost: Clear');
      fresh(); RP.Alert.set(2); RP.Alert.set(0); villa().forEach(g => RP.AI.takenDown(g, V.player)); o.before = S('villa'); return o;
    });
    console.log('free', JSON.stringify(r)); ok(!r.five && r.kinds, 'six kinds of weapon (two pistols are one kind)', r); ok(r.men === 4 && !r.three && r.villa && !r.alarm && r.lost === 1 && r.before, 'the villa’s four, without an alarm in between', r);
  },
  async jobs(b) {
    const p = await open(b), r = await p.evaluate(() => {
      const t = window.__RP__, o = {}, V = RP.G, clear = () => { RP.save.goals = undefined; Q.lines = []; };
      // the High Road: a wall at speed dents the car
      const road = dent => { clear(); t.start('job-high'); RP.Traffic.on = false; RP.Traffic.clear(); t.step(30); const P = V.player, v = RP.Vehicles.near(P); RP.Vehicles.enter(P, v); t.step(5); const m = V.mission; if (dent) { v.yaw += 1.2; t.move(0, 1); for (let i = 0; i < 400 && v.hp >= 100; i++) t.step(1); t.move(0, 0); o.hp = +v.hp.toFixed(1); } else { t.move(0, 1); t.step(60); t.move(0, 0); } t.step(5); for (let i = 0; i < 40 && !V.over; i++) { const g = m.gates[m.gi]; v.pos.set(g.x, g.y, g.z); v.v = 0; t.step(2); } return [V.over, Q.has('job-high', 'dent')]; };
      o.clean = road(false); o.dent = road(true); o.lost = Q.said('Goal lost: Finish');
      const hold = take => { clear(); t.start('job-hold'); const m = V.mission; V.player.godT = 1e9; for (let w = 0; w < 3; w++) { Q.until(() => m.men, 1500); V.guards.forEach(g => { if (g.alive) g.takeDamage(999, {}); }); t.step(3); if (w === take) { const P = V.player, k = m.kit.filter(k => k && k.kind === (P.armour < 100 ? 'armour' : 'health'))[0] || m.kit.filter(k => k && k.kind === 'health')[0]; P.hp = 40; P.pos.copy(k.g.position); t.step(4); } if (w === 1) o.two = Q.has('job-hold', 'bare'); } return Q.has('job-hold', 'bare'); };
      o.bare = hold(-1); o.took = hold(1); o.lost2 = Q.said('Goal lost: Hold');
      const cases = alarm => { clear(); t.start('job-cases'); V.guards.forEach(g => { g.alive = false; }); const m = V.mission; m.cases.forEach((c, i) => { Q.at(c.x, c.y, c.z); t.step(3); if (alarm && !i) RP.Alert.set(1); }); return [m.got, Q.has('job-cases', 'quiet')]; };
      o.quiet = cases(false); o.loud = cases(true); return o;
    });
    console.log('jobs', JSON.stringify(r)); ok(r.clean.every(Boolean) && r.dent[0] && !r.dent[1] && r.hp < 100 && r.lost === 1, 'the High Road without a dent', r); ok(!r.two && r.bare && !r.took && r.lost2 === 1, 'three waves on nothing but your own', r); ok(r.quiet[0] === 3 && r.quiet[1] && r.loud[0] === 3 && !r.loud[1], 'three cases without an alarm', r);
  },
  async saves(b) {
    const p = await open(b, { init: () => { try { if (!sessionStorage.seen) { sessionStorage.seen = 1; localStorage.setItem('blacktie:save', JSON.stringify({ v: 1, done: { villa: { done: true, best: 300, ghost: true } }, extra: 7 })); } } catch (e) {} } });
    for (const g of [undefined, null, 'x', [], ['villa'], { villa: 'hands' }, { villa: [5, null] }, { villa: { hands: 1 } }, { nowhere: ['hands'] }]) {
      await p.evaluate(g => localStorage.setItem('blacktie:save', JSON.stringify({ v: 1, done: { villa: { done: true, best: 300, ghost: true } }, extra: 7, goals: g })), g); await again(p);
      const r = await p.evaluate(() => { const t = window.__RP__, none = !document.querySelector('.goal.on'); t.start('villa'); RP.G.guards.forEach(g => { g.alive = false; }); RP.G.mission.step = 2; RP.G.player.pos.set(-178, 3.2, 84); t.step(80); const s = JSON.parse(localStorage.getItem('blacktie:save')); return { none, over: RP.G.over, got: RP.Goals.has('villa', 'hands'), extra: s.extra, ghost: s.done.villa.ghost, stored: s.goals.villa.includes('hands') }; });
      ok(r.none && r.over && r.got && r.stored && r.extra === 7 && r.ghost, 'a save with goals: ' + JSON.stringify(g), r);
    }
    await again(p); const r = await p.evaluate(() => {
      const t = window.__RP__, o = { on: document.querySelectorAll('.goal.on').length, lines: [] }; RP.on('toast', s => { if (/^Goal/.test(s)) o.lines.push(s); });
      t.start('villa'); RP.G.guards[0].takeDamage(999, {}); RP.G.guards.forEach(g => { g.alive = false; }); RP.G.mission.step = 2; RP.G.player.pos.set(-178, 3.2, 84); t.step(80); o.kept = [...document.querySelectorAll('#resGoals .goal')].map(e => e.className + (e.querySelector('b') ? ' new' : '')); o.words = document.getElementById('missions').textContent + document.getElementById('results').textContent; o.locker = !!document.getElementById('btnLocker'); return o;
    });
    ok(r.on === 1 && !r.lines.length && r.kept[1] === 'goal on', 'kept after a reload, and a later run that breaks it says nothing and takes nothing', r); ok(!r.locker && !/locker|\blooks?\b/i.test(r.words), 'no word of looks to somebody who can’t see the Locker');
  },
  // the total on the title and the missions page: read from the save, never written to it
  async total(b) {
    const p = await open(b, { w: 390, h: 844, touch: true }), r = await p.evaluate(() => {
      const $ = id => document.getElementById(id), out = [], all = () => { let n = 0; for (const m in RP.Goals.list) n += RP.Goals.list[m].length; return n + 3 * RP.missions.order.filter(i => RP.missions.list[i].job).length; };
      const see = () => { RP.showScreen('title'); $('btnPlay').click(); return [RP.Goals.total(), $('tally').textContent]; };
      RP.save.goals = {}; RP.save.done = {}; out.push(see()); const m = Object.keys(RP.Goals.list)[0], j = RP.missions.list[RP.missions.order.filter(i => RP.missions.list[i].job && !RP.missions.list[i].more)[0]];
      RP.save.goals[m] = [RP.Goals.list[m][0].id, 'nonsense']; RP.save.done[j.id] = { done: true, best: j.medals[1] }; const was = JSON.stringify(RP.save); out.push(see()); out.push([all(), JSON.stringify(RP.save) === was]);
      RP.save.done[j.id] = { done: true }; RP.save.goals[m] = 'broken'; out.push(see()); return out;
    });
    ok(r[0][0][0] === 0 && r[0][0][1] === r[2][0], 'nothing yet, of every goal and three medals a job', r); ok(r[1][0][0] === 3 && r[1][1] === 'Goals and medals: 3 of ' + r[2][0], 'one goal and a silver medal make three', r[1]); ok(r[2][1], 'the save is only read', r[2]); ok(r[3][0][0] === 0, 'a damaged save counts as nothing', r[3]);
  },
  async looks(b) {
    const p = await open(b), r = await p.evaluate(() => { const K = RP.Locker.kit, L = RP.Goals.list; RP.save.goals = {}; Object.keys(L).forEach(k => { RP.save.goals[k] = L[k].map(g => g.id); }); RP.save.done = { 'job-sprint': { done: true, best: 1 }, 'job-high': { done: true, best: 1 }, 'job-launch': { done: true, best: 1 } }; K.sync(); return { e: K.state().e, n: (K.cfg.earned || []).length }; });
    ok(!r.e.length && !r.n, 'every goal and medal gives no look', r);
  },
  async fit(b) {
    for (const lang of ['en', 'es']) for (const [w, h, touch] of [[1366, 768, 0], [844, 390, 1], [667, 375, 1], [390, 844, 1]]) {
      const p = await open(b, { w, h, touch, init: `localStorage.setItem('lang:v1','${lang}')` }), at = `${w}x${h} ${lang}: `, shot = async n => { if (process.env.SHOTS) await p.screenshot({ path: `${process.env.SHOTS}/goals-${n}-${w}-${lang}.png`, timeout: 120000 }); };
      const read = () => p.evaluate(() => { const S = document.querySelector('.screen:not([hidden])'), out = [], c = S.querySelector('.card'); S.querySelectorAll('.goal,.goal *,.ghead,.row .btn,.menu .btn').forEach(e => { const q = e.getBoundingClientRect(); if (!q.width) return; const k = (e.closest('.mcard') || c).getBoundingClientRect(); if (q.left < k.left || q.right > k.right + 0.5 || e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).display !== 'inline') out.push(e.textContent.slice(0, 30)); }); if (c && c.scrollHeight > c.clientHeight + 1) out.push('scrolls by ' + (c.scrollHeight - c.clientHeight)); return out; });
      await p.evaluate(() => { RP.save.goals = { villa: ['guests'], piazza: ['pistol', 'nade', 'close'] }; RP.save.done = { villa: { done: true, best: 125, ghost: true } }; document.getElementById('btnPlay').click(); }); let r = await read(); ok(!r.length, at + 'the list', r); await shot('list');
      // down the list with the arrows (a gamepad moves the same way): every card's goals come into view, whole
      r = await p.evaluate(() => { const L = document.getElementById('missionList'), f = L.getBoundingClientRect(), miss = [], all = [...L.querySelectorAll('.mcard')]; all[0].focus(); all.forEach((c, i) => { if (i) document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { code: 'ArrowDown', bubbles: true, cancelable: true })); if (document.activeElement !== c) miss.push('focus ' + i); const g = c.querySelector('.goals'); if (g) { const q = g.getBoundingClientRect(); if (q.top < f.top - 1 || q.bottom > f.bottom + 1) miss.push(c.dataset.m + ' ' + Math.round(q.top - f.top) + ' ' + Math.round(q.bottom - f.bottom)); } }); return miss; }); ok(!r.length, at + 'every goal can be read without a pointer', r);
      // the pause screen: one kept, one lost, one still possible; then the other missions and a job
      await p.evaluate(() => { const t = window.__RP__; t.start('villa'); t.step(20); Q.down(RP.G.guards[0], {}); t.step(5); RP.emit('wantPause'); }); r = await read(); ok(!r.length, at + 'paused', r); await shot('pause');
      r = await p.evaluate(() => [...document.querySelectorAll('#pGoals .goal')].map(e => e.querySelector('i').textContent + e.querySelector('b').textContent).join()); ok(r === (lang === 'es' ? '✓Cumplida,✕Perdida,Posible' : '✓Achieved,✕Lost,Possible'), at + 'each says how it stands', r);
      for (const id of ['piazza', 'chase', 'tail', 'door', 'free', 'job-hold']) { await p.evaluate(id => { const t = window.__RP__; t.start(id); t.step(5); RP.emit('wantPause'); }, id); r = await read(); ok(!r.length, at + 'paused in ' + id, r); if (id === 'chase') await shot('pause-chase'); }
      // wrecks: the reason, and the goals under it or beside it; and a medal with them
      await p.evaluate(() => { const t = window.__RP__; t.start('job-high'); t.step(40); const v = RP.Vehicles.near(RP.G.player); RP.Vehicles.enter(RP.G.player, v); t.step(60); Q.wreck(v); t.step(200); }); r = await read(); const w1 = await p.evaluate(() => [document.getElementById('resTitle').textContent, document.querySelector('#resGoals .goal').className, RP.G.over, RP.Goals.has('job-high', 'dent')]);
      ok(!r.length && w1[2] && !w1[3] && /off/.test(w1[1]) && w1[0] === (lang === 'es' ? 'Auto destrozado' : 'Car wrecked'), at + 'car wrecked: the goal is lost with it', [r, w1]); await shot('wreck-car');
      await p.evaluate(() => { const t = window.__RP__; t.start('job-cases'); RP.G.guards.forEach(g => { g.alive = false; }); const m = RP.G.mission; m.cases.forEach(c => { Q.at(c.x, c.y, c.z); t.step(3); }); RP.save.goals = undefined; const v = RP.Vehicles.list.filter(v => v.ty.water)[0]; Q.wreck(v); t.step(300); }); r = await read(); const w2 = await p.evaluate(() => [document.getElementById('resTitle').textContent, RP.G.over]); ok(!r.length && w2[1] && w2[0] === (lang === 'es' ? 'Lancha destrozada' : 'Launch wrecked'), at + 'launch wrecked', [r, w2]); await shot('wreck-launch');
      await p.evaluate(() => { const t = window.__RP__; t.start('job-high'); RP.Traffic.on = false; RP.Traffic.clear(); t.step(40); const m = RP.G.mission, v = RP.Vehicles.near(RP.G.player); RP.Vehicles.enter(RP.G.player, v); t.step(60 * 50); for (let i = 0; i < 40 && !RP.G.over; i++) { const g = m.gates[m.gi]; v.pos.set(g.x, g.y, g.z); v.v = 0; t.step(2); } t.step(80); }); r = await read(); ok(!r.length && await p.evaluate(() => RP.G.over && document.getElementById('resRows').children.length === 3), at + 'a job done, with its medal', r); await shot('job');
      await p.evaluate(() => { const t = window.__RP__; t.start('villa'); RP.G.mission.step = 2; RP.G.player.pos.set(-178, 3.2, 84); t.step(80); }); r = await read(); ok(!r.length, at + 'mission complete', r); await shot('won');
      await p.evaluate(() => { const t = window.__RP__; t.start('piazza'); RP.emit('playerDead'); t.step(180); }); r = await read(); ok(!r.length, at + 'mission failed', r); await shot('lost');
      await p.context().close();
    }
  }
});
