// The Party panel on the Back Room page (party.js): everyone in one party, then all into the same room of a game.
import { test, sleep, until } from '../test.mjs';
import { BR } from '../lab.mjs';
import { GAMES } from '../games.mjs';

const NAMES = ['Ann', 'Ben', 'Cat'];
async function party(lab, n = 3) {
  const ps = [];
  for (let i = 0; i < n; i++) {
    const p = await lab.player({ name: NAMES[i], phone: i === 0 }); await p.ctx.addInitScript(nm => { try { localStorage.setItem('party:name', nm); } catch {} }, NAMES[i]);
    await p.open(`/${BR}/`); await until(() => p.eval(() => !!window.Party), 20000); ps.push(p);
  }
  const code = await ps[0].eval(() => Party.create()); for (const p of ps.slice(1)) await p.eval(c => Party.join(c), code);
  return { ps, code, sizes: () => Promise.all(ps.map(p => p.eval(() => Party.size))), leaders: () => Promise.all(ps.map(p => p.eval(() => (Party.leader || {}).n))) };
}
const inRoom = (p, d) => p.eval(([d, hook]) => { const f = [...document.querySelectorAll('iframe')].find(f => f.src.includes('/' + d + '/')), H = f && f.contentWindow[hook], N = H && (H.Net || H.NET || H.N); return N && (N.refs || N.room) ? String(N.room || N.code || 'yes') : null; }, [d, GAMES[d].hook]);

for (const [d, k] of [['lanternhold', 'lh'], ['bunkfall', 'bf'], ['putterby', 'qg'], ['deepword', 'dw']]) test(`Play together puts three people into one ${GAMES[d].n} room`, { players: 0 }, async ({ lab, ok }) => {
  const { ps, sizes } = await party(lab); if (!ok(await until(async () => (await sizes()).every(n => n === 3), 10000), 'the party never had three people: ' + await sizes())) return;
  await ps[0].eval(k => document.querySelector(`#party [data-g="${k}"]`).click(), k); await sleep(500); await ps[0].eval(() => document.querySelector('#party [data-a="play"]').click());
  const rooms = await until(async () => { const r = await Promise.all(ps.map(p => inRoom(p, d))); return r.every(Boolean) && r; }, 60000, 500);
  ok(rooms, 'not everyone got into the room: ' + JSON.stringify(await Promise.all(ps.map(p => inRoom(p, d))))); if (rooms) ok(new Set(rooms).size === 1, 'different rooms: ' + rooms);
});
test('the party survives its leader locking the phone, and a lost connection', { players: 0 }, async ({ lab, ok }) => {
  const { ps, sizes, leaders } = await party(lab); await until(async () => (await sizes()).every(n => n === 3), 10000);
  await ps[0].lock(40000); ok(await until(async () => (await sizes()).every(n => n === 3) && new Set(await leaders()).size === 1, 20000), `after the lock: ${await sizes()} people, leaders ${await leaders()}`);
  ps[1].line.cut(); await sleep(35000); ps[1].line.restore(); ok(await until(async () => (await sizes()).every(n => n === 3) && new Set(await leaders()).size === 1, 20000), `after the drop: ${await sizes()} people, leaders ${await leaders()}`);
  await ps[0].leave(); ok(await until(async () => (await Promise.all(ps.slice(1).map(p => p.eval(() => Party.size + ' ' + Party.leader.n)))).every(s => s === '2 Ben'), 20000), 'nobody took over when the leader left');
});
