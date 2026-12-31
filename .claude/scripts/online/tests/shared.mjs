// The shared fixes: netrelay.js (games on the game relay) and netkeep.js (games straight on Firebase, and the notice).
import { GAMES } from '../games.mjs';
import { test, sleep, until, view, says, newPlayer, openGame, join, roomOf } from '../test.mjs';
import { BR, noRelay } from '../lab.mjs';

// Spire sends only what changes, so a player whose entry was removed used to come back without a name.
for (const [game, on] of [['spire', 'relay'], ['puffer-party', 'Firebase']]) {
  test(`${on}: away for 40 seconds, then back whole, and told about it`, { game, players: 2 }, async ({ ps: [a, b], ok, nodes }) => {
    const was = (await nodes())[b.uid]; b.line.cut(); await sleep(5000);
    ok((await says(b)).some(s => /Connection lost/.test(s)), 'no notice after 5 seconds without a connection: ' + (await says(b)).join(' / '));
    await sleep(35000); ok(!((await nodes())[b.uid]), 'the server never noticed that Ben was gone'); b.line.restore();
    const back = await until(async () => { const v = (await nodes())[b.uid]; return v && v.n === was.n && v.j === was.j && 'x' in v && v; }, 15000, 200);
    ok(back, 'Ben did not come back whole: ' + JSON.stringify((await nodes())[b.uid] || null));
    ok(await until(async () => (await view(a)).who[b.uid] === 'Ben', 5000), 'Ann does not see Ben by name again');
    await sleep(3000); ok(!(await says(b)).some(s => /Connection lost/.test(s)), 'the notice stayed up');
    await b.leave(); ok(await until(async () => !((await nodes())[b.uid]), 8000), 'after coming back and leaving, Ben is still standing there');
  });
  test(`${on}: a dead spot that nothing announces`, { game, players: 2 }, async ({ ps: [a, b], ok, nodes }) => {
    const was = (await nodes())[b.uid]; b.line.stall(); await sleep(50000); b.line.restore();
    ok(await until(async () => { const v = (await nodes())[b.uid]; return v && v.n === was.n && v.j === was.j; }, 25000, 200), 'Ben did not come back whole');
    await sleep(8000); const v = (await nodes())[b.uid]; ok(v && v.n === was.n, 'the old connection took Ben out again'); ok((await view(a)).who[b.uid] === 'Ben', 'Ann does not see Ben');
  });
  test(`${on}: coming back sends the newest state, not every step since`, { game, players: 2 }, async ({ ps: [, b], ok }) => {
    await b.eval(g => { const N = window[g].Net; window.__n = 0; window.__walk = setInterval(() => N.upd({ x: ++window.__n / 100 }), 100); }, game === 'spire' ? '__tw' : '__pf');
    await sleep(2000); b.line.cut(); await sleep(12000); const m = b.line.bytes.up; b.line.restore(); await sleep(4000);
    const kb = (b.line.bytes.up - m) / 1024; ok(kb < 30, `sent ${kb.toFixed(0)} KB in the first 4 seconds back`);
  });
}
test('relay: an entry too big for one message arrives in pieces, and nobody is cut off', { game: 'spire', players: 2, relay: true }, async ({ ps: [a, b], ok, nodes }) => {
  await b.eval(() => { const N = __tw.Net, o = N.base(); for (let i = 0; i < 6; i++) o['big' + i] = 'x'.repeat(1500); window.__drops = 0; const r = Object.values(NetRelay._conns)[0].room; r.onDrop(() => window.__drops++); return N.refs.me.set(o).then(() => 1, e => String(e)); });
  await sleep(3000); const v = (await nodes())[b.uid]; ok(v && v.n === 'Ben' && v.big0 && v.big5 && v.big5.length === 1500, 'it did not all arrive'); ok(!await b.eval(() => window.__drops), 'the relay hung up'); ok((await view(a)).who[b.uid] === 'Ben', 'Ann lost Ben');
  const one = await b.eval(() => __tw.Net.refs.me.update({ huge: 'x'.repeat(9000) }).then(() => 'sent', e => e.message)); await sleep(2000);
  ok(one !== 'sent' && !await b.eval(() => window.__drops), 'one huge field: ' + one); ok(((await nodes())[b.uid] || {}).n === 'Ben', 'Ben was lost with it');
});
for (const game of ['spire', 'puffer-party']) test(`${game}: a phone whose own clock is wrong, on a line that lost the first answers`, { game, players: 1 }, async ({ lab, ps: [a], code, ok }) => {
  const b = await newPlayer(lab, game, { name: 'Ben', phone: true, skew: 90000 }); await b.ctx.addInitScript(() => { const f = self.fetch; self.fetch = (u, o) => /\/time/.test(String(u)) && !self.__clockOk ? Promise.reject(new TypeError('Failed to fetch')) : f(u, o); });
  await openGame(b, game); ok(await join(b, code), 'Ben could not join'); const uid = (await view(b)).uid; await sleep(3000);
  ok((await view(a)).who[uid] === 'Ben', 'Ann does not see Ben'); ok((await view(b)).who[a.uid] === 'Ann', 'Ben does not see Ann'); ok((await view(a)).host === (await view(b)).host || game !== 'spire', 'they disagree about who runs the round');
});
test('relay: closing the tab is leaving, at once', { game: 'slipstream', players: 2 }, async ({ ps: [a, b], ok, nodes }) => {
  await b.leave(); ok(await until(async () => !((await nodes())[b.uid]), 4000, 100), 'still in the room 4 seconds after the tab closed'); ok(await until(async () => !(b.uid in (await view(a)).who), 4000), 'Ann still sees Ben');
});
test('relay: an entry that goes while its player is there is put back', { game: 'spire', players: 2 }, async ({ lab, room, ps: [a, b], ok, nodes }) => {
  const s = lab.stranger('relay', room); await s.remove('players/' + b.uid);
  ok(await until(async () => { const v = (await nodes())[b.uid]; return v && v.n === 'Ben'; }, 5000, 100), 'Ben stayed out'); ok(await until(async () => (await view(a)).who[b.uid] === 'Ben', 5000), 'Ann lost Ben'); await s.close();
});
// Somebody still has the page open from before the fix: the two must go on playing together. (Only the new page drops out
// here. When an old page does, it comes back the old way, until it is reloaded.)
for (const game of ['spire', 'puffer-party', 'glidepuck']) test(`${game}: an old page with a new one that drops out and comes back`, { game, players: 2, roots: ['old', 'new'] }, async ({ ps: [a, b], ok, nodes }) => {
  const both = async () => (await view(a)).who[b.uid] === 'Ben' && (await view(b)).who[a.uid] === 'Ann'; ok(await until(both, 8000), 'they never saw each other');
  b.line.cut(); await sleep(6000); b.line.restore(); ok(await until(both, 15000), 'they no longer see each other after a drop'); b.line.stall(); await sleep(15000); b.line.restore(); await sleep(5000);
  ok(await until(both, 15000), 'they no longer see each other after a dead spot'); await b.leave(); ok(await until(async () => !((await nodes())[b.uid]) && !(b.uid in (await view(a)).who), 12000), 'the old page still shows a player who left');
});
// A wrong code opens an empty room, so whoever typed it is told that nobody else is there. The other games say so in their lobbies.
const ALONE = /Nobody else is here yet/, alone = async p => (await says(p)).some(s => ALONE.test(s));
for (const game of ['spire', 'tumble-trials', 'turbo-trail', 'escapade', 'updraft', 'drop-zone', 'coil', 'slipstream', 'backrooms-1v1', 'shell-crackers', 'blockstorm', 'bunkfall', 'sky-duel', 'hush-pools', 'putterby'])
  test(`${game}: alone behind a code you typed, you are told to check it`, { game, players: 0, relay: game === 'bunkfall' }, async ({ lab, code, ok }) => {
    const come = async (name, c) => { const p = await newPlayer(lab, game, { name }); await openGame(p, game); ok(await join(p, typeof c === 'string' ? c : await p.eval(c)), `${name} could not join: ${(await says(p)).join(' / ')}`); return p; };
    const a = await come('Ann', game !== 'bunkfall' ? '' : () => { document.getElementById('bNewCode').click(); return document.getElementById('iRoom').value; }); /* Bed Battles fills its box in itself */ ok(!await until(() => alone(a), 6000, 200), 'said to somebody who typed no code'); await a.leave();
    const b = await come('Ben', code); ok(await until(() => alone(b), 8000, 200), 'Ben is alone and is not told');
    const c = await come('Cat', code); ok(await until(async () => !await alone(b), 5000, 200), 'still there after Cat came in'); ok(!await until(() => alone(c), 5000, 200), 'said to Cat, who is not alone');
  });
