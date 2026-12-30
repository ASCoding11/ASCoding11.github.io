// Fighting: he gets to whoever he looks at, blows look like what they are, fists can meet, somebody beaten is beaten, and he can be seen while it goes on.
//   node tests/fight.js        PORT=... for another copy of the site, to compare before and after
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] }), p = await (await b.newContext({ viewport: { width: 640, height: 360 } })).newPage(); let bad = 0; p.on('pageerror', e => { bad++; console.log('BAD  ' + (e.stack || e.message).slice(0, 300)); }); await p.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
  await p.goto(`http://127.0.0.1:${process.env.PORT || 8000}/e63334287a3deaa3/groundbreaker/?test&ch=yard&q=medium`, { waitUntil: 'load' }); await p.waitForFunction('window.GB&&GB.G&&GB.G.running&&GB.G.player', null, { timeout: 90000 });
  const r = await p.evaluate(() => {
    const G = GB.G, P = G.player, S = P.S, W = GB.W, Cam = GB.Cam, dt = 1 / 60, out = {}, V = THREE.Vector3, A = P.auto = {}, draw = GB.R.draw; GB.R.draw = d => GB.emit('drawn', d); if (window.AutoRes) AutoRes.off(); for (const k of ['fly', 'boost', 'leap', 'punch', 'hay', 'chase', 'clap', 'dodge', 'slam', 'grab']) P.can[k] = true; P.skill = 1; GB.stopScripts(); G.cine = false; Cam.cine = null; P.frozen = false;
    const X = P.pos.x, Z = P.pos.z, tick = () => { GB.In.update(dt); GB.Main.tick(dt); }, keys = o => { for (const k in A) delete A[k]; Object.assign(A, o || {}); }, tap = k => { keys({ ['_' + k]: true, [k]: 1 }); tick(); keys(); tick(); }, run = (n, f) => { for (let i = 1; i <= n; i++) { if (f && f(i)) return i * dt; tick(); } return f ? 99 : n * dt; };
    const clean = () => { G.foes.slice().forEach(f => { f.alive = false; f.gone = true; }); tick(); G.foes.length = 0; }, foe = (kind, x, y, z, o) => { const f = GB.Foe(kind, Object.assign({ x, y, z, yaw: Math.PI, hold: 1 }, o || {})); f.wait = 99; return f; };
    const at = (x, y, z, yaw, pitch) => { clean(); keys(); P.place(x, y, z, yaw || 0); P.hp = P.hpMax; P.safe = 0; S.atk = S.chase = S.last = null; S.lastT = 9; S.chain = 0; P.combo = 0; S.buf = 0; S.armed = false; S.stun = 0; Cam.snap(yaw || 0, pitch || 0); Cam.dirs(); run(12); P.safe = 0; };
    let hits = []; GB.on('hit', (f, d, h) => hits.push({ f, d, k: h.kind, how: h.how, t: G.time, hb: f.actor && f.actor._hb ? Array.from(f.actor._hb.v) : null })); let met = 0; GB.on('met', () => met++);
    const HI = 90;   // up here there is nothing in the way
    // somebody 32 m off, looked at: one press and he is there
    at(X, HI, Z); let f = foe('collector', X, HI, Z + 32); f.step = () => { f.c.copy(f.pos).y += f.mid; }; hits = []; tap('fire'); out.rush = run(60, () => hits.length); out.rushAt = P.cpos.distanceTo(f.c) - f.r;
    at(X, HI, Z); f = foe('collector', X + 30, HI, Z + 12); hits = []; tap('fire'); run(40); out.aside = P.cpos.distanceTo(f.c) > 20 ? 0 : 1;   // but not off to somebody he is not looking at
    // and never through a wall to get to them: the nearest building there is
    const L = GB.City.list.filter(b => b.h > 14 && b.d > 8 && b.d < 40)[0], bx = L.x + L.w / 2, y0 = L.y0 + 5; at(bx, y0, L.z - 9); f = foe('collector', bx, y0, L.z + L.d + 6); hits = []; const b0 = P.broken; tap('fire'); run(40); out.wall = P.broken - b0;
    // thrown at that building he goes into it
    at(bx, y0, L.z - 9, Math.PI); P.safe = 0; const b1 = P.broken; P.hurt(5, { kind: 'palm', from: P.cpos.clone(), dir: new V(0, .2, 1).normalize(), at: P.cpos.clone(), force: 42 }); run(70); out.thrown = P.broken - b1;
    // a blow from the left turns them one way, one from the right the other, and one from above folds them forward
    at(X, HI, Z); f = foe('collector', X, HI, Z + 2.2); f.hp = 9e3; hits = []; for (let i = 0; i < 40 && hits.length < 2; i++) { tap('fire'); run(6); } const q = hits.map(h => h.hb ? h.hb[2] : 0); out.sides = q.length > 1 && q[0] * q[1] < 0 ? 1 : 0;
    at(X, HI, Z, 0, -.8); f = foe('collector', X, HI - 1.6, Z + 1.6); f.hp = 9e3; P.combo = 2; S.combT = 0; hits = []; Cam.pitch = -.8; Cam.dirs(); tap('fire'); run(30, () => hits.length); out.over = hits[0] && hits[0].how === 'over' && hits[0].f.vel.y < -10 ? 1 : 0;
    // his fist and theirs: a punch as their blow comes stops it. Too early, and it does not
    const meet = when => { at(X, HI, Z); f = foe('collector', X, HI, Z + 2.6); run(6); met = 0; P.hp = P.hpMax; f.begin('palm'); const T = f.dur; run(200, () => f.t > T * when || f.st !== 'wind'); tap('fire'); run(50); return { met, hurt: P.hpMax - P.hp, st: f.st }; }; let m = meet(.6); out.met = m.met; out.metHurt = m.hurt; m = meet(.05); out.early = m.met;
    // beaten and still flying, the next blow ends it: nobody is carried out of the town a punch at a time
    at(X, HI, Z); f = foe('clerk', X, HI, Z + 3); hits = []; let last = 0; run(900, i => { Cam.yaw = Math.atan2(f.c.x - P.cpos.x, f.c.z - P.cpos.z); Cam.dirs(); if (i % 9 < 3) keys({ fire: 1, _fire: i % 9 === 0 }); else keys(); return !f.alive; }); out.ends = hits.length; out.away = Math.hypot(f.c.x - X, f.c.z - Z);
    // the drawing that goes to ink: once a second at the most, and not at all with flashes off
    const ink = GB.FX.ink || (() => false); run(90); let n = 0; for (let i = 0; i < 60; i++) { if (ink(.05)) n++; tick(); } out.inks = n; run(90); GB.settings.flashes = false; out.inkOff = ink(.05) ? 1 : 0; GB.settings.flashes = true;
    // dust between him and the camera is cut away: as much of his red is seen as with none there
    const g = GB.R.renderer.getContext(), red = () => { GB.R.draw = draw; tick(); const w = g.drawingBufferWidth, h = g.drawingBufferHeight, d = new Uint8Array(w * h * 4); g.readPixels(0, 0, w, h, g.RGBA, g.UNSIGNED_BYTE, d); GB.R.draw = d2 => GB.emit('drawn', d2); let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i] > 90 && d[i] > d[i + 1] * 2 && d[i] > d[i + 2] * 1.8) n++; return n; };
    at(X, HI, Z); clean(); run(120); const none = red(); for (let i = 0; i < 40; i++) { const u = .15 + .8 * i / 40; GB.FX.puff(Cam.pos.x + (P.cpos.x - Cam.pos.x) * u, Cam.pos.y + (P.cpos.y - Cam.pos.y) * u, Cam.pos.z + (P.cpos.z - Cam.pos.z) * u, 1, { s0: 1.4, s1: 1.8, speed: .1, area: .8, life: 3, a: .9, fade: 0, drag: 0, grav: 0, wind: 0, col: [.95, .93, .9] }); } run(3); out.red = none; out.seen = red() / none;
    // down through a roof and standing in the hole: what is broken away is open ground, what still stands is a wall, and nobody is flung out through it
    { const H = GB.City.list.filter(b => !b.cells && b.nx >= 4 && b.nz >= 4)[0]; H.open(); for (let j = 0; j < H.ny; j++) for (const k of [1, 2]) for (const i of [1, 2]) H.cells[(j * H.nz + k) * H.nx + i] = 0;
      const hx = H.x + 6, hz = H.z + 6, walk = yaw => { at(hx, W.ground(hx, hz, H.y0 + 2).y, hz, yaw); P.setMode('ground'); let far = 0, was = P.pos.clone(); keys({ y: 1 }); run(90, () => { far = Math.max(far, Math.hypot(P.pos.x - was.x, P.pos.z - was.z)); was.copy(P.pos); return false; }); keys(); return far; };
      out.hole = 0; out.holeIn = 1; for (const yaw of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) { out.hole = Math.max(out.hole, walk(yaw)); const u = P.pos.x - H.x, v = P.pos.z - H.z; if (u < 4.3 || u > 11.7 || v < 4.3 || v > 11.7 || W.touch(P.cpos, .25, { x: 0, y: 0, z: 0, n: 0 }).n) out.holeIn = 0; }
      H.cells[H.nx * 0 + 1] = 0; walk(Math.PI); out.holeOut = H.z - P.pos.z; }
    return out;
  });
  const ok = (k, lo, hi, s) => { const v = r[k], t = v >= lo && v <= hi; if (!t) bad++; console.log(`${t ? 'ok  ' : 'BAD '} ${s}: ${(+v).toFixed(2)} (${lo} to ${hi})`); };
  ok('rush', 0, .45, 'somebody 32 m off, from the press to the blow (s)'); ok('rushAt', -1, 3.2, 'and he is there (m)'); ok('aside', 0, 0, 'he does not fly at somebody he is not looking at'); ok('wall', 0, 0, 'or through a building to get to them (bits broken)');
  ok('thrown', 2, 99, 'thrown at a building, he goes into it (bits broken)'); ok('sides', 1, 1, 'left and right turn them opposite ways'); ok('over', 1, 1, 'looking down, the big one comes over the top and drives them down');
  ok('met', 1, 1, 'a punch as their blow comes: the fists meet'); ok('metHurt', 0, 0, 'and it does not hurt him'); ok('early', 0, 0, 'too early, they do not');
  ok('ends', 1, 7, 'a clerk is gone after so many blows'); ok('away', 0, 260, 'and that far from where it began (m)'); ok('inks', 1, 1, 'the ink drawing, tried sixty times in a second'); ok('inkOff', 0, 0, 'with flashes off'); ok('red', 60, 1e6, 'his red in the picture (dots)'); ok('seen', .8, 1.3, 'and behind forty puffs of dust (of that)');
  ok('hole', .03, .4, 'standing in a hole broken through a building, the furthest he goes in one frame of walking (m)'); ok('holeIn', 1, 1, 'the walls round it stop him, all four'); ok('holeOut', .3, 99, 'and where one is broken away he walks out (m past it)');
  await b.close(); console.log(bad ? 'BAD: ' + bad : 'all ok'); process.exitCode = bad ? 1 : 0;
})();
