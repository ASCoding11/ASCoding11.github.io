// Races and round games on the relay: Spire, Turbo Trail, Tumble Trials, Tower Defense, Slipstream, Slither Snake,
// Boostball, Rumble Karts, Escapade and Updraft. (Lokop has its own file.)
import { test, sleep, until, view, newPlayer, openGame, join } from '../test.mjs';

// ---- one player runs the round. Somebody who was away must not come back running it.
const HOOK = { spire: '__tw', 'turbo-trail': '__sr', 'tumble-trials': '__ko', lanternhold: '__lh' };
// the round as this page has it, and who it says runs it
const round = p => p.eval(h => { const { G, Net } = window[h], r = G.rs || G.S; return r ? { host: G.host ? Net.uid : G.hostUid, id: r.id ?? r.g, t0: r.t0 ?? 0, seed: r.seed ?? 0, ph: r.ph, w: r.w ?? 0, towers: r.towers ? r.towers.size : 0 } : null; }, HOOK[p.game]);
const same = (x, y) => x && y && x.host === y.host && x.id === y.id && x.t0 === y.t0 && x.seed === y.seed;
const together = async (ok, ps, why, ms = 15000) => { let r; const good = await until(async () => { r = await Promise.all(ps.map(round)); return r.every(x => same(x, r[0])) && r; }, ms); ok(good, why + ': ' + JSON.stringify(r)); return good && good[0]; };
for (const [game, start] of [['spire'], ['turbo-trail'], ['tumble-trials', () => document.getElementById('startShow').click()], ['lanternhold', () => document.getElementById('lobStart').click()]]) {
  for (const [how, away] of [['loses the signal for 25 seconds', async p => { p.line.cut(); await sleep(25000); p.line.restore(); }], ['locks the phone for 30 seconds', p => p.lock(30000)]]) {
    test(`${game}: a player who ${how} comes back into the round the others are playing`, { game, players: 2 }, async ({ ps: [a, b], ok }) => {
      await together(ok, [a, b], 'never in the same round'); if (start) { await a.eval(start); await sleep(1500); await together(ok, [a, b], 'not in the same round after the start'); }
      const was = await round(a); ok(was.host === a.uid, 'Ann should be running it');
      await away(b); await sleep(5000);
      const now = await together(ok, [a, b], 'two different rounds after Ben came back'); if (!now) return;
      ok(now.host === a.uid, 'Ben took the round over by being away'); ok(now.t0 === was.t0 && now.id === was.id && now.seed === was.seed, `the round changed under Ann: ${JSON.stringify(was)} to ${JSON.stringify(now)}`);
      ok((await view(a)).who[b.uid] === 'Ben' && (await view(b)).who[a.uid] === 'Ann', 'they no longer see each other');
    });
  }
}
for (const [game, change, shown] of [['spire', r => ({ ...r, seed: 12345, t0: r.t0 + 3000 }), g => { const { G } = __tw; return String(G.worldKey).startsWith(G.rs.seed + ':'); }], ['turbo-trail', r => ({ ...r, cs: r.cs.map(c => (c + 5) % 25), t0: r.t0 + 3000 }), () => __sr.G.li === __sr.G.rs.cs[__sr.G.ci]]]) {
  test(`${game}: a new leader's round is played even when it has the same number as yours`, { game, players: 1 }, async ({ lab, room, ps: [a], ok }) => {
    ok(await until(() => a.eval(h => !!window[h].G.rs, HOOK[game]), 8000), 'no round'); const [r, t] = await a.eval(h => [window[h].G.rs, window[h].Net.now()], HOOK[game]), s = lab.stranger('relay', room), rs = JSON.stringify(change(r));
    for (let i = 0; i < 6; i++) { await s.set('players/' + s.uid, { n: 'Zed', c: '#ffffff', x: 0, y: 0, z: 0, h: 0, j: t + 9e6, ts: Math.round(t + 1000 * i + 500), he: 50, rs }); await sleep(1000); }
    ok(await a.eval(([h, t0]) => window[h].G.rs.t0 === t0, [HOOK[game], change(r).t0]), 'the page never took the round over'); ok(await a.eval(shown), 'the page shows one round and plays another'); await s.close();
  });
}
test('escapade: a leader who was away for 25 seconds comes back to the level the others have moved on to', { game: 'escapade', players: 2 }, async ({ ps: [a, b], ok }) => {
  const at = p => p.eval(() => __er.G.room && __er.G.room.rr + ':' + __er.G.room.rl), both = async () => { const x = await at(a); return x && x === await at(b) && x; };
  ok(await until(both, 25000), 'never on the same level'); a.line.cut(); await sleep(16000);
  await b.eval(() => __er.onlineTick()); await b.eval(() => __er.startRoomRound(1)); const next = await at(b); await sleep(9000); a.line.restore(); await sleep(8000);
  ok(await until(both, 8000), `on two levels: ${await at(a)} and ${await at(b)}`); ok(await at(b) === next, `Ben was taken from ${next} back to ${await at(b)}`);
});

