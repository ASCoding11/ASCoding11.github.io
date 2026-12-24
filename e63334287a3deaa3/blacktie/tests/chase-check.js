/*
 * Agent 00X: the chase (pursuit.js, roadblock.js, heli.js, traffic.js, how cars are hurt). `node e63334287a3deaa3/blacktie/tests/chase-check.js [part]`.
 *   goon    the page closed at each of its checkpoints and opened again: Continue goes on there, and the next seconds run without an error
 *   crews   from the start: a saloon comes in time, somebody is at every wheel, none turns up before your eyes, and they stay with you
 *   hurt    every round that strikes a car counts; a grenade harms one; with its driver shot nobody steers it; shoved hard it goes over the parapet
 *   gone    you are suddenly out of your car, on foot, thrown, dead or started over, whatever a pursuer is doing just then
 *   marks   dents, scratches and tyre marks: a hit car gets its own bent shapes and gives them back, whatever happens to it
 *   blocks  both road blocks: through the barrier or into the two cars, and out on the other side; a round in the bottles clears the way
 *   heli    it waits beyond the tunnel and fires down the road; its gunner can be shot out of the door; it comes down in the end
 *   aboard  in and out of every kind of car from both doors and from behind, and of a launch from a pier and out of the water: nobody
 *           jumps, everybody ends in the seat or on their feet, doors shut; and killed, blown up or started over halfway through
 *   foot    the last leg: a retry leaves the men you dropped on the ground; every stair lane can be walked both ways; nobody gets stuck
 *   town    a bumped driver pulls over to the edge of the road; people jump out of your way; nobody strolls in the road
 *   touch   a thumb that leaves Go for the trigger, or to look round, keeps the car going; Brake ends it
 *   sky     the skies are the right way up when their pictures come after the ground's
 */
const { ok, page, run } = require('./lib');
// in the page: the same dice every time; the way into the Spider; a driver who keeps to a lane; a place on the road by metres along it (s) and out to the sea side (n)
const TOOLS = () => {
  const t = __RP__, M = RP.M; window.RND = Math.random;
  window.dice = seed => { let a = seed; Math.random = () => { a |= 0; a = a + 0x6D2B79F5 | 0; let q = Math.imul(a ^ a >>> 15, 1 | a); q = q + Math.imul(q ^ q >>> 7, 61 | q) ^ q; return ((q ^ q >>> 14) >>> 0) / 4294967296; }; };
  window.fresh = (seed, step) => { dice(seed); const R = RP.Run; R.cp = 0; R.cpPos = R.cpS = R.cpKit = null; t.move(0, 0); t.start('chase', step || 0); RP._noDraw = true; t.step(20); };
  window.getIn = () => { const p = RP.G.player, v = RP.Vehicles.list.find(c => c.type === 'spider' && !c.traffic && !c.dead); p.pos.set(v.pos.x + 1.6, v.pos.y, v.pos.z); t.step(45); p.state = 'move'; p.st = 1; RP.Vehicles.enter(p, v); t.step(60); return v; };
  window.road = () => RP.Pursuit.road(); window.along = o => road().where(o.pos, null, {});
  window.put = (v, s, n, sp) => { const q = road().at(s, n, {}); v.pos.set(q.x, RP.W.ground(q.x, q.z, q.y + 0.4, 0.4).y, q.z); v.yaw = q.h; v.v = sp || 0; v.kx = v.kz = v.kw = v.slip = 0; v._ri = null; RP.Vehicles.syncBox(v); };
  window.calm = () => { const G = RP.G; G.mission.def = Object.assign({}, G.mission.def, { steps: [{ text: '', check: () => false }] }); G.mission.step = 0; G.mission.reinforce = false; RP.Alert.enabled = false; RP.Heli.wait = 1e9; };
  // one moment at the wheel: as fast as the bends allow, at most cap (m/s), n metres to the sea side
  window.steer = (cap, n) => { const v = RP.G.player.vehicle; if (!v || v.dead) return t.move(0, 0); const R = road(), u = along(v), q = R.at(u.s + 6 + Math.abs(v.v) * 0.45, n, {}), e = M.wrap(Math.atan2(q.x - v.pos.x, q.z - v.pos.z) - v.yaw); let c = cap; for (let d = 0; d < 60; d += 6) { const b = R.up[R.idx(u.s + d)] * 0.72; c = Math.min(c, Math.sqrt(b * b + 12 * d)); }
    t.move(-M.clamp(e * 2.6, -1, 1), v.v < c - 0.5 ? 1 : v.v > c + 1 ? -M.clamp((v.v - c) / 5, 0.2, 1) : 0); };
};
const chase = async (b, o) => { const p = await page(b, o); await p.evaluate(TOOLS); return p; };

