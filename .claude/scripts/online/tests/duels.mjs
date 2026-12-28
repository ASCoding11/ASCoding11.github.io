// The two-player games (Glidepuck, Tank Duel, Sumo Duel, Sandspike, Rimshot) and the two golf games.
import { test, sleep, until, newPlayer, openGame, join, view, says, nodes, goodbye } from '../test.mjs';

// How each duel starts, and where its page keeps the match. ready: the button both press; go: the host's button.
const DUEL = {
  glidepuck: { hook: '__gp', st: `{ on: !!(H.ON.mid && H.G.cfg && H.G.cfg.mode === 'online'), mid: H.ON.mid, seat: H.ON.seat }` },
  'tread-duel': { hook: '__td', go: 'lobStart', st: `{ on: !!(H.ON.mid && H.G.cfg && H.G.cfg.mode === 'online'), mid: H.ON.mid, seat: H.ON.seat }` },
  ringout: { hook: '__ro', ready: 'lobReady', t: 'S.bout * 100 + S.live + S.pt / 1000', st: `{ on: !!(H.G.cfg && H.G.cfg.mode === 'online' && !H.G.demo), mid: H.NET.mid, seat: H.G.me }` },
  sandspike: { hook: '__ss', go: 'lobGo', st: `{ on: !!(H.G.online && H.N.mid), mid: H.N.mid, seat: H.N.seat }` },
  rimshot: { hook: '__rs', ready: 'readyBtn', st: `{ on: !!(H.G.cfg && H.G.cfg.mode === 'online' && H.G.S && !H.G.demo), mid: H.NET.mid, seat: H.G.me }` },
};
const NAMES = Object.keys(DUEL);
// what this page shows of the match: on, its number, our seat, the score, the clock the match runs on, the screen
const look = p => p.eval(([h, st, t]) => { const H = window[h], S = H.G.S; return { ...new Function('H', 'return ' + st)(H), score: S ? [...S.score] : null, t: S ? +new Function('S', 'return ' + t)(S) : 0, over: !!(S && S.over), mode: H.G.mode }; }, [DUEL[p.game].hook, DUEL[p.game].st, DUEL[p.game].t || 'S.t || S.rt || 0']);
const press = (p, id) => p.eval(i => document.getElementById(i).click(), id);
const same = (a, b) => a.on && b.on && a.mid === b.mid && a.seat !== b.seat && String(a.score) === String(b.score);
// both in the match; the host is given a score to lose, and Rimshot a clock that won't run out during the test
async function begin(a, b, score = [2, 1]) {
  const D = DUEL[a.game]; await sleep(1200);
  if (D.go) await press(a, D.go); if (D.ready) { await press(b, D.ready); await sleep(400); await press(a, D.ready); }
  if (!await until(async () => { const [x, y] = [await look(a), await look(b)]; return x.on && y.on && x.mid === y.mid && x.seat === 0 && y.seat === 1; }, 15000)) throw new Error('the match never began: ' + JSON.stringify([await look(a), await look(b)]));
  await sleep(2500);
  await a.eval(([h, s]) => { const S = window[h].G.S; S.score[0] = s[0]; S.score[1] = s[1]; if (h === '__rs') S.clock = 600; }, [D.hook, score]);
  if (!await until(async () => same(await look(a), await look(b)) && (await look(b)).score[0] >= score[0], 8000)) throw new Error('the score never reached the guest: ' + JSON.stringify([await look(a), await look(b)]));
}
const both = async (a, b) => JSON.stringify([await look(a), await look(b)]);
const kept = (was, now) => now.mid === was.mid && now.score[0] >= was.score[0] && now.score[1] >= was.score[1];

