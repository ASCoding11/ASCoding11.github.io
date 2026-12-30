// Sumo Duel: against the Easy bot, held still and well apart
export default {
  ready: () => window.__ro && document.querySelector('#botGo') && __ro.G.mode === 'menu',
  begin: async (t, how) => {
    await t.eval(() => { for (const k of ['dig', 'wind', 'step', 'thr', 'low', 'brc', 'grip', 'shove', 'lean', 'sta', 'go']) __ro.car.coach[k] = 9; });
    await t.eval(() => __ro.sel('bot')); await t.needs(() => __ro.G.mode === 'sel', 2000, 'the wrestlers did not open'); await t.run(100);
    if (how === 'pad') { await t.eval(() => __pad.set({ a: 1 })); await t.run(60); await t.eval(() => __pad.set({})); } else await t.press('.card, #cards button');
    if (how !== 'pad') await t.press('#selGo').catch(() => {});
    await t.needs(() => __ro.G.mode === 'play' && __ro.G.S && !__ro.G.demo, 4000, 'the match did not start');
    await t.eval(() => { const S = __ro.G.S; __ro.G.intro = 0; S.P[1].bot = null; S.phase = 'live'; S.t = 0; }); await t.run(200); await t.eval(() => { const S = __ro.G.S; S.phase = 'live'; }); await t.run(300);
  },
  home: () => { const S = __ro.G.S; S.phase = 'live'; S.live = 1; S.P.forEach((p, i) => { p.x = i ? 1.5 : -1.5; p.y = 0; p.vx = p.vy = p.cd = p.hcd = 0; p.sta = 1; if (p.st !== 'idle') { p.st = 'idle'; p.t = 0; } }); },
  edge: true,
  playing: () => __ro.G.mode === 'play',
  resume: t => t.press('#resumeBtn'),
  pause: { shown: () => !document.querySelector('#pauseOv').hidden },
  pos: () => [__ro.G.S.P[0].x, __ro.G.S.P[0].y],
  scale: 0.6,
  moving: () => Math.hypot(__ro.G.S.P[0].vx, __ro.G.S.P[0].vy) > 0.02,
  keys: { go: 'KeyW' },
  acts: {
    shove: { key: 'Space', touch: '#tShove', pad: 'a', seen: () => __ro.G.S.P[0].st },
    step: { key: 'KeyE', touch: '#tStep', pad: 'b', seen: () => __ro.G.S.P[0].st },
    brace: { key: 'KeyQ', touch: '#tBrace', pad: 'x', seen: () => __ro.G.S.P[0].st }   // (you stand still while you brace)
  },
  touch: { stick: '#tStick', buttons: ['#tShove', '#tBrace', '#tStep', '#pauseBtn', '#muteBtn'] },
  two: {
    begin: async t => {
      await t.eval(() => { __ro.save.help = 1; const c = __ro.save; __ro.start({ mode: '2p', lvl: c.lvl, first: 3, ring: 0, c: [0, 1] }); }); await t.needs(() => __ro.G.mode === 'play', 2000, 'the match did not start');
      await t.eval(() => { __ro.G.intro = 0; __ro.G.S.phase = 'live'; });
    },
    pos: () => __ro.G.S.P.map(p => [p.x, p.y]), acts: { shove: { pad: 'a', seen: i => __ro.G.S.P[i].st }, step: { pad: 'b', seen: i => __ro.G.S.P[i].st } }
  },
  pad: { first: '#botPlay' },
  breaks: [
    { name: 'the stick only listens right on it', find: "#tStick::before{content:'';", put: '#tStick::before{', test: 'thumbs' },
    { name: 'Cmd leaves a key down', find: 'Controls.letGo(', put: "addEventListener('blur',", test: 'keys' },
    { name: 'a press waits for the next frame', find: 'PAD.poll();', put: '', test: 'controller: plug in and play' },
    { name: 'both controllers are player 1', find: 'var q = PAD.seat[n],', put: 'var q = PAD.seat[0],', test: 'two controllers' }
  ]
};
