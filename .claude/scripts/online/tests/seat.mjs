// The last seat in a room, and two people who press Join for it at the same moment.
import { resolve } from 'node:path';
import { test, sleep, until, says, newPlayer, openGame, join } from '../test.mjs';
import { GAMES } from '../games.mjs';
import { roomOf } from '../play.mjs';

const FULL = /full|llen/i;
// Some games keep the Join button on a screen of its own, and the message about a full room is there too: open it as a player does. join() alone presses the button on a hidden screen.
const OPEN = { bunkfall: 'bOnline', fairwild: 'tOnline', drift: 'mNet' };
const showJoin = async p => { const id = OPEN[p.game]; if (id && !await until(() => p.eval(i => { const e = document.getElementById(i); if (!e || !e.offsetWidth) return false; e.click(); return true; }, id), 30000)) throw new Error('no way to the Join screen on ' + p.game); };
// The duels have their own test of this (duels.mjs), and in Lokop anyone past the last seat watches.
for (const [game, g] of Object.entries(GAMES)) if (g.max > 2 && !g.watch && game !== 'boostball') test(`${game}: two people press Join for the last seat at once, and only one of them gets it`, { game, players: 0 }, async ({ lab, code, ok, nodes }) => {
  const crowd = Array.from({ length: g.max - 1 }, (_, i) => { const s = lab.stranger(g.on, roomOf(game, code)), now = Date.now(); s.node = { n: 'P' + i, c: '#ffffff', x: 0, y: 0, z: 0, h: 0, j: now - 60000 + i }; return s; });
  const beat = () => Promise.all(crowd.map(s => s.set('players/' + s.uid, { ...s.node, ts: Date.now() })));
  const ps = []; for (const n of ['Ann', 'Ben']) { const p = await newPlayer(lab, game, { name: n }); await openGame(p, game); await showJoin(p); ps.push(p); }
  await beat(); const timer = setInterval(beat, 2000);
  try {
    for (const p of ps) p.line.slow(300, 0);   // on a line this slow both have counted before either is in
    await Promise.all(ps.map(p => join(p, code, p.name, 12000))); await sleep(5000);
    const inn = p => p.eval(h => { const H = window[h], N = H && (H.Net || H.NET || H.N); return !!(N && ('refs' in N ? N.refs : N.room)); }, g.hook);
    const v = await Promise.all(ps.map(inn)), n = Object.keys(await nodes()).length;
    if (!ok(v[0] !== v[1], `in the room: Ann ${v[0]}, Ben ${v[1]}; ${n} of ${g.max} seats taken`)) return;
    ok(n === g.max, `${n} in a room for ${g.max}`);
    const out = ps[v[0] ? 1 : 0]; ok(await until(async () => (await says(out)).some(t => FULL.test(t)), 4000), 'the other one is not told that the room is full: ' + JSON.stringify(await says(out)));
  } finally { clearInterval(timer); await Promise.all(crowd.map(s => s.close())); }
});

// A full room: whoever is in it keeps their seat over a reload, and a page from before this check still counts as a player.
const inRoom = (p, h) => p.eval(h => { const H = window[h], N = H && (H.Net || H.NET || H.N); return !!(N && ('refs' in N ? N.refs : N.room)); }, h);
async function fillTo(lab, game, code, n) {
  const g = GAMES[game], crowd = Array.from({ length: n }, (_, i) => { const s = lab.stranger(g.on, roomOf(game, code)); s.node = { n: 'P' + i, c: '#ffffff', x: 0, y: 0, z: 0, h: 0, j: Date.now() - 60000 + i }; return s; });
  const beat = () => Promise.all(crowd.map(s => s.set('players/' + s.uid, { ...s.node, ts: Date.now() })));
  await beat(); const timer = setInterval(beat, 2000);
  return () => { clearInterval(timer); return Promise.all(crowd.map(s => s.close())); };
}
for (const game of ['sky-duel', 'kerfuffle']) {
  const g = GAMES[game];
  test(`${game}: a player who reloads in a full room gets their seat back`, { game, players: 0 }, async ({ lab, code, ok, nodes }) => {
    const p = await newPlayer(lab, game, { name: 'Ann' }); await openGame(p, game);
    const empty = await fillTo(lab, game, code, g.max - 1);
    try {
      await join(p, code, 'Ann', 12000); if (!ok(await until(() => inRoom(p, g.hook), 8000), 'the last seat is free, but the page is not let in: ' + JSON.stringify(await says(p)))) return;
      await p.reload(); await openGame(p, game); await join(p, code, 'Ann', 12000);
      ok(await until(() => inRoom(p, g.hook), 8000), 'not let in again after a reload: ' + JSON.stringify(await says(p)));
      const n = Object.keys(await nodes()).length; ok(n === g.max, `${n} in a room for ${g.max}`);
    } finally { await empty(); }
  });
  if (process.env.OLD) for (const roots of [['old', 'new'], ['new', 'old']]) test(`${game}: the last seat beside a page from before (${roots.join(' then ')})`, { game, players: 0 }, async ({ lab, code, ok, nodes }) => {
    const empty = await fillTo(lab, game, code, g.max - 2), ps = [];
    try {
      for (const root of roots) { const p = await newPlayer(lab, game, { name: root, ...(root === 'old' ? { root: resolve(process.env.OLD) } : {}) }); await openGame(p, game); await join(p, code, root, 12000); ok(await until(() => inRoom(p, g.hook), 8000), `the ${root} page is not let in: ` + JSON.stringify(await says(p))); ps.push(p); }
      await sleep(3000); for (const [i, p] of ps.entries()) ok(await inRoom(p, g.hook), `the ${roots[i]} page did not stay in`);
      const n = Object.keys(await nodes()).length; ok(n === g.max, `${n} in a room for ${g.max}`);
    } finally { await empty(); }
  });
}
