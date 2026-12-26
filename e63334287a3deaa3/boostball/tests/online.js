#!/usr/bin/env node
/* Boostball online: real pages in one room on a made-up network (fakenet.js), so nothing live is touched. From the
   repo root:
     node e63334287a3deaa3/boostball/tests/online.js            every check, about four minutes
     node …/online.js clock reload                               only the ones named (see TESTS)
     node …/online.js soak [people] [line] [seconds] [bots|nobots]   play a match on a line (good, school, phone; or all) and print
                                                                 how far each screen is from the others
   GAME=<folder> tests another copy of the site; OLD=<folder> adds a page from that copy to a room with this one's;
   NET=firebase runs on the stand-in for Firebase instead of the relay (the relay's off switch). */
'use strict';
const K = require('./onlinekit.js'), { check, done, sleep, until, study } = K, OLD = process.env.OLD, MODE = process.env.NET || 'relay';
/* global __bb, __kit, __stats, __elo, document */
const room = (o) => K.lab(Object.assign({}, o, { net: Object.assign({ mode: MODE, line: 'school' }, o && o.net) }));
const enter = async (l, ids, q) => { const ps = await Promise.all(ids.map((u) => l.open(u, q))); for (const p of ps) { const r = await l.join(p); if (r !== 'in') throw new Error(p.uid + ' did not get in: ' + r); } return ps; };
// play starts soon (a kickoff is never moved to before the one the pages already know, as in the game)
const kickoff = async (l, o) => { const ko = Math.max(Date.now() + 400, l.round().ko + 1); await l.setRound(Object.assign({ ko }, o)); await sleep(ko - Date.now() + 700); };
// put the ball in the net on this page's screen; hit it with this page's car
const shoot = (p, team, v) => p.evaluate(([t, v]) => { const s = t ? -1 : 1; __bb.ball.pos.set(0, 4, s * 96); __bb.ball.vel.set(0, 0, s * v); }, [team, v || 60]);
// (again if someone else's update moved the ball away in the same moment)
const hit = async (p, x, z) => { for (let i = 0; i < 4; i++) { const t = await p.evaluate(([x, z]) => { const b = __bb, m = b.me, t = b.lastTouchBt; if (x !== undefined) b.ball.pos.set(x, 1.83, z); b.placeCar(m, b.ball.pos.x, b.ball.pos.z - 3.2, 0); b.ball.vel.set(0, 0, 0); m.vel.set(0, 0, 12); return t; }, [x, z]); if (await until(p, (t) => __bb.owner === __bb.Net.uid && __bb.lastTouchBt > t, 500, t)) return; } };
const spots = (l) => l.all(() => (__bb.mode !== 'online' ? [] : __bb.cars).filter((c) => !c.remote).map((c) => [c.id, c.team, c.pos.x, c.pos.z])).then((a) => { const s = a.flat(); let near = 999; for (let i = 0; i < s.length; i++) for (let j = 0; j < i; j++) near = Math.min(near, Math.hypot(s[i][2] - s[j][2], s[i][3] - s[j][3])); return { near: Math.round(near), n: s.length }; });
const clean = (l) => check(!l.errs().length, 'no errors on any page', l.errs().slice(0, 2));

