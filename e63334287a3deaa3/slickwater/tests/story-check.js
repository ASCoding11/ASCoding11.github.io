/*
 * Plays the story without a browser, in a small stand-in for the world: real streets (RP.Roads), cars that go where they are steered,
 * people who stand there. It finds missions that can't be finished, checkpoints that can't be gone on from, and drives that are too long.
 *   node tests/story-check.js                 everything at once, one process a mission
 *   node tests/story-check.js slow-tail [-v]  one mission; -v also prints what is said, with the time
 * What it can't tell: whether it's fun, whether walls are in the way, how guards fight. Play that.
 */
const fs = require('fs'), path = require('path'), { spawn } = require('child_process'), dir = path.join(__dirname, '..'), want = process.argv[2], loud = process.argv.includes('-v');
const IDS = ['borrowed-time', 'lunch-rush', 'wedding-cake', 'slow-tail', 'golden-gull', 'shopping-list', 'keep-it-running', 'evidence', 'forty-seven', 'dust-to-dust', 'last-stop', 'safe-deposit', 'three-stories', 'closing-time', 'the-viewing', 'the-quiet-room', 'race-pete', 'race-river', 'race-dov', 'race-all', 'bounty-soup', 'bounty-chairs', 'bounty-umbrellas', 'bounty-tenor', 'favour-stamp', 'favour-tow', 'favour-door', 'stranger-pages', 'stranger-corner', 'stranger-space', 'stranger-crown', 'stranger-kneel'];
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
if (process.env.GARAGE) { const g = process.env.GARAGE.split(',').map(Number); RP.PLACES.garage = { x: g[0], z: g[1], door: [g[2], g[3], g[4]], name: 'Garage' }; }   // GARAGE=x,z,doorx,doorz,yaw: what if it moves there
const vec = (x, y, z) => ({ x, y, z, set(a, b, c) { this.x = a; this.y = b; this.z = c; return this; } }), G = RP.G; let said = [];
RP.R = { scene: { add() {}, remove() {} } }; RP.In = { move: { x: 0, y: 0 }, keys: {}, down(a) { return !!this.keys[a]; }, pressed() { return false; } }; RP.HUD = { count() {}, line: true, choice: true, meter() {} }; RP.Player = { give(p, id) { p.gun = id; } };
RP.Vehicles = {
  TYPES: { city: {} }, list: [], spawn(type, x, z, yaw, color, y) { const v = { type, pos: vec(x, y || 0, z), vel: vec(0, 0, 0), yaw, v: 0, hp: 100, color, dead: false, driver: null }; this.list.push(v); return v; }, remove(v) { this.list.splice(this.list.indexOf(v), 1); if (G.player.car === v) this.exit(G.player); },
  enter(p, v) { p.car = v; v.driver = p; return true; }, exit(p) { if (p.car) { p.car.driver = null; p.car = null; } }, paint(v, c) { v.color = c; }
};
const man = (team, at) => ({ team, actor: { dispose() {} }, pos: vec(at.x, at.y || 0, at.z), yaw: at.yaw || 0, alive: true, state: 'idle', hp: 100 });
const CAST = new Set(), NAMED = ['odell', 'nell', 'dov', 'fenn', 'hale', 'marlow', 'sentry', 'enforcer', 'marksman', 'elite', 'patrol', 'robber'];   // (bodies that have to be fetched)
RP.AI = { spawnCiv(at, o) { if (o && o.body) CAST.add(o.body); else if (o && NAMED.includes(o.kind)) CAST.add(o.kind); const e = man('civ', at); G.ents.push(e); return e; }, spawnGuard(t, at, o) { if (NAMED.includes(t)) CAST.add(t); const e = man('guard', at); G.ents.push(e); return e; }, alertGuard() {} }; G.guards = []; G.civilians = [];
RP.writeSave = () => {}; load('talk'); fs.readdirSync(path.join(dir, 'js/story/lines')).forEach(f => load('story/lines/' + f.slice(0, -3))); load('story/kit'); load('story/tower'); load('story/tram'); fs.readdirSync(path.join(dir, 'js/story')).filter(f => /^(m\d+|races|sights|bounties|favours|strangers)\.js$/.test(f)).forEach(f => load('story/' + f.slice(0, -3)));
const K = RP.Story, T = RP.Talk, DT = 1 / 30; RP.on('line', l => { if (l) said.push(l); });
function cars(dt) { for (const v of RP.Vehicles.list) { const c = v.ctl; if (!c) continue; if (c.brake > 0) v.v -= Math.sign(v.v) * Math.min(Math.abs(v.v), 9 * c.brake * dt); v.v += (c.throttle || 0) * 5 * dt; v.v *= 1 - 0.02 * dt; const r = Math.min(1.1, 7 / Math.max(4, Math.abs(v.v))); v.yaw += (c.steer || 0) * r * Math.min(1, Math.abs(v.v) / 3) * Math.sign(v.v || 1) * dt; v.vel.x = Math.sin(v.yaw) * v.v; v.vel.z = Math.cos(v.yaw) * v.v; v.pos.x += v.vel.x * dt; v.pos.z += v.vel.z * dt; v.pos.y = RP.Roads.deck(v.pos.x, v.pos.z, (v.pos.y || 0) + 1) || 0; } const p = G.player; if (p.car) { p.pos.set(p.car.pos.x, 0, p.car.pos.z); p.vel.set(p.car.vel.x, 0, p.car.vel.z); p.yaw = p.car.yaw; } }
require('./story-bot.js'); const Bot = STORYBOT({ G, K, T, RP, DT }), { BOT, PICK } = Bot;
// ------------------------------------------------------------------ a talk on a bad road: every line is said, and none from its start again (js/talk.js, cut)
function bumpy(every, key) {
  const v = { pos: vec(0, 0, 0) }, L = [], keep = G.player, t0 = T.t; G.player = { pos: vec(0, 0, 0), vel: vec(0, 0, 0), who: 'jonah', alive: true, car: v }; T.hush(); T.heard = {}; let on = true, over = false, c = 0; let at = 0; RP.on('line', l => { if (!on) return; if (l) { L.push(l.text); at = T.t; } else if (L.length && T.t - at < 0.4) L.pop(); });      // (cut within its first word: that one may start over)
  T.play(key, { then: () => { over = true; } }); for (let t = 0; t < 240 && !over; t += DT) { T.step(DT); if (t > c + every) { c = t; RP.emit('crash', { v, dv: 8 }); } } on = false; T.hush(); T.heard = {}; T.last = {}; T.t = t0; G.player = keep; said = [];
  const S = T.S[key], all = (S.L || S[0] && S[0].L || []).filter(l => l.en && l.who).map(l => RP.t(l.en)), miss = all.filter(x => !L.includes(x)), twice = all.filter(x => L.filter(y => y === x).length > 1); return !over ? 'never ends' : miss.length ? 'never says "' + miss[0] + '"' : twice.length ? 'says twice "' + twice[0] + '"' : '';
}
for (const every of [1.3, 2.2, 4, 9]) for (const key of ['shopping-list/open', 'shopping-list/home4', 'shopping-list/truckride']) { const w = bumpy(every, key); if (w) { console.log('FAIL a bump every ' + every + ' s: ' + key + ' ' + w); process.exitCode = 1; } }
// ------------------------------------------------------------------ the runner, as DESIGN.md 9 has it
function play(id, from, o) {
  const def = RP.missions.list[id], mm = { id, def }; said = []; o = o || {}; let n = 0, t = 0, step = from, st = 0, dist = 0, last = null, log = [], quiet = 0, worst = 0, where = ''; T.heard = {};
  RP.sys.run('clear'); RP.Vehicles.list.length = 0; G.ents.length = 0; G.mission = mm; const a = K.at(def.at); G.player = { pos: vec(a.x + 3, 0, a.z + 3), vel: vec(0, 0, 0), yaw: 0, hp: 100, alive: true, state: 'move', car: null, who: def.who, team: 'player' };
  def.setup(mm); def.steps[step].enter && def.steps[step].enter(mm); const picks = (o.pick || PICK[id] || []).slice(); let gone = null;
  const lost = why => { def.clear(mm); return { bad: why }; };
  while (t < 1500) {
    const s = def.steps[step], b = BOT[id][s.id], p = G.player; t += DT; st += DT; G.time += DT; RP.In.keys = {}; if (T.choice && T.choice.time - T.choice.left > 1.5 || T.choice && !T.choice.time) T.pick(picks.length ? picks.shift() : T.choice.def);
    if (!K.locked && b) b(mm); else if (K.locked && p.car && !p.car.driven) p.car.v *= 0.9; if (K.locked && p.car) { K.halt(p.car); }
    RP.Use.step(p, DT, !!RP.In.keys.interact, n++ % 2 === 0 && !!RP.In.keys.interact); RP.sys.run('step', DT); cars(DT); if (loud) while (said.length) { const l = said.shift(); console.log('   ' + Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0') + '  ' + l.name + ': ' + l.text); }
    if (last) { dist += Math.hypot(p.pos.x - last[0], p.pos.z - last[1]); } last = [p.pos.x, p.pos.z]; quiet = T.busy() ? 0 : quiet + DT; if (quiet > worst) { worst = quiet; where = s.id; }
    const why = s.fail && s.fail(mm); if (why) return lost('lost in ' + s.id + ': ' + why);
    if (s.check(mm, DT)) { log.push(s.id + ' ' + Math.round(st) + 's' + (dist > 300 ? '/' + Math.round(dist) + 'm' : '')); st = 0; dist = 0; if (++step >= def.steps.length) { gone = true; break; } const e = def.steps[step]; if (e.enter) e.enter(mm); }
    if (RP.sys.errors.length) return lost(RP.sys.errors[0]); if (st > 420) return lost('stuck in step ' + s.id + ' after ' + Math.round(t) + ' s (' + JSON.stringify({ x: Math.round(p.pos.x), z: Math.round(p.pos.z), busy: T.busy(), run: T.run && T.run.key, lock: K.locked }) + ')');
  }
  if (!gone) return { bad: 'never ends' }; const medals = def.medals.filter(m => m.test(mm)).map(m => m.id), pay = def.reward ? def.reward(mm) : def.pay; def.clear(mm);
  const left = Object.keys(RP.Use.all).length + Object.keys(RP.Marks.all).length + Object.keys(T.as).length; if (left) return { bad: 'left behind after clear: ' + [Object.keys(RP.Use.all), Object.keys(RP.Marks.all), Object.keys(T.as)] };
  return { t, log, medals, pay, worst, where };
}
(async () => {
  await RP.Roads.load(); let bad = T.check(); { const es = {}; const L = global.BackRoomLang, wl = global.window && window.BackRoomLang; global.BackRoomLang = window.BackRoomLang = { add: o => Object.assign(es, o) }; fs.readdirSync(path.join(dir, 'js/es')).forEach(f => load('es/' + f.slice(0, -3))); global.BackRoomLang = L; window.BackRoomLang = wl; require('../tools/story/words.js').need(es).forEach(s => bad.push('no Spanish for: ' + s)); } const id = want, def = RP.missions.list[id], out = []; for (const k in T.S) if (T.S[k].of === id || id === IDS[0] && T.S[k].of === 'any') T.S[k].L.forEach(() => {}); const t0 = Date.now();
  const r = play(id, 0); if (r.bad) bad.push(r.bad); else out.push(def.title + ': ' + Math.floor(r.t / 60) + ':' + String(Math.round(r.t % 60)).padStart(2, '0') + ', $' + r.pay + ', medals ' + (r.medals.join(' ') || 'none') + ', longest silence ' + Math.round(r.worst) + ' s in ' + r.where, '   ' + r.log.join(' · '));
  if (!loud) { def.steps.forEach((s, i) => { if (!i || !s.checkpoint) return; if (id === 'forty-seven') RP.part('story', {}).stones.plan = s.plan || 'loud'; if (id === 'safe-deposit') { const S = RP.part('story', {}); S.deposit = { plan: s.plan || 'loud', friend: 'fenn' }; } if (id === 'golden-gull') RP.part('story', {}).gull.plan = s.plan || 'loud'; const q = play(id, i); if (q.bad) bad.push('from checkpoint ' + s.id + ': ' + q.bad); else out.push('   from ' + s.id + ': ' + Math.round(q.t) + ' s'); });
    if (id === 'wedding-cake') { const w = play(id, 2, { pick: [2, 2, 2, 2, 2, 2, 2] }); out.push('   a bad speech: ' + (w.bad || w.log.join(' · ') + ', $' + w.pay)); }
    if (id === 'golden-gull') [['clever, well', [1, 1, 2, 1, 1]], ['clever, badly', [1, 0, 0, 2, 2]], ['quiet', [2, 0, 1]], ['quiet, wrong sugar', [2, 1, 0]]].forEach(x => { const w = play(id, 0, { pick: x[1] }); if (w.bad) bad.push(x[0] + ': ' + w.bad); else out.push('   ' + x[0] + ': ' + Math.round(w.t) + ' s, $' + w.pay + ', ' + (w.medals.join(' ') || 'no medal') + ' · ' + w.log.filter(l => !/ 0s/.test(l)).join(' · ')); });
    if (id === 'shopping-list') [['gus out, truck taken, fence', [1, 2, 0, 2]], ['recall, sneak', [0, 1, 2, 1]]].forEach(x => { const w = play(id, 0, { pick: x[1] }); if (w.bad) bad.push(x[0] + ': ' + w.bad); else out.push('   ' + x[0] + ': ' + Math.round(w.t) + ' s, ' + w.medals.join(' ')); });
    if (id === 'keep-it-running') { const w = play(id, 0, { pick: [2, 0, 1] }); if (w.bad) bad.push('round the block: ' + w.bad); else out.push('   round the block: ' + Math.round(w.t) + ' s, ' + w.medals.join(' ')); }
    if (id === 'evidence') [['no hat, lies, the cousin', [1, 1, 1, 1, 1]], ['says nothing, Mara answers', [2, 2, 2, 2, 2]]].forEach(x => { Bot.annoy = 'all'; const w = play(id, 0, { pick: x[1] }); if (w.bad) bad.push(x[0] + ': ' + w.bad); else out.push('   ' + x[0] + ': ' + Math.round(w.t) + ' s, ' + w.medals.join(' ')); });
    if (id === 'forty-seven') [['clever, Dov, leave Pike', [1, 1, 1, 1]], ['quiet, Odell, everything', [2, 2, 1], 'all']].forEach(x => { Bot.greed = x[2] || ''; const w = play(id, 0, { pick: x[1] }); if (w.bad) bad.push(x[0] + ': ' + w.bad); else out.push('   ' + x[0] + ': ' + Math.round(w.t) + ' s, $' + w.pay + ', ' + w.medals.join(' ') + ' · ' + w.log.filter(l => !/ 0s/.test(l)).join(' · ')); });
    if (id === 'last-stop') ['stairs', 'train'].forEach(x => { Bot.way = x; const w = play(id, 0, { pick: [2] }); if (w.bad) bad.push(x + ': ' + w.bad); else out.push('   by ' + x + ': ' + Math.round(w.t) + ' s, ' + w.medals.join(' ')); });
    if (id === 'safe-deposit') [['clever, Nell, turns by himself', [1, 2, 0], true], ['quiet, Odell', [2, 1], false]].forEach(x => { Bot.greed = 'all'; Bot.turn = x[2]; const w = play(id, 0, { pick: x[1] }); if (w.bad) bad.push(x[0] + ': ' + w.bad); else out.push('   ' + x[0] + ': ' + Math.round(w.t) + ' s, $' + w.pay + ', ' + w.medals.join(' ')); });
    if (id === 'three-stories') [['Odell told the Seaport, steals the phone, sits', [0, 0, 1, 1, 0, 0, 0, 0, 0, 0, 0], 'steal'], ['the captain sees through it', [1, 1, 0, 0, 0, 1, 1, 1, 1, 0, 2, 1], 'ask']].forEach(x => { Bot.way = x[2]; const w = play(id, 0, { pick: x[1] }); if (w.bad) bad.push(x[0] + ': ' + w.bad); else out.push('   ' + x[0] + ': ' + Math.round(w.t) + ' s, ' + w.medals.join(' ')); });
    if (id === 'the-quiet-room') [['up the outside, down the shaft', [1, 1, 1]], ['front and front', [2, 2, 2]]].forEach(x => { const w = play(id, 0, { pick: x[1] }); if (w.bad) bad.push(x[0] + ': ' + w.bad); else out.push('   ' + x[0] + ': ' + Math.round(w.t) + ' s, ' + w.medals.join(' ')); });
    if (id === 'the-viewing') [['says what she thinks', [2, 2]]].forEach(x => { const w = play(id, 0, { pick: x[1] }); if (w.bad) bad.push(x[0] + ': ' + w.bad); else out.push('   ' + x[0] + ': ' + Math.round(w.t) + ' s, ' + w.medals.join(' ')); });
    if (id === 'slow-tail') { const w = play(id, 5, { pick: [0, 2] }); out.push('   a bad Pete: ' + (w.bad || w.medals)); } }
  { const have = def.people || [], miss = [...CAST].filter(k => !have.includes(k)); if (miss.length && !process.env.CAST) bad.push("people: [...] in K.mission lacks '" + miss.join("', '") + "'"); if (process.env.CAST) console.log('CAST ' + id + ' ' + [...CAST].sort().join(' ')); }
  console.log((bad.length ? 'FAIL ' : 'ok   ') + out.join('\n') + (bad.length ? '\n   ' + bad.join('\n   ') : '') + '\n   checked in ' + ((Date.now() - t0) / 1000).toFixed(1) + ' s'); process.exit(bad.length ? 1 : 0);
})();
