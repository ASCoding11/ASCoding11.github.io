// Wet Paint: does a round still work? Every painting on offer can be sketched, a guard who sees you misbehave comes after
// you and arrests you, the lock can be picked, and a finished job can be carried out. Steps the game by hand, no drawing.
//   python3 -m http.server 8123 (repo root), then NODE_PATH=$(npm root -g) node e63334287a3deaa3/wet-paint/tests/round.js
const { chromium } = require('playwright'), BASE = process.env.BASE || 'http://localhost:8123';
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 400, height: 240 } }), errors = []; let bad = 0;
  const ok = (v, name, x) => { console.log(v ? 'ok  ' : 'FAIL', name, v ? '' : JSON.stringify(x)); if (!v) bad++; };
  p.on('pageerror', e => errors.push(e.message)); await p.addInitScript(() => { delete Element.prototype.requestPointerLock; window.requestAnimationFrame = () => 0; });
  await p.goto(BASE + '/e63334287a3deaa3/wet-paint/'); await p.waitForFunction(() => window.WP && WP.museum, null, { polling: 100, timeout: 45000 });
  await p.evaluate(() => { WP.twist.only = 'none'; AutoRes.off(); return Promise.all(Object.keys(WP.PAINTINGS).map(k => new Promise(r => { if (WP.ART.loaded(k)) r(); else { WP.ART.when(k, r); setTimeout(r, 20000); } }))); });
  const r = await p.evaluate(() => {
    const M = WP.museum, J = M.job, K = M.keys, out = { cant: [], chase: {} }, stand = q => M.crowd.floor.places.filter(s => s.work === q.id && !s.shut).sort((a, b) => Math.hypot(a.x - q.x, a.z - q.z) - Math.hypot(b.x - q.x, b.z - q.z))[0], aside = () => J.guards.forEach(g => { M.crowd.take(g.p); g.p.x = 9; g.p.z = 3; });
    for (const q of J.fit) {
      J.list(); J.wanted[0].p = q; J.wanted[0].id = q.id; J.start(); J.wanted[1].step = J.wanted[2].step = 4; aside(); const s = stand(q); M.put(s.x, s.z); K.act = true;
      for (let i = 0; i < 60 && J.wanted[0].step < 1; i++) J.step(1 / 20); K.act = false; if (J.wanted[0].step < 1) out.cant.push(q.id);
    }
    out.fit = J.fit.length;
    for (const how of ['run', 'staff', 'walk']) {             // three metres in front of a guard in the middle of the Grand Gallery (or the staff corridor): running, trespassing, or just strolling
      J.list(); J.start(); aside(); const g = J.guards[0], staff = how === 'staff', x = staff ? 20 : 22.5, z = staff ? 5.6 : 23.4; g.p.x = x; g.p.z = z; g.p.yaw = Math.PI; if (staff) g.p.yaw = -Math.PI / 2;
      g.mode = 'look'; g.at = { x: x, z: z }; g.sus = 0.35; M.put(staff ? x - 3 : x, staff ? z : z - 3, 0); let s = 0; for (; s < 8 && g.mode !== 'chase'; s += 1 / 20) { if (how === 'run') { M.face(Math.sin(s * 3 + 0.01) > 0 ? Math.PI / 2 : -Math.PI / 2, 0.17); K.up = K.run = true; } M.step(1 / 20); } K.up = K.run = false; out.chase[how] = [g.mode, +s.toFixed(1)];
      if (how !== 'run') continue;
      const n = J.arrests; for (let i = 0; i < 600 && !(J.pen && J.state === 'on'); i++) M.step(1 / 20); out.caught = [J.arrests, n, J.pen, J.state]; M.put(21.3, 3.75, 0); K.act = true; for (let i = 0; i < 160 && J.pen; i++) M.step(1 / 20); K.act = false; out.free = !J.pen;
    }
    out.waits = [];                                        // somebody stands at the painting you want to swap: they move on, and soon
    for (let n = 0; n < 40 && out.waits.length < 5; n++) {
      J.list(); J.start(); aside(); for (let i = 0; i < 40 + n * 5; i++) M.step(1 / 20); const at = (q, p) => !p.guard && !p.walk && !p.ctl && p.leg.place.work === q.id && Math.hypot(p.x - p.leg.place.x, p.z - p.leg.place.z) < 0.5 && p.leg.t2 - M.crowd.time() > 9, q = J.fit.find(q => q.room !== J.wanted[1].p.room && q.room !== J.wanted[2].p.room && M.crowd.people.some(p => at(q, p)) && !out.waits.some(w => w[0] === q.id)); if (!q) continue;       // in a room of its own, or another of the three may be the nearer one
      const w = J.wanted[0]; w.p = q; w.id = q.id; w.copy = WP.easel.copy(q.id); WP.easel.auto(w.copy, 1, 0); w.step = 2; const s = stand(q); let t = 0; for (; t < 30; t += 1 / 20) { aside(); M.put(s.x, s.z); M.step(1 / 20); K.act = true; if (w.prog > 0) break; } K.act = false; out.waits.push([q.id, +t.toFixed(1)]);
    }
    J.list(); J.start(); aside(); J.wanted.forEach(w => { w.copy = WP.easel.copy(w.id); WP.easel.auto(w.copy, 1, 0); w.step = 2; });
    J.wanted.forEach(w => { const s = stand(w.p); M.crowd.people.forEach(q => { if (!q.guard && Math.hypot(q.x - w.p.x, q.z - w.p.z) < 5) { M.crowd.take(q); q.x = 22.5; q.z = 33; } }); aside(); M.put(s.x, s.z); K.act = true; for (let i = 0; i < 120 && w.step < 3; i++) J.step(1 / 20); K.act = false; }); out.swapped = J.wanted.map(w => w.step);
    M.put(J.OUT[0].x, J.OUT[0].z); for (let i = 0; i < 200 && !J.card; i++) J.step(1 / 20); out.end = J.state; out.fakes = [...document.querySelectorAll('#cardPics .fake figcaption span')].map(q => q.textContent); const say = document.getElementById('cardS'); out.said = [say.textContent]; BackRoomLang.set('es'); out.said.push(say.textContent); BackRoomLang.set('en'); out.said.push(say.textContent); return out;
  });
  // the witnesses in a guard's round: what they say a visitor wears is what js/cast.js puts on him, and each clue is about a thief who was there
  const c = await p.evaluate(() => {
    const M = WP.museum, J = M.job, out = { looks: [], seen: [], bad: [], told: 0 };
    const hue = { Blue: (r, g, b) => b > r && b > g, Red: (r, g, b) => r > 1.6 * g && r > 1.6 * b, Green: (r, g, b) => g > r && g > b, White: (r, g, b) => Math.min(r, g, b) > 205 };
    WP.CAST.filter(q => q.role === 'visitor').forEach(q => { const l = J.LOOKS[q.id], h = hue[(l || '').split(' ')[0]], v = parseInt(q.make().colors.top.slice(1), 16); out.looks.push([q.id, l, !!l && q.tag.indexOf(l) === 0, !!h && h(v >> 16, v >> 8 & 255, v & 255)]); });
    for (let n = 0; n < 4 && out.seen.length < 6; n++) {
      J.list(); document.getElementById('sideGuard').click(); J.start(); M.put(22.5, 34);
      for (let i = 0; i < 4000 && J.state === 'on' && out.seen.length < 6; i++) {
        M.step(1 / 20);
        J.clues.slice().forEach(q => {
          if (q.__seen) return; q.__seen = true; const t = J.rogues().list.find(t => !t.caught && t.p.id === q.id && Math.hypot(t.p.x - q.p.x, t.p.z - q.p.z) < 9.6 && (WP.MAP.at(t.p.x, t.p.z) || {}).id === q.at);
          out.seen.push(q.what + ' ' + q.id + ' ' + q.at); if (!t) out.bad.push(q.what + ' ' + q.id + ' ' + q.at);
          M.put(q.p.x, q.p.z); M.step(1 / 20); if (q.heard && J.heard && J.known.indexOf(q.id) >= 0) out.told++; M.put(22.5, 34);
        });
      }
    }
    return out;
  });
  ok(c.looks.length === 3 && c.looks.every(l => l[2] && l[3]), 'three sorts of visitor, and witnesses know what each wears (LOOKS in js/heist.js against js/cast.js)', c.looks); ok(c.seen.length >= 6 && !c.bad.length, c.seen.length + ' clues, each about a thief who was there', c); ok(c.told === c.seen.length, 'and told when you walk up', c);
  // a picture with no frame runs on into its margin on the sheet, on every side and corner, so that nothing foreign bleeds in from far off
  const edges = await p.evaluate(() => { let n = 0; const bad = []; ['hall', 'grand', 'shop', 'cloak', 'cafe'].forEach(k => { const s = WP.ART.sheets[k], g = s.canvas.getContext('2d'); s.paint(); s.items.filter(u => u.def.frame === 'none' && !u.def.tile).forEach(u => { const at = (x, y) => g.getImageData(u.x + x, u.y + y, 1, 1).data.join(), w = u.pw, h = u.ph, x = w >> 1, y = h >> 1; n++;
    if (at(-1, y) !== at(0, y) || at(-6, y) !== at(0, y) || at(w + 5, y) !== at(w - 1, y) || at(x, -6) !== at(x, 0) || at(x, h + 5) !== at(x, h - 1) || at(-6, -6) !== at(0, 0) || at(w + 5, -6) !== at(w - 1, 0) || at(-6, h + 5) !== at(0, h - 1) || at(w + 5, h + 5) !== at(w - 1, h - 1)) bad.push(k + '/' + u.id); }); }); return { n, bad }; });
  ok(edges.n > 40 && !edges.bad.length, 'pictures without a frame run on into their margins', edges);
  // the card, the marker and the messages: all three together, or whatever your furthest picture needs once you do them one by one
  const goal = await p.evaluate(() => {
    const M = WP.museum, J = M.job, out = []; J.list(); document.getElementById('sideThief').click(); J.start(); M.put(22.5, 33, Math.PI);
    [[0, 0, 0], [1, 0, 0], [1, 1, 1], [2, 0, 0], [2, 1, 1], [2, 2, 1], [2, 2, 2], [3, 0, 0], [3, 2, 2], [3, 1, 1], [4, 0, 0], [4, 1, 0], [4, 2, 0], [3, 3, 3], [4, 4, 3]].forEach(s => { J.wanted.forEach((w, i) => { w.step = s[i]; }); J.hud(); M.frame(0.001); out.push(s.join('') + (document.querySelector('.goal').textContent.match(/Step (\d) of 4/) || [])[1]); }); J.list(); return out; });
  ok(goal.join(' ') === '0001 1001 1112 2003 2112 2212 2223 3004 3223 3114 4001 4101 4203 3334 4434', 'the card says what to do next, also for somebody who does them one by one', goal);
  // the guard's screen: who it is you are about to arrest, old news leaves the card, and a stolen picture is crossed out, not ticked
  const mind = await p.evaluate(() => {
    const M = WP.museum, J = M.job, out = {}, goal = () => { J.hud(); M.frame(0.001); return document.querySelector('.goal').textContent; }; J.list(); document.getElementById('sideGuard').click(); J.start();
    const v = M.crowd.people.find(q => !q.guard && !q.gone && !(q.sit > 0) && !J.rogues().of(q) && !M.crowd.people.some(o => o !== q && !o.gone && Math.hypot(o.x - q.x, o.z - q.z) < 1.6) && !WP.MAP.blocked(q.x, q.z + 0.9) && J.line(q.x, q.z + 0.9, q.x, q.z)); M.put(v.x, v.z + 0.9, Math.PI); J.step(0.02); M.frame(0.001);
    out.who = document.getElementById('do').textContent; out.look = J.LOOKS[v.id]; out.mark = !!document.querySelector('.badge.grab.on'); M.put(22.5, 34, 0); M.crowd.people.forEach(q => { if (!q.guard && Math.hypot(q.x - 22.5, q.z - 34) < 3) q.x -= 40; }); J.step(0.02); M.frame(0.001); out.off = !document.querySelector('.badge.grab.on');
    const w = J.wanted[0]; J.time = 100; w.told = true; w.toldAt = 95; out.now = goal(); J.time = 130; out.later = goal(); J.known = ['milo']; J.heard = { id: 'milo', room: 'The Landscape Room', heard: 125 }; out.room = goal(); J.time = 200; out.old = goal();
    w.step = 4; J.hud(); const c = document.querySelectorAll('.chips3 .chip')[0]; out.gone = c.className; J.list(); document.getElementById('sideThief').click(); return out; });
  ok(mind.who.includes(mind.look) && mind.mark && mind.off, 'a guard sees whom they are about to arrest', mind); ok(/stealing this/.test(mind.now) && !/stealing this/.test(mind.later), 'a call about a theft leaves the card after a while', mind);
  ok(/Landscape/.test(mind.room) && !/Landscape/.test(mind.old) && /Blue tee/.test(mind.old), 'so does the room a witness named, but not the clothes', mind); ok(/lost/.test(mind.gone) && !/got/.test(mind.gone), 'a stolen picture is crossed out for the guard', mind.gone);
  // the guard's first level puts a ! over a thief who is seen at it, and says what gave them away: never over a visitor, whatever the twist, never behind your back, and not on the other levels
  const eyes = await p.evaluate(() => {
    const M = WP.museum, J = M.job, out = { marks: 0, wrong: [], blind: 0, whys: {} }, was = localStorage.getItem('wetpaint:levels'), wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), P = M.crowd.floor.places.filter(q => !q.shut); let n = 0;
    const go = l => { J.list(); document.getElementById('sideGuard').click(); const b = document.querySelectorAll('#levels button')[l]; b.disabled = false; b.click(); J.start(); };
    const tour = secs => { for (let t = 0; t < secs && J.state === 'on'; t += 0.1) { if (n++ % 8 === 0) { const q = P[n * 7 % P.length]; M.put(q.x, q.z, n * 1.3); } M.step(0.1); J.spots.forEach(q => { out.marks++; out.whys[q.why] = 1; if (!J.rogues().of(q.p)) out.wrong.push(WP.twist.only + ' ' + q.p.id + ' ' + q.why); }); } };
    ['none'].concat(['party', 'closed', 'dark', 'varnish', 'dog', 'free']).forEach(id => { WP.twist.only = id; go(0); tour(150); }); WP.twist.only = 'none';
    go(0); const v = M.crowd.people.find(q => !q.guard && !q.gone && !(q.sit > 0)); M.crowd.people.forEach(q => { if (q !== v) q.x -= 60; }); v.x = 22.5; v.z = 31; v.pad = true; M.put(22.5, 34, 0); J.step(0.02); out.behind = J.spots.length; M.put(22.5, 34, Math.PI); J.step(0.02); J.hud(); M.frame(0.001); out.front = J.spots.length; out.card = document.querySelector('.goal').textContent; out.bang = !!document.querySelector('#badges .badge.hot.on');
    v.pad = false; J.step(0.02); out.stays = J.spots.length; for (let i = 0; i < 40; i++) J.step(0.1); out.fades = J.spots.length; go(1); const w = M.crowd.people.find(q => !q.guard && !q.gone && !(q.sit > 0)); w.x = 22.5; w.z = 31; w.pad = true; M.put(22.5, 34, Math.PI); J.step(0.02); out.second = J.spots.length; w.pad = false;
    J.list(); document.querySelectorAll('#levels button')[0].click(); document.getElementById('sideThief').click(); if (was) localStorage.setItem('wetpaint:levels', was); else localStorage.removeItem('wetpaint:levels'); return out; });
  ok(eyes.marks > 50 && !eyes.wrong.length, 'on the guard\'s first level a ! marks thieves seen at it, and never a visitor', eyes); ok(!eyes.behind && eyes.front === 1 && eyes.bang && /drawing/.test(eyes.card) && eyes.stays === 1 && !eyes.fades, 'only when you look, with what gave them away, and not for long', eyes); ok(!eyes.second, 'and not on the second', eyes);
  // the thief's levels: more guards on duty each time, and fakes that run sooner; neither on the other side
  const ramp = await p.evaluate(() => {
    const M = WP.museum, J = M.job, was = localStorage.getItem('wetpaint:levels'), out = [], go = (s, n) => { J.list(); document.getElementById(s).click(); const b = document.querySelectorAll('#levels button')[n]; b.disabled = false; b.click(); J.start(); out.push(J.guards.filter(g => !g.p.gone).length + '/' + Math.round(J.lasting(100))); };
    [0, 1, 2, 3].forEach(n => go('sideThief', n)); [0, 3].forEach(n => go('sideGuard', n)); J.list(); document.querySelectorAll('#levels button')[0].click(); document.getElementById('sideThief').click(); document.querySelectorAll('#levels button')[0].click(); if (was) localStorage.setItem('wetpaint:levels', was); else localStorage.removeItem('wetpaint:levels'); return out.join(' '); });
  ok(ramp === '3/100 4/80 6/60 7/50 2/100 2/100', 'more guards and quicker paint on each of the thief\'s levels, not on the guard\'s side', ramp);
  // the last level for guards: a thief who has carried a picture out comes back as somebody else, but not while the player looks, and the card forgets the old look
  const mask = await p.evaluate(() => {
    const M = WP.museum, J = M.job, out = {}, was = localStorage.getItem('wetpaint:levels'), go = n => { J.list(); document.getElementById('sideGuard').click(); const b = document.querySelectorAll('#levels button')[n]; b.disabled = false; b.click(); J.start(); };
    const steal = () => { const [t, u] = J.rogues().list; M.crowd.people.forEach(q => { if (!q.ctl) M.crowd.take(q); if (q !== t.p && q !== u.p) q.x = q.z = -30; }); u.caught = true; M.put(22.5, 30, Math.PI); M.frame(0.01); t.p.x = 22.5; t.p.z = 26; M.frame(0.01); const w = J.wanted[0]; J.known = [t.p.id]; J.heard = { id: t.p.id, at: 'grand', room: 'Grand Gallery', t: J.time }; w.step = 3; t.carry = w; t.w = w; t.plan = 'out'; t.at = 'there'; t.to = { x: 22.5, z: 26 }; const id = t.p.id; J.step(0.05); const seen = t.p.id === id, say = document.getElementById('toast').textContent; M.put(22.5, 30, 0); M.frame(0.01); t.p.x = 22.5; t.p.z = 18; for (let i = 0; i < 3; i++) J.step(0.05); M.put(22.5, 30, Math.PI); M.frame(0.01); M.frame(0.01); const r = { seen, say, changed: t.p.id !== id, known: J.known.length, heard: !!J.heard, was: id, t }; return r; };
    localStorage.setItem('wetpaint:levels', JSON.stringify({ thief: [900, 900, 900, 900], guard: [900, 900, 900, 900] }));
    go(0); let r = steal(); out.first = [r.changed, r.known, r.say]; go(3); out.level = J.info().level; r = steal(); const p = r.t.p; out.last = [r.seen, r.changed, r.known, r.heard, r.say, !!p.fig]; J.list(); out.back = p.id === r.was; document.querySelectorAll('#levels button')[0].click(); document.getElementById('sideThief').click(); if (was) localStorage.setItem('wetpaint:levels', was); else localStorage.removeItem('wetpaint:levels'); return out; });
  ok(!mask.first[0] && mask.first[1] === 1 && mask.last[0] && mask.last[1] && mask.last[2] === 0 && !mask.last[3] && /disguise/.test(mask.last[4]) && !/disguise/.test(mask.first[2]) && mask.back, 'on the last level a thief changes looks after a picture, unseen; the card forgets the old one', mask);
  const cam = await p.evaluate(() => {                                // facing every painting you can be sent to, from every spot in front of it
    const M = WP.museum, near = [], full = () => { let n = 0; WP.MAP.SCREENS.forEach(s => M.world.rooms[s.room].group.traverse(m => { if (m.isMesh) n += m.geometry.index.count; })); return n; }; M.world.lift(-1); const all = full(); let least = all;
    M.job.fit.forEach(q => M.crowd.floor.places.forEach(s => { if (s.work !== q.id || s.shut || s.kind === 'sit') return; M.put(s.x, s.z, Math.atan2(q.x - s.x, q.z - s.z)); const c = M.camera.position, d = Math.hypot(c.x - s.x, c.z - s.z); if (d < 1.2) near.push(q.id + ' ' + d.toFixed(2)); least = Math.min(least, full()); }));
    const left = []; WP.MAP.SCREENS.forEach((s, n) => { M.world.lift(n); M.world.rooms[s.room].group.traverse(m => { if (!m.isMesh || !m.visible) return; const g = m.geometry, p = g.attributes.position, x = g.index;      // nothing of it may stay in the air
      for (let i = 0; i < x.count; i += 3) { const v = [0, 1, 2].map(k => x.getX(i + k)), c = f => (p[f](v[0]) + p[f](v[1]) + p[f](v[2])) / 3; if (c('getX') > s.r[0] && c('getX') < s.r[2] && Math.abs(c('getZ') - (s.r[1] + s.r[3]) / 2) < 0.3 && c('getY') > 0.15 && c('getY') < s.h + 0.1) { left.push(m.name + ' ' + n); break; } } }); });
    M.world.lift(-1); return { near, left, faded: least < all, back: full() === all }; });
  // nothing may hide the player: from behind a column, a counter and a shelf, how much of him is drawn (all white, less all black); and who stands in the way turns see-through, then solid again
  const view = await p.evaluate(() => {
    const M = WP.museum, T = THREE, R = M.renderer, out = { hid: [], veil: [] }, W = 120, H = 72, rt = new T.WebGLRenderTarget(W, H), wh = new T.MeshBasicMaterial({ color: 0xffffff }), bk = new T.MeshBasicMaterial({ color: 0 }), a = new Uint8Array(W * H * 4), b = new Uint8Array(W * H * 4); M.job.list(); M.job.start(); M.crowd.people.forEach(q => { M.crowd.take(q); q.x = q.z = -30; });
    const shot = d => { R.setRenderTarget(rt); R.clear(); R.render(M.scene, M.camera); R.readRenderTargetPixels(rt, 0, 0, W, H, d); R.setRenderTarget(null); }, seen = () => { const m = M.me.mesh, mat = m.material; let s = 0; m.material = wh; shot(a); m.material = bk; shot(b); m.material = mat; for (let i = 0; i < a.length; i += 4) s += a[i] - b[i]; return s / 255; };
    [['column', 24.4, 7.5, 3.59], ['column', 23.63, 27.38, 4.71], ['column', 25.88, 9.63, 0.4], ['counter', 12.88, 31.13, 6.18], ['counter', 31.63, 32.38, 5.7]].forEach(q => { M.put(q[1], q[2], q[3]); M.render(); const v = seen(), off = []; M.scene.children.forEach(o => { let k = M.me.mesh; while (k.parent !== M.scene) k = k.parent; if (o !== k && o.visible) { off.push(o); o.visible = false; } }); const all = seen(); off.forEach(o => { o.visible = true; }); if (all < 40 || v < all * 0.75) out.hid.push([q[0], q[1], q[2], Math.round(v), Math.round(all)]); });
    M.put(22.5, 20, Math.PI); M.render(); [false, true].forEach(g => { const q = M.crowd.people.find(v => !v.gone && v.guard === g), c = M.camera.position; q.x = c.x + (22.5 - c.x) * 0.5; q.z = c.z + (20 - c.z) * 0.5; for (let i = 0; i < 20; i++) M.frame(0.04); const v = q.veil; q.x = 22.5; q.z = 17.5; for (let i = 0; i < 20; i++) M.frame(0.04); out.veil.push([g ? 'guard' : 'visitor', +v.toFixed(2), +q.veil.toFixed(2)]); q.x = q.z = -30; }); return out;
  });
  ok(!view.hid.length, 'columns and counters are cut away in front of the player', view.hid);
  ok(view.veil[0][1] < 0.45 && view.veil[1][1] <= 0.6 && view.veil[1][1] > view.veil[0][1] && view.veil.every(v => v[2] === 1), 'who stands in the way turns see-through, a guard less so, and solid again after', view.veil);
  // two witnesses the same way: one mark; apart: two
  const marks = await p.evaluate(() => { const M = WP.museum, J = M.job, out = []; J.list(); document.getElementById('sideGuard').click(); J.start(); const on = () => [...document.querySelectorAll('.badge.ask.on')].filter(e => getComputedStyle(e).visibility === 'visible').length;
    [[[22.5, 40], [22.8, 40.5]], [[21, 18], [24.5, 18]]].forEach(w => { M.put(22.5, 26, Math.PI); J.clues = w.map(q => ({ p: { x: q[0], z: q[1] }, id: 'sam', what: 'sketch', room: 'x', at: 'grand', t: J.time })); M.frame(0.001); out.push(on()); }); J.list(); document.getElementById('sideThief').click(); return out; });
  ok(marks[0] === 1 && marks[1] === 2, 'two witnesses the same way share a mark, two apart have one each', marks);
  const brown = await p.evaluate(() => { const R = WP.museum.world.rooms; WP.museum.world.ready(Object.keys(R)); return Object.keys(R).filter(k => { const d = R[k].sheet.canvas.getContext('2d').getImageData(0, 0, 16, 16).data; return d.some(v => v !== 255); }); });
  ok(!brown.length, 'plain walls, ceilings and frames get the colour chosen for them (the white corner of every sheet, whiteAt in js/art.js, is white)', brown);
  ok(!cam.near.length && !cam.left.length && cam.faded && cam.back, 'the camera has room at every painting: a screen in its way fades out, and comes back', cam);
  ok(r.fit >= 36 && !r.cant.length, r.fit + ' paintings on offer, every one can be sketched', r.cant); ok(r.chase.run[0] === 'chase', 'running past a guard gets you chased', r.chase); ok(r.chase.staff[0] === 'chase', 'so does being in a staff room', r.chase); ok(r.chase.walk[0] !== 'chase', 'a stroll does not', r.chase);
  ok(r.waits.length === 5 && r.waits.every(w => w[1] < 5), 'whoever stands at your painting moves on: ' + r.waits.map(w => w[1] + ' s').join(', '), r.waits);
  ok(r.caught[0] === r.caught[1] - 1 && r.caught[2], 'caught: one arrest fewer, and locked in', r.caught); ok(r.free, 'the lock can be picked', r); ok(r.swapped.every(s => s === 3), 'all three can be swapped', r.swapped); ok(r.end === 'away', 'and carried out', r.end); ok(r.fakes.length === 3 && r.fakes.every(t => /^Your fake: \d+%$/.test(t)), 'the last card shows the three fakes: ' + r.fakes.join(', '), r.fakes); ok(r.said[0] === r.said[2] && r.said[0] !== r.said[1], 'and says it in Spanish when asked', r.said); ok(!errors.length, 'no errors', errors);
  console.log(JSON.stringify(r.chase)); console.log(bad ? bad + ' FAILED' : 'all passed'); await b.close(); process.exit(bad ? 1 : 0);
})();
