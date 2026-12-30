// Stringwatch: you never leave the chair. "Moving" is holding the right hall light (which drains the battery if it sticks) or turning your head
const home = () => {
  const S = __sw.S; S.yaw = 0; S.power = 80; S.t = 2; S.out = false; for (const k in __sw.TH) { __sw.TH[k].m = 0; if ('i' in __sw.TH[k]) __sw.TH[k].i = 0; }
  if (S.cams) document.querySelector('#bCams').click(); if (S.doorL) document.querySelector('#bDL').click(); if (S.vent) document.querySelector('#bV').click();
};
export default {
  ready: () => window.__sw && __sw.ready && !document.querySelector('#title').hidden,
  begin: async t => { await t.eval(() => document.querySelector('#bStart').click()); await t.run(100); await t.eval(() => document.querySelector('#bClockIn').click()); await t.run(200); await t.eval(() => { if ('__lit' in window) return; window.__lit = 0; (function f() { if (__sw.S.lightR) __lit += 0.05; requestAnimationFrame(f); })(); }); await t.eval(home); await t.run(100); },
  home, edge: true,
  playing: () => __sw.S.mode === 'play',
  resume: t => t.press('#bResume'),
  pause: { shown: () => !document.querySelector('#pause').hidden },
  pos: () => [__lit, __sw.S.yaw * 4],
  moving: () => __sw.S.lightR || Math.abs(__sw.S.yaw) > 0.001,
  view: () => __sw.S.yaw,
  keys: { go: 'KeyD' },
  acts: {
    shutter: { key: 'KeyQ', touch: '#bDL', pad: 'lb', reset: home, seen: () => __sw.S.doorL },
    crank: { key: 'KeyC', touch: '#bCrank', pad: 'x', reset: home, seen: () => __sw.S.crank },
    vent: { key: 'KeyW', touch: '#bV', pad: 'y', reset: home, seen: () => __sw.S.vent },
    light: { key: 'KeyA', touch: '#bLL', pad: 'lt', reset: home, seen: () => __sw.S.lightL },
    cameras: { key: 'KeyS', touch: '#bCams', pad: 'a', reset: home, seen: () => __sw.S.cams }
  },
  touch: { hold: '#bLR', buttons: ['#bLR', '#bLL', '#bDL', '#bDR', '#bV', '#bCrank', '#bCams', '#bPause'].slice(1) },
  pad: { first: '#bStart', go: { lx: 1 } },
  also: { 'picking a camera': async (t, s) => {
    await s.begin(t); const cam = () => __sw.S.cam, K = t.page.keyboard; await K.press('KeyS'); await t.run(100);
    const cdp = await t.ctx.newCDPSession(t.page); await cdp.send('Input.dispatchKeyEvent', { type: 'keyDown', code: 'Digit3', key: '"', windowsVirtualKeyCode: 51 }); await t.run(50); t.same(await t.eval(cam), 3, 'the key 3 on a French keyboard picks camera');
    await t.eval(() => __pad.plug('xbox')); const go = async o => { await t.eval(o => __pad.set(o), o); await t.run(60); await t.eval(() => __pad.set({})); await t.run(60); return t.eval(cam); };
    t.same([await go({ right: 1 }), await go({ up: 1 }), await go({ up: 1 }), await go({ right: 1 }), await go({ ly: 1 }), await go({ lx: 1 })], [2, 8, 1, 6, 4, 4], 'from the West Hall: right, up, up, right, stick down, stick right');
    t.check(await t.eval(() => __sw.S.cams), 'the cameras went down by themselves');
  }, 'nothing sticks after Cmd or another tab': async (t, s) => {
    await s.begin(t); const say = (...l) => t.eval(l => l.forEach(([type, code, key, metaKey]) => document.body.dispatchEvent(new KeyboardEvent(type, { code, key, metaKey, bubbles: true }))), l), S = () => [__sw.S.lightR, __sw.S.crank];
    await say(['keydown', 'KeyD', 'd'], ['keydown', 'KeyC', 'c']); await t.run(100); t.same(await t.eval(S), [true, true], 'light and crank'); await say(['keydown', 'MetaLeft', 'Meta', true], ['keyup', 'MetaLeft', 'Meta']); await t.run(100); t.same(await t.eval(S), [false, false], 'after Cmd: light and crank');
    await say(['keydown', 'ArrowLeft', 'ArrowLeft']); await t.run(100); await t.eval(() => { __clk.away(true); }); await t.run(200); await t.eval(() => __clk.away(false)); if (await t.eval(s.pause.shown)) await s.resume(t); await t.eval(s.home); await t.run(500); t.check(Math.abs(await t.eval(s.view)) < 0.01, 'your head keeps turning after another tab');
  } },
  breaks: [
    { name: 'keys stick', find: 'Controls.letGo(', put: '((f) => 0)(', test: 'nothing sticks after Cmd or another tab' },
    { name: 'letters only', find: "l && !/^[a-z]$/i.test(e.key) ? l[1].toLowerCase() : ", put: '', test: 'keys' },
    { name: 'a press waits for the next frame', find: 'PAD.poll();', put: '', test: 'controller: plug in and play' }
  ]
};
