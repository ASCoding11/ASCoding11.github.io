/* WWII Frontline with a controller (and its keys), in the shared controls test. Computer size only: the phone's own buttons are in ironveil/tests/phone.js. */
import { padTo } from '../lib/controls.mjs';

const set = (t, o) => t.eval(o => __pad.set(o), o || {});
const press = async (t, o, ms) => { await set(t, o); await t.run(60); await set(t); await t.run(ms === undefined ? 200 : ms); };
const quiet = () => { MO.player.god = true; MO.enemies.clear(); MO.enemies.queue.length = 0; };
const home = () => { MO.player.god = true; MO.enemies.clear(); MO.enemies.queue.length = 0; MO.actions.reset(); __mo.tp(__home[0], __home[1], __home[2]); };
const playing = () => MO.mission.state === 'play' && !MO.screen;
const ready = () => window.__ready === true && MO.mission.state === 'title';

export default {
  flags: { 'ironveil:preview': '1', 'ironveil:terms': '1' }, query: '?m=radiomast&unlock=1&nocine=1&q=low', sizes: ['computer'],
  ready, playing,
  begin: async (t, how) => {
    await (how === 'pad' ? padTo(t, '#b-deploy') : t.press('#b-deploy'));
    await t.needs(playing, 12000, 'the mission does not start');
    await t.eval(quiet); await t.eval(() => { window.__home = window.__home || [MO.player.pos.x, MO.player.pos.z, MO.player.yaw]; }); await t.run(900);
  },
  home, resume: t => t.press('#b-resume'), pause: { shown: () => MO.screen === 'pause' },
  pos: () => [MO.player.pos.x, MO.player.pos.z], moving: () => Math.hypot(MO.player.vel.x, MO.player.vel.z), view: () => MO.player.yaw,
  keys: { go: 'KeyW', frames: 3 }, frames: 3,
  acts: {
    fire: { mouse: 'left', pad: 'rt', reset: () => MO.weapon.refill(), seen: () => MO.weapon.ammo },
    aim: { pad: 'lt', seen: () => MO.player.aimK > 0.02 },
    jump: { key: 'Space', pad: 'a', seen: () => MO.player.grounded },
    crouch: { key: 'KeyC', pad: 'b', reset: () => { MO.input.crouch = false; }, seen: () => MO.player.crouchK > 0.02 },
    reload: { key: 'KeyR', pad: 'x', rest: 3500, reset: () => { MO.weapon.ammo = 3; }, seen: () => MO.weapon.reloading },
    map: { key: 'KeyM', pad: 'up', seen: () => getComputedStyle(document.querySelector('#h-map')).display }
  },
  pad: { first: '#b-deploy' },
  skip: { 'controller: unplugged': true },      // (it looks for the shared script's list of buttons; this game writes its own, on the title and under Controls: "the names on the buttons" below does the same check on those)
  also: {
    'controller: the names on the buttons, and pulled out': async (t, s) => {
      await t.eval(() => __pad.plug('ps')); await press(t, { b: 1 }); await t.run(200);
      const keys = await t.text('#t-keys'); t.check(/R2/.test(keys) && /✕/.test(keys) && !/\bRT\b|W A S D/.test(keys), 'the title does not show the buttons of a PlayStation controller: ' + keys.slice(0, 80));
      await s.begin(t, 'pad'); await press(t, { menu: 1 }); await t.until(s.pause.shown, 1500); await padTo(t, '#b-pcontrols'); await t.until(() => MO.screen === 'controls', 1500);
      const list = await t.text('#ctl-list'); t.check(/R2/.test(list) && /△/.test(list) && !/\bRT\b|W A S D/.test(list), 'the list under Controls does not show the buttons of a PlayStation controller: ' + list.slice(0, 80));
      await press(t, { b: 1 }); t.same(await t.eval(() => MO.screen), 'pause', 'B under Controls goes back to'); await press(t, { b: 1 }); t.check(await t.until(s.playing, 1500), 'B does not close the pause menu');
      await set(t, { ly: -1 }); await t.run(300); await t.eval(() => __pad.unplug()); t.check(await t.until(s.pause.shown, 600), 'pulling the controller out does not pause'); await t.run(300);
      t.check(/W A S D/.test(await t.text('#ctl-list')), 'the keys do not come back when the controller is pulled out'); await s.resume(t); await t.until(s.playing, 1500); await t.run(300);
      const a = await t.eval(s.pos); await t.run(600); const b = await t.eval(s.pos); t.check(Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.1, 'you still walk after the controller was pulled out');
    },
    'controller: one click runs, and aiming walks': async (t, s) => {
      await t.eval(() => __pad.plug('xbox')); await press(t, { b: 1 }); await s.begin(t, 'pad'); await t.eval(home);
      const speed = async () => t.eval(s.moving); await set(t, { ly: -1 }); await t.run(700); const walk = await speed();
      await set(t, { ly: -1, ls: 1 }); await t.run(60); await set(t, { ly: -1 }); await t.run(700); const run = await speed(); t.check(run > walk * 1.25, `clicking the left stick does not run: ${walk.toFixed(1)} and then ${run.toFixed(1)} m/s`);
      await set(t, { ly: -1, lt: 1 }); await t.run(700); const aim = await speed(); t.check(aim < walk * 0.95, `aiming does not slow you down: ${aim.toFixed(1)} m/s`);
      await set(t, { ly: -1 }); await t.run(700); const after = await speed(); t.check(after < run * 0.9, 'you go on running after aiming');
      await set(t); await t.run(500); await t.eval(home); await set(t, { ly: -0.5 }); await t.run(700); const slow = await speed(); t.check(slow > 0.3 && slow < walk * 0.75, `half a stick is not half the speed: ${slow.toFixed(1)} of ${walk.toFixed(1)} m/s`); await set(t);
    },
    'controller: grenade, gun, melee, status': async (t, s) => {
      await t.eval(() => __pad.plug('xbox')); await press(t, { b: 1 }); await s.begin(t, 'pad'); await t.eval(home);
      const n = await t.eval(() => MO.weapon.nades); await press(t, { rb: 1 }, 1500); t.same(await t.eval(() => MO.weapon.nades), n - 1, 'grenades left after RB');
      await t.run(2500); const g = await t.eval(() => MO.weapon.name); await press(t, { y: 1 }, 1500); t.check(await t.eval(() => MO.weapon.name) !== g, 'Y does not change the gun');
      await set(t, { view: 1 }); await t.run(200); t.check(await t.eval(() => MO.input.status), 'View does not show the status'); await set(t); await t.run(200); t.check(!(await t.eval(() => MO.input.status)), 'the status stays after View is let go');
    },
    'controller: put down for the keys, and picked up again': async (t, s) => {
      await t.eval(() => __pad.plug('xbox')); await press(t, { b: 1 }); await s.begin(t, 'pad'); await t.eval(home); t.check(await t.eval(() => MO.input.padOn()), 'the controller is not in use');
      await t.key('KeyW', 300); await t.run(100); t.check(!(await t.eval(() => MO.input.padOn())), 'a key does not put the controller down'); t.check(/W A S D/.test(await t.text('#ctl-list')), 'the keys are not shown after a key');
      t.check(await t.eval(s.playing), 'going from the controller to the keys stops the game'); await t.eval(home); const a = await t.eval(s.pos); await t.key('KeyW', 500); const b = await t.eval(s.pos); t.check(Math.hypot(a[0] - b[0], a[1] - b[1]) > 0.25, 'the keys do nothing after the controller');
      await press(t, { rb: 1 }, 300); await set(t, { ly: -1 }); await t.run(300); t.check(await t.eval(() => MO.input.padOn()), 'the controller cannot be picked up again'); await set(t); t.check(await t.eval(s.playing), 'picking the controller up again stops the game');
    },
    'controller: leaving the window, the arrow and a late mouse': async (t, s) => {
      await t.eval(() => __pad.plug('xbox')); await press(t, { b: 1 }); await s.begin(t, 'pad'); await t.eval(home); await t.run(100);
      const arrow = () => MO.R.canvas ? MO.R.canvas.style.cursor : document.getElementById('view').style.cursor;
      t.check(await t.eval(arrow) === 'none', 'the mouse arrow lies on the picture while you play with a controller'); t.check(await t.eval(() => document.querySelector('#c-skip kbd').textContent) === 'A', 'the button that skips a film names a key');
      await t.eval(() => dispatchEvent(new Event('blur'))); t.check(await t.until(s.pause.shown, 600), 'leaving the window does not pause the game'); await t.run(100); t.check(await t.eval(arrow) === '', 'no mouse arrow in the pause menu');
      await s.resume(t); await t.until(playing, 1500);
      /* a browser that gives the mouse only after the menu has been opened again */
      const late = await t.eval(() => { let has = null; const v = document.getElementById('view'), say = () => document.dispatchEvent(new Event('pointerlockchange')); __pad.unplug();
        Object.defineProperty(document, 'pointerLockElement', { get: () => has, configurable: true }); document.exitPointerLock = () => { has = null; say(); }; v.requestPointerLock = () => {};
        window.__give = () => { has = v; say(); return !has; }; return true; });
      await t.run(200); if (await t.eval(s.pause.shown)) await s.resume(t); await t.until(playing, 1500); t.check(late && !(await t.eval(() => __give())), 'the mouse is not kept while you play');
      await t.eval(() => { __mo.pause(true); }); t.check(await t.eval(() => __give()), 'the mouse is caught behind the pause menu'); t.check(await t.eval(s.pause.shown), 'the late mouse closes the pause menu');
    }
  },
  breaks: [
    { name: 'the left stick does nothing', file: 'js/input.js', find: 'if (pad && (pmx || pmy))', put: 'if (false)', test: 'controller: plug in and play' },
    { name: 'a late mouse is kept', file: 'js/input.js', find: 'if (!want || MO.touch || I.padOn()) I.unlock();', put: '', test: 'controller: leaving the window, the arrow and a late mouse' },
    { name: 'the names stay on the keys', file: 'js/main.js', find: 'if (MO.input.padOn()) { const n', put: 'if (false) { const n', test: 'controller: the names on the buttons, and pulled out' }
  ]
};
