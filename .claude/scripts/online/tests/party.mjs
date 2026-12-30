// The party games: Showdown, Props vs Hunters, Deepword, Puffer Party, Scribble Live and Smash Dudes. One player's page
// (the host) runs the round, so most of this is about who runs it when somebody's phone locks or loses its signal.
import { test, sleep, until, join, goodbye } from '../test.mjs';

// For each game: how to start it, what its page shows of the round, and how a player here keeps playing by themselves.
//   st: id + at only ever go up while a room plays on · host: does this page run the round · seat: am I still in it
const PARTY = {
  'puffer-party': { hook: '__pf', start: H => H.startMatch(), st: `{ on: !!H.B.rs && H.B.rs.ph !== 'lobby', ph: H.B.rs && H.B.rs.ph, id: H.B.rs ? H.B.rs.id : 0, at: H.B.rs ? H.B.rs.tn : 0, host: H.B.host, out: H.B.rs ? H.B.rs.out : [], sc: H.B.rs ? H.B.rs.sc : {}, lv: H.B.rs ? H.B.rs.lv : {} }`,
    play: () => { const H = __pf; setInterval(() => { const rs = H.B.rs; if (window.__quiet || !rs || rs.ph !== 'turn' || rs.cur !== H.Net.uid || H.B.pend) return; const e = H.CATS[rs.ck].ents.find(e => !rs.used.includes(e.n)); if (!e) return; const i = document.getElementById('ans'); i.value = e.al[0]; document.getElementById('ansForm').dispatchEvent(new Event('submit', { cancelable: true, bubbles: true })); }, 400); } },
  deepword: { hook: '__dw', start: H => H.startMatch(), st: `{ on: !!H.B.rs && H.B.rs.ph !== 'lobby', ph: H.B.rs && H.B.rs.ph, id: H.B.rs ? H.B.rs.id : 0, at: H.B.rs ? H.B.rs.rn : 0, host: H.B.host, out: H.B.rs ? H.B.rs.out : [], pf: H.B.rs ? H.B.rs.pf : {} }`,
    play: () => { const H = __dw; let n = 0; setInterval(() => { const rs = H.B.rs; if (window.__quiet || !rs || rs.ph !== 'round' || !rs.pr || H.B.myAns) return; const es = H.entriesOf(H.makePrompt(rs.pr)), e = es[(parseInt(H.Net.uid.slice(1, 7), 16) + n++) % es.length]; if (!e) return; document.getElementById('bAns').value = e.al ? e.al[0] : e.raw; document.getElementById('bForm').dispatchEvent(new Event('submit', { cancelable: true, bubbles: true })); }, 700); } },
  sketchy: { hook: '__sk', start: () => document.getElementById('startBtn').click(), st: `{ on: !!H.G.rs && H.G.rs.ph !== 'lobby', ph: H.G.rs && H.G.rs.ph, id: H.G.rs ? H.G.rs.tn : 0, at: 0, host: H.G.host, dr: H.G.rs ? H.G.rs.dr : '', sc: H.G.rs ? H.G.rs.sc : {} }`, play: () => {} },
  'odd-one-out': { hook: '__ph', start: () => document.getElementById('startRound').click(), st: `{ on: !!H.G.rs && H.G.rs.ph !== 'lobby', ph: H.G.rs && H.G.rs.ph, id: H.G.rs ? H.G.rs.id : 0, at: 0, host: H.G.host, sc: H.G.rs ? H.G.rs.sc : {} }`, play: () => {} },
  showdown: { hook: '__sd', start: () => {}, st: `{ on: !!H.G.S && H.G.S.id > 0, ph: H.G.S && H.G.S.ph, id: H.G.S ? H.G.S.id : 0, at: 0, host: H.G.host, seats: H.G.S ? H.G.S.seats.filter(s => s && !s.bot).map(s => [s.u, s.g]) : [] }`,
    play: () => { const H = __sd; setInterval(() => { const v = H.myView && H.myView(); if (!window.__quiet && v && v.myTurn) H.doAct('c', 0); }, 700); } },
};
const look = p => p.eval(([h, st]) => { const H = window[h]; return { ...new Function('H', 'return ' + st)(H), wins: window.__wins || 0 }; }, [PARTY[p.game].hook, PARTY[p.game].st]);
const both = async ps => JSON.stringify(await Promise.all(ps.map(look))).slice(0, 700);
async function begin(ps) {
  const P = PARTY[ps[0].game];
  for (const p of ps) { await p.eval(() => { const S = window.BackRoomStats; window.__wins = 0; if (S) { const add = S.add; S.add = function (k) { if (/wins/.test(k)) window.__wins++; return add.apply(S, arguments); }; } }); await p.eval(P.play); }
  if (!await until(async () => (await look(ps[0])).host, 12000)) throw new Error('the first player never became the host');
  await sleep(1500); await ps[0].eval(new Function('return (' + P.start + ')(window.' + P.hook + ')'));
  if (!await until(async () => (await Promise.all(ps.map(look))).every(s => s.on), 15000)) throw new Error('the round never began: ' + await both(ps));
}
// Everybody's page shows the same round, at about the same point.
const agree = async ps => { const s = await Promise.all(ps.map(look)), x = s[0]; return s.every(y => y.ph === x.ph && y.id === x.id && y.at === x.at) && s.filter(y => y.host).length === 1 && s; };
// Keeps an eye on a page: did it ever run the round, did the round ever jump back, did it end up in the lobby?
function watch(p) {
  const w = { hosted: false, back: null, lobby: false, stop: false }; let was = null;
  w.done = (async () => { while (!w.stop) { let s = null; try { s = await look(p); } catch {} if (s) { if (s.host) w.hosted = true; if (was && (s.id < was.id || s.id === was.id && s.at < was.at)) w.back = [was, s]; if (!s.on) w.lobby = true; was = s; } await sleep(250); } })();
  return w;
}

