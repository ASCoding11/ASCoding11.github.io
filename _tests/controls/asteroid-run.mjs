// Asteroid Run: a run that stands still on a long safe floor, so there is always time to press
const still = () => { const G = __ar.G; if (!G.s) return; G.dying = null; G.finAt = 0; G.hold = 0; G.s = Object.assign(G.s, { dead: false, fin: false, t: 0 }); if (window.__s0) { G.s.d = __s0.d; G.s.u = __s0.u; } G.s.h = 0; G.s.vh = 0; G.s.vu = 0; G.s.g = true; };
export default {
  ready: () => window.__ar && __ar.G.mode === 'menu' && __ar.G.overlay === 'menu',
  begin: async t => { await t.eval(() => { __ar.startLevel(0, true); }); await t.needs(() => __ar.G.mode === 'level' && !__ar.G.overlay, 3000, 'the level did not start'); await t.run(1000); await t.eval(() => { window.__s0 = { d: __ar.G.s.d, u: __ar.G.s.u }; }); await t.eval(still); await t.run(50); },
  home: still,
  playing: () => __ar.G.mode === 'level' && !__ar.G.overlay,
  resume: t => t.press('#resume'),
  pause: { shown: () => !document.querySelector('#pause').hidden },
  pos: () => [__ar.G.s.u, 0],
  moving: () => Math.abs(__ar.G.s.vu) > 0.05,
  keys: { go: 'KeyD' },
  acts: {
    jump: { key: 'Space', touch: '#tJ', pad: 'a', rest: 1200, reset: still, seen: () => !__ar.G.s.g && __ar.G.s.vh > 0 }
  },
  touch: { hold: '#tR', pair: ['#tL', '#tR'], buttons: ['#tL', '#tJ', '#tP'] },
  pad: { first: '#contBtn', go: { lx: 1 } },
  breaks: [
    { name: 'Cmd leaves a key down', find: 'Controls.letGo(', put: "addEventListener('blur',", test: 'keys' },
    { name: 'a press waits for the next frame', find: '  PAD.poll();\n', put: '', test: 'controller: plug in and play' }
  ]
};