// ---- Slipstream, Slither Snake, Boostball: whoever has been in the room longest runs the computer's players
const HOST = { slipstream: () => __ss.Net.amHost, coil: () => __coil.Net.amHost };
const runs = async ps => { const out = []; for (const p of ps) if (await p.eval(HOST[p.game])) out.push(p.name); return out.join(); };
const inRace = async (ps, ok) => {
  ok(await until(async () => await runs(ps) === ps[0].name, 8000), 'Ann should be running it: ' + await runs(ps)); await ps[0].eval(() => document.getElementById('startNow').click());
  for (const p of ps) { ok(await until(() => p.eval(() => !!(__ss.race && __ss.race.online && !__ss.race.attract && __ss.race.me)), 15000), p.name + ' has no car in the race'); await p.eval(() => { __ss.auto = true; }); }
  await until(() => ps[0].eval(() => __ss.Net.now() > __ss.Net.round.go + 3000), 15000);
};
// how far round the track each page has every car (the seats one page drives itself, and a few the other does)
const cars = p => p.eval(() => __ss.race.cars.map(c => [c.seat, Math.round(c.P), c.ctrl]));
const apart = async (a, b) => { const x = await cars(a), y = new Map((await cars(b)).map(c => [c[0], c[1]])); return x.filter(c => Math.abs(c[1] - y.get(c[0])) > 90).map(c => `${c[0]}: ${c[1]} / ${y.get(c[0])}`); };
test('slipstream: the first driver loses the signal for 25 seconds in a race, and nobody else loses their car', { game: 'slipstream', players: 2 }, async ({ ps: [a, b], ok }) => {
  await inRace([a, b], ok); a.line.cut(); ok(await until(async () => (await runs([b])) === 'Ben', 14000), 'nobody drove the other cars while Ann was away'); await sleep(12000); a.line.restore(); await sleep(7000);
  ok(await runs([a, b]) === 'Ben', 'who runs it now: ' + await runs([a, b])); ok(await b.eval(() => !!__ss.race.me && __ss.race.me.ctrl === 'me'), 'Ben, who was there all along, lost their car');
  let d; ok(await until(async () => !(d = await apart(a, b)).length, 6000), 'cars in different places on the two screens (seat: Ann / Ben): ' + (d || []).join(', '));
});
test('slipstream: the first driver locks the phone or switches to another app in a race, and the other cars keep going', { game: 'slipstream', players: 2 }, async ({ ps: [a, b], ok }) => {
  await inRace([a, b], ok); const back = a.lock(25000), t = Date.now(); ok(await until(async () => (await runs([b])) === 'Ben', 14000, 100), 'nobody took over'); const took = (Date.now() - t) / 1000; ok(took < 6, `the other cars stood still for ${took.toFixed(1)} s`);
  await back; await sleep(7000); ok(await runs([a, b]) === 'Ben', 'who runs it now: ' + await runs([a, b])); ok(await b.eval(() => !!__ss.race.me), 'Ben lost their car');
});
const snakes = p => p.eval(() => [...__coil.snakes.values()].filter(s => s.alive && /^b/.test(s.id)).map(s => s.id).sort());
for (const [who, i] of [['the first player', 0], ['a later player', 1]]) test(`coil: ${who} loses the signal for 25 seconds, and the computer's snakes are the same on both screens`, { game: 'coil', players: 2 }, async ({ ps, ok }) => {
  const [away, here] = [ps[i], ps[1 - i]]; await sleep(8000); ok((await snakes(here)).length > 5, 'no computer snakes to begin with'); away.line.cut(); await sleep(25000); let was = []; ok(await until(async () => (was = await snakes(here)).length > 5 && await runs([here]) === here.name, 10000), 'nobody ran the computer snakes meanwhile'); away.line.restore();
  let most = 0; for (let t = 0; t < 20; t++) { most = Math.max(most, (await snakes(here)).length); await sleep(400); }
  ok(most < 14, `${most} computer snakes at once on the screen that never lost the signal`); ok(await runs(ps) === here.name, 'who runs them now: ' + await runs(ps));
  const now = await snakes(here), kept = was.filter(x => now.includes(x)).length; ok(kept >= was.length - 5, `only ${kept} of ${was.length} computer snakes are still the same ones`);
  ok(await until(async () => { const x = await snakes(away), y = await snakes(here); return x.filter(s => !y.includes(s)).length + y.filter(s => !x.includes(s)).length < 3; }, 8000), 'different snakes on the two screens');
});
for (const game of ['coil', 'rumble-karts']) test(`${game}: what somebody sent just before leaving is cleared away`, { game, players: 2 }, async ({ lab, room, ok }) => {
  const s = lab.stranger('relay', room), left = async () => Object.keys(await lab.peek(room, 'events') || {}).filter(k => /^-old/.test(k)).length; for (let i = 0; i < 25; i++) await s.set('events/-old' + i, { type: 'none', by: s.uid, m: 1, t: Date.now() }); await s.close();
  ok(await left() === 25, 'they never got there'); await sleep(24000); ok(await until(async () => !await left(), 8000), await left() + ' still there after half a minute');
});
test('rumble-karts: a round that could never end is replaced', { game: 'rumble-karts', players: 1 }, async ({ lab, room, ps: [a], ok }) => {
  const s = lab.stranger('relay', room); await s.set('round', { id: 7, ends: 9e15, st: Date.now(), m: 'classic' }); ok(await until(() => a.eval(() => { const r = __rumble.S.round; return r && r.id > 7 && r.ends < Date.now() + 2e5; }), 8000), 'still in it: ' + JSON.stringify(await a.eval(() => __rumble.S.round))); await s.close();
});
test('coil: a snake its own player still plays is not dead on the other screens', { game: 'coil', players: 2 }, async ({ lab, room, ps: [a, b], ok }) => {
  const at = async () => { const [m, o] = [await b.eval(() => __coil.player && __coil.player.alive ? __coil.player.sp : 0), await a.eval(u => { const s = __coil.snakes.get(u); return s ? [s.alive, s.sp] : [false, 0]; }, b.uid)]; return { alive: m > 0, same: m === o[1], seen: o[0] }; };
  await b.eval(() => { const p = __coil.player; if (p) p.born = performance.now() + 1e6; }); ok(await until(async () => { const x = await at(); return x.alive && x.same && x.seen; }, 6000), 'Ann never saw Ben');
  const s = lab.stranger('relay', room); for (const by of [s.uid, b.uid]) await s.set('events/-die' + by.slice(-3), { type: 'die', v: b.uid, by, t: Date.now(), pk: 'k', p: '', pv: 1, sk: 0, vn: 'Ben' });
  await sleep(3500); const x = await at(); ok(x.alive && x.same, 'Ben\'s snake did not live long enough to tell'); ok(x.seen, 'Ann sees Ben dead, and Ben plays on'); await s.close();
});

