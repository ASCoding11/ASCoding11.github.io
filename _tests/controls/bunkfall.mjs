// Bed Battles: a match against bots with the bots sent home, on a long strip of planks high above the islands
import { padTo } from '../lib/controls.mjs';
export default {
  ready: () => window.__bunk && document.querySelector('#bSolo') && __bunk.G.mode !== 'play',
  begin: async (t, how) => {
    await (how === 'pad' ? padTo(t, '#bSolo') : t.press('#bSolo')); await t.needs(() => __bunk.G.mode === 'play' && __bunk.me, 9000, 'the match did not start');
    await t.eval(() => {
      const b = __bunk; b.skip(6); for (const [id, e] of b.ents) if (e !== b.me) { e.alive = false; e.respawnAt = Infinity; }   // (knocked out for good, their beds still up: the match goes on)
     
      for (let x = 30; x < 84; x++) for (let z = 53; z < 60; z++) b.setBlock(x, 29, z, 1);
    }); await t.run(400);
  },
  home: () => { const b = __bunk; b.tp(34.5, 30.05, 56.5); b.look(-Math.PI / 2, 0); b.me.hp = 20; b.me.inv.felt = 40; },
  playing: () => __bunk.G.mode === 'play' && !__bunk.G.paused && document.querySelector('#shop').hidden,
  resume: t => t.press('#bResume'),
  pause: { shown: () => !document.querySelector('#sPause').hidden },
  pos: () => [__bunk.me.pos.x, __bunk.me.pos.z],
  moving: () => Math.hypot(__bunk.me.vel.x, __bunk.me.vel.z) > 0.2,
  view: () => __bunk.me.yaw,
  keys: { go: 'KeyW' }, frames: 2,   // (its world moves in steps of a sixtieth of a second: a press can wait for the next one)
  acts: {
    hit: { mouse: 'left', touch: '#tHit', pad: 'rt', seen: () => __bunk.me.swingT > 0 || __bunk.me.atkCd > 0 },
    jump: { key: 'Space', touch: '#tJump', pad: 'a', seen: () => __bunk.me.onGround },
    place: { mouse: 'right', touch: '#tPlace', pad: 'lt', reset: () => { __bunk.me.held = 'felt'; __bunk.look(-Math.PI / 2, -0.6); }, seen: () => __bunk.me.inv.felt },
    'next item': { key: 'KeyQ', pad: 'rb', seen: () => __bunk.me.held }
  },
  touch: { stick: '#stick', look: '#view', buttons: ['#tHit', '#tPlace', '#tJump', '#tSneak', '#bPause'] },
  pad: { first: '#bSolo' }
};
