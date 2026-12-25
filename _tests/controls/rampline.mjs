// Rampline: the first track, on the start line. The car turns in place, so "moving" here is the steering: how far the wheel is turned, added up
const rest = () => { __rl.restart(false); };
export default {
  ready: () => window.__rl && __rl.G.mode === 'menu' && __rl.G.overlay === 'menu',
  begin: async t => {
    await t.eval(() => { const d = __rl.builtinTrack(0); __rl.startRace(d, 'first-gear', 0, false); }); await t.needs(() => __rl.G.mode === 'race' && !__rl.G.overlay, 4000, 'the race did not start');
    await t.eval(() => { window.__sum = 0; if (!window.__adds) { window.__adds = true; const f = () => { __sum -= (__rl.G.car && !__rl.G.overlay ? __rl.G.car.steer : 0) * 0.2; requestAnimationFrame(f); }; requestAnimationFrame(f); } });
    await t.run(300);
  },
  home: rest, edge: true,
  playing: () => __rl.G.mode === 'race' && !__rl.G.overlay,
  resume: t => t.press('#resume'),
  pause: { shown: () => !document.querySelector('#pause').hidden },
  pos: () => [__sum, 0],
  moving: () => Math.abs(__rl.G.car.steer) > 0.01,
  keys: { go: 'KeyA' },
  acts: {
    go: { key: 'KeyW', touch: '#tGas', pad: 'rt', rest: 300, reset: rest, seen: () => (__rl.G.car.step ? __rl.G.lastInp & 1 : 0) },
    brake: { key: 'KeyS', touch: '#tBrk', pad: 'lt', rest: 300, reset: rest, seen: () => (__rl.G.car.step ? __rl.G.lastInp & 2 : 0) },
    camera: { key: 'KeyC', pad: 'lb', seen: () => document.querySelector('#camSeg [aria-pressed=true], #camSeg .on') && document.querySelector('#camSeg [aria-pressed=true], #camSeg .on').dataset.c }
  },
  touch: { hold: '#tR', pair: ['#tL', '#tR'], buttons: ['#tL', '#tGas', '#tBrk', '#hCp', '#hRestart', '#hCam', '#hPause'] },
  pad: { first: '#playBtn', go: { lx: -1 } },
  breaks: [
    { name: 'Cmd leaves a key down', find: 'Controls.letGo(releaseAll);', put: "addEventListener('blur',releaseAll);", test: 'keys' },
    { name: 'a press waits for the next frame', find: '  PAD.poll();\n', put: '', test: 'controller: plug in and play' }
  ]
};
