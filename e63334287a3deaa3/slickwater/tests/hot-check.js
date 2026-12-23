/* Hot runs check: BASE=... node tests/hot-check.js   (exit 1 on any failure). About a minute.
   A finished job again with the Patrol looking for the player from the start (SW.mission.replay(id, true)): which jobs offer it, the button and
   its words in both languages on a computer and a phone, heat 2 without the first-chase rules, losing them early, the pay, the best time of its
   own and what is saved, being caught, the ordinary replay left as it was, and saves from before and damaged ones. */
const { open } = require('./bot.js');
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; return c; };
const ALL = ['borrowed-time', 'lunch-rush', 'wedding-cake', 'slow-tail', 'golden-gull', 'shopping-list', 'keep-it-running', 'evidence'], HOT = ['borrowed-time', 'shopping-list', 'keep-it-running'];
const all = (n, best) => ALL.slice(0, n).reduce((o, k) => { o[k] = { done: true, best: best }; return o; }, {}), HINTS = { move: 1, jobs: 1, heat: 1, search: 1, drive: 1, map: 1, camera: 1, wreck: 1 };
const save = (o) => Object.assign({ v: 1, settings: {}, cash: 100, missions: all(8, 500), garage: { owned: { car: [1] }, worn: { car: 1 } }, hints: HINTS }, o);
(async () => {
  let b = null;
  { // ---- a save from before: everything kept, nothing written until a hot run is finished
    const o = await open({ browser: b, save: save() }), p = o.p; b = o.b;
    const r = await p.evaluate(() => { __sw.start(); B.draw(false); B.step(20); const M = SW.mission; return { can: M.list.filter(M.canHot).map((d) => d.id), no: M.list.filter((d) => !M.canHot(d)).map((d) => M.replay(d.id, true)), idle: M.active, m: JSON.stringify(SW.save.missions) }; });
    ok(r.can.join() === HOT.join() && r.no.every((x) => x === false) && !r.idle, 'three jobs can be played hot, the others will not start so: ' + r.can); ok(!/hot/.test(r.m), 'an old save loads as it was');
    for (const id of HOT) {
      const h = await p.evaluate((id) => {
        const M = SW.mission, H = SW.heat, out = {}; window.__d = null; window.__toasts = []; if (!window.__hk) { window.__hk = 1; SW.on('mission:done', (m, d) => { window.__d = d; }); const t = SW.hud.toast; SW.hud.toast = (x, s) => { window.__toasts.push(x); t(x, s); }; }
        const cash = SW.save.cash; out.ok = M.replay(id, true); out.lv = H.level; out.easy = H.easy; out.hot = M.hot; out.state = SW.state; out.rep = H.state === "reported" && Math.hypot(H.zone.x - SW.player.pos.x, H.zone.z - SW.player.pos.z) < 3; B.step(60 * 4); out.after = H.level; out.units = H.units.length; out.told = window.__toasts.some((x) => /^Hot run/.test(x)); out.st = SW.state;
        if (SW.state !== 'play' || !M.active) return out;
        H.zone.x = SW.player.pos.x > 480 ? 60 : 900; H.zone.z = SW.player.pos.z > 480 ? 60 : 900; H._units.forEach((u) => { if (u.veh) { u.veh.pos.x = H.zone.x; u.veh.pos.z = H.zone.z; u.sees = false; } }); H.seen = false; H.state = 'search'; for (let k = 0; k < 12 && H.level; k++) B.step(60);
        out.lost = H.level === 0; out.still = M.hot && !!M.active; out.says = window.__toasts.some((x) => /still counts/.test(x)); M.ctx.time = 321; M.ctx.done(50); out.paid = SW.save.cash - cash; out.d = window.__d; out.rec = JSON.parse(localStorage.getItem('slickwater:save')).missions[id]; out.off = !M.hot; out.reward = M.list.find((d) => d.id === id).reward; out.err = SW.errors.slice(); return out; }, id);
      ok(h.ok && h.lv === 2 && h.easy === 0 && h.hot && h.after === 2 && h.rep && h.told && h.st === 'play', id + ': starts at heat 2 with the ordinary rules, as a report of where the player stands and not a sighting, says so, and 4 s on it is still 2');
      ok(h.lost && h.still && h.says, id + ': losing them early keeps the run hot, and says so');
      ok(h.d && h.d.hot && h.paid === h.reward + 50 && h.d.reward === h.paid, id + ': pays in full with the bonus, $' + h.paid); ok(h.rec && h.rec.done === true && h.rec.best === 500 && h.rec.hot === 321 && Object.keys(h.rec).length === 3 && h.off, id + ': its own best time, the ordinary one untouched ' + JSON.stringify(h.rec)); ok(h.err && !h.err.length, id + ': no errors ' + h.err);
    }
    const n = await p.evaluate(() => { const M = SW.mission, out = {}; const run = (hot, t) => { window.__d = null; const c = SW.save.cash; M.replay('borrowed-time', hot); const lv = SW.heat.level; M.ctx.time = t; M.ctx.done(0); return { paid: SW.save.cash - c, lv, d: window.__d, rec: Object.assign({}, SW.save.missions['borrowed-time']) }; };
      out.slow = run(true, 400); out.fast = run(true, 300); out.cool = run(false, 450); M.replay('borrowed-time', true); SW.game.end('caught'); __sw.step(2); out.caught = [M.active, M.hot, JSON.stringify(SW.save.missions['borrowed-time'])]; SW.game.respawn(); B.step(5); M.replay('borrowed-time'); out.next = [M.hot, SW.heat.level]; M.abandon(); return out; });
    ok(n.slow.rec.hot === 321 && !n.slow.d.best && n.fast.rec.hot === 300 && n.fast.d.best, 'a slower hot run keeps the best time, a faster one beats it'); ok(n.cool.paid === 200 && n.cool.lv === 0 && !n.cool.d.hot && n.cool.rec.best === 450 && n.cool.rec.hot === 300, 'the ordinary replay is as it was: half pay, no heat, its own time');
    ok(n.caught[0] === null && n.caught[1] === false && /"best":450,"hot":300/.test(n.caught[2]) && n.next[0] === false && n.next[1] === 0, 'caught on a hot run: it fails, nothing saved changes, and the next replay is an ordinary one');
    await p.reload(); await p.waitForFunction('window.__ready'); ok(await p.evaluate(() => SW.mission.best(SW.mission.list[0], true)) === 300, 'the hot time is there after a reload'); ok(!p.errs.length, 'no page errors ' + JSON.stringify(p.errs)); await o.ctx.close();
  }
  { // ---- only finished jobs, and the easy first chase stays with the first time
    const o = await open({ browser: b, save: save({ missions: {} }) }), r = await o.p.evaluate(() => { __sw.start(); B.draw(false); B.step(20); const M = SW.mission, a = M.replay('borrowed-time', true); M.start('borrowed-time'); const easy = SW.heat.easy; M.abandon(); SW.hud.openSub('jobs'); return { a, easy, hot: document.querySelectorAll('[data-hot], .job-note.hot').length }; });
    ok(r.a === false && r.easy > 0 && r.hot === 0, 'a job not done yet cannot be played hot, and is not offered so'); await o.ctx.close();
  }
  for (const [w, h, touch, es] of [[1366, 768, false, 0], [1366, 768, false, 1], [844, 390, true, 0], [667, 320, true, 1]]) { // ---- the Jobs list
    const o = await open({ browser: b, w, h, touch, mobile: touch, save: save({ missions: Object.assign(all(8, 500), { 'keep-it-running': { done: true, best: 754, hot: 1299 } }) }) }), p = o.p, name = (es ? 'Spanish' : 'English') + ' ' + w + ' x ' + h;
    if (es) { await p.evaluate(() => localStorage.setItem('lang:v1', 'es')); await p.reload(); await p.waitForFunction('window.__ready'); }
    const r = await p.evaluate(() => { __sw.start(); __sw.step(2); SW.game.pause(); __sw.step(1); document.querySelector('.scr-pause [data-act=jobs]').click(); const q = (s) => [...document.querySelectorAll('.scr-jobs ' + s)], bad = [];
      q('.job').forEach((j) => { const a = j.getBoundingClientRect(), t = j.querySelector('.job-t').getBoundingClientRect(); [...j.querySelectorAll('.btn')].forEach((x) => { const c = x.getBoundingClientRect(); if (c.right > a.right + 1 || c.left < t.right - 1 || c.height < 44 || c.width < 44 || x.scrollWidth > x.clientWidth + 1) bad.push(x.textContent); }); if (t.width < 90) bad.push('narrow ' + j.textContent); });
      return { hot: q('[data-hot]').map((x) => x.getAttribute('data-job')), all: q('[data-job]').length, label: q('[data-hot]')[0].textContent, note: q('.job-note.hot')[0].textContent, time: q('.job')[6].textContent, bad }; });
    ok(r.hot.join() === HOT.join() && r.all === 11 && !r.bad.length, name + ': a hot button beside the ordinary one on three jobs, all fitting ' + r.bad); ok(es ? /alerta/.test(r.label) && /Patrulla/.test(r.note) && /En alerta: 21:39/.test(r.time) : r.label === 'Play hot' && /Patrol is looking for you/.test(r.note) && /Hot: 21:39/.test(r.time), name + ': the words: ' + r.label + ' | ' + r.note);
    if (process.env.OUT) await p.screenshot({ path: process.env.OUT + '/hot_' + w + (es ? 'es' : '') + '.png' });
    const s = await p.evaluate(() => { document.querySelector('.scr-jobs [data-hot][data-job=borrowed-time]').click(); const M = SW.mission, x = [SW.state, M.active && M.active.id, M.hot, SW.heat.level]; __sw.step(2); SW.game.pause(); __sw.step(1); document.querySelector('.scr-pause [data-act=jobs]').click(); const l = [...document.querySelectorAll('.scr-jobs [data-job=borrowed-time]')].map((b) => b.textContent); document.querySelector('.scr-jobs [data-job=borrowed-time]:not([data-hot])').click(); return x.concat(l, M.hot, SW.heat.level); });
    ok(s[0] === 'play' && s[1] === 'borrowed-time' && s[2] === true && s[3] === 2 && s[4] !== s[5] && s[6] === false && s[7] === 0, name + ': pressing it starts the hot run; the other button goes back to an ordinary one ' + JSON.stringify(s)); ok(!p.errs.length, name + ': no errors ' + p.errs); await o.ctx.close();
  }
  for (const [name, m] of [['hot is text', { done: true, best: 90, hot: 'x' }], ['hot is below nothing', { done: true, best: 90, hot: -5 }], ['hot is null, best is text', { done: true, best: 'a', hot: null }], ['a job is a number', 7], ['a job is null', null]]) { // ---- damaged ones
    const o = await open({ browser: b, save: save({ missions: Object.assign(all(8, 500), { 'borrowed-time': m }) }) }), p = o.p, r = await p.evaluate(() => { __sw.start(); B.draw(false); B.step(5); const M = SW.mission, d = M.list[0], t = M.best(d, true); SW.hud.openSub('jobs'); const text = document.querySelectorAll('.job')[0].textContent; SW.game.resume(); let rec = null; if (M.canHot(d)) { M.replay(d.id, true); M.ctx.time = 200; M.ctx.done(0); rec = SW.save.missions[d.id]; } return { t, text, rec, errors: SW.errors }; });
    ok(r.t === 0 && !/NaN|undefined|Hot:/.test(r.text) && (!r.rec || r.rec.hot === 200) && !r.errors.length && !p.errs.length, 'a damaged save still works (' + name + '): ' + JSON.stringify(r.rec)); await o.ctx.close();
  }
  await b.close(); console.log(fails ? 'FAILED: ' + fails : 'all hot run checks passed'); process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
