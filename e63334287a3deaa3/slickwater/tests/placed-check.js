/* tests/placed-check.js (with tests/play.js): does everything in the scene stand where it should?
 * The scene doesn't place what never moves anew for each picture (js/render.js). Whoever moves such a thing by hand has to say so (matrixWorldNeedsUpdate); this finds who forgot:
 * it notes where every visible thing stands, has all of them placed again by force, and compares. On foot, driving, in rooms, at another place, by night. */
await ev(() => {
  window.placed = name => {
    const S = RP.R.scene, was = [], bad = []; S.updateMatrixWorld(); const walk = (o, path) => { if (!o.visible) return; was.push([o, o.matrixWorld.elements.slice(), path]); o.children.forEach(c => walk(c, path + ' > ' + (c.name || c.type))); }; S.children.forEach(c => walk(c, c.name || c.type));
    S.updateMatrixWorld(true); for (const [o, m, path] of was) { let d = 0; const e = o.matrixWorld.elements; for (let i = 0; i < 16; i++) d = Math.max(d, Math.abs(e[i] - m[i])); if (d > 0.01) bad.push(path + ' off by ' + d.toFixed(2)); }
    return [name, was.length, bad.length, bad.slice(0, 6)];
  };
});
const see = async (name, n = 40) => { await ev(async n => { for (let i = 0; i < n; i++) { __RP__.sim(4); __RP__.step(1 / 60); if (i % 4 === 0) await new Promise(f => setTimeout(f, 30)); } }, n); const [k, all, bad, list] = await ev(name => placed(name), name); ok(`${k}: ${all} things, ${bad} not where they should be`, !bad); list.forEach(l => log('   ' + l)); };
await ev(async () => { await __RP__.start('new'); if (RP.Run.cur) RP.Run.quit(); }); await see('at home');
await ev(async () => { await __RP__.go(1885, 3000, Math.PI); }); await see('Midtown');
await ev(() => { const p = RP.G.player.pos, v = RP.Vehicles.spawn('saloon', p.x + 3, p.z, Math.PI); RP.Vehicles.enter(RP.G.player, v); for (let i = 0; i < 40; i++) { v.vz = -14; __RP__.sim(2); } }); await see('in a car', 24);
await ev(async () => { await __RP__.go(6, 1240, 0); RP.Sky.setHour ? RP.Sky.setHour(23) : 0; }); await see('Times Square');
await ev(async () => { await __RP__.go(-300, 3164, 0); }); await see('the other side of town');
for (const id of (process.env.ONLY || 'diner,bank,museum').split(',')) {
  await ev(async id => { const r = RP.Rooms.all[id]; for (let i = 0; i < 400 && !r.set; i++) { __RP__.sim(6); await new Promise(f => setTimeout(f, 20)); } const a = r.at(0, 0, -7); await __RP__.go(a.x, a.z, r.yaw); for (let i = 0; i < 900 && r.st !== 'in'; i++) { __RP__.sim(6); await new Promise(f => setTimeout(f, 30)); } }, id);
  await see('outside ' + id, 16); await ev(async id => { const r = RP.Rooms.all[id], b = r.at(r.fronts[0].x, 0, Math.max(r.bbox.min.z, 0) + 2); RP.Player.place ? RP.Player.place(b.x, b.z, r.yaw, r.fl) : RP.G.player.pos.set(b.x, r.fl, b.z); }, id); await see('inside ' + id, 24);
}
await ev(async () => { await __RP__.go(172, 866, 3.14); const w = RP.Subway.way(RP.G.player.pos, 60); if (w) await RP.Subway.down(w); }); await see('the subway');
ok('no errors', (await ev(() => RP.sys.errors.length)) === 0);
