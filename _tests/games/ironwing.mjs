// WWII: Ironwing (preview)
const flags = more => ({ 'ironwing:preview': '1', 'ironwing:terms': '1', 'ironwing:save': JSON.stringify({ v: 2, diff: 0, missions: { school: { done: true } }, settings: {}, cp: null, seen: { school: 1, dawnstrike: 1 }, last: null, ...more }) });
const flying = () => IW.state() === 'play' && !IW.touchUI.blocked;
// Dawn Strike, in the air: nothing can hurt you and no fighters are about
const strike = async t => {
  await t.press('#mContinue'); await t.press('#bGo'); await t.needs(() => IW.state() === 'play', 15000, 'the mission never began'); await t.eval(() => { IW.player.damage = () => {}; IW.units.planes.forEach(e => { if (!e.isPlayer && e.team === 'red') e.gone = true; }); IW.units.spawnPlane = (f => o => { const e = f(o); if (o.tag === 'cap') e.gone = true; return e; })(IW.units.spawnPlane); });
};
const air = (t, x, y, z, dx, dy, dz, v) => t.eval(([x, y, z, dx, dy, dz, v]) => IW.mission.airStart(new THREE.Vector3(x, y, z), new THREE.Vector3(dx, dy, dz), v), [x, y, z, dx, dy, dz, v]);
const sink = t => t.eval(() => { const s = IW.units.byTag('dd').find(s => s.alive); s.damage(1e6, IW.player, 'bomb', s.pos); });
const orders = t => t.eval(() => Object.fromEntries(IW.mission.objs.map(o => [o.id, o.state])));
const plan = t => t.eval(() => [...document.querySelectorAll('#missionList .st-tx')].map(e => e.textContent));

