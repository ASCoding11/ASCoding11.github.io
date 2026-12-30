// WWII: Frontline (preview). Rules are tried in the last mission (two charges and a way out), at the end of the first, and with Marcel in the fourth.
const save = more => ({ 'ironveil:preview': '1', 'ironveil:terms': '1', ...(more ? { 'ironveil:save': JSON.stringify({ v: 2, settings: {}, missions: {}, hintsSeen: {}, seen: {}, ...more }) } : {}) });
const mast = { flags: save(), query: '?m=radiomast&unlock=1&nocine=1' };
const inPlay = t => t.needs(() => MO.mission.state === 'play' && !MO.screen, 9000, 'the mission never began');
const deploy = async t => { await t.press('#b-deploy'); await inPlay(t); await t.eval(() => { MO.player.god = true; MO.enemies.clear(); }); };
// stand by a target, look at it and hold E
const plant = async (t, id) => {
  t.need(await t.eval(id => { const L = MO.level, q = L.targets.find(o => o.id === id), r = (q.reach || 2.6) - 0.4; for (let k = 0; k < 16; k++) { const a = k * Math.PI / 8, x = q.x + Math.cos(a) * r, z = q.z + Math.sin(a) * r; if (MO.phys.walkable(x, z) && MO.mission.clear(q, x, 1.66, z)) { __mo.tp(x, z, Math.atan2(x - q.x, z - q.z)); return true; } } return false; }, id), 'nowhere to stand by target ' + id);
  await t.run(200); await t.key('e', 2600); t.check(await t.eval(id => { const q = MO.level.targets.find(o => o.id === id); return q.planted && !q.destroyed; }, id), 'holding E for 2.6 s at target ' + id + ' set no charge'); await t.run(6300);
  t.check(await t.eval(id => MO.level.targets.find(o => o.id === id).destroyed, id), 'the charge on target ' + id + ' did not go off');
};
const list = async t => { await t.press('#b-missions'); const l = await t.eval(() => [...document.querySelectorAll('#m-list .ms')].map(b => [b.querySelector('.st').textContent, b.disabled])); await t.press('#b-mclose'); return l; };
// Continue from a checkpoint in the last mission: which charges are done, the seconds, the retries, and men down, rounds and hits so far
const left = (ids, time, retries, tl, id = 'radiomast', st = {}) => ({ last: id, seen: { [id]: 1 }, cp: { id, ids, pos: { x: 0, z: 0, yaw: 0 }, st, time, retries, tl } });
const goOn = async t => { await t.eval(() => { const c = MO.save.cp, L = MO.level; c.pos = { x: L.spawn.x, z: L.spawn.z, yaw: L.spawn.yaw || 0 }; }); await t.press('#b-cont'); await inPlay(t); await t.eval(() => { MO.enemies.clear(); }); };
const fall = async t => { await t.eval(() => { MO.enemies.clear(); MO.player.god = false; MO.player.damage(9999, 0, 0, 'nade'); }); await t.needs(() => MO.screen === 'dead', 4000, 'no death screen'); await t.run(300); };

