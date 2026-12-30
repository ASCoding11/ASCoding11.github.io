// Flip Rider: Endless, on the start line. One button does everything, and the bike rolls on after it, so "moving" here is the gas: how long it is held, added up
const rest = () => { if (__fl.G.mode === 'endless') { __fl.newRun('endless', { seed: 7 }); document.querySelector('#results').hidden = true; } };
export default {
  ready: () => window.__fl && __fl.G.mode === 'demo' && !document.querySelector('#menu').hidden,
  begin: async (t, how) => {
    await t.eval(() => { document.querySelectorAll('.overlay').forEach(e => { e.hidden = true; }); document.querySelector('#hud').hidden = false; __fl.newRun('endless', { seed: 7 }); window.__sum = 0; if (!window.__adds) { window.__adds = true; const f = () => { __sum += __fl.G.s && __fl.G.s.hold && !__fl.G.paused && __fl.G.mode === 'endless' ? 0.1 : 0; requestAnimationFrame(f); }; requestAnimationFrame(f); } });
    await t.run(200); if (how === 'pad') { await t.eval(() => __pad.set({ a: 1 })); await t.run(100); await t.eval(() => __pad.set({})); await t.run(50); } else { await t.eval(() => __fl.G.mode); }
  },
  home: rest, edge: true,
  playing: () => __fl.G.mode === 'endless' && !__fl.G.paused && !__fl.G.shown,
  resume: t => t.press('#pResume'),
  pause: { shown: () => !document.querySelector('#pause').hidden },
  pos: () => [__sum, 0],
  moving: () => !!(__fl.G.s.hold && __fl.G.s.n),
  keys: { go: 'Space' },
  acts: {
    again: { key: 'KeyR', pad: 'y', rest: 300, seen: () => { window.__s = window.__s || __fl.G.s; const n = __s !== __fl.G.s; __s = __fl.G.s; window.__k = (window.__k || 0) + n; return __k; } }
  },
  touch: { hold: '#view', area: true, buttons: ['#pauseBtn'] },
  pad: { first: '#mEndless', go: { a: 1 } },
  breaks: [
    { name: 'Cmd leaves a key down', find: 'Controls.letGo(', put: "addEventListener('blur',", test: 'keys' },
    { name: 'a press waits for the next frame', find: 'PAD.poll();padT=0;', put: '', test: 'controller: plug in and play' }
  ]
};