// ---- Tower Defense: a big game is more than one message can carry
const crowd = (p, n, w) => p.eval(([n, w]) => { const S = __lh.S, ks = Object.keys(__lh.TW); S.money.set(__lh.Net.uid, 1e6); let k = S.towers.size; for (let x = 0; x < 20 && S.towers.size < n; x++) for (let z = 0; z < 12 && S.towers.size < n; z++) if (!__lh.build(ks[k % ks.length], x, z)) k++; window.__alive = window.__alive || setInterval(() => { const S = __lh.S; if (S.lives) S.lives = 999; if (__lh.G.host && S.ph === 'wave' && S.en.size < 60) S.wt += 1; if (__lh.G.host) for (const e of S.en.values()) e.hp = Math.max(e.hp, 5e4); }, 100); S.w = w - 1; S.endless = 1; S.ph = 'build'; S.bl = .01; return S.towers.size; }, [n, w]);
const field = p => p.eval(() => ({ t: __lh.S.towers.size, e: __lh.S.en.size, own: [...__lh.S.towers.values()].map(t => t.own).filter(Boolean).length, w: __lh.S.w, at: __lh.S.ts, now: __lh.Net.now() }));
test('lanternhold: a big defence in a late wave reaches everybody, and whoever takes over has all of it', { game: 'lanternhold', players: 2 }, async ({ ps: [a, b], ok }) => {
  await a.eval(() => document.getElementById('lobStart').click()); await sleep(1500); const n = await crowd(a, 80, 38); ok(n > 60, 'only ' + n + ' towers'); await sleep(6000);
  let off = 0, old = 0, most = 0; for (let i = 0; i < 20; i++) { const [x, y] = await Promise.all([field(a), field(b)]); most = Math.max(most, x.e); if (y.t !== x.t || Math.abs(x.e - y.e) > 8 || y.own !== y.t) off++; if (y.now - y.at > 2500) old++; await sleep(300); }
  ok(most > 20, 'only ' + most + ' enemies'); ok(off < 4, `Ben's screen was different ${off} times out of 20: ${JSON.stringify([await field(a), await field(b)])}`); ok(!old, `Ben's screen stood still ${old} times out of 20`); ok(await a.eval(() => __lab.big) <= 4096, 'a message of ' + await a.eval(() => __lab.big) + ' bytes');
  await a.leave(); ok(await until(() => b.eval(() => __lh.G.host), 6000), 'Ben did not take over'); ok((await field(b)).t === n, `Ben took over ${(await field(b)).t} of ${n} towers`);
});
test('lanternhold: between waves the game sends next to nothing', { game: 'lanternhold', players: 2 }, async ({ ps: [a, b], ok }) => {
  await a.eval(() => document.getElementById('lobStart').click()); await sleep(1500); await a.eval(() => { __lh.S.money.set(__lh.Net.uid, 1e6); for (let x = 0, k = 0; x < 20 && k < 20; x++) for (let z = 0; z < 12 && k < 20; z++) if (!__lh.build('bolt', x, z)) k++; __lh.S.bl = 300; }); await sleep(1500);
  const m = a.line.bytes.up; await sleep(10000); const kb = (a.line.bytes.up - m) / 1024; console.log(`        between waves: ${kb.toFixed(0)} KB in 10 s`); ok(kb < 30, `${kb.toFixed(0)} KB in 10 seconds`);
  await a.eval(() => __lh.act(__lh.S, __lh.Net.uid, { k: 'f' })); ok(await until(async () => await b.eval(() => __lh.S.sp) === await a.eval(() => __lh.S.sp), 2500), 'a change took too long to reach Ben');
});

// ---- a page from before all this, still open, in the same room
for (const [game, start] of [['spire'], ['turbo-trail'], ['tumble-trials'], ['lanternhold', () => document.getElementById('lobStart').click()]]) test(`${game}: an old page runs the round, and a new one drops out and comes back`, { game, players: 2, roots: ['old', 'new'] }, async ({ ps: [a, b], ok }) => {
  await together(ok, [a, b], 'never in the same round'); if (start) { await a.eval(start); await sleep(1500); } b.line.cut(); await sleep(25000); b.line.restore(); await sleep(5000);
  const now = await together(ok, [a, b], 'two different rounds'); ok(now && now.host === a.uid, 'the new page took the round over');
});
for (const game of ['slipstream', 'coil']) test(`${game}: an old page and a new one, and the new one has been cut off while it ran the computer's players`, { game, players: 2, roots: ['new', 'old'] }, async ({ ps: [a, b], ok }) => {
  await sleep(3000); ok(await runs([a, b]) === 'Ann', 'Ann should be running them: ' + await runs([a, b])); a.line.cut(); await sleep(22000); a.line.restore(); await sleep(7000); ok(await until(async () => await runs([a, b]) === 'Ben', 5000), 'who runs them now: ' + await runs([a, b]));
  const [x, y] = [await view(a), await view(b)]; ok(game === 'coil' || x.who[b.uid] === 'Ben' && y.who[a.uid] === 'Ann', 'they do not see each other: ' + JSON.stringify([x, y]));
});
test('lanternhold: a new page runs a big game, and an old page still sees every tower', { game: 'lanternhold', players: 2, roots: ['new', 'old'] }, async ({ ps: [a, b], ok }) => {
  await a.eval(() => document.getElementById('lobStart').click()); await sleep(1500); const n = await crowd(a, 60, 30); await sleep(6000); const y = await field(b); ok(y.t === n && y.w === 30, `the old page: ${JSON.stringify(y)}, towers built: ${n}`); ok(y.now - y.at < 2500, 'the old page stands still');
});

