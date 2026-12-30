// The shooters and arenas: Shell Crackers, Backrooms 1v1–4v4, Battle Royale, Blockstorm, Sky Duel, Bed Battles, Chromaflage and Dark Splash.
import { test, sleep, until, newPlayer, openGame, join, view, says } from '../test.mjs';

const click = (p, id) => p.eval(i => document.getElementById(i).click(), id);
const J = JSON.stringify;
// begin: the host starts a match. on: this page is in it. look: which match this page is in, whether it runs it, and what it says of the people in it.
const GAME = {
  chromaflage: {
    begin: ps => click(ps[0], 'startRound'), on: () => ['hide', 'seek'].includes(__cf.G.ph),
    look: () => ({ id: __cf.G.rs && __cf.G.rs.id, host: __cf.G.host, mark: Object.values(__cf.G.rs && __cf.G.rs.sc || {}).includes(9) ? 9 : 0 }),
    mark: () => __cf.setRS({ ...__cf.G.rs, sc: { ...__cf.G.rs.sc, [__cf.Net.uid]: 9 } }),
  },
  'hush-pools': {
    begin: async ps => { for (const p of ps) { await click(p, 'readyBtn'); await sleep(300); } }, on: () => __hp.V.ph === 'run',
    look: () => ({ id: __hp.V.g, host: __hp.G.host, mark: Object.values(__hp.V.pl).filter(P => P.st === 2).length }),
    mark: () => { const P = __hp.S.pl[__hp.Net.uid]; P.st = 2; P.dx = P.x; P.dy = P.y; P.dz = P.z; P.t = 1e6; P.dt = 1e6; },
  },
  blockstorm: {
    begin: ps => ps[0].eval(() => { if (window.__noBots) __bs.NET.rs = { ...(__bs.NET.rs || {}), bl: 0 }; __bs.hostStartMatch(); }), on: () => __bs.G.state === 'play',
    look: () => ({ id: __bs.G.matchId, host: __bs.NET.mode === 'host', mark: Math.max(...__bs.G.chars.map(c => c.kills)) >= 77 ? 77 : 0 }),
    mark: () => { __bs.charById(__bs.NET.uid).kills = 77; __bs.NET.soon = true; },
  },
  'sky-duel': {
    begin: ps => click(ps[0], 'startMatch'), on: () => __skd.G.phase === 'play',
    look: () => ({ id: __skd.G.rs && __skd.G.rs.id, host: __skd.Net.hostUid() === __skd.Net.uid, mark: 0 }), mark: () => { __skd.hostStart(); __skd.hostTick(); },
  },
  'drop-zone': {
    begin: ps => ps[0].eval(() => __dz.start()), on: () => !!__dz.curMatch,
    look: () => ({ id: __dz.curMatch, host: __dz.Net.amHost, mark: 0 }), mark: () => __dz.hostStart(),
  },
  bunkfall: {
    begin: ps => click(ps[0], 'bStart'), on: () => __bunk.G.mode === 'play',
    look: () => ({ id: __bunk.G.R && __bunk.G.R.id, host: __bunk.G.host, mark: [...__bunk.ents.values()].filter(e => e.kind === 'bot').length }), mark: () => {},
  },
  'backrooms-1v1': {
    begin: async ps => { for (let i = 0; i < ps.length; i++) await ps[i].eval(t => __br.setMyTeam(t), i % 2 ? 'b' : 'r'); await sleep(1500); await ps[0].eval(() => __br.hostStart()); }, on: () => !!__br.R && __br.R.ph === 'fight',
    look: () => ({ id: __br.R && __br.R.id, host: __br.Net.amHost, mark: 0 }),
  },
  'shell-crackers': { begin: () => {}, on: () => __sc.state === 'playing', look: () => ({ id: __sc.Net.matchId, host: __sc.Net.isHost(), mark: 0 }) },
};
// a reload in the same tab, and back into the room (by itself, where the game does that)
async function reload(p, code) {
  await p.reload(); await until(() => p.eval(j => { const e = document.getElementById(j); return !!e && !e.disabled; }, p.ids.join), 45000); await sleep(2500);
  return (await view(p)).in || await join(p, code);
}
const look = p => p.eval(GAME[p.game].look), looks = ps => Promise.all(ps.map(look));
const noBots = p => p.eval(() => { window.__noBots = true; __bs.NET.rs = { ...(__bs.NET.rs || {}), bl: 0 }; });   // Blockstorm: people only, so nobody is knocked out in the middle of a test
async function begin(ps, wait = 2500) {
  await sleep(wait); await GAME[ps[0].game].begin(ps);
  if (!await until(async () => { for (const p of ps) if (!await p.eval(GAME[p.game].on)) return false; const l = await looks(ps); return l.every(x => x.id === l[0].id); }, 30000)) throw new Error('the match never began for everyone: ' + J(await looks(ps)));
}

