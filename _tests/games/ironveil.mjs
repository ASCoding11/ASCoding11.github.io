// WWII: Frontline (preview). Rules are tried in the last mission (two charges and a way out) and at the end of the first.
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
      await deploy(t); await plant(t, 'R'); const there = () => t.eval(() => { const c = MO.level.targets[0].cp, p = MO.player; return [MO.mission.done, MO.level.targets.map(q => !!q.destroyed), p.alive, p.hp === p.cap, Math.hypot(p.pos.x - c.x, p.pos.z - c.z) < 2]; }), want = [1, [true, false, false], true, true, true];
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
  },
  breaks: [
    { name: 'the pause screen does not stop the mission', file: 'js/main.js', find: "M.prev = M.state; M.state = 'pause';", put: 'M.prev = M.state;' },
    { name: 'settings are not kept', file: 'js/core.js', find: 'MO.store = (over) => {', put: 'MO.store = (over) => { return;' },
    { name: 'the way out never opens', file: 'js/mission.js', find: 'if (exitOn && !def.exitHold &&', put: 'if (false &&', test: 'a charge on the radio and one on the mast, then the treeline, finish the mission' },
    { name: 'Try again starts the mission over', file: 'js/main.js', find: "on('b-retry', () => deploy(true));", put: "on('b-retry', () => deploy(false));", test: 'falling brings you back in at your last charge, also when the page is opened again' },
    { name: 'a checkpoint is not kept for the next visit', file: 'js/mission.js', find: 'tl: Object.values(M.tally()) }; MO.store();', put: 'tl: Object.values(M.tally()) };', test: 'falling brings you back in at your last charge, also when the page is opened again' },
    { name: 'a reload takes nothing from the pouch', file: 'js/weapon.js', find: 'S.reserve -= n; W.reloading = false;', put: 'W.reloading = false;', test: 'a shot in the head kills, every shot costs a round, and R fills the magazine from the pouch' },
    { name: 'a finished mission is not marked done', file: 'js/mission.js', find: 'sv.done = true;', put: '', test: 'holding the cross to the end clears the first mission and opens the second' },
  ],
};
