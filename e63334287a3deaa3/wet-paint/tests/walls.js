// Wet Paint: nobody walks out of the museum. Many short, jerky walks from every part of the floor (js/map.js, move()), at the sizes of the smallest and the
// biggest body: none may end inside a wall or furniture, in the void outside, or on the far side of either, and from where it ends the body can still move.
//   python3 -m http.server 8123 (repo root), then NODE_PATH=$(npm root -g) node e63334287a3deaa3/wet-paint/tests/walls.js [walks, 60000]
const { chromium } = require('playwright'), BASE = process.env.BASE || 'http://localhost:8123', N = +process.argv[2] || 60000;
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage({ viewport: { width: 400, height: 240 } }); let bad = 0;
  await p.addInitScript(() => { window.requestAnimationFrame = () => 0; }); await p.goto(BASE + '/e63334287a3deaa3/wet-paint/', { timeout: 120000 }); await p.waitForFunction(() => window.WP && WP.museum, null, { polling: 100, timeout: 120000 });
  for (const [R, seed] of [[0.3, 7], [0.42, 99]]) {
    const o = await p.evaluate(([R, seed, N]) => {
      const A = WP.MAP, free = [], out = { R, walks: N, wall: 0, outside: 0, through: 0, stuck: 0, where: {} }; let s = seed; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, id = (x, z) => { const q = A.at(x, z); return q ? q.id : ''; };
      const room = (x, z) => { for (let a = 0; a < 6.28; a += 0.39) if (A.blocked(x + Math.sin(a) * (R - 0.02), z + Math.cos(a) * (R - 0.02))) return false; return true; };
      const cross = (a, c) => { const n = Math.ceil(Math.hypot(a.x - c.x, a.z - c.z) / 0.05); for (let k = 1; k < n; k++) if (A.blocked(a.x + (c.x - a.x) * k / n, a.z + (c.z - a.z) * k / n)) return true; return false; };
      for (let j = 0; j < A.D; j++) for (let i = 0; i < A.W; i++) { const x = A.x0 + (i + 0.5) * A.CELL, z = A.z0 + (j + 0.5) * A.CELL; if (id(x, z) && !A.blocked(x, z) && room(x, z)) free.push([x, z]); }
      // only the floor that can be walked to from the entrance hall (there are sealed gaps behind some furniture)
      const key = (i, j) => j * A.W + i, cell = new Map(free.map(f => [key(Math.floor((f[0] - A.x0) / A.CELL), Math.floor((f[1] - A.z0) / A.CELL)), f])), hall = free.filter(f => id(f[0], f[1]) === 'hall')[0], todo = [key(Math.floor((hall[0] - A.x0) / A.CELL), Math.floor((hall[1] - A.z0) / A.CELL))], got = new Set(todo);
      while (todo.length) { const c = todo.pop(); [c - 1, c + 1, c - A.W, c + A.W].forEach(n => { if (cell.has(n) && !got.has(n)) { got.add(n); todo.push(n); } }); }
      out.sealed = free.length - got.size; free.length = 0; got.forEach(c => free.push(cell.get(c)));
      for (let r = 0; r < N; r++) {
        const f = free[Math.floor(rnd() * free.length)], q = { x: f[0], z: f[1] }; let a = rnd() * 6.28, why = '', was;
        for (let k = 0; k < 60 && !why; k++) {      // running, with uneven frames, sudden turns and people pushing
          if (rnd() < 0.25) a = rnd() * 6.28; const v = 3.3 * (1 / 60 + rnd() * 0.04); was = { x: q.x, z: q.z }; A.move(q, Math.sin(a) * v, Math.cos(a) * v, R); if (rnd() < 0.2) { const c = rnd() * 6.28; A.move(q, Math.sin(c) * 0.15, Math.cos(c) * 0.15, R); }
          why = A.blocked(q.x, q.z) ? 'wall' : !id(q.x, q.z) ? 'outside' : cross(was, q) ? 'through' : '';
        }
        if (!why) { let far = 0; for (let k = 0; k < 16; k++) { const e = { x: q.x, z: q.z }; for (let n = 0; n < 12; n++) A.move(e, Math.sin(k * 0.3927) * 0.05, Math.cos(k * 0.3927) * 0.05, R); far = Math.max(far, Math.hypot(e.x - q.x, e.z - q.z)); } if (far < 0.3) why = 'stuck'; }
        if (why) { out[why]++; const w = why + ' ' + id(was.x, was.z) + ' ' + Math.round(was.x) + ',' + Math.round(was.z); out.where[w] = (out.where[w] || 0) + 1; }
      }
      out.floor = free.length; return out;
    }, [R, seed, N]);
    const n = o.wall + o.outside + o.through + o.stuck; bad += n; console.log(n ? 'FAIL' : 'ok', JSON.stringify(o));
  }
  await b.close(); process.exit(bad ? 1 : 0);
})();
