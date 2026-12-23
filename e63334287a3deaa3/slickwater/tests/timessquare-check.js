// Times Square (node tests/play.js tests/timessquare-check.js; Q=low|medium|high, LANG=es, TOUCH=1, SPOTS=square,42 for some of the places):
// stands in its places by day and by night; the sheets of the adverts load, every screen has something to show, the headlines follow the story,
// the shapes and the draw calls stay within what MANHATTAN.md allows, the script of the screens stays cheap, you can walk there
const Q = process.env.Q || 'medium', SPOTS = { square: [-20, -88, 0], south: [4, 75, 180], '44': [-140, 73, 90], '42': [-60, 236, 90], eighth: [-268, 236, 150] }, want = (process.env.SPOTS || 'square,south,44,42,eighth').split(',');
await ev(() => __RP__.start('new')); await ev(() => { if (RP.Run.cur) RP.Run.quit(); });
const a = await ev(() => { const S = RP.Screens, M = RP.ScreenMap, L = RP.Landmarks, bad = []; S.list.forEach(s => { if (s.kind === 2 && !s.at) bad.push(s.o.s); if ((s.kind === 0 || s.kind === 7) && !(s.ads && s.ads.length)) bad.push('no adverts'); if (!(s.w > 0 && s.h > 0)) bad.push('flat ' + s.kind); });
  const ids = new Set(Object.keys(RP.missions.list).concat(Object.values(RP.missions.list).map(m => m && m.id))), unknown = ids.size ? S.NEWS.filter(n => n[0] && !ids.has(n[0])).map(n => n[0]) : ['no list of missions'], es = document.documentElement.lang === 'es' || localStorage.getItem('backroom:lang') === 'es' ? S.NEWS.filter(n => RP.t(n[1]) === n[1]).length : 0;
  return { n: S.list.length, tris: S.tris, ads: M.ads.length, bad, unknown, es, big: L.list.filter(o => o.tris > 4000).map(o => o.id + ' ' + o.tris), land: L.tris }; });
log(JSON.stringify(a)); const lim = await ev(() => [Object.keys(RP.Landmarks.S).length, RP.Landmarks.list.length]); log('styles and landmarks of the whole city, each at most 256:', lim.join(' ')); ok('styles fit their table (past 256 the last ones wear other walls)', lim[0] <= 256); ok('landmarks fit their table', lim[1] <= 256); ok('every screen has something to show', !a.bad.length); ok('headlines belong to missions', !a.unknown.length); ok('headlines are translated', !a.es); ok('screens under 12k triangles', a.tris < 12000);
for (const n of want) for (const h of [14, 22]) {
  const [x, z, yaw] = SPOTS[n];
  const r = await ev(async ([x, z, yaw, h]) => { const R = __RP__; RP.Clock.set(h); RP.Weather.set('clear', 0); await R.go(x, z, yaw * Math.PI / 180); R.sim(30); const S = RP.Screens, p = RP.G.player, x0 = p.pos.x, z0 = p.pos.z; R.move(0, 1); R.sim(60); R.move(0, 0); R.step(2);
    const st = R.state(); return { walked: +Math.hypot(p.pos.x - x0, p.pos.z - z0).toFixed(2), calls: st.calls, tris: st.tris, pos: st.pos }; }, [x, z, yaw, h]);
  log(n, h, JSON.stringify(r)); ok(n + ' ' + h + ': draw calls and triangles', r.calls < 300 && r.tris < (Q === 'high' ? 2e6 : 9e5)); ok(n + ' ' + h + ': you can walk', r.walked > 0.5); await shot('ts_' + Q + (process.env.LANG === 'es' ? '_es' : '') + (process.env.TOUCH ? '_t' : '') + '_' + n + '_' + h);
}
