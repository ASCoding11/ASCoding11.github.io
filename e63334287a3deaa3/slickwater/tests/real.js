// The game as a player sees it: traffic, people, weather, the small map. OUT=<prefix> Q=high W=1280 H=720 SPOTS="…;…" node tests/play.js tests/real.js, each spot in words as in tests/spot.js,
//   name: 7 Av & W 46 St, up, right, 12, 3 @ 15          (@ the hour)     or in numbers    name: x, z, yaw, pitch @ 15    (yaw in the game's own radians: 0 looks downtown, 1.57 east)
// (26 seconds of the city's life go by at each spot without a picture, then the last frames are drawn)
const { execFileSync } = await import('child_process'), spots = (process.env.SPOTS || '').split(';').map(s => s.trim()).filter(Boolean).map(s => {
  const i = s.indexOf(':'), [r, h] = s.slice(i + 1).split('@'), hour = h == null ? 15 : +h; let a;
  if (r.includes('&')) { a = JSON.parse(execFileSync('node', ['tests/spot.js', r.trim()]).toString().match(/\[[^\]]*\]/)[0]); a = [a[0], a[2], Math.PI - a[3] * Math.PI / 180, a[4] * Math.PI / 180]; } else a = r.split(',').map(Number);
  return { n: s.slice(0, i), x: a[0], z: a[1], yaw: a[2], pitch: a[3] || 0, hour };
});
await ev(async () => { await __RP__.start('new'); if (RP.Run.cur) RP.Run.quit(); if (RP.Events) RP.Events.off = true; });
for (const s of spots) {
  const t = Date.now(), r = await ev(async s => {
    RP.Clock.day = 3; RP.Clock.set(s.hour); await __RP__.go(s.x, s.z, s.yaw); RP._noDraw = true; for (let i = 0; i < 52; i++) { __RP__.step(30); await new Promise(f => setTimeout(f, 30)); }
    const look = () => { RP.Cam.yaw = s.yaw; RP.Cam.pitch = s.pitch; RP.G.player.yaw = s.yaw; }; look(); __RP__.step(20); look(); RP._noDraw = false; for (let i = 0; i < 3; i++) { __RP__.step(1); await new Promise(f => setTimeout(f, 60)); }
    const q = RP.G.player.pos, st = RP.R.stats; return { at: [q.x, q.y, q.z].map(v => +v.toFixed(1)), cars: RP.Traffic.cars.length, peds: RP.Peds.list.length, calls: st.calls, tris: st.tris };
  }, s);
  await shot(s.n); log(s.n, JSON.stringify(r), ((Date.now() - t) / 1000).toFixed(0) + ' s');
}
