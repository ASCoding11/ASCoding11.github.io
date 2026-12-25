// Updraft: a new climb, on the street at the bottom
import { padTo } from '../lib/controls.mjs';
export default {
  ready: () => window.__up && document.querySelector('#play') && __up.G.mode !== 'play',
  begin: async (t, how) => {
    await (how === 'pad' ? padTo(t, '#play') : t.press('#play')); await t.needs(() => __up.G.mode === 'play', 9000, 'the climb did not start');
    await t.run(500); await t.eval(() => { const m = __up.me; window.__at = [m.x, m.y, m.z, __up.camYaw]; });
  },
  home: () => { const m = __up.me; m.x = __at[0]; m.y = __at[1]; m.z = __at[2]; m.vx = m.vy = m.vz = 0; __up.camYaw = __at[3]; },
  playing: () => __up.G.mode === 'play' && !__up.G.paused,
  resume: t => t.press('#resume'),
  pause: { shown: () => !document.querySelector('#pause').hidden },
  pos: () => [__up.me.x, __up.me.z],
  moving: () => Math.hypot(__up.me.vx, __up.me.vz) > 0.1,
  view: () => __up.camYaw,
  keys: { go: 'KeyW' },
  acts: {
    jump: { key: 'Space', touch: '#tJump', pad: 'a', seen: () => __up.me.vy > 1, rest: 1300 },
    'first person': { key: 'KeyV', touch: '#tView', pad: 'y', seen: () => document.querySelector('#tView').getAttribute('aria-label') }
  },
  touch: { stick: '#tStick', look: '#tLook', buttons: ['#tJump', '#tSprint', '#tSlow', '#tView', '#tMenu'] },
  pad: { first: '#play' }
};
