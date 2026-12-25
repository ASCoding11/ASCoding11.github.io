// How it handles, in numbers: how long from the button to the thing happening, how far it takes to stop, and how fair a fight is.
//   node tests/feel.js        PORT=... for another copy of the site, to compare before and after
// Each line has the most (or least) it may be: quick to answer, and heavy enough to be felt.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] }); let bad = 0;
  const open = async q => { const p = await (await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true })).newPage(); p.on('pageerror', e => { bad++; console.log('BAD  ' + e.message.slice(0, 200)); }); await p.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort()); await p.goto(`http://127.0.0.1:${process.env.PORT || 8000}/e63334287a3deaa3/threeline/?test&q=low&${q}`, { waitUntil: 'load' }); await p.waitForFunction('window.TL&&TL.G.running&&TL.G.player', null, { timeout: 90000 }); return p; };
  const line = (r, k, most, s, u) => { const v = r[k], t = Array.isArray(most) ? v >= most[0] && v <= most[1] : v <= most; if (!t) bad++; console.log(`${t ? 'ok  ' : 'BAD '} ${r.who}: ${s}: ${(+v).toFixed(2)} ${u == null ? 's' : u} (${Array.isArray(most) ? most.join(' to ') : 'at most ' + most})`); };

  // moving, one hero at a time, on a wide floor put in the air over the city
  const move = async who => { const p = await open('ch=grey&st=brick&hero=' + who), r = await p.evaluate(() => {
    const G = TL.G, P = G.player, B = P.b, dt = 1 / 60, out = {}, Y = 140; TL.R.draw = d => TL.emit('drawn', d); TL.W.addBox({ x: 0, z: 0, y0: Y - 1, y1: Y, hx: 90, hz: 90, yaw: 0, mat: 'stone' });
    let A = {}; const tick = () => { TL.In.fake = A; TL.In.update(dt); TL.Main.tick(dt); }, keys = o => { A = o || {}; }, run = (n, f) => { for (let i = 1; i <= n; i++) { tick(); if (f && f(i)) return i * dt; } return f ? 99 : n * dt; }, tap = o => { const a = A; A = Object.assign({}, a, o); tick(); tick(); A = a; }, sp = () => Math.hypot(B.v.x, B.v.z), stand = () => { keys(); P.reset(); P.place(0, Y, 0, 0); P.hp = P.hpMax; TL.Cam.snap(0, 0); B.v.set(0, 0, 0); run(30); };
    stand(); keys({ up: 1 }); out.go = run(120, () => sp() > B.K.run * .9); run(30); let q = B.c.clone(); keys(); out.stop = run(120, () => sp() < .3); out.slide = B.c.distanceTo(q); stand(); keys({ up: 1 }); run(40); keys({ down: 1 }); out.back = run(120, () => B.v.z < -B.K.run * .8);
    stand(); keys({ up: 1, sprint: 1 }); out.sprint = run(120, () => sp() > B.K.sprint * .9);
    stand(); keys({ jump: 1 }); out.jump = run(30, () => B.mode === 'air'); keys(); out.air = run(200, () => B.mode === 'ground');
    // pressed a moment too early: just before the floor, or in the middle of a blow
    const fall = n => { stand(); keys({ jump: 1 }); run(2); keys(); let i = 0; while (i++ < 200 && !(B.v.y < 0 && (B.c.y - .95 - Y) < -B.v.y * n)) tick(); };
    fall(.13); tap({ jump: 1 }); out.earlyJump = run(60, () => B.mode === 'air' && B.v.y > 5); fall(.13); tap({ dodge: 1 }); out.airDodge = run(30, () => P.dgT > 0);
    stand(); tap({ fire: 1 }); run(8); tap({ jump: 1 }); out.blowJump = run(60, () => B.v.y > 5); stand(); tap({ dodge: 1 }); run(14); P.dg0 = P.dgT; tap({ dodge: 1 }); out.twice = run(60, () => P.dgT > P.dg0); stand(); tap({ fire: 1 }); run(2); tap({ dodge: 1 }); out.blowDodge = run(30, () => P.dgT > 0);
    stand(); tap({ fire: 1 }); run(3); tap({ pull: 1 }); out.blowPull = run(60, () => !!P.strike && P.strike.kind !== 'strike');
    return out; }); await p.context().close(); r.who = who; return r; };

  // fair: a player who dodges a quarter of a second after each tremble, and does nothing else, is hardly ever hit; and hit, is not hit again before they can do something
  const fight = async (who, diff, foe) => { const p = await open(`ch=brawl&hero=${who}&foe=${foe}`), r = await p.evaluate(({ diff }) => {
    const G = TL.G, dt = 1 / 60, out = {}; TL.settings.difficulty = diff; TL.R.draw = d => TL.emit('drawn', d); let t = 0, cue = [], cues = 0, hits = [], blows = 0, free = 0, soon = 9; const pl = TL.Audio.play; TL.Audio.play = function (n) { if (n === 'tremble') { cues++; cue.push(t + .25); } return pl.apply(this, arguments); };
    TL.on('windup', () => blows++); TL.on('hurt', (d, h) => {  if (hits.length) soon = Math.min(soon, free); free = 0; hits.push(+t.toFixed(2)); }); let A = {}; let ar = null;
    for (let i = 0; i < 60 * 100; i++) { t += dt; const P = G.player, a = ar = TL.Kit.ring || G.level.ar || ar; P.hp = P.hpMax; P.sp = 0; G.foes.forEach(f => { f.hp = f.hpMax; }); if (!(P.strike && P.strike.kind !== 'strike')) free += dt; A = {}; if (cue.length && t >= cue[0]) { cue.shift(); A.dodge = 1; } if (a) { const x = (a.x0 + a.x1) / 2, z = (a.z0 + a.z1) / 2, d = Math.hypot(P.c.x - x, P.c.z - z); if (d > 3 || P.b.floor < a.y - 1) { if (d > 7 || P.c.y < a.y) P.place(x, a.y, z, 0); } TL.Cam.yaw = t * .4; } TL.In.fake = A; TL.In.update(dt); TL.Main.tick(dt); }
    // whoever is left can always be found: behind you, and a long way off
    const P = G.player, f = TL.Foes.man('hand', 'clip', 0, 0, 0, { hush: 1 }), see = (dx, dy, dz) => { G.foes.forEach(q => { if (q !== f) q.alive = false; }); P.reset(); for (let i = 0; i < 40; i++) { TL.Cam.yaw = 0; TL.Cam.pitch = -.1; f.c.set(P.c.x + dx, P.c.y + dy, P.c.z + dz); f.aim.copy(f.c); TL.Cam.frame(dt, P); } TL.R.camera.updateMatrixWorld(); TL.Hud.on = true; TL.Hud.frame(dt, dt); };
    TL.stopScripts(); TL.Kit.ring = null; TL.In.fake = null; for (const id in TL.Hud.marks) TL.Hud.unmark(id); if (ar) { const c = TL.Kit.clearOn({ x: (ar.x0 + ar.x1) / 2, z: (ar.z0 + ar.z1) / 2, y: ar.y, hx: (ar.x1 - ar.x0) / 2, hz: (ar.z1 - ar.z0) / 2 }); P.place(c.x, ar.y, c.z, 0); } see(0, 0, -14); out.behind = TL.Hud.arrows || 0; see(0, 0, 10); out.front = TL.Hud.arrows || 0; see(5, 0, 160); out.farFront = TL.Hud.far === f ? 1 : 0; see(5, 0, -160); out.farBack = TL.Hud.far === f ? 1 : 0;
    out.blows = blows; out.cues = cues; out.hits = hits.length; out.soon = soon; return out; }, { diff }); await p.context().close(); r.who = who + ', ' + diff + ', ' + foe; r.rate = r.hits / Math.max(1, r.blows) * 100; return r; };

  const jobs = [], res = []; ['marlow', 'dez', 'pip'].forEach(w => jobs.push(() => move(w))); [['marlow', 'normal', 'hand,hand,hand'], ['dez', 'normal', 'hand,thrower,heavy'], ['pip', 'normal', 'thrower,thrower,hand'], ['marlow', 'hard', 'hand,hand,heavy,thrower'], ['pip', 'easy', 'hand,hand,heavy']].forEach(a => jobs.push(() => fight(...a)));
  await Promise.all([0, 1, 2, 3].map(async k => { while (jobs.length) { const i = 8 - jobs.length, j = jobs.shift(); res[i] = await j(); } }));
  if (process.env.RAW) console.log(res.map(r => JSON.stringify(r)).join('\n'));
  for (const r of res) if (r.go) {
    line(r, 'go', .3, 'to a run'); line(r, 'stop', .35, 'to a stop'); line(r, 'slide', [.4, 1.6], 'slides', 'm'); line(r, 'back', .55, 'and back the other way'); line(r, 'sprint', .4, 'to full pace'); line(r, 'jump', .05, 'Jump, off the ground');
    line(r, 'earlyJump', .2, 'Jump pressed just before landing'); line(r, 'airDodge', .05, 'Dodge in the air'); line(r, 'blowJump', .3, 'Jump in the middle of a blow'); line(r, 'blowDodge', .05, 'Dodge in the middle of a blow'); line(r, 'blowPull', .4, 'Pull in the middle of a blow'); line(r, 'twice', .3, 'Dodge pressed too soon after the last');
  } else {
    r.cued = r.cues / r.blows; line(r, 'cued', [.85, 1.03], 'trembles for each blow', ''); line(r, 'rate', 10, 'blows in a hundred that hit somebody who dodges at every tremble', ''); line(r, 'soon', [.5, 99], 'the soonest hit after being hit and free to move'); line(r, 'behind', [1, 1], 'arrows to one behind', ''); line(r, 'front', [0, 0], 'arrows to one in front', ''); line(r, 'farFront', [1, 1], '160 m ahead is marked', ''); line(r, 'farBack', [1, 1], '160 m behind is marked', '');
  }
  await b.close(); console.log(bad ? 'BAD: ' + bad : 'all ok'); process.exitCode = bad ? 1 : 0;
})();
