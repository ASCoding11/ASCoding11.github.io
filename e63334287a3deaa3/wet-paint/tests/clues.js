// Wet Paint: what a guard playing alone has to go on (js/clues.js, js/rogues.js): clues that narrow down and are never false, a sign before every theft, guards who help, closing time.
//   python3 -m http.server 8123 (repo root), then NODE_PATH=$(npm root -g) node e63334287a3deaa3/wet-paint/tests/clues.js       SHOTS=folder for pictures
const { chromium } = require('playwright'), BASE = process.env.BASE || 'http://localhost:8123', SHOTS = process.env.SHOTS; let bad = 0; const ok = (v, name, x) => { console.log(v ? 'ok  ' : 'FAIL', name, v ? '' : JSON.stringify(x)); if (!v) bad++; };
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), WON = { thief: [900, 900, 900, 900], guard: [900, 900, 900, 900] };
  const open = async (w, h, touch, es) => { const c = await b.newContext({ viewport: { width: w, height: h }, hasTouch: !!touch, isMobile: !!touch }), p = await c.newPage(); p.on('pageerror', e => ok(false, 'page error', e.message)); await p.addInitScript(([won, es]) => { delete Element.prototype.requestPointerLock; localStorage.setItem('wetpaint:levels', JSON.stringify(won)); localStorage.setItem('lang:v1', es ? 'es' : 'en'); }, [WON, es]);
    await p.goto(BASE + '/e63334287a3deaa3/wet-paint/'); await p.waitForFunction(() => window.WP && WP.museum, null, { polling: 100, timeout: 60000 }); await p.waitForFunction(() => !document.getElementById('ls'), null, { polling: 100, timeout: 60000 });      // the loading screen has lifted
   
    await p.evaluate(() => { AutoRes.off(); window.requestAnimationFrame = () => 0; window.go = (l, side) => { WP.twist.only = 'none'; const J = WP.museum.job; J.list(); WP.museum.crowd.people.forEach(q => { if (q.ctl && !q.gone) { const s = WP.museum.crowd.floor.places[(q.n * 7) % 90]; if (q.x < -20) { q.x = s.x; q.z = s.z; } WP.museum.crowd.back(q); } }); document.getElementById(side || 'sideGuard').click(); document.querySelectorAll('#levels button')[l].click(); J.start(); return J; }; }); return p; };
  const p = await open(900, 620);
  if (!await p.evaluate(() => { go(0); return !!WP.museum.job.book; })) { ok(false, 'a guard playing alone has a casebook'); await b.close(); process.exit(1); }

  // somebody who walks from room to room and asks whoever has something to say, but never arrests anybody
  const r = await p.evaluate(() => {
    const M = WP.museum, C = M.crowd, F = C.floor, o = { two: 0, three: 0, most: 0, wrong: 0, runs: 0, peeks: 0, stood: 0, idle: 0, thefts: 0, blind: [], falseRoom: 0, deeds: {} };
    [0, 1, 2, 3].forEach(l => { for (let n = 0; n < 3; n++) {
      const J = go(l), B = J.book, R = J.rogues(), seen = {}; let sign = 0, quiet = 0, steps = [0, 0, 0], hop = 0, moved = -9; const thief = q => R.list.some(t => t.p === q);
      for (let i = 0; i < 9000 && J.state === 'on'; i++) {
        if (J.time > hop) { hop = J.time + 9; const q = F.places[Math.floor(Math.random() * F.places.length)]; if (!q.shut) M.put(q.x, q.z, 0); moved = J.time; } const c = J.clues[0]; if (c && J.time - c.t > 4) { M.put(c.p.x, c.p.z, 0); moved = J.time; } M.step(1 / 20); if (i % 10 === 0) M.frame(0.001); if (J.state !== 'on') break;
        B.files.forEach((f, k) => {
          if (f.t.caught) return; const w = f.where && !f.where.gone, d = f.deed && !f.deed.gone, m = f.look + !!w + !!d, key = [m, f.t.p.id, w && f.where.at, d && f.deed.at].join(); if (d) o.deeds[f.deed.what] = 1;
          if (w) { o.stood++; const at = WP.MAP.at(f.t.p.x, f.t.p.z), to = f.t.to && WP.MAP.at(f.t.to.x, f.t.to.z); if (!(at && at.id === f.where.room) && !(to && to.id === f.where.room)) o.falseRoom++; }
          if (m === 3) { const fit = C.people.filter(q => B.sure(q) && B.fits(q, f) === 3); o.three++; if (fit.some(q => !thief(q))) o.wrong++; }
          if (m === 2 && !seen[k + key]) { seen[k + key] = 1; const fit = C.people.filter(q => B.fits(q, f) === 2 && !thief(q)).length; o.two++; o.most = Math.max(o.most, fit + 1); }
        });
        C.people.forEach(q => { if (q.guard || q.gone || thief(q)) return; if (q.peek && (!J.book.glancers || J.book.files.some(f => f.t.p.id === q.id && !f.t.caught && f.deed && !f.deed.gone && f.deed.what === 'glance'))) o.peeks++; if (i % 10 === 0) { if (q.shown && q.__o && q.__o.shown && q.__o.i === i - 10 && !(C.wild > 0) && Math.hypot(q.x - q.__o.x, q.z - q.__o.z) > 1.2 && J.time - moved > 2) { o.runs++; } q.__o = { x: q.x, z: q.z, i, shown: q.shown }; } });
        if ((J.tip && J.tip.till > J.time) || J.clues.length || J.spots.length || B.files.some(f => !f.t.caught && f.where && !f.where.gone)) { sign = J.time; quiet = 0; } else o.idle = Math.max(o.idle, quiet += 1 / 20);
        J.wanted.forEach((w, k) => { if (w.step > steps[k] && w.step > 2) { o.thefts++; if (J.time - sign > 15) o.blind.push(l + 1); } steps[k] = w.step; });
      } } }); return o; });
  ok(r.two > 40 && r.most <= 3, r.two + ' times two clues: never more than three visitors who fit them', r); ok(r.three > 200 && !r.wrong, 'three clues: only ever a thief fits', r); ok(r.stood > 200 && !r.falseRoom, 'the room on the screen is the one they are in or going to, or it is crossed out', r);
  ok(!r.runs && !r.peeks, 'no visitor runs unless the whole room is in a panic, and none looks over their shoulder where that means something: on the first level, or while it is a clue about somebody dressed like them', r); ok(r.idle <= 15, 'something to go on at least every 15 seconds, for somebody who goes nowhere in particular (longest gap ' + r.idle.toFixed(1) + ' s)', r); ok(r.thefts > 8 && !r.blind.length, r.thefts + ' thefts, each with a sign in the 15 seconds before', r);

  // the right shirt, in the right room, back at the same painting: from now on that is the thief
  const back = await p.evaluate(() => {
    const M = WP.museum, C = M.crowd, F = C.floor, o = { tries: 0, others: 0, won: 0 }; for (let n = 0; n < 30 && o.tries < 5; n++) {
      const J = go(0), t = J.rogues().list[0], w = J.wanted[0], f = J.book.files[0]; M.put(9, 9, 0); M.step(1 / 20); w.step = 2; w.by = t; w.copy = WP.easel.copy(w.id); t.w = w; t.roams = 0; const q = F.places.filter(q => q.work === w.id && !q.shut)[0]; t.p.x = q.x; t.p.z = q.z; t.plan = 'swap'; t.at = 'there'; t.to = q; t.wait = 0; t.rung = w; t.wind = 99;
      M.step(1 / 20); if (J.book.next(f) !== 'look') continue; J.book.tell(f); if (J.book.tell(f) !== 'where') continue; J.book.tell(f); if (!f.deed || f.deed.what !== 'back') continue; o.tries++;
      for (let i = 0; i < 240 && f.deed && !f.deed.gone && f.where && !f.where.gone; i++) { M.step(1 / 20); C.people.forEach(p => { if (p !== t.p && p.id === t.p.id && !p.guard && !p.walk && p.place.work === w.id) o.others++; }); }
    } return o; });
  ok(back.tries > 2 && !back.others, 'while "back at the same painting" stands, nobody dressed like them goes and stands there', back);

  const m = await p.evaluate(() => {
    const M = WP.museum, C = M.crowd, o = {}, hudT = () => { M.frame(0.001); return document.querySelector('.files').textContent; };
    // the button leaves alone whoever the clues rule out
    let J = go(2), t = J.rogues().list[0], f = J.book.files[0], g = J.book.files[1]; g.t.caught = true; J.book.tell(f); C.people.forEach(q => { if (!q.guard && q !== t.p) { C.take(q); q.x = q.z = -30; } }); const x = C.people.find(q => !q.guard && q.id !== t.p.id); M.put(22.5, 26, 0); x.x = 22.5; x.z = 26.8; t.p.x = 22.9; t.p.z = 26.95; t.p.ctl.anim = null; J.step(0.001); o.picks = J.hands === t.p; o.odd = [J.book.fits(x, f), J.book.fits(t.p, f)]; o.said = hudT();
    // crossed out when it stops being true, then gone
    const far = ['cafe', 'shop'].find(r => r !== (t.to || {}).room); /* a room they are not on their way to either */ f.where = { room: far, from: '', at: J.time, gone: 0 }; J.step(0.02); M.frame(0.001); o.crossed = !!document.querySelector('.files s'); for (let i = 0; i < 170; i++) J.book.step(0.05), J.time += 0.05; o.dropped = !f.where || f.where.room !== far;
    // a guard near somebody who runs: in their way, and the room on the radio
    J = go(0); t = J.rogues().list[0]; J.guards.forEach(q => { q.p.gone = false; C.take(q.p); q.p.x = q.p.z = -30; }); C.people.forEach(q => { if (!q.guard && q !== t.p) { C.take(q); q.x = q.z = -30; } }); M.put(22.5, 31, Math.PI); t.p.x = 22.5; t.p.z = 24; const h = J.guards[0]; h.p.gone = false; h.p.x = 22.5; h.p.z = 22.8; h.p.yaw = 0; J.guards.slice(1).forEach(q => { q.p.gone = true; }); J.rogues().scare(t.p.x, t.p.z, 5); J.tip = null; o.held = false; for (let i = 0; i < 60; i++) { M.step(1 / 20); o.held = o.held || t.slow > 0; o.help = o.help || h.mode === 'help'; } o.call = !!(J.tip && J.tip.fled);
    // closing time
    J = go(0); J.time = 420.5; M.frame(0.02); o.clock = document.getElementById('shutsIn').hidden ? '' : document.getElementById('shutsIn').textContent; J.time = 479.99; J.rogues().list[0].plan = 'roam'; for (let i = 0; i < 40; i++) J.step(0.05); o.end = [J.state, document.getElementById('cardT').textContent, document.getElementById('cardS').textContent];
    // the ? over who still fits: first level, first two rounds as the guard
    const marks = l => { const J = go(l), f = J.book.files[0], t = f.t; J.book.tell(f); f.deed = { what: 'glance', room: '', at: 0, gone: 0 }; C.people.forEach(q => { if (!q.guard && q !== t.p) { C.take(q); q.x = q.z = -30; } }); M.put(22.5, 27, Math.PI); t.p.x = 22.5; t.p.z = 23.5; t.p.go = 0; J.spots.length = 0; M.frame(0.001); M.frame(0.001); return document.querySelectorAll('.badge.may.on').length; };
    J.list(); const lv = localStorage.getItem('wetpaint:levels'); o.kept = JSON.parse(lv).guardRounds; o.late = marks(0); o.rule = []; go(0, 'sideThief'); o.rule.push(!!C.rule); go(0); o.rule.push(!!C.rule); WP.museum.job.list(); o.rule.push(!!C.rule); return o; });
  ok(m.picks && m.odd[0] < 0 && m.odd[1] > 0, 'the button takes whoever the clues fit, not whoever they rule out', m); ok(/Blue tee|Red hoodie|White tee/.test(m.said), 'what you know stays on the screen', m); ok(m.crossed && m.dropped, 'and is crossed out once it no longer holds', m);
  ok(m.help && m.held && m.call, 'a guard near a running thief gets in the way and calls the room', m); ok(/1:00|0:59/.test(m.clock) && m.end[0] === 'shut' && /Closing/.test(m.end[1]) && /before closing/.test(m.end[2]), 'the museum shuts after eight minutes, with a clock on the screen', m); ok(m.kept > 2 && m.late === 0, 'no ? once two rounds have been played', m); ok(m.rule.join() === 'false,true,false', 'the visitors go where they like in every other kind of round', m);
  await p.context().close();

  // phones: everything a guard has on the screen, in both languages, inside it and clear of each other
  for (const [w, h, es] of [[1280, 720, 0], [390, 844, 1], [360, 640, 1], [844, 390, 1], [740, 360, 1], [568, 320, 1]]) {
    const q = await open(w, h, w < 1000, es); await q.evaluate(() => { localStorage.removeItem('x'); const M = WP.museum, C = M.crowd, J = go(1); J.book.files.forEach((f, i) => { f.look = true; f.where = { room: i ? 'landscape' in WP.MAP.room ? 'landscape' : 'grand' : f.t.to ? WP.MAP.at(f.t.to.x, f.t.to.z).id : 'grand', from: '', at: 1, gone: i ? 1 : 0 }; f.deed = { what: i ? 'back' : 'prints', work: 'x', room: '', at: 1, gone: 0 }; }); M.put(22.5, 31, Math.PI); J.toast('Somebody saw something. Walk up to them.'); M.frame(0.001); M.frame(0.001); }); await q.waitForTimeout(700); const o = await q.evaluate(() => { const out = [];
      const rect = e => { const k = e.getBoundingClientRect(); return [k.left, k.top, k.right, k.bottom].map(Math.round); }, vis = e => e && !e.hidden && e.getBoundingClientRect().width > 0, R = ['.goal', '.files', '.chips3', '#toast', '#shutsIn'].map(s => [s, document.querySelector(s)]).filter(e => vis(e[1])).map(e => [e[0], rect(e[1])]);
      R.forEach(e => { if (e[1][0] < -1 || e[1][1] < -1 || e[1][2] > innerWidth + 1 || e[1][3] > innerHeight + 1) out.push('off ' + e); }); R.forEach((e, i) => R.slice(i + 1).forEach(f => { if (e[1][0] < f[1][2] - 1 && f[1][0] < e[1][2] - 1 && e[1][1] < f[1][3] - 1 && f[1][1] < e[1][3] - 1) out.push(e + ' over ' + f); })); return { out, rows: document.querySelectorAll('.files div').length, low: Math.round(document.getElementById('job').getBoundingClientRect().bottom / innerHeight * 100), said: document.querySelector('.files').textContent }; });
    ok(o.rows === 2 && !o.out.length, w + 'x' + h + (es ? ' es' : '') + ': two thieves, three clues each, nothing over anything (down to ' + o.low + '% of the screen)', o); if (SHOTS) await q.screenshot({ path: SHOTS + '/clues-' + w + '.png' }); await q.context().close();
  }
  // a newcomer's first round: the ? once two clues are in
  const n = await open(900, 620), may = await n.evaluate(() => { const J = go(0), M = WP.museum, C = M.crowd, f = J.book.files[0], t = f.t, on = () => { M.frame(0.001); M.frame(0.001); return document.querySelectorAll('.badge.may.on').length; }; C.people.forEach(q => { if (!q.guard && q !== t.p) { C.take(q); q.x = q.z = -30; } }); M.put(22.5, 27, Math.PI); t.p.x = 22.5; t.p.z = 23.5; t.p.go = 0; t.plan = 'roam'; t.at = 'there'; t.left = 99; t.to = { x: 22.5, z: 23.5, a: 0 }; J.spots.length = 0; J.book.tell(f); const one = on(); f.deed = { what: 'glance', room: '', at: 0, gone: 0 }; return [one, on()]; });
  ok(may[0] === 0 && may[1] === 1, 'a new guard sees a ? over whoever still fits, after the second clue', may); if (SHOTS) await n.screenshot({ path: SHOTS + '/clues-may.png' });
  await b.close(); console.log(bad ? bad + ' failed' : 'all good'); process.exit(bad ? 1 : 0);
})();
