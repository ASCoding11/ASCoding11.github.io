// The Lockers built on ../../lockerkit.js that ../../gameshop.js fetches (data-looks on a game's tag), in a real browser:
//   python3 -m http.server 8962   (from the repo root, in another terminal; PORT=... for another port)
//   node e63334287a3deaa3/shop/tests/kitlooks.test.mjs [game ...]      SHOTS=<folder> keeps a picture sheet of every look
// For each game, four pages (PART="looks fits" for some of them):
//   player  someone who may not see it: no Locker, none of its files fetched, no error
//   looks   every look has a name, a rarity, a description and Spanish for all of it, and draws something of its own in the
//           preview; wearing any of them changes no number the game plays by (SAME below, the game's own test hooks);
//   fits    the Locker and its button fit a computer, a phone and a phone held sideways
//   won     with the shop open: nothing can be worn that wasn't won, and the shop's "Wear it" puts on what was
import { createRequire } from 'node:module'; import { execFileSync } from 'node:child_process'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
const { chromium } = createRequire(import.meta.url)('playwright');
const BASE = 'http://localhost:' + (process.env.PORT || 8962), BR = path.resolve(import.meta.dirname, '../..'), only = process.argv.slice(2);
const GAMES = fs.readdirSync(BR).filter(d => { try { return / data-looks="/.test(fs.readFileSync(BR + '/' + d + '/index.html', 'utf8')); } catch { return false; } }).filter(d => !only.length || only.includes(d));

// How to get a game ready and to its title screen, and what must come out the same whatever is worn. Each runs in the page.
const HOOK = {
  beatvault: { ready: () => !!window.__bv, title: () => __bv.menu('lv'),   // the bot's own presses through the real loop, drawn as it goes
    same: () => { const L = BV.compile(BV.LEVELS[0]), s = BV.solve(L, { cap: 400 }), r = __bv.runFake(0, s.inputs, 59, 14.01); __bv.render(performance.now(), 0.016); return JSON.stringify(r); } },
  glidepuck: { ready: () => !!window.__gp, title: () => __gp.menu(), same: () => __gp.run(20261223, 40, 20) },   // two bots, one seed, drawn as they play
  ringout: { ready: () => !!window.__ro, title: () => __ro.menu(),   // two bots, one seed: where both stand and the score, bout after bout, drawn as they go
    same: () => { const { R, G } = __ro, S = R.newMatch({ chars: [R.CHARS[0], R.CHARS[5]], bots: ['hard', 'expert'], ring: 0, first: 3, seed: 20261223, rules: 2 }), o = []; __ro.freeze(); G.S = S; for (let i = 0; i < 6000 && !S.over; i++) { R.step(S, null, null); if (S.ev.length) { __ro.ev(S.ev); S.ev.length = 0; } if (i % 300 === 0) { __ro.draw(1 / 60); o.push([S.P[0].x, S.P[0].y, S.P[1].x, S.P[1].y, S.R, S.score, S.bout, S.phase].join()); } } __ro.freeze(false); __ro.menu(); return o.join(' '); } },
  rimshot: { ready: () => !!(window.__rs && window.RimLooks), title: () => __rs.menu(),   // two bots, one seed, drawn as they go: the score, and where both players and the ball end up
    same: () => { const { R, G, CH } = __rs, o = []; for (let m = 0; m < 3; m++) { __rs.start({ mode: 'bot', lvl: 'hard', len: 45, to: 0, one: 0, make: 0, foul: 1, court: m, gold: 1, clear: 1, c: [m * 3, m * 2 + 1] }); const P = G.S.P, S = R.newMatch({ chars: [P[0].ch, P[1].ch], len: 45, to: 0, foul: 1, gold: true, clear: true, bots: ['expert', 'hard'], seed: 41 + m }); __rs.freeze(); G.S = S; G.T = 0; for (let i = 0; i < 6000 && !S.over; i++) { R.step(S, null, null); if (S.ev.length) { __rs.onEvents(S.ev); S.ev.length = 0; } if (i % 150 === 0) { G.T += 0.3; __rs.render(0.016); } } o.push(S.score.join('-'), S.t.toFixed(3), S.P.map(q => q.x.toFixed(6) + ',' + q.y.toFixed(6)).join(' '), S.ball.x.toFixed(6), S.winner); } __rs.freeze(false); __rs.menu(); return JSON.stringify(o); } },
  sandspike: { ready: () => !!(window.__ss && window.SandLooks), title: () => __ss.menu(),   // bots only, one seed, one-on-one and doubles, drawn as they go: the score, and where everyone and the ball end up
    same: () => { const { R, D, G } = __ss, o = []; for (let m = 0; m < 4; m++) { const duo = m % 2 === 1; __ss.start({ mode: 'bot', typ: duo ? 'duo' : 'solo', lvl: 'hard', to: 3, best: 1, beach: m % 3, c: duo ? [0, 1, 2, 3] : [m, 4], ends: 1, auto: 1 }); const S = (duo ? D : R).newMatch({ chars: G.S.P.map(p => p.ch), to: 3, best: 1, ends: 1, bots: duo ? ['expert', 'hard', 'hard', 'hard'] : ['expert', 'hard'], seed: 91 + m }); __ss.freeze(); G.S = S; for (let i = 0; i < 5000 && !S.over; i++) { (duo ? D : R).step(S, duo ? [] : null, null); if (S.ev.length) { __ss.ev(S.ev); S.ev.length = 0; } if (i % 120 === 0) { G.T += 0.3; __ss.draw(0.016); } } o.push(S.score.join('-'), S.t.toFixed(3), S.P.map(q => q.x.toFixed(6) + ',' + q.y.toFixed(6)).join(' '), S.ball.x.toFixed(6), S.winner); } __ss.freeze(false); __ss.menu(); return JSON.stringify(o); } },
  kerfuffle: { ready: () => !!(window.KERFUFFLE && window.SmashLooks), title: () => document.getElementById('toMenu').click(),   // four bots, one seed, drawn as they go: every knockout, and where everyone and the damage end up
    same: () => { const K = KERFUFFLE, was = Math.random, o = []; try { for (let m = 0; m < 2; m++) { let s = 1234 + m; Math.random = () => (s = s * 16807 % 2147483647) / 2147483647; const list = [0, 1, 2, 3].map(k => ({ id: 'b' + k, name: 'B' + k, ch: (m * 4 + k) % 8, bot: K.makeBot('hard'), me: !k })); K.sim({ stage: m, stocks: 2, time: 60, list }, 1); for (let i = 1; i < 3900; i++) { K.step(); if (i % 60 === 0) { K.render(i / 60); if (i % 300 === 0) o.push(K.fighters.map(f => [f.x, f.y, f.dmg, f.stocks, f.kos, f.state].join()).join('/')); } } } } finally { Math.random = was; } document.getElementById('toMenu').click(); return o.join(' '); } },
  'lunge-line': { ready: () => !!window.__ll, title: () => __ll.quitMatch(),   // two bots, one seed: where both fencers and the score end up
    same: () => { const { G, C } = __ll, cfg = __ll.optsFromMenu(), o = []; cfg.arena = 0; cfg.N = 5; __ll.begin(cfg, { mode: 'bot', names: ['A', 'B'], ctrl: [null, null], me: 0, statSeat: -1 }); G.bots = [C.botMem(7, 'expert'), C.botMem(8, 'hard')]; for (let i = 0; i < 12; i++) { __ll.ff(300); o.push(G.S.p.map(p => [p.x, p.y, p.s, p.kills].join()).join('/') + ' ' + G.S.room); } __ll.quitMatch(); return o.join(' '); } },
  flipline: { ready: () => !!window.__fl, title: () => __fl.toMenu(),   // one Endless seed and one level, the same holds, drawn as they go: where the bike is, the score and how it ends
    same: () => { const o = []; for (const [mode, opt] of [['endless', { seed: 20261223 }], ['level', { i: 1 }]]) { __fl.newRun(mode, opt); __fl.G.manual = true; __fl.G._airAt = null; let r; for (let i = 0; i < 90; i++) { r = __fl.advanceP(20, 0.12 * (i % 4), i % 6 === 0); if (i % 5 === 0) o.push([r.x, r.y, r.a, __fl.G.s.score, __fl.G.s.gems, r.crash, r.t].join()); if (r.crash || r.done) break; } } __fl.G.manual = false; __fl.toMenu(); return o.join(' '); } },
  'tread-duel': { ready: () => !!window.__td, title: () => __td.menu(),   // two bots, one seed: where both tanks, the shells and the score end up
    same: () => { const { R, G } = __td, S = R.newMatch({ arena: -1, target: 5, picks: true, bots: ['hard', 'expert'], seed: 20261223 }), o = []; __td.freeze(); G.S = S; for (let i = 0; i < 7200; i++) { R.step(S, null, null); if (S.ev.length) { __td.ev(S.ev); S.ev.length = 0; } if (i % 600 === 0) o.push([S.P[0].x, S.P[0].y, S.P[1].x, S.P[1].y, S.shells.length, S.score, S.round].join()); } __td.freeze(false); __td.menu(); return o.join(' '); } },
  halfsky: { ready: () => !!window.__hs, title: () => __hs.menu(),   // the same presses on the first level, drawn as it goes, through a few attempts
    same: () => { const q = []; for (let i = 0; i < 40; i++) q.push([0.4 + i * 0.83, i % 2, 1], [0.5 + i * 0.83, i % 2, 0]); return __hs.run(0, q, 9, 30); } },
  putterby: { ready: () => !!window.__qg, title: () => __qg.toMenu(),   // three putts on the first hole, which has nothing moving on it, drawn as they roll
    same: () => { __qg.startSolo('front'); const o = []; for (const [a, p] of [[0.05, 0.5], [-0.3, 0.42], [0.12, 0.7]]) { __qg.shoot(Math.sin(a), Math.cos(a), p); for (let i = 0; i < 6; i++) { __qg.advance(0.7); __qg.frame(1); } o.push([__qg.ball.x, __qg.ball.y, __qg.ball.z, __qg.G.strokes, __qg.G.state].join()); } return o.join(' '); } },
  sketchy: { ready: () => !!window.__sk, title: () => {},   // the same strokes, fill and undo: what would be sent, and the picture it makes
    same: () => { const { Pen, Paint } = __sk; Paint.reset(); Pen.resetFor(); for (let k = 0; k < 6; k++) { Pen.col = 2 + k * 3; Pen.size = k % 5; Pen.tool = 'brush'; Pen.begin(80 + k * 90, 120); for (let i = 1; i < 40; i++) Pen.move(80 + k * 90 + Math.round(60 * Math.sin(i * 0.3 + k)), 120 + i * 9); Pen.end(); } Pen.tool = 'fill'; Pen.col = 7; Pen.begin(5, 5); Pen.undo(); Pen.begin(790, 590); const d = document.getElementById('cv').getContext('2d').getImageData(0, 0, 800, 600).data; let h = 7; for (let i = 0; i < d.length; i++) h = Math.imul(h ^ d[i], 16777619) >>> 0; return Pen.D() + ' ' + h; } },
  rollaway: { ready: () => !!window.__ra, title: () => { save.how = true; __ra.freeze(false); G.paused = false; showOverlay('menu'); renderMenu(); },
    same: () => { __ra.freeze(false); __ra.startRun(false, 77); __ra.bot(true); G.snapAt = 900; G.snap = null; __ra.run(9, 30, false); return G.snap + ' ' + P.R; } },
  windrow: { ready: () => !!(window.WR && WR.test), title: () => {}, fresh: true,   // the first garden with all three tools: where every leaf ends up. A garden can't be put back, so each go is a new page
    same: () => { const t = WR.test; t.mul(3); t.start(); const s = t.state(), was = WR.ctx.leaves.px.slice(); s.up.nozzle = 2; s.up.rake = 2; s.up.blower = 2; for (const k of [2, 1, 0]) { t.tool(k); t.hold(true); for (let i = 0; i < 4; i++) { t.p.yaw += 0.35; t.step(45); } t.hold(false); t.step(20); } let h = 7, moved = 0; const a = WR.ctx.leaves; for (let i = 0; i < a.N; i++) { if (a.px[i] !== was[i]) moved++; h = (h * 31 + Math.round(a.px[i] * 1e3) * 7 + Math.round(a.pz[i] * 1e3) * 3 + a.st[i]) | 0; } if (moved < 20) throw new Error('only ' + moved + ' leaves moved'); return [a.N, moved, h, s.acorns].join(' '); } }
};
let bad = 0, good = 0; const ok = (c, what, extra) => { if (c) good++; else { bad++; console.log('not ok   ' + what + (extra === undefined ? '' : ' ' + JSON.stringify(extra).slice(0, 400))); } };
function lib(url) { const f = path.join(os.tmpdir(), 'gameshop-test-' + url.replace(/\W+/g, '_')); if (!fs.existsSync(f)) execFileSync('curl', ['-sSf', '-o', f, url]); return { path: f, contentType: 'text/javascript', headers: { 'Access-Control-Allow-Origin': '*' } }; }
async function visit(browser, game, o) {
  const ctx = await browser.newContext({ viewport: { width: o.w || 1280, height: o.h || 800 }, locale: o.locale || 'en-US' }), p = await ctx.newPage(); p.asked = [];
  p.on('pageerror', e => ok(false, game + ': page error', String(e.stack || e).slice(0, 300))); p.on('console', m => { if (m.type() === 'error' && !/Failed to load|net::/.test(m.text())) ok(false, game + ': console error', m.text().slice(0, 300)); }); p.on('request', q => p.asked.push(q.url()));
  await ctx.route(/^https?:\/\/(?!localhost)/, r => { const u = r.request().url(); return /three(\.js|@)/.test(u) && /\.js$/.test(u) ? r.fulfill(lib(u)) : r.abort(); });
  if (o.open) await p.addInitScript(() => { window.__gameshopOpen = true; });
  await p.goto(BASE + '/e63334287a3deaa3/' + game + '/' + (o.query || '')); await p.waitForFunction(HOOK[game].ready, null, { timeout: 40000 }); return p;
}
const PART = {
  async player(b, game) {
    const p = await visit(b, game, {}); await p.waitForFunction(() => window.GameShop && window.__captains, null, { timeout: 20000 }); await p.waitForTimeout(1500);
    ok(!p.asked.some(u => /lockerkit|lookfx|\/locker\.js|shop\/catalog|cosmetics\.js|wallet\.js/.test(u)), game + ': a player fetches none of it', p.asked.filter(u => /lock|look|catalog|cosm|wallet/.test(u)));
    ok(await p.evaluate(g => !window.__lockers && !document.querySelector('.lk') && !/\blocker\b/i.test(document.body.innerText), game), game + ': a player sees no Locker');
  },
  async looks(b, game) {
    const H = HOOK[game], p = await visit(b, game, { query: '?locker=1', locale: 'es-MX' }); await p.waitForFunction(g => window.__lockers && __lockers[g], game, { timeout: 20000 }); await p.evaluate(H.title);
    const words = await p.evaluate(g => { const K = __lockers[g], no = [], es = K.cfg.es || {}, say = t => { if (!t || !es[t]) no.push(t); }; K.cfg.slots.forEach(s => { [s.label, s.plain, s.plainDesc].forEach(say); K.items[s.id].forEach(i => { if (!i.rarity) no.push(i.name + ' has no rarity'); say(i.name); say(i.desc); }); if (!K.items[s.id].length) no.push(s.id + ' is empty'); }); return no; }, game);
    ok(!words.length, game + ': every look has its words, in Spanish too', words);
    // (a game with `fresh` starts again as a new visitor each time)
    const again = async () => { if (!H.fresh) return; const at = p.url(); await p.goto(BASE + '/README.md'); await p.evaluate(() => localStorage.clear()); await p.goto(at); await p.waitForFunction(g => window.__lockers && __lockers[g], game, { timeout: 40000 }); await p.evaluate(H.title); };
    const plain = await p.evaluate(H.same), n = await p.evaluate(g => { const K = __lockers[g], a = {}; K.cfg.slots.forEach(s => { a[s.id] = K.items[s.id].map(i => i.no); }); return a; }, game), most = Math.max(...Object.values(n).map(a => a.length));
    for (const i of [0, Math.floor(most / 2), most - 1]) { await again(); await p.evaluate(([g, n, i]) => { for (const s in n) __lockers[g].wear(s, n[s][Math.min(i, n[s].length - 1)]); }, [game, n, i]); const now = await p.evaluate(H.same); ok(now === plain, game + ': looks change nothing the game plays by', [plain, now]); }
    await again(); await p.evaluate(([g, n]) => { for (const s in n) __lockers[g].wear(s, 0); }, [game, n]); await p.evaluate(H.title);
    // its thumbnails, as the Locker itself draws them
    await p.evaluate(g => __lockers[g].open(), game); const sheet = [];
    for (const s of Object.keys(n)) {
      await p.evaluate(([g, s]) => __lockers[g].pick(s, 0), [game, s]); await p.waitForTimeout(250); await p.waitForFunction(g => !__lockers[g].busyThumbs(), game, { timeout: 30000 });
      const r = await p.evaluate(() => { const c = [...document.querySelectorAll('.lk-grid canvas')].map(x => { const y = document.createElement('canvas'), g = y.getContext('2d'); y.width = x.width; y.height = x.height; g.fillStyle = '#241a48'; g.fillRect(0, 0, y.width, y.height); g.drawImage(x, 0, 0); return y; }), d = c.map(x => x.getContext('2d').getImageData(0, 0, x.width, x.height).data); return { urls: c.map(x => x.toDataURL()), names: [...document.querySelectorAll('.lk-grid button')].map(b => b.innerText.split('\n')[0]), near: d.map((a, i) => { let least = 1e9, who = -1; d.forEach((e, j) => { if (i === j) return; let k = 0; for (let q = 0; q < a.length; q += 4) if (Math.abs(a[q] - e[q]) + Math.abs(a[q + 1] - e[q + 1]) + Math.abs(a[q + 2] - e[q + 2]) + Math.abs(a[q + 3] - e[q + 3]) > 40) k++; if (k < least) { least = k; who = j; } }); return [least, who]; }) }; });
      ok(r.near.length === n[s].length + 1, `${game} ${s}: a tile for every look`, [r.near.length, n[s].length]); r.near.forEach((x, i) => ok(x[0] > 60, `${game} ${s}: "${r.names[i]}" looks different from "${r.names[x[1]]}"`, x[0])); r.urls.forEach((u, i) => sheet.push([u, r.names[i], !i]));
    }
    if (process.env.SHOTS) { const q = await p.context().newPage(); await q.setViewportSize({ width: 1330, height: 300 }); await q.setContent('<body style="margin:8px;background:#1b1b26;font:12px sans-serif;color:#eee">' + sheet.map(x => (x[2] ? '<br clear=all><hr>' : '') + `<div style="float:left;width:164px;margin:2px"><img width=160 src="${x[0]}"><br>${x[1]}</div>`).join('')); await q.screenshot({ path: path.join(process.env.SHOTS, 'looks-' + game + '.png'), fullPage: true }); await q.close(); }
  },
  async fits(b, game) {
    const H = HOOK[game], p = await visit(b, game, { query: '?locker=1', locale: 'es-MX' }); await p.waitForFunction(g => window.__lockers && __lockers[g], game, { timeout: 20000 });
    for (const [w, h] of [[1366, 768], [390, 844], [844, 390], [360, 640]]) {
      await p.setViewportSize({ width: w, height: h }); await p.evaluate(H.title); await p.waitForTimeout(250); const at = `${game} ${w}x${h}`;
      const m = await p.evaluate(g => { const b = __lockers[g].button(); if (!b) return 'no button'; b.scrollIntoView({ block: 'center' }); const r = b.getBoundingClientRect(); return { in: r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight, top: b.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)), tall: r.height }; }, game);
      ok(m.in && m.top && m.tall >= 30, at + ': the Locker button is there to press', m); if (process.env.SHOTS) await p.screenshot({ path: path.join(process.env.SHOTS, `title-${game}-${w}.png`) });
      await p.evaluate(g => __lockers[g].button().click(), game); await p.waitForTimeout(350);
      const o = await p.evaluate(() => { const c = document.querySelector('.lk-card'); if (!c || !c.getClientRects().length) return 'not open'; const out = [...c.querySelectorAll('button')].filter(b => !b.closest('.lk-grid')).filter(b => { const r = b.getBoundingClientRect(); return r.left < 0 || r.right > innerWidth + 1 || r.top < 0 || r.bottom > innerHeight + 1; }).map(b => b.textContent), g = document.querySelector('.lk-grid').getBoundingClientRect(); return { out, wide: document.documentElement.scrollWidth > innerWidth + 1, tiles: g.height }; });
      ok(o.out && !o.out.length && !o.wide && o.tiles > 90, at + ': the Locker fits', o); if (process.env.SHOTS) await p.screenshot({ path: path.join(process.env.SHOTS, `locker-${game}-${w}.png`) });
      await p.keyboard.press('Escape'); await p.waitForTimeout(150); ok(await p.evaluate(g => !__lockers[g].isOpen(), game), at + ': Escape closes it');
    }
  },
  async won(b, game) {
    const p = await visit(b, game, { open: true, query: '?cosmetics=1' }); await p.waitForFunction(g => window.__lockers && __lockers[g], game, { timeout: 20000 }); const K = f => p.evaluate(f, game);
    await p.waitForFunction(g => __lockers[g].on(), game, { timeout: 20000 }).catch(() => {}); ok(await K(g => __lockers[g].on()), game + ': the Locker is there once the shop is open');
    const [slot, no, id, tag] = await K(g => { const k = __lockers[g], s = k.cfg.slots[0], i = k.items[s.id][1]; return [s.id, i.no, i.id, s.key + i.no]; });
    ok(await p.evaluate(([g, s, n]) => { __lockers[g].wear(s, n); return __lockers[g].wire() === ''; }, [game, slot, no]), game + ': a look that isn’t owned can’t be worn');
    await p.context().route('https://ascoding11.com/api/owned*', r => r.fulfill({ contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: JSON.stringify({ players: { winner1: [id] } }) }));
    await p.evaluate(() => window.__captains.as('winner1')); await p.waitForFunction(id => GameShop.can(id), id, { timeout: 10000 }).catch(() => {});
    await p.evaluate(id => document.dispatchEvent(new CustomEvent('gameshop:wear', { detail: { id }, cancelable: true })), id);
    ok(await K(g => __lockers[g].wire()) === tag, game + ': a look just won is put on from the shop', await K(g => __lockers[g].wire()));
  }
};
const parts = (process.env.PART || 'looks fits player won').split(' '), jobs = GAMES.flatMap(g => parts.map(n => [g, n])), t0 = Date.now();
if (!GAMES.length) { console.log('no such game'); process.exit(1); }
await Promise.all([0, 1, 2].map(async () => { let j; while ((j = jobs.shift())) { const [g, n] = j, b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); if (!HOOK[g]) ok(false, g + ' has no HOOK here'); else try { await PART[n](b, g); } catch (e) { ok(false, g + ' ' + n + ' stopped', String(e.stack || e).slice(0, 500)); } await b.close(); console.log(`${g} ${n}: done, ${Math.round((Date.now() - t0) / 1000)} s`); } }));
console.log(`${good} passed, ${bad} failed`); process.exit(bad ? 1 : 0);