// ---- the host loses the signal long enough for somebody else to take over, and comes back
for (const [how, away] of [['who closes the page', b => b.reload()], ['who goes to the menu', b => click(b, 'toMenu')], ['whose host starts the next match', (b, a) => click(a, 'again')]])
  test(`sky-duel: a pilot ${how} in the moment after a match ends is still rated for it, once`, { game: 'sky-duel', players: 2 }, async ({ ps: [a, b], ok, code }) => {
    const games = () => b.eval(() => (JSON.parse(localStorage.getItem('elo:sky-duel') || '{}').g || 0));
    await begin([a, b]); const was = await games();
    const over = p => p.eval(() => { if (!__skd.G.ended) __skd.G.me.kills = 99; return __skd.G.phase === 'end'; });   // (Ann reaches the kill target)
    ok(await until(() => over(a), 20000, 50), 'the match did not end for Ann'); if (!ok(await until(() => b.eval(() => __skd.G.phase === 'end'), 12000, 20), 'the match did not end for Ben')) return;
    const id = await b.eval(() => __skd.G.rs.id); await away(b, a); if (how.includes('next')) ok(await until(() => b.eval(i => __skd.G.rs.id !== i, id), 1200, 20), 'the next match came too late to show anything');
    if (how.includes('closes')) { await openGame(b, 'sky-duel'); ok(await join(b, code), 'Ben could not come back in'); }
    ok(await until(async () => await games() === was + 1, 30000), `rated games: ${was} before, ${await games()} after`); await sleep(5000); ok(await games() === was + 1, `rated ${await games() - was} times`);
  });
