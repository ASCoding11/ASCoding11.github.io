// Battle Royale
// straight onto the island beside a chest, without the flight; the bots are taken out of the plane and stand still far away, with nothing in their hands
const land = async t => {
  await t.press('#play'); await t.needs(() => __dz.inMatch && __dz.matchT() > 0.5, 9000, 'the match never began');
  await t.eval(() => {
    const c = window.__c = __dz.chests.find(c => c.present); __dz.teleport(c.x - Math.sin(c.yaw) * 1.6, c.z - Math.cos(c.yaw) * 1.6, c.y);
    for (const b of __dz.bots.values()) { b.st = 'ground'; b.local = false; b.pos.set(c.x < 120 ? 200 : 40, 0, c.z < 120 ? 200 : 40); b.pos.y = __dz.groundAt(b.pos.x, b.pos.z, 200); }
  }); await t.run(200);
};
// bots out of the match one by one, by another bot's hand, until n are left
const leave = (t, n) => t.eval(n => { const l = [...__dz.bots.values()]; for (const b of l.slice(n)) __dz.damageEntity(b, 999, false, l[0].id, b.pos.clone(), 'ar'); return __dz.aliveIds().length; }, n);
// one bot held seven metres in front of you on open ground, and your own gun turned to it
const foe = t => t.eval(() => {
  const D = __dz, p = D.player, b = window.__b = [...D.bots.values()].find(b => b.alive), g = (x, z) => D.groundAt(x, z, 200), V = (x, y, z) => p.pos.clone().set(x, y, z); let at = null;
  for (let x = 50; x < 190 && !at; x += 5) for (let z = 50; z < 190 && !at; z += 5) {
    const y = g(x, z); if (y < 3 || [-5, -2, 2, 4, 7].some(d => Math.abs(g(x, z + d) - y) > 0.3)) continue;
    if ([-1, 0, 1].every(s => [0.6, 1.4, 2.4].every(h => D.lineClear(V(x + s, y + h, z - 5), V(x + s, y + h, z + 8))))) { at = [x, y, z + 7]; D.teleport(x, z, y); }
  }
  if (at) window.__pin = setInterval(() => { b.st = 'ground'; b.local = b.present = b.hittable = true; b.pos.set(...at); b.vel.set(0, 0, 0); b.inv = [null, null, null, null]; if (window.__aim) D.aimAt(b); }, 16); return !!at;
});
// on open ground with nothing lying about: only what a test puts there can be picked up
const field = async t => { await land(t); t.need(await foe(t), 'no clear ground for a bot'); await t.eval(() => { __dz.chests.forEach(c => { c.present = false; }); __dz.items.clear(); __dz.itemList.length = 0; }); await t.run(50); };
const hit = (t, who, amt, by) => t.eval(([who, amt, by]) => { const D = __dz, e = who === 'me' ? D.player : D.bots.get(who); D.damageEntity(e, amt, false, by, e.pos.clone(), 'ar'); }, [who, amt, by]);
const mode = (id, opts) => ({ flags: { 'driftfall:mode': id, ['driftfall:opts:' + id]: JSON.stringify(opts || {}) } });

// Duos or Trios on open ground: your bot team-mates alive (the first seven metres from you), every other bot parked far off
const squad = async t => { await field(t); await t.eval(() => { const D = __dz, p = D.player, tm = D.teamOf(D.roster[0]), all = [...D.bots.values()]; clearInterval(__pin);
  window.__mates = all.filter(b => D.teamOf(b.id) === tm); window.__mate = __mates[0]; window.__them = all.find(b => !__mates.includes(b)).id;
  for (const b of all) if (!__mates.includes(b)) { b.ai = null; b.pos.set(232, D.groundAt(232, 232, 80), 232); }
  window.__put = (b, x, z) => { b.st = 'ground'; b.local = b.alive = b.present = true; b.pos.set(x, D.groundAt(x, z, p.pos.y + 0.6), z); b.vel.set(0, 0, 0); b.hp = 100; b.ai.goal = null; b.ai.path = []; b.ai.target = null; };
  __put(__mate, p.pos.x, p.pos.z + 7); }); };
// knocks down you ('me') or a bot team-mate, and has the first team-mate think at once
const down = (t, who) => t.eval(who => { const D = __dz, e = who === 'me' ? D.player : D.bots.get(who); D.damageEntity(e, 500, false, __them, e.pos.clone(), 'ar'); __mate.ai.think = 0; }, who);
const goal = t => t.eval(() => { const g = __mate.ai.goal; return g ? g.rev || (g.storm ? 'storm' : 'other') : 'none'; });

// on the page: the part of the belt's front that a thigh is in front of, looked at straight from the hips' front
const beltHid = () => { const p = __dz.player, m = p.model, V = p.pos.constructor, M = m.matrix.constructor, P = __dz.LEG_GEO.attributes.position; m.updateMatrixWorld(true);
          const g = m.children.find(c => c.isSkinnedMesh).geometry, B = g.attributes.position, I = g.index, face = [], on = n => g.attributes.skinIndex.getY(n) === 0 && g.attributes.skinWeight.getY(n) > .999; for (let n = 0; n < (I || B).count; n += 3) { const t = [0, 1, 2].map(o => I ? I.getX(n + o) : n + o); if (t.every(on)) face.push(t.map(i => new V().fromBufferAttribute(B, i))); }
          // where the hips' front face is at x,y (their triangles, looked at from the front; none there: no belt there to hide)
          const front = (x, y) => { let z = null; for (const [a, b, c] of face) { const D = (b.y - c.y) * (a.x - c.x) + (c.x - b.x) * (a.y - c.y); if (!D) continue; const u = ((b.y - c.y) * (x - c.x) + (c.x - b.x) * (y - c.y)) / D, v = ((c.y - a.y) * (x - c.x) + (a.x - c.x) * (y - c.y)) / D; if (u < -1e-6 || v < -1e-6 || u + v > 1 + 1e-6) continue; const q = u * a.z + v * b.z + (1 - u - v) * c.z; if (z === null || q < z) z = q; } return z; };
          const hips = m.userData.bones[0]; hips.updateMatrix(); const inv = new M().multiplyMatrices(m.matrixWorld, hips.matrix).invert(), tris = [];
          for (const L of m.userData.legs) { L.updateMatrix(); const A = new M().multiplyMatrices(m.matrixWorld, L.matrix).premultiply(inv); for (let n = 0; n < P.count; n += 3) if (Math.max(P.getY(n), P.getY(n + 1), P.getY(n + 2)) > -.3) tris.push([0, 1, 2].map(o => new V().fromBufferAttribute(P, n + o).applyMatrix4(A))); }
          let hid = 0, all = 0; for (let i = -10; i <= 10; i++) { const x = i * .03; for (let j = 0; j < 5; j++) { const y = .84 + j * .027, z = front(x, y); if (z === null || z > 0) continue; all++;
            if (tris.some(([a, b, c]) => { const D = (b.y - c.y) * (a.x - c.x) + (c.x - b.x) * (a.y - c.y), u = ((b.y - c.y) * (x - c.x) + (c.x - b.x) * (y - c.y)) / D, v = ((c.y - a.y) * (x - c.x) + (a.x - c.x) * (y - c.y)) / D; return u >= 0 && v >= 0 && u + v <= 1 && u * a.z + v * b.z + (1 - u - v) * c.z < z - .003; })) hid++; } }
          return hid / all; };
// on the page: how far below the belt the open top of a trouser leg comes (the belt's lower edge is .826 up the hips)
const legGap = () => { const p = __dz.player, m = p.model, V = p.pos.constructor, M = m.matrix.constructor, P = __dz.LEG_GEO.attributes.position; m.updateMatrixWorld(true);
          const hips = m.userData.bones[0]; hips.updateMatrix(); const inv = new M().multiplyMatrices(m.matrixWorld, hips.matrix).invert(); let worst = 0;
          for (const L of m.userData.legs) { L.updateMatrix(); const A = new M().multiplyMatrices(m.matrixWorld, L.matrix).premultiply(inv), c = new V().applyMatrix4(A), top = Array(8).fill(-9);
            for (let n = 0; n < P.count; n++) { if (P.getY(n) < -.3) continue; const v = new V().fromBufferAttribute(P, n).applyMatrix4(A), k = Math.floor((Math.atan2(v.z - c.z, v.x - c.x) / (2 * Math.PI) + 1) * 8) % 8; if (v.y > top[k]) top[k] = v.y; }
            worst = Math.max(worst, .826 - Math.min(...top)); }
          return worst; };
// on the page: stands you on a ramp (window[which]) heading up it, down it or across it
const onRamp = ([which, place]) => { const D = __dz, p = D.player, r = window[which], at = [[r.ax0 + 2, r.az0 + .3], [r.ax1 - .3, r.az0 + 2], [r.ax0 + 2, r.az1 - .3], [r.ax0 + .3, r.az0 + 2]],
          h = at.map(c => D.rampH(r, c[0], c[1])), i = h.indexOf(Math.max(...h)), [dx, dz] = [[0, -1], [1, 0], [0, 1], [-1, 0]][i], cx = r.ax0 + 2, cz = r.az0 + 2;   // (dx, dz: uphill)
          const [x, z, y, yaw] = place === 'up' ? [cx - dx * 1.8, cz - dz * 1.8, r.base + .6, Math.atan2(-dx, -dz)] : place === 'down' ? [cx + dx * 1.8, cz + dz * 1.8, r.base + 4.15, Math.atan2(dx, dz)]
            : [cx - Math.abs(dz) * 1.8, cz - Math.abs(dx) * 1.8, r.base + 2.15, Math.atan2(-Math.abs(dz), -Math.abs(dx))];
          D.keys.clear(); D.teleport(x, z, y); p.yaw = yaw; p.vel.set(0, 0, 0); window.__on = r; };
// on the page, running on the ramp window.__on: how far the lowest sole corner is over it (null off the ramp or slow)
const shoeLow = () => { const D = __dz, p = D.player, m = p.model, V = p.pos.constructor, r = window.__on, h = D.rampH(r, p.pos.x, p.pos.z);
            if (!(p.onGround && h >= 0 && Math.abs(h - p.pos.y) < .06 && Math.hypot(p.vel.x, p.vel.z) > 5)) return null; m.updateMatrixWorld(true);
            let min = 9;
            for (const L of m.userData.legs) { L.updateMatrix(); const a = L.ank || 0, k = -L.k;
              for (const x of [-.12, .12]) for (const z0 of [-.27, .16]) {   // the sole's corners: tipped at the ankle, then bent at the knee
                const y1 = -.095, z1 = z0 + .035, ay = Math.cos(a) * y1 - Math.sin(a) * z1 - .775, az = Math.sin(a) * y1 + Math.cos(a) * z1 - .035;
                const v = new V(x, Math.cos(k) * (ay + .42) - Math.sin(k) * (az + .035) - .42, Math.sin(k) * (ay + .42) + Math.cos(k) * (az + .035) - .035).applyMatrix4(L.matrix).applyMatrix4(m.matrixWorld);
                const g = D.rampH(r, v.x, v.z); if (g >= 0) min = Math.min(min, v.y - g); } }
            return min; };
// on the page: fires `gun` from a figure (you, or the bot as another window's player, told only what a shot sends) through a
// burst and takes down, every frame, how far the shoulder went back, the gun left the shoulder, the feet moved and the
// head came off its spot, and at the peaks how much of the drawn head a shot from the side counts
const kickRun = async ([gun, who]) => { const D = __dz, e = who === 'me' ? D.player : window.__b, m = e.model, u = m.userData, V = e.pos.constructor, W = D.WEAP[gun];
  const at = (o, x, y, z) => new V(x, y, z).applyMatrix4(o.matrixWorld), ank = L => { L.updateMatrix(); const a = L.ank || 0, k = -L.k, ay = Math.cos(a) * -.095 + Math.sin(a) * .02 - .775, az = Math.sin(a) * -.095 - Math.cos(a) * .02 - .035;
    return new V(0, Math.cos(k) * (ay + .42) - Math.sin(k) * (az + .035) - .42, Math.sin(k) * (ay + .42) + Math.cos(k) * (az + .035) - .035).applyMatrix4(L.matrix).applyMatrix4(m.matrixWorld); };
  const read = () => { m.updateMatrixWorld(true); const s = u.bones[3].getWorldPosition(new V()), fx = -Math.sin(e.yaw), fz = -Math.cos(e.yaw);
    return { back: -(s.x - e.pos.x) * fx - (s.z - e.pos.z) * fz, hold: at(u.gun, 0, 0, .12).distanceTo(s), feet: u.legs.map(ank), head: at(u.bones[1], 0, .83, 0) }; };
  const covered = () => { const fx = -Math.sin(e.yaw), fz = -Math.cos(e.yaw), S = .04, tris = [], cells = new Set();
    m.traverse(o => { if (!o.isSkinnedMesh || !o.visible) return; const G = o.geometry, si = G.attributes.skinIndex, I = G.index, v = new V(), id = k => I ? I.getX(k) : k;
      for (let i = 0; i < (I ? I.count : G.attributes.position.count); i += 3) { const k = [id(i), id(i + 1), id(i + 2)]; if (k.every(q => si.getX(q) === 7)) tris.push(k.map(q => { o.getVertexPosition(q, v).applyMatrix4(o.matrixWorld); return [(v.x - e.pos.x) * fx + (v.z - e.pos.z) * fz, v.y - e.pos.y]; })); } });
    for (const [a, b, c] of tris) { const den = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]); if (Math.abs(den) < 1e-10) continue;
      for (let i = Math.ceil(Math.min(a[0], b[0], c[0]) / S); i <= Math.max(a[0], b[0], c[0]) / S; i++) for (let j = Math.ceil(Math.min(a[1], b[1], c[1]) / S); j <= Math.max(a[1], b[1], c[1]) / S; j++) {
        const l1 = ((b[1] - c[1]) * (i * S - c[0]) + (c[0] - b[0]) * (j * S - c[1])) / den, l2 = ((c[1] - a[1]) * (i * S - c[0]) + (a[0] - c[0]) * (j * S - c[1])) / den; if (l1 >= 0 && l2 >= 0 && l1 + l2 <= 1) cells.add(i + ' ' + j); } }
    let all = 0, hit = 0;
    for (const s of [-1, 1]) for (const c of cells) { const [i, j] = c.split(' ').map(Number), q = D.raycast([e.pos.x + fx * i * S - fz * s * 2.5, e.pos.y + j * S, e.pos.z + fz * i * S + fx * s * 2.5], [fz * s, 0, -fx * s], 4, null, true).hit;
      if (q && q.kind === 'map') continue; all++; if (q && q.ent === e && q.head) hit++; }
    return all ? hit / all : 0; };
  const shot = () => { if (who === 'me') { D.fire(); return; } const o = e.pos.clone(), fx = -Math.sin(e.yaw), fz = -Math.cos(e.yaw); o.x += fx * .6; o.z += fz * .6; o.y += 1.4;
    D.handleEvent(e.id || D.bots.keys().next().value, { k: 's', m: D.curMatch, w: gun, r: 0, o: [o.x, o.y, o.z], e: [[o.x + fx * 30, o.y, o.z + fz * 30]] }); };
  const rest = read(), t0 = performance.now(), n = Math.max(3, Math.min(10, Math.round(1.2 / W.rate))), out = { back: 0, one: 0, hold: 0, feet: 0, head: 0, side: 1, after: 0, end: 0 };
  let fired = 0, next = 0;
  await new Promise(done => { const step = () => { const t = (performance.now() - t0) / 1000; if (fired < n && t >= next) { shot(); fired++; next += W.rate; }
      const q = read(), back = q.back - rest.back; out.back = Math.max(out.back, back); if (fired === 1) out.one = Math.max(out.one, back);
      out.hold = Math.max(out.hold, Math.abs(q.hold - rest.hold)); out.feet = Math.max(out.feet, ...q.feet.map((f, i) => f.distanceTo(rest.feet[i])));
      out.head = Math.max(out.head, Math.hypot(q.head.x - e.pos.x, q.head.z - e.pos.z)); if (back > out.back - .002 || Math.abs(t - next + W.rate - .06) < .012) out.side = Math.min(out.side, covered());
      const since = t - (n - 1) * W.rate; if (fired === n && since > 1.2) { out.end = back; done(); return; } if (fired === n && since > 0 && back > .012) out.after = since; setTimeout(step, 16); }; step(); });
  return out; };
// on the page: a burst from the Assault Rifle, cut off while the kick is still in the shoulder (a glider opened, down, or out),
// and afterwards how far the shoulder is behind its place in the first frames the figure can kick again
const kickLeft = async ([who, how]) => { const D = __dz, e = who === 'me' ? D.player : window.__b, u = e.model.userData, V = e.pos.constructor;
  const back = () => { e.model.updateMatrixWorld(true); const s = u.bones[3].getWorldPosition(new V()); return (s.x - e.pos.x) * Math.sin(e.yaw) + (s.z - e.pos.z) * Math.cos(e.yaw); };
  const wait = ms => new Promise(r => setTimeout(r, ms)), rest = back();
  for (let i = 0; i < 3; i++) { if (who === 'me') D.fire(); else { const fx = -Math.sin(e.yaw), fz = -Math.cos(e.yaw), o = [e.pos.x + fx * .6, e.pos.y + 1.4, e.pos.z + fz * .6]; D.handleEvent(e.id || D.bots.keys().next().value, { k: 's', m: D.curMatch, w: 'ar', r: 0, o, e: [[o[0] + fx * 30, o[1], o[2] + fz * 30]] }); } await wait(D.WEAP.ar.rate * 1000 + 8); }
  const was = back() - rest, set = v => { if (how === 'gliding') e.glide = v; else if (how === 'down') e.dn = v; else { e.alive = !v; e.dieT = 0; } };
  set(true); await wait(how === 'out' ? 300 : 1200); const kept = (u.rcx || 0) + (u.rcs || 0); set(false);
  let left = 0, n = 0; for (let i = 0; i < 90 && n < 6; i++) { await wait(16); if (!(u.dk > 0 || u.rk > 0) && !u.fall) { left = Math.max(left, back() - rest); n++; } }
  return { was, kept, left, n }; };
// how close the two soles come over a second of holding one key (the knee is bent by the shader, so it is worked out here)
// how near the two soles come while a key is held. spot: a place on a slope to step on; the player is put back there before
// every frame, so it stays on that slope (running, it is off it in half a second, and the landing is what gets measured)
const feetGap = t => async (key, spot) => { const run = async ms => { if (!spot) return t.run(ms); for (let i = 0; i < ms; i += 34) { await t.eval(([x, y, z]) => { __dz.player.pos.set(x, y, z); __dz.player.vel.y = 0; }, spot); await t.run(34); } };
        await t.eval(key => { __dz.keys.clear(); __dz.keys.add(key); }, key); await run(500); let least = 9;
        for (let i = 0; i < 24; i++) { await run(34); least = Math.min(least, await t.eval(spot => { const p = __dz.player, m = p.model, V = p.pos.constructor; if (spot && !p.onGround) return 0; m.updateMatrixWorld(true);
          const f = m.userData.legs.map(L => { const a = .0831 - .1625 - L.k; L.updateMatrix(); return new V(0, -.4215 * Math.cos(.0831) - .4414 * Math.cos(a), -.4215 * Math.sin(.0831) - .4414 * Math.sin(a)).applyMatrix4(L.matrix).applyMatrix4(m.matrixWorld); }); return f[0].distanceTo(f[1]); }, spot)); }
        await t.eval(() => { __dz.keys.clear(); }); return +least.toFixed(2); };
