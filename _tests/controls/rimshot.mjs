// Rimshot: practice, so nobody is in the way, with the ball in your hands near half court
const mine = () => {
  const S = __rs.G.S, p = S.P[0], b = S.ball; __rs.G.intro = 0; S.phase = 'live'; S.pt = 0; S.poss = 0; S.sc = 12;
  S.P.forEach((q, i) => { q.x = i ? 14 : 5; q.y = 0; q.vx = q.vy = 0; q.st = 'stand'; q.t = 0; q.gr = true; q.dashT = q.dashCd = 0; q.heat = 0; q.clr = false; });
  Object.assign(b, { mode: 'hold', hold: 0, vx: 0, vy: 0 });
};
export default {
  ready: () => window.__rs && __rs.G.mode === 'menu',
  begin: async t => { await t.eval(() => { __rs.save.help = 1; __rs.start({ mode: 'prac', c: [0, 1], len: 0, to: 0, clear: false, gold: false }); }); await t.run(600); await t.eval(mine); await t.run(50); },
  home: mine,
  edge: true,
  playing: () => __rs.G.mode === 'play',
  resume: t => t.press('#resumeBtn'),
  pause: { shown: () => !document.querySelector('#pauseOv').hidden },
  pos: () => [__rs.G.S.P[0].x, 0],
  moving: () => Math.abs(__rs.G.S.P[0].vx) > 0.05,
  keys: { go: 'KeyD' },
  acts: {
    shoot: { key: 'Space', touch: '#tShoot', pad: 'a', rest: 2500, reset: mine, seen: () => __rs.G.S.P[0].st },
    fake: { key: 'KeyS', touch: '#tSteal', pad: 'x', rest: 1200, reset: mine, seen: () => __rs.G.S.P[0].st }
  },
  touch: { hold: '#tR', buttons: ['#tL', '#tShoot', '#tSteal', '#tDash', '#tHeat', '#pauseBtn', '#muteBtn'], words: ['#tip'] },
  two: {
    begin: async t => { await t.eval(() => { __rs.save.help = 1; __rs.start({ mode: '2p', c: [0, 1], len: 60, to: 0, clear: false, gold: false }); }); await t.run(2600); await t.eval(mine); await t.run(50); },
    pos: () => __rs.G.S.P.map(p => [p.x, 0]), go: [{ lx: 1 }, { lx: -1 }],
    acts: { jump: { pad: 'a', seen: i => __rs.G.S.P[i].st } }
  },
  pad: { first: '#botPlay', go: { lx: 1 } },
  breaks: [
    { name: 'Cmd leaves a key down', find: 'Controls.letGo(', put: "addEventListener('blur',", test: 'keys' },
    { name: 'a press waits for the next frame', find: '  PAD.poll();\n', put: '', test: 'controller: plug in and play' },
    { name: 'both controllers are player 1', find: '? PAD.seat[s] :', put: '? PAD.seat[0] :', test: 'two controllers' }
  ]
};