test('sky-duel: when the next match starts at once, the last one is rated by its own scores', { game: 'sky-duel', players: 3 }, async ({ ps: [a, b, c], ok }) => {
  await begin([a, b, c]); ok(await a.eval(() => __skd.G.rs.md) === 1, 'not everyone for themselves');
  await b.eval(() => { const was = BackRoomElo.report; window.__sent = []; BackRoomElo.report = function (m) { __sent.push(m); return was.apply(this, arguments); }; });
  await a.eval(() => { __skd.G.me.kills = 9; }); await b.eval(() => { __skd.G.me.kills = 4; });
  ok(await until(() => b.eval(u => (__skd.G.ents.get(u) || {}).kills === 9, a.uid), 8000, 50), "Ben never saw Ann's nine");
  ok(await until(() => c.eval(() => { if (!__skd.G.ended) __skd.G.me.kills = 99; return __skd.G.phase === 'end'; }), 20000, 50), 'the match did not end for Cy');
  for (const p of [a, b]) if (!ok(await until(() => p.eval(() => __skd.G.phase === 'end'), 12000, 20), 'the match did not end for everyone')) return;
  await click(a, 'again'); ok(await until(() => b.eval(() => __sent.length), 5000, 50), 'never rated');
  const [m] = await b.eval(() => __sent), against = u => (m.opp.find(o => o.u === u) || {}).s;
  ok(against(a.uid) === 0 && against(c.uid) === 0, `Ben (4) against Ann (9): ${against(a.uid)}, against Cy who won: ${against(c.uid)}`);
});
// Leaving a match after 45 seconds is last place; a page that is back in the same match gets that back, and the match is rated once, at its end.
for (const how of ['reloads', 'was put away and shown again']) test(`shell-crackers: a player who ${how} during a match doesn't pay for leaving, and is rated once at the end`, { game: 'shell-crackers', players: 2 }, async ({ ps: [a, b], ok, code }) => {
  const rank = () => b.eval(() => [__sc.rank.g, Math.round(__sc.rank.r)]), saved = () => b.eval(async () => { const v = (await __sc.Net.db.ref('rooms/sc-ratings/players/' + __sc.Net.uid).once('value')).val(); return v ? [v.g, v.r] : [0, 0]; });
  await begin([a, b]); await sleep(47000); const was = await rank(), id = (await look(b)).id;
  if (how === 'reloads') {
    await b.reload(); ok(await until(async () => (await rank())[0] === was[0] + 1, 20000, 20), `closing the page was not last place: ${J(await rank())}`);
    await sleep(2500); ok((await view(b)).in || await join(b, code), 'Ben could not come back in');
  } else {
    await b.eval(() => { dispatchEvent(new PageTransitionEvent('pagehide', { persisted: true })); }); ok((await rank())[0] === was[0] + 1, 'closing the page was not last place');
    await sleep(3000); await b.eval(() => { dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })); });
  }
  ok(await until(async () => J(await rank()) === J(was) && (await look(b)).id === id, 15000), `rating ${J(was)} before, ${J(await rank())} back in the match`);
  await sleep(12000); ok(J(await rank()) === J(was), `it moved again later: ${J(await rank())}`); ok(J(await saved()) === J(was), `saved: ${J(await saved())}, should be ${J(was)}`);
  await a.eval(() => { __sc.player.kills = 25; }); ok(await until(() => b.eval(() => __sc.state === 'end'), 20000, 50), 'the match did not end for Ben');
  await sleep(4000); const now = await rank(); ok(now[0] === was[0] + 1, `rated ${now[0] - was[0]} times`); ok(J(await saved()) === J(now), `saved ${J(await saved())}, on the screen ${J(now)}`);
});
for (const again of [false, true]) test(`shell-crackers: a player who closes the page during a match${again ? ', soon after a reload,' : ''} and does not come back is in last place, once`, { game: 'shell-crackers', players: 2 }, async ({ ps: [a, b], ok, code }) => {
  await begin([a, b]); await sleep(47000); const was = await b.eval(() => [__sc.rank.g, __sc.rank.r]);
  if (again) { await b.reload(); await sleep(2500); ok((await view(b)).in || await join(b, code), 'Ben could not come back in'); ok(await until(() => b.eval(() => __sc.state === 'playing'), 15000), 'Ben is not in the match'); await sleep(5000); }   // (the time before the reload still counts)
  await b.reload(); await openGame(b, 'shell-crackers'); await sleep(12000); const now = await b.eval(() => [__sc.rank.g, __sc.rank.r]);
  ok(now[0] === was[0] + 1 && now[1] < was[1], `${J(was)} before, ${J(now)} after`);
});
for (const game of ['blockstorm', 'sky-duel', 'drop-zone', 'chromaflage', 'hush-pools']) test(`${game}: the host is gone for 25 seconds and comes back into the match the others went on with`, { game, players: 3 }, async ({ ps, ok }) => {
  const [a, b, c] = ps; await begin(ps); await sleep(3000); a.line.cut();
  const next = await until(async () => { for (const p of [b, c]) if ((await look(p)).host) return p; return null; }, 20000); if (!ok(next, 'nobody took over')) return;
  await sleep(1500); await next.eval(GAME[game].mark); await sleep(1500); const was = await look(next); await sleep(6000); a.line.restore();
  let l; const same = async () => { l = await looks(ps); return l.every(x => x.id === was.id && (x.mark >= was.mark)) && l.filter(x => x.host).length === 1 && !l[0].host; };
  ok(await until(same, 12000), 'not one match with one host: ' + J([was, l])); await sleep(5000); ok(await same(), 'and 5 seconds later: ' + J([was, l]));
});
test('hush-pools: what somebody threw while the host was gone still counts, and only once', { game: 'hush-pools', players: 3 }, async ({ ps, ok }) => {
  const [a, b, c] = ps; await begin(ps); await sleep(3000); const has = p => p.eval(u => __hp.V.pl[u] && __hp.V.pl[u].inv[0], c.uid), was = await has(c), toss = () => c.eval(() => { __hp.sel(0); __hp.useItem(); });
  await toss(); ok(await until(async () => await has(b) === was - 1, 4000), 'the first one did not count'); await sleep(500); a.line.cut(); await sleep(1500); await toss(); await sleep(300);
  await c.eval(() => { const p = __hp.G.body; __hp.tp(p.x + 3.5, p.y, p.z); });   // and moves on
  ok(await until(async () => { for (const p of [b, c]) if ((await look(p)).host) return p; return null; }, 20000), 'nobody took over'); let n; ok(await until(async () => { n = [await has(b), await has(c)]; return n.every(x => x === was - 2); }, 5000), `pebbles left: ${n}, and it was ${was} before two throws`);
});
for (const game of ['chromaflage', 'hush-pools']) test(`${game}: somebody else loses the signal for 25 seconds and does not take the round over`, { game, players: 3 }, async ({ ps, ok }) => {
  const [a, b, c] = ps; await begin(ps); await sleep(3000); c.line.cut(); await sleep(18000); await a.eval(GAME[game].mark); await sleep(7000); const was = await look(a); c.line.restore();
  let l; const same = async () => { l = await looks(ps); return l.every(x => x.id === was.id && x.mark === was.mark) && l[0].host && !l[1].host && !l[2].host; };
  ok(await until(same, 12000), 'not one match with the same host: ' + J([was, l])); await sleep(5000); ok(await same(), 'and 5 seconds later: ' + J([was, l]));
});
test('bunkfall: the host is gone for 25 seconds: one set of bots, in the same places on every screen', { game: 'bunkfall', players: 3 }, async ({ ps, ok }) => {
  const [a, b, c] = ps; await begin(ps); await sleep(5000); a.line.cut(); await sleep(25000); a.line.restore(); await sleep(8000);
  const bots = p => p.eval(() => [...__bunk.ents.values()].filter(e => /bot/.test(e.kind)).map(e => ({ id: e.id, own: e.kind === 'bot', x: e.pos.x, z: e.pos.z })));
  let far, own; ok(await until(async () => { const l = [await bots(a), await bots(b), await bots(c)]; own = l.map(x => x.filter(e => e.own).length); far = Math.max(...l[0].map(e => Math.max(...l.map(x => { const q = x.find(z => z.id === e.id); return q ? Math.hypot(q.x - e.x, q.z - e.z) : 99; })))); return own.filter(n => n).length === 1 && far < 6; }, 8000), `who runs bots: ${own}, a bot is ${far.toFixed(1)} blocks apart on two screens`);
});

