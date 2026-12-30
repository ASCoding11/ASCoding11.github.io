// Sandspike: one-on-one, in the middle of your half, with the ball so high up that nobody can reach it
const quiet = () => {
  const S = __ss.G.S, b = S.ball; __ss.G.intro = 0; __ss.G.slow = 0; S.phase = 'rally'; S.deadT = 0; S.touch = 0; S.side = 1; S.pred = null; Object.assign(b, { x: 0, y: 900, vx: 0, vy: 0, rest: false });
  S.P.forEach((p, i) => { p.x = i ? 4.5 : -4.5; p.y = 0; p.vx = p.vy = 0; p.gr = true; p.charging = false; p.chg = 0; });
};
export default {
  ready: () => window.__ss && __ss.G.mode === 'menu',
  begin: async t => { await t.eval(() => { const s = __ss.save; s.help = 1; s.coach = 0; s.typ = 'solo'; __ss.start({ mode: 'bot', lvl: 'easy', to: 7, beach: 0, c: [0, 1], typ: 'solo', best: 1 }); }); await t.run(1800); await t.eval(quiet); await t.run(50); },
  home: quiet,
  edge: true,
  playing: () => __ss.G.mode === 'play',
  resume: t => t.press('#resumeBtn'),
  pause: { shown: () => !document.querySelector('#pauseOv').hidden },
  pos: () => [__ss.G.S.P[0].x, 0],
  moving: () => Math.abs(__ss.G.S.P[0].vx) > 0.05,
  keys: { go: 'KeyD' },
  acts: {
    jump: { key: 'KeyW', touch: '#tJump', pad: 'a', rest: 1500, reset: quiet, seen: () => __ss.G.S.P[0].y > 0 || __ss.G.S.P[0].vy > 0 },
    hit: { key: 'Space', touch: '#tHit', pad: 'x', rest: 1200, reset: quiet, seen: () => __ss.G.S.P[0].hb > 0 || __ss.G.S.P[0].swT > 0 }
  },
  touch: { hold: '#tR', buttons: ['#tL', '#tJump', '#tHit', '#pauseBtn', '#muteBtn'] },
  two: {
    begin: async t => { await t.eval(() => { const s = __ss.save; s.help = 1; s.coach = 0; __ss.start({ mode: '2p', lvl: 'easy', to: 7, beach: 0, c: [0, 1], typ: 'solo', best: 1 }); }); await t.run(1800); await t.eval(quiet); await t.run(50); },
    pos: () => __ss.G.S.P.map(p => [p.x, 0]), go: [{ lx: 1 }, { lx: -1 }],
    acts: { jump: { pad: 'a', seen: i => __ss.G.S.P[i].y > 0 || __ss.G.S.P[i].vy > 0 } }
  },
  pad: { first: '#botPlay', go: { lx: 1 } },
  breaks: [
    { name: 'Cmd leaves a key down', find: 'Controls.letGo(', put: "addEventListener('blur',", test: 'keys' },
    { name: 'a press waits for the next frame', find: '  PAD.poll();\n', put: '', test: 'controller: plug in and play' },
    { name: 'both controllers are player 1', find: '? PAD.seat[s] :', put: '? PAD.seat[0] :', test: 'two controllers' }
  ]
};
