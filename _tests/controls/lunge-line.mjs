// Lokop: practice, alone in an arena
export default {
  ready: () => window.__ll && document.querySelector('#mPrac') && __ll.G.scene === 'menu',
  begin: async t => { await t.eval(() => { __ll.store.set('dummy', 0); __ll.store.set('arena', 0); }); await t.press('#mPrac'); await t.needs(() => __ll.G.running && __ll.G.mode === 'practice', 6000, 'practice did not open'); await t.run(500); await t.eval(() => { if (window.__at) return; const p = __ll.G.S.p[0]; window.__at = [p.x, p.y]; }); },
  home: () => { const p = __ll.G.S.p[0]; if (window.__at) { p.x = __at[0]; p.y = __at[1]; } p.vx = p.vy = 0; },
  edge: true,
  playing: () => __ll.G.running && __ll.G.scene === 'game' && !__ll.G.paused,
  resume: t => t.press('#resume'),
  pause: { shown: () => !document.querySelector('#pause').hidden },
  pos: () => [__ll.G.S.p[0].x, __ll.G.S.p[0].y],
  scale: 20,
  moving: () => Math.abs(__ll.G.S.p[0].vx) > 0.01,
  keys: { go: 'KeyD' },
  acts: {
    jump: { key: 'KeyF', touch: '#tR [data-b="J"]', pad: 'a', rest: 1500, frames: 4, seen: () => __ll.G.S.p[0].gnd },
    attack: { key: 'KeyG', touch: '#tR [data-b="A"]', pad: 'x', rest: 1200, seen: () => __ll.G.S.p[0].s }
  },
  touch: { hold: '#tL [data-b="R"]', buttons: ['#tL [data-b="L"]', '#tR [data-b="U"]', '#tR [data-b="D"]', '#tR [data-b="J"]', '#tR [data-b="A"]', '#pauseBtn'] },
  two: {
    begin: async t => { await t.eval(() => { const c = __ll.optsFromMenu(); c.arena = 0; __ll.begin(c, { mode: 'local', names: ['Tide', 'Bloom'], ctrl: ['p1', 'p2'], bots: [null, null], statSeat: -1 }); }); await t.run(4500); await t.eval(() => { window.__at = null; }); },
    pos: () => __ll.G.S.p.map(p => [p.x, p.y]), go: [{ lx: -1 }, { lx: 1 }], acts: { jump: { pad: 'a', frames: 4, seen: i => __ll.G.S.p[i].gnd } }
  },
  pad: { first: '#mBot', go: { lx: 1 } },
  breaks: [
    { name: 'Cmd leaves a key down', find: 'Controls.letGo(', put: "addEventListener('blur',", test: 'keys' },
    { name: 'A does not jump', find: 'if (q.is.a) b |= K.J;', put: '', test: 'controller: plug in and play' },
    { name: 'buttons under the home bar', find: '(H - sab - y - h', put: '(H - y - h', test: 'thumbs', size: 'phone' },
    { name: 'both controllers are player 1', find: 'const q = PAD.seat[i];', put: 'const q = PAD.seat[0];', test: 'two controllers' }
  ]
};