// ---- somebody who loses the signal, or reloads, is still in the match
test('bunkfall: a player who was gone for 25 seconds is back on the other screens', { game: 'bunkfall', players: 3 }, async ({ ps, ok }) => {
  const [a, b] = ps; await begin(ps); await sleep(4000); b.line.cut(); await sleep(25000); b.line.restore();
  ok(await until(() => a.eval(u => { const e = __bunk.ents.get(u); return e && e.kind === 'remote' && !e.out; }, b.uid), 10000), 'Ann still plays without Ben'); ok(await b.eval(() => __bunk.G.mode) === 'play', 'Ben is no longer in the match');
});
test('bunkfall: somebody who joins in the middle watches the match that is on, with everybody in it', { game: 'bunkfall', players: 2 }, async ({ lab, ps, code, ok }) => {
  await begin(ps); await sleep(4000); const c = await newPlayer(lab, 'bunkfall', { name: 'Cat' }); await openGame(c, 'bunkfall'); ok(await join(c, code), 'Cat could not join');
  const seen = () => c.eval(us => [__bunk.G.mode, ...us.map(u => !!__bunk.ents.get(u))].join(), ps.map(p => p.uid)); ok(await until(async () => await seen() === 'play,true,true', 8000), 'Cat has ' + await seen());
});
test('drop-zone: a player who was silent for 20 seconds is still alive for the others', { game: 'drop-zone', players: 3 }, async ({ ps, ok }) => {
  const [a, b] = ps; await begin(ps); await sleep(9000); for (const p of ps) await p.eval(() => __dz.teleport(__dz.player.pos.x * .5, __dz.player.pos.z * .5)); await sleep(5000); b.line.cut(); await sleep(20000); b.line.restore();
  const seen = () => a.eval(u => { const e = __dz.remotes.get(u); return e ? [e.alive, e.st] : null; }, b.uid); ok(await b.eval(() => __dz.player.alive), 'Ben died on his own page');
  ok(await until(async () => { const e = await seen(); return e && e[0] && e[1] !== 'dead'; }, 10000), 'Ann sees Ben as ' + J(await seen())); ok((await look(a)).id === (await look(b)).id, 'two matches');
});
const KEEP = {
  blockstorm: [u => { __bs.charById(u).kills = 6; __bs.charById(u).deaths = 2; __bs.NET.soon = true; }, () => { const c = __bs.G.player; return c ? [c.kills, c.deaths] : null; }, u => { const c = __bs.charById(u); return c ? [c.kills, c.deaths] : null; }, 'host'],
  'sky-duel': [() => { __skd.G.me.kills = 6; __skd.G.me.deaths = 2; }, () => __skd.G.me && [__skd.G.me.kills, __skd.G.me.deaths], u => { const e = __skd.G.ents.get(u); return e ? [e.kills, e.deaths] : null; }],
  'shell-crackers': [() => { __sc.player.kills = 6; __sc.player.deaths = 2; }, () => [__sc.player.kills, __sc.player.deaths], u => { const e = __sc.ents.find(x => x.id === u); return e && e.net ? [e.net.k, e.net.dt] : null; }],
  bunkfall: [() => { __bunk.me.kills = 6; __bunk.me.bedsBroken = 2; }, () => __bunk.me && [__bunk.me.kills, __bunk.me.bedsBroken], u => { const e = __bunk.ents.get(u); return e ? [e.kills, e.bedsBroken] : null; }],
  'drop-zone': [() => { __dz.teleport(__dz.player.pos.x * .5, __dz.player.pos.z * .5); __dz.player.mats = 222; __dz.player.hp = 61; }, () => __dz.player.alive && [__dz.player.mats, Math.round(__dz.player.hp)], u => { const e = __dz.remotes.get(u); return e && e.alive ? [222, Math.round(e.hp)] : null; }],
};
for (const [game, [set, mine, theirs, who]] of Object.entries(KEEP)) test(`${game}: a reload in the middle of a match keeps what you had`, { game, players: 2 }, async ({ ps, code, ok }) => {
  const [a, b] = ps; if (game === 'blockstorm') await noBots(a); await begin(ps); await sleep(game === 'drop-zone' ? 8000 : 5000);
  await (who ? a : b).eval(set, b.uid); await sleep(1800); const was = await b.eval(mine), m = await look(b); ok(await reload(b, code), 'Ben could not come back in');
  let x; ok(await until(async () => { x = [await b.eval(mine), await a.eval(theirs, b.uid), (await look(b)).id]; return x[2] === m.id && [x[0], x[1]].every(s => s && Math.abs(s[0] - was[0]) < 3 && Math.abs(s[1] - was[1]) < 3); }, 15000), `was ${J(was)} in ${m.id}; after the reload Ben has ${J(x)}`);
  await sleep(17000); const l = await looks(ps); ok(l[0].id === m.id && l[1].id === m.id && l[0].host && !l[1].host && await a.eval(theirs, b.uid), 'and 17 seconds later: ' + J(l));
});
test('backrooms-1v1: a reload is not a forfeit, and leaving from the menu is', { game: 'backrooms-1v1', players: 2 }, async ({ ps, code, ok }) => {
  const [a, b] = ps, st = p => p.eval(() => ({ id: __br.R.id, ph: __br.R.ph, rn: __br.R.rn, fm: __br.R.fm, hp: Math.round(__br.player.hp), sh: Math.round(__br.player.shield), alive: __br.player.alive }));
  await begin(ps); await sleep(1500); await b.eval(() => { __br.player.hp = 41; __br.player.shield = 0; }); await sleep(1500); const was = await st(b); ok(await reload(b, code), 'Ben could not come back in'); await sleep(3000);
  const x = await st(a), y = await st(b); ok(x.id === was.id && x.ph === 'fight' && x.rn === was.rn && !x.fm, 'the match after a reload: ' + J(x)); ok(y.alive && y.hp === 41 && y.sh === 0, 'Ben came back as ' + J(y));
  await click(b, 'leave'); ok(await until(async () => (await st(a)).ph === 'end', 3000), 'Ben left on purpose and Ann still waits: ' + J(await st(a)));
});

