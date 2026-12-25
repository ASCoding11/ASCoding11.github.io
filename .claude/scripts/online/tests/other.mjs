// The online games that don't use rooms: Hype Cycle Exchange, Boxed and Trivium (Firestore, games/<code>), the Quizstream
// class board and the Rampline boards (Realtime Database). Each test opens its own players.
import { test, sleep, until } from '../test.mjs';
import { BR, idToken } from '../lab.mjs';

const dec = v => v == null ? undefined : 'nullValue' in v ? null : 'integerValue' in v ? +v.integerValue : 'doubleValue' in v ? v.doubleValue : 'mapValue' in v ? obj(v.mapValue.fields) : 'arrayValue' in v ? (v.arrayValue.values || []).map(dec) : 'timestampValue' in v ? Date.parse(v.timestampValue) : Object.values(v)[0];
const obj = f => Object.fromEntries(Object.entries(f || {}).map(([k, v]) => [k, dec(v)]));
const enc = v => v === null ? { nullValue: null } : typeof v === 'boolean' ? { booleanValue: v } : typeof v === 'number' ? (Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v }) : typeof v === 'string' ? { stringValue: v } : Array.isArray(v) ? { arrayValue: { values: v.map(enc) } } : v instanceof Date ? { timestampValue: v.toISOString() } : { mapValue: { fields: Object.fromEntries(Object.entries(v).map(([k, x]) => [k, enc(x)])) } };
// Firestore without a page: as the database's owner, or as an account (uid) with the rules on. put() replaces the document, patch() only the fields given.
export const store = lab => {
  const call = async (method, path, body, uid) => { const r = await fetch(`http://127.0.0.1:${lab.fsPort}/v1/projects/yis-week-1-ga/databases/(default)/documents/${path}`, { method, headers: { Authorization: 'Bearer ' + (uid ? idToken(uid) : 'owner') }, body: body && JSON.stringify(body) }), j = await r.json().catch(() => ({})); return { ok: r.ok, status: r.status, j }; };
  const write = q => (path, v, uid) => call('PATCH', path + (q ? '?' + Object.keys(v).map(k => 'updateMask.fieldPaths=' + k).join('&') : ''), { fields: enc(v).mapValue.fields }, uid);
  return { get: async (path, uid) => { const r = await call('GET', path, null, uid); return r.ok ? obj(r.j.fields) : null; }, list: async path => Object.fromEntries(((await call('GET', path + '?pageSize=300')).j.documents || []).map(d => [d.name.split('/').pop(), obj(d.fields)])), put: write(false), patch: write(true), can: async (method, path, uid) => (await call(method, path, method === 'PATCH' ? { fields: {} } : null, uid)).ok };
};

