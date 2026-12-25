// Long Hunt: on the first hunt, aiming at the sky so no shot can end it. Nobody walks: "moving" is looking about
const home = () => { const { aim, gun, S, H } = __lh; aim.yaw = 0; aim.p = 0.4; H.t = 1; H.shots = 0; S.set.cam = 0; aim.on = false; aim.wasOn = false; aim.k = 0; aim.wt = 0; aim.breath = 1; aim.tired = 0; gun.n = 4; gun.bolt = 1; gun.load = 0; };
const ready = () => { const { aim, gun } = __lh; aim.on = true; aim.k = 1; gun.n = 4; gun.bolt = 1; gun.load = 0; };
export default {
  ready: () => window.__lh && __lh.mode === 'menu' && document.querySelector('#ui .btn.big') && document.querySelector('#load').classList.contains('off'),
  begin: async t => { await t.eval(() => __lh.acts.start(LH.HUNTS[0].id)); await t.needs(() => __lh.mode === 'play', 20000, 'the hunt does not start'); await t.eval(home); await t.run(300); },
  home, edge: true,
  playing: () => __lh.mode === 'play',
  resume: t => t.press('[data-go="resume"]'),
  pause: { shown: () => __lh.mode === 'pause' },
  pos: () => [__lh.aim.yaw * 4, __lh.aim.p * 4],
  moving: () => Math.abs(__lh.aim.yaw) > 0.0002,
  view: () => __lh.aim.yaw,
  keys: { go: 'KeyD' },
  acts: {
    scope: { key: 'KeyF', mouse: 'right', touch: '#t-scope', pad: 'lt', reset: () => { __lh.aim.on = false; }, seen: () => __lh.aim.on },
    breath: { key: 'ShiftLeft', touch: '#t-breath', pad: 'ls', reset: home, seen: () => __lh.aim.hold },
    whistle: { key: 'KeyE', touch: '#t-whistle', pad: 'a', reset: home, seen: () => __lh.aim.wt > 0 },
    fire: { key: 'Space', mouse: 'left', touch: '#t-fire', pad: 'rt', reset: ready, seen: () => __lh.H.shots }
  },
  touch: { buttons: ['#t-fire', '#t-scope', '#t-breath', '#t-whistle', '#t-load', '#t-in', '#t-out', '#pauseb'] },
  pad: { first: 'Hunt0/60', go: { rx: 1 } },
  also: { 'aim, breathe and fire with two thumbs': { sizes: ['phone', 'sideways'], run: async (t, s) => {
    await s.begin(t); await t.eval(ready); const W = await t.eval(() => [innerWidth, innerHeight]), p = [W[0] * 0.45, W[1] * 0.45], b = await t.mid('#t-breath'), f = await t.mid('#t-fire');
    await t.finger('touchStart', [b]); await t.run(300); await t.finger('touchStart', [b, p]); for (let i = 1; i < 6; i++) { await t.finger('touchMove', [b, [p[0] + i * 12, p[1]]]); await t.run(34); } t.check(Math.abs(await t.eval(s.view)) > 0.001, 'dragging does not aim while the other thumb holds Breath'); t.check(await t.eval(() => __lh.aim.hold), 'aiming lets the breath go'); await t.finger('touchEnd'); await t.run(100); t.check(!await t.eval(() => __lh.aim.hold), 'the breath is still held');
    await t.eval(ready); await t.finger('touchStart', [b]); await t.run(100); await t.finger('touchStart', [b, f]); await t.run(60); t.same(await t.eval(() => __lh.H.shots), 1, 'shots while the other thumb holds Breath'); await t.finger('touchEnd');
  } }, 'the scope with a controller': async (t, s) => {
    await s.begin(t); await t.eval(() => __pad.plug('xbox')); const set = async (o, ms) => { await t.eval(o => __pad.set(o), o); await t.run(ms || 60); }, on = () => __lh.aim.on;
    await set({ lt: 1 }, 400); t.check(await t.eval(on), 'LT does not put the scope up'); const z = await t.eval(() => __lh.aim.zoom); await t.eval(() => { __lh.S.kit.scope = 1; }); await set({ lt: 1, ly: -1 }, 200); t.check(await t.eval(() => __lh.aim.zoom) > z * 1.1, 'the left stick does not zoom in'); await set({ lt: 1, ly: 1 }, 300); t.check(await t.eval(() => __lh.aim.zoom) < z, 'the left stick does not zoom out');
    await t.eval(() => { __lh.gun.n = 1; __lh.reload(); }); await set({ lt: 1 }, 200); t.check(!await t.eval(on), 'reloading keeps the scope up'); await t.run(6000); t.check(await t.eval(on), 'the scope does not come back up after reloading, with LT still held');
    await t.eval(() => { __lh.gun.n = 1; __lh.reload(); }); await set({}, 6000); t.check(!await t.eval(on), 'the scope goes up by itself after reloading, with LT let go');
    await set({ b: 1 }); await set({}, 400); t.check(await t.eval(on), 'B does not put the scope up'); await set({ menu: 1 }); await set({}, 200); await s.resume(t); await t.run(200); t.check(await t.eval(on), 'the scope went down over a pause');
  } },
  breaks: [
    { name: 'Cmd leaves a key down', file: 'js/game.js', find: 'Controls.letGo(', put: "addEventListener('blur',", test: 'keys' },
    { name: 'the controller cannot aim', file: 'js/game.js', find: 'if (!cine) turn(x * dt', put: 'if (cine) turn(x * dt', test: 'controller: plug in and play' },
    { name: 'LT let go while reloading', file: 'js/game.js', find: 'aim.on = aim.wasOn = false;', put: 'scope(false);', test: 'the scope with a controller' }
  ]
};
