// Lokop (lunge-line): two fencers run the same simulation from each other's inputs, a third person watches.
import { test, sleep, until, says } from '../test.mjs';

const game = 'lunge-line';
// what this page shows of the match: its number, the tick, what is settled, any checksum that differed, and how it ended
const look = p => p.eval(() => { const G = __ll.G, n = G.net, S = G.S; return { mode: G.mode, on: G.mode === 'online' && !G.ended, id: n && n.id, cur: n ? n.cur : S ? S.t : 0, fin: n && n.finalT, bad: n && n.desync, seat: n && n.seat, ended: !!G.ended, why: G.leftMsg || '', scene: G.scene, spec: G.spec && G.spec.id }; });
const both = async (...ps) => JSON.stringify(await Promise.all(ps.map(look)));
const press = p => p.eval(() => document.getElementById('ready').click());
async function begin(a, b) {
  await sleep(1500); await press(b); await sleep(400); await press(a);
  if (!await until(async () => { const [x, y] = [await look(a), await look(b)]; return x.on && y.on && x.id === y.id && x.fin > 60 && y.fin > 60; }, 20000)) throw new Error('the match never began: ' + await both(a, b));
  for (const p of [a, b]) await p.eval(() => __ll.autoBot('normal'));
}
// the settled state of the same tick, on both pages
const agree = async (a, b) => { const h = p => p.eval(() => [...__ll.G.net.myHash]); const x = new Map(await h(a)), y = (await h(b)).filter(([t]) => x.has(t)); return y.length > 0 && y.every(([t, v]) => x.get(t) === v); };
const goesOn = async (a, b, id) => { const x = await look(a), y = await look(b); if (!(x.on && y.on && x.id === id && y.id === id)) return false; await sleep(1500); return (await look(a)).fin > x.fin && (await look(b)).fin > y.fin; };

for (const [who, i] of [['the host', 0], ['the guest', 1]]) test(`lokop: ${who} loses the signal for 6 and for 18 seconds and the match goes on`, { game, players: 2 }, async ({ ps, ok }) => {
  const [a, b] = ps, p = ps[i]; await begin(a, b); const id = (await look(a)).id;
  p.line.cut(); await sleep(6000); p.line.restore(); ok(await until(() => goesOn(a, b, id), 15000), 'after 6 seconds: ' + await both(a, b)); if (!(await look(a)).on) return;
  const t = (await look(a)).cur; await sleep(3000); const d = (await look(a)).cur - t; ok(d > 100 && d < 260, `the match runs at the wrong speed after the gap: ${d} ticks in 3 seconds (180 is right)`);
  p.line.stall(); await sleep(18000); p.line.restore(); ok(await until(() => goesOn(a, b, id), 20000), 'after 18 seconds: ' + await both(a, b)); if (!(await look(a)).on) return;
  ok(await agree(a, b) && !(await look(a)).bad && !(await look(b)).bad, 'the two pages no longer agree: ' + await both(a, b));
});
test('lokop: the missed seconds are not played in fast forward', { game, players: 2 }, async ({ ps: [a, b], ok }) => {
  await begin(a, b); b.line.cut(); await sleep(7000); const was = (await look(a)).cur; b.line.restore();
  if (!ok(await until(async () => (await look(a)).cur > was + 5, 15000), 'the match never went on: ' + await both(a, b))) return;
  const t = (await look(a)).cur; await sleep(2000); const d = (await look(a)).cur - t; ok(d < 200, `${d} ticks went by in 2 seconds (120 is right)`);
});
test('lokop: who is away too long is out, and each side is told the right thing', { game, players: 2 }, async ({ ps: [a, b], ok }) => {
  await begin(a, b); b.line.cut(); ok(await until(async () => !(await look(a)).on, 45000), 'Ann still waits after 45 seconds: ' + await both(a, b)); await until(async () => !(await look(b)).on, 10000);
  ok(/left/i.test((await look(a)).why), 'Ann is told: ' + (await look(a)).why); ok(!/left/i.test((await look(b)).why), 'Ben lost the signal himself, but is told: ' + (await look(b)).why);
  b.line.restore(); await sleep(8000); for (const p of [a, b]) await p.eval(() => { if (__ll.G.scene !== 'lobby') document.querySelector('#over .btn, #over button')?.click(); }); await sleep(1500);
  ok((await look(a)).scene === (await look(b)).scene, 'they are on different screens: ' + await both(a, b));
});
test('lokop: closing the tab ends the match at once for the other', { game, players: 2 }, async ({ ps: [a, b], ok }) => {
  await begin(a, b); await b.leave(); ok(await until(async () => !(await look(a)).on, 4000), 'Ann still waits: ' + JSON.stringify(await look(a)));
});
test('lokop: someone watching is let go when the match is called off, and sees the next one', { game, players: 3 }, async ({ ps: [a, b, c], ok }) => {
  await begin(a, b); ok(await until(async () => (await look(c)).mode === 'spec' && (await look(c)).cur > 60, 15000), 'Cat is not watching: ' + JSON.stringify(await look(c)));
  const t = (await look(c)).cur; await sleep(2000); ok((await look(c)).cur > t, 'what Cat sees stands still'); await b.eval(() => __ll.quitMatch());
  ok(await until(async () => { const x = await look(c); return x.mode !== 'spec' || x.ended; }, 8000), 'Cat still watches a match that is over: ' + JSON.stringify(await look(c)));
});
test('lokop: a long match never needs a message the relay refuses', { game, players: 2 }, async ({ ps: [a, b], ok }) => {
  await begin(a, b); await sleep(45000); const big = await Promise.all([a, b].map(p => p.eval(() => [__lab.big, ((/^[\s\S]*$/.exec((__ll.G.net && __ll.snap && __ll.snap()) || '')) || [''])[0].length])));
  ok(big.every(([n]) => n <= 4096), 'biggest messages: ' + JSON.stringify(big)); ok(!(await look(a)).bad, 'they fell out of step: ' + await both(a, b));
});
