// Pitchside: your player alone with the ball in the middle of the pitch, everyone else far away
const clear = () => {
  const G = __ps.G; let u = G.pl[G.user]; if (!u || u.role === 'GK') { u = G.pl.find(p => p.team === 0 && p.role !== 'GK' && !p.out); G.user = u.i; }
  G.mode = 'live'; G.restart = null; G.sp = null; G.next = null; G.charge = null; G.pl.forEach(p => { if (p === u) return; p.x = p.x < 0 ? -48 : 48; p.z = p.team ? 30 : -30; p.vx = p.vz = 0; });
  u.x = 0; u.z = 0; u.vx = u.vz = 0; u.lock = false; u.stun = u.slide = u.skT = u.kickCd = 0; __ps.giveBall(u);
};
export default {
  ready: () => window.__ps && __ps.G.title && !document.querySelector('#title').hidden,
  begin: async t => { await t.eval(() => { __ps.startGame(); }); await t.run(300); await t.eval(clear); await t.run(120); },
  home: clear,
  edge: true,
  playing: () => !__ps.G.paused && !__ps.G.title && !document.querySelector('.screen:not([hidden])'),
  resume: t => t.press('#pResume'),
  pause: { shown: () => !document.querySelector('#pause').hidden },
  pos: () => { const u = __ps.G.pl[__ps.G.user]; return [u.x, -u.z]; },
  moving: () => { const u = __ps.G.pl[__ps.G.user]; return Math.hypot(u.vx, u.vz) > 0.05; },
  keys: { go: 'KeyD', frames: 2 },
  acts: {
    pass: { key: 'KeyJ', touch: '#tb .tbtn:nth-child(5)', pad: 'a', rest: 900, reset: clear, frames: 2, seen: () => __ps.G.ball.st !== 'held' },
    shoot: { key: 'Space', touch: '#tb .tbtn:nth-child(6)', pad: 'b', rest: 900, reset: clear, seen: () => __ps.G.charge != null }
  },
  touch: { stick: '#stick', buttons: ['#tb .tbtn:nth-child(1)', '#tb .tbtn:nth-child(2)', '#tb .tbtn:nth-child(3)', '#tb .tbtn:nth-child(4)', '#tb .tbtn:nth-child(5)', '#tb .tbtn:nth-child(6)', '#pauseB'] },
  pad: { first: '#tPlay' },
  breaks: [
    { name: 'the stick only listens right on it', find: "#stick::before{content:'';", put: '#stick::before{', test: 'thumbs' },
    { name: 'another tab leaves a key down', find: 'Controls.letGo(', put: '((f) => 0)(', test: 'keys' },
    { name: 'a press waits for the next frame', find: '  PAD.poll(); const q', put: '  const q', test: 'controller: plug in and play' }
  ]
};
