// Flood Crew: Marlow Row, the first job, just after Play
const bags = () => { __ew.api.give('sandbags', 4); __ew.api.give('shovel'); __ew.select(__ew.bar.indexOf('sandbags')); };
export default {
  ready: () => window.__ew && window.__pad && !document.querySelector('#menu').hidden,
  begin: async t => { await t.eval(() => { __ew.save.jobs = {}; document.querySelector('#bStart').click(); }); await t.run(300); await t.eval(() => { __ew.pl.home = [__ew.pl.x, __ew.pl.z, __ew.pl.yaw]; }); },
  home: () => { const p = __ew.pl, h = p.home; p.x = h[0]; p.z = h[1]; p.yaw = h[2]; p.pitch = -0.16; p.vy = 0; },
  playing: () => __ew.state === 'play',
  resume: t => t.press('#bResume'),
  pause: { shown: () => !document.querySelector('#pause').hidden },
  pos: () => [__ew.pl.x, __ew.pl.z],
  moving: () => __ew.pl.speed > 0.05,
  view: () => __ew.pl.yaw,
  keys: { go: 'KeyW' },
  acts: {
    use: { mouse: 'left', touch: '#tUse', pad: 'rt', seen: () => __ew.api.held, reset: () => {} },
    jump: { key: 'Space', touch: '#tJump', pad: 'a', seen: () => __ew.pl.vy > 1, reset: () => {}, rest: 900 }
  },
  touch: { stick: '#stick', float: true, look: true, buttons: ['#tUse', '#tJump', '#bPause'] },
  pad: { first: '#bStart' },
  also: {
    'the thumb on Use can aim': { sizes: ['phone', 'sideways'], run: async (t, s) => {
      await s.begin(t); const q = await t.mid('#tUse'), at = x => [[q[0] + x, q[1]]], yaw = () => __ew.pl.yaw, a = await t.eval(yaw);
      await t.finger('touchStart', at(0)); await t.run(60); for (let i = 1; i <= 6; i++) { await t.finger('touchMove', at(-i * 10)); await t.run(30); }
      t.check(Math.abs(await t.eval(yaw) - a) > 0.15, 'the view stays still'); t.check(await t.eval(() => __ew.api.held), 'sliding let go of the tool'); await t.finger('touchEnd', []); await t.run(60); t.check(!await t.eval(() => __ew.api.held), 'the tool goes on after letting go');
    } },
    'every tool can be reached': { sizes: ['phone', 'sideways'], run: async (t, s) => {
      await s.begin(t); await t.eval(bags); await t.run(100);
      const bad = await t.eval(() => { const E = ['tUse', 'tJump', 'tAlt', 'tRot', 'stick'].map(i => document.getElementById(i)), r = E.map(e => e.getBoundingClientRect()), out = [];
        r.forEach((a, i) => { if (!a.width) out.push(E[i].id + ' is hidden'); if (a.width && a.width < 40) out.push(E[i].id + ' is small'); r.forEach((b, j) => { if (j > i && a.right > b.left + 1 && b.right > a.left + 1 && a.bottom > b.top + 1 && b.bottom > a.top + 1) out.push(E[i].id + ' on ' + E[j].id); }); }); return out.join(', '); });
      t.check(!bad, bad);
    } },
    'keys after a tap on a touch screen': { sizes: ['computer'], run: async (t, s) => {
      await s.begin(t); await t.eval(() => { dispatchEvent(new TouchEvent('touchstart', { bubbles: true })); }); await t.run(60); t.check(await t.eval(() => document.body.classList.contains('touch')), 'a tap does not show the touch buttons');
      await t.page.keyboard.down('KeyW'); await t.run(300); t.check(await t.eval(() => __ew.pl.speed > 0.05), 'W does not walk after a tap on the screen'); await t.page.keyboard.up('KeyW');
    } },
    'hints name the controller’s buttons': { sizes: ['computer'], run: async (t, s) => {
      await s.begin(t); await t.eval(() => __pad.plug('ps')); await t.eval(() => __pad.set({ a: 1 })); await t.run(60); await t.eval(() => __pad.set({})); await t.run(100); t.same(await t.eval(() => document.querySelector('#say').textContent), 'Left stick walks. Right stick looks.', 'the first hint');
      await t.eval(() => { __ew.save.jobs = { yard: { stars: 3, best: 60, n: 1 } }; __ew.start('yard'); }); await t.run(100); await t.eval(bags); await t.eval(() => __pad.set({ lb: 1 })); await t.run(60); await t.eval(() => __pad.set({})); await t.eval(() => __pad.set({ rb: 1 })); await t.run(60); await t.eval(() => __pad.set({})); await t.run(60);
      const w = await t.eval(() => document.querySelector('#say').textContent); t.check(/R2: lay a row/.test(w) && /L2: pick up/.test(w) && !/Use:|Alt:|[Cc]lick/.test(w), 'the sandbag tip says: ' + w);
    } }
  },
  breaks: [
    { name: 'Cmd leaves a key down', file: 'game.js', find: 'Controls.letGo(', put: "addEventListener('blur',", test: 'keys' },
    { name: 'the page scrolls under the thumbs', find: 'body{touch-action:none;', put: 'body{', test: 'thumbs' },
    { name: 'Use does not aim', file: 'game.js', find: "look(t.clientX-ux,t.clientY-uy);", put: '', test: 'the thumb on Use can aim' },
    { name: 'a tap switches the keys off', file: 'game.js', find: '/^Key[WASD]$/.test(e.code)', put: 'false', test: 'keys after a tap on a touch screen' }
  ]
};
