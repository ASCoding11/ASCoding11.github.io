// Fastbreak: the ball in your hands near midcourt, with everybody else at the far end
const mine = () => {
  const { G } = __fb, u = __fb.mate(0, 0), b = G.ball; G.mode = 'live'; G.tip = null; G.inb = null; G.next = null; if (G.poss !== 0 || b.st !== 'held' || b.h !== u.i) __fb.newPoss(0); G.user = u.i; G.shot = 24; G.clock = 100;
  G.pl.forEach(p => { p.shoot = p.dunk = p.mv = p.dr = null; p.post = false; p.vx = p.vz = p.vy = p.y = 0; p.stun = p.fall = p.jump = p.mvCd = 0; if (p !== u) { p.x = -13; p.z = (p.i - 5) * 1.3; } });
  u.x = 3; u.z = 0; u.mem.en = 1; G.turbo = 1; Object.assign(b, { st: 'held', h: u.i, pass: null, fl: null, miss: false, rattle: false });
};
export default {
  ready: () => window.__fb && __fb.G.title && document.querySelector('#loading').hidden,
  begin: async t => { await t.eval(() => { __fb.SAVE.size = 5; __fb.G.auto = false; __fb.startGame(); }); await t.run(500); await t.eval(mine); await t.run(150); },
  home: mine,
  edge: true,
  playing: () => !__fb.G.paused && !__fb.G.title && __fb.G.mode === 'live',
  resume: t => t.press('#pResume'),
  pause: { shown: () => !document.querySelector('#pause').hidden },
  pos: () => { const u = __fb.G.pl[__fb.G.user]; return [u.x, u.z]; },
  moving: () => { const u = __fb.G.pl[__fb.G.user]; return Math.hypot(u.vx, u.vz) > 0.02; },
  keys: { go: 'KeyW', frames: 2 },
  acts: {
    shoot: { key: 'Space', touch: '#tb .tbtn.big', pad: 'x', rest: 900, reset: mine, seen: () => !!__fb.G.pl[__fb.G.user].shoot },
    move: { key: 'KeyF', pad: 'b', rest: 900, reset: mine, seen: () => !!__fb.G.pl[__fb.G.user].mv }
  },
  touch: { stick: '#stick', buttons: ['#tb .tbtn:nth-child(1)', '#tb .tbtn:nth-child(2)', '#tb .tbtn:nth-child(3)', '#tb .tbtn:nth-child(4)', '#tb .tbtn:nth-child(5)', '#tb .tbtn:nth-child(6)', '#pauseB'] },
  pad: { first: '#tPlay' },
  breaks: [
    { name: 'the stick only listens right on it', find: "#stick::before{content:'';", put: '#stick::before{', test: 'thumbs' },
    { name: 'another tab leaves a key down', find: 'function dropKeys() { for (const k in keys) keys[k] = false;', put: 'function dropKeys() {', test: 'keys' },
    { name: 'a press waits for the next frame', find: '  PAD.poll();', put: '', test: 'controller: plug in and play' }
  ]
};
