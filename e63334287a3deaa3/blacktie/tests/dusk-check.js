/*
 * Agent 00X: the villa at dusk and the crowd in the square. `node e63334287a3deaa3/blacktie/tests/dusk-check.js [part]`.
 *   light   the helicopter's searchlight finds somebody in the open and holds them; its gunner fires only at somebody it has; out of sight
 *           for a moment, they are lost; no light by day, and none left when it has gone
 *   air     round the villa and the town the helicopter stays near, in the open air, and doesn't fly through the rock
 *   lamps   the villa's lamps light its rooms and terrace, not the garden in the dark or what lies behind a wall; you are harder to see
 *           where none reaches; they are out by day; on Low, where nothing throws a shadow, the sun doesn't shine through the walls
 *   grass   blades on the lawns, none on floors, paths or in the house, and not more of them than the budget allows (Low, then Medium)
 *   crowd   shots in the square: everybody ducks and gets away, and nobody ends up cowering in the open beside whoever is shooting
 */
const { ok, page, run } = require('./lib');
// a mission with nobody else in it and nothing to do, the same dice every time; put(x, z, y) stands the player somewhere, untouchable
const ALONE = `(id, seed) => {
  let s = seed || 7; Math.random = () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const t = __RP__, RP = t.RP, G = RP.G; t.start(id, 0); RP._noDraw = true; G.mission.def = Object.assign({}, G.mission.def, { steps: [{ text: '', check: () => false }] }); G.mission.reinforce = false;
  G.guards.forEach(g => g.pos.set(600, 60, 0)); RP.AI.step = () => {};
  window.put = (x, z, y) => { const P = G.player; P.pos.set(x, RP.W.ground(x, z, y).y, z); P.fallStart = P.pos.y; P.godT = P.graceT = 1e9; };
}`;
run({
  async light(b) {
    const p = await page(b); await p.evaluate(`(${ALONE})('villa')`);
    const r = await p.evaluate(() => {
      const t = __RP__, RP = t.RP, G = RP.G, SL = RP.Searchlight, P = G.player, o = { cold: 0 }, U = SL.U.value; put(-165, 11, 24);
      const fly = n => { let was = !!(RP.Heli.h && RP.Heli.h.burst); for (let i = 0; i < n; i++) { if (RP.Alert.level < 4) RP.Alert.set(4); t.step(1); const h = RP.Heli.h, on = !!(h && h.burst); if (on && !was) { o.shots = (o.shots || 0) + 1; if (!SL.held) o.cold++; } was = on; } };
      RP.Alert.set(4); RP.Heli.wait = 99; o.before = [SL.held, U[3]]; for (let i = 0; i < 40 && !(RP.Heli.h && RP.Heli.h.state === 'orbit' && SL.held); i++) fly(60); o.found = [!!RP.Heli.h, SL.held, U[3]];
      RP.AI.squad.pos.set(0, 0, 0); fly(90); o.told = RP.AI.squad.pos.distanceTo(P.pos); o.lit = 0; for (let i = 0; i < 40; i++) { fly(60); if (SL.lit()) o.lit++; } o.fired = o.shots || 0;
      // indoors: under a roof
      put(-178, 24, 25); fly(200); o.lost = !SL.held; const n = o.shots || 0; fly(600); o.kept = [(o.shots || 0) - n, SL.held];
      // it breaks off
      RP.Alert.set(0); t.step(120); o.off = [RP.Heli.h && RP.Heli.h.state, U[3]]; RP.Heli.clear(); t.step(2); o.gone = U[3];
      return o;
    });
    ok(r.before[1] === 0, 'no light before it comes', r.before); ok(r.found[0] && r.found[1] && r.found[2] === 1, 'it finds you standing on the lawn', r.found); ok(r.told < 2, 'and the guards on the ground hear where', r.told);
    ok(r.lit >= 26, 'and holds you in it most of the time (it goes round you, and the trees by the wall are in its way for a few seconds)', r.lit); ok(r.fired > 0 && r.cold === 0, 'its gunner fires at somebody in the light, and at nobody else', [r.fired, r.cold]);
    ok(r.lost && r.kept[0] === 0 && !r.kept[1], 'indoors it has lost you, and its gun is quiet', [r.lost, r.kept]); ok(r.off[0] === 'out' && r.off[1] === 0 && r.gone === 0, 'the light goes out when it leaves', [r.off, r.gone]);
    await p.evaluate(`(${ALONE})('piazza')`);
    const d = await p.evaluate(() => { const t = __RP__, RP = t.RP, U = RP.Searchlight.U.value; let lamp = 0, shots = 0, was = 0; put(0, 14, 4); RP.Alert.set(4); RP.Heli.wait = 99; for (let i = 0; i < 1800; i++) { if (RP.Alert.level < 4) RP.Alert.set(4); t.step(1); if (U[3]) lamp++; const h = RP.Heli.h; if (h && h.burst && !was) shots++; was = h && h.burst; } return [lamp, shots]; });
    ok(d[0] === 0 && d[1] > 0, 'by day it has no light, and fires at what it sees', d);
  },
  async air(b) {
    const p = await page(b); let all = [];
    for (const [id, L] of [['villa', [['garden', -165, 11, 24], ['forecourt', -148, 13, 26], ['lemon grove', -146, -14, 20]]], ['free', [['harbour', 0, 20, 8], ['square', 0, -30, 8]]]]) {
      await p.evaluate(`(${ALONE})('${id}')`);
      all = all.concat(await p.evaluate(L => L.map(q => {
        const t = __RP__, RP = t.RP, W = RP.W, P = RP.G.player; RP.Heli.clear(); put(q[1], q[2], q[3]); RP.Alert.set(4); RP.Heli.wait = 99; let on = 0, near = 0, sees = 0, clear = 99, came = null;
        for (let i = 0; i < 2100; i++) { if (RP.Alert.level < 4) RP.Alert.set(4); t.step(1); const h = RP.Heli.h; if (!h || h.state !== 'orbit') continue; if (came == null) came = i; on++; if (h.pos.distanceTo(P.pos) < 62) near++; if (W.los(h.pos.x, h.pos.y - 1.5, h.pos.z, P.pos.x, P.pos.y + 1.1, P.pos.z)) sees++; clear = Math.min(clear, h.pos.y - Math.max(0, W.ground(h.pos.x, h.pos.z, 500).y)); }
        return { at: q[0], came, near: +(near / on).toFixed(2), sees: +(sees / on).toFixed(2), clear: +clear.toFixed(1) };
      }), L));
    }
    all.forEach(a => { ok(a.came != null && a.near > 0.85, 'near you: ' + a.at, a); ok(a.sees > 0.45, 'it sees you about half the time or more: ' + a.at, a); ok(a.clear > 1.5, 'never in the rock: ' + a.at, a); });
  },
  async lamps(b) {
    for (const q of ['low', 'medium']) {
      const p = await page(b, { q }); await p.evaluate(`(${ALONE})('villa')`);
      const r = await p.evaluate(() => {
        const t = __RP__, RP = t.RP, G = RP.G, P = G.player, L = RP.Lamps, gl = RP.R.renderer.getContext(), o = { on: [L.ready, L.U.value[3], L.lamps.length], ms: L.ms, at: {}, vis: {} };
        const AT = { hall: [-168, 28.5, 24.5], study: [-177, 23, 24.5], terrace: [-165, 48, 25], gate: [-137, 13, 25], garden: [-165, 11, 24], grove: [-146, -14, 20], outside: [-186, 22, 26] };
        for (const k in AT) { const [x, z, y] = AT[k]; put(x, z, y); o.at[k] = +L.at(x, P.pos.y + 1.1, z).toFixed(3); t.step(90); o.vis[k] = +P.vis.toFixed(2); }
        // how bright the picture is, somewhere in the house, looking along a yaw
        const see = (x, z, yaw) => { put(x, z, 24.5); P.yaw = RP.Cam.yaw = yaw; RP.Cam.pitch = 0; RP._noDraw = true; t.step(40); return () => { RP.B.stream(RP.R.camera); RP.R.draw(0); const w = gl.drawingBufferWidth, h = gl.drawingBufferHeight, d = new Uint8Array(w * h * 4); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, d); let n = 0; for (let i = 0; i < d.length; i += 4) n += d[i] + d[i + 1] + d[i + 2]; return n / (d.length / 4 * 3); }; };
        let look = see(-177, 23.5, 2.62); o.study = [look()]; L.set(false); o.study.push(look());
        look = see(-168, 27.5, 3.14); const sun = RP.R.sun.intensity; o.sun = [look()]; RP.R.sun.intensity = 0; o.sun.push(look()); RP.R.sun.intensity = sun; L.set(true); return o;
      });
      ok(r.on[0] && r.on[1] > 0 && r.on[2] > 20, q + ': the lamps are lit', r.on); ok(r.at.hall > 0.3 && r.at.study > 0.4 && r.at.terrace > 0.15 && r.at.gate > 0.15, q + ': in the rooms, on the terrace and at the gate', r.at);
      ok(r.at.garden < 0.03 && r.at.grove < 0.03 && r.at.outside < 0.05, q + ': not in the garden, the grove or behind the wall', r.at); ok(r.vis.garden < 0.65 && r.vis.grove < 0.65 && r.vis.hall > 0.95, q + ': the dark hides you, the lamplight does not', r.vis);
      ok(r.study[0] > r.study[1] * 1.4, q + ': the study is dark without them', r.study); if (q === 'low') ok(Math.abs(r.sun[0] - r.sun[1]) < 1.5, 'low: no sun through the walls of the hall', r.sun);
      await p.evaluate(`(${ALONE})('piazza')`); const d = await p.evaluate(() => { const RP = __RP__.RP; put(0, 14, 4); __RP__.step(60); return [RP.Lamps.U.value[3], RP.Lamps.at(-168, 25, 28.5), RP.G.player.vis]; }); ok(d[0] === 0 && d[1] === 0 && d[2] === 1, q + ': by day they are out', d); await p.context().close();
    }
  },
  async grass(b) {
    for (const [q, most] of [['low', 26000], ['medium', 260000]]) {
      const p = await page(b, { q }); await p.evaluate(`(${ALONE})('villa')`);
      const r = await p.evaluate(() => {
        const RP = __RP__.RP, GR = RP.Grass, A = GR.above, H = RP.B.land.hf, cam = RP.R.camera, o = {}, dot = (x, z) => A.d[Math.floor((z - H.z0) * 2) * A.w + Math.floor((x - H.x0) * 2)], tile = (x, z) => GR.grow[Math.floor((z - H.z0) / 2) * (H.nx - 1) + Math.floor((x - H.x0) / 2)];
        o.lawn = [dot(-165, 11), tile(-165, 11)]; o.floors = [['the hall', -165, 28], ['the terrace', -170, 50], ['the coast road', 116, 35]].map(f => [f[0], dot(f[1], f[2])]).filter(f => f[1] >= 64 && f[1] < 200);
        o.pool = tile(-146, 26); o.yard = RP.Kit.onPaved(-147, 13, 0); o.tris = []; for (const [x, z, y] of [[-165, 11, 21], [-160, 70, 24], [0, 14, 4]]) { cam.position.set(x, RP.W.ground(x, z, y + 2).y + 1.7, z); let top = 0; for (let a = 0; a < 8; a++) { cam.lookAt(x + Math.cos(a * 0.785) * 9, cam.position.y - 1.6, z + Math.sin(a * 0.785) * 9); GR.stream(cam); top = Math.max(top, GR.tris); } o.tris.push(top); }
        return o;
      });
      ok(r.lawn[0] === 128 && r.lawn[1] === 2, q + ': the garden is a lawn', r.lawn); ok(!r.floors.length, q + ': nothing grows on a floor', r.floors); ok(!r.pool && r.yard, q + ': or in the pool, or on the cobbles by the gate', [r.pool, r.yard]);
      ok(r.tris[0] > 1500 && Math.max(...r.tris) < most, q + ': blades near you, within the budget', r.tris); ok(r.tris[2] < r.tris[0] * 0.03, q + ': hardly any in the square', r.tris); await p.context().close();
    }
  },
  async crowd(b) {
    const p = await page(b); const all = [];
    for (const seed of [77, 154]) {
      await p.evaluate(`(${ALONE})('piazza', ${seed})`);
      all.push(await p.evaluate(() => {
        const t = __RP__, RP = t.RP, G = RP.G, W = RP.W, P = G.player; put(P.pos.x, P.pos.z, P.pos.y + 1); t.step(20); const cs = G.civilians.filter(c => c !== G.mission.contact), from = cs.map(c => c.pos.distanceTo(P.pos)), left = new Set(), ducked = new Set();
        for (let i = 0; i < 960; i++) { if (i < 540 && i % 40 === 0) RP.Combat.noise(P.pos, 60, 'shot', P); t.step(1); cs.forEach((c, k) => { if (c.state === 'duck') ducked.add(k); if (c.state === 'flee') left.add(k); }); }
        const near = cs.filter((c, k) => from[k] < 40); return { near: near.length, ducked: ducked.size, left: left.size, beside: near.filter(c => c.pos.distanceTo(P.pos) < 9).length, open: near.filter(c => c.pos.distanceTo(P.pos) < 45 && W.los(P.pos.x, P.pos.y + 1.6, P.pos.z, c.pos.x, c.pos.y + 0.6, c.pos.z)).length };
      }));
    }
    const sum = k => all.reduce((n, a) => n + a[k], 0); ok(sum('near') > 15 && sum('left') >= sum('near') && sum('ducked') >= sum('near'), 'everybody ducks, then gets away', all);
    ok(sum('beside') === 0, 'nobody is left beside whoever is shooting', all); ok(sum('open') <= sum('near') * 0.2, 'and nearly all of them out of sight', all);
  }
});
