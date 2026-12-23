/* Slickwater mission check. Usage: BASE=http://localhost:8817 node tests/mission-check.js
   Walks Borrowed Time and Lunch Rush with fake player, vehicles and heat (installed in the page, never in game files),
   checks the fail paths, then loads ?only=mission with no fakes and the full game, and takes two screenshots into
   /tmp/mission-agent/. Exits 1 on any failure. */
const { chromium } = require('/opt/node-tools/node_modules/playwright');
const BASE = process.env.BASE || 'http://localhost:8817';
const URL = BASE + '/e63334287a3deaa3/slickwater/?test&manual&';
const OUT = process.env.OUT || '/tmp/mission-agent';
let failures = 0;
const ok = (cond, what) => { console.log((cond ? 'ok   ' : 'FAIL ') + what); if (!cond) failures++; };

async function open(b, q, fresh) {
  const p = await b.newPage({ viewport: { width: 960, height: 600 } }); const errs = [];
  p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); }); p.on('pageerror', (e) => errs.push(String(e)));
  await p.addInitScript((fresh) => { try { localStorage.setItem('slickwater:preview', '1'); if (fresh) localStorage.removeItem('slickwater:save'); } catch (e) {} }, fresh);
  await p.goto(URL + q); await p.waitForFunction('window.__ready', null, { timeout: 30000 });
  return { p, errs: () => errs.filter((e) => !/fonts|ERR_|404/.test(e)) };
}

