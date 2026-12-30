// Two windows of one game in one room, over the test's own database. Their clocks are moved in turn, a twentieth of a second at a time.
// spec.online: { join(t, room, seat), players: () => how many people this window sees in the room (itself included), then(a, b, both),
//   stays: how many ms a player who left may still be shown (20000), or Infinity where they keep their place on the board }
import { Play } from './play.mjs';
export async function onlineTest(a, browser, site) {
  const S = a.spec, O = S.online, room = O.room || 'testroom', b = new Play(a.game, O.size2 || a.size, S);
  const take = () => { b.why.forEach(w => a.bad('second window: ' + w)); b.why = []; };
  const both = async (ms, until) => { for (let i = 0; i < ms; i += 50) { await a.run(50); if (b.page && !b.page.isClosed()) await b.run(50); if (until && await until()) return true; } return !until; };
  a.both = both;
  try {
    await b.open(browser, site, { db: a.db, seat: 1 });
    const na = await a.eval(() => __clk.now), nb = await b.eval(() => __clk.now); if (na < nb) await a.run(nb - na); else if (nb < na) await b.run(na - nb);
    await O.join(a, room, 0, both); await both(1000); await O.join(b, room, 1, both);
    const see = async (t, n) => (await t.eval(O.players)) === n;
    a.need(await both(12000, async () => await see(a, 2) && await see(b, 2)), `two windows in one room don't see each other (first sees ${await a.eval(O.players)}, second ${await b.eval(O.players)})`);
    if (O.then) await O.then(a, b, both);
    await b.page.close(); take();
    if (O.stays === Infinity) await both(3000); else a.need(await both(O.stays || 20000, () => see(a, 1)), `a player who left is still there (${await a.eval(O.players)} in the room)`);
  } catch (e) { take(); throw e; } finally { take(); await b.close(); }
}
