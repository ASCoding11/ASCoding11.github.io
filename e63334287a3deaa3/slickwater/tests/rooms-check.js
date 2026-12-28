/*
 * Walks into every room (or those named) the way a player would and checks that it works:  node tests/rooms-check.js [garage diner ...]
 * Needs a web server on the repo's root (python3 -m http.server 8971). For each room: it comes in with no error, its front wall opens, the way in
 * from the street is clear once its door is open and shut when it is not, every point can be stood at (or is out of reach on purpose), nobody
 * can walk out through a wall, whoever is after you finds a way to every place you can walk to, and everything is taken away again on leaving.
 */
const { chromium } = require('playwright'), names = process.argv.slice(2);
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 320, height: 180 } }), errs = []; let bad = 0;
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text().slice(0, 600)); }); p.on('pageerror', e => errs.push(String(e.stack || e).slice(0, 600)));
  const list = names.length ? names : ['garage'];
  for (const id of list) {
    await p.goto(`http://127.0.0.1:${process.env.PORT || 8971}/e63334287a3deaa3/slickwater/tests/rooms.html?test=1&q=low&reach=${id === 'pier' ? 220 : 60}&room=${id === 'subway' ? 'deli' : id}&x=0&y=1.6&z=-4`);   // (the pier's block of the city is a large one: at 60 m it was never fetched, so neither was the room)
    // the subway has no place of its own: js/rooms/subway.js moves it to the stairs you go down, so it is moved here too, over the deli's street
    if (id === 'subway') { await p.waitForFunction(() => window.RP && RP.Rooms && RP.Rooms.all.deli && RP.Rooms.all.deli.set && RP.Rooms.all.subway, null, { timeout: 80000 }).catch(() => errs.push('no street for the subway')); await p.evaluate(() => { const d = RP.Rooms.all.deli; RP.Rooms.move('subway', d.x, d.z, d.yaw).asked2 = true; }); }
    try { await p.waitForFunction(i => { const r = window.RP && RP.Rooms && RP.Rooms.all[i]; return r && (r.st === 'broken' || r.st === 'in' && (r.noWall || (r.def.landmark ? r.folds && r.folds.length : r.walls.length && r.walls[0].t.near))); }, id, { timeout: 80000 }); } catch (e) { errs.push(id + ' did not come in'); }
    if (!await p.evaluate(i => !!(window.RP && RP.Rooms && RP.Rooms.all[i]), id)) { bad++; console.log(id, 'BAD no such room (the everyday shops are numbered: barber0, cafe7)'); errs.length = 0; continue; }
    await p.addScriptTag({ url: `http://127.0.0.1:${process.env.PORT || 8971}/e63334287a3deaa3/slickwater/js/inside.js` });   // the way through a room, for whoever is after you
    const r = await p.evaluate(id => {
      const X = RP.Rooms, r = X.all[id], W = RP.W, out = { st: r.st, why: r.why, bad: [] }, B = (t, v) => { if (!v) out.bad.push(t); return v; }; if (r.st !== 'in') return out;
      const floor = d => r.fl + (d ? d.q.at[1] || 0 : 0), walk = (x0, z0, x1, z1, y) => { const a = r.at(x0, 0, z0), c = r.at(x1, 0, z1), q = { x: a.x, y, z: a.z }; for (let i = 0; i < 400; i++) { const dx = c.x - q.x, dz = c.z - q.z, d = Math.hypot(dx, dz); if (d < .05) break; W.move(q, dx / d * Math.min(.05, d), dz / d * Math.min(.05, d), .3, 1.8); } const e = r.loc(q.x, q.z); return { d: Math.hypot(e.x - x1, e.z - z1), x: e.x, z: e.z }; };
      const step = n => { for (let i = 0; i < n; i++) r.partL.forEach(q => q.step(1 / 60)); };
      const doors = r.partL.filter(q => q.kind === 'door'), street = doors.filter(q => (Math.abs(q.q.at[2]) < .5 || q.name === 'street') && Math.abs(q.q.at[0]) < r.fronts[0].w / 2); if (!r.noWall) { B('a hole in the wall', r.def.landmark ? !!r.folds && r.folds.some(f => f.L.length > 0) : !!r.hole); B('wall boxes cut', r.found === r.fronts.length && r.walls.every(w => w.cut || w.inner)); B('a street door', street.length > 0 || r.partL.some(q => q.q.kind === 'roll' && Math.abs(q.q.at[2]) < .5)); }
      for (const d of street) { const x = d.q.at[0] - Math.cos(d.q.yaw) * d.q.side * d.q.w / 2, z = d.q.at[2], up = floor(d) > .5 ? .6 : 1.2; d.open(0); step(200); B(d.name + ' shut stops you', walk(x, z - up, x, z + 1.2, floor(d)).d > .5); d.dir = 1; d.want = 1; step(200); const w = walk(x, z - up, x, z + 1.3, floor(d)); B(d.name + ' open lets you in ' + JSON.stringify(w), w.d < .1); }
      doors.forEach(d => { d.want = 1; }); step(200);
      r.partL.forEach(q => { if (q.kind === 'slide') q.want = 1; }); step(200);
      // (doors out of the way: in the game they swing away from whoever opens them; tests/rooms-up.js walks through them)
      doors.forEach(d => d.show(false));
      // a flood from every street doorway, 25 cm a step and up and down the stairs: what can be reached, and whether any of it lies outside
      const G = .25, H = .4, seen = new Map(), Q = street.map(d => [Math.round((d.q.at[0] - Math.cos(d.q.yaw) * d.q.side * d.q.w / 2) / G), Math.round((d.q.at[2] + .4) / G), floor(d)]), key = (i, j, y) => i + ',' + j + ',' + Math.round(y / H); 
      // (a room without a street door of its own, up a lift or under the street: from its place `front`, where the subway's stairs let you in, or the first of its places a player can stand on)
      // the arch stands inside the terminal's own walls, which are solid right through and give way only while the player is in there (js/rooms/arch.js): so somebody is
      if (id === 'arch') { const e = r.at(0, 0, 2.7), was = RP.G.player; RP.G.player = { pos: { x: e.x, y: r.fl, z: e.z } }; r.def.step(r, 1); RP.G.player = was; }
      if (!Q.length) for (const k of [...Object.keys(r.points).filter(k => k === 'front'), ...Object.keys(r.points)]) { const q = r.points[k], e = r.loc(q.x, q.z), y = W.ground(q.x, q.z, q.y + .3, 0).y; if (/roof|street|far/.test(q.kind) || y < q.y - 2 || W.blocked(q.x, y + .42, q.z, .27, 1.3)) continue; Q.push([Math.round(e.x / G), Math.round(e.z / G), y]); out.from = k; break; }
      const front = r.noWall ? r.vlo[2] : Math.min(.2, ...Q.map(q => q[1] * G)); // (a room behind a landmark's own front has its door outside that line)
      B('somewhere to stand', Q.length > 0); Q.forEach(q => seen.set(key(...q), q)); let out_ = 0, where = '', lo = r.vlo, hi = r.vhi;
      // a room high over the city has nothing under it: a gap in its floor is a fall out of the room
      let fell = 0, hole = ''; const under = Math.min(...r.boxes.map(b => b.y0)) - .5;
      while (Q.length && seen.size < 200000) { const [i, j, y] = Q.pop(); for (const [a, c] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = (i + a) * G, z = (j + c) * G, w = r.at(x, 0, z); if (z < front || x * r.side[0] + z * r.side[1] > r.side[2] - .2) continue; const h = r.noWall ? W.ground(w.x, w.z, y + .45, 0).y : Math.max(.15, W.ground(w.x, w.z, y + .45, 0).y); if (h < under && !W.blocked(w.x, y + .42, w.z, .27, 1.3) && !fell++) hole = ', first at ' + [x, z, y - r.fl].map(v => v.toFixed(2)); if (h < y - .5 || h > y + .45) continue; const k = key(i + a, j + c, h); if (seen.has(k)) continue; if (W.blocked(w.x, h + .42, w.z, .27, 1.3)) continue; seen.set(k, [i + a, j + c, h]); if (x < lo[0] - .3 || x > hi[0] + .3 || z > hi[2] + .3) { if (!out_++) where = ', first at ' + [x, z, h]; continue; } Q.push([i + a, j + c, h]); } }
      B('nobody falls out of the room (' + fell + hole + ')', !fell); B('nobody gets out through a wall (' + out_ + where + ')', !out_); out.area = +(seen.size * G * G).toFixed(1); const S = [...seen.values()];
      // the pavement in front, from 6 m out up to the wall: every place a player can walk to from a street door, round the plant pots and the awning's posts
      // (from the middle of every door and every shutter in any of the room's fronts: the pier has a boat door and, beside it, one for the staff)
      const FR = r.fronts || [{ x: 0, w: 0 }], ways = r.partL.filter(d => (d.q.kind === 'door' || d.q.kind === 'roll') && Math.abs(d.q.at[2]) < .5).map(d => d.q.kind === 'door' ? d.q.at[0] - Math.cos(d.q.yaw) * d.q.side * d.q.w / 2 : d.q.at[0])
        .filter(x => FR.some(f => Math.abs(x - f.x) < f.w / 2 + .1)), wide = Math.max(...FR.map(f => Math.abs(f.x) + f.w / 2));
      let pave = null; const pavement = () => { if (pave) return pave; const P = new Map(), T = [], put = (i, j) => { const k = i + ',' + j, w = r.at(i * G, 0, j * G); if (P.has(k) || j * G < -6 || j * G > .2 || Math.abs(i * G) > wide + 8 || W.blocked(w.x, W.ground(w.x, w.z, r.fl + 2, 0).y + .42, w.z, .27, 1.3)) return; P.set(k, [i * G, j * G]); T.push([i, j]); };
        ways.forEach(x => put(Math.round(x / G), Math.round(-.6 / G))); while (T.length) { const [i, j] = T.pop(); put(i + 1, j); put(i - 1, j); put(i, j + 1); put(i, j - 1); } return (pave = [...P.values()]); };
      // Two sorts of place nobody has to walk to. PEOPLE: where somebody else stands behind a counter or sits in a pew; the player only has to get within talking distance (the one use hung on such a
      // place, js/rooms/cellar.js, reaches 1.9 m; the rest have none, and what the player uses in those rooms is `counter`). HUNG: things high on a wall that only sound comes from (the organ's pipes, clocks).
      // `counter` is used from 1.5 m (js/rooms/rob.js), so a bar stool standing on the spot itself is no fault.
      const PEOPLE = /^(clerk|chef|cook|man|barber|sit\d*)$/, HUNG = /^(pipes|clock\d*)$/, reach = (k, q) => PEOPLE.test(k) ? (id === 'cellar' ? 1.7 : 2.2) : k === 'counter' ? 1.2 : q.kind === 'stand' || q.kind === 'bay' || q.kind === 'far' ? .6 : 1.3;
      for (const k in r.points) { const q = r.points[k], e = r.loc(q.x, q.z); let near = 9; if (HUNG.test(k) && q.y > r.fl + 2.5) continue;
        if (id === 'subway' && /^(seat\d|ride)$/.test(k)) continue; // inside the train, which is only there while it runs: js/rooms/subway.js puts the player in and out of it
        if (id === 'station' && k === 'cam') continue; // where a picture is taken from, at eye height (1.7 m up, no floor there); no code in the game sends the player to it
        if (id === 'monarch' && /^a\d+$/.test(k)) continue; // seats the audience sits in, in the middle of a row; the player sits down from the point `seat`, which is measured like any other
         // (a place on the pavement: walked to, from in front of the nearest street door)
         if (!r.noWall && e.z < .2 && ways.length && q.kind !== 'roof') { for (const [x, z] of pavement()) near = Math.min(near, Math.hypot(x - e.x, z - e.z)); if (near > .3) out.bad.push('point ' + k + ' out on the street out of reach ' + near.toFixed(2)); continue; }
         for (const s of S) if (s[2] < q.y + .5 && s[2] > q.y - (q.kind === 'far' || q.kind === 'stand' ? .9 : 2)) near = Math.min(near, Math.hypot(s[0] * G - e.x, s[1] * G - e.z)); if (near > reach(k, q) && q.kind !== 'roof' && q.kind !== 'street') out.bad.push('point ' + k + ' out of reach ' + near.toFixed(2)); }
      // Whoever is after you must be able to get where you can: the way js/inside.js finds, from where the walk began to the spot next to every point the walk reached, and to the middle of every floor
      // of 6 m2 or more. (A room with an upper floor must list its stairs, `flights` or `stairs` in js/rooms/<id>.js, or there is no way up.) Locks don't count here: the walk had every door open too.
      const goals = [], floors = {}, locked = []; for (const k in r.parts) if (r.parts[k] && r.parts[k].locked) { locked.push(r.parts[k]); r.parts[k].locked = false; } r.nav = null;
      for (const k in r.points) { const q = r.points[k], e = r.loc(q.x, q.z); let near = .6, at = null; for (const s of S) if (s[2] < q.y + .5 && s[2] > q.y - .9) { const d = Math.hypot(s[0] * G - e.x, s[1] * G - e.z); if (d < near) { near = d; at = s; } } if (at) goals.push([k, at]); }
      for (const s of S) { const h = Math.round((s[2] - r.fl) * 4) / 4; (floors[h] = floors[h] || []).push(s); }
      for (const h in floors) { const L = floors[h]; if (L.length * G * G < 6) continue; const mx = L.reduce((n, s) => n + s[0], 0) / L.length, mz = L.reduce((n, s) => n + s[1], 0) / L.length; goals.push(['floor ' + h, L.reduce((a, s) => Math.hypot(s[0] - mx, s[1] - mz) < Math.hypot(a[0] - mx, a[1] - mz) ? s : a)]); }
      const from = r.at(S[0][0] * G, 0, S[0][1] * G), lost = []; goals.forEach(([k, s]) => { const w = r.at(s[0] * G, 0, s[1] * G), P = W.path(from.x, from.z, w.x, w.z, 600, S[0][2], s[2]), e = P && P[P.length - 1]; if (!e || Math.hypot(e.x - w.x, e.z - w.z) > 1) lost.push(k + (e ? ' ' + Math.hypot(e.x - w.x, e.z - w.z).toFixed(1) : '')); });
      B('nobody can follow you to: ' + lost.join(', '), !lost.length); out.goals = goals.length; locked.forEach(p => { p.locked = true; });
      out.boxes = r.boxes.length; const n0 = W.boxes.length, use0 = Object.keys(RP.Use.all).length; RP.G.focus.x += 400; for (let i = 0; i < 30; i++) RP.sys.get('rooms').frame(.016, .016, false); RP.sys.get('office').step(1 / 60); B('goes away', r.st === 'far'); B('its boxes go too', W.boxes.length <= n0 - r.head.solids.length); B('and its prompts ' + Object.keys(RP.Use.all), !Object.keys(RP.Use.all).length); out.sys = RP.sys.errors.slice(0, 3); return out;
    }, id);
    if (r.st !== 'in' || r.bad.length || (r.sys || []).length) bad++; console.log(id, r.st !== 'in' ? r.st + ' ' + r.why : r.bad.length ? 'BAD ' + r.bad.join(' | ') : 'ok', 'floor ' + r.area + ' m2, ' + r.boxes + ' boxes', (r.sys || []).join(' '));
  }
  if (errs.length) { bad++; console.log('ERRORS\n' + [...new Set(errs)].slice(0, 6).join('\n--\n')); } await b.close(); process.exit(bad ? 1 : 0);
})();
