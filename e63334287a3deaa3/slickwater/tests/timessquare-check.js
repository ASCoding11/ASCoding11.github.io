// Times Square (node tests/play.js tests/timessquare-check.js; Q=low|medium|high, LANG=es, TOUCH=1, SPOTS=square,42 for some of the places):
// stands in its places by day and by night; the sheets of the adverts load, every screen has something to show, the headlines follow the story,
// the shapes and the draw calls stay within what MANHATTAN.md allows, the script of the screens stays cheap, you can walk there
const Q = process.env.Q || 'medium', SPOTS = { square: [-20, -88, 0], south: [4, 75, 180], '44': [-140, 73, 90], '42': [-60, 236, 90], eighth: [-268, 236, 150] }, want = (process.env.SPOTS || 'square,south,44,42,eighth').split(',');
await ev(() => __RP__.start('new')); await ev(() => { if (RP.Run.cur) RP.Run.quit(); });
const a = await ev(() => { const S = RP.Screens, M = RP.ScreenMap, L = RP.Landmarks, bad = []; S.list.forEach(s => { if (s.kind === 2 && !s.at) bad.push(s.o.s); if ((s.kind === 0 || s.kind === 7) && !(s.ads && s.ads.length)) bad.push('no adverts'); if (!(s.w > 0 && s.h > 0)) bad.push('flat ' + s.kind); });
  const ids = new Set(Object.keys(RP.missions.list)), unknown = ids.size ? S.NEWS.filter(n => n[0] && !ids.has(n[0])).map(n => n[0]) : ['no list of missions'], es = document.documentElement.lang === 'es' || localStorage.getItem('backroom:lang') === 'es' ? S.NEWS.filter(n => RP.t(n[1]) === n[1]).length : 0;
  return { n: S.list.length, tris: S.tris, ads: M.ads.length, bad, unknown, es, big: L.list.filter(o => o.tris > 4000).map(o => o.id + ' ' + o.tris), land: L.tris }; });
log(JSON.stringify(a)); ok('every screen has something to show', !a.bad.length); ok('headlines belong to missions', !a.unknown.length); ok('headlines are translated', !a.es); ok('screens under 12k triangles', a.tris < 12000);
// what a mission may ask of the screens, the light they report, and the red steps (climbed at a run; the railing at the top holds)
if (want.includes('square')) {
  await ev(async () => { RP.Clock.set(21.5); RP.Weather.set('clear', 0); await __RP__.go(-20, -88, 0); __RP__.sim(30); }); await p.waitForFunction(() => { __RP__.step(1); return RP.Screens.U.uHas.value === 1; }, null, { timeout: 60000 });
  const l = await ev(() => { __RP__.sim(40); const l = RP.Screens.lights; return { n: l.length, ok: l.every(q => [q.x, q.y, q.z, q.nx, q.nz, q.w, q.h, q.r, q.g, q.b].every(Number.isFinite) && Math.max(q.r, q.g, q.b) > 0.01 && Math.max(q.r, q.g, q.b) < 4 && Math.abs(Math.hypot(q.nx, q.nz) - 1) < 0.02), first: l[0] }; }); log(JSON.stringify(l)); ok('the big screens report their light', l.n > 8 && l.n <= 32 && l.ok);
  await ev(() => { RP.Screens.say('BIG GOLDEN BIRD SEEN LEAVING UPTOWN', 3); RP.Screens.show('MARA, LOOK UP', 3); __RP__.sim(70); }); await shot('ts_say');
  const u = await ev(() => { const S = RP.Screens, on = S.U.uShow.value.y; __RP__.sim(200); const off = S.U.uShow.value.y; S.news('ONE MORE'); const n = S.last(); S.show('goat', 1); __RP__.sim(30); const id = S.U.uShow.value.x; S.show(null); __RP__.sim(60); return { on, off, n, goat: RP.ScreenMap.ads[id] && RP.ScreenMap.ads[id].id, end: S.U.uShow.value.y }; }); log(JSON.stringify(u)); ok('words and pictures of a mission come and go', u.on === 1 && u.off === 0 && u.n === 'ONE MORE' && u.goat === 'goat' && u.end === 0);
  const c = await ev(async () => { await __RP__.go(-24, -134, Math.PI); const q = RP.G.player; __RP__.sim(20); RP.Cam.yaw = Math.PI; __RP__.press('sprint', true); __RP__.move(0, 1); __RP__.sim(210); const o = { y: q.pos.y, z: q.pos.z }; RP.Cam.yaw = Math.PI / 2; __RP__.sim(80); __RP__.press('sprint', false); __RP__.move(0, 0); __RP__.sim(10); return Object.assign(o, { x2: q.pos.x, y2: q.pos.y, z2: q.pos.z }); }); log(JSON.stringify(c)); ok('climbs the red steps', c.y > 4); ok('the railings hold', c.y2 > 4 && c.z2 > -156 && c.x2 < -14);
}
for (const n of want) for (const h of [14, 22]) {
  const [x, z, yaw] = SPOTS[n], busy = n === 'square' || n === 'eighth';   // (the two fullest places may cost a little more)
  // (count only once the city has stopped arriving: tiles come a few at a time, and a half-built view passes too easily)
  await ev(async ([x, z, yaw]) => { await __RP__.go(x, z, yaw * Math.PI / 180); }, [x, z, yaw]);
  let miss = 1; for (let k = 0; k < 90 && miss; k++) { miss = await ev(() => { __RP__.sim(10); return RP.City.missing; }); if (miss) await p.waitForTimeout(400); } ok(n + ' ' + h + ': the city has arrived', !miss);
  const r = await ev(async ([x, z, yaw, h]) => { const R = __RP__; RP.Clock.set(h); RP.Weather.set('clear', 0); await R.go(x, z, yaw * Math.PI / 180); R.sim(30); const S = RP.Screens, p = RP.G.player, x0 = p.pos.x, z0 = p.pos.z; R.move(0, 1); R.sim(60); R.move(0, 0); R.step(2);
    const st = R.state(); return { walked: +Math.hypot(p.pos.x - x0, p.pos.z - z0).toFixed(2), calls: st.calls, tris: st.tris, pos: st.pos }; }, [x, z, yaw, h]);
  log(n, h, JSON.stringify(r)); ok(n + ' ' + h + ': draw calls and triangles', r.calls < (busy ? 310 : 300) && r.tris < (Q === 'high' ? 2e6 : busy ? 1e6 : 9e5)); ok(n + ' ' + h + ': you can walk', r.walked > 0.5); await shot('ts_' + Q + (process.env.LANG === 'es' ? '_es' : '') + (process.env.TOUCH ? '_t' : '') + '_' + n + '_' + h);
}
