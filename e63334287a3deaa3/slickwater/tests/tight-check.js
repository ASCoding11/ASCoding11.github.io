// The camera in narrow places (node tests/play.js tests/tight-check.js; KIND=shed,awning,canopy,escape,doorway,truck,wall AT="x,z" V=1 SHOT=1): under scaffolds and awnings, on fire escapes, in doorways,
// beside a truck. Eight ways round, looking down, level and up. Measured on the picture itself, drawn with you and without: how much of it you fill (nothing: something stands before you; a lot: your back is all there is)
const KINDS = (process.env.KIND || 'shed,awning,canopy,escape,doorway,truck,wall').split(','), AT = (process.env.AT || '-360,2900;600,2600').split(';').map(s => s.split(',').map(Number)), rows = [];
await ev(async () => {
  await __RP__.start('new'); if (RP.Run.cur) RP.Run.quit(); RP.sys.list.filter(s => /^(people|traffic|crowd|crowdview|citysound|sound|night)$/.test(s.name)).forEach(s => { s.off = true; }); RP._noDraw = true; document.querySelectorAll('body > *:not(canvas)').forEach(e => { if (!e.querySelector('canvas') && e.tagName !== 'SCRIPT') e.style.visibility = 'hidden'; });
  const cv = document.createElement('canvas'); cv.width = 96; cv.height = 60; const g = cv.getContext('2d', { willReadFrequently: true }), grab = () => { RP.R.draw(0); g.drawImage(RP.R.renderer.domElement, 0, 0, 96, 60); return g.getImageData(0, 0, 96, 60).data; };
  window.fill = () => { const r = RP.G.player.actor.root, v = r.visible; const a = grab().slice(); r.visible = false; const b = grab(); r.visible = v; let n = 0; for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 14) n++; return n / 5760; };
  window.places = (kind, x, z) => {
    const W = RP.W, L = [], P = RP.Pool, st = (X, Z, y, yaw) => { const h = W.ground(X, Z, y + 0.3).y; if (Math.abs(h - y) < 0.35 && !W.blocked(X, h + 0.05, Z, 0.3, 1.7)) L.push([X, h, Z, yaw]); };
    if (kind === 'shed' || kind === 'canopy') { const id = P.id[kind]; P.near(x, z, 120, (s, i, d) => { const a = s.a, w = i * 10; if (a[w + 7] !== id) return; const u = Math.cos(a[w + 3]), v = Math.sin(a[w + 3]), lx = kind === 'shed' ? 1.5 : 0, lz = kind === 'shed' ? 1.3 : 1.8; st(a[w] + u * lx + v * lz, a[w + 2] - v * lx + u * lz, 0.15, a[w + 3]); }); }
    if (kind === 'awning') for (const k in RP.Shops.sets) { const t = RP.Shops.sets[k], a = t.signs; if (!a || Math.abs(t.x - x) > 200 || Math.abs(t.z - z) > 200) continue; for (let i = 0; i < a.length; i += 20) if (a[i + 7] > 1.5 && Math.hypot(a[i] - x, a[i + 2] - z) < 120) st(a[i] + Math.sin(a[i + 3]) * 0.6, a[i + 2] + Math.cos(a[i + 3]) * 0.6, 0.15, a[i + 3]); }
    if (kind === 'escape') RP.Escape.list.forEach(e => { const y = e.Y[1]; if (Math.hypot(e.x - x, e.z - z) < 40) L.push([e.x + e.N.x * 0.55, y, e.z + e.N.z * 0.55, Math.atan2(e.N.x, e.N.z)]); });
    if (kind === 'truck') RP.W.near(x, z, 90, []).slice(0, W.nearN).forEach(b => { if (b.kind === 'car' && b.y1 - b.y0 > 1.7) { const c = Math.cos(b.yaw), s = Math.sin(b.yaw); for (const q of [1, -1]) st(b.x + c * (b.hx + 0.45) * q, b.z - s * (b.hx + 0.45) * q, 0.15, b.yaw); } });
    if (kind === 'wall' || kind === 'doorway') for (let q = 0; q < 4000 && L.length < 12; q++) { const X = x + Math.random() * 120 - 60, Z = z + Math.random() * 120 - 60; if (W.blocked(X, 0.2, Z, 0.32, 1.7) || RP.City.kind(X, Z) !== 1) continue; let n = 0; for (let k = 0; k < 8; k++) if (W.ray(X, 1.4, Z, Math.sin(k * Math.PI / 4), 0, Math.cos(k * Math.PI / 4), 0.95, { noWater: true, skip: b => b.y1 - b.y0 < 2 })) n++; if (kind === 'wall' ? n === 3 : n >= 4) st(X, Z, 0.15, 0); }
    return L;
  };
});
for (const kind of KINDS) for (const [x, z] of AT) {
  const r = await ev(async ([kind, x, z]) => {
    const R = __RP__, W = RP.W, C = RP.Cam; await R.go(x, z, 0); await new Promise(r => setTimeout(r, 1500)); R.step(60); const p = RP.G.player, L = places(kind, x, z), out = { n: L.length, views: 0, hidden: [], full: [], wall: [] }; L.sort((a, b) => Math.hypot(a[0] - x, a[2] - z) - Math.hypot(b[0] - x, b[2] - z));
    for (const q of [L[0], L[L.length >> 1]].filter(Boolean).slice(0, L.length > 1 ? 2 : 1)) for (let k = 0; k < 8; k++) for (const pit of [-0.55, -0.1, 0.35]) {
      p.pos.set(q[0], q[1], q[2]); p.vel.set(0, 0, 0); p.speed = 0; p.fallStart = q[1]; RP.Player.setState(p, 'move'); C.yaw = q[3] + k * Math.PI / 4; C.pitch = pit; p.yaw = C.yaw; R.step(24); C.yaw = q[3] + k * Math.PI / 4; C.pitch = pit; R.step(1);
      const c = RP.R.camera.position, f = C.tooClose ? -1 : fill(), v = [+q[0].toFixed(1), +q[1].toFixed(1), +q[2].toFixed(1), +C.yaw.toFixed(2), pit, +(f * 100).toFixed(1), +c.distanceTo(p.actor.head(new THREE.Vector3())).toFixed(2)]; out.views++;
      if (W.blocked(c.x, c.y - 0.05, c.z, 0.1, 0.1)) out.wall.push(v); if (f >= 0 && f < 0.012) out.hidden.push(v); if (f > 0.33) out.full.push(v); if (f < 0) out.close = (out.close || 0) + 1;
    }
    return out;
  }, [kind, x, z]);
  rows.push([kind, r]); log(kind.padEnd(8) + ' at ' + x + ',' + z + ': ' + r.n + ' places, ' + r.views + ' views; you hidden ' + r.hidden.length + ', filling the picture ' + r.full.length + ', camera in a wall ' + r.wall.length + ', so close you are left out ' + (r.close || 0));
  if (process.env.V) for (const k of ['hidden', 'full', 'wall']) if (r[k].length) log('   ' + k + ' ' + JSON.stringify(r[k].slice(0, 5)));
  if (process.env.SHOT) { let n = 0; for (const v of [...r.hidden.slice(0, 2), ...r.full.slice(0, 2), ...r.wall.slice(0, 1)]) { await ev(v => { const p = RP.G.player, C = RP.Cam; p.pos.set(v[0], v[1], v[2]); p.fallStart = v[1]; p.yaw = C.yaw = v[3]; C.pitch = v[4]; __RP__.step(24); C.yaw = v[3]; C.pitch = v[4]; RP._noDraw = false; __RP__.step(1); RP._noDraw = true; }, v); await shot('t_' + kind + x + '_' + n++); } }
}
const sum = k => rows.reduce((a, r) => a + r[1][k].length, 0), all = rows.reduce((a, r) => a + r[1].views, 0); log(all + ' views: hidden ' + sum('hidden') + ', filling ' + sum('full') + ', in a wall ' + sum('wall'));
ok('the camera is never inside a wall', !sum('wall')); ok('you are in the picture', sum('hidden') <= all * 0.02, sum('hidden')); ok('and never all of it', !sum('full'), sum('full')); const er = await ev(() => RP.sys.errors.slice(0, 3)); ok('no errors', !er.length, er.join(' | '));
