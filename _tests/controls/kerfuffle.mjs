// Smash Dudes: on the flat first stage, with the other fighters standing still
const stand = () => { const G = SMASHDUDES; G.fighters.forEach((f, i) => { if (f.bot) f.ctl = null; f.bot = null; }); };
export default {
  ready: () => window.SMASHDUDES && document.querySelector('#practice') && SMASHDUDES.mode === 'attract',
  begin: async (t, how) => {
    await t.eval(() => { const p = SMASHDUDES.prefs; p.stage = 0; p.np = 1; p.cpu = 1; p.stocks = 5; }); await t.press('#practice');
    await t.needs(() => SMASHDUDES.mode === 'local' && SMASHDUDES.phase === 'play', 9000, 'the fight did not start'); await t.eval(stand); await t.run(900);
  },
  home: () => { const G = SMASHDUDES; G.fighters.forEach((f, i) => { f.x = i ? 260 : -160; f.vx = f.vy = 0; f.dmg = 0; f.meter = 100; f.sh = f.shm || f.sh; }); },
  edge: true,
  playing: () => SMASHDUDES.mode === 'local' && document.querySelector('#pause').hidden,
  resume: t => t.press('#resume'),
  pause: { shown: () => !document.querySelector('#pause').hidden },
  pos: () => [SMASHDUDES.fighters[0].x, SMASHDUDES.fighters[0].y],
  scale: 30,
  moving: () => Math.abs(SMASHDUDES.fighters[0].vx) > 0.2,
  keys: { go: 'KeyD' },
  acts: {
    jump: { key: 'Space', touch: '#tJump', pad: 'a', rest: 1200, frames: 6, seen: () => SMASHDUDES.fighters[0].vy < 0 },
    attack: { key: 'KeyJ', touch: '#tAtk', pad: 'x', rest: 900, seen: () => SMASHDUDES.fighters[0].state },
    special: { key: 'KeyK', touch: '#tSpc', pad: 'b', rest: 1500, seen: () => SMASHDUDES.fighters[0].state },
    shield: { key: 'KeyL', touch: '#tShd', pad: 'lb', rest: 900, seen: () => SMASHDUDES.fighters[0].state }
  },
  touch: { stick: '#stick', float: true, go: [1, 0], buttons: ['#tAtk', '#tJump', '#tSpc', '#tShd', '#tSmh', '#tGrb', '#tSup', '#tPause'] },
  two: {
    begin: async t => {
      await t.eval(() => { const p = SMASHDUDES.prefs; p.stage = 0; p.np = 2; p.cpu = 0; SMASHDUDES.startLocal(); });
      await t.needs(() => SMASHDUDES.phase === 'play', 9000, 'the fight did not start'); await t.run(600);
    },
    pos: () => SMASHDUDES.fighters.map(f => [f.x, f.y]), go: [{ lx: 1 }, { lx: -1 }],
    acts: { attack: { pad: 'x', seen: i => SMASHDUDES.fighters[i].state } }
  },
  pad: { first: '#practice', go: { lx: 1 } },
  breaks: [
    { name: 'Cmd leaves a key down', find: 'Controls.letGo(', put: "addEventListener('blur',", test: 'keys' },
    { name: 'a press waits for the next frame', find: '  pollPads();\n', put: '', test: 'controller: plug in and play' },
    { name: 'both controllers are player 1', find: 'const q=PAD.seat[n];', put: 'const q=PAD.seat[0];', test: 'two controllers' }
  ]
};
