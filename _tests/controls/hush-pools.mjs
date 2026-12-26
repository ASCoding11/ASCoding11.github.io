// Dark Splash: alone in the lobby, on the open floor by the glowing ring
const home = () => { const p = __hp.W.lobby.pad; __hp.setYaw(0, -0.12); __hp.tp(p.x, p.y + 0.05, p.z); if (__hp.G.crouchT || __hp.G.sprintT) __hp.G.crouchT = __hp.G.sprintT = false; };
const shut = () => { if (!document.querySelector('#party').hidden) document.querySelector('#partyClose').click(); };
export default {
  ready: () => window.__hp && !document.querySelector('#menu').hidden,
  begin: async t => { await t.eval(() => document.querySelector('#solo').click()); await t.run(200); await t.eval(home); await t.run(400); },
  home, edge: true,
  playing: () => __hp.G.mode === 'play' && !__hp.G.panel,
  resume: t => t.press('#resume'),
  pause: { shown: () => !document.querySelector('#pause').hidden },
  pos: () => [__hp.G.body.x, __hp.G.body.z],
  moving: () => Math.hypot(__hp.G.body.vx, __hp.G.body.vz) > 0.05,
  view: () => __hp.G.yaw,
  keys: { go: 'KeyW' },
  acts: {
    use: { key: 'KeyE', touch: '#tUse', pad: 'x', reset: shut, seen: () => !document.querySelector('#party').hidden },
    jump: { key: 'Space', touch: '#tJump', pad: 'a', reset: shut, seen: () => __hp.G.body.vy > 1 }
  },
  touch: { stick: '#stickZone', float: true, look: true, buttons: ['#tJump', '#tUse', '#tThrow', '#tRun', '#tSneak', '#tPing', '#menuBtn'] },
  pad: { first: '#solo' },
  also: { 'paused means paused': async (t, s) => {
    await s.begin(t); await t.eval(() => { __hp.hostStartRun(1); }); await t.run(500); await t.eval(() => document.querySelector('#menuBtn').click()); await t.run(100); const a = await t.eval(() => __hp.S.t); await t.run(2000);
    t.check(Math.abs(await t.eval(() => __hp.S.t) - a) < 0.01, 'the monster walks on while the menu says the run is paused'); await s.resume(t); await t.run(500); t.check(await t.eval(() => __hp.S.t) > a + 0.3, 'Resume does not go on');
  }, 'pausing while aiming does not throw': async (t, s) => {
    await s.begin(t); await t.eval(() => { __pad.plug('xbox'); __hp.hostStartRun(1); }); await t.run(500); const n = () => __hp.G.ghosts.length + '/' + __hp.S.pl.me.inv[0];
    await t.eval(() => __pad.set({ rt: 1 })); await t.run(200); const w = await t.eval(n); await t.eval(() => __pad.set({ rt: 1, menu: 1 })); await t.run(100); await t.eval(() => __pad.set({})); await t.run(100); t.same(await t.eval(n), w, 'after pausing: thrown/left'); await s.resume(t); await t.run(200);
    await t.eval(() => __pad.set({ rt: 1 })); await t.run(200); await t.eval(() => __pad.set({})); await t.run(60); t.check(await t.eval(n) !== w, 'letting go of the trigger does not throw');
  } },
  breaks: [
    { name: 'Cmd leaves a key down', find: 'Controls.letGo(', put: "addEventListener('blur',", test: 'keys' },
    { name: 'a press waits for the next frame', find: 'PAD.poll();', put: '', test: 'controller: plug in and play' },
    { name: 'the run goes on while paused', find: 'if (!halted()) ', put: '', test: 'paused means paused' },
    { name: 'pausing throws the item', find: 'if (PAD.me) useItem()', put: 'useItem()', test: 'pausing while aiming does not throw' }
  ]
};