// ---- a slow, uneven signal (150 to 225 ms each way): what the others look like, and one clock, one start and one order for all
const LINE = [300, 150];
const SEEN = {   // where this page draws somebody, and what somebody running steadily along x sends (t: how long, s: speed)
  spire: [u => __tw.ents.get(u)?.pos.x, 7, p => p.eval(() => ({ r: __tw.G.rs.id }))], 'turbo-trail': [u => __sr.ents.get(u)?.pos.x, 9, p => p.eval(() => ({ r: __sr.G.rs.id, l: __sr.G.li }))],
  escapade: [u => __er.ents.get(u)?.pos.x, 7, p => p.eval(() => ({ rr: __er.G.room.rr, v: 99 }))], updraft: [u => __up.others.get(u)?.ent.x, 7, () => ({ m: 0, t: 1 })],
  'tumble-trials': [u => __ko.ents.get(u)?.b.pos.x, 7, () => ({ m: '7,0,0,0,1', rd: 0 })], 'rumble-karts': [u => __rumble.karts.get(u)?.x, 12, () => ({ h: Math.PI / 2, s: 12, st: 0, hp: 100, sc: 0 })],
};
for (const [game, [seen, v, more]] of Object.entries(SEEN)) test(`${game}: on a slow, uneven signal other players move evenly, and stop when nothing more comes`, { game, players: 1 }, async ({ lab, room, ps: [a], ok }) => {
  await sleep(4000); a.line.slow(...LINE); const o = await more(a), s = lab.stranger('relay', room), t0 = Date.now(), x0 = -30; let sent = 0, n = 0;
  await a.eval(([f, u]) => { const at = eval(f); window.__rec = []; const step = () => { const x = at(u); if (x != null) window.__rec.push([performance.now(), x]); requestAnimationFrame(step); }; step(); }, ['(' + seen + ')', s.uid]);
  while (Date.now() - t0 < 12000) { const t = (Date.now() - t0) / 1000; sent = x0 + v * (t % 9); s.set('players/' + s.uid, { n: 'Zed', c: '#ff5e6c', x: +sent.toFixed(2), y: 1, z: 40, h: 0, a: 1, j: Date.now() + 9e6, ts: Date.now(), ...o }); if (++n && t > 8.6) break; await sleep(66); }
  await sleep(1800); const rest = await a.eval(() => window.__rec.at(-1)); await sleep(2000); const rec = await a.eval(() => window.__rec), end = rec.at(-1);
  // its speed over each quarter of a second, once it is under way
  const from = rec.find(r => r[1] > x0 + v * 2.5), w = []; let i = rec.indexOf(from); ok(from && rec.length > 60, `drawn only ${rec.length} times`); if (!from) return;
  for (let j = i; j < rec.length && rec[j][1] < x0 + v * 7.5; j++) if (rec[j][0] - rec[i][0] >= 250) { w.push((rec[j][1] - rec[i][1]) / (rec[j][0] - rec[i][0]) * 1000 / v); i = j; }
  const odd = w.filter(q => q < .55 || q > 1.45).length, rms = Math.sqrt(w.reduce((q, r) => q + (r - 1) ** 2, 0) / w.length); console.log(`        ${game}: ${w.length} quarters, ${odd} uneven, speed off by ${(rms * 100).toFixed(0)}% on average`);
  ok(w.length > 8 && odd <= Math.ceil(w.length * .1), `uneven ${odd} times out of ${w.length}: ${w.map(q => q.toFixed(2)).join(' ')}`);
  ok(Math.abs(end[1] - rest[1]) < .3, `still moving ${(end[1] - rest[1]).toFixed(1)} m on its own after the last news`); ok(Math.abs(end[1] - sent) < v * .5, `${(end[1] - sent).toFixed(1)} m past where it was last seen`); await s.close();
});
const START = { spire: () => [__tw.G.rs.t0, __tw.G.rs.seed, __tw.Net.now() - Date.now()], 'turbo-trail': () => [__sr.G.rs.t0, __sr.G.rs.cs.join(), __sr.Net.now() - Date.now()], escapade: () => [__er.G.room.rt ?? __er.G.room.lt, __er.G.room.rr + '.' + __er.G.room.rl, __er.Net.now() - Date.now()], 'tumble-trials': () => [__ko.G.rs.t0, __ko.G.rs.id + '.' + __ko.G.rs.rn + '.' + __ko.G.rs.lv, 0], slipstream: () => [__ss.Net.round.go, __ss.Net.round.tr, __ss.Net.now() - Date.now()] };
for (const [game, get] of Object.entries(START)) test(`${game}: on a slow, uneven signal everybody has the same start time and course, somebody who joins late too`, { game, players: 2, skew: [0, 40000] }, async ({ lab, code, ps: [a, b], ok }) => {
  for (const p of [a, b]) p.line.slow(...LINE); await sleep(5000);
  if (game === 'tumble-trials') { await a.eval(() => document.getElementById('startShow').click()); await sleep(6000); } if (game === 'slipstream') { await a.eval(() => document.getElementById('startNow').click()); await sleep(4000); }
  const c = await newPlayer(lab, game, { name: 'Cat' }); c.line.slow(...LINE); await openGame(c, game); ok(await join(c, code), 'Cat could not join'); let r;
  ok(await until(async () => { r = await Promise.all([a, b, c].map(p => p.eval(get).catch(() => null))); return r.every(x => x && x[0] === r[0][0] && x[1] === r[0][1]); }, 12000), 'different starts: ' + JSON.stringify(r)); if (!r.every(Boolean)) return;
  const off = [r[0][2], r[1][2] + (game === 'tumble-trials' ? 0 : 40000), r[2][2]]; if (game !== 'tumble-trials') ok(Math.max(...off) - Math.min(...off) < 250, 'the clocks are apart by ' + (Math.max(...off) - Math.min(...off)) + ' ms: ' + off.map(Math.round));
});
// the finishing order and every car's time, once all of them are in
const end = p => p.eval(() => { const r = __ss.race; return r && r.cars.every(c => c.fin) ? __ss.order().map(c => c.seat + '=' + __ss.raceTime(c).toFixed(3)).join(' ') : ''; });
const oneLap = async (ps, ok) => { await until(async () => await runs(ps) === ps[0].name, 8000); await ps[0].eval(() => __ss.Net.refs.round.update({ laps: 1 })); await sleep(1500); await inRace(ps, ok); };
test('slipstream: on a slow, uneven signal both screens end the race in the same order', { game: 'slipstream', players: 2 }, async ({ ps: [a, b], ok }) => {
  for (const p of [a, b]) p.line.slow(...LINE); await oneLap([a, b], ok);
  let x, y;   // (three decimals: what is sent, and what players see)
  ok(await until(async () => (x ||= await end(a)) && (y ||= await end(b)), 240000, 500), 'the race never ended on both screens'); if (x && y) ok(x === y, `Ann: ${x}\n        Ben: ${y}`);
});
// what the results table says, a line for each car: place, name, time or gap
const table = p => p.eval(() => [...document.querySelectorAll('#resTable tbody tr')].map(r => [...r.cells].map(c => c.textContent.trim()).join(' ').replace(/ \(you\)| · online/g, '')));
for (const [who, i] of [['the first driver', 0], ['a later driver', 1]]) test(`slipstream: ${who} loses the signal across the finish, and both screens still show one result`, { game: 'slipstream', players: 2 }, async ({ ps, ok }) => {
  await oneLap(ps, ok); const [away, here] = [ps[i], ps[1 - i]];
  ok(await until(() => away.eval(() => __ss.race.me.P > __ss.track.L * .8), 200000, 200), away.name + ' never got near the line'); away.line.cut(); const t = Date.now();
  ok(await until(() => away.eval(() => !!__ss.race.me.fin), 60000, 200), away.name + ' never finished'); await sleep(Math.max(3000, 20000 - (Date.now() - t))); away.line.restore();
  let x, y; const same = async () => { x = await end(ps[0]); y = await end(ps[1]); return x && x === y; }; await until(async () => await end(here), 150000, 500); ok(await until(same, 15000, 500), `Ann: ${x}\n        Ben: ${y}`);
  let m, n; ok(await until(async () => { m = (await table(ps[0])).map(r => r.replace(/\s+/g, ' ')); n = (await table(ps[1])).map(r => r.replace(/\s+/g, ' ')); return m.length && m.join('|') === n.join('|'); }, 12000, 500), `the tables differ\n        Ann: ${m.join(' | ')}\n        Ben: ${n.join(' | ')}`);
  // one lap was driven, so nobody's best lap can be much shorter than their race (a car taken over part way round used to get one)
  for (const p of ps) { const odd = await p.eval(() => __ss.race.cars.filter(c => c.best && c.best < c.fin * .8).map(c => `${c.name} ${c.best.toFixed(3)} of ${c.fin.toFixed(3)}`)); ok(!odd.length, `${p.name} shows laps nobody drove: ${odd.join(', ')}`); }
});
// a driver as this page shows them, and that driver brought home (from the back of the queue they can get wedged; they press R then, as a player would)
const driver = (p, uid) => p.eval(u => { const c = __ss.race && __ss.race.cars.find(q => q.seat === __ss.race.uidSeat.get(u)); return c ? { n: c.name, bot: !!c.bot, t: +__ss.raceTime(c).toFixed(3) } : {}; }, uid);
const bringHome = (p, ms = 200000) => until(async () => { if (await p.eval(() => !!__ss.race && !!__ss.race.me && __ss.race.me.stuck > 2.5)) await p.page.keyboard.press('r'); return p.eval(() => !!__ss.race.me.fin); }, ms, 200);
// somebody stands still, and the race waits for them for as long as the test needs (it gives the last ones a minute)
const standStill = p => p.eval(() => { __ss.auto = false; Object.defineProperty(__ss.race, 'firstFinT', { get: () => 1e9, set() {} }); });
test('slipstream: a driver who has finished and then loses the signal keeps their name and their result', { game: 'slipstream', players: 2 }, async ({ ps: [a, b], ok }) => {
  await oneLap([a, b], ok); await sleep(6000); await a.eval(() => { __ss.auto = false; });   // (Ann stands still, so the race waits for her)
  const ben = p => p.eval(u => { const c = __ss.race.cars.find(q => q.seat === __ss.race.uidSeat.get(u)); return { n: c.name, bot: !!c.bot, t: +__ss.raceTime(c).toFixed(3) }; }, b.uid);
  // (Ben starts right behind her and can get wedged in the queue; he presses R then, as a player would)
  const home = async () => { if (await b.eval(() => !!__ss.race && !!__ss.race.me && __ss.race.me.stuck > 2.5)) await b.page.keyboard.press('r'); return (await ben(a)).t > 0; };
  ok(await until(home, 200000, 200), 'Ben never finished'); const was = await ben(a); b.line.cut(); await sleep(14000);
  const seen = await ben(a); ok(seen.n === 'Ben' && !seen.bot && seen.t === was.t, `Ann sees ${JSON.stringify(seen)} where Ben was ${JSON.stringify(was)}`); b.line.restore(); await sleep(5000);
  ok(await b.eval(() => !!__ss.race.me && __ss.race.me.ctrl === 'me'), 'Ben has no car any more'); const [p, q] = [await ben(a), await ben(b)]; ok(p.t === was.t && q.t === was.t && p.n === 'Ben' && !p.bot, `Ann: ${JSON.stringify(p)}, Ben: ${JSON.stringify(q)}, before: ${JSON.stringify(was)}`);
});
test('slipstream: a driver who has finished and then reloads the page keeps their result, on their own screen too', { game: 'slipstream', players: 2 }, async ({ code, ps: [a, b], ok }) => {
  await oneLap([a, b], ok); await sleep(6000); await standStill(a); ok(await bringHome(b), 'Ben never finished'); await sleep(1500); const was = await driver(a, b.uid); ok(was.t > 0 && was.n === 'Ben', 'Ann never heard it: ' + JSON.stringify(was));
  await b.reload(); await openGame(b, 'slipstream'); ok(await join(b, code), 'Ben could not come back in'); let own; await until(async () => (own = await driver(b, b.uid)).t === was.t, 15000);
  ok(own.t === was.t && own.n === 'Ben' && !own.bot, `Ben's own screen: ${JSON.stringify(own)}, before: ${JSON.stringify(was)}`); await sleep(4000);
  const seen = await driver(a, b.uid); ok(seen.t === was.t && seen.n === 'Ben' && !seen.bot, `Ann's screen: ${JSON.stringify(seen)}, before: ${JSON.stringify(was)}`);
});
test('slipstream: a driver finishes and leaves while somebody has no signal, who still gets their name and result', { game: 'slipstream', players: 3 }, async ({ ps: [a, b, c], ok, code }) => {
  await oneLap([a, b, c], ok); await sleep(6000); await standStill(a); await standStill(c);
  const near = until(() => b.eval(() => __ss.race.me.P > __ss.track.L * .93), 200000, 200).then(() => c.line.cut()); ok(await bringHome(b), 'Ben never finished'); await near; ok(!(await driver(c, b.uid)).t, 'Cat should not have heard it');
  await sleep(1500); const was = await driver(a, b.uid); ok(was.t > 0, 'Ann never heard it'); await b.leave(); await sleep(6000); c.line.restore(); let seen;
  await until(async () => (seen = await driver(c, b.uid)).t === was.t, 20000); ok(seen.t === was.t && seen.n === 'Ben' && !seen.bot, `Cat's screen: ${JSON.stringify(seen)}, Ann's: ${JSON.stringify(was)}`);
  // nobody sends that car any more, so it must not stand in Cat's way
  const ghost = () => c.eval(u => { const q = __ss.race.cars.find(q => q.seat === __ss.race.uidSeat.get(u)); return q ? [q.ctrl, !!q.snap, q.ghostT > 0] : 'gone'; }, b.uid);
  const through = async when => ok(await until(async () => { const g = await ghost(); return g === 'gone' || g[1] && g[2]; }, 6000), `the car of the driver who left is still solid ${when}: ` + await ghost());
  await through('after the drop'); await c.reload(); await openGame(c, 'slipstream'); ok(await join(c, code), 'Cat could not come back in');
  ok(await until(async () => (seen = await driver(c, b.uid)).t === was.t, 20000), 'after a reload Cat has: ' + JSON.stringify(seen)); await through('after a reload');
});
test('slipstream: a page that reloads during a race is back at the race, not in the lobby', { game: 'slipstream', players: 2 }, async ({ ps: [a, b], ok, code }) => {
  await inRace([a, b], ok); const id = await a.eval(() => __ss.race.id); await b.reload(); await openGame(b, 'slipstream'); ok(await join(b, code), 'Ben could not come back in');
  const st = () => b.eval(() => ({ s: __ss.state, id: __ss.race && __ss.race.id, lobby: [...document.querySelectorAll('#startNow')].some(e => e.offsetParent) })); ok(await until(async () => (await st()).id === id, 20000), 'the race never came back: ' + JSON.stringify(await st()));
  await sleep(1500); const s = await st(); ok(s.s === 'race' && !s.lobby, 'what Ben sees: ' + JSON.stringify(s)); ok(await a.eval(() => __ss.state) === 'race', "Ann's race stopped");
});
// the first driver's page ends the race, whoever is still out on the track
const endNow = a => a.eval(() => { __ss.race.anyFin = 1; __ss.race.firstFinT = -999; });
const results = (p, ms = 12000) => until(() => p.eval(() => __ss.state === 'results'), ms, 50);
test('slipstream: a driver whose signal goes while the results are up is rated once, also when the lobby is back first', { game: 'slipstream', players: 2 }, async ({ ps: [a, b], ok }) => {
  await inRace([a, b], ok); await b.eval(() => { window.__rep = []; BackRoomElo.report = o => { window.__rep.push(o); return Promise.resolve(null); }; });
  await endNow(a); ok(await results(b), 'no results'); b.line.cut(); ok(await until(() => a.eval(() => __ss.state === 'lobby'), 30000), 'Ann is not back in the lobby'); await sleep(2000);
  const early = await b.eval(() => window.__rep.length); b.line.restore(); ok(await until(() => b.eval(() => __ss.state === 'lobby'), 20000), 'Ben is not back in the lobby'); await sleep(4000);
  const rep = await b.eval(() => window.__rep); ok(!early, 'rated before Ben had his signal back'); ok(rep.length === 1 && rep[0].opp.some(o => o.u === a.uid), `rated ${rep.length} times: ${JSON.stringify(rep).slice(0, 200)}`);
});
test('slipstream: a driver who reloads after the race is over but before the results are up is rated, once', { game: 'slipstream', players: 2 }, async ({ ps: [a, b], ok, code }) => {
  const games = () => b.eval(() => (JSON.parse(localStorage.getItem('elo:slipstream') || '{}').g || 0));
  await inRace([a, b], ok); const was = await games();
  await b.eval(() => addEventListener('pagehide', () => sessionStorage.setItem('gap', __ss.race.ended + ' ' + __ss.state)));
  await endNow(a); ok(await until(() => b.eval(() => !!__ss.race.ended), 12000, 30), 'the race did not end for Ben'); await b.reload();
  const at = await b.eval(() => sessionStorage.getItem('gap')); if (!ok(at === 'true race', 'the reload was not between the end and the results: ' + at)) return;
  await openGame(b, 'slipstream'); ok(await join(b, code), 'Ben could not come back in');
  ok(await until(async () => await games() === was + 1, 30000), `rated games: ${was} before, ${await games()} after`); await sleep(12000); ok(await games() === was + 1, `rated ${await games() - was} times`);
});
test('slipstream: a driver who reloads as soon as the results are up is still rated, once', { game: 'slipstream', players: 2 }, async ({ ps: [a, b], ok, code }) => {
  const again = async () => { await b.reload(); await openGame(b, 'slipstream'); ok(await join(b, code), 'Ben could not come back in'); };   // (the page signs in when it goes into a room)
  const games = () => b.eval(() => (JSON.parse(localStorage.getItem('elo:slipstream') || '{}').g || 0));
  await inRace([a, b], ok); const was = await games(); await endNow(a); ok(await results(b), 'no results'); await again();
  ok(await until(async () => await games() === was + 1, 30000), `rated games: ${was} before, ${await games()} after`); await again(); await sleep(14000); ok(await games() === was + 1, `rated ${await games() - was} times`);
});
test('slipstream: in a party race a driver who reloads is on the track again for everyone, and one who left is not', { game: 'slipstream', players: 3 }, async ({ ps: [a, b, c], ok }) => {
  const party = 'pqwerty', ps = [a, b, c]; for (const p of ps) { await p.reload(); await openGame(p, 'slipstream'); ok(await join(p, party), p.name + ' could not get in'); p.uid = await p.eval(() => __ss.Net.uid); }
  await inRace(ps, ok); ok(await a.eval(() => __ss.race.party && __ss.race.cars.length === 3), 'not a party race with three cars');
  const on = (p, uid) => p.eval(u => { const s = __ss.race.uidSeat.get(u), q = __ss.race.cars.find(q => q.seat === s); return q ? { x: q.x, z: q.z, ctrl: q.ctrl } : null; }, uid);
  await c.leave(); ok(await until(async () => !await on(a, c.uid), 20000), "Cat's car is still there"); await b.reload(); await openGame(b, 'slipstream'); ok(await join(b, party), 'Ben could not come back in');
  ok(await until(() => b.eval(() => __ss.state === 'race' && !!__ss.race.me), 20000), 'Ben has no car'); await b.eval(() => { __ss.auto = true; });
  ok(await until(async () => await on(a, b.uid), 8000), "Ann doesn't see Ben's car any more"); const p = await on(a, b.uid); await sleep(5000); const q = await on(a, b.uid);
  ok(p && q && Math.hypot(p.x - q.x, p.z - q.z) > 15, `on Ann's screen Ben stands still: ${JSON.stringify([p, q])}`); ok(!await on(b, c.uid), "Cat, who left, stands on Ben's track"); ok((await on(b, a.uid)), "Ben doesn't see Ann");
});
test('slipstream: a finish that arrives after the results are up changes the place in the headline too, and the rating goes by it', { game: 'slipstream', players: 2 }, async ({ ps: [a, b], ok }) => {
  await oneLap([a, b], ok); await b.eval(() => { window.__rep = []; BackRoomElo.report = o => { window.__rep.push(o); return Promise.resolve(null); }; });
  // Ben waits near the line, so that Ann really is home first and his page doesn't hear of it
  const at = (p, k) => until(() => p.eval(k => __ss.race.me.P > __ss.track.L * k, k), 200000, 50), stop = b.eval(() => new Promise(r => { const n = setInterval(() => { const m = __ss.race.me; if (m && m.P > __ss.track.L * .95) { clearInterval(n); window.__hold = setInterval(() => { m.v = m.stuck = 0; }, 5); r(); } }, 20); }));
  await at(a, .985); await stop; a.line.stall(); const t = Date.now(); ok(await bringHome(a, 15000), 'Ann never finished'); await b.eval(() => clearInterval(window.__hold)); ok(await bringHome(b, 15000), 'Ben never finished');
  const place = () => b.eval(() => __ss.order().indexOf(__ss.race.me) + 1); await b.eval(() => { __ss.race.firstFinT = -999; }); ok(await until(() => b.eval(() => __ss.state === 'results'), 8000, 50), 'no results');
  const first = await place(); a.line.restore(); ok(await until(async () => await place() !== first, 8000, 100), `nothing arrived late (Ann was gone for ${Date.now() - t} ms)`); await sleep(4000);
  const [head, rep, last, row] = await b.eval(() => [document.getElementById('resTitle').textContent, window.__rep, __ss.order().indexOf(__ss.race.me) + 1, +document.querySelector('#resTable tr.me td.p').textContent]); ok(row === last, `the table says P${row}, the race P${last}`); ok(head === (last === 1 ? 'You won!' : 'You finished P' + last), `the headline says "${head}", the table P${last}`);
  ok(rep.length === 1 && rep[0].won === (last === 1) && rep[0].opp.find(o => o.u === a.uid).s === 0, `rated ${rep.length} times: ${JSON.stringify(rep).slice(0, 200)} (Ben came P${last}, behind Ann)`);
});
for (const [game, wait] of [['spire', 14000], ['turbo-trail', 36000]]) test(`${game}: a finish counts only when it could have happened, and then on every screen`, { game, players: 2 }, async ({ lab, room, ps: [a, b], ok }) => {
  const now = await together(ok, [a, b], 'never in the same round'); if (!now) return; const s = lab.stranger('relay', room), t = () => a.eval(h => window[h].Net.now() - window[h].G.rs.t0, HOOK[game]), fin = p => p.eval(h => (window[h].G.rs.fin || []).map(f => f[0] + '=' + f[1]).join(), HOOK[game]);
  const claim = async ms => { const ts = Date.now(); await s.set('players/' + s.uid, { n: 'Zed', c: '#ff5e6c', x: 0, y: 0, z: 0, h: 0, j: ts + 9e6, ts, r: now.id, f: now.id + ':' + Math.round(ms) }); };
  await until(async () => await t() > 1000, 15000); await claim(await t() + 20000); await sleep(1500); ok(!await fin(a), 'a finish that is still to come: ' + await fin(a));
  for (let left = wait; left > 0; left -= 2000) { await sleep(2000); await claim(await t() + 9e5); } await claim(await t()); ok(await until(async () => await fin(a) && await fin(a) === await fin(b), 6000), 'an honest finish is missing: ' + JSON.stringify([await fin(a), await fin(b)])); await s.close();
});
for (const game of ['slipstream', 'coil']) test(`${game}: when the first player closes the tab, the next one runs the computer's players at once`, { game, players: 3 }, async ({ ps: [a, b, c], ok }) => {
  ok(await until(async () => await runs([a, b, c]) === 'Ann', 8000), 'Ann should be running them: ' + await runs([a, b, c])); await a.leave(); const t = Date.now(); ok(await until(async () => await runs([b, c]) === 'Ben', 25000, 100), 'who runs them now: ' + await runs([b, c])); const s = (Date.now() - t) / 1000; ok(s < 5, `nobody ran them for ${s.toFixed(1)} s`);
});