// The code came from the game (its Create button, or a box it fills in itself, also on the next visit): there is nothing to check.
// What to press on the first visit and on the next one ('' is the join button).
for (const [game, first, next] of [['blockstorm', ['btnCreate'], ['']], ['backrooms-1v1', [''], ['']], ['bunkfall', ['bOnline', ''], ['bOnline', '']], ['drop-zone', [''], ['']]])
  test(`${game}: a code you never typed is not called wrong`, { game, players: 0 }, async ({ lab, ok }) => {
    const p = await newPlayer(lab, game, { name: 'Ann' });
    const go = async (when, press) => {
      await openGame(p, game);
      await p.eval(([name, ids]) => { const e = document.getElementById(name); if (e) { e.value = 'Ann'; e.dispatchEvent(new Event('input', { bubbles: true })); } ids.forEach(i => document.getElementById(i).click()); }, [p.ids.name, press.map(b => b || p.ids.join)]);
      ok(await until(async () => (await view(p)).in, 25000), `${when}: no room: ` + (await says(p)).join(' / '));
      ok(!await until(() => alone(p), 7000, 200), `${when}: told to check a code that nobody typed`);
    };
    await go('first visit', first); await p.reload(); await go('next visit', next);
  });
// Its menu loads Firebase by itself to count the public lobbies, so somebody quick (or on a slow signal) presses Join in the middle of that.
test('blockstorm: Join pressed while the menu is still loading loads the game server once', { game: 'blockstorm', players: 0 }, async ({ lab, ok }) => {
  const p = await newPlayer(lab, 'blockstorm', { name: 'Ann' }); p.line.libs = 1000; await openGame(p, 'blockstorm');
  ok(await join(p, 'QUICK7', 'Ann'), 'no room: ' + (await says(p)).join(' / '));
  const n = await p.eval(() => [...document.scripts].filter(s => /app-compat/.test(s.src)).length); ok(n === 1, `Firebase was loaded ${n} times`);
});
// Firebase allows a limited number of connections at once for the whole site, so a page keeps one only while it is using it:
// saving play time (stats.js) must not leave one open, and the next save and the leaderboards must still get through.
const fbLines = p => { const open = new Set(); p.ctx.on('page', g => g.on('websocket', w => { if (/\.ws\?/.test(w.url())) { open.add(w); w.on('close', () => open.delete(w)); } })); return open; };
const saveTime = (p, game, sec) => p.eval(([g, s]) => { const o = __lbs.load(); o.un[g] = (o.un[g] || 0) + s; localStorage.setItem('lbs:v2', JSON.stringify(o)); return __lbs.publish(); }, [game, sec]);
const saved = async (lab, game) => Object.values(await lab.db('GET', 'rooms/lb-all/players') || {}).some(v => JSON.stringify(v).includes(`"${game}"`)) && JSON.stringify(await lab.db('GET', 'rooms/lb-all/players'));
test('2048: saving play time does not leave a database connection open', { players: 0 }, async ({ lab, ok }) => {
  const p = await lab.player({ name: 'Ann' }), open = fbLines(p); await p.open(`/${BR}/2048/`); await until(() => p.eval(() => !!window.__lbs), 20000);
  ok(await saveTime(p, '2048', 65), 'the time was not saved'); const one = await saved(lab, '2048'); ok(one, 'the time is not in the database'); ok(await until(() => !open.size, 12000), 'the connection is still open 12 seconds after the save');
  ok(await saveTime(p, '2048', 70), 'the second save did not go through'); ok(await saved(lab, '2048') !== one, 'the second save is not in the database'); ok(await until(() => !open.size, 12000), 'still open after the second save');
  await p.eval(() => __lbs.setLend(8000)); const read = () => p.eval(async () => { const c = await BackRoomStats.conn(); return !!(await c.db.ref('rooms/lb-all/players').once('value')).val(); });
  ok(await read(), 'the leaderboards could not be read'); await sleep(6000); ok(open.size === 1, 'closed while it was lent out'); ok(await until(() => !open.size, 12000), 'still open after the leaderboards were read'); ok(await read(), 'the leaderboards could not be read again');
});
test('spire: saving play time during a match does not leave a database connection open, and the match goes on', { game: 'spire', players: 0, relay: true }, async ({ lab, code, ok }) => {
  const p = await newPlayer(lab, 'spire', { name: 'Ann' }), open = fbLines(p), b = await newPlayer(lab, 'spire', { name: 'Ben' }); for (const q of [p, b]) { await openGame(q, 'spire'); ok(await join(q, code), 'could not join'); } p.uid = await p.eval(() => __tw.Net.uid); b.uid = await b.eval(() => __tw.Net.uid);
  ok(await saveTime(p, 'spire', 65), 'the time was not saved'); const one = await saved(lab, 'spire'); ok(one, 'the time is not in the database'); ok(await until(() => !open.size, 35000), 'the connection is still open 35 seconds after the save');
  ok(await saveTime(p, 'spire', 70), 'the second save did not go through'); ok(await saved(lab, 'spire') !== one, 'the second save is not in the database'); ok((await view(p)).who[b.uid] === 'Ben' && (await view(b)).who[p.uid] === 'Ann', 'they no longer see each other');
  p.line.stall(); const late = saveTime(p, 'spire', 80); await sleep(24000); p.line.restore(); ok(await late, 'a save made in a dead spot never went through'); ok(await until(() => !open.size, 60000), 'the connection stayed open after the dead spot');
});
// A hit or a serve is in the room for five seconds. The page that sent it can be gone before it takes it away again.
for (const [game, send] of [['kerfuffle', 'KERFUFFLE.Net.send'], ['sandspike', '__ss.send']]) test(`${game}: a page that goes right after an event leaves nothing in the room`, { game, players: 2 }, async ({ lab, ps: [a, b], room, ok, nodes }) => {
  const events = async () => Object.keys((await lab.db('GET', `rooms/${room}/events`)).v || {}).length, say = p => p.eval(f => new Function(`${f}({ type: 'zz' })`)(), send);
  await say(a); ok(await until(async () => await events() === 1, 3000), 'the event never arrived'); ok(await until(async () => !await events(), 9000), 'still there after nine seconds, with the page open');
  await say(b); ok(await until(async () => await events() === 1, 3000), 'the second event never arrived'); b.line.cut(); await b.page.goto('about:blank'); ok(await until(async () => !await events(), 20000), 'left behind for good'); ok(await until(async () => !(await nodes())[b.uid], 20000), 'Ben is still in the room');
});
// The relay's off switch (netrelay-config.js with no address): those games are then straight on Firebase, and netkeep.js looks after them there too.
// Rimshot loads netkeep.js before netrelay.js, the others after it.
for (const game of ['putterby', 'spire', 'rimshot']) test(`${game}: with the relay switched off, a player who drops comes back whole and is gone after closing`, { players: 0 }, async ({ lab, code, ok }) => {
  const g = GAMES[game], room = roomOf(game, code), seats = async () => (await lab.db('GET', `rooms/${room}/players`)).v || {}, keys = v => Object.keys(v || {}).sort().join(' ');
  const patch = { [`/${BR}/netrelay-config.js`]: noRelay, ...(g.patch && { [`/${BR}/${game}/`]: g.patch }) };
  let b; for (const name of ['Ann', 'Ben']) { b = await lab.player({ name, patch }); await openGame(b, game); ok(await join(b, code, name), name + ' could not get in'); }
  await sleep(2500); const all = await seats(), id = Object.keys(all).find(k => all[k].n === 'Ben'), was = keys(all[id]);
  ok(id, 'Ben has no seat on Firebase'); b.line.cut(); ok(await until(async () => !(await seats())[id], 90000, 1000), 'the server never noticed that Ben was gone');
  await sleep(4000); b.line.restore(); ok(await until(async () => keys((await seats())[id]) === was, 20000, 500), 'came back as: ' + keys((await seats())[id]) + ' instead of ' + was);
  await b.leave(); ok(await until(async () => !(await seats())[id], 20000, 500), 'left behind for good');
});
// The games straight on Firebase: back in the menu after a match, the page needs no connection. The free plan has a hundred for the whole site.
for (const game of ['sandspike', 'showdown', 'tread-duel', 'fairwild']) test(`${game}: the connection closes after leaving the room, and opens again for a save and for the next room`, { game, players: 0 }, async ({ lab, code, ok }) => {
  const a = await newPlayer(lab, game, { name: 'Ann' }), b = await newPlayer(lab, game, { name: 'Ben' }), open = fbLines(b), others = fbLines(a);
  for (const q of [a, b]) { await openGame(q, game); ok(await join(q, code), 'could not join'); }
  const seen = async () => [(await view(a)).who, (await view(b)).who], both = async () => { const [x, y] = await seen(); return Object.values(x).includes('Ben') && Object.values(y).includes('Ann'); };
  ok(await until(both, 15000), 'they do not see each other: ' + JSON.stringify(await seen())); await sleep(25000); ok(open.size === 1 && await both(), 'the connection of somebody in a room was closed');
  await b.eval(h => { const H = window[h]; H.menu ? H.menu() : (H.Net || H.NET || H.N).leave(); }, GAMES[game].hook); ok(await until(() => !open.size, 32000), 'still open 32 seconds after leaving'); ok(others.size === 1, 'Ann, still in the room, lost her connection too');
  ok(await saveTime(b, game, 65), 'the time was not saved'); ok(await saved(lab, game), 'the time is not in the database'); ok(await until(() => !open.size, 32000), 'still open after the save');
  ok(await join(b, code), 'Ben could not come back in'); ok(await until(both, 15000), 'they do not see each other after Ben came back'); await sleep(22000); ok(open.size === 1 && await both(), 'closed although Ben is in a room again');
});
