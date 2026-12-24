/*
 * Agent 00X: what you can see through between the posts, you can shoot through. `node e63334287a3deaa3/blacktie/tests/rails-check.js`.
 * Shots go through balustrades and railings, yours and theirs, and the crosshair says so; the one you take cover behind keeps
 * theirs out; feet and sight meet them as before.
 */
const { ok, page, run } = require('./lib'), RATES = [60, 30, 20], open = async b => { const p = await page(b); await p.evaluate(() => { RP._noDraw = true; }); return p; };
run({
  async rails(b) {
    const p = await open(b), r = await p.evaluate(() => {
      const t = __RP__, G = RP.G, W = RP.W, D = RP.Weapons.DEFS, V = (x, y, z) => new THREE.Vector3(x, y, z), o = {}; t.start('free'); const P = G.player; P.godT = 1e9; G.guards.forEach(g => { g.takeDamage(9999, {}); g.actor.root.visible = false; }); t.step(5);
      RP.AI.step = () => {}; const g = RP.AI.spawnGuard('sentry', { x: 0, z: 0 }); g.takeDamage = (d, i) => { g.got = i; }; P.takeDamage = (d, i) => { P.got = i; };
      const stand = (e, x, y, z, yaw) => { e.pos.set(x, y, z); e.yaw = yaw; e.actor.root.position.copy(e.pos); e.actor.root.rotation.y = yaw; e.actor.root.updateMatrixWorld(true); };
      // every balustrade and railing with nothing else in the way: a shot at a body behind it, low through the gaps, from either side
      for (const kind of ['balustrade', 'railing']) { const L = W.boxes.filter(b => b.kind === kind), n = [0, 0, 0, 0, 0];
        L.forEach(b => { const c = Math.cos(b.yaw || 0), s = Math.sin(b.yaw || 0), q = k => V(b.x + s * k, b.y0, b.z + c * k), A = q(3), B = q(-3), y = b.y0 + 0.62; if (b.y1 - b.y0 > 1.3) return; const d = B.clone().sub(A).normalize(), other = W.ray(A.x, y, A.z, d.x, 0, d.z, 5.5, { skip: x => x === b }); if (other) return; n[0]++;
          stand(g, B.x, B.y, B.z, 0); g.got = null; RP.Combat.fire(P, V(A.x, y, A.z), d.clone(), D.corsa, {}); if (g.got) n[1]++; stand(g, 0, 90, 0, 0);
          P.pos.copy(B); P.actor.root.position.copy(B); P.actor.root.updateMatrixWorld(true); P.got = null; RP.Combat.fire(g, V(A.x, y, A.z), d.clone(), D.corsa, {}); if (P.got) n[2]++;
          P.cover = { box: b }; P.got = null; RP.Combat.fire(g, V(A.x, y, A.z), d.clone(), D.corsa, {}); if (!P.got) n[3]++; P.cover = null;
          if (W.los(A.x, y, A.z, B.x, y, B.z) && W.ray(A.x, y, A.z, d.x, 0, d.z, 5.5) && W.blocked(b.x, b.y0 + 0.1, b.z, 0.3, 0.6)) n[4]++; }); o[kind] = n; }
      return o; });
    console.log('rails', JSON.stringify(r)); for (const k in r) { const [n, you, them, cover, same] = r[k]; ok(n >= (k === 'railing' ? 1 : 8) && you === n, 'your shots go through every ' + k, r[k]); ok(them === n, 'and so do theirs', r[k]); ok(cover === n, 'but not the one you are in cover behind', r[k]); ok(same === n, 'still solid to walk into, and seen through as before', r[k]); }
    // the whole way: a guard behind the balustrade above the piazza, the player below with the crosshair on him
    for (const fps of RATES) for (const at of [[13, 5.2, -38], [9, 5.2, -36]]) { const q = await p.evaluate(([dt, at]) => {
      const t = __RP__, G = RP.G, o = {}; t.press('fire', false); t.press('aim', false); t.start('free'); const P = G.player; P.godT = 1e9; G.guards.forEach((g, i) => { if (i === 7) return; g.alive = false; g.actor.root.visible = false; }); G.civilians.forEach(c => { c.pos.set(0, -50, 0); });
      const g = RP.AI.spawnGuard('sentry', { x: 27.4, z: -38, y: 13 }), hits = []; g.takeDamage = (d, i) => hits.push(i.region); P.pos.set(...at); P.fallStart = at[1]; RP.settings.targeting = 'free'; RP.Cam.yaw = P.yaw = Math.atan2(g.pos.x - at[0], g.pos.z - at[2]); t.press('aim', true); t.step(Math.round(0.7 / dt), dt);
      const lay = () => { for (let i = 0; i < 12; i++) { const c = g.pos.clone(), k = RP.R.camera.position; c.y += 0.95; RP.Cam.yaw = Math.atan2(c.x - k.x, c.z - k.z); RP.Cam.pitch = Math.atan2(c.y - k.y, Math.hypot(c.x - k.x, c.z - k.z)) * (window.SG || 1); t.step(1, dt); } }; const e0 = RP.Cam.aimRay().dir.y; lay(); if (RP.Cam.aimRay().dir.y < 0) { window.SG = -1; lay(); }
      t.step(Math.round(0.3 / dt), dt); o.red = RP.HUD.overEnemy; o.greyed = RP.HUD.blocked; const m = P.shots; for (let i = 0; i < 5; i++) { lay(); t.press('fire', true); t.step(Math.ceil(0.1 / dt), dt); t.press('fire', false); t.step(Math.ceil(0.4 / dt), dt); } t.press('aim', false); o.shots = P.shots - m; o.hits = hits.length; return o; }, [1 / fps, at]);
      console.log('rails, aimed', fps, at.join(), JSON.stringify(q)); ok(q.red && !q.greyed && q.shots === 5 && q.hits >= 4, 'red crosshair, and the shots land, at ' + fps, q); }
  }
});
