// Props vs Hunters: hunt practice with the doors open, from where the hunter starts
import { padTo } from '../lib/controls.mjs';
export default {
  ready: () => window.__ph && document.querySelector('#pracHunt') && __ph.G.mode === 'menu',
  begin: async (t, how) => {
    await (how === 'pad' ? padTo(t, '#pracHunt') : t.press('#pracHunt')); await t.needs(() => __ph.G.mode === 'practice' && __ph.me && __ph.G.rs, 12000, 'the practice did not start');
    await t.eval(() => __ph.practiceReady()); await t.needs(() => __ph.G.rs.ph === 'hunt', 6000, 'the hunt did not start');
    await t.run(600); await t.eval(() => { __ph.G.rs.dur = 1e8; const m = __ph.me; window.__at = [m.pos.x, m.pos.y, m.pos.z, __ph.camYaw]; });
  },
  home: () => { const m = __ph.me; m.pos.set(__at[0], __at[1], __at[2]); m.vel.set(0, 0, 0); __ph.camYaw = __at[3]; __ph.G.ammo = 8; __ph.G.reloadT = 0; },
  edge: true,
  playing: () => __ph.G.mode === 'practice' && !__ph.G.paused,
  resume: t => t.press('#resume'),
  pause: { shown: () => !document.querySelector('#pause').hidden },
  pos: () => [__ph.me.pos.x, __ph.me.pos.z],
  moving: () => Math.hypot(__ph.me.vel.x, __ph.me.vel.z) > 0.1,
  view: () => __ph.camYaw,
  keys: { go: 'KeyW' },
  acts: {
    shoot: { mouse: 'left', touch: '#tMain', pad: 'rt', seen: () => __ph.G.ammo },
    jump: { key: 'Space', touch: '#tJump', pad: 'a', seen: () => __ph.me.vel.y > 1 },
    aim: { mouse: 'right', touch: '#tB2', pad: 'lt', seen: () => !!__ph.G.aim },
    reload: { key: 'KeyR', touch: '#tB3', pad: 'x', seen: () => __ph.G.reloadT > 0 }
  },
  touch: { stick: '#stick', look: '#tLook', buttons: ['#tMain', '#tJump', '#tB2', '#tB3', '#tMenu'] },
  pad: { first: '#quick' }
};
