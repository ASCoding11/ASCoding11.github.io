// Blitzline: a run already past the line, with nobody left near the runner
const clear = () => { const G = __bl.G, u = G.pl[G.user]; G.pl.forEach(p => { if (p === u) return; p.x = p.x < 0 ? -26 : 26; p.z = 2; p.vx = p.vz = 0; p.eng = -1; }); u.x = 0; u.z = 45; u.vx = u.vz = 0; u.mvCd = 0; u.dive = u.spin = u.stiff = u.truck = u.stun = u.down = 0; G.stam = 1; G.steer = true; };
export default {
  ready: () => window.__bl && __bl.G.mode === 'title' && document.querySelector('#loading').hidden,
  begin: async t => {
    await t.eval(() => { __bl.SAVE.pen = false; __bl.startGame(); }); await t.run(300);
    await t.eval(() => { const G = __bl.G; document.querySelector('#ask').hidden = true; G.ev = []; G.q = 1; G.clk = 110; G.poss = 0; G.los = 38; G.down = 1; G.fd = 48; G.tryFor = false; G.mode = 'call'; __bl.choosePlay(__bl.PLAYS.find(p => p.id === 'toss')); __bl.snap(); });
    await t.needs(() => { const c = __bl.carrier(), G = __bl.G; return G.mode === 'live' && c && c === G.pl[G.user]; }, 5000, 'nobody has the ball'); await t.eval(clear); await t.run(120);
  },
  home: clear,
  edge: true,
  playing: () => !__bl.G.paused && __bl.G.mode === 'live',
  resume: t => t.press('#pResume'),
  pause: { shown: () => !document.querySelector('#pause').hidden },
  pos: () => { const u = __bl.G.pl[__bl.G.user]; return [u.x, u.z]; },
  moving: () => { const u = __bl.G.pl[__bl.G.user]; return Math.hypot(u.vx, u.vz) > 0.05; },
  keys: { go: 'KeyW', frames: 2 },
  acts: {
    spin: { key: 'KeyE', touch: '#tb .tbtn:nth-child(1)', pad: 'b', rest: 900, reset: clear, seen: () => __bl.G.pl[__bl.G.user].spin > 0 },
    truck: { key: 'KeyF', touch: '#tb .tbtn:nth-child(3)', pad: 'rb', rest: 900, reset: clear, seen: () => __bl.G.pl[__bl.G.user].truck > 0 }
  },
  touch: { stick: '#stick', buttons: ['#tb .tbtn:nth-child(1)', '#tb .tbtn:nth-child(2)', '#tb .tbtn:nth-child(3)', '#tb .tbtn:nth-child(4)', '#tb .tbtn:nth-child(5)', '#tb .tbtn:nth-child(6)', '#pauseB'] },
  pad: { first: '#tPlay' },
  breaks: [
    { name: 'the stick only listens right on it', find: "#stick::before{content:'';", put: '#stick::before{', test: 'thumbs' },
    { name: 'another tab leaves a key down', find: 'Controls.letGo(', put: '((f) => 0)(', test: 'keys' },
    { name: 'a press waits for the next frame', find: '  GPAD.poll();', put: '', test: 'controller: plug in and play' }
  ]
};
