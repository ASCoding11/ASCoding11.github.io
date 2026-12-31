// Hiding in a shop: two officers are looking for you, you stand behind the counter and stay there. One of them has to come in through the door, up to you.
//   Q=low W=480 H=270 node tests/play.js tests/police-inside.js        (ONLY=bank for one place)
const PLACES = { jewel: ['clerk', 2.1, -2.2], bank: ['clerk', 0, -4], tavern0: ['clerk', 0, -3], pharmacy0: ['clerk', 0, -3] };
const ids = (process.env.ONLY || Object.keys(PLACES).join(' ')).split(/[ ,]+/), step = n => ev(n => { RP._noDraw = true; try { __RP__.step(n); } finally { RP._noDraw = false; } }, n);
await ev(async () => { await __RP__.start('new'); if (RP.Run.cur) RP.Run.quit(); const p = RP.G.player; if (p.vehicle) RP.Vehicles.exit(p); });
for (const id of ids) {
  const [spot, x, z] = PLACES[id];
  await ev(async ([id, x, z]) => { const r = RP.Rooms.all[id], q = r.at(x, 0, z); await RP.Game.go({ x: q.x, z: q.z, yaw: r.yaw || 0 }); RP.Clock.set(13); }, [id, x, z]);
  for (let i = 0; i < 400; i++) { await step(2); if (await ev(id => RP.Rooms.all[id].st, id) === 'in') break; await p.waitForTimeout(50); }
  const there = await ev(([id, spot]) => { const r = RP.Rooms.all[id], c = r.points[spot]; if (r.st !== 'in' || !c) return r.st; const p = RP.G.player; p.pos.set(c.x, c.y, c.z); RP.Police.report({ level: 2, x: c.x, z: c.z }); return true; }, [id, spot]);
  ok(id + ' is there', there === true); if (there !== true) { log(id, there); continue; }
  let near = 99, inside = false, got = false, t = 0;
  for (; t < 90 && !got; t++) {
    const s = await ev(id => {
      const P = RP.Police, p = RP.G.player, r = RP.Rooms.all[id], x0 = p.pos.x, z0 = p.pos.z; let near = 99, inside = false, gone = false; RP._noDraw = true;
      try { for (let k = 0; k < 6 && !gone; k++) {
        if (P.level) { P.level = 2; P.hid = 0; }                                 // they neither give up nor draw their guns
        __RP__.step(10); if (Math.hypot(p.pos.x - x0, p.pos.z - z0) > 6) { gone = true; break; }
        for (const c of P.cops) { if (!c.pos) continue; near = Math.min(near, Math.hypot(c.pos.x - p.pos.x, c.pos.z - p.pos.z)); if (r.has(c.pos.x, c.pos.z, c.pos.y + 0.5) && r.loc(c.pos.x, c.pos.z).z > 0.6) inside = true; }
      } } finally { RP._noDraw = false; }
      return { near, inside, gone, level: P.level };
    }, id);
    near = Math.min(near, s.near); inside = inside || s.inside; got = s.gone || near < 1.4; if (!s.level) break;
  }
  log(id, 'nearest', near.toFixed(1), 'm after', t, 's', inside ? 'inside' : 'never inside');
  ok(id + ': an officer comes in', inside); ok(id + ': up to you behind the counter', got);
  await ev(() => { RP.Police.clear(); }); await step(300);
}
