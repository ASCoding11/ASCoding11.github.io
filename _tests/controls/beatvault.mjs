// Geometry Run: the first level. The run goes by itself, so "moving" here is the one button: how long the rules feel it held, added up
const rest = () => { if (__bv.GAME.state === 'play') { const G = __bv.GAME; G.S.dead = 0; G.S = Object.assign(__bv.BV.newRun(G.L), { held: G.S.held }); G.t0 = performance.now(); G.won = 0; } };
const fresh = () => { const G = __bv.GAME; if (G.state !== 'play') return; G.S = __bv.BV.newRun(G.L); G.t0 = performance.now(); G.won = 0; };   // and the button up
export default {
  ready: () => window.__bv && __bv.GAME.state === 'menu' && !!document.querySelector('#levels .btn'),
  begin: async t => { await t.eval(() => { __bv.start(0); window.__sum = 0; if (!window.__adds) { window.__adds = true; const f = () => { const G = __bv.GAME; __sum += G.state === 'play' && G.S.held ? 0.1 : 0; requestAnimationFrame(f); }; requestAnimationFrame(f); } }); await t.run(300); },
  home: rest,
  playing: () => __bv.GAME.state === 'play',
  resume: t => t.press('#resume'),
  pause: { shown: () => !document.querySelector('#pause').hidden },
  pos: () => [__sum, 0],
  moving: () => __bv.GAME.S.held,
  keys: { go: 'Space' },
  acts: {
    jump: { key: 'Space', pad: 'rt', rest: 300, reset: fresh, seen: () => !__bv.GAME.S.grounded && __bv.GAME.S.vy > 0 },
    restart: { key: 'KeyR', pad: 'y', rest: 200, reset: fresh, seen: () => __bv.GAME.deadAt > 0 }
  },
  touch: { hold: '#view', area: true, buttons: ['#pauseBtn'] },
  pad: { go: { a: 1 } },
  breaks: [
    { name: 'Cmd leaves a key down', find: 'Controls.letGo(', put: "addEventListener('blur',", test: 'keys' },
    { name: 'a press waits for the next frame', find: 'PAD.poll(); padT = 0;', put: '', test: 'controller: plug in and play' }
  ]
};
