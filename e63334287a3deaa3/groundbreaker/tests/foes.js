// How the Tally hold themselves, in numbers: each kind its own way in the air, on the street and coming at you, never still, never two alike, feet on the
// street, and nothing that jumps from one frame to the next.
//   node tests/foes.js         PORT=... for another copy of the site, to compare before and after. To look at them: tests/film.js foeAir,foeGround,foeCome
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] }), p = await (await b.newContext({ viewport: { width: 1280, height: 720 } })).newPage(); let bad = 0, n = 0; p.on('pageerror', e => { bad++; console.log('BAD  page error', e.message); });
  await p.goto(`http://127.0.0.1:${process.env.PORT || 8000}/e63334287a3deaa3/groundbreaker/?test&ch=yard&q=low`, { waitUntil: 'load' }); await p.waitForFunction('window.GB&&GB.G&&GB.G.running&&GB.G.player', null, { timeout: 90000 });
  const r = await p.evaluate(() => {
    const G = GB.G, P = G.player, dt = 1 / 60, V = THREE.Vector3, Q = THREE.Quaternion, KINDS = ['collector', 'clerk', 'assessor']; GB.R.draw = d => GB.emit('drawn', d); GB.stopScripts(); G.cine = false; P.frozen = false; P.god = true; P.auto = {}; G.foes.slice().forEach(f => { f.alive = false; f.gone = true; }); G.foes.length = 0;
    const X = P.pos.x, Z = P.pos.z, floor = GB.W.floor(X, 50, Z).y, tick = () => { GB.In.update(dt); GB.Main.tick(dt); }, wp = (f, k) => f.actor.bones[k].getWorldPosition(new V());
    const LIMB = [['pelvis', 'spine_03'], ['spine_03', 'Head'], ...['l', 'r'].flatMap(s => [['upperarm_', 'lowerarm_'], ['lowerarm_', 'hand_'], ['thigh_', 'calf_'], ['calf_', 'foot_']].map(q => q.map(k => k + s)))];
    // the way each limb points, as its own body sees it; how unlike two of those are, in degrees; and the body's lean
    const shape = f => { f.actor.root.updateMatrixWorld(true); const q = new Q().setFromAxisAngle(new V(0, 1, 0), -f.yaw); return LIMB.map(([a, c]) => wp(f, c).sub(wp(f, a)).normalize().applyQuaternion(q)); };
    const unlike = (a, c) => a.reduce((s, v, i) => s + v.angleTo(c[i]), 0) / a.length * 180 / Math.PI, most = (a, c) => Math.max(...a.map((v, i) => v.angleTo(c[i]))) * 180 / Math.PI;
    const rest = f => { let sk; f.actor.root.traverse(o => { if (o.isSkinnedMesh && !sk && o.skeleton.bones.includes(f.actor.bones.ball_l)) sk = o.skeleton; }); return new THREE.Matrix4().copy(sk.boneInverses[sk.bones.indexOf(f.actor.bones.ball_l)]).invert().elements[13] * f.actor.root.scale.y; };
    const clear = () => { G.foes.slice().forEach(f => { f.alive = false; f.gone = true; f.dispose(); }); G.foes.length = 0; for (let i = G.actors.length; i--;) if (G.actors[i].kind && G.actors[i] !== P) G.actors.splice(i, 1); };
    const man = (kind, h, d, o) => { const f = GB.Foe(kind, Object.assign({ x: X, y: floor + h, z: Z + d, yaw: Math.PI }, o || {})); f.wait = 99; return f; }, hero = h => { P.place(X, floor + h, Z, 0); P.vel.set(0, 0, 0); if (h) P.setMode('air'); };
    const watch = (f, frames) => { const o = { snap: 0, hand: 0, least: 1e9, lo: 1e9, hi: -1e9, set: [] }; let was, hw, sec = 0; for (let i = 0; i < frames; i++) { tick(); const s = shape(f), k = f.actor.root.scale.y, h = ['hand_l', 'hand_r', 'Head'].map(q => wp(f, q).sub(wp(f, 'pelvis')).multiplyScalar(100 / k)); if (was) { o.snap = Math.max(o.snap, most(s, was)); const go = h.reduce((t, v, j) => t + v.distanceTo(hw[j]), 0); o.hand += go; sec += go; } was = s; hw = h; if (i % 60 === 59) { o.least = Math.min(o.least, sec); sec = 0; } if (i % 20 === 0) o.set.push(s); const y = Math.min(wp(f, 'ball_l').y, wp(f, 'ball_r').y) - floor - o0; o.lo = Math.min(o.lo, y); o.hi = Math.max(o.hi, y); } return o; };
    let o0 = 0; const out = { kind: {} }, own = {};
    KINDS.forEach(kind => {
      const o = out.kind[kind] = {}; let f;
      // the drift starts somewhere random in the game; here at three set places, and the worst of them counts
      const from = [3, 31, 64], at = (g, t) => { if (g.way) g.way.t = t; }, worst = ws => ({ least: Math.min(...ws.map(w => w.least)), snap: Math.max(...ws.map(w => w.snap)), lo: Math.min(...ws.map(w => w.lo)) * 100, hi: Math.max(...ws.map(w => w.hi)) * 100, set: ws.flatMap(w => w.set) });
      clear(); hero(0); f = man(kind, 0, 14, { hold: true }); o0 = rest(f); const st = worst(from.map(t => { at(f, t); for (let i = 0; i < 60; i++) tick(); return watch(f, 180); })); o.street = { least: st.least, snap: st.snap, lo: st.lo, hi: st.hi };
      clear(); hero(60); f = man(kind, 60, 14, { hold: true }); const f2 = man(kind, 60, 20, { hold: true }); let twin = 0; const air = worst(from.map(t => { at(f, t); at(f2, t + 12.5); for (let i = 0; i < 60; i++) { P.vel.set(0, 0, 0); tick(); } const w = watch(f, 180); for (let i = 0; i < 3; i++) { twin += unlike(shape(f), shape(f2)) / 9; for (let j = 0; j < 20; j++) tick(); } return w; })); o.air = { least: air.least, snap: air.snap, twin };
      const go = from.map(t => { clear(); hero(60); f = man(kind, 60, 48); at(f, t); let fl = null, top = 0, snap = 0, when = 0, was = null; for (let i = 0; i < 400; i++) { P.pos.set(X, floor + 60, Z); P.vel.set(0, 0, 0); tick(); const s = shape(f), sp = f.vel.length(), d = was ? most(s, was) : 0; if (d > snap) { snap = d; when = i; } was = s; if (sp > top) top = sp; if (sp > 5 && i > 20) fl = s; } return { top, snap, when, fl, end: unlike(was, fl) }; });
      o.fly = { top: Math.min(...go.map(g => g.top)), snap: Math.max(...go.map(g => g.snap)), when: go.map(g => g.when + ':' + g.snap.toFixed(1)).join(' '), end: Math.min(...go.map(g => g.end)) }; const fl = go.map(g => g.fl);
      // too near you on the street he backs away along it, and does not drift up off it; and he still comes up after you when you take off
      clear(); hero(0); f = man(kind, 0, 7); const low = () => (Math.min(wp(f, 'ball_l').y, wp(f, 'ball_r').y) - floor - o0) * 100; o.back = -1e9; for (let i = 0; i < 240; i++) { tick(); if (i > 60) o.back = Math.max(o.back, low()); } hero(20); for (let i = 0; i < 240; i++) { P.pos.set(X, floor + 20, Z); P.vel.set(0, 0, 0); tick(); } o.up = f.pos.y - floor;
      own[kind] = { street: st.set, air: air.set, fly: fl };
    });
    clear();
    const near = (A, C) => Math.min(...A.flatMap(a => C.map(c => unlike(a, c)))); out.apart = []; KINDS.forEach((a, i) => KINDS.slice(i + 1).forEach(c => ['street', 'air', 'fly'].forEach(w => out.apart.push([a + ' and ' + c + ', ' + w, near(own[a][w], own[c][w])]))));
    KINDS.forEach(k => { out.kind[k].flyAir = near(own[k].fly, own[k].air); delete out.kind[k].fly.set; }); /* A tall wall between the two of you: he has to find the way round it, start nothing until he can see you, and not reach you through it. */
    const wallAt = (dz, hx, hz) => GB.W.addBox({ x: X, z: Z + dz, hx, hz, y0: floor - 1, y1: floor + 70, mat: 'stone', kind: 'house' }), hurt0 = P.hurt; let dmg = 0; P.hurt = n => { dmg += n; };
    const seen = f => GB.W.los(f.c.x, f.c.y, f.c.z, P.cpos.x, P.cpos.y, P.cpos.z) || GB.W.los(f.c.x, f.c.y + 1, f.c.z, P.cpos.x, P.cpos.y + .7, P.cpos.z), stay = () => { P.pos.set(X, floor, Z); P.vel.set(0, 0, 0); }; out.wall = {};
    ['collector', 'clerk'].forEach(kind => { clear(); hero(0); const w = wallAt(6, 14, 1.5), f = man(kind, 0, 12, { acts: kind === 'clerk' ? ['mark'] : ['palm', 'levy'] }), r = out.wall[kind] = { first: 99, blind: 0, acts: 0 }; f.wait = .2; let was = f.st;
      for (let i = 0; i < 60 * 10; i++) { stay(); const s0 = seen(f); tick(); if (seen(f) && r.first > 90) r.first = i / 60; if (f.st === 'wind' && was !== 'wind') { r.acts++; if (!s0 && !seen(f)) r.blind++; } was = f.st; } w.off = true; });
    { clear(); hero(0); const w = wallAt(1.5, 6, .2), f = man('collector', 0, 3, { acts: ['palm'] }); w.off = true; f.wait = 0; let i = 0; for (; i < 240 && f.st !== 'wind'; i++) { stay(); tick(); } w.off = false; out.wall.began = f.st === 'wind'; dmg = 0; for (i = 0; i < 60; i++) { stay(); if (f.st === 'come') f.wait = 99; tick(); } out.wall.palm = dmg;
      w.off = true; clear(); hero(0); const g = man('collector', 0, 9); for (i = 0; i < 20; i++) { stay(); tick(); } w.off = false; g.levy = 1.2; let pull = 0; for (i = 0; i < 60; i++) { stay(); tick(); pull = Math.max(pull, Math.hypot(P.vel.x, P.vel.z)); } out.wall.pull = pull; w.off = true; g.levy = 0; for (i = 0; i < 20; i++) { stay(); tick(); } g.levy = 1.2; pull = 0; for (i = 0; i < 20; i++) { stay(); tick(); pull = Math.max(pull, Math.hypot(P.vel.x, P.vel.z)); } out.wall.open = pull; clear(); }
    P.hurt = hurt0;
    return out;
  });
  const ok = (v, lo, hi, what, unit) => { n++; const good = v >= lo && v <= hi; if (!good) bad++; console.log((good ? 'ok   ' : 'BAD  ') + what + ' ' + (+v).toFixed(2) + ' ' + unit + (good ? '' : '  (wanted ' + lo + ' to ' + hi + ')')); };
  r.apart.forEach(([w, v]) => ok(v, 9, 180, w + ': least they differ by', 'degrees a limb'));
  for (const k in r.kind) { const o = r.kind[k];
    ok(o.street.least, 4, 200, k + ' on the street: hands and head in the stillest second go', 'cm'); ok(o.air.least, 4, 200, k + ' in the air: hands and head in the stillest second go', 'cm'); ok(o.street.lo, -2, 1.5, k + ' on the street: lower foot at its lowest', 'cm'); ok(o.street.hi, -2, 1.5, k + ' on the street: lower foot at its highest', 'cm');
    ok(o.back, -4, 4, k + ' backing away from you on the street: lower foot at its highest', 'cm'); ok(o.up, 10, 24, k + ' comes up after you when you are 20 m up, to', 'm');
    ok(o.air.twin, 3, 90, k + ': two side by side differ by', 'degrees a limb'); ok(o.flyAir, 12, 180, k + ' coming at you is unlike waiting by', 'degrees a limb'); ok(o.fly.end, 10, 180, k + ' lets go of that when it stops, by', 'degrees a limb'); ok(Math.max(o.street.snap, o.air.snap, o.fly.snap), 0, 12, k + ': most a limb turns in a frame', 'degrees'); }
  for (const kind of ['collector', 'clerk']) { const w = r.wall[kind]; ok(w.first, 0, 6, `${kind}: a building between you, finds the way round to where he can see you in`, 's'); ok(w.blind, 0, 0, `${kind}: attacks started without seeing you`, ''); ok(w.acts, 1, 20, `${kind}: and does attack once round it`, ''); }
  ok(r.wall.began ? r.wall.palm : -1, 0, 0, 'a palm swung as a wall comes between you: damage', ''); ok(r.wall.pull, 0, .5, 'the pulling line through a wall: moves you at', 'm/s'); ok(r.wall.open, 1, 60, 'the pulling line in the open: moves you at', 'm/s');
  console.log(`${n - bad} ok, ${bad} BAD`); await b.close(); process.exit(bad ? 1 : 0);
})();
