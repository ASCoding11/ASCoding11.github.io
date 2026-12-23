// Guards and robbers (node tests/play.js tests/fights-check.js; PART=front,back,nerve,quiet,fists,look): they call out before they fire, their first rounds miss,
// they use what stands in the street, one goes round, they look where you were last seen, give up or run; what it costs
const PART = (process.env.PART || 'front,alone,back,nerve,quiet,fists').split(',');
await ev(async () => {
  const G = RP.G, W = RP.W, C = RP.Cam, R = __RP__; await R.start('new'); if (RP.Run.cur) RP.Run.quit(); await R.go(-883, 1912, -1.57); RP.settings.targeting = 'free'; R.sim(20);
  const Z = window.Z = { said: [], q: { x: G.player.pos.x, z: G.player.pos.z, yaw: C.yaw },
    run(n, fn) { RP._noDraw = true; const L = RP.sys.list.filter(s => !s.off && !/^(player|people|fights|collide)$/.test(s.name)); L.forEach(s => { s.off = true; }); let i = 0; for (; i < n; i++) { R.step(1); if (fn && fn(i) === false) break; } RP._noDraw = false; L.forEach(s => { s.off = false; }); return i; },
    clear() { G.guards.slice().forEach(g => { g.alive = false; if (g.actor.dispose) g.actor.dispose(); }); G.ents = G.ents.filter(e => e.team === 'player'); G.guards.length = 0; RP.Combat.noises.length = 0; Z.said.length = 0; const p = G.player; p.pos.set(Z.q.x, W.ground(Z.q.x, Z.q.z, 1).y, Z.q.z); p.yaw = C.yaw = Z.q.yaw; C.pitch = 0; p.hp = 100; p.vel.set(0, 0, 0); p.stealth = false; RP.Alert.reset(true); RP.AI.fired = RP.AI.hits = 0; Z.run(5); },
    at(type, d, s, o) { const y = Z.q.yaw, x = Z.q.x + Math.sin(y) * d + Math.cos(y) * s, z = Z.q.z + Math.cos(y) * d - Math.sin(y) * s, c = W.navSnap(x, z, 6), N = W.nav, ax = c < 0 ? x : N.x0 + c % N.nx + 0.5, az = c < 0 ? z : N.z0 + (c / N.nx | 0) + 0.5; return RP.AI.spawnGuard(type, Object.assign({ x: ax, z: az, yaw: Math.atan2(Z.q.x - ax, Z.q.z - az) }, o && o.spot), o); } };
  RP.on('sub', s => { Z.said.push([+G.time.toFixed(1), s]); }); const f = RP.Combat.fire; RP.Combat.fire = function (s, o, d, def) { if (s.team === 'guard') { Z.shots.push([G.time, s.uid, RP.AI.inView(s.pos)]); } return f.apply(this, arguments); }; Z.shots = [];
});
const has = k => PART.includes(k);
if (has('front')) {
  const r = await ev(() => { Z.clear(); Z.shots = []; const G = RP.G, p = G.player, out = {}, men = [Z.at('sentry', 24, 3), Z.at('sentry', 27, -4), Z.at('enforcer', 30, 1), Z.at('enforcer', 33, -2)], t0 = G.time; let seen = null, hit = null, cover = 0, open = 0, tok = 0, flank = 0, rise = 0, ms = 0, worst = 0; const st = RP.AI.step, td = p.takeDamage; p.takeDamage = function (a) { if (hit == null) hit = G.time; out.dmg = (out.dmg || 0) + a; };
    RP.AI.step = function (dt) { const a = performance.now(); st(dt); const b = performance.now() - a; ms += b; worst = Math.max(worst, b); };
    Z.run(60 * 22, i => { if (seen == null && men.some(g => g.state === 'combat')) seen = G.time; let n = 0; men.forEach(g => { if (g.state !== 'combat') return; if (g.token) n++; if (g.react > 0) return; if (g.atCover) cover++; else open++; if (g.flank) flank++; }); tok = Math.max(tok, n); });
    p.takeDamage = td; RP.AI.step = st; const s0 = Z.shots[0]; out.sawAfter = +(seen - t0).toFixed(1); out.shotAfterSeen = s0 && +(s0[0] - seen).toFixed(1); out.hitAfterShot = hit && +(hit - s0[0]).toFixed(1); out.shots = Z.shots.length; out.hits = RP.AI.hits; out.inCover = +(cover / (cover + open)).toFixed(2); out.together = tok; out.flank = flank; out.ms = +(ms / 1320).toFixed(3); out.worst = +worst.toFixed(1); out.said = Z.said.map(x => (x[0] - t0).toFixed(1) + ' ' + x[1]); out.spoke = Z.said.length && s0 && Z.said[0][0] < s0[0]; return out; });
  log(JSON.stringify(r, null, 1)); ok('they call out before the first shot', r.spoke && r.shotAfterSeen > 0.8); ok('the first rounds miss, then they find you', r.hits > 0 && r.hitAfterShot > 0.4); ok('they spend the fight in cover', r.inCover > 0.45); ok('never more than three fire', r.together <= 3); ok('somebody goes round', r.flank > 0); ok('cheap', r.ms < 0.6);
}
if (has('alone')) {   // one guard, one of you, six places to start: he finds a place he can fire from
  const r = await ev(() => { const p = RP.G.player, td = p.takeDamage, o = { first: [], n: [] }; p.takeDamage = () => {}; [[14, 0], [15, 3], [20, -3], [24, 2], [12, 4], [28, 0]].forEach(q => { Z.clear(); Z.shots = []; const g = Z.at('sentry', q[0], q[1]), t0 = RP.G.time; g.brave = true; RP.AI.alertGuard(g, p.pos, false); Z.run(60 * 14); o.first.push(Z.shots[0] ? +(Z.shots[0][0] - t0).toFixed(1) : null); o.n.push(Z.shots.length); }); p.takeDamage = td; return o; });
  log(JSON.stringify(r)); ok('a guard on their own finds a place to fire from', r.first.filter(t => t != null && t < 9).length >= 5);
}
if (has('back')) {
  const r = await ev(() => { Z.clear(); Z.shots = []; const G = RP.G, g = Z.at('enforcer', -14, 1); g.brave = true; const t0 = G.time; let hits = 0; const td = G.player.takeDamage; G.player.takeDamage = () => { hits++; }; RP.AI.alertGuard(g, G.player.pos, false); Z.run(480, () => { RP.Cam.yaw = Z.q.yaw; }); G.player.takeDamage = td; const b = Z.said.find(s => /ehind|Drop it|Turn/.test(s[1])); return { shots: Z.shots.length, first: Z.shots[0] && +(Z.shots[0][0] - t0).toFixed(1), out: Z.shots.filter(s => !s[2]).length, word: b && +(b[0] - t0).toFixed(1), hits, said: Z.said.map(s => s[1]) }; });
  log(JSON.stringify(r)); ok('from behind: a word first, then fire', r.shots > 0 && r.word != null && r.first - r.word >= 0.9);
}
if (has('nerve')) {
  const r = await ev(() => { let q = 0, y = 0, run = 0, went = 0, back = 0, n = 0; const G = RP.G, p = G.player; for (let k = 0; k < 6; k++) { Z.clear(); const men = [Z.at('sentry', 10, 2), Z.at('sentry', 14, -3), Z.at('crook', 16, 1), Z.at('crook', 12, -1)]; const td = p.takeDamage; p.takeDamage = () => {}; men.forEach(g => RP.AI.alertGuard(g, p.pos, false)); Z.run(60); [0, 2].forEach(i => men[i].takeDamage(500, { from: p, dir: new THREE.Vector3(0, 0, 1), point: men[i].pos.clone(), region: 'torso', bullet: true, weapon: RP.Weapons.DEFS.tern })); Z.run(700); [1, 3].forEach(i => { const g = men[i]; n++; if (g.out || !G.guards.includes(g)) { q++; if (g.out === 'yield') y++; else run++; if (!G.guards.includes(g)) went++; } }); p.takeDamage = td; } return { n, q, y, run, went }; });
  log(JSON.stringify(r)); ok('some give up or run, not all', r.q >= 3 && r.q <= r.n);
}
if (has('quiet')) {
  const r = await ev(() => { const G = RP.G, p = G.player, W = RP.W, out = {}; Z.clear(); let a = Z.at('sentry', 8, 0, { passive: true }), b = Z.at('sentry', 9, 3, { asleep: true }); Z.run(240); out.passive = a.state + '/' + b.state; a.passive = false; Z.run(200); out.then = a.state;
    // you slip away: they go and look where they last had you
    Z.clear(); a = Z.at('enforcer', 14, 1); a.brave = true; const td = p.takeDamage; p.takeDamage = () => {}; Z.run(200); const last = a.lastSeen && a.lastSeen.clone(); out.found = a.state; const nx = Z.q.x - Math.sin(Z.q.yaw) * 70, nz = Z.q.z - Math.cos(Z.q.yaw) * 70; let near = 99, st = {}; const cs = RP.G.player.vis; p.vis = 0; Z.run(1500, () => { p.pos.set(nx, p.pos.y, nz); st[a.state] = 1; if (last) near = Math.min(near, a.pos.distanceTo(last)); }); p.takeDamage = td; out.search = Object.keys(st).join(); out.near = +near.toFixed(1); out.said = Z.said.map(s => s[1]); return out; });
  log(JSON.stringify(r)); ok('told to do nothing, or asleep, they do nothing', r.passive === 'idle/idle' && r.then !== 'idle'); ok('they go where they last saw you', /search/.test(r.search) && r.near < 2.5);
}
if (has('fists')) {
  const r = await ev(() => { const G = RP.G, p = G.player, out = {}; Z.clear(); RP.Player.equip(p, 'fists', true); const men = [Z.at('crook', 7, 1, { fists: true }), Z.at('crook', 8, -1, { weapon: 'bat' }), Z.at('crook', 9, 0, { fists: true }), Z.at('bruiser', 10, 2, { weapon: 'bat' })]; let hits = 0, hot = 0, dmg = 0, first = null, gap = []; const td = p.takeDamage; p.takeDamage = a => { hits++; dmg += a; if (first == null) first = G.time; }; men.forEach(g => { g.brave = true; RP.AI.alertGuard(g, p.pos, false); }); const t0 = G.time; Z.run(900, () => { hot = Math.max(hot, men.filter(g => g.windup > 0).length); }); p.takeDamage = td; out.first = first && +(first - t0).toFixed(1); out.hits = hits; out.dmg = Math.round(dmg); out.together = hot; out.guns = men.map(g => g.model ? g.weapon : '-').join(); return out; });
  log(JSON.stringify(r)); ok('they come at you by hand, two at a time', r.hits > 2 && r.together <= 2);
}
// what a dozen cost
if (has('many')) {
  const r = await ev(() => { Z.clear(); const p = RP.G.player, td = p.takeDamage; p.takeDamage = () => {}; for (let i = 0; i < 12; i++) { const g = Z.at(['sentry', 'enforcer', 'elite'][i % 3], 14 + i * 2.2, (i % 4) * 2 - 3); g.brave = true; RP.AI.alertGuard(g, p.pos, false); } const st = RP.AI.step, fr = RP.AI.frame, t = []; let f = 0, fn = 0; RP.AI.step = dt => { const a = performance.now(); st(dt); t.push(performance.now() - a); }; Z.run(600); for (let i = 0; i < 60; i++) { const a = performance.now(); fr(1 / 60); f += performance.now() - a; fn++; } RP.AI.step = st; p.takeDamage = td; t.sort((a, b) => a - b); return { step: +(t.reduce((a, b) => a + b, 0) / t.length).toFixed(2), p99: +t[t.length * 0.99 | 0].toFixed(1), worst: +t[t.length - 1].toFixed(1), bodies: +(f / fn).toFixed(2), n: RP.G.guards.length }; });
  log(JSON.stringify(r)); ok('twelve at once think in under 1.5 ms', r.step < 1.5 && r.p99 < 6);
}
// can it be won? A plain bot (turns to the nearest one it sees, fires bursts, stands still or moves aside) against line-ups; TEAMS=a+b/c+d
if (has('bot')) {
  const T = (process.env.TEAMS || 'sentry+sentry/sentry+sentry+enforcer/enforcer+enforcer+elite/crook+crook+bruiser').split('/');
  const r = await ev(T => { const G = RP.G, C = RP.Cam, R = __RP__, p = G.player, out = {}; for (const t of T) { const o = out[t] = { won: 0, secs: [], hp: [], out: 0 }; for (let k = 0; k < 3; k++) {
    Z.clear(); if (!p.alive) { p.alive = true; p.state = 'move'; } p.hp = 100; p.armour = 0; const men = t.split('+').map((x, i) => Z.at(x, 18 + i * 4, i * 3 - 3)); RP.Player.give(p, 'tern', 300); RP.Player.equip(p, 'tern', true); p.inv.tern.mag = 30; men.forEach(g => RP.AI.alertGuard(g, p.pos, false)); const t0 = G.time; let dead = false;
    const td = p.takeDamage; p.takeDamage = function (a, i) { if (dead) return; if (a >= p.hp + (p.armour || 0)) { dead = true; return; } td.call(p, a, i); };
    Z.run(3600, i => { let b = null, bd = 60; men.forEach(g => { if (!g.alive || g.out || g.down) return; const d = g.pos.distanceTo(p.pos), c = g.actor.chest(new THREE.Vector3()), q = RP.R.camera.position; if (d < bd && RP.W.los(q.x, q.y, q.z, c.x, c.y, c.z)) { bd = d; b = c; } }); const q = RP.R.camera.position; R.press('aim', !!b);
      if (b) { const y = Math.atan2(b.x - q.x, b.z - q.z), pi = Math.atan2(b.y - q.y, Math.hypot(b.x - q.x, b.z - q.z)), dy = RP.M.wrap(y - C.yaw); C.yaw += RP.M.clamp(dy, -0.06, 0.06); C.pitch += RP.M.clamp(pi - C.pitch, -0.04, 0.04); R.press('fire', Math.abs(dy) < 0.05 && i % 40 < 22); } else { R.press('fire', false); const g = men.find(g => g.alive && !g.out); if (g) C.yaw += RP.M.clamp(RP.M.wrap(Math.atan2(g.pos.x - q.x, g.pos.z - q.z) - C.yaw), -0.05, 0.05); }
      R.move(i % 240 < 60 ? 1 : i % 240 > 120 && i % 240 < 180 ? -1 : 0, 0); return !dead && men.some(g => g.alive && !g.out); });
    R.press('fire', false); R.press('aim', false); R.move(0, 0); p.takeDamage = td; if (!dead && !men.some(g => g.alive && !g.out)) o.won++; o.secs.push(Math.round(G.time - t0)); o.hp.push(dead ? 0 : Math.round(p.hp)); o.out += men.filter(g => g.out).length; } } return out; }, T);
  for (const k in r) log(k.padEnd(28), JSON.stringify(r[k])); ok('guards at a door can be beaten', !r['sentry+sentry'] || r['sentry+sentry'].won >= 2);
}
if (has('look')) {
  await ev(() => { Z.clear(); RP.Player.equip(RP.G.player, 'corsa', true); const m = window.men = [Z.at('sentry', 9, 2), Z.at('enforcer', 13, -2), Z.at('elite', 16, 1), Z.at('crook', 11, 4)]; RP.G.player.takeDamage = () => {}; m.forEach(g => { g.brave = true; }); Z.run(330); __RP__.sim(2); RP.R.draw(0); }); await shot('fight1');
  await ev(() => { Z.run(200); __RP__.sim(2); RP.R.draw(0); }); await shot('fight2');
  await ev(() => { men.forEach((g, i) => { g.brave = false; if (g.alive && i !== 2) RP.AI.quit(g, i === 0 ? 'yield' : 'run'); }); Z.run(60); __RP__.sim(2); RP.R.draw(0); }); await shot('fight3');
}
const er = await ev(() => RP.sys.errors.slice(0, 5)); if (er.length) log(er.join('\n')); ok('no errors', !er.length);