const OWN = 'your own charge can kill you, and that is a retry too, also when you quit and Continue', TABS = 'a fall in an old tab leaves the checkpoint alone that another tab has reached since';
const AGAIN = 'a fall is in the save at once, with its rounds and its time, and counts once however you come back';
export default {
  flags: { 'ironveil:preview': '1' }, limit: 300,
  ready: () => window.__ready === true && ['note', 'title'].includes(MO.screen),
  start: async t => { if (await t.seen('#b-accept')) await t.press('#b-accept'); await t.press('#b-deploy'); await t.needs(() => MO.mission.state === 'cine', 3000, 'the film before the first mission never began'); await t.run(600); await t.press('#c-skip'); await t.run(500); if (await t.seen('#c-brief')) { await t.fits('the slide a skipped film leaves'); await t.key(' '); } await t.run(300); },   // (a skipped film leaves a slide, the next press starts the mission)
  playing: () => ['intro', 'play'].includes(MO.mission.state) && !MO.screen && MO.player.alive,
  now: () => [MO.mission.time, MO.player.pos.x, MO.player.pos.z, MO.enemies.list.find(s => s.route).x].map(v => +v.toFixed(2)),
  play: async t => {
    await t.run(4300); await t.eval(() => { MO.player.god = true; });      // (the title card; and nobody shoots the test)
    if (t.touch) { await t.drag(90, 480, 90, 420, 900); await t.drag(290, 380, 330, 380, 300); await t.press('#t-fire'); await t.press('#t-reload'); }
    else { await t.key('w', 900); await t.page.mouse.move(700, 384); await t.run(100); await t.page.mouse.move(760, 384); await t.page.mouse.down(); await t.run(80); await t.page.mouse.up(); await t.key('r', 60); await t.key('d', 400); }
  },
  pause: t => (t.touch ? t.press('#t-pause') : t.key('Escape')), paused: () => MO.screen === 'pause', resume: t => t.press('#b-resume'),
  more: t => (t.touch ? t.drag(90, 480, 90, 420, 600) : t.key('w', 600)),
  restart: async t => { await (t.touch ? t.press('#t-pause') : t.key('Escape')); await t.run(100); await t.press('#b-restart'); if (await t.seen('#b-restart')) { await t.run(400); if (await t.seen('#b-restart')) await t.press('#b-restart'); } await t.run(900); },
  fresh: () => MO.mission.time < 3 && MO.mission.retries === 0 && MO.player.hp === MO.player.cap && document.querySelector('#h-am').textContent === '30',
  toSave: async t => { await (t.touch ? t.press('#t-pause') : t.key('Escape')); await t.press('#b-psettings'); await t.eval(() => { const set = (id, v) => { const e = document.getElementById(id); e.value = v; e.dispatchEvent(new Event('input')); e.dispatchEvent(new Event('change')); }; set('s-fov', 85); set('s-diff', 'recruit'); }); await t.press('#b-sclose'); },
  saves: ['ironveil:save'], saved: () => [document.querySelector('#s-fov').value, document.querySelector('#s-diff').value, MO.missions.current.id],

  rules: {
    'a charge on the radio and one on the mast, then the treeline, finish the mission': { spec: mast, test: async t => {
      await deploy(t); await plant(t, 'R'); t.same(await t.eval(() => [MO.mission.done, MO.mission.exitOpen()]), [1, false], 'charges that count, and the way out'); await plant(t, 'M'); t.same(await t.eval(() => [MO.mission.done, MO.mission.exitOpen()]), [2, true], 'charges that count, and the way out');
      await t.eval(() => { const e = MO.level.exit; __mo.tp(e.x, e.z, 0); }); await t.needs(() => MO.screen === 'done', 5000, 'you are at the treeline and the mission goes on'); await t.run(200); t.same([await t.text('#g-tries'), await t.eval(() => MO.save.missions.radiomast.done)], ['0', true], 'retries on the last screen, and the mission done');
      await t.load(true); t.check(/^Cleared/.test((await list(t))[7][0]), 'the mission is not marked Cleared when you open the page again');
    } },
    'falling brings you back in at your last charge, also when the page is opened again': { spec: mast, test: async t => {
      await deploy(t); await plant(t, 'R'); const there = () => t.eval(() => { const c = MO.level.targets[0].cp, p = MO.player; return [MO.mission.done, MO.level.targets.map(q => !!q.destroyed), p.alive, p.hp === p.cap, Math.hypot(p.pos.x - c.x, p.pos.z - c.z) < 2]; }), want = [1, [true, false, false], true, true, true]; t.same(await t.eval(() => (JSON.parse(localStorage['ironveil:save']).cp || {}).ids), ['R'], 'the charges in the save as soon as one went off');
      await t.eval(() => { MO.player.god = false; MO.enemies.clear(); MO.player.damage(9999, 0, 0, 'nade'); }); await t.needs(() => MO.screen === 'dead', 4000, 'no death screen'); t.same([await t.text('#d-head'), (await t.text('#d-line')).split('. ')[0]], ['Killed in action', 'A grenade got you'], 'the death screen'); await t.fits('the death screen');
      await t.run(300); await t.press('#b-retry'); await t.needs(() => MO.mission.state === 'play' && !MO.screen, 4000, 'Try again did not bring you back in'); t.same(await there(), want, 'charges, what is destroyed, and you back in where the last one was'); t.same(await t.eval(() => MO.mission.retries), 1, 'retries');
      await t.load(true); await t.press('#b-cont'); await t.needs(() => MO.mission.state === 'play' && !MO.screen, 4000, 'Continue did not begin'); t.same(await there(), want, 'the same after opening the page again and Continue');
    } },
    'a shot in the head kills, every shot costs a round, and R fills the magazine from the pouch': { spec: mast, test: async t => {
      await deploy(t); const am = () => t.eval(() => ['h-am', 'h-ar'].map(id => +document.getElementById(id).textContent.replace(/\D/g, '')));
      t.need(await t.eval(() => { const F = MO.phys; for (let z = -30; z < 60; z += 3) for (let x = -20; x < 30; x += 3) if (F.walkable(x, z) && F.walkable(x, z - 12) && F.los(x, 1.66, z, x, 1.6, z - 12) && F.los(x, 1.66, z, x, 0.5, z - 12) && F.floor(x, 0, z, 0.2) === 0 && F.floor(x, 0, z - 12, 0.2) === 0) { MO.squad.clear(); __mo.tp(x, z, 0); const s = window.__s = MO.enemies.spawn('r', x, z - 12, { face: 0 }); s.update(1 / 60); s.update = () => {}; return true; } return false; }), 'no open ground to shoot over');
      await t.page.mouse.move(683, 384); await t.run(200); const [mag, pouch] = await am(); await t.page.mouse.down({ button: 'right' }); await t.run(700);
      const shot = async up => { await t.eval(up => { const P = MO.player, s = __s, dx = s.hx - P.pos.x, dz = s.hz - P.pos.z; P.yaw = Math.atan2(-dx, -dz); P.pitch = Math.atan2(s.hy + up - P.pos.y - P.eye, Math.hypot(dx, dz)); }, up); await t.page.mouse.down(); await t.run(60); await t.page.mouse.up(); await t.run(700); };
      await shot(1.2); t.same([await t.eval(() => __s.alive), (await am())[0]], [true, mag - 1], 'a shot over his head: he stands, and one round is gone'); await shot(0); t.same([await t.eval(() => [__s.alive, MO.enemies.kills]), (await am())[0]], [[false, 1], mag - 2], 'a shot at his head: he falls, and one round is gone');
      await t.page.mouse.up({ button: 'right' }); await t.key('r', 60); await t.run(4500); t.same(await am(), [mag, pouch - 2], 'the magazine and the pouch after R');
    } },
    'holding the cross to the end clears the first mission and opens the second': { spec: { flags: save({ seen: { nightdrop: 1 }, last: 'nightdrop', cp: { id: 'nightdrop', ids: ['A', 'B', 'C'], pos: { x: -1.9, z: -66.8, yaw: 3.14 }, st: { squad: 2, holding: true }, time: 200, retries: 0, tl: [4, 20, 10] } }) }, test: async t => {
      const l = await list(t); t.same([l.length, l[0][1], l.slice(1).every(q => q[1] && q[0] === 'Locked')], [8, false, true], 'eight missions, the first open and the others locked'); await t.press('#b-cont'); await inPlay(t); await t.eval(() => { MO.player.god = true; MO.enemies.clear(); });
      await t.run(1000); t.same(await t.text('#h-clock'), 'Hold: 0:44', 'the clock a second in'); await t.eval(() => { MO.mission.state_().holdT = 1; }); await t.needs(() => MO.screen === 'done', 8000, 'the hold is over and the mission goes on'); await t.run(200); t.same(await t.text('#g-kills'), '4', 'enemies down, counting those from before the page was closed');
      await t.press('#b-next'); await t.load(true); t.same(await t.eval(() => MO.missions.current.id), 'bridge', 'the mission the page opens on'); const m = await list(t); t.check(/^Cleared/.test(m[0][0]) && !m[1][1] && m[2][1], 'the first is not cleared, or the second not open, or the third open too: ' + JSON.stringify(m.slice(0, 3)));
    } },
    'fast, accurate and without a retry is the top grade, and a worse finish takes nothing away': { spec: { ...mast, flags: save(left(['R', 'M'], 100, 0, [4, 20, 10])) }, test: async t => {
      const end = async () => { await goOn(t); await t.eval(() => { const e = MO.level.exit; __mo.tp(e.x, e.z, 0); }); await t.needs(() => MO.screen === 'done', 5000, 'you are at the way out and the mission goes on'); await t.run(200); return [...await t.eval(() => ['g-time', 'g-acc', 'g-kills', 'g-tries'].map(id => document.getElementById(id).textContent)), +/\d/.exec(await t.text('#g-of'))[0]]; }, kept = () => t.eval(() => { const r = JSON.parse(localStorage['ironveil:save']).missions.radiomast; return [r.done, r.best, r.time]; });
      const [time, ...rest] = await end(); t.check(/^1:4\d$/.test(time), 'the time on the last screen, from 1:40 on, is ' + time); t.same(rest, ['50%', '4', '0', 6], 'accuracy, enemies down, retries and the grade of six'); const good = await kept(); t.same(good.slice(0, 2), [true, 5], 'the mission done, and its grade kept'); const word = await t.text('#g-grade');
      await t.eval(cp => { const s = JSON.parse(localStorage['ironveil:save']); s.last = 'radiomast'; s.cp = cp; localStorage['ironveil:save'] = JSON.stringify(s); }, left(['R', 'M'], 3000, 4, [4, 100, 10]).cp); await t.load(true); t.same((await end()).slice(1), ['10%', '4', '4', 1], 'the same after a slow, wild one with four retries'); t.same(await kept(), good, 'what is kept: done, best grade and best time'); await t.press('#b-gquit'); t.check((await list(t))[7][0].endsWith(word), 'the list of missions does not say ' + word);
    } },
    'falling twice at the same place offers Recruit, where the same hit hurts less, and a wound heals': { spec: { ...mast, flags: save(left(['R'], 100, 0, [4, 20, 10])) }, test: async t => {
      const hurt = () => t.eval(() => { const P = MO.player, a = P.hp; P.god = false; P.damage(20, P.pos.x, P.pos.z - 5, 'r'); return a - P.hp; }), offer = () => t.eval(() => !document.getElementById('b-easy').hidden);
      await goOn(t); const a = await hurt(); t.check(a > 0, 'a hit takes no health'); const low = await t.eval(() => MO.player.hp); await t.run(6000); t.check(await t.eval(() => MO.player.hp) > low, 'six seconds after the hit nothing has healed'); await fall(t); t.same(await offer(), false, 'an easier level offered after the first fall'); await t.press('#b-retry'); await inPlay(t); await fall(t); t.need(await offer(), 'no easier level after the second fall at the same place');
      await t.press('#b-easy'); await inPlay(t); await t.eval(() => MO.enemies.clear()); t.same(await t.eval(() => [MO.settings.diff, MO.mission.done, MO.mission.retries]), ['recruit', 1, 2], 'the level, the charges done and the retries'); const b = await hurt(); t.check(b > 0 && b < a * 0.9, `the same hit takes ${a} on Regular and ${b} on Recruit`); await t.load(true); t.same(await t.eval(() => document.getElementById('s-diff').value), 'recruit', 'the level in Settings when the page is opened again');
    } },
    'if Marcel is shot the mission is lost, and Try again brings him back': { spec: { flags: save(left([], 300, 0, [4, 20, 10], 'clocktower', { phase: 'watch' })), query: '?m=clocktower&unlock=1&nocine=1' }, test: async t => {
      const him = () => t.eval(() => { const c = MO.missions.current.courier; return [c.live, c.hp]; }), hit = n => t.eval(n => { const c = MO.missions.current.courier; for (let i = 0; i < n; i++) c.hit({ x: c.x + 9, z: c.z }, 'r'); }, n); await goOn(t); await t.eval(() => { MO.player.god = true; }); const [live, hp] = await him(); t.need(live, 'Marcel is not on his way'); await hit(3); await t.run(3500); t.same([(await him())[0], await t.eval(() => MO.mission.state)], [true, 'play'], 'Marcel alive and the mission on after three hits');
      await hit(40); await t.needs(() => MO.screen === 'dead', 6000, 'Marcel is shot and the mission goes on'); t.same(await t.text('#d-head'), 'Mission failed', 'the death screen'); await t.run(300); await t.press('#b-retry'); await inPlay(t); t.same([await him(), await t.eval(() => [MO.player.alive, MO.mission.retries])], [[true, hp], [true, 1]], 'Marcel alive with all his health, you too, and the retries');
    } },
    'a fall counts as a retry, also when you quit and Continue': { spec: { ...mast, flags: save(left(['R', 'M'], 100, 0, [4, 20, 10])) }, test: async t => {
      await goOn(t); await fall(t); await t.press('#b-dquit'); await goOn(t); await t.eval(() => { const e = MO.level.exit; __mo.tp(e.x, e.z, 0); }); await t.needs(() => MO.screen === 'done', 5000, 'you are at the way out and the mission goes on'); await t.run(200); t.same(await t.text('#g-tries'), '1', 'retries on the last screen after a fall, Quit and Continue');
    } },
    [AGAIN]: { spec: { ...mast, flags: save(left(['R', 'M'], 100, 0, [4, 20, 10])) }, test: async t => {
      const cp = () => t.eval(() => { const c = JSON.parse(localStorage['ironveil:save']).cp; return [c.retries, c.tl, c.time > 103]; }), now = () => t.eval(() => [MO.mission.retries, Object.values(MO.mission.tally())]);
      await goOn(t); await t.run(4000); await t.eval(() => { MO.player.shots += 6; MO.player.hits += 2; }); await fall(t); const want = [1, [4, 26, 12]]; t.same(await cp(), [...want, true], 'retries, men down, rounds and hits, and the time, in the save after a fall'); await t.press('#b-retry'); await inPlay(t); t.same([await now(), (await cp()).slice(0, 2)], [want, want], 'the same after Try again, in the game and in the save');
      await fall(t); await t.load(true); await goOn(t); t.same(await now(), [2, [4, 26, 12]], 'after a second fall, opening the page again and Continue');
    } },
    [OWN]: { spec: { ...mast, flags: save(left(['R'], 100, 0, [4, 20, 10])) }, test: async t => {
      await goOn(t); await t.eval(() => { MO.enemies.clear(); MO.player.god = true; }); const q = await t.eval(() => MO.level.targets.find(o => o.id === 'M').id); await t.eval(id => { const L = MO.level, q = L.targets.find(o => o.id === id), r = (q.reach || 2.6) - 0.4; for (let k = 0; k < 16; k++) { const a = k * Math.PI / 8, x = q.x + Math.cos(a) * r, z = q.z + Math.sin(a) * r; if (MO.phys.walkable(x, z) && MO.mission.clear(q, x, 1.66, z)) { __mo.tp(x, z, Math.atan2(x - q.x, z - q.z)); return; } } }, q); await t.run(200); await t.key('e', 2600);
      await t.eval(() => { MO.player.god = false; MO.player.hp = 5; }); await t.needs(() => MO.screen === 'dead', 9000, 'your own charge beside you does nothing to you'); t.same(await t.eval(() => { const c = JSON.parse(localStorage['ironveil:save']).cp; return [c.ids, c.retries]; }), [['R', 'M'], 1], 'charges done and retries in the save');
      await t.run(300); await t.press('#b-dquit'); await goOn(t); t.same(await t.eval(() => MO.mission.retries), 1, 'retries after Quit and Continue');
    } },
    [TABS]: { spec: { ...mast, flags: save(left(['R'], 100, 0, [4, 20, 10])) }, test: async t => {
      const other = cp => t.eval(cp => { const s = JSON.parse(localStorage['ironveil:save']); if (cp) s.cp = { ...s.cp, ...cp }; else delete s.cp; localStorage['ironveil:save'] = JSON.stringify(s); }, cp), now = () => t.eval(() => { const c = JSON.parse(localStorage['ironveil:save']).cp; return c ? [c.ids, c.retries, c.time] : null; });
      await goOn(t); await other({ ids: ['R', 'M'], retries: 3, time: 400 }); await fall(t); t.same(await now(), [['R', 'M'], 3, 400], 'charges done, retries and seconds of the other tab, after a fall in this one'); await t.press('#b-dquit'); await goOn(t); t.same(await t.eval(() => [MO.mission.done, MO.mission.retries]), [2, 3], 'charges done and retries after Continue'); await other(null); await fall(t); t.same(await now(), null, 'the checkpoint of a mission the other tab has finished');
    } },
  },
  breaks: [
    { name: 'Quit undoes a fall', file: 'js/mission.js', find: 'down = true; keepFall();', put: '', test: 'a fall counts as a retry, also when you quit and Continue' },
    { name: 'your own charge undoes the fall', file: 'js/mission.js', find: 'down = true; keepFall();', put: 'down = true; keepFall(); down = false;', test: OWN },
    { name: 'an old tab puts its checkpoint back', file: 'js/mission.js', find: 'if (JSON.stringify(MO.save.cp) === mine) keep();', put: 'keep();', test: TABS },
    { name: 'Try again counts the fall twice', file: 'js/mission.js', find: '    down = false; const L', put: '    const L', test: AGAIN },
    { name: 'a fall counts twice after Continue', file: 'js/mission.js', find: 'M.retries + (down ? 1 : 0)', put: 'M.retries + (down ? 2 : 0)', test: AGAIN },
    { name: 'the pause screen does not stop the mission', file: 'js/main.js', find: "M.prev = M.state; M.state = 'pause';", put: 'M.prev = M.state;' },
    { name: 'settings are not kept', file: 'js/core.js', find: 'MO.store = (over) => {', put: 'MO.store = (over) => { return;' },
    { name: 'the way out never opens', file: 'js/mission.js', find: 'if (exitOn && !def.exitHold &&', put: 'if (false &&', test: 'a charge on the radio and one on the mast, then the treeline, finish the mission' },
    { name: 'Try again starts the mission over', file: 'js/main.js', find: "on('b-retry', () => deploy(true));", put: "on('b-retry', () => deploy(false));", test: 'falling brings you back in at your last charge, also when the page is opened again' },
    { name: 'a checkpoint is not kept for the next visit', file: 'js/mission.js', find: 'mine = JSON.stringify(MO.save.cp); MO.store();', put: 'mine = JSON.stringify(MO.save.cp);', test: 'falling brings you back in at your last charge, also when the page is opened again' },
    { name: 'a reload takes nothing from the pouch', file: 'js/weapon.js', find: 'S.ammo += n; S.reserve -= n; }', put: 'S.ammo += n; }', test: 'a shot in the head kills, every shot costs a round, and R fills the magazine from the pouch' },
    { name: 'a finished mission is not marked done', file: 'js/mission.js', find: 'sv.done = true;', put: '', test: 'holding the cross to the end clears the first mission and opens the second' },
    // (saving also keeps the better of what is stored and what is new, so these two write over what is stored first)
    { name: 'the last grade is the one kept', file: 'js/mission.js', find: 'sv.best = Math.max(sv.best || 0, pts);', put: 'sv.best = pts; MO.save.missions[def.id] = sv; MO.store(true);', test: 'fast, accurate and without a retry is the top grade, and a worse finish takes nothing away' },
    { name: 'a slower time is kept', file: 'js/mission.js', find: 'sv.time ? Math.min(sv.time, Math.round(M.time)) : Math.round(M.time)', put: '(sv.time = Math.round(M.time), MO.save.missions[def.id] = sv, MO.store(true), sv.time)', test: 'fast, accurate and without a retry is the top grade, and a worse finish takes nothing away' },
    { name: 'retries do not cost a grade', file: 'js/mission.js', find: '(M.retries === 0 ? 1 : 0)', put: '0', test: 'fast, accurate and without a retry is the top grade, and a worse finish takes nothing away' },
    { name: 'Recruit is never offered', file: 'js/mission.js', find: '&& (fell >= 2 || M.retries >= 2)', put: '&& false', test: 'falling twice at the same place offers Recruit, where the same hit hurts less, and a wound heals' },
    { name: 'a hit hurts the same on every level', file: 'js/player.js', find: 'n *= MO.hurtK || 1;', put: '', test: 'falling twice at the same place offers Recruit, where the same hit hurts less, and a wound heals' },
    { name: 'wounds do not heal', file: 'js/player.js', find: 'P.hp = Math.min(P.cap, P.hp + TP.regen * dt);', put: '', test: 'falling twice at the same place offers Recruit, where the same hit hurts less, and a wound heals' },
    { name: 'the mission goes on without Marcel', file: 'js/maps/clocktower.js', find: 'CR.failed = true; M.fail(\'Marcel is down. The plans are lost.\');', put: 'CR.failed = true;', test: 'if Marcel is shot the mission is lost, and Try again brings him back' },
    { name: 'Marcel cannot be hurt', file: 'js/maps/clocktower.js', find: 'if (CR.hp <= 0) down(by); };', put: 'CR.hp = 100; };', test: 'if Marcel is shot the mission is lost, and Try again brings him back' },
  ],
};