for (const game of NAMES) {
  test(`${game}: a player whose connection drops comes back to the same match and score`, { game, players: 2 }, async ({ ps: [a, b], ok }) => {
    await begin(a, b); let was = await look(a);
    b.line.cut(); await sleep(20000); const t0 = (await look(b)).t; b.line.restore();
    ok(await until(async () => { const x = await look(a), y = await look(b); return same(x, y) && kept(was, x) && y.t !== t0; }, 25000), 'the guest was gone for 20 seconds and the match is not the same: ' + await both(a, b));
    if (!(await look(a)).on) return;
    await sleep(4000); was = await look(a); a.line.stall(); await sleep(15000); const t1 = (await look(b)).t; a.line.restore();
    ok(await until(async () => { const x = await look(a), y = await look(b); return same(x, y) && kept(was, x) && y.t !== t1; }, 30000), 'the host was in a dead spot for 15 seconds and the match is not the same: ' + await both(a, b));
    const t = (await look(b)).t; ok(await until(async () => (await look(b)).t !== t, 5000), 'the match stands still after they are back: ' + await both(a, b));
  });
}
// What a match costs: a page tells the room about 20 times a second how things stand, and only what changed since the last time
// (netkeep.js). In KB a minute; it was 725 to 1130 up and 730 to 1543 down when everything went out each time.
for (const game of ['glidepuck', 'tread-duel', 'ringout', 'sandspike']) {
  test(`${game}: a match sends only what changes`, { game, players: 2 }, async ({ ps: [a, b], ok }) => {
    await begin(a, b); const m = { ...a.line.bytes }, n = { ...b.line.bytes }; await sleep(12000);
    const kb = (now, was) => Math.round((now - was) / 1024 * 5), up = kb(a.line.bytes.up, m.up), down = kb(b.line.bytes.down, n.down);
    console.log(`        KB a minute: the host sends ${up}, the guest gets ${down} and sends ${kb(b.line.bytes.up, n.up)}`);
    ok(up < 400 && down < 600, `the host sends ${up} KB a minute and the guest gets ${down}`);
    ok(await until(async () => same(await look(a), await look(b)), 5000), 'the two screens differ: ' + await both(a, b));
  });
}
// The guest plays: a few keys, then what the host's page has of it (how far their player went, how many presses it counted).
const PLAYS = { glidepuck: 'Math.abs(S.P[1].x) + Math.abs(S.P[1].y)', 'tread-duel': 'H.ON.fq', ringout: 'H.NET.gSeen[0]', sandspike: 'S.P[1].x + 10 * S.ball.hid', rimshot: 'H.NET.inSeq' };
const seen = p => p.eval(([h, e]) => { const H = window[h], S = H.G.S; return S ? new Function('H', 'S', 'return ' + e)(H, S) : null; }, [DUEL[p.game].hook, PLAYS[p.game]]);
async function plays(a, b) {
  const was = await seen(a);
  for (let i = 0; i < 6; i++) { for (const k of ['KeyA', 'KeyD', 'KeyW', 'Space']) { await b.page.keyboard.down(k); await sleep(220); await b.page.keyboard.up(k); await sleep(60); const now = await seen(a); if (now !== null && Math.abs(now - was) > 0.05) return true; } }
  return false;
}
const inLobby = p => look(p).then(x => !x.on && x.mode === 'lobby');
const told = async (p, re) => (await says(p)).some(t => re.test(t));

