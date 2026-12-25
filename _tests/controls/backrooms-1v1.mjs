// Backrooms 1v1-4v4: practice, with the Entity kept out of it
import { padTo } from '../lib/controls.mjs';
export default {
  ready: () => window.__br && document.querySelector('#play') && __br.state === 'menu',
  begin: async (t, how) => {
    await (how === 'pad' ? padTo(t, '#play') : t.press('#play')); await t.needs(() => __br.state === 'playing' && __br.player.alive && __br.phase === 'fight', 9000, 'practice did not start');
    await t.eval(() => { __br.opp.present = false; __br.opp.alive = false; __br.opp.pos.set(0, -90, 0); }); await t.run(300);
  },
  // where the longest clear line starts, looking along it
  home: () => {
    const p = __br.player, c = __br.consts.CELL; if (!window.__home || window.__home.k !== __br.mapKey) {
      let best = null, far = -1; for (let x = 0; x < __br.N; x++) for (let z = 0; z < __br.N; z++) { const o = [(x + 0.5) * c, 1, (z + 0.5) * c]; for (let a = 0; a < 6.28; a += 0.3927) { const d = [-Math.sin(a), 0, -Math.cos(a)]; const r = __br.raycast(o, d, 24, p, false), q = __br.raycast([o[0], 0.4, o[2]], d, 24, p, false), m = Math.min(r.t, q.t); if (m > far) { far = m; best = { x: o[0], z: o[2], a, k: __br.mapKey }; } } } window.__home = best;
    }
    __br.teleport(window.__home.x, window.__home.z, 0); p.yaw = window.__home.a; p.pitch = 0; p.hp = 100;
  },
  playing: () => __br.state === 'playing' && document.querySelector('#pause').hidden,
  resume: t => t.press('#resume'),
  pause: { shown: () => !document.querySelector('#pause').hidden },
  pos: () => [__br.player.pos.x, __br.player.pos.z],
  moving: () => Math.hypot(__br.player.vel.x, __br.player.vel.z) > 0.2,
  view: () => __br.player.yaw,
  keys: { go: 'KeyW' },
  acts: {
    fire: { mouse: 'left', touch: '#tFire', pad: 'rt', reset: () => __br.setWeapon(0), seen: () => __br.player.ammo[__br.player.wi] },
    jump: { key: 'Space', touch: '#tJump', pad: 'a', seen: () => __br.player.onGround },
    reload: { key: 'KeyR', touch: '#tReload', pad: 'x', reset: () => { __br.setWeapon(0); __br.player.ammo[0] = 3; __br.player.reloadT = 0; }, seen: () => __br.player.reloadT > 0, rest: 200 },
    wall: { key: 'KeyQ', touch: '#slotwall', pad: 'lb', reset: () => __br.setWeapon(0), seen: () => __br.mode }
  },
  touch: { stick: '#tStick', look: '#tLook', lookAt: () => [innerWidth * 0.6, innerHeight * 0.45], buttons: ['#tFire', '#tJump', '#tAim', '#tReload', '#tEdit', '#tPause', '#slot0', '#slot1', '#slot2', '#slotwall', '#slotfloor', '#slotramp'] },
  pad: { first: '#play' }
};
