/* Medals check: BASE=... node tests/medals-check.js   (exit 1 on any failure). About a minute.
   Bronze, silver and gold for each job, on the time of an ordinary run; the prize for a first gold, paid once whatever happens (replays, reloads, old and
   damaged saves, two tabs, hot runs); what the Jobs list and the result card say, in both languages, on a computer and two phones. */
const { open } = require('./bot.js');
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; return c; };
const ALL = ['borrowed-time', 'lunch-rush', 'wedding-cake', 'slow-tail', 'golden-gull', 'shopping-list', 'keep-it-running', 'evidence'];
const PRIZE = { 'borrowed-time': 100, 'lunch-rush': 65, 'wedding-cake': 115, 'golden-gull': 175, 'shopping-list': 150, 'keep-it-running': 165, evidence: 250 };
const all = (best) => ALL.reduce((o, k) => { o[k] = { done: true, best: best }; return o; }, {}), HINTS = { move: 1, jobs: 1, heat: 1, search: 1, drive: 1, map: 1, camera: 1, wreck: 1 };
const save = (o) => Object.assign({ v: 1, settings: {}, cash: 1000, missions: all(900), garage: { owned: { car: [1] }, worn: { car: 1 } }, hints: HINTS }, o);
const read = (p) => p.evaluate(() => JSON.parse(localStorage.getItem('slickwater:save')));
const again = (p) => p.reload().then(() => p.waitForFunction('window.__ready'));
const begin = (p) => p.evaluate(() => { window.__t = []; const t = SW.hud.toast; SW.hud.toast = (x, s) => { window.__t.push(x); t(x, s); }; __sw.start(); __sw.step(200); return { cash: SW.save.cash, hud: SW.player.cash, gold: Object.keys(SW.save.gold || {}).sort().join(), said: window.__t.join(' / ') }; });
/* finish a job in t seconds; what it paid beyond the job itself, and what the card says */
const run = (p, id, t, hot) => p.evaluate(([id, t, hot]) => { const M = SW.mission, c = SW.save.cash; let d = null; if (!window.__hk) { window.__hk = 1; SW.on('mission:done', (m, x) => { window.__d = x; }); } M.replay(id, hot); M.ctx.time = t; M.ctx.done(0); d = window.__d; __sw.step(2); const m = document.querySelector('.res-m');
  return { medal: d.medal, prize: d.prize, extra: SW.save.cash - c - d.reward, hud: SW.player.cash === SW.save.cash, card: m.hidden ? '' : m.textContent, reward: d.reward }; }, [id, t, hot]);
