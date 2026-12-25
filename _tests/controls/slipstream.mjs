// Slipstream: Drive alone on the first track. A car never stops at once, so "moving" here is the steering wheel: how far it is turned, added up
import { padTo } from '../lib/controls.mjs';
export default {
  ready: () => window.__ss && document.querySelector('#quick') && __ss.state === 'menu',
  begin: async (t, how) => {
    await t.eval(() => __ss.practiceLobby(true)); await t.needs(() => __ss.state === 'lobby', 3000, 'the lobby did not open');
    await (how === 'pad' ? padTo(t, '#ready') : t.press('#ready')); await t.needs(() => __ss.state === 'race' && __ss.race.me, 9000, 'the race did not start');
    await t.eval(() => { __ss.clock = __ss.race.go + 500; window.__sum = 0; if (!window.__adds) { window.__adds = true; const f = () => { __sum += (__ss.race && __ss.race.me && __ss.race.me.inSteer || 0) * 0.2; requestAnimationFrame(f); }; requestAnimationFrame(f); } });
    await t.run(500);
  },
  home: () => { const c = __ss.race.me; c.v = 0; __ss.resetCar(c); c.ers = 1; },
  playing: () => __ss.state === 'race' && document.querySelector('#pause').hidden,
  resume: t => t.press('#resume'),
  pause: { shown: () => !document.querySelector('#pause').hidden },
  pos: () => [__sum],
  moving: () => Math.abs(__ss.race.me.inSteer || 0) > 0.05,
  keys: { go: 'KeyA' },
  acts: {
    throttle: { key: 'KeyW', pad: 'rt', seen: () => __ss.race.me.thr > 0.5 },
    brake: { key: 'KeyS', touch: '#tb', pad: 'lt', seen: () => __ss.race.me.brk > 0.5 },
    boost: { key: 'Space', touch: '#tbo', pad: 'a', reset: () => { const c = __ss.race.me; c.v = 40; c.ers = 1; }, rest: 200, seen: () => !!__ss.race.me.boost },
    camera: { key: 'KeyC', pad: 'y', seen: () => __ss.cam.mode }
  },
  touch: { stick: '#tsteer', go: [1, 0], buttons: ['#tb', '#tbo', '#pauseBtn', '#camBtn', '#mute'] },
  pad: { first: '#quick', go: { lx: -1 } },
  breaks: [
    { name: 'the wheel only listens right on it', find: "#tsteer::before{content:'';", put: '#tsteer::before{', test: 'thumbs' },
    { name: 'two fingers on the road zoom the page', find: '#view,.hbtn{touch-action:none}', put: '', test: 'thumbs' },
    { name: 'the buttons sit under the notch', find: 'inset:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px)', put: 'inset:0', test: 'thumbs', size: 'sideways' },
    { name: 'Cmd leaves a key down', find: 'Controls.letGo(', put: "addEventListener('blur',", test: 'keys' },
    { name: 'a press waits for the next frame', find: 'PAD.poll();', put: '', test: 'controller: plug in and play' }
  ]
};