for (const game of NAMES) {
  // Rimshot is on the relay, and waits for its goodbye by itself
  if (game !== 'rimshot') test(`${game}: leaving in the middle of a match is heard as that, not as a lost connection`, { game, players: 2 }, async ({ ps: [a, b], code, room, ok, nodes }) => {
    for (let i = 0; i < 3; i++) {
      if (i) ok(await join(b, code), 'Ben could not come back in'); await begin(a, b);
      const heard = await goodbye(a, b, room, p => press(p, 'pMenu')); ok(heard === 'bye gone', `leaving, time ${i + 1}: Ann heard "${heard}"`); ok(await until(() => inLobby(a), 4000), `leaving, time ${i + 1}: Ann still waits in the match`);
    }
    ok(await join(b, code), 'Ben could not come back in'); b.line.slow(300, 0); await press(b, 'pMenu'); ok(await join(b, code), 'Ben left and could not come straight back');
    await sleep(2500); const n = (await nodes())[b.uid]; ok(n && !n.bye, 'Ben left, came straight back, and his entry is ' + JSON.stringify(n || null).slice(0, 120));
  });

  test(`${game}: a guest who reloads is back in the same match and can play on; leaving on purpose ends it at once`, { game, players: 2 }, async ({ ps: [a, b], code, ok }) => {
    await begin(a, b); ok(await plays(a, b), 'the host never saw the guest play before the reload'); const was = await look(a);
    await b.reload(); await openGame(b, game); ok(await join(b, code), 'the guest could not come back in');
    ok(await until(async () => { const x = await look(a), y = await look(b); return same(x, y) && kept(was, x); }, 15000), 'after a reload the match is not the same: ' + await both(a, b));
    if (!(await look(a)).on) return;
    await sleep(2500); ok(await plays(a, b), 'the host no longer takes the guest\'s moves after the reload');
    await press(b, 'pMenu'); ok(await until(() => inLobby(a), 4000), 'the guest left, and the host still waits in the match: ' + JSON.stringify(await look(a)));
  });

  test(`${game}: two play, a third is told the room is full and can't take the seat of somebody whose connection dropped`, { game, players: 0 }, async ({ lab, code, ok }) => {
    // all three press Join at the same moment
    const ps = []; for (const n of ['Ann', 'Ben', 'Cat']) { const p = await newPlayer(lab, game, { name: n }); await openGame(p, game); ps.push(p); }
    await Promise.all(ps.map(p => join(p, code, p.name, 12000)));
    const full = /already has two|ya tiene dos/, out = await until(async () => { const l = []; for (const p of ps) if (await told(p, full)) l.push(p); return l.length === 1 && l; }, 15000);
    const all = async () => { const l = [], n = await nodes(lab, game, code); for (const p of ps) { const v = await view(p); l.push([p.name, (await told(p, full)) ? 'told' : 'in', String(v.uid).slice(0, 5), v.host, v.people]); } return JSON.stringify([l, Object.entries(n).map(([k, v]) => [k.slice(0, 5), v && v.j, v && v.ts])]); };
    if (!ok(out, 'three pressed Join at once and not exactly one was told the room is full: ' + (out ? '' : await all()))) return;
    const c = out[0], two = ps.filter(p => p !== c); for (const p of two) p.uid = (await view(p)).uid;
    const first = await until(async () => { const r = Object.entries(await nodes(lab, game, code)).filter(([, v]) => v && v.j).sort((x, y) => x[1].j - y[1].j || (x[0] < y[0] ? -1 : 1)); return r.length === 2 && r[0][0]; }, 8000);
    if (!ok(first && two.some(p => p.uid === first), 'the room does not hold just the two who are in')) return;
    const a = two.find(p => p.uid === first), b = two.find(p => p !== a); await begin(a, b); const was = await look(a);
    b.line.cut(); await sleep(5000); await join(c, code, 'Cat', 8000); await sleep(4000);
    ok(!(await look(c)).on && (await look(a)).mid === was.mid, 'somebody new got into the match while a player had no signal: ' + await both(a, c));
    b.line.restore();
    // (while their line is down both pages still show the same match, so first wait for it to run on)
    const t0 = (await look(b)).t;
    ok(await until(async () => { const x = await look(a), y = await look(b); return same(x, y) && kept(was, x) && y.t !== t0; }, 25000), 'the player who came back is not in their match: ' + await both(a, b));
    ok(await until(() => told(c, full), 10000), 'the third one waits and is not told the room is full: ' + JSON.stringify(await says(c)));
    ok(!(await look(c)).on, 'the third one is in a match of their own: ' + JSON.stringify(await look(c)));
  });

  test(`${game}: when a player is gone for good the match ends, and somebody new can play`, { game, players: 2 }, async ({ lab, ps: [a, b], code, ok }) => {
    await begin(a, b); const was = await look(a); await b.leave();
    ok(await until(async () => told(a, /come back/), 8000), 'the host is not told that the match is waiting: ' + JSON.stringify(await says(a)));
    ok(await until(() => inLobby(a), 55000, 500), 'the host is never let out of the match: ' + JSON.stringify(await look(a)));
    const c = await newPlayer(lab, game, { name: 'Cat' }); await openGame(c, game); ok(await join(c, code), 'nobody new can come in');
    await begin(a, c, [0, 0]); const x = await look(a); ok(x.mid !== was.mid && Math.max(...x.score) <= 2, 'the new match is not a new one: ' + await both(a, c));
  });

  test(`${game}: when a match is over both can play again, in the same new match`, { game, players: 2 }, async ({ ps: [a, b], ok }) => {
    await begin(a, b); const was = await look(a), shown = p => p.eval(() => !!document.getElementById('againBtn').getClientRects().length);
    await a.eval(h => {      // the host's page ends the match, as its own rules would
      const S = window[h].G.S, end = { __gp: ['over', { i: 0 }], __td: ['final', { i: 0 }], __ro: ['over', { w: 0 }], __ss: ['point', { w: 0, why: 'in', kind: 'spike', by: 0, over: true, x: S.ball && S.ball.x }], __rs: ['final', { i: 0 }] }[h];
      S.over = true; S.winner = 0; S.phase = h === '__ss' ? 'dead' : 'over'; S.pt = 0; if ('deadT' in S) S.deadT = 0; S.ev.push({ k: end[0], t: S.t, ...end[1] });
    }, DUEL[game].hook);
    if (!ok(await until(async () => await shown(a) && await shown(b), 15000), 'the two pages do not both show the result: ' + await both(a, b))) return;
    await press(b, 'againBtn'); await sleep(700); await press(a, 'againBtn');
    ok(await until(async () => { const x = await look(a), y = await look(b); return same(x, y) && x.mid !== was.mid && !x.over && Math.max(...x.score) === 0; }, 15000), 'the rematch is not the same new match on both: ' + await both(a, b));
    await sleep(5000); ok(same(await look(a), await look(b)), 'the rematch did not last: ' + await both(a, b));
  });
}
// The host's page runs the match for both, so it can't stop when the host looks something up in another tab or opens the help.
for (const game of NAMES) test(`${game}: the match goes on for the guest while the host's tab is hidden, or on the help screen`, { game, players: 2 }, async ({ ps: [a, b], ok }) => {
  await begin(a, b); const runs = async ms => { const t = (await look(b)).t; await sleep(ms); return (await look(b)).t - t; };
  await a.eval(() => __lab.hide(true)); await sleep(1500); let d = await runs(6000); ok(d > 2.5, `the host's tab was hidden for 6 s, and the guest's match ran for ${d.toFixed(1)}`);
  await a.eval(() => __lab.hide(false)); await sleep(800); await press(a, 'pHelp'); await sleep(800); d = await runs(5000); ok(d > 2, `the host read the help for 5 s, and the guest's match ran for ${d.toFixed(1)}`);
});
// The same tab after a reload (openGame would be a new tab, without what this one keeps).
const reopened = p => until(() => p.eval(j => { const e = document.getElementById(j); return !!e && !e.disabled; }, p.ids.join), 45000);
// One page runs the match for both. When that page is loaded again (in the same tab) it brings the match back with it.
const HOSTS = ['glidepuck', 'rimshot', 'ringout', 'sandspike', 'tread-duel'];
for (const game of HOSTS) test(`${game}: a host who reloads is back in the same match`, { game, players: 2 }, async ({ ps: [a, b], code, ok }) => {
  await begin(a, b); ok(await plays(a, b), 'the host never saw the guest play before the reload'); const was = await look(a);
  for (const again of ['', ' the second time']) {
    await a.reload(); if (!ok(await reopened(a), 'the host\'s page did not open again') || !ok(await join(a, code), 'the host could not come back in' + again)) return;
    if (!ok(await until(async () => { const x = await look(a), y = await look(b); return same(x, y) && kept(was, x); }, 15000), 'after the host\'s reload the match is not the same' + again + ': ' + await both(a, b))) return;
    ok((await look(a)).seat === was.seat, 'the host came back in the other seat');
    await sleep(2500); ok(await plays(a, b), 'the host no longer takes the guest\'s moves after the reload' + again);
    const t = await look(b); ok(await until(async () => { const x = await look(b); return x.on && x.t !== t.t; }, 4000), 'the match stands still for the guest after the reload' + again);
  }
  await press(a, 'pMenu'); ok(await until(() => inLobby(b), 4000), 'the host left on purpose, and the guest still waits in the match: ' + JSON.stringify(await look(b)));
});
// A page from before ends the match by itself once it sees that the host is gone; after a quick reload it may not have.
for (const game of HOSTS) test(`${game}: a host who reloads can start again with a guest on a page from before`, { game, players: 2, roots: ['new', 'old'] }, async ({ ps: [a, b], code, ok }) => {
  await begin(a, b); await sleep(1500); await a.reload();
  if (!ok(await reopened(a), 'the host\'s page did not open again') || !ok(await join(a, code), 'the host could not come back in')) return;
  await sleep(2500); if (same(await look(a), await look(b))) return;
  if (!ok(await until(async () => await inLobby(a) && await inLobby(b), 6000, 200), 'not both in the match and not both in the lobby: ' + await both(a, b))) return;
  // whoever has the Start button now: the guest may have become the host while the other page reloaded
  const go = DUEL[game].go, starts = go ? await b.eval(i => !document.getElementById(i).hidden, go) : (await look(a)).seat !== 0;
  await begin(...(starts ? [b, a] : [a, b])); ok(same(await look(a), await look(b)), 'they could not start a new match: ' + await both(a, b));
});
// A host who is back late: the guest has given up on the match and is in the lobby (a page from before does that within
// seconds, a new one after 45). The host must not play on alone.
for (const game of HOSTS) test(`${game}: a host who is back after the guest went to the lobby doesn't play on alone`, { game, players: 2, roots: ['new', 'old'] }, async ({ ps: [a, b], code, ok }) => {
  await begin(a, b); await sleep(1500); await a.reload();
  if (!ok(await reopened(a), 'the host\'s page did not open again')) return;
  await until(() => inLobby(b), 20000, 200); if (!ok(await inLobby(b), 'the guest did not give up')) return;
  await join(a, code); await until(() => inLobby(a), 6000, 200); await sleep(1500);
  ok(await inLobby(a) && await inLobby(b) || same(await look(a), await look(b)), 'not together: ' + await both(a, b));     // (Glidepuck starts the next match by itself)
});
// The same race, made certain: the guest's page believes for a moment that the host is back without the match and gives up,
// while the host still has it. The host may not stand there for the whole 45 s.
const GAVE = { rimshot: `H.NET, { g: null, m: null }`, sandspike: `H.N, { m: 0, hs: { ph: 'lobby', mid: 0 } }` };      // what it would have read
for (const game of Object.keys(GAVE)) test(`${game}: a guest who gave up while the host still has the match leaves nobody waiting`, { game, players: 2 }, async ({ ps: [a, b], ok }) => {
  await begin(a, b);
  await b.page.evaluate(`((N, bare) => {
    const o = { ...N.others[N.mate], ...bare }; window.__gave = [N.others, N.mate];
    Object.defineProperty(N.others, N.mate, { get: () => (o.ts = N.others.__ts || Date.now(), o), set(v) { N.others.__ts = v.ts; }, configurable: true, enumerable: true });
    Object.defineProperty(N.others, '__ts', { writable: true, enumerable: false, value: o.ts });
  })(...(H => [${GAVE[game]}])(window.${DUEL[game].hook}))`);
  await until(() => inLobby(b), 8000, 60); await b.eval(() => { const [o, k] = window.__gave; delete o[k]; });
  if (!ok(await inLobby(b), 'the guest did not give up')) return;
  ok(await until(() => inLobby(a), 9000, 200), 'the host still stands in the match: ' + await both(a, b));
  await begin(a, b).then(() => ok(true), e => ok(false, 'no new match: ' + e.message));
});
// A guest whose tab is in the background when the match starts hasn't given up: they may take longer than those 5 s to look.
for (const game of ['rimshot', 'sandspike']) test(`${game}: a guest who is looking at another tab when the match starts still gets it`, { game, players: 2 }, async ({ ps: [a, b], ok }) => {
  const D = DUEL[game]; await sleep(1200);
  if (D.ready) { await press(b, D.ready); await sleep(400); } await b.eval(() => __lab.hide(true)); await press(a, D.ready || D.go);
  if (!ok(await until(async () => (await look(a)).on, 15000), 'the match never began for the host')) return;
  await sleep(12000); const x = await look(a); await b.eval(() => __lab.hide(false)); await sleep(3000);
  const [y, z] = [await look(a), await look(b)];
  ok(x.on && y.on && z.on && y.mid === x.mid && z.mid === x.mid, 'the match is over: ' + JSON.stringify([x, y, z]));
});
// The last point is in, but the game hasn't called the match yet (it stands still here until the reload).
const LAST = {
  rimshot: S => { S.score = [9, 4]; S.clock = 0; S.buzz = true; S.phase = 'dead'; S.pt = -60; S.next = 1; },
  ringout: S => { S.score = [S.first, 1]; S.phase = 'point'; S.pt = -60; S.lastOut = 1; },
  'tread-duel': S => { S.score = [S.target, 1]; S.phase = 'end'; S.pt = -60; },
};
for (const game of Object.keys(LAST)) test(`${game}: a host who reloads right after the winning point: the match ends for both, with the same winner`, { game, players: 2 }, async ({ ps: [a, b], code, ok }) => {
  await begin(a, b);
  await a.page.evaluate(`(${LAST[game]})(window.${DUEL[game].hook}.G.S)`); await sleep(400);
  const end = p => p.eval(h => { const S = window[h].G.S; return S && S.over ? S.winner + ' ' + S.score : ''; }, DUEL[game].hook), was = (await look(a)).score;
  await a.reload();
  if (!ok(await reopened(a), 'the host\'s page did not open again') || !ok(await join(a, code), 'the host could not come back in')) return;
  ok(await until(async () => await end(a) === '0 ' + was && await end(b) === '0 ' + was, 9000), `the match was won by the host with ${was}; host: "${await end(a)}", guest: "${await end(b)}" ` + await both(a, b));
});
test('rimshot: a host who reloads after a foul: the free throw still comes', { game: 'rimshot', players: 2 }, async ({ ps: [a, b], code, ok }) => {
  for (const when of ['before it', 'during it']) {
    if (when === 'before it') await begin(a, b);
    await a.eval(() => { const S = window.__rs.G.S; S.phase = 'dead'; S.pt = -60; S.next = 0; S.foul = { by: 0, on: 1 }; S.ft = null; }); await sleep(300);
    if (when === 'during it') { await a.eval(() => { window.__rs.G.S.pt = 60; }); await sleep(300); }
    await a.reload();
    if (!ok(await reopened(a), 'the host\'s page did not open again') || !ok(await join(a, code), 'the host could not come back in')) return;
    const ft = p => p.eval(() => { const S = window.__rs.G.S; return !!S && S.phase === 'ft' && S.poss; });
    ok(await until(async () => await ft(a) === 1 && await ft(b) === 1, 6000), 'reload ' + when + ': no free throw for the guest; ' + await both(a, b));
  }
});
// Is this match standing still? The clock it runs on and the score don't move for that long.
async function still(p, ms) { const x = await look(p); await sleep(ms); const y = await look(p); return x.on && y.on && x.t === y.t && String(x.score) === String(y.score); }
const back = async (a, code, ok) => ok(await reopened(a), 'the host\'s page did not open again') && ok(await join(a, code, a.name, 40000), 'the host could not come back in');
for (const game of HOSTS) test(`${game}: a host who comes back while the guest is gone waits for them, and Menu ends it`, { game, players: 2 }, async ({ ps: [a, b], code, ok }) => {
  await begin(a, b); const was = await look(a); await a.reload(); await press(b, 'pMenu');
  if (!await back(a, code, ok)) return;
  await sleep(1500); const now = await look(a);
  ok(now.on && kept(was, now) && await still(a, 2500), 'the match does not wait for the guest: ' + JSON.stringify([now, await look(a)]));
  await press(a, 'pMenu'); await sleep(500); ok(!(await look(a)).on, 'the host cannot leave the match');
});
for (const game of HOSTS) test(`${game}: the guest's connection drops while the host reloads: the match goes on once both are back`, { game, players: 2 }, async ({ ps: [a, b], code, ok }) => {
  await begin(a, b); const was = await look(a); b.line.cut(); await a.reload();
  if (!await back(a, code, ok)) return;
  await sleep(1500); ok((await look(a)).on, 'the host gave the match up: ' + JSON.stringify(await look(a)));
  b.line.restore();
  if (!ok(await until(async () => { const x = await look(a), y = await look(b); return same(x, y) && kept(was, x); }, 20000), 'not in the same match again: ' + await both(a, b))) return;
  await sleep(3500); ok(await plays(a, b), 'what the guest does no longer arrives: ' + await both(a, b));
});
for (const game of HOSTS) test(`${game}: a host who reloads on a slow connection doesn't play on alone before the room has them`, { game, players: 2 }, async ({ ps: [a, b], code, ok }) => {
  await begin(a, b); const was = await look(a); await a.reload(); if (!ok(await reopened(a), 'the host\'s page did not open again')) return;
  a.line.slow(1500); if (!ok(await join(a, code, a.name, 40000) && await until(async () => (await look(a)).on, 20000, 50), 'the host could not come back in')) return;
  ok(await still(a, 1200), 'the match ran on before the room had the host: ' + JSON.stringify(await look(a)));
  a.line.slow(0); ok(await until(async () => { const x = await look(a), y = await look(b); return same(x, y) && kept(was, x); }, 20000), 'not in the same match again: ' + await both(a, b));
});
// a match against the computer, started from the menu
async function botGame(p) {
  await press(p, 'botGo'); await sleep(300);
  if (await p.eval(h => window[h].G.mode === 'sel', DUEL[p.game].hook)) await press(p, 'selGo');           // pick a character first
  if (await p.eval(h => window[h].G.mode === 'help', DUEL[p.game].hook)) await press(p, 'helpGo');         // Tank Duel explains itself before a first game
  await sleep(500); return inBot(p);
}
const inBot = p => p.eval(h => { const G = window[h].G; return G.mode === 'play' && !G.demo && !!G.cfg && G.cfg.mode !== 'online'; }, DUEL[p.game].hook);
for (const game of HOSTS) test(`${game}: leaving while the way into the room is still slow: no error, and the game started meanwhile goes on`, { game, players: 2 }, async ({ ps: [a, b], code, ok }) => {
  await begin(a, b); await a.reload(); if (!ok(await reopened(a), 'the host\'s page did not open again')) return;
  a.line.slow(1500); if (!ok(await join(a, code, a.name, 40000) && await until(async () => (await look(a)).on, 20000, 50), 'the host could not come back in')) return;
  await press(a, 'pMenu'); await sleep(200);
  if (!ok(await botGame(a), 'no game against the computer: ' + JSON.stringify(await look(a)))) return;
  await sleep(6000); ok(await inBot(a), 'thrown out of the game against the computer: ' + JSON.stringify(await look(a)));
  ok(!await told(a, /cannot read|undefined|null/i), 'a raw error: ' + await says(a));
});
for (const game of HOSTS) test(`${game}: joining that fails later doesn't end the game started meanwhile`, { game, players: 1 }, async ({ ps: [a], ok }) => {
  await a.reload(); if (!ok(await reopened(a), 'the page did not open again')) return;
  a.line.stall(); await join(a, 'ZZQX', a.name, 300);
  if (!ok(await botGame(a), 'no game against the computer: ' + JSON.stringify(await look(a)))) return;
  // (Nobody is playing, so the computer may have won by then: the end of that match is as good as the match.)
  const playedOut = v => !!v && v.over && Math.max(...v.score) > 0;
  await sleep(26000); ok(await inBot(a) || playedOut(await look(a)), 'thrown out of the game against the computer: ' + JSON.stringify([await look(a), await says(a)]));
});
// What was already decided, or as good as, when the host's page went: it counts after the reload too, once.
const HELD = {
  'glidepuck: a goal the page was still holding back': S => { S.holdT = 99; S.pend = { sc: 0, t: S.t }; },
  'rimshot: a shot in the air when the time ran out': S => {
    Object.assign(S, { phase: 'live', buzz: true, buzzT: 0, clock: 0 });
    Object.assign(S.ball, { mode: 'shot', hold: -1, by: 0, last: 0, pts: 2, kind: 'jump', q: 1, t: 0, rim: false, board: false, floor: false, made: false, gt: false, short: false, shot: true, dr: false, buzz: true, fire: false, ok: true, id: (S.ball.id || 0) + 1, x: 13.02, y: 7, py: 7, vx: 0, vy: 4 });
  },
  'sandspike: a point the page was still holding back': S => { const N = window.__ss.N; S.phase = 'rally'; S.lastHit = 0; Object.assign(S.ball, { held: false, x: 4, y: 0.6, vx: 0, vy: -6 }); const f = () => { if (N.pend) N.pend.at = 1e9; else setTimeout(f, 4); }; f(); },
};
for (const what of Object.keys(HELD)) { const game = what.split(':')[0]; test(`${what} counts after a reload`, { game, players: 2 }, async ({ ps: [a, b], code, ok }) => {
  await begin(a, b); await a.page.evaluate(`(${HELD[what]})(window.${DUEL[game].hook}.G.S)`); await sleep(game === 'rimshot' ? 0 : 350);
  const want = game === 'rimshot' ? '4,1' : '3,1'; await a.reload();
  if (!await back(a, code, ok)) return;
  ok(await until(async () => String((await look(a)).score) === want && String((await look(b)).score) === want, 9000), `not ${want} for both: ` + await both(a, b));
}); }