for (const game of Object.keys(PARTY)) {
  // Three people, so the two who are still there have a game to go on with.
  test(`${game}: a player without signal doesn't run a round of their own, or bring it back with them`, { game, players: 3 }, async ({ ps, ok }) => {
    const [a, b, c] = ps; await begin(ps); await sleep(1500);
    const wa = watch(a), wb = watch(b), wins = (await look(b)).wins; b.line.cut(); await sleep(24000); wb.stop = true;
    ok(!wb.hosted, 'the page without signal took over the round'); ok((await look(b)).wins === wins, 'it counted a win nobody else saw');
    b.line.restore(); const s = await until(() => agree(ps), 20000); ok(s, 'they are not in the same round again: ' + await both(ps));
    wa.stop = true; ok(!wa.back, 'the round jumped back for the others: ' + JSON.stringify(wa.back)); ok((await look(a)).host, 'the host changed');
  });
  test(`${game}: the host's phone locks, and wakes up in the round the others are in`, { game, players: 3, phones: [true] }, async ({ ps, ok }) => {
    const [a, b, c] = ps; await begin(ps); await sleep(1500); const wins = (await look(a)).wins, wb = watch(b); await a.lock(24000);
    ok((await look(b)).host || (await look(c)).host, 'nobody took the round over');
    const s = await until(() => agree(ps), 20000); ok(s, 'they are not in the same round again: ' + await both(ps)); ok(!(await look(a)).host, 'the old host took the round back');
    await sleep(1500); wb.stop = true; ok(!wb.back, 'the round jumped back for the others: ' + JSON.stringify(wb.back)); ok((await look(a)).wins === wins, 'the old host counted a win nobody else saw');
  });
  // Somebody still has the page open from before: they go on playing together, whoever is the host.
  for (const roots of [['old', 'new'], ['new', 'old']]) test(`${game}: ${roots.join(' host, ')} guest: a round, a drop of 5 seconds, and leaving`, { game, players: 2, roots }, async ({ ps, ok, nodes }) => {
    const [a, b] = ps, n = roots.indexOf('new'), p = ps[n], q = ps[1 - n]; await begin(ps); ok(await until(() => agree(ps), 8000), 'they are not in the same round: ' + await both(ps));
    p.line.cut(); await sleep(5000); p.line.restore(); ok(await until(() => agree(ps), 20000), 'after a drop they are not in the same round: ' + await both(ps));
    await p.eval(h => window[h].Net.leave(true), PARTY[game].hook); ok(await until(async () => !((await nodes())[p.uid]) && (await look(q)).host, 20000), 'the one who stayed never got the round to run');
  });
}