const TESTS = {
  // Everyone's clock: the same to within a few frames, whatever the computer's own clock says.
  async clock() {
    const l = await room(); const [a, b] = await Promise.all([l.open('anna', { sz: 1, bots: false }), l.open('bert', { sz: 1, bots: false, skew: 90000 })]); await l.join(a); await l.join(b); await sleep(3000);
    const off = [await a.evaluate(() => __bb.Net.offset), await b.evaluate(() => __bb.Net.offset + 90000)];
    check(Math.abs(off[0]) < 50 && Math.abs(off[1]) < 50, 'both clocks are the room\'s to within 50 ms, one computer 90 s fast', off); check(Math.abs(off[0] - off[1]) < 60, 'so nobody is off the line before the other', off[0] - off[1]);
    // put right while playing (here from 0.4 s fast): the room's time slows down and never goes back, which the bots' memory of the ball can't take
    await l.setRound({ bo: 1, sz: 2 }); await kickoff(l); await a.evaluate(() => { const n = __bb.Net; window.__low = 0; let was = 0; const f = () => { const t = n.now(); if (was) window.__low = Math.min(window.__low, t - was); was = t; requestAnimationFrame(f); }; n.offset += 400; n.clk = null; n.clkN = 0; f(); }); await sleep(3500);
    const low = await a.evaluate(() => [window.__low, __bb.Net.offset]); check(low[0] >= 0, 'a clock put right in the middle of play never goes back', low[0]); check(Math.abs(low[1]) < 50, 'and is right soon after', low[1]); clean(l); await l.stop();
  },
  // A party launch: everyone presses Play in the same moment.
  async party() {
    const l = await room({ room: 'pabc234' }), ps = await Promise.all(['Anna', 'bert', 'Cleo', 'dora'].map((u) => l.open(u, { sz: 2 }))); await Promise.all(ps.map((p, i) => sleep(i * 60).then(() => l.join(p)))); await sleep(2600);
    const teams = await l.all(() => __bb.me.team), n = teams.filter((t) => t === 0).length; check(n === 2, 'four at once: two on each team', teams); const see = await l.all(() => __bb.cars.map((c) => c.id + c.team).sort().join()); check(new Set(see).size === 1, 'and every page agrees who is where', see[0]);
    const s = await spots(l); check(s.n === 4 && s.near > 3, 'nobody shares a kickoff spot', s); check(new Set((await l.all(() => __bb.R.id + ':' + __bb.R.ko))).size === 1, 'one match, one kickoff'); clean(l); await l.stop();
  },
  // Someone changes sides to play with a friend who has just come in: nobody is moved away again.
  async friends() {
    const l = await room(), [a] = await enter(l, ['anna'], { sz: 2 }); await sleep(3500); const b = await l.open('bert', { sz: 2 }); await l.join(b); await sleep(400); await a.evaluate(() => { document.getElementById('switchTeam').click(); }); await sleep(4500);
    const t = await l.all(() => __bb.me.team); check(t[0] === 1 && t[1] === 1, 'two friends can still share a team against bots', t); await l.stop();
    // in the same moment: one sees where the other landed and goes there at once
    const m = await room(), c = await m.open('cleo', { sz: 2 }), d = await m.open('dora', { sz: 2 }); await m.join(c); await m.join(d); await sleep(900); const was = await m.all(() => __bb.me.team); await c.evaluate(() => { document.getElementById('switchTeam').click(); }); await sleep(6500);
    const u = await m.all(() => __bb.me.team); check(was[0] !== was[1] && u[0] === was[1] && u[1] === was[1], 'also when they came in together and one changes sides at once', [was, u]); await m.stop();
  },
  // Someone who pressed Switch team long ago is no reason to leave two newcomers on one team.
  async late() {
    const l = await room(), [a] = await enter(l, ['anna', 'dave'], { sz: 2, bots: false }); await a.evaluate(() => { const n = __bb.Net; n.chose = Math.round(n.now()) - 60000; }); await sleep(3500); const ps = await Promise.all(['bert', 'cleo'].map((u) => l.open(u, { sz: 2, bots: false }))); await Promise.all(ps.map((p) => l.join(p))); await sleep(3500);
    const t = await l.all(() => __bb.me.team); check(t.reduce((s, x) => s + x, 0) === 2, 'two newcomers at once in a room for four: two on each team', t); clean(l); await l.stop();
  },
  // The first kickoff of a room with bots, and someone coming in during the countdown.
  async spots() {
    const l = await room(), a = await l.open('zoe', { sz: 2 }), b = await l.open('Yan', { sz: 2 }); await l.join(a); await sleep(1200); let s = await spots(l); check(s.n === 4 && s.near > 3, 'the host and its bots each have their own spot', s);
    await l.setRound({ ko: Date.now() + 3000 }); await l.join(b); await sleep(1500); s = await spots(l); check(s.n === 4 && s.near > 3, 'and so has someone who comes in during the countdown', s); await l.stop();
  },
  // Coming in, or back, when a goal has just been scored: the ball is there to be seen.
  async ball() {
    const l = await room(), [a, b] = await enter(l, ['anna', 'bert'], { sz: 2, bots: false }), c = await l.open('cleo', { sz: 2, bots: false }); await kickoff(l); await hit(a); await sleep(500);
    l.net.cut(b, { notice: 300 }); await sleep(400); await shoot(a, 0); await sleep(700); check(l.round().g === 1, 'a goal while someone\'s line is down'); await c.evaluate(() => { __bb.ballHidden = true; }); await sleep(6600); await l.join(c); l.net.mend(b); await until(b, () => __bb.R.g === 1, 12000); await sleep(1500);   // (trying again takes longer after each miss)
    const st = await l.all(() => [__bb.ballHidden, __bb.R.g, Math.round(__bb.ball.pos.length()), !!__bb.me]); check(st.every((x) => !x[0]), 'back after the kickoff, or in from a menu whose own match had just scored: the ball is there', st); check(st.every((x) => x[1] === 1 && x[3]), 'with the score, and everyone has a car'); clean(l); await l.stop();
  },
  // A page whose line is down plays on alone. What it scores there never happened if someone else has had the ball since;
  // a goal by the last one to touch it waits for the line (up to four seconds: then the others get the ball).
  async alone() {
    const l = await room(), [a, b] = await enter(l, ['anna', 'bert'], { sz: 1, bots: false }); await kickoff(l); await hit(a); await sleep(500); l.net.cut(a, { notice: 300 }); await sleep(1900); await hit(b); await sleep(300); await shoot(a, 0); await sleep(2500); l.net.mend(a); await sleep(3500);
    check((l.round().g | 0) === 0, 'a goal on a cut-off screen, with the ball long since with someone else, does not count', l.round().g | 0); check(await a.evaluate(() => __bb.owner) === 'bert', 'and the ball is the other player\'s when it is back');
    await hit(a, 30, -20); await sleep(500); l.net.cut(a); for (let i = 0; i < 2; i++) { await until(a, () => !__bb.Net.alive(), 4000); await sleep(200); }   // (twice: a busy page can still find an answer from before the cut)
    await shoot(a, 0, 130); await sleep(700); check((await a.evaluate(() => [__bb.R.g, __bb.Net.alive(), __bb.ball.pos.z > 100])).join() === '0,false,true', 'a hard shot waits in the net while the line is down', await a.evaluate(() => [Math.round(__bb.ball.pos.z), __bb.R.g, __bb.Net.alive(), __bb.owner])); l.net.mend(a); await sleep(4000); check(l.round().g === 1 && l.round().sb === 1, 'and counts when the line is back within a few seconds', [l.round().g, l.round().sb, l.round().so]); check(l.round().gs > 200, 'as fast as it was hit', l.round().gs); clean(l); await l.stop();
  },
  // Five seconds without a signal, at the ball: what this page did to it meanwhile stays its own business.
  async back() {
    const l = await room(), [a, b] = await enter(l, ['anna', 'bert'], { sz: 1, bots: false }); await kickoff(l); await hit(a, -30, 0); await sleep(500); l.net.cut(a, { notice: 300 }); await sleep(1000);
    for (let i = 0; i < 6; i++) { await hit(a, -30, 20); await sleep(700); }   // keeps touching it
    const st = await b.evaluate(() => [__bb.owner, __bb.Net.isHost()]); check(st.join() === 'bert,true', 'the others run the ball on', st); await b.evaluate(() => { __bb.ball.pos.set(45, 1.83, -40); __bb.ball.vel.set(0, 0, 0); });
    await hit(a, -30, 20); await a.evaluate(() => { __bb.ball.pos.set(0, 4, 106); __bb.ball.vel.set(0, 0, 0); }); await a.evaluate(() => { const n = __bb.Net, was = n.ackT; window.__first = 0; const f = () => { if (n.ackT === was) return requestAnimationFrame(f); const m = __bb.me; __bb.placeCar(m, __bb.ball.pos.x, __bb.ball.pos.z - 3.2, 0); m.vel.set(0, 0, 12); window.__first = __bb.owner; }; f(); }); l.net.mend(a); await sleep(4000);   // (and once more in the frame its line is back)
    const p = await l.all(() => [Math.round(__bb.ball.pos.x), Math.round(__bb.ball.pos.z), __bb.owner]); check((l.round().g | 0) === 0, 'back again: a ball only this page saw go in is no goal', l.round().g | 0); check(p.every((q) => Math.abs(q[0] - 45) < 8 && q[1] < 40 && q[2] === p[0][2]), 'and the ball is where the others have it, on both screens (or was hit from there)', p);
    // away through a goal and the next kickoff, playing on alone
    await hit(b); await sleep(400); l.net.cut(a, { notice: 300 }); await sleep(3500); await shoot(b, 1); await sleep(900); check(l.round().g === 1, '(a goal while the line is down)', l.round().g); await sleep(l.round().ko - Date.now() + 700); await hit(a, 0, 30); await a.evaluate(() => { __bb.ball.pos.set(0, 4, 106); __bb.ball.vel.set(0, 0, 0); }); l.net.mend(a); await sleep(4000);
    const q = await l.all(() => [Math.round(__bb.ball.pos.x), Math.round(__bb.ball.pos.z), __bb.R.g]); check(l.round().g === 1, 'nor one after a kickoff it never saw', l.round().g); check(Math.hypot(q[0][0] - q[1][0], q[0][1] - q[1][1]) < 4 && q[0][2] === 1, 'and both see the same ball', q); clean(l); await l.stop();
  },
  // The same when the server sees the line go at once and clears the player away (the others then have the ball straight away).
  async away() {
    const l = await room({ net: { deadMs: 300 } }), [a, b] = await enter(l, ['anna', 'bert'], { sz: 1, bots: false }); await kickoff(l); await hit(a, -30, 0); await sleep(500); l.net.cut(a, { notice: 300 }); for (let i = 0; i < 3; i++) { await sleep(700); await hit(a, -30, 20); }
    await b.evaluate(() => { __bb.ball.pos.set(45, 1.83, -40); __bb.ball.vel.set(0, 0, 0); }); await sleep(2500); l.net.mend(a); await sleep(3500);
    const p = await l.all(() => [Math.round(__bb.ball.pos.x), Math.round(__bb.ball.pos.z), __bb.owner]); check(p.every((q) => q.join() === '45,-40,bert'), 'cleared away and back: the ball stays where the others have it', p); clean(l); await l.stop();
  },
  // A computer's clock is put right by six seconds in the middle of play.
  async step() {
    const l = await room(), [a, b] = await enter(l, ['anna', 'bert'], { sz: 1, bots: false }); await kickoff(l); await a.evaluate(() => { const n = __bb.Net; n.offset = n.want = n.want + 6000; n.clk = null; n.clkT = performance.now() + 1e6; }); await sleep(800); await a.evaluate(() => { const n = __bb.Net; n.offset = n.want = n.want - 6000; __bb.placeCar(__bb.me, 50, 50, 0); }); await sleep(1300);
    const p = await b.evaluate(() => { const c = __bb.cars.find((x) => x.id === 'anna'); return [Math.round(c.tpos.x), Math.round(c.tpos.z)]; }); check(p.join() === '50,50', 'its car goes on moving on the other screen', p); clean(l); await l.stop();
  },
  // Two at once on a line so slow that getting in takes seconds.
  async slow() {
    const line = { delay: 1500, jitter: 0 }, l = await room({ net: { line } }), ps = await Promise.all(['anna', 'bert'].map((u) => l.open(u, { sz: 1, line, bots: false }))); await Promise.all(ps.map((p) => l.join(p))); await sleep(9000);
    const t = await l.all(() => __bb.me.team); check(t[0] !== t[1], 'they still end up on two teams', t); clean(l); await l.stop();
  },
  // Out for longer, playing alone in a room with bots: nobody else has the ball, so it stays where this page has it.
  async solo() {
    const l = await room(), [a] = await enter(l, ['anna'], { sz: 1, bots: false }); await kickoff(l); await hit(a, 20, 20); l.net.cut(a, { notice: 300 }); await sleep(4500); await hit(a, 40, 50); await a.evaluate(() => { __bb.ball.vel.set(0, 0, 0); __bb.placeCar(__bb.me, -60, 0, 0); }); l.net.mend(a); await sleep(3000);
    const p = await a.evaluate(() => [Math.round(__bb.ball.pos.x), Math.round(__bb.ball.pos.z), __bb.owner]); check(Math.abs(p[0] - 40) < 8 && p[1] > 40, 'alone in the room: the ball stays where it is', p); await hit(a); await shoot(a, 0); await sleep(1500); check(l.round().g === 1, 'and goals count', l.round().g); clean(l); await l.stop();
  },
  // The page dies and is opened again at once: the server clears up after the old connection a few seconds later.
  async reload() {
    const l = await room({ net: { line: 'good', deadMs: 5000 } }), [, b] = await enter(l, ['anna', 'bert'], { sz: 2 }); await sleep(500); await l.gone(b, 'kill'); let b2 = null, lost = 0;
    b2 = await l.open('bert', { sz: 2 }); const was = l.net.watch((w) => { if (w.p.endsWith('players/bert') && w.v === null) lost++; }); await l.join(b2); await sleep(6000); was();
    check(lost > 0, '(the server took the new page\'s node away once)', lost); check(await b2.evaluate(() => !!__bb.me && __bb.cars.filter((c) => c.id === 'bert').length === 1), 'and the player still has a car'); check(await l.pages.anna.evaluate(() => __bb.cars.filter((c) => c.id === 'bert').length === 1), 'that the other one sees, once'); clean(l); await l.stop();
  },
  // The relay closes the room and opens it again empty in the middle of a match.
  async empty() {
    if (MODE === 'firebase') return; const l = await room(), [a, b] = await enter(l, ['anna', 'bert'], { sz: 1, bots: false }); await kickoff(l); await shoot(a, 0); await shoot(b, 0); await sleep(1500); const g = l.round().g; await kickoff(l); l.net.resetRoom('bb-test1'); await sleep(4000);
    const r = l.round(); check(!!r && r.g === g && r.sb === 1, 'the match is back in the room, with its score', r && [r.g, r.sb]); await hit(a); await sleep(400); await shoot(a, 0); await sleep(1500); check(!!l.round() && l.round().g === g + 1, 'and goals count', l.round() && l.round().g); clean(l); await l.stop();
  },
  // After the final whistle: nothing won by walking in. Then overtime, one goal, one rating each, and everybody presses Play again.
  async ends() {
    const l = await room(), [a, b] = await enter(l, ['anna', 'bert'], { sz: 2, bots: false }), c = await l.open('cleo', { sz: 2, bots: false }); await kickoff(l); await l.setRound({ ko: Date.now() - 3000, rem: 3800, sb: 2, so: 1 }); check(await until(a, () => __bb.state === 'end', 6000) && await until(b, () => __bb.state === 'end', 6000), 'the clock runs out: the match ends for both');
    check((await l.join(c)) === 'in' && await until(c, () => __bb.state === 'end'), 'someone comes in after the whistle and sees the result'); const got = await l.all(() => [__stats.filter((s) => s[0] === 'wins').length, __elo.length]); check(got[0][0] === 1 && got[1][0] === 0 && got[2][0] === 0, 'one win, for the one who won', got.map((x) => x[0])); check(got[2][1] === 0 && got[0][1] === 1 && got[1][1] === 1, 'and a rating for the two who played', got.map((x) => x[1]));
    const id = l.round().id; await l.all(() => document.getElementById('again').click()); await sleep(1500); check(l.round().id === id + 1 && (await l.all(() => __bb.R.id + __bb.state)).every((x) => x === id + 1 + 'playing'), 'all three press Play again: one new match');
    await kickoff(l); await l.setRound({ ko: Date.now() - 2000, rem: 2300, sb: 1, so: 1 }); await sleep(1200); check((await l.all(() => __bb.phaseOf(__bb.nowMs()))).every((p) => p === 'play'), 'level at 0:00: overtime'); await Promise.all([shoot(a, 1), shoot(b, 1), shoot(c, 1)]); await sleep(5500); const e = await l.all(() => [__bb.state, __bb.R.g, __bb.R.sb + '-' + __bb.R.so]); check(e.every((x) => x.join() === 'end,1,1-2'), 'one goal ends it, for everybody', e[0]); clean(l); await l.stop();
  },
  // The host, who also has the ball, simply stops (a dead phone): how long the others wait for the bots and the ball.
  async quiet() {
    const l = await room({ net: { deadMs: 20000 } }), [a, b, c] = await enter(l, ['anna', 'bert', 'cleo'], { sz: 3 }); await kickoff(l); await l.drive(true); await sleep(1500); await hit(a); await sleep(400); await l.rec(true); await sleep(300); const t = Date.now(); await l.gone(a, 'kill');
    const back = async (f) => { const ok = await until(b, f, 14000); return ok ? Date.now() - t : 99999; }; const [ball, bots] = await Promise.all([back(() => __bb.owner !== 'anna'), back(() => __bb.cars.some((x) => x.isBot && !x.remote))]); await sleep(1500);
    { const rec = await l.take(), few = Object.keys(rec).map((k) => Math.min(...rec[k].map((f) => f.c.filter((x) => x[8]).length))); check(few.every((n) => n >= 3), 'no bot leaves the pitch meanwhile', few); }
    check(ball < 5200, 'the ball has someone to run it again in about 5 s', ball);   // (QUIET_HOST, then the next look at who is there, .7 s at most, and the line)
    check(bots < 5600, 'and the bots move again within 5.5 s', bots); const n = await l.all(() => __bb.cars.filter((x) => x.isBot).map((x) => x.id).sort().join()); check(n[0] === n[1] && n[0].split(',').length >= 3, 'the same bots on both pages, each once', n); await until(b, () => __bb.cars.length === 6, 8000); clean(l); await l.stop();
  },
  // The host closes the page: the bots stay on the pitch while the next one takes over.
  async host() {
    const l = await room(), [a, b, c] = await enter(l, ['anna', 'bert', 'cleo'], { sz: 3 }); await kickoff(l); await l.drive(true); await sleep(1000); await l.rec(true); await sleep(300); await l.gone(a, 'close'); await sleep(3000); const rec = await l.take(), few = Object.keys(rec).map((k) => Math.min(...rec[k].map((f) => f.c.filter((x) => x[8]).length)));
    check(few.every((n) => n >= 3), 'no bot leaves the pitch when the host does', few); check((await b.evaluate(() => __bb.Net.isHost())) && !(await c.evaluate(() => __bb.Net.isHost())), 'and there is one new host'); clean(l); await l.stop();
  },
  // After a dropped line everything the page wrote meanwhile arrives at once, and not in order.
  async burst() {
    const l = await room(), [a, b] = await enter(l, ['anna', 'bert'], { sz: 1, bots: false }); await kickoff(l); await a.evaluate(() => { __kit.fn = (i) => { Object.assign(i, __bb.newInput()); i.thr = 1; i.steer = .5; }; }); await b.evaluate(() => { window.__back = 0; let was = 0, car = null; const f = () => { const c = __bb.cars.find((x) => x.id === 'anna'); if (c) { if (c !== car) { car = c; was = 0; } if (c.tts < was) window.__back = Math.max(window.__back, was - c.tts); was = c.tts; } setTimeout(f, 0); }; f(); }); let out = 0, last = 0; l.net.watch((w) => { if (w.p.endsWith('players/anna') && w.v) { if (w.v.ts < last) out++; last = Math.max(last, w.v.ts); } });
    l.net.cut(a, { notice: 300 }); await sleep(5000); l.net.mend(a); await sleep(3500); check(MODE === 'firebase' || out > 0, '(old positions did arrive after newer ones)', out); check((await b.evaluate(() => window.__back)) === 0, 'the car on the other screen never goes back to one', await b.evaluate(() => window.__back)); clean(l); await l.stop();
  },
  // Both reach the ball in the same millisecond (neither hears of the other until afterwards).
  async tie() {
    const l = await room(), [a, b] = await enter(l, ['anna', 'bert'], { sz: 1, bots: false }); await kickoff(l); const bt = Date.now() + 400; l.net.cut(a); l.net.cut(b);
    const got = await l.all((bt) => new Promise((r) => { const n = __bb.Net, now = n.now, m = __bb.me; const f = () => { if (now.call(n) < bt) return requestAnimationFrame(f); n.now = () => bt; __bb.ball.pos.set(0, 1.83, 0); __bb.ball.vel.set(0, 0, 0); __bb.placeCar(m, 0, -3.4, 0); m.vel.set(0, 0, 20); let i = 0; const g = () => { if (++i < 20 && __bb.lastTouchBt < bt) return requestAnimationFrame(g); n.now = now; __bb.placeCar(m, 40, 0, 0); r([__bb.owner, __bb.lastTouchBt - bt]); }; g(); }; f(); }), bt);
    l.net.mend(a); l.net.mend(b); check(got.join('|') === 'anna,0|bert,0', '(both touched it at the same moment)', got); await sleep(1200); const w = await l.all(() => __bb.owner); check(w[0] === w[1], 'one of them has the ball, on both pages', w); await l.stop();
  },
  // Two players meet head on with the ball between them: it pops up and stays in play on both screens (it went into the roof).
  async clash() {
    const l = await room(), a = await l.open('anna', { sz: 1, bots: false }), b = await l.open('bert', { sz: 1, bots: false }); await l.join(a); await l.join(b); await kickoff(l); const tops = []; await l.all(() => { window.__up = []; const n = __bb.Net, send = n.send; n.send = function (e) { if (e.type === 'touch') window.__up.push(+e.b.split(',')[4]); return send.call(n, e); }; });
    for (const v of [20, 34]) {
      const at = Date.now() + 1500; await l.all(() => { __bb.testInput = (i) => { i.thr = 1; }; });
      const r = await l.all(([at, v]) => new Promise((ok) => { const n = __bb.Net, m = __bb.me, s = m.team ? 1 : -1; let top = 0, went = false; const f = () => { const t = n.now(), b = __bb.ball; if (t < at) { b.pos.set(0, 1.83, 0); b.vel.set(0, 0, 0); __bb.placeCar(m, 0, s * 16, m.team ? Math.PI : 0); } else { if (!went) { went = true; m.vel.set(0, 0, -s * v); } top = Math.max(top, b.pos.y); } if (t > at + 2600) return ok(top); requestAnimationFrame(f); }; f(); }), [at, v]);
      tops.push(r.map((y) => +y.toFixed(1)));
    }
    check(tops.flat().every((y) => y > 2 && y < 20), 'two players meeting head on: the ball pops up, not into the roof, on both screens', tops); const up = (await l.all(() => window.__up)).flat(); check(up.length > 2 && Math.max(...up) < 24, 'and is never sent off to it', up); clean(l); await l.stop();
  },
  // The bots in a room are the ones practice has (Pro), run by the host, and they play: nobody stands stuck, and there are touches on both sides.
  async bots() {
    const l = await room(), a = await l.open('anna', { sz: 3 }), b = await l.open('bert', { sz: 3 }); await l.join(a); await l.join(b); await kickoff(l);
    const r = await a.evaluate(() => new Promise((ok) => { const bots = __bb.cars.filter((c) => c.isBot && !c.remote), was = bots.map((c) => c.pos.clone()), still = bots.map(() => 0), worst = bots.map(() => 0); let n = 0; const t = setInterval(() => { bots.forEach((c, i) => { const d = c.pos.distanceTo(was[i]); was[i].copy(c.pos); still[i] = d < .3 && c.inp.thr ? still[i] + .25 : 0; worst[i] = Math.max(worst[i], still[i]); }); if (++n > 80) { clearInterval(t); ok({ n: bots.length, role: bots.every((c) => !!c.brain.role), still: Math.max(...worst), t: [0, 1].map((k) => bots.filter((c) => c.team === k).reduce((s, c) => s + c.stats.t, 0)) }); } }, 250); }));
    check(r.n === 4 && r.role, 'the host runs four bots with the same brain as practice', r); check(r.still < 2.5, 'none pushes against something for long', r.still); check(r.t[0] + r.t[1] > 1, 'and they get to the ball', r.t); clean(l); await l.stop();
  },
  // The seventh, and two for the last place.
  async full() {
    const l = await room(), ps = await Promise.all('abcdefg'.split('').map((u) => l.open(u + 'nna', { sz: 3, bots: false }))); for (const p of ps.slice(0, 5)) await l.join(p); await Promise.all([l.join(ps[5]), sleep(40).then(() => l.join(ps[6]))]); await sleep(3500);
    const st = await l.all(() => __bb.state + (__bb.state === 'menu' ? ': ' + document.getElementById('netMsg').textContent : ' ' + __bb.cars.length)); check(st.filter((s) => s === 'playing 6').length === 6, 'two press for the last place: six are in, and see six cars', st); const out = ps[st.findIndex((s) => /^menu/.test(s))]; check(!!out && /full/.test(st.join()), 'the other is told the room is full'); if (out) { const r = await l.join(out); check(/full/.test(r), 'and is told so again when they try', r); } clean(l); await l.stop();
  },
  // A page from before (still open, or cached) in a room with new ones.
  async old() {
    if (!OLD) return console.log('  (skipped: OLD=<a folder with the older site> not given)'); const l = await room({ old: OLD }), a = await l.open('anna', { sz: 2, old: true }), b = await l.open('bert', { sz: 2 }), c = await l.open('cleo', { sz: 2 }); await l.join(a); await l.join(b); await l.join(c); await kickoff(l); await l.drive(true); await sleep(4000); await l.rec(true); await sleep(5000); const st = study(await l.take());
    check(st.scoreApart < 600 && st.doubled === 0 && st.twoOwners[1] < 700, 'they agree on the score, the cars and who has the ball', [st.scoreApart, st.doubled, st.twoOwners]); await l.drive(false); await kickoff(l, { bo: 0, ko: Date.now() + 1500 }); const g = l.round().g; await hit(b);   // (without the bots, who would get to the ball first)
     await sleep(500); await shoot(b, 0); await sleep(1500); check(l.round().g === g + 1 && (await l.all(() => __bb.R.g)).every((x) => x === g + 1), 'a new page\'s goal counts for all'); await sleep(6000); await hit(a); await sleep(500); await shoot(a, 0); await sleep(1500); check((await l.all(() => __bb.R.g)).every((x) => x === g + 2), 'and an old page\'s'); await l.setRound({ bo: 1 }); await sleep(6500);
    await l.gone(a, 'close'); await sleep(2000); const n = await l.all(() => __bb.cars.filter((x) => x.isBot).length); check(n.every((x) => x === n[0]), 'the old host goes: the new pages carry on with the same bots', n); clean(l); await l.stop();
  }
};