// Slide Squad: whose battle comes next. A battle is 180 seconds and its results are up for 14.
const battle = p => p.eval(() => __df.Net.rd && __df.Net.rd.id), leads = p => p.eval(() => __df.Net.people()[0].me === true);
const inBattle = async ([a, b], ok, left) => {
  ok(await until(async () => await battle(a) && await battle(a) === await battle(b) && await leads(a) && !await leads(b), 40000), 'not in one battle with Ann in front');
  const t0 = await a.eval(s => Math.round(__df.Net.now() - (194 - s) * 1000), left); for (const p of [a, b]) await p.eval(t => { __df.Net.rd.t0 = t; __df.Net.dirty = true; }, t0); return battle(a);
};
test('drift: a battle ends while the first driver has no signal, and they come back to the one the others went on to', { game: 'drift', players: 2 }, async ({ ps: [a, b], ok }) => {
  const old = await inBattle([a, b], ok, 12); a.line.cut(); await sleep(13000);
  ok(await a.eval(() => __df.Net.people().length) === 2, 'the page without a signal thought everyone else had left');
  ok(await until(async () => await battle(b) !== old, 15000), 'nobody began the next battle'); const next = await battle(b); await sleep(3000); a.line.restore();
  ok(await until(async () => await battle(a) === next, 20000), 'the first driver is in a battle of their own'); await sleep(4000); ok(await battle(b) === next && await battle(a) === next, 'the battle under way was thrown away');
});
test('drift: the first driver is looking at another tab when a battle ends, and the others still get the next one', { game: 'drift', players: 2 }, async ({ ps: [a, b], ok }) => {
  const old = await inBattle([a, b], ok, 8); await a.eval(() => __lab.hide(true)); ok(await until(async () => await battle(b) !== old, 25000), 'the results stayed up: nobody began the next battle');
  const next = await battle(b); await a.eval(() => __lab.hide(false)); await sleep(6000); ok(await battle(a) === next && await battle(b) === next, 'two different battles once the first driver looked again');
});
test('drift: the second driver is looking at another tab, the first one leaves in the next battle, and the third keeps that battle', { game: 'drift', players: 3 }, async ({ ps: [a, b, c], ok }) => {
  const old = await inBattle([a, b], ok, 8); await b.eval(() => __lab.hide(true)); ok(await until(async () => await battle(c) !== old && await battle(a) === await battle(c), 30000), 'the next battle never began');
  const next = await battle(c); await sleep(4000); await a.leave(); await sleep(14000); ok(await battle(c) === next, 'the battle under way was thrown away'); ok(await battle(b) === next, 'the hidden driver, now the first one, holds another battle');
});
// A result is worked out 1.6 seconds after the end, so that the others' last points are in it. Both tests end a battle that was driven from its start.
const toEnd = async ([a, b], ok) => {
  await inBattle([a, b], ok, 196); const id = await battle(a), left = s => a.eval(s => Math.round(__df.Net.now() - (180 - s) * 1000), s).then(async t0 => { for (const p of [a, b]) await p.eval(t => { __df.Net.rd.t0 = t; __df.Net.dirty = true; }, t0); });
  await sleep(4000); for (const p of [a, b]) await p.eval(() => { BackRoomElo.report = o => { localStorage.setItem('t:rep', JSON.stringify(o)); return Promise.resolve(null); }; });
  await left(4); ok(await until(() => a.eval(() => __df.Net.now() - __df.Net.rd.t0 > 180200), 9000, 40) && await battle(a) === id, 'the battle never ended');
}, told = p => p.eval(() => JSON.parse(localStorage.getItem('t:rep') || 'null'));
test('drift: a player who is gone a moment after the end still counts in the result', { game: 'drift', players: 2 }, async ({ ps: [a, b], ok }) => {
  const uid = await b.eval(() => __df.Net.uid); await toEnd([a, b], ok); await b.leave(); await sleep(3000); const r = await told(a), o = r && r.opp.find(x => x.u === uid);
  ok(r, 'the match was not reported'); ok(o && o.u, 'the player who left is missing from the result: ' + JSON.stringify(r)); ok(await a.eval(() => /Ben/.test(document.getElementById('resB').textContent)), 'they are not on the list of results');
});
test('drift: a player who reloads a moment after the end has their own result counted', { game: 'drift', players: 2 }, async ({ ps: [a, b], ok }) => {
  const uid = await a.eval(() => __df.Net.uid); await toEnd([a, b], ok); await b.reload(); const r = await told(b);
  ok(r && r.opp.some(x => x.u === uid), 'their result was lost: ' + JSON.stringify(r));
});

