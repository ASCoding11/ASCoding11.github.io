// The game as a player sees it: traffic, people, weather, the small map. SPOTS="name:x,z,yaw,pitch,hour;…" OUT=<prefix> Q=high W=1280 H=720 node tests/play.js tests/real.js   (yaw in the game's own radians: 0 looks downtown, 1.57 east)
const spots = (process.env.SPOTS || '').split(';').filter(Boolean).map(s => { const [n, r] = s.split(':'), [x, z, yaw, pitch, hour] = r.split(',').map(Number); return { n, x, z, yaw, pitch: pitch || 0, hour: hour == null || isNaN(hour) ? 15 : hour }; });
await ev(async () => { await __RP__.start('new'); if (RP.Run.cur) RP.Run.quit(); RP.Events && (RP.Events.off = true); const P = WebGL2RenderingContext.prototype; window._no = false; for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) { const d = P[k]; P[k] = function () { if (!window._no) return d.apply(this, arguments); }; } });
for (const s of spots) {
  const t = Date.now(), r = await ev(async s => {
    RP.Clock.day = 3; RP.Clock.set(s.hour); await __RP__.go(s.x, s.z, s.yaw); window._no = true; for (let i = 0; i < 26; i++) { __RP__.step(60); await new Promise(f => setTimeout(f, 40)); }
    RP.Cam.yaw = s.yaw; RP.Cam.pitch = s.pitch; RP.G.player.yaw = s.yaw; window._no = false; for (let i = 0; i < 6; i++) { __RP__.step(1); await new Promise(f => setTimeout(f, 60)); }
    const q = RP.G.player.pos; return { at: [q.x, q.y, q.z].map(v => +v.toFixed(1)), cars: RP.Traffic.cars.length, peds: RP.Peds.list.length, calls: RP.R.renderer.info.render.calls };
  }, s);
  await shot(s.n); log(s.n, JSON.stringify(r), ((Date.now() - t) / 1000).toFixed(0) + ' s');
}