// ---- the pages: Boxed and Hype Cycle Exchange have no debug object, so theirs is opened on the way to the browser
const GAMES = {
  trivium: { url: `/${BR}/trivium/`, hook: '__tv', patch: {} },
  boxed: { url: '/boxed/', hook: '__bx', patch: { '/boxed/': s => s.replace(/\}\)\(\);\s*<\/script>\s*<script src="\/analytics\/tracker/, m => 'window.__bx={get state(){return state},get players(){return players},get code(){return code},get uid(){return uid},pick(v){livePad.set(v);$("lockBtn").disabled=false;lockIn()},right(){return answerOf(state.current.c,state.current.n)},board};' + m) } },
  hce: { url: '/hype-cycle-exchange/', hook: '__hce', patch: { '/hype-cycle-exchange/': s => s.replace(/\}\)\(\);\s*<\/script>\s*<script src="daily\.js/, m => 'window.__hce={get state(){return state},get players(){return players},get me(){return me},get code(){return code},get uid(){return uid},get revealed(){return revealed},get busy(){return busy},ranked,tradingOpen};' + m) } },
};
// clock: how many milliseconds this player's own clock is ahead (or, below 0, behind)
export async function page(lab, g, o = {}) {
  const p = await lab.player({ ...o, patch: GAMES[g].patch }); p.g = GAMES[g];
  if (o.clock) await p.ctx.addInitScript(ms => { const now = Date.now; Date.now = () => now() + ms; }, o.clock);
  await p.open(p.g.url);
  // Hype Cycle Exchange shows its start screen before the sign-in is through, and Join only says "wait a moment" until then
  if (g === 'hce') await until(() => p.eval(() => !!(window.__hce && __hce.uid)), 20000);
  return p;
}
export const st = (p, f = 'state') => p.eval(([h, f]) => { const v = window[h][f]; return v === undefined ? null : JSON.parse(JSON.stringify(typeof v === 'function' ? v() : v)); }, [p.g.hook, f]);
export const press = (p, re) => p.eval(s => { const b = [...document.querySelectorAll('button')].find(b => new RegExp(s, 'i').test(b.textContent) && b.getClientRects().length && !b.disabled); if (b) b.click(); return !!b; }, re);
export const text = (p, sel = 'body') => p.eval(s => [...document.querySelectorAll(s)].filter(e => e.getClientRects().length).map(e => e.innerText).join(' ').replace(/\s+/g, ' '), sel);
// A game of three made-up rounds: the real rounds file is not in the repo and never will be.
const ROUNDS = { rounds: [1, 2, 3].map(n => ({ title: 'Year ' + n, macro: 'News.', moves: {}, prices: { AP: 500, DMI: 20 * (n + 1), PPF: 50, BBMI: 95, WTW: 85, CES: 68 / n } })), reveal: { real: {} } };
export async function host(p, plays = '') {
  if (p.g.hook === '__hce') await p.page.setInputFiles('#roundsFile', { name: 'rounds.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(ROUNDS)) });
  await p.eval(n => { const c = document.getElementById('hostPlays'); if (c) { c.checked = !!n; if (n) document.getElementById('hostName').value = n; } document.getElementById('hostForm').requestSubmit(); }, plays);
  if (!await until(() => st(p), 30000)) throw new Error('no game: ' + await text(p, '.msg'));
  p.code = await until(() => p.eval(() => (document.getElementById('codeLbl') || {}).textContent || (window.__hce && window.__hce.code)), 5000); p.uid = (await st(p)).hostUid; return p.code;
}
export async function join(p, code, name = p.name) {
  await p.eval(([c, n]) => { document.getElementById('joinCode').value = c; document.getElementById('joinName').value = n; document.getElementById('joinForm').requestSubmit(); }, [code, name]);
  const ok = await until(() => st(p), 20000); p.code = code; if (ok) p.uid = await until(async () => (await st(p, 'players')).length && p.eval(async () => firebase.auth().currentUser.uid), 8000); return !!ok;
}
const phase = (p, ph, ms = 20000) => until(async () => (await st(p)).phase === ph, ms, 80);
// A room with a host's screen, Ann (on a phone) and Ben
async function room(lab, g, o = {}) {
  const h = await page(lab, g, { name: 'Host', ...o.h }), a = await page(lab, g, { name: 'Ann', phone: true, ...o.a }), b = await page(lab, g, { name: 'Ben', ...o.b }), code = await host(h);
  for (const p of [a, b]) if (!await join(p, code)) throw new Error(p.name + ' could not join: ' + await text(p, '.msg'));
  await until(async () => (await st(h, 'players')).length === 2); return { h, a, b, code, all: [h, a, b] };
}
const done = async (lab, ps, ok) => { for (const p of ps) { ok(!p.errors.length, `${p.name}'s page had an error: ${p.errors[0]}`); await p.close(); lab.players.splice(lab.players.indexOf(p), 1); } };
const next = async (r, ps = r.all) => { const n = (await st(r.h)).round; if (!await press(r.h, '^(Start|Next) (question|problem)')) throw new Error('no button for the next question'); if (!await until(async () => { for (const p of ps) { const s = await st(p); if (s.phase !== 'question' || s.round !== n + 1) return false; } return true; }, 9000, 80)) throw new Error('the next question did not reach everybody'); };
const tap = (p, i) => p.eval(i => { const b = document.querySelectorAll('#liveAns .ans')[i]; if (!b || b.disabled) return false; b.click(); return true; }, i);
const lock = async (p, v) => p.eval(v => { const b = document.querySelector('#livePad .bub'); if (!b || b.disabled) return false; __bx.pick(v); return true; }, v);
const crowd = async (S, code, n, doc) => { const us = Array.from({ length: n }, (_, i) => 'x' + String(i).padStart(26, '0')); await Promise.all(us.map((u, i) => S.put(`games/${code}/players/${u}`, doc(i), u))); return us; };
const reads = async (ps, f) => { const was = ps.map(p => p.line.docs); await f(); await sleep(1500); return ps.map((p, i) => p.line.docs - was[i]); };
const wifi = (p, on) => p.ctx.setOffline(!on);   // switched off on the phone itself, which then says so to the page; line.cut() is a signal that is just gone
const FS = { players: 0, firestore: true };

test('Trivium: a host without a signal loses nobody\'s answer', FS, async ({ lab, ok }) => {
  let r = await room(lab, 'trivium'); await next(r); await sleep(2000); await wifi(r.h, false); await sleep(1000); ok(await tap(r.a, 0) && await tap(r.b, 1), 'could not answer'); await sleep(5000);
  ok(/Connection lost/.test(await text(r.h, '#netKeep')), 'the host is not told that there is no connection'); await sleep(17000); await wifi(r.h, true);
  ok(await phase(r.a, 'reveal', 30000), 'no reveal after the host came back'); let s = await st(r.a); ok(s.reveal && s.reveal.answered === 2, `${s.reveal && s.reveal.answered} of 2 answers counted after the host's 23 seconds without a signal`);
  // the next question is opened with no signal: everybody still gets the time for it
  r.h.line.cut(); await sleep(400); await press(r.h, '^Next question'); await sleep(24000); r.h.line.restore(); ok(await until(async () => (await st(r.a)).round === 2, 30000, 50), 'question 2 never came'); await sleep(3000);
  ok((await st(r.a)).phase === 'question' && await tap(r.a, 0) && await tap(r.b, 0), 'question 2 was over before anyone could answer'); ok(await phase(r.a, 'reveal', 9000), 'everybody has answered, and no reveal');
  await done(lab, r.all, ok);
});
test('Trivium: a host with a locked phone loses nobody\'s answer', FS, async ({ lab, ok }) => {
  let r = await room(lab, 'trivium'), s;
  await next(r); await sleep(500); const back = r.h.lock(32000); await sleep(14000); await tap(r.a, 1); await tap(r.b, 1); await back; ok(await phase(r.a, 'reveal', 30000), 'no reveal after the host unlocked the phone');
  s = await st(r.a); ok(s.reveal && s.reveal.answered === 2, `${s.reveal && s.reveal.answered} of 2 answers counted after the host's phone was locked`); await done(lab, r.all, ok);
});
test('Trivium: a wrong clock, a slow signal and the last second', FS, async ({ lab, ok }) => {
  for (const [who, clock] of [['a', 30000], ['a', -30000], ['h', -30000]]) {
    const r = await room(lab, 'trivium', { [who]: { clock } }); await next(r); await sleep(1500); const t = parseInt(await text(r.a, '#liveTimer')), what = `${who === 'a' ? 'Ann' : 'the host'}'s clock ${clock / 1000} s off`;
    ok(t >= 16 && t <= 20, `${what}: Ann's timer says ${t} s, 1.5 s into 20`); ok(await tap(r.a, 0), what + ': Ann can\'t answer'); await tap(r.b, 0); ok(await phase(r.b, 'reveal', 5000), what + ': everybody has answered, and no reveal'); await done(lab, r.all, ok);
  }
  const r = await room(lab, 'trivium'); r.a.line.slow(600); await next(r); await sleep(await r.h.eval(() => __tv.state.endsAt - Date.now()) - 450); ok(await tap(r.a, 0), 'half a second left and no way to answer');
  ok(await phase(r.a, 'reveal', 9000), 'no reveal'); ok((await st(r.a)).reveal.answered === 1, 'an answer given in time did not count'); await done(lab, r.all, ok);
});
test('Trivium: the host leaves, somebody has left, a reload in the middle', FS, async ({ lab, ok }) => {
  const r = await room(lab, 'trivium'); await next(r); await tap(r.a, 1); await sleep(800); await r.a.reload(); ok(await until(() => st(r.a), 15000), 'Ann is not back after a reload'); await sleep(1500); ok(/Locked in B/.test(await text(r.a, '#stage')), 'Ann\'s answer is gone after a reload: ' + (await text(r.a, '#stage')).slice(0, 200));
  await r.h.reload(); ok(await until(() => st(r.h), 15000), 'the host is not back after a reload'); await sleep(1500); await tap(r.b, 1); ok(await phase(r.a, 'reveal', 8000), 'no reveal after both reloaded'); ok(/Ann/.test(await text(r.a, '#board')) && /Ben/.test(await text(r.a, '#board')), 'the standings are not whole after a reload');
  await r.b.leave(); for (let i = 0; i < 2; i++) { await next(r, [r.h, r.a]); await tap(r.a, 0); ok(await phase(r.a, 'reveal', 26000), 'no reveal'); } await next(r, [r.h, r.a]); await tap(r.a, 0); const t = Date.now(); ok(await phase(r.a, 'reveal', 30000) && Date.now() - t < 13000, `still waiting for somebody who left: ${((Date.now() - t) / 1000).toFixed(0)} s`);
  await next(r, [r.h, r.a]); await tap(r.a, 0); await r.h.leave(); await sleep(28000); ok(/Waiting for the host's screen/.test(await text(r.a, '#stage')), 'nobody says that the host is gone'); r.h.errors.length = r.b.errors.length = 0; await done(lab, r.all, ok);
});
test('Trivium and Boxed: a phone reads only what it shows', FS, async ({ lab, ok }) => {
  for (const g of ['trivium', 'boxed']) {
    const S = store(lab), r = await room(lab, g), us = await crowd(S, r.code, 28, i => ({ name: 'P' + i, joinedAt: Date.now(), ans: {} })); await until(async () => (await st(r.a, 'players')).length === 30); await sleep(500);
    const n = await reads(r.all, async () => { await next(r); const k = (await st(r.a)).current.k; await Promise.all(us.map(u => S.patch(`games/${r.code}/players/${u}`, { ans: { [k]: { v: g === 'boxed' ? 'A' : 1, t: new Date() } } }, u))); await sleep(3500); if (g === 'boxed') { await lock(r.a, 'B'); await lock(r.b, 'B'); await phase(r.h, 'closed', 9000); await press(r.h, '^Reveal'); } else { await tap(r.a, 1); await tap(r.b, 1); } ok(await phase(r.a, 'reveal', 9000), 'no reveal'); });
    console.log(`        ${g}: documents read in one question with 30 players: host ${n[0]}, Ann ${n[1]}, Ben ${n[2]}`); ok(n[1] <= 8 && n[2] <= 8, `${g}: Ann's phone read ${n[1]} documents for one question`); ok(n[0] <= 90, `${g}: the host's screen read ${n[0]}`);
    ok((await st(r.a, 'board')).length === 30, `${g}: Ann's standings have ${(await st(r.a, 'board')).length} of 30`); await done(lab, r.all, ok);
  }
});
test('Boxed: a wrong clock, a late answer and a host whose laptop slept', FS, async ({ lab, ok }) => {
  let r = await room(lab, 'boxed', { a: { clock: 70000 } }); await next(r); await sleep(1500); const [m, sec] = (await text(r.a, '#timer')).split(':'), lim = (await st(r.a)).limit; ok(lim - (m * 60 + +sec) >= 0 && lim - (m * 60 + +sec) < 5, `Ann's timer, on a clock 70 s off, 1.5 s into ${lim}: ${m}:${sec}`); const right = await r.h.eval(() => __bx.right()); ok(await lock(r.a, right), 'Ann can\'t answer');
  await sleep(1500); r.h.line.stall(); await sleep(300); ok(await lock(r.b, right), 'Ben can\'t answer'); await sleep(2000); await press(r.h, '^Close answers'); await sleep(9000); r.h.line.restore(); ok(await phase(r.h, 'closed') && await phase(r.a, 'closed'), 'answers never closed'); await until(() => press(r.h, '^Reveal'), 8000); ok(await phase(r.a, 'reveal', 9000), 'no reveal');
  const s = await st(r.a); ok(s.reveal.answered === 2, `${s.reveal.answered} of 2 answers counted`); await sleep(3000); await next(r); const again = await r.h.eval(() => __bx.right()); r.a.line.cut(); await sleep(300); await lock(r.a, again); await sleep(8000); ok(/Connection lost/.test(await text(r.a, '#netKeep')), 'Ann is not told that her answer is waiting for a connection'); await press(r.h, '^Close answers'); await sleep(3500); r.a.line.restore(); await sleep(6000); ok(await press(r.h, '^Reveal') && await phase(r.h, 'reveal', 9000), 'the host can\'t reveal: ' + await text(r.h, '#hostCtlMsg')); ok(await phase(r.a, 'reveal', 20000), 'Ann never sees the reveal'); await sleep(500);
  ok(/after time/.test(await text(r.a, '#revealBox')), 'a right answer that came too late is called: ' + await text(r.a, '#revealBox .feedback')); await done(lab, r.all, ok);
});

// ---- Hype Cycle Exchange
const trade = (p, t, n, side = 'buy') => p.eval(([t, n, s]) => { document.getElementById('qty').value = n; const b = document.querySelector(`#row-${t} .${s}`); if (b.disabled) return false; b.click(); return true; }, [t, n, side]);
const said = (p, re, ms = 9000) => until(async () => re.test(await text(p, '#tradeMsg')), ms, 50), open = async (r, n) => { await press(r.h, '^Open Year ' + n); return await phase(r.a, 'trading', 9000) && phase(r.b, 'trading', 9000); };
const reveal = async (r, n) => { await press(r.h, '^Close trading'); await phase(r.h, 'locked'); await until(() => press(r.h, `^Reveal Year ${n}`), 5000); return phase(r.b, n === 3 ? 'final' : 'revealed', 9000); };
test('Hype Cycle Exchange: a trade counts in its own round or not at all, whatever the signal and the clock', FS, async ({ lab, ok }) => {
  const S = store(lab), r = await room(lab, 'hce', { a: { clock: 360000 } }); ok(await open(r, 1), 'trading never opened'); await sleep(1000); ok(/0[45]:/.test(await text(r.a, '#timer')), 'Ann\'s timer, on a clock 6 minutes off: ' + await text(r.a, '#timer'));
  ok(await trade(r.a, 'DMI', 100) && await said(r.a, /Bought 100/), 'Ann can\'t trade: ' + await text(r.a, '#tradeMsg')); ok(await trade(r.a, 'DMI', 50) && await said(r.a, /Bought 50 /), 'the second trade: ' + await text(r.a, '#tradeMsg')); ok(((await st(r.a, 'me')).pos || {}).DMI === 150, 'two trades in a row, and one is lost: ' + JSON.stringify((await st(r.a, 'me')).pos));
  ok(await trade(r.b, 'PPF', 10) && await said(r.b, /Bought 10/), 'Ben can\'t trade'); r.b.line.stall(); await trade(r.b, 'DMI', 400); await sleep(8000); ok(/Connection lost/.test(await text(r.b, '#netKeep')), 'Ben is not told that there is no connection');
  await press(r.h, '^Close trading'); await phase(r.h, 'locked'); await sleep(1000); await press(r.h, '^Reveal Year 1'); ok(await phase(r.a, 'revealed', 9000), 'no results'); r.b.line.restore(); ok(await phase(r.b, 'revealed', 40000), 'Ben never sees the results'); await sleep(5000);
  const b = await S.get(`games/${r.code}/players/${r.b.uid}`); ok(!b.pos.DMI, 'a trade from the last round went in at the old price, after the new one was out'); ok(!await st(r.b, 'busy') && /closed before|didn't go through/.test(await text(r.b, '#tradeMsg')), 'Ben is told: ' + await text(r.b, '#tradeMsg'));
  ok(await open(r, 2), 'year 2'); await r.a.reload(); ok(await until(async () => (await st(r.a, 'me') || {}).cash === 7000, 15000), 'Ann\'s account after a reload: ' + JSON.stringify(await st(r.a, 'me'))); ok(await trade(r.a, 'DMI', 50, 'sell') && await said(r.a, /Sold 50/), 'Ann can\'t sell after a reload'); await done(lab, r.all, ok);
});
test('Hype Cycle Exchange: a reload in the middle of trading, then one minute more', FS, async ({ lab, ok }) => {
  const S = store(lab), r = await room(lab, 'hce'); ok(await open(r, 1), 'trading never opened'); await r.a.reload(); ok(await until(async () => (await st(r.a, 'players') || []).length === 2, 15000), 'Ann is not back'); await sleep(1500);
  ok(await trade(r.b, 'DMI', 100) && await said(r.b, /Bought 100/), 'Ben can\'t trade'); await press(r.h, '^Close trading'); ok(await phase(r.a, 'locked', 9000), 'trading never closed'); await sleep(1500);
  await S.patch('games/' + r.code, { phase: 'trading', endsAt: Date.now() + 60000 }, (await st(r.h)).hostUid); ok(await phase(r.a, 'trading', 9000), 'no minute more'); await sleep(1500); const t = await text(r.a, '#timer'); ok(/0?0:5\d/.test(t), 'one minute more, on Ann\'s screen: ' + t);
  await press(r.h, '^Close trading'); await phase(r.h, 'locked'); await sleep(500); await press(r.h, '^Reveal Year 1'); ok(await phase(r.a, 'revealed', 9000), 'no results'); await sleep(2500);
  const k = await Promise.all(r.all.map(async p => JSON.stringify((await st(p, 'ranked')).map(x => [x.id || x.name, x.eq])))); ok(k[0] === k[1] && k[1] === k[2], 'different standings: ' + k.join(' / ')); await done(lab, r.all, ok);
});
for (const g of ['trivium', 'boxed']) test(`${g}: results that didn't save the first time count a missed question once`, FS, async ({ lab, ok }) => {
  const r = await room(lab, g), answer = async () => { await sleep(3300); ok(g === 'boxed' ? await lock(r.a, 'A') : await tap(r.a, 0), 'Ann could not answer'); };
  await next(r); await answer(); const lim = (await st(r.h)).limit;
  await r.h.eval(() => { const D = firebase.firestore.DocumentReference.prototype, f = D.update; window.__no = 0; D.update = function (o) { if (o && o.phase === 'reveal' && !window.__no) { window.__no++; return Promise.reject(Object.assign(new Error('x'), { code: 'unavailable' })); } return f.apply(this, arguments); }; });
  if (g === 'boxed') { await press(r.h, '^Close'); await phase(r.h, 'closed'); await sleep(800); await press(r.h, '^Reveal'); await sleep(2000); await press(r.h, '^Reveal'); } else await timeUp(r, lim);
  ok(await phase(r.h, 'reveal', 9000), 'no results'); ok(await r.h.eval(() => window.__no) === 1, 'the save did not fail'); await sleep(1000); await next(r); await answer(); const half = (await st(r.h)).limit * 500;
  await sleep(half + 1500 - 3300); ok((await st(r.h)).phase === 'question', 'Ben let one question go by and got half the time for the next'); await done(lab, r.all, ok);
});
const timeUp = (r, lim) => until(async () => (await st(r.h)).phase !== 'question', (lim + 8) * 1000);
test('Hype Cycle Exchange: a code from another game, and what a class of 30 reads', FS, async ({ lab, ok }) => {
  const t = await page(lab, 'trivium', { name: 'Host' }), code = await host(t), a = await page(lab, 'hce', { name: 'Ann' }); await join(a, code).catch(() => {}); ok(/another game, Trivium/.test(await text(a, '#joinMsg')) && !(await st(t, 'players')).length, 'a Trivium code opens in Hype Cycle Exchange'); await done(lab, [t, a], ok);
  const S = store(lab), r = await room(lab, 'hce'), acct = (i, n) => ({ name: 'P' + i, cash: 10000 - 20 * n, pos: n ? { DMI: n } : {}, lots: n ? { DMI: [{ q: n, px: 20, r: 0 }] } : {}, lossBank: 0, taxPaid: 0, trades: n, joinedAt: 5 + i }), us = await crowd(S, r.code, 28, i => acct(i, 0)); await until(async () => (await st(r.a, 'players')).length === 30); await sleep(500);
  const n = await reads(r.all, async () => { await open(r, 1); for (let k = 1; k <= 5; k++) await Promise.all(us.map((u, i) => S.put(`games/${r.code}/players/${u}`, acct(i, k), u))); await sleep(1500); await reveal(r, 1); await sleep(2000); });
  console.log(`        documents read in one round with 30 players and 5 trades each: host ${n[0]}, Ann ${n[1]}, Ben ${n[2]}`); ok(n[1] <= 45 && n[2] <= 45, `Ann's phone read ${n[1]} documents in one round`); ok(JSON.stringify(await st(r.a, 'ranked')) === JSON.stringify(await st(r.h, 'ranked')), 'Ann\'s standings are not the host\'s'); await done(lab, r.all, ok);
});
// Somebody still has the page open from before: the two must go on playing together.
for (const g of ['trivium', 'boxed', 'hce']) for (const old of ['host', 'player']) test(`${g}: an old ${old}'s page with new ones`, FS, async ({ lab, ok }) => {
  if (!process.env.OLD) return console.log('        skipped: set OLD to a folder with the older site'); const root = process.env.OLD, r = await room(lab, g, old === 'host' ? { h: { root } } : { a: { root } });
  if (g === 'hce') { ok(await open(r, 1), 'trading never opened'); for (const p of [r.a, r.b]) { ok(await trade(p, 'DMI', 30) && await said(p, /Bought 30/), p.name + ' can\'t trade'); } ok(await reveal(r, 1), 'no results'); await open(r, 2); await trade(r.a, 'DMI', 10, 'sell'); await said(r.a, /Sold/); await reveal(r, 2); await sleep(2500); const k = await Promise.all(r.all.map(async p => JSON.stringify((await st(p, 'ranked')).map(x => x.eq)))); ok(k[0] === k[1] && k[1] === k[2], 'different standings: ' + k.join(' / ')); return done(lab, r.all, ok); }
  for (let i = 0; i < 2; i++) { await next(r); await sleep(3300); if (g === 'boxed') { ok(await lock(r.a, 'A') && await lock(r.b, 'A'), 'could not answer'); await phase(r.h, 'closed', 9000); if (old === 'host') await sleep(600); await press(r.h, '^Reveal'); } else ok(await tap(r.a, 0) && await tap(r.b, 0), 'could not answer'); ok(await phase(r.a, 'reveal', 9000) && await phase(r.b, 'reveal', 9000), 'no reveal'); }
  await sleep(500); const k = await Promise.all(r.all.map(async p => JSON.stringify(await st(p, 'board')).replace(/,"lk":"[^"]*"/g, ''))); ok(new Set(k.map(x => JSON.stringify(JSON.parse(x).map(y => [y.id, y.pts])))).size === 1, 'different standings: ' + k.join(' / ')); await done(lab, r.all, ok);
});

// ---- the class board and the boards of tracks (Realtime Database)
test('Quizstream: the class board has everybody\'s last answer', { players: 0 }, async ({ lab, ok }) => {
  const enter = async name => { const p = await lab.player({ name }); await p.open(`/${BR}/quizstream/#qz-lens12`); await p.eval(n => { document.getElementById('name').value = n; document.getElementById('join').click(); }, name); ok(await until(() => p.eval(() => !document.getElementById('vSet').hidden), 20000), 'the class link opens nothing'); await p.eval(() => document.getElementById('together').click()); return p; };
  const a = await enter('Ann'), b = await enter('Ben'), rows = () => b.eval(() => Object.fromEntries([...document.querySelectorAll('#boardRows tr')].map(r => [r.children[1].textContent.replace(' (you)', ''), r.children[2].textContent + '/' + r.children[3].textContent + ' ' + r.children[4].textContent]))), num = (p, o) => p.eval(o => QuizstreamHost.progress({ rc: 0, lv: 1, bp: 0, ...o }), o);
  for (const p of [a, b]) await until(() => p.eval(() => !!window.QuizstreamHost)); await sleep(2500); await num(a, { ok: 3, no: 1 }); await num(b, { ok: 5, no: 0 }); ok(await until(async () => (await rows()).Ann === '3/1 75%' && (await rows()).Ben === '5/0 100%', 8000), JSON.stringify(await rows()));
  a.line.cut(); await num(a, { ok: 6, no: 1 }); await sleep(30000); a.line.restore(); ok(await until(async () => (await rows()).Ann === '6/1 86%', 15000), 'after 30 seconds without a signal: ' + JSON.stringify(await rows()));
  await a.reload(); await until(() => a.eval(() => !document.getElementById('vSet').hidden), 20000); await a.eval(() => document.getElementById('together').click()); await until(() => a.eval(() => !!window.QuizstreamHost)); await sleep(1500); await num(a, { ok: 1, no: 0 }); await sleep(300); await num(a, { ok: 2, no: 0 }); await a.leave(); ok(await until(async () => (await rows()).Ann === '8/1 89%', 6000), 'answered, then closed the page at once: ' + JSON.stringify(await rows()));
  const z = 'x' + 'z'.repeat(26); await lab.db('PUT', `rooms/qz-lens12/players/${z}`, { n: 'Zed', c: '#fff', x: 0, z: 0, h: 0, ts: Date.now(), ok: 5, no: -4 }, z); await sleep(1000); ok(!/500/.test(JSON.stringify(await rows())), 'more than everything right: ' + JSON.stringify(await rows()));
});
test('Quizstream: saving a changed set keeps its maker\'s score', { players: 0 }, async ({ lab, ok }) => {
  const a = await lab.player({ name: 'Ann' }); await a.open(`/${BR}/quizstream/`); await a.eval(() => { document.getElementById('newSet').click(); document.getElementById('pasteBox').value = 'What is 2 + 2?\n4\n5\n\nWhat is 3 + 3?\n6\n7'; document.getElementById('pasteAdd').click(); document.getElementById('share').click(); });
  const code = await until(() => a.eval(() => document.getElementById('shareCode').textContent.toLowerCase()), 20000); ok(code, 'no class code'); const mine = async () => Object.values((await lab.db('GET', `rooms/qz-${code}/players`)).v || {})[0] || {}; await a.eval(() => { document.getElementById('name2').value = 'Ann'; document.getElementById('together').click(); }); await until(() => a.eval(() => !!window.QuizstreamHost)); await a.eval(() => QuizstreamHost.progress({ ok: 4, no: 1, rc: 0, lv: 2, bp: 0 })); ok(await until(async () => (await mine()).ok === 4, 8000), 'no score on the board');
  await a.eval(() => { QuizstreamHost.exit(); document.getElementById('editSet').click(); document.getElementById('setTitle').value = 'Sums'; document.getElementById('share').click(); }); ok(await until(async () => /Sums/.test((await mine()).q || ''), 15000), 'the change was not saved'); ok((await mine()).ok === 4, 'the score is gone after the change');
});
test('Rampline: a best driven without a connection gets on the board, and Community is not fetched again and again', { players: 0 }, async ({ lab, ok }) => {
  const go = async name => { const p = await lab.player({ name }); await p.open(`/${BR}/rampline/`); await until(() => p.eval(() => !!window.__rl), 40000); return p; }, a = await go('Ann');
  const sheet = p => p.eval(() => { const R = __rl; R.openSheet({ track: R.builtinTrack(0), key: R.RL.TRACKS[0].id, bi: 0, comm: null }); }), rows = p => p.eval(() => document.querySelectorAll('#sheetBody .board li').length);
  a.line.cut(); const t = await a.eval(() => { const R = __rl; R.startRace(R.builtinTrack(0), R.RL.TRACKS[0].id, 0, false, null); R.autoplay(R.botRec({})); R.advance(200); return R.G.res && R.G.res.clean && R.G.res.ms; }); ok(t > 0, 'the run did not finish'); await sleep(2000); a.line.restore(); await a.reload(); await until(() => a.eval(() => !!window.__rl), 40000);
  await sheet(a); ok(await until(() => rows(a), 20000), 'the best is not on the board after coming back'); const b = await go('Ben'); await sheet(b); ok(await until(() => rows(b), 20000), 'Ben does not see it');
  const now = Date.now(), P = {}; for (let i = 0; i < 60; i++) P['x' + String(i).padStart(26, '0')] = { n: 'P' + i, c: '#fff', x: 0, z: 0, h: 0, ts: now, p: Object.fromEntries(Array.from({ length: 150 }, (_, k) => ['track' + k, [30000 + k, now]])) }; await lab.db('PUT', 'rooms/rl-plays/players', P);
  await b.eval(() => __rl.openComm()); await until(() => b.eval(() => /track/.test(document.getElementById('commMsg').textContent.toLowerCase()) && !/Loading/.test(document.getElementById('commMsg').textContent)), 15000); await sleep(1000); const d = b.line.bytes.down; await b.eval(() => __rl.openComm()); await sleep(3000); const kb = (b.line.bytes.down - d) / 1024; ok(kb < 20, `opening Community again a moment later downloaded ${kb.toFixed(0)} KB`);
});
