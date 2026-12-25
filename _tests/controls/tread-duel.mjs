// Tank Duel: the first arena, with nobody at the other tank's controls
const live = () => { const S = __td.G.S; S.phase = 'live'; S.P.forEach(p => { p.bot = null; }); };
export default {
  ready: () => window.__td && document.querySelector('#botPlay') && __td.G.mode === 'menu',
  begin: async (t, how) => {
    await t.eval(() => { __td.save.help = 1; __td.save.arena = 0; }); await t.press('#botPlay');
    await t.needs(() => __td.G.mode === 'play' && !__td.G.demo, 4000, 'the match did not start'); await t.run(2600); await t.eval(live); await t.run(200);
  },
  home: () => { const S = __td.G.S; S.phase = 'live'; S.shells.length = 0; const at = window.__at || (window.__at = S.P.map(p => [p.x, p.y])); S.P.forEach((p, i) => { p.x = at[i][0]; p.y = at[i][1]; p.a = i ? Math.PI : 0; p.vx = p.vy = p.cd = p.drive = p.turn = 0; p.alive = true; p.item = 'shield'; p.shield = false; }); },
  edge: true,
  playing: () => __td.G.mode === 'play',
  resume: t => t.press('#resumeBtn'),
  pause: { shown: () => !document.querySelector('#pauseOv').hidden },
  pos: () => [__td.G.S.P[0].x, __td.G.S.P[0].y],
  scale: 0.5,
  moving: () => Math.hypot(__td.G.S.P[0].vx, __td.G.S.P[0].vy) > 0.01,
  keys: { go: 'KeyW' },
  acts: {
    fire: { key: 'Space', touch: '#tFire', pad: 'a', seen: () => __td.G.S.P[0].st.shots },
    pickup: { key: 'KeyQ', touch: '#tUse', pad: 'b', seen: () => __td.G.S.P[0].st.used }
  },
  touch: { stick: '#tStick', go: [1, 0], buttons: ['#tFire', '#tUse', '#pauseBtn', '#muteBtn'] },
  two: {
    begin: async t => { await t.eval(() => { __td.save.help = 1; __td.start({ mode: '2p', lvl: 'easy', arena: 0, target: 5, picks: true }); }); await t.run(2600); await t.eval(live); await t.run(200); },
    pos: () => __td.G.S.P.map(p => [p.x, p.y]), go: [{ lx: 1 }, { lx: -1 }], acts: { fire: { pad: 'a', seen: i => __td.G.S.P[i].st.shots }, pickup: { pad: 'b', seen: i => __td.G.S.P[i].st.used } }
  },
  pad: { first: '#botPlay', go: { lx: 1 } },
  breaks: [
    { name: 'the stick only listens right on it', find: "#tStick::before{content:'';", put: '#tStick::before{', test: 'thumbs' },
    { name: 'Cmd leaves a key down', find: 'Controls.letGo(', put: "addEventListener('blur',", test: 'keys' },
    { name: 'a press waits for the next frame', find: 'GPAD.poll();', put: '', test: 'controller: plug in and play' },
    { name: 'both controllers are player 1', find: 'var q = GPAD.seat[n];', put: 'var q = GPAD.seat[0];', test: 'two controllers' }
  ]
};
