/* Warzone with a controller (and its keys), in the shared controls test: one against one computer soldier who stands still. Computer size only: the phone's own buttons are in ironveil/tests/phone.js. */
import { padTo } from '../lib/controls.mjs';

const set = (t, o) => t.eval(o => __pad.set(o), o || {});
const press = async (t, o, ms) => { await set(t, o); await t.run(60); await set(t); await t.run(ms === undefined ? 200 : ms); };
const home = () => { MO.mp.bots.hold = true; MO.player.god = true; MO.actions.reset(); __mo.tp(__home[0], __home[1], __home[2]); };
const playing = () => MO.mp.state === 'match' && MO.mission.state === 'play' && !MO.mp.menu && MO.player.alive;
const lobby = () => MO.mp.state === 'lobby';
let rooms = 0;      // a new room each time: the page clock starts over on a reload, so the old page's seat would never look old enough to take again

export default {
  flags: { 'ironveil:preview': '1', 'ironveil:terms': '1' }, query: '?q=low', sizes: ['computer'],
  ready: () => window.__ready === true && ['note', 'title'].includes(MO.screen), playing,
  begin: async (t, how) => {
    const go = async sel => (how === 'pad' ? padTo(t, sel) : t.press(sel));
    if (await t.seen('#b-accept')) await go('#b-accept');
    if (!(await t.eval(lobby))) { await t.page.fill('#mp-name', 'Tester'); if (await t.seen('#mp-code')) await t.page.fill('#mp-code', 'stick' + ++rooms); await go('#mp-go'); await t.needs(lobby, 12000, 'could not get into a room'); }
    await go('#mp-sz1'); await go('#mp-bt1'); await go('#mp-start');
    await t.needs(playing, 8000, 'the match does not start');
    await t.eval(() => { MO.mp.bots.hold = true; MO.player.god = true; window.__home = window.__home || [MO.player.pos.x, MO.player.pos.z, MO.player.yaw]; }); await t.run(900);
  },
  home, resume: t => t.press('#b-resume'), pause: { shown: () => MO.screen === 'pause' && !!MO.mp.menu },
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
  pad: { first: '#mp-go' },
  skip: { 'controller: unplugged': true },      // (it looks for the shared script's list of buttons; this game writes its own, on the title and under Controls: the check below does the same on those)
  also: {
    'controller: the pause menu, and pulled out': async (t, s) => {
      await t.eval(() => __pad.plug('ps')); await press(t, { b: 1 }); await s.begin(t, 'pad'); await press(t, { menu: 1 }); t.check(await t.until(s.pause.shown, 1500), 'Options does not open the menu');
      await padTo(t, '#b-pcontrols'); await t.until(() => MO.screen === 'controls', 1500);
      const list = await t.text('#ctl-list'); t.check(/R2/.test(list) && /△/.test(list) && !/\bRT\b|W A S D/.test(list), 'the list under Controls does not show the buttons of a PlayStation controller: ' + list.slice(0, 80));
      t.check(!/prone|plant/i.test(list), 'the list names something Warzone does not have: ' + list);
      await press(t, { b: 1 }); await press(t, { b: 1 }); t.check(await t.until(playing, 1500), 'B does not go back to the match');
      await t.eval(() => dispatchEvent(new Event('blur'))); await t.run(300); t.check(await t.eval(playing), 'leaving the window opens the menu in the middle of a match');
      const held = () => MO.input.padAt; await set(t, { ly: -1 }); await t.run(700); const x = await t.eval(held); await t.run(1500); t.check(await t.eval(held) === x, 'a stick that only lies pressed counts as a player who is there');
      await set(t); await t.run(700); t.check(await t.eval(held) > x, 'letting go of the stick does not count as a player who is there');
      await set(t, { ly: -1 }); await t.run(300); await t.eval(() => __pad.unplug()); t.check(await t.until(s.pause.shown, 600), 'pulling the controller out does not open the menu');
      await s.resume(t); await t.until(playing, 1500); await t.run(300); const a = await t.eval(s.pos); await t.run(600); const b = await t.eval(s.pos); t.check(Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.1, 'you still walk after the controller was pulled out');
    }
  },
  breaks: [{ name: 'the left stick does nothing', shared: 'ironveil/js/input.js', find: 'if (pad && (pmx || pmy))', put: 'if (false)', test: 'controller: plug in and play' }]
};