// The browser puts a page away and shows it again as it was (Back and Forward), the host's page here.
for (const game of Object.keys(GAME)) test(`${game}: a page the browser put away and shows again is back in the same match`, { game, players: 2 }, async ({ ps, ok }) => {
  const [a, b] = ps; await begin(ps); await sleep(4000); const was = await look(b);
  await a.eval(() => { dispatchEvent(new PageTransitionEvent('pagehide', { persisted: true })); }); await sleep(3000); await a.eval(() => { dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })); });
  let l, v; const same = async () => { l = await looks(ps); v = [await view(a), await view(b)]; return l.every(x => x.id === was.id) && l.filter(x => x.host).length === 1 && !!v[0].who[b.uid] && !!v[1].who[a.uid]; };
  ok(await until(same, 20000), 'not in the same match: ' + J([was, l, v])); await sleep(4000); ok(await same(), 'and 4 seconds later: ' + J([was, l, v]));
});

// ---- more than one message can carry
test('chromaflage: a detailed paint job reaches the others, whole, and nobody is thrown out for it', { game: 'chromaflage', players: 2 }, async ({ ps: [a, b], ok, nodes }) => {
  await sleep(2000); const paint = n => b.eval(n => { const p = __cf.me.av.paint; let s = 7; const R = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < n; i++) p.stamp((R() - .5) * .6, R() * 1.7, (R() - .5) * .3, 0, 0, 0, .02 + R() * .08, [R() * 255, R() * 255, R() * 255], .65); p.commit(); const len = p.encode().length; __cf.G.paintDirty = true; __cf.Net.sendPaint(); return len; }, n);
  for (const n of [60, 300, 900]) {
    const len = await paint(n); await sleep(1500); const v = await b.eval(() => __cf.Net.pv);
    ok(await until(() => a.eval(([u, v]) => { const e = __cf.ents.get(u); return !!e && e.paintVer >= v; }, [b.uid, v]), 6000), `Ann never saw paint of ${len} characters`);
  }
  // the picture itself on Ann's screen, next to the full picture as Ben's page packs it: how far apart the colours are on average (0 to 255)
  const full = await b.eval(() => __cf.me.av.paint.encode()); let far = 255;
  ok(await until(async () => (far = await a.eval(async ([u, src]) => {
    const im = new Image(); im.src = src; await im.decode(); const c = __cf.ents.get(u).av.paint.c, d = document.createElement('canvas'); d.width = c.width; d.height = c.height; const x = d.getContext('2d'); x.drawImage(im, 0, 0, c.width, c.height);
    const p = c.getContext('2d').getImageData(0, 0, c.width, c.height).data, q = x.getImageData(0, 0, c.width, c.height).data; let s = 0; for (let i = 0; i < p.length; i += 4) s += Math.abs(p[i] - q[i]) + Math.abs(p[i + 1] - q[i + 1]) + Math.abs(p[i + 2] - q[i + 2]); return s / (p.length / 4) / 3;
  }, [b.uid, full])) < 1, 12000), 'the fine detail never came: the colours are ' + far.toFixed(1) + ' apart');
 ok((await nodes())[b.uid], 'Ben is gone from the room'); const big = await b.eval(() => __lab.big); ok(big < 4096, `a message of ${big}`);
});
test('drop-zone: every build standing reaches somebody whose page has none of them, however many there are', { game: 'drop-zone', players: 2 }, async ({ ps, ok, nodes }) => {
  const [a, b] = ps; await begin(ps); await sleep(3000); await b.eval(() => { __dz.Net.refs.players.off('child_changed'); }).catch(() => {});
  const n = await a.eval(() => { let k = 0; for (let L = 0; L < 8; L++) for (let x = 4; x < 56 && k < 700; x += 2) for (let z = 4; z < 56 && k < 700; z += 2) for (const d of [0, 1]) if (__dz.tryBuild(__dz.wallSpec(x, z, d, L), null, true, __dz.Net.uid)) k++; return __dz.pieces.size; });
  ok(n > 500, 'only ' + n + ' builds'); await sleep(6000); const v = (await nodes())[a.uid]; ok(v, 'the host has been thrown out of the room'); if (!v) return; await b.eval(([u, v]) => __dz.onNode(u, v), [a.uid, v]);
  ok(await until(() => b.eval(n => __dz.pieces.size >= n, n), 15000), `Ben has ${await b.eval(() => __dz.pieces.size)} of ${n}`); const big = await a.eval(() => __lab.big); ok(big < 4096, `a message of ${big}`);
});
test('backrooms-1v1: somebody who reloads in a round with a lot of builds gets every one', { game: 'backrooms-1v1', players: 2 }, async ({ ps, code, ok }) => {
  const [a, b] = ps; await begin(ps); const n = await a.eval(() => { let k = 0; for (let x = 0; x < __br.N && k < 260; x++) for (let z = 0; z < __br.N && k < 260; z++) for (const d of [0, 1]) for (const L of [0, 1]) if (__br.tryBuild(__br.wallSpec(x, z, d, L), null, 'r', true)) k++; return __br.pieces.size; });
  ok(n > 150, 'only ' + n + ' builds'); ok(await reload(b, code), 'Ben could not come back in'); ok(await until(() => b.eval(n => __br.pieces.size >= n, n), 14000), `Ben sees ${await b.eval(() => __br.pieces.size)} of ${n}`); const big = await a.eval(() => __lab.big); ok(big < 4096, `a message of ${big}`);
});