export default {
  flags: { 'ironwing:preview': '1' }, limit: 300, plain: true,
  ready: () => window.IW && IW.state && IW.state() === 'menu' && IW.booted && !LoadScreen.up,
  start: async t => {
    if (await t.seen('#gateOk')) await t.press('#gateOk'); await t.press('#mContinue'); await t.press('#bGo'); await t.needs(() => IW.state() === 'film', 15000, 'the film before the first mission never began'); await t.run(700); await t.press('#cSkip'); await t.run(200); if (await t.seen('#cSkip')) await t.press('#cSkip'); await t.run(300);
    if (await t.seen('#portraitGo')) await t.press('#portraitGo');
  },
  playing: flying,
  now: () => { const P = IW.player, e = IW.units.ships[0]; return [IW.mission.time, P.pos.x, P.pos.y, P.pos.z, P.throttle, e.pos.z].map(v => +v.toFixed(2)); },
  play: async t => {
    if (t.touch) { const [x, y] = await t.mid('#tThr'), h = await t.eval(() => document.querySelector('#tThr').getBoundingClientRect().height / 2 - 8); await t.drag(x, y + h, x, y - h, 1500); await t.press('#tFire'); const [sx, sy] = await t.mid('#tStick'); await t.drag(sx, sy, sx, sy + 40, 900); }
    else { await t.key('w', 1800); await t.page.mouse.move(700, 384); await t.run(100); await t.page.mouse.move(700, 360); await t.page.mouse.down(); await t.run(200); await t.page.mouse.up(); await t.run(600); }
  },
  pause: t => (t.touch ? t.press('#tPause') : t.key('Escape')), paused: () => IW.state() === 'paused' && !document.querySelector('#pause').hidden, resume: t => t.press('#pResume'),
  more: t => t.run(700),
  restart: async t => { await (t.touch ? t.press('#tPause') : t.key('Escape')); await t.press('#pRestart'); await t.needs(() => IW.state() === 'play', 15000, 'Restart mission did not start it over'); },
  fresh: () => IW.mission.time < 1 && IW.player.grounded && IW.player.throttle < 0.05,
  toSave: async t => { await (t.touch ? t.press('#tPause') : t.key('Escape')); await t.press('#pause [data-go=settings]'); await t.eval(() => { for (const [id, v] of [['sVol', 0.3], ['sSens', 1.5]]) { const e = document.getElementById(id); e.value = v; e.dispatchEvent(new Event('input')); } }); await t.press('#settings [data-go=back]'); },
  savedAt: async t => { await t.press('#title [data-go=settings]'); },
  saves: ['ironwing:save'], saved: () => [document.querySelector('#sVol').value, document.querySelector('#sSens').value, IW.missions.pick().id],

  rules: {
    'rounds from your guns bring an enemy down, and are counted': { spec: { flags: flags() }, test: async t => {
      await strike(t); await air(t, -9000, 900, -9000, 0, 0, 1, 120); await t.eval(() => { const P = IW.player, V = THREE.Vector3; const e = window.__e = IW.units.spawnPlane({ kind: 'raider', team: 'red', role: 'drone', pos: new V(-9000, 900, -8700), dir: new V(0, 0, 1), home: new V(-9000, 0, 90000), ring: 90000, alt: 900, droneSpeed: 120, tag: 'mine' }); window.__pin = setInterval(() => { if (e.alive) { e.pos.copy(P.fwd()).multiplyScalar(300).add(P.pos); } }, 16); });
      await t.page.mouse.move(683, 384); await t.run(400); const ammo = await t.eval(() => IW.player.ammo); await t.page.mouse.down(); await t.needs(() => !__e.alive, 6000, 'six seconds of fire at a machine 300 m ahead did not bring it down'); await t.page.mouse.up(); await t.run(300);
      const r = await t.eval(() => { const s = IW.mission.stats; return { kills: s.kills, shots: s.shots, hits: s.hits, ammo: IW.player.ammo }; }); t.same(r.kills, 1, 'kills'); t.check(r.hits > 0 && r.hits <= r.shots, `hits (${r.hits}) are not a part of the shots (${r.shots})`); t.same(ammo - r.ammo, r.shots, 'rounds gone from the belts, against rounds fired');
    } },
    'a bomb on each destroyer and a landing win Dawn Strike, and open the next mission': { spec: { flags: flags(), limit: 300 }, test: async t => {
      await t.press('#title [data-go=campaign]'); t.same((await plan(t)).slice(1, 3), ['Next', 'Locked'], 'Dawn Strike and the mission after it, on the plan'); await t.press('#campaign [data-go=title]'); await strike(t); await air(t, -9000, 900, -9000, 0, 0, 1, 120); await t.run(300); t.same(await orders(t), { takeoff: 'done', dd: 'active', cruiser: 'active' }, 'the orders once you are up');
      // over the first one with the ring on her, and let go
      t.need(await t.eval(() => { const V = THREE.Vector3, P = IW.player, s = IW.units.byTag('dd')[0], place = (x, z) => IW.mission.airStart(new V(x, 250, z), new V(0, 0, 1), 125); place(s.pos.x, s.pos.z - 900); for (let i = 0; i < 6; i++) { const r = IW.combat.predictBomb(P); place(P.pos.x + s.pos.x - r.show.x, P.pos.z + s.pos.z - r.show.z); } const r = IW.combat.predictBomb(P); return r.show.clone().sub(s.pos).setY(0).length() < 5; }), 'the ring could not be put on the destroyer');
      await t.key('b', 60); t.same(await t.eval(() => IW.player.bombs), 1, 'bombs left'); await t.run(9000); t.same(await t.eval(() => [IW.units.alive('dd'), (IW.save.cp || {}).mission]), [1, 'dawnstrike'], 'destroyers afloat after the bomb, and the checkpoint'); await sink(t); await t.run(200); t.same((({ dd, land }) => [dd, land])(await orders(t)), ['done', 'active'], 'the orders with both sunk');
      await t.eval(() => { const d = IW.units.decks()[0], w = d.toWorld(0, 160, -2200); IW.mission.airStart(w, d.dir.clone().setY(0), 80); }); await t.key('l', 900); await t.needs(() => IW.state() === 'results', 90000, 'you never came home'); await t.run(300);
      t.same([await t.text('#rTitle'), await t.text('#rMedalTx')], ['Dawn Strike: complete', 'Silver medal'], 'the last screen, with both wingmen home in under three minutes'); await t.load(true); await t.press('#title [data-go=campaign]'); t.same((await plan(t)).slice(1, 3), ['Flown', 'Next'], 'the same two on the plan when the page is opened again');
    } },
    'flying into the sea loses it, and the checkpoint brings back what you had done, also another day': { spec: { flags: flags() }, test: async t => {
      await strike(t); await air(t, -9000, 900, -9000, 0, 0, 1, 120); await t.run(300); await sink(t); await t.run(300); await air(t, -9000, 90, -9000, 0, -3, 1, 150);      // (straight down: nobody can pull out of that)
       await t.needs(() => !document.querySelector('#failed').hidden, 9000, 'you flew into the sea and the mission goes on'); await t.run(300); t.check(/sea|water/i.test(await t.text('#fWhy')), 'the screen says: ' + await t.text('#fWhy'));
      const back = async how => { await t.press(how); await t.needs(() => IW.state() === 'play', 15000, how + ' did not begin'); await t.run(200); t.same(await t.eval(() => [IW.units.alive('dd'), IW.mission.cp, IW.player.alive, IW.player.grounded]), [1, 1, true, false], 'destroyers afloat, checkpoint, you alive, on a deck'); };
      await back('#fCp'); await t.load(true); t.same(await t.text('#mContinueTx'), 'from checkpoint 1', 'what Continue says'); await back('#mContinue');
    } },
  },
  breaks: [
    { name: 'the pause screen does not stop the flight', file: 'js/main.js', find: "state = 'paused'; IW.input.clear();", put: 'IW.input.clear();' },
    { name: 'nothing is saved', file: 'js/core.js', find: 'IW.persist = function () { if (IW.test) return;', put: 'IW.persist = function () { return;' },
    { name: 'a kill of yours is not counted', file: 'js/mission.js', find: 'if (v.isPlane) { M.stats.kills++;', put: 'if (v.isPlane) {', test: 'rounds from your guns bring an enemy down, and are counted' },
    { name: 'landing does not end the mission', file: 'js/missions/dawnstrike.js', find: "M.done('land'); M.after(2.5, () => M.complete());", put: "M.done('land');", test: 'a bomb on each destroyer and a landing win Dawn Strike, and open the next mission' },
    { name: 'a mission flown is not marked', file: 'js/mission.js', find: 'rec.done = true;', put: '', test: 'a bomb on each destroyer and a landing win Dawn Strike, and open the next mission' },
    { name: 'the checkpoint forgets what is sunk', file: 'js/mission.js', find: 'dead: [...M.killed]', put: 'dead: []', test: 'flying into the sea loses it, and the checkpoint brings back what you had done, also another day' },
  ],
};
