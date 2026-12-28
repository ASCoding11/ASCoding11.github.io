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

const HOLD = 'Hold the Square: a wave counts at once when its last man is down, your fall is the end, and the most waves are the best';
const GUN = 'every shot is a round out of the magazine, R fills it from the pocket, and an ammo case and a longer magazine give more';
const HURT = 'armour takes its part of a hit to the body, a guard hurts more on Hard, and health comes back with first aid or in peace';
const CASES = 'Three Cases: in any order, and after a fall you have them still, with your parts and the clock running on';
// the agent falls; to the results
const fall = async t => { await t.eval(() => { const p = RP.G.player; p.godT = 0; p.takeDamage(9999, {}); }); await t.needs(title, 9000, 'the agent is dead, and nothing came of it'); };
// a pickup at the agent's feet, and a moment to take it
const drop = async (t, kind) => { await t.eval(k => { const p = RP.G.player.pos; window.__it = RP.Run.pickup(k, p.x, p.z, p.y); }, kind); await t.run(300); };
const taken = t => t.eval(() => !RP.Items.list.includes(__it));
const FILMS = 'an opening film is shown to its slide and past it with Space, only the first time, and the mission is drawn after it';
const FILMS2 = 'the same for the films of Coast Road and The Blue Door';
// a mission's film with Space, as at the first visit; were there pictures all along, and is the loading screen gone?
const watch = async (t, id) => {
  const seen = async what => { const a = await t.eval(() => RP.R.frame); await t.run(1000); const n = await t.eval(a => RP.R.frame - a, a); t.check(n > 20, `${id}: ${n} pictures in a second of ${what}`); };
  await menu(t); await t.press('#btnPlay'); await t.press(`#missionList [data-m=${id}]`); await t.needs(() => RP.Cine.on, 8000, `${id}: no film before the mission`); await t.run(500); await seen('the film'); t.check(await t.eval(() => !document.querySelector('#ls')), `${id}: the loading screen stays`);
  await t.key(' '); await t.run(1000); await t.key(' '); await t.needs(() => !RP.Cine.on, 3000, `${id}: Space did not go past the film`); const x = await t.eval(() => RP.G.player.pos.x + RP.G.player.pos.z); await t.key('w', 1000); t.check(await t.eval(x => Math.abs(RP.G.player.pos.x + RP.G.player.pos.z - x) > 0.5, x), `${id}: W does nothing after the film`); await seen('the mission');
};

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
    [HOLD]: async t => {
      const held = () => t.eval(() => RP.G.mission.held), best = () => t.eval(() => ((JSON.parse(localStorage['blacktie:save'] || '{}').done || {})['job-hold'] || {}).best || 0), things = () => t.eval(() => RP.Items.list.filter(i => /^(ammo|health|armour)$/.test(i.kind) && !i.amount).length);
      // the next wave: how many men it has
      const wave = async () => { await safe(t); await t.needs(() => !!RP.G.mission.men, 12000, 'the next wave does not come'); const h = await held(), n = await t.eval(() => RP.G.mission.men.length); t.same(await shoot(t, n - 1), n - 1, 'men down'); await t.run(300); t.same(await held(), h, 'waves held with one man of the wave left'); await shoot(t); await t.needs(h => RP.G.mission.held === h + 1, 1000, 'the last man is down, and the wave does not count', h); return n; };
      await open(t, 'job-hold'); t.same([await held(), await things()], [0, 0], 'waves held and things to pick up at the start'); const a = await wave(); t.same(await best(), 1, 'the best in the save, in the middle of the job'); t.check(await things() > 0, 'nothing to pick up after the first wave'); await wave(); const c = await wave(); t.check(c > a, `the third wave has ${c} men, the first ${a}`);
      await fall(t); t.check(await t.eval(title) !== 'Job done', 'a fall is a job done'); const end = [await row(t, 0), await row(t, 1), await row(t, 2)]; t.check(end[0] === '3' && /[a-z]/i.test(end[1]) && /3/.test(end[2]), 'waves, medal and best on the results: ' + end.join(', '));
      await again(t); t.same(await held(), 0, 'waves held after starting again'); await wave(); await fall(t); const two = [await row(t, 0), await row(t, 1), await row(t, 2)]; t.check(two[0] === '1' && !/[a-z]/i.test(two[1]) && two[2] === end[2], 'waves, medal and best after a run of one wave: ' + two.join(', ')); await t.load(true); await menu(t); await t.press('#btnPlay'); t.check((await t.text('#missionList [data-m=job-hold] .mdone')).includes(end[2]), 'the best is not on the card after opening the game again');
    },
    [GUN]: async t => {
      await open(t, 'free'); await safe(t); const gun = () => t.eval(() => { const g = RP.G.player.inv.corsa; return [g.mag, g.reserve]; }), full = () => t.eval(() => RP.Player.def(RP.G.player).mag), m = t.page.mouse, fire = async n => { for (let i = 0; i < n; i++) { await m.down(); await t.run(80); await m.up(); await t.run(220); } }, load = async () => { await t.key('r'); await t.run(300); await t.needs(() => !RP.G.player.reload, 6000, 'the gun is never loaded'); };
      const cap = await full(); await t.eval(n => { RP.G.player.inv.corsa = { mag: 5, reserve: n - 3 }; }, cap); await m.move(700, 300); await fire(3); t.same(await gun(), [2, cap - 3], 'rounds in the gun and the pocket after three shots'); await load(); t.same(await gun(), [cap - 1, 0], 'the same after R, with a round too few for a full magazine'); await load(); t.same(await gun(), [cap - 1, 0], 'the same after R with nothing in the pocket');
      await fire(cap - 1); t.same(await gun(), [0, 0], 'rounds after firing them all'); await fire(1); t.check(await t.eval(() => RP.G.player.cur !== 'corsa'), 'an empty gun stays in the hand'); await drop(t, 'ammo'); const more = (await gun())[1]; t.check(more > 0 && await taken(t), 'an ammo case fills no pocket');
      await t.eval(() => RP.Player.equip(RP.G.player, 'corsa')); await t.run(900); await drop(t, 'mod:extmag'); const long = await full(); t.check(long > cap && await taken(t), `the magazine holds ${long} with the longer one, ${cap} without`); await load(); t.same(await gun(), [Math.min(long, more), Math.max(0, more - long)], 'rounds after R with the longer magazine');
    },
    [HURT]: async t => {
      // a bullet from a guard, 20 strong: what it takes from the health and from the armour
      const hit = (region, armour) => t.eval(([region, armour]) => { const p = RP.G.player, from = RP.G.guards.find(g => g.alive); Object.assign(p, { godT: 0, hp: 100, armour }); p.takeDamage(20, { from, dir: new THREE.Vector3(0, 0, 1), region, bullet: true }); const r = [100 - p.hp, armour - p.armour]; p.godT = 1e9; return r.map(v => Math.round(v * 10) / 10); }, [region, armour]);
      const set = async v => { await t.key('Escape'); await t.press('#pSettings'); await t.eval(v => { const s = document.querySelector('#sD'); s.value = v; s.dispatchEvent(new Event('change', { bubbles: true })); }, v); await t.press('#setBack'); await t.press('#pResume'); await t.run(200); return (await hit('torso', 0))[0]; };
      await open(t, 'free'); await safe(t); const [n, none] = await hit('torso', 0), [b, vest] = await hit('torso', 50), head = await hit('head', 50); t.check(n > 0 && none === 0, `a hit takes ${n} from the health`); t.check(b < n && vest > 0 && Math.abs(b + vest - n) < 0.2, `with armour a hit takes ${b} from the health and ${vest} from the armour, without ${n}`); t.same(head, [n, 0], 'health and armour a hit to the head takes');
      const hard = await set('hard'), easy = await set('easy'); t.check(hard > n && n > easy && easy > 0, `the same hit takes ${easy} on Easy, ${n} on Normal and ${hard} on Hard`);
      const hp = () => t.eval(() => RP.G.player.hp), hurt = v => t.eval(v => { const p = RP.G.player; p.hp = v; p.lastHit = RP.G.time; }, v); await hurt(20); await drop(t, 'health'); const up = await hp(); t.check(up > 20 && up < 100 && await taken(t), `first aid takes the health from 20 to ${up}`); await hurt(100); await drop(t, 'health'); t.check(!await taken(t), 'first aid is used up in full health'); await t.eval(() => { RP.G.player.pos.z += 6; });
      await hurt(40); await t.run(1500); t.same(await hp(), 40, 'health a second and a half after a hit'); await t.needs(() => RP.G.player.hp === 100, 14000, 'left in peace, the agent does not get better');
    },
    [CASES]: async t => {
      const at = async i => { await t.eval(i => { const c = RP.G.mission.cases[i]; RP.G.player.pos.set(c.x, c.y, c.z); }, i); await t.run(200); }, now = () => t.eval(() => [RP.G.mission.step, RP.G.mission.cases.map(c => +c.got).join('')]), clock = () => t.eval(() => RP.G.time - RP.G.mission.t0), quiet = () => t.eval(() => !!((RP.G.player.inv[RP.G.player.cur] || {}).mods || {}).suppressor);
      await open(t, 'job-cases'); await safe(t); await drop(t, 'mod:suppressor'); t.check(await quiet(), 'the suppressor is not on the gun'); await at(1); t.same(await now(), [1, '010'], 'the step and the cases after the second one'); await at(2); t.same(await now(), [2, '011'], 'the step and the cases after the third one'); await t.run(6000); await fall(t); const a = await clock(); t.same(await t.text('#resRetry'), 'Retry from checkpoint', 'the button after a fall'); await again(t);
      t.same([...await now(), await quiet()], [2, '011', true], 'the step, the cases and the suppressor after the fall'); const b = await clock(); t.check(b >= a, `the clock says ${b.toFixed(1)} s after the fall, before it ${a.toFixed(1)}`); await safe(t); await at(0); t.same(await now(), [3, '111'], 'the step and the cases after the first one');
      await t.eval(() => { const v = RP.Vehicles.list.find(v => v.ty.water && !v.dead), x = v.pos.x + 2.2, z = v.pos.z; RP.G.player.pos.set(x, RP.W.ground(x, z, 3).y, z); }); await t.run(400); await t.key('e'); await ends(t); t.same(await t.eval(title), 'Job done', 'the title after leaving on the launch'); const best = await t.eval(() => RP.save.done['job-cases'].best); t.check(best >= a, `the time of the job is ${best} s, and ${a.toFixed(1)} had gone at the fall`);
    },
    [FILMS]: async t => {
      for (const id of ['piazza', 'tail']) { await watch(t, id); await t.load(true); } await menu(t); await t.press('#btnPlay'); await t.press('#missionList [data-m=piazza]'); await t.needs(() => RP.G.running && !RP.G.paused, 8000, 'the mission did not open again'); t.check(!await t.until(() => RP.Cine.on, 1500), 'the film is shown a second time');
    },
    [FILMS2]: async t => { await watch(t, 'chase'); await t.load(true); await watch(t, 'door'); },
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
    { name: 'a wave is held with one man left', file: 'js/jobs.js', find: 'if (m.men && m.men.every(function (g) { return !g.alive; })) {', put: 'if (m.men && m.men.filter(function (g) { return g.alive; }).length < 2) {', test: HOLD },
    { name: 'the last run is the best', file: 'js/main.js', find: 'd.more ? Math.max(old, v)', put: 'd.more ? v', test: HOLD },
    { name: 'a wave held is not kept', file: 'js/jobs.js', find: 'RP.Run.record(m.def, m.held);', put: '', test: HOLD },
    { name: 'every wave is as small as the first', file: 'js/jobs.js', find: 'i < Math.min(8, 2 + n)', put: 'i < 3', test: HOLD },
    { name: 'a shot costs nothing', file: 'js/player.js', find: 'inv.mag--; p.fireCd = (p.fireCd', put: 'p.fireCd = (p.fireCd', test: GUN },
    { name: 'R fills the gun out of nowhere', file: 'js/player.js', find: 'inv.mag += take; inv.reserve -= take;', put: 'inv.mag = d.mag;', test: GUN },
    { name: 'an ammo case is empty', file: 'js/items.js', find: 'p.inv[id].reserve + Math.ceil(d.mag * 2)', put: 'p.inv[id].reserve', test: GUN },
    { name: 'the longer magazine holds no more', file: 'js/weapons.js', find: 'd.mag = Math.round(base.mag * 1.5);', put: '', test: GUN },
    { name: 'armour is worth nothing', file: 'js/player.js', find: "if (p.armour > 0 && info && info.region === 'torso' && !info.fall) {", put: 'if (0) {', test: HURT },
    { name: 'every difficulty hurts the same', file: 'js/player.js', find: 'amt *= RP.diff().dmgTaken * RP.Run.mercy();', put: 'amt *= RP.Run.mercy();', test: HURT },
    { name: 'first aid does not help', file: 'js/items.js', find: 'p.hp = Math.min(TU.maxHealth, p.hp + 50);', put: '', test: HURT },
    { name: 'health never comes back by itself', file: 'js/player.js', find: 'if (p.hp < upTo && RP.G.time - p.lastHit >', put: 'if (0 && RP.G.time - p.lastHit >', test: HURT },
    { name: 'a fall loses the cases', file: 'js/jobs.js', find: 'm.own.got[i] = 1;', put: '', test: CASES },
    { name: 'a fall gives the time back', file: 'js/main.js', find: 'Run.cpS.time = G.time; keep();', put: '', test: CASES },
    { name: 'a fall loses the suppressor', file: 'js/main.js', find: 'Run.cpKit.mods[w] = Object.assign({}, G.player.inv[w].mods);', put: '{}', test: CASES },
    { name: 'two cases are enough', file: 'js/jobs.js', find: 'return m.got >= n;', put: 'return m.got >= Math.min(n, 2);', test: CASES },
    { name: 'a film is not drawn', file: 'js/main.js', find: 'if (!RP._noDraw) R.draw(dt);', put: 'if (!RP._noDraw && !film) R.draw(dt);', test: FILMS },
    { name: 'Space does not go past a film', file: 'js/cine.js', find: 'if (F.done) results(); return; } F.out = 0.001; };', put: 'if (F.done) results(); return; } };', test: FILMS },
    { name: 'every film is shown every time', file: 'js/cine.js', find: '(asked || !seen(id))', put: 'true', test: FILMS },
    { name: 'a film asks for a mood the music does not know', file: 'js/story.js', find: 'mid: [-14, 4, 24], mood: 1,', put: 'mid: [-14, 4, 24], mood: 1.4,', test: FILMS2 },
    { name: 'a film looks at men who are not there yet', file: 'js/story.js', find: 'return v.men ? on(v.men[0])() : 12;', put: 'return on(v.men[0])();', test: FILMS2 },
    { name: 'pause does not stop the game', file: 'js/main.js', find: 'G.paused = on; sound();', put: 'G.paused = false; sound();' },
    { name: 'settings are not kept', file: 'js/core.js', find: 'try { localStorage.setItem(SKEY, JSON.stringify(RP.settings)); } catch (e) {}', put: '' },
  ],
};
