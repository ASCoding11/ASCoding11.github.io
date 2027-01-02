/*
 * Agent 00X: the sound effects. `node e63334287a3deaa3/blacktie/tests/sound-check.js [part]`.
 *   pack    every sound the mix knows is in assets/sfx, everything there is used, and every recording is credited (CREDITS.md)
 *   calls   every sound the game can ask for, on every surface and from every gun, really starts, and only so many at once
 *   life    what goes on by itself (engines, the sea, the party, the helicopter) starts and stops with what makes it; a paused
 *           game and the title are silent, and nothing is left sounding after a mission
 *   without the volume at 0 fetches nothing; files that don't come leave the game running, and the next press tries again
 * It hears nothing: how it sounds is for ears.
 */
const { ok, page, run } = require('./lib'), fs = require('fs'), path = require('path'), DIR = path.resolve(__dirname, '..');
const sfx = f => fs.readFileSync(path.join(DIR, 'assets/sfx', f));
// the volume on, the sounds in, and a note taken of everything that starts
const ready = p => p.evaluate(async () => { const A = RP.Audio; window.heard = []; RP.settings.volume = 0.8; A.trace = v => heard.push(v.name); A.init(); await A.load(); return !!A.ready; });
run({
  async pack(b) {
    const j = JSON.parse(sfx('sfx.json')), all = {}; for (const f of ['own', 'hi', 'lo']) { ok(sfx(f + '.mp3').length > 1e5, f + '.mp3 is there'); for (const k in j[f]) { ok(!all[k], k + ' is in one file only'); all[k] = j[f][k]; } }
    const p = await page(b), mix = await p.evaluate(() => Object.keys(RP.Audio.MIX));
    ok(mix.filter(k => !all[k]).length === 0, 'every sound of the mix is in the files', mix.filter(k => !all[k])); ok(Object.keys(all).filter(k => !mix.includes(k)).length === 0, 'nothing in the files goes unused', Object.keys(all).filter(k => !mix.includes(k)));
    ok(j.loops.every(k => all[k]), 'the loops are there', j.loops); ok(Object.keys(all).every(k => all[k].length % 2 === 0 && all[k].every((v, i) => i % 2 === 0 ? v >= 0 : v > 0.01)), 'every one has a place and a length');
    const rows = fs.readFileSync(path.join(DIR, 'CREDITS.md'), 'utf8').split('## Sounds')[1], used = new Set(fs.readFileSync(path.join(DIR, 'tools/sfx/clips.txt'), 'utf8').split('\n').filter(l => l.trim() && l[0] !== '#').map(l => (l.match(/\b\d{2,}\b/) || [])[0]));
    ok(used.size > 50 && [...used].every(id => new RegExp('\\b' + id + '\\b').test(rows)), 'every recording is credited', [used.size, [...used].filter(id => !new RegExp('\\b' + id + '\\b').test(rows))]);
  },
  async calls(b) {
    const p = await page(b); ok(await ready(p), 'the sounds load');
    const r = await p.evaluate(async () => {
      const t = __RP__, A = RP.Audio, o = {}, wait = ms => new Promise(f => setTimeout(f, ms)); RP._noDraw = true; t.start('free'); t.step(30); const P = RP.G.player, at = (d, y) => new THREE.Vector3(P.pos.x + d, P.pos.y + (y || 0), P.pos.z);
      const did = async (name, fn) => { A.clear(); heard.length = 0; await wait(35); fn(); o[name] = heard.slice(); };
      RP.AI.step = RP.AI.stepCivs = () => {}; const kinds = [...new Set(Object.values(RP.Weapons.DEFS).map(d => d.snd).filter(Boolean))]; o.kinds = kinds;
      for (const k of kinds) { await did('own ' + k, () => A.shot(k, null, { own: true })); await did('near ' + k, () => A.shot(k, at(6), {})); await did('far ' + k, () => A.shot(k, at(120), {})); }
      await did('own quiet', () => A.shot('pistol', null, { own: true, suppressed: true })); await did('near quiet', () => A.shot('pistol', at(6), { suppressed: true }));
      for (const k of ['dry', 'magOut', 'magIn', 'slide', 'bolt', 'shell', 'pump', 'open', 'close', 'pin', 'holster', 'brass', 'clink', 'swing', 'rustle']) await did('hand ' + k, () => A.mech(k, at(1)));
      const mats = [...new Set(RP.W.boxes.map(b => b.mat).concat(['paving', 'stone', 'asphalt', 'grass', 'gravel', 'sand', 'dirt', 'water', 'wood', 'metal']))].filter(Boolean); o.mats = mats;
      for (const m of mats) { await did('hit ' + m, () => A.impact(m, at(4))); await did('step ' + m, () => A.step(m, at(0), 1)); } await did('hit flesh', () => A.impact('flesh', at(4)));
      const one = { whiz: () => A.whiz(at(1, 1.6)), glass: () => A.glass(at(5)), punch: () => A.punch(at(1)), hard: () => A.punch(at(1), 'punch.hard'), block: () => A.punch(at(1), 'block'), slash: () => A.punch(at(1), 'slash'), thud: () => A.thud(at(1)), splash: () => A.splash(at(5)), crash: () => { A.crashT = -1; A.crash(at(5), 2); }, bump: () => { A.crashT = -1; A.crash(at(5), 0.5); }, puff: () => A.puff(at(5)), boom: () => A.explosion(at(9), 1), 'far boom': () => A.explosion(at(300), 1), radio: () => A.radio(), glint: () => A.glint(at(60)), 'ui tick': () => A.ui('tick'), 'ui ok': () => A.ui('ok'), 'ui hit': () => A.ui('hit'), 'ui head': () => A.ui('head'), 'ui kill': () => A.ui('kill'), 'ui alert': () => A.ui('alert'), 'ui objective': () => A.ui('objective'), horn: () => A.horn(at(8), 0.6, true, 'berlina'), ouch: () => RP.emit('hurt', P, {}), 'you fall': () => RP.emit('playerDead') };
      for (const k in one) await did(k, one[k]);
      // more at once than there is room for: the least of them give way, the blast is heard
      A.clear(); heard.length = 0; for (let i = 0; i < 150; i++) A.mech('clink', at(3 + i % 9)); o.crowd = A._.voices.length; A.explosion(at(12), 1); o.over = A._.voices.length; o.boom = A._.voices.some(v => v.name === 'boom'); A.clear(); o.empty = A._.voices.length;
      return o;
    });
    const none = Object.keys(r).filter(k => Array.isArray(r[k]) && !['kinds', 'mats'].includes(k) && !r[k].length); ok(none.length === 0, 'everything that is asked for is heard', none);
    ok(r.kinds.length >= 8 && r.kinds.every(k => r['own ' + k][0] === 'own.' + k && r['near ' + k][0] === 'gun.' + k && /^far\./.test(r['far ' + k][0])), 'each gun has its own voice: yours, near and far', r.kinds.map(k => [r['own ' + k], r['near ' + k], r['far ' + k]]));
    ok(r.kinds.every(k => r['own ' + k].some(n => /^tail\./.test(n))), 'your shots ring in the place you stand in'); ok(new Set(r.mats.map(m => r['hit ' + m][0])).size >= 6 && new Set(r.mats.map(m => r['step ' + m][0])).size >= 4, 'surfaces sound different', r.mats.map(m => [m, r['hit ' + m][0], r['step ' + m][0]]));
    ok(r.crowd <= 24 && r.over <= 24 && r.boom && r.empty === 0, 'never more than there is room for, and a blast always gets in', [r.crowd, r.over, r.boom, r.empty]);
  },
  async life(b) {
    const p = await page(b); await ready(p);
    const r = await p.evaluate(async () => {
      const t = __RP__, A = RP.Audio, o = {}, on = () => Object.values(A._.loops()).map(l => l.name), P = () => RP.G.player, look = n => { RP._noDraw = true; t.step(n); }; o.title = A.ctx.state;
      t.start('villa'); look(30); o.villa = on(); RP.Alert.set(2); RP.Audio.alarm(true); look(30); o.alarm = on(); t.start('free'); look(30); o.free = on(); o.gone = !o.free.includes('bed.party');
      const v = RP.Vehicles.list.filter(v => v.type === 'spider' || v.type === 'city')[0] || RP.Vehicles.spawn('spider', P().pos.x + 3, P().pos.z, 0); RP.Vehicles.enter(P(), v); t.move(0, 1); look(120); t.move(0, 0); o.car = on(); heard.length = 0; RP.Vehicles.exit(P()); look(90); o.out = on(); o.door = heard.includes('door.shut');
      RP.Alert.set(4); for (let i = 0; i < 40 && !RP.Heli.h; i++) look(30); for (let i = 0; i < 20 && !on().includes('rotor'); i++) look(30); o.heli = on().includes('rotor');
      t.start('free'); look(30); const ai = RP.AI.step, civ = RP.AI.stepCivs; RP.AI.step = RP.AI.stepCivs = () => {}; RP.G.guards.concat(RP.G.civilians).forEach(e => { e.speed = 0; }); look(10); heard.length = 0; t.move(0, 1); look(180); t.move(0, 0); o.feet = heard.filter(n => /^step\./.test(n)).length; RP.AI.step = ai; RP.AI.stepCivs = civ;
      const wait = ms => new Promise(f => setTimeout(f, ms)), still = async () => { const a = A.ctx.currentTime; await wait(250); return A.ctx.currentTime === a; };   // (the clock, not `state`: that one can say "running" for a context that was told to stop straight after it was told to go)
      await wait(300); o.runs = !(await still()); RP.emit('wantPause'); await wait(400); o.paused = await still(); document.getElementById('pQuit').click(); document.getElementById('pYes').click(); await wait(200); o.quit = [A._.voices.length, await still()]; return o;
    }).catch(e => ({ err: e.message })); ok(!r.err, 'life ran', r.err); if (r.err) return;
    ok(r.title === 'suspended', 'the title is silent', r.title); ok(r.villa.includes('bed.party') && r.villa.includes('bed.cricket') && r.villa.includes('bed.sea'), 'the villa by night: the party, crickets, the sea', r.villa); ok(r.alarm.includes('alarm') && !r.alarm.includes('bed.party'), 'the alarm rings and the party stops', r.alarm);
    ok(r.gone && r.free.includes('bed.sea') && !r.free.includes('alarm'), 'a new mission brings nothing over from the last', r.free); ok(r.car.some(n => /^eng\./.test(n)) && r.car.includes('road'), 'driving: the engine and the road', r.car); ok(r.door, 'the door shuts'); ok(!r.out.includes('road'), 'the road is quiet once you are out', r.out);
    ok(r.heli, 'the helicopter is heard'); ok(r.feet >= 6 && r.feet <= 12, 'one step for each foot that comes down', r.feet); ok(r.runs && r.paused && r.quit[0] === 0 && r.quit[1], 'the sound clock runs while you play, and stands still when paused and at the title', [r.runs, r.paused, r.quit]);
  },
  async without(b) {
    const got = [], p = await page(b, { direct: true, init: () => localStorage.setItem('blacktie:settings', JSON.stringify({ volume: 0 })) }); p.on('request', q => { if (/assets\/sfx/.test(q.url())) got.push(q.url()); });
    await p.evaluate(async () => { RP.Audio.init(); __RP__.start('piazza'); __RP__.step(5); await new Promise(f => setTimeout(f, 300)); }); ok(got.length === 0, 'at volume 0 nothing is fetched', got);
    let on = false; await p.route(/assets\/sfx/, r => on ? r.continue() : r.abort());
    const r = await p.evaluate(async () => { const A = RP.Audio; RP.settings.volume = 0.8; A.setVolume(0.8); await A.load(); A.shot('rifle', null, { own: true }); __RP__.step(30); return [!!A.ready, RP.G.running]; }); ok(!r[0] && r[1], 'without its sounds the game goes on', r);
    on = true; const q = await p.evaluate(async () => { const A = RP.Audio; A.init(); await A.load(); return !!A.ready; }); ok(q, 'and the next press fetches them');
  }
});
