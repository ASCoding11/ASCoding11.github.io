// Glidepuck: the puck resting in the far corner and the bot standing still
const quiet = () => {
  const S = __gp.G.S, b = S.puck; S.phase = 'live'; S.pt = 0; S.stallT = 0; __gp.G.intro = 0; __gp.G.msgs.length = 0; b.x = 0.4; b.y = -0.9; b.vx = b.vy = 0;
  S.P.forEach((m, i) => { m.x = i ? -0.3 : 0; m.y = i ? -0.9 : 0.5; m.vx = m.vy = m.ex = m.ey = 0; if (m.bot) m.vmax = 0; });
};
export default {
  ready: () => window.__gp && __gp.G.mode === 'menu',
  begin: async t => { await t.eval(() => { __gp.save.help = 1; __gp.layout(); __gp.start(__gp.cfgFor('bot')); }); await t.run(1400); await t.eval(quiet); await t.run(100); },
  home: quiet,
  edge: true,
  playing: () => __gp.G.mode === 'play',
  resume: t => t.press('#resumeBtn'),
  pause: { shown: () => !document.querySelector('#pauseOv').hidden },
  // (the mallet is at the edge of the table within a quarter of a second, so a key that is stuck counts as moving too)
  pos: () => { const m = __gp.G.S.P[0]; return [m.x * 10 + (Object.keys(__gp.keys()).length ? __clk.now / 30 : 0), m.y * 10]; },
  scale: 5,
  moving: () => { const m = __gp.G.S.P[0]; return Math.hypot(m.vx, m.vy) > 0.02; },
  keys: { go: 'KeyW' },
  acts: {},
  touch: { hold: '#cv', area: true, field: () => { const G = __gp, a = [G.SX(-.575, -1.075), G.SX(.575, 1.075)], b = [G.SY(-.575, -1.075), G.SY(.575, 1.075)]; return [Math.min(...a), Math.min(...b), Math.max(...a), Math.max(...b)]; }, buttons: ['#pauseBtn', '#muteBtn'] },
  two: {
    begin: async t => { await t.eval(() => __gp.start(__gp.cfgFor('2p'))); await t.run(1400); await t.eval(quiet); await t.run(100); },
    pos: () => __gp.G.S.P.map(m => [m.x * 10, m.y * 10]), go: [{ ly: 1 }, { ly: -1 }], acts: {}
  },
  pad: { first: '#botPlay', go: { ly: -1 } },
  breaks: [
    { name: 'Cmd leaves a key down', find: 'Controls.letGo(', put: "addEventListener('blur',", test: 'keys' },
    { name: 'a press waits for the next frame', find: '  PAD.poll();\n', put: '', test: 'controller: plug in and play' },
    { name: 'the table is under the score bar', find: "safe('--sat') - 8", put: '0', test: 'thumbs' },
    { name: 'both controllers are player 1', find: 'PAD.seat[seat] : PAD.me', put: 'PAD.seat[0] : PAD.me', test: 'two controllers' }
  ]
};
