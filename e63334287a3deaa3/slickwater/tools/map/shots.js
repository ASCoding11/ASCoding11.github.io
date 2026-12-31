// Takes the small pictures of the famous places for the map's card, in the game itself: by day, from the side with the clearest view.
//   PART=0..5 OUT=/some/folder/ W=960 H=540 node tests/play.js tools/map/shots.js      then: python3 tools/map/shots.py /some/folder
const PARTS = 5, arg = await ev(() => new URLSearchParams(location.search).get('part') || '0'), only = arg.startsWith('k:') ? arg.slice(2) : '', part = +arg || 0;   // PART=k:flatiron,met takes only those
await ev(async () => { await __RP__.start('new'); if (RP.Run.cur) RP.Run.quit(); await RP.Atlas.load(); RP.settings.hud = 'off'; window.EYE = null;
  RP.Clock.set(15.8); RP.Clock.rate = 0; if (RP.Weather && RP.Weather.set) RP.Weather.set('clear', true);
  RP.sys.add('shots', { order: 99, frame: () => { if (!EYE) return; const c = RP.R.camera; c.clearViewOffset(); c.fov = EYE.fov; c.updateProjectionMatrix(); c.position.set(EYE.x, EYE.y, EYE.z); c.lookAt(EYE.tx, EYE.ty, EYE.tz); c.updateMatrixWorld(true); RP.G.player.actor.root.visible = false; } }); });
const L = await ev(() => RP.Atlas.places.filter(q => q.tier === 0 && !RP.Atlas.beyond(q.x, q.z) && q.z < 7000).map(q => q.key));
for (const key of only ? only.split(',') : L.filter((k, i) => i % PARTS === part)) {
  const r = await ev(async key => {
    EYE = null; const q = RP.Atlas.places.find(o => o.key === key), f = RP.Atlas.foot(q); await __RP__.go(f[0], f[1], 0); __RP__.sim(30);
    // [height, how wide, how high the eye is as a part of the height, from which side (0 south, a quarter turn east), how far off] by hand, where the city's own heights don't tell
    const TALL = { gallery: [20, 24, 0.5, Math.PI / 2, 60], chrysler: [319, 40, 0.72, Math.PI / 2, 330], empireState: [381, 60, 0.6], metLife: [246, 50, 0.4, 0, 300], rockefeller: [259, 60, 0.66], worldTrade: [541, 60, 0.5], woolworth: [241, 36, 0.7], haleMeridian: [220, 40, 0.6], hudsonYards: [387, 120, 0.45], unitedNations: [155, 90, 0.4], flatiron: [86, 30, 0.36], liberty: [93, 40, 0.6],
      washingtonArch: [23, 14, 0.2, Math.PI, 42], library: [24, 60, 0.7, Math.PI / 2, 75], grandCentral: [40, 50, 0.7], met: [30, 90, 1], naturalHistory: [33, 90, 1], stPatricks: [100, 40, 0.55, -0.75, 150], lincolnCenter: [27, 70, 1.3], guggenheim: [28, 30, 0.8], stockExchange: [40, 25, 0.5], federalHall: [22, 22, 0.8], cityHall: [30, 35, 1], garden: [46, 70, 1.1], oculus: [30, 55, 2.2, -2.4, 120], seaport: [18, 50, 1.4], intrepid: [40, 120, 0.8], chelseaPiers: [18, 90, 1.6, -Math.PI / 2, 150] };
    const C = RP.City, t = TALL[key], street = 'fsm'.includes(q.sort), H = t ? t[0] : street ? 16 : 10, wide = t ? t[1] : street ? 22 : 60, eye = t ? Math.max(4, H * t[2]) : street ? 9 : 46;
    let best = null; const hy = (x, z) => C.at(x, z) ? C.height(x, z) || 0 : 70; for (let i = 0; i < 24; i++) for (const k of [1.15, 1.5, 1.9]) {
      const a = t && t[3] != null ? t[3] : i * Math.PI / 12, d = t && t[4] || (wide + H * 0.72) * k, x = q.x + Math.sin(a) * d, z = q.z + Math.cos(a) * d, y = eye, own = hy(x, z); if (own > y - 2) continue; let clear = 0, n = 0;
      for (const ty of [0.3, 0.6, 0.9]) for (const side of [-0.5, 0, 0.5]) for (let s = 0.04; s < 1 - wide * 0.9 / d; s += 0.05) { const X = x + (q.x + Math.cos(a) * side * wide - x) * s, Z = z + (q.z - Math.sin(a) * side * wide - z) * s; n++; if (hy(X, Z) < y + (H * ty - y) * s) clear++; }
      const sun = Math.cos(a - 0.6) * 0.06, v = clear / Math.max(1, n) + sun - k * 0.05; if (!best || v > best.v) best = { v, x, y, z, d };
    }
    if (!best) return 'no view'; EYE = { x: best.x, y: best.y, z: best.z, tx: q.x, ty: H * 0.5, tz: q.z, fov: Math.min(70, Math.max(30, 2 * Math.atan(Math.max(H * 0.62, wide * 0.72) / best.d) * 180 / Math.PI)) }; return [Math.round(H), +best.v.toFixed(2), Math.round(best.d), Math.round(EYE.fov)];
  }, key);
  await ev(() => { __RP__.sim(20); }); await p.waitForTimeout(700); await ev(() => new Promise(r => requestAnimationFrame(() => { __RP__.step(2); requestAnimationFrame(r); }))); await p.addStyleTag({ content: '#hud,#touch,#hint{display:none!important}' }); await shot(key); log(key + ' ' + JSON.stringify(r));
}
