// Halfsky: the first level with nothing in the way. The runners go by themselves, so "moving" here is holding a jump button, added up
const home = () => { const G = __hs.G; if (!G.L) return; G.L.lanes.forEach(l => { for (const k of 'bsgpr') l[k].length = 0; }); __hs.jumpTo(0); G.cp = 0; };
export default {
  ready: () => window.__hs && !document.querySelector('#menu').hidden,
  begin: async t => { await t.eval(() => { __hs.start(0, false); window.__sum = 0; if (!window.__adds) { window.__adds = true; const f = () => { for (const li of [0, 1]) if (__hs.G.mode === 'play' && __hs.G.held[li]) __sum += 0.1; requestAnimationFrame(f); }; requestAnimationFrame(f); } }); await t.eval(home); await t.run(300); },
  home, edge: true,
  playing: () => __hs.G.mode === 'play',
  resume: t => t.press('#resumeBtn'),
  pause: { shown: () => !document.querySelector('#pauseOv').hidden },
  pos: () => [__sum, 0],
  moving: () => __hs.G.held[1] || __hs.G.held[0],
  keys: { go: 'KeyW' },
  acts: {
    moon: { key: 'KeyW', pad: 'lt', rest: 800, seen: () => __hs.G.S.r[1].y > 0.01 },
    sun: { key: 'KeyS', pad: 'a', rest: 800, seen: () => __hs.G.S.r[0].y > 0.01 }
  },
  touch: { hold: '#cv', area: true, buttons: ['#pauseBtn', '#muteBtn', '#back'], field: () => { const n = document.querySelector('#cv').getBoundingClientRect(), L = HalfskyLooks.lay(); return [n.width * 0.2, L.roof, n.width * 0.8, L.floor]; } },
  pad: { first: 'Level 1First LightEasy', go: { y: 1 } },
  also: { 'leaving right after a crash': async (t, s) => {
    await s.begin(t); await t.eval(() => { const G = __hs.G; G.L.lanes[0].s.push({ x: G.S.x + 3, y: 0 }); }); t.need(await t.until(() => __hs.G.S.over, 3000), 'no crash'); await t.eval(() => window.dispatchEvent(new Event('blur'))); await t.run(1500);
    t.check(await t.eval(s.pause.shown), 'the next attempt ran on without you'); await s.resume(t); t.check(await t.until(() => __hs.G.mode === 'play' && !__hs.G.S.over, 2000), 'Resume does not start the next attempt');
  } },
  breaks: [
    { name: 'Cmd leaves a key down', find: 'Controls.letGo(', put: "addEventListener('blur',", test: 'keys' },
    { name: 'a press waits for the next frame', find: 'PAD.poll(); padT = 0;', put: '', test: 'controller: plug in and play' },
    { name: 'a crash does not pause', find: "|| G.S.won) return;", put: '|| G.S.over) return;', test: 'leaving right after a crash' }
  ]
};
