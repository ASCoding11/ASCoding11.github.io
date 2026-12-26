// Sloped: a run on the start platform, put back there before every press
const back = () => { const G = __ra.G, a = window.__s0; if (!a) return; G.over = false; G.deadT = 0; Object.assign(G.st, a); G.prev = __ra.RA.copy(G.st); G.st.dead = false; };
export default {
  ready: () => window.__ra && __ra.G.mode === 'menu' && (!document.querySelector('#menu').hidden || (document.querySelector('#howGo').click(), false)),
  begin: async t => { await t.eval(() => { document.querySelectorAll('.overlay').forEach(e => { e.hidden = true; }); __ra.save.how = 1; __ra.startRun(false, 5); }); await t.run(300); await t.eval(() => { window.__s0 = Object.assign({}, __ra.G.st, { u: 0, vl: 0 }); }); await t.eval(back); await t.run(50); },
  home: back, edge: true,
  playing: () => __ra.G.mode === 'run' && !__ra.G.paused && !__ra.G.over,
  resume: t => t.press('#resume'),
  pause: { shown: () => !document.querySelector('#pause').hidden },
  pos: () => [__ra.G.st.u, 0],
  moving: () => Math.abs(__ra.G.st.vl) > 0.02,
  keys: { go: 'KeyD' },
  acts: {},
  touch: { stick: '#view', float: true, area: true, go: [1, 0], buttons: ['#tP'] },
  pad: { first: '#runBtn', go: { lx: 1 } },
  breaks: [
    { name: 'Cmd leaves a key down', find: 'Controls.letGo(', put: "addEventListener('blur',", test: 'keys' },
    { name: 'a press waits for the next frame', find: '  PAD.poll();\n', put: '', test: 'controller: plug in and play' }
  ]
};
