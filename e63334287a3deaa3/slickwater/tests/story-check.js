/*
 * Plays the story without a browser, in a small stand-in for the world: real streets (RP.Roads), cars that go where they are steered,
 * people who stand there. It finds missions that can't be finished, checkpoints that can't be gone on from, and drives that are too long.
 *   node tests/story-check.js                 everything at once, one process a mission
 *   node tests/story-check.js slow-tail [-v]  one mission; -v also prints what is said, with the time
 * What it can't tell: whether it's fun, whether walls are in the way, how guards fight. Play that.
 */
const fs = require('fs'), path = require('path'), { spawn } = require('child_process'), dir = path.join(__dirname, '..'), want = process.argv[2], loud = process.argv.includes('-v');
const IDS = ['borrowed-time', 'lunch-rush', 'wedding-cake', 'slow-tail', 'golden-gull', 'shopping-list', 'keep-it-running'];
if (!want) {
  Promise.all(IDS.map(id => new Promise(ok => { let s = ''; const c = spawn(process.execPath, [__filename, id]); c.stdout.on('data', d => s += d); c.stderr.on('data', d => s += d); c.on('close', code => { console.log(s.trim()); ok(code); }); }))).then(r => { console.log(r.some(Boolean) ? 'FAILED' : 'all well'); process.exit(r.some(Boolean) ? 1 : 0); });
  return;
}
// ------------------------------------------------------------------ the stand-in
global.window = global; global.location = { search: '' }; global.localStorage = { getItem() { return null; }, setItem() {} }; global.sessionStorage = global.localStorage; global.THREE = {}; global.performance = require('perf_hooks').performance;
const node = () => ({ style: {}, setAttribute() {}, appendChild() {}, addEventListener() {}, firstChild: { style: {}, firstChild: { style: {} } }, lastChild: { firstChild: { style: {} } } });
global.document = { addEventListener() {}, createElement: node, body: { appendChild() {} } }; Object.defineProperty(global, 'navigator', { value: {}, configurable: true });
global.fetch = f => { const p = path.join(dir, f.split('?')[0]); return Promise.resolve(fs.existsSync(p) ? { ok: true, json: () => JSON.parse(fs.readFileSync(p)) } : { ok: false }); };
const load = f => (0, eval)(fs.readFileSync(path.join(dir, 'js', f + '.js'), 'utf8') + '\n//# sourceURL=' + f + '.js'); ['core', 'sys', 'places', 'city/roads'].forEach(load);
const vec = (x, y, z) => ({ x, y, z, set(a, b, c) { this.x = a; this.y = b; this.z = c; return this; } }), G = RP.G; let said = [];
RP.R = { scene: { add() {}, remove() {} } }; RP.In = { move: { x: 0, y: 0 }, keys: {}, down(a) { return !!this.keys[a]; }, pressed() { return false; } }; RP.HUD = { line: true, choice: true, meter() {} }; RP.Player = { give(p, id) { p.gun = id; } };
RP.Vehicles = {
  TYPES: { city: {} }, list: [], spawn(type, x, z, yaw, color, y) { const v = { type, pos: vec(x, y || 0, z), vel: vec(0, 0, 0), yaw, v: 0, hp: 100, color, dead: false, driver: null }; this.list.push(v); return v; }, remove(v) { this.list.splice(this.list.indexOf(v), 1); if (G.player.car === v) this.exit(G.player); },
  enter(p, v) { p.car = v; v.driver = p; return true; }, exit(p) { if (p.car) { p.car.driver = null; p.car = null; } }, paint(v, c) { v.color = c; }
};
const man = (team, at) => ({ team, actor: { dispose() {} }, pos: vec(at.x, at.y || 0, at.z), yaw: at.yaw || 0, alive: true, state: 'idle', hp: 100 });
RP.AI = { spawnCiv(at) { const e = man('civ', at); G.ents.push(e); return e; }, spawnGuard(t, at) { const e = man('guard', at); G.ents.push(e); return e; }, alertGuard() {} }; G.guards = []; G.civilians = [];
RP.writeSave = () => {}; load('talk'); fs.readdirSync(path.join(dir, 'js/story/lines')).forEach(f => load('story/lines/' + f.slice(0, -3))); load('story/kit'); fs.readdirSync(path.join(dir, 'js/story')).filter(f => /^m\d+\.js$/.test(f)).forEach(f => load('story/' + f.slice(0, -3)));
const K = RP.Story, T = RP.Talk, DT = 1 / 30; RP.on('line', l => { if (l) said.push(l); });
function cars(dt) { for (const v of RP.Vehicles.list) { const c = v.ctl; if (!c) continue; if (c.brake > 0) v.v -= Math.sign(v.v) * Math.min(Math.abs(v.v), 9 * c.brake * dt); v.v += (c.throttle || 0) * 5 * dt; v.v *= 1 - 0.02 * dt; const r = Math.min(1.1, 7 / Math.max(4, Math.abs(v.v))); v.yaw += (c.steer || 0) * r * Math.min(1, Math.abs(v.v) / 3) * Math.sign(v.v || 1) * dt; v.vel.x = Math.sin(v.yaw) * v.v; v.vel.z = Math.cos(v.yaw) * v.v; v.pos.x += v.vel.x * dt; v.pos.z += v.vel.z * dt; } const p = G.player; if (p.car) { p.pos.set(p.car.pos.x, 0, p.car.pos.z); p.vel.set(p.car.vel.x, 0, p.car.vel.z); p.yaw = p.car.yaw; } }
// ------------------------------------------------------------------ the player: what a sensible one does in each step
const drive = (to, speed, near) => { const p = G.player; if (!p.car) { const v = Object.values(K.now.cars).filter(v => !v.driven && !v.dead).sort((a, b) => K.off(a) - K.off(b))[0]; if (!v) return walk(to); if (K.off(v) > 3) return walk(v.pos); K.sit(v); } const d = p.car.driven; if (!d || d.key !== String(to.x || to) + speed) K.drive(K.now, p.car, { to, speed: speed || 14, wild: 0.8, near: near == null ? 4 : near }).key = String(to.x || to) + speed; return true; };
const walk = (to, most) => { to = K.at(to.pos || to); const p = G.player; if (p.car) { K.halt(p.car); RP.Vehicles.exit(p); } const dx = to.x - p.pos.x, dz = to.z - p.pos.z, d = Math.hypot(dx, dz); if (d < 0.5) { p.vel.set(0, 0, 0); return false; } const s = Math.min(d / DT, most || 4.2); p.yaw = Math.atan2(dx, dz); p.vel.set(dx / d * s, 0, dz / d * s); p.pos.x += p.vel.x * DT; p.pos.z += p.vel.z * DT; return true; };
const slow = to => walk(to, 2);
const use = (id, most) => { const o = RP.Use.all[K.now.id + '.' + id]; if (!o) return false; const a = typeof o.at === 'function' ? o.at() : o.at; if (Math.hypot(a.x - G.player.pos.x, a.z - G.player.pos.z) > 1) walk(a, typeof most === 'number' && most ? most : 0); else RP.In.keys.interact = true; return true; };
const away = (from, dx, dz) => drive({ x: K.at(from).x + dx, z: K.at(from).z + dz }, 16), S = { x: 1351, z: 4633 };
const BOT = {
  'borrowed-time': { out: () => drive({ x: 2640, z: 4500 }, 15), truck: () => drive({ x: 1900, z: 4300 }, 17), patrol: () => drive('carWash', 15, 1), bridge: () => drive('garage', 16) },
  'lunch-rush': { one: mm => mm.said.open && drive(K.spot('', 'chinatown'), 11), loan: () => use('pick') || use('tip1') || use('book'), two: () => drive(K.spot('', 'cityHall'), 11), records: () => use('ask') || use('tray') || use('tip2') || use('deed'), three: () => drive(K.spot('', { x: 1012, z: 5470 }), 11), law: () => use('cole') || use('card') || use('tip3'), out: mm => use('jacket') || walk({ x: 1012, z: 5250 }) },
  'wedding-cake': { ride: () => drive({ x: 584, z: 3040 }, 12), carry: () => use('cake'), speech: mm => { if (!K.may) return; const her = K.who() === 'mara'; if (!her && mm.room > 0.8 && !T.choice && !T.busy(1)) K.be('mara', mm.lock); else if (her && mm.room < 0.5) K.be('jonah', mm.mic); RP.In.keys.interact = her; }, getaway: mm => use('cut0') || (RP.In.keys.interact = true, away('washingtonArch', 300, 700)) },
  'slow-tail': { notice: () => drive('diner', 5), tail: mm => { const i = mm.heard.findIndex(h => h < 12), s = [{ x: 1640, z: 4300 }, { x: 1217, z: 4239 }, S][i]; if (!s) return; drive(mm.lost ? mm.cars.tail : s, mm.lost ? 12 : 8, mm.lost ? 20 : 3); }, go: () => drive({ x: 1244, z: 4640 }, 14), roof: mm => { const g = Object.keys(mm.men).find(k => /^stair/.test(k) && mm.men[k].alive); if (g) { if (!walk(mm.men[g].pos)) mm.men[g].alive = false; } else use('fenn'); }, yard: mm => { if (!K.near('pier36', 70) && !mm.there) return drive('pier36', 14); if (T.busy(1)) { if (G.player.car) K.halt(G.player.car); return; } if (K.off(mm.cars.big) > 2) walk(mm.cars.big.pos); else K.sit(mm.cars.big); }, away: () => drive({ x: 1900, z: 4300 }, 18) },
  'golden-gull': { scout: mm => ['lift', 'sky', 'list', 'gull'].some(i => use(i)) || use('van'), errand: mm => K.near(K.curb({ loud: { x: 1560, z: -1950 }, clever: { x: 1240, z: -1720 }, quiet: { x: 1420, z: -2300 } }[mm.plan]), 9) || !G.player.car ? use('errand') : drive({ loud: { x: 1560, z: -1950 }, clever: { x: 1240, z: -1720 }, quiet: { x: 1420, z: -2300 } }[mm.plan], 13), ram: () => drive(RP.missions.list['golden-gull'].steps.find(s => s.id === 'ram').at(), 13), grab: () => use('case') || use('lift'), stuck: () => use('lever'), swap: () => use('swap'), walk: mm => { const v = mm.cars.van; slow(v.pos); }, roof: () => use('latch'), floor: () => use('case', 2), up: () => use('rope'), away: () => drive({ x: 1500, z: -600 }, 18) },
  'shopping-list': { taxi: mm => mm.said.open && (K.off(mm.cars.taxi) > 2 ? walk(mm.cars.taxi.pos) : K.sit(mm.cars.taxi)), 'hide-taxi': () => drive(K.curb({ x: 2190, z: 4860 }), 13), crew: mm => { const t = mm.cars.truck; if (mm.mine) return K.off(t) > 2.5 ? walk(t.pos) : K.sit(t); if (mm.met) return; if (!mm.milk) return use('milk'); drive(t, K.off(t) < 40 ? 7 : 14, 8); }, 'hide-truck': () => drive(K.curb({ x: 2190, z: 4860 }), 13), yard: mm => { const v = mm.cars.armour; if (!v || T.busy(1)) return; if (K.off(v) > 2.5) walk(v.pos); else K.sit(v); }, 'hide-armour': () => drive(K.curb('garage'), 13) },
  'keep-it-running': { wait: mm => { if (mm.block && !mm.away) drive({ x: 900, z: 5800 }, 10); else if (!K.near(K.curb('stockExchange'), 10)) drive(K.curb('stockExchange'), 9); }, run: mm => use('chair') || drive(K.curb({ x: 1959, z: 5059 }, -0.88), 17), change: mm => { const v = mm.cars.pickup; if (!mm.said.swap) { if (G.player.car) walk(v.pos); return; } if (K.off(v) > 2.5) walk(v.pos); else K.sit(v); }, dull: () => drive(K.curb({ x: 1452, z: 5751 }), 11), past: mm => mm.said.walk && walk(K.spot('seaport.bench', { x: 1452, z: 5751 }, 46, 7), 2) }
};
const PICK = { 'lunch-rush': [0, 0], 'wedding-cake': [1, 0, 0, 1, 0, 0], 'slow-tail': [0, 1], 'golden-gull': [0], 'shopping-list': [0, 0, 0], 'keep-it-running': [0, 1, 0] };
// ------------------------------------------------------------------ the runner, as DESIGN.md 9 has it
function play(id, from, o) {
  const def = RP.missions.list[id], mm = { id, def }; said = []; o = o || {}; let n = 0, t = 0, step = from, st = 0, dist = 0, last = null, log = [], quiet = 0, worst = 0; T.heard = {};
  RP.sys.run('clear'); RP.Vehicles.list.length = 0; G.ents.length = 0; G.mission = mm; const a = K.at(def.at); G.player = { pos: vec(a.x + 3, 0, a.z + 3), vel: vec(0, 0, 0), yaw: 0, hp: 100, alive: true, state: 'move', car: null, who: def.who, team: 'player' };
  def.setup(mm); def.steps[step].enter && def.steps[step].enter(mm); const picks = (o.pick || PICK[id] || []).slice(); let gone = null;
  const lost = why => { def.clear(mm); return { bad: why }; };
  while (t < 1500) {
    const s = def.steps[step], b = BOT[id][s.id], p = G.player; t += DT; st += DT; G.time += DT; RP.In.keys = {}; if (T.choice && T.choice.time - T.choice.left > 1.5 || T.choice && !T.choice.time) T.pick(picks.length ? picks.shift() : T.choice.def);
    if (!K.locked && b) b(mm); else if (K.locked && p.car && !p.car.driven) p.car.v *= 0.9; if (K.locked && p.car) { K.halt(p.car); }
    RP.Use.step(p, DT, !!RP.In.keys.interact, n++ % 2 === 0 && !!RP.In.keys.interact); RP.sys.run('step', DT); cars(DT); if (loud) while (said.length) { const l = said.shift(); console.log('   ' + Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0') + '  ' + l.name + ': ' + l.text); }
    if (last) { dist += Math.hypot(p.pos.x - last[0], p.pos.z - last[1]); } last = [p.pos.x, p.pos.z]; quiet = T.busy() ? 0 : quiet + DT; worst = Math.max(worst, quiet);
    const why = s.fail && s.fail(mm); if (why) return lost('lost in ' + s.id + ': ' + why);
    if (s.check(mm, DT)) { log.push(s.id + ' ' + Math.round(st) + 's' + (dist > 300 ? '/' + Math.round(dist) + 'm' : '')); st = 0; dist = 0; if (++step >= def.steps.length) { gone = true; break; } const e = def.steps[step]; if (e.enter) e.enter(mm); }
    if (RP.sys.errors.length) return lost(RP.sys.errors[0]); if (st > 420) return lost('stuck in step ' + s.id + ' after ' + Math.round(t) + ' s (' + JSON.stringify({ x: Math.round(p.pos.x), z: Math.round(p.pos.z), busy: T.busy(), run: T.run && T.run.key, lock: K.locked }) + ')');
  }
  if (!gone) return { bad: 'never ends' }; const medals = def.medals.filter(m => m.test(mm)).map(m => m.id), pay = def.reward ? def.reward(mm) : def.pay; def.clear(mm);
  const left = Object.keys(RP.Use.all).length + Object.keys(RP.Marks.all).length + Object.keys(T.as).length; if (left) return { bad: 'left behind after clear: ' + [Object.keys(RP.Use.all), Object.keys(RP.Marks.all), Object.keys(T.as)] };
  return { t, log, medals, pay, worst };
}
(async () => {
  await RP.Roads.load(); let bad = T.check(); const id = want, def = RP.missions.list[id], out = []; for (const k in T.S) if (T.S[k].of === id || id === IDS[0] && T.S[k].of === 'any') T.S[k].L.forEach(() => {}); const t0 = Date.now();
  const r = play(id, 0); if (r.bad) bad.push(r.bad); else out.push(def.title + ': ' + Math.floor(r.t / 60) + ':' + String(Math.round(r.t % 60)).padStart(2, '0') + ', $' + r.pay + ', medals ' + (r.medals.join(' ') || 'none') + ', longest silence ' + Math.round(r.worst) + ' s', '   ' + r.log.join(' · '));
  if (!loud) { def.steps.forEach((s, i) => { if (!i || !s.checkpoint) return; if (id === 'golden-gull') RP.part('story', {}).gull.plan = s.plan || 'loud'; const q = play(id, i); if (q.bad) bad.push('from checkpoint ' + s.id + ': ' + q.bad); else out.push('   from ' + s.id + ': ' + Math.round(q.t) + ' s'); });
    if (id === 'wedding-cake') { const w = play(id, 2, { pick: [2, 2, 2, 2, 2, 2, 2] }); out.push('   a bad speech: ' + (w.bad || w.log.join(' · ') + ', $' + w.pay)); }
    if (id === 'golden-gull') [['clever, well', [1, 1, 2, 1, 1]], ['clever, badly', [1, 0, 0, 2, 2]], ['quiet', [2, 0, 1]], ['quiet, wrong sugar', [2, 1, 0]]].forEach(x => { const w = play(id, 0, { pick: x[1] }); if (w.bad) bad.push(x[0] + ': ' + w.bad); else out.push('   ' + x[0] + ': ' + Math.round(w.t) + ' s, $' + w.pay + ', ' + (w.medals.join(' ') || 'no medal') + ' · ' + w.log.filter(l => !/ 0s/.test(l)).join(' · ')); });
    if (id === 'shopping-list') [['gus out, truck taken, fence', [1, 2, 2]], ['recall, sneak', [0, 1, 1]]].forEach(x => { const w = play(id, 0, { pick: x[1] }); if (w.bad) bad.push(x[0] + ': ' + w.bad); else out.push('   ' + x[0] + ': ' + Math.round(w.t) + ' s, ' + w.medals.join(' ')); });
    if (id === 'keep-it-running') { const w = play(id, 0, { pick: [2, 0, 1] }); if (w.bad) bad.push('round the block: ' + w.bad); else out.push('   round the block: ' + Math.round(w.t) + ' s, ' + w.medals.join(' ')); }
    if (id === 'slow-tail') { const w = play(id, 5, { pick: [0, 2] }); out.push('   a bad Pete: ' + (w.bad || w.medals)); } }
  console.log((bad.length ? 'FAIL ' : 'ok   ') + out.join('\n') + (bad.length ? '\n   ' + bad.join('\n   ') : '') + '\n   checked in ' + ((Date.now() - t0) / 1000).toFixed(1) + ' s'); process.exit(bad.length ? 1 : 0);
})();
