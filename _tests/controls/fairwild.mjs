// Golf Tour: on a tee. Nobody walks here: what moves is the way you face, and a swing
const tee = () => { const G = __fw.GS; if (G.mode === 'swing') { G.ph = ''; G.p = 0; } G.mode = 'aim'; G.yaw = 0; };
export default {
  ready: () => window.__fw && __fw.GS.mode === 'title' && !!__fw.H,
  begin: async t => { await t.eval(() => { __fw.SET.fly = 0; __fw.newRound('saltmere', 'q3', 'pro'); if (__fw.GS.mode === 'fly') __fw.endFlyover(); document.querySelectorAll('.screen').forEach(e => { e.hidden = true; }); }); await t.run(400); await t.eval(tee); await t.run(50); },
  home: tee,
  playing: () => !document.querySelector('.screen:not([hidden])'),
  resume: t => t.press('#pResume'),
  pause: { shown: () => !document.querySelector('#pause').hidden },
  pos: () => [__fw.GS.yaw * 20, 0],
  moving: () => Math.abs(__fw.GS.yaw) > 0.001,
  keys: { go: 'KeyD' },
  acts: {
    swing: { key: 'Space', touch: '#swingBtn', pad: 'a', rest: 300, reset: tee, seen: () => __fw.GS.mode === 'swing' }
  },
  touch: { hold: '#aR', buttons: ['#aL', '#swingBtn', '#bMenu', '#bCard', '#bView', '#cPrev', '#cNext', '#spinBall'] },
  pad: { first: '#tNew', go: { lx: 1 } },
  breaks: [
    { name: 'Cmd leaves a key down', find: 'Controls.letGo(', put: "addEventListener('blur',", test: 'keys' },
    { name: 'a press waits for the next frame', find: '  PAD.poll(); const q', put: '  const q', test: 'controller: plug in and play' }
  ]
};