// ---- hits
test('backrooms-1v1: two people who press Quick match are in one match within seconds', { game: 'backrooms-1v1', players: 0 }, async ({ lab, ok }) => {
  const [a, b] = await Promise.all(['Ann', 'Ben'].map(name => newPlayer(lab, 'backrooms-1v1', { name }))); await Promise.all([a, b].map(p => openGame(p, 'backrooms-1v1'))); await click(a, 'quick'); await sleep(5000); b.line.slow(500, 100); await click(b, 'quick');
  const st = p => p.eval(() => ({ room: __br.Net.room, id: __br.R && __br.R.id, ph: __br.R && __br.R.ph })); ok(await until(async () => { const [x, y] = [await st(a), await st(b)]; return x.room && x.room === y.room && x.id && x.id === y.id && [x, y].every(q => q.ph === 'cd' || q.ph === 'fight'); }, 14000), 'after 14 seconds: ' + J([await st(a), await st(b)]));
  await sleep(4000); ok(!Object.keys((await lab.db('GET', 'rooms/br-queue/players')).v || {}).length, 'they are still in the queue');
});

// ---- a slow, uneven signal: other players move evenly, and stop soon after the last news
const LINE = [300, 150];
const DRAWN = {   // where this page draws somebody; [middle of the map x, z, height], speed
  chromaflage: [u => __cf.ents.get(u)?.pos.x, null, 3], 'hush-pools': [u => __hp.G.others.get(u)?.smp?.x, null, 3], blockstorm: [u => __bs.charById(u)?.pos.x, null, 6], 'sky-duel': [u => __skd.G.ents.get(u)?.pos.x, null, 100],
  'drop-zone': [u => __dz.remotes.get(u)?.pos.x, null, 6], bunkfall: [u => __bunk.ents.get(u)?.av.position.x, null, 5], 'backrooms-1v1': [u => __br.remotes.get(u)?.pos.x, null, 5], 'shell-crackers': [u => __sc.ents.find(e => e.id === u)?.pos.x, 15.5, 5],
};
for (const [game, [seen, high, v]] of Object.entries(DRAWN)) test(`${game}: on a slow, uneven signal other players move evenly, and stop when nothing more comes`, { game, players: 2 }, async ({ ps, ok }) => {
  const [a, b] = ps; if (game === 'blockstorm') await noBots(a); await begin(ps); await sleep(game === 'drop-zone' ? 9000 : game === 'bunkfall' || game === 'sky-duel' ? 6000 : 3000); if (game === 'drop-zone') { await b.eval(() => __dz.teleport(0, 0)); await sleep(2500); } for (const p of ps) p.line.slow(...LINE);
  if (game === 'backrooms-1v1') await a.eval(() => { __br.solids.length = 0; });   // (an open map: walls stop a run)
  // Ben's page says he runs steadily along x, whatever his keys do
  await b.eval(([v, high]) => {
    const N = (window.__cf || window.__hp || window.__skd || window.__dz || window.__bunk || window.__br || window.__sc || {}).Net || window.__bs.NET, me = N.refs.me, up = me.update.bind(me), set = me.set.bind(me), P = performance; let t0 = 0, x0 = null; const L = window.__line = { v, end: null, on: true };
    const at = o => { const q = { ...o }; if (x0 == null && typeof o.x === 'number') { x0 = o.x; t0 = P.now() + 1500; } if (x0 != null) { const dir = window.__br && x0 > __br.N * 2 || window.__sc && x0 > 32 ? -1 : 1, t = Math.max(0, P.now() - t0) / 1000, k = Math.floor(t / 4), r = t % 4; q.x = +(x0 + dir * v * (k % 2 ? 4 - r : r)).toFixed(2); if (high) q.y = high; if (t % 8 > 3.4 && t > 8) { if (!L.end) L.end = q.x; } } return q; };
    N.refs.me.update = o => L.end != null ? new Promise(() => {}) : up(at(o)); N.refs.me.set = o => L.end != null ? new Promise(() => {}) : set(at(o));
    const px = () => { const o = window.__cf ? __cf.me.pos : window.__hp ? __hp.G.others.size && { x: 0 } : window.__skd ? __skd.G.me.pos : window.__dz ? __dz.player.pos : window.__bunk ? __bunk.me.pos : window.__br ? __br.player.pos : window.__sc ? __sc.player.pos : __bs.G.player.pos; return o && o.x || 0; };
    setInterval(() => { const n = Math.round(N.now ? N.now() : Date.now() + (N.offset || 0)); N.refs.me.update({ x: px(), ts: n }); }, 66);
  }, [v, high]);
  await a.eval(([f, u]) => { const at = eval(f); window.__rec = []; const step = () => { const x = at(u); if (x != null) window.__rec.push([performance.now(), x]); requestAnimationFrame(step); }; step(); }, ['(' + seen + ')', b.uid]);
  if (!await until(() => b.eval(() => __line.end != null), 25000)) return ok(false, `Ben never moved: ${JSON.stringify(await view(b))} ${b.errors.slice(0, 2)}`); const sent = await b.eval(() => __line.end); await sleep(1800); const rest = await a.eval(() => window.__rec.at(-1)); await sleep(1500); const rec = await a.eval(() => window.__rec), end = rec.at(-1);
  // its speed over each quarter of a second between the turns
  const w = [], lo = Math.min(...rec.map(r => r[1])), hi = Math.max(...rec.map(r => r[1])); let i = 0; for (let j = 0; j < rec.length; j++) { const x = rec[j][1]; if (x < lo + v * .8 || x > hi - v * .8) { i = j; continue; } if (rec[j][0] - rec[i][0] >= 250) { w.push(Math.abs(rec[j][1] - rec[i][1]) / (rec[j][0] - rec[i][0]) * 1000 / v); i = j; } }
  const odd = w.filter(q => q < .55 || q > 1.45).length; console.log(`        ${game}: ${w.length} quarters, ${odd} uneven; past the last news by ${(end[1] - sent).toFixed(2)}`);
  ok(w.length > 8 && odd <= Math.ceil(w.length * .15), `uneven ${odd} times out of ${w.length}: ${w.map(q => q.toFixed(2)).join(' ')}`); ok(Math.abs(end[1] - rest[1]) < .3, `still moving ${(end[1] - rest[1]).toFixed(1)} on its own after the last news`); ok(Math.abs(end[1] - sent) < v * .5, `${(end[1] - sent).toFixed(1)} past where it was last seen`);
});

