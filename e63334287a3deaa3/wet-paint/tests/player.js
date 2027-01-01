// Wet Paint: what gets in a player's way. Walking on into furniture leads round it, never along a wall; the arrest prompt only names whoever the guard faces;
// the cards say what is true (one thief left, no radio, a picture to carry out first, "Caught!" at once); and no message covers the prompt, a label or a button.
//   python3 -m http.server 8123 (repo root), then NODE_PATH=$(npm root -g) node e63334287a3deaa3/wet-paint/tests/player.js
const { chromium } = require('playwright'), BASE = process.env.BASE || 'http://localhost:8123';
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); let bad = 0; const ok = (v, t, x) => { if (!v) bad++; console.log((v ? 'ok   ' : 'FAIL ') + t + (x === undefined ? '' : '   ' + JSON.stringify(x))); };
  const open = async (w, h, touch, lang) => {
    const c = await b.newContext({ viewport: { width: w, height: h }, hasTouch: !!touch, isMobile: !!touch }), p = await c.newPage(); p.on('pageerror', e => ok(false, 'page error', e.message));
    await p.addInitScript(l => { delete Element.prototype.requestPointerLock; window.requestAnimationFrame = () => 0; localStorage.setItem('lang:v1', l); localStorage.setItem('wetpaint:levels', '{"thief":[9,9,9,9],"guard":[9,9,9,9],"guardRounds":9}'); }, lang || 'en');
    await p.goto(BASE + '/e63334287a3deaa3/wet-paint/', { timeout: 120000 }); await p.waitForFunction(() => window.WP && WP.museum && !document.getElementById('ls'), null, { polling: 100, timeout: 120000 });
    await p.evaluate(() => { const M = WP.museum, J = M.job; WP.twist.only = 'none'; window.M = M; window.J = J;
      window.begin = (side, lv) => { M.crowd.people.forEach(q => { if (!q.guard && q.ctl) M.crowd.back(q); }); J.list(); document.getElementById(side).click(); document.querySelectorAll('#levels button')[lv].click(); J.start(); };
      window.empty = () => { M.crowd.people.forEach(q => { if (q.guard) q.gone = true; else { M.crowd.take(q); q.x = 5; q.z = 6; } }); };
      window.text = id => document.querySelector(id).textContent; });
    return p;
  };
  let p = await open(400, 240), r;

  // ---- holding "forward" from 1,500 places in 1,500 directions, three seconds each, alone in the museum
  r = await p.evaluate(() => {
    J.wander(); empty(); const A = WP.MAP, F = M.crowd.floor.places.filter(q => !q.shut), kind = (x, z) => A.kind[A.cj(z) * A.W + A.ci(x)], out = { walks: 0, furniture: 0, stuck: 0, wall: 0, drift: 0 }; let s = 5; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647;
    for (let n = 0; n < 1500; n++) {
      const f = F[Math.floor(rnd() * F.length)], a = rnd() * 6.283, sx = Math.sin(a), cx = Math.cos(a); M.put(f.x, f.z, a); let still = 0, hit = ''; M.keys.up = true;
      for (let k = 0; k < 60; k++) { const x = M.pos.x, z = M.pos.z; M.face(a, 0.2); M.step(0.05); if (k > 5 && (M.pos.x - x) * sx + (M.pos.z - z) * cx < 0.0075) { still++; if (!hit) { hit = 'furniture'; for (let d = 0.3; d < 1.6; d += 0.1) for (const o of [-0.25, 0, 0.25]) if (kind(M.pos.x + sx * d + cx * o, M.pos.z + cx * d - sx * o) === 1) hit = 'wall'; } } }
      M.keys.up = false; out.walks++; if (hit) out[hit]++; if (hit === 'furniture' && still > 20) out.stuck++;
    }
    // square on to a picture: that is where somebody wants to stay
    J.fit.forEach(w => { const q = F.filter(f => f.work === w.id)[0]; if (!q) return; M.put(w.x + w.nx * 1.1, w.z + w.nz * 1.1, Math.atan2(-w.nx, -w.nz)); const x = M.pos.x, z = M.pos.z; M.keys.up = true; for (let k = 0; k < 40; k++) { M.face(Math.atan2(-w.nx, -w.nz), 0.2); M.step(0.05); } M.keys.up = false; out.drift = Math.max(out.drift, Math.abs((M.pos.x - x) * w.nz - (M.pos.z - z) * w.nx)); });
    return out;
  });
  ok(r.stuck < 42, 'walking on into furniture leads round it (34 of 1,500 walks stuck for a second or more, most of them at the rope of a picture; it was 50 with a look to each side only, 120 without)', r); ok(r.drift < 0.35, 'and nobody drifts away from a picture they walk up to', r.drift);

  // ---- along every piece of furniture, running, 45 degrees off square, a second at a time: how often that ends in a dead stop
  r = await p.evaluate(() => {
    const A = WP.MAP, out = { walks: 0, stops: 0, where: {} }, R = 0.4, key = (i, j) => j * A.W + i, free = (x, z) => { for (let a = 0; a < 6.28; a += 0.39) if (A.blocked(x + Math.sin(a) * R, z + Math.cos(a) * R)) return false; return !!A.at(x, z); };
    const seen = new Uint8Array(A.W * A.D), todo = [key(A.ci(22.5), A.cj(31))]; seen[todo[0]] = 1; const at = c => [A.x0 + (c % A.W + 0.5) * A.CELL, A.z0 + (Math.floor(c / A.W) + 0.5) * A.CELL];
    while (todo.length) { const c = todo.pop(); [c - 1, c + 1, c - A.W, c + A.W].forEach(n => { if (n >= 0 && n < seen.length && !seen[n] && free(...at(n))) { seen[n] = 1; todo.push(n); } }); }
    for (let j = 0; j < A.D; j++) for (let i = 0; i < A.W; i++) {
      const x = A.x0 + (i + 0.5) * A.CELL, z = A.z0 + (j + 0.5) * A.CELL; if (!seen[key(i, j)]) continue;
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        let hit = false; for (let d = 1; d < 4 && !hit; d++) { const c = key(i + dx * d, j + dz * d); if (A.kind[c] === 1) break; hit = A.blocked(x + dx * d * A.CELL, z + dz * d * A.CELL); } if (!hit) continue;
        for (const s of [-1, 1]) { const a = Math.atan2(dx, dz) + s * Math.PI / 4; M.put(x, z, a); M.keys.up = M.keys.run = true; let went = 0; for (let k = 0; k < 20; k++) { const px = M.pos.x, pz = M.pos.z; M.face(a, 0.2); M.step(0.05); if (k > 11) went += Math.hypot(M.pos.x - px, M.pos.z - pz); } M.keys.up = M.keys.run = false; out.walks++; if (went < 0.15) { let wall = 0; for (const o of [-0.25, 0, 0.25]) for (let d = 0.2; d < 1; d += 0.08) { const wx = M.pos.x + Math.sin(a) * d + Math.cos(a) * o, wz = M.pos.z + Math.cos(a) * d - Math.sin(a) * o; if (A.blocked(wx, wz)) { if (A.kind[key(A.ci(wx), A.cj(wz))] === 1 || !A.at(wx, wz)) wall++; break; } } if (wall > 1) { out.walls = (out.walls || 0) + 1; continue; } out.stops++; const q = A.at(M.pos.x, M.pos.z), n = q ? q.id : '?'; out.where[n] = (out.where[n] || 0) + 1; } }
      }
    }
    return out;
  });
  ok(r.stops < 105, 'running along furniture at 45 degrees seldom ends in a dead stop (70 of 2,842; it was 222; what is left are corners of rooms and gaps too narrow for a body)', r);

  // ---- the arrest prompt
  r = await p.evaluate(() => {
    const out = {}, put = (q, a, d) => { q.x = M.pos.x + Math.sin(a) * d; q.z = M.pos.z + Math.cos(a) * d; }; begin('sideGuard', 2); empty(); M.put(22.5, 29, Math.PI); const q = M.crowd.people.filter(v => !v.guard && !J.rogues().of(v))[0];
    const at = (a, d, run) => { q.go = 0; put(q, Math.PI + a, d); M.pos.x = 22.5; M.pos.z = 29; M.face(Math.PI, 0.2); put(q, Math.PI + a, d); M.step(0.001); if (run) { q.go = 3.2; M.step(0.001); } return J.info().task; };
    out.front = at(0, 1.1); at(3, 3); out.beside = at(1.4, 0.75); at(3, 3); out.passing = at(1.0, 1.2); at(3, 3); out.behind = at(3, 0.7); at(3, 3); out.runner = at(1.0, 1.2, true); return out;
  });
  ok(/arrest/.test(r.front || '') && !r.beside && !r.passing && !r.behind, 'the prompt names whoever the guard faces, not everybody who walks by', r); ok(/arrest/.test(r.runner || ''), 'somebody who runs is still easy to grab', r.runner);

  // ---- cards that are true
  r = await p.evaluate(() => {
    const out = {}; begin('sideGuard', 2); empty(); const R = J.rogues(), a = R.list[0], frame = () => M.step(0.001); frame(); out.two = text('.goal b');
    M.put(22.5, 29, Math.PI); J.guards[0].p.gone = false; M.crowd.take(J.guards[0].p); const g = J.guards[0].p; g.x = 22.5; g.z = 24; a.p.x = 22.5; a.p.z = 22; a.plan = 'flee'; a.to = { x: 22.5, z: 11, room: 'court' }; for (let k = 0; k < 8 && !J.tip; k++) M.step(0.03); out.call = text('#toast'); out.ran = text('.goal b');
    J.tip = J.tip || { room: 'court', x: 0, z: 0, till: 1e9, fled: 'Blue tee', who: a.p }; J.tip.till = 1e9; g.x = 5; g.z = 6; J.guards[0].p.gone = true; for (let k = 0; k < 60 && !a.caught; k++) { a.p.x = 22.5; a.p.z = 28; a.p.go = 0; M.pos.x = 22.5; M.pos.z = 29; M.face(Math.PI, 0.2); M.keys.act = true; M.step(0.05); } M.keys.act = false; out.caught = a.caught; frame(); out.after = text('.goal b'); out.tip = !!J.tip;
    J.wanted.forEach(w => { w.step = 4; }); return out;
  });
  ok(r.two === 'Find the two thieves' && r.caught && r.after === 'Find the other thief' && !r.tip, 'one of two caught: the card stops sending you after them', r); ok(/thief/.test(r.call) && !/Radio/.test(r.call), 'no radio on the level without one', r.call);
  r = await p.evaluate(() => {      // running out of arrests with one of two caught
    begin('sideGuard', 1); empty(); const R = J.rogues(), a = R.list[0], seize = q => { for (let k = 0; k < 120 && !(q.ctl && q.ctl.anim === 'caught'); k++) { q.x = 22.5; q.z = 28; q.go = 0; M.pos.x = 22.5; M.pos.z = 29; M.face(Math.PI, 0.2); M.keys.act = true; M.step(0.05); } M.keys.act = false; for (let k = 0; k < 60; k++) M.step(0.05); q.x = 5; q.z = 6; }; seize(a.p); M.crowd.people.filter(v => !v.guard && !R.of(v) && !(v.sit > 0) && !v.trip).slice(0, 8).forEach(v => { if (J.arrests > 0 && J.state === 'on') seize(v); }); for (let k = 0; k < 80 && !J.card; k++) M.step(0.05); return { t: text('#cardT'), s: text('#cardS'), left: J.arrests };
  });
  ok(r.t === 'Out of arrests' && /You caught one of the two/.test(r.s), 'the end card says that one was caught', r);
  r = await p.evaluate(() => {
    const out = {}; begin('sideThief', 0); empty(); M.put(22.5, 29, Math.PI); J.wanted[0].step = 3; J.hud(); M.step(0.001); const lead = () => { M.frame(0.001); return document.querySelector('#pin use').getAttribute('href') === '#i-out' ? 'out' : 'next'; }; out.to = [lead()]; out.one = [text('.goal b'), text('.gsub')]; J.fakes.push({ k: 1, age: 0, holds: 9, done: false, free() {}, group: {} }); J.hud(); out.to.push(lead()); out.hurry = [text('.goal b'), text('.gsub')]; J.fakes.length = 0; J.wanted[1].step = 3; J.hud(); M.step(0.001); out.both = text('.goal b'); J.wanted[2].step = 3; J.hud(); M.step(0.001); out.to.push(lead()); out.all = [text('.goal b'), text('.gsub')];
    const g = J.guards[0]; g.p.gone = false; M.crowd.take(g.p); g.p.x = 22.5; g.p.z = 29.6; J.caught(g); M.step(0.03); out.caught = [text('#toast'), document.getElementById('toast').classList.contains('on')]; return out;
  });
  ok(r.one[0] === 'Bank it, or go on' && r.to[0] !== 'out' && r.both === 'Bank them, or go on' && r.hurry[0] === 'Take it outside' && r.to[1] === 'out' && r.all[0] === 'Get out!' && r.to[2] === 'out', 'with pictures left, the card and the arrows go on to the next one, unless a fake is running', r); ok(r.caught[0] === 'Caught!' && r.caught[1], '"Caught!" the moment it happens', r.caught); await p.context().close();

  // ---- the boxes of everything on the screen at a picture, with the longest message: alone, watched, and chased; then on the painting page
  for (const [w, h, t] of [[1366, 768], [1280, 600], [1024, 700], [820, 620], [640, 360], [844, 390, 1], [667, 375, 1], [568, 320, 1], [390, 844, 1], [360, 640, 1]]) for (const lang of ['en', 'es']) {
    p = await open(w, h, t, lang);
    r = await p.evaluate(async () => {
      const out = [], wait = () => new Promise(q => setTimeout(q, 450)), LONG = 'They know your face: keep your distance, or stand with two visitors.', IDS = ['#do', '#doBtn', '#toast', '#label', '#watch', '.goal', '.chips3', '#mini', '#shutsIn'], seen = {};
      const box = id => { const e = document.querySelector(id), c = e && getComputedStyle(e), q = e && e.getBoundingClientRect(); return !e || +c.opacity < 0.1 || c.display === 'none' || c.visibility === 'hidden' || !q.width ? null : q; };
      const check = mode => { const B = IDS.map(box); IDS.forEach((k, i) => { if (B[i]) seen[mode + k] = 1; for (let j = i + 1; j < IDS.length; j++) { const a = B[i], c = B[j]; if (a && c && a.left < c.right - 1 && c.left < a.right - 1 && a.top < c.bottom - 1 && c.top < a.bottom - 1) out.push(mode + ': ' + k + ' over ' + IDS[j]); } }); };
      begin('sideThief', 2); empty(); await Promise.all(J.wanted.map(v => new Promise(q => WP.ART.when(v.id, q)))); const v = J.wanted[0], q = M.crowd.floor.places.filter(f => f.work === v.id && !f.shut)[0]; M.put(v.p.x + v.p.nx * 1.2, v.p.z + v.p.nz * 1.2, Math.atan2(-v.p.nx, -v.p.nz)); if (!J.near()) M.put(q.x, q.z, Math.atan2(-v.p.nx, -v.p.nz)); for (let i = 0; i < 6; i++) M.frame(0.05); const g = J.guards[0];
      for (const mode of ['alone', 'watched', 'chased']) {
        if (mode !== 'alone') { g.p.gone = false; M.crowd.take(g.p); g.p.x = M.pos.x + v.p.nx * 1.3; g.p.z = M.pos.z + v.p.nz * 1.3; g.p.yaw = Math.atan2(-v.p.nx, -v.p.nz); if (mode === 'chased') { g.mode = 'chase'; g.sus = 1; g.wait = 99; g.lost = 0; } else { g.mode = 'look'; g.sus = 0.3; g.at = { x: g.p.x, z: g.p.z }; g.wait = 0; M.keys.act = true; } M.frame(0.03); M.frame(0.03); M.keys.act = false; }
        J.toast(LONG, true); M.frame(0.001); await wait(); check(mode);
      }
      begin('sideThief', 2); empty(); await Promise.all(J.wanted.map(v => new Promise(q => WP.ART.when(v.id, q)))); J.wanted.forEach(f => { f.step = 1; }); M.put(22.5, 27, 0); M.frame(0.05); M.keys.act = M.keys.tap = true; M.frame(0.03); M.keys.act = false; M.frame(0.03); if (!document.body.classList.contains('painting')) out.push('no painting page: ' + JSON.stringify(J.info())); J.toast('The paint is running', true); M.frame(0.001); await wait(); const m = box('#toast'); let n = 0;
      document.querySelectorAll('#easel header button').forEach(e => { const c = e.getBoundingClientRect(); n++; if (m && m.left < c.right && c.left < m.right && m.top < c.bottom && c.top < m.bottom) out.push('painting: #toast over ' + (e.id || 'a picture')); });
      return { out, seen: ['alone#do', 'alone#toast', 'watched#watch', 'chased#watch'].filter(k => !seen[k]), buttons: n, toast: !!m };
    });
    ok(!r.out.length && !r.seen.length && r.toast && r.buttons, w + 'x' + h + ' ' + lang + ': nothing covers a message, the prompt, a label or a button', r); await p.context().close();
  }
  // ---- the guard's screen with two clues each about two thieves: the pictures to protect stay, and a far witness says how far
  for (const [w, h, t] of [[1366, 768], [640, 360], [844, 390, 1], [667, 375, 1], [568, 320, 1], [390, 844, 1], [360, 640, 1]]) for (const lang of ['en', 'es']) {
    p = await open(w, h, t, lang);
    r = await p.evaluate(async () => {
      begin('sideGuard', 1); empty(); J.book.files.forEach(f => { f.look = true; f.where = { room: 'antiq', from: '', at: 1, gone: 0 }; f.deed = { what: 'back', work: 'x', room: '', at: 1, gone: 0 }; }); M.put(22.5, 30, Math.PI); J.clues = [{ p: { x: 22, z: 20 }, id: 'sam', file: J.book.files[0], t: J.time }]; J.toast('Somebody saw something. Walk up to them.'); M.frame(0.001); M.frame(0.001); await new Promise(q => setTimeout(q, 450));
      const IDS = ['#toast', '.goal', '.files', '.chips3', '#plate', '#mini', '#shutsIn'], out = [], B = IDS.map(k => { const e = document.querySelector(k), c = getComputedStyle(e), q = e.getBoundingClientRect(); return +c.opacity < 0.1 || c.visibility === 'hidden' || !q.width ? null : q; });
      IDS.forEach((k, i) => { for (let j = i + 1; j < IDS.length; j++) { const a = B[i], c = B[j]; if (a && c && a.left < c.right - 1 && c.left < a.right - 1 && a.top < c.bottom - 1 && c.top < a.bottom - 1) out.push(k + ' over ' + IDS[j]); } }); const ask = document.querySelector('.badge.ask.on');
      return { out, chips: [...document.querySelectorAll('.chip')].filter(e => e.offsetWidth > 0).length, far: ask && ask.getAttribute('data-far') };
    });
    ok(!r.out.length && r.chips === 3 && /^\d+ m$/.test(r.far || ''), w + 'x' + h + ' ' + lang + ': clues and all three pictures fit, and the witness says how far', r); await p.context().close();
  }
  // ---- a message while the arrest prompt is up, with clues on the card and with the long card of somebody to look for
  for (const [w, h, t] of [[640, 360], [844, 390, 1], [667, 375, 1], [667, 331, 1], [568, 320, 1], [390, 844, 1], [360, 640, 1]]) for (const lang of ['en', 'es']) {
    p = await open(w, h, t, lang);
    r = await p.evaluate(async () => { const out = []; let seen = 0; const bx = []; for (const how of ['clues', 'heard']) {
      begin('sideGuard', 1); empty(); J.guards.forEach(g => { M.crowd.take(g.p); g.p.x = 9; g.p.z = 3; }); if (how === 'clues') J.book.files.forEach(f => { f.look = true; f.where = { room: 'antiq', from: '', at: 1, gone: 0 }; f.deed = { what: 'back', work: 'x', room: '', at: 1, gone: 0 }; }); else { J.known = ['sam', 'dev']; J.heard = { id: 'sam', what: 'paint', room: 'x', at: 'antiq', t: J.time }; }
      M.put(22.5, 29, Math.PI); const v = M.crowd.people.find(q => !q.guard && !q.gone && q.id === 'sam'); v.x = 22.5; v.z = 28; v.go = 0; J.toast('Somebody saw something. Walk up to them.'); M.frame(0.02); v.x = 22.5; v.z = 28; M.frame(0.02); await new Promise(q => setTimeout(q, 500));
      const IDS = ['#toast', '#do', '#doBtn', '.goal', '.files', '.chips3', '#plate', '#mini', '#shutsIn'], B = IDS.map(k => { const e = document.querySelector(k), c = getComputedStyle(e), q = e.getBoundingClientRect(); return +c.opacity < 0.1 || c.visibility === 'hidden' || !q.width || !q.height ? null : q; }); if (B[0] && B[1]) seen++; const zz = k => { const q = document.querySelector(k).getBoundingClientRect(); return k + [q.left, q.top, q.right, q.bottom].map(Math.round).join(); }; bx.push(how, zz('#toast'), zz('#do'), zz('.chips3'), zz('#label'), zz('#hint'));
      B.forEach((a, i) => { if (a && (a.left < 0 || a.right > innerWidth || a.bottom > innerHeight)) out.push(how + ': ' + IDS[i] + ' off the screen'); B.slice(i + 1).forEach((c, j) => { if (a && c && a.left < c.right - 1 && c.left < a.right - 1 && a.top < c.bottom - 1 && c.top < a.bottom - 1) out.push(how + ': ' + IDS[i] + ' over ' + IDS[i + 1 + j]); }); }); }
     return { out, seen, boxes: out.length ? bx : 0 }; });
    ok(!r.out.length && r.seen === 2, w + 'x' + h + ' ' + lang + ': a message and the arrest prompt never cover each other', r); await p.context().close();
  }
  await b.close(); console.log(bad ? bad + ' FAILED' : 'all passed'); process.exit(bad ? 1 : 0);
})();