// a Mac shortcut, such as Cmd and a letter: the letter's own keyup never comes
const cmd = (t, code, key) => t.eval(([code, key]) => { const say = (type, code, key, metaKey) => (document.activeElement || document.body).dispatchEvent(new KeyboardEvent(type, { code, key, metaKey, bubbles: true, cancelable: true })); say('keydown', 'MetaLeft', 'Meta', true); say('keydown', code, key, true); say('keyup', 'MetaLeft', 'Meta', false); }, [code, key]);
export default {
  ready: () => window.__dz && !document.querySelector('#menu').hidden,
  start: async t => { await t.press('#play'); await t.needs(() => __dz.inMatch && __dz.matchT() > __dz.busLine.tIn, 15000, 'the plane never set off'); },
  playing: () => __dz.state === 'playing' && __dz.inMatch && __dz.player.alive && document.querySelector('#pause').hidden,
  now: () => { const p = __dz.player; return [p.pos.x, p.pos.y, p.pos.z, __dz.matchT()].map(v => +v.toFixed(2)); },
  play: async t => {
    if (t.touch) { await t.run(1500); await t.drag(...await t.mid('#tJump'), ...await t.mid('#tJump'), 150); await t.needs(() => __dz.player.st === 'fall', 1000, 'Jump did not leave the plane'); const [x, y] = await t.mid('#tStick'); await t.drag(x, y, x + 10, y - 45, 1500); }
    else { await t.run(1500); await t.key(' ', 100); await t.needs(() => __dz.player.st === 'fall', 1000, 'Space did not leave the plane'); await t.key('w', 1500); }
    await t.needs(() => __dz.player.st === 'ground', 40000, 'never landed'); if (t.touch) { const [x, y] = await t.mid('#tStick'); await t.drag(x, y, x + 10, y - 45, 700); } else await t.key('w', 700);
  },
  pause: t => (t.touch ? t.press('#tPause') : t.eval(() => document.exitPointerLock())), paused: () => !document.querySelector('#pause').hidden, resume: t => t.press('#resume'),
  more: t => t.run(700),

  restart: async t => { await t.eval(() => { const p = __dz.player; __dz.damageEntity(p, 999, false, [...__dz.bots.keys()][0], p.pos.clone(), 'ar'); }); await t.needs(() => !document.querySelector('#end').hidden, 5000, 'the end screen never came'); await t.fits('the end screen'); await t.run(300); await t.press('#again'); await t.needs(() => __dz.inMatch && __dz.matchT() < 3 && __dz.player.alive, 3000, 'Play again started nothing'); },
  fresh: () => __dz.player.alive && __dz.player.hp === 100 && __dz.myKills === 0 && __dz.player.st === 'bus' && __dz.aliveIds().length === 12 && document.querySelector('#end').hidden,
  toSave: async t => { await t.load(true); await t.press('#modePick button:nth-child(5)'); await t.page.fill('#name', 'Gale'); },
  saves: ['driftfall:mode', 'driftfall:name', 'driftfall:col'], saved: () => [document.querySelector('#name').value, document.querySelector('#modePick [aria-checked=true]').textContent, __dz.modePref],

  rules: {
    'a hit shows a big mark and a red edge on the side it came from': async t => {
      await field(t);
      for (const [name, side, turn, at] of [['left', -1, -Math.PI / 2, '16% 50%'], ['right', 1, Math.PI / 2, '84% 50%']]) {
        await t.eval(side => { const D = __dz, p = D.player; p.yaw = 0; p.pitch = 0; p.hp = 100; const from = p.pos.clone(); from.x += side * 12;
          const b = [...D.bots.values()].find(b => b.alive); b.pos.copy(from); b.present = true; const q = p.pos.clone(); q.y += 1.1; D.damageEntity(p, 24, false, b.id, q, 'ar'); }, side);
        await t.run(120);
        const [a, wide, bg] = await t.eval(() => { const m = [...document.querySelectorAll('#from svg')].reduce((a, b) => +b.style.opacity > +(a.style.opacity || 0) ? b : a);
          return [parseFloat(m.style.transform.slice(7)), m.clientWidth * m.querySelector('path').getBBox().width / 100, document.getElementById('hurt').style.background]; });
        t.check(Math.abs(a - turn) < .2, `hit from the ${name}: the mark is turned ${a.toFixed(2)} (wanted ${turn.toFixed(2)})`);
        t.check(wide > 90, `the mark is only ${wide.toFixed(0)} px wide (over 90 wanted)`);
        t.check(bg.includes('at ' + at), `hit from the ${name}: the red edge is "${bg.slice(0, 50)}", not heavier at ${at}`);
        await t.run(3000);
      }
    },
    'broken pieces come apart as what they were made of': async t => {
      await field(t);
      const got = await t.eval(() => { const D = __dz, out = {};
        for (const k of ['stone', 'wood', 'crate', 'metal', 'hay']) { const P = D.mpieces.find(P => !P.broken && !P.bk && P.mt === k); if (!P) continue; D.bits.length = 0; D.mpBreak(P, true);
          const made = D.bits.filter(b => b.box || b.rock); out[k] = { n: made.length, rock: made.filter(b => b.rock).length, long: made.filter(b => b.box && Math.max(...b.box) > 4 * Math.min(...b.box)).length }; }
        return out; });
      for (const k of ['stone', 'wood', 'crate', 'metal', 'hay']) { const g = got[k]; t.check(g && g.n > 3, 'nothing to see from a broken ' + k + ' piece'); if (!g) continue;
        if (k === 'stone') t.check(g.rock === g.n, 'stone broke into ' + g.rock + ' lumps out of ' + g.n);
        else t.check(!g.rock && g.long >= g.n / 2, k + ': ' + g.long + ' of ' + g.n + ' pieces are long or flat, and ' + g.rock + ' are lumps of rock'); }
    },
    'a low wall at your back does not hide your body': async t => {
      await land(t);
      // on the motel roof, your back to the parapet
      await t.eval(() => { __dz.teleport(24.9, 145.8, 12); const p = __dz.player; p.yaw = 4.712; p.pitch = .25; }); await t.run(1200);
      const [high, seen] = await t.eval(() => { const D = __dz, p = D.player, c = D.camera.position; return [c.y - p.pos.y, D.lineClear(c, p.pos.clone().setY(p.pos.y + .85))]; });
      t.check(high > 1 && seen, `behind a low wall the camera is ${high.toFixed(2)} m above your feet (over 1 wanted) and ${seen ? 'sees' : 'does not see'} your hips`);
    },
    'looking steeply up, your body drops under the crosshair and the view still points where the shot goes': async t => {
      await field(t);
      for (const pitch of [1, 1.45]) {
        await t.eval(pitch => { const p = __dz.player; p.yaw = 0; p.pitch = pitch; }, pitch); await t.run(900);
        const [off, top] = await t.eval(() => { const D = __dz, p = D.player, c = D.camera, V = p.pos.constructor; c.updateMatrixWorld(true);
          const f = new V(-Math.sin(p.yaw) * Math.cos(p.pitch), Math.sin(p.pitch), -Math.cos(p.yaw) * Math.cos(p.pitch)), q = new V(p.pos.x, p.pos.y + 1.25, p.pos.z);
          const seen = q.clone().applyMatrix4(c.matrixWorldInverse).z < 0; return [c.getWorldDirection(new V()).angleTo(f), seen ? q.project(c).y : -9]; });
        t.check(off < .02, `looking up ${pitch}: the view points ${(off * 57.3).toFixed(1)} degrees off the shot line`);
        t.check(top < -.45, `looking up ${pitch}: your chest is at ${top.toFixed(2)} of the way up the view (under -0.45 wanted)`);
      }
    },
    'aiming upward over the shoulder, your body stays in the picture': async t => {
      await field(t);
      await t.eval(() => { clearInterval(window.__pin); const D = __dz; D.give('pi'); D.selectSlot(D.player, D.player.inv.findIndex(i => i && i.t === 'pi')); });
      const chest = async aim => { await t.eval(aim => { const D = __dz, p = D.player; D.keys.clear(); if (aim) D.keys.add('Mouse2'); p.yaw = 0; p.pitch = .8; }, aim); await t.run(1200);
        return t.eval(() => { const D = __dz, p = D.player, c = D.camera; c.updateMatrixWorld(true); return [D.isADS(), new p.pos.constructor(p.pos.x, p.pos.y + 1.25, p.pos.z).project(c).y]; }); };
      const [, hip] = await chest(false), [on, aimed] = await chest(true);
      t.check(on && aimed > hip - .12, `looking up, your chest is at ${hip.toFixed(2)} of the way up the view from the hip and ${aimed.toFixed(2)} aiming (no more than 0.12 lower wanted)${on ? '' : ', and you are not aiming'}`);
    },
    'a breaking crate goes up in a cloud of sawdust you can see from across a yard': async t => {
      await field(t);
      const g = await t.eval(() => { const D = __dz, P = D.mpieces.find(P => !P.broken && !P.bk && P.mt === 'crate'); if (!P) return null; D.bits.length = 0; D.mpBreak(P, true);
        return { boards: D.bits.filter(b => b.box).length, dust: D.bits.filter(b => !b.box && !b.rock && b.g < 0 && b.size > .3 && b.life >= .6).length }; });
      t.check(g && g.boards >= 8 && g.dust >= 6, g ? `a broken crate threw ${g.boards} boards and ${g.dust} puffs of sawdust (8 and 6 wanted)` : 'no crate to break');
    },
    'on a slope, what breaks off comes to rest on the ground under each piece': async t => {
      await field(t);
      const n = await t.eval(() => { const D = __dz, g = (x, z) => D.groundAt(x, z, 200), tilt = P => { const x = (P.min[0] + P.max[0]) / 2, z = (P.min[2] + P.max[2]) / 2; return Math.max(Math.abs(g(x + 3, z) - g(x - 3, z)), Math.abs(g(x, z + 3) - g(x, z - 3))); };
        // (the three steepest places a fence, a rock or the like stands, on grass or sand)
        const on = D.mpieces.filter(P => !P.broken && !P.bk && /wood|stone/.test(P.mt) && P.min[1] > 2 && P.min[1] - g((P.min[0] + P.max[0]) / 2, (P.min[2] + P.max[2]) / 2) < .6).sort((a, b) => tilt(b) - tilt(a)).slice(0, 3);
        D.bits.length = 0; for (const P of on) D.mpBreak(P, true); window.__bx = D.bits.filter(b => b.box); return window.__bx.length; });
      await t.run(1100);
      const r = await t.eval(() => { const D = __dz, down = window.__bx.filter(b => b.w === 0), gap = down.map(b => b.p.y - b.off - D.groundAt(b.p.x, b.p.z, b.p.y + .3)); return { down: down.length, off: gap.filter(v => Math.abs(v) > .25).length, far: Math.max(0, ...gap.map(Math.abs)) }; });
      t.check(n >= 12 && r.down >= 15 && r.off <= 2, `of ${n} pieces thrown down a slope ${r.down} had landed and ${r.off} of those hung over or sank into the ground (the worst by ${r.far.toFixed(2)} m)`);
    },
    'you lean into a start and rock back to a stop, and the chest comes to rest': async t => {
      await field(t); await t.run(400);
      await t.eval(() => { const D = __dz, p = D.player, V = p.pos.constructor; p.yaw = 0; D.keys.clear(); window.__lean = [];
        // how far the head is ahead of the chest's joint, the way you face
        window.__ls = setInterval(() => { const m = p.model, b = m.userData.bones; m.updateMatrixWorld(true); const a = new V().setFromMatrixPosition(b[1].matrixWorld), h = new V().setFromMatrixPosition(b[7].matrixWorld);
          window.__lean.push([D.keys.has('KeyW'), -(Math.sin(p.yaw) * (h.x - a.x) + Math.cos(p.yaw) * (h.z - a.z))]); }, 16); });
      await t.run(300); await t.eval(() => __dz.keys.add('KeyW')); await t.run(800); await t.eval(() => __dz.keys.delete('KeyW')); await t.run(1500);
      const r = await t.eval(() => { clearInterval(window.__ls); const l = window.__lean, go = l.findIndex(v => v[0]), off = l.findIndex((v, i) => i > go && !v[0]), v = l.map(x => x[1]);
        return { rest: v[go - 1], start: Math.max(...v.slice(go, go + 20)), run: v[off - 1], back: Math.min(...v.slice(off)), end: v[v.length - 1] }; });
      const f = x => x.toFixed(3);
      t.check(r.start > r.run + .025 && r.back < r.rest - .06 && Math.abs(r.end - r.rest) < .03, `head ahead of chest, metres: standing ${f(r.rest)}, setting off ${f(r.start)}, running ${f(r.run)}, stopping ${f(r.back)}, stood again ${f(r.end)}`);
      // the knees give under a stop, and the boots stay where they stood (the lean is held at a stop's, standing still)
      const boots = () => t.eval(() => { const p = __dz.player, m = p.model, V = p.pos.constructor; m.updateMatrix();
        return m.userData.legs.map(L => { L.updateMatrix(); let low = 1e9; for (const x of [-.12, .12]) for (const z of [-.27, .16]) {
          // a corner of the sole: tipped at the ankle (-.775), bent at the knee (-.42), then where the leg and the figure are
          const tip = (y, z, a) => [y * Math.cos(a) - z * Math.sin(a), y * Math.sin(a) + z * Math.cos(a)];
          const [ay, az] = tip(-.095, z + .035, L.ank || 0), [y, zz] = tip(ay - .355, az, -L.k);
          low = Math.min(low, new V(x, y - .42, zz - .035).applyMatrix4(L.matrix).applyMatrix4(m.matrix).y - p.pos.y); }
          return { low, k: L.k }; }); });
      for (const gun of [true, false]) {
        await t.eval(gun => { const D = __dz, p = D.player; p.inv = [null, null, null, null]; if (gun) { D.give('ar', 2); D.selectSlot(p, p.inv.findIndex(i => i && i.t === 'ar')); } else D.selectSlot(p, -1); }, gun);
        await t.run(1500); const stood = await boots();
        await t.eval(() => { window.__ls = setInterval(() => { const u = __dz.player.model.userData; u.ln = -.25; u.lnv = 0; }, 4); }); await t.run(300);
        const dip = await boots(); await t.eval(() => clearInterval(window.__ls));
        const off = Math.max(...dip.map((b, i) => Math.abs(b.low - stood[i].low))), bent = Math.min(...dip.map((b, i) => b.k - stood[i].k));
        t.check(off < .012 && bent > .3, `${gun ? 'with a gun' : 'with the crowbar'}, at a stop a boot moved ${(off * 100).toFixed(1)} cm from where it stood (1.2 at most) and the knees bent ${bent.toFixed(2)} more`);
      }
    },
    'one countdown at the start of a match': async t => {
      await t.press('#play'); await t.needs(() => __dz.inMatch, 9000, 'the match never began');
      const seen = [];
      for (let i = 0; i < 30 && await t.eval(() => __dz.matchT() < -.1); i++) { seen.push(await t.eval(() => ['#stormT', '#net', '#banner .big'].filter(q => { const e = document.querySelector(q); return e && e.getClientRects().length && /\d/.test(e.textContent); }))); await t.run(150); }
      t.need(seen.length > 5, 'too few looks before the plane set off'); t.same(Math.max(...seen.map(v => v.length)), 1, 'countdowns on screen at once (' + [...new Set(seen.map(String))].join(' / ') + ')');
    },
    'the replay of the last match is not over the next one': async t => {
      const panel = () => t.eval(() => !!document.querySelector('body>[role=dialog][aria-label="Replay clip"]'));
      await land(t); t.need(await t.eval(() => !!window.BackRoomReplay && BackRoomReplay.recording), 'no replay is being recorded here'); await t.run(5000);
      await t.eval(() => __dz.die(__dz.player, null, 'ar')); await t.needs(() => !document.querySelector('#end').hidden, 5000, 'the end screen never came'); await t.needs(() => !!document.querySelector('body>[role=dialog][aria-label="Replay clip"]'), 6000, 'no replay was offered after the match');
      await t.run(300); t.check(await panel(), 'the replay is not offered with the results');
      await t.press('#again'); await t.needs(() => __dz.inMatch && __dz.player.alive, 5000, 'Play again started nothing'); await t.run(600); t.check(!await panel(), 'the last replay is still up over the next match');
      await t.run(5000); await t.eval(() => { BackRoomReplay.end(); }); await t.run(900); t.check(!await panel(), 'a replay that only turns up during a match stays on the screen');
    },
    'a shot kicks the body behind the gun, on you and on another player, and the head stays where a shot at it counts': async t => {
      await field(t); await t.run(600);
      await t.eval(() => { clearInterval(window.__pin); const D = __dz, b = window.__b, at = b.pos.clone(); window.__at = at; window.__aty = 0;
        window.__pin = setInterval(() => { const a = window.__at; b.local = !window.__far; b.present = b.hittable = true; b.st = 'ground'; b.onGround = true; b.pos.copy(a); b.vel.set(0, 0, 0); b.ai = null; b.yaw = window.__aty; b.pitch = 0;
          for (const e of [b, D.player]) if (e.model) e.model.userData.still = 0; }, 16); });   // (no standing-about sway under the measurements: what is left 1.2 s on is then the kick's own)
      const bad = [], least = { pi: 3, hc: 8, sm: 2.5, ds: 2.5, sg: 10, as: 5.5, ar: 4.5, hr: 5, sr: 11, ss: 7 };
      for (const ground of ['flat', 'slope']) {
        if (ground === 'slope') await t.eval(() => { const D = __dz, p = D.player, r = D.ramps.find(r => r.piece == null); D.keys.clear(); D.teleport(r.ax0 + 2, r.az0 + 2, D.rampH(r, r.ax0 + 2, r.az0 + 2)); window.__at.set(r.ax0 + 1, D.rampH(r, r.ax0 + 1, r.az0 + 2), r.az0 + 2); window.__aty = p.yaw = 0; });
        for (const gun of ground === 'flat' ? Object.keys(least) : ['sm', 'sg', 'ar', 'sr']) for (const who of ground === 'flat' ? ['me', 'bot'] : ['me']) {
          await t.eval(([gun]) => { for (const e of [__dz.player, window.__b]) { e.inv = [{ t: gun, r: 0, n: 30 }, null, null, null]; e.sel = 0; e.reloadT = 0; e.switchT = 0; e.pitch = 0; } window.__far = false; }, [gun]);
          await t.run(1500); await t.eval(() => { window.__far = true; });   // (from here the bot is another window's player)
          await t.run(100);
          await t.eval(([kick, gun, who]) => { window.__res = null; new Function('return ' + kick)()([gun, who]).then(o => { window.__res = o; }); }, [kickRun.toString(), gun, who]);
          for (let i = 0; i < 12 && !await t.eval(() => window.__res); i++) await t.run(500);
          const o = await t.eval(() => window.__res), cm = v => (v * 100).toFixed(1);
          if (!o || !(o.back * 100 >= least[gun] && o.end < .006 && o.hold < .07 && o.feet < .02 && o.head < .12 && o.side >= .92))
            bad.push(`${gun} on ${who}, ${ground}: ${o ? `shoulder back ${cm(o.back)} cm, ${cm(o.end)} left 1.2 s on, gun moved ${cm(o.hold)} from the shoulder, feet ${cm(o.feet)}, head ${cm(o.head)} off, ${(o.side * 100).toFixed(0)}% of it counted from the side` : 'never finished'}`);
        }
      }
      for (const how of ['gliding', 'down', 'out']) for (const who of how === 'gliding' ? ['bot'] : ['me', 'bot']) {   // (your own glider shuts by itself on the ground)
        await t.eval(() => { for (const e of [__dz.player, window.__b]) { e.inv = [{ t: 'ar', r: 0, n: 30 }, null, null, null]; e.sel = 0; e.reloadT = 0; e.switchT = 0; } window.__far = false; });
        await t.run(1500); await t.eval(() => { window.__far = true; }); await t.run(100);
        await t.eval(([kick, who, how]) => { window.__res = null; new Function('return ' + kick)()([who, how]).then(o => { window.__res = o; }); }, [kickLeft.toString(), who, how]);
        for (let i = 0; i < 12 && !await t.eval(() => window.__res); i++) await t.run(500);
        const o = await t.eval(() => window.__res);
        if (!o || !(o.was > .03 && o.n === 6 && o.left < .01 && o.kept < .01)) bad.push(`${who} ${how} in the middle of a burst: ${o ? `shoulder ${(o.was * 100).toFixed(1)} cm back then, ${(o.left * 100).toFixed(1)} cm back on standing again (${o.n} frames seen), ${o.kept.toFixed(2)} of a shot's kick held over` : 'never finished'}`);
      }
      t.check(!bad.length, bad.join('; ') || 'every gun kicks');
    },
    'aiming up and down shows: the gun points where you look, on you and on another player, and the head stays where a shot at it counts': async t => {
      await field(t); await t.run(600);
      await t.eval(() => { clearInterval(window.__pin); const D = __dz, b = window.__b, at = b.pos.clone(); D.keys.clear(); window.__pitch = 0;
        window.__pin = setInterval(() => { b.local = !window.__far; b.present = b.hittable = true; b.st = 'ground'; b.onGround = true; b.pos.copy(at); b.vel.set(0, 0, 0); b.ai = null; b.pitch = window.__pitch; D.player.pitch = window.__pitch; }, 16); });
      const bad = [];
      for (const gun of ['ar', 'pi', 'sr']) {
        await t.eval(gun => { for (const e of [__dz.player, window.__b]) { e.inv = [{ t: gun, r: 0, n: 30 }, null, null, null]; e.sel = 0; e.reloadT = 0; e.switchT = 0; } window.__far = false; window.__pitch = 0; }, gun);
        await t.run(1200); await t.eval(() => { window.__far = true; });   // (from here the bot is another window's player)
        for (const pitch of [-1, 0, 1]) {
          await t.eval(v => { window.__pitch = v; }, pitch); await t.run(900);
          const o = await t.eval(() => [__dz.player, window.__b].map(e => { const m = e.model, u = m.userData, V = e.pos.constructor; m.updateMatrixWorld(true);
            const d = new V(0, 0, -1).transformDirection(u.gun.matrixWorld), h = new V().setFromMatrixPosition(u.bones[7].matrixWorld);
            return { up: Math.asin(d.y), head: Math.hypot(h.x - e.pos.x, h.z - e.pos.z) }; }));
          o.forEach((r, i) => { if (!(Math.abs(r.up - pitch) < .2 && r.head < .2)) bad.push(`${gun} on ${i ? 'the other player' : 'you'}, looking ${pitch} rad: the gun points ${r.up.toFixed(2)}, the head is ${r.head.toFixed(2)} off`); });
        }
      }
      t.check(!bad.length, bad.join('; ') || 'every gun points where you look');
    },
    'what the pickaxe hits shakes, a piece of the island and a built one, and goes back to where it was': async t => {
      await field(t);
      const found = await t.eval(() => {
        const D = __dz, p = D.player;
        for (const P of D.mpieces) { if (P.broken || P.mt !== 'crate') continue; const cx = (P.min[0] + P.max[0]) / 2, cz = (P.min[2] + P.max[2]) / 2;
          for (const a of [0, 1.57, 3.14, 4.71]) for (const r of [1.2, 1.6, 2]) {
            D.teleport(cx + Math.sin(a) * r, cz + Math.cos(a) * r); if (p.pos.y > Math.max(D.groundAt(cx, cz, P.min[1] + .6), P.min[1]) + .8) continue;
            const o = [p.pos.x, p.pos.y + 1.2, p.pos.z], d = [-Math.sin(a), 0, -Math.cos(a)], h = D.raycast(o, d, 2.6, p, true);
            if (h.hit && h.hit.s && D.mpAt(h.hit.s, [o[0] + d[0] * h.t, o[1], o[2] + d[2] * h.t]) === P) { p.yaw = a; p.pitch = -.12; D.selectSlot(p, -1); window.__P = P; window.__off = () => { let m = 0; for (const q of P.parts) { const A = q.B.pos.array, B = q.B.p0; for (let i = q.start * 3; i < (q.start + q.count) * 3; i += 3) m = Math.max(m, Math.hypot(A[i] - B[i], A[i + 2] - B[i + 2])); } return m; }; return true; }
          } }
        return false;
      });
      t.need(found, 'no crate to stand at'); await t.run(400);
      const swing = async () => { await t.eval(() => __dz.fire()); let most = 0; for (let i = 0; i < 16; i++) { await t.run(40); most = Math.max(most, await t.eval(() => __off())); } await t.run(400); return [most, await t.eval(() => __off())]; };
      const solids = () => t.eval(() => JSON.stringify(__P.solids.map(s => [s.min, s.max, s.x, s.y, s.z])));
      const was = await solids(), [most, left] = await swing();
      t.check(most > .04, 'the crate did not move when the pickaxe hit it: ' + most.toFixed(3)); t.check(left < .001, 'the crate did not go back to where it was: ' + left.toFixed(3)); t.same(await solids(), was, 'the solid crate, which must not move');
      const built = await t.eval(() => {
        const D = __dz, p = D.player, all = []; D.scene.traverse(o => { if (o.isInstancedMesh) all.push([o, o.count]); });
        D.teleport(60, 72); p.yaw = .6; p.mats = 500; p.pitch = -.15; D.selectSlot(p, -1); D.mode = 'build'; D.buildType = 'wall'; D.tryBuild(D.playerBuildSpec(), p, false); D.mode = 'combat';
        const hit = all.find(([o, n]) => o.count === n + 1); if (!hit) return false;
        const M = hit[0], ix = hit[1], at = () => M.instanceMatrix.array.slice(ix * 16 + 12, ix * 16 + 15); window.__at = at; return true;
      });
      t.need(built, 'no wall was built'); await t.run(600);
      await t.eval(() => { const h = __at(); window.__off = () => Math.hypot(__at()[0] - h[0], __at()[2] - h[2]); });
      const [m2, l2] = await swing();
      t.check(m2 > .03, 'the built wall did not move when the pickaxe hit it: ' + m2.toFixed(3)); t.check(l2 < .001, 'the built wall did not go back to where it was: ' + l2.toFixed(3));
    },
    'a built wall that is broken comes apart into its boards, and they fall and lie on the ground': async t => {
      await field(t);
      t.need(await t.eval(() => {
        const D = __dz, p = D.player; D.scene.traverse(o => { if (o.isInstancedMesh && o.instanceMatrix.count === 220 && o.geometry.parameters.width === 1) window.__bits = o; });
        D.teleport(60, 72); p.yaw = .6; p.mats = 500; p.pitch = -.1; D.selectSlot(p, -1); D.mode = 'build'; D.buildType = 'wall'; D.tryBuild(Object.assign(D.playerBuildSpec(), { kind: 'wall', o: 'H' }), p, false); D.mode = 'combat';
        window.__pc = [...D.pieces.values()].pop();
        // every loose bit longer than a metre: how high it is, and its thinnest side's upward lean
        window.__boards = () => { const a = __bits.instanceMatrix.array, out = []; for (let i = 0; i < __bits.count; i++) { const m = a.slice(i * 16, i * 16 + 16), c = [0, 4, 8].map(k => [Math.hypot(m[k], m[k + 1], m[k + 2]), m[k + 1]]).sort((x, y) => x[0] - y[0]); if (c[2][0] > 1) out.push([m[13], Math.abs(c[0][1]) / c[0][0]]); } return out; };
        return !!(window.__bits && window.__pc && __pc.kind === 'wall');
      }), 'no wall was built');
      await t.run(400); const ground = await t.eval(() => __dz.player.pos.y);
      await t.eval(() => __dz.removePiece(__pc, true)); await t.run(60); const high = await t.eval(() => __boards()); await t.run(850); const low = await t.eval(() => __boards());
      t.check(high.length >= 4, 'no boards came off the broken wall: ' + high.length);
      t.check(high.length >= 4 && Math.max(...high.map(b => b[0])) > ground + 2.5, 'the boards did not start where the wall stood');
      t.check(low.length >= 4 && low.every(b => b[0] < ground + 1 && b[1] > .9), 'the boards are not lying on the ground: ' + JSON.stringify(low.map(b => [+(b[0] - ground).toFixed(2), +b[1].toFixed(2)])));
    },
    'a chest gives you a loaded gun': async t => {
      await land(t); t.same(await t.eval(() => [__dz.player.inv.filter(Boolean).length, __c.open]), [0, false], 'your things and the chest at the start'); t.check(await t.seen('#prompt'), 'nothing on screen says the chest can be opened'); await t.key('g', 60); t.check(await t.eval(() => __c.open), 'G did not open the chest beside you');
      await t.eval(() => { const i = [...__dz.items.values()].find(i => __dz.WEAP[i.t] && Math.hypot(i.x - __c.x, i.z - __c.z) < 3 && Math.abs(i.y - __c.y) < 2); if (i) __dz.teleport(i.x, i.z, i.y); }); await t.run(100); for (let i = 0; i < 4 && !await t.eval(() => __dz.player.inv.some(s => s && __dz.WEAP[s.t])); i++) { await t.key('g', 60); await t.run(400); }
      const got = await t.eval(() => { const s = __dz.player.inv.find(s => s && __dz.WEAP[s.t]); return s && [s.n, __dz.WEAP[s.t].mag]; }); t.need(got, 'no gun came out of the chest'); t.same(got[0], got[1], 'rounds in the gun from the chest');
    },
    'a win brings the view round to your face while you celebrate, and the end screen waits for it': async t => {
      await field(t); const look = () => t.eval(() => { const D = __dz, p = D.player, c = D.camera.position, L = Math.hypot(c.x - p.pos.x, c.z - p.pos.z), hand = k => { const e = p.model.userData.bones[2 + k].matrixWorld.elements; return e[5]; }; p.model.updateMatrixWorld(true); return { front: -(Math.sin(p.yaw) * (c.x - p.pos.x) + Math.cos(p.yaw) * (c.z - p.pos.z)) / L, arms: Math.max(hand(0), hand(1)), bar: getComputedStyle(document.querySelector('#slots')).visibility, end: !document.querySelector('#end').hidden }; });
      await leave(t, 1); await t.needs(() => __dz.matchT() > 6.2, 9000, 'the match never got going'); const b = await t.eval(() => __b.id), was = await look(); t.check(was.front < 0 && was.bar === 'visible', 'the camera is not behind you before the win: ' + JSON.stringify(was)); await hit(t, b, 999, 'me');
      const seen = []; for (let i = 0; i < 9; i++) { await t.run(400); seen.push(await look()); } const last = seen.at(-1); t.check(last.front > 0.6, 'the camera is not in front of you 3.6 s after the win: ' + last.front); t.same([last.bar, last.end], ['hidden', false], 'the hotbar, and the end screen, 3.6 s after the win'); t.check(Math.min(...seen.map(s => s.arms)) < -0.3, 'your arms never went up: ' + seen.map(s => s.arms.toFixed(2)));
      await t.run(1600); t.same([await t.eval(() => !document.querySelector('#end').hidden && document.querySelector('#end').classList.contains('hero')), await t.text('#endTitle')], [true, 'VICTORY'], 'the end screen beside you, 5.2 s after the win');
    },
    'knocked out, the view turns to whoever did it, and you read how far off they were and what they had left': async t => {
      await field(t); const b = await t.eval(() => __b.id), to = () => t.eval(() => { const D = __dz, c = D.camera, e = c.matrixWorld.elements, b = __b.pos, x = b.x - c.position.x, z = b.z - c.position.z, L = Math.hypot(x, z), F = Math.hypot(e[8], e[10]); return -(e[8] * x + e[10] * z) / L / F; });
      await t.eval(() => { __dz.player.yaw = 0; __b.hp = 41; __b.sh = 0; }); await t.run(100); const was = await to(); t.check(was < 0.2, 'you were looking at them already: ' + was); await hit(t, 'me', 999, b); await t.run(300); t.check(/ 7 m/.test(await t.text('#banner')), 'the distance is not in the message: ' + await t.text('#banner'));
      await t.run(1500); const now = await to(); t.check(now > 0.95, 'the view did not turn to them: ' + now); await t.run(1400); t.check(/41 health left/.test(await t.text('#endMsg')), 'what they had left is not on the end screen: ' + await t.text('#endMsg'));
    },
    'the last one standing wins': async t => {
      await land(t); await t.eval(() => __dz.give('ar', 1)); t.same(await leave(t, 2), 3, 'left after nine went out'); await t.run(300); t.same(await t.text('#aliveN'), '3', 'left, on the screen'); await t.run(7000); t.same(await t.eval(() => __dz.MS.ph), 'play', 'the match with three left');
      await leave(t, 1); t.need(await foe(t), 'no clear ground for the last bot'); await t.key('1'); await t.eval(() => { window.__aim = true; }); await t.run(400); await t.page.mouse.down(); t.check(await t.until(() => !__b.alive, 6000), 'six seconds of fire from seven metres did not bring the last bot down'); await t.page.mouse.up(); t.same(await t.text('#killN'), '1', 'knockouts on the screen');
      await t.needs(() => !document.querySelector('#end').hidden, 6000, 'the match did not end with one left'); t.same([await t.text('#endTitle'), await t.text('#eKills')], ['VICTORY', '1'], 'the end screen');
    },
    'the storm hurts outside the circle, not inside, and can put you out': async t => {
      await land(t); await t.eval(() => { __dz.MS.t0 -= 215000 - __dz.matchT() * 1000; }); await t.run(100); await t.eval(() => { const s = __dz.stormAt(__dz.matchT()); __dz.teleport(s.x, s.z); }); await t.run(2500); t.same(await t.eval(() => __dz.player.hp), 100, 'health after two seconds inside the circle');
      await t.eval(() => { const s = __dz.stormAt(__dz.matchT()), d = s.x > 120 ? -1 : 1; __dz.teleport(s.x + d * (s.r + 30), s.z); }); await t.run(3050); t.same(await t.eval(() => __dz.player.hp), 88, 'health after three seconds outside it, with the storm at 4 a second'); t.check(/IN THE STORM/.test(await t.text('#stormWarn')), 'nothing on the screen warns of the storm');
      await t.eval(() => { __dz.player.hp = 5; }); await t.needs(() => !__dz.player.alive, 2500, 'the storm never put you out'); await t.needs(() => !document.querySelector('#end').hidden, 5000, 'the end screen never came'); t.same([await t.text('#endTitle'), await t.text('#eKills')], ['#12', '0'], 'your place and knockouts, first out of twelve');
    },
    'a wall costs ten scrap, and there is none without': async t => {
      await land(t); await t.eval(() => { const s = [...Array(400)].map((_, i) => [40 + i % 20 * 8, 40 + (i / 20 | 0) * 8]).find(([x, z]) => { __dz.teleport(x, z); __dz.player.yaw = 0; __dz.player.pitch = 0; __dz.updateCamera(0); return __dz.terrainH(x, z) > 1 && __dz.specValid(__dz.playerBuildSpec('wall')); }); window.__s = s; }); t.need(await t.eval(() => !!__s), 'no place for a wall'); await t.run(200);
      t.same(await t.eval(() => [__dz.player.mats, __dz.pieces.size]), [30, 0], 'scrap and walls at the start'); await t.key('q'); await t.page.mouse.down(); await t.run(60); await t.page.mouse.up(); await t.run(100); t.same(await t.eval(() => [__dz.player.mats, [...__dz.pieces.values()].map(p => p.spec.kind)]), [20, ['wall']], 'scrap and builds after one wall'); t.same(await t.text('#mats'), '20', 'scrap on the screen');
      await t.eval(() => { __dz.player.mats = 9; __dz.player.yaw += Math.PI / 2; }); await t.run(100); await t.page.mouse.down(); await t.run(60); await t.page.mouse.up(); await t.run(100); t.same(await t.eval(() => [__dz.player.mats, __dz.pieces.size]), [9, 1], 'scrap and builds after trying with nine');
    },
    'in Duos the last fight ends with the winners\' dance, also when you were out long before': { spec: mode('du'), test: async t => {
      await land(t); await t.needs(() => __dz.matchT() > 6.3, 9000, 'the match never got going');
      await t.eval(() => { const D = __dz, me = D.roster[0], mt = D.teamOf(me), P = D.player.pos.clone(), foes = D.roster.filter(i => D.teamOf(i) !== mt), wt = D.teamOf(foes[0]), up = D.roster.filter(i => i !== me && (D.teamOf(i) === mt || D.teamOf(i) === wt)); window.__mate = up.find(i => D.teamOf(i) === mt); window.__foe = foes[0];
        up.forEach((id, k) => { const b = D.entById(id); D.teleport(P.x + 6 + 3 * k, P.z + 6); b.pos.copy(D.player.pos); b.st = 'ground'; b.onGround = b.present = true; }); D.teleport(P.x, P.z); for (const id of foes) if (!up.includes(id)) D.die(D.entById(id), '', 'ar'); D.die(D.player, __foe, 'ar'); });
      await t.run(5000); t.check(await t.eval(() => document.querySelector('#end').hidden), 'the end screen came while your team-mate was still in');
      await t.eval(() => __dz.die(__dz.entById(__mate), __foe, 'ar')); await t.run(2500); t.same(await t.eval(() => [document.querySelector('#end').hidden, __dz.cheerC.on]), [true, true], 'after the last knockout: no end screen yet, the winner in the picture');
      await t.needs(() => !document.querySelector('#end').hidden, 4000, 'the end screen never came'); t.same(await t.text('#endTitle'), '#2', 'your place'); } },
    'bots in practice find their way down from upstairs, and up to a chest on the floor above': async t => {
      await field(t);
      const n = await t.eval(() => { const D = __dz, bots = [...D.bots.values()].filter(b => b !== __b), up = D.chests.filter(c => D.bldAt(c.x, c.z)).sort((a, b) => (b.y - D.walkH(b.x, b.z)) - (a.y - D.walkH(a.x, a.z))), jobs = []; clearInterval(__pin); __b.local = false; D.player.god = true;
        const free = c => [[1.3, 0], [-1.3, 0], [0, 1.3], [0, -1.3]].map(([a, b]) => ({ x: c.x + a, y: D.groundAt(c.x + a, c.z + b, c.y + 0.6), z: c.z + b })).filter(p => Math.abs(p.y - c.y) < 0.3), put = (b, p, g) => { b.local = b.alive = b.present = true; b.alive = b.present = true; b.st = 'ground'; b.float = b.glide = false; b.pos.set(p.x, p.y, p.z); b.vel.set(0, 0, 0); b.inv = [null, null, null, null]; b.ai.target = null; b.ai.bad.clear(); D.setGoal(b, g); jobs.push({ b, g }); };
        for (const c of up) { const B = D.bldAt(c.x, c.z), d = B.doors[0], p = free(c).find(p => D.inPath(B, p, { x: 120, z: 120 }, 0, true)); if (!p || !d) continue; const out = { x: d.out.x, y: D.groundAt(d.out.x, d.out.z, D.walkH(d.out.x, d.out.z) + 0.6), z: d.out.z };
          if (bots.length > 1) put(bots.pop(), p, { x: out.x, z: out.z, item: { id: 'none', x: out.x, y: out.y, z: out.z } }); if (bots.length && D.inPath(B, out, c, c.y, false)) put(bots.pop(), out, { x: c.x, z: c.z, item: { id: 'none', x: c.x, y: c.y, z: c.z } }); if (!bots.length) break; }
        window.__jobs = jobs; window.__hold = setInterval(() => { for (const { b, g } of jobs) { b.ai.think = 9; b.ai.target = null; b.hp = 100; if (Math.hypot(b.pos.x - g.x, b.pos.z - g.z) < 2 && Math.abs(b.pos.y - g.item.y) < 1.3) b.there = true; } }, 16); return jobs.length; });
      t.check(n >= 6, 'only ' + n + ' bots could be set on their way'); await t.run(16000); const late = await t.eval(() => { clearInterval(__hold); return __jobs.filter(j => !j.b.there).map(j => j.b.pos.toArray().map(v => v.toFixed(1)).join(',') + ' to ' + [j.g.x, j.g.item.y, j.g.z].map(v => v.toFixed(1)).join(',')); });
      t.check(late.length === 0, late.length + ' of ' + n + ' bots never got there: ' + late.join(' | '));
    },
    'bots in practice break through builds in front of a door, get in past a boulder, and open no chest through a roof': async t => {
      await field(t);
      const n = await t.eval(() => { const D = __dz, bots = [...D.bots.values()].filter(b => b !== __b), jobs = []; clearInterval(__pin); __b.local = false; D.player.god = true;
        const put = (name, x, y, z, g) => { const b = bots.pop(); b.local = b.alive = b.present = true; b.st = 'ground'; b.float = b.glide = false; b.pos.set(x, y, z); b.vel.set(0, 0, 0); b.inv = [null, null, null, null]; b.ai.target = null; b.ai.bad.clear(); D.setGoal(b, g); jobs.push({ b, g, name }); }, to = (x, y, z) => ({ x, z, item: { id: 'none', x, y, z } });
        // a row of walls, two high, five metres from a bot that has twelve more to go to the door
        for (const [x, z, dx, dz] of [[64, 65.6, 46, 65.6], [177.6, 64, 177.6, 82]]) { const V = Math.abs(dx - x) > Math.abs(dz - z), mx = x + (dx - x) * 5 / 18, mz = z + (dz - z) * 5 / 18, dir = V ? 2 : 1; for (let k = -3; k <= 3; k++) { const X = Math.floor(mx / 4) + (V ? 0 : k), Z = Math.floor(mz / 4) + (V ? k : 0), L = Math.floor(D.walkH(X * 4 + 2, Z * 4 + 2) / 4 + 0.05); for (const l of [L, L + 1]) D.tryBuild(D.landFit(D.wallSpec(X, Z, dir, l)), null, true, 'zz'); }
          const d = D.buildings.flatMap(B => B.doors).sort((a, b) => Math.hypot(a.out.x - dx, a.out.z - dz) - Math.hypot(b.out.x - dx, b.out.z - dz))[0].in; put('walls', x, D.groundAt(x, z, D.walkH(x, z) + 0.6), z, to(d.x, D.groundAt(d.x, d.z, D.walkH(x, z) + 1), d.z)); }
        // the building with a boulder before its only door
        const c = D.chestSpots[30]; put('boulder', 118, D.groundAt(118, 198, D.walkH(118, 198) + 0.6), 198, to(c.x, c.y, c.z));
        // on the roof over a chest that stands on the ground, three metres to the side
        const low = D.chests[34]; low.present = true; low.open = false; const y = D.groundAt(low.x - 3, low.z, 200); put('roof', low.x - 3, y, low.z, { x: low.x, z: low.z, chest: low }); window.__low = [low, y - low.y];
        window.__jobs = jobs; window.__hold = setInterval(() => { for (const j of jobs) { const { b, g } = j; b.ai.think = 9; b.ai.target = null; b.hp = 100; if (g.item && b.ai.goal === g && Math.hypot(b.pos.x - g.x, b.pos.z - g.z) < 2.2 && Math.abs(b.pos.y - g.item.y) < 1.3) j.there = true; if (g.chest && low.open && j.from == null) j.from = b.pos.y - low.y; } }, 16); return [jobs.length, D.pieces.size, __low[1]]; });
      t.check(n[1] >= 20 && n[2] > 3, `the walls or the roof are not there: ${n}`); await t.run(14000);
      const end = await t.eval(() => { clearInterval(__hold); return __jobs.map(j => [j.name, !!j.there, j.from == null ? null : +j.from.toFixed(1), j.b.pos.toArray().map(v => v.toFixed(1)).join(','), Math.hypot(j.b.pos.x - j.g.x, j.b.pos.z - j.g.z)]); });
      for (const [name, there, from, at, off] of end) name === 'roof' ? (t.check(from === null || from < 2.3, `the chest was opened from ${from} m above it`), t.check(from !== null || off > 2, `the bot stands on the roof over the chest for good, at ${at}`)) : t.check(there, `${name}: the bot never got in, it is at ${at}`);
    },
    'in Duos a knocked-down team-mate can be picked up, and you are out only when both are down': { spec: mode('du'), test: async t => {
      await field(t); const [mate, other] = await t.eval(() => { const D = __dz, tm = D.teamOf(D.roster[0]); return [[...D.bots.keys()].find(id => D.teamOf(id) === tm), [...D.bots.keys()].find(id => D.teamOf(id) !== tm)]; }), at = who => t.eval(who => { const e = who === 'me' ? __dz.player : __dz.bots.get(who); return [e.alive, !!e.dn, Math.round(e.hp)]; }, who), left = () => t.eval(() => __dz.aliveIds().length);
      t.need(await t.eval(id => __b.id === id, mate), 'the bot in front of you is not your team-mate'); await t.eval(() => { const b = __b.pos; __dz.teleport(b.x, b.z - 1.5, b.y); }); await hit(t, mate, 50, 'me'); t.same(await at(mate), [true, false, 100], 'your team-mate after a shot of yours: up, not down, health'); await hit(t, mate, 500, other); t.same([await at(mate), await left()], [[true, true, 100], 12], 'your team-mate after another team shot it, and how many are left');
      await t.page.keyboard.down('g'); await t.run(3700); t.same((await at(mate))[1], true, 'your team-mate, still down after 3.7 seconds of picking up'); await t.run(500); await t.page.keyboard.up('g'); t.same(await at(mate), [true, false, 30], 'your team-mate after 4.2 seconds: picked up with a little health'); await hit(t, 'me', 500, other); t.same((await at('me')).slice(0, 2), [true, true], 'you, shot with your team-mate up: down, not out'); await t.run(2000); const hp = (await at('me'))[2]; t.check(hp < 97 && hp > 85, `health after two seconds down is ${hp}`);
      await hit(t, mate, 500, other); await t.run(100); t.same([(await at(mate))[0], (await at('me'))[0], await left()], [false, false, 10], 'the two of you with both down, and how many are left'); await t.needs(() => !document.querySelector('#end').hidden, 6000, 'the end screen never came'); t.same(await t.text('#endTitle'), '#6', 'your team’s place, first out of six');
    } },
    'your bot team-mate comes to pick you up from far off, up or down a slope': { spec: mode('du'), test: async t => {
      await field(t);
      const set = await t.eval(() => { const D = __dz, p = D.player, tm = D.teamOf(D.roster[0]), mate = [...D.bots.values()].find(b => D.teamOf(b.id) === tm); clearInterval(__pin); window.__mate = mate;
        for (const b of D.bots.values()) if (b !== mate) { b.ai = null; b.pos.set(232, D.groundAt(232, 232, 80), 232); }
        // open ground 55 to 70 m off, and at least 2.2 m higher or lower than where you are
        for (let r = 55; r <= 70; r += 3) for (let a = 0; a < 6.3; a += 0.2) { const x = p.pos.x + Math.cos(a) * r, z = p.pos.z + Math.sin(a) * r; if (x < 20 || z < 20 || x > 220 || z > 220 || D.bldAt(x, z)) continue; const y = D.groundAt(x, z, 80); if (y < 0.5 || Math.abs(y - p.pos.y) < 2.2 || Math.abs(y - D.walkH(x, z)) > 0.3) continue;
          mate.st = 'ground'; mate.local = mate.alive = mate.present = true; mate.pos.set(x, y, z); mate.vel.set(0, 0, 0); mate.hp = 100; mate.ai.goal = null; mate.ai.path = []; mate.ai.target = null; return [Math.round(r), +(y - p.pos.y).toFixed(1)]; }
        return null; });
      t.need(set, 'no open ground at another height 55 to 70 m off');
      await hit(t, 'me', 500, 'b1'); t.same(await t.eval(() => [__dz.player.alive, !!__dz.player.dn]), [true, true], 'you, shot with your team-mate up');
      await t.run(29000); const got = await t.eval(() => [__dz.player.alive, !!__dz.player.dn, Math.round(__mate.pos.distanceTo(__dz.player.pos))]);
      t.check(got[0] && !got[1], `your team-mate started ${set[0]} m off (${set[1]} m up or down) and did not pick you up: it is ${got[2]} m away and you are ${got[0] ? 'still down' : 'out'}`);
    } },
    'your bot team-mate still picks you up when you crawl a little way and stop': { spec: mode('du'), test: async t => {
      await squad(t); await down(t, 'me'); await t.run(100); t.same(await goal(t), await t.eval(() => __dz.roster[0]), 'where your team-mate is going');
      await t.eval(() => { const D = __dz, p = D.player; p.pos.z -= 3; p.pos.y = D.groundAt(p.pos.x, p.pos.z, p.pos.y + 0.6); });
      await t.run(12000); const got = await t.eval(() => [__dz.player.alive, !!__dz.player.dn, +Math.hypot(__mate.pos.x - __dz.player.pos.x, __mate.pos.z - __dz.player.pos.z).toFixed(1)]);
      t.check(got[0] && !got[1], `you moved three metres and were not picked up: your team-mate waits ${got[2]} m away`);
    } },
    'knocked down in mid-air, your bot team-mate heads for the height you come down at': { spec: mode('du'), test: async t => {
      await squad(t); await t.eval(() => { const p = __dz.player; p.pos.y += 3.5; p.onGround = false; }); await down(t, 'me'); await t.run(40);
      t.check(await t.eval(() => __mate.ai.goal.y - __dz.groundAt(__dz.player.pos.x, __dz.player.pos.z, __dz.player.pos.y) > 2), 'your team-mate never thought of you up in the air, so this shows nothing');
      await t.run(1500); const off = await t.eval(() => __mate.ai.goal && __mate.ai.goal.rev ? +(__mate.ai.goal.y - __dz.player.pos.y).toFixed(1) : null);
      t.check(off !== null && Math.abs(off) < 1, `you have landed, and your team-mate still heads for a spot ${off} m over you`);
    } },
    'where there is no way up to you, your bot team-mate leaves, tries again, and picks you up once you are down': { spec: mode('du'), test: async t => {
      await squad(t); const me = await t.eval(() => __dz.roster[0]);
      // somewhere the land is level and open all round, so nothing but the height keeps it from you
      t.need(await t.eval(() => { const D = __dz, G = (x, z) => D.groundAt(x, z, 200);
        for (let x = 40; x < 200; x += 4) for (let z = 40; z < 200; z += 4) { const y = G(x, z); if (y < 3) continue;
          if ([[8, 0], [-8, 0], [0, 8], [0, -8], [0, 2]].every(([a, b]) => { if (Math.abs(G(x + a, z + b) - y) > 0.3) return false; __put(__mate, x + a, z + b); __mate.pos.y = y; D.setGoal(__mate, { x, z }); return !__mate.ai.path.length; })) { D.teleport(x, z, y); __mate.ai.goal = null; return true; } }
        return false; }), 'no open level ground'); await t.run(100);
      await t.eval(() => { const p = __dz.player, at = window.__at = p.pos.clone(); p.pos.y += 6; window.__up = setInterval(() => { p.pos.set(at.x, at.y + 6, at.z); p.vel.set(0, 0, 0); p.hp = 100; }, 16); __put(__mate, at.x, at.z + 2); });
      await down(t, 'me'); await t.run(300); t.need(await goal(t) === me, 'it never set out for you, so this shows nothing');
      let left = 0, back = false;
      for (let i = 0; i < 60 && !back; i++) { await t.run(400); const [g, d] = [await goal(t), await t.eval(() => Math.hypot(__mate.pos.x - __at.x, __mate.pos.z - __at.z))]; if (g !== me) left = Math.max(left, d); else if (left > 4) back = true; }
      t.check(left > 4, 'your team-mate stands under you and does nothing else'); t.check(back, 'your team-mate never came back to try again');
      await t.eval(() => { clearInterval(__up); const p = __dz.player; p.pos.copy(__at); p.hp = 100; }); await t.run(25000);
      t.same(await t.eval(() => [__dz.player.alive, !!__dz.player.dn]), [true, false], 'you, after you came down');
    } },
    'your bot team-mate does not go to and fro at the storm edge for you': { spec: mode('du'), test: async t => {
      // a circle whose middle is 20 m beyond you: you are 2.5 m inside it, and it takes nobody nearer the line than 3 m (2 m for the next circle)
      const circle = (i, r) => t.eval(([i, r]) => { const c = __dz.storm[i], p = window.__at; c.x = p.x; c.z = p.z + 20; c.r = r; }, [i, r]);
      const watch = async () => { const seen = new Set(); for (let i = 0; i < 25; i++) { await t.run(200); seen.add(await goal(t)); } return [seen.has(await t.eval(() => __dz.roster[0])), seen.has('storm')]; };
      await squad(t); await t.eval(() => { window.__at = __dz.player.pos.clone(); }); await circle(0, 22.5); await circle(1, 22.5); await down(t, 'me');
      t.same(await watch(), [false, false], 'did it set off for you, past the line; was it turned back by the storm');
      // the same with the storm about to move: inside the circle now, outside the next one
      await circle(0, 150); await circle(1, 21.5); await t.eval(() => { __dz.MS.t0 -= 60000 - __dz.matchT() * 1000; __dz.player.hp = 100; });
      t.need(await t.eval(() => { const S = __dz.stormAt(__dz.matchT()); return S.showNext && S.left < 35; }), 'the next circle is not showing, so this shows nothing');
      t.same(await watch(), [false, false], 'with the storm about to move: did it set off for you; was it turned back');
      // and well inside both, it comes as ever
      await circle(0, 150); await circle(1, 30); await t.eval(() => { __dz.player.hp = 100; }); await t.run(25000);
      t.same(await t.eval(() => [__dz.player.alive, !!__dz.player.dn]), [true, false], 'you, well inside the next circle');
    } },
    'your bot team-mate reaches you close to the storm line, nearer than it goes by itself': { spec: mode('du'), test: async t => {
      const circle = (i, r) => t.eval(([i, r]) => { const c = __dz.storm[i], p = window.__at; c.x = p.x; c.z = p.z + 20; c.r = r; }, [i, r]);
      const up = async what => { await down(t, 'me'); let back = 0; for (let i = 0; i < 60 && await t.eval(() => __dz.player.dn && __dz.player.alive); i++) { await t.run(200); back += await goal(t) === 'storm'; }
        t.same(await t.eval(() => [__dz.player.alive, !!__dz.player.dn]).then(a => [...a, back]), [true, false, 0], `you, ${what}; times it was turned back by the storm`); };
      await squad(t); await t.eval(() => { window.__at = __dz.player.pos.clone(); }); await circle(0, 23.5); await circle(1, 23.5); await up('3.5 m inside the storm line');
      // the storm about to move, and you 2.5 m inside the next circle
      await circle(0, 150); await circle(1, 22.5); await t.eval(() => { __dz.MS.t0 -= 60000 - __dz.matchT() * 1000; const p = __dz.player; p.pos.copy(__at); p.vel.set(0, 0, 0); p.hp = 100; __put(__mate, __at.x, __at.z + 7); });
      t.need(await t.eval(() => { const S = __dz.stormAt(__dz.matchT()); return S.showNext && S.left < 35; }), 'the next circle is not showing, so this shows nothing');
      await up('2.5 m inside the next circle');
    } },
    'with two team-mates down, a bot goes to the one on its level before one far over its head': { spec: mode('tr'), test: async t => {
      await squad(t); const [me, other] = await t.eval(() => [__dz.roster[0], __mates[1].id]);
      // you: 3 m along and 4 m up. The other: 8 m along, on the ground.
      await t.eval(() => { const p = __dz.player, at = window.__at = p.pos.clone(), b = __mates[1]; __put(b, at.x, at.z - 1); window.__y = 4; window.__z = at.z + 4;
        window.__up = setInterval(() => { p.pos.set(at.x, at.y + __y, __z); p.vel.set(0, 0, 0); p.hp = 100; }, 16); });
      await down(t, other); await down(t, 'me'); await t.run(60); t.same(await goal(t), other, 'who it went for');
      // both in reach, you a step up (1.5 m) and much nearer along the ground: it picks one of you up all the same
      await t.eval(() => { const b = __mates[1]; __mate.pos.set(__at.x, __at.y, __at.z); __mate.vel.set(0, 0, 0); b.pos.set(__at.x, __at.y, __at.z - 1.6); b.hp = 100; window.__y = 1.5; window.__z = __at.z + 0.2; __mate.ai.goal = null; __mate.ai.path = []; __mate.ai.think = 0; });
      // (your team-mate is held between you, so it cannot walk off to the far side of the one it is heading for)
      await t.eval(() => { window.__hold = setInterval(() => { __mate.pos.set(__at.x, __at.y, __at.z - 0.2); __mate.vel.set(0, 0, 0); }, 16); });
      await t.run(5000); t.check(await t.eval(() => { clearInterval(__up); clearInterval(__hold); return !__dz.player.dn || !__mates[1].dn; }), 'with both of you in reach, neither was picked up');
    } },
    'a bot stuck on the way to you walks its way round before it heads for you again': { spec: mode('du'), test: async t => {
      await squad(t); await t.eval(() => { const at = __mate.pos.clone(); window.__hold = setInterval(() => { __mate.pos.copy(at); __mate.vel.set(0, 0, 0); }, 16); }); await down(t, 'me');
      let g = ''; for (let i = 0; i < 80 && g !== 'other'; i++) { await t.run(100); g = await goal(t); } t.need(g === 'other', 'it never counted itself stuck, so this shows nothing');
      await t.eval(() => clearInterval(__hold)); await t.run(1500); t.same(await goal(t), 'other', 'where it heads a second and a half after it gave up the straight way');
      await t.eval(() => { __dz.player.hp = 100; }); await t.run(25000); t.same(await t.eval(() => [__dz.player.alive, !!__dz.player.dn]), [true, false], 'you, once it is free to come');
    } },
    'down, you crawl on hands and knees that stay where you put them; picking up is done on one knee, and a drink goes to the mouth': { spec: mode('du'), test: async t => {
      await field(t); const [mate, other] = await t.eval(() => { const D = __dz, tm = D.teamOf(D.roster[0]); return [[...D.bots.keys()].find(id => D.teamOf(id) === tm), [...D.bots.keys()].find(id => D.teamOf(id) !== tm)]; });
      // where your hands, knees, head and mouth are, in metres above the ground and along the way you face
      await t.eval(() => { const D = __dz, p = D.player, m = p.model, u = m.userData, v = p.pos, up = (o, x, y, z) => { o.updateWorldMatrix(true, false); return v.clone().set(x, y, z).applyMatrix4(o.matrixWorld); };
        window.__limbs = () => { const L = i => { const l = u.legs[i]; l.updateMatrix(); m.updateWorldMatrix(true, false); return v.clone().set(0, -0.42, -0.035).applyMatrix4(l.matrix).applyMatrix4(m.matrixWorld); }; return { hands: [up(u.bones[4], 0.169, -0.013, -0.325), up(u.bones[5], -0.0325, -0.013, -0.325)], knees: [L(0), L(1)], head: up(u.bones[1], 0, 0.74, 0), mouth: up(u.bones[1], 0, 0.66, -0.25), chest: up(u.bones[1], 0, 0.25, -0.2) }; };
        window.__watch = () => { const o = window.__w = { way: 0, hands: 0, knees: 0, low: 9, turn: 0 }, q = u.legs.map(l => l.quaternion.clone()); let a = __limbs(), at = p.pos.clone(); clearInterval(window.__wt); window.__wt = setInterval(() => { const b = __limbs(), d = (x, y) => Math.hypot(x.x - y.x, x.z - y.z); if (at.equals(p.pos)) return; o.way += d(p.pos, at); u.legs.forEach((l, i) => { o.turn = Math.max(o.turn, l.quaternion.angleTo(q[i]) * 57.3); q[i].copy(l.quaternion); }); for (const k of ['hands', 'knees']) o[k] += Math.min(d(a[k][0], b[k][0]), d(a[k][1], b[k][1])); o.low = Math.min(o.low, ...[...b.hands, ...b.knees].map(q => q.y - D.groundAt(q.x, q.z, p.pos.y + 1))); a = b; at = p.pos.clone(); }, 16); }; });
      const head = () => t.eval(() => { const h = __limbs().head, p = __dz.player.pos, y = __dz.player.yaw; return { up: h.y - p.y, ahead: -(h.x - p.x) * Math.sin(y) - (h.z - p.z) * Math.cos(y) }; });
      await t.eval(() => { const b = __b.pos; __dz.teleport(b.x, b.z - 1.5, b.y); __dz.player.yaw = Math.PI; }); await t.run(200); const tall = await head(); await hit(t, mate, 500, other); await t.page.keyboard.down('g'); await t.run(1500);
      const low = await head(), reach = await t.eval(() => { const L = __limbs(), b = __b.pos; return Math.min(...L.hands.map(h => Math.hypot(h.x - b.x, h.z - b.z))); }); t.check(low.up < tall.up - 0.35 && low.ahead > 0.5, `picking somebody up you are not bent down to them: head ${low.up.toFixed(2)} m up (${tall.up.toFixed(2)} standing), ${low.ahead.toFixed(2)} m ahead`); t.check(reach < 0.75, `your nearest hand is ${reach.toFixed(2)} m from whoever you pick up`);
      const shot = await t.eval(() => { const D = __dz, p = D.player, h = __limbs().head, from = p.pos.clone().set(h.x, h.y + 0.02, h.z); from.x += 4; const r = D.raycast([from.x, from.y, from.z], [-1, 0, 0], 8, null, true).hit; return !!r && r.ent === p && r.head; }); t.check(shot, 'a shot at your head as you kneel goes past you'); await t.run(3000); await t.page.keyboard.up('g'); await t.run(900);
      await t.eval(() => { const D = __dz, p = D.player; p.inv = [null, null, null, null]; D.give('sf'); D.give('bd'); p.sh = 0; p.hp = 50; }); await t.key('1'); await t.run(400); await t.page.mouse.down(); await t.run(1000);
      const sip = await t.eval(() => { const p = __dz.player, g = p.model.userData.gun; g.updateWorldMatrix(true, false); return p.pos.clone().set(0, 0.25, -0.1).applyMatrix4(g.matrixWorld).distanceTo(__limbs().mouth); }); t.check(sip < 0.08, `drinking, the bottle's neck is ${sip.toFixed(2)} m from your mouth`); await t.run(1300); await t.page.mouse.up(); await t.key('2'); await t.run(400);
      await t.eval(() => { window.__near = 9; window.__far = 0; window.__wt = setInterval(() => { const L = __limbs(), d = L.hands[1].distanceTo(L.chest); if (__dz.player.useT > 0) { __near = Math.min(__near, d); __far = Math.max(__far, d); } }, 16); }); await t.page.mouse.down(); await t.run(2300); await t.page.mouse.up(); const pat = await t.eval(() => { clearInterval(__wt); return [__near, __far]; }); t.check(pat[1] - pat[0] > 0.12, `with a Bandage your hand stays where it is, ${pat.map(x => x.toFixed(2)).join(' to ')} m from your chest`); await t.run(600);
      await hit(t, 'me', 500, other); await t.run(1000); const down = await head(); t.check(down.up > 0.3 && down.up < 0.6 && Math.abs(down.ahead - 1.35) < 0.2, `down, your head is ${down.up.toFixed(2)} m up and ${down.ahead.toFixed(2)} m ahead, where no shot finds it`);
      const hands = await t.eval(() => { const D = __dz, L = __limbs(); return [...L.hands, ...L.knees].map(q => q.y - D.groundAt(q.x, q.z, D.player.pos.y + 1)); }); t.check(hands.every(y => y > 0 && y < 0.12), `down, your hands and knees are not on the ground: ${hands.map(y => y.toFixed(2)).join(', ')} m above it`);
      await t.page.keyboard.down('w'); await t.run(500); await t.eval(() => __watch()); await t.run(1200); await t.page.keyboard.up('w'); const w = await t.eval(() => { clearInterval(__wt); return __w; }); t.need(w.way > 1.5, `you crawled only ${w.way.toFixed(2)} m`); t.check(w.hands < w.way * 0.1 && w.knees < w.way * 0.15, `crawling ${w.way.toFixed(2)} m your hands slid ${w.hands.toFixed(2)} m and your knees ${w.knees.toFixed(2)} m`); t.check(w.low > -0.02, `a hand or a knee went ${(-w.low).toFixed(2)} m into the ground`);
      await t.page.keyboard.down('d'); await t.run(500); await t.eval(() => __watch()); await t.run(1000); await t.page.keyboard.up('d'); const side = await t.eval(() => { clearInterval(__wt); return __w; }); t.check(side.turn < 30, `crawling sideways a leg flips round by ${side.turn.toFixed(0)} degrees from one picture to the next`); t.check(side.hands < side.way * 0.1, `crawling ${side.way.toFixed(2)} m sideways your hands slid ${side.hands.toFixed(2)} m`);
      await t.eval(() => { const D = __dz, m = D.bots.get(D.roster.find(i => i !== D.roster[0] && D.teamOf(i) === D.teamOf(D.roster[0]))); m.dn = false; m.revT = 1; m.revId = D.roster[0]; m.ai.goal = null; m.ai.think = 9; m.vel.x = m.vel.z = 0; window.__mt = m; }); await t.run(1200); t.check(await t.eval(() => !(__mt.model.userData.rk > 0)), 'a bot that was called away from picking you up stays on its knee');
    } },
    'being picked up, a team-mate comes up as you work and sinks back if you let go, an enemy keeps his head where a shot counts, and both stand without a jump': { spec: mode('du'), test: async t => {
      await field(t); const [mate, other] = await t.eval(() => { const D = __dz, tm = D.teamOf(D.roster[0]); return [[...D.bots.keys()].find(id => D.teamOf(id) === tm), [...D.bots.keys()].find(id => D.teamOf(id) !== tm)]; });
      await t.eval(() => { const b = __b.pos; __dz.teleport(b.x, b.z - 1.6, b.y); __dz.player.yaw = Math.PI; }); await t.run(200); await hit(t, mate, 500, other); await t.run(1500);
      await t.eval(id => { const D = __dz, m = D.bots.get(id), at = () => { const b = m.model.userData.bones[7]; b.updateWorldMatrix(true, false); return m.pos.clone().setFromMatrixPosition(b.matrixWorld); };
        window.__head = () => at().y - m.pos.y;
        window.__headShot = () => { const h = at(), r = D.raycast([h.x - 4, h.y, h.z], [1, 0, 0], 8, D.player, true).hit; return !!r && r.ent === m && r.head; };
        window.__jump = () => { let a = at(); window.__big = 0; clearInterval(window.__li); window.__li = setInterval(() => { const b = at(); __big = Math.max(__big, a.distanceTo(b)); a = b; }, 16); }; }, mate);
      const head = () => t.eval(() => __head()), down = await head(); await t.page.keyboard.down('g'); await t.run(1900); const half = await head(), counted = await t.eval(() => __headShot()); await t.run(1900); const late = await head();
      t.check(half > down + 0.07 && counted, `half way, their head is ${half.toFixed(2)} m up (${down.toFixed(2)} lying) and a shot at it ${counted ? 'counts' : 'misses'}`); t.check(late > down + 0.6, `nearly picked up, their head is only ${late.toFixed(2)} m up`);
      await t.eval(() => __jump()); await t.run(900); await t.page.keyboard.up('g'); const big = await t.eval(() => { clearInterval(__li); return __big; }); t.check(await head() > 1.35 && big < 0.08, `standing, their head jumps ${(big * 100).toFixed(0)} cm between two pictures`);
      await t.run(600); await hit(t, mate, 500, other); await t.run(1500); await t.page.keyboard.down('g'); await t.run(3400); const was = await head(); await t.page.keyboard.up('g'); await t.run(900); const back = await head();
      t.check(was > down + 0.25 && Math.abs(back - down) < 0.06, `let go at ${was.toFixed(2)} m, 0.9 s later their head is ${back.toFixed(2)} m up (${down.toFixed(2)} lying)`);
      // the other side: one enemy picks another up (a bot this machine runs), on the flat and on a slope
      const [a, b] = await t.eval(() => { const D = __dz, tm = D.teamOf(D.roster[0]), a = [...D.bots.keys()].find(id => D.teamOf(id) !== tm); return [a, [...D.bots.keys()].find(id => id !== a && D.teamOf(id) === D.teamOf(a))]; });
      for (const ground of ['flat', 'slope']) {
        await t.eval(([a, b, ground]) => { const D = __dz, m = D.bots.get(a), r = D.bots.get(b), V = m.pos.constructor, P = window.__b.pos.clone(); P.z -= 3;
          if (ground === 'slope') { const s = D.ramps.find(s => s.piece == null); P.set(s.ax0 + 1, D.rampH(s, s.ax0 + 1, s.az0 + 2), s.az0 + 2); }
          m.dn = true; m.hp = 90; m.ai = r.ai = null; window.__t0 = 0; clearInterval(window.__ei);
          Object.defineProperty(r, 'revT', { configurable: true, get: () => window.__t0 && m.dn ? Math.min(3.999, (performance.now() - __t0) / 1000) : 0, set() {} });
          Object.defineProperty(r, 'revId', { configurable: true, get: () => a, set() {} });
          window.__ei = setInterval(() => { for (const e of [m, r]) { e.present = true; e.st = 'ground'; e.vel.set(0, 0, 0); e.yaw = 0; } r.local = true; m.pos.copy(P); r.pos.set(P.x, P.y, P.z + 2.4); }, 16);
          window.__eh = () => { m.model.updateMatrixWorld(true); return m.model.userData.bones[7].getWorldPosition(new V()); };
          window.__shot = () => { const h = __eh(); return [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([x, z]) => { const q = D.raycast([h.x + x * 3, h.y, h.z + z * 3], [-x, 0, -z], 5, r, true).hit; return q && q.ent === m && q.head; }).length; };
          window.__watch = () => { let was = __eh(); const L = window.__el = { top: -9, step: 0, shots: 9, n: 0 }; window.__wi = setInterval(() => { const h = __eh(), y = h.y - m.pos.y; L.step = Math.max(L.step, h.distanceTo(was)); was = h; if (m.dn) { L.top = Math.max(L.top, y); L.shots = Math.min(L.shots, __shot()); L.n++; } }, 16); };
          window.__stand = () => { m.dn = false; m.hp = 30; };
        }, [a, b, ground]);
        const seen = () => t.eval(() => { clearInterval(__wi); return __el; });
        await t.run(1800); await t.eval(() => __watch()); await t.run(2000); const lie = await seen();
        await t.eval(() => { __t0 = performance.now(); __watch(); }); await t.run(3900); const rise = await seen();
        await t.eval(() => { __watch(); __stand(); }); await t.run(1500); const up = await seen();
        t.check(rise.n > 150 && rise.top < lie.top + 0.03 && rise.shots >= lie.shots && lie.shots > 0, `an enemy being picked up on the ${ground} lifts his head to ${rise.top.toFixed(2)} m (${lie.top.toFixed(2)} lying), and a shot at it counts from ${rise.shots} of 4 sides (${lie.shots} lying)`);
        t.check(up.step < 0.06, `an enemy picked up on the ${ground} stands with a jump of ${(up.step * 100).toFixed(0)} cm between two pictures`);
        await t.eval(() => clearInterval(__ei));
      }
    } },
    'in Box Fights the side left standing takes the round, everyone starts the next one whole, and three rounds win': { spec: mode('bf', { ts: 1, fn: 3, bo: 1 }), test: async t => {
      await t.press('#play'); await t.needs(() => __dz.GM === 'bf' && __dz.inMatch && __dz.matchT() < -1, 9000, 'no countdown to the first round'); const bot = await t.eval(() => __dz.bots.keys().next().value), me = () => t.eval(() => { const p = __dz.player; return [p.alive, p.hp, p.sh, p.mats, p.inv.filter(Boolean).length, __dz.aliveIds().length]; }), fresh = await me();
      await hit(t, 'me', 60, bot); t.same(await me(), fresh, 'you after a shot in the countdown'); const round = async (loser, by, score) => { await t.needs(() => __dz.MS.ph === 'play' && __dz.matchT() > 0, 9000, 'the round never began'); t.same(await me(), fresh, `you at the start of the round that ends ${score}`); await hit(t, 'me', 7, bot); await t.eval(() => { __dz.player.mats = 0; }); await hit(t, loser, 500, by); await t.run(1100); t.same([await t.eval(() => __dz.MS.ph), (await t.text('#mb1')).replace(/[^\d–]/g, '')], ['end', score], 'the round, and the score on the screen'); };
      await round(bot, 'me', '1–0'); await round('me', bot, '1–1'); await round(bot, 'me', '2–1'); await round(bot, 'me', '3–1'); await t.needs(() => !document.querySelector('#end').hidden, 5000, 'no end screen after the third round won'); t.same([await t.text('#endTitle'), await t.text('#eTime'), await t.text('#eKills')], ['VICTORY', '3', '3'], 'the end screen: result, rounds won, knockouts');
    } },
    'a shield takes the hit first, a Bandage heals after its time, and a reload uses what you carry': async t => {
      await field(t); const me = () => t.eval(() => { const p = __dz.player; return [Math.round(p.hp), Math.round(p.sh)]; }), bag = () => t.eval(() => [__dz.player.inv.map(s => s && s.n), __dz.player.ammo.M]), { heal, use, fizz, mag, load } = await t.eval(() => ({ heal: __dz.HEALS.bd.hp, use: __dz.HEALS.bd.use * 1000, fizz: __dz.HEALS.sf.use * 1000, mag: __dz.WEAP.ar.mag, load: __dz.WEAP.ar.reload * 1000 })), hold = async ms => { await t.page.mouse.down(); await t.run(ms); await t.page.mouse.up(); };
      await t.eval(() => { const D = __dz, p = D.player; clearInterval(__pin); __b.local = false; __b.inv = [null, null, null, null]; p.inv = [null, null, null, null]; D.give('ar', 0); D.give('bd'); D.give('sf'); D.give('sf'); p.hp = 60; p.sh = 30; p.ammo.M = 10; p.inv[0].n = 2; }); await hit(t, 'me', 40, 'b0'); t.same(await me(), [50, 0], 'health and shield, 60 and 30 before, after a hit of 40');
      await t.key('2'); await t.run(300); await t.page.mouse.down(); await t.run(use - 200); t.same(await me(), [50, 0], 'health just before the Bandage is on'); await t.run(300); await t.page.mouse.up(); t.same([await me(), (await bag())[0]], [[50 + heal, 0], [2, null, 2, null]], 'health after the Bandage, and what is left in the four slots'); await t.eval(() => { __dz.player.sh = 90; }); await t.key('3'); await t.run(300); await hold(fizz + 100); t.same([await me(), (await bag())[0]], [[50 + heal, 100], [2, null, 1, null]], 'health and shield after a Shield Fizz with 90, and the slots');
      await t.key('1'); await t.run(300); await t.key('r'); await t.run(load - 200); t.same(await bag(), [[2, null, 1, null], 10], 'rounds in the gun and in the bag just before the reload is done'); await t.run(300); t.same(await bag(), [[12, null, 1, null], 0], 'rounds in the gun and in the bag after reloading with ten left'); t.check(mag > 12, 'this gun holds twelve or fewer: give the test another'); await t.key('r'); await t.run(load + 100); t.same(await bag(), [[12, null, 1, null], 0], 'rounds after reloading with none left');
    },
    'a swap puts the old gun away before the new one comes out, and the left hand is back on it at the end': async t => {
      await field(t); await t.eval(() => { const D = __dz, p = D.player, u = p.model.userData; clearInterval(__pin); __b.local = false; __b.inv = [null, null, null, null]; p.inv = [null, null, null, null]; D.give('ar', 0); D.give('hr');
        const hand = () => { const o = u.bones[4]; o.updateWorldMatrix(true, false); u.gun.updateMatrix(); return p.pos.clone().set(0.169, -0.013, -0.325).applyMatrix4(o.matrixWorld).applyMatrix4(p.model.matrixWorld.clone().multiply(u.gun.matrix).invert()); };
        window.__sl = []; window.__si = setInterval(() => __sl.push([u.gk, u.gd, u.swp || 0, hand().toArray()]), 8); });
      await t.key('1'); await t.run(600); await t.eval(() => { __sl.length = 0; }); await t.key('2'); await t.run(700);
      const L = (await t.eval(() => { clearInterval(__si); return __sl; })).filter(x => x[0] === 'hr'), end = L[L.length - 1][3], off = x => Math.hypot(...x[3].map((v, i) => v - end[i])), part = (a, b) => L.filter(x => x[2] > a && x[2] < b);
      t.check(part(0.05, 0.38).length && part(0.45, 0.7).length, `the swap was seen only ${L.filter(x => x[2] > 0).length} times`);
      t.same([[...new Set(part(0.05, 0.38).map(x => x[1]))], [...new Set(part(0.45, 1).map(x => x[1]))]], [['ar'], ['hr']], 'the gun that shows: early in the swap, and later');
      const far = Math.max(...part(0.2, 0.7).map(off)); t.check(far > 0.25, `the left hand went only ${far.toFixed(2)} from its place on the gun`);
      t.same(L[L.length - 1][2], 0, 'how much of the swap is left after it'); },
    'a swapped gun is lowered, never swung up, the hands are empty for a moment, and swapping again on the way carries on from there': async t => {
      await field(t); await t.eval(() => { const D = __dz, p = D.player, m = p.model, u = m.userData; clearInterval(__pin); __b.local = false; __b.inv = [null, null, null, null]; p.inv = [null, null, null, null]; D.give('ar', 0); D.give('pi', 0);
        const V = p.pos.constructor, M = m.matrix.clone(), I = m.matrix.clone();
        // how many guns are drawn where the figure's own is
        const drawn = () => { m.updateMatrix(); u.gun.updateMatrix(); M.multiplyMatrices(m.matrix, u.gun.matrix); let n = 0; m.parent.children.forEach(o => { if (o.isInstancedMesh) for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, I); if (I.elements.every((v, j) => Math.abs(v - M.elements[j]) < 1e-3)) n++; } }); return n; };
        window.__sw = () => { const L = window.__sl = []; let q = null; clearInterval(window.__si); window.__si = setInterval(() => { const T = D.GUN_TIP[u.gd], a = [2, 3].map(i => u.bones[i].quaternion.clone()); u.gun.updateMatrix();
          L.push([u.gk, u.gd, u.swp || 0, drawn(), new V(0, T[0], T[1]).applyMatrix4(u.gun.matrix).y, q ? Math.max(...a.map((x, i) => x.angleTo(q[i]))) : 0]); q = a; }, 16); }; });
      const read = () => t.eval(() => { clearInterval(__si); return __sl; }), top = L => Math.max(...L.map(x => x[4])), press = async (...keys) => { await t.eval(() => __sw()); for (const [k, ms] of keys) { await t.key(k); await t.run(ms); } return read(); };
      await t.key('1'); await t.run(700); const rifle = await press(['1', 100]); await t.key('2'); await t.run(700); const pistol = await press(['2', 100]); await t.key('1'); await t.run(700);
      const held = Math.max(top(rifle), top(pistol)), L = await press(['2', 600]);
      t.check(top(L) < held + 0.1, `the muzzle went up to ${top(L).toFixed(2)} in the swap: held, it is at ${held.toFixed(2)}`);
      t.check(L.some(x => x[3] === 0 && x[2] > 0.2 && x[2] < 0.8), 'the hands were never empty between the two guns'); t.same([...new Set(L.map(x => x[3]))].sort(), [0, 1], 'how many guns were drawn in the hand, through the swap');
      const turn = Math.max(...L.map(x => x[5])); t.check(turn < 1, `an arm turned ${turn.toFixed(2)} rad from one picture to the next`);
      await t.key('1'); await t.run(700); const back = await press(['2', 17], ['1', 600]); t.same([...new Set(back.map(x => x[1]))], ['ar'], 'what shows when you change your mind before the rifle is away');
      for (const gaps of [[17, 17, 17], [100, 34, 51], [150, 120, 34]]) { const Q = await press(['2', gaps[0]], ['1', gaps[1]], ['2', gaps[2]], ['1', 600]), end = Q[Q.length - 1]; t.same([end[0], end[1], end[2], end[3]], ['ar', 'ar', 0, 1], `held, shown, swap left and guns drawn after swapping ${gaps.join(', ')} ms apart`); }
    },
    'reaching for a thing on the floor, one foot steps out toward it and the other stays back, and the head goes no lower': async t => {
      await field(t);
      await t.eval(() => { const D = __dz, p = D.player; clearInterval(__pin); __b.local = false; p.inv = [null, null, null, null]; D.selectSlot(p, -1); });
      await t.run(900);
      await t.eval(() => { const D = __dz, p = D.player, m = p.model, u = m.userData, V = p.pos.constructor;
        D.addItem({ id: 'far', t: 'ar', r: 0, n: 3, x: p.pos.x - Math.sin(p.yaw) * 1.3, y: p.pos.y, z: p.pos.z - Math.cos(p.yaw) * 1.3 }); D.interact(p);
        const R = window.__rs = { split: 0, head: 9 }; window.__rsi = setInterval(() => { m.updateMatrixWorld(true); const f = u.legs.map(L => { const v = new V(0, -.77, 0).applyMatrix4(L.matrixWorld); return (p.pos.x - v.x) * Math.sin(p.yaw) + (p.pos.z - v.z) * Math.cos(p.yaw); });
          if (u.rq > .9) R.split = Math.max(R.split, f[1] - f[0]); R.head = Math.min(R.head, new V().setFromMatrixPosition(u.bones[7].matrixWorld).y - p.pos.y); }, 16); });
      await t.run(700);
      const r = await t.eval(() => { clearInterval(__rsi); return __rs; });
      t.check(r.split > 0.3, `the feet are only ${r.split.toFixed(2)} m apart, front to back, while reaching`);
      t.check(r.head > 1.4, `the head went down to ${r.head.toFixed(2)} m`);
    },
    'picking a thing up down a ramp, the figure steps down to it and the hand follows, and you stay where you are': async t => {
      await field(t); await t.eval(() => { const D = __dz, p = D.player; clearInterval(__pin); __b.local = false; p.inv = [null, null, null, null]; D.selectSlot(p, -1); D.keys.clear(); D.teleport(40, 80); p.yaw = 0; p.mats = 500; });
      await t.run(400);
      t.need(await t.eval(() => { const D = __dz; if (!D.tryBuild(D.playerBuildSpec('ramp'), D.player)) return false; window.__build = D.ramps[D.ramps.length - 1]; return true; }), 'the ramp could not be built');
      await t.eval(onRamp, ['__build', 'down']);
      await t.eval(() => { const D = __dz, p = D.player, x = p.pos.x - Math.sin(p.yaw) * 1.3, z = p.pos.z - Math.cos(p.yaw) * 1.3; D.teleport(x, z, D.rampH(__build, x, z)); p.vel.set(0, 0, 0); });
      await t.run(900);
      await t.eval(() => { const D = __dz, p = D.player, m = p.model, u = m.userData, V = p.pos.constructor, s = Math.sin(p.yaw), c = Math.cos(p.yaw), x = p.pos.x - s * 0.4, z = p.pos.z - c * 0.4;
        const it = { id: 'low', t: 'ar', r: 0, n: 3, x, y: D.rampH(__build, x, z), z }, at = p.pos.clone(); D.addItem(it); D.interact(p);
        const R = window.__rs = { split: 0, head: 9, hand: 9, moved: 0, drop: at.y - it.y };
        window.__rsi = setInterval(() => { m.updateMatrixWorld(true); const f = u.legs.map(L => { const v = new V(0, -(.42 + .355 * Math.cos(L.k)) * L.scale.y, (-.035 + .355 * Math.sin(L.k)) * L.scale.z).applyMatrix4(L.matrixWorld); return (p.pos.x - v.x) * s + (p.pos.z - v.z) * c; });
          R.head = Math.min(R.head, new V().setFromMatrixPosition(u.bones[7].matrixWorld).y - p.pos.y); R.moved = Math.max(R.moved, p.pos.distanceTo(at));
          if (u.rq > .9) { R.split = Math.max(R.split, f[1] - f[0]); const h = new V(.169, -.013, -.325).applyMatrix4(u.bones[4].matrixWorld); R.hand = Math.min(R.hand, Math.hypot(h.x - it.x, h.y - it.y - .2, h.z - it.z)); } }, 16); });
      await t.run(700);
      const r = await t.eval(() => { clearInterval(__rsi); return __rs; });
      t.need(r.drop > 0.3, `the thing is only ${r.drop.toFixed(2)} m down`);
      t.check(r.hand < 0.33, `the hand stops ${r.hand.toFixed(2)} m short of it`);
      t.check(r.split > 0.25, `the feet are only ${r.split.toFixed(2)} m apart, front to back: no step`);
      t.check(r.head > 1.24 && r.head < 1.41, `the head is at ${r.head.toFixed(2)} m at its lowest`);
      t.check(r.moved < 0.01, `you moved ${(r.moved * 100).toFixed(0)} cm`);
    },
    'a thing taken well down a ramp comes up to the reaching hand and is gone, for you and another player': async t => {
      await field(t); await t.eval(() => { const D = __dz, p = D.player; clearInterval(__pin); __b.local = false; p.inv = [null, null, null, null]; D.give('pi'); D.selectSlot(p, 0); D.keys.clear(); D.teleport(40, 80); p.yaw = 0; p.mats = 500; });
      await t.run(400);
      t.need(await t.eval(() => { const D = __dz; if (!D.tryBuild(D.playerBuildSpec('ramp'), D.player)) return false; window.__build = D.ramps[D.ramps.length - 1]; return true; }), 'the ramp could not be built');
      await t.eval(onRamp, ['__build', 'down']);
      await t.eval(() => { const D = __dz, p = D.player, x = p.pos.x - Math.sin(p.yaw) * 1.3, z = p.pos.z - Math.cos(p.yaw) * 1.3; D.teleport(x, z, D.rampH(__build, x, z)); p.vel.set(0, 0, 0); });
      await t.run(900);
      for (const other of [0, 1]) {
        await t.eval(other => { const D = __dz, p = D.player, V = p.pos.constructor, s = Math.sin(p.yaw), c = Math.cos(p.yaw), x = p.pos.x - s, z = p.pos.z - c, e = other ? __b : p;
          if (other) { p.rch = null; __b.st = 'ground'; __b.present = __b.hittable = true; __b.pos.copy(p.pos); __b.yaw = p.yaw; __b.aim = 0; __b.inv = [{ ...p.inv[0] }, null, null, null]; __b.sel = 0; }
          const it = { id: 'low' + other, t: 'ar', r: 0, n: 3, x, y: D.rampH(__build, x, z), z }; D.addItem(it);
          const all = () => { const M = D.itemIM.ar, m = e.model.matrixWorld.clone(), out = []; for (let i = 0; i < M.count; i++) { M.getMatrixAt(i, m); out.push(new V(0, 0, -.2).applyMatrix4(m)); } return out; };
          window.__rs = { hand: 9, from: 9, left: -1, drop: p.pos.y - it.y };
          if (other) D.handleEvent(__b.id || D.bots.keys().next().value, { k: 'u', m: D.curMatch, id: it.id }); else D.interact(p);
          const t0 = performance.now(); window.__rsi = setInterval(() => { const t = (performance.now() - t0) / 1000; e.model.updateMatrixWorld(true); const h = new V(.169, -.013, -.325).applyMatrix4(e.model.userData.bones[4].matrixWorld), L = all().filter(q => q.distanceTo(p.pos) < 3);
            if (t < .06) for (const q of L) __rs.from = Math.min(__rs.from, Math.hypot(q.x - it.x, q.z - it.z)); if (t > .19 && t < .32) for (const q of L) __rs.hand = Math.min(__rs.hand, q.distanceTo(h)); if (t > .5) __rs.left = L.length; }, 16); }, other);
        await t.run(700);
        const r = await t.eval(() => { clearInterval(__rsi); return __rs; }), who = other ? 'another player' : 'you';
        t.need(r.drop > .7, `the thing is only ${r.drop.toFixed(2)} m down`);
        t.check(r.from < .5, `${who}: it starts ${r.from.toFixed(2)} m from where it lay`);
        t.check(r.hand < .15, `${who}: it gets no nearer the hand than ${r.hand.toFixed(2)} m`);
        t.check(r.left === 0, `${who}: ${r.left} still drawn afterwards`);
      }
    },
    'swapping while aiming a rifle, the view puts the old one down before the new one comes up': async t => {
      await field(t); await t.eval(() => { const D = __dz, p = D.player; clearInterval(__pin); __b.local = false; __b.inv = [null, null, null, null]; p.inv = [null, null, null, null]; D.give('ar', 0); D.give('hr'); D.give('pi', 0); D.give('bd');
        const V = p.pos.constructor, I = p.model.matrix.clone();
        // the guns drawn right in front of the camera: how far below the middle of the view each one is
        window.__va = () => { const L = window.__vl = [], c = D.camera; clearInterval(window.__vi); window.__vi = setInterval(() => { c.updateMatrixWorld(); const q = []; p.model.parent.children.forEach(o => { if (o.isInstancedMesh) for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, I); const v = new V().setFromMatrixPosition(I).applyMatrix4(c.matrixWorldInverse); if (v.length() < 0.8) q.push(v.y); } }); L.push([p.model.userData.swp || 0, q]); }, 16); }; });
      const press = async k => { await t.eval(() => __va()); await t.run(100); await t.key(k); await t.run(600); return t.eval(() => { clearInterval(__vi); return __vl.slice(2); }); };
      await t.key('1'); await t.run(700); await t.page.keyboard.down('Shift'); await t.run(700);
      for (const [k, what] of [['2', 'a rifle for a rifle'], ['1', 'and back']]) {
        const L = await press(k), rest = L[L.length - 1][1][0], low = Math.min(...L.filter(x => x[1].length).map(x => x[1][0])), first = L.findIndex(x => x[0] > 0);
        t.check(L.every(x => x[1].length < 2), what + ': two guns in the view at once');
        t.check(L.some(x => !x[1].length && x[0] > 0.3 && x[0] < 0.6), what + ': the view was never empty between the two guns');
        t.check(first > 0 && low < rest - 0.05, `${what}: the gun went only ${((rest - low) * 100).toFixed(0)} cm down`);
      }
      await t.key('3'); await t.run(900); const L = await press('1'), in_ = L.filter(x => x[1].length), rest = L[L.length - 1][1][0];
      t.check(in_.length && in_[0][1][0] < rest - 0.05, `from a pistol, the rifle first showed ${((rest - in_[0][1][0]) * 100).toFixed(0)} cm below where it is held`);
      // the other way, to something that isn't aimed at your eye: the rifle still goes down out of the view as the camera leaves it
      for (const [k, what] of [['3', 'a rifle for a pistol'], ['4', 'a rifle for a bandage']]) {
        await t.key('1'); await t.run(900); const M = await press(k), rest = M[0][1][0], at = M.findIndex(x => x[0] > 0), sw = M.slice(at).filter((x, i, a) => x[1].length && a.slice(0, i).every(y => y[1].length));
        t.check(sw.length && Math.min(...sw.map(x => x[1][0])) < rest - 0.005, `${what}: the rifle ${sw.length ? 'did not move down' : 'was gone at once'}`);
      }
      await t.page.keyboard.up('Shift');
    },
    'swapping a rifle away while aiming, the camera stays at your eye until the rifle is down out of the view': async t => {
      await field(t); await t.eval(() => { const D = __dz, p = D.player; clearInterval(__pin); __b.local = false; __b.inv = [null, null, null, null]; p.inv = [null, null, null, null]; D.give('ar', 0); D.give('pi', 0); D.give('bd'); });
      await t.key('1'); await t.run(700); await t.page.keyboard.down('Shift'); await t.run(700);
      for (const [k, what] of [['2', 'for a pistol'], ['3', 'for a bandage'], ['v', 'for the crowbar']]) {
        await t.key('1'); await t.run(900);
        // every few milliseconds: how far below the middle of the view the gun in front of you is, and whether your body is seen yet
        await t.eval(() => { const p = __dz.player, c = __dz.camera, V = p.pos.constructor, I = p.model.matrix.clone(), L = window.__vl = []; window.__vi = setInterval(() => { c.updateMatrixWorld(); let low = null;
          p.model.parent.children.forEach(o => { if (o.isInstancedMesh) for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, I); const v = new V().setFromMatrixPosition(I).applyMatrix4(c.matrixWorldInverse); if (v.length() < 0.8) low = v.y; } });
          L.push([p.model.visible, low]); }, 16); });
        await t.run(100); await t.key(k); await t.run(600);
        const L = await t.eval(() => { clearInterval(__vi); return __vl.slice(2); }), out = L.findIndex(x => x[0]), rest = L[0][1], seen = L.slice(0, out < 0 ? L.length : out).filter(x => x[1] !== null);
        const down = rest - Math.min(...seen.map(x => x[1]));
        t.check(out > 0, what + ': the camera never came back from your eye');
        t.check(down > 0.12, `${what}: the camera left the sights with the rifle only ${(down * 100).toFixed(0)} cm down`);
      }
      await t.page.keyboard.up('Shift');
    },
    'the left hand does the reloading: the magazine leaves the gun, a new one comes up from the belt, and shells go in one by one': async t => {
      await field(t); await t.eval(() => { const D = __dz, p = D.player, m = p.model, u = m.userData, v = p.pos; clearInterval(__pin); __b.local = false; __b.inv = [null, null, null, null]; p.inv = [null, null, null, null]; D.give('ar', 0); D.give('sg'); p.ammo.M = 60; p.ammo.S = 10; p.inv[0].n = 1; p.inv[1].n = 1;
        // looks at the gun and the left hand all through a reload: how far it is along, whether the gun has its magazine, what the hand holds, and how far the hand is from where it holds the gun and how high it is
        const hand = () => { const o = u.bones[4]; o.updateWorldMatrix(true, false); return v.clone().set(0.169, -0.013, -0.325).applyMatrix4(o.matrixWorld); }, inGun = w => { u.gun.updateMatrix(); m.updateWorldMatrix(true, false); return w.clone().applyMatrix4(m.matrixWorld.clone().multiply(u.gun.matrix).invert()); };
        window.__reload = () => { const g = inGun(hand()), L = window.__rl = []; let full = 0; clearInterval(window.__ri); window.__ri = setInterval(() => { full = Math.max(full, p.reloadT || 0); if (!p.reloadT || p.reloadT <= 0) return; const h = hand(); L.push([1 - p.reloadT / full, !!u.rlE, u.rlK || '', inGun(h).distanceTo(g), h.y - p.pos.y]); }, 10); }; });
      const watch = async key => { await t.key(key); await t.run(500); await t.eval(() => __reload()); await t.key('r'); await t.run(3000); return t.eval(() => { clearInterval(__ri); return __rl; }); }, part = (L, a, b) => L.filter(x => x[0] > a && x[0] < b);
      const times = L => L.map(x => x[2]).filter((k, i, a) => k && k !== a[i - 1]), far = L => Math.max(...L.map(x => x[3])), mag = await t.eval(() => __dz.WEAP.ar.mag);
      const ar = await watch('1'), out = part(ar, 0.3, 0.5), back = part(ar, 0.62, 0.7); t.check(out.length > 5 && back.length > 3, `the reload was seen only ${ar.length} times`);
      t.same([out.every(x => x[1]), back.some(x => x[1])], [true, false], 'the Assault Rifle without its magazine: at the middle of the reload, and once the new one is in'); t.same(times(ar), ['ar', 'ar'], 'what the left hand carries: the old magazine down, a new one up');
      t.check(far(out) > 0.6 && Math.min(...out.map(x => x[4])) < 0.95, `the hand went only ${far(out).toFixed(2)} m from the gun, down to ${Math.min(...out.map(x => x[4])).toFixed(2)} m: not to the belt`); t.check(ar[0][3] < 0.05 && ar[ar.length - 1][3] < 0.05, `the hand was ${ar[0][3].toFixed(2)} m from its place on the gun at the start and ${ar[ar.length - 1][3].toFixed(2)} m at the end`);
      const sg = await watch('2'); t.same(times(sg), ['shell', 'shell', 'shell', 'shell', 'shell'], 'what the left hand carries to the Pump Shotgun'); t.same([await t.eval(() => __dz.player.inv[0].n), sg.some(x => x[1])], [mag, false], 'rounds in the rifle afterwards, and the shotgun without a magazine');
    },
    'whoever you knock out drops what they had, you pick it up by walking over it, and with full hands G swaps': async t => {
      await field(t); const things = () => t.eval(() => __dz.itemList.map(i => [i.t, i.r | 0, i.n]).sort()), have = () => t.eval(() => { const p = __dz.player; return [p.inv.map(s => s && [s.t, s.r, s.n]), p.ammo.M, p.mats]; });
      await t.eval(() => { const D = __dz, b = __b, p = D.player; clearInterval(__pin); b.local = false; b.inv = [{ t: 'hr', r: 3, n: 7 }, null, { t: 'bd', r: 0, n: 4 }, null]; b.ammo = { L: 0, M: 45, S: 0, H: 0 }; b.mats = 40; p.inv = [null, null, null, null]; p.ammo.M = 5; p.mats = 30; }); const b = await t.eval(() => __b.id); await hit(t, b, 500, 'me'); await t.run(100); t.same(await things(), [['aM', 0, 45], ['bd', 0, 4], ['hr', 3, 7], ['mt', 0, 20]], 'what lies there after the knockout: half the scrap, and everything else'); t.same(await t.text('#killN'), '1', 'knockouts on the screen');
      await t.key('w', 300); t.same(await have(), [[null, null, null, null], 5, 30], 'what you have before you get there'); for (let i = 0; i < 4; i++) { await t.eval(() => { const i = __dz.itemList[0]; if (i) __dz.teleport(i.x, i.z, i.y); }); await t.run(250); } const got = await have(); t.same([got[0].filter(Boolean).sort(), got[1], got[2], await things()], [[['bd', 0, 4], ['hr', 3, 7]], 50, 50, []], 'what you have after walking over it all, and what still lies there');
      await t.eval(() => { const D = __dz, p = D.player; p.inv = ['ar', 'sm', 'sg', 'pi'].map(t => ({ t, r: 0, n: 1 })); D.selectSlot(p, -1); D.addItem({ id: 'test1', t: 'sr', r: 4, n: 3, x: p.pos.x + 0.5, y: p.pos.y, z: p.pos.z }); }); await t.key('2'); await t.run(500); t.same(await things(), [['sr', 4, 3]], 'the sniper on the ground with your four slots full'); await t.key('g'); await t.run(200); t.same([(await have())[0], await things()], [[['ar', 0, 1], ['sr', 4, 3], ['sg', 0, 1], ['pi', 0, 1]], [['sm', 0, 1]]], 'your slots after G, and what you put down');
    },
    'building puts the gun away and throws a hand up for each piece, yours and a bot\'s': async t => {
      await field(t);
      // whether the gun shows, and how far the right upper arm points up (-1 hanging, 0 straight ahead)
      const look = who => t.eval(who => { const D = __dz, e = who ? __b : D.player, u = e.model.userData; return [u.gun.visible, +D.player.pos.clone().set(0, 0, -1).applyQuaternion(u.bones[3].quaternion).y.toFixed(2)]; }, who);
      const put = (type, who) => t.eval(([type, who]) => __dz.tryBuild(__dz.playerBuildSpec(type), who ? __b : __dz.player), [type, who]);
      await t.eval(() => { const D = __dz; D.give('ar', 0); D.selectSlot(D.player, 0); }); await t.run(900); t.same((await look())[0], true, 'the gun shows before you build');
      await t.eval(() => { __dz.mode = 'build'; }); await t.run(600); const ready = await look(); t.same(ready[0], false, 'the gun shows in build mode');
      t.need(await put('wall'), 'no wall went up'); await t.run(150); const up = await look(); t.check(up[1] > ready[1] + 0.5, `the right arm went from ${ready[1]} to ${up[1]} as the wall went up`);
      await t.run(900); const down = await look(); t.check(Math.abs(down[1] - ready[1]) < 0.15, `the arm stayed at ${down[1]} afterwards, not ${ready[1]}`);
      await t.eval(() => { __dz.mode = 'combat'; }); await t.run(50); t.same((await look())[0], true, 'the gun shows straight after build mode');
      const was = await look(1); await t.eval(() => { __dz.player.yaw += Math.PI; }); t.need(await put('wall', 1), 'no second wall went up'); await t.run(150); const bot = await look(1); t.check(bot[1] > was[1] + 0.5, `a bot's right arm went from ${was[1]} to ${bot[1]} as its piece went up`);
    },
    'building is seen from behind: both elbows out past the body, and one goes up beside the head for each piece': async t => {
      await field(t);
      // each hand, then its elbow: how far out to the side of the middle, and how high
      const hands = () => t.eval(() => { const p = __dz.player, m = p.model, u = m.userData, V = p.pos.constructor; m.updateMatrixWorld(true);
        return [[0.169, -1], [-0.0325, 1]].map(([x, side], k) => { const out = h => side * (h.x * Math.cos(p.yaw) - h.z * Math.sin(p.yaw)), h = u.bones[4 + k].localToWorld(new V(x, -0.013, -0.325)).sub(p.pos), e = u.bones[4 + k].getWorldPosition(new V()).sub(p.pos); return [out(h), h.y, out(e), e.y]; }); });
      await t.eval(() => { __dz.mode = 'build'; }); await t.run(900); const ready = await hands();
      t.check(ready[0][2] > 0.42 && ready[1][2] > 0.42, `the elbows are ${ready[0][2].toFixed(2)} and ${ready[1][2].toFixed(2)} out from the middle, hidden behind the body`);
      t.need(await t.eval(() => __dz.tryBuild(__dz.playerBuildSpec('wall'), __dz.player)), 'no wall went up'); await t.run(180); const up = await hands();
      t.check(up[1][0] > 0.4 && up[1][1] > 1.2 && up[1][1] > ready[1][1] + 0.25, `the right hand went ${up[1][0].toFixed(2)} out and ${up[1][1].toFixed(2)} up (from ${ready[1][1].toFixed(2)})`);
    },
    'the pickaxe swing goes round the chest: neither arm passes through it': async t => {
      await field(t);
      await t.eval(() => { __dz.selectSlot(__dz.player, -1);
        // how far each arm (the forearm and the outer half of the upper arm) is inside the chest, in the chest's own space
        window.__deep = () => { const u = __dz.player.model.userData, b = u.bones, V = __dz.player.pos.constructor;
          return [[-.36, -.1], [.35, .3]].map(([sx, hx], k) => { const half = new V(hx - sx, -.02, -.5).multiplyScalar(.65), S = b[2 + k].position.clone(); S.y += 1.04;
            const E = half.clone().applyQuaternion(b[2 + k].quaternion).add(S), H = half.clone().applyQuaternion(b[4 + k].quaternion).applyQuaternion(b[2 + k].quaternion).add(E);
            let deep = 0; for (const [A, B, from] of [[S, E, .5], [E, H, 0]]) for (let f = from; f <= 1.001; f += .1) { const q = A.clone().lerp(B, f); if (q.y > .95 && q.y < 1.55) deep = Math.max(deep, Math.min(.29 - Math.abs(q.x), q.z + .23)); }
            return deep; }); }; });
      await t.run(700);
      await t.eval(() => __dz.fire()); const worst = [0, 0]; for (let i = 0; i < 30; i++) { await t.run(17); (await t.eval(() => __deep())).forEach((d, k) => worst[k] = Math.max(worst[k], d)); }
      t.check(worst[0] < .07 && worst[1] < .04, `in the swing the left arm went ${(worst[0] * 100).toFixed(0)} cm into the chest and the right ${(worst[1] * 100).toFixed(0)} cm`);
    },
    'knocked out on a slope, the body lies along the ground instead of half inside the hill': async t => {
      await field(t);
      await t.eval(() => { const D = __dz, b = __b; clearInterval(__pin); D.teleport(121, 163); b.st = 'ground'; b.local = false; b.onGround = true; b.yaw = 0; b.vel.set(0, 0, 0); b.pos.set(121, D.groundAt(121, 169, 80), 169); });
      await t.run(400); await t.eval(() => __dz.damageEntity(__b, 999, false, null, __b.pos.clone(), 'ar')); await t.run(1100);
      // the part of everything you see of the body that is more than 5 cm under the ground there
      const [shown, under] = await t.eval(() => { const D = __dz, m = __b.model, V = __b.pos.constructor, v = new V(); m.updateMatrixWorld(true); let n = 0, u = 0;
        m.traverseVisible(o => { if (!o.isMesh) return; for (let i = 0; i < o.geometry.attributes.position.count; i++) { o.getVertexPosition(i, v).applyMatrix4(o.matrixWorld); n++; if (v.y < D.groundAt(v.x, v.z, v.y + 1) - .05) u++; } }); return [m.visible && !__b.alive, u / n]; });
      t.need(shown, 'no body lying there'); t.check(under < .03, `${(under * 100).toFixed(0)}% of the body is under the ground`);
    },
    'knocked out at the foot of a ramp or on its top lip, the body comes to rest on one side of the bend': async t => {
      await field(t);
      await t.eval(() => { clearInterval(__pin); const D = __dz, p = D.player; __b.local = false; p.mats = 999; p.yaw = 0; p.pitch = 0; D.tryBuild(D.playerBuildSpec('ramp'), p); window.__r = D.ramps[D.ramps.length - 1]; D.teleport(p.pos.x + 9, p.pos.z + 3, p.pos.y); });
      await t.run(300);
      // a bot each at the foot and at the top, facing up and down the ramp: how far it is from the foot along it, and whether it faces uphill
      const cases = [[-.4, 0], [.3, 1], [.3, 0], [4.2, 1], [4.2, 0]];
      await t.eval(cases => { const D = __dz, r = __r, [dx, dz] = [[1, 0], [0, 1], [-1, 0], [0, -1]][r.dir], bots = [...D.bots.values()].filter(b => b.alive);
        window.__dead = cases.map(([a, up], i) => { const b = bots[i]; b.st = 'ground'; b.present = true; b.local = false; b.ai = null; b.onGround = true; b.inv = [null, null, null, null]; b.vel.set(0, 0, 0);
          b.yaw = Math.atan2(-dx, -dz) + (up ? 0 : Math.PI); const x = r.x0 + 2 + dx * (a - 2), z = r.z0 + 2 + dz * (a - 2); b.pos.set(x, D.groundAt(x, z, r.base + Math.max(0, Math.min(4, a)) + .5), z);
          D.damageEntity(b, 999, false, null, b.pos.clone(), 'ar'); return b; }); }, cases);
      await t.run(1200);
      // for each body, the part of it (legs and all) that is more than 8 cm under the ground there or more than 80 cm over it
      const off = await t.eval(() => { const D = __dz; return __dead.map(b => { const m = b.model, V = b.pos.constructor, v = new V(), M = m.matrix.constructor, P = D.LEG_GEO.attributes.position; let n = 0, bad = 0;
        const see = () => { n++; const d = v.y - D.groundAt(v.x, v.z, v.y + .7); if (d < -.08 || d > .8) bad++; }; m.updateMatrixWorld(true);
        m.traverseVisible(o => { if (!o.isMesh) return; for (let i = 0; i < o.geometry.attributes.position.count; i++) { o.getVertexPosition(i, v).applyMatrix4(o.matrixWorld); see(); } });
        for (const L of m.userData.legs) { L.updateMatrix(); const A = new M().multiplyMatrices(m.matrixWorld, L.matrix); for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(A); see(); } }
        return m.visible && !b.alive ? bad / n : 1; }); });
      off.forEach((o, i) => t.check(o < .04, `knocked out ${cases[i][0]} m up the ramp facing ${cases[i][1] ? 'up' : 'down'} it, ${(o * 100).toFixed(0)}% of the body is sunk in or hanging in the air`));
    },
    'drinking a Shield Fizz or a Shield Jug, the top of the bottle is on the mouth, with a bare face and behind a mask': async t => {
      await field(t);
      await t.eval(() => { clearInterval(__pin); __b.local = false; __b.ai = null; __b.vel.set(0, 0, 0); });
      // how far the middle of the bottle's cap is from the front of the face at the mouth, three quarters of the way through
      for (const [kind, use, fit] of [['sf', 2, 3], ['sj', 4.5, 3], ['sf', 2, 32]]) {
        await t.eval(([kind, fit]) => { const D = __dz, p = D.player; p.sh = 0; p.useT = 0; p.inv = [{ t: kind, n: 2 }, null, null, null]; D.selectSlot(p, 0); D.setModelColor(p.model, p.hex, 0, fit); }, [kind, fit]);
        await t.run(600); await t.eval(use => { const p = __dz.player; p.useT = use; p.useSlot = p.sel; }, use); await t.run(use * 800);
        const gap = await t.eval(() => { const D = __dz, m = D.player.model, u = m.userData, V = D.player.pos.constructor, C = D.GUN_GEO.sh.attributes.position; m.updateMatrixWorld(true);
          const hit = new THREE.Raycaster(new V(.001, 1.762, -2), new V(0, 0, 1)).intersectObject(new THREE.Mesh(u.body.geometry, D.MAT))[0], mouth = new V(0, 1.762 - 1.874, hit.point.z).applyMatrix4(u.bones[7].matrixWorld);
          return new V(0, .25, -.1).applyMatrix4(u.gun.matrixWorld).distanceTo(mouth); });
        t.check(gap < .025, `${kind}, look ${fit}: the bottle is ${(gap * 100).toFixed(0)} cm from the mouth`);
      }
    },
    'with reduced motion, a knocked-out body lies on the ground, not in it, and lets go of what it held': async t => {
      await t.page.emulateMedia({ reducedMotion: 'reduce' }); await t.load(true); await field(t);
      await t.eval(() => { clearInterval(__pin); __b.local = false; __b.ai = null; __b.vel.set(0, 0, 0); });
      await t.run(400); await t.eval(() => __dz.damageEntity(__b, 999, false, null, __b.pos.clone(), 'ar')); await t.run(900);
      // the lowest point of the body over the ground under it, how tall it lies, and whether anything is still in the hand
      const [out, low, high, held] = await t.eval(() => { const D = __dz, m = __b.model, V = __b.pos.constructor, v = new V(); m.updateMatrixWorld(true); let low = 9, high = -9;
        m.traverseVisible(o => { if (!o.isMesh) return; for (let i = 0; i < o.geometry.attributes.position.count; i++) { o.getVertexPosition(i, v).applyMatrix4(o.matrixWorld); const d = v.y - D.groundAt(v.x, v.z, v.y + 1); low = Math.min(low, d); high = Math.max(high, d); } }); return [m.visible && !__b.alive, low, high, m.userData.gun.visible]; });
      t.need(out, 'no body lying there'); t.check(high < 1, `the body is still ${high.toFixed(2)} high`); t.check(low > -.06, `the body is ${(-low * 100).toFixed(0)} cm into the ground`); t.check(!held, 'it is still holding something');
    },
    'pressed to a wall, a gun is drawn back and tipped up, not through it, and comes down again on stepping away': async t => {
      await field(t);
      await t.eval(() => { clearInterval(__pin); __b.local = false; __b.ai = null; __b.vel.set(0, 0, 0); const D = __dz, p = D.player; p.mats = 999; p.pitch = 0; p.yaw = 0; D.mode = 'build'; D.buildType = 'wall'; D.tryBuild(D.playerBuildSpec('wall'), p); D.mode = 'combat'; });
      // how far the muzzle of the held gun is past the wall's face, for you or another figure standing where you do (negative: short of it)
      const past = (who, w) => t.eval(([who, w]) => { const D = __dz, p = D.player, e = who ? __b : p, f = [-Math.sin(p.yaw), 0, -Math.cos(p.yaw)], hit = D.raycast([p.pos.x, p.pos.y + 1, p.pos.z], f, 9, p, false), tip = D.gunTip(e, w);
        return tip && hit.hit ? (tip.x - e.pos.x) * f[0] + (tip.z - e.pos.z) * f[2] - hit.t : null; }, [who, w]);
      for (const w of ['ar', 'sr', 'sg', 'pi']) {
        await t.eval(w => { const D = __dz, p = D.player; p.inv = [null, null, null, null]; D.give(w, 2); D.selectSlot(p, 0); }, w); await t.run(700);
        await t.eval(() => __dz.keys.add('KeyW')); await t.run(1500); await t.eval(() => __dz.keys.clear()); await t.run(500);
        const at = await past(0, w); t.need(at !== null, w + ': no gun or no wall'); t.check(at < .03, `${w}: the gun is ${(at * 100).toFixed(0)} cm past the wall`);
        await t.eval(() => { const p = __dz.player; __b.st = 'ground'; __b.present = __b.hittable = true; __b.pos.copy(p.pos).x += Math.cos(p.yaw) * 1.1; __b.pos.z -= Math.sin(p.yaw) * 1.1; __b.yaw = p.yaw; __b.aim = 0; __b.inv = [{ ...p.inv[0] }, null, null, null]; __b.sel = 0; __b.local = true; for (let i = 0; i < 40; i++) __dz.animModel(__b, .033); __b.local = false; }); await t.run(50);   // (a figure that isn't local is only posed when asked, offline)
        const other = await past(1, w); t.need(other !== null, w + ': no gun on the other player'); t.check(other < .03, `${w}: another player's gun is ${(other * 100).toFixed(0)} cm past the wall`);
        await t.eval(() => __dz.keys.add('KeyS')); await t.run(900); await t.eval(() => __dz.keys.clear()); await t.run(700);
        const tip = await t.eval(() => __dz.player.model.userData.gun.rotation.x); t.check(Math.abs(tip) < .12, `${w}: stepped back, the gun is still tipped ${tip.toFixed(2)}`);
      }
    },
    'picking something up right beside a wall, the gun goes down across the body, never through the wall, and comes up again': async t => {
      await field(t);
      await t.eval(() => { clearInterval(__pin); __b.local = false; __b.ai = null; __b.vel.set(0, 0, 0); const D = __dz, p = D.player; p.mats = 999; p.pitch = 0; p.yaw = 0; D.mode = 'build'; D.buildType = 'wall'; D.tryBuild(D.playerBuildSpec('wall'), p); D.mode = 'combat'; });
      for (const w of ['ar', 'sr', 'sg', 'pi']) {
        await t.eval(w => { const D = __dz, p = D.player; p.inv = [null, null, null, null]; D.give(w, 2); D.selectSlot(p, 0); }, w); await t.run(700);
        await t.eval(() => __dz.keys.add('KeyW')); await t.run(1500); await t.eval(() => __dz.keys.clear()); await t.run(500);
        await t.eval(w => { const D = __dz, p = D.player, u = p.model.userData, f = [-Math.sin(p.yaw), 0, -Math.cos(p.yaw)], face = D.raycast([p.pos.x, p.pos.y + 1, p.pos.z], f, 9, p, false).t, tip = () => { const q = D.gunTip(p, w); return [q.y - p.pos.y, (q.x - p.pos.x) * f[0] + (q.z - p.pos.z) * f[2] - face]; };
          const R = window.__rs = { was: tip()[0], low: 9, past: -9, end: 0 }; D.addItem({ id: 'by' + w, t: 'mk', r: 0, n: 1, x: p.pos.x - .5, y: p.pos.y, z: p.pos.z }); p.rch = null; D.interact(p);
          window.__rsi = setInterval(() => { const q = tip(); R.past = Math.max(R.past, q[1]); if (u.rq > .9) R.low = Math.min(R.low, q[0]); R.end = q[0]; }, 16); }, w);
        await t.run(1300);
        const r = await t.eval(() => { clearInterval(__rsi); return __rs; });
        t.check(r.low < r.was - .5, `${w}: reaching, the muzzle is ${r.low.toFixed(2)} m up (${r.was.toFixed(2)} before): it stays upright`);
        t.check(r.past < .03, `${w}: the muzzle goes ${(r.past * 100).toFixed(0)} cm past the wall`);
        t.check(Math.abs(r.end - r.was) < .05, `${w}: afterwards the muzzle is ${r.end.toFixed(2)} m up, not back at ${r.was.toFixed(2)}`);
        await t.eval(() => __dz.keys.add('KeyS')); await t.run(900); await t.eval(() => __dz.keys.clear()); await t.run(300);
      }
    },
    'a shot fired with the gun tipped up flashes out of the raised muzzle, with no streak into the wall right there': async t => {
      await field(t);
      await t.eval(() => { clearInterval(__pin); __b.local = false; __b.ai = null; __b.vel.set(0, 0, 0); const D = __dz, p = D.player; p.mats = 999; p.pitch = 0; p.yaw = 0; D.mode = 'build'; D.buildType = 'wall'; D.tryBuild(D.playerBuildSpec('wall'), p); D.mode = 'combat'; });
      for (const w of ['ar', 'pi']) {
        await t.eval(w => { const D = __dz, p = D.player; p.inv = [null, null, null, null]; D.give(w, 2); D.selectSlot(p, 0); }, w); await t.run(700);
        await t.eval(() => __dz.keys.add('KeyW')); await t.run(1500); await t.eval(() => __dz.keys.clear()); await t.run(600);
        await t.eval(() => { const p = __dz.player; __b.st = 'ground'; __b.present = __b.hittable = true; __b.pos.copy(p.pos).x += Math.cos(p.yaw) * 1.1; __b.pos.z -= Math.sin(p.yaw) * 1.1; __b.yaw = p.yaw; __b.aim = 0; __b.inv = [{ ...p.inv[0] }, null, null, null]; __b.sel = 0; __b.local = true; for (let i = 0; i < 40; i++) __dz.animModel(__b, .033); __b.local = false; }); await t.run(50);
        // one shot of yours and one heard from the other player: how far the flash is from the raised muzzle, which way it points, the streaks
        const shots = await t.eval(w => { const D = __dz, p = D.player;
          const look = (e, shoot) => { const tip = D.gunTip(e, w).clone(), n = D.trs.length; D.flashes.length = 0; shoot(); const f = D.flashes.filter(f => f.d).sort((a, b) => a.p.distanceTo(tip) - b.p.distanceTo(tip))[0]; return f && [f.p.distanceTo(tip), f.d.y, D.trs.length - n]; };
          const fx = -Math.sin(__b.yaw), fz = -Math.cos(__b.yaw), o = [__b.pos.x + fx * .5, __b.pos.y + 1.4, __b.pos.z + fz * .5];
          return [look(p, () => D.fire()), look(__b, () => D.handleEvent(__b.id || D.bots.keys().next().value, { k: 's', m: D.curMatch, w, r: 0, o, e: [[o[0] + fx * .5, o[1], o[2] + fz * .5]] }))]; }, w);
        shots.forEach((q, i) => { const who = w + (i ? ', another player' : ''); t.need(q, who + ': no flash');
          t.check(q[0] < .1, `${who}: the flash is ${(q[0] * 100).toFixed(0)} cm from the muzzle`); t.check(q[1] > .5, `${who}: the flash points ${q[1].toFixed(2)} upward`); t.check(q[2] === 0, `${who}: ${q[2]} streak(s) into the wall`); });
        await t.eval(() => __dz.keys.add('KeyS')); await t.run(900); await t.eval(() => __dz.keys.clear()); await t.run(300);
      }
    },
    'a crowbar swung at a wall stops at its face, not inside it, for you and another player': async t => {
      await field(t);
      await t.eval(() => { clearInterval(__pin); __b.local = false; __b.ai = null; __b.vel.set(0, 0, 0); const D = __dz, p = D.player; p.mats = 999; p.pitch = 0; p.yaw = 0; D.mode = 'build'; D.buildType = 'wall'; D.tryBuild(D.playerBuildSpec('wall'), p); D.mode = 'combat'; p.inv = [null, null, null, null]; D.selectSlot(p, -1); });
      await t.run(700); await t.eval(() => __dz.keys.add('KeyW')); await t.run(1500); await t.eval(() => __dz.keys.clear()); await t.run(600);
      await t.eval(() => { const p = __dz.player; __b.st = 'ground'; __b.present = __b.hittable = true; __b.pos.copy(p.pos).x += Math.cos(p.yaw) * 1.1; __b.pos.z -= Math.sin(p.yaw) * 1.1; __b.yaw = p.yaw; __b.aim = 0; __b.inv = [null, null, null, null]; __b.sel = -1; __b.local = true; for (let i = 0; i < 40; i++) __dz.animModel(__b, .033); __b.local = false;
        const f = [-Math.sin(p.yaw), 0, -Math.cos(p.yaw)]; window.__face = __dz.raycast([p.pos.x, p.pos.y + 1, p.pos.z], f, 9, p, false).t; });
      await t.eval(() => { const D = __dz, p = D.player; p.cd = 0; D.playerShoot(); __b.kick = 1; __b.swAt = performance.now(); __b.swHit = true; });
      // the furthest any of the bar (head, middle, grip) gets past the wall's face over the swing, yours then the other's (negative: short of it)
      const far = [-9, -9];
      // and how far out to the side the left hand gets once it has let go of the bar (metres from the middle of the body)
      const wide = [0, 0];
      // and how far to the right the bar's head is held at the moment of the hit, where your own body doesn't hide it
      const out = [-9, -9];
      for (let i = 0; i < 14; i++) { await t.run(33);
        const w = await t.eval(() => [__dz.player, __b].map(e => { const m = e.model, u = m.userData, V = e.pos.constructor; m.updateMatrixWorld(true); return -m.worldToLocal(u.bones[4].localToWorld(new V(.169, -.013, -.325))).x; }));
        w.forEach((d, k) => { wide[k] = Math.max(wide[k], d); });
        if (i >= 3 && i <= 6) (await t.eval(() => [__dz.player, __b].map(e => { const m = e.model, V = e.pos.constructor; m.updateMatrixWorld(true); return m.worldToLocal(new V(0, .1, -.8).applyMatrix4(m.userData.gun.matrixWorld)).x; }))).forEach((d, k) => { out[k] = Math.max(out[k], d); });
        const now = await t.eval(() => { const D = __dz, p = D.player; __b.local = true; D.animModel(__b, .033); __b.local = false;
          return [p, __b].map(e => { const g = e.model.userData.gun, V = p.pos.constructor, f = [-Math.sin(e.yaw), -Math.cos(e.yaw)]; e.model.updateMatrixWorld(true);
            return g.visible ? Math.max(...[[0, .1, -.8], [0, 0, -.5], [0, 0, 0]].map(q => { const v = new V(...q).applyMatrix4(g.matrixWorld); return (v.x - e.pos.x) * f[0] + (v.z - e.pos.z) * f[1] - __face; })) : null; }); });
        now.forEach((d, k) => { t.need(d !== null, 'no crowbar in the hand'); far[k] = Math.max(far[k], d); }); }
      t.check(far[0] < .03, `your crowbar goes ${(far[0] * 100).toFixed(0)} cm past the wall`);
      t.check(far[1] < .03, `another player's crowbar goes ${(far[1] * 100).toFixed(0)} cm past the wall`);
      t.check(far[0] > -.2 && far[1] > -.2, `the swing no longer reaches the wall (${far.map(d => (d * 100).toFixed(0))} cm)`);
      t.check(out[0] > .45 && out[1] > .45, `the crowbar is hidden behind its holder at the hit (its head ${out.map(d => (d * 100).toFixed(0))} cm to the right)`);
      t.check(wide[0] < .7 && wide[1] < .7, `the free arm sticks out ${wide.map(d => (d * 100).toFixed(0))} cm to the side`);
    },
    'placing takes both hands and the chest: a wall heaved up, a floor pressed down, a ramp scooped up': async t => {
      await field(t);
      // both hands' heights, and how far the head is in front of the feet
      const look = () => t.eval(() => { const p = __dz.player, m = p.model, u = m.userData, V = p.pos.constructor; m.updateMatrixWorld(true); const h = u.bones[7].localToWorld(new V(0, 1.87, 0)).sub(p.pos);
        return [...[[0.169, 0], [-0.0325, 1]].map(([x, k]) => u.bones[4 + k].localToWorld(new V(x, -0.013, -0.325)).y - p.pos.y), -h.x * Math.sin(p.yaw) - h.z * Math.cos(p.yaw)]; });
      await t.eval(() => { __dz.mode = 'build'; __dz.player.yaw = Math.PI; });   // (always the same way round: on some sides a roof is in the way of the floor)
      for (const [type, turn, up] of [['wall', 0, 1], ['ramp', Math.PI, 1], ['floor', Math.PI / 2, -1]]) {
        await t.eval(([type, turn]) => { __dz.player.yaw += turn; __dz.buildType = type; if (type !== 'floor') for (const q of [...__dz.pieces.values()]) __dz.removePiece(q, false); }, [type, turn]); await t.run(900); if (type === 'floor') { await t.key(' '); await t.run(200); }   // (a floor goes down in mid-air)
        const ready = await look();
        const put = await t.eval(type => { const D = __dz, p = D.player, s = D.playerBuildSpec(type); return D.tryBuild(s, p) || JSON.stringify([s, p.pos.y, p.onGround, D.mode]); }, type); t.need(put === true, 'no ' + type + ' went up: ' + put); await t.run(100); const mid = await look(); await t.run(150); const end = await look();
        for (const k of [0, 1]) t.check((end[k] - ready[k]) * up > 0.2, `${type}: ${k ? 'right' : 'left'} hand from ${ready[k].toFixed(2)} to ${end[k].toFixed(2)}`);
        t.check(mid[2] > ready[2] + 0.04, `${type}: the head went from ${ready[2].toFixed(2)} to ${mid[2].toFixed(2)} forward`);
      }
    },
    'going into build mode and swapping piece flick the hands out, the right one up': async t => {
      await field(t);
      const right = () => t.eval(() => { const p = __dz.player, m = p.model, V = p.pos.constructor; m.updateMatrixWorld(true); return m.userData.bones[5].localToWorld(new V(-0.0325, -0.013, -0.325)).y - p.pos.y; });
      await t.eval(() => { __dz.mode = 'build'; __dz.buildType = 'wall'; }); await t.run(120); const into = await right(); await t.run(900); const ready = await right();
      t.check(into > ready + 0.2, `going into build mode the right hand was at ${into.toFixed(2)}, ${ready.toFixed(2)} at rest`);
      await t.eval(() => { __dz.buildType = 'floor'; }); await t.run(120); const swap = await right(); await t.run(600); const after = await right();
      t.check(swap > ready + 0.2 && Math.abs(after - ready) < 0.05, `swapping piece the right hand went ${ready.toFixed(2)} to ${swap.toFixed(2)}, then ${after.toFixed(2)}`);
    },
    'landing from a high drop goes down into a squat, deeper than after a jump, and comes back up': async t => {
      await field(t); await t.run(600);
      // the head's height above the feet, and how far off the middle it is
      const head = () => t.eval(() => { const p = __dz.player, m = p.model, V = p.pos.constructor; m.updateMatrixWorld(true); const h = m.userData.bones[7].getWorldPosition(new V()).sub(p.pos); return [h.y, Math.hypot(h.x, h.z), p.onGround]; });
      const stand = (await head())[0];
      // the lowest the head gets once back on the ground, leaving it with `up` metres of fall below
      const land = async up => { await t.eval(up => { const p = __dz.player; p.pos.y += up; p.vel.set(0, 0, 0); p.onGround = false; }, up);
        let low = 9, off = 0; for (let i = 0; i < 40; i++) { await t.run(50); const h = await head(); if (h[2]) { low = Math.min(low, h[0]); off = Math.max(off, h[1]); } } return [stand - low, off]; };
      const small = await land(.8), big = await land(7), back = stand - (await head())[0];
      t.check(big[0] > small[0] + 0.12 && big[0] > 0.25, `after 7 m the head came down ${big[0].toFixed(2)}, after a hop ${small[0].toFixed(2)}`);
      t.check(big[1] < 0.3 && Math.abs(back) < 0.05, `the head got ${big[1].toFixed(2)} off the middle and finished ${back.toFixed(2)} low`);
    },
    'skydiving, the legs kick one after the other and the arms paddle': async t => {
      await field(t);
      await t.eval(() => { const p = __dz.player; p.pos.y += 250; p.st = 'fall'; p.onGround = false; p.pitch = 0; p.vel.set(0, 0, 0); });
      await t.run(1200);
      // for four seconds: how much more one knee is bent than the other, and how much higher one hand is than the other
      const seen = []; for (let i = 0; i < 40; i++) { await t.run(100); seen.push(await t.eval(() => { const p = __dz.player, m = p.model, u = m.userData, V = p.pos.constructor; m.updateMatrixWorld(true);
        const y = (k, x) => u.bones[4 + k].localToWorld(new V(x, -0.013, -0.325)).y; return [u.legs[0].k - u.legs[1].k, y(0, 0.169) - y(1, -0.0325), p.st === 'fall']; })); }
      t.need(seen.every(s => s[2]), 'the fall ended too soon');
      const range = i => Math.max(...seen.map(s => s[i])) - Math.min(...seen.map(s => s[i]));
      t.check(range(0) > 0.8, `the difference between the two knees only changes by ${range(0).toFixed(2)}`);
      t.check(range(1) > 0.42, `the hands only moved ${range(1).toFixed(2)} against each other`);
    },
    'stepping sideways, the two feet keep their own lanes': async t => {
      await field(t); await t.run(600);
      const gap = feetGap(t);
      for (const key of ['KeyA', 'KeyD']) { const d = await gap(key); t.check(d > 0.25, `the feet came within ${d} of each other stepping sideways (${key})`); }
      // and on the map's stairs and a built ramp (up, down and across it), with either foot leading (which is in front and where
      // the stride is are left over from before: set them)
      const slope = async (name, place) => { for (const stag of [-1, 1]) for (const key of ['KeyA', 'KeyD']) { await place(); await t.run(600); await t.eval(s => { __dz.player.walk = 0; Object.assign(__dz.player.model.userData, { stag: s, lr: 0, la: 0 }); }, stag);
        const d = await gap(key, await t.eval(() => __dz.player.pos.toArray())); t.check(d > 0.25, `${name} the feet came within ${d} of each other stepping sideways (${key}, stag ${stag}; 0: not standing on it)`); } };
      await slope("on the map's stairs", () => t.eval(() => { const D = __dz; D.keys.clear(); D.teleport(44.9, 48.9, 15.3); D.player.yaw = -.22; D.player.vel.set(0, 0, 0); }));
      await t.eval(() => { const D = __dz, p = D.player; D.keys.clear(); D.teleport(40, 80); p.yaw = 0; p.mats = 500; }); await t.run(400);
      t.need(await t.eval(() => { const D = __dz; if (!D.tryBuild(D.playerBuildSpec('ramp'), D.player)) return false; window.__build = D.ramps[D.ramps.length - 1]; return true; }), 'the ramp could not be built');
      for (const way of ['up', 'down', 'side']) await slope(`facing ${way} on a built ramp`, async () => { await t.eval(onRamp, ['__build', way]); await t.eval(() => { const D = __dz, r = window.__build; D.teleport(r.ax0 + 2, r.az0 + 2, r.base + 2.2); }); });
    },
    'a broad runner on a built ramp keeps thighs behind the belt, legs closed and shoes on it': { spec: { flags: { 'driftfall:col': '#f2f2f2' } }, test: async t => {
      await field(t); await t.run(600);
      await t.eval(() => { const D = __dz, p = D.player; D.keys.clear(); D.teleport(40, 80); p.yaw = 0; p.mats = 500; });
      await t.run(400);
      t.need(await t.eval(() => { const D = __dz; if (!D.tryBuild(D.playerBuildSpec('ramp'), D.player)) return false; window.__build = D.ramps[D.ramps.length - 1]; return true; }), 'the ramp could not be built');
      // (a wide build, from that colour, on the same ramp every time: what only showed with some random numbers on the hills)
      const most = async (place, key, measure) => { await t.eval(onRamp, ['__build', place]); await t.run(600); await t.eval(key => { __dz.keys.add(key); }, key); let n = 0;
        for (let i = 0; i < 22; i++) { await t.run(34); if (await t.eval(() => { const D = __dz, p = D.player, h = D.rampH(window.__on, p.pos.x, p.pos.z); return p.onGround && h >= 0 && Math.abs(h - p.pos.y) < .06; })) n = Math.max(n, await measure()); } await t.eval(() => { __dz.keys.clear(); }); return n; };
      const hid = await most('up', 'KeyA', () => t.eval(beltHid)), gap = await most('down', 'KeyW', () => t.eval(legGap)), soles = [];
      await most('down', 'KeyW', async () => { const v = await t.eval(shoeLow); if (v !== null && v < 9) soles.push(v); return 0; });
      t.check(hid < 0.23, `stepping sideways up the ramp, a thigh covered ${Math.round(hid * 100)}% of the belt's front`);
      t.check(gap < 0.005, `running down the ramp, the top of a leg came ${(gap * 100).toFixed(1)} cm below the belt, open`);
      const sole = soles.sort((x, y) => x - y)[soles.length >> 1];
      t.check(Math.abs(sole) < 0.06, `running down the ramp, the lower shoe was typically ${(sole * 100).toFixed(0)} cm from its surface`);
    } },
    'running up a ramp, the stride stays a stride: a high front knee, a long back leg': { spec: { flags: { 'driftfall:col': '#f2f2f2' } }, test: async t => {
      await field(t); await t.run(600);
      await t.eval(() => { const D = __dz, p = D.player; D.keys.clear(); D.teleport(40, 80); p.yaw = 0; p.mats = 500; });
      await t.run(400);
      t.need(await t.eval(() => { const D = __dz; if (!D.tryBuild(D.playerBuildSpec('ramp'), D.player)) return false; window.__build = D.ramps[D.ramps.length - 1]; return true; }), 'the ramp could not be built');
      // (how far apart the feet get the way you run, and how far the forward thigh comes up from straight down, at most
      // over some strides: on the flat, then up the built ramp. keep: only while on the ramp itself)
      const stride = async keep => { let apart = 0, knee = 0; for (let i = 0; i < 30; i++) { await t.run(34);
        const v = await t.eval(keep => { const p = __dz.player, m = p.model, V = p.pos.constructor, fx = -Math.sin(p.yaw), fz = -Math.cos(p.yaw);
          if (keep) { const h = __dz.rampH(window.__on, p.pos.x, p.pos.z); if (h < 0 || Math.abs(h - p.pos.y) > .06) return null; }
          m.updateMatrixWorld(true); let knee = 0; const feet = m.userData.legs.map(L => { L.updateMatrix(); const a = .0831 - .1625 - L.k, at = (y, z) => new V(0, y, z).applyMatrix4(L.matrix).applyMatrix4(m.matrixWorld), along = q => q.x * fx + q.z * fz;
            const hip = at(0, 0), k = at(-.4215 * Math.cos(.0831), -.4215 * Math.sin(.0831)), foot = at(-.4215 * Math.cos(.0831) - .4414 * Math.cos(a), -.4215 * Math.sin(.0831) - .4414 * Math.sin(a));
            knee = Math.max(knee, Math.atan2(along(k) - along(hip), hip.y - k.y) * 180 / Math.PI); return along(foot); });
          return { apart: Math.abs(feet[0] - feet[1]), knee }; }, keep);
        if (v) { apart = Math.max(apart, v.apart); knee = Math.max(knee, v.knee); } } return { apart, knee }; };
      await t.eval(() => { const D = __dz, p = D.player; D.teleport(40, 90); p.yaw = 0; });
      await t.run(400); await t.eval(() => { __dz.keys.add('KeyW'); }); await t.run(500);
      const flat = await stride(false); await t.eval(() => { __dz.keys.clear(); });
      await t.eval(onRamp, ['__build', 'up']); await t.run(600); await t.eval(() => { __dz.keys.add('KeyW'); });
      const up = await stride(true); await t.eval(() => { __dz.keys.clear(); });
      t.check(up.apart > flat.apart * 0.75, `up the ramp the feet got ${up.apart.toFixed(2)} apart, ${flat.apart.toFixed(2)} on the flat`);
      t.check(up.knee > 55, `up the ramp the front knee came ${Math.round(up.knee)} degrees up`);
    } },
    'running onto and off a ramp, the shoes stay on top of it and the thighs behind the belt': { spec: { flags: { 'driftfall:col': '#f2f2f2' } }, test: async t => {
      await field(t); await t.run(600);
      await t.eval(() => { const D = __dz, p = D.player; D.keys.clear(); D.teleport(40, 80); p.yaw = 0; p.mats = 500; });
      await t.run(400);
      t.need(await t.eval(() => { const D = __dz; if (!D.tryBuild(D.playerBuildSpec('ramp'), D.player)) return false; window.__build = D.ramps[D.ramps.length - 1];
        window.__stairs = D.ramps.find(r => r.piece == null && r.ax0 === 44 && r.az0 === 48); return !!window.__stairs; }), 'the ramp could not be built, or the map has lost its stairs');
      // (rel: the way you face, from uphill; along: where you start, in metres up from the middle. The deepest a sole corner
      // goes under the stairs or the ground, and the most a thigh covers of the belt's face while the body is on the slope)
      const cases = [['up', 0, 'KeyW', -3.6], ['down', Math.PI, 'KeyW', 1.5], ['backing down', 0, 'KeyS', 1.5], ['stepping up', -Math.PI / 2, 'KeyA', -3.4], ['stepping down', -Math.PI / 2, 'KeyD', 1.3]];
      for (const [which, what] of [['__build', 'a built ramp'], ['__stairs', "the map's stairs"]]) for (const [name, rel, key, along] of cases) {
        await t.eval(([which, rel, along]) => { const D = __dz, p = D.player, r = window[which], cx = r.ax0 + 2, cz = r.az0 + 2;
          const at = [[cx, r.az0 + .3], [r.ax1 - .3, cz], [cx, r.az1 - .3], [r.ax0 + .3, cz]], h = at.map(c => D.rampH(r, c[0], c[1])), i = h.indexOf(Math.max(...h)), [dx, dz] = [[0, -1], [1, 0], [0, 1], [-1, 0]][i];
          const x = cx + dx * along, z = cz + dz * along, g = D.rampH(r, x, z);
          D.keys.clear(); D.teleport(x, z, g >= 0 ? g : D.groundAt(x, z, r.base + 1)); p.yaw = Math.atan2(-dx, -dz) + rel; p.vel.set(0, 0, 0); window.__on = r; window.__up = [dx, dz]; }, [which, rel, along]);
        await t.run(700); await t.eval(k => { __dz.keys.add(k); }, key);
        let deep = 0, hid = 0;
        for (let i = 0; i < 60; i++) { await t.run(16);
          const f = await t.eval(() => { const D = __dz, p = D.player, m = p.model, V = p.pos.constructor, r = window.__on, [dx, dz] = window.__up, s = (p.pos.x - r.ax0 - 2) * dx + (p.pos.z - r.az0 - 2) * dz;
            if (!(p.onGround && s > -2.9 && s < 2.6 && Math.hypot(p.vel.x, p.vel.z) > 4)) return null; m.updateMatrixWorld(true);
            let deep = 0;
            for (const L of m.userData.legs) { L.updateMatrix(); const a = L.ank || 0, k = -L.k;
              for (const x of [-.12, .12]) for (const z0 of [-.27, .16]) { const y1 = -.095, z1 = z0 + .035, ay = Math.cos(a) * y1 - Math.sin(a) * z1 - .775, az = Math.sin(a) * y1 + Math.cos(a) * z1 - .035;
                const v = new V(x, Math.cos(k) * (ay + .42) - Math.sin(k) * (az + .035) - .42, Math.sin(k) * (ay + .42) + Math.cos(k) * (az + .035) - .035).applyMatrix4(L.matrix).applyMatrix4(m.matrixWorld);
                const up = (v.x - r.ax0 - 2) * dx + (v.z - r.az0 - 2) * dz, over = -(v.x - r.ax0 - 2) * dz + (v.z - r.az0 - 2) * dx, top = Math.abs(up) <= 2 && Math.abs(over) <= 2 ? r.base + .15 + up + 2 : -1e9;
                deep = Math.max(deep, Math.max(top, D.walkH(v.x, v.z)) - v.y); } }
            return { deep, on: Math.abs(s) < 1.9 }; });
          if (!f) continue; deep = Math.max(deep, f.deep); if (f.on) hid = Math.max(hid, await t.eval(beltHid)); }
        await t.eval(() => { __dz.keys.clear(); });
        t.check(deep < 0.058, `${name} on ${what}, a shoe went ${(deep * 100).toFixed(1)} cm into it`);
        t.check(hid < 0.23, `${name} on ${what}, a thigh covered ${Math.round(hid * 100)}% of the belt's front`);
      }
    } },
    'Play again asks for the mouse once, and says Click to play when the browser does not give it': async t => {
      await field(t);
      await t.eval(() => { const D = __dz, p = D.player; D.damageEntity(p, 999, false, [...D.bots.keys()][0], p.pos.clone(), 'ar'); });
      await t.needs(() => !document.querySelector('#end').hidden, 20000, 'the match never ended');
      await t.run(800);
      // (a browser that takes the request and never gives the mouse)
      await t.eval(() => { window.__asks = 0; Element.prototype.requestPointerLock = () => { window.__asks++; }; });
      await t.press('#again'); await t.run(1500);
      const r = await t.eval(() => ({ asks: window.__asks, paused: !document.querySelector('#pause').hidden, chip: [...document.querySelectorAll('#hud *')].some(e => !e.children.length && e.textContent === 'Click to play' && e.offsetParent !== null) }));
      t.check(r.asks === 1, `Play again asked for the mouse ${r.asks} times in one go`);
      t.check(!r.paused, 'the new match opened on the pause screen');
      t.check(r.chip, 'with no mouse, nothing said Click to play');
    },
    'a storm chip with wider letters than the map grows leftward and stays on the screen': async t => {
      await field(t);
      for (const [w, h] of [[1366, 768], [1280, 720], [1920, 1080]]) {
        await t.page.setViewportSize({ width: w, height: h });
        const r = await t.eval(() => { const e = document.querySelector('#stormT'), f = e.style.fontFamily; e.style.fontFamily = 'monospace'; e.textContent = 'Storm moves in 0:07';   // (as wide as a fallback font gets)
          const g = document.createRange(); g.selectNodeContents(e); const a = g.getBoundingClientRect(), b = e.getBoundingClientRect(), m = document.querySelector('#mapBox').getBoundingClientRect(); e.style.fontFamily = f;
          return { left: a.left - b.left, right: b.right - a.right, edge: b.right - m.right }; });
        t.check(r.left > -.5 && r.right > -.5 && r.edge < .5, `at ${w}x${h} the storm chip's words stick ${(-r.right).toFixed(0)} px out of it on the right`);
      }
    },
    'going from a sidestep to a slant, the two feet do not go through each other': async t => {
      await field(t); await t.run(600);
      // (the other foot has to lead: strafing, then forward or back pressed too, at six moments of the stride)
      const feet = () => t.eval(() => { const m = __dz.player.model, V = __dz.player.pos.constructor; m.updateMatrixWorld(true);
        const f = m.userData.legs.map(L => { const a = .0831 - .1625 - L.k; L.updateMatrix(); return new V(0, -.4215 * Math.cos(.0831) - .4414 * Math.cos(a), -.4215 * Math.sin(.0831) - .4414 * Math.sin(a)).applyMatrix4(L.matrix).applyMatrix4(m.matrixWorld); }); return f[0].distanceTo(f[1]); });
      for (const [a, b] of [['KeyA', 'KeyW'], ['KeyA', 'KeyS'], ['KeyD', 'KeyW'], ['KeyD', 'KeyS']]) {
        let least = 9;
        for (let hold = 500; hold < 900; hold += 68) {
          await t.eval(() => { const D = __dz; D.keys.clear(); D.teleport(40, 80); D.player.yaw = 0; }); await t.run(400);
          await t.eval(a => { __dz.keys.add(a); }, a); await t.run(hold);
          await t.eval(b => { __dz.keys.add(b); }, b);
          for (let i = 0; i < 10; i++) { await t.run(34); least = Math.min(least, await feet()); }
        }
        t.check(least > 0.3, `the feet came within ${least.toFixed(2)} of each other, ${a} then ${b} too`);
      }
      await t.eval(() => { __dz.keys.clear(); });
    },
    'stepping sideways, no thigh comes up in front of the belt': async t => {
      await field(t); await t.run(600);
      // looked at straight from the hips' front: the part of the belt's face that a thigh is in front of, over a second of stepping each way
      for (const key of ['KeyA', 'KeyD']) { await t.eval(key => { __dz.keys.clear(); __dz.keys.add(key); }, key); let most = 0;
        for (let i = 0; i < 24; i++) { await t.run(34); most = Math.max(most, await t.eval(beltHid)); }
        await t.eval(() => { __dz.keys.clear(); }); await t.run(600); t.check(most < 0.23, `a thigh covered ${Math.round(most * 100)}% of the belt's front (${key})`); }
    },
    'whoever fired sees the hit, and the head stays where a shot at it counts': async t => {
      await field(t); await t.run(600);
      // the middle of the drawn head on every frame of a hit: how far off your spot, how high, whether a shot there counts as a head shot, and what else shows
      const look = who => t.eval(who => { const D = __dz, e = who === 'me' ? D.player : __b, u = e.model.userData; if (!u.fp) return null; e.model.updateMatrixWorld(true);
        const h = u.bones[7].getWorldPosition(new e.pos.constructor()), x = -Math.sin(e.yaw), z = -Math.cos(e.yaw), r = D.raycast([h.x + x * 6, h.y, h.z + z * 6], [-x, 0, -z], 12, who === 'me' ? __b : D.player, true);
        return [Math.hypot(h.x - e.pos.x, h.z - e.pos.z), h.y - e.pos.y, r && r.hit.ent === e && r.hit.head ? 1 : 0, Math.abs(u.fv[2]), Math.abs(u.bones[7].rotation.z), u.fv[3]]; }, who);
      for (const [who, most] of [['bot', 0.12], ['me', 0.12]]) for (const [name, amt, head, n] of [['a burst', 20, false, 5], ['a sniper headshot', 100, true, 1], ['a shotgun hit', 90, false, 1]]) {
        if (who === 'me') { await t.eval(() => { __dz.player.hp = 100; __dz.aimAt(__b); __dz.keys.add('KeyW'); }); await t.run(400); }
        let side = 0, low = 9, miss = 0, frames = 0, twist = 0, tilt = 0, knees = 0;
        for (let i = 0; i < 14; i++) {
          if (i < n) await t.eval(([who, amt, head]) => { const D = __dz, e = who === 'me' ? D.player : __b, from = e.pos.clone(); from.x -= Math.sin(e.yaw) * 6; from.z -= Math.cos(e.yaw) * 6;
            D.hurtFx(e, from, amt, head, e.pos.clone().setY(e.pos.y + (head ? 1.5 : 1.1)), 'ar'); }, [who, amt, head]);
          await t.run(34); const r = await look(who); if (!r) continue;
          side = Math.max(side, r[0]); low = Math.min(low, r[1]); miss += 1 - r[2]; frames++; twist = Math.max(twist, r[3]); tilt = Math.max(tilt, r[4]); knees = Math.max(knees, r[5]);
        }
        await t.eval(() => { __dz.keys.clear(); }); const who2 = who === 'me' ? 'somebody running' : 'somebody standing';
        t.check(frames > 5 && side <= most && low >= 1.3 && !miss, `${name} on ${who2}: the head's middle went ${(side * 100).toFixed(1)} cm off and down to ${low.toFixed(2)} m, and ${miss} of ${frames} shots at it were no head shot`);
        t.check(twist > 0.2 && tilt > 0.1 && knees > 0.5, `${name} on ${who2} hardly shows: twist ${twist.toFixed(2)}, head tilt ${tilt.toFixed(2)}, knees ${knees.toFixed(2)}`); await t.run(600);
      }
    },
    'running, a shot anywhere on the drawn head from the side counts': async t => {
      await field(t); await t.run(600);
      const home = await t.eval(() => { const p = __dz.player; return [p.pos.x, p.pos.z, p.pos.y]; });
      for (const item of ['the crowbar', 'a pistol']) for (const [way, key] of [['forward', 'KeyW'], ['backward', 'KeyS']]) {
        await t.eval(([item, home]) => { const D = __dz; D.keys.clear(); D.teleport(home[0], home[1], home[2]); D.player.yaw = 0; if (item === 'a pistol' && !D.player.inv[0]) D.give('pi'); }, [item, home]); await t.run(500);
        await t.eval(key => { __dz.keys.add(key); }, key);
        let all = 0, head = 0, lean = 0;
        for (let i = 0; i < 24; i++) {
          if (i === 16) await t.eval(() => { __dz.keys.add('Space'); }); if (i === 18) await t.eval(() => { __dz.keys.delete('Space'); });
          await t.run(34); const r = await t.eval(() => { const D = __dz, e = D.player, m = e.model, V = e.pos.constructor; m.updateMatrixWorld(true);
            // the drawn head (and hat) seen from either side: every point of a 3 cm grid that it covers gets a shot
            const fx = -Math.sin(e.yaw), fz = -Math.cos(e.yaw), tris = [], S = .03;
            m.traverse(o => { if (!o.isSkinnedMesh || !o.visible) return; const G = o.geometry, si = G.attributes.skinIndex, I = G.index, v = new V(), at = k => I ? I.getX(k) : k;
              for (let i = 0; i < (I ? I.count : G.attributes.position.count); i += 3) { const k = [at(i), at(i + 1), at(i + 2)]; if (!k.every(q => si.getX(q) === 7)) continue;
                tris.push(k.map(q => { o.getVertexPosition(q, v).applyMatrix4(o.matrixWorld); return [(v.x - e.pos.x) * fx + (v.z - e.pos.z) * fz, v.y - e.pos.y]; })); } });
            const cells = new Set();
            for (const [a, b, c] of tris) { const den = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]); if (Math.abs(den) < 1e-10) continue;
              for (let i = Math.ceil(Math.min(a[0], b[0], c[0]) / S); i <= Math.max(a[0], b[0], c[0]) / S; i++) for (let j = Math.ceil(Math.min(a[1], b[1], c[1]) / S); j <= Math.max(a[1], b[1], c[1]) / S; j++) {
                const l1 = ((b[1] - c[1]) * (i * S - c[0]) + (c[0] - b[0]) * (j * S - c[1])) / den, l2 = ((c[1] - a[1]) * (i * S - c[0]) + (a[0] - c[0]) * (j * S - c[1])) / den;
                if (l1 >= 0 && l2 >= 0 && l1 + l2 <= 1) cells.add(i + ' ' + j); } }
            let all = 0, head = 0;
            for (const s of [-1, 1]) for (const c of cells) { const [i, j] = c.split(' ').map(Number), q = D.raycast([e.pos.x + fx * i * S - fz * s * 2.5, e.pos.y + j * S, e.pos.z + fz * i * S + fx * s * 2.5], [fz * s, 0, -fx * s], 4, null, true).hit;
              if (q && q.kind === 'map') continue; all++; if (q && q.ent === e && q.head) head++; }
            const h = m.userData.bones[7].getWorldPosition(new V());
            return [all, head, Math.abs((h.x - m.position.x) * fx + (h.z - m.position.z) * fz)]; });
          all += r[0]; head += r[1]; lean = Math.max(lean, r[2]);
        }
        await t.eval(() => { __dz.keys.clear(); });
        t.check(all > 2000 && head / all >= 0.95 && lean > 0.15, `running ${way} with ${item} out, ${(head / all * 100).toFixed(0)}% of the drawn head counted from the side (${all} shots; head ${(lean * 100).toFixed(1)} cm ahead of the drawn feet)`);
      }
    },
    'running up, down and across a slope, the feet are planted on it': async t => {
      await field(t); await t.run(600);
      // a build ramp in the open, and the first of the map's stairs (a smooth ramp under the steps)
      await t.eval(() => { const D = __dz, p = D.player; D.keys.clear(); D.teleport(40, 80); p.yaw = 0; p.mats = 500; });
      await t.run(400);
      const made = await t.eval(() => { const D = __dz, p = D.player; if (!D.tryBuild(D.playerBuildSpec('ramp'), p)) return false; window.__build = D.ramps[D.ramps.length - 1]; window.__stair = D.ramps.find(r => r.piece == null); return true; });
      t.need(made, 'the ramp could not be built');
      // how high the lowest corner of either drawn shoe is over the ramp under it, frame after frame while running on it
      const along = async (name, which, place) => {
        await t.eval(onRamp, [which, place]);
        await t.run(600); await t.eval(() => { __dz.keys.add('KeyW'); });
        const low = [];
        for (let i = 0; i < 24; i++) { await t.run(34); const f = await t.eval(shoeLow);
          if (f != null && f < 9) low.push(f); }
        await t.eval(() => { __dz.keys.clear(); });
        low.sort((a, b) => a - b); const mid = low[low.length >> 1];
        t.check(low.length > 6 && Math.abs(mid) < 0.06, `${name}, the lower shoe was typically ${(mid * 100).toFixed(0)} cm from the surface (${low.length} frames)`);
      };
      await along('running up a built ramp', '__build', 'up');
      await along('running down it', '__build', 'down');
      await along('running across it', '__build', 'across');
      await along('running up the stairs', '__stair', 'up');
      await along('running down the stairs', '__stair', 'down');
    },
    'turning on the spot, the feet stay where they are and step round, and the view is not held back': async t => {
      await field(t); await t.eval(() => { __dz.keys.clear(); __dz.player.yaw = 0; __dz.player.vel.set(0, 0, 0); }); await t.run(800);
      // a quarter turn to each side at 90 degrees a second: the middle of each drawn sole, frame after frame
      for (const way of [1, -1]) {
        const rows = [];
        for (let i = 0; i < 84; i++) { await t.eval(([way, i]) => { if (i < 60) __dz.player.yaw += way * Math.PI / 120; }, [way, i]); await t.run(17);
          rows.push(await t.eval(() => { const p = __dz.player, m = p.model, V = p.pos.constructor; m.updateMatrixWorld(true);
            return { off: Math.abs(Math.atan2(Math.sin(m.rotation.y - p.yaw), Math.cos(m.rotation.y - p.yaw))), feet: m.userData.legs.map(L => { L.updateMatrix(); const a = L.ank || 0, k = -L.k, y1 = -.095, z1 = -.02,
              ay = Math.cos(a) * y1 - Math.sin(a) * z1 - .775, az = Math.sin(a) * y1 + Math.cos(a) * z1 - .035;
              const v = new V(0, Math.cos(k) * (ay + .42) - Math.sin(k) * (az + .035) - .42, Math.sin(k) * (ay + .42) + Math.cos(k) * (az + .035) - .035).applyMatrix4(L.matrix).applyMatrix4(m.matrixWorld);
              return [v.x, v.z, v.y - p.pos.y]; }) }; })); }
        let slid = 0, up = 0;
        for (let i = 1; i < rows.length; i++) { const q = rows[i].feet, r = rows[i - 1].feet, j = q[0][2] <= q[1][2] ? 0 : 1; slid += Math.hypot(q[j][0] - r[j][0], q[j][1] - r[j][1]); up = Math.max(up, Math.abs(q[0][2] - q[1][2])); }
        const off = Math.max(...rows.map(r => r.off)), side = way > 0 ? 'left' : 'right';
        t.check(slid < .19 && up > .03 && off < .001, `turning ${side} on the spot, the planted shoe slid ${(slid * 100).toFixed(0)} cm in a quarter turn, a foot came up ${(up * 100).toFixed(0)} cm, and the figure was ${off.toFixed(3)} rad behind the view`);
      }
    },
    'a fighter picked up is on their feet on screen within two thirds of a second': { spec: mode('du'), test: async t => {
      await field(t);
      const id = await t.eval(() => { const D = __dz, tm = D.teamOf(D.roster[0]), id = [...D.bots.keys()].find(id => D.teamOf(id) !== tm), m = D.bots.get(id), P = __b.pos.clone(); P.x += 2; m.ai = null;
        window.__pin2 = setInterval(() => { m.present = true; m.st = 'ground'; m.local = false; m.vel.set(0, 0, 0); m.pos.copy(P); }, 16);
        window.__up = () => { m.model.updateMatrixWorld(true); return m.model.userData.bones[7].getWorldPosition(new m.pos.constructor()).y - m.pos.y; }; return id; });
      const up = () => t.eval(() => __up()), set = (down) => t.eval(([id, down]) => { const m = __dz.bots.get(id); m.dn = down; m.hp = down ? 90 : 30; }, [id, down]);
      await t.run(400); const stood = await up(); await set(true); await t.run(1200); const lay = await up(); await set(false); await t.run(660); const now = await up();
      t.check(lay < stood - 0.5 && now > stood - 0.12, `their head stood at ${stood.toFixed(2)} m, lay at ${lay.toFixed(2)} m, and 0.66 s after they were picked up was at ${now.toFixed(2)} m`);
      await t.eval(() => clearInterval(__pin2));
    } },
    'a jump gathers the knees over the top and reaches down to land': async t => {
      await field(t); await t.run(600);
      // every other frame of a jump on the spot: how fast it is rising, and how far the lower foot is off the spot you are on
      await t.eval(() => { __dz.keys.clear(); __dz.keys.add('Space'); }); await t.run(34); await t.eval(() => { __dz.keys.clear(); });
      const rows = [];
      for (let i = 0; i < 24; i++) { rows.push(await t.eval(() => { const p = __dz.player, m = p.model, V = p.pos.constructor; m.updateMatrixWorld(true);
        const foot = m.userData.legs.map(L => { const a = .0831 - .1625 - L.k; L.updateMatrix(); return new V(0, -.4215 * Math.cos(.0831) - .4414 * Math.cos(a), -.4215 * Math.sin(.0831) - .4414 * Math.sin(a)).applyMatrix4(L.matrix).applyMatrix4(m.matrixWorld).y - p.pos.y; });
        return [p.onGround ? 1 : 0, p.vel.y, Math.min(...foot)]; })); await t.run(34); }
      const air = rows.filter(r => !r[0]), top = Math.max(0, ...air.filter(r => Math.abs(r[1]) < 2).map(r => r[2])), low = Math.min(9, ...air.filter(r => r[1] < -6).map(r => r[2]));
      t.check(top > 0.15 && low < 0.1, `over the top of a jump the lower foot was drawn up ${(top * 100).toFixed(0)} cm, and coming down it reached to ${(low * 100).toFixed(0)} cm`);
    },
    'a jump throws the free arm out, and it comes back after landing': async t => {
      await field(t); await t.run(600);
      // how far out to the left of your spot the left elbow is, and how high the hips have you
      const out = () => t.eval(() => { const p = __dz.player, m = p.model; m.updateMatrixWorld(true); const q = m.userData.bones[4].getWorldPosition(new p.pos.constructor()); return -((q.x - p.pos.x) * Math.cos(p.yaw) - (q.z - p.pos.z) * Math.sin(p.yaw)); });
      const stood = await out(); await t.eval(() => { __dz.keys.clear(); __dz.keys.add('Space'); }); await t.run(34); await t.eval(() => { __dz.keys.clear(); });
      let wide = 0; for (let i = 0; i < 16; i++) { await t.run(34); wide = Math.max(wide, await out()); }
      await t.run(900); const after = await out();
      t.check(wide > stood + 0.14 && Math.abs(after - stood) < 0.04, `the left elbow is ${(stood * 100).toFixed(0)} cm out standing, ${(wide * 100).toFixed(0)} cm in a jump and ${(after * 100).toFixed(0)} cm after it`);
    },
    'a hit throws the free arm out, whichever side it lands on': async t => {
      await field(t);
      const move = [];
      for (let n = 0; n < 2; n++) {   // hit twice: a hit dead on knocks each shoulder back in turn
        await t.eval(() => { const d = __dz, p = d.player, b = __b; Object.assign(b, { ai: null, local: false, st: 'ground', onGround: true, hp: 100, sh: 0, walk: 0, yaw: Math.PI }); b.pos.set(p.pos.x, p.pos.y, p.pos.z - 6); b.vel.set(0, 0, 0); b.inv = [null, null, null, null]; });
        await t.run(800);
        const at = () => t.eval(() => { const b = __b, m = b.model, V = b.pos.constructor; m.updateMatrixWorld(true); return [4].map(i => m.userData.bones[i].getWorldPosition(new V()).toArray()); });
        const was = await at(); let worst = 0;
        await t.eval(() => { const d = __dz, b = __b; d.damageEntity(b, 20, false, d.player.id, b.pos.clone().setY(b.pos.y + 1.1), 'ar'); });
        for (let i = 0; i < 10; i++) { await t.run(34); const now = await at(); worst = Math.max(worst, ...now.map((q, j) => Math.hypot(q[0] - was[j][0], q[1] - was[j][1], q[2] - was[j][2]))); }
        move.push(worst);
      }
      t.check(Math.min(...move) > 0.25, `the free arm moved ${move.map(v => (v * 100).toFixed(0)).join(' and ')} cm when they were hit`);
    },
    'standing about, a fighter looks round and shifts their weight, and stops when they move off': async t => {
      await field(t); await t.run(1500);
      const at = () => t.eval(() => { const p = __dz.player, m = p.model, b = m.userData.bones, V = p.pos.constructor; m.updateMatrixWorld(true);
        const h = b[7].getWorldPosition(new V()), a = b[4].getWorldPosition(new V()); return [b[7].rotation.y, a.x, a.y, a.z, Math.hypot(h.x - p.pos.x, h.z - p.pos.z)]; });
      const seen = []; for (let i = 0; i < 40; i++) { await t.run(300); seen.push(await at()); }
      const span = j => Math.max(...seen.map(q => q[j])) - Math.min(...seen.map(q => q[j])), look = span(0), sway = Math.hypot(span(1), span(2), span(3)), off = Math.max(...seen.map(q => q[4]));
      await t.eval(() => { __dz.keys.add('KeyW'); }); await t.run(500); const moving = Math.abs((await at())[0]); await t.eval(() => { __dz.keys.clear(); });
      t.check(look > 0.4 && sway > 0.04 && off < 0.1 && moving < 0.02, `the head turned through ${look.toFixed(2)}, an elbow moved ${(sway * 100).toFixed(0)} cm, the head was up to ${(off * 100).toFixed(0)} cm off your spot, and walking it was still turned ${moving.toFixed(2)}`);
    },
    'jumping while sidestepping, the feet stay apart off the ground and back onto it': async t => {
      await field(t); await t.run(600);
      const set = keys => t.eval(keys => { __dz.keys.clear(); keys.forEach(k => __dz.keys.add(k)); }, keys);
      const gap = () => t.eval(() => { const p = __dz.player, m = p.model, V = p.pos.constructor; m.updateMatrixWorld(true);
        const f = m.userData.legs.map(L => { const a = .0831 - .1625 - L.k; L.updateMatrix(); return new V(0, -.4215 * Math.cos(.0831) - .4414 * Math.cos(a), -.4215 * Math.sin(.0831) - .4414 * Math.sin(a)).applyMatrix4(L.matrix).applyMatrix4(m.matrixWorld); }); return f[0].distanceTo(f[1]); });
      // the keys held at take-off and the ones held from a few frames into the air, with either foot leading and five
      // different moments of the stride to leave the ground on; measured every frame from take-off until the landing
      // has been eased in (10 frames after touchdown)
      for (const [from, to] of [[['KeyA'], ['KeyA']], [['KeyD'], ['KeyD']], [['KeyA'], ['KeyD']], [['KeyD'], ['KeyA']], [[], ['KeyA']], [['KeyS', 'KeyD'], ['KeyS', 'KeyD']], [['KeyW'], ['KeyD']]]) for (const stag of [-1, 1]) {
        let least = 9, air = 0;
        for (let n = 0; n < 5; n++) {
          await t.eval(() => { const D = __dz; D.keys.clear(); D.teleport(40, 80); D.player.yaw = 0; D.player.vel.set(0, 0, 0); }); await t.run(600);
          await t.eval(s => { __dz.player.walk = 0; Object.assign(__dz.player.model.userData, { stag: s, lr: 0, la: 0 }); }, stag);
          await set(from); await t.run(400 + 68 * n); await set([...from, 'Space']); await t.run(34); await set(from);
          let down = 0;
          for (let i = 0; i < 36 && down < 10; i++) { if (i === 4 + n) await set(to); await t.run(34); least = Math.min(least, await gap()); if (await t.eval(() => __dz.player.onGround)) down++; else air++; }
        }
        await set([]);
        t.check(air > 60 && least > 0.245, `jumping with ${from.join(' ')} then ${to.join(' ') || 'nothing'} (stag ${stag}), the feet came within ${least.toFixed(2)} of each other (${air} frames off the ground)`);
      }
    },
    'opening a chest and picking a gun up with G are seen: the free hand goes to it, and the head still counts': async t => {
      await field(t); await t.run(600);
      for (const what of ['a chest', 'a gun on the floor']) {
        await t.eval(what => {
          const D = __dz, p = D.player, c = window.__c;
          D.keys.clear(); p.yaw = c.yaw + Math.PI; D.teleport(c.x - Math.sin(c.yaw) * 1.6, c.z - Math.cos(c.yaw) * 1.6, c.y);
          D.items.clear(); D.itemList.length = 0; D.chests.forEach(o => { o.present = false; });
          if (what === 'a chest') { c.present = true; c.open = false; } else { p.inv.fill(null); p.sel = -1; D.give('pi'); }   // (empty handed but for a pistol, whatever the chest threw out: the free hand starts nearest the floor, the hardest case)
        }, what); await t.run(900);
        if (what !== 'a chest') await t.eval(() => { const D = __dz, p = D.player; D.addItem({ id: 'zzar', t: 'ar', r: 0, n: 30, x: p.pos.x - Math.sin(p.yaw) * 1.3, y: p.pos.y, z: p.pos.z - Math.cos(p.yaw) * 1.3 }); });
        const hand = () => t.eval(() => { const p = __dz.player, m = p.model, u = m.userData, V = p.pos.constructor; m.updateMatrixWorld(true);
          const h = new V(0.169, -0.013, -0.325).applyMatrix4(u.bones[4].matrixWorld), a = window.__aim; // how far it is from what was taken, and how far out in front of you it is
          return [h.distanceTo(new V(a[0], a[1], a[2])), -(h.x - p.pos.x) * Math.sin(p.yaw) - (h.z - p.pos.z) * Math.cos(p.yaw), h.y - p.pos.y]; });
        await t.eval(what => { const p = __dz.player, c = window.__c; window.__aim = what === 'a chest' ? [c.x, c.y + .55, c.z] : [p.pos.x - Math.sin(p.yaw) * 1.3, p.pos.y + .2, p.pos.z - Math.cos(p.yaw) * 1.3]; }, what);
        const rest = await hand(); await t.page.keyboard.down('g'); await t.run(34); await t.page.keyboard.up('g');
        let near = rest[0], out = rest[1], low = rest[2], all = 0, head = 0;
        for (let i = 0; i < 24; i++) {
          await t.run(34); const at = await hand(); near = Math.min(near, at[0]); out = Math.max(out, at[1]); low = Math.min(low, at[2]);
          const r = await t.eval(() => { const D = __dz, e = D.player, m = e.model, V = e.pos.constructor; m.updateMatrixWorld(true);
            // the drawn head (and hat) seen from either side: every point of a 3 cm grid that it covers gets a shot
            const fx = -Math.sin(e.yaw), fz = -Math.cos(e.yaw), tris = [], S = .03;
            m.traverse(o => { if (!o.isSkinnedMesh || !o.visible) return; const G = o.geometry, si = G.attributes.skinIndex, I = G.index, v = new V(), at = k => I ? I.getX(k) : k;
              for (let i = 0; i < (I ? I.count : G.attributes.position.count); i += 3) { const k = [at(i), at(i + 1), at(i + 2)]; if (!k.every(q => si.getX(q) === 7)) continue;
                tris.push(k.map(q => { o.getVertexPosition(q, v).applyMatrix4(o.matrixWorld); return [(v.x - e.pos.x) * fx + (v.z - e.pos.z) * fz, v.y - e.pos.y]; })); } });
            const cells = new Set();
            for (const [a, b, c] of tris) { const den = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]); if (Math.abs(den) < 1e-10) continue;
              for (let i = Math.ceil(Math.min(a[0], b[0], c[0]) / S); i <= Math.max(a[0], b[0], c[0]) / S; i++) for (let j = Math.ceil(Math.min(a[1], b[1], c[1]) / S); j <= Math.max(a[1], b[1], c[1]) / S; j++) {
                const l1 = ((b[1] - c[1]) * (i * S - c[0]) + (c[0] - b[0]) * (j * S - c[1])) / den, l2 = ((c[1] - a[1]) * (i * S - c[0]) + (a[0] - c[0]) * (j * S - c[1])) / den;
                if (l1 >= 0 && l2 >= 0 && l1 + l2 <= 1) cells.add(i + ' ' + j); } }
            let all = 0, head = 0;
            for (const s of [-1, 1]) for (const c of cells) { const [i, j] = c.split(' ').map(Number), q = D.raycast([e.pos.x + fx * i * S - fz * s * 2.5, e.pos.y + j * S, e.pos.z + fz * i * S + fx * s * 2.5], [fz * s, 0, -fx * s], 4, null, true).hit;
              if (q && q.kind === 'map') continue; all++; if (q && q.ent === e && q.head) head++; }
            return [all, head]; });
          all += r[0]; head += r[1];
        }
        const got = await t.eval(what => what === 'a chest' ? window.__c.open : __dz.player.inv.some(i => i && i.t === 'ar'), what);
        // (a gun on the floor is further off than an arm can close on by much from a hanging hand: there it has to swing well out toward it, and get nearer)
        const closer = rest[0] - near, swung = out - rest[1];
        if (what !== 'a chest') t.check(low < 0.42, `picking a gun up off the floor, the hand only got down to ${(low * 100).toFixed(0)} cm above it`);
        t.check(got && (what === 'a chest' ? closer > 0.2 : closer > 0.05 && swung > 0.12), `G at ${what}: ${got ? '' : 'nothing was taken; '}the free hand got ${(closer * 100).toFixed(0)} cm nearer to it and went ${(swung * 100).toFixed(0)} cm out`);
        t.check(all > 1000 && head / all >= 0.95, `G at ${what}: ${(head / all * 100).toFixed(0)}% of the drawn head counted from the side while reaching (${all} shots)`);
        t.check(await t.eval(() => !__dz.player.rch && !__dz.player.model.userData.rq), `the reach at ${what} never ended`);
      }
    },
    'running any way, no open trouser leg shows under the belt': async t => {
      await field(t); await t.run(600);
      // the belt's lower edge is .826 up the hips. In eight directions round each leg, its highest point must still be above that however the leg tilts, or you look into an open end
      for (const keys of [['KeyA'], ['KeyD'], ['KeyW'], ['KeyW', 'KeyD'], ['KeyS', 'KeyA']]) { await t.eval(keys => { __dz.keys.clear(); keys.forEach(k => __dz.keys.add(k)); }, keys); await t.run(500); let gap = 0;
        for (let i = 0; i < 24; i++) { await t.run(34); gap = Math.max(gap, await t.eval(legGap)); }
        t.check(gap < 0.005, `the top of a leg came ${(gap * 100).toFixed(1)} cm below the belt, open, running with ${keys.join(' ')}`); }
      await t.eval(() => { __dz.keys.clear(); });
    },
    'healing is seen from behind: the kit up at the chest and out past the body, the eyes on it, and putting it away part-way does not snap': async t => {
      await field(t);
      await t.eval(() => { const D = __dz; D.keys.clear(); D.teleport(40, 80); D.player.yaw = 0; D.player.pitch = -.15; D.player.vel.set(0, 0, 0); });
      await t.eval(() => { const D = __dz, p = D.player; p.inv.fill(null); p.sel = -1; D.give('ar'); D.give('bd'); p.inv[1].n = 3; p.hp = 30; });
      await t.key('2'); await t.run(600);
      await t.eval(() => { const p = __dz.player; p.useT = 3; p.useSlot = p.sel; }); await t.run(900);
      const at = () => t.eval(() => { const p = __dz.player, m = p.model, u = m.userData, V = p.pos.constructor; m.updateMatrixWorld(true);
        const d = new V(0, 0, -1).transformDirection(u.bones[7].matrixWorld), h = new V().setFromMatrixPosition(u.bones[7].matrixWorld);
        return { down: -Math.asin(d.y) * 57.3, x: u.gun.position.x, y: u.gun.position.y, chest: u.bones[1].rotation.y, head: Math.hypot(h.x - p.pos.x, h.z - p.pos.z), heal: p.useT > 0 }; });
      const a = await at();
      t.check(a.heal && a.down > 30, `bandaging, the eyes are ${a.down.toFixed(0)} degrees down, not on the kit`);
      t.check(a.y > 1.2 && a.x > .18, `the kit is at ${a.y.toFixed(2)} up and ${a.x.toFixed(2)} to the right: hidden behind the body`);
      t.check(a.head < .2, `the head is ${a.head.toFixed(2)} off the spot a shot counts it`);
      // put away part-way: the chest comes back round over several pictures
      await t.page.keyboard.down('1'); let was = a.chest, most = 0, eyes = a.down, nod = 0;
      for (let i = 0; i < 20; i++) { await t.run(1000 / 60); const b = await at(); most = Math.max(most, Math.abs(b.chest - was)); was = b.chest; nod = Math.max(nod, Math.abs(b.down - eyes)); eyes = b.down; }
      await t.page.keyboard.up('1');
      t.check(nod < 14, `putting the bandage away, the eyes jumped ${nod.toFixed(1)} degrees in one picture`);
      t.check(most < .21, `putting the bandage away, the chest jumped ${most.toFixed(2)} rad in one picture`);
    },
    'a Medkit is worked with: the lid drawn open, the hand going round the arm and to the side, the chest and hips following, and the head still counts': async t => {
      await field(t);
      await t.eval(() => { const D = __dz, p = D.player; D.keys.clear(); D.teleport(40, 80); p.yaw = 0; p.pitch = -.15; p.vel.set(0, 0, 0); p.inv.fill(null); p.sel = -1; D.give('ar'); D.give('mk'); p.inv[1].n = 3; p.hp = 30; });
      await t.key('2'); await t.run(600);
      const at = () => t.eval(() => { const p = __dz.player, m = p.model, u = m.userData, V = p.pos.constructor; m.updateMatrixWorld(true);
        const h = new V(-.03, -.01, -.33).applyMatrix4(u.bones[5].matrixWorld).sub(p.pos);
        return { x: h.x, y: h.y, z: h.z, turn: u.bones[1].rotation.y, roll: u.bones[1].rotation.z, hy: new V(0, .1, 0).applyMatrix4(u.bones[7].matrixWorld).y - p.pos.y, hips: m.position.y - p.pos.y, head: u.bones[7].getWorldPosition(new V()).sub(p.pos).setY(0).length() }; });
      await t.eval(() => { const p = __dz.player; p.useT = 6; p.useSlot = p.sel; });
      const seen = []; for (let i = 0; i < 28; i++) { await t.run(200); seen.push(await at()); }
      const span = f => Math.max(...seen.map(f)) - Math.min(...seen.map(f));
      t.check(Math.max(...seen.slice(0, 6).map(a => a.x)) > .28 && span(a => a.x) > .55 && span(a => a.y) > .35, `the right hand only moves ${span(a => a.x).toFixed(2)} across and ${span(a => a.y).toFixed(2)} up: the Medkit looks still`);
      t.check(span(a => a.turn) > .35 && span(a => a.roll) > .12 && span(a => a.hips) > .03, `the chest turns ${span(a => a.turn).toFixed(2)}, leans ${span(a => a.roll).toFixed(2)} and the hips give by ${span(a => a.hips).toFixed(2)}: the body stands like a post`);
      const lid = seen.filter(a => a.x > .28 && a.z < -.2), gap = Math.min(...lid.map(a => a.hy - a.y)); t.check(gap > .28, `the fist on the lid is only ${gap.toFixed(2)} m below the middle of the head: in front of the face`);
      t.check(seen.every(a => a.head < .2), `the head got ${Math.max(...seen.map(a => a.head)).toFixed(2)} off the spot a shot counts it`);
      // put away half way round the arm: the lean, the twist and the hips come back over several pictures
      await t.eval(() => { const p = __dz.player; p.useT = 6; p.useSlot = p.sel; }); await t.run(2200);
      await t.page.keyboard.down('1'); let was = await at(), most = 0;
      for (let i = 0; i < 20; i++) { await t.run(1000 / 60); const b = await at(); most = Math.max(most, Math.abs(b.turn - was.turn), Math.abs(b.roll - was.roll), Math.abs(b.hips - was.hips) * 5); was = b; }
      await t.page.keyboard.up('1');
      t.check(most < .21, `putting the Medkit away, the body jumped ${most.toFixed(2)} in one picture`);
    },
    'the Medkit’s lid swings open on its hinge and shuts again, and neither arm goes into the case': async t => {
      await field(t);
      await t.eval(() => { const D = __dz, p = D.player; D.keys.clear(); D.teleport(40, 80); p.yaw = 0; p.pitch = -.15; p.vel.set(0, 0, 0); p.inv.fill(null); p.sel = -1; D.give('mk'); p.inv[0].n = 3; p.hp = 30; });
      await t.key('1'); await t.run(700);
      // the lid as it is drawn (how far it is turned from the case), and how far into the case each arm's middle line gets
      const at = () => t.eval(() => { const p = __dz.player, m = p.model, u = m.userData, V = p.pos.constructor, I = m.matrix.clone(); m.updateMatrixWorld(true); u.gun.updateMatrix();
        const inv = m.matrix.clone().multiply(u.gun.matrix).invert(); let lid = null;
        m.parent.children.forEach(o => { if (o.isInstancedMesh) for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, I); const e = I.premultiply(inv).elements;
          if (Math.abs(e[0] - 1) < 1e-3 && Math.hypot(e[12], e[13], e[14]) < .5) { const a = Math.abs(Math.atan2(e[6], e[5])); if (lid === null || a > lid) lid = a; } } });
        const gi = u.gun.matrixWorld.clone().invert(), deep = [0, 1].map(k => { const el = new V().setFromMatrixPosition(u.bones[4 + k].matrixWorld), h = new V(k ? -.03 : .17, -.01, -.33).applyMatrix4(u.bones[4 + k].matrixWorld); let d = 9;
          for (let f = .2; f <= 1.001; f += .1) { const q = el.clone().lerp(h, f).applyMatrix4(gi), x = Math.abs(q.x) - .15, y = Math.abs(q.y) - .12, z = Math.abs(q.z + .1) - .09;
            d = Math.min(d, Math.hypot(Math.max(x, 0), Math.max(y, 0), Math.max(z, 0)) + Math.min(0, Math.max(x, y, z))); } return d; });
        return { lid, l: deep[0], r: deep[1] }; });
      const held = await at();
      t.check(held.lid !== null && held.lid < .05, `just held, the lid is ${held.lid === null ? 'not drawn' : 'open by ' + held.lid.toFixed(2)}`);
      await t.eval(() => { const p = __dz.player; p.useT = 6; p.useSlot = p.sel; });
      const seen = []; for (let i = 0; i < 29; i++) { await t.run(200); seen.push(await at()); }
      t.check(Math.min(...seen.slice(5, 23).map(a => a.lid)) > 1.5, `at work, the lid is only ${Math.min(...seen.slice(5, 23).map(a => a.lid)).toFixed(2)} rad open`);
      await t.run(500); const after = await at();
      t.check(seen[28].lid < 1.5 && after.lid < .1, `the lid does not shut at the end: ${seen[28].lid.toFixed(2)} rad just before it, ${after.lid === null ? 'gone' : after.lid.toFixed(2)} after`);
      const l = Math.min(...seen.map(a => a.l)), r = Math.min(...seen.map(a => a.r));
      t.check(l > -.03 && r > -.04, `an arm goes into the case: left ${l.toFixed(3)}, right ${r.toFixed(3)}`);
    },
    'a shotgun reload is seen from behind: the gun out to the right, the free hand going to it shell by shell, and cutting it off does not snap': async t => {
      await field(t);
      await t.eval(() => { const D = __dz, p = D.player; D.keys.clear(); D.teleport(40, 80); p.yaw = 0; p.pitch = -.15; p.vel.set(0, 0, 0); p.inv.fill(null); p.sel = -1; D.give('sg'); D.give('ar'); p.ammo.S = 60; p.ammo.M = 60; });
      await t.key('1'); await t.run(900);
      const meas = () => t.eval(() => { const p = __dz.player, m = p.model, u = m.userData, V = p.pos.constructor; m.updateMatrixWorld(true);
        const rt = new V(1, 0, 0).transformDirection(m.matrixWorld), fw = new V(0, 0, -1).transformDirection(m.matrixWorld), ch = new V(0, 0, -1).transformDirection(u.bones[1].matrixWorld);
        return { gun: u.gun.position.x, hand: new V(0, -.3, 0).applyMatrix4(u.bones[4].matrixWorld).sub(p.pos).dot(rt), chest: Math.atan2(ch.dot(rt), ch.dot(fw)), head: u.bones[7].getWorldPosition(new V()).sub(p.pos).setY(0).length() }; });
      const rest = await meas();
      await t.eval(() => { const p = __dz.player; p.inv[p.sel].n = 0; }); await t.key('r');
      const seen = []; for (let i = 0; i < 16; i++) { await t.run(50); seen.push(await meas()); }
      const all = seen.slice(6), mid = all[all.length - 1];
      t.check(mid.gun > .5, `reloading the shotgun, the gun is only ${mid.gun.toFixed(2)} out to the right`);
      t.check(mid.chest - rest.chest > .45, `the chest turns only ${(mid.chest - rest.chest).toFixed(2)} rad to show the loading`);
      const hi = Math.max(...all.map(r => r.hand)), lo = Math.min(...all.map(r => r.hand));
      t.check(hi > .17 && hi - lo > .25, `the loading hand gets ${hi.toFixed(2)} to the right and travels ${(hi - lo).toFixed(2)}`);
      t.check(mid.head < .2, `the head is ${mid.head.toFixed(2)} off its spot while loading`);
      let last = (await meas()).chest, most = 0; await t.key('2');
      for (let i = 0; i < 20; i++) { await t.run(16.7); const c = (await meas()).chest; most = Math.max(most, Math.abs(c - last)); last = c; }
      t.check(most < .4, `cutting the reload off, the chest jumped ${most.toFixed(2)} rad in one picture`);
    },
    'swapping between a gun, a heal and the crowbar puts the old thing down before the new one comes up': async t => {
      await field(t);
      await t.eval(() => { const D = __dz, p = D.player; D.keys.clear(); D.teleport(40, 80); p.yaw = 0; p.pitch = 0; p.vel.set(0, 0, 0); p.inv.fill(null); p.sel = -1; D.give('ar'); D.give('bd'); p.inv[1].n = 3; });
      const meas = () => t.eval(() => { const u = __dz.player.model.userData; return { gd: u.gd, gk: u.gk }; });
      for (const [from, to, old, now] of [['1', '2', 'ar', 'hp'], ['1', 'v', 'ar', 'cb'], ['v', '1', 'cb', 'ar'], ['2', '1', 'hp', 'ar']]) {
        await t.key(from); await t.run(700); await t.key(to); await t.run(33);
        const early = await meas(); await t.run(400); const late = await meas();
        t.check(early.gd === old && late.gd === now, `${old} to ${now}: just after the press the figure holds ${early.gd}, then ${late.gd}`);
      }
    },
    'stopping from a sidestep, the feet do not close up on each other': async t => {
      await field(t); await t.run(600);
      const feet = () => t.eval(() => { const m = __dz.player.model, V = __dz.player.pos.constructor; m.updateMatrixWorld(true);
        const f = m.userData.legs.map(L => { const a = .0831 - .1625 - L.k; L.updateMatrix(); return new V(0, -.4215 * Math.cos(.0831) - .4414 * Math.cos(a), -.4215 * Math.sin(.0831) - .4414 * Math.sin(a)).applyMatrix4(L.matrix).applyMatrix4(m.matrixWorld); }); return f[0].distanceTo(f[1]); });
      for (const key of ['KeyA', 'KeyD']) {
        let least = 9;
        for (let hold = 500; hold < 900; hold += 34) {
          await t.eval(() => { const D = __dz; D.keys.clear(); D.teleport(40, 80); D.player.yaw = 0; D.player.vel.set(0, 0, 0); }); await t.run(700);
          await t.eval(k => { __dz.keys.add(k); }, key); await t.run(hold); await t.eval(() => { __dz.keys.clear(); });
          for (let i = 0; i < 16; i++) { await t.run(34); least = Math.min(least, await feet()); }
        }
        t.check(least > 0.22, `stopping from ${key}, the feet came within ${least.toFixed(2)} of each other`);
      }
    },
    'taking a thing off to one side, the head turns down and round to it, about its own middle': async t => {
      await field(t); await t.run(600);
      const head = () => t.eval(() => { const p = __dz.player, m = p.model, u = m.userData, V = p.pos.constructor; m.updateMatrixWorld(true);
        const f = new V(0, 0, -1).transformDirection(u.bones[7].matrixWorld), h = u.bones[7].getWorldPosition(new V()).sub(p.pos);
        return [Math.atan2(-f.x, -f.z), Math.asin(f.y), Math.hypot(h.x, h.z)]; });
      for (const side of [1, -1]) {
        await t.eval(side => { const D = __dz, p = D.player; D.keys.clear(); D.items.clear(); D.itemList.length = 0; D.chests.forEach(o => { o.present = false; }); p.inv.fill(null); p.sel = -1; D.give('pi');
          p.yaw = 0; p.pitch = -.15; }, side); await t.run(900);
        const yaw = (await head())[0];
        await t.eval(side => { const D = __dz, p = D.player, a = p.yaw + side * 1.1; D.addItem({ id: 'zz' + side, t: 'ar', r: 0, n: 30, x: p.pos.x - Math.sin(a) * 1.3, y: p.pos.y, z: p.pos.z - Math.cos(a) * 1.3 }); }, side);
        await t.page.keyboard.down('g'); await t.run(34); await t.page.keyboard.up('g'); await t.run(200);
        const at = await head(), round = Math.atan2(Math.sin(at[0] - yaw), Math.cos(at[0] - yaw)) * side;
        t.check(round > 0.6 && at[1] < -0.7 && at[2] < 0.12, `a gun 63 degrees ${side > 0 ? 'left' : 'right'}: the head turned ${(round * 57.3).toFixed(0)} degrees toward it and ${(-at[1] * 57.3).toFixed(0)} down, ${(at[2] * 100).toFixed(0)} cm off the middle`);
        await t.run(700);
        const back = await head(); t.check(Math.abs(Math.atan2(Math.sin(back[0] - yaw), Math.cos(back[0] - yaw))) < 0.15 && back[1] > -0.2, 'the head did not come back');
      }
    },
    'a knocked-out bot’s things are drawn small under the body until it puffs away': async t => {
      await field(t);
      await t.eval(() => { clearInterval(window.__pin); const D = __dz, b = window.__b; b.inv = [{ t: 'ar', r: 2, n: 20 }, { t: 'bd', n: 3 }, null, null]; b.ammo = { L: 30, M: 0, S: 0, H: 0 }; D.die(b, D.player.id, 'ar'); });
      // how big each thing on the ground is drawn
      const sizes = () => t.eval(() => Object.values(__dz.itemIM).flatMap(m => [...Array(m.count)].map((_, i) => { const a = m.instanceMatrix.array, o = i * 16; return Math.hypot(a[o], a[o + 1], a[o + 2]); })).sort((x, y) => x - y));
      await t.run(400); const low = await sizes(), held = await t.eval(() => __dz.itemList.length); await t.run(2200); const full = await sizes();
      t.check(held >= 3 && low.length >= 3 && low.length === full.length, `the things were not all there and drawn at once: ${held} things, ${low.length} drawn, then ${full.length}`);
      t.check(low.every((v, i) => v < full[i] * .5), `drawn over the body at ${low.map((v, i) => (v / full[i]).toFixed(2)).join(', ')} of their size`);
    },
    'a Mac shortcut does not leave you walking by itself': async t => {
      await land(t); await t.run(300); const at = () => t.eval(() => [__dz.player.pos.x, __dz.player.pos.z]); await cmd(t, 'KeyS', 's'); await t.run(100); const a = await at(); await t.run(700); const b = await at(); t.check(Math.hypot(b[0] - a[0], b[1] - a[1]) < 0.2, 'you walk on by yourself after Cmd and S');
    },
  },
  online: {
    join: async (t, room) => { await t.page.fill('#name', t.uid.slice(0, 8)); await t.page.fill('#room', room); await t.press('#joinRoom'); await t.needs(() => __dz.lobbyShown, 12000, 'could not get into the room'); },
    players: () => (__dz.lobbyShown ? document.querySelectorAll('#plist li').length : __dz.aliveIds().length),
    then: async (a, b, both) => {
      a.need(await both(9000, async () => await a.seen('#startMatch') || await b.seen('#startMatch')), 'nobody in the room can start the match'); await ((await a.seen('#startMatch')) ? a : b).press('#startMatch'); a.need(await both(15000, async () => await a.eval(() => __dz.inMatch && __dz.matchT() > 1) && await b.eval(() => __dz.inMatch && __dz.matchT() > 1)), 'the match never started in both windows'); a.same(await a.eval(() => __dz.MS.sd), await b.eval(() => __dz.MS.sd), 'the island in the two windows');
      const at = await a.eval(() => { __dz.teleport(120, 120); const p = __dz.player.pos; __dz.give('ar', 1); return [p.x, p.y, p.z]; }), to = await a.eval(() => { const p = __dz.player.pos, f = p.clone(); f.y += 1.4; for (let k = 0; k < 32; k++) { const g = k * Math.PI / 16, x = p.x + Math.sin(g) * 7, z = p.z + Math.cos(g) * 7, y = __dz.groundAt(x, z, p.y + 1), q = p.clone().set(x, y + 1.4, z); if (Math.abs(y - p.y) < 1.2 && __dz.lineClear(f, q)) return [x, z, y]; } return null; }); a.need(to, 'no clear ground at the middle of the island ' + at);
      await b.eval(([x, z, y]) => __dz.teleport(x, z, y), to); await both(6500); await a.eval(() => { const e = [...__dz.remotes.values()][0]; window.__pin = setInterval(() => __dz.aimAt(e), 16); }); await a.key('1'); await both(400); await a.page.mouse.down(); a.check(await both(6000, () => b.eval(() => !__dz.player.alive)), 'six seconds of fire in one window did not bring down the player in the other'); await a.page.mouse.up();
      await both(5000); a.same([await a.text('#endTitle'), await b.text('#endTitle')], ['VICTORY', '#2'], 'how it ended in the two windows');
    },
  },
  breaks: [
    { name: 'the red edge does not lean to the side of the hit', find: 'if(f===glowAt&&f.t>FROM_T-.9)', put: 'if(f===null)', test: 'a hit shows a big mark and a red edge on the side it came from' },
    { name: 'everything breaks into stone', find: 'R=DEBRIS[P.bk||P.mt]||DEBRIS.stone,', put: 'R=DEBRIS.stone,', test: 'broken pieces come apart as what they were made of' },
    { name: 'the camera does not rise over a low wall behind you', find: 'const base=1.4*size*sm01((vp-.1)/.7),top=2.4', put: 'const base=1.4*sm01((vp-.1)/.7),top=base', test: 'a low wall at your back does not hide your body' },
    { name: 'the view does not lift when you look up', find: 'const base=1.4*size*sm01((vp-.1)/.7)', put: 'const base=0*size*sm01((vp-.1)/.7)', test: 'looking steeply up, your body drops under the crosshair and the view still points where the shot goes' },
    { name: 'a Mac shortcut leaves a key down', find: "if(e.key==='Meta'||/^(Meta|OS)/.test(e.code))", put: 'if(0)', test: 'a Mac shortcut does not leave you walking by itself' },
    { name: 'two countdowns before the plane sets off', find: "else if(t<0)stx=T('Boarding');", put: "else if(t<0)stx=T('Boarding')+' '+Math.ceil(-t);", test: 'one countdown at the start of a match' },
    { name: 'the last replay stays up into the next match', find: "lastHud='';shutReplay()}", put: "lastHud=''}", test: 'the replay of the last match is not over the next one' },
    { name: 'a late replay is left on the screen', find: 'new MutationObserver(shutReplay).observe(document.body,{childList:true});', put: '', test: 'the replay of the last match is not over the next one' },
    { name: 'nobody can be picked up', find: 'if(e.revT>=REV_T){', put: 'if(e.revT>=99){', test: 'in Duos a knocked-down team-mate can be picked up, and you are out only when both are down' },
    { name: 'crawling, the hands slide', find: '_cw[0]=s*(.5-p/d);_cw[1]=0}', put: '_cw[0]=0;_cw[1]=0}', test: 'down, you crawl on hands and knees that stay where you put them; picking up is done on one knee, and a drink goes to the mouth' },
    { name: 'picking up is done standing', find: 'u.rk=clamp((u.rk||0)+(by?dt:-dt)/.3,0,1)', put: 'u.rk=0', test: 'down, you crawl on hands and knees that stay where you put them; picking up is done on one knee, and a drink goes to the mouth' },
    { name: 'a fighter picked up takes a second to stand', find: '<.5?.55*(1+.75*gb):.45)', put: '<.5?1.1:.45)', test: 'a fighter picked up is on their feet on screen within two thirds of a second' },
    { name: 'the arms stay put through a jump', find: 'jw=u.jw=(u.jw||0)+((hop&&', put: 'jw=u.jw=(u.jw||0)+((0&&', test: 'a jump throws the free arm out, and it comes back after landing' },
    { name: 'a hit leaves the free arm hanging', find: 'const o=a*u.cbw;pf[2]', put: 'const o=0;pf[2]', test: 'a hit throws the free arm out, whichever side it lands on' },
    { name: 'a fighter standing about is a statue', find: 'u.still>3?1:0', put: '0', test: 'standing about, a fighter looks round and shifts their weight, and stops when they move off' },
    { name: 'a kneeling head cannot be hit', find: 'if(!online&&e.model&&e.model.userData.rk>0){', put: 'if(0){', test: 'down, you crawl on hands and knees that stay where you put them; picking up is done on one knee, and a drink goes to the mouth' },
    { name: 'a bot stays on its knee', find: 'if(e.revT>0&&u.rvA>0)return e.revId;', put: 'if(e.revT>0)return e.revId;', test: 'down, you crawl on hands and knees that stay where you put them; picking up is done on one knee, and a drink goes to the mouth' },
    { name: 'nobody drinks', find: 'to=sm01(e.useT/.3);', put: 'to=0;', test: 'down, you crawl on hands and knees that stay where you put them; picking up is done on one knee, and a drink goes to the mouth' },
    { name: 'a knockdown in Duos is the end', find: 'if(SQ&&!e.dn&&mateUp(e)){', put: 'if(false){', test: 'in Duos a knocked-down team-mate can be picked up, and you are out only when both are down' },
    { name: 'team-mates can shoot each other', find: 'if(shooterId!==v&&teamOf(shooterId)!=null&&teamOf(shooterId)===teamOf(v))return}', put: '}', test: 'in Duos a knocked-down team-mate can be picked up, and you are out only when both are down' },
    { name: 'the wrong side gets the round', find: "return a?'0':b?'1':''}", put: "return a?'1':b?'0':''}", test: 'in Box Fights the side left standing takes the round, everyone starts the next one whole, and three rounds win' },
    { name: 'a series never ends', find: 'fin=s[+w]>=fn}', put: '}', test: 'in Box Fights the side left standing takes the round, everyone starts the next one whole, and three rounds win' },
    { name: 'the shield is no use', find: 'sd=Math.min(e.sh,amt);e.sh-=sd}', put: '}', test: 'a shield takes the hit first, a Bandage heals after its time, and a reload uses what you carry' },
    { name: 'the magazine never leaves the gun', find: 'u.rlE=!!D.off&&p>=D.off[0]&&p<D.off[1];', put: 'u.rlE=false;', test: 'the left hand does the reloading: the magazine leaves the gun, a new one comes up from the belt, and shells go in one by one' },
    { name: 'a swapped gun is swung over the shoulder', find: 'const GSTOW=[[.43,1.08,-.2,-.95]', put: 'const GSTOW=[[.36,1.62,.2,2.4]', test: 'a swapped gun is lowered, never swung up, the hands are empty for a moment, and swapping again on the way carries on from there' },
    { name: 'the hands are never empty in a swap', find: '!u.swE&&im&&', put: 'im&&', test: 'a swapped gun is lowered, never swung up, the hands are empty for a moment, and swapping again on the way carries on from there' },
    { name: 'a second swap starts the whole thing again', find: 'if(p>=SW_IN){u.gq=u.gk;u.mq=u.mk;u.sw=1-SW_IN*(1-(p-SW_IN)/(1-SW_IN))}else if(k===u.gq)u.sw=1-SW_IN-(1-SW_IN)*(1-p/SW_IN);', put: 'u.gq=u.gk;u.mq=u.mk;u.sw=1;', test: 'a swapped gun is lowered, never swung up, the hands are empty for a moment, and swapping again on the way carries on from there' },
    { name: 'the new gun pops into the hand at once', find: 'dk=u.gd=old?u.gq:u.gk;', put: 'dk=u.gd=u.gk;', test: 'a swap puts the old gun away before the new one comes out, and the left hand is back on it at the end' },
    { name: 'the left hand stays on the gun in a reload', find: 'if(rlp>=0)rlHands(u,g,gk,rlp,H);', put: 'if(rlp>=0);', test: 'the left hand does the reloading: the magazine leaves the gun, a new one comes up from the belt, and shells go in one by one' },
    { name: 'a reload fills the gun from nothing', find: 'const k=Math.min(w.mag-s.n,e.ammo[w.am]);', put: 'const k=w.mag-s.n;', test: 'a shield takes the hit first, a Bandage heals after its time, and a reload uses what you carry' },
    { name: 'knocked-out players drop nothing', find: "const drops=GM==='br'?deathDrops(e):[];", put: 'const drops=[];', test: 'whoever you knock out drops what they had, you pick it up by walking over it, and with full hands G swaps' },
    { name: 'G does not swap', find: 'else swapPick(e,it);', put: '', test: 'whoever you knock out drops what they had, you pick it up by walking over it, and with full hands G swaps' },
    { name: 'bots know no way indoors', find: 'const inOn=()=>!arenaOn;', put: 'const inOn=()=>false;', test: 'bots in practice find their way down from upstairs, and up to a chest on the floor above' },
    { name: 'bots go round and round before a wall', find: '&&inAgain(b)){}   // (indoors: look again from here)', put: '&&inAgain(b,true)){}', test: 'bots in practice break through builds in front of a door, get in past a boulder, and open no chest through a roof' },
    { name: 'a boulder shuts a building', find: 'if(!post)for(const d of ds.slice(0,3)){', put: 'if(0)for(const d of ds.slice(0,3)){', test: 'bots in practice break through builds in front of a door, get in past a boulder, and open no chest through a roof' },
    { name: 'bots open chests through a roof', find: '(!inOn()||Math.abs(ai.goal.chest.y-b.pos.y)<=2.2)){', put: 'true){', test: 'bots in practice break through builds in front of a door, get in past a boulder, and open no chest through a roof' },
    { name: 'a bot waits on a roof over a chest', find: 'if(inOn()&&L<1.6&&(ai.goal.chest', put: 'if(0&&L<1.6&&(ai.goal.chest', test: 'bots in practice break through builds in front of a door, get in past a boulder, and open no chest through a roof' },
    { name: 'chests are empty', find: 'for(const it of chestLoot(c))addItem(it);', put: '', test: 'a chest gives you a loaded gun' },
    { name: 'the winner just stands there', find: 'if(c>=0&&!(LX&&e.lxo&&e.lxo.v)){cheerPose(e,u,c);return}', put: '', test: 'a win brings the view round to your face while you celebrate, and the end screen waits for it' },
    { name: 'the end screen covers the celebration', find: 'const CHEER_END=4600,', put: 'const CHEER_END=1200,', test: 'a win brings the view round to your face while you celebrate, and the end screen waits for it' },
    { name: 'in Duos the panel covers the dance', find: '&&sqGone>1.8', put: '', test: 'in Duos the last fight ends with the winners\' dance, also when you were out long before' },
    { name: 'the view stays where it was after a knockout', find: 'kc=self?killCam():0;', put: 'kc=0;', test: 'knocked out, the view turns to whoever did it, and you read how far off they were and what they had left' },
    { name: 'the match goes on with one left', find: 'if(t>6&&curMatch===MS.id){const al=aliveIds();if(al.length<=1){', put: 'if(t>6&&curMatch===MS.id){const al=aliveIds();if(al.length<=0){', test: 'the last one standing wins' },
    { name: 'aiming lifts the camera as much as the hip', find: 'liftFor(tgt,pivot,U,back,near,vp,ads&&w?', put: 'liftFor(tgt,pivot,U,back,near,vp,0?', test: 'aiming upward over the shoulder, your body stays in the picture' },
    { name: 'a crate leaves no sawdust', find: 'const box=R===DEBRIS.crate,', put: 'const box=false,', test: 'a breaking crate goes up in a cloud of sawdust you can see from across a yard' },
    { name: 'the storm does nothing', find: 'if(!outsideStorm(e,S)){e.stormAcc=0;return}', put: 'return;', test: 'the storm hurts outside the circle, not inside, and can put you out' },
    { name: 'building has no movement', find: 'owner.builtAt=performance.now(),', put: '', test: 'building puts the gun away and throws a hand up for each piece, yours and a bot\'s' },
    { name: 'the feet are drawn together stepping sideways on a ramp', find: 'x*=(1-STEP_IN*q*(1-side))*(1+.3*q*side);lim+=(2.2-lim)*.05*side;', put: 'x*=1-STEP_IN*q;if(f>0)f*=1-.65*q*(1-dn);', test: 'stepping sideways, the two feet keep their own lanes' },
    { name: 'feet share one lane', find: 'const o=Math.max(0,LANE/2', put: 'const o=0*Math.max(0,LANE/2', test: 'stepping sideways, the two feet keep their own lanes' },
    { name: 'the passing knee comes up as high sideways', find: '(1-.6*Math.min(1,Math.abs(sl)*1.4))', put: '', test: 'stepping sideways, no thigh comes up in front of the belt' },
    { name: 'a hit carries the head out of its box', find: 'headKeep(e,u,m,u.hr)}', put: '}', test: 'whoever fired sees the hit, and the head stays where a shot at it counts' },
    { name: 'a hit does not twist the shoulders', find: '-side*.62*k*up', put: '0', test: 'whoever fired sees the hit, and the head stays where a shot at it counts' },
    { name: 'a runner leans out past the head box', find: 'HEAD_STAND=.03,', put: 'HEAD_STAND=9,', test: 'running, a shot anywhere on the drawn head from the side counts' },
    { name: 'a shot moves only the gun', find: 'const rc=still?0:bodyKick', put: 'const rc=1?0:bodyKick', test: 'a shot kicks the body behind the gun, on you and on another player, and the head stays where a shot at it counts' },
    { name: 'an enemy being picked up rises out of the box', find: 'u.own=!!u.rp&&ownSide(e);', put: 'u.own=!!u.rp;', test: 'being picked up, a team-mate comes up as you work and sinks back if you let go, an enemy keeps his head where a shot counts, and both stand without a jump' },
    { name: 'a kick is still there on standing again', find: 'if(still)kickClear(u);', put: '', test: 'a shot kicks the body behind the gun, on you and on another player, and the head stays where a shot at it counts' },
    { name: 'the one being picked up lies still', find: 'u.up=u.own?.72*liftAt(u.rp):0', put: 'u.up=0', test: 'being picked up, a team-mate comes up as you work and sinks back if you let go, an enemy keeps his head where a shot counts, and both stand without a jump' },
    { name: 'the legs run a flat stride on slopes', find: '(slope||u.rm&&u.go>.05)&&stood>=0', put: '0&&stood>=0', test: 'running up, down and across a slope, the feet are planted on it' },
    { name: 'the feet swivel with the view', find: 'on=pl&&e.onGround', put: 'on=0&&e.onGround', test: 'turning on the spot, the feet stay where they are and step round, and the view is not held back' },
    { name: 'a jump leads with whichever foot the stride had', find: 'u.hj=Math.abs(u.lf||0)>.08?+(u.lf>0):', put: 'u.hj=', test: 'jumping while sidestepping, the feet stay apart off the ground and back onto it' },
    { name: 'the legs splay in under each other in the air', find: 'L0.rotation.z=Math.min(0,L0.rotation.z)-o;L1.rotation.z=Math.max(0,L1.rotation.z)+o;', put: 'L0.rotation.z-=o;L1.rotation.z+=o;', test: 'jumping while sidestepping, the feet stay apart off the ground and back onto it' },
    { name: 'the lanes ease open again after a jump', find: 'eo=down?1:', put: 'eo=', test: 'jumping while sidestepping, the feet stay apart off the ground and back onto it' },
    { name: 'the foot in front in the air is not kept in front on landing', find: 'if(down&&(u.lr||0)<.08)u.stag=', put: 'if(0)u.stag=', test: 'jumping while sidestepping, the feet stay apart off the ground and back onto it' },
    { name: 'nothing is seen when you open or take something', find: 'if(t>=REACH_END||RM||', put: 'if(1||', test: 'opening a chest and picking a gun up with G are seen: the free hand goes to it, and the head still counts' },
    { name: 'the arm stops at its own length above the floor', find: 'REACH_DROP=.2,REACH_LONG=.6,', put: 'REACH_DROP=0,REACH_LONG=0,', test: 'opening a chest and picking a gun up with G are seen: the free hand goes to it, and the head still counts' },
    { name: 'the legs hang stiff through a jump', find: 'T=Math.sin(Math.PI*clamp(p/.85,0,1))', put: 'T=0', test: 'a jump gathers the knees over the top and reaches down to land' },
    { name: 'two requests for the mouse in one go', find: 'if(performance.now()-lockAsked<1000){', put: 'if(0){', test: 'Play again asks for the mouse once, and says Click to play when the browser does not give it' },
    { name: 'no word that a click is needed for the mouse', find: "&&!toolsOpen)netTxt=T('Click to play')", put: "&&!toolsOpen)netTxt=''", test: 'Play again asks for the mouse once, and says Click to play when the browser does not give it' },
    { name: 'the storm chip held to the width of the map', find: '#stormT{align-self:flex-end;min-width:100%}', put: '#stormT{}', test: 'a storm chip with wider letters than the map grows leftward and stays on the screen' },
    { name: 'the lanes swap straight across', find: 'u.lx=wr*Math.cos(u.la);u.lf=u.lr*Math.sin(u.la);', put: 'u.lx=(u.qx||0)+(tx-(u.qx||0))*eo;u.lf=(u.qf||0)+(tf-(u.qf||0))*eo;u.qx=u.lx;u.qf=u.lf;', test: 'going from a sidestep to a slant, the two feet do not go through each other' },
    { name: 'no wider step while the other foot takes the lead', find: 'const wr=u.lr+.12*', put: 'const wr=u.lr+0*', test: 'going from a sidestep to a slant, the two feet do not go through each other' },
    { name: 'a raised leg cannot fold far enough for the slope', find: 'BS*.75,.1,1.15);', put: 'BS*.75,.55,1.15);', test: 'running onto and off a ramp, the shoes stay on top of it and the thighs behind the belt' },
    { name: 'the hips drop a leaning leg out of the body', find: 'h-reach,0,.09)', put: 'h-reach,0,.12)', test: 'a broad runner on a built ramp keeps thighs behind the belt, legs closed and shoes on it' },
    { name: 'a foot is fitted to the ground under the body, not under itself', find: 'for(const r of u.slR){const t=rampT', put: 'for(const r of []){const t=rampT', test: 'running onto and off a ramp, the shoes stay on top of it and the thighs behind the belt' },
    { name: 'a knee raised for a slope comes forward over the belt', find: 'THIGH_BACK=.18,', put: 'THIGH_BACK=0,', test: 'running onto and off a ramp, the shoes stay on top of it and the thighs behind the belt' },
    { name: 'uphill the stride is cut to a shuffle', find: 'THIGH_MOST=1.6,', put: 'THIGH_MOST=.55,', test: 'running up a ramp, the stride stays a stride: a high front knee, a long back leg' },
    { name: 'the thighs have open ends', find: 'for(let k=0;k<UP.length-1;k++)', put: 'for(let k=0;k<0;k++)', test: 'running any way, no open trouser leg shows under the belt' },
    { name: 'a bot only notices a team-mate down close by', find: 'sqDownMate(b,1e4,true,', put: 'sqDownMate(b,45,true,', test: 'your bot team-mate comes to pick you up from far off, up or down a slope' },
    { name: 'a bot only notices a team-mate down on its own level', find: 'sqDownMate(b,1e4,true,', put: 'sqDownMate(b,1e4,false,', test: 'your bot team-mate comes to pick you up from far off, up or down a slope' },
    { name: 'a bot only looks again when you have crawled far', find: '(g.rev?.6:4)', put: '4', test: 'your bot team-mate still picks you up when you crawl a little way and stop' },
    { name: 'a bot keeps the height it first saw you at', find: '||Math.abs((o.y||0)-(g.y||0))>1', put: '', test: 'knocked down in mid-air, your bot team-mate heads for the height you come down at' },
    { name: 'a bot waits under you for good', find: 'if((ai.under=(ai.under||0)+dt)<1.5)return;', put: 'return;', test: 'where there is no way up to you, your bot team-mate leaves, tries again, and picks you up once you are down' },
    { name: 'a bot sets off for a team-mate past the storm line', find: 'Math.hypot(q.pos.x-S.x,q.pos.z-S.z)>S.r-3', put: 'false', test: 'your bot team-mate does not go to and fro at the storm edge for you' },
    { name: 'a bot sets off for a team-mate outside the next circle', find: '(late&&Math.hypot(q.pos.x-S.nx,q.pos.z-S.nz)>S.nr-2)', put: 'false', test: 'your bot team-mate does not go to and fro at the storm edge for you' },
    { name: 'a bot on its way to pick you up is turned back as early as any other', find: 'S.r-(aid?2:6)', put: 'S.r-6', test: 'your bot team-mate reaches you close to the storm line, nearer than it goes by itself' },
    { name: 'the same at the next circle', find: 'S.nr-(aid?1:well)', put: 'S.nr-well', test: 'your bot team-mate reaches you close to the storm line, nearer than it goes by itself' },
    { name: 'a bot picks between two down by the distance along the ground alone', find: '+(anyY?2*Math.abs(m.pos.y-e.pos.y):0)', put: '', test: 'with two team-mates down, a bot goes to the one on its level before one far over its head' },
    { name: 'a bot only picks up the one it was heading for', find: 'if(m){b.vel.x*=.3;', put: 'if(m&&sqId(m)===ai.goal.rev){b.vel.x*=.3;', test: 'with two team-mates down, a bot goes to the one on its level before one far over its head' },
    { name: 'a stuck bot turns straight back', find: 'if(ai.det>performance.now())return;', put: '', test: 'a bot stuck on the way to you walks its way round before it heads for you again' },
    { name: 'walls are free', find: 'if(tryBuild(sp,p)){p.mats-=COST;', put: 'if(tryBuild(sp,p)){', test: 'a wall costs ten scrap, and there is none without' },
    { name: 'healing with the eyes ahead', find: 'u.bones[7].rotation.x-=.7*u.hk', put: 'u.bones[7].rotation.x-=0*u.hk', test: 'healing is seen from behind: the kit up at the chest and out past the body, the eyes on it, and putting it away part-way does not snap' },
    { name: 'the eyes snap up when a heal is put away', find: 'u.hk<.01?0:u.hk*(1-k8)', put: '0', test: 'healing is seen from behind: the kit up at the chest and out past the body, the eyes on it, and putting it away part-way does not snap' },
    { name: 'the Medkit is held like a statue', find: 'else if(u.hm)medWork(e,u,pf,q,sp);else', put: 'else if(u.hm){}else', test: 'a Medkit is worked with: the lid drawn open, the hand going round the arm and to the side, the chest and hips following, and the head still counts' },
    { name: 'the Medkit lid stays shut', find: 'MED_OPEN=-1.85', put: 'MED_OPEN=0', test: 'the Medkit’s lid swings open on its hinge and shuts again, and neither arm goes into the case' },
    { name: 'the left hand reaches through the Medkit', find: '_ht.set(-w+(w-.08)*q,-.02-.18*q,-.1+.03*q)', put: '_ht.set(-w+(w+.1)*q,-.02,-.1)', test: 'the Medkit’s lid swings open on its hinge and shuts again, and neither arm goes into the case' },
    { name: 'a reload hidden in front of the chest', find: 'u.bones[1].rotateY(-.6*q)', put: 'u.bones[1].rotateY(0*q)', test: 'a shotgun reload is seen from behind: the gun out to the right, the free hand going to it shell by shell, and cutting it off does not snap' },
    { name: 'the chest snaps back when a reload is cut off', find: 'u.rt=Math.max(0,u.rt-dt*6)', put: 'u.rt=0', test: 'a shotgun reload is seen from behind: the gun out to the right, the free hand going to it shell by shell, and cutting it off does not snap' },
    { name: 'the new thing is in the hand at once', find: 'old=u.swp>0&&u.swp<SW_IN&&!!gunIM[u.gq]', put: 'old=u.swp>0&&u.swp<SW_IN&&!!gunIM[u.gq]&&!!WEAP[u.gk]', test: 'swapping between a gun, a heal and the crowbar puts the old thing down before the new one comes up' },
    { name: 'the rifle drops out of the view as it is swapped away', find: 'vg=vmG=vl?vmG:vk&&', put: 'vg=vmG=vk&&', test: 'swapping while aiming a rifle, the view puts the old one down before the new one comes up' },
    { name: 'a reach keeps both feet where they were', find: 'PL_STEP=.34,', put: 'PL_STEP=0,', test: 'reaching for a thing on the floor, one foot steps out toward it and the other stays back, and the head goes no lower' },
    { name: 'the camera leaves the sights at once', find: 'lw=self&&vmG&&player.alive', put: 'lw=0&&self&&vmG&&player.alive', test: 'swapping a rifle away while aiming, the camera stays at your eye until the rifle is down out of the view' },
    { name: 'a reach down a slope is the flat one', find: 'u.rdn=rq*clamp(', put: 'u.rdn=0*clamp(', test: 'picking a thing up down a ramp, the figure steps down to it and the hand follows, and you stay where you are' },
    { name: 'a thing taken is gone from the ground at once', find: 'if(e.rch&&e.rch.it)drawTaken(e,e.rch)', put: 'if(0)drawTaken(e,e.rch)', test: 'a thing taken well down a ramp comes up to the reaching hand and is gone, for you and another player' },
    { name: 'the gun stays upright while reaching beside a wall', find: 'k=sm01((u.tk||0)/.3),s=u.tr*k', put: 'k=1,s=0', test: 'picking something up right beside a wall, the gun goes down across the body, never through the wall, and comes up again' },
    { name: 'the lowered gun goes through the wall', find: 'return up*Math.sin(A)*s', put: 'return 0', test: 'picking something up right beside a wall, the gun goes down across the body, never through the wall, and comes up again' },
    { name: 'the Medkit is opened in front of the face', find: '(u.hm?1.24:1.36)', put: '(1.36)', test: 'a Medkit is worked with: the lid drawn open, the hand going round the arm and to the side, the chest and hips following, and the head still counts' },
    { name: 'the rifle view jumps to the new gun', find: 'vk=!vw||vu.swE?null:vsp>0&&vsp<SW_IN?vu.gq:vw.id,vd=swDown(vsp),', put: 'vk=!vw?null:vw.id,vd=0*vsp,', test: 'swapping while aiming a rifle, the view puts the old one down before the new one comes up' },
    { name: 'the step comes down beside the other foot', find: 'PL_APART=.25,', put: 'PL_APART=-9,', test: 'stopping from a sidestep, the feet do not close up on each other' },
    { name: 'the eyes ahead of a thing off to the side', find: '_rchy,.65*ra*rq', put: '_rchy,0', test: 'taking a thing off to one side, the head turns down and round to it, about its own middle' },
    { name: 'the follow-through drags the arm through the chest', find: 'h:[.14,1.05,-.56],', put: 'h:[-.1,1.02,-.38],', test: 'the pickaxe swing goes round the chest: neither arm passes through it' },
    { name: 'the left hand reaches across the chest in the wind-up', find: 'by:.35,lw:.25,', put: 'by:.35,lw:1,', test: 'the pickaxe swing goes round the chest: neither arm passes through it' },
    { name: 'a body stays across the end of a ramp', find: 'if(!F.lie)rampSettle(e,F);', put: '', test: 'knocked out at the foot of a ramp or on its top lip, the body comes to rest on one side of the bend' },
    { name: 'the bottle stops short of the mouth', find: 'sm01(u.hk));g.updateMatrix()}', put: '0);g.updateMatrix()}', test: 'drinking a Shield Fizz or a Shield Jug, the top of the bottle is on the mouth, with a bare face and behind a mask' },
    { name: 'a body on a slope stays level', find: 'F.nq,Math.sin(pit)**2*', put: 'F.nq,0*', test: 'knocked out on a slope, the body lies along the ground instead of half inside the hill' },
    { name: 'reduced motion tips the body on its side into the ground', find: 'fallPose(e,u,RM?9:t,Math.max(.001,sc));', put: 'if(RM){m.rotation.set(0,e.yaw,1.5);m.position.set(e.pos.x,e.pos.y+.25,e.pos.z)}else fallPose(e,u,t,Math.max(.001,sc));', test: 'with reduced motion, a knocked-out body lies on the ground, not in it, and lets go of what it held' },
    { name: 'the flash of a tipped gun stays at the wall', find: 'if(tip&&gunUp(e))dir=barrelDir(e).clone();', put: 'if(tip&&gunUp(e))q=p;', test: 'a shot fired with the gun tipped up flashes out of the raised muzzle, with no streak into the wall right there' },
    { name: 'a gun sticks through the wall it is pressed to', find: 'if(out>room){', put: 'if(0){', test: 'pressed to a wall, a gun is drawn back and tipped up, not through it, and comes down again on stepping away' },
    { name: 'a blocked crowbar hides behind its holder', find: 'w.x+=Math.max(0,.45*L-w.x)*', put: 'w.x+=0*', test: 'a crowbar swung at a wall stops at its face, not inside it, for you and another player' },
    { name: 'the free arm sticks out from a swing up close', find: 'if(fk_>.001){_pe', put: 'if(0){_pe', test: 'a crowbar swung at a wall stops at its face, not inside it, for you and another player' },
    { name: 'a crowbar goes into the wall it hits', find: 'if(v.z<z0){const w=', put: 'if(0){const w=', test: 'a crowbar swung at a wall stops at its face, not inside it, for you and another player' },
    { name: 'placing leaves the arms where they were', find: 'BUILD_POLE[k],bj)', put: 'BUILD_POLE[k],0)', test: 'placing takes both hands and the chest: a wall heaved up, a floor pressed down, a ramp scooped up' },
    { name: 'a swap of piece moves nothing', find: 'if(k&&u.bk!==k)u.fT=now;', put: '', test: 'going into build mode and swapping piece flick the hands out, the right one up' },
    { name: 'the building hands are held in front of the body', find: 'build:pose({lean:-.04,L:[-1.14,1.16,-.2,1.36],R:[-.84,-.82,.17,1.07]})', put: 'build:pose({lean:-.04,L:[-.55,.55,-.12,.35],R:[-.75,-.55,.3,.7]})', test: 'building is seen from behind: both elbows out past the body, and one goes up beside the head for each piece' },
    { name: 'a long fall lands like a hop', find: 'const h=clamp((-(u.vyA||0)-9)/5,0,1);', put: 'const h=0;', test: 'landing from a high drop goes down into a squat, deeper than after a jump, and comes back up' },
    { name: 'the legs do not ride the air', find: 'L0.k+=.38*q;L1.k-=.38*q}', put: '}', test: 'skydiving, the legs kick one after the other and the arms paddle' },
    { name: 'the arms do not paddle in the air', find: 'pf[4]+=.3*k;pf[7]+=.3*k;pf[2]+=.2*q;pf[5]-=.2*q;pf[12]+=.3*q;pf[13]-=.3*k;', put: '', test: 'skydiving, the legs kick one after the other and the arms paddle' },
    { name: 'the gun barely tips with the aim', find: 'rx+=u.aim}', put: 'rx+=u.aim*.35}', test: 'aiming up and down shows: the gun points where you look, on you and on another player, and the head stays where a shot at it counts' },
    { name: 'what you hit stands dead still', find: 'jolts.set(o,{t:0,', put: '0&&jolts.set(o,{t:0,', test: 'what the pickaxe hits shakes, a piece of the island and a built one, and goes back to where it was' },
    { name: 'a broken wall leaves no boards', find: 'planks(pc,LX&&pc.bs?LX.bsCol(pc.bs):0);', put: 'debris(c,0xc7955a,10);', test: 'a built wall that is broken comes apart into its boards, and they fall and lie on the ground' },
    { name: 'broken pieces all land at the height they started over', find: 'g=groundAt(x,z,y0-b.off+.1);if', put: 'g=b.g0!=null?b.g0:(b.g0=groundAt(x,z,y0-b.off+.1));if', test: 'on a slope, what breaks off comes to rest on the ground under each piece' },
    { name: 'the chest does not lean into a start or a stop', find: 'u.bones[1].rotation.x-=u.ln;', put: '', test: 'you lean into a start and rock back to a stop, and the chest comes to rest' },
    { name: 'the hips drop at a stop and take the boots into the ground', find: 'L.quaternion.premultiply(_lq.setFromUnitVectors(_kd,_sv.normalize()));L.k=lo;', put: '', test: 'you lean into a start and rock back to a stop, and the chest comes to rest' },
    { name: 'the loot covers the body that dropped it', find: 'sk=fell[j+1];', put: 'sk=1;', test: 'a knocked-out bot’s things are drawn small under the body until it puffs away' },
    { name: 'the name is not kept', find: "||'Glider';store.set('name',myName)", put: "||'Glider'" },
  ],
};
