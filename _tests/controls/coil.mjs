// Slither Snake: practice with the bots gone and the snake in the middle of the arena. It never stops, so "moving" is turning
const home = () => { const G = __coil, p = G.player; if (!p) return; for (const b of G.bots.splice(0)) { b.alive = false; G.snakes.delete(b.id); } p.x = p.y = 0; if (!G.fingers.length) G.input.aim = null; p.h = p.th = G.input.aim === null ? 0 : G.input.aim + 1.5; p.score = 200; };
export default {
  ready: () => window.__coil && !document.querySelector('#menu').hidden,
  begin: async t => { await t.eval(() => { __coil.startPractice(); if (!window.__adds) { window.__adds = true; window.__sum = 0; let h = null; const f = () => { const p = __coil.player; if (p) { if (h !== null) { const d = Math.atan2(Math.sin(p.h - h), Math.cos(p.h - h)); __sum += Math.abs(d); } h = p.h; } requestAnimationFrame(f); }; requestAnimationFrame(f); } }); await t.run(200); await t.eval(home); await t.run(300); },
  home, edge: true,
  playing: () => !!__coil.player && document.querySelector('#menu').hidden && document.querySelector('#pause').hidden && document.querySelector('#end').hidden,
  resume: t => t.press('#resume'),
  pause: { shown: () => !document.querySelector('#pause').hidden },
  pos: () => [__sum, 0],
  scale: 0.5,
  moving: () => Math.abs(__coil.player.h) > 0.01,
  keys: { go: 'KeyD' },
  acts: { boost: { key: 'Space', mouse: 'left', touch: '#boostBtn', pad: 'rt', rest: 100, seen: () => !!__coil.player.boost } },
  touch: { stick: '#view', float: true, area: true, buttons: ['#boostBtn', '#pauseBtn'] },
  pad: { first: '#quick', go: { ly: -1 } },
  // the pointer lies off to the right, the turn keys are pressed and let go: straight on from there, not back to the pointer
  also: { 'turn keys and the pointer': async (t, s) => {
    await s.begin(t); await t.page.mouse.move(1200, 384); await t.run(700); await t.eval(home); await t.eval(() => { __coil.input.aim = 0; __coil.input.kb = false; }); await t.run(200);
    await t.page.keyboard.down('KeyD'); await t.run(250); await t.page.keyboard.up('KeyD'); await t.run(50); const a = await t.eval(() => __coil.player.h); await t.run(500); const b = await t.eval(() => __coil.player.h);
    t.check(a > 0.5, 'the turn key does not turn'); t.check(Math.abs(b - a) < 0.05, `after letting go of the turn key the snake turned another ${(b - a).toFixed(2)}`);
  } },
  breaks: [
    { name: 'Cmd leaves a key down', find: 'Controls.letGo(', put: "addEventListener('blur',", test: 'keys' },
    { name: 'a press waits for the next frame', find: 'PAD.poll();', put: '', test: 'controller: plug in and play' },
    { name: 'the snake swings back to the pointer', find: 'else if(input.kb)s.th=s.h;', put: '', test: 'turn keys and the pointer' }
  ]
};
