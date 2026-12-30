// Leaf Sweep: a new save, in the Front Yard with bare hands
const pad = (t, o) => t.eval(o => __pad.set(o || {}), o), press = async (t, o) => { await pad(t, o); await t.run(80); await pad(t); await t.run(80); };
export default {
  ready: () => window.WR && WR.test && window.__pad && !document.querySelector('#title').hidden,
  // a real tap on Play brings the touch buttons; a click from the test does not
  begin: async t => { await t.eval(() => { if (matchMedia('(pointer:coarse)').matches) WR.test.touch(); document.querySelector('#playBtn').click(); }); await t.run(300); await t.eval(() => { WR.test.home = [WR.test.p.x, WR.test.p.z, WR.test.p.yaw]; }); },
  home: () => { const p = WR.test.p, h = WR.test.home; p.x = h[0]; p.z = h[1]; p.yaw = h[2]; p.pitch = -0.5; p.vx = p.vz = 0; },
  playing: () => WR.test.info().playing,
  resume: t => t.press('#resumeBtn'),
  pause: { shown: () => !document.querySelector('#pause').hidden },
  pos: () => [WR.test.p.x, WR.test.p.z],
  moving: () => Math.hypot(WR.test.p.vx, WR.test.p.vz) > 0.05,
  view: () => WR.test.p.yaw,
  edge: true,   // the first walk ends at a wall after a few metres
  keys: { go: 'KeyW' },
  acts: {
    grab: { mouse: 'left', touch: '#tUse', pad: 'rt', seen: () => WR.ctx.vm.grab.info().t < 0.3, reset: () => {} },   // a grab that took leaves has just started: the glove is on its way down (they reach it within a quarter of a second)
    jump: { key: 'Space', touch: '#tJump', pad: 'a', seen: () => WR.test.p.vy > 1, reset: () => {}, rest: 900 }
  },
  touch: { stick: '#tStick', look: true, buttons: ['#tUse', '#tJump', '#tPause'] },
  pad: { first: '#playBtn' },
  also: {
    'a thumb beside the stick': { sizes: ['phone', 'sideways'], run: async (t, s) => {
      await s.begin(t); const b = await t.eval(() => { const r = document.querySelector('#tStick').getBoundingClientRect(); return [r.right + 14, r.top + r.height / 2]; }); await t.finger('touchStart', [b]); await t.run(300); t.check(await t.eval(s.moving), 'a thumb 14 px beside the stick does nothing'); await t.finger('touchEnd', []);
    } },
    'keys and mouse after a tap on a touch screen': { sizes: ['computer'], run: async (t, s) => {
      await s.begin(t); const on = () => document.body.classList.contains('touch'), tap = () => t.eval(() => { dispatchEvent(new TouchEvent('touchstart', { bubbles: true })); }); await tap(); await t.run(60); t.check(await t.eval(on), 'a tap does not show the touch buttons');
      await t.page.mouse.move(500, 300); await t.page.mouse.down(); await t.run(100); t.check(await t.eval(s.acts.grab.seen), 'the mouse does nothing after a tap on the screen'); await t.page.mouse.up(); t.check(!await t.eval(on), 'the touch buttons stay on over the mouse');
      if (await t.eval(s.pause.shown)) await s.resume(t); await tap(); await t.page.keyboard.down('KeyW'); await t.run(100); t.check(!await t.eval(on), 'the touch buttons stay on over the keys'); await t.page.keyboard.up('KeyW');
    } },
    'a controller does the whole job': { sizes: ['computer'], run: async (t, s) => {
      await s.begin(t); await t.eval(() => __pad.plug('ps')); await press(t, { ls: 1 }); await t.eval(s.home); await t.run(300); const words = id => t.eval(i => { const e = document.querySelector(i); return e.hidden ? '' : e.textContent; }, id);
      t.check(/R2/.test(await words('#introDo') + await words('#hint')), 'the first hint does not name R2: ' + await words('#introDo') + await words('#hint'));
      await press(t, { rt: 1 }); await t.run(600); t.check(await t.eval(() => WR.test.info().bag > 0), 'R2 picks up no leaves');
      await t.eval(() => { const b = WR.BINS[0]; WR.test.p.x = b.x + 1.6; WR.test.p.z = b.z; }); await t.run(400); t.check(/^□/.test(await words('#hPrompt')), 'the bin does not name □: ' + await words('#hPrompt')); await press(t, { x: 1 }); t.check(await t.eval(() => WR.test.info().bag < 0.01), '□ does not empty the sack');
      await t.eval(() => { const s = WR.test.state(); s.up.rake = s.up.rakePush = 1; WR.test.refresh(); }); await press(t, { rb: 1 }); t.same(await t.eval(() => WR.ctx.tool), 1, 'R1: the tool in hand'); t.check(/^L2/.test(await words('#rakeMode')), 'push and pull do not name L2: ' + await words('#rakeMode')); const m = await words('#rakeMode'); await press(t, { lt: 1 }); t.check(await words('#rakeMode') !== m, 'L2 does not turn the rake round');
      await press(t, { view: 1 }); t.check(await t.eval(() => !document.querySelector('#journal').hidden), 'Create does not open the shed'); await press(t, { b: 1 }); t.check(await t.eval(s.playing), '○ does not close the shed');
    } }
  },
  breaks: [
    { name: 'Cmd leaves a key down', file: 'js/game.js', find: 'Controls.letGo(', put: "addEventListener('blur',", test: 'keys' },
    { name: 'the stick has no rim', find: '#tStick::before{content:"";', put: '#tStick::before{', test: 'a thumb beside the stick' },
    { name: 'a tap switches the mouse off', file: 'js/game.js', find: "if (e.pointerType === 'mouse') { setTouch(true); return; }", put: "if (e.pointerType === 'mouse') return;", test: 'keys and mouse after a tap on a touch screen' }
  ]
};
