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
// (a seed makes the traffic the same every time)
const SEED = s => { Math.random = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const race = async (b, id, o, max, seed) => {
  const p = await page(b, seed ? { init: SEED, arg: seed } : {}); await p.evaluate(HELP);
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
  // (SEEDS=1,2,3 for these evenings of traffic, one after the other)
  async high(b) { for (const s of (process.env.SEEDS || '0').split(',')) await race(b, 'job-high', { look: 4.5, gain: 0.22, gainS: 3, grip: 6, traffic: true }, 60 * 170, +s); },
  async launch(b) { await race(b, 'job-launch', { look: 8, gain: 0.5, gainS: 2.4, grip: 6 }, 60 * 170); },
  // a finished car or launch ends the run with a screen that says so, and Retry starts it over; a mission sends another car
  async wreck(b) {
    for (const lang of ['', 'es']) {
      const p = await page(b, { w: 844, h: 390, init: l => { if (l) localStorage.setItem('lang:v1', l); }, arg: lang }); await p.evaluate(HELP);
      const r = await p.evaluate(() => {
        const t = window.__RP__, $ = id => document.getElementById(id), q = {}; RP._noDraw = true;
        const board = water => { const P = RP.G.player, v = RP.Vehicles.list.filter(v => !!v.ty.water === !!water && !v.traffic).sort((a, b) => a.pos.distanceTo(P.pos) - b.pos.distanceTo(P.pos))[0]; t.step(30); P.vehicle || RP.Vehicles.enter(P, v); t.step(5); return P.vehicle; };
        const kill = v => { for (let i = 0; i < 99 && !v.dead; i++) v.box.onHit(null, null, { dmg: 60 }); }, shown = () => { const s = document.querySelector('.screen:not([hidden])'); return s && s.id; };
        for (const id of ['job-sprint', 'job-high', 'job-launch']) {
          const was = JSON.stringify(RP.save.done[id] || null); t.start(id); const v = board(id === 'job-launch'); t.move(0, 1); t.step(90); t.move(0, 0); const o = q[id] = { in: !!v }; if (!v) continue;
          kill(v); t.step(60); o.soon = shown(); t.step(90); o.end = [shown(), $('resTitle').innerText, $('resRows').innerText, $('resRetry').innerText, $('resRetry').classList.contains('primary')]; o.kept = JSON.stringify(RP.save.done[id] || null) === was;
          $('resRetry').click(); t.step(150); o.again = [shown(), RP.G.over, RP.G.mission.step, RP.G.mission.losing || false, $('clock').hidden, RP.Vehicles.list.some(c => !c.dead && !c.traffic && c.pos.distanceTo(RP.G.player.pos) < 6 || c.ty.water && !c.dead)];
        }
        // the gate behind a wreck does not count, and winning just before is still a win
        t.start('job-sprint'); let v = board(); kill(v); const m = RP.G.mission; t.step(2); m.gi = m.gates.length - 1; const g = m.gates[m.gi]; v.pos.set(g.x, g.y, g.z); RP.G.player.pos.copy(v.pos); t.step(150); q.late = [$('resTitle').innerText, RP.save.done['job-sprint'] || null];
        // the coast road goes on: another car is sent to somebody sitting in the wreck
        t.start('chase'); v = board(); t.step(30); const said = []; RP.on('sub', s => said.push(s)); kill(v); RP.G.player.graceT = 1e9; let n = 0; const other = () => RP.G.mission.spare || (n > 18 && RP.Vehicles.list.some(c => !c.dead && !c.driver && !c.ai && !c.ty.water && c.pos.distanceTo(RP.G.player.pos) < 40)); for (; n < 40 && !other(); n++) { RP.G.player.hp = 100; t.step(30); } q.chase = [!!other(), n / 2, RP.G.over, !!RP.G.player.vehicle, said.some(s => /That car is finished/.test(s)), RP.t('That car is finished. Get out and take another.')];
        // a launch finished at sea, in any mission
        t.start('job-cases'); v = board(true); v.pos.set(40, v.pos.y, 150); kill(v); RP.G.mission.def.steps[RP.G.mission.step] && t.step(300); q.sea = [shown(), $('resTitle').innerText];
        // finished before you ever get in, or while it waits for you at the pier
        const dead = (id, water, step) => { t.start(id); t.step(30); if (step) { RP.G.mission.t0 = RP.G.time; RP.G.mission.step = step; const s = RP.G.mission.def.steps[step]; RP.G.player.pos.set(s.at.x, s.at.y + 0.5, s.at.z - 6); t.step(5); } RP.G.player.graceT = 1e9; const live = shown() === null && !RP.G.mission.losing; RP.Vehicles.list.filter(v => !!v.ty.water === water && !v.traffic).forEach(kill); t.step(200); return [live, shown(), $('resTitle').innerText.toLowerCase()].join(); };
        q.before = [dead('job-sprint', false), dead('job-high', false), dead('job-launch', true), dead('job-cases', true, 3), dead('chase', true, 4)];
        q.es = ['Car wrecked', 'Launch wrecked', 'Retry'].map(s => RP.t(s));
        RP._noDraw = false; return q;
      });
      await p.waitForTimeout(600); r.page = await p.evaluate(() => ['resTitle', 'resRetry'].map(i => document.getElementById(i).innerText.toLowerCase()));
      console.log('wreck', lang || 'en', JSON.stringify(r)); const T = ['Car wrecked', 'Launch wrecked', 'Retry'], S = lang ? ['Auto destrozado', 'Lancha destrozada', 'Reintentar'] : T;   // (the page is put into Spanish a moment later)
      ok(r.es.join() === S.join() && r.page.join() === [S[1], S[2]].join().toLowerCase(), 'the wreck screen is in the right language ' + lang, [r.es, r.page]);
      for (const id of ['job-sprint', 'job-high', 'job-launch']) { const o = r[id], w = T[id === 'job-launch' ? 1 : 0].toLowerCase(); ok(o.in && o.soon !== 'results' && o.end && o.end[0] === 'results' && o.end[1].toLowerCase() === w && o.end[2].length > 20 && o.end[3].toLowerCase() === T[2].toLowerCase() && o.end[4], id + ': a wreck ends the run and says so ' + lang, o); ok(o.kept && o.again && !o.again[0] && !o.again[1] && o.again[2] === 0 && !o.again[3] && o.again[4] && o.again[5], id + ': nothing saved, and Retry starts over ' + lang, o); }
      ok(r.late[0].toLowerCase() === T[0].toLowerCase() && !r.late[1], 'a wreck cannot roll through the last gate ' + lang, r.late); ok(r.chase[0] && r.chase[1] < 15 && !r.chase[2] && r.chase[4] && /Ese auto/.test(r.chase[5]) === !!lang, 'coast road: another car comes for a player sitting in a wreck ' + lang, r.chase); ok(r.sea[0] === 'results' && r.sea[1].toLowerCase() === T[1].toLowerCase(), 'a launch finished at sea ends the try ' + lang, r.sea);
      ok(r.before.join('|') === ['car', 'car', 'launch', 'launch', 'launch'].map(w => 'true,results,' + w + ' wrecked').join('|'), 'a ride finished before you get in ends the try too ' + lang, r.before);
      if (process.env.SHOTS) await p.screenshot({ path: process.env.SHOTS + '/wreck-' + (lang || 'en') + '.png', timeout: 90000 }); await p.context().close();
    }
  },
  // a car nudged in a timed job brakes and drives on; on the coast road, or when shot at, its driver still gets out and runs
  async nudge(b) {
    const p = await page(b); await p.evaluate(HELP);
    const r = await p.evaluate(() => {
      const t = window.__RP__, q = {}; RP._noDraw = true;
      for (const [k, id, how] of [['job', 'job-high', 'ram'], ['shot', 'job-high', 'shot'], ['mission', 'chase', 'ram']]) {
        let c = null; for (let n = 0; n < 12 && !c; n++) { t.start(id); t.step(60); c = RP.Vehicles.list.find(v => v.traffic && !v.dead && v.v > 4); } if (!c) { q[k] = 'no traffic'; continue; }
        // the player's own car, put behind it at speed
        const P = RP.G.player, v = RP.Vehicles.list.find(x => !x.traffic && !x.ty.water); if (!P.vehicle) RP.Vehicles.enter(P, v); P.graceT = 1e9; const mine = P.vehicle, hp = c.hp, at = [c.pos.x, c.pos.z];
        if (how === 'ram') { mine.pos.set(c.pos.x - Math.sin(c.yaw) * 7, c.pos.y, c.pos.z - Math.cos(c.yaw) * 7); mine.yaw = c.yaw; mine.v = 24; t.move(0, 1); t.step(50); t.move(0, -1); t.step(60); t.move(0, 0); } else { c.box.onHit(null, null, { dmg: 5 }); }
        const from = [c.pos.x, c.pos.z]; t.step(60 * 7); q[k] = { hit: c.hp < hp, left: RP.Traffic.left.includes(c), driving: !!c.traffic, went: Math.round(Math.hypot(c.pos.x - from[0], c.pos.z - from[1])), dead: !!c.dead };
      }
      RP._noDraw = false; return q;
    });
    console.log('nudge', JSON.stringify(r)); ok(r.job.hit && !r.job.dead && !r.job.left && r.job.went > 15, 'a car nudged in a job drives on', r.job); ok(r.shot.hit && !r.shot.driving, 'shot at in a job, the driver still gets out', r.shot); ok(r.mission.hit && !r.mission.driving, 'rammed on the coast road, the driver still gets out', r.mission);
  },
  async hold(b) {
    // a save from before the jobs: the missions keep their results, and a wave held is kept even if you quit
    const p = await page(b, { init: () => { if (!localStorage.getItem('blacktie:save')) localStorage.setItem('blacktie:save', JSON.stringify({ v: 1, done: { villa: { done: true, best: 300, ghost: true }, free: { done: true, best: 1e9 } } })); } }); await p.evaluate(HELP);
    const r = await p.evaluate(() => {
      const t = window.__RP__, q = { waves: [] }, $ = id => document.getElementById(id); t.start('job-hold'); const m = RP.G.mission, P = RP.G.player; RP._noDraw = true; 
      const alive = () => RP.G.guards.filter(g => g.alive).length; t.step(60 * 5); q.early = alive(); q.rest = $('clock').textContent;
      for (let w = 0; w < 4; w++) { for (let i = 0; i < 30 && !m.men; i++) t.step(30); P.hp = 100; q.waves.push([alive(), RP.G.guards.filter(g => g.alive).every(g => g.pos.distanceTo(P.pos) > 8)]); RP.G.guards.forEach(g => { if (g.alive) g.takeDamage(999, {}); }); P.hp = 100; t.step(3); }
      q.held = m.held; q.saved = JSON.parse(localStorage.getItem('blacktie:save')).done; q.items = RP.Items.list.filter(i => ['health', 'ammo', 'armour'].includes(i.kind) && !i.amount).length; q.plates = RP.Items.list.filter(i => i.amount).length;   // (plates: what men in body armour leave beside them, six at most)
      // stand still in the next one: they come, and it ends
      for (let i = 0; i < 90 && P.alive; i++) t.step(60); q.dead = !P.alive; q.after = Math.round(RP.G.time); t.step(200); RP._noDraw = false; q.end = J.end(); $('resNext').click(); q.list = [document.querySelector('.screen:not([hidden])').id, document.activeElement.className, RP.G.running, document.querySelector('.job[data-m="job-hold"]').innerText.replace(/\s+/g, ' '), document.querySelector('.job[data-m="job-launch"]').innerText.replace(/\s+/g, ' ')]; q.names = [...document.querySelectorAll('#missionList .mcard:not(.day)')].length;
      // a worse go does not replace the best; free roam cleared is kept and leads on to the jobs
      t.start('job-hold'); q.zero = RP.save.done['job-hold'].best; t.start('free'); t.step(120); RP.G.guards.forEach(g => g.takeDamage(999, {})); for (let i = 0; i < 20 && !RP.G.over; i++) t.step(30); q.free = [J.end(), RP.save.done.free]; q.villa = RP.save.done.villa; return q;
    });
    console.log('job-hold', JSON.stringify(r)); ok(/^0 waves heldNext wave in [12]$/.test(r.rest), 'hold: starts with a rest', r.rest); ok(r.early === 0 && r.waves.every(w => w[1]) && r.waves[3][0] > r.waves[0][0], 'hold: waves grow and never appear on top of you', r.waves); ok(r.held === 4 && r.saved['job-hold'].best === 4, 'hold: each wave held is saved at once', r.saved); ok(r.items === 3 && r.plates > 0 && r.plates <= 6, 'hold: supplies come, and do not pile up', [r.items, r.plates]);
    ok(r.dead && r.end.title === 'Overrun' && /Waves held 4 Medal Bronze Best 4 waves/.test(r.end.rows) && r.end.next === 'Jobs', 'hold: ends when you fall, with what you held', r.end); ok(r.list[0] === 'missions' && /job/.test(r.list[1]) && !r.list[2] && /Best 4 waves · Bronze.*Silver 6 waves/i.test(r.list[3]) && /Bronze 1:35/i.test(r.list[4]) && r.names === 11, 'Jobs opens the list at the jobs, with medals', r.list);
    ok(r.zero === 4 && r.villa.best === 300 && r.villa.ghost, 'old results are kept', [r.zero, r.villa]); ok(r.free[0].title === 'Mission complete' && r.free[0].next === 'Jobs' && r.free[1].best > 0 && r.free[1].best < 1e9, 'clearing free roam is saved and leads to the jobs', r.free);
  },
  async look(b) {
    for (const [w, h, touch] of [[1366, 768, false], [390, 844, true], [844, 390, true]]) {
      const p = await page(b, { w, h, touch }); await p.evaluate(HELP);
      const r = await p.evaluate(() => { const t = window.__RP__; t.start('job-high'); RP._noDraw = true; J.enter(); t.step(255); RP._noDraw = false; t.step(5); /* (only the frames looked at are drawn) */ const R = id => { const e = document.getElementById(id), q = e.getBoundingClientRect(); return e.hidden || !q.width || +getComputedStyle(e).opacity < 0.1 ? null : q; }, c = R('clock'), hit = ['speed', 'minimap', 'alert', 'subs', 'card', 'prompt'].filter(i => { const q = R(i); return q && q.width && c && q.left < c.right - 1 && q.right > c.left + 1 && q.top < c.bottom - 1 && q.bottom > c.top + 1; }); return { c: c && [c.left, c.top, c.right, c.bottom].map(Math.round), hit, w: innerWidth }; });
      ok(r.c && r.c[2] <= r.w && !r.hit.length, 'the clock is clear of the rest at ' + w + 'x' + h, r); if (process.env.SHOTS) await p.screenshot({ path: process.env.SHOTS + '/hud-' + w + '.png', timeout: 90000 });
      const l = await p.evaluate(() => { document.getElementById('pQuit').click(); document.getElementById('pYes').click(); document.getElementById('btnPlay').click(); const L = document.getElementById('missionList'), j = L.querySelector('.mhead'); j.scrollIntoView({ block: 'start' }); return [L.scrollWidth <= L.clientWidth + 1, document.documentElement.scrollWidth <= innerWidth, document.getElementById('clock').hidden]; }); ok(l.every(Boolean), 'the list fits at ' + w + 'x' + h, l); if (process.env.SHOTS) await p.screenshot({ path: process.env.SHOTS + '/list-' + w + '.png', timeout: 90000 });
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
    console.log('job-cases', JSON.stringify(r)); ok(r.legs.every(l => l[1]) && r.step === 3, 'cases: all three can be walked to', r); ok(r.end.screen === 'results' && r.end.title === 'Job done' && r.rec && r.rec.best > 30, 'cases: leaving on the launch ends it', r);
    // each case is a checkpoint: a fall keeps the ones you have and the guards you beat, and the clock runs on
    const k = await p.evaluate(() => {
      const t = window.__RP__, G = RP.G, o = [], at = c => { G.player.pos.set(c.x, c.y, c.z); G.player.fallStart = c.y; }, fall = () => { G.player.godT = 0; G.player.graceT = 0; G.player.armour = 0; G.player.takeDamage(9999, {}); t.step(240); };
      const say = () => { const m = G.mission; return { got: m.cases.map(c => c.got ? 1 : 0).join(''), seen: m.cases.map(c => c.o.visible ? 1 : 0).join(''), step: m.step, t: Math.round(G.time - m.t0), up: G.guards.filter(g => g.no != null && g.alive).length, sub: RP.HUD.obj.sub, alive: G.player.alive }; };
      RP._noDraw = true; t.start('job-cases'); G.guards.slice(0, 2).forEach(g => g.takeDamage(9999, { from: G.player, dir: new THREE.Vector3(0, 0, 1), point: g.pos.clone(), bullet: true, weapon: RP.Weapons.DEFS.corsa })); t.step(60 * 20); at(G.mission.cases[0]); t.step(4); o.push(say());
      t.step(60 * 5); fall(); const lost = G.time - G.mission.t0; o.btn = document.getElementById('resRetry').textContent; document.getElementById('resRetry').click(); t.step(4); o.push(Object.assign(say(), { lost: Math.round(lost) }));
      at(G.mission.cases[2]); t.step(4); at(G.mission.cases[1]); t.step(4); o.push(say()); fall(); document.getElementById('resRetry').click(); t.step(4); o.push(say());
      t.start('job-cases'); t.step(4); o.push(say()); return { o, btn: o.btn }; }), [a, a2, c, c2, f] = k.o;
    console.log('cases again', JSON.stringify(k)); ok(a.got === '100' && a.step === 1 && a2.got === '100' && a2.seen === '011' && a2.step === 1 && a2.up === 4 && a2.alive && /^1 /.test(a2.sub) && /checkpoint/.test(k.btn), 'cases: a fall keeps the case you had', k);
    ok(a2.t >= a2.lost && a2.lost >= a.t + 5, 'cases: and the clock runs on', [a, a2]); ok(c.step === 3 && c2.got === '111' && c2.seen === '000' && c2.step === 3 && c2.alive, 'cases: all three kept on the way out', [c, c2]); ok(f.got === '000' && f.seen === '111' && f.step === 0 && f.t < 2, 'cases: a fresh start is fresh', f);
  }
});