// ---------------- One game at a time ----------------
for (const [game, id, words] of [['puffer-party', 'lbMsg', 'Nobody else is in this room yet'], ['deepword', 'lbMsg', 'Nobody else is in this room yet'], ['showdown', 'toast', 'Nobody else is at this table yet']]) test(`${game}: a code nobody is using says that nobody is there yet`, { game, players: 1 }, async ({ ps: [a], ok }) => {
  const said = () => a.eval(i => document.getElementById(i).textContent, id); ok(await until(async () => (await said()).startsWith(words), 8000), 'it says: ' + await said());
});
const leaves = p => p.eval(h => window[h].Net.leave(true), PARTY[p.game].hook);
// Leaves on a slow connection and comes straight back: the goodbye from before mustn't take the new entry with it.
async function stays(b, code, nodes, ok) {
  ok(await join(b, code), 'Ben could not come back in'); b.line.slow(300, 0); await b.eval(h => window[h].Net.leave(true), b.game === 'kerfuffle' ? 'KERFUFFLE' : PARTY[b.game].hook);
  ok(await join(b, code), 'Ben left and could not come straight back'); await sleep(2500);
  const n = (await nodes())[b.uid]; ok(n && !n.bye, 'Ben left, came straight back, and his entry is ' + JSON.stringify(n || null).slice(0, 120));
}
for (const game of Object.keys(PARTY)) test(`${game}: pressing Leave is heard as that, not as a lost connection`, { game, players: 2 }, async ({ ps: [a, b], code, room, ok, nodes }) => {
  for (let i = 0; i < 3; i++) { if (i) ok(await join(b, code), 'Ben could not come back in'); const heard = await goodbye(a, b, room, leaves); ok(heard === 'bye gone', `leaving, time ${i + 1}: Ann heard "${heard}"`); }
  await stays(b, code, nodes, ok);
});
for (const game of ['puffer-party', 'deepword']) test(`${game}: a drop of 8 seconds costs a life at most, not the match; pressing Leave ends it at once`, { game, players: 2 }, async ({ ps, ok }) => {
  const [a, b] = ps; await begin(ps); await b.eval(() => { window.__quiet = true; }); await sleep(3000); b.line.cut(); await sleep(8000);
  let s = await look(a); ok(s.on && s.ph !== 'over' && !s.out.includes(b.uid), 'Ben is out after 8 seconds: ' + JSON.stringify(s)); b.line.restore();
  ok(await until(() => agree(ps), 12000), 'Ben is not back in the same round: ' + await both(ps)); await b.eval(() => { window.__quiet = false; }); await sleep(3000); s = await look(a); ok(!s.out.includes(b.uid), 'Ben is out after coming back: ' + JSON.stringify(s));
  if ((await look(a)).ph === 'over') return; await leaves(b); ok(await until(async () => { const x = await look(a); return x.out.includes(b.uid) || x.ph === 'over'; }, game === 'deepword' ? 16000 : 5000), 'Ben pressed Leave and is still counted in: ' + JSON.stringify(await look(a)));
});
test('deepword: the host closes the tab in the middle of a round, and the bots still answer it', { game: 'deepword', players: 2 }, async ({ ps: [a, b], ok }) => {
  await begin([a, b]); if (!await until(async () => (await look(b)).ph === 'round', 15000)) throw new Error('no round'); const s = await look(b); await a.leave();
  if (!await until(async () => (await look(b)).host, 8000)) throw new Error('nobody took over'); const r = await b.eval(() => { const B = __dw.B; return { ph: B.rs.ph, rn: B.rs.rn, bots: Object.keys(B.rs.bots).filter(u => !B.rs.out.includes(u)), plan: Object.keys(B.bots) }; });
  if (r.ph !== 'round' || r.rn !== s.at) throw new Error('the round was already over: ' + JSON.stringify(r)); ok(r.bots.length && r.bots.every(u => r.plan.includes(u)), 'the bots have nothing to say: ' + JSON.stringify(r));
});
test('sketchy: the artist drops for 6 seconds, and the turn, the word and the picture are still there', { game: 'sketchy', players: 2 }, async ({ ps, ok }) => {
  const [a, b] = ps; await begin(ps); let s = await look(a); const art = s.dr === a.uid ? a : b, other = art === a ? b : a;
  await art.eval(() => __sk.pickWord(__sk.choicesFor(__sk.G.rs)[0])); if (!await until(async () => (await look(other)).ph === 'draw', 8000)) throw new Error('no drawing turn: ' + await both(ps));
  await sleep(1000); s = await look(other); const word = await other.eval(() => __sk.turnWord(__sk.G.rs)); art.line.cut(); await sleep(6000); let x = await look(other); ok(x.ph === 'draw' && x.id === s.id, 'the turn ended: ' + JSON.stringify(x));
  art.line.restore(); ok(await until(() => agree(ps), 12000), 'not in the same turn again: ' + await both(ps)); x = await look(other); ok(x.ph === 'draw' && x.id === s.id && x.dr === art.uid, 'the turn did not go on: ' + JSON.stringify(x)); ok(word && await art.eval(() => __sk.turnWord(__sk.G.rs)) === word, 'the artist lost the word');
});
test('sketchy: an artist who reloads gives the turn up, and nobody waits for them to draw', { game: 'sketchy', players: 3 }, async ({ ps, code, ok }) => {
  await begin(ps); let s = await look(ps[0]); const art = ps.find(p => p.uid === s.dr), other = ps.find(p => p !== art);
  await art.eval(() => __sk.pickWord(__sk.choicesFor(__sk.G.rs)[0])); if (!await until(async () => (await look(other)).ph === 'draw', 8000)) throw new Error('no drawing turn'); s = await look(other); await art.reload(); await sleep(1500); ok(await join(art, code), 'the artist could not get back in');
  ok(await until(async () => { const x = await look(other); return x.id > s.id || x.ph === 'reveal'; }, 12000), 'still waiting for them to draw: ' + await both(ps)); ok(await until(async () => { const x = await look(other); return x.on && x.id > s.id && x.ph !== 'reveal'; }, 15000), 'the game did not go on: ' + await both(ps));
});
test('sketchy: an artist who reloads while choosing a word still gets to draw it', { game: 'sketchy', players: 3 }, async ({ ps, code, ok }) => {
  await begin(ps); const s = await look(ps[0]), art = ps.find(p => p.uid === s.dr), other = ps.find(p => p !== art); if (s.ph !== 'choose') throw new Error('not choosing: ' + s.ph);
  await art.reload(); await sleep(500); ok(await join(art, code), 'the artist could not get back in'); if (!await until(async () => { const x = await look(art); return x.on && x.dr === art.uid && x.ph === 'choose'; }, 6000)) throw new Error('too slow: the choosing was over: ' + await both(ps));
  await art.eval(() => __sk.pickWord(__sk.choicesFor(__sk.G.rs)[0])); ok(await until(async () => (await look(other)).ph === 'draw', 6000), 'the turn never started'); await sleep(2500); const x = await look(other); ok(x.ph === 'draw' && x.id === s.id && x.dr === art.uid, 'the turn ended: ' + JSON.stringify(x));
});
test('odd-one-out: the only prop drops for 6 seconds and the round goes on; pressing Leave ends it at once', { game: 'odd-one-out', players: 2 }, async ({ ps, ok }) => {
  const [a, b] = ps; await begin(ps); await sleep(2000); const s = await look(a); b.line.cut(); await sleep(6000); let x = await look(a); ok(x.id === s.id && x.on && x.ph !== 'end', 'the round ended: ' + JSON.stringify(x)); b.line.restore();
  ok(await until(() => agree(ps), 12000), 'not in the same round again: ' + await both(ps)); x = await look(a); ok(x.id === s.id, 'a new round began'); await leaves(b); ok(await until(async () => { const y = await look(a); return !y.on || y.ph === 'end'; }, 11000), 'Ben pressed Leave and the round goes on without him');
});
// A hunt with a as the prop and b and c as the hunters. shots(p, n, w): what p has reported, n hits and w wrong shots. lost(p): the
// damage p's page has, the prop's by hits and each hunter's by wrong shots (5 of their 100 each). want(…): what it should be.
const hunt = async (ps) => {
  const [a, b, c] = ps; await begin(ps);
  await a.eval(([h1, h2, p]) => { const H = __ph, rs = H.G.rs; H.setRS({ ...rs, ph: 'hunt', t0: H.Net.now() - 5000, dur: 120000, hu: [h1, h2], pr: [p], set: { ...rs.set, pen: 5 }, hf: {}, el: {}, k: {} }); }, [b.uid, c.uid, a.uid]);
  const shots = (p, n, w) => p.eval(([u, n, w]) => { const H = __ph, s = [H.G.rs.id, u + ':' + n, w, H.Net.j].join('|'); H.G.hdStr = s; H.Net.upd({ hd: s }); }, [a.uid, n, w]);
  const lost = p => p.eval(us => { const rs = __ph.G.rs; return rs && rs.ph === 'hunt' ? us.map(u => Math.round((rs.hf[u] || 0) * 1000)).join(' ') : rs && rs.ph; }, [a.uid, b.uid, c.uid]);
  if (!await until(async () => (await Promise.all([b, c].map(p => p.eval(() => __ph.G.rs.ph)))).every(x => x === 'hunt'), 6000)) throw new Error('the hunt never began');
  const one = await a.eval(u => 12 / __ph.maxHpOf(u, __ph.G.rs), a.uid), want = (hits, wb, wc) => [hits * one, wb * .05, wc * .05].map(x => Math.round(x * 1000)).join(' ');
  return { shots, lost, want };
};
// The hunters report their shots themselves and the host counts them. Nobody counts those fired while the host is gone, until
// somebody takes over: that page then adds exactly those, its own as well, and none of the ones the last host had counted.
test('odd-one-out: shots fired while the host is gone count once somebody takes over, and only once', { game: 'odd-one-out', players: 3 }, async ({ ps, ok }) => {
  const [a, b, c] = ps, { shots, lost, want } = await hunt(ps);
  await shots(b, 1, 1); await shots(c, 0, 2); if (!await until(async () => (await lost(b)) === want(1, 1, 2) && (await lost(c)) === want(1, 1, 2), 6000)) throw new Error('the host did not count: ' + await lost(b) + ', not ' + want(1, 1, 2));
  await sleep(1000); a.line.stall(); await sleep(1500); await shots(b, 2, 2); await shots(c, 1, 3); let was = '';
  if (await b.eval(() => __ph.G.host) || await c.eval(() => __ph.G.host)) throw new Error('somebody had already taken over');
  if (!await until(async () => (await b.eval(() => __ph.G.host)) || (await c.eval(() => __ph.G.host)), 25000)) throw new Error('nobody took over');
  ok(await until(async () => (was = [await lost(b), await lost(c)].join(' / ')) === [want(3, 2, 3), want(3, 2, 3)].join(' / '), 5000), 'after the change of host: ' + was + ', not ' + want(3, 2, 3));
  a.line.restore(); ok(await until(async () => (await lost(a)) === want(3, 2, 3) && (await lost(b)) === want(3, 2, 3), 12000), 'not the same once the first host is back: ' + await lost(a) + ' / ' + await lost(b));
});
// Somebody who lost the connection for a moment is not in the room when the host's last round state comes, and reports the same
// shots again once they are back. The host had counted those.
test('odd-one-out: a hunter who drops just before the host does has their shots counted once', { game: 'odd-one-out', players: 3 }, async ({ ps, ok }) => {
  const [a, b, c] = ps, { shots, lost, want } = await hunt(ps), has = () => b.eval(u => !!(__ph.Net.others.get(u) || {}).hd, c.uid);
  await shots(c, 2, 3); if (!await until(async () => await lost(b) === want(2, 0, 3), 6000)) throw new Error('the host did not count: ' + await lost(b));
  c.line.cut(); if (!await until(async () => !await has(), 20000)) throw new Error('the hunter never left the room');
  await shots(b, 1, 0); if (!await until(async () => await lost(b) === want(3, 0, 3), 6000)) throw new Error('the host did not count the second hunter: ' + await lost(b));
  await sleep(500); a.line.stall(); c.line.restore(); if (!await until(has, 12000)) throw new Error('the hunter is not back');
  if (!await until(() => b.eval(() => __ph.G.host), 25000)) throw new Error('nobody took over');
  await sleep(1500); ok(await lost(b) === want(3, 0, 3), 'after the change of host: ' + await lost(b) + ', not ' + want(3, 0, 3));
});
const seatOf = (p, uid) => p.eval(u => { const s = __sd.G.S && __sd.G.S.seats.find(s => s && s.u === u); return s ? { st: s.s + s.t, g: s.g, i: s.i, o: s.o } : null; }, uid);
test('showdown: the dealer closes the tab, and their empty chair does not hold up the table', { game: 'showdown', players: 3 }, async ({ ps: [a, b, c], ok }) => {
  await begin([a, b, c]); await sleep(1500); const id = (await look(b)).id; await a.leave(); ok(await until(async () => (await look(b)).host, 15000), 'nobody took over dealing');
  ok(await until(async () => { const s = await seatOf(b, a.uid); return !s || s.g; }, 22000, 400), 'the one who left still has a place: ' + JSON.stringify(await seatOf(b, a.uid))); ok(await until(async () => (await look(c)).id > id + 1, 60000, 400), 'no new hand since: ' + JSON.stringify(await look(c)));
});
test('showdown: a player who reloads in the middle of a hand still sees their own cards', { game: 'showdown', players: 2, phones: [false, true] }, async ({ ps: [a, b], code, ok }) => {
  await begin([a, b]); await a.eval(() => { window.__quiet = true; __sd.G.E.set.timer = __sd.G.E.dl = 0; });
  const cards = p => p.eval(() => __sd.G.holeId === __sd.G.S.id && __sd.G.hole ? __sd.G.hole.join() : '');
  if (!await until(async () => ['pre', 'flop', 'turn', 'river'].includes((await look(a)).ph) && await a.eval(() => __sd.G.S.turn >= 0 && __sd.G.S.seats[__sd.G.S.turn].u === __sd.Net.uid) && await cards(b), 40000)) throw new Error('never got to a hand where both have cards');
  const was = await cards(b), id = (await look(b)).id; await b.reload(); await sleep(1200); ok(await join(b, code), 'could not get back in'); ok(await until(async () => await cards(b) === was && (await look(b)).id === id, 8000), 'their cards are gone: ' + JSON.stringify([was, await cards(b).catch(() => null), id, await look(b)]));
});
test('showdown: the dealer does not send the whole table again while nothing happens', { game: 'showdown', players: 2 }, async ({ ps: [a, b], ok }) => {
  await begin([a, b]); await a.eval(() => { window.__quiet = true; __sd.G.E.set.timer = __sd.G.E.dl = 0; }); await until(() => a.eval(() => __sd.G.S.turn >= 0 && __sd.G.S.seats[__sd.G.S.turn].u === __sd.Net.uid), 40000); await sleep(2000);
  const m = { ...a.line.bytes }, n = b.line.bytes.down; await sleep(12000); const up = (a.line.bytes.up - m.up) / 12, down = (b.line.bytes.down - n) / 12; console.log(`        dealer sends ${up.toFixed(0)} B/s, a guest gets ${down.toFixed(0)} B/s`); ok(up < 400, `the dealer sends ${up.toFixed(0)} bytes a second while waiting`);
});

