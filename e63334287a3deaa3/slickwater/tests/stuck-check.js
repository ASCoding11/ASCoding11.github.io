// A clumsy driver with City Patrol behind (node tests/play.js tests/stuck-check.js; N=6 tries): nose against a house, a moment of confusion, back, turn, away. They should mostly get off;
// somebody who just sits there should not
const N = +(process.env.N || 6);
await ev(async () => { await __RP__.start('new'); if (RP.Run.cur) RP.Run.quit(); RP.sys.list.filter(s => /^(crowd|crowdview|citysound|sound|gps|night)$/.test(s.name)).forEach(s => { s.off = true; }); window.B = 0; RP.on('busted', () => B++); RP.Game.go0 = RP.Game.go;
  window.TRY = async (x, z, wait, level) => {
    const G = RP.G, X = RP.Police, W = RP.W; X.clear(); while (X.cops.length) { const c = X.cops.pop(); c.gone = true; if (c.actor.rag) RP.Rag.release(c.actor); c.actor.dispose(); G.ents.splice(G.ents.indexOf(c), 1); } while (X.units.length) { const u = X.units.pop(); if (u.v) RP.Vehicles.remove(u.v); }
    RP.Game.go = RP.Game.go0; if (G.player.vehicle) RP.Vehicles.exit(G.player); G.player.locked = false; await __RP__.go(x, z, 0, { fresh: true }); for (let i = 0; i < 5; i++) { __RP__.step(20); await new Promise(r => setTimeout(r, 250)); } RP.Game.go = () => {}; const p = G.player, s = RP.Roads.snap(p.pos.x, p.pos.z); let v = RP.Vehicles.spawn('muscle', s.x, s.z, s.yaw + Math.PI / 2); RP.Vehicles.enter(p, v); RP._noDraw = true; RP._fakeMove = { x: 0, y: 0 }; const step = n => { for (let i = 0; i < n; i++) { p.hp = 100; if (v) v.hp = 100; __RP__.step(1); } };
    // forward till the nose is against something
    for (let i = 0; i < 60 * 6; i++) { RP._fakeMove = { x: 0, y: Math.abs(v.v) < 6 ? 1 : 0 }; step(1); if (i > 90 && Math.abs(v.v) < 0.3) break; } B = 0; X.report({ level, x: v.pos.x, z: v.pos.z, car: { kind: 'muscle' }, face: 1 }); let t0 = 0; RP._fakeMove = { x: 0, y: 0 };
    for (let i = 0; i < 60 * 60; i++) { step(1); if (X.units.some(u => u.v && Math.hypot(u.v.pos.x - v.pos.x, u.v.pos.z - v.pos.z) < 15)) { t0 = X.cops.length ? 0 : 1; break; } }   // (officers already at the door: not the case we want)
    if (!t0) return { none: 1 }; const a = v.pos.clone(), T0 = G.time; let out = 0, held = 0, wx = v.pos.x, wz = v.pos.z, wt = G.time, back = 1, till = wait + 2.4, dir = Math.random() < 0.5 ? 1 : -1, sw = 0;
    // back with the wheel turned, forward the other way round, and again when it does not move
    for (let i = 0; i < 60 * 22 && !B; i++) { const t = G.time - T0; if (wait > 90 || t < wait) RP._fakeMove = { x: 0, y: 0 }; else { if (t > till || G.time - wt > 1.1) { back = -back; till = t + (back > 0 ? 2.2 : 3.4); wt = G.time; sw++; } RP._fakeMove = { x: back > 0 ? dir : -dir, y: back > 0 ? -1 : 1 }; } step(1); if (Math.hypot(v.pos.x - wx, v.pos.z - wz) > 0.5) { wx = v.pos.x; wz = v.pos.z; wt = G.time; } out = Math.max(out, v.pos.distanceTo(a)); if (out > 30) break; }
    const r = { busted: B, t: +(G.time - T0).toFixed(1), away: +out.toFixed(0), turns: sw, cops: X.cops.length }; RP._fakeMove = { x: 0, y: 0 }; for (let i = 0; i < 40; i++) step(5); RP._noDraw = false; return r;
  }; });
const AT = [[980, -1700], [560, 620]], R = [];
for (let i = 0; i < N * 2 && R.length < N; i++) { const a = AT[i % AT.length], r = await ev(o => TRY(...o), [a[0], a[1], 0.8 + (i % 3) * 0.6, 2]); log('       ' + a + ' ' + JSON.stringify(r)); if (!r.none) R.push(r); }
const sat = await ev(() => TRY(980, -1700, 99, 2)); log('       sits there ' + JSON.stringify(sat)); const got = R.filter(r => r.busted).length;
log(`clumsy: ${R.length} tries, ${got} arrested`); ok('a clumsy driver mostly gets off', R.length >= Math.min(3, N) && got <= R.length * 0.3, got + ' of ' + R.length); ok('somebody who just sits there is arrested', sat.busted > 0 || sat.none, sat.t); const er = await ev(() => RP.sys.errors.slice(0, 3)); ok('no errors', !er.length, er.join(' | '));
