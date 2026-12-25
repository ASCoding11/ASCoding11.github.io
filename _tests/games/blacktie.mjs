// Agent 00X (the folder is blacktie): an admin-only preview
const menu = async t => { if (await t.seen('#noteOk')) await t.press('#noteOk'); };
// past a film, if one runs
const film = async t => { if (!await t.until(() => RP.Cine.on, 1200)) return; await t.press('#fSkip'); await t.needs(() => !RP.Cine.on, 4000, 'the film could not be skipped'); };
// a mission from its card, past the opening film
const open = async (t, id) => { await menu(t); await t.press('#btnPlay'); await t.press(`#missionList [data-m=${id}]`); await t.needs(id => RP.G.running && RP.G.mission.id === id, 8000, 'the mission did not open', id); await film(t); await t.run(300); };

// into the house, by way of the terrace: the first checkpoint
const inside = async t => { await t.eval(() => RP.G.player.pos.set(-171, 20.4, 8)); await t.needs(() => RP.G.mission.step === 1 && RP.Run.cp === 1, 2000, 'inside the villa, and the mission did not go on'); await t.run(300); };
const title = () => !document.querySelector('#results').hidden && document.querySelector('#resTitle').textContent;

export default {
  limit: 600, // (without a graphics card its first picture takes half a minute, more on a busy machine)
  flags: { 'blacktie:preview': '1', 'blacktie:settings': '{"quality":"low"}' },
  ready: () => window.__ready && !document.querySelector('#ls'),
  start: t => open(t, 'villa'),
  playing: () => RP.G.running && !RP.G.paused && !RP.G.over && !RP.Cine.on && !document.querySelector('.screen:not([hidden])'),
  now: () => [RP.G.time.toFixed(1), RP.G.player.pos.x.toFixed(1), RP.G.player.pos.z.toFixed(1)],
  play: async t => {
    const p = await t.eval(() => [RP.G.player.pos.x, RP.G.player.pos.z]);
    if (t.touch) { await t.drag(80, 560, 80, 510, 1400); await t.press('#tStealth'); await t.drag(280, 300, 340, 300, 400); } else { await t.key('w', 1400); await t.key('c'); await t.page.mouse.move(800, 380); await t.run(400); }
    const q = await t.eval(() => [RP.G.player.pos.x, RP.G.player.pos.z, RP.G.player.stealth]); t.check(Math.hypot(p[0] - q[0], p[1] - q[1]) > 2, 'the agent did not walk'); t.check(q[2], 'Sneak did nothing');
  },
  pause: t => (t.touch ? t.press('#tPause') : t.key('Escape')), paused: () => !document.querySelector('#pause').hidden && RP.G.paused, resume: t => t.press('#pResume'),
  more: async t => { if (t.touch) { await t.drag(80, 560, 115, 525, 700); } else await t.key('d', 700); },
  restart: async t => { await (t.touch ? t.press('#tPause') : t.key('Escape')); await t.press('#pAgain'); await t.fits('the question'); await t.press('#pYes'); },
  fresh: () => RP.G.time < 1 && Math.hypot(RP.G.player.pos.x + 146, RP.G.player.pos.z + 14) < 1.5,
  toSave: async t => { await (t.touch ? t.press('#tPause') : t.key('Escape')); await t.press('#pSettings'); await t.fits('the settings'); await t.eval(() => { const s = document.querySelector('#sD'); s.value = 'hard'; s.dispatchEvent(new Event('change', { bubbles: true })); }); await t.run(300); },
  saves: ['blacktie:settings'], saved: () => RP.settings.difficulty,

  rules: {
    'out with the ledger: the mission is won, and stays won': async t => {
      await open(t, 'villa'); await inside(t); await t.eval(() => { const l = RP.map.spots.ledger; RP.G.player.pos.set(l.x + 0.9, l.y - 0.8, l.z); }); await t.run(200); await t.key('e'); await t.needs(() => RP.G.mission.step === 2, 1500, 'E beside the ledger did not take it');
      await t.eval(() => RP.G.player.pos.set(-178, RP.W.ground(-178, 76, 12).y, 76)); await t.needs(() => RP.G.over, 1500, 'down the cliff steps with the ledger, and the mission goes on'); if (await t.until(() => RP.Cine.on, 1200)) await t.press('#fSkip'); await t.needs(title, 9000, 'no results after the mission'); await t.fits('the results');
      t.same(await t.eval(title), 'Mission complete', 'the title of the results'); t.same(await t.eval(() => { const d = JSON.parse(localStorage['blacktie:save']).done; return [Object.keys(d), d.villa.done, d.villa.best > 0 && d.villa.best < 60]; }), [['villa'], true, true], 'the missions done and the time'); t.same(await t.text('#resNext'), 'Next mission', 'the first button');
      await t.load(true); t.check(await t.eval(() => RP.save.done.villa && RP.save.done.villa.done && document.querySelector('#btnGoOn').hidden), 'after opening the game again the mission is not done');
    },
    'killed, you go on from the checkpoint, and so after a reload': async t => {
      await open(t, 'villa'); await inside(t); await t.run(1000); const a = await t.eval(() => RP.Run.cpPos.toArray().map(Math.round)); await t.eval(() => { const p = RP.G.player; p.pos.set(-146, 45, -14); }); await t.needs(() => !RP.G.player.alive, 6000, 'a fall of 30 m did not kill the agent'); await t.needs(title, 5000, 'dead, and nothing came of it');
      t.same([await t.eval(title), await t.text('#resRetry'), await t.eval(() => localStorage['blacktie:save'] && JSON.parse(localStorage['blacktie:save']).done.villa)], ['Mission failed', 'Retry from checkpoint', undefined], 'the title, the button and the mission saved as done'); await t.press('#resRetry'); await t.needs(() => RP.G.running && !RP.G.over, 8000, 'Retry did nothing');
      const now = () => t.eval(() => [RP.G.mission.step, RP.G.player.hp, RP.G.player.pos.toArray().map(Math.round)]); t.same(await now(), [1, 100, a], 'the step, the health and the place'); await t.load(true); await menu(t); t.same(await t.text('#btnGoOn'), 'Continue: Lemon Light', 'the first button after opening the game again'); await t.press('#btnGoOn'); await t.needs(() => RP.G.running, 8000, 'Continue did nothing'); await t.run(200); t.same(await now(), [1, 100, a], 'the step, the health and the place after it');
    },
    'a guard taken from behind goes down, one who faces you does not': async t => {
      await open(t, 'villa'); await t.key('c'); const go = side => t.eval(side => { const g = window.__g = window.__g || RP.G.guards.filter(g => g.alive && !g.seat).sort((a, b) => a.pos.distanceTo(RP.G.player.pos) - b.pos.distanceTo(RP.G.player.pos))[0], p = RP.G.player; g.aware = 0; p.pos.set(g.pos.x - Math.sin(g.yaw) * 1.1 * side, g.pos.y, g.pos.z - Math.cos(g.yaw) * 1.1 * side); p.yaw = g.yaw + (side < 0 ? Math.PI : 0); return !!RP.Player.takedownTarget(p); }, side);
      t.check(!await go(-1), 'a guard can be taken from in front'); t.check(await go(1), 'a guard cannot be taken from behind'); await t.key('r'); await t.needs(() => __g.ko || !__g.alive, 4000, 'R behind him did nothing'); await t.run(1500); t.same(await t.eval(() => RP.Run.stats.takedowns), 1, 'takedowns counted');
    },
  },
  breaks: [
    { name: 'a won mission is not kept', file: 'js/core.js', find: 'localStorage.setItem(GKEY, JSON.stringify(RP.save));', put: '', test: 'out with the ledger: the mission is won, and stays won' },
    { name: 'no checkpoints', file: 'js/main.js', find: 'if (s.checkpoint) { Run.cp = mm.step;', put: 'if (s.checkpoint) { Run.cp = 0;', test: 'killed, you go on from the checkpoint, and so after a reload' },
    { name: 'a reload forgets the mission', file: 'js/main.js', find: 'try { sessionStorage.setItem(KEEP, JSON.stringify(', put: 'try { (() => {})(KEEP, JSON.stringify(', test: 'killed, you go on from the checkpoint, and so after a reload' },
    { name: 'guards can be taken from any side', file: 'js/player.js', find: 'if (behind < 0.35) return;', put: '', test: 'a guard taken from behind goes down, one who faces you does not' },
    { name: 'pause does not stop the game', file: 'js/main.js', find: 'G.paused = on; sound();', put: 'G.paused = false; sound();' },
    { name: 'settings are not kept', file: 'js/core.js', find: 'try { localStorage.setItem(SKEY, JSON.stringify(RP.settings)); } catch (e) {}', put: '' },
  ],
};
