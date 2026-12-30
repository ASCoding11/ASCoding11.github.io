// Moving and the camera in numbers (node tests/play.js tests/move-check.js): ms from key to motion, metres to stop, turns, a walk along
// (PART=feel|Village|FiDi|LES|Midtown runs one part, so they can go side by side)
// real walls and corners with the camera checked every step (never inside a wall, how often it jumps), curbs, the river
const r = await ev(async part => {
  const G = RP.G, W = RP.W, C = RP.Cam, R = __RP__, out = {}, f1 = n => Math.round(n * 100) / 100;
  await R.start('new'); if (RP.Run.cur) RP.Run.quit(); await R.go(-560, 3180, 0); R.sim(30); let p = G.player;
  const hold = (x, y, n, fn) => { R.move(x, y); RP._noDraw = true; for (let i = 0; i < n; i++) { R.step(1); if (fn && fn(i) === false) { RP._noDraw = false; return i + 1; } } RP._noDraw = false; return n; };
  if (!part || part === 'feel') {
  // an open stretch: the middle of a long avenue block
  const e = RP.Roads.E.filter(e => e.kind === 'street' && e.L > 200 && e.w > 14).sort((a, b) => Math.hypot(a.P[0] + 700, a.P[1] - 1900) - Math.hypot(b.P[0] + 700, b.P[1] - 1900))[0], q = {}; RP.Roads.at(e, 40, 0, q);
  await R.go(q.x, q.z, q.yaw); R.sim(20); p = G.player; C.yaw = q.yaw;
  let a = p.pos.clone(); out.firstMove = hold(0, 1, 60, () => p.pos.distanceTo(a) < 0.01) * 1000 / 60 | 0;
  out.toJog = (hold(0, 1, 90, () => p.speed < 3.7) * 1000 / 60 | 0); hold(0, 1, 30); a = p.pos.clone(); let n = hold(0, 0, 90, () => p.speed > 0.05); out.stopJog = [f1(p.pos.distanceTo(a)), n * 1000 / 60 | 0];
  p.yaw = q.yaw; C.yaw = q.yaw; hold(0, 1, 40); let y0 = p.yaw; n = hold(0, -1, 90, () => Math.abs(RP.M.wrap(p.yaw - y0)) < 2.9 || p.speed < 3); out.reverseJog = n * 1000 / 60 | 0;
  p.yaw = q.yaw; hold(0, 1, 5); R.press('sprint', true); out.toSprint = hold(0, 1, 120, () => p.speed < 6.3) * 1000 / 60 | 0; hold(0, 1, 40); a = p.pos.clone(); R.press('sprint', false); n = hold(0, 0, 120, () => p.speed > 0.05); out.stopSprint = [f1(p.pos.distanceTo(a)), n * 1000 / 60 | 0];
  p.yaw = q.yaw; hold(0, 0, 30); y0 = p.yaw; out.turnStanding90 = hold(1, 0, 60, () => Math.abs(RP.M.wrap(p.yaw - y0)) < 1.45) * 1000 / 60 | 0; hold(0, 0, 40);
  R.press('aim', true); out.aimUp = hold(0, 0, 60, () => p.aimW < 0.98) * 1000 / 60 | 0; R.press('aim', false); hold(0, 0, 30);
  }
  // (posts and tree trunks pass through the view on purpose, see js/camera.js, so they don't count)
  // the walk: along both sidewalks of streets in five quarters, looking ahead, at the wall and across; the camera is measured after each step
  const cam = RP.R.camera, solid = b => !b.see && b.y1 - b.y0 >= 0.6 && Math.min(b.hx, b.hz) >= 0.05 && Math.max(b.hx, b.hz) >= 0.3, L = {}, rows = [];
  const inside = (x, y, z, r) => { const l = W.near(x, z, r + 0.1, []); for (const b of l) { if (!solid(b)) continue; W.toLocal(b, x, z, L); if (Math.abs(L.x) < b.hx + r && Math.abs(L.z) < b.hz + r && y > b.y0 - r && y < W.topAt(b, L.z) + r) return b; } return null; };
  // (behind a wall: something solid between the camera and both sides of the head; a corner that covers one ear is fine)
  const post = b => !solid(b) || Math.max(b.hx, b.hz) < 0.3, behind = c => { const o = p.pos, l = Math.hypot(c.x - o.x, c.z - o.z) || 1, sx = (c.z - o.z) / l * 0.22, sz = -(c.x - o.x) / l * 0.22; let hit = null;
    for (const k of [1, -1]) { const x = o.x + sx * k, z = o.z + sz * k, dx = c.x - x, dy = c.y - o.y - 1.6, dz = c.z - z, d = Math.hypot(dx, dy, dz); hit = d > 0.05 && W.ray(x, o.y + 1.6, z, dx / d, dy / d, dz / d, d, { noWater: true, skip: post }); if (!hit) return null; } return hit; };
  for (const [name, x, z] of [['Village', -549, 3164], ['FiDi', 500, 5908], ['LES', 1542, 4295], ['Midtown', 300, -723]]) {
    if (part && part !== name) continue;
    const mid = {}, sd = {}; let at = null; await R.go(x, z, 0); R.sim(10); p = G.player;   // (the street there, or the next ones to it: a block may be all landmarks, with walls of their own)
    for (const [ox, oz] of [[0, 0], [0, -90], [90, 0], [-90, 0], [0, 90], [90, -90], [-90, -90]]) if (!at) { const s = RP.Roads.snap(x + ox, z + oz); for (let k = 1; k < 9 && !at; k++) for (const side of [1, -1]) { const m = s.e.L * k / 9; RP.Roads.at(s.e, m, 0, mid); RP.Roads.at(s.e, m, side, sd); const dx = sd.x - mid.x, dz = sd.z - mid.z, l = Math.hypot(dx, dz), h = W.ray(mid.x, 1, mid.z, dx / l, 0, dz / l, 30, { noWater: true, skip: b => b.kind !== 'building' });
      if (h && W.near(h.x, h.z, 0.3, []).some(b => b.kind === 'building' && b.hx > 3)) { at = { x: h.x - dx / l * 0.7, z: h.z - dz / l * 0.7, yaw: mid.yaw, w: Math.sign(RP.M.wrap(Math.atan2(dx, dz) - mid.yaw)) }; break; } } }
    if (!at) { rows.push(name + ': no wall found'); out['bad ' + name] = 1; continue; } await R.go(at.x, at.z, at.yaw); R.sim(20); p = G.player;
    const why = {}, jl = []; let bad = 0, clip = 0, jump = 0, hid = 0, stuck = 0, tot = 0, big = 0, lx = null, ld = 0, dist0 = 0;
    for (const off of [0, 0.7, -0.7, 1.5, -1.5, 3]) {
      p.pos.set(at.x, W.ground(at.x, at.z, 1).y, at.z); p.ppos = null; p.speed = 0; lx = null; const yaw = at.yaw;
      // (the feet go straight on however the view is turned, with a slow weave into the wall)
      hold(0, 0, 200, i => { C.yaw = yaw + off + Math.sin(i / 40) * 0.25; const w = yaw + at.w * 0.25 + Math.sin(i / 25) * 0.5 - C.yaw; R.move(-Math.sin(w), Math.cos(w)); const c = cam.position; tot++;
        const bx = inside(c.x, c.y, c.z, 0) || (p.actor.root.visible && behind(c)); if (bx) { bad++; const k = bx.kind || (bx.box ? 'behind ' + bx.box.kind : 'behind ground'); why[k] = (why[k] || 0) + 1; } else if (inside(c.x, c.y, c.z, 0.1)) clip++; if (!p.actor.root.visible) hid++; if (i > 60 && Math.hypot(p.vel.x, p.vel.z) < 0.5) stuck++;
        const d = c.distanceTo(p.pos); if (lx != null) { const j = Math.abs(d - ld); if (j > 0.25 && i > 5) { jump++; if (jl.length < 3) jl.push([f1(off), i, f1(ld), f1(d)]); } if (i > 5) big = Math.max(big, j); } lx = 1; ld = d; dist0 += d; });
    }
    rows.push(`${name}: in a wall ${bad}, near clip ${clip}, jumps ${jump} (worst ${f1(big)} m), body hidden ${hid}, stuck ${stuck} of ${tot}, mean distance ${f1(dist0 / tot)} ${JSON.stringify(why)} ${JSON.stringify(jl)}`); out['bad ' + name] = bad;
  }
  out.rows = rows; return out;
}, process.env.PART || '');
const { rows, ...n } = r; log(JSON.stringify(n)); rows.forEach(s => log(s));
if (n.firstMove) { ok('starts within 50 ms', n.firstMove <= 50); ok('jogs within 350 ms', n.toJog <= 350); ok('stops from a jog within 0.7 m', n.stopJog[0] <= 0.7); ok('turns back within 500 ms', n.reverseJog <= 500); }
ok('camera never in a wall', Object.keys(n).filter(k => /^bad/.test(k)).every(k => n[k] === 0));
