// Spire: the first tower, from its start
import { padTo } from '../lib/controls.mjs';
export default {
  ready: () => window.__tw && document.querySelector('#playBtn') && __tw.G.overlay === 'menu',
  begin: async (t, how) => {
    await (how === 'pad' ? padTo(t, '#playBtn') : t.press('#playBtn')); await t.needs(() => __tw.G.mode !== 'menu' && !__tw.G.overlay && __tw.me, 9000, 'the level did not start');
    await t.run(900); await t.eval(() => { const m = __tw.me; window.__at = [m.x, m.y, m.z, __tw.G.camYaw]; });
  },
  home: () => { const m = __tw.me; m.x = __at[0]; m.y = __at[1]; m.z = __at[2]; m.vx = m.vy = m.vz = 0; __tw.G.camYaw = __at[3]; },
  edge: true,
  playing: () => __tw.G.mode !== 'menu' && !__tw.G.overlay,
  resume: t => t.press('#resume'),
  pause: { shown: () => !document.querySelector('#pause').hidden },
  pos: () => [__tw.me.x, __tw.me.z],
  moving: () => Math.hypot(__tw.me.vx, __tw.me.vz) > 0.1,
  view: () => __tw.G.camYaw,
  keys: { go: 'KeyW' },
  acts: {
    jump: { key: 'Space', touch: '#tJump', pad: 'a', seen: () => __tw.me.vy > 1, rest: 1300 },
    'shift lock': { key: 'ShiftLeft', pad: 'rs', seen: () => __tw.G.shiftLock }
  },
  touch: { stick: '#tStick', look: '#tLook', buttons: ['#tJump', '#tView', '#tPause'] },
  pad: { first: '#playBtn' }
};