for (const [who, i] of [['the leader', 0], ['another player', 1]]) test(`keyed-up: ${who} loses the signal for 25 seconds in a race, and whoever stayed runs it`, { game: 'keyed-up', players: 2 }, async ({ ps, ok }) => {
  const st = p => p.eval(() => ({ host: __ku.G.host, ph: __ku.G.rs && __ku.G.rs.ph, key: __ku.G.race && __ku.G.race.key })), [a, b] = ps, gone = ps[i], here = ps[1 - i];
  ok(await until(async () => { const [x, y] = [await st(a), await st(b)]; return x.host && !y.host && x.ph === 'lobby' && y.ph === 'lobby' && await a.eval(() => __ku.Net.others.size) === 1; }, 20000), 'not in one lobby with Ann leading');
  await a.eval(() => __ku.startRace()); ok(await until(async () => (await st(a)).ph === 'race' && (await st(b)).ph === 'race', 20000), 'the race never began for both'); const { key } = await st(a);
  gone.line.cut(); await sleep(25000); gone.line.restore(); await sleep(8000); const [g, h] = [await st(gone), await st(here)];
  ok(h.host && !g.host, `who runs it now: ${[h.host && 'who stayed', g.host && 'who was away'].filter(Boolean).join(' and ') || 'nobody'}`); ok(h.key === key && g.key === key, 'the race was thrown away');
});
