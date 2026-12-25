// Updraft
const climb = async t => { await t.press('#play'); await t.needs(() => __up.G.mode === 'play', 9000, 'the climb did not start'); await t.run(300); };
// climbs with the stick, Sprint and Jump alone, as a thumb would, and never touches the camera: how often the next platform is on the screen
const thumbs = (t, follow) => t.eval(async follow => {
  document.querySelector(`#folSeg [data-v="${follow ? 1 : 0}"]`).click();
  const S = __up, from = 287, B = S.U.Bot(S.course), o = { x: 0, z: 0 }, V = S.camera.position.constructor; S.teleport(from); B.i = from + 1; B.lastT = S.wt; const n0 = S.PATH[from + 1]; S.camYaw = Math.atan2(n0.x - S.me.x, n0.z - S.me.z); S.camPitch = 0.32;
    // (the game reads y first, once a step: that is when the climb is thought out, as a person would from what they see)
  S.tMove.on = true; Object.defineProperty(S.tMove, 'y', { configurable: true, set() {}, get() { o.x = o.z = 0; o.sprint = o.jump = false; if (S.U.botInput(S.W, S.me, B, o) === 'fail') { const c = S.PATH[B.i - 1]; S.me.x = c.x; S.me.z = c.z; S.me.y = c.y1 + 0.01; S.me.vx = S.me.vy = S.me.vz = 0; S.me.gnd = null; B.ph = 'plan'; B.lastT = S.wt; B.fails.length = 0; } S.tAct.sprint = o.sprint; S.tAct.jump = o.jump; return -(o.x * Math.sin(S.camYaw) + o.z * Math.cos(S.camYaw)); } });
  Object.defineProperty(S.tMove, 'x', { configurable: true, set() {}, get: () => -o.x * Math.cos(S.camYaw) + o.z * Math.sin(S.camYaw) });
  let seen = 0, n = 0, away = 0; for (let i = 0; i < 250; i++) { await __clk.run(100); S.camera.updateMatrixWorld(); const c = S.PATH[Math.min(S.PATH.length - 1, B.i)], v = new V(c.x, c.y1, c.z).project(S.camera); n++; seen += v.z < 1 && Math.abs(v.x) < 1 && Math.abs(v.y) < 1; away += Math.abs(Math.atan2(Math.sin(Math.atan2(c.x - S.me.x, c.z - S.me.z) - S.camYaw), Math.cos(Math.atan2(c.x - S.me.x, c.z - S.me.z) - S.camYaw))); }
  return [seen / n, B.i - from, away / n];
}, follow);
// onto a summit from just above it
const summit = (t, n, dy = 3) => t.eval(([n, dy]) => { const i = __up.PATH.findIndex(c => c.summit === n); const me = __up.teleport(i, dy); me.x += 6; return i; }, [n, dy]);
export default {
  ready: () => window.__up && document.querySelector('#play') && __up.G.mode !== 'play',
  start: climb,
  playing: () => __up.G.mode === 'play' && !__up.G.paused,
  now: () => [__up.run.t.toFixed(1), __up.me.x.toFixed(1), __up.me.z.toFixed(1)],
  play: async t => { if (t.touch) { const [x, y] = await t.mid('#tStick'); await t.drag(x, y, x + 10, y - 40, 700); await t.press('#tJump'); await t.run(900); } else { await t.key('w', 700); await t.key(' ', 200); await t.run(900); } },
  pause: t => (t.touch ? t.press('#tMenu') : t.key('Escape')), paused: () => __up.G.paused && !document.querySelector('#pause').hidden, resume: t => t.press('#resume'),
  more: t => t.run(500),
  restart: async t => { await (t.touch ? t.press('#tMenu') : t.key('Escape')); await t.press('#restartBtn'); await t.press('#confirmYes'); await t.run(200); }, fresh: () => __up.run.t < 2 && __up.me.y < 1,
  saves: ['updraft:run', 'updraft:color'], saved: () => [localStorage['updraft:color'], JSON.parse(localStorage['updraft:best'] || '{}').h || 0],

  rules: {
    'the stick and Jump are enough on a phone: the camera comes round by itself': { size: 'phone', test: async t => {
      await climb(t); const on = await thumbs(t, true); await t.load(true); await climb(t); const off = await thumbs(t, false);
      t.check(on[1] >= 12, `only ${on[1]} platforms climbed`); t.check(on[0] > 0.9, `the next platform was on the screen ${Math.round(on[0] * 100)}% of the time (${Math.round(off[0] * 100)}% with the switch off)`); t.check(off[0] < on[0] - 0.2, `switching it off in Settings changed nothing (${Math.round(off[0] * 100)}%)`);
      await t.load(true); await t.press('#setMenu'); t.same(await t.eval(() => document.querySelector('#folSeg [aria-pressed=true]').dataset.v), '0', 'the switch after opening the game again');
    } },
    'the camera never turns in the air or against your thumb': { size: 'phone', test: async t => {
      await climb(t); const [x, y] = await t.mid('#tStick'); await t.finger('touchStart', [[x, y]]); await t.finger('touchMove', [[x + 45, y - 25]]); const a = await t.eval(() => __up.camYaw); await t.run(700); const b = await t.eval(() => __up.camYaw); t.check(Math.abs(b - a) > 0.15, `running to the side turned it only ${(b - a).toFixed(2)}`);
      const c = await t.eval(async () => { const S = __up; S.me.y += 40; S.me.gnd = null; await __clk.run(250); const y = S.camYaw; await __clk.run(600); return [y, S.camYaw, !S.me.gnd]; }); t.check(c[2] && Math.abs(c[1] - c[0]) < 0.02, `in the air it turned ${(c[1] - c[0]).toFixed(3)}`); await t.finger('touchEnd');
    } },
    'a long fall looks down, then back up once you have landed': { size: 'phone', test: async t => {
      await climb(t); const p = await t.eval(async () => { const S = __up, a = S.camPitch; S.me.y += 60; S.me.gnd = null; S.me.fallFrom = S.me.y; let most = a; for (let i = 0; i < 80 && !S.me.gnd; i++) { await __clk.run(100); most = Math.max(most, S.camPitch); } await __clk.run(2500); return [a, most, S.camPitch, !!S.me.gnd]; });
      t.check(p[3] && p[1] > p[0] + 0.35, `it looked down only to ${p[1].toFixed(2)} from ${p[0].toFixed(2)}`); t.check(Math.abs(p[2] - p[0]) < 0.06, `afterwards it stayed at ${p[2].toFixed(2)}`);
    } },
    'the thumb on Jump can look round while it holds': { size: 'phone', test: async t => {
      await climb(t); const [x, y] = await t.mid('#tJump'), a = await t.eval(() => __up.camYaw); await t.finger('touchStart', [[x, y]]); await t.run(60); t.check(await t.eval(() => __up.me.vy > 0), 'no jump'); for (let i = 1; i <= 6; i++) { await t.finger('touchMove', [[x - i * 12, y]]); await t.run(34); }
      t.check(await t.eval(() => !!__up.tAct.jump), 'sliding let go of Jump'); const b = await t.eval(() => __up.camYaw); await t.finger('touchEnd'); await t.run(60); t.check(Math.abs(b - a) > 0.25, `it turned only ${(b - a).toFixed(2)}`); t.check(await t.eval(() => !__up.tAct.jump), 'Jump stayed down');
    } },
    'big messages stay off the climber, and nothing is on top of anything else': { sizes: ['phone', 'sideways'], test: async t => {
      await climb(t); await t.eval(() => __up.fake(4)); const long = ['Storm Front', '1,400 m · Wind gusts push you in the air. Wait for the calm.'];
      for (const [w, h] of t.size === 'phone' ? [[390, 844], [390, 664], [360, 640], [320, 568], [430, 932]] : [[750, 342], [844, 390], [667, 375], [568, 320]]) {
        await t.page.setViewportSize({ width: w, height: h }); await t.run(200);
        t.same(await t.eval(long => { const S = __up, V = S.camera.position.constructor, e = document.querySelector('#toast'); e.querySelector('b').textContent = long[0]; e.querySelector('span').textContent = long[1]; e.style.opacity = '1'; document.querySelector('#clock').textContent = '1:02:33'; document.querySelector('#feed').innerHTML = "<div>New best height! You're past 4,567 m</div><div>Dee is on the way up</div>"; document.querySelector('#runBest').textContent = document.querySelector('#pbH').textContent = '4255 m'; S.camera.updateMatrixWorld();
          const head = new V(S.me.x, S.me.y + 1.86, S.me.z).project(S.camera), foot = new V(S.me.x, S.me.y, S.me.z).project(S.camera), hy = (1 - head.y) / 2 * innerHeight, fy = (1 - foot.y) / 2 * innerHeight, half = (fy - hy) * 0.2, R = (n, r) => ({ n, l: r.left, r: r.right, t: r.top, b: r.bottom }), text = el => { const q = document.createRange(); q.selectNodeContents(el); return q.getBoundingClientRect(); };
          const L = [{ n: 'climber', l: innerWidth / 2 - half, r: innerWidth / 2 + half, t: hy, b: fy }, R('title', text(e.querySelector('b'))), R('words', text(e.querySelector('span')))]; for (const s of ['#altN', '#zoneName', '#zoneUp', '.chip:nth-child(1)', '.chip:nth-child(2)', '.chip:nth-child(3)', '#board', '#feed div', '#tMenu', '#tStick', '#tJump', '#tSprint', '#tSlow', '#tView']) for (const el of document.querySelectorAll(s)) if (el.getBoundingClientRect().width) L.push(R(s, el.getBoundingClientRect()));
          const out = []; L.forEach((a, i) => { if (a.l < -1 || a.r > innerWidth + 1) out.push(a.n + ' runs off'); L.slice(i + 1).forEach(b => { if (Math.min(a.r, b.r) - Math.max(a.l, b.l) > 2 && Math.min(a.b, b.b) - Math.max(a.t, b.t) > 2) out.push(a.n + ' on ' + b.n); }); }); return out; }, long), [], `${w} x ${h}`);
      }
    } },
    'a ring marks where you are over the ground, only while you are in the air': async t => {
      await climb(t); t.check(await t.eval(() => !__up.myRim.visible), 'a ring while standing'); await t.key(' ', 250); t.check(await t.eval(() => __up.myRim.visible && __up.myRim.material.opacity > 0.3 && Math.abs(__up.myRim.position.y - __up.me.gnd?.y1 || 0) < 1), 'no ring in the air'); await t.run(1600); t.check(await t.eval(() => !!__up.me.gnd && !__up.myRim.visible), 'the ring stayed after landing');
    },
    // how a climber looks is drawn from moves.js; this plays it at every speed and watches the shoes
    'running shoes grip the ground, and every step is heard as a foot lands': async t => {
      const r = await t.eval(() => { const S = __up, V = new (S.camera.position.constructor)(), out = [], sole = [[-0.455, -0.085], [-0.455, 0.12], [-0.44, 0.184]];
        for (const spd of [1.4, 2.5, 4.6, 6, 7.4]) { const A = S.makeAvatar('#3aa0ff'); let z = 0, slid = 0, n = 0, low = 0, steps = 0, was = null; for (let i = 0; i < 300; i++) {
          steps += S.poseAvatar(A, { spd, sprint: spd > 5, gnd: true, vy: 0, landT: 9, impact: 0, stun: 0, t: i / 60 }, 1 / 60); z += spd / 60; A.root.position.set(0, 0, z); A.root.updateMatrixWorld(true); const now = []; for (const k of ['kL', 'kR']) for (const q of sole) { A[k].localToWorld(V.set(0, q[0], q[1])); now.push([V.y, V.z]); }
          if (i > 60) { const lo = Math.min(...now.map(v => v[0])); low = Math.min(low, lo); now.forEach((v, j) => { if (v[0] === lo && lo < 0.012 && was[j][0] < 0.012) { slid += Math.abs(v[1] - was[j][1]) * 100; n++; } }); } was = now; } out.push([spd, slid / n, low * 100, steps / 5, n]); } return out; });
      for (const [spd, slid, low, steps, n] of r) { t.check(n > 30 && slid < 1.5, `at ${spd} m/s the shoe on the ground slides ${slid.toFixed(1)} cm a frame`); t.check(low > -1, `at ${spd} m/s a shoe goes ${(-low).toFixed(1)} cm into the ground`); t.check(steps > 1.5 && steps < 3.6, `at ${spd} m/s ${steps.toFixed(1)} steps a second`); }
    },
    'a run turns into a leap, a landing and a run again without a jerk': async t => {
      const r = await t.eval(() => { const S = __up, A = S.makeAvatar('#3aa0ff'), J = ['hips', 'spine', 'neck', 'aL', 'eL', 'aR', 'eR', 'lL', 'kL', 'lR', 'kR']; let was = null, worst = [0], bad = 0; const f = (s, dt) => { S.poseAvatar(A, Object.assign({ spd: 0, gnd: true, vy: 0, landT: 9, impact: 0, stun: 0, t }, s), dt); const now = J.map(n => A[n].quaternion.clone()); if (was) now.forEach((q, i) => { const a = 2 * Math.acos(Math.min(1, Math.abs(q.dot(was[i])))) / dt / 60 * 57.3; if (a > worst[0]) worst = [a, J[i], t]; }); if (!now.every(q => Number.isFinite(q.x + q.w)) || !Number.isFinite(A.hips.position.y)) bad++; was = now; };
        let t = 0; const play = (sec, s) => { for (let i = 0; i < sec * 60; i++) { t += 1 / 60; f(s(i / 60), 1 / 60); } };
        play(1, () => ({})); for (let k = 0; k < 9; k++) { play(0.5 + k * 0.07, u => ({ spd: k ? 4.6 : Math.min(4.6, u * 40) })); play(0.72, u => ({ spd: 4.6, gnd: false, vy: 9.4 - 26 * u })); play(0.3, u => ({ spd: 4.6, landT: u, impact: 9.4 })); }
        play(1.2, u => ({ gnd: false, vy: -26 * u })); play(0.6, u => ({ stun: 0.6 - u, landT: u, impact: 30 })); play(0.3, () => ({ gnd: false, vy: 4 })); play(0.34, () => ({ mantle: true })); play(0.5, () => ({ slide: true })); play(1, () => ({})); return [...worst, bad]; });
      t.same(r[3], 0, 'broken poses'); t.check(r[0] < 45, `the ${r[1]} jumps ${r[0].toFixed(0)} degrees in one frame, ${Number(r[2]).toFixed(2)} s in`);
    },
    'computers keep their camera': async t => {
      await climb(t); const a = await t.eval(() => [__up.camYaw, __up.camPitch]); await t.key('d', 900); await t.eval(() => { __up.me.y += 50; __up.me.gnd = null; }); await t.run(3000); t.same(await t.eval(() => [__up.camYaw, __up.camPitch]), a, 'where it points'); await t.key('Escape'); await t.press('#setPause'); t.check(!(await t.seen('#folSeg')), 'the phone switch shows in Settings');
    },
    'a saved climb carries on, with every record': { sizes: ['computer', 'phone'], test: async t => {
      const old = await t.eval(() => { const c = __up.PATH[300]; const r = { ver: 3, x: c.x, y: c.y1, z: c.z, t: 754.3, falls: 6, jumps: 321, maxY: c.y1 + 9, fin: 0, mile: 0 }, b = { h: 1432.5, time: 1240.2, wins: 2, t2: 0, w2: 0 }; __up.G.mode = 'menu'; localStorage.clear(); localStorage.setItem('updraft:run', JSON.stringify(r)); localStorage.setItem('updraft:best', JSON.stringify(b)); return [r, b]; });
      await t.eval(() => { const s = { r: localStorage['updraft:run'], b: localStorage['updraft:best'] }; addEventListener('pagehide', () => { localStorage['updraft:run'] = s.r; localStorage['updraft:best'] = s.b; }); }); await t.load(true); await climb(t);
      const n = await t.eval(() => [__up.me.y, __up.run.t, __up.run.falls, __up.run.jumps, __up.run.maxY, __up.best.h, __up.best.time, __up.best.wins]); t.check(Math.abs(n[0] - old[0].y) < 0.2 && n[1] >= 754.3 && n[1] < 757, `it carried on at ${n[0].toFixed(1)} m and ${n[1].toFixed(1)} s, saved at ${old[0].y.toFixed(1)} m and 754.3 s`); t.same(n.slice(2), [6, 321, old[0].maxY, 1432.5, 1240.2, 2], 'falls, jumps, highest and records');
    } },
    'the Crown ends the climb and keeps the best time': async t => {
      await t.press('#play'); await t.run(500); await t.eval(() => { __up.run.t = 4000; }); await summit(t, 2); await t.needs(() => !document.querySelector('#win').hidden, 4000, 'no finish screen at the Crown');
      t.same(await t.text('#winTitle'), 'You reached the Crown', 'the title'); const b = await t.eval(() => JSON.parse(localStorage['updraft:best'])); t.check(b.t2 >= 4000 && b.t2 < 4002, `the climb took 4000 s, the best saved is ${b.t2}`); t.same([b.w2, Math.floor(b.h / 10)], [1, 300], 'climbs and best height saved');
      await t.press('#winNew'); await t.run(500); await t.eval(() => { __up.run.t = 5000; }); await summit(t, 2); await t.needs(() => !document.querySelector('#win').hidden, 4000, 'no finish screen the second time'); t.same(await t.eval(() => { const b = JSON.parse(localStorage['updraft:best']); return [b.t2, b.w2]; }), [b.t2, 2], 'the best after a slower climb');
      await t.load(true); t.check(await t.seen('#gateRun'), 'whoever reached the Crown can start at its gate, but the button is not on the menu');
    },
    'a long fall counts, a hop does not': async t => {
      await t.press('#play'); await t.run(300); await t.key(' ', 100); await t.run(1000); t.same(await t.eval(() => [__up.run.jumps, __up.run.falls]), [1, 0], 'jumps and falls after a hop');
      const y = await t.eval(() => { const i = __up.PATH.findIndex(c => c.y1 > 30 && !c.dyn), m = __up.teleport(i, 0); m.x = m.z = -60; m.gnd = null; return m.y; }); await t.needs(() => __up.me.gnd, 6000, 'it never landed');
      t.same(await t.eval(() => [__up.run.falls, __up.me.y < 1]), [1, true], 'falls, and back on the street'); t.same(await t.text('#toast b'), `Fell ${Math.round(y)} m`, 'the words after the fall');
    },
    'the course can be climbed by its own jumps': async t => {
      await t.press('#play'); const r = await t.eval(() => { __up.bot(true, 0); for (let i = 0; i < 26 && __up.me.y < 168; i++) __up.advance(10); return [__up.me.y, __up.run.falls]; }); t.check(r[0] >= 168 && r[1] === 0, `the climbing bot got to ${Math.round(r[0])} m of the first 168 with ${r[1]} falls`);
    },
    'a climb goes on where it was left': async t => {
      await t.press('#play'); await t.eval(() => { __up.teleport(40, 0); __up.run.t = 321; __up.me.falls = __up.run.falls = 3; }); await t.run(600); const at = await t.eval(() => [__up.me.x, __up.me.y, __up.me.z].map(Math.round)); await t.load(true);
      t.same(await t.text('#play'), `Keep climbing · ${at[1]} m`, 'the button on the menu'); await t.press('#play'); await t.run(300); t.same(await t.eval(() => [__up.me.x, __up.me.y, __up.me.z].map(Math.round)), at, 'the place'); const [clock, falls] = await t.eval(() => [__up.run.t, __up.run.falls]); t.check(clock >= 321 && clock < 323 && falls === 3, `left at 321 s and 3 falls, and it came back with ${clock} s and ${falls}`);
    },
  },
  online: {
    join: async (t, room) => { await t.page.fill('#room', room); await t.press('#joinRoom'); await t.needs(() => __up.G.mode === 'play' && !!__up.Net.refs, 15000, 'could not get into the room'); },
    players: () => 1 + [...__up.others.values()].filter(o => o.live()).length,
    // somebody up on the course is drawn there in the other window
    then: async (a, b, both) => {
      const at = await a.eval(() => { const m = __up.teleport(30, 0); return [m.x, m.y, m.z]; }); await both(2000); const seen = await b.eval(id => { const e = __up.others.get(id).ent; return [e.x, e.y, e.z]; }, a.uid); a.check(Math.hypot(...at.map((v, i) => v - seen[i])) < 1.5, `one climber stands at ${at.map(Math.round)}, the other window draws them at ${seen.map(Math.round)}`);
    },
  },
  breaks: [
    { name: 'the camera never comes round', find: 'if(!followOn||!isTouch||', put: 'if(1||!followOn||!isTouch||', test: 'the stick and Jump are enough on a phone: the camera comes round by itself', size: 'phone' },
    { name: 'it turns in the air too', find: 'if(me.gnd&&tMove.on&&!mine', put: 'if(tMove.on&&!mine', test: 'the camera never turns in the air or against your thumb', size: 'phone' },
    { name: 'it never looks down', find: 'me.vy<-11', put: 'me.vy<-999', test: 'a long fall looks down, then back up once you have landed', size: 'phone' },
    { name: 'a thumb on Jump cannot look', find: 'if(far>14)look(', put: 'if(0)look(', test: 'the thumb on Jump can look round while it holds', size: 'phone' },
    { name: 'messages back on the climber', find: 'body.touch #toast{width:32vw}', put: 'body.touch #toast{top:37%;width:42vw}', test: 'big messages stay off the climber, and nothing is on top of anything else', size: 'sideways' },
    { name: 'no ring', find: 'm.visible=k>.02;', put: 'm.visible=false;', test: 'a ring marks where you are over the ground, only while you are in the air' },
    { name: 'the stride is too short for the speed', file: 'moves.js', find: 'PI2 / far', put: 'PI2 / far * 1.5', test: 'running shoes grip the ground, and every step is heard as a foot lands' },
    { name: 'moves snap from one to the next', file: 'moves.js', find: 'if (M.fade < 1) {', put: 'if (0) {', test: 'a run turns into a leap, a landing and a run again without a jerk' },
    { name: 'computers get the phone camera', find: 'if(!followOn||!isTouch||', put: 'if(!followOn||', test: 'computers keep their camera' },
    { name: 'a saved climb is thrown away', find: "const s=store.get('run',null);", put: 'const s=null;', test: 'a saved climb carries on, with every record' },
    { name: 'the Crown is not noticed', find: 'run.fin=Math.max(.1,run.t);onSummit()', put: '', test: 'the Crown ends the climb and keeps the best time' },
    { name: 'a slower climb replaces the best', find: 'pbT=!best.t2||run.fin<best.t2', put: 'pbT=true', test: 'the Crown ends the climb and keeps the best time' },
    { name: 'falls are not counted', find: 'if(fell>10){p.falls++;', put: 'if(fell>10){', test: 'a long fall counts, a hop does not' },
    { name: 'jumps are weaker', find: 'p.vy=C.JUMP+Math.max(0,pv[1]);', put: 'p.vy=C.JUMP*.7+Math.max(0,pv[1]);', test: 'the course can be climbed by its own jumps' },
    { name: 'the climb is not saved', find: "store.set('run',o)", put: '', test: 'a climb goes on where it was left' },
    { name: 'the pause does not stop the climber', find: "G.paused=true;G.pauseAt=performance.now()", put: 'G.pauseAt=performance.now()' },
    { name: 'nobody else is drawn in a room', find: "this.refs.players.on('child_added',up);this.refs.players.on('child_changed',up);", put: '', test: 'online' },
  ],
};