// These three leave their room when the page is put away. The browser may keep that page and show it again (Back, Forward).
for (const game of ['tread-duel', 'ringout', 'sandspike']) test(`${game}: a page the browser kept and shows again gets back into its match`, { game, players: 2 }, async ({ ps: [a, b], code, ok }) => {
  await begin(a, b); const was = await look(a), kept1 = await b.eval(() => window.__kept = 1);
  await b.eval(() => dispatchEvent(new PageTransitionEvent('pagehide', { persisted: true }))); await sleep(3000);
  ok(await b.eval(r => location.hash.endsWith(r), code), 'the address lost the room');
  const t0 = Date.now(); await b.eval(() => { dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })); }).catch(() => {});
  ok(await until(() => b.eval(k => window.__kept !== k, kept1).catch(() => false), 15000), 'the page stayed as it was, without its room');
  await reopened(b); ok(await b.eval(r => document.getElementById('room').value === r, code), 'the page does not offer the room it was in'); ok(await join(b, code), 'could not go back in');
  ok(await until(async () => { const x = await look(a), y = await look(b); return same(x, y) && kept(was, x); }, Math.max(4000, 20000 - (Date.now() - t0))), 'not in the same match again: ' + await both(a, b));
  const u = await b.eval(() => { dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })); return 1; }); await sleep(1500); ok(u && (await look(b)).on, 'a page that had not left was loaded again');
});
// Pages stay open for days: a new page and one from before must still be able to play.
for (const game of NAMES) for (const roots of [['old', 'new'], ['new', 'old']]) test(`${game}: a page from before (${roots[0] === 'old' ? 'the host' : 'the guest'}) and a new one play a match`, { game, players: 2, roots }, async ({ ps: [a, b], ok }) => {
  await begin(a, b); ok(await plays(a, b), 'the host never saw the guest play'); await sleep(4000); const t = (await look(b)).t, x = await look(a), y = await look(b);
  ok(same(x, y) || (x.on && y.on && x.mid === y.mid), 'they are not in the same match: ' + await both(a, b)); ok(await until(async () => (await look(b)).t !== t, 5000), 'the match stands still');
  const [p, q] = roots[0] === 'new' ? [a, b] : [b, a]; await press(p, 'pMenu'); ok(await until(() => inLobby(q), 6000), 'the new page left, and the old one still waits: ' + JSON.stringify(await look(q)));
  await sleep(1500); ok(await inLobby(q), 'the old page started again with somebody who has left: ' + JSON.stringify(await look(q)));
});