run({
  async goon(b) {
    const p = await chase(b), to = [[2, 434, 0], [3, 862, 0], [4, 1746, 0]];   // the checkpoint, and how far along the road the step before it ends
    for (const [cp, s] of to) {
      const was = await p.evaluate(([cp, s]) => { fresh(3, cp - 1); const v = getIn(), p = RP.G.player; p.godT = 1e9; put(v, s, 0.5, 9); for (let i = 0; i < 900 && RP.Run.cp !== cp; i++) { p.hp = 100; v.hp = 100; steer(9, 0.5); __RP__.step(1); } __RP__.move(0, 0); return { cp: RP.Run.cp, note: !!sessionStorage.getItem('blacktie:run') }; }, [cp, s]);
      ok(was.cp === cp && was.note, 'checkpoint ' + cp + ' is reached and noted', was);
      await p.reload(); await p.waitForFunction('window.__ready', null, { timeout: 90000 }); await p.evaluate(TOOLS);
      const r = await p.evaluate(() => { const g = document.getElementById('btnGoOn'); if (g.hidden) return { hidden: true }; g.click(); RP._noDraw = true; const G = RP.G; G.player.godT = 1e9; __RP__.step(20); let car = 0; if (G.mission.step < 4) { const v = RP.Vehicles.list.filter(c => !c.dead && !c.ty.water && !c.ai && !c.traffic).sort((a, b) => a.pos.distanceTo(G.player.pos) - b.pos.distanceTo(G.player.pos))[0]; car = v ? v.pos.distanceTo(G.player.pos) : -1; }
        for (let i = 0; i < 420; i++) { G.player.hp = 100; __RP__.step(1); } return { step: G.mission.step, car: Math.round(car), y: G.player.pos.y, over: G.over }; });
      ok(!r.hidden && r.step === cp && !r.over && r.car >= 0 && r.car < 40, 'Continue at checkpoint ' + cp + ' goes on, with a car near', r);
    }
  },

  async crews(b) {
    const p = await chase(b); const all = { near: 0, n: 0 };
    for (const seed of [5, 23]) {
      const r = await p.evaluate(seed => {
        fresh(seed); RP.settings.difficulty = 'normal'; const G = RP.G, P = G.player, PU = RP.Pursuit, o = { first: null, empty: 0, seen: [], near: 0, n: 0, cars: 0 }, known = new Set(), cam = RP.R.camera, h = new THREE.Vector3(); getIn(); const t0 = G.time; P.godT = 1e9;
        for (let i = 0; i < 60 * 48 && !G.over; i++) {
          P.hp = 100; if (P.vehicle) P.vehicle.hp = Math.max(60, P.vehicle.hp); steer(24, 1.4); __RP__.step(1); const L = PU.cars();
          L.forEach(c => { if (c.crew && !(c.crew.length && c.crew.every(g => g.alive))) o.empty++;
            if (known.has(c)) return; known.add(c); o.cars++; if (o.first == null) o.first = G.time - t0; h.copy(c.pos); h.y += 0.8; const d = h.distanceTo(cam.position); h.project(cam); if (d < 90 && h.z < 1 && Math.abs(h.x) < 0.95 && Math.abs(h.y) < 0.95 && RP.W.los(cam.position.x, cam.position.y, cam.position.z, c.pos.x, c.pos.y + 1, c.pos.z)) o.seen.push(Math.round(d)); });
          if (G.time - t0 > 14) { o.n++; if (L.some(c => c.pos.distanceTo(P.pos) < 45)) o.near++; }
        }
        __RP__.move(0, 0); return o; }, seed);
      ok(r.first != null && r.first < 14, 'the first saloon comes within 14 s', r.first); ok(!r.empty, 'somebody alive at every wheel', r.empty); ok(!r.seen.length, 'none turns up before your eyes', r.seen); ok(r.cars < 9, 'and not one after another', r.cars); all.near += r.near; all.n += r.n;
    }
    console.log('a pursuer within 45 m ' + Math.round(100 * all.near / all.n) + '% of the time'); ok(all.near > all.n * 0.45, 'they stay with you', [all.near, all.n]);
  },

  async marks(b) {
    const p = await chase(b);
    const r = await p.evaluate(() => {
      const t = __RP__, V = RP.Vehicles, MK = RP.Marks, o = {}, own = g => { let n = 0; g.traverse(m => { if (m.isMesh && m.geometry.userData.of) n++; }); return n; };
      const sound = g => { let bad = 0, far = 0; g.traverse(m => { const u = m.isMesh && m.geometry.userData; if (!u || !u.of) return; const P = m.geometry.attributes.position.array, N = m.geometry.attributes.normal.array, B = u.of.attributes.position.array; for (let i = 0; i < P.length; i += 3) { const l = Math.hypot(N[i], N[i + 1], N[i + 2]), d = Math.hypot(P[i] - B[i], P[i + 1] - B[i + 1], P[i + 2] - B[i + 2]); if (!(l > 0.8 && l < 1.02) || !(d < 9)) bad++;   // (a point where a door was cut out has a normal a little short of 1)
        far = Math.max(far, d); } }); return { bad, far: +far.toFixed(3) }; };
      const draw = n => { for (let i = 0; i < n; i++) { t.step(1); RP._noDraw = false; RP.R.draw(0.016); RP._noDraw = true; } }, mem = () => RP.R.renderer.info.memory.geometries;
      fresh(3); calm(); RP.Traffic.clear(); RP.Traffic.on = false; const v = getIn(), P = RP.G.player; P.godT = 1e9; put(v, 500, 1.5, 16); t.step(2); o.clean = own(v.g);
      // into an oncoming car
      const c = V.spawn('berlina', 0, 0, 0, '#15171a', 30); put(c, 524, 1.2, 0); for (let i = 0; i < 160 && !c.dents; i++) { steer(16, 1.2); t.step(1); } t.step(3);
      o.met = { you: (v.dents || []).length, it: (c.dents || []).length, own: [own(v.g), own(c.g)], shape: [sound(v.g), sound(c.g)], seat: !v.g.userData.seat.geometry.userData.of && !v.g.userData.wheel.geometry.userData.of }; draw(3); const m0 = MK.live;
      // its doors, dented, open and shut; forty more blows
      c.v = c.kx = c.kz = 0; RP.Aboard.swing(c, 1, true); RP.Aboard.swing(c, -1, true); draw(30); o.open = { own: own(c.g), shape: sound(c.g), up: MK.live - m0 }; RP.Aboard.swing(c, 1, false); RP.Aboard.swing(c, -1, false); draw(30); o.shut = MK.live - m0;
      for (let i = 0; i < 40; i++) { MK.hit(c, (i % 3 - 1) * 0.8, 0.5, (i % 7 - 3) * 0.6, i % 3 === 0 ? 1 : i % 3 === 2 ? -1 : 0, 0, i % 3 === 1 ? 1 : 0, { deep: 0.2, wide: 0.8, hurt: 0.8, long: 1 }); t.step(1); } draw(2); o.many = { n: c.dents.length, shape: sound(c.g), up: MK.live - m0 };
      // blown up with its doors open (no pane may stay in them, burnt black), then taken away
      const pane = c.g.userData.glass.material, panes = () => { let n = 0; c.g.traverse(m => { if (m.isMesh && m.material === pane) n++; }); return n; }, parts = () => { let n = 0; c.g.traverse(m => { if (m.isMesh) n++; }); return n; }, k0 = MK.live;
      RP.Aboard.swing(c, 1, true); RP.Aboard.swing(c, -1, true); draw(30); const pn = panes(), pt = parts(); V.blow(c); draw(20); o.burnt = { shape: sound(c.g), panes: [pn, panes()], parts: pt - parts() }; const m1 = mem(), k1 = MK.live - own(c.g); RP.Aboard.door(c, 1, 0); draw(2); V.remove(c); draw(2); o.gone = { own: own(c.g), less: m1 - mem(), left: MK.live - k1 };
      // a skid: marks on the road, never more than there is room for, gone with the next start
      put(v, 480, 0, 24); t.press('jump', true); for (let i = 0; i < 90; i++) { t.move(i % 60 < 30 ? 1 : -1, 1); t.step(1); } t.press('jump', false); const sk = RP.R.scene.children.find(m => m.name === 'tyres'), q = sk && sk.geometry; o.skid = q ? q.drawRange.count / 6 : 0;
      if (q) { const A = q.attributes.position.array; let off = 0; for (let i = 0; i < o.skid * 12; i += 3) off = Math.max(off, Math.abs(A[i + 1] - RP.W.ground(A[i], A[i + 2], A[i + 1] + 0.4, 0.4).y)); o.lie = +off.toFixed(3); for (let i = 0; i < 1500; i++) { t.move(i % 60 < 30 ? 1 : -1, 1); t.press('jump', i % 90 < 60); t.step(1); if (i % 120 === 0) put(v, 440 + i % 200, 0, 22); } o.room = q.drawRange.count <= q.index.count; }
      o.before = MK.live; fresh(4); draw(2); o.after = { marks: sk ? sk.visible : null, live: MK.live }; return o; });
    ok(!r.clean && r.met.you && r.met.it && r.met.own[0] >= 2 && r.met.own[1] >= 2 && r.met.seat, 'two cars that meet are both dented, the seats and the wheel are not', r.met);
    ok(r.met.shape.concat(r.open.shape, r.many.shape, r.burnt.shape).every(s => !s.bad && s.far < 0.55), 'no bent shape is broken, or bent too far', r);
    ok(r.open.own > r.met.own[1] && r.shut <= 0 && r.many.n <= 7 && r.many.up <= 0, 'a dented car still opens its doors, and no copies are left over from them or from more blows', r);
    ok(r.burnt.panes[0] === 3 && r.burnt.panes[1] === 0 && r.burnt.parts === 3, 'a car that burns out with its doors open has no glass left in them either', r.burnt);
    ok(!r.gone.own && r.gone.less >= 2 && r.gone.left === 0, 'a car that is taken away gives its own shapes back', r.gone);
    ok(r.skid > 12 && r.lie < 0.12 && r.room, 'a skid leaves marks, flat on the road, and never more than there is room for', { skid: r.skid, lie: r.lie, room: r.room });
    ok(r.after.marks === false && r.before > 0 && !r.after.live, 'starting over clears the road and gives every copy back', { before: r.before, after: r.after });
  },

  async gone(b) {
    const p = await chase(b);
    for (const how of ['out', 'thrown', 'dead', 'again']) {
      const r = await p.evaluate(how => {
        const o = { bad: [], roles: 0 }, t = __RP__, V = RP.Vehicles;
        for (const [role, ph] of [['tail', 0], ['side', 0], ['side', 1], ['side', 2], ['side', 3], ['front', 0], ['front', 1], ['bump', 0], ['spin', 0], ['wild', 0], ['halt', 0], ['leave', 0]]) {
          let at = 'start'; try {
            fresh(11); calm(); RP.Traffic.clear(); RP.Traffic.on = false; const v = getIn(), P = RP.G.player; P.godT = 1e9; put(v, 420, 1.2, 16); const c = RP.Pursuit.send(14); put(c, 416, -1.2, 16); for (let i = 0; i < 20; i++) { steer(16, 1.2); t.step(1); }
            Object.assign(c.ai, { role, ph, t: 0, phT: 0, len: 6, side: -1, hold: 1, lead: 10, wst: 0.5, off: 0.2 }); t.step(1); at = 'gone'; P.godT = P.graceT = 0;
            if (how === 'out') V.exit(P, true); else if (how === 'thrown') { P.hp = P.maxHp = 1e4; V.blow(v); } else if (how === 'dead') P.takeDamage(1e5, { from: null, region: 'torso' }); else { t.start('chase', 0); RP._noDraw = true; }
            for (let i = 0; i < (how === 'again' ? 60 : 420); i++) { RP.G.player.hp = how === 'dead' ? 0 : 1e4; t.step(1); } o.roles++;
          } catch (e) { o.bad.push([role, ph, at, String(e && e.message).slice(0, 90)]); }
        }
        return o; }, how);
      ok(!r.bad.length && r.roles === 12, { out: 'you jump out', thrown: 'your car blows up under you', dead: 'you are shot at the wheel', again: 'you start over' }[how] + ', whatever they are doing: the game goes on', r);
    }
  },

  async hurt(b) {
    const p = await chase(b), r = await p.evaluate(() => {
      const G = RP.G, V = RP.Vehicles, T = THREE, C = RP.Combat, o = {}; fresh(7, 2); const P = G.player, v = getIn(); calm(); RP.Pursuit.direct = () => {}; RP.RoadBlock.clear(); RP.Traffic.clear(); RP.Traffic.on = false; P.godT = 1e9;
      // the helicopter's rounds, one by one, on the bodywork (each round's own dust and sound cast rays too, and once wiped out what it had struck)
      const NOSE = { name: 'Nose gun', dmg: 10, range: [120, 260], minFrac: 0.7, snd: 'mg', cat: 'rifle' }, him = { heli: true, pos: new T.Vector3(), team: 'guard', alive: true }, on = v.box.onHit; let calls = 0; v.box.onHit = function () { calls++; return on.apply(this, arguments); };
      const round = (c, who, from, y, def) => { const to = new T.Vector3(c.pos.x, c.pos.y + y, c.pos.z).sub(from).normalize(); C.fire(who, from, to, def, { spread: 0, muzzle: from.clone() }); };
      put(v, 520, 0, 0); for (let k = 0; k < 6; k++) { round(v, him, new T.Vector3(v.pos.x + Math.sin(v.yaw) * 45, v.pos.y + 11, v.pos.z + Math.cos(v.yaw) * 45), 0.3 + k * 0.2, NOSE); __RP__.step(3); } o.rounds = calls;
      // a saloon ahead: a grenade beside it; then another, whose driver is shot
      const bring = (s, sp) => { RP.Pursuit.clear(); V.list.filter(c => c.ai).forEach(c => V.remove(c)); put(v, s - 60, 0, 0); const c = RP.Pursuit.send(14); put(c, s, 0.8, sp); c.ai.role = 'tail'; c.ai.dir = 1; return c; };
      let c = bring(520, 0); __RP__.step(4); const full = c.hp; C.explode(c.pos.clone().add(new T.Vector3(1.6, 0.4, 0)), 6, 130, P); o.blast = [Math.round(full), Math.round(c.hp)];
      c = bring(520, 20); __RP__.step(6); const g = c.crew.find(m => m.seat.drive); g.takeDamage(500, { from: P, dir: new T.Vector3(0, 0, 1), region: 'head', bullet: true }); __RP__.step(30); o.wild = [g.alive, c.crew ? c.crew.some(m => m.seat && m.seat.drive && m.alive) : false]; for (let i = 0; i < 600 && Math.abs(c.v) > 1.5 && !c.dead; i++) __RP__.step(1); o.end = [+c.v.toFixed(1), c.dead];
      // over the parapet: shoved hard at the cliff road's edge; a light shove leaves it on the road
      const shove = k => { const c = bring(940, 22), q = road().at(940, 0.8, {}); __RP__.step(4); c.ai.ramT = G.time; c.ai.ramK = 5; V.shove(c, -Math.cos(q.h) * k, Math.sin(q.h) * k); let over = false, low = 0; for (let i = 0; i < 480; i++) { if (i < 40) c.ai.ramT = G.time; __RP__.step(1); if (c.fly) over = true; low = Math.min(low, c.pos.y - q.y); } return [over, Math.round(low), !!(c.dead || c.gone || c.burnt)]; };
      o.hard = shove(14); o.soft = shove(2.5); return o; });
    ok(r.rounds === 6, 'six rounds, six hits on the car', r.rounds); ok(r.blast[1] < r.blast[0] - 30, 'a grenade harms a saloon', r.blast); ok(!r.wild[0] && !r.wild[1], 'with its driver shot nobody drives it', r.wild); ok(Math.abs(r.end[0]) < 3 || r.end[1], 'and it comes to a stop, or worse', r.end);
    ok(r.hard[0] && r.hard[1] < -10 && r.hard[2], 'a hard shove sends it over the parapet and down', r.hard); ok(!r.soft[0], 'a light one doesn’t', r.soft);
  },

  async blocks(b) {
    const p = await chase(b);
    for (const [which, lane, sp, gas] of [[0, 1.9, 21, 0], [0, 1.9, 21, 45], [1, -0.35, 21, 0], [1, 1.6, 21, 45]]) {
      const r = await p.evaluate(([which, lane, sp, gas]) => {
        fresh(5); const G = RP.G, P = G.player, v = getIn(); calm(); RP.Traffic.clear(); RP.Traffic.on = false; P.godT = 1e9; const B = RP.RoadBlock.list[which], o = { men: 0 }; put(v, B.def.from + 6, 0, 0); __RP__.step(30); o.built = B.state; put(v, B.def.s - 80, 1.2, sp); let shot = false;
        const up = B.men.length; for (let i = 0; i < 60 * 14 && !o.past; i++) { const d = B.def.s - along(v).s; steer(d > 0 ? sp : 14, d < 55 ? lane : 1); if (gas && !shot && d < gas) { shot = true; o.gas = !!B.gas; B.gas.box.onHit(null, null, { dmg: 60 }, P, 1); } __RP__.step(1); if (d < -30) o.past = +(i / 60).toFixed(1); }
        __RP__.move(0, 0); o.car = Math.round(v.hp); o.alive = P.alive && P.vehicle === v; o.up = up; o.down = B.men.filter(g => !g.alive).length; o.bar = !!B.bar; return o; }, [which, lane, sp, gas]);
      const name = 'road block ' + (which + 1) + (gas ? ', its bottles shot' : '');
      ok(r.built === 1 && r.up > 1, name + ' stands in time, with men behind it', r); ok(r.past && r.alive && r.car > 45, name + ' can be driven through', r); if (gas) ok(r.gas && r.down > 0, name + ': the blast drops somebody', r);
    }
  },

  async heli(b) {
    const p = await chase(b), r = await p.evaluate(() => {
      const G = RP.G, o = { states: {}, dust: [], hurt: 0 }; fresh(11, 1); const P = G.player, v = getIn(), F = RP.FX, st = F.strafe; RP.Traffic.clear(); RP.Traffic.on = false; RP.Pursuit.direct = () => {}; const td = P.takeDamage; P.takeDamage = function (a, i) { if (i && i.from && i.from.heli) o.hurt++; td.call(P, a, i); };
      // through the first tunnel: it waits outside, then walks its fire down the road, starting well ahead of you
      F.strafe = function (x, y, z) { o.dust.push(Math.round(Math.hypot(x - P.pos.x, z - P.pos.z))); return st.apply(this, arguments); }; put(v, 262, 1, 20); for (let i = 0; i < 60 * 14; i++) { P.hp = P.armour = 100; v.hp = 100; steer(23, 1); __RP__.step(1); const h = RP.Heli.h; if (h) o.states[h.state] = (o.states[h.state] || 0) + 1; }
      F.strafe = st; __RP__.move(0, 0); if (P.vehicle) RP.Vehicles.exit(P); __RP__.step(60); const q = road().at(456, 4, {}); P.pos.set(q.x, RP.W.ground(q.x, q.z, q.y + 1).y, q.z); P.fallStart = P.pos.y;
      // on foot it circles; its gunner is a man like any other; then the machine itself
      let h = RP.Heli.h; for (let i = 0; i < 1500 && !(h && h.state === 'orbit'); i++) { P.hp = 100; RP.Alert.seen(P.pos); __RP__.step(1); h = RP.Heli.h; } o.circles = !!h && h.state === 'orbit'; if (!h) return o; __RP__.step(60);
      const hit = (at, dmg) => { const c = P.actor.chest(new THREE.Vector3()), d = at.clone().sub(c).normalize(); h.ent.takeDamage(dmg, { from: P, dir: d, point: at, region: 'torso', bullet: true }); }; o.man = !!h.man; for (let i = 0; i < 12 && h.man; i++) hit(h.man.chest(new THREE.Vector3()), 20); o.gone = !h.man; o.flies = h.state !== 'down' && h.hp > h.maxHp * 0.5;
      let fell = 0; RP.on('heliDown', () => fell++); for (let i = 0; i < 40 && h.state !== 'down'; i++) hit(h.pos.clone(), 25); o.down = h.state; for (let i = 0; i < 900 && RP.Heli.h === h; i++) { P.hp = 100; __RP__.step(1); } o.over = RP.Heli.h !== h; o.fell = fell; return o; });
    ok(r.states.meet > 0 && r.states.run > 30, 'it waits beyond the tunnel, then opens fire', r.states); ok(r.dust.length > 8 && Math.max(...r.dust.slice(0, 3)) > 28, 'its line of dust starts well ahead of you', r.dust.slice(0, 12));
    ok(r.circles, 'on foot it circles you', r); ok(r.man && r.gone && r.flies, 'the gunner can be shot out of the door, and it flies on', [r.man, r.gone, r.flies]); ok(r.down === 'down' && r.over && r.fell === 1, 'enough rounds bring it down', [r.down, r.over, r.fell]);
  },

  async aboard(b) {
    const p = await chase(b);
    await p.evaluate(() => {
      const t = __RP__, V = RP.Vehicles, AB = RP.Aboard, v3 = () => new THREE.Vector3();
      window.empty = seed => { fresh(seed); calm(); RP.Traffic.clear(); RP.Traffic.on = false; RP.G.guards.forEach(g => { g.alive = false; g.ghost = true; g.actor.setVisible(false); }); RP.G.player.godT = 1e9; return RP.G.player; };
      window.beside = (v, side) => { const P = RP.G.player, c = Math.cos(v.yaw), s = Math.sin(v.yaw), lx = side === 2 ? 0.3 : side * 1.9, lz = side === 2 ? -3 : -0.9; P.pos.set(v.pos.x + lx * c + lz * s, v.pos.y, v.pos.z - lx * s + lz * c); P.yaw = v.yaw; t.step(40); P.state = 'move'; P.st = 1; };
      // from now until his hands are free: how long that took, the widest step of his hips in one frame, against the car
      window.follow = (v, most) => { const P = RP.G.player, a = P.actor, o = { n: 0, step: 0 }, q = v3(), w = v3(); a.root.updateMatrixWorld(true); a.pelvis(w); for (; o.n < most && (a.way || P.busyT > RP.G.time); o.n++) { t.step(1); a.root.updateMatrixWorld(true); a.pelvis(q); o.step = Math.max(o.step, q.distanceTo(w)); w.copy(q); } o.way = !!a.way; return o; };
      window.hips = () => { const a = RP.G.player.actor, q = v3(); a.root.updateMatrixWorld(true); return a.pelvis(q); };
      window.up = () => { const a = RP.G.player.actor, h = v3(); a.root.updateMatrixWorld(true); a.head(h); return h.y - RP.G.player.pos.y; };
    });
    for (const [type, sides] of [['spider', [1, -1, 2]], ['city', [1, -1]], ['berlina', [1, -1]]]) for (const side of sides) {
      const r = await p.evaluate(([type, side]) => {
        const P = empty(9), t = __RP__, V = RP.Vehicles, AB = RP.Aboard, v = V.spawn(type, 455, 27, 1.35, '#556677', 34), o = {}; beside(v, side); const ok = V.enter(P, v), a = P.actor, sd = a.way ? a.way.side : 0; o.in = follow(v, 150); const q = hips().clone(); t.step(60); o.in.settle = q.distanceTo(hips()); o.sat = ok && P.vehicle === v && a.fullName === 'sitIdle'; o.shutIn = AB.openness(v, 1) + AB.openness(v, -1);
        V.exit(P, true); o.out = follow(v, 150); t.step(70); o.y = Math.abs(P.pos.y - RP.W.ground(P.pos.x, P.pos.z, P.pos.y + 0.5, 0.4).y); o.head = up(); o.shutOut = AB.openness(v, 1) + AB.openness(v, -1); o.state = P.state; o.gun = !a.held || a.held.visible; o.d = Math.hypot(P.pos.x - v.pos.x, P.pos.z - v.pos.z); V.remove(v); return Object.assign(o, { sd }); }, [type, side]);
      ok(r.sat && !r.in.way && r.in.n > 20 && r.in.n < 100 && r.in.step < 0.2 && r.in.settle < 0.12 && !r.shutIn, type + ', from ' + (side === 2 ? 'behind' : side > 0 ? 'the left' : 'the right') + ': in', r);
      ok(r.state === 'move' && !r.out.way && r.out.n < 100 && r.out.step < 0.2 && r.y < 0.1 && r.head > 1.4 && !r.shutOut && r.gun && r.d > 0.9 && r.d < 3.5, '... and out again', r);
    }
    const w = await p.evaluate(() => {   // the launch at the second town's pier: down into it, up onto the pier again; then out of the water
      const P = empty(9), t = __RP__, V = RP.Vehicles, v = V.list.filter(c => c.ty.water).sort((a, b) => Math.abs(a.pos.x - 1361) - Math.abs(b.pos.x - 1361))[0], c = Math.cos(v.yaw), s = Math.sin(v.yaw), at = (lx, lz) => { P.pos.x = v.pos.x + lx * c + lz * s; P.pos.z = v.pos.z - lx * s + lz * c; }, o = {};
      at(1.75, -0.2); P.pos.y = RP.W.ground(P.pos.x, P.pos.z, 4, 0.3).y; o.pier = P.pos.y; P.yaw = v.yaw; t.step(40); P.state = 'move'; P.st = 1; o.ok = V.enter(P, v); o.how = P.actor.way && P.actor.way.how; o.in = follow(v, 200); t.step(30); o.sat = P.vehicle === v; V.exit(P, false); o.out = follow(v, 200); for (let i = 0; i < 160 && (i < 20 || P.state !== 'move'); i++) t.step(1); t.step(30); o.up = P.pos.y; o.state = P.state;
      at(-1.6, -0.3); P.pos.y = -1.32; P.state = 'swim'; P.st = 0; t.step(60); P.state = 'move'; P.st = 1; o.ok2 = V.enter(P, v); o.how2 = P.actor.way && P.actor.way.how; o.in2 = follow(v, 200); t.step(30); o.sat2 = P.vehicle === v && P.actor.fullName === 'sitIdle'; return o; });
    ok(w.ok && w.how === 'leap' && w.sat && !w.in.way && w.in.step < 0.25, 'from the pier down into the launch', w); ok(w.state === 'move' && Math.abs(w.up - w.pier) < 0.15, '... and up onto the pier again', w); ok(w.ok2 && w.how2 === 'haul' && w.sat2 && !w.in2.way, 'out of the water into the launch', w);
    // cut short: n steps into it
    for (const [what, n] of [['killed', 14], ['blast', 20], ['blown', 24], ['again', 16], ['out', 12], ['floored', 10]]) {
      const r = await p.evaluate(([what, n]) => {
        let P = empty(9); const t = __RP__, V = RP.Vehicles, v = V.spawn('berlina', 455, 27, 1.35, '#556677', 34), o = {}; beside(v, 1); V.enter(P, v); if (what === 'out' || what === 'floored') { t.step(90); V.exit(P, false); } t.step(n); o.mid = !!P.actor.way; P.godT = 0; P.graceT = 0; const at = v.pos.clone(); at.x += 2.6; at.y += 0.4;
        if (what === 'killed') P.takeDamage(1e4, { from: null, region: 'torso', dir: at.clone().sub(P.pos).normalize() }); else if (what === 'blast') { P.hp = P.maxHp = 1e3; RP.Combat.explode(at, 6, 60, null); } else if (what === 'blown') { P.hp = P.maxHp = 1e4; V.blow(v); } else if (what === 'again') { t.start('chase', 0); RP._noDraw = true; calm(); P = RP.G.player; } else { P.hp = P.maxHp = 1e4; RP.Combat.explode(at, 6, 60, null); }
        t.step(what === 'killed' ? 100 : 420); o.way = !!P.actor.way; o.state = P.state; o.head = up(); o.alive = P.alive; o.in = P.vehicle === v; o.busy = P.busyT > RP.G.time; o.gun = P.actor.held ? P.actor.held.visible : null; o.seen = P.actor.root.visible; o.name = P.actor.fullName; return o; }, [what, n]);
      ok(r.mid && !r.way && r.seen && !r.busy && (what === 'killed' ? !r.alive : what === 'blast' ? r.alive && r.in && r.name === 'sitIdle' : r.alive && !r.in && r.state === 'move' && r.head > 1.4 && r.gun !== false && !r.name), { killed: 'killed while getting in', blast: 'a grenade beside the car meanwhile: they are in it all the same', blown: 'the car goes up meanwhile: thrown out, and up again', again: 'started over meanwhile', out: 'a blast while getting out: up again', floored: 'the same a moment earlier' }[what], r);
    }
    const c = await p.evaluate(() => {   // a crew gets out where you have stopped; a door left open slams once the car drives off
      const P = empty(9), t = __RP__, V = RP.Vehicles, AB = RP.Aboard, o = {}; RP.G.mission.vehicles = null; const m = getIn(); put(m, 430, 1.2, 0); P.godT = 1e9; const v = RP.Pursuit.send(30), men = v.crew.slice(); put(v, 412, 1.2, 0); for (let i = 0; i < 900 && men.some(g => g.seat || g.outT > 0); i++) { m.v = 0; m.hp = 100; t.step(1); } t.step(20); o.t = men.map(g => +(g.outT || 0).toFixed(2)); o.on = men.map(g => +(g.pos.y - RP.W.ground(g.pos.x, g.pos.z, g.pos.y + 0.5, 0.4).y).toFixed(2)); o.men = men.map(g => g.alive && !g.actor.way && g.actor.root.visible && (!g.model || g.model.visible)); o.doors = AB.openness(v, 1) + AB.openness(v, -1); v.v = 9; for (let i = 0; i < 60; i++) { v.v = 9; t.step(1); } o.shut = AB.openness(v, 1) + AB.openness(v, -1); return o; });
    ok(c.men.length === 2 && c.men.every(Boolean) && c.on.every(y => Math.abs(y) < 0.12), 'a crew gets out and stands in the road', c); ok(c.doors > 0.5 && !c.shut, 'their doors stay open, and fall shut when the car moves off', c);
  },

  async foot(b) {
    const p = await chase(b), r = await p.evaluate(() => {
      const G = RP.G, W = RP.W, o = {}; fresh(9, 3); const q = road().at(1746, 0.5, {}); getIn(); put(G.player.vehicle, 1748, 0.5, 5); G.player.godT = 1e9; for (let i = 0; i < 600 && RP.Run.cp !== 4; i++) { G.player.hp = 100; steer(6, 0.5); __RP__.step(1); } __RP__.move(0, 0);
      // three of the six posted men fall; then you do. After the retry those three stay down
      const post = G.guards.filter(g => g.no != null && !g.ghost); o.posted = post.length; o.cp = RP.Run.cp; post.slice(0, 3).forEach(g => RP.AI.kill(g, { from: G.player })); const no = post.slice(0, 3).map(g => g.no); RP.Run.cpS.down = RP.Run.cpS.down.concat(no); __RP__.start('chase', RP.Run.cp); __RP__.step(30);
      const after = G.guards.filter(g => g.no != null); o.again = [G.mission.step, after.filter(g => g.alive && !g.ghost).length, no.every(n => !after.some(g => g.no === n && g.alive && !g.ghost))]; return o; });
    ok(r.cp === 4 && r.posted === 6, 'six men are posted on the way to the pier', r); ok(r.again[0] === 4 && r.again[1] === 3 && r.again[2], 'a retry leaves the ones you dropped on the ground', r.again);
    // every stair lane from end to end, both ways, as a body moves (up steps of .42 m)
    const src = await (await p.request.get(p.url().replace(/\?.*/, '') + 'js/maps/amalfi.js')).text(), lanes = src.split('\n').filter(l => /steps: true/.test(l) && /pts: \[\[/.test(l)).map(l => ({ auto: /auto: true/.test(l), P: JSON.parse(l.match(/pts: (\[\[.*?\]\])/)[1]) }));   // (auto: it lies on the slope as it is, its points have no height)
    const stuck = await p.evaluate(lanes => { const W = RP.W, bad = []; lanes.forEach(({ auto, P }) => { [P, P.slice().reverse()].forEach((Q, way) => {
      const p = { x: Q[0][0], z: Q[0][1], y: 0 }; p.y = W.ground(p.x, p.z, (auto ? W.terrainH(p.x, p.z) : Q[0][2]) + 1, 0.5).y; let no = false; for (let k = 1; k < Q.length && !no; k++) { let last = 1e9, still = 0; for (let i = 0; i < 2000; i++) { const dx = Q[k][0] - p.x, dz = Q[k][1] - p.z, d = Math.hypot(dx, dz); if (d < 0.25) break; const st = Math.min(0.08, d); W.move(p, dx / d * st, dz / d * st, 0.32, 1.7, 0.42); const g = W.ground(p.x, p.z, p.y, 0.42).y; p.y = g > p.y - 0.6 ? g : Math.max(g, p.y - 0.12); still = d > last - 0.005 ? still + 1 : 0; last = d; if (still > 60) { no = true; bad.push([way ? 'back' : 'there', Q[0], [p.x, p.y, p.z].map(v => +v.toFixed(1))]); break; } } } }); }); return { n: lanes.length, bad }; }, lanes);
    console.log(stuck.n + ' stair lanes'); ok(stuck.n > 8 && !stuck.bad.length, 'every stair lane can be walked both ways', stuck.bad);
    // people sent between places all over the second town
    const w = await p.evaluate(() => { const W = RP.W, N = W.nav, o = { walked: 0, stuck: [] }; dice(12345); RP.G.guards.forEach(g => { g.alive = false; g.ghost = true; }); RP.G.ents.length = 0; W.navWarm(1e9); const rnd = Math.random;
      for (let i = 0; i < 110; i++) { let x, z, x2, z2, good = false; for (let k = 0; k < 200 && !good; k++) { x = 1345 + rnd() * 155; z = -115 + rnd() * 145; const an = rnd() * 6.28, d = 8 + rnd() * 34; x2 = x + Math.cos(an) * d; z2 = z + Math.sin(an) * d; const c = W.navCell(x, z), e = W.navCell(x2, z2); good = c >= 0 && e >= 0 && N.ok[c] && N.ok[e] && (N.boxy[c] || N.boxy[e]); } if (!good) continue;
        const c = W.navCell(x, z), way = W.path(x, z, x2, z2, 6000, N.h[c]); if (!way) continue; let len = 0; for (let j = 1; j < way.length; j++) len += Math.hypot(way[j].x - way[j - 1].x, way[j].z - way[j - 1].z);
        const e = { pos: new THREE.Vector3(x, N.h[c], z), yaw: 0, radius: 0.32, speed: 0, path: null, pathI: 0, pathT: 0, repath: 0, stuckT: 0, moveYaw: 0 }, T = (len / 2.9 + 6) * 60; let t = 0, st = 0; for (; t < T; t++) { const d = RP.AI.goTo(e, x2, z2, 1 / 60); RP.AI.moveBody(e, d.dx, d.dz, 2.9, 1 / 60, true); RP.G.time += 1 / 60; st = Math.max(st, e.stuckT); if (Math.hypot(e.pos.x - x2, e.pos.z - z2) < 0.9) break; }
        o.walked++; if (st > 1.5 || t >= T) o.stuck.push([x, z, x2, z2, st].map(v => +v.toFixed(1))); } return o; });
    console.log(w.walked + ' walks through the second town'); ok(w.walked > 50 && w.stuck.length <= 1, 'nobody gets stuck on the way', w.stuck);
  },

  async town(b) {
    const p = await chase(b), r = await p.evaluate(() => {
      const G = RP.G, V = RP.Vehicles, TR = RP.Traffic, P = G.player, o = { pulled: [], street: [] }; fresh(31); const road0 = road();
      // nobody strolls or chats where you drive off
      G.civilians.forEach(c => { const u = road0.where(c.pos, null, {}); if (u.s > -40 && Math.abs(u.dy) < 2 && Math.abs(u.n) < 2.6) o.street.push([c.state, Math.round(c.pos.x), Math.round(c.pos.z)]); });
      const v = getIn(); calm(); const pl = G.player; pl.godT = 1e9;
      for (let k = 0; k < 5; k++) { put(v, 130 + k * 150, 0, 0); let c = null; for (let i = 0; i < 40 && !c; i++) { __RP__.step(20); c = TR.list.filter(q => !q.traffic.panic && q.v > 5).sort((a, b) => a.pos.distanceTo(pl.pos) - b.pos.distanceTo(pl.pos))[0]; } if (!c) continue;
        v.pos.set(c.pos.x - Math.sin(c.yaw) * 7, c.pos.y, c.pos.z - Math.cos(c.yaw) * 7); v.yaw = c.yaw; v.v = 20; v.kx = v.kz = v.kw = 0; v.hp = 100; const at0 = c.hp; TR.hit(c, v.pos.clone()); __RP__.move(0, 0); for (let i = 0; i < 60 * 6; i++) { pl.hp = v.hp = 100; v.v = v.vy = 0; v.pos.y = c.pos.y + 40; __RP__.step(1); }   // (you hang over the road meanwhile, out of everybody's way)
        o.pulled.push(+along(c).n.toFixed(1)); }
      return o; });
    ok(!r.street.length, 'nobody strolls in the road', r.street); ok(r.pulled.length > 2 && r.pulled.filter(n => Math.abs(n) > 1.7).length >= r.pulled.length - 1, 'a driver who has had enough stops at the edge of the road', r.pulled);
  },

  async touch(b) {
    const p = await chase(b, { touch: true, w: 844, h: 390 }), r = await p.evaluate(() => {
      const t = __RP__; fresh(4); const v = getIn(), o = {}; calm(); RP._fakeMove = null; RP.Traffic.clear(); RP.Traffic.on = false; const by = s => document.querySelector(s), go = by('#tGo'), stop = by('#tStop'), trig = by('#touch [data-act="fire"]');
      const tap = (el, kind, id, x, y) => { const q = el.getBoundingClientRect(), T = new Touch({ identifier: id, target: el, clientX: x == null ? q.x + q.width / 2 : x, clientY: y == null ? q.y + q.height / 2 : y }), on = kind !== 'touchend'; el.dispatchEvent(new TouchEvent(kind, { bubbles: true, cancelable: true, touches: on ? [T] : [], targetTouches: on ? [T] : [], changedTouches: [T] })); };
      const gas = () => +RP.In.move.y.toFixed(1), off = () => { put(v, 480, 1.5, 0); tap(go, 'touchstart', 1); t.step(150); o.go = gas(); tap(go, 'touchend', 1); };
      off(); t.step(6); tap(trig, 'touchstart', 2); t.step(60); o.fire = [gas(), go.classList.contains('lit')]; tap(trig, 'touchend', 2); t.step(60); o.none = gas();
      off(); const X = innerWidth * 0.6, Y = innerHeight * 0.35, pad = document.elementFromPoint(X, Y); tap(pad, 'touchstart', 3, X, Y); for (let i = 0; i < 40; i++) { tap(pad, 'touchmove', 3, X + i, Y); t.step(1); } o.look = gas(); tap(stop, 'touchstart', 4); t.step(20); o.brake = gas(); tap(stop, 'touchend', 4); t.step(20); o.after = gas(); tap(pad, 'touchend', 3, X + 40, Y);
      off(); t.step(60); tap(trig, 'touchstart', 2); t.step(20); o.late = gas(); tap(trig, 'touchend', 2); return o; });
    ok(r.go === 1 && r.fire[0] === 1 && r.fire[1], 'shooting keeps the throttle down, and Go stays lit', r); ok(r.look === 1, 'so does looking round', r); ok(r.none === 0 && r.late === 0, 'nothing touched: the car rolls', r); ok(r.brake === -1 && r.after === 0, 'Brake ends it', r);
  },

  async sky(b) {
    // the sky's pictures held back until the ground's scans are coming in: once, a scan left its own upload settings behind and the sky came out upside down
    const c = await b.newContext({ viewport: { width: 480, height: 300 } }), q = await page(b), at = q.url(); await q.close(); let a = 0, n = 0;
    for (const id of ['chase', 'free', 'villa']) {
      const p = await c.newPage(); a = n = 0; await p.route('**/assets/sky/**', async r => { const k = a++; await new Promise(f => setTimeout(f, 6000 + k * 1500)); r.continue().catch(() => {}); }); await p.route('**/assets/tex/**', async r => { const k = n++; await new Promise(f => setTimeout(f, 5000 + k * 320)); r.continue().catch(() => {}); }); await p.route(u => u.host !== new URL(at).host, r => r.abort());
      await p.goto(at, { waitUntil: 'commit' }); await p.waitForFunction('window.__ready', null, { timeout: 120000 });
      const r = await p.evaluate(id => { __RP__.start(id); __RP__.step(2); const R = RP.R, c = R.camera, gl = R.renderer.getContext(); const lum = pitch => { c.position.set(600, 300, 400); c.up.set(0, 1, 0); c.lookAt(601, 300 + Math.tan(pitch), 400.4); c.fov = 6; c.updateProjectionMatrix(); c.updateMatrixWorld(true); RP.Sky.dome.position.copy(c.position); R.renderer.setRenderTarget(null); R.renderer.render(R.scene, c);
        const px = new Uint8Array(256); gl.readPixels(gl.drawingBufferWidth / 2 - 4, gl.drawingBufferHeight / 2 - 4, 8, 8, gl.RGBA, gl.UNSIGNED_BYTE, px); let s = 0; for (let i = 0; i < 64; i++) s += (px[i * 4] + px[i * 4 + 1] + px[i * 4 + 2]) / 192; return Math.round(s); }; return [lum(0.12), lum(1.4)]; }, id);
      ok(id === 'villa' ? r[1] > r[0] + 20 : r[0] > r[1] + 20, 'the sky of ' + id + ' is the right way up (bright ' + (id === 'villa' ? 'overhead' : 'low down') + ')', r); await p.close();
    }
  }
});
