// The full map (js/map.js). From the repo root: NODE_PATH=$(npm root -g) node e63334287a3deaa3/blacktie/tests/map-check.js [desktop|upright|side]
// Opens and shuts it every way there is, checks that the game waits, that only guards you have seen are on it, where you, the goal and the
// way out are drawn, and that nothing covers anything else, in English and Spanish. SHOTS=<folder> keeps pictures.
const { ok, page, run } = require('./lib');
const wait = ms => new Promise(r => setTimeout(r, ms));
async function check(b, name, size) {
  const p = await page(b, size), st = () => p.evaluate(() => { const s = document.querySelector('.screen:not([hidden])'); return { scr: s ? s.id : null, paused: RP.G.paused, t: RP.G.time }; });
  await p.evaluate(() => { RP._noDraw = true; }); const step = n => p.evaluate(n => __RP__.step(n, 1 / 60), n), key = async k => { await p.keyboard.down(k); await step(2); await p.keyboard.up(k); await step(2); };
  const start = id => p.evaluate(id => { __RP__.start(id); __RP__.step(30, 1 / 60); }, id);
  const shot = async n => { if (process.env.SHOTS) await p.screenshot({ path: process.env.SHOTS + '/map-' + name + '-' + n + '.png', timeout: 120000 }); };
  await start('villa'); let s, t0;
  // ---- in and out
  if (size.touch) {
    const box = await p.evaluate(() => { const a = document.getElementById('tMap').getBoundingClientRect(), m = document.getElementById('minimap').getBoundingClientRect(); return [a.left - m.left, a.top - m.top, a.width - m.width]; }); ok(box.every(v => Math.abs(v) < 1.5), name + ': the button lies over the small map', box);
    await p.evaluate(() => { RP._noDraw = false; __RP__.step(1); RP._noDraw = true; }); await shot('hud'); await p.tap('#tMap'); await wait(80); s = await st(); ok(s.scr === 'map' && s.paused, name + ': a tap on the small map opens it', s); t0 = s.t; await step(30); ok((await st()).t === t0, name + ': the game waits');
    await p.tap('#mapBack'); await wait(80); s = await st(); ok(s.scr === null && !s.paused, name + ': Close shuts it', s); await step(10); ok((await st()).t > t0, name + ': and the game goes on');
  } else {
    for (const out of ['m', 'Escape', 'p', 'click']) {
      await key('m'); s = await st(); ok(s.scr === 'map' && s.paused, 'M opens it', [out, s]); t0 = s.t; await step(30); ok((await st()).t === t0, 'the game waits');
      if (out === 'click') { await p.click('#mapBack'); await wait(50); } else await key(out); s = await st(); ok(s.scr === null && !s.paused, out + ' shuts it', s);
    }
    await key('Escape'); await key('m'); ok((await st()).scr === 'map', 'M in the pause menu opens it'); await key('Escape'); s = await st(); ok(s.scr === 'pause' && s.paused, 'and Esc goes back there', s); await key('Escape'); ok((await st()).scr === null, 'then on with the game');
  }
  await p.evaluate(() => RP.emit('wantPause')); await p.evaluate(() => document.getElementById('pMap').click()); ok((await st()).scr === 'map', name + ': Map in the pause menu'); await p.evaluate(() => document.getElementById('mapBack').click()); s = await st(); ok(s.scr === 'pause' && s.paused, name + ': Close goes back to the pause menu', s); await p.evaluate(() => document.getElementById('pResume').click());
  // ---- guards: none before you have seen one, then only that one, where you last saw it
  const r = await p.evaluate(() => {
    const G = RP.G, cam = RP.R.camera, L = G.guards.filter(g => g.alive), out = {}, open = () => { __RP__.press('map', true); __RP__.step(1); __RP__.press('map', false); __RP__.step(1); return RP.Map.guards; };
    L.forEach(g => { g.known = null; }); out.none = open(); open(); L.forEach(g => { g.known = null; });
    const g = L[0], look = (dx, dz) => { cam.position.set(g.pos.x + dx, g.pos.y + 1.6, g.pos.z + dz); }, face = s => { cam.lookAt(cam.position.x + (g.pos.x - cam.position.x) * s, cam.position.y, cam.position.z + (g.pos.z - cam.position.z) * s); cam.updateMatrixWorld(); RP.Map.watch(1); };
    const D = [[4, 0], [-4, 0], [0, 4], [0, -4]].find(d => RP.W.los(g.pos.x + d[0], g.pos.y + 1.6, g.pos.z + d[1], g.pos.x, g.pos.y + 1.5, g.pos.z)); out.clear = !!D;
    look(...D); face(-1); out.back = !!g.known; face(1); out.front = !!g.known; const x = g.known && g.known.x; L.forEach(q => { if (q !== g) q.known = null; }); g.pos.x += 9; out.kept = !!x && g.known.x === x;
    const wall = L.find(q => q !== g); out.shown = null; if (wall) { let hid = null; for (let a = 0; a < 40 && !hid; a++) { const px = wall.pos.x + Math.cos(a) * (8 + a), pz = wall.pos.z + Math.sin(a) * (8 + a); if (!RP.W.los(px, wall.pos.y + 1.6, pz, wall.pos.x, wall.pos.y + 1.5, wall.pos.z)) hid = [px, pz]; } if (hid) { wall.known = null; cam.position.set(hid[0], wall.pos.y + 1.6, hid[1]); cam.lookAt(wall.pos.x, wall.pos.y + 1.5, wall.pos.z); cam.updateMatrixWorld(); RP.Map.watch(1); out.wall = !!wall.known; } }
    L.forEach(q => { if (q !== g) q.known = null; }); RP.Map.watch = () => {}; out.one = open(); return out;
  });
  ok(r.none === 0, name + ': no guards on it until you have seen one', r); ok(r.clear && !r.back && r.front && r.kept, name + ': seen in front of you, not behind; it stays where you saw it', r); ok(r.wall === false, name + ': not through a wall', r); ok(r.one === 1, name + ': then just that one', r);
  // ---- what is drawn, and whether it fits: each mission, both languages
  for (const l of ['en', 'es']) for (const id of ['villa', 'piazza', 'chase', 'tail', 'door', 'free', 'job-high']) {
    await p.evaluate(l => BackRoomLang.set(l), l); await start(id); await p.evaluate(() => { RP.G.guards.slice(0, 5).forEach((g, i) => { g.known = { x: g.pos.x, z: g.pos.z, t: i < 2 ? 1e9 : -9 }; }); __RP__.press('map', true); __RP__.step(1); __RP__.press('map', false); }); await wait(60);
    const q = await p.evaluate(() => {
      const at = RP.Map.at, R = id => { const r = document.getElementById(id).getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom, id]; }, box = ['mapTop', 'mapKey', 'mapZoom'].map(R), out = [], W = innerWidth, H = innerHeight, div = document.querySelector('#mapTop > div').getBoundingClientRect(), bk = R('mapBack');
      const hit = (a, b) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];
      box.concat([bk]).forEach(a => { if (a[0] < 0 || a[1] < 0 || a[2] > W || a[3] > H) out.push('off the screen: ' + a[4]); }); if (hit(box[0], box[2]) || hit(box[1], box[2]) || hit(box[0], box[1]) || div.right > bk[0]) out.push('panels overlap');
      document.querySelectorAll('#mapKey span:not([hidden]), #mapGoal, #mapTop h2, #mapBack').forEach(e => { if (e.scrollWidth > e.clientWidth + 1) out.push('cut: ' + e.textContent); });
      for (const k of ['you', 'goal']) if (at[k]) { const [x, y] = at[k]; if (x < 5 || y < 5 || x > W - 5 || y > H - 5) out.push(k + ' is off the map'); box.forEach(b => { if (x > b[0] && x < b[2] && y > b[1] && y < b[3]) out.push(k + ' is under ' + b[4]); }); }
      return { out, at, labels: RP.Map.labels, goal: document.getElementById('mapGoal').textContent, way: !document.getElementById('mapOut').hidden, objective: !!RP.G.objPos };
    });
    ok(!q.out.length, [name, l, id].join(' ') + ': everything fits', q.out); ok(!!q.at.goal === q.objective && q.goal.length > 4 && q.way === /villa|chase/.test(id), [name, l, id].join(' ') + ': the goal and the way out', q); if (l === 'es' || id === 'villa') await shot(id + '-' + l);
    if (l === 'en' && id === 'villa') { const e = await p.evaluate(() => { const m = document.getElementById('mapLess'), out = []; const mm = RP.map.minimap, P = RP.G.player.pos; for (let i = 0; i < 12; i++) m.click(); for (let i = 0; i < 40; i++) dispatchEvent(new KeyboardEvent('keydown', { code: 'ArrowLeft' })); const at = RP.Map.at, left = at.you[0] - (P.x - mm.x0) * at.s; document.getElementById('mapYou').click(); return left; }); ok(e < 1, name + ': never past the edge of the world', e); }
    if (id === 'villa') { ok(q.labels.includes(l === 'en' ? 'Way out' : 'Salida') || q.labels.length > 1, name + ': places are named', q.labels); for (let i = 0; i < 4; i++) await p.evaluate(() => document.getElementById('mapIn').click()); const z = await p.evaluate(() => { const p0 = RP.Map.at; return p0.s; }); ok(z > q.at.s * 2, name + ': zooms in', [q.at.s, z]); await p.evaluate(() => document.getElementById('mapYou').click()); ok(Math.abs(await p.evaluate(() => RP.Map.at.s) - q.at.s) < 1e-6, name + ': and back to you'); }
    await p.evaluate(() => document.getElementById('mapBack').click()); await step(2);
  }
  // the rooms of the villa, close to
  await p.evaluate(() => BackRoomLang.set('en')); await start('villa'); await p.evaluate(() => { RP.G.player.pos.set(-166, 24, 30); RP.G.objPos.set(-178, 24, 20.2); __RP__.press('map', true); __RP__.step(1); __RP__.press('map', false); RP.Map.zoom(3); }); await shot('rooms'); const lab = await p.evaluate(() => RP.Map.labels); ok(lab.includes('Study'), name + ': the study is named close to', lab);
}
run({ desktop: b => check(b, 'desktop', { w: 1366, h: 768 }), upright: b => check(b, 'upright', { w: 390, h: 844, touch: true }), side: b => check(b, 'side', { w: 844, h: 390, touch: true }) });
