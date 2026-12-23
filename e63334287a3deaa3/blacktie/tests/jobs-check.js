/*
 * Checks the jobs (js/jobs.js): every one is played to its end with the game's own controls (the stick, the use button),
 * the driving ones by a script that looks ahead along the course. Also: medals, bests, old saves, what the results offer
 * afterwards, and the clock and list at desktop and phone sizes. Run: node jobs-check.js [part]
 */
const { ok, page, run } = require('./lib');
// in the page: a driver for a course of points, and a walker that follows the game's own path
const HELP = () => {
  const t = window.__RP__, wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
  window.J = {
    tap(a) { t.press(a, true); t.step(2); t.press(a, false); t.step(2); },
    // steer at a point `ahead` metres along the line; brake for what the next bend allows
    drive(line, max, o) {
      const P = RP.G.player, v = P.vehicle; let k = 0, n = 0, still = 0, back = 0; const seg = i => Math.hypot(line[i + 1][0] - line[i][0], line[i + 1][1] - line[i][1]);
      for (; n < max && !RP.G.over && P.vehicle; n++) {
        if (n % 120 === 0) (J.log = J.log || []).push([Math.round(v.pos.x), Math.round(v.pos.z), Math.round(v.v), Math.round(v.hp)].join());
        while (k < line.length - 2 && (v.pos.x - line[k + 1][0]) * (line[k + 1][0] - line[k][0]) + (v.pos.z - line[k + 1][1]) * (line[k + 1][1] - line[k][1]) > 0) k++;
        const at = d => { let i = k, L = d + Math.max(0, Math.min(seg(k), ((v.pos.x - line[k][0]) * (line[k + 1][0] - line[k][0]) + (v.pos.z - line[k][1]) * (line[k + 1][1] - line[k][1])) / seg(k))); while (i < line.length - 2 && L > seg(i)) { L -= seg(i); i++; } const f = Math.min(1.5, L / seg(i)); return [line[i][0] + (line[i + 1][0] - line[i][0]) * f, line[i][1] + (line[i + 1][1] - line[i][1]) * f]; };
        let g = at(o.look + v.v * o.gain), bend = 0;
        // with traffic: keep right, pull out to pass when nothing is coming, otherwise sit behind
        if (o.traffic && v.pos.x < 1360) {
          const h = Math.atan2(line[k + 1][0] - line[k][0], line[k + 1][1] - line[k][1]), S = Math.sin(h), C = Math.cos(h); let slow = 1e9, coming = 1e9, vs = 0;
          RP.Vehicles.list.forEach(q => { if (q === v || q.ty.water) return; const dx = q.pos.x - v.pos.x, dz = q.pos.z - v.pos.z, d = dx * S + dz * C; if (d < -5 || d > 95 || Math.abs(dz * S - dx * C) > 14) return; if (Math.cos(q.yaw - h) < -0.2 && Math.abs(q.v) > 1) coming = Math.min(coming, d); else if (d < slow) { slow = d; vs = q.v; } });
          const out = slow < 14 + (v.v - vs) * 1.6 && coming > (v.v + 13) * 2.2, side = out || (o.out && slow < 9 && coming > 30) ? -1.7 : 1.7; o.out = side < 0; o.off = (o.off == null ? 1.7 : o.off) + Math.max(-0.07, Math.min(0.07, side - (o.off == null ? 1.7 : o.off))); g = [g[0] - C * o.off, g[1] + S * o.off];
          if (!o.out && slow < 7 + Math.max(0, v.v - vs) * 1.3 && v.v > vs) bend = 1;
        }
        const e = wrap(Math.atan2(g[0] - v.pos.x, g[1] - v.pos.z) - v.yaw);
        for (let d = 1; d < 10 + v.v * v.v / 18; d += 3) { const a = at(d), b = at(d + 4), c = at(d + 8), w = Math.abs(wrap(Math.atan2(c[0] - b[0], c[1] - b[1]) - Math.atan2(b[0] - a[0], b[1] - a[1]))) / 4; const lim = Math.sqrt(o.grip / Math.max(w, 1e-3)), can = Math.sqrt(lim * lim + 2 * 9 * d); if (v.v > can) bend = 1; }
        // wedged: back out with the wheel the other way, like anyone would
        still = back <= 0 && Math.abs(v.v) < 1.5 ? still + 1 : 0; if (still > 50) { (J.jam = J.jam || []).push([v.pos.x, v.pos.z].map(a => a.toFixed(1)).join() + ' yaw ' + v.yaw.toFixed(1) + ' aim ' + g.map(a => a.toFixed(1)) + ' near ' + RP.Vehicles.list.filter(o => o !== v && o.pos.distanceTo(v.pos) < 8).map(o => [o.type, !!o.traffic, o.pos.x.toFixed(1), o.pos.z.toFixed(1), o.v.toFixed(1), o.yaw.toFixed(1)].join()).join('/')); still = 0; back = 55; } const s = Math.max(-1, Math.min(1, -e * o.gainS));
        if (back > 0) { back--; t.move(-s, -1); } else t.move(s, bend ? -1 : 1); t.step(1);
      }
      t.move(0, 0); return n;
    },
    // walk the game's own route to a place, looking where it goes
    walk(x, z, y, done, max, via, straight) {
      if (via) via.forEach((q, i) => J.walk(q[0], q[1], 0, () => Math.hypot(q[0] - RP.G.player.pos.x, q[1] - RP.G.player.pos.z) < 1.5, 60 * 110, null, i > 0));
      const P = RP.G.player; let path = null, i = 0, n = 0, was = null, stuck = 0; t.press('sprint', true);
      for (; n < max && !done(); n++) {
        if (n % 60 === 0) (J.trail = J.trail || []).push([P.pos.x, P.pos.y, P.pos.z].map(a => a.toFixed(1)).join());
        if (n % 90 === 0) { stuck = was && was.distanceTo(P.pos) < 1 ? stuck + 1 : 0; was = P.pos.clone(); if (stuck) J.tap('jump'); path = !straight && !via && RP.W.path(P.pos.x, P.pos.z, x, z, 60000, P.pos.y); i = 1; }
        let g = path && path[i]; while (g && i < path.length - 1 && Math.hypot(g.x - P.pos.x, g.z - P.pos.z) < 0.9) g = path[++i]; g = g || { x, z };
        RP.Cam.yaw = Math.atan2(g.x - P.pos.x, g.z - P.pos.z) + (stuck > 1 ? (stuck % 2 ? 0.9 : -0.9) : 0); P.hp = 100; t.move(0, 1); t.step(1);
      }
      t.move(0, 0); t.press('sprint', false); return n;
    },
    enter() { const t0 = RP.G.time; for (let i = 0; i < 20 && !RP.G.player.vehicle; i++) { t.step(20); J.tap('interact'); } return RP.G.time - t0; },
    end() { t.step(80); const s = document.querySelector('.screen:not([hidden])'); return { screen: s && s.id, title: document.getElementById('resTitle').textContent, rows: document.getElementById('resRows').innerText.replace(/\s+/g, ' '), next: document.getElementById('resNext').hidden ? '' : document.getElementById('resNext').textContent }; }
  };
};
const race = async (b, id, o, max, seed) => {
  // (a seed makes the traffic the same every time)
  const p = await page(b, seed ? { init: s => { Math.random = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }, arg: seed } : {}); await p.evaluate(HELP);
  const r = await p.evaluate(([id, o, max]) => {
    const t = window.__RP__; t.start(id); const m = RP.G.mission, P = RP.G.player, q = { gates: m.gates.length }; RP._noDraw = true; if (m.def.water) J.walk(31, 52, 1.6, () => RP.Vehicles.near(P), 60 * 30, [[34, 52]]); J.enter(); q.in = !!P.vehicle; t.step(3); q.step = m.step; if (!P.vehicle) return Object.assign(q, { near: RP.Vehicles.list.map(v => [v.type, +v.pos.distanceTo(P.pos).toFixed(1), +(v.pos.y - P.pos.y).toFixed(1)]).sort((a, b) => a[1] - b[1]).slice(0, 3) });
    const g = m.gates.map(g => [g.x, g.z]), v = P.vehicle, line = m.def.water ? [[v.pos.x, v.pos.z]].concat(g, [[g[g.length - 1][0] * 2 - g[g.length - 2][0], g[g.length - 1][1] * 2 - g[g.length - 2][1]]]) : RP.map.driveLine.filter(a => a[0] > v.pos.x - 20 || a[1] < -90).map(a => [a[0], a[1]]);
    q.ticks = J.drive(line, max, o); q.gi = m.gi; q.jam = (J.jam || []).slice(0, 6); q.at = [v.pos.x, v.pos.z, v.hp].map(Math.round); q.clock = document.getElementById('clock').textContent; RP._noDraw = false; q.end = J.end(); q.rec = RP.save.done[id]; q.stored = JSON.parse(localStorage.getItem('blacktie:save') || '{}').done; return q;
  }, [id, o, max]);
  console.log(id, seed || '', JSON.stringify(r)); await p.context().close(); ok(r.in && r.step === 1, id + ': the ride is there and starts the clock', r);
  ok(r.gi === r.gates && r.end && r.end.screen === 'results' && r.end.title === 'Job done' && r.end.next === 'Jobs', id + ': finished through every gate', r); ok(r.rec && r.rec.done && r.rec.best > 5 && r.stored[id].best === r.rec.best, id + ': the time is saved', r.rec); return r;
};
run({
  async sprint(b) { await race(b, 'job-sprint', { look: 7, gain: 0.35, gainS: 3, grip: 10 }, 60 * 90); },
  // (ten evenings of traffic; SEEDS=n for another number)
  async high(b) { for (let s = 1; s <= +(process.env.SEEDS || 10); s++) await race(b, 'job-high', { look: 4.5, gain: 0.22, gainS: 3, grip: 6, traffic: true }, 60 * 170, s); },
  // a car or launch that is wrecked, under water or left behind ends the job at once, says why and offers another go
  async wreck(b) {
    for (const [id, how, why] of [['job-sprint', 'shot', 'The car is wrecked.'], ['job-high', 'shot', 'The car is wrecked.'], ['job-launch', 'shot', 'The launch is wrecked.'], ['job-cases', 'shot', 'The launch is wrecked.'], ['job-sprint', 'before', 'The car is wrecked.'], ['job-sprint', 'sea', 'The car went into the water.'], ['job-high', 'left', 'You left the car behind.']]) {
      const p = await page(b); await p.evaluate(HELP);
      const r = await p.evaluate(([id, how]) => {
        const t = window.__RP__, P = () => RP.G.player, q = {}; t.start(id); RP._noDraw = true; RP.G.guards.forEach(g => { g.hp = 0; g.alive = false; });
        if (id === 'job-launch') J.walk(31, 52, 1.6, () => RP.Vehicles.near(P()), 60 * 30, [[34, 52]]); if (how !== 'before' && id !== 'job-cases') { J.enter(); t.step(60); q.in = !!P().vehicle; } else q.in = true;
        const v = P().vehicle || RP.Vehicles.list.filter(v => !!v.ty.water === (id === 'job-cases')).sort((a, b) => a.pos.distanceTo(P().pos) - b.pos.distanceTo(P().pos))[0]; q.type = v.type;
        if (how === 'sea') { v.pos.set(70, -2, 110); v.vy = 0; } else if (how === 'left') { J.tap('interact'); if (P().vehicle) J.tap('enter'); q.out = !P().vehicle; t.step(60 * 6); q.sub = document.getElementById('objective').innerText.replace(/\s+/g, ' '); t.step(60 * 9); } else for (let i = 0; i < 40 && !v.dead; i++) v.box.onHit({ x: v.pos.x, y: v.pos.y + 0.3, z: v.pos.z }, null, { dmg: 40 });
        q.alive = P().alive; q.saved = !!RP.save.done[id]; t.step(180); RP._noDraw = false; q.over = RP.G.over; q.end = J.end(); q.first = document.querySelector('#results .row .btn:not([hidden])').textContent; document.getElementById('resRetry').click(); t.step(5); q.again = [RP.G.running, RP.G.over, RP.G.mission.step, RP.Vehicles.list.some(v => v.dead)]; return q;
      }, [id, how]);
      const n = id + ' ' + how; ok(r.in && r.alive, n + ': set up', r); ok(r.over && r.end.screen === 'results' && r.end.title === 'Job failed' && r.end.rows.includes(why) && !r.saved, n + ': ends within three seconds and says why', r); ok(r.first === 'Try again' && r.again.join() === 'true,false,0,false', n + ': Try again comes first and works', r); if (how === 'left') ok(/Get back in the car: 1?\d s/.test(r.sub), n + ': a countdown first', r.sub); await p.context().close();
    }
  },
  async launch(b) { await race(b, 'job-launch', { look: 8, gain: 0.5, gainS: 2.4, grip: 6 }, 60 * 170); },
  async hold(b) {
    // a save from before the jobs: the missions keep their results, and a wave held is kept even if you quit
    const p = await page(b, { init: () => { if (!localStorage.getItem('blacktie:save')) localStorage.setItem('blacktie:save', JSON.stringify({ v: 1, done: { villa: { done: true, best: 300, ghost: true }, free: { done: true, best: 1e9 } } })); } }); await p.evaluate(HELP);
    const r = await p.evaluate(() => {
      const t = window.__RP__, q = { waves: [] }, $ = id => document.getElementById(id); t.start('job-hold'); const m = RP.G.mission, P = RP.G.player; RP._noDraw = true; 
      const alive = () => RP.G.guards.filter(g => g.alive).length; t.step(60 * 5); q.early = alive(); q.rest = $('clock').textContent;
      for (let w = 0; w < 4; w++) { for (let i = 0; i < 30 && !m.men; i++) t.step(30); P.hp = 100; q.waves.push([alive(), RP.G.guards.filter(g => g.alive).every(g => g.pos.distanceTo(P.pos) > 8)]); RP.G.guards.forEach(g => { if (g.alive) g.takeDamage(999, {}); }); P.hp = 100; t.step(3); }
      q.held = m.held; q.saved = JSON.parse(localStorage.getItem('blacktie:save')).done; q.items = RP.Items.list.filter(i => ['health', 'ammo', 'armour'].includes(i.kind)).length;
      // stand still in the next one: they come, and it ends
      for (let i = 0; i < 90 && P.alive; i++) t.step(60); q.dead = !P.alive; q.after = Math.round(RP.G.time); t.step(200); RP._noDraw = false; q.end = J.end(); $('resNext').click(); q.list = [document.querySelector('.screen:not([hidden])').id, document.activeElement.className, RP.G.running, document.querySelector('[data-m="job-hold"]').innerText.replace(/\s+/g, ' '), document.querySelector('[data-m="job-launch"]').innerText.replace(/\s+/g, ' ')]; q.names = [...document.querySelectorAll('#missionList .mcard')].length;
      // a worse go does not replace the best; free roam cleared is kept and leads on to the jobs
      t.start('job-hold'); q.zero = RP.save.done['job-hold'].best; t.start('free'); t.step(120); RP.G.guards.forEach(g => g.takeDamage(999, {})); for (let i = 0; i < 20 && !RP.G.over; i++) t.step(30); q.free = [J.end(), RP.save.done.free]; q.villa = RP.save.done.villa; return q;
    });
    console.log('job-hold', JSON.stringify(r)); ok(/^0 waves heldNext wave in [12]$/.test(r.rest), 'hold: starts with a rest', r.rest); ok(r.early === 0 && r.waves.every(w => w[1]) && r.waves[3][0] > r.waves[0][0], 'hold: waves grow and never appear on top of you', r.waves); ok(r.held === 4 && r.saved['job-hold'].best === 4, 'hold: each wave held is saved at once', r.saved); ok(r.items === 3, 'hold: supplies come, and do not pile up', r.items);
    ok(r.dead && r.end.title === 'Overrun' && /Waves held 4 Medal Bronze Best 4 waves/.test(r.end.rows) && r.end.next === 'Jobs', 'hold: ends when you fall, with what you held', r.end); ok(r.list[0] === 'missions' && /job/.test(r.list[1]) && !r.list[2] && /Best 4 waves · Bronze.*Silver 6 waves/i.test(r.list[3]) && /Bronze 1:35/i.test(r.list[4]) && r.names === 9, 'Jobs opens the list at the jobs, with medals', r.list);
    ok(r.zero === 4 && r.villa.best === 300 && r.villa.ghost, 'old results are kept', [r.zero, r.villa]); ok(r.free[0].title === 'Mission complete' && r.free[0].next === 'Jobs' && r.free[1].best > 0 && r.free[1].best < 1e9, 'clearing free roam is saved and leads to the jobs', r.free);
  },
  async look(b) {
    for (const [w, h, touch] of [[1366, 768, false], [390, 844, true], [844, 390, true]]) {
      const p = await page(b, { w, h, touch }); await p.evaluate(HELP);
      const r = await p.evaluate(() => { const t = window.__RP__; t.start('job-high'); J.enter(); t.step(260); const R = id => { const e = document.getElementById(id), q = e.getBoundingClientRect(); return e.hidden || !q.width || +getComputedStyle(e).opacity < 0.1 ? null : q; }, c = R('clock'), hit = ['speed', 'minimap', 'alert', 'subs', 'card', 'prompt'].filter(i => { const q = R(i); return q && q.width && c && q.left < c.right - 1 && q.right > c.left + 1 && q.top < c.bottom - 1 && q.bottom > c.top + 1; }); return { c: c && [c.left, c.top, c.right, c.bottom].map(Math.round), hit, w: innerWidth }; });
      ok(r.c && r.c[2] <= r.w && !r.hit.length, 'the clock is clear of the rest at ' + w + 'x' + h, r); if (process.env.SHOTS) await p.screenshot({ path: process.env.SHOTS + '/hud-' + w + '.png', timeout: 90000 });
      const l = await p.evaluate(() => { document.getElementById('pQuit').click(); document.getElementById('btnPlay').click(); const L = document.getElementById('missionList'), j = L.querySelector('.mhead'); j.scrollIntoView({ block: 'start' }); return [L.scrollWidth <= L.clientWidth + 1, document.documentElement.scrollWidth <= innerWidth, document.getElementById('clock').hidden]; }); ok(l.every(Boolean), 'the list fits at ' + w + 'x' + h, l); if (process.env.SHOTS) await p.screenshot({ path: process.env.SHOTS + '/list-' + w + '.png', timeout: 90000 });
      await p.context().close();
    }
  },
  async cases(b) {
    const p = await page(b); await p.evaluate(HELP);
    const r = await p.evaluate(() => {
      const t = window.__RP__; t.start('job-cases'); const m = RP.G.mission, P = RP.G.player, q = { legs: [] }; RP._noDraw = true; RP.G.guards.forEach(g => { g.hp = 0; g.alive = false; }); m.reinforce = false;   // (the way round, not the fight)
      [1, 2, 0].forEach((i, k) => { const c = m.cases[i]; q.legs.push([J.walk(c.x, c.z, c.y, () => c.got, 60 * 120, i ? null : [[-14, 18], [14, 18], [20, 26], [28, 30], [34, 32], [34, 42]]), !!c.got, [P.pos.x, P.pos.y, P.pos.z].map(Math.round)]); }); t.step(2); q.step = m.step;
      const v = RP.Vehicles.list.filter(v => v.ty.water).sort((a, b) => a.pos.distanceTo(P.pos) - b.pos.distanceTo(P.pos))[0]; J.walk(31, 52, 1.6, () => RP.Vehicles.near(P) === v, 60 * 30, [[34, 52]]); J.enter(); t.step(3); RP._noDraw = false; q.end = J.end(); q.rec = RP.save.done['job-cases']; return q;
    });
    console.log('job-cases', JSON.stringify(r)); ok(r.legs.every(l => l[1]) && r.step === 1, 'cases: all three can be walked to', r); ok(r.end.screen === 'results' && r.end.title === 'Job done' && r.rec && r.rec.best > 30, 'cases: leaving on the launch ends it', r);
  }
});