// ---- Putt Putt: everyone plays the same hole at once, and one page (the host) moves the round on
const putt = p => p.eval(() => { const { G, Net } = __qg; return { hole: G.holeIdx, ph: G.rs && G.rs.ph, id: G.rs ? G.rs.id : 0, card: [...G.card], shots: G.strokes, host: G.host, state: G.state, in: G.rid > 0 }; });
const holed = (p, n) => p.eval(n => { const { G, Net } = __qg; G.card[G.holeIdx] = n; G.hd = G.holeIdx; G.state = 'done'; Net.upd({ sc: G.card.map(v => v == null ? '' : v).join(','), hd: G.hd }); }, n);
async function puttRound(ps) {
  if (!await until(async () => (await putt(ps[0])).host, 15000)) throw new Error('nobody runs the room'); await ps[0].eval(() => __qg.startRound());
  if (!await until(async () => { const s = await Promise.all(ps.map(putt)); return s.every(x => x.ph === 'play' && x.id === s[0].id && x.in); }, 15000)) throw new Error('the round never began');
}
test('putterby: a player who comes back after losing signal joins the hole the others are on, and pulls nobody back', { game: 'putterby', players: 2 }, async ({ ps: [a, b], ok }) => {
  await puttRound([a, b]); await sleep(1500); const id = (await putt(a)).id; b.line.cut(); await holed(a, 3);
  ok(await until(async () => (await putt(a)).hole === 1 && (await putt(a)).ph === 'play', 60000), 'the round never went on without the player who has no signal: ' + JSON.stringify(await putt(a)));
  await sleep(14000); ok(!(await putt(b)).host, 'the page without signal took the round over'); b.line.restore();
  let back = null; const t0 = Date.now(); while (Date.now() - t0 < 14000) { const x = await putt(a); if (x.hole < 1 || x.id !== id) back = x; await sleep(250); }
  ok(!back, 'the player who stayed was pulled back to an earlier hole: ' + JSON.stringify(back)); const x = await putt(a), y = await putt(b);
  ok(x.host && !y.host && y.hole === x.hole && y.id === x.id, 'they are not on the same hole of the same round: ' + JSON.stringify([x, y])); ok(y.card[0] === 8, 'a hole missed while away should count as picked up, 8: ' + JSON.stringify(y.card));
});
test('putterby: a player who reloads during a round keeps their card and the shots of the hole they were on', { game: 'putterby', players: 2 }, async ({ ps: [a, b], code, ok }) => {
  await puttRound([a, b]); await sleep(1000); await holed(a, 3); await holed(b, 4);
  if (!ok(await until(async () => (await putt(b)).hole === 1 && (await putt(b)).ph === 'play', 20000), 'the second hole never began')) return;
  await b.eval(() => { __qg.G.strokes = 2; __qg.Net.upd({ s: 2 }); }); await sleep(600); await b.reload(); await reopened(b); ok(await join(b, code), 'could not come back in');
  ok(await until(async () => { const y = await putt(b); return y.in && y.hole === 1; }, 15000), 'not back on the hole: ' + JSON.stringify(await putt(b))); await sleep(500); const y = await putt(b);
  ok(await b.eval(() => document.getElementById('lobby').hidden && !document.getElementById('hud').hidden), 'they are on the hole the others are waiting for, but their screen shows the lobby');
  ok(y.card[0] === 4 && y.shots === 2, 'the card or the shots are gone: ' + JSON.stringify(y));
  ok(await until(() => a.eval(u => /^4,/.test((__qg.Net.others.get(u) || {}).sc || ''), b.uid), 6000), 'the other page does not have their card');
});