(async () => {
  let o = await open({ save: save() }), p = o.p; const b = o.b;
  { // ---- times and prizes
    const s = await begin(p); ok(s.cash === 1000 && !s.gold && !s.said && !('gold' in await read(p)), 'slow times from before: nothing paid, said or saved');
    const T = await p.evaluate(() => SW.mission.list.map((d) => [d.id, d.medals || null, SW.mission.prize(d), d.reward, !!d.noMedal, !!d.repeat]));
    ok(T.filter((x) => x[1]).map((x) => x[0]).join() === ALL.filter((k) => k !== 'slow-tail').join() && T.find((x) => x[0] === 'slow-tail')[4], 'seven jobs have medals; Slow Tail says it has none, car orders have none');
    ok(T.filter((x) => x[1]).every((x) => x[1][0] < x[1][1] && x[1][1] < x[1][2] && x[2] === PRIZE[x[0]] && Math.abs(x[2] - x[3] / 4) <= 2.5), 'gold is faster than silver, silver than bronze; the prize is a quarter of the first pay, to the nearest $5');
    ok(T.reduce((n, x) => n + x[2], 0) === 1020, 'all the prizes together: $1,020');
    for (const [id, m] of T.filter((x) => x[1])) {
      const r = []; for (const t of [m[2] + 0.1, m[2], m[1] + 0.1, m[1], m[0] + 0.1, m[0], m[0] - 5]) r.push(await run(p, id, t));
      ok(r.map((x) => x.medal).join() === '0,1,1,2,2,3,3' && r.map((x) => x.extra).join() === '0,0,0,0,0,' + PRIZE[id] + ',0' && r.every((x) => x.hud), id + ': the times count to the tenth, and only the first gold pays: $' + r[5].extra);
      ok(/^Bronze at/.test(r[0].card) && /^3BronzeSilver at/.test(r[1].card) && r[3].card.startsWith('2SilverGold at') && r[3].card.endsWith('+$' + PRIZE[id]) && r[5].card === '1GoldFirst gold here: +$' + PRIZE[id] && r[6].card === '1Gold', id + ': the card says it: ' + r[3].card + ' / ' + r[5].card);
    }
    const st = await run(p, 'slow-tail', 100); ok(!st.medal && !st.extra && !st.card, 'Slow Tail: no medal, no prize, nothing on the card');
    await again(p); const a = await begin(p); ok(a.gold.split(',').length === 7 && !a.said, 'after a reload nothing is paid again'); const r = await run(p, 'evidence', 100); ok(r.medal === 3 && !r.extra, 'nor by another gold run');
    ok(!p.errs.length, 'no page errors ' + p.errs); await o.ctx.close();
  }
  { // ---- hot runs, a job never done, car orders
    o = await open({ browser: b, save: save({ missions: all(900) }) }); p = o.p; await begin(p); const h = await run(p, 'borrowed-time', 50, true); ok(!h.medal && !h.extra && !h.card && !(await read(p)).gold, 'a hot run earns no medal and no prize, however fast');
    const c = await p.evaluate(() => { const M = SW.mission, c = SW.save.cash; M.start('car-order'); M.ctx.time = 5; M.ctx.done({ pay: 300, bonus: 0 }); return SW.save.cash - c; }); ok(c === 300, 'a car order pays its pay and nothing else'); await o.ctx.close();
    o = await open({ browser: b, save: save({ missions: {}, garage: undefined, cash: 0 }) }); p = o.p; await begin(p); const f = await p.evaluate(() => { const M = SW.mission; M.start('borrowed-time'); M.ctx.time = 110; M.ctx.done(0); return [SW.save.cash, JSON.stringify(SW.save.gold)]; }); ok(f[0] === 500 && f[1] === '{"borrowed-time":1}', 'gold at the first try: the full pay and the prize, $' + f[0]); await o.ctx.close();
  }
  { // ---- golds from before
    o = await open({ browser: b, save: save({ missions: Object.assign(all(900), { 'borrowed-time': { done: true, best: 90 }, evidence: { done: true, best: 205 }, 'slow-tail': { done: true, best: 5 }, 'golden-gull': { done: true, best: 900, hot: 10 } }) }) }); p = o.p;
    const s = await begin(p); ok(s.cash === 1350 && s.hud === 1350 && s.gold === 'borrowed-time,evidence' && /already had 2 gold times.*\$350/.test(s.said), 'two golds in an old save: paid together, once, and said: ' + s.said);
    await again(p); const t = await begin(p); ok(t.cash === 1350 && !t.said, 'the next start pays nothing'); const q = await p.evaluate(() => { SW.game.pause(); SW.game.quit(); __sw.start(); __sw.step(300); return SW.save.cash; }); ok(q === 1350, 'nor does quitting to the title and playing on'); await o.ctx.close();
    o = await open({ browser: b, save: save({ missions: Object.assign(all(900), { evidence: { done: true, best: 200 } }) }) }); p = o.p; const u = await p.evaluate(() => { __sw.start(); const M = SW.mission; M.replay('evidence'); M.ctx.time = 190; M.ctx.done(0); const c = SW.save.cash; __sw.step(600); return [c, SW.save.cash]; }); ok(u[0] === 1000 + 175 + 250 && u[1] === u[0], 'an old gold beaten before it was paid: one prize, not two ' + u); await o.ctx.close();
  }
  for (const [name, gold, want] of [['text', 'x', 0], ['a number', 7, 0], ['a list', [1], 0], ['null', null, 0], ['other names', { nobody: 1, __proto__x: 2 }, 350], ['odd values', { 'borrowed-time': 0, evidence: 'no' }, 0]]) { // ---- damaged
    o = await open({ browser: b, save: save({ gold, missions: Object.assign(all(900), { 'borrowed-time': { done: true, best: 90 }, evidence: { done: true, best: 205 } }) }) }); p = o.p; const s = await begin(p), r = await run(p, 'evidence', 100), n = await run(p, 'golden-gull', 100), e = await p.evaluate(() => SW.errors.length);
    ok(s.cash === 1000 + want && !r.extra && n.extra === 175 && !e && !p.errs.length, 'a save whose prize list is ' + name + ': golds already there pay $' + (s.cash - 1000) + ', a new one pays its prize'); await o.ctx.close();
  }
  { // ---- best times that are not times
    o = await open({ browser: b, save: save({ missions: { 'borrowed-time': { done: true, best: -5 }, 'lunch-rush': { done: true, best: 'x' }, 'wedding-cake': { done: true, best: 0 }, 'slow-tail': { done: true }, 'golden-gull': { best: 10 }, evidence: 4 } }) }); p = o.p; const s = await begin(p); ok(s.cash === 1000 && !s.gold && !p.errs.length, 'broken best times are no gold'); await o.ctx.close();
  }
  { // ---- two tabs of one browser
    o = await open({ browser: b, save: save({ missions: Object.assign(all(900), { evidence: { done: true, best: 200 } }) }) }); p = o.p; const q = await o.ctx.newPage(); await q.goto(p.url()); await q.waitForFunction('window.__ready');
    await begin(p); await begin(q); await run(p, 'golden-gull', 100); await run(q, 'golden-gull', 100); await run(p, 'borrowed-time', 100); const s = await read(p), sum = Object.keys(s.gold).reduce((n, k) => n + PRIZE[k], 0);
    await again(p); const t = await begin(p); ok(s.cash === 1000 + 200 + 200 + sum && t.cash === s.cash, 'two tabs: whichever writes last, the cash holds each prize on its list once: $' + s.cash + ' for ' + Object.keys(s.gold)); await o.ctx.close();
  }
  for (const [w, h, touch] of [[1366, 768, false], [844, 390, true], [667, 375, true]]) for (const es of [0, 1]) { // ---- the screens
    o = await open({ browser: b, w, h, touch, mobile: touch, save: save({ gold: { 'borrowed-time': 1 }, missions: Object.assign(all(900), { 'borrowed-time': { done: true, best: 100 }, 'lunch-rush': { done: true, best: 240 }, 'wedding-cake': { done: true, best: 250 }, 'keep-it-running': { done: true, best: 168, hot: 300 } }) }) }); p = o.p; const name = (es ? 'Spanish ' : 'English ') + w + ' x ' + h;
    if (es) { await p.evaluate(() => localStorage.setItem('lang:v1', 'es')); await again(p); } await begin(p);
    const r = await p.evaluate(() => { SW.game.pause(); document.querySelector('.scr-pause [data-act=jobs]').click(); const J = [...document.querySelectorAll('.job')], bad = [];
      J.forEach((j) => { const m = j.querySelector('.job-m'); if (!m) return; const a = m.getBoundingClientRect(), t = j.querySelector('.job-t').getBoundingClientRect(), x = j.querySelector('.job-go').getBoundingClientRect(); [...m.children].forEach((c) => { const k = c.getBoundingClientRect(); if (k.right > t.right + 1 || k.right > x.left || k.height > 24) bad.push(c.textContent); }); if (a.bottom > j.getBoundingClientRect().bottom) bad.push('low'); });
      const L = document.querySelector('.scr-jobs .panel'); return { t: J.map((j) => (j.querySelector('.job-m') || {}).textContent || ''), bad, wide: L.scrollWidth > L.clientWidth + 1, shapes: new Set([...document.querySelectorAll('.medal i')].map((i) => getComputedStyle(i).clipPath + getComputedStyle(i).borderRadius)).size }; });
    ok(r.t[0] === (es ? '1Oro' : '1Gold') && r.t[1] === (es ? '2PlataOro con 3:25: +$65' : '2SilverGold at 3:25: +$65') && r.t[2] === (es ? '3BroncePlata con 3:00' : '3BronzeSilver at 3:00') && (es ? /Sin medalla/ : /No medal/).test(r.t[3]) && !r.bad.length && !r.wide && r.shapes === 3, name + ': the Jobs list shows medal and next time, fitting, each medal with its word, number and shape ' + r.bad);
    const c = await p.evaluate(() => { SW.game.resume(); const M = SW.mission, out = []; for (const [id, t] of [['golden-gull', 200], ['wedding-cake', 170]]) { M.replay(id); __sw.step(5); M.ctx.time = t; M.ctx.done(200); __sw.step(4); const k = document.querySelector('.scr-result .panel').getBoundingClientRect(), m = document.querySelector('.res-m'); out.push(m.textContent, k.bottom <= innerHeight && k.right <= innerWidth && [...m.children].every((x) => x.getBoundingClientRect().right <= k.right - 8 && x.getBoundingClientRect().height < 24)); } return out; });
    ok(c[1] && c[3] && c[0] === (es ? '1OroPrimer oro aquí: +$175' : '1GoldFirst gold here: +$175') && c[2] === (es ? '2PlataOro con 2:25: +$115' : '2SilverGold at 2:25: +$115'), name + ': the result card says it and fits: ' + c[0] + ' / ' + c[2]); ok(!p.errs.length, name + ': no errors ' + p.errs); await o.ctx.close();
  }
  await b.close(); console.log(fails ? 'FAILED: ' + fails : 'all medal checks passed'); process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
