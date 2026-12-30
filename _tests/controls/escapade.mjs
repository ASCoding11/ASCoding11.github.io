// Escapade: the first level, from its start
import { padTo } from '../lib/controls.mjs';
export default {
  ready: () => window.__er && document.querySelector('#playBtn') && __er.G.overlay === 'menu',
  begin: async (t, how) => {
    await (how === 'pad' ? padTo(t, '#playBtn') : t.press('#playBtn')); await t.needs(() => __er.G.mode !== 'menu' && !__er.G.overlay && __er.me, 9000, 'the level did not start');
    await t.run(900); await t.eval(() => { const m = __er.me; window.__at = [m.x, m.y, m.z, __er.G.camYaw]; });
  },
  home: () => { const m = __er.me; m.x = __at[0]; m.y = __at[1]; m.z = __at[2]; m.vx = m.vy = m.vz = 0; m.dead = false; __er.G.respawnAt = 0; __er.G.camYaw = __at[3]; },
  edge: true,
  playing: () => __er.G.mode !== 'menu' && !__er.G.overlay,
  resume: t => t.press('#resume'),
  pause: { shown: () => !document.querySelector('#pause').hidden },
  pos: () => [__er.me.x, __er.me.z],
  moving: () => Math.hypot(__er.me.vx, __er.me.vz) > 0.1,
  view: () => __er.G.camYaw,
  keys: { go: 'KeyW' },
  acts: {
    jump: { key: 'Space', touch: '#tJump', pad: 'a', seen: () => __er.me.vy > 1, rest: 1300 },
    'shift lock': { key: 'ShiftLeft', pad: 'rs', seen: () => __er.G.shiftLock }
  },
  touch: { stick: '#tStick', look: '#tLook', buttons: ['#tJump', '#tUse', '#tPause'] },
  pad: { first: '#playBtn' }
};