// ---- Golf Tour: the same holes at your own pace, with standings at the end
const golf = p => p.eval(() => { const { GS, MP, Net } = __fw, r = GS.round; return { id: r && r.match ? r.match.id : 0, i: r ? r.i : 0, scores: r ? [...r.scores] : [], shots: GS.strokes, host: MP.hostUid === Net.uid, cfg: MP.cfg && MP.cfg.id, end: document.getElementById('end').hidden ? '' : document.getElementById('endMatch').textContent }; });
// (not while the next hole is still behind the loading screen: nobody can play then either)
const holeOut = async (p, n) => { await until(() => p.eval(() => document.getElementById('loading').hidden), 30000); await p.eval(n => { __fw.GS.strokes = n; __fw.holeOut(); __fw.nextHole(); }, n); await sleep(500); };
async function golfMatch(a, b) {
  await press(a, 'tOnline'); await press(b, 'tOnline');
  if (!await until(async () => (await golf(a)).host, 15000)) throw new Error('nobody runs the room'); await a.eval(() => { __fw.MP.cfg.mode = 'q3'; document.getElementById('onStart').click(); });
  if (!await until(async () => { const x = await golf(a), y = await golf(b); return x.id && x.id === y.id; }, 15000)) throw new Error('the match never began');
}
test('fairwild: a player who finished and left stays in the standings', { game: 'fairwild', players: 2 }, async ({ ps: [a, b], ok }) => {
  await golfMatch(a, b); await sleep(5000); for (let i = 0; i < 3; i++) await holeOut(b, 5); await sleep(5000); await press(b, 'endAgain'); await sleep(1500);
  for (let i = 0; i < 3; i++) await holeOut(a, 4); const t = await until(async () => { const e = (await golf(a)).end; return /Final standings/.test(e) && e; }, 8000);
  ok(t && /Ben/.test(t) && /won/i.test(t), 'the last to finish is told they were alone: ' + (await golf(a)).end);
});
test('fairwild: a player who leaves in the middle of a match is out at once, not waited for', { game: 'fairwild', players: 2 }, async ({ ps: [a, b], ok }) => {
  const names = () => a.eval(() => document.getElementById('lb').textContent);
  await golfMatch(a, b); if (!ok(await until(async () => /Ben/.test(await names()), 15000), 'Ben is not in the standings: ' + await names())) return;
  await b.eval(() => document.getElementById('pQuit').click());
  ok(await until(async () => !/Ben/.test(await names()), 4000), 'Ben left, and is still waited for: ' + await names());
});
test('fairwild: a player who reloads during a match carries on with the same card', { game: 'fairwild', players: 2 }, async ({ ps: [a, b], code, ok }) => {
  await golfMatch(a, b); const id = (await golf(a)).id; await sleep(5000); await holeOut(b, 6); await b.reload(); await reopened(b); ok(await join(b, code), 'could not come back in');
  await press(b, 'tOnline'); await until(() => b.eval(() => !document.getElementById('onStart').hidden), 15000);
  const line = async lang => { await b.eval(l => BackRoomLang.set(l), lang); await sleep(400); return b.eval(() => document.getElementById('mInfo').textContent); }, es = await line('es'), en = await line('en');
  ok(/^Hay un partido en juego: .* 3 rápidos \(hoyos [\d, ]+\) en .* Sigue desde el hoyo 2 de tu tarjeta\.$/.test(es) && /^A match is under way: .* Carry on from hole 2 of your card\.$/.test(en), 'the line about the match is wrong: ' + es + ' / ' + en);
  await press(b, 'onStart'); await sleep(1500); const y = await golf(b);
  ok(y.id === id && y.i === 1 && y.scores[0] === 6, 'the card is gone after a reload: ' + JSON.stringify(y));
});
// A newcomer has the Join screen open, as a player does: join() alone presses its button behind the title.
test('fairwild: a newcomer is asked before going into a match that is on, and is not put into one that is over', { game: 'fairwild', players: 2 }, async ({ lab, ps: [a, b], code, ok }) => {
  await golfMatch(a, b); const id = (await golf(a)).id;
  const comes = async name => { const c = await newPlayer(lab, 'fairwild', { name }); await openGame(c, 'fairwild'); await press(c, 'tOnline'); ok(await join(c, code), name + ' could not come in'); await sleep(3000); return c; };
  const line = c => c.eval(() => (document.getElementById('online').hidden ? 'not in the lobby: ' : '') + document.getElementById('mInfo').textContent + ' [' + (document.getElementById('onStart').hidden ? '' : document.getElementById('onStart').textContent) + ']');
  const c = await comes('Cy'), on = await line(c); ok((await golf(c)).id === 0 && /^A match is under way: .*\[Join the match\]$/.test(on), 'while the match is on: ' + on);
  await press(c, 'onStart'); ok(await until(async () => (await golf(c)).id === id, 8000), 'Join the match does nothing'); await c.leave(); await sleep(2000);
  for (const p of [a, b]) { for (let i = 0; i < 3; i++) await holeOut(p, 4); await press(p, 'endMenu'); }
  await sleep(6000); const d = await comes('Di'), off = await line(d); ok((await golf(d)).id === 0 && /^Waiting for the host to start/.test(off), 'after the match is over: ' + off);
});
test('fairwild: a host who comes back after losing signal takes on the match the others started meanwhile', { game: 'fairwild', players: 2 }, async ({ ps: [a, b], ok }) => {
  await until(async () => (await golf(a)).host, 15000); await sleep(5000); a.line.cut();
  if (!ok(await until(async () => (await golf(b)).host, 30000), 'nobody took the room over')) return;
  await b.eval(() => { __fw.MP.cfg.mode = 'q3'; document.getElementById('onStart').click(); }); await sleep(2000); const id = (await golf(b)).id; a.line.restore();
  ok(id && await until(async () => (await golf(a)).cfg === id, 20000), 'the host came back and doesn\'t know about the match: ' + JSON.stringify([await golf(a), await golf(b)])); await sleep(6000);
  ok((await golf(b)).cfg === id, 'the match was replaced by the older one the host still had: ' + JSON.stringify(await golf(b)));
});
