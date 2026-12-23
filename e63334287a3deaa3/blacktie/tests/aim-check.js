/*
 * Agent 00X's aim assist: `node e63334287a3deaa3/blacktie/tests/aim-check.js [part]`. Replays the same look movements with
 * assist on and off, at a guard 5, 15 and 30 m away, and compares how far the view turned. The player's hand always wins:
 *   leave    moving off a guard turns the view as far as with assist off, firing or not, and he isn't grabbed again
 *   still    hand off the mouse: the view doesn't move by itself
 *   snap     aiming at a guard puts him on the crosshair; one well off it is left alone; a snap can be broken
 *   shots    a round is never bent to somebody the crosshair is clear of
 *   devices  thumbs and pads get more help than a mouse, and the four settings differ
 * `print` as a second argument shows the numbers.
 */
const { ok, page, run } = require('./lib');
const PRINT = process.argv.includes('print'); if (process.argv[2] === 'print') process.argv.splice(2, 1);
const show = (n, r) => { if (PRINT) console.log(n, JSON.stringify(r)); };
async function range(b, o) {
  const p = await page(b, o);
  await p.evaluate(() => {
    const t = window.__RP__, S = RP.settings, D = 180 / Math.PI; RP._noDraw = true; S.camShake = false;
    // an open range: nothing blocks a line of sight, the guard stands still, the player can't be hurt
    window.R = (mode, dev, dist, off, aim) => {
      S.targeting = mode; t.press('aim', false); t.press('fire', false); if (!window.g0) t.start('villa');
      const G = RP.G, P = G.player, g = window.g0 || G.guards[0]; g._aaLeft = 0; P.hipT = 0; G.guards.forEach(x => { if (x === g) return; x.alive = false; x.actor.root.visible = false; });
      RP.W.los = () => true; RP.AI.step = () => {}; RP.AI.frame = d => { g.actor.root.position.copy(g.pos); g.actor.root.rotation.y = g.yaw; g.actor.update(d); };
      RP.W.ray = () => null; RP.Combat.fire = (s, o2, d) => { window.last = { o: o2.clone(), d: d.clone() }; return null; };
      P.inv.corsa = { mag: 999, reserve: 0 }; P.cur !== 'corsa' && RP.Player.equip(P, 'corsa'); t.step(window.g0 ? 25 : 60);
      const Y = P.yaw = RP.Cam.yaw; g.pos.set(P.pos.x + Math.sin(Y) * dist, P.pos.y, P.pos.z + Math.cos(Y) * dist); g.yaw = Y + Math.PI; g.alive = true; g.hp = 1e9;
      RP.In.lastDevice = dev; t.step(5);
      // lay the crosshair on his chest (plus `off` degrees to the right), by hand
      const lay = o3 => { for (let i = 0; i < 12; i++) { const c = g.actor.chest(new THREE.Vector3()), q = RP.R.camera.position; RP.Cam.yaw = Math.atan2(c.x - q.x, c.z - q.z) - o3 / D; RP.Cam.pitch = Math.atan2(c.y - q.y, Math.hypot(c.x - q.x, c.z - q.z)); RP.Cam.lock = null; t.step(1); } };
      if (aim) { S.targeting = 'free'; t.press('aim', true); t.step(30); lay(off || 0); S.targeting = mode; } else lay(off || 0);
      window.g0 = g; window.P0 = P; return g;
    };
    // degrees between the crosshair and his chest (+ : he is to the left)
    window.err = () => { const c = g0.actor.chest(new THREE.Vector3()), r = RP.Cam.aimRay(); c.sub(r.o).normalize(); return { a: Math.acos(Math.min(1, c.dot(r.dir))) * D, x: RP.M.wrap(Math.atan2(c.x, c.z) - Math.atan2(r.dir.x, r.dir.z)) * D }; };
    // mouse movements, in pixels per 60 Hz frame: a flick (bell-shaped, 0.25 s), a steady pull, a slow creep; each with the small shake of a hand
    window.MOVES = { flick: [2, 5, 9, 14, 18, 20, 20, 18, 14, 9, 6, 4, 2, 1, 1], pull: Array(30).fill(4), creep: Array(45).fill(1.5) };
    window.turn = (name, fire, dx, dy) => { const y0 = RP.Cam.yaw, p0 = RP.Cam.pitch; MOVES[name].forEach((v, i) => { t.press('fire', !!fire && i % 12 < 6); t.look(v * dx, v * dy + (i % 3 - 1) * 0.3); t.step(1); }); t.press('fire', false);
      return Math.hypot((RP.Cam.yaw - y0) * D, dy ? (RP.Cam.pitch - p0) * D : 0); };
  });
  return p;
}
const LEAVE = async (b, dev, moves) => {
  const p = await range(b), r = await p.evaluate(([dev, moves]) => {
    const o = {}, t = window.__RP__; RP.Cam.kick = () => {};
    for (const d of [5, 15, 30]) for (const f of [0, 1]) for (const m of moves) for (const w of [[1, 0, 'across'], [0.6, -0.8, 'up']]) {
      const one = mode => { R(mode, dev, d, 0, true); return turn(m, f, w[0], w[1]); }, off = one('free');
      o[[dev, d + 'm', f ? 'firing' : 'aiming', m, w[2]].join(' ')] = [+off.toFixed(2)].concat(['assistFull', 'assistPartial', 'freeAssist'].map(k => Math.round(one(k) / off * 100)));
    }
    return o;
  }, [dev, moves]);
  if (PRINT) Object.keys(r).forEach(k => console.log(k.padEnd(34), 'off ' + r[k][0] + ' deg | % of that turned: full ' + r[k][1] + ', partial ' + r[k][2] + ', light ' + r[k][3]));
  for (const k in r) ok(Math.min(...r[k].slice(1)) >= 97, 'moving off a guard is free: ' + k, r[k]);
};
run({
  leave: b => LEAVE(b, 'kbm', ['flick', 'pull', 'creep']),
  leaveTouch: b => LEAVE(b, 'touch', ['pull', 'creep']),
  leavePad: b => LEAVE(b, 'pad', ['pull', 'creep']),
  async still(b) {
    const p = await range(b), r = await p.evaluate(() => {
      const t = window.__RP__, o = {}; RP.Cam.kick = () => {};
      // just off him and nothing touched for a second, on foot and firing (Full's lock is let go first: following is what it is for)
      for (const m of ['assistFull', 'assistPartial', 'freeAssist']) for (const f of [0, 1]) { R(m, 'kbm', 10, 1.5, true); const y = RP.Cam.yaw, q = RP.Cam.pitch; for (let i = 0; i < 60; i++) { t.press('fire', f && i % 12 < 6); t.step(1); } o[m + f] = Math.hypot(RP.Cam.yaw - y, RP.Cam.pitch - q) * 180 / Math.PI; }
      // left behind, he isn't taken hold of again: stop just beside him and wait
      R('assistFull', 'kbm', 10, 0, false); t.press('aim', true); t.step(30); o.held = !!RP.Cam.lock; for (let i = 0; i < 8; i++) { t.look(12, 0); t.step(1); } const a = err().a; t.step(40); o.back = [a, err().a, !!RP.Cam.lock];
      return o;
    });
    show('still', r); for (const k of Object.keys(r).filter(k => /\d$/.test(k))) ok(r[k] < 0.02, 'the view stays put with the mouse at rest: ' + k, r[k]);
    ok(r.held && !r.back[2] && r.back[1] > r.back[0] - 0.8, 'Full lets go when he is looked away from', r.back);
  },
  async snap(b) {
    const p = await range(b), r = await p.evaluate(() => {
      const t = window.__RP__, o = {}, D = 180 / Math.PI; R('free', 'kbm', 5, 0, false); const yaw0 = RP.Cam.yaw, pitch0 = RP.Cam.pitch;
      // Pulling in over the shoulder moves the camera, so a guard 20 degrees off at the hip is 24.2 off when aimed at 5 m, assist or
      // not. The two are told apart by 0.05 degrees, which at 5 m is 4 mm, less than he sways as he breathes: so every
      // case starts from the same view, and he holds his breath while it is measured. Last number: how far the view turned itself.
      const go = (m, dev, d, off) => { RP.Cam.yaw = yaw0; RP.Cam.pitch = pitch0; const g = R(m, dev, d, off, false), breathe = g.actor.update; g.actor.update = function () { return breathe.call(this, 0); }; t.step(1);
        const e0 = err().x, y0 = RP.Cam.yaw, p0 = RP.Cam.pitch; t.press('aim', true); t.step(45); const out = [e0, err().x, err().a, Math.hypot(RP.Cam.yaw - y0, RP.Cam.pitch - p0) * D].map(v => +v.toFixed(2)); delete g.actor.update; return out; };
      for (const dev of ['kbm', 'touch']) for (const d of [5, 15, 30]) { const near = { 5: 3, 15: 2, 30: 1 }[d]; for (const s of [-1, 1]) o[dev + ' ' + d + (s < 0 ? ' left' : ' right')] = go('assistPartial', dev, d, near * s); o[dev + ' ' + d + ' wide'] = go('assistPartial', dev, d, 20); o[dev + ' ' + d + ' off'] = go('free', dev, d, 20); }
      o.light = go('freeAssist', 'kbm', 15, 2); o.none = go('free', 'kbm', 15, 2);
      // a snap broken: the mouse goes the other way as it starts
      const brk = m => { R(m, 'kbm', 8, 4, false); t.press('aim', true); const y = RP.Cam.yaw; for (let i = 0; i < 10; i++) { t.look(10, 0); t.step(1); } return (y - RP.Cam.yaw) * 180 / Math.PI; }; o.broken = [brk('free'), brk('assistPartial'), brk('assistFull')];
      return o;
    });
    show('snap', r);
    for (const k in r) if (/left|right/.test(k)) ok(r[k][2] < 0.8, 'the target ends up on the crosshair: ' + k, r[k]);
    for (const k in r) if (/wide/.test(k)) ok(Math.abs(r[k][1] - r[k.replace('wide', 'off')][1]) < 0.05, 'nobody well off the crosshair is snapped to: ' + k, [r[k], r[k.replace('wide', 'off')]]);
    for (const k in r) if (/wide/.test(k)) ok(r[k][3] < 0.01, 'and the view does not turn by itself: ' + k, r[k]);
    ok(Math.abs(r.light[1] - r.none[1]) < 0.05, 'Light never snaps', [r.light, r.none]); ok(r.broken[1] > r.broken[0] * 0.8 && r.broken[2] > r.broken[0] * 0.8, 'a snap gives way to the mouse', r.broken);
  },
  async shots(b) {
    const p = await range(b), r = await p.evaluate(() => {
      const t = window.__RP__, o = {}, T = THREE; RP.Cam.kick = () => {};
      // how far beside his middle line a level sight line may pass and still be bent to him
      const reach = (m, dev, d, aim) => { let far = 0; for (let off = 0; off <= 1.2; off += 0.04) { R0(d, off, aim); if (RP.Cam.magnet(P0, RP.Cam.aimRay())) far = off; } return +far.toFixed(2); };
      const R0 = (d, off) => { const c = g0.actor.chest(new T.Vector3()), r = RP.Cam.aimRay().dir, q = RP.R.camera.position.clone(), L = Math.hypot(c.x - q.x, c.z - q.z), a = Math.atan2(c.x - q.x, c.z - q.z) + Math.asin(Math.min(1, off / L)); RP.R.camera.lookAt(q.x + Math.sin(a), q.y + (c.y - q.y) / L, q.z + Math.cos(a)); RP.R.camera.updateMatrixWorld(); };
      for (const m of ['assistPartial', 'freeAssist', 'free']) for (const dev of ['kbm', 'touch', 'pad']) for (const d of [5, 15, 30]) { R(m, dev, d, 0, true); o[[m, dev, d].join(' ')] = reach(m, dev, d, true); }
      // moving away as the shot goes: not bent, though it passes close
      R('assistPartial', 'kbm', 10, 0, true); for (let i = 0; i < 40; i++) { t.look(4, 0); t.step(1); const c = g0.actor.chest(new T.Vector3()), ray = RP.Cam.aimRay(), L = c.distanceTo(ray.o); if (Math.sin(err().a / 180 * Math.PI) * L > 0.24) { o.away = [Math.sin(err().a / 180 * Math.PI) * L, !!RP.Cam.magnet(P0, ray)]; break; } }
      return o;
    });
    show('shots', r);
    for (const k in r) if (/kbm/.test(k)) ok(r[k] <= (/^free /.test(k) ? 0 : 0.34), 'with a mouse a round is bent to a body only just missed: ' + k, r[k]);
    for (const k in r) if (/touch|pad/.test(k)) ok(r[k] <= (/^free /.test(k) ? 0 : 0.52), 'and not much wider on a phone or a pad: ' + k, r[k]); ok(r.away && !r.away[1], 'a shot while moving off him is not bent back', r.away);
  },
  async devices(b) {
    const p = await range(b), r = await p.evaluate(() => {
      const t = window.__RP__, o = {}; RP.Cam.kick = () => {};
      // sweeping onto him from the right at a steady rate: how much of the look's own turn is made (under 100: slowed; over: helped)
      for (const dev of ['kbm', 'touch', 'pad']) for (const m of ['assistFull', 'assistPartial', 'freeAssist', 'free']) { R(m, dev, 10, 2.4, true); const y = RP.Cam.yaw, n = 14; let px = 0; for (let i = 0; i < n; i++) { const e = err().x; if (e < 0.2) break; px += 1.5; t.look(-1.5, 0); t.step(1); } o[dev + ' ' + m] = Math.round((RP.Cam.yaw - y) / (px * RP.TUNING.sens * Math.tan(RP.R.camera.fov * Math.PI / 360) / Math.tan(RP.TUNING.camFov * Math.PI / 360)) * 100); }
      // he walks off sideways and nothing is touched: how much of it the view follows
      const walk = (m, dev) => { R(m, dev, 10, 0, false); t.press('aim', true); t.step(30); const e = err().x; for (let i = 0; i < 60; i++) { t.press('fire', i % 12 < 6); g0.pos.x += Math.cos(P0.yaw) * 0.02; g0.pos.z -= Math.sin(P0.yaw) * 0.02; t.step(1); } t.press('fire', false); return +(err().x - e).toFixed(1); };
      for (const [m, d] of [['assistFull', 'kbm'], ['assistPartial', 'kbm'], ['free', 'kbm'], ['assistPartial', 'pad'], ['freeAssist', 'pad']]) o['walk ' + d + ' ' + m] = walk(m, d);
      return o;
    });
    show('devices', r);
    ok(r['kbm free'] >= 99 && r['kbm assistPartial'] < 97 && r['kbm assistPartial'] > 75, 'a mouse is slowed a little on the way on', r); ok(r['kbm freeAssist'] > r['kbm assistPartial'], 'Light is lighter than Partial', r);
    ok(Math.abs(r['walk kbm assistFull']) < 1.5, 'Full follows him', r); ok(Math.abs(r['walk kbm assistPartial'] - r['walk kbm free']) < 0.3, 'Partial leaves the following to the mouse', r); ok(Math.abs(r['walk pad assistPartial']) < Math.abs(r['walk kbm free']) * 0.8, 'a pad gets a hand with it', r);
  }
});
