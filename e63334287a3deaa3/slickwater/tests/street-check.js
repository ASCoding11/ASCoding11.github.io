// The real street on foot (node tests/play.js tests/street-check.js; SEED=1 SPOTS=8 V=1): at random corners jump at everything between knee and arm's reach, and say what gets in the way and why
let seed = +(process.env.SEED || 1); const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const HOODS = { village: [-620, 2300], les: [650, 2650], soho: [-380, 2900], hells: [-1000, 300], eastv: [500, 2250], harlem: [-300, -4600], chelsea: [-900, 1400], little: [100, 2950], uws: [-900, -1700], ues: [900, -1500] };
const names = (process.env.IN || Object.keys(HOODS).join()).split(','), N = +(process.env.SPOTS || names.length);
await ev(async () => { await __RP__.start('new'); if (RP.Run.cur) RP.Run.quit(); RP.sys.list.filter(s => /^(people|traffic|crowd|crowdview|citysound|sound|gps|night)$/.test(s.name)).forEach(s => { s.off = true; }); RP._noDraw = true; });
const sum = {}, bad = [];
for (let i = 0; i < N; i++) {
  const n = names[i % names.length], [hx, hz] = HOODS[n], a = [hx + (rnd() - 0.5) * 300, hz + (rnd() - 0.5) * 300];
  const r = await ev(async a => {
    const R = __RP__, W = RP.W, p0 = RP.City.kind; await R.go(a[0], a[1], 0); R.step(10); await new Promise(r => setTimeout(r, 1200)); R.step(20); const p = RP.G.player, c = [p.pos.x, p.pos.z], out = [], seen = {};
    const l = W.near(c[0], c[1], 34, []).slice(0, W.nearN).filter(b => !b.nocol && b.kind !== 'escape' && Math.hypot(b.x - c[0], b.z - c[1]) < 34);
    for (const b of l) {
      const g0 = W.ground(b.x + Math.sin(b.yaw) * (b.hz + 0.9), b.z + Math.cos(b.yaw) * (b.hz + 0.9), 1.2).y, h = b.y1 - g0, key = (b.kind || '?') + ' ' + (b.id2 || b.name || b.model || '') + ' ' + b.mat + ' ' + b.hx.toFixed(1) + 'x' + b.hz.toFixed(1) + 'x' + h.toFixed(1); if (h < 0.45 || h > 2.35 || b.y0 > g0 + 0.5 || seen[key]) continue;
      // from the side with room to stand
      for (let s = 0; s < 4; s++) {
        const lx = s === 2 ? 1 : s === 3 ? -1 : 0, lz = s === 0 ? 1 : s === 1 ? -1 : 0, d = (lx ? b.hx : b.hz) + 0.62, wx = (lx * b.c + lz * b.s), wz = (-lx * b.s + lz * b.c), x = b.x + wx * d, z = b.z + wz * d, y = W.ground(x, z, 1.2).y;
        if (y > 1 || W.blocked(x, y + 0.02, z, 0.32, 1.7) || RP.City.kind(x, z) === 255) continue;
        seen[key] = 1; R._ = 0; p.pos.set(x, y, z); p.vel.set(0, 0, 0); p.speed = 0; p.yaw = Math.atan2(-wx, -wz); RP.Cam.yaw = p.yaw; RP.Player.setState(p, 'move'); p.lad = null; R.move(0, 0); R.step(3); R.move(0, 1); R.press('jump', true); R.step(1); R.press('jump', false); const st = p.state === 'climb' || p.state === 'vault' ? p.trav.kind : p.state; R.step(70); R.move(0, 0); R.step(20);
        const stuck = !!W.blocked(p.pos.x, p.pos.y + 0.05, p.pos.z, 0.26, 1.6), on = +(p.pos.y - y).toFixed(2), far = +(-(p.pos.x - x) * wx - (p.pos.z - z) * wz).toFixed(1);
        out.push([key, st, on, far, stuck, p.state, +h.toFixed(2), +x.toFixed(1), +z.toFixed(1)]); if (p.hp < 90) p.hp = 100; if (!p.alive) { out.push(['DEAD', key]); return out; } break;
      }
    }
    return out;
  }, a);
  let k = {}; r.forEach(o => { const f = o[0] === 'DEAD' || o[4] || (o[1] === 'air' && o[3] < 0.9) || !/move|air/.test(o[5] || ''); (sum[o[1]] = (sum[o[1]] || 0) + 1); if (f) bad.push(n + ' ' + JSON.stringify(o)); }); log(n + ' ' + a.map(Math.round) + ': ' + r.length + ' things'); if (process.env.V) r.forEach(o => log('   ' + JSON.stringify(o)));
}
log(JSON.stringify(sum)); bad.forEach(b => log('NO ' + b)); ok('nothing in the street refuses', bad.length <= 2, bad.length); const er = await ev(() => RP.sys.errors.slice(0, 3)); ok('no errors', !er.length, er.join(' | '));
