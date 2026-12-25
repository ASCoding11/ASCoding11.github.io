// Turbo Trail: level 1-1, from its start
import { padTo } from '../lib/controls.mjs';
export default {
  ready: () => window.__sr && document.querySelector('#playBtn') && __sr.G.overlay === 'menu',
  begin: async (t, how) => {
    await (how === 'pad' ? padTo(t, '#playBtn') : t.press('#playBtn')); await t.needs(() => __sr.G.mode === 'levels' && !__sr.G.overlay && __sr.me, 9000, 'the level did not start');
    await t.run(900); await t.eval(() => { const m = __sr.me; window.__at = [m.x, m.y, m.z, __sr.G.camYaw]; });
  },
  home: () => { const m = __sr.me; m.x = __at[0]; m.y = __at[1]; m.z = __at[2]; m.vx = m.vy = m.vz = 0; __sr.G.camYaw = __at[3]; },
  edge: true,
  playing: () => __sr.G.mode === 'levels' && !__sr.G.overlay,
  resume: t => t.press('#resume'),
  pause: { shown: () => !document.querySelector('#pause').hidden },
  pos: () => [__sr.me.x, __sr.me.z],
  moving: () => Math.hypot(__sr.me.vx, __sr.me.vz) > 0.1,
  view: () => __sr.G.camYaw,
  keys: { go: 'KeyW' },
  acts: {
    jump: { key: 'Space', touch: '#tJump', pad: 'a', seen: () => __sr.me.vy > 1, rest: 1300 },
    'shift lock': { key: 'ShiftLeft', pad: 'rs', seen: () => __sr.G.shiftLock }
  },
  touch: { stick: '#tStick', look: '#tLook', buttons: ['#tJump', '#tReset', '#tPause'] },
  pad: { first: '#playBtn' }
};