async function soak(n, line, secs, bots) {
  const l = await room({ net: { line }, old: OLD }); const ps = await Promise.all([...Array(n)].map((_, i) => l.open('uvwxyz'[i] + 'nna', { sz: bots ? 3 : Math.ceil(n / 2), bots, old: !!OLD && !i }))); for (const p of ps) await l.join(p); await l.drive(true); await l.rec(true); await l.setRound({ rem: secs * 500 }); await sleep(secs * 1000); const s = study(await l.take()); delete s.sec;
  console.log(n + ' people, ' + line + (bots ? ', bots' : '')); for (const k in s) console.log('   ' + k.padEnd(11) + JSON.stringify(s[k])); console.log('   round      ' + JSON.stringify(await l.all(() => [__bb.state, __bb.R.id, __bb.R.g, __bb.R.sb + '-' + __bb.R.so, __stats.map((x) => x[0]).join(' ')]))); clean(l); await l.stop();
}

(async () => {
  const a = process.argv.slice(2);
  if (a[0] === 'soak') { for (const line of a[2] && a[2] !== 'all' ? [a[2]] : ['good', 'school', 'phone']) await soak(+a[1] || 4, line, +a[3] || 60, a[4] !== 'nobots'); done(); return process.exit(); }
  const list = a.length ? a : Object.keys(TESTS); let i = 0;
  // two at a time: each is mostly waiting
  const lane = async () => { while (i < list.length) { const k = list[i++], log = console.log, out = []; if (!TESTS[k]) throw new Error('no such test: ' + k); await TESTS[k].call(null).catch((e) => check(false, k + ' stopped: ' + (e.stack || e).split('\n').slice(0, 3).join(' | '))); void log; void out; console.log('— ' + k); } };
  await Promise.all(process.env.ONE ? [lane()] : [lane(), lane()]); done(); process.exit();
})().catch((e) => { console.log('STOPPED ' + e.stack); process.exit(1); });
