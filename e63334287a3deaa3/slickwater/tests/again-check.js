/* Playing again check: BASE=... node tests/again-check.js   (exit 1 on any failure). About a minute.
   What a replay of each job pays and what the screens say about it, in both languages; "Try again" after being caught or knocked out, for an ordinary
   job, a hot run and a car order; a page closed in the middle of a job; what is saved; what car orders pay; the wrecked car's words. */
const { open } = require('./bot.js');
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; return c; };
const ALL = ['borrowed-time', 'lunch-rush', 'wedding-cake', 'slow-tail', 'golden-gull', 'shopping-list', 'keep-it-running', 'evidence'], HINTS = { move: 1, jobs: 1, heat: 1, search: 1, drive: 1, map: 1, camera: 1, wreck: 1 };
const all = (n) => ALL.slice(0, n).reduce((o, k) => { o[k] = { done: true, best: 500 }; return o; }, {});
const save = (o) => Object.assign({ v: 1, settings: {}, cash: 1000, missions: all(8), garage: { owned: { car: [1] }, worn: { car: 1 } }, hints: HINTS }, o);
const read = (p) => p.evaluate(() => JSON.parse(localStorage.getItem('slickwater:save')));
const again = (p) => p.reload().then(() => p.waitForFunction('window.__ready'));
const title = (p) => p.evaluate(() => { const s = document.querySelector('.scr-title'), n = s.querySelector('.left-note'), b = s.querySelector('[data-act=left]'); return { note: n.hidden ? '' : n.textContent, btn: b && b.offsetParent ? b.textContent : '' }; });
(async () => {
  const o = await open({ save: save() }), p = o.p, b = o.b;
  { // ---- pay
    const r = await p.evaluate(() => { __sw.start(); B.draw(false); B.step(20); const M = SW.mission, out = {};
      const go = (id, bonus, done) => { if (!done) delete SW.save.missions[id]; const c = SW.save.cash; if (done) M.replay(id); else M.start(id); M.ctx.done(bonus); __sw.step(2); return [SW.save.cash - c, document.querySelector('.scr-result .kicker').textContent, document.querySelector('.res-d').textContent]; };
      for (const d of M.list) if (!d.repeat) { const had = SW.save.missions[d.id]; out[d.id] = { reward: d.reward, first: go(d.id, 0, false), again: go(d.id, 0, true) }; if (d.unseen) out[d.id].unseen = go(d.id, d.unseen, true); SW.save.missions[d.id] = had; } return out; });
    for (const id of ALL) { const x = r[id], want = { 'golden-gull': 200, evidence: 175 }[id] || Math.round(x.reward / 2); ok(x.first[0] === x.reward && x.again[0] === want, id + ': pays $' + x.first[0] + ' the first time, $' + x.again[0] + ' again');
      ok(x.first[1] === 'Job done' && x.again[1] === (want * 2 === x.reward ? 'Done again, half pay' : 'Done again, less pay') && x.again[2].includes('$' + want), id + ': the card says so: ' + x.again.slice(1).join(' / ')); }
    ok(r['golden-gull'].unseen[0] === 400 && r.evidence.unseen[0] === 425, 'the two burglaries again, unseen: $400 and $425');
    const w = await p.evaluate(() => { SW.hud.openSub('jobs'); const t = [...document.querySelectorAll('.job')].map((x) => x.textContent); const n = document.querySelector('.scr-jobs').textContent; SW.game.resume(); return { t, n }; });
    ok(/Again: \$200, or \$400 unseen/.test(w.t[4]) && /Again: \$175, or \$425 unseen/.test(w.t[7]) && w.t.filter((x) => /Again:/.test(x)).length === 2 && /A burglary pays less/.test(w.n), 'the Jobs list gives the two amounts, and only on those two');
  }
  { // ---- car orders
    const r = await p.evaluate(() => [0, 1, 7, 8, 50].map(SW.orders.pay)); ok(r[0] === 300 && r[1] === 340 && r[2] === 580 && r[3] === 600 && r[4] === 600, 'car orders pay $300 for the first, $40 more each, $600 at most: ' + r);
  }
  // ---- caught or knocked out
  for (const [id, hot, why] of [['slow-tail', false, 'caught'], ['shopping-list', true, 'caught'], ['evidence', false, 'down'], ['car-order', false, 'caught']]) {
    const r = await p.evaluate(([id, hot, why]) => { const M = SW.mission, q = (s) => document.querySelector('.scr-' + why + ' ' + s), out = {}; SW.state !== 'play' && SW.game.resume(); if (M.active) M.abandon();
      if (M.list.find((d) => d.id === id).repeat) M.start(id); else M.replay(id, hot); B.step(30); const cash = SW.save.cash; SW.game.end(why); __sw.step(2);
      out.btn = !!q('[data-act=again]').offsetParent; out.other = !!q('[data-act=respawn]').offsetParent; out.words = q('.lost-note').textContent; out.focus = document.activeElement === q('[data-act=again]'); out.left = SW.save.left; q('[data-act=again]').click(); B.step(10);
      const sp = M.active && M.active.start, at = !sp ? null : typeof sp === 'string' ? (SW.sites[sp] && SW.sites[sp].stand) || SW.city.places[sp] : sp;
      out.now = [SW.state, M.active && M.active.id, M.hot, SW.heat.level]; out.near = at ? Math.hypot(at.x - SW.player.pos.x, at.z - SW.player.pos.z) : 999; out.fine = cash - SW.save.cash; out.hp = SW.player.health; return out; }, [id, hot, why]);
    const T = { 'slow-tail': 'Slow Tail', 'shopping-list': 'Shopping List', evidence: 'Evidence', 'car-order': 'Car Order' }[id];
    ok(r.btn && r.other && r.focus && r.words.includes(T) && /hot run/.test(r.words) === hot && !r.left, id + (hot ? ' hot' : '') + ', ' + why + ': the card names the job and offers it again, beside Continue: ' + r.words);
    ok(r.now[0] === 'play' && r.now[1] === id && r.now[2] === hot && r.now[3] === (hot ? 2 : 0) && r.near < 6 && r.hp === 100 && r.fine === (why === 'caught' ? 40 : 0), id + ': pressing it starts the same job at its start, the fine is still paid ' + JSON.stringify([r.now, r.near, r.fine]));
  }
  const free = await p.evaluate(() => { SW.mission.abandon(); SW.game.end('caught'); __sw.step(2); const s = document.querySelector('.scr-caught'), x = [!!s.querySelector('[data-act=again]').offsetParent, s.querySelector('.lost-note').hidden, document.activeElement === s.querySelector('[data-act=respawn]')]; s.querySelector('[data-act=respawn]').click(); B.step(5); return x.concat(SW.state, !!SW.mission.active); });
  ok(free.join() === 'false,true,true,play,false', 'caught with no job going: only Continue ' + free);
  // ---- the page closed in the middle of a job
  ok(!('left' in await read(p)), 'nothing extra is saved with no job going');
  for (const hot of [false, true]) {
    const before = await p.evaluate((hot) => { if (SW.state !== 'play') { __sw.start(); } SW.mission.replay('keep-it-running', hot); __sw.step(30); return SW.save.cash; }, hot), s = await read(p); await again(p); const t = await title(p);
    ok(s.left && s.left.id === 'keep-it-running' && s.left.hot === hot && t.note.includes('Keep It Running') && /hot run/.test(t.note) === hot && t.btn === 'Try again', 'closed in the middle of ' + (hot ? 'a hot run' : 'a job') + ': the title says so: ' + t.note);
    const n = await p.evaluate(() => { document.querySelector('.scr-title [data-act=left]').click(); __sw.step(5); return [SW.state, SW.mission.active && SW.mission.active.id, SW.mission.hot, SW.heat.level, SW.save.cash]; }); ok(n[0] === 'play' && n[1] === 'keep-it-running' && n[2] === hot && n[3] === (hot ? 2 : 0) && n[4] === before, 'and starts it again ' + n);
    await again(p); await p.evaluate(() => document.querySelector('.scr-title [data-act=play]').click()); const c = await read(p); await again(p); const u = await title(p); ok(!c.left && !u.note && !u.btn, 'pressing Play instead: it is not brought up again');
  }
  const end = await p.evaluate(() => { __sw.start(); const M = SW.mission, out = []; for (const f of [() => M.ctx.done(0), () => M.fail('x'), () => M.abandon()]) { M.replay('borrowed-time'); out.push(!!SW.save.left); f(); out.push(!!SW.save.left); } M.start('car-order'); out.push(SW.save.left.id); M.abandon(); return out; });
  ok(end.join() === 'true,false,true,false,true,false,car-order', 'done, failed or given up: nothing left over; a car order counts too'); ok(!p.errs.length, 'no page errors ' + JSON.stringify(p.errs)); await o.ctx.close();
  // ---- first time through, damaged saves, Spanish, small screens
  for (const [name, left, want] of [['a job never finished', { id: 'borrowed-time', hot: false }, true], ['hot on a job never finished', { id: 'borrowed-time', hot: true }, true], ['a job still locked', { id: 'evidence', hot: false }, false], ['a job that does not exist', { id: 'x' }, false], ['text', 'evidence', false], ['a number for a name', { id: 7 }, false], ['null', null, false]]) {
    const o = await open({ browser: b, save: save({ missions: {}, left }) }), t = await title(o.p), r = await o.p.evaluate(() => { const b = document.querySelector('.scr-title [data-act=left]'); if (b) b.click(); else document.querySelector('.scr-title [data-act=play]').click(); __sw.step(5); return [SW.state, SW.mission.active && SW.mission.active.id, SW.mission.hot, SW.errors.length]; });
    ok(!!t.btn === want && r[0] === 'play' && (r[1] === 'borrowed-time') === want && !r[2] && !r[3] && !o.p.errs.length, 'a save with ' + name + ' left: ' + (want ? 'offered as an ordinary run' : 'ignored') + ' ' + r); await o.ctx.close();
  }
  for (const [w, h, touch, es] of [[1366, 768, false, 1], [844, 390, true, 1], [667, 375, true, 1], [667, 320, true, 1], [667, 320, true, 0]]) {
    const o = await open({ browser: b, w, h, touch, mobile: touch, save: save({ left: { id: 'keep-it-running', hot: true } }) }), p = o.p, name = (es ? 'Spanish ' : 'English ') + w + ' x ' + h; if (es) { await p.evaluate(() => { localStorage.setItem('lang:v1', 'es'); }); await again(p); }
    const fit = () => p.evaluate(() => [...document.querySelectorAll('.scr:not([hidden]) .btn, .scr:not([hidden]) p, .scr:not([hidden]) .face')].filter((e) => { const r = e.getBoundingClientRect(); return e.offsetParent && (r.left < 0 || r.top < 0 || r.right > innerWidth || r.bottom > innerHeight || (e.scrollWidth > e.clientWidth + 1 && !e.classList.contains('primary') && !e.querySelector('.face'))); }).map((e) => e.textContent));
    const t = await title(p), a = await fit(); await p.evaluate(() => { document.querySelector('.scr-title [data-act=left]').click(); __sw.step(3); SW.game.end('caught'); __sw.step(2); }); const c = await p.evaluate(() => document.querySelector('.scr-caught .lost-note').textContent), d = await fit();
    ok(!a.length && !d.length && (es ? /^Dejaste sin terminar Motor en Marcha en alerta/.test(t.note) && t.btn === 'Reintentar' && /^Se acabó/.test(c) : /^You left/.test(t.note)), name + ': the title and the card fit, in the right language ' + JSON.stringify([a, d]));
    const wr = await p.evaluate(() => { document.querySelector('.scr-caught [data-act=respawn]').click(); __sw.step(5); const v = SW.garage.own; v.health = 60; SW.player.place(v.pos.x + 3, v.pos.z, 0); SW.vehicles.enter(v); __sw.step(3); const T = () => document.querySelector('.spd-type span').textContent, x = [SW.player.mode, T()]; v.health = 0; __sw.step(3); x.push(T(), document.querySelector('.sw-toasts').textContent); const s = document.querySelector('.sw-speed'), g = document.querySelector('.spd-type'); x.push(g.scrollWidth <= s.clientWidth); return x; });
    ok(wr[0] === 'car' && wr[1] === 'Pip' && wr[2] === (es ? 'Destrozado' : 'Wrecked') && (es ? /destrozado/ : /wrecked/).test(wr[3]) && wr[4], name + ': a car at nothing says it is wrecked ' + JSON.stringify(wr));
    if (touch) { const u = await p.evaluate(() => { SW.hud.hint(BackRoomLang.get() === 'es' ? 'Mantén Acelerar y gira con el pulgar izquierdo. Frenar también retrocede.' : 'Hold Gas to drive and steer with your left thumb. Brake also reverses.'); const D = document.querySelector('.sw-district'); D.hidden = false; const h = document.querySelector('.sw-hint'), x = [h.offsetHeight]; SW.player.mode = 'foot'; __sw.step(2); const run = document.querySelector('.b-run'), s = run.querySelector('span'); return x.concat(run.clientWidth - s.offsetWidth); });
      ok(u[0] > 0 && u[0] < 110 && u[1] >= 6, name + ': the driving tip is not a tall column, and the run button has room round its word ' + u); }
    ok(!p.errs.length, name + ': no errors ' + p.errs); await o.ctx.close();
  }
  await b.close(); console.log(fails ? 'FAILED: ' + fails : 'all playing again checks passed'); process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
