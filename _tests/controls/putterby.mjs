// Putt Putt: the first hole. Nobody walks here: what moves is the way you face, and a putt
const tee = () => { const G = __qg.G, b = __qg.ball, [x, z] = __qg.hole.tee; if (G.cardOpen) __qg.hideCard(); G.state = 'aim'; Object.assign(b, { x, z, y: __qg.surfAt(__qg.hole, x, z) + __qg.R0, vx: 0, vy: 0, vz: 0, mode: '', rest: true }); __qg.cam.yaw = __qg.cam.tyaw = 0; __qg.cam.userTurned = true; };
export default {
  ready: () => window.__qg && __qg.G.mode === 'menu',
  begin: async t => { await t.eval(() => { __qg.startSolo('front'); __qg.R0 = __qg.ball.y - __qg.surfAt(__qg.hole, ...__qg.hole.tee); __qg.keep = { ...__qg.ball }; }); await t.run(300); await t.eval(tee); await t.run(30); },
  home: tee,
  playing: () => __qg.G.mode !== 'menu' && !document.querySelector('.screen:not([hidden])'),
  resume: t => t.press('#cardBtns .cta'),
  pause: { shown: () => !document.querySelector('#cardScreen').hidden },
  pos: () => [__qg.cam.yaw * 10, 0],
  moving: () => __qg.cam.yaw.toFixed(3) !== '0.000',
  keys: { go: 'KeyD' },
  acts: {
    power: { key: 'Space', pad: 'a', rest: 2500, reset: tee, seen: () => !document.querySelector('#power').hidden }
  },
  touch: { buttons: ['#bCard', '#bView', '#bMenu'] },
  pad: { first: '#solo', go: { lx: 1 } },
  breaks: [
    { name: 'Cmd leaves a key down', find: 'Controls.letGo(', put: "addEventListener('blur',", test: 'keys' },
    { name: 'a press waits for the next frame', find: '  PAD.poll();const q', put: '  const q', test: 'controller: plug in and play' }
  ]
};
