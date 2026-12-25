// Agent 00X (the folder is blacktie): an admin-only preview
const menu = async t => { if (await t.seen('#noteOk')) await t.press('#noteOk'); };
// past a film, if one runs: one press goes to a slide with what matters, the next one goes on
const film = async t => { if (!await t.until(() => RP.Cine.on, 1200)) return; for (let n = 0; n < 4 && await t.eval(() => RP.Cine.on); n++) { await t.press('#fSkip'); await t.until(() => !RP.Cine.on, 1000); } await t.needs(() => !RP.Cine.on, 100, 'the film could not be skipped'); };
// a mission from its card, past the opening film
const open = async (t, id) => { await menu(t); await t.press('#btnPlay'); await t.press(`#missionList [data-m=${id}]`); await t.needs(id => RP.G.running && RP.G.mission.id === id, 8000, 'the mission did not open', id); await film(t); await t.run(300); };

// into the house, by way of the terrace: the first checkpoint
const inside = async t => { await t.eval(() => RP.G.player.pos.set(-171, 20.4, 8)); await t.needs(() => RP.G.mission.step === 1 && RP.Run.cp === 1, 2000, 'inside the villa, and the mission did not go on'); await t.run(300); };
const title = () => !document.querySelector('#results').hidden && document.querySelector('#resTitle').textContent;
// the rest of the villa: the ledger from the study and down the cliff steps, to the results
const ledger = async t => {
  await t.eval(() => { const l = RP.map.spots.ledger; RP.G.player.pos.set(l.x + 0.9, l.y - 0.8, l.z); }); await t.run(200); await t.key('e'); await t.needs(() => RP.G.mission.step === 2, 1500, 'E beside the ledger did not take it');
  await t.eval(() => RP.G.player.pos.set(-178, RP.W.ground(-178, 76, 12).y, 76)); await ends(t);
};
// a mission is over: past its last shot to the results
const ends = async t => { await t.needs(() => RP.G.over, 2500, 'the mission goes on'); if (await t.until(() => RP.Cine.on, 1200)) await t.press('#fSkip'); await t.needs(title, 9000, 'no results after the mission'); };
const again = async t => { await t.press('#resRetry'); await t.needs(() => RP.G.running && !RP.G.over, 8000, 'the button under the results did nothing'); await t.run(300); };
// nothing hurts the agent from here on
const safe = t => t.eval(() => { RP.G.player.godT = 1e9; });
// shots of the agent's that kill, for the first few guards still standing; how many went down
const shoot = (t, n = 99) => t.eval(n => { const p = RP.G.player, up = RP.G.guards.filter(g => g.alive).slice(0, n); up.forEach(g => g.takeDamage(9999, { from: p, dir: new THREE.Vector3(0, 0, 1), point: g.pos.clone(), bullet: true, weapon: RP.Weapons.DEFS.corsa })); return up.filter(g => !g.alive).length; }, n);
const row = (t, n) => t.eval(n => document.querySelectorAll('#resRows b')[n].textContent, n);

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
    'a guard shot costs the extra goal, being seen the Ghost; done clean, both are kept': async t => {
      const got = () => t.eval(() => { const s = JSON.parse(localStorage['blacktie:save']); return [s.done.villa.done, !!s.done.villa.ghost, ((s.goals || {}).villa || []).includes('hands')]; });
      await open(t, 'villa'); await safe(t); t.same(await shoot(t, 1), 1, 'guards down'); await inside(t); await t.key('Escape'); await t.press('#pRestart'); await t.run(500); await safe(t); t.same(await t.eval(() => [RP.G.mission.step, RP.G.guards.filter(g => !g.alive).length]), [1, 1], 'the step and the guards down after starting again from the checkpoint');
      await t.run(2600); await t.eval(() => { const g = RP.G.guards.find(g => g.alive && !g.seat), p = RP.G.player; p.pos.set(g.pos.x + Math.sin(g.yaw) * 3, g.pos.y, g.pos.z + Math.cos(g.yaw) * 3); }); await t.needs(() => !RP.G.mission.unseen, 4000, 'three metres in front of a guard, and he sees nobody'); await ledger(t); t.same(await got(), [true, false, false], 'done, the Ghost and the extra goal after a guard shot and one who saw you');
      await again(t); await inside(t); await ledger(t); t.same(await got(), [true, true, true], 'done, the Ghost and the extra goal after going in and out unseen'); await t.press('#resMenu'); await t.run(300); await t.press('#btnPlay'); t.check(await t.eval(() => /Ghost/.test(document.querySelector('.mwrap [data-m=villa]').textContent) && document.querySelectorAll('.mwrap [data-m=villa] .goal.on').length === 1), 'the card of the mission shows neither');
    },
    'Saint’s Square: three fights, each over when the last man is down': async t => {
      await open(t, 'piazza'); await safe(t); await t.eval(() => RP.G.player.pos.set(0.5, RP.W.ground(0.5, -1, 4).y, -1)); const all = await t.eval(() => RP.G.mission.waves.map(w => w.length)); let down = 0;
      for (let i = 0; i < 3; i++) {
        await t.needs(i => RP.G.mission.step === i + 1 && RP.G.mission.waveGuards && RP.G.mission.waveGuards[i], 14000, `fight ${i + 1} does not begin`, i); let n = 0; for (let k = 0; k < 9 && n < all[i] - 1; k++) { n += await shoot(t, all[i] - 1 - n); await t.run(700); } t.same(n, all[i] - 1, `down in fight ${i + 1} of ${all[i]}`);
        t.same(await t.eval(() => [RP.G.mission.step, !!RP.G.mission.next]), [i + 1, false], `the step with one man left in fight ${i + 1}, and the next fight on its way`); down += n + await shoot(t);
      }
      await t.needs(() => RP.G.mission.step === 4, 2000, 'all three fights are won, and the story does not go on'); await t.eval(() => RP.G.player.pos.set(30, 13, -20)); await t.needs(() => RP.G.over, 6000, 'beside the contact, and nothing happens'); await ends(t);
      t.same([await t.eval(title), await row(t, 1), await t.eval(() => RP.save.done.piazza.done)], ['Mission complete', String(down), true], 'the title, the men defeated and the mission done');
    },
    'a road run: the gates in order, only a better time counts, and a wreck ends it': async t => {
      await open(t, 'job-sprint'); const gate = async i => { await t.eval(i => { const g = RP.G.mission.gates[i], v = RP.G.player.vehicle; v.pos.set(g.x, g.y, g.z); }, i); await t.run(100); }, best = () => t.eval(() => (RP.save.done['job-sprint'] || {}).best);
      const run = async wait => { await t.key('e'); await t.needs(() => !!RP.G.player.vehicle && RP.G.mission.step === 1, 4000, 'E by the door did not get you in'); await t.run(wait); const n = await t.eval(() => RP.G.mission.gates.length); await gate(n - 1); t.same(await t.eval(() => [RP.G.mission.gi, RP.G.over]), [0, false], 'gates passed and the run over, after driving to the last gate at once'); for (let i = 0; i < n; i++) await gate(i); await ends(t); t.same(await t.eval(title), 'Job done', 'the title of the results'); };
      await run(3000); const a = await best(); t.check(a > 3 && a < 15, `the best time is ${a}`); await again(t); await run(6000); t.same(await best(), a, 'the best time after a slower run'); t.check(await row(t, 0) !== await row(t, 2), 'a slower run shows the best time as its own');
      await again(t); await run(500); const b = await best(); t.check(b < a, `the best time after a faster run is ${b}, before it ${a}`); await again(t); await t.key('e'); await t.needs(() => RP.G.mission.step === 1, 4000, 'E by the door did not get you in'); await t.eval(() => RP.Vehicles.harm(RP.G.player.vehicle, 9999)); await t.needs(title, 6000, 'the car is a wreck, and the run goes on'); t.check(await t.eval(title) !== 'Job done', 'a run that ended in a wreck counts as done'); t.same(await best(), b, 'the best time after a wreck'); await again(t); t.same(await t.eval(() => [RP.G.mission.step, RP.G.player.alive]), [0, true], 'the step and the agent after Retry');
    },
    'free roam: a fall ends nothing, and the guards who are down stay down': async t => {
      await open(t, 'free'); const now = () => t.eval(() => [RP.G.guards.filter(g => g.alive).length, RP.G.player.alive, RP.G.player.hp, document.querySelector('#results').hidden]), [all] = await now(); t.same(await shoot(t, 3), 3, 'guards down'); await t.run(1500);
      await t.eval(() => { const p = RP.G.player; p.godT = 0; p.takeDamage(9999, {}); }); await t.needs(() => !RP.G.player.alive, 500, 'the agent is not down'); await t.needs(() => RP.G.player.alive, 6000, 'the agent does not get up again'); await t.run(300); t.same(await now(), [all - 3, true, 100, true], 'guards standing, the agent up, the health and no results');
      await t.load(true); await menu(t); await t.press('#btnGoOn'); await t.needs(() => RP.G.running, 8000, 'Continue did nothing'); await t.run(300); t.same(await t.eval(() => [RP.G.mission.id, RP.G.guards.filter(g => g.alive).length]), ['free', all - 3], 'the mission and the guards standing after opening the game again'); await safe(t); await shoot(t); await ends(t); t.same([await t.eval(title), await row(t, 0)], ['Mission complete', String(all)], 'the title and the guards down on the results');
    },
  },
  breaks: [
    { name: 'a won mission is not kept', file: 'js/core.js', find: 'localStorage.setItem(GKEY, JSON.stringify(RP.save));', put: '', test: 'out with the ledger: the mission is won, and stays won' },
    { name: 'no checkpoints', file: 'js/main.js', find: 'if (s.checkpoint) { Run.cp = mm.step;', put: 'if (s.checkpoint) { Run.cp = 0;', test: 'killed, you go on from the checkpoint, and so after a reload' },
    { name: 'a reload forgets the mission', file: 'js/main.js', find: 'try { sessionStorage.setItem(KEEP, JSON.stringify(', put: 'try { (() => {})(KEEP, JSON.stringify(', test: 'killed, you go on from the checkpoint, and so after a reload' },
    { name: 'guards can be taken from any side', file: 'js/player.js', find: 'if (behind < 0.35) return;', put: '', test: 'a guard taken from behind goes down, one who faces you does not' },
    { name: 'a retry mends a lost goal', file: 'js/goals.js', find: 'lost: st.lost.slice(), did:', put: 'lost: [], did:', test: 'a guard shot costs the extra goal, being seen the Ghost; done clean, both are kept' },
    { name: 'a Ghost whom everybody saw', file: 'js/main.js', find: "if ((d.id === 'villa' || d.ghost) && mm.unseen) rec.ghost = true;", put: "if (d.id === 'villa' || d.ghost) rec.ghost = true;", test: 'a guard shot costs the extra goal, being seen the Ghost; done clean, both are kept' },
    { name: 'a goal is earned and not kept', file: 'js/goals.js', find: 'RP.save.goals[m].push(id); fresh.push(id);', put: 'fresh.push(id);', test: 'a guard shot costs the extra goal, being seen the Ghost; done clean, both are kept' },
    { name: 'a fight is over with one man left', file: 'js/missions.js', find: 'if (!left) return true;', put: 'if (left < 2) return true;', test: 'Saint’s Square: three fights, each over when the last man is down' },
    { name: 'the results count nobody', file: 'js/ai.js', find: 'RP.G.player.kills++; RP.Alert', put: 'RP.Alert', test: 'Saint’s Square: three fights, each over when the last man is down' },
    { name: 'the last time is the best', file: 'js/main.js', find: 'Math.max(old, v) : Math.min(old, v);', put: 'Math.max(old, v) : v;', test: 'a road run: the gates in order, only a better time counts, and a wreck ends it' },
    { name: 'any gate counts as the next', file: 'js/jobs.js', find: 'if (Math.hypot(g.x - p.pos.x, g.z - p.pos.z) < g.r && Math.abs(g.y - p.pos.y) < 5) {', put: 'if (m.gates.some(function (g) { return Math.hypot(g.x - p.pos.x, g.z - p.pos.z) < g.r; })) {', test: 'a road run: the gates in order, only a better time counts, and a wreck ends it' },
    { name: 'a wreck drives on', file: 'js/jobs.js', find: 'if (!m.ride || !m.ride.dead) return false;', put: 'return false;', test: 'a road run: the gates in order, only a better time counts, and a wreck ends it' },
    { name: 'a fall in free roam is the end', file: 'js/main.js', find: 'if (G.mission.def.safe) Run.due =', put: 'if (0) Run.due =', test: 'free roam: a fall ends nothing, and the guards who are down stay down' },
    { name: 'the guards you took down are back', file: 'js/main.js', find: 'if (was && was.down) {', put: 'if (0) {', test: 'free roam: a fall ends nothing, and the guards who are down stay down' },
    { name: 'pause does not stop the game', file: 'js/main.js', find: 'G.paused = on; sound();', put: 'G.paused = false; sound();' },
    { name: 'settings are not kept', file: 'js/core.js', find: 'try { localStorage.setItem(SKEY, JSON.stringify(RP.settings)); } catch (e) {}', put: '' },
  ],
};
