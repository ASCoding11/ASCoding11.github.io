// Without shooting (node tests/play.js tests/hands-check.js; PART=hold,near,noise,look): a gun held on somebody, tying, taking a gun, throwing down, coin and whistle, the bag
const PART = (process.env.PART || 'hold,near,noise').split(','), has = k => PART.includes(k);
await ev(async () => {
  const G = RP.G, W = RP.W, C = RP.Cam, R = __RP__; await R.start('new'); if (RP.Run.cur) RP.Run.quit(); await R.go(-883, 1912, -1.57); RP.settings.targeting = 'free'; R.sim(20); const q = { x: G.player.pos.x, z: G.player.pos.z, yaw: C.yaw };
  window.Y = { said: [], q, run(n, fn) { RP._noDraw = true; const L = RP.sys.list.filter(s => !s.off && !/^(player|people|fights|collide|use)$/.test(s.name)); L.forEach(s => { s.off = true; }); for (let i = 0; i < n; i++) { R.step(1); if (fn && fn(i) === false) break; } RP._noDraw = false; L.forEach(s => { s.off = false; }); },
    clear(gun) { G.guards.slice().forEach(g => { g.alive = false; g.actor.dispose && g.actor.dispose(); }); G.ents = G.ents.filter(e => e.team === 'player'); G.guards.length = 0; RP.Combat.noises.length = 0; Y.said.length = 0; const p = G.player; ['aim', 'fire', 'interact', 'melee', 'throw'].forEach(a => R.press(a, false)); p.pos.set(q.x, W.ground(q.x, q.z, 1).y, q.z); p.yaw = C.yaw = q.yaw; C.pitch = 0; p.hp = 100; p.vel.set(0, 0, 0); p.speed = 0; p.stealth = false; RP.Alert.reset(true); RP.Player.equip(p, gun || 'fists', true); Y.run(5); },
    at(type, d, s, back, o) { const x = q.x + Math.sin(q.yaw) * d + Math.cos(q.yaw) * s, z = q.z + Math.cos(q.yaw) * d - Math.sin(q.yaw) * s; return RP.AI.spawnGuard(type, { x, z, yaw: q.yaw + (back ? 0 : Math.PI) }, o); },
    tap(a, n) { R.press(a, true); Y.run(n || 3); R.press(a, false); Y.run(2); } };
  RP.on('sub', s => Y.said.push(s)); G.player.takeDamage = () => {};
});
if (has('hold')) {
  const r = await ev(() => { const o = { n: 0, y: 0, shot: 0, tied: 0, front: 0 }, G = RP.G; for (let k = 0; k < 8; k++) { Y.clear('corsa'); const g = Y.at(k % 2 ? 'crook' : 'sentry', 5, 0.35, true); o.n++; Y.run(10); __RP__.press('aim', true); Y.run(110, () => { const c = RP.R.camera.position; RP.Cam.yaw += RP.M.wrap(Math.atan2(g.pos.x - c.x, g.pos.z - c.z) - RP.Cam.yaw) * 0.3; }); __RP__.press('aim', false); if (g.out === 'yield') { o.y++; const p = G.player; p.pos.set(g.pos.x - Math.sin(Y.q.yaw) * 1.2, p.pos.y, g.pos.z - Math.cos(Y.q.yaw) * 1.2); p.yaw = Y.q.yaw; Y.run(50); o.label = RP.HUD.interact; Y.tap('interact', 80); if (g.tied) o.tied++; Y.run(300); if (g.out !== 'yield') o.left = 1; } else if (g.state === 'combat') o.front++; } o.said = Y.said.slice(0, 3); return o; });
  log(JSON.stringify(r)); ok('a gun in the back: most give up, the rest turn round', r.y >= 2 && r.y + r.front === r.n); ok('and can be tied, and stay', r.tied === r.y && !r.left);
}
if (has('near')) {
  const r = await ev(() => { const G = RP.G, p = G.player, o = {}; Y.clear(); let g = Y.at('enforcer', 1.3, 0, false, { brave: true }); g.brave = true; RP.AI.alertGuard(g, p.pos, true); g.react = 3; Y.run(6); o.label = RP.HUD.interact; Y.tap('interact'); Y.run(60); o.has = !!p.inv.tern; o.cur = p.cur; o.his = g.weapon;
    Y.clear(); g = Y.at('elite', 1.3, 0); RP.AI.alertGuard(g, p.pos, true); g.react = 3; Y.run(6); Y.tap('interact'); o.heavyKept = !!g.model;
    Y.clear(); g = Y.at('crook', 1.2, 0, false, { fists: true }); g.brave = true; RP.AI.alertGuard(g, p.pos, true); g.react = 3; Y.run(4); g.stagger = 0.6; Y.run(2); o.label2 = RP.HUD.interact; Y.tap('interact'); Y.run(4); o.down = !!g.down; o.hp = g.hp;
    Y.clear(); g = Y.at('crook', 1.0, 0, false, { fists: true }); g.brave = true; RP.AI.alertGuard(g, p.pos, true); g.react = 9; const x0 = g.pos.clone(); let st = []; for (let k = 0; k < 4 && g.alive; k++) { Y.tap('fire', 2); Y.run(22); st.push(Math.round(g.hp) + (g.down ? 'd' : '')); } o.combo = st.join(); o.pushed = +g.pos.distanceTo(x0).toFixed(2); return o; });
  log(JSON.stringify(r)); ok('takes the gun and holds it', r.has && r.cur === 'tern' && r.his === 'fists' && /gun/.test(r.label)); ok('not from a Heavy', r.heavyKept); ok('throws somebody who is off balance', r.down && /Throw/.test(r.label2)); ok('blows push', r.pushed > 0.2);
}
if (has('noise')) {
  const r = await ev(() => { const G = RP.G, p = G.player, o = {}; const q0 = p => ({ x: Y.q.x - Math.sin(Y.q.yaw) * 45, z: Y.q.z - Math.cos(Y.q.yaw) * 45 }); const go = f => { Y.clear(); const a = Y.at('sentry', 13, 0, true), b = Y.at('sentry', 20, 1, true); p.stealth = true; Y.run(10); const n0 = p.inv.coin.reserve; f(); let at = null; Y.run(30); at = a.investigate && a.investigate.clone(); let m = 99; const hx = q0(p); Y.run(500, () => { p.pos.set(hx.x, p.pos.y, hx.z); if (at) m = Math.min(m, a.pos.distanceTo(at)); }); return { a: !!at, b: b.state, near: +m.toFixed(1), used: n0 - p.inv.coin.reserve }; };
    p.inv.coin.reserve = 6; o.whistle = go(() => Y.tap('melee')); p.throwId = 'coin'; o.coin = go(() => { RP.Cam.pitch = 0.05; Y.tap('throw'); Y.run(90); }); return o; });
  log(JSON.stringify(r)); ok('a whistle brings one of them', r.whistle.a && r.whistle.near < 3); ok('so does a coin', r.coin.a && r.coin.near < 3 && r.coin.used === 1);
}
if (has('look')) {
  log(await ev(() => Object.keys(RP.Anim.clips).filter(k => /hand|sleep|tie|kneel|surr|cower/i.test(k)).join()));
  const pic = async (n, k) => { await ev(k => { if (k) Y.run(k); __RP__.sim(1); const c = RP.R.camera, p = RP.G.player.pos, y = Y.q.yaw, m = p.clone(); m.x += Math.sin(y) * 0.8; m.z += Math.cos(y) * 0.8; m.y += 0.95; const v = window.sideV || 2.1; c.position.set(m.x + Math.sin(y - v) * 2.7, m.y + 0.45, m.z + Math.cos(y - v) * 2.7); c.lookAt(m); c.updateMatrixWorld(true); RP.R.draw(0); }, k); await shot(n); };
  await ev(async () => { for (let i = 0; i < 20; i++) { __RP__.sim(3); await new Promise(r => setTimeout(r, 40)); } });
  await ev(() => { Y.clear('corsa'); const g = window.g = Y.at('sentry', 1.7, 0, false); RP.AI.quit(g, 'yield'); }); await pic('hands1', 60);
  await ev(() => { Y.clear(); const g = window.g = Y.at('enforcer', 1.3, 0, false); g.brave = true; RP.AI.alertGuard(g, RP.G.player.pos, true); g.react = 3; Y.run(30); RP.G.player.yaw = Y.q.yaw; Y.run(1); Y.tap('interact', 1); }); await pic('hands2', 13); await pic('hands3', 30);
  await ev(() => { Y.clear(); const g = window.g = Y.at('crook', 1.2, 0, false, { fists: true }); g.brave = true; RP.AI.alertGuard(g, RP.G.player.pos, true); g.react = 3; Y.run(30); RP.G.player.yaw = Y.q.yaw; g.stagger = 0.6; Y.run(1); Y.tap('interact', 1); }); await pic('hands4', 10); await pic('hands5', 25);
  await ev(() => { Y.clear('fists'); RP.G.player.load = 14; window.sideV = 2.5; }); await pic('hands6', 20);
}
const er = await ev(() => RP.sys.errors.slice(0, 5)); if (er.length) log(er.join('\n')); ok('no errors', !er.length);
