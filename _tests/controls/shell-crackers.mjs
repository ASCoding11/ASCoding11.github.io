// Shell Crackers: the training range, where nothing shoots back
import { padTo } from '../lib/controls.mjs';
export default {
  ready: () => window.__sc && document.querySelector('#training'),
  begin: async (t, how) => {
    await (how === 'pad' ? padTo(t, '#training') : t.press('#training')); await t.needs(() => __sc.state === 'playing' && __sc.player.alive, 9000, 'the range did not open'); await t.run(1200);
  },
  playing: () => __sc.state === 'playing' && document.querySelector('#pause').hidden,
  resume: t => t.press('#resume'),
  pause: { shown: () => !document.querySelector('#pause').hidden },
  pos: () => [__sc.player.pos.x, __sc.player.pos.z],
  moving: () => Math.hypot(__sc.player.vel.x, __sc.player.vel.z) > 0.2,
  view: () => __sc.player.yaw,
  keys: { go: 'KeyW' },
  acts: {
    fire: { mouse: 'left', touch: '#tFire', pad: 'rt', seen: () => __sc.player.ammo[__sc.player.wkey] },
    jump: { key: 'Space', touch: '#tJump', pad: 'a', seen: () => __sc.player.onGround },
    bomb: { key: 'KeyG', touch: '#tNade', pad: 'rb', reset: () => { __sc.player.grenades = 3; }, seen: () => __sc.player.grenades },
    reload: { key: 'KeyR', touch: '#tReload', pad: 'x', reset: () => { const p = __sc.player; p.ammo[p.wkey] = 2; p.reloadT = 0; }, seen: () => __sc.player.reloadT > 0 },
    swap: { key: 'KeyQ', touch: '#tSwap', pad: 'y', seen: () => __sc.player.slot }
  },
  touch: { stick: '#tStick', look: '#tLook', buttons: ['#tFire', '#tJump', '#tAim', '#tReload', '#tNade', '#tSwap', '#tMelee', '#tPause', '#tBoard'] },
  pad: { first: '#practice' },
  breaks: [
    { name: 'Cmd leaves a key down', shared: 'controls.js', find: "if (e.key === 'Meta' || /^(Meta|OS)/.test(e.code)) go();", put: '', test: 'keys' },
    { name: 'another tab leaves a key down', find: 'Controls.letGo(()=>{for(const k in keys)keys[k]=false;', put: '(()=>{for(const k in keys)keys[k]=false;', test: 'keys' },
    { name: 'the stick only listens right on it', find: "#tStick::before{content:'';", put: '#tStick::before{', test: 'thumbs' },
    { name: 'a press waits for the next frame', find: '  PAD.poll();', put: '', test: 'controller: plug in and play' },
    { name: 'a worn stick counts', shared: 'controls.js', find: 'const IN = 0.17', put: 'const IN = 0.02', test: 'controller: plug in and play' },
    { name: 'pulling the controller out changes nothing', shared: 'controls.js', find: 'if (play) call(cfg.pause); mode = null;', put: 'mode = null;', test: 'controller: unplugged' },
    { name: 'the wrong button names', shared: 'controls.js', find: "? 'ps' :", put: "? 'xbox' :", test: 'controller: unplugged' }
  ]
};