(async () => {
  const fs = require('fs'); fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });

  // ---------- 1. with fakes
  const A = await open(b, 'only=mission,missions', true), p = A.p;
  await p.evaluate(() => {
    const SW = window.SW, V = THREE.Vector3;
    const L = window.__log = { ev: [], sup: [], removed: [] };
    SW.player = { pos: new V(SW.city.start.x, 0, SW.city.start.z), yaw: 0, vel: new V(), mode: 'foot', vehicle: null, health: 100, cash: 0 };
    SW.vehicles = { list: [], spawn(type, x, z, yaw, o) { const v = Object.assign({ id: this.list.length, type, pos: new V(x, 0, z), yaw, vel: new V(), speed: 0 }, o); this.list.push(v); return v; },
      remove(v) { const i = this.list.indexOf(v); if (i >= 0) this.list.splice(i, 1); L.removed.push(v.type); } };
    SW.heat = { level: 0, sup: false, suppress(on) { this.sup = on; L.sup.push(on); }, add(n) { this.level += n; }, clear() { this.level = 0; } };
    ['mission:start', 'mission:objective', 'mission:phase', 'mission:done', 'mission:fail', 'mission:say', 'cash'].forEach((n) =>
      SW.on(n, (a, b) => L.ev.push([n, a && a.id !== undefined ? a.id : a, n === 'mission:done' ? b : (b && b.text !== undefined ? b.text : b)])));
    window.T = {
      M: SW.mission, P: SW.player, H: SW.heat,
      go(x, z, mode, veh) { const P = SW.player; P.pos.x = x; P.pos.z = z; P.mode = mode || 'foot'; P.vehicle = veh || null; if (veh) { veh.pos.x = x; veh.pos.z = z; } },
      markers() { return SW.R.scene.getObjectByName('missions').children.filter((c) => c.type === 'Group' && c.visible).map((c) => [Math.round(c.position.x), Math.round(c.position.z)]); },
      phases(id) { return L.ev.filter((e) => e[0] === 'mission:phase' && e[1] === id).map((e) => e[2]); },
      count(n, id) { return L.ev.filter((e) => e[0] === n && (!id || e[1] === id)).length; },
      // walk into a start ring: from outside (to arm it), then stop inside
      enter(place) { const pl = SW.city.places[place]; this.go(pl.x + 30, pl.z); __sw.step(2); this.go(pl.x + 1, pl.z); __sw.step(60); }
    };
    __sw.start(); __sw.step(5);
  });
  const ev = (f) => p.evaluate(f);

  let r = await ev(() => ({ av: T.M.available().map((d) => d.id), list: SW.missions.list.map((d) => d.id), lunch: T.M.start('lunch-rush'), active: T.M.active, markers: T.markers(), pier: [SW.city.places.pier.x, SW.city.places.pier.z] }));
  ok(r.list.join() === 'borrowed-time,lunch-rush,wedding-cake,slow-tail,golden-gull,shopping-list,keep-it-running,evidence', 'all eight jobs registered, in the order of DESIGN.md: ' + r.list);
  ok(r.av.join() === 'borrowed-time', 'only Borrowed Time is available at first');
  ok(r.lunch === false && r.active === null, 'Lunch Rush cannot start before Borrowed Time is done');
  ok(r.markers.length === 1 && Math.abs(r.markers[0][0] - r.pier[0]) < 1, 'one start marker, at the pier ' + JSON.stringify(r.markers));

  // no auto-start while moving; start when stopped
  r = await ev(() => { const pl = SW.city.places.pier; T.go(pl.x + 30, pl.z); __sw.step(2); T.go(pl.x + 1, pl.z); T.P.vel.set(5, 0, 0); __sw.step(90); const moving = !!T.M.active; T.P.vel.set(0, 0, 0); __sw.step(60);
    return { moving, active: T.M.active && T.M.active.id, phase: T.M.phase, obj: T.M.objective, cars: SW.vehicles.list.map((v) => v.type) }; });
  ok(!r.moving, 'moving through the ring does not start a mission');
  ok(r.active === 'borrowed-time' && r.phase === 'walk', 'stopping in the ring starts Borrowed Time, phase walk');
  ok(r.cars.join() === 'coupe' && r.obj && r.obj.x != null, 'coupe spawned, objective at it: ' + (r.obj && r.obj.text));

  // screenshot of the objective beacon (no city in only=mission: sky and the marker meshes)
  await ev(() => { const o = T.M.objective, c = SW.R.camera; c.position.set(o.x - 45, 14, o.z - 45); c.lookAt(o.x, 10, o.z); __sw.step(1); });
  await p.screenshot({ path: OUT + '/beacon.png' });

  // ---- run 1: abandon the coupe
  r = await ev(() => { const car = SW.vehicles.list[0]; T.go(car.pos.x + 1, car.pos.z); __sw.step(2); const supNear = T.H.sup;
    T.go(car.pos.x, car.pos.z, 'car', car); __sw.step(2); const ph1 = T.M.phase;
    T.go(car.pos.x + 20, car.pos.z, 'car', car); __sw.step(2); const ph2 = T.M.phase, heat = T.H.level, sup = T.H.sup;
    T.go(car.pos.x + 200, car.pos.z + 50, 'foot'); __sw.step(30); const away = T.M.ctx.state.away;
    T.M.ctx.state.away = 29.95; __sw.step(10);
    return { supNear, ph1, ph2, heat, sup, away, active: T.M.active, phase: T.M.phase, cars: SW.vehicles.list.length, supNow: T.H.sup, markers: T.markers(), fail: __log.ev.filter((e) => e[0] === 'mission:fail').map((e) => e[2]) }; });
  ok(r.supNear === true, 'crimes suppressed right by the coupe while taking it');
  ok(r.ph1 === 'pullout' && r.ph2 === 'lose' && r.heat === 1 && r.sup === false, 'getting in -> pullout; pulling out tips off the patrol (heat 1, suppression off) -> lose');
  ok(r.away > 0.4, 'away timer counts while far from the coupe');
  ok(r.active === null && r.phase === 'failed' && r.fail[0] === 'You left the car behind', 'abandoning the coupe fails: ' + r.fail[0]);
  ok(r.cars === 0 && r.supNow === false && r.markers.length === 1, 'coupe removed, suppression off, marker back');

  // ---- run 2: caught during the mission
  r = await ev(() => { T.H.level = 0; T.enter('pier'); const a = T.M.active && T.M.active.id; SW.game.end('caught'); const st = SW.state; SW.game.respawn(); __sw.step(2);
    return { a, st, active: T.M.active, fail: __log.ev.filter((e) => e[0] === 'mission:fail').map((e) => e[2]), cars: SW.vehicles.list.length, sup: T.H.sup, markers: T.markers() }; });
  ok(r.a === 'borrowed-time' && r.st === 'caught' && r.active === null && r.fail[1] === 'The Harbor Patrol caught you', 'caught during a mission fails it: ' + r.fail[1]);
  ok(r.cars === 0 && r.sup === false && r.markers.length === 1, 'after caught: cars removed, suppression off, marker back');

  // ---- run 3: knocked out
  r = await ev(() => { T.enter('pier'); SW.game.end('down'); SW.game.respawn(); __sw.step(2); return { active: T.M.active, fail: __log.ev.filter((e) => e[0] === 'mission:fail').map((e) => e[2]).pop(), cars: SW.vehicles.list.length }; });
  ok(r.active === null && r.fail === 'You were knocked out' && r.cars === 0, 'down during a mission fails it');

  // ---- run 4: Borrowed Time to the end
  r = await ev(() => {
    const n0 = __log.ev.length; T.enter('pier'); const car = SW.vehicles.list[0], g = SW.city.places.garage;
    T.go(car.pos.x, car.pos.z, 'car', car); __sw.step(2); T.go(car.pos.x + 20, car.pos.z, 'car', car); __sw.step(2);
    const lose = T.M.objective && T.M.objective.text;
    T.go(g.x, g.z, 'car', car); __sw.step(5); const stillActive = !!T.M.active;
    const nag = __log.ev.slice(n0).filter((e) => e[0] === 'mission:say').map((e) => e[2]).filter((s) => /Lose them/.test(s)).length;
    T.go(g.x + 300, g.z, 'car', car); __sw.step(2); T.H.level = 0; __sw.step(2); const deliverObj = T.M.objective && T.M.objective.text;
    // another car at the garage does not count
    const other = SW.vehicles.spawn('sedan', g.x, g.z, 0, {}); T.go(g.x, g.z, 'car', other); __sw.step(3); car.pos.set(g.x + 300, 0, g.z);
    const notOther = !!T.M.active;
    T.go(g.x, g.z, 'car', car); __sw.step(3);
    SW.vehicles.remove(other);
    return { lose, stillActive, nag, deliverObj, notOther, active: T.M.active, phases: T.phases('borrowed-time').slice(-4), done: __log.ev.filter((e) => e[0] === 'mission:done'),
      cash: __log.ev.filter((e) => e[0] === 'cash'), save: JSON.parse(localStorage.getItem('slickwater:save')), pcash: T.P.cash, sup: T.H.sup, cars: SW.vehicles.list.map((v) => v.type),
      av: T.M.available().map((d) => d.id), markers: T.markers(), diner: [SW.city.places.diner.x, SW.city.places.diner.z] }; });
  ok(r.lose === 'Lose the Harbor Patrol', 'objective while heat > 0: ' + r.lose);
  ok(r.stillActive && r.nag === 1, 'arriving with heat does not complete; a line says lose them first');
  ok(r.deliverObj === "Deliver the coupe to Odell's Garage", 'heat 0 -> ' + r.deliverObj);
  ok(r.notOther, 'arriving in another car does not complete');
  ok(r.active === null && r.phases.join() === 'walk,pullout,lose,deliver', 'phases in order: ' + r.phases.join());
  ok(r.done.length === 1 && r.done[0][1] === 'borrowed-time' && r.done[0][2].reward === 400, 'mission:done once with reward 400: ' + JSON.stringify(r.done));
  ok(r.cash.length === 1 && r.cash[0][1] === 500 && r.cash[0][2] === 500 && r.pcash === 500, 'cash event (500, 500) and player cash: the pay and, done in no time, the prize for a first gold');
  ok(r.save && r.save.cash === 500 && r.save.gold['borrowed-time'] === 1 && r.save.missions['borrowed-time'] && r.save.missions['borrowed-time'].done && r.save.missions['borrowed-time'].best > 0, 'saved: ' + JSON.stringify(r.save && r.save.missions));
  ok(r.sup === false, 'suppression off after success');
  ok(r.cars.join() === 'coupe', 'the coupe the player sits in is kept, nothing else left: ' + r.cars.join());
  ok(r.av.join() === 'lunch-rush' && r.markers.length === 1 && Math.abs(r.markers[0][0] - r.diner[0]) < 1, 'Lunch Rush now available, marker at the diner');

  // ---- run 5: Lunch Rush, time runs out: the lunch is cold, the job goes on, and giving up ends it (and a crash is counted)
  r = await ev(() => { const car = SW.vehicles.list[0]; SW.vehicles.remove(car); T.go(0, 0, 'foot');
    T.enter('diner'); const a = T.M.active && T.M.active.id, t = T.M.ctx.state.timer, total = t.total, obj = T.M.objective && T.M.objective.text, ph = T.M.phase;
    const v = SW.vehicles.spawn('van', T.P.pos.x, T.P.pos.z, 0, {}); T.P.mode = 'car'; T.P.vehicle = v; SW.emit('veh:crash', v, null, 9); SW.emit('veh:crash', v, null, 1); const crashes = T.M.ctx.state.crashes;
    t.left = 0.05; __sw.step(10); const on = T.M.active && T.M.active.id, cold = T.M.ctx.state.cold, now = T.M.objective.text, mark = [T.M.objective.x, T.M.objective.z].join() === [T.M.ctx.state.drops[0].x, T.M.ctx.state.drops[0].z].join(); __sw.step(600); const still = T.M.active && T.M.ctx.state.cold; T.M.abandon(); __sw.step(5);
    SW.vehicles.remove(v); T.P.mode = 'foot'; T.P.vehicle = null;
    return { a, total, obj, ph, crashes, on, cold, now, mark, still, active: T.M.active, fail: __log.ev.filter((e) => e[0] === 'mission:fail').map((e) => e[2]).pop(), sup: T.H.sup, markers: T.markers() }; });
  ok(r.a === 'lunch-rush' && r.ph === 'drop1' && r.total > 30, 'Lunch Rush starts at drop1, timer ' + Math.round(r.total) + ' s: ' + r.obj);
  ok(r.crashes === 1, 'a hard crash counts, a 1 m/s bump does not');
  ok(r.on === 'lunch-rush' && r.cold === 1 && r.still === 1 && r.mark && /^Cold: half pay/.test(r.now), 'time out does not fail it: that lunch is cold, once, and still to be delivered: ' + r.now);
  ok(r.active === null && r.fail === 'Mission abandoned' && r.sup === false && r.markers.length === 1, 'a lunch nobody delivers traps nobody: giving up ends it, marker back');

  // ---- run 6: Lunch Rush to the end, no crashes
  r = await ev(() => {
    T.enter('diner'); const pts = [], tops = [];
    for (let k = 0; k < 3; k++) { const o = T.M.objective; pts.push([Math.round(o.x), Math.round(o.z), SW.city.chunkAt(o.x, o.z).district, SW.city.surface(o.x, o.z)]); const t = T.M.ctx.state.timer; if (k === 0) t.left = 5; T.go(o.x, o.z, 'foot'); __sw.step(2); if (T.M.active) tops.push([t.left, t.total]); }
    return { pts, tops, active: T.M.active, phases: T.phases('lunch-rush').slice(-3), done: __log.ev.filter((e) => e[0] === 'mission:done'), save: JSON.parse(localStorage.getItem('slickwater:save')), sup: T.H.sup, cars: SW.vehicles.list.length }; });
  ok(r.phases.join() === 'drop1,drop2,drop3', 'phases in order: ' + r.phases.join());
  ok(new Set(r.pts.map((q) => q[2])).size === 3 && r.pts.every((q) => q[3] === 'road'), 'three drops on the road in three districts: ' + JSON.stringify(r.pts));
  ok(r.tops.length === 2 && r.tops.every((x) => x[0] > 30 && x[1] - x[0] < 0.1) && Math.abs(r.tops[0][0] - r.tops[1][0]) < 5, 'each lunch has its own full clock, nothing carried over: ' + r.tops.map((x) => Math.round(x[0])));
  ok(r.done.length === 2 && r.done[1][1] === 'lunch-rush' && r.done[1][2].reward === 400 && r.done[1][2].bonus === 150, 'done with 250 + 150 bonus: ' + JSON.stringify(r.done[1]));
  ok(r.save.cash === 965 && r.save.missions['lunch-rush'].done, 'cash saved 965: 400 + 100 for a first gold, 400 + 65');
  ok(r.sup === false && r.cars === 0, 'suppression off, no cars left');

  r = await ev(() => ({ av: T.M.available().map((d) => d.id).join(), markers: T.markers(), at: ['diner', 'garage'].map((k) => [Math.round(SW.city.places[k].x), Math.round(SW.city.places[k].z)]), sups: __log.sup, errors: SW.errors }));
  ok(r.av === 'wedding-cake,slow-tail' && r.markers.length === 2 && r.at.every((a) => r.markers.some((m) => Math.abs(m[0] - a[0]) < 2 && Math.abs(m[1] - a[1]) < 2)), 'both done: Wedding Cake and Slow Tail open, one ring each at the diner and the garage, and no others: ' + r.av + ' ' + JSON.stringify(r.markers));
  ok(r.sups[r.sups.length - 1] === false, 'last suppress call was off: ' + r.sups.join());
  // ---- cold lunches pay half their share, with no bonus; a replay halves it all again; the most it pays is as before
  const paid = await ev(() => {
    const go = (cold, crash, again) => { if (!again) delete SW.save.missions['lunch-rush']; const ok = again ? T.M.replay('lunch-rush') : T.M.start('lunch-rush');
      if (!ok) return 'no start'; const s = T.M.ctx.state; s.crashes = crash; for (let k = 0; k < 3; k++) { if (cold[k]) { s.timer.left = 0.01; __sw.step(3); } const o = T.M.objective; T.go(o.x, o.z, 'foot'); __sw.step(2); T.go(0, 0, 'foot'); }
      const d = __log.ev.filter((e) => e[0] === 'mission:done').pop()[2]; return [d.reward, d.bonus, d.note]; };
    return [go([0, 0, 0], 0), go([0, 0, 0], 1), go([1, 0, 0], 0), go([0, 0, 1], 0), go([1, 1, 0], 0), go([1, 1, 1], 0), go([0, 0, 0], 0, true), go([1, 0, 0], 0, true), go([1, 1, 1], 0, true)]; });
  ok(JSON.stringify(paid.map((x) => x.slice(0, 2))) === '[[400,150],[250,0],[208,0],[208,0],[167,0],[125,0],[275,150],[104,0],[63,0]]', 'pay: all hot 250 + 150, a crash 250, one cold 208, two 167, three 125; replays 125 + 150, 104, 63: ' + JSON.stringify(paid));
  ok(paid[0][2] === '' && paid[2][2] === 'Cold lunches: 1 of 3, half pay each.', 'and the result card says why');
  ok(r.errors.length === 0 && A.errs().length === 0, 'no errors with fakes ' + JSON.stringify(r.errors.concat(A.errs())));
  await p.close();

  // ---------- 2. start marker screenshot (fresh save)
  const S = await open(b, 'only=mission,missions', true);
  await S.p.evaluate(() => { __sw.start(); const pl = SW.city.places.pier, c = SW.R.camera; c.position.set(pl.x - 30, 9, pl.z - 30); c.lookAt(pl.x, 4, pl.z); __sw.step(30); });
  await S.p.screenshot({ path: OUT + '/start-marker.png' });
  await S.p.close();

  // ---------- 3. no fakes: only=mission, then the whole game as it stands
  for (const q of ['only=mission', 'only=mission,missions', '']) {
    const N = await open(b, q, true);
    r = await N.p.evaluate(() => { __sw.start(); __sw.step(120); const g = SW.R.scene.getObjectByName('missions');
      return { active: SW.mission.active, markers: g.children.filter((c) => c.type === 'Group' && c.visible).length, errors: SW.errors, player: !!SW.player }; });
    ok(r.markers === (q === 'only=mission' ? 0 : 1) && (r.player || r.active === null) && r.errors.length === 0 && N.errs().length === 0, `[${q || 'full game'}] markers as expected (none without missions/first), nothing starts by itself, no errors ` + JSON.stringify(r));
    await N.p.close();
  }
  await b.close();
  console.log(failures ? failures + ' FAILED' : 'all passed');
  process.exit(failures ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
