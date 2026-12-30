// The advertising on the roofs (js/city/boards.js): node tests/play.js tests/boards-check.js. There are frames and painted walls on the streets that have them, none in another's way, none on a
// mission's roof; a frame stands on its roof with free air before it; a tile that goes takes its boards along
await ev(async () => { await __RP__.start('new'); if (RP.Run && RP.Run.cur) RP.Run.quit(); });
for (const p of [[1300, 4400], [1900, 3900], [-1000, 500]]) {
  const r = await ev(async p => {
    await RP.Game.go({ x: p[0], y: 0.2, z: p[1], yaw: 0 }); for (let k = 0; k < 500 && (k < 80 || RP.Rooftops.busy); k++) { __RP__.sim(0.2); await new Promise(r => setTimeout(r, 12)); }
    const L = RP.Boards.list, H = (x, z) => RP.City.height(x, z), bad = []; let calls = 0; RP.R.scene.children.forEach(o => { if (o.material === RP.RoofAds.material() && o.visible) calls++; });
    const hand = b => { const t = RP.Rooftops.tiles[b.k]; return !!t && t.list.some(l => l[4] && Math.abs(l[2] - b.roof) < 0.02 && Math.hypot(l[0] - b.x, l[1] - b.z) < 140); };   // (a hand-made house isn't in the City's heights: some fill a block; its roof is the one rooftops.js read from its shell)
    L.forEach((b, i) => { L.forEach((c, j) => { if (j > i && Math.hypot(b.x - c.x, b.z - c.z) < 20) bad.push('close ' + [b.x | 0, b.z | 0]); }); const n = [Math.sin(b.yaw), Math.cos(b.yaw)]; if (H(b.x + n[0] * 6, b.z + n[1] * 6) > b.y + 1) bad.push('hidden ' + [b.x | 0, b.z | 0]); if (!b.wall && Math.abs(H(b.x - n[0] * 1.5, b.z - n[1] * 1.5) - b.roof) > 1.4 && !hand(b)) bad.push('off its roof ' + [b.x | 0, b.z | 0]); if (!RP.City.tiles[b.k]) bad.push('left behind'); });
    return { frames: L.filter(b => !b.wall).length, walls: L.filter(b => b.wall).length, bad, calls };
  }, p);
  // (by the tunnel three since the city was baked again, one of them within Low's reach)
  log(p.join(), JSON.stringify(r)); ok(p.join() + ': boards', p[0] === -1000 ? r.frames >= (process.env.Q === 'low' ? 1 : 3) : r.frames > 2 && r.frames + r.walls > 4); ok(p.join() + ': all of them well placed ' + r.bad.slice(0, 4).join(' | '), !r.bad.length); ok(p.join() + ': one draw call for the posters', r.calls === 1);
}
