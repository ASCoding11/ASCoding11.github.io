// Tumble Trials: practice on the first course, on its start platform
import { padTo } from '../lib/controls.mjs';
export default {
  ready: () => window.__ko && document.querySelector('#practice') && __ko.G.mode === 'menu',
  begin: async (t, how) => {
    await (how === 'pad' ? padTo(t, '#practice') : t.press('#practice')); await t.needs(() => __ko.G.mode === 'practice' && __ko.me, 9000, 'practice did not start');
    await t.needs(() => __ko.roundT() > 0.2, 12000, 'the countdown did not end');
    await t.eval(() => { window.__at = __ko.me.b.pos.toArray(); window.__yaw = __ko.me.b.yaw; });
  },
  home: () => { const b = __ko.me.b; __ko.me.respawnT = 0; __ko.me.hidden = false; b.pos.fromArray(__at); b.vel.set(0, 0, 0); b.yaw = __yaw; b.st = 'move'; b.canDive = true; __ko.camYaw = __yaw + Math.PI; },
  edge: true,   // (a second of running ends in the slime: look again from the start platform)
  playing: () => __ko.G.mode === 'practice' && document.querySelector('#pause').hidden,
  resume: t => t.press('#resume'),
  pause: { shown: () => !document.querySelector('#pause').hidden },
  pos: () => [__ko.me.b.pos.x, __ko.me.b.pos.z],
  moving: () => Math.hypot(__ko.me.b.vel.x, __ko.me.b.vel.z) > 0.2,
  view: () => __ko.camYaw,
  keys: { go: 'KeyW' },
  acts: {
    jump: { key: 'Space', touch: '#tJump', pad: 'a', seen: () => __ko.me.b.onGround },
    dive: { key: 'ShiftLeft', touch: '#tDive', pad: 'x', seen: () => __ko.me.b.st === 'dive', rest: 1200 }
  },
  touch: { stick: '#stick', look: 'canvas', buttons: ['#tJump', '#tDive', '#tGrab', '#tMenu'] },
  pad: { first: '#quick' }
};
