// Fire escapes (node tests/play.js tests/escape-check.js; AT=x,z;x,z PICS=1): up the drop ladder, the stairs and the roof ladder, onto the roof and all the way back, with the real controls
const AT = (process.env.AT || '700,2700;500,2250;-300,-4600').split(';').map(s => s.split(',').map(Number)), PER = +(process.env.PER || 2), PICS = !!process.env.PICS;
await ev(async () => { await __RP__.start('new'); if (RP.Run.cur) RP.Run.quit(); RP.sys.list.filter(s => /^(people|traffic|crowd|crowdview|citysound|sound|gps|night)$/.test(s.name)).forEach(s => { s.off = true; });
  RP._noDraw = true; window.C = {}; const R = __RP__, W = RP.W, E = RP.Escape;
  // hold a direction in the world for up to n steps, until fn says so
  C.go = (tx, tz, n, fn, run) => { const p = RP.G.player; for (let i = 0; i < n; i++) { if (fn && fn(p)) break; const dx = tx - p.pos.x, dz = tz - p.pos.z; if (!fn && Math.hypot(dx, dz) < 0.12) { R.move(0, 0); return i + 1; } RP.Cam.yaw = Math.atan2(dx, dz); R.move(0, 1); R.step(1); } R.move(0, 0); return 0; };
  C.stick = (y, n, fn) => { const p = RP.G.player; for (let i = 0; i < n; i++) { R.move(0, y); R.step(1); if (fn(p)) { R.move(0, 0); return i + 1; } } R.move(0, 0); return 0; };
  C.press = k => { R.press(k, true); R.step(1); R.press(k, false); R.step(2); };
  C.at = (e, u, o) => E.at(e, u, o, 0, new THREE.Vector3());
  C.here = () => { const p = RP.G.player; return [p.state, +p.pos.x.toFixed(1), +p.pos.y.toFixed(2), +p.pos.z.toFixed(1)]; };
});
let done = 0, tried = 0; const all = [];
for (const [x, z] of AT) {
  const keys = await ev(async a => { await __RP__.go(a[0], a[1], 0); let l = []; for (let k = 0; k < 6 && !l.length; k++) { __RP__.step(20); await new Promise(r => setTimeout(r, 400)); const by = [], P = RP.Pool, f = P.id.fe2; P.near(a[0], a[1], 95, (s, i) => { const n = s.a.length / s.n; if (s.a[i * n + 7] === f) by.push([s.a[i * n], s.a[i * n + 2], s.a[i * n + 3]]); }); l = by; } return l; }, [x, z]);
  if (!keys.length) log('none near ' + x + ',' + z);
  for (const k of keys.slice(0, PER)) {
    tried++; const r = await ev(async k => {
      const R = __RP__, E = RP.Escape, o = { log: [] }, p0 = [k[0] + Math.sin(k[2]) * 2.4, k[1] + Math.cos(k[2]) * 2.4]; await R.go(p0[0], p0[1], k[2] + Math.PI); await new Promise(r => setTimeout(r, 300)); R.step(70);
      const e = E.list.find(e => Math.hypot(e.x - k[0], e.z - k[1]) < 0.5); if (!e) { o.log.push('not found ' + E.list.length); return o; } window.EE = e; const p = RP.G.player, d = C.at(e, e.down.u, e.down.o + 0.36);
      C.go(d.x, d.z, 240); o.log.push(['foot', C.here()]); o.prompt = RP.Use.best && RP.Use.best.id; C.press('jump'); o.log.push(['grab', C.here()]); if (p.state !== 'ladder') return o; C.stick(1, 60, () => false); o.on = 1; return o;
    }, k);
    if (r.on && PICS) { await ev(() => { RP.Cam.yaw = EE.yaw + 2.4; RP.Cam.pitch = 0.05; __RP__.step(40); RP._noDraw = false; __RP__.step(3); }); await shot('esc' + tried + 'a'); await ev(() => { RP._noDraw = true; }); }
    const up = r.on && await ev(async () => {
      const e = EE, p = RP.G.player, o = { log: [], ok: false }, s = e.s, R = __RP__; if (!C.stick(1, 400, p => p.state === 'move')) { o.log.push(['no landing', C.here()]); return o; } o.log.push(['landing', C.here()]);
      for (let i = 0; i < e.Y.length - 1; i++) {
        const l = C.at(e, -1.72 * s, 0.84 * s), l1 = C.at(e, -1.72 * s, 0.34 * s), t = C.at(e, 1.72 * s, 0.34 * s), t1 = C.at(e, 1.72 * s, 0.84 * s); const a = C.go(l.x, l.z, 300), b = C.go(l1.x, l1.z, 90), c = C.go(t.x, t.z, 400), d = C.go(t1.x, t1.z, 90); if (Math.abs(p.pos.y - e.Y[i + 1]) > 0.15) { o.log.push(['stairs ' + i, a, b, c, d, C.here(), e.Y[i + 1]]); return o; } if (i === 0) o.pic = 1;
      }
      o.log.push(['top floor', C.here()]); const f = C.at(e, e.up.u, 0.5 * s); C.go(f.x, f.z, 120); C.press('jump'); if (p.state !== 'ladder') { o.log.push(['no roof ladder', C.here()]); return o; } C.stick(1, 60, () => false); o.on = 1; return o;
    });
    if (up && up.on && PICS) { await ev(() => { RP.Cam.yaw = EE.yaw + 2.4; RP.Cam.pitch = 0; __RP__.step(40); RP._noDraw = false; __RP__.step(3); }); await shot('esc' + tried + 'b'); await ev(() => { RP._noDraw = true; }); }
    const roof = up && up.on && await ev(async () => {
      const e = EE, p = RP.G.player, o = { log: [] }; C.stick(1, 500, p => p.state === 'move'); o.log.push(['roof edge', C.here(), +e.edge.toFixed(2), !!e.cor, !!e.mesh]); if (Math.abs(p.pos.y - e.edge) > 0.4 && Math.abs(p.pos.y - e.roof) > 0.4) return o; const i = C.at(e, e.up.u, -3); C.go(i.x, i.z, 200); o.log.push(['roof', C.here()]); if (Math.abs(p.pos.y - e.roof) > 0.4) return o; o.up = 1;
      const b = C.at(e, e.up.u, -0.5); C.go(b.x, b.z, 200); C.press('jump'); o.log.push(['over', C.here()]); if (p.state !== 'ladder') return o; o.on = 1; __RP__.step(60); return o;
    });
    if (roof && roof.on && PICS) { await ev(() => { RP.Cam.yaw = EE.yaw + 2.4; RP.Cam.pitch = -0.2; __RP__.step(20); RP._noDraw = false; __RP__.step(3); }); await shot('esc' + tried + 'c'); await ev(() => { RP._noDraw = true; }); }
    const down = roof && roof.on && await ev(async () => {
      const e = EE, p = RP.G.player, s = e.s, o = { log: [] }; if (!C.stick(-1, 500, p => p.state === 'move')) { o.log.push(['stuck', C.here()]); return o; } o.log.push(['down on top', C.here()]);
      for (let i = e.Y.length - 1; i > 0; i--) { const t1 = C.at(e, 1.72 * s, 0.84 * s), t = C.at(e, 1.72 * s, 0.34 * s), l1 = C.at(e, -1.72 * s, 0.34 * s), l = C.at(e, -1.72 * s, 0.84 * s); const a = C.go(t1.x, t1.z, 200), b = C.go(t.x, t.z, 90), c = C.go(l1.x, l1.z, 400), d = C.go(l.x, l.z, 90); if (Math.abs(p.pos.y - e.Y[i - 1]) > 0.15) { o.log.push(['stairs down ' + i, a, b, c, d, C.here(), e.Y[i - 1]]); return o; } }
      const r = C.at(e, e.down.u, 0.7 * s); C.go(r.x, r.z, 120); C.press('jump'); o.log.push(['last ladder', C.here()]); if (p.state !== 'ladder') return o; C.stick(-1, 400, p => p.state !== 'ladder'); __RP__.step(60); o.log.push(['street', C.here(), p.hp]); o.ok = p.state === 'move' && p.pos.y < e.Y[0] - 2.5 && p.hp > 95; return o;
    });
    const good = !!(down && down.ok); if (good) done++; all.push((good ? 'ok   ' : 'NO   ') + k.map(v => v.toFixed(1)) + ' ' + JSON.stringify([r.prompt].concat(r.log, up ? up.log : [], roof ? roof.log : [], down ? down.log : [])));
    log(all[all.length - 1]);
  }
}
ok('up to the roof and back down at every fire escape', done === tried && tried > 0, done + ' of ' + tried); const er = await ev(() => RP.sys.errors.slice(0, 3)); ok('no errors', !er.length, er.join(' | '));
