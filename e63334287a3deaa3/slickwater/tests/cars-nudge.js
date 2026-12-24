// A nudge and a knock (Q=low node tests/play.js tests/cars-nudge.js): you drive into the back or the side of a car in traffic at 4 to 40 km/h. Below about 12 km/h nobody gets out: a hoot or a shout, and
// they are ready to drive on within two seconds. Above that some do get out, and the cars behind them go round.
await ev(async () => { await __RP__.start('new'); if (RP.Run.cur) RP.Run.quit(); RP.Clock.set(13); await __RP__.go(-552, -500, 0); __RP__.sim(120); });
const r = await ev(() => { const V = RP.Vehicles, G = RP.G, s = RP.Roads.snap(-552, -500, 0, 60), me = V.spawn('saloon', s.x, s.z, s.yaw), out = []; me.keep = true; V.enter(G.player, me); G.player.takeDamage = () => {}; let tries = 0; const c0 = v => Math.hypot(v.pos.x - me.pos.x, v.pos.z - me.pos.z);
  const run = n => { RP._noDraw = true; for (let i = 0; i < n; i++) __RP__.step(1); RP._noDraw = false; }, clear = (x, z, no) => !V.list.some(v => v !== me && v !== no && Math.hypot(v.pos.x - x, v.pos.z - z) < 5);
  for (const kmh of [4, 7, 10, 12, 20, 40]) for (const side of [0, 1]) for (let k = 0; k < 5 && tries < 900; k++) { tries++;
    const L = V.list.filter(v => { const t = v.traffic; if (!t || t.st || t.p.kind || t.angry || v.siren || v.type === 'bus' || c0(v) > 140 || t.fear > 0 || side && (t.p.of < 2 || v.v > 1.5)) return false; const S = Math.sin(v.yaw), C = Math.cos(v.yaw), a = side ? 4.4 : 0, b = side ? 0 : -6.4; return clear(v.pos.x + S * b + C * a, v.pos.z + C * b - S * a, v); }), c = L[tries % Math.max(1, L.length)];
    if (!c) { run(30); k--; continue; } const t = c.traffic, S = Math.sin(c.yaw), C = Math.cos(c.yaw), sp = kmh / 3.6, hp0 = c.hp; V.mend(me);
    if (side) V.place(me, c.pos.x + C * 4.4, c.pos.y, c.pos.z - S * 4.4, c.yaw - Math.PI / 2, sp); else V.place(me, c.pos.x - S * (me.ty.len / 2 + c.ty.len / 2 + 0.7), c.pos.y, c.pos.z - C * (me.ty.len / 2 + c.ty.len / 2 + 0.7), c.yaw, c.v + sp);
    const q = { kmh, side, dv: 0, out: false, back: null, hurt: 0 }; let hit = null; const f0 = [Math.sin(me.yaw), Math.cos(me.yaw)];
    for (let i = 0; i < 540; i++) { if (hit == null && i < 90) { const u = kmh / 3.6 + (side ? 0 : t.sp || 0); me.vx = f0[0] * u; me.vz = f0[1] * u; } else me.vx = me.vz = 0;
      run(1); if (hit == null && t.hurtT > G.time) { hit = i; q.dv = +t.upset.toFixed(1); } if (hit != null) { if (t.st === 2 || t.man) q.out = true; if (q.back == null && i > hit + 3 && t.st === 0 && c.traffic) q.back = +((i - hit) / 60).toFixed(1); if (c.left > G.time - 9) q.left = true; if (!V.list.includes(c)) break; } }
    q.hurt = +(hp0 - c.hp).toFixed(1); if (hit == null) { k--; continue; } out.push(q); if (t.man) run(300); }
  return out; });
for (const a of [4, 7, 10, 12, 20, 40]) for (const s of [0, 1]) { const g = r.filter(q => q.kmh === a && q.side === s); log(a + ' km/h ' + (s ? 'side' : 'back') + ': ' + g.map(q => `dv${q.dv} hurt${q.hurt} ${q.left ? 'LEFT ' : q.out ? 'OUT ' : ''}back ${q.back}`).join(' | ')); }
const low = r.filter(q => q.kmh <= 12), hi = r.filter(q => q.kmh === 40);
ok('below 12 km/h nobody gets out (' + low.length + ' nudges)', low.length > 30 && !low.some(q => q.out || q.left)); ok('and they are ready to go on within two seconds', low.every(q => q.back != null && q.back <= 2));
ok('real damage brings some of them out ' + hi.filter(q => q.out || q.left).length + ' of ' + hi.length, hi.some(q => q.out || q.left));
