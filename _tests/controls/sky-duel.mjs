// Sky Duel: a solo match with the bots sent home. A plane never stands still: what counts as moving is its nose turning
import { padTo } from '../lib/controls.mjs';
export default {
  ready: () => window.__skd && document.querySelector('#solo') && __skd.G.mode === 'menu',
  begin: async (t, how) => {
    await (how === 'pad' ? padTo(t, '#solo') : t.press('#solo')); await t.needs(() => __skd.G.phase === 'play' && __skd.G.me && __skd.G.me.alive, 9000, 'the match did not start');
    await t.eval(() => { const G = __skd.G; for (const [id, e] of G.ents) if (e !== G.me) { if (e.mesh) e.mesh.visible = false; G.ents.delete(id); } }); await t.run(300);
  },
  home: () => { const m = __skd.G.me; m.pos.set(0, 420, 0); m.h = m.aimH = 0; m.p = m.aimP = 0; m.hp = 100; },
  playing: () => __skd.G.phase === 'play' && !__skd.G.paused,
  resume: t => t.press('#resume'),
  pause: { shown: () => !document.querySelector('#pause').hidden },
  pos: () => [Math.sin(__skd.G.me.h), Math.cos(__skd.G.me.h), __skd.G.me.p], scale: 0.3,
  moving: () => { const m = __skd.G.me; return Math.abs(m.aimH - m.h) + Math.abs(m.aimP - m.p) > 0.4; },
  keys: { go: 'KeyA' },
  acts: {
    fire: { key: 'Space', touch: '#tFire', pad: 'rt', seen: () => __skd.G.me.firing },
    boost: { key: 'ShiftLeft', touch: '#tBoost', pad: 'lt', reset: () => { __skd.G.me.boostM = 1; }, seen: () => __skd.G.me.boosting },
    flare: { key: 'KeyF', touch: '#tFlare', pad: 'b', reset: () => { __skd.G.me.flr = 2; __skd.G.me.flares = 2; }, seen: () => __skd.G.flares.length },
    roll: { key: 'KeyQ', touch: '#tRoll', pad: 'lb', rest: 2500, seen: () => __skd.G.me.rollT > 0 }
  },
  touch: { stick: '#stick', go: [0.7, -0.7], buttons: ['#thr', '#tFire', '#tBoost', '#tMsl', '#tFlare', '#tRoll', '#tMenu', '#tBoard', '#tView'] },
  pad: { first: '#solo', go: { lx: -1 } },
  breaks: [
    { name: 'the stick only listens right on it', find: "#stick::before{content:'';", put: '#stick::before{', test: 'thumbs' },
    { name: 'Cmd leaves a key down', find: 'Controls.letGo(', put: "addEventListener('blur',", test: 'keys' },
    { name: 'the controller flies like a mouse', find: 'if(touchUI||PAD.on){', put: 'if(touchUI){', test: 'controller: plug in and play' }
  ]
};
