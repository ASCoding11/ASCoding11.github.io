// Chromaflage: hide practice, in the middle of the room before the search begins
const home = () => { const { G, me } = __cf; if (G.studio) __cf.closeStudio(); if (me.wall) __cf.unstick(me, false); me.pose = 0; me.flat = 0; const s = __cf.MAP.spawns[0]; me.pos.set(s[0], 0, s[1]); me.vel.set(0, 0, 0); __cf.camYaw = 0; __cf.camPitch = -0.1; if (G.rs && G.rs.ph === 'hide') G.rs.t0 = Date.now() + 1e6; };
const seek = async t => { await t.eval(() => document.querySelector('#pracSeek').click()); await t.run(300); await t.eval(() => __cf.practiceReady && __cf.setRS(Object.assign({}, __cf.G.rs, { dur: 0 }))); await t.needs(() => __cf.G.rs.ph === 'seek' && __cf.G.role === 'seeker', 6000, 'the search does not start'); await t.run(300); };
const studio = async (t, s) => { await s.begin(t); await t.eval(() => __cf.openStudio()); await t.run(600); };
const body = () => { const { me, camera, renderer } = __cf, p = me.pos.clone(); p.y += 0.55; camera.updateMatrixWorld(); p.project(camera); const r = renderer.domElement.getBoundingClientRect(); return [(p.x + 1) / 2 * r.width, (1 - p.y) / 2 * r.height]; };
const paint = () => { let n = 0; for (const v of __cf.me.av.paint.d) n = (n * 31 + v) | 0; return n; };
export default {
  ready: () => window.__cf && !document.querySelector('#menu').hidden && __cf.MAP,
  begin: async t => { await t.eval(() => { document.querySelector('#pracHide').click(); }); await t.run(200); await t.eval(home); await t.run(300); },
  home, edge: true,
  playing: () => __cf.G.mode === 'practice' && !__cf.G.paused,
  resume: t => t.press('#resume'),
  pause: { shown: () => !document.querySelector('#pause').hidden },
  pos: () => [__cf.me.pos.x, __cf.me.pos.z],
  moving: () => Math.hypot(__cf.me.vel.x, __cf.me.vel.z) > 0.05,
  view: () => __cf.camYaw,
  keys: { go: 'KeyW' },
  acts: {
    jump: { key: 'Space', touch: '#tJump', pad: 'a', seen: () => __cf.me.vy > 0.5 || !__cf.me.onGround },
    crouch: { key: 'KeyC', touch: '#tPose1', pad: 'b', seen: () => __cf.me.pose },
    flat: { key: 'KeyF', touch: '#tFlat', pad: 'lb', seen: () => __cf.me.flat },
    paint: { key: 'KeyP', touch: '#tPaint', pad: 'y', seen: () => __cf.G.studio }
  },
  touch: { stick: '#stick', area: 22, look: true, buttons: ['#tJump', '#tPose1', '#tPose2', '#tFlat', '#tStick', '#tPaint', '#tMenu'] },
  pad: { first: '#quick' },
  also: {
    'painting with a controller': async (t, s) => {
      await s.begin(t); await t.eval(() => __pad.plug('xbox')); const set = async (o, ms) => { await t.eval(o => __pad.set(o), o); await t.run(ms || 60); };
      await set({ y: 1 }); await set({}, 700); t.check(await t.eval(() => __cf.G.studio), 'Y does not open the studio'); const w = await t.eval(paint); const a = await t.eval(() => document.querySelector('#padDot').style.transform);
      await t.eval(() => __cf.setColor([200, 30, 30])); await set({ rt: 1 }, 100); await set({ rt: 1, lx: 0.5 }, 300); await set({}, 100); const b = await t.eval(paint); t.check(b !== w, 'RT does not paint the body'); t.check(await t.eval(() => document.querySelector('#padDot').style.transform) !== a, 'the left stick does not move the dot'); t.check(!await t.eval(() => __cf.G.stroking), 'the stroke never ends');
      await set({ x: 1 }); await set({}, 100); t.same(await t.eval(paint), w, 'after undo, the paint');
      const y = await t.eval(() => __cf.SC.yaw); await set({ rx: 1 }, 200); await set({}, 60); t.check(Math.abs(await t.eval(() => __cf.SC.yaw) - y) > 0.2, 'the right stick does not go round the body');
      const c = await t.eval(() => __cf.PC.rgb.join()); await set({ lx: -1 }, 900); await set({ lt: 1 }); await set({}, 60); t.check(await t.eval(() => __cf.PC.rgb.join()) !== c, 'LT does not take a colour');
      await set({ lx: 1 }, 2500); await set({}, 60); const r = await t.eval(() => { const q = document.elementFromPoint(...document.querySelector('#padDot').style.transform.match(/[\d.]+/g).map(Number)); return !!(q && q.closest('#studio')); }); t.check(r, 'the dot does not reach the panel');
      await set({ y: 1 }); await set({}, 100); t.check(!await t.eval(() => __cf.G.studio), 'Y does not close the studio');
    },
    'the studio with two fingers': { sizes: ['phone'], run: async (t, s) => {
      await studio(t, s); const p = await t.eval(body), w = await t.eval(paint); await t.eval(() => __cf.setColor([200, 30, 30]));
      await t.finger('touchStart', [p]); await t.run(60); await t.finger('touchStart', [p, [p[0] + 90, p[1]]]); await t.run(60); await t.finger('touchMove', [p, [p[0] + 130, p[1]]]); await t.run(60); await t.finger('touchEnd'); await t.run(60);
      t.check(!await t.eval(() => __cf.G.stroking), 'after zooming with two fingers the paint is never sent'); t.same(await t.eval(paint), w, 'zooming leaves a dab of paint: the paint');
      await t.finger('touchStart', [p]); await t.run(60); const d = await t.mid('#tPaint'); await t.finger('touchStart', [p, d]); await t.run(60); await t.finger('touchEnd'); await t.run(100); t.check(!await t.eval(() => __cf.G.studio), 'Done does nothing while a finger paints'); t.check(!await t.eval(() => __cf.G.stroking), 'Done while painting: the paint is never sent');
      await t.eval(() => __cf.openStudio()); await t.run(500); const u = await t.eval(paint); await t.eval(() => __cf.setColor([30, 30, 200])); const q = await t.eval(body); await t.finger('touchStart', [q]); await t.run(60); await t.finger('touchMove', [[q[0] + 8, q[1]]]); await t.run(60); await t.finger('touchEnd'); await t.run(60); t.check(await t.eval(paint) !== u, 'the brush no longer paints after Done was pressed with a finger down');
    } },
    'hold Tag and slide to aim': { sizes: ['phone', 'sideways'], run: async t => {
      await seek(t); const p = await t.mid('#tShoot'), a = await t.eval(() => __cf.camYaw); await t.finger('touchStart', [p]); for (let i = 1; i < 6; i++) { await t.finger('touchMove', [[p[0] - i * 10, p[1]]]); await t.run(34); }
      t.check(Math.abs(await t.eval(() => __cf.camYaw) - a) > 0.1, 'sliding the thumb on Tag does not aim'); await t.run(300); t.check(await t.eval(() => __cf.G.shotSeq) > 1, 'holding Tag does not keep firing'); await t.finger('touchEnd'); await t.run(60); t.check(!await t.eval(() => __cf.G.trigT), 'Tag goes on after the thumb is gone');
    } },
    'the seeker with a controller': async t => {
      await t.eval(() => __pad.plug('xbox')); await seek(t); const set = async (o, ms) => { await t.eval(o => __pad.set(o), o); await t.run(ms || 60); }; await set({ b: 1 }); await set({}, 200); const n = await t.eval(() => __cf.G.shotSeq); await set({ rt: 1 }); t.same(await t.eval(() => __cf.G.shotSeq), n + 1, 'shots after a press of RT'); await set({ rt: 1 }, 500); t.check(await t.eval(() => __cf.G.shotSeq) > n + 1, 'holding RT does not keep firing'); await set({}, 100); const m = await t.eval(() => __cf.G.shotSeq); await t.run(500); t.same(await t.eval(() => __cf.G.shotSeq), m, 'shots after RT is let go');
    }
  },
  breaks: [
    { name: 'Cmd leaves a key down', find: 'Controls.letGo(', put: "addEventListener('blur',", test: 'keys' },
    { name: 'the stick only listens right on it', find: "#stick::before{content:'';", put: '#stick::before{', test: 'thumbs' },
    { name: 'a stroke never ends', find: "endStroke();SC.ptrs.clear();", put: '', test: 'the studio with two fingers' },
    { name: 'the thumb on Tag cannot aim', find: 'if(!G.trigT)return;lookBy', put: 'return;lookBy', test: 'hold Tag and slide to aim' }
  ]
};