// ---- a page from before all this, still open, in the same room
for (const game of Object.keys(GAME)) for (const roots of [['old', 'new'], ['new', 'old']]) test(`${game}: ${roots[0] === 'old' ? 'an old page starts the match for a new one' : 'a new page starts the match for an old one'}`, { game, players: 2, roots }, async ({ ps, ok }) => {
  // Battle Royale: two versions of the island can't share a match. Then the older page has to say so.
  if (game === 'drop-zone') { const v = await Promise.all(ps.map(async p => [...(await p.eval(() => fetch(location.pathname).then(r => r.text()))).matchAll(/\bMAPV=(\d+)/g)][0]?.[1])); if (v[0] !== v[1]) {
    const older = ps[+v[0] < +v[1] ? 0 : 1], newer = ps[+v[0] < +v[1] ? 1 : 0], reads = (p, re) => until(() => p.eval(r => new RegExp(r).test(document.body.innerText), re), 20000);
    ok(await reads(older, 'newer version of the game, reload'), 'the older page is not told to reload'); ok(await reads(newer, 'older copy of the game'), 'the newer page is not told why nobody comes'); return; } }
  await begin(ps, 3500); await sleep(5000); const [x, y] = await looks(ps); ok(x.id === y.id && x.host !== y.host, 'two matches: ' + J([x, y]));
  const [u, w] = [await view(ps[0]), await view(ps[1])]; ok(u.who[ps[1].uid] && w.who[ps[0].uid], 'they do not see each other: ' + J([u, w]));
});