// ---------------- Smash Dudes: every page moves its own fighter ----------------
const smash = p => p.eval(() => { const K = KERFUFFLE, N = K.Net, hs = N.amHost ? N.myHs : (N.others.get(N.host) || {}).hs; return { mode: K.mode, phase: K.phase, host: N.amHost, ph: hs ? hs.ph : null, mid: hs ? hs.mid : 0, wins: window.__wins || 0, f: Object.fromEntries(K.fighters.map(f => [f.id, { st: f.stocks, gone: f.gone, s: f.state, dmg: Math.round(f.dmg), k: f.kos }])) }; });
async function fight(ps, stocks = 5) {
  for (const p of ps) await p.eval(() => { const S = window.BackRoomStats; window.__wins = 0; if (S) { const add = S.add; S.add = function (k) { if (k === 'wins') window.__wins++; return add.apply(S, arguments); }; } });
  if (!await until(async () => (await smash(ps[0])).host, 8000)) throw new Error('the first player never became the host'); await sleep(1500);
  await ps[0].eval(n => { Object.assign(KERFUFFLE.prefs, { cpu: 0, stocks: n, stage: 0 }); document.getElementById('startOnline').click(); }, stocks);
  if (!await until(async () => (await Promise.all(ps.map(smash))).every(s => s.mode === 'online' && s.phase === 'play' && Object.keys(s.f).length === ps.length), 20000)) throw new Error('no match: ' + JSON.stringify(await Promise.all(ps.map(smash)))); await sleep(1500);
}
const same = async ps => { const s = await Promise.all(ps.map(smash)), x = s[0]; return s.every(y => y.mode === x.mode && y.ph === x.ph && y.mid === x.mid) && s.filter(y => y.host).length === 1 && s; };
test('kerfuffle: a drop of 6 seconds is not a knockout', { game: 'kerfuffle', players: 2 }, async ({ ps: [a, b], ok }) => {
  await fight([a, b]); const was = await smash(a); b.line.cut(); await sleep(6000); let s = await smash(a); ok(s.phase === 'play' && !s.f[b.uid].gone && s.f[b.uid].st === 5, 'the match ended or Ben is out: ' + JSON.stringify(s)); b.line.restore();
  ok(await until(() => same([a, b]), 12000), 'not in the same match again'); s = await smash(a); ok(s.mid === was.mid && s.phase === 'play' && s.f[b.uid].st === 5 && s.f[b.uid].s !== 'dead', 'Ben is not back in the fight: ' + JSON.stringify(s));
  s = await smash(b); ok(s.phase === 'play' && !s.f[a.uid].gone && s.wins === 0, "on Ben's screen Ann is out: " + JSON.stringify(s));
});
test("kerfuffle: the host's phone locks, and the match the others are in goes on", { game: 'kerfuffle', players: 3, phones: [true] }, async ({ ps, ok }) => {
  const [a, b, c] = ps; await fight(ps); const was = await smash(b); let end = false; const w = (async () => { while (!end) { const s = await smash(b).catch(() => null); if (s && (s.mid !== was.mid || s.phase !== 'play')) { end = 'jumped: ' + JSON.stringify(s); } await sleep(250); } })();
  await a.lock(24000); ok((await smash(b)).host, 'nobody took over'); const s = await until(() => same(ps), 15000); ok(s, 'not in the same match again: ' + JSON.stringify(await Promise.all(ps.map(smash)))); await sleep(2000); ok(!end, 'the match ' + end + ' for the others'); end = end || true; await w;
  const x = await smash(a); ok(x.mid === was.mid && x.phase === 'play' && x.wins === 0, 'the old host sees another match: ' + JSON.stringify(x)); ok((await smash(b)).f[a.uid].s !== 'dead', 'the one who came back has no fighter on the other screens');
});
test('kerfuffle: an old host who comes back does not bring the old match back', { game: 'kerfuffle', players: 3 }, async ({ ps, ok }) => {
  const [a, b, c] = ps; await fight(ps); a.line.cut(); await until(async () => (await smash(b)).host, 15000); await b.eval(() => { const h = KERFUFFLE.Net.myHs; h.ph = 'lobby'; h.at = 0; }); await until(async () => (await smash(c)).ph === 'lobby', 5000); await sleep(8000);
  const seen = []; let stop = false; const w = (async () => { while (!stop) { const s = await smash(c).catch(() => null); if (s && s.ph) seen.push(s.ph); await sleep(100); } })(); a.line.restore(); const s = await until(() => same(ps), 15000); await sleep(1500); stop = true; await w;
  ok(s && s[0].ph === 'lobby', 'not all in the room: ' + JSON.stringify(await Promise.all(ps.map(smash)))); ok(!seen.includes('play'), 'the others were thrown back into the old match'); ok((await smash(a)).wins === 0, 'the old host counted a win on their own');
});
test('kerfuffle: a reload comes back to the same lives and damage', { game: 'kerfuffle', players: 2, phones: [false, true] }, async ({ ps: [a, b], code, ok }) => {
  await fight([a, b]); await b.eval(() => { const f = KERFUFFLE.fighters.find(f => f.me); f.stocks = 2; f.dmg = 40; f.falls = 3; }); await sleep(800); await b.reload(); await sleep(1000); ok(await join(b, code), 'could not get back in');
  ok(await until(async () => { const s = await smash(b); return s.phase === 'play' && s.f[b.uid]; }, 10000), 'not back in the match: ' + JSON.stringify(await smash(b))); await sleep(1500); const f = (await smash(a)).f[b.uid]; ok(f && f.st === 2 && f.dmg >= 40, 'came back as a fresh fighter: ' + JSON.stringify(f));
});
// The browser's Back and Forward: the page is put aside whole and shown again later.
const aside = async p => { await p.eval(hide => dispatchEvent(hide ? new Event('beforeunload') : new PageTransitionEvent('pagehide', { persisted: true })), p.game === 'sketchy'); await sleep(3000); await p.eval(() => { setTimeout(() => dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })), 50); }); await sleep(1500); };
test('kerfuffle: a page put aside and shown again comes back to the same match', { game: 'kerfuffle', players: 2 }, async ({ ps, ok }) => {
  await fight(ps); const mid = (await smash(ps[0])).mid; await ps[1].eval(() => { const f = KERFUFFLE.fighters.find(f => f.me); f.stocks = 2; }); await sleep(800);
  await ps[0].page.addInitScript(() => { window.__seen = []; setInterval(() => { const K = window.KERFUFFLE, f = K && K.mode === 'online' && K.fighters.find(f => !f.me); if (f && __seen[__seen.length - 1] !== f.stocks) __seen.push(f.stocks); }, 5); });
  for (const p of [ps[1], ps[0]]) { await aside(p); const s = await until(async () => { try { const s = await same(ps); return s && s.every(x => x.mid === mid && x.mode === 'online' && x.phase === 'play' && !x.f[p.uid].gone) && s; } catch { return false; } }, 20000); ok(s, `${p.name} is not back in the same match: ` + JSON.stringify(await Promise.all(ps.map(p => smash(p).catch(e => e.message))))); if (s) ok(s[0].f[ps[1].uid].st === 2, 'the lives are not the same: ' + JSON.stringify(s)); }
  const seen = await ps[0].eval(() => __seen); ok(String(seen) === '2', `${ps[0].name} came back and saw the other player with these lives, one after the other: ${seen}`);
});
for (const game of ['odd-one-out', 'sketchy']) test(`${game}: a page put aside and shown again offers its room, and joins it again`, { game, players: 2 }, async ({ ps, code, ok }) => {
  await begin(ps); const b = ps[1]; await aside(b); ok(await until(() => b.eval(c => document.getElementById('room').value === c && document.getElementById('room').offsetWidth > 0, code).catch(() => false), 12000), 'the page is not back at its menu with the room filled in'); ok(await join(b, code), 'could not join again'); ok(await until(() => agree(ps), 15000), 'not in the same round again: ' + await both(ps));
});
test('kerfuffle: nothing is left behind when everyone has gone', { game: 'kerfuffle', players: 2 }, async ({ lab, ps: [a, b], room, ok }) => {
  await fight([a, b]); await b.eval(v => KERFUFFLE.Net.send({ type: 'pr', v }), a.uid); await sleep(400); await b.page.goto('about:blank'); await a.page.goto('about:blank');
  const all = async () => (await lab.db('GET', 'rooms/' + room)).v; ok(await until(async () => !await all(), 12000), 'still in the database: ' + JSON.stringify(await all()).slice(0, 300));
});
test('kerfuffle: what a fight costs', { game: 'kerfuffle', players: 2 }, async ({ ps: [a, b], ok }) => {
  await fight([a, b]); const stop = await b.eval(() => { window.__w = setInterval(() => { KERFUFFLE.tin.x = Math.sin(performance.now() / 700); }, 50); }); const m = { ...a.line.bytes }; await sleep(10000); const up = (a.line.bytes.up - m.up) / 10240, down = (a.line.bytes.down - m.down) / 10240;
  console.log(`        the host sends ${up.toFixed(1)} KB/s and gets ${down.toFixed(1)} KB/s`); ok(up < 4, `the host sends ${up.toFixed(1)} KB a second`);
});
test('kerfuffle: pressing Leave is heard as that, not as a lost connection', { game: 'kerfuffle', players: 2 }, async ({ ps: [a, b], code, room, ok, nodes }) => {
  for (let i = 0; i < 3; i++) { if (i) ok(await join(b, code), 'Ben could not come back in'); const heard = await goodbye(a, b, room, p => p.eval(() => KERFUFFLE.Net.leave(true))); ok(heard === 'bye gone', `leaving, time ${i + 1}: Ann heard "${heard}"`); }
  await stays(b, code, nodes, ok);
});
for (const roots of [['old', 'new'], ['new', 'old']]) test(`kerfuffle: ${roots.join(' host, ')} guest: a fight, a drop of 3 seconds, and leaving`, { game: 'kerfuffle', players: 2, roots }, async ({ ps, ok, nodes }) => {
  const [a, b] = ps, n = roots.indexOf('new'), p = ps[n], q = ps[1 - n]; await fight(ps); ok(await until(() => same(ps), 5000), 'not in the same match');
  await q.eval(v => KERFUFFLE.Net.send({ type: 'h', v, a: KERFUFFLE.Net.uid, d: 7, an: 40, b: 1, g: 0, dir: 1 }), p.uid); ok(await until(async () => (await smash(p)).f[p.uid].dmg === 7, 4000), 'a hit from the old page did not count'); ok(await until(async () => (await smash(q)).f[p.uid].dmg === 7, 4000), 'the old page does not see the damage');
  await p.eval(() => KERFUFFLE.Net.leave(true)); ok(await until(async () => !((await nodes())[p.uid]) && (await smash(q)).host, 12000), 'the one who stayed never got the room');
});
