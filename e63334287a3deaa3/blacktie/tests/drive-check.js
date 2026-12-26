// A car against the coast road's banks, walls and tunnels. From the repo root: NODE_PATH=$(npm root -g) node e63334287a3deaa3/blacktie/tests/drive-check.js [part]
// drift: every 12 m of the road, drift off it at about 85 km/h, shallow and sharp, to both sides, then steer back (reversing if stopped), as a player would.
// traffic: the bystanders' cars, along the whole road and where it ends.
// The car must never lie on its side or sink into the road, the cliff road's walls must hold it, and it must nearly always get going again.
const { ok, page, run } = require('./lib');
run({
  async drift(b) {
    const p = await page(b), r = await p.evaluate(() => {
      const t = __RP__, V = RP.Vehicles; t.start('chase'); RP._noDraw = true; t.step(20); V.clear(); const L = RP.map.driveLine, out = [], v = V.spawn('spider', 30, 17, 0, '#ffffff', 3), dt = 1 / 60; let acc = 0;
      const on = (x, z) => { let m = [1e9, 0, 0, 0]; for (let j = 1; j < L.length; j++) { const A = L[j - 1], B = L[j], ux = B[0] - A[0], uz = B[1] - A[1], n = ux * ux + uz * uz, q = Math.max(0, Math.min(1, ((x - A[0]) * ux + (z - A[1]) * uz) / n)), d = Math.hypot(x - A[0] - ux * q, z - A[1] - uz * q); if (d < m[0]) m = [d, A[2] + (B[2] - A[2]) * q, j, q]; } return m; };
      const ahead = (j, q, far) => { for (; j < L.length; j++, q = 0) { const A = L[j - 1], B = L[j], n = Math.hypot(B[0] - A[0], B[1] - A[1]), left = n * (1 - q); if (left >= far) { const f = q + far / n; return [A[0] + (B[0] - A[0]) * f, A[1] + (B[1] - A[1]) * f]; } far -= left; } return L[L.length - 1]; };
      for (let i = 1; i < L.length - 2; i++) { const a = L[i - 1], c = L[i], len = Math.hypot(c[0] - a[0], c[1] - a[1]);
        for (; acc < len; acc += 12) { const f = acc / len, yaw = Math.atan2(c[0] - a[0], c[1] - a[1]);
          for (const off of [-0.2, 0.2, -0.45, 0.45]) { Object.assign(v, { dead: false, hp: 1e6, yaw: yaw + off, v: 24, vy: 0, air: false, slip: 0, steer: 0, pitch: 0, roll: 0 }); v.pos.set(a[0] + (c[0] - a[0]) * f, a[2] + (c[2] - a[2]) * f, a[1] + (c[1] - a[1]) * f); V.syncBox(v);
            let roll = 0, fell = false, back = -1, slow = 0, rev = 0, good = 0; for (let k = 0; k < 600; k++) { let thr = 1, st = 0; const m = on(v.pos.x, v.pos.z);
              if (k >= 45) { const g = ahead(m[2], m[3], 14), e = RP.M.wrap(Math.atan2(g[0] - v.pos.x, g[1] - v.pos.z) - v.yaw); if (rev > 0) { rev -= dt; thr = -1; st = -Math.sign(e); } else { st = Math.max(-1, Math.min(1, e * 2)); thr = v.v > 14 ? 0 : 1; slow = Math.abs(v.v) < 1.2 ? slow + dt : 0; if (slow > 0.7) { slow = 0; rev = 1.1; } } }
              V.drive(v, dt, thr, st, false); V.syncBox(v); roll = Math.max(roll, Math.abs(v.roll) * 57.3); if (v.pos.y < m[1] - 2.5) { fell = true; break; } if (k > 60 && m[0] < 3 && v.v > 7) { if (++good > 40) { back = k; break; } } else good = 0; }
            out.push({ at: v && [Math.round(a[0] + (c[0] - a[0]) * f), Math.round(a[1] + (c[1] - a[1]) * f), off], roll: Math.round(roll), fell, back }); } }
        acc -= len; }
      return out; });
    const some = f => r.filter(f), at = l => l.map(o => o.at.join(' ')), side = some(o => o.roll > 35), fell = some(o => o.fell), shallow = some(o => o.fell && Math.abs(o.at[2]) < 0.3), stuck = some(o => !o.fell && o.back < 0), bk = some(o => o.back > 0).map(o => o.back / 60).sort((x, y) => x - y);
    console.log(r.length + ' drifts: on its side ' + side.length + ', over the edge ' + fell.length + ' (shallow ' + shallow.length + '), not back on the road in 10 s ' + stuck.length + ', middle time back ' + bk[bk.length >> 1].toFixed(1) + ' s, slowest tenth ' + bk[Math.floor(bk.length * 0.9)].toFixed(1) + ' s');
    if (process.env.LIST) console.log('fell', at(fell).join(', '), '\nstuck', at(stuck).join(', '));
    ok(!side.length, 'never on its side', at(side).slice(0, 12)); // (in the far town, x 1340 on, the gaps between the houses are garden slopes: a car rolls down those, it doesn't fall)
    const cliff = l => l.filter(o => o.at[0] < 1340 && !(o.at[0] > 830 && o.at[0] < 850)); ok(!cliff(fell).length, 'nobody goes over the cliff road\'s edge', at(cliff(fell))); ok(fell.length <= 22, 'few roll away in the far town', at(fell)); ok(stuck.length <= r.length * 0.035, 'gets going again', at(stuck).slice(0, 20));
  },
  // the launch against the pier, the breakwaters with their boulders and the lighthouse mole: from all round, straight at them; the hull must never be inside one
  async boat(b) {
    const p = await page(b), r = await p.evaluate(() => {
      const t = __RP__, V = RP.Vehicles, W = RP.W; t.start('job-launch'); RP._noDraw = true; t.step(10); const v = V.list.find(o => o.ty.water), h = [v.pos.x, v.pos.z], bad = []; let n = 0; for (let k = 0; k < 120; k++) { V.drive(v, 1 / 60, 0, 0, false); V.syncBox(v); } const moved = Math.hypot(v.pos.x - h[0], v.pos.z - h[1]);
      const moles = W.boxes.filter(q => q.kind === 'mole' || q.kind === 'rocks'), inside = (x, z) => moles.some(q => { const dx = x - q.x, dz = z - q.z, c = Math.cos(q.yaw), s = Math.sin(q.yaw); return Math.abs(dx * c - dz * s) < q.hx && Math.abs(dx * s + dz * c) < q.hz; });
      for (const m of moles) for (let a = 0; a < 12; a++) { const A = a * Math.PI / 6, R = Math.max(m.hx, m.hz) + 14, x = m.x + Math.sin(A) * R, z = m.z + Math.cos(A) * R; if (W.ground(x, z, 0.3).y > -1.5 || W.near(x, z, 4, []).some(q => q !== v.box && q.y0 < 1)) continue; n++;
        Object.assign(v, { yaw: A + Math.PI, v: 12, slip: 0, steer: 0 }); v.pos.x = x; v.pos.z = z; V.syncBox(v); for (let k = 0; k < 240; k++) { V.drive(v, 1 / 60, 1, 0, false); V.syncBox(v); if (inside(v.pos.x, v.pos.z)) { bad.push([Math.round(m.x), Math.round(m.z), a * 30]); break; } } }
      return { n, bad, moved, moles: moles.length };
    });
    console.log(r.n + ' runs at ' + r.moles + ' breakwaters'); ok(r.n > 8, 'runs made', r.n); ok(!r.bad.length, 'the hull stays outside', r.bad.slice(0, 10)); ok(r.moved < 0.3, 'the launch lies clear of the pier', r.moved);
  },
  // the bystanders' cars: along the whole road, each kind both ways, without touching anything; and where their road ends in front of
  // the player they pull over at the kerb, one behind the other
  async traffic(b) {
    const p = await page(b); await p.waitForFunction('window.__late', null, { timeout: 90000 });
    const ends = await p.evaluate(() => { const RP = __RP__.RP, G = RP.G, TR = RP.Traffic, L = RP.map.driveLine, out = {}; RP._noDraw = true; RP.AI.step = () => {}; let i = L.length - 1; while (L[i][3] < 7) i--;   // (the guards are left out of it: at a shot the drivers get out)
      const e = L[i - 1];
      for (const [name, x, z, y, yaw] of [['west', 23, 18.4, 3.5, 1.35], ['east', e[0] + 2, e[1] - 6, e[2] + 1.5, -1.2]]) for (const seed of [1, 2]) { Math.random = RP.M.rng(seed); __RP__.start('free', 0); const me = G.player; me.godT = me.graceT = 1e9; me.pos.set(x, RP.W.ground(x, z, y, 3).y, z); me.yaw = RP.Cam.yaw = yaw; RP.Cam.reset(me);
        const o = out[name + ' ' + seed] = { left: 0, hurt: [], most: 0 }, near = v => v.pos.distanceTo(me.pos) < 70; for (let k = 0; k < 60 * 45; k++) { __RP__.step(1); o.left = Math.max(o.left, TR.left.length); TR.list.forEach(v => { if (v.hp < 100 && near(v)) o.hurt.push([Math.round(v.pos.x), Math.round(v.pos.z)]); }); }
        const at = TR.list.filter(v => v.traffic.berth != null && Math.abs(v.v) < 0.1); o.most = at.length; o.gap = Math.min(...at.map(v => Math.min(99, ...at.filter(q => q !== v).map(q => q.pos.distanceTo(v.pos) - (q.ty.len + v.ty.len) / 2))));
        o.off = Math.min(...at.map(v => { let d = 1e9; for (let j = 1; j < L.length; j++) d = Math.min(d, (() => { const ux = L[j][0] - L[j - 1][0], uz = L[j][1] - L[j - 1][1], f = Math.max(0, Math.min(1, ((v.pos.x - L[j - 1][0]) * ux + (v.pos.z - L[j - 1][1]) * uz) / (ux * ux + uz * uz))); return Math.hypot(L[j - 1][0] + ux * f - v.pos.x, L[j - 1][1] + uz * f - v.pos.z); })()); return d; })); }
      return out; });
    for (const k in ends) { const o = ends[k]; ok(!o.left && !o.hurt.length, 'at the ' + k + ' end nobody runs into anything', o); ok(o.most >= 1 && o.gap > 2 && o.off > 2.2, 'at the ' + k + ' end they wait at the kerb', o); }
    const r = await p.evaluate(() => { const RP = __RP__.RP, G = RP.G, V = RP.Vehicles, TR = RP.Traffic, W = RP.W, L = RP.map.driveLine, me = G.player, cum = [0], out = []; let n = 0; TR.clear(); V.list.filter(v => v.pos.x > 20 && !v.ty.water).forEach(v => V.remove(v)); G.civilians.concat(G.guards).forEach(c => { c.pos.y = -60; });
      for (let i = 1; i < L.length; i++) cum.push(cum[i - 1] + Math.hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1])); const at = s => { let i = 1; while (i < L.length - 1 && cum[i] < s) i++; const f = (s - cum[i - 1]) / (cum[i] - cum[i - 1]), q = j => L[i - 1][j] + (L[i][j] - L[i - 1][j]) * f; return [q(0), q(1), q(2), Math.atan2(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1])]; };
      TR.hit = v => out.push([v.type, 'hard', Math.round(v.pos.x), Math.round(v.pos.z)]);
      for (const type of ['city', 'berlina', 'spider']) for (const dir of [1, -1]) for (const cruise of [11, 14.5]) for (let s0 = 40; s0 < TR.len - 230; s0 += 170) { const s1 = dir > 0 ? s0 : s0 + 170, a = at(s1), h = a[3] + (dir < 0 ? Math.PI : 0), x = a[0] - Math.cos(h) * 1.65, z = a[1] + Math.sin(h) * 1.65, v = V.spawn(type, x, z, h, '#fff'); v.pos.y = W.ground(x, z, a[2] + 1.2, 1.6).y; V.syncBox(v);
        v.traffic = { dir, s: s1, cruise, a: null, waitT: 0, hornT: 0, stuck: 0, panic: 0 }; v.v = cruise * 0.8; TR.list.push(v); me.pos.set(a[0], a[2] + 60, a[1]); n++; let k = 0;
        for (; k < 60 * 26 && (v.traffic.s - s1) * dir < 172; k++) { TR.step(v, 1 / 60); V.syncBox(v); if (v.hp < 100) { out.push([type, dir, Math.round(v.pos.x), Math.round(v.pos.z)]); break; } } if (k >= 60 * 26) out.push([type, dir, 'slow', Math.round(v.pos.x), Math.round(v.pos.z)]);
        TR.list.splice(TR.list.indexOf(v), 1); v.traffic = null; V.remove(v); }
      return { n, out }; });
    ok(r.n > 60 && !r.out.length, 'no car touches a wall on its way along the road', r);
  }
});
