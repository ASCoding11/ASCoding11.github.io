// Blockstorm: a match alone against bots, with the bots sent home, on the roof with the most room
import { padTo } from '../lib/controls.mjs';
export default {
  ready: () => window.__bs && document.querySelector('#btnSolo') && __bs.G.state === 'menu',
  begin: async (t, how) => {
    await (how === 'pad' ? padTo(t, '#btnSolo') : t.press('#btnSolo')); await t.needs(() => __bs.G.state === 'play' && __bs.G.player && __bs.G.player.alive, 9000, 'the match did not start');
    await t.eval(() => { const G = __bs.G; for (const c of G.chars.slice()) if (c !== G.player) { c.dispose(); G.chars.splice(G.chars.indexOf(c), 1); } G.left = 9999; }); await t.run(700);
  },
  home: () => { const p = __bs.G.player, l = __bs.SPAWNS.filter(s => __bs.onFloor(s.x, s.z)); let best = null, far = -1; for (const s of l) for (let a = 0; a < 6.28; a += 0.26) { let d = 0; while (d < 30 && __bs.onFloor(s.x - Math.sin(a) * d, s.z - Math.cos(a) * d) && __bs.losClear({ x: s.x, y: 0.5, z: s.z }, { x: s.x - Math.sin(a) * (d + 0.6), y: 0.5, z: s.z - Math.cos(a) * (d + 0.6) })) d += 0.5; if (d > far) { far = d; best = [s.x, s.z, a]; } } p.pos.set(best[0], 0, best[1]); p.vel.set(0, 0, 0); p.yaw = best[2]; p.pitch = 0; },
  playing: () => __bs.G.state === 'play' && !__bs.G.paused,
  resume: t => t.press('#btnResume'),
  pause: { shown: () => !document.querySelector('#pause').hidden },
  pos: () => [__bs.G.player.pos.x, __bs.G.player.pos.z],
  moving: () => Math.hypot(__bs.G.player.vel.x, __bs.G.player.vel.z) > 0.2,
  view: () => __bs.G.player.yaw,
  keys: { go: 'KeyW' },
  acts: {
    fire: { mouse: 'left', touch: '#tFire', pad: 'rt', seen: () => __bs.G.player.w.ammo },
    jump: { key: 'Space', touch: '#tJump', pad: 'a', seen: () => __bs.G.player.onGround },
    shove: { key: 'KeyF', touch: '#tShove', pad: 'b', rest: 2000, seen: () => __bs.G.player.shoveCD > 0 },
    reload: { key: 'KeyR', touch: '#tReload', pad: 'x', reset: () => { const w = __bs.G.player.w; w.ammo = 3; w.reloadT = 0; }, seen: () => __bs.G.player.w.reloadT > 0, rest: 100 },
    swap: { key: 'KeyQ', touch: '#tSwap', pad: 'y', seen: () => __bs.G.player.cur }
  },
  touch: { stick: '#tStick', look: '#tLook', buttons: ['#tFire', '#tJump', '#tAim', '#tReload', '#tShove', '#tSwap', '#tPause', '#tBoard'] },
  pad: { first: '#btnSolo' },
  breaks: [
    { name: 'the stick only listens right on it', find: "#tStick::before{content:'';", put: '#tStick::before{', test: 'thumbs' },
    { name: 'Cmd leaves a key down', find: 'Controls.letGo(() =>', put: "addEventListener('blur', () =>", test: 'keys' },
    { name: 'a press waits for the next frame', find: '  PAD.poll();', put: '', test: 'controller: plug in and play' },
    { name: 'pausing by controller never lets the game go on', find: 'if (G.state === \'play\' && G.paused) setPaused(false); },', put: '},', test: 'controller: plug in and play' }
  ]
};
