// Backrooms Escape: at the start of a map, facing the longest way out of the first cell, with the entity kept far away
const home = () => {
  const { P, EN, N, C, los } = __bre; P.x = __spot[0]; P.z = __spot[1]; P.yaw = __spot[2]; P.pitch = 0; P.speed = 0; P.crouch = P.light = false; P.sta = 1; __bre.G.listenCd = 0; __bre.G.t = 1;
  EN.x = P.x < N * C / 2 ? N * C - 2 : 2; EN.z = P.z < N * C / 2 ? N * C - 2 : 2; EN.state = 'wander';
};
const spot = () => {   // the open cell with the most room in front
  const { P, N, C, los } = __bre; let best = null;
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const x = (i + 0.5) * C, z = (j + 0.5) * C; [[0, -1, 0], [-1, 0, Math.PI / 2], [0, 1, Math.PI], [1, 0, -Math.PI / 2]].forEach(([dx, dz, yaw]) => { let d = 0; while (d < 16 && los(x - dx, z - dz, x + dx * (d + 1), z + dz * (d + 1)) && los(x + dz * 0.8, z + dx * 0.8, x + dx * (d + 1) + dz * 0.8, z + dz * (d + 1) + dx * 0.8) && los(x - dz * 0.8, z - dx * 0.8, x + dx * (d + 1) - dz * 0.8, z + dz * (d + 1) - dx * 0.8)) d++; if (!best || d > best[3]) best = [x, z, yaw, d]; }); }
  window.__spot = best;
};
export default {
  ready: () => window.__bre && !document.querySelector('#menu').hidden,
  begin: async t => { await t.eval(() => __bre.newRun(7)); await t.eval(() => document.querySelector('#play').click()); await t.run(200); await t.eval(spot); await t.eval(home); await t.run(300); },
  home, edge: true,
  playing: () => __bre.G.state === 'play',
  resume: t => t.press('#resume'),
  pause: { shown: () => !document.querySelector('#pause').hidden },
  pos: () => [__bre.P.x, __bre.P.z],
  moving: () => __bre.P.speed > 0.05,
  view: () => __bre.P.yaw,
  keys: { go: 'KeyW' },
  acts: {
    light: { key: 'KeyF', touch: '#tLight', pad: 'x', reset: () => { __bre.P.light = false; }, seen: () => __bre.P.light },
    crouch: { key: 'KeyC', touch: '#tCrouch', pad: 'b', reset: () => { __bre.P.crouch = false; }, seen: () => __bre.P.crouch },
    listen: { key: 'KeyQ', touch: '#tListen', pad: 'a', reset: () => { __bre.G.listenCd = 0; }, seen: () => __bre.G.listenCd > 0 }
  },
  touch: { stick: '#stickZone', float: true, look: true, buttons: ['#tRun', '#tCrouch', '#tLight', '#tListen', '#tPause'] },
  pad: { first: '#play' },
  also: { 'Run looks around, and a pause drops both thumbs': { sizes: ['phone'], run: async (t, s) => {
    await s.begin(t); const [x, y] = await t.mid('#tRun'), st = [70, 640], up = [70, 590], run = () => __bre.P.touchRun, yaw = await t.eval(s.view);
    await t.finger('touchStart', [st]); await t.finger('touchStart', [st, [x, y]]); await t.finger('touchMove', [up, [x, y]]); await t.run(300); t.check(await t.eval(run), 'Run is not held');
    for (let i = 1; i <= 6; i++) { await t.finger('touchMove', [up, [x - i * 20, y]]); await t.run(34); }
    t.check(await t.eval(run), 'sliding off Run stops running'); t.check(Math.abs(await t.eval(s.view) - yaw) > 0.2, 'sliding the thumb on Run does not look around');
    await t.eval(() => document.querySelector('#tPause').click()); await t.run(200); await t.finger('touchEnd'); await s.resume(t); await t.run(900); t.check(!await t.eval(run), 'still running after the pause'); t.check(!await t.eval(s.moving), 'still walking after the pause');
    await t.eval(home); await t.finger('touchStart', [st]); await t.finger('touchMove', [up]); await t.run(300); t.check(await t.eval(s.moving), 'the stick is dead after pausing with a thumb on it'); await t.finger('touchEnd');
  } } },
  breaks: [
    { name: 'Cmd leaves a key down', find: 'Controls.letGo(', put: "addEventListener('blur',", test: 'keys' },
    { name: 'a press waits for the next frame', find: 'PAD.poll();', put: '', test: 'controller: plug in and play' },
    { name: 'pausing with a thumb down leaves the stick dead', find: "if (G.state !== 'play') { stickEnd(); runEnd(); lookT.id = null; }", put: '', test: 'Run looks around, and a pause drops both thumbs' },
    { name: 'sliding off Run', find: "['pointerup', 'pointercancel', 'lostpointercapture'].forEach((ev) => tRun", put: "['pointerup', 'pointermove'].forEach((ev) => tRun", test: 'Run looks around, and a pause drops both thumbs' }
  ]
};
