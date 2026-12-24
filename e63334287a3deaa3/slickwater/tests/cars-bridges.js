// A car from the street onto each roadway of the four bridges, out to the closure over the river, round there and back to the street, with keys held as a hand holds them.
//   PORT=… node tests/play.js tests/cars-bridges.js      (some ten minutes; ONE=part of a name for one road; pictures bridge_*)
// Says for each: how far it came, how long the turn took, knocks, and whether it ever left the road (fell, or stood still for good).
const names = await ev(async () => {
  const G = RP.G, M = RP.M; await __RP__.start('new'); if (RP.Run.cur) RP.Run.quit(); RP.Events.off = true; RP.Clock.set(13); RP._noDraw = true;
  const W = [], LO = (e, f, s0, s1, lift) => { const o = [], q = {}; for (let s = s0; s <= s1; s += 6) { RP.Roads.at(e, s, f, q); o.push([q.x, q.y + (lift ? lift(s) : 0), q.z]); } return o; };
  const START = { brooklyn: [[1040, 5140], [1033, 5162], [1027, 5185], [1030, 5204], [1044, 5217]], manhattan: [[1440, 4479], [1470, 4481], [1492, 4488]], williamsburg: [[2085, 3924], [2140, 3924]], queensboro: [[1440, -1212], [1490, -1213]] };
  RP.Roads.cuts.forEach(c => { const D = RP.Bridges.list.find(w => w.e === c.e), st = D.d.style, A = RP.Bridges.AT[st], end = c.s - 19;
    A.ways.forEach(w => { if (w[3]) return; const up = w[2] === 'up', mid = (w[0] + w[1]) / 2, wide = w[1] - w[0] > 9, f = up && !(D.feet && mid) && st !== 'manhattan' ? null : 1; let a;
      if (up) { const F = (D.feet || []).find(q => /road/.test(q[0]) && (mid > 0) === /south/.test(q[0])); if (!F) { W.push({ name: st + ' ' + w.join(' '), none: true }); return; } a = []; for (let s = 1; s < F[1].len; s += 5) a.push(F[1].p(F[1].at(s), 0)); a = a.concat(LO(c.e, mid, A.up + 5, end, s => RP.Bridges.lift(st, s))); }
      else a = START[st].map(p => [p[0], 0, p[1]]).concat(LO(c.e, wide ? mid ? mid - 2 * Math.sign(mid) : 2 : mid, 22, end));
      const b = (up ? a.slice() : START[st].map(p => [p[0], 0, p[1]]).concat(LO(c.e, wide ? mid ? mid - 2 * Math.sign(mid) : -2 : mid, 22, end - 16))).reverse(); W.push({ name: st + ' ' + w.join(' '), out: a, back: b, c }); }); });
  window.B = { W, keys: {} };
  const key = (c, on) => { if (!!B.keys[c] === !!on) return; B.keys[c] = on; window.dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { code: c, key: c.slice(-1).toLowerCase(), bubbles: true })); };
  B.go = async i => { const w = W[i], p = w.out[0], q = w.out[1]; for (const c in B.keys) key(c, false); if (B.v) { RP.Vehicles.exit && RP.Vehicles.exit(G.player); B.v.keep = false; RP.Vehicles.remove(B.v); } await __RP__.go(p[0], p[2], 0); __RP__.sim(60); await new Promise(r => setTimeout(r, 1500)); __RP__.sim(30);
    const v = B.v = RP.Vehicles.spawn('saloon', p[0], p[2], Math.atan2(q[0] - p[0], q[2] - p[2]), null, p[1] + 0.3); v.keep = true; RP.Vehicles.enter(G.player, v); RP.Cam.yaw = v.yaw; Object.assign(B, { P: w.out, i: 1, leg: 0, t: 0, m: 0, still: 0, back: 0, backs: 0, hp: v.hp, hits: 0, off: 0, offAt: null, turn: 0, far: 0, who: '' }); };
  B.step = () => { const v = B.v, x = v.pos.x, z = v.pos.z, sp = Math.hypot(v.vx, v.vz), P = B.P;
    while (B.i < P.length - 1 && (Math.hypot(P[B.i][0] - x, P[B.i][2] - z) < 5 || (P[B.i][0] - x) * (P[B.i + 1][0] - P[B.i][0]) + (P[B.i][2] - z) * (P[B.i + 1][2] - P[B.i][2]) < 0)) B.i++;
    if (B.i >= P.length - 1 && Math.hypot(P[B.i][0] - x, P[B.i][2] - z) < 8) { if (B.leg) return 'done'; B.leg = 1; B.P = B.W[B.k].back; B.i = B.P === undefined ? 0 : B.P.reduce((b, p, j) => Math.hypot(p[0] - x, p[2] - z) > 9 && Math.hypot(p[0] - x, p[2] - z) < Math.hypot(B.P[b][0] - x, B.P[b][2] - z) ? j : b, 0); if (Math.hypot(B.P[B.i][0] - x, B.P[B.i][2] - z) < 9) B.i++; B.turn = B.t; B.turned = 0; return 'end'; }
    const j = Math.min(P.length - 1, B.i + Math.floor(sp / 9)), a = P[j], w = M.wrap(Math.atan2(a[0] - x, a[2] - z) - v.yaw), k = Math.min(P.length - 1, B.i + 5), left = B.leg ? 99 : (P.length - 1 - B.i) * 6;
    if (B.leg && !B.turned && Math.abs(w) < 0.4) { B.turned = B.t - B.turn; } const bend = Math.abs(M.wrap(Math.atan2(P[k][0] - x, P[k][2] - z) - v.yaw)); let want = Math.min(17, bend > 0.5 ? 6 : bend > 0.2 ? 10 : 17, 4 + left * 0.35), st = -M.clamp(w * 2.2, -1, 1), th;
    if (Math.abs(w) > 1.2) want = 3; B.still = sp < 0.4 ? B.still + 1 / 60 : 0; if (B.still > 1 && B.back <= 0) { B.backs++; B.back = B.backs % 4 ? 1.7 : 4; B.still = 0; const n = RP.Vehicles.list.filter(o => o !== v).map(o => [Math.hypot(o.pos.x - x, o.pos.z - z), o.type]).sort((a, b) => a[0] - b[0])[0]; B.who = n && n[0] < 9 ? n[1] : 'nothing'; }
    th = want > sp + 0.3 ? 1 : want < sp - 1 ? -1 : 0; if (B.back > 0) { B.back -= 1 / 60; th = -1; st = B.backs % 4 ? -st : 0; if (sp > 3) th = 0; }
    key('KeyA', st < -0.2); key('KeyD', st > 0.2); key('KeyW', th > 0); key('KeyS', th < 0); RP._noDraw = true; __RP__.step(1); B.t += 1 / 60; B.m += sp / 60; if (B.hp - v.hp > 0.05) { B.hits++; B.hp = v.hp; }
    let d = 1e9, y = 0; for (let n = Math.max(0, B.i - 3); n < Math.min(P.length, B.i + 3); n++) { const e = Math.hypot(P[n][0] - x, P[n][2] - z); if (e < d) { d = e; y = P[n][1]; } } if (Math.abs(v.pos.y - y) > 2 && !B.offAt) B.offAt = [Math.round(x), +v.pos.y.toFixed(1), Math.round(z), +y.toFixed(1)];
    if (!B.leg) B.far = B.m; return B.backs > 14 ? 'stuck' : v.dead ? 'dead' : ''; };
  return W.map(w => w.name + (w.none ? ' (no foot)' : ''));
});
const pic = async n => { await ev(() => { RP._noDraw = false; __RP__.step(3); }); await shot('bridge_' + n).catch(() => 0); await ev(() => { RP._noDraw = true; }); };
for (let i = 0; i < names.length; i++) {
  if (process.env.ONE && !process.env.ONE.split(';').some(o => names[i].includes(o)) || /no foot/.test(names[i])) { log('left out:', names[i]); continue; } const id = names[i].replace(/[^a-z0-9]+/gi, '_'); await ev(i => { B.k = i; return B.go(i); }, i);
  let why = '', mid = 0; for (let t = 0; t < 420 && !why; t++) { const r = await ev(async () => { let r = ''; for (let n = 0; n < 60 && !r; n++) r = B.step(); await new Promise(f => setTimeout(f, 8)); return { r, m: B.m, leg: B.leg, turned: B.turned }; }); if (r.r === 'end') await pic(id + '_end'); else if (r.r) why = r.r; if (!mid && r.m > 330) { mid = 1; await pic(id + '_up'); } if (t === 5) await pic(id + '_foot'); if (mid === 1 && r.turned) { mid = 2; await pic(id + '_back'); } }
  const r = await ev(() => ({ far: Math.round(B.far), t: Math.round(B.t), turn: +(B.turned || 0).toFixed(1), backs: B.backs, by: B.who, hits: B.hits, lost: Math.round(100 - B.v.hp), off: B.offAt, at: [Math.round(B.v.pos.x), +B.v.pos.y.toFixed(1), Math.round(B.v.pos.z)] })); await pic(id + '_last'); ok(names[i] + ': out to the closure, round and back. ' + (why || 'time up') + ' ' + JSON.stringify(r), why === 'done' && !r.off && r.lost < 45)   /* (its hands are clumsy: it clips the steel when it turns) */;
}
