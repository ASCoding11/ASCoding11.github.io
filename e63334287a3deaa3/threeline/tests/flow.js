// How it flows: whether he keeps his speed. Over the edge of a roof, at a wall, at the catch of a line, across roofs, and what a long fall looks like.
//   node tests/flow.js [heroes]        PORT=... for another copy of the site, to compare before and after · SEEDS=1,2 for other streets
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] }); let bad = 0;
  const open = async (q, seed) => { const p = await (await b.newContext({ viewport: { width: 480, height: 270 } })).newPage(); p.on('pageerror', e => { bad++; console.log('BAD  ' + e.message.slice(0, 200)); }); await p.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
    await p.route(/\/(stats|gameshop)\.js/, r => r.abort()); // the site's own scripts draw a random number as they load, which would move every number after it; tests/page.js has them in
    await p.addInitScript(s => { let a = s * 7919 + 13; Math.random = () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }, seed || 1);
    await p.goto(`http://127.0.0.1:${process.env.PORT || 8000}/e63334287a3deaa3/threeline/?test&q=low&${q}`); await p.waitForFunction('window.TL&&TL.G&&TL.G.running&&TL.G.player', null, { timeout: 90000 }); return p; };
  const line = (who, v, lim, s, u) => { const t = v >= lim[0] && v <= lim[1]; if (!t) bad++; console.log(`${t ? 'ok  ' : 'BAD '} ${who}: ${s}: ${(+v).toFixed(1)} ${u} (${lim[0] === -1e9 ? 'at most ' + lim[1] : lim[1] === 1e9 ? 'at least ' + lim[0] : lim.join(' to ')})`); }, most = v => [-1e9, v], least = v => [v, 1e9];

  // a block of its own in the air over the city: the edge of its roof, the wall below, and a long way down
  const block = async who => { const p = await open('ch=grey&st=brick&hero=' + who), r = await p.evaluate(() => {
    const G = TL.G, P = G.player, B = P.b, dt = 1 / 60, Y = 180, out = {}; TL.R.draw = d => TL.emit('drawn', d); P.god = true; TL.W.addBox({ x: 0, z: 0, y0: Y - 30, y1: Y, hx: 40, hz: 40, yaw: 0, mat: 'stone' });
    const tick = k => { TL.In.fake = k; TL.In.update(dt); TL.Main.tick(dt); }, at = (up, vy, sp) => { P.reset(); B.place(0, Y + up, 40 + sp * .25 + .5, Math.PI); B.mode = 'air'; B.v.set(0, vy + 23 * .25, -sp); TL.Cam.snap(Math.PI, -.1); };
    // thrown at the edge with his feet a bit below it: over, and on
    at(-2.3, 0, 22); let slow = 99; for (let i = 0; i < 60; i++) { tick({ up: 1 }); if (i > 8 && B.mode !== 'ground') slow = Math.min(slow, Math.hypot(B.v.x, B.v.z)); } out.edge = slow; out.over = B.c.z < 36 && B.c.y > Y ? 1 : 0;
    // thrown at the wall a few metres down, with nothing held but forward: the speed takes him up it
    at(-4, 0, 22); let hit = 0, lo = 99, y0 = 0; for (let i = 0; i < 90; i++) { const m = B.mode; tick({ up: 1 }); if (B.mode === 'wall' && m === 'air') { hit = i; y0 = B.c.y; } if (hit && i < hit + 10) lo = Math.min(lo, B.v.length()); if (hit && i === hit + 15) out.climb = B.c.y - y0; } out.wall = lo;
    // a house that hangs from something: its top is no roof to hurdle on to, and he is never inside what it hangs from
    TL.W.addBox({ x: 300, z: 0, y0: Y - 30, y1: Y, hx: 20, hz: 20, yaw: 0, mat: 'stone' }); TL.W.addBox({ x: 300, z: 0, y0: Y, y1: Y + 6, hx: 60, hz: 60, yaw: 0, mat: 'stone' }); const T = {}; out.inside = 0; for (const up of [-1.9, -1.4]) { P.reset(); B.place(300, Y + up, 24, Math.PI); B.mode = 'air'; B.v.set(0, 2, -18); TL.Cam.snap(Math.PI, -.1); for (let i = 0; i < 40; i++) { tick({ up: 1 }); if (TL.W.touch(B.c.clone(), .3, T).n) out.inside++; } }
    // a long fall: he tips over, and neither arm is ever straight for long
    P.reset(); B.place(120, Y + 60, 120, 0); B.mode = 'air'; B.v.set(0, 5, 8); const V = THREE.Vector3, w = n => P.actor.bones[n].getWorldPosition(new V()), bend = s => { const e = w('lowerarm_' + s); return 180 - e.clone().sub(w('upperarm_' + s)).angleTo(e.clone().sub(w('hand_' + s)).negate().negate()) * 57.3; }; let stiff = 0, n = 0, tip = 0;
    for (let i = 0; i < 150; i++) { tick({ up: 1 }); if (i > 30) { n++; if (bend('l') < 35 && bend('r') < 35) stiff++; } if (i > 110) tip = Math.max(tip, w('neck_01').sub(w('pelvis')).angleTo(new V(0, 1, 0)) * 57.3); } out.stiff = stiff / n * 100; out.tip = tip; return out; }); await p.context().close(); return r; };

  // the streets, for somebody who holds forward and the line and steers to one far mark after another
  const streets = async (who, seed) => { const p = await open(`ch=${{ marlow: 1, dez: 2, pip: 3 }[who]}&cp=0`, seed), r = await p.evaluate(() => {
    const G = TL.G, W = TL.W, M = TL.M, C = TL.City, Cam = TL.Cam, dt = 1 / 60, R = () => Math.random(), o = { stops: 0, dangle: 0, dist: 0, n: 0, turn: 0, big: 0, street: 0, t: 0 }; TL.R.draw = d => TL.emit('drawn', d); const tick = k => { TL.In.fake = k; TL.In.update(dt); TL.Main.tick(dt); };
    for (let i = 0; i < 6000 && (G.cine || i < 60); i++) tick({ jump: i % 50 < 3 }); TL.stopScripts(); G.cine = false; Cam.cine = null; TL.Hud.goal(null); const P = G.player, B = P.b; P.god = true;
    const pick = () => { for (let i = 0; i < 40; i++) { const a = R() * 6.283, q = { x: B.c.x + Math.sin(a) * 260, z: B.c.z + Math.cos(a) * 260 }; if (Math.abs(q.x) < C.CX * 4 - 30 && Math.abs(q.z) < C.CZ * 4 - 30) return q; } return { x: 0, z: 0 }; }; let goal = pick(), ex = 0, js = -99, gt = 0, win = [], ls = -99, fl = {}; const last = B.c.clone();
    for (let i = 0; i < 60 * 120; i++) { gt += dt; if (Math.hypot(goal.x - B.c.x, goal.z - B.c.z) < 30 || gt > 25) { goal = pick(); gt = 0; } const k = { up: 1, sprint: 1 }; if (B.mode === 'ground' && B.t > .5 && i - js > 40) { k.jump = 1; js = i; }
      ex = ex * .88 + M.wrap(Math.atan2(goal.x - B.c.x, goal.z - B.c.z) - Cam.yaw) * .12; if (Math.abs(ex) > .12) k.look = [-Math.max(-.05, Math.min(.05, ex * .1)), 0]; const m0 = B.mode, v0 = B.v.clone(); tick(k); const s = B.v.length();
      if (m0 === 'air' && B.mode === 'swing' && v0.length() > 8 && s > 8) { const a = v0.angleTo(B.v) * 57.3; o.n++; o.turn += a; if (a > 25) o.big++; }
      if (m0 === 'swing' && v0.length() - s > 4 && B.c.y - .95 - W.floor(B.c.x, B.c.y, B.c.z, fl).y < .6) o.street++;   /* (nearly all of them on roofs; a steep one is a landing, and there will always be some) */  win.push(s); if (win.length > 15) win.shift(); if (win[0] > 16 && s < 8 && B.mode !== 'ground' && i - ls > 60) { o.stops++; ls = i; } if (B.mode === 'swing') { const f = W.floor(B.c.x, B.c.y, B.c.z, fl).y; if (f > 5 && B.c.y - .95 - f < 4 && s < 16) o.dangle += dt; } o.t += dt; o.dist += B.c.distanceTo(last); last.copy(B.c); }
    return o; }); await p.context().close(); return r; };

  for (const who of (process.argv[2] || 'marlow,dez,pip').split(',')) {
    const [r, ...s] = await Promise.all([block(who), ...(process.env.SEEDS || '1,2').split(',').map(q => streets(who, +q))]), sum = k => s.reduce((t, q) => t + q[k], 0), min = sum('t') / 60;
    line(who, r.over, [1, 1], 'flying at the edge of a roof, he gets over it', ''); line(who, r.edge, least(11), 'the slowest he is going over it, from 22', 'm/s'); line(who, r.wall, least(5), 'flying at a wall with nothing held, the slowest in the first moments', 'm/s'); line(who, r.climb || 0, least(1.2), 'and he goes up it', 'm'); line(who, r.inside, most(0), 'inside the ceiling a house hangs from', 'frames');
    line(who, r.stiff, most(12), 'a long fall, both arms out straight', '% of the time'); line(who, r.tip, least(38), 'and his body tips into it', '°');
    line(who, sum('turn') / sum('n'), most(8), 'turned in the one frame a line catches', '°'); line(who, sum('big') / sum('n') * 100, most(6), 'catches with a kink in them', '%'); line(who, sum('street') / min, most(1.8), 'swinging into a roof or the street and losing his speed there', 'a minute'); line(who, sum('stops') / min, most(2), 'stopped dead', 'a minute'); line(who, sum('dangle') / min, most(2.5), 'hanging slowly over a roof', 's a minute'); line(who, sum('dist') / sum('t'), least({ marlow: 18, dez: 23, pip: 21 }[who]), 'speed through the streets', 'm/s');
  }
  await b.close(); console.log(bad ? 'BAD: ' + bad : 'all ok'); process.exitCode = bad ? 1 : 0;
})();
