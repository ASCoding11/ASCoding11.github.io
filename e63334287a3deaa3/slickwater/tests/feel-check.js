// How a shot feels (node tests/play.js tests/feel-check.js): the scope drifts with the breath and holding it stills it, the picture's knock never moves the aim,
// a rifle round goes on through, one round in three of a burst leaves a streak, what a wall throws off comes off the wall
await ev(async () => {
  const G = RP.G, W = RP.W, C = RP.Cam, R = __RP__; await R.start('new'); if (RP.Run.cur) RP.Run.quit();
  const e = RP.Roads.E.filter(e => e.kind === 'street' && e.L > 160 && e.w > 9 && !e.Y).sort((a, b) => Math.hypot(a.P[0] + 700, a.P[1] - 1900) - Math.hypot(b.P[0] + 700, b.P[1] - 1900))[0], q = {}; RP.Roads.at(e, 58, 2.2, q); await R.go(q.x, q.z, q.yaw);
  // (the city changes: a lane of 25 m with nothing standing in it)
  look: for (const side of [2.2, 0, -2.2]) for (let at = 20; at < e.L - 40; at += 6) { RP.Roads.at(e, at, side, q); const h = W.ray(q.x, 1.25, q.z, Math.sin(q.yaw), 0, Math.cos(q.yaw), 25); let flat = true; for (let k = 0; k < 25; k += 1) flat = flat && W.ground(q.x + Math.sin(q.yaw) * k, q.z + Math.cos(q.yaw) * k, 2).y < 0.3; if (!h && flat) break look; }
  RP.settings.targeting = 'free'; RP.settings.camShake = true; RP.Alert.reset(false); G.ents = G.ents.filter(e => e.team === 'player');
  window.HINTS = [...(await Promise.all(['js/hints.js', 'js/camera.js'].map(f => fetch(f).then(r => r.text())))).join().matchAll(/(?:Hi|Hints)\.add\('([\w-]+)'/g)].map(m => m[1]).filter(k => k !== 'breath');
  window.Z = { q, run(n, fn) { RP._noDraw = true; const L = RP.sys.list.filter(s => !s.off && !/^(player|people|fights|collide)$/.test(s.name)); L.forEach(s => { s.off = true; }); for (let i = 0; i < n; i++) { R.step(1); if (fn && fn(i) === false) break; } RP._noDraw = false; L.forEach(s => { s.off = false; }); },
    hold(id, aim) { const p = G.player; RP.Player.give(p, id, 500); RP.Player.equip(p, id, true); const d = RP.Player.def(p), e = p.inv[id]; e.mag = d.mag; p.reload = null; R.press('aim', !!aim); p.pos.set(q.x, W.ground(q.x, q.z, 1).y, q.z); p.yaw = C.yaw = q.yaw; C.pitch = 0; Z.run(50); return d; } };
});
const r = await ev(() => { const G = RP.G, C = RP.Cam, R = __RP__, p = G.player, D = 180 / Math.PI, o = {}, st = RP.AI.step; RP.AI.step = () => {};
  const range = n => { let a = 9, b = -9; Z.run(n, () => { a = Math.min(a, C.yaw); b = Math.max(b, C.yaw); }); return +((b - a) * D).toFixed(3); };
  Z.hold('longreach', true); o.scoped = C.scoped; Z.run(60); o.free = range(230); R.press('sprint', true); Z.run(30); o.held = range(150); o.left = +C.breath.left.toFixed(1); Z.run(90); o.out = C.breath.out; o.spent = range(120); R.press('sprint', false); Z.run(150); o.again = !C.breath.out;
  // the aim before and after the picture's knock, and the picture itself
  Z.hold('corsa', true); const y0 = C.yaw, p0 = C.pitch; C.jolt(1.4); Z.run(2); const f = new THREE.Vector3(0, 0, -1).applyQuaternion(RP.R.camera.quaternion), a = C.aimRay().dir; o.moved = +((Math.abs(C.yaw - y0) + Math.abs(C.pitch - p0)) * D).toFixed(4); o.knock = +(f.angleTo(a) * D).toFixed(3); o.roll = +Math.abs(C.jR * D).toFixed(2); Z.run(20); o.gone = +(new THREE.Vector3(0, 0, -1).applyQuaternion(RP.R.camera.quaternion).angleTo(C.aimRay().dir) * D).toFixed(3);
  // two in a line
  const men = (id) => { G.guards.slice().forEach(g => { g.actor.root.removeFromParent(); }); G.ents = G.ents.filter(e => e.team === 'player'); G.guards.length = 0; const d = Z.hold(id, true), q = Z.q, L = [12, 14].map(k => RP.AI.spawnGuard('sentry', { x: q.x + Math.sin(q.yaw) * k, z: q.z + Math.cos(q.yaw) * k, yaw: q.yaw }, {})); L.forEach(g => { g.graceful = 1; }); Z.run(10); const hp = L.map(g => g.hp), from = new THREE.Vector3(q.x, p.pos.y + 1.25, q.z), dir = new THREE.Vector3(Math.sin(q.yaw), 0, Math.cos(q.yaw)); RP.Combat.fire(p, from, dir, d, { spread: 0 }); return L.map((g, i) => Math.round(hp[i] - g.hp)); };
  o.rifle = men('gale'); o.pistol = men('corsa');
  // streaks
  let n = 0; const tr = RP.FX.tracer; RP.FX.tracer = () => { n++; }; Z.hold('tern', true); const m = p.inv.tern.mag; R.press('fire', true); Z.run(60); R.press('fire', false); o.shots = m - p.inv.tern.mag; o.streaks = n; RP.FX.tracer = tr;
  // off a wall, not up it
  const P = RP.FX.alpha.list; P.length = 0; RP.FX.impact({ x: Z.q.x, y: 1.5, z: Z.q.z, nx: 1, ny: 0, nz: 0, mat: 'stone' }, -1, 0, 0, { noDecal: true, quiet: true }); o.bits = P.length; o.off = +(P.reduce((s, b) => s + b.vx, 0) / P.length).toFixed(2); o.up = +(P.reduce((s, b) => s + b.vy, 0) / P.length).toFixed(2);
  // (last: the whole street runs meanwhile)
  Z.hold('longreach', true); const S = RP.part('hints', { n: {}, done: {} }); window.HINTS.forEach(k => { S.done[k] = 1; }); C.breath.used = false; S.done.breath = 0; RP.Hints.rate = 12; RP._noDraw = true; for (let i = 0; i < 90 && RP.Hints.cur !== 'breath'; i++) R.step(1); o.hint = RP.Hints.cur;
  RP.AI.step = st; return o; });
log(JSON.stringify(r));
ok('and you are told how to still it', r.hint === 'breath');
ok('the scope drifts a little', r.scoped && r.free > 0.15 && r.free < 1); ok('a held breath stills it', r.held < r.free * 0.3); ok('it runs out, and comes back', r.out && r.again && r.spent > r.held * 2);
ok('the knock of a shot shows, is gone at once, and leaves the aim alone', r.moved < 0.001 && r.knock > 0.01 && r.gone < 0.01); ok('a rifle round goes on through, a pistol round does not', r.rifle[0] > 0 && r.rifle[1] > 0 && r.rifle[1] < r.rifle[0] && r.pistol[1] === 0);
ok('one streak in three rounds', r.shots > 6 && Math.abs(r.streaks - r.shots / 3) < 1.5); ok('what a wall throws off comes off the wall', r.off > 0.8 && r.off > r.up);
