// Tumble Trials
import { onlineTest } from '../lib/online.mjs';
const lv = (t, id) => t.eval(id => __ko.LEVELS.findIndex(l => l.id === id), id);
// a show with these rounds ([round, how many go on], ...), and a short wait before GO
const show = async (t, ...rounds) => {
  const plan = []; for (const [id, q] of rounds) plan.push({ lv: await lv(t, id), q });
  await t.eval(plan => { const rs = __ko.newShow({ set: { mx: 16, len: 1, bots: 1, col: 1 } }); for (const p of plan) p.kind = __ko.LEVELS[p.lv].kind; Object.assign(rs, { plan, lv: plan[0].lv, qn: plan[0].q, go: __ko.now() + 600 }); __ko.setRS(rs); }, plan);
  await t.needs(() => __ko.roundT() > 0.1, 3000, 'the round did not start');
};
const run = async (t, ms) => { if (t.touch) { const [x, y] = await t.mid('#stick'); await t.drag(x, y, x, y - 45, ms); } else await t.key('w', ms); };
// stand in front of the finish line, facing it
const atLine = t => t.eval(() => { const z = __ko.World.zones.find(z => z.type === 'fin'), b = __ko.me.b; b.pos.set((z.min[0] + z.max[0]) / 2, z.min[1] + 2.1, z.max[2] + 2); b.vel.set(0, 0, 0); __ko.camYaw = 0; });
const drop = (t, who) => t.eval(who => { for (const e of __ko.ents.values()) if (who === 'bots' ? !e.isMe : e.isMe) { e.b.pos.set(60, __ko.L.kill + 1, 60); e.b.vel.set(0, 0, 0); } }, who);
const stats = t => t.eval(() => JSON.parse(localStorage['tumble-stats'] || '{}'));
const podium = async (t, words) => { await t.needs(() => !document.querySelector('#podium').hidden, 9000, words); await t.run(50); return t.eval(() => __ko.G.rs.win.map(i => __ko.G.rs.ro[i])); };
const CROWN = 'in Crown Dash the first to touch the crown wins, and when the time is up whoever got furthest', HEX = 'a honeycomb tile falls away a second after you step on it, and below the last floor the crown goes to the other one', LAST = 'a survival sends on everyone still up when the time runs out, or ends once few enough are left', LOOK = 'your look, your name and the practice round you picked are kept, and your bean wears them';
const LEDGE = 'computer players spread out along the ledge on Springboard Skyway';
const COLOUR = 'in Colour Call the floor drops away except the colour that was called, and comes back', BEAMS = 'on Whirlwind Dish the low beam has to be jumped, and the high one passes over whoever stands', PLAN = 'every round of a show knocks somebody out, and the next show has other rounds', HOST = 'the show goes on to its end when the host leaves in the middle of a race';
const ROOM = {
  join: async (t, room, seat) => { await t.page.fill('#name', 'Tester' + seat); await t.page.fill('#room', room); await t.press('#joinRoom'); await t.needs(() => __ko.G.mode === 'online' && __ko.Net.refs && __ko.Net.loaded, 8000, 'could not get into the room: ' + await t.text('#netMsg')); },
  players: () => 1 + [...__ko.Net.others.keys()].filter(k => __ko.Net.live(k)).length,
};
// a practice round, just begun
const practice = async (t, id) => { await t.page.selectOption('#pracMap', String(await lv(t, id))); await t.press('#practice'); await t.needs(id => __ko.G.mode === 'practice' && __ko.L.def.id === id && __ko.roundT() > 0.1, 8000, 'the practice round did not start', id); };

export default {
  ready: () => window.__ko && __ko.L,
  start: async t => { await t.press('#solo'); t.need(await t.eval(() => __ko.ents.size) === 16, 'a solo show is 16 contestants'); await show(t, ['whirl', 12], ['dish', 8], ['spin', 1]); },
  playing: () => __ko.G.mode === 'solo' && !__ko.G.paused && __ko.me && __ko.G.rs.ph === 'round' && __ko.roundT() > 0,
  now: () => [__ko.roundT().toFixed(1), ...__ko.me.b.pos.toArray().map(v => v.toFixed(1))],
  play: async t => { await run(t, 900); if (t.touch) await t.press('#tJump'); else await t.key(' ', 60); await run(t, 700); },
  pause: t => (t.touch ? t.press('#tMenu') : t.key('Escape')), paused: () => __ko.G.paused, resume: t => t.press('#resume'),
  more: t => run(t, 500),
  // win a final, then Rematch
  restart: async t => { await show(t, ['spin', 1]); await drop(t, 'bots'); await t.needs(() => !document.querySelector('#podium').hidden, 9000, 'no podium after the final'); await t.fits('the podium'); await t.press('#rematch'); await t.run(300); await t.eval(() => { __ko.G.rs.go = __ko.now() + 300; }); },
  fresh: () => __ko.G.rs.rn === 0 && __ko.roundT() < 1 && __ko.G.rs.pl.length === 16,
  saves: ['tumble-stats'], saved: () => [JSON.parse(localStorage['tumble-stats'] || '{}'), document.querySelector('#stW').textContent],

  rules: {
    'over the line in time goes through, and counts': async t => {
      await t.press('#solo'); await show(t, ['whirl', 2], ['spin', 1]); await atLine(t); await run(t, 700); await t.needs(() => __ko.G.rs.q.length, 2000, 'crossing the line did nothing');
      t.same(await t.eval(() => __ko.G.rs.ro[__ko.G.rs.q[0]]), 'me', 'the first one through'); t.check((await t.text('#banner')).includes('QUALIFIED'), `the banner says “${await t.text('#banner')}”`); const s = await stats(t); t.same([s.q, s.w], [1, 0], 'rounds you qualified from, and crowns');
    },
    'too late in a race is out, and the show goes on without you': async t => {
      await t.press('#solo'); await show(t, ['whirl', 8], ['spin', 1]); await t.eval(() => { for (const e of __ko.ents.values()) if (!e.isMe) e.b.pos.z -= 30; __ko.G.vt += 149600; }); await t.needs(() => __ko.G.rs.ph === 'results', 3000, 'the race did not end when its time was up');
      t.same(await t.eval(() => [__ko.G.rs.q.length, __ko.G.rs.x.includes(__ko.G.rs.ro.indexOf('me'))]), [8, true], 'how many go through, and you are out'); await t.needs(() => !document.querySelector('#results').hidden, 4000, 'no results after the race'); t.same(await t.eval(() => document.querySelector('#results').dataset.stamp), 'KNOCKED OUT', 'the stamp on the results');
      await t.needs(() => __ko.G.rs.rn === 1 && __ko.G.rs.ph === 'round', 9000, 'the next round never came'); t.same(await t.eval(() => [__ko.ents.size, !!__ko.me]), [8, false], 'who is in the final'); t.same((await stats(t)).q, 0, 'rounds you qualified from');
    },
    'the slime sends you back to the last checkpoint in a race': async t => {
      await t.press('#solo'); await show(t, ['whirl', 12], ['spin', 1]); const z = await t.eval(() => { const z = __ko.World.zones.find(z => z.type === 'cp' && z.idx === 1), s = z.spawns[0]; __ko.me.b.pos.set(s[0], s[1] + 0.1, s[2]); return s[2]; }); await t.run(100); t.same(await t.eval(() => __ko.me.cp), 1, 'the checkpoint');
      await t.eval(() => { __ko.me.b.pos.set(40, __ko.L.kill + 1, 40); }); await t.needs(() => __ko.me.hidden, 1500, 'the slime did nothing'); await t.needs(() => !__ko.me.hidden, 3000, 'it never came back from the slime');
      const at = await t.eval(() => __ko.me.b.pos.z); t.check(Math.abs(at - z) < 6, `came back at ${at.toFixed(1)}, the checkpoint is at ${z}`); t.check(await t.eval(() => !__ko.me.out), 'the slime knocked you out of a race');
    },
    'the slime ends a survival for you': async t => {
      await t.press('#solo'); await show(t, ['dish', 8], ['spin', 1]); await drop(t, 'me'); await t.needs(() => __ko.G.rs.x.length, 2000, 'falling did not count'); t.same(await t.eval(() => [__ko.G.rs.ro[__ko.G.rs.x[0]], __ko.me.out, __ko.me.hidden]), ['me', true, true], 'who is out'); await t.run(1500); t.check(await t.eval(() => __ko.me.hidden), 'you came back after being knocked out');
    },
    'the last one standing wins the crown, and it is kept': async t => {
      await t.press('#solo'); await show(t, ['spin', 1]); await drop(t, 'bots'); await t.needs(() => !document.querySelector('#podium').hidden, 9000, 'no podium after the final'); t.same(await t.text('#podTitle'), 'You win the crown!', 'the podium');
      const s = await stats(t); t.same([s.g, s.w], [1, 1], 'shows and crowns saved'); await t.load(true); t.same([await t.text('#stG'), await t.text('#stW')], ['1', '1'], 'shows and crowns on the menu after opening the game again');
    },
    'practice keeps the best time': async t => { // (the next go comes 3.6 s after the line, and its GO 3.4 s later)
      const go = async late => { await t.needs(() => __ko.G.mode === 'practice' && !__ko.me.fin && __ko.roundT() > 0.1, 8000, 'the practice round did not start'); await t.eval(late => { __ko.G.vt += late * 1000; }, late); await t.run(100); await atLine(t); await run(t, 700); await t.needs(() => __ko.me.fin, 1500, 'crossing the line did nothing'); return t.eval(() => +localStorage['tumble-best-whirl']); };
      await t.press('#practice'); const a = await go(20); t.check(a > 20000 && a < 22000, `about 20.5 seconds, saved as ${a}`); t.same([await go(40), await go(5) < a], [a, true], 'the best after a slower run, and after a faster one');
    },
    [CROWN]: async t => {
      // on the spot under the crown: `low` once it is within reach, else while it is right up
      const under = (who, low) => t.needs(([who, low]) => { const L = __ko.L, z = __ko.World.zones.find(z => z.type === 'fin'), e = __ko.ents.get(who), y = z.max[1] - 0.95, all = Array.from({ length: 80 }, (_, i) => L.crownY(i / 10)), bottom = Math.min(...all); if (low ? y > bottom + 0.3 : y < Math.max(...all) - 0.3) return false; e.b.pos.set((z.min[0] + z.max[0]) / 2, bottom - 1.05, (z.min[2] + z.max[2]) / 2); e.b.vel.set(0, 0, 0); return true; }, 8000, 'the crown never comes down', [who, low]);
      await t.press('#solo'); await show(t, ['crown', 1]); await under('me', false); await t.run(500); t.same(await t.eval(() => __ko.G.rs.q.length), 0, 'winners while the crown is out of reach'); await t.needs(() => __ko.G.rs.q.length, 5000, 'touching the crown did nothing'); t.same(await podium(t, 'no podium after the crown was touched'), ['me'], 'who won with the crown');
      await show(t, ['crown', 1]); await under('b3', true); t.same(await podium(t, 'no podium after a bot touched the crown'), ['b3'], 'who won when a bot was first'); let s = await stats(t); t.same([s.g, s.w], [2, 1], 'shows and crowns after one won and one lost');
      await show(t, ['crown', 1]); await t.eval(() => { const z = __ko.World.zones.find(z => z.type === 'cp' && z.idx === 2), p = z.spawns[0]; __ko.me.b.pos.set(p[0], p[1] + 0.1, p[2]); __ko.me.b.vel.set(0, 0, 0); __ko.G.vt += (__ko.L.def.time - __ko.roundT()) * 1000 - 300; }); t.same(await podium(t, 'no podium when the time was up'), ['me'], 'who won when the time was up'); s = await stats(t); t.same([s.g, s.w], [3, 2], 'shows and crowns after the third');
    },
    [HEX]: async t => {
      // you on the tile in the middle of the top floor, one bot on the far edge, and the others gone
      await t.press('#solo'); await show(t, ['hex', 1]); await t.eval(() => { const top = __ko.L.tiles.filter(q => q.li === 0), far = q => Math.hypot(q.x, q.z), put = (e, q) => { e.b.pos.set(q.x, q.y + 0.05, q.z); e.b.vel.set(0, 0, 0); }; top.sort((a, b) => far(a) - far(b)); window.__tile = top[0]; for (const [id, e] of __ko.ents) if (id === 'me') put(e, top[0]); else if (id === 'b0') { put(e, top[top.length - 1]); e.ai = null; } else { e.b.pos.set(60, __ko.L.kill + 1, 60); e.b.vel.set(0, 0, 0); } });
      const y = () => t.eval(() => __ko.me.b.pos.y); await t.run(600); t.check(await y() > -0.2 && await t.eval(() => !__tile.gone && __tile.touch < 1e9), `the tile did not light up under you or did not hold: you are at ${(await y()).toFixed(1)}`); await t.needs(() => __tile.gone, 900, 'the tile never fell'); await t.needs(() => __ko.me.b.pos.y < -5 && __ko.me.b.onGround, 2500, 'you did not land on the floor below'); t.check(Math.abs(await y() + 7.5) < 0.5 && await t.eval(() => !__ko.me.out), `after the first floor you are at ${(await y()).toFixed(1)}, or out already`);
      await t.eval(() => { const low = Math.min(...__ko.L.tiles.map(q => q.y)); __ko.me.b.pos.y = low - 2; }); await t.needs(() => __ko.me.out, 3000, 'below the last floor nothing happened'); t.same(await podium(t, 'no podium with one left'), ['b0'], 'who won'); const s = await stats(t); t.same([s.g, s.w], [1, 0], 'shows and crowns after losing a final');
    },
    [LAST]: async t => {
      const over = () => t.needs(() => __ko.G.rs.ph === 'results', 1500, 'the round did not end'), thru = () => t.eval(() => __ko.G.rs.q.map(i => __ko.G.rs.ro[i])), down = l => t.eval(l => { for (const id of l) { const b = __ko.ents.get(id).b; b.pos.set(60, __ko.L.kill + 1, 60); b.vel.set(0, 0, 0); } }, l), bots = (a, b) => Array.from({ length: b - a }, (_, i) => 'b' + (a + i));
      await t.press('#solo'); await show(t, ['dish', 3], ['spin', 1]); await down(bots(0, 5)); await t.run(200); t.same(await t.eval(() => __ko.G.rs.ph), 'round', 'the round with eleven left'); await t.eval(() => { __ko.G.vt += (__ko.L.def.time - __ko.roundT()) * 1000 - 200; }); await over(); t.same([(await thru()).sort(), await t.eval(() => __ko.G.rs.win)], [[...bots(5, 15), 'me'].sort(), []], 'who goes through when the time is up, and a winner already');
      await t.needs(() => !document.querySelector('#results').hidden, 4000, 'no results'); t.same([await t.eval(() => [document.querySelector('#results').dataset.stamp, document.querySelectorAll('#resList .q').length, document.querySelectorAll('#resList .x').length]), (await stats(t)).q], [['QUALIFIED', 11, 5], 1], 'the stamp, the two lists, and rounds you got through');
      await show(t, ['dish', 3], ['spin', 1]); await down(bots(0, 13)); await over(); t.same((await thru()).sort(), ['b13', 'b14', 'me'], 'who goes through once only three are left'); await show(t, ['dish', 3], ['spin', 1]); await down(bots(0, 12)); await t.run(300); t.same(await t.eval(() => __ko.G.rs.ph), 'round', 'the round with four left'); await down([...bots(12, 15), 'me']); await over(); const q = await thru(); t.check(q.length === 3 && q.every(id => ['b12', 'b13', 'b14', 'me'].includes(id)), 'when the last four fell together these went through: ' + q);
    },
    [LOOK]: async t => {
      const on = () => t.eval(() => ['colors', 'faceSeg', 'patSeg', 'pcolors'].map(id => [...document.getElementById(id).children].findIndex(b => b.getAttribute('aria-pressed') === 'true'))), go = async () => { await t.press('#practice'); await t.needs(() => __ko.G.mode === 'practice' && __ko.me, 3000, 'practice did not start'); return t.eval(() => [__ko.L.def.id, __ko.me.look, __ko.me.name]); };
      const at = await on(), want = at.map((i, k) => (i + 1 + k) % 5); for (const [k, id] of ['colors', 'faceSeg', 'patSeg', 'pcolors'].entries()) await t.press(`#${id} button:nth-child(${want[k] + 1})`); await t.page.fill('#name', 'Wobbly'); await t.page.selectOption('#pracMap', String(await lv(t, 'gates'))); t.same(await on(), want, 'the look picked'); const a = await go(); t.same([a[0], a[1].f, a[1].p, a[2]], ['gates', want[1], want[2], 'Wobbly'], 'the round, and the face, pattern and name of your bean');
      t.same([a[1].c, a[1].pc], await t.eval(w => ['colors', 'pcolors'].map((id, k) => document.getElementById(id).children[w[k * 3]].getAttribute('aria-label')), want), 'the colours of your bean'); await t.load(true); t.same([await on(), await t.eval(() => document.querySelector('#name').value)], [want, 'Wobbly'], 'the look and the name after opening the game again'); t.same(await go(), a, 'the round and your bean after opening the game again');
    },
    [LEDGE]: async t => {
      // two bots side by side behind the ledge, one that keeps left and one that keeps right: where is each when it reaches the edge?
      await t.press('#solo'); await show(t, ['spring', 12], ['spin', 1]);
      await t.eval(() => { window.__at = {}; ['b1', 'b2'].forEach((id, i) => { const e = __ko.ents.get(id), s = i ? 1 : -1; e.b.pos.set(s * 0.6, 3.6, -19); e.b.vel.set(0, 0, 0); e.cp = 1; Object.assign(e.ai, { node: 5, off: s, stuck: 0, best: 1e9 }); }); });
      await t.needs(() => { for (const id of ['b1', 'b2']) { const e = __ko.ents.get(id); if (!(id in __at) && e.b.pos.z < -23.5) __at[id] = e.b.pos.x; } return Object.keys(__at).length === 2; }, 5000, 'the two bots never reached the edge');
      const [a, b] = await t.eval(() => [__at.b1, __at.b2]); t.check(a < -1.7 && b > 1.7, `at the edge they stand at ${a.toFixed(1)} and ${b.toFixed(1)}, not to either side`);
    },
    [COLOUR]: async t => {
      await practice(t, 'colour'); const at = s => t.needs(s => __ko.roundT() >= s, 9000, 'the round stands still', s), rounds = await t.eval(() => __ko.L.rounds.slice(0, 2).map(r => ({ call: r.call, drop: r.drop })));
      // on the tile nearest to the middle that has the colour of call k, or that has another one
      const stand = (k, right) => t.eval(([k, right]) => { const r = __ko.L.rounds[k], q = __ko.L.tiles.filter(q => (r.map[q.i] === r.col) === right).sort((a, b) => Math.hypot(a.x, a.z) - Math.hypot(b.x, b.z))[0]; __ko.me.b.pos.set(q.x, 0.05, q.z); __ko.me.b.vel.set(0, 0, 0); }, [k, right]);
      const floor = () => t.eval(() => [__ko.L.tiles.filter(q => q.col.active).length, !__ko.me.hidden && __ko.me.b.onGround && __ko.me.b.pos.y > -0.1]), all = await t.eval(() => __ko.L.tiles.length), some = await t.eval(() => __ko.L.rounds[0].map.filter(c => c === __ko.L.rounds[0].col).length); t.check(some < all / 2, `${some} of ${all} tiles have the colour of the first call`);
      await stand(0, true); await at(rounds[0].call + 0.1); t.check(await t.eval(() => document.querySelector('#banner').classList.contains('call')) && await t.seen('#banner b'), 'nothing says which colour was called'); await at(rounds[0].call + 1); t.same(await floor(), [all, true], 'tiles, and whether you stand, a second after the call'); await at(rounds[0].drop + 0.8); t.same(await floor(), [some, true], 'tiles, and whether you stand on the right colour, when the others are gone'); await at(rounds[0].drop + 2.4); t.same(await floor(), [all, true], 'tiles, and whether you stand, when the floor is back');
      await stand(1, false); await at(rounds[1].drop - 0.1); t.same(await floor(), [all, true], 'tiles, and whether you stand on another colour, just before the second drop'); await t.needs(() => __ko.me.hidden, 2500, 'on another colour than the one that was called nothing happened to you');
    },
    [BEAMS]: async t => {
      // a round of its own for each: you stand 6 m from the middle, put there half a second before this beam comes by and with the other one far off; how far it moves you
      const pass = async (low, jump) => {
        await t.eval(() => { __ko.startPractice(__ko.L.idx); }); await t.needs(() => __ko.roundT() > 2.4, 8000, 'the round stands still');
        const wait = await t.eval(low => {
          const L = __ko.L, now = __ko.roundT(), me = L.beams.find(b => b.low === low), other = L.beams.find(b => b.low !== low), off = (s, a) => { const d = (((other.fn(s) - a) % Math.PI) + Math.PI) % Math.PI; return Math.min(d, Math.PI - d); };
          for (let w = 0.8; w < 9; w += 0.05) { const a = me.fn(now + w); let free = true; for (let s = now + w - 0.5; s < now + w + 0.6; s += 0.05) if (off(s, a) < 0.35) free = false; if (free) { window.__spot = [Math.cos(a) * 6, 0.05, -Math.sin(a) * 6]; return w; } } return 0;
        }, low); t.need(wait, 'the two beams are never apart'); await t.run((wait - 0.5) * 1000); await t.eval(() => { __ko.placeAt(__ko.me, __spot, 0); __ko.me.b.hitCd = 0; });
        await t.run(140); if (jump) await t.page.keyboard.press(' '); await t.run(860); return t.eval(() => Math.hypot(__ko.me.b.pos.x - __spot[0], __ko.me.b.pos.z - __spot[2]));
      };
      await practice(t, 'dish'); const m = {}; for (const [k, low, jump] of [['lowStand', true, false], ['lowJump', true, true], ['highStand', false, false], ['highJump', false, true]]) m[k] = await pass(low, jump); t.log.push(JSON.stringify(m));
      t.check(m.lowStand > 1, `the low beam moved you only ${m.lowStand.toFixed(2)} m`); t.check(m.lowJump < 0.5, `the low beam moved you ${m.lowJump.toFixed(2)} m, though you jumped`); t.check(m.highStand < 0.5, `the high beam moved you ${m.highStand.toFixed(2)} m, though you stood still`); t.check(m.highJump > 1, `the high beam moved you only ${m.highJump.toFixed(2)} m when you jumped into it`);
    },
    [PLAN]: async t => {
      for (const [len, before] of [[0, 2], [1, 3], [2, 4]]) {
        const shows = await t.eval(len => Array.from({ length: 40 }, () => { const rs = __ko.newShow({ set: { mx: 16, len, bots: 1, col: 1 } }); return { n: rs.ro.length, plan: rs.plan.map(p => ({ ...p, is: __ko.LEVELS[p.lv].kind })) }; }), len), bad = new Set(), words = ['Short', 'Normal', 'Long'][len];
        shows.forEach(({ n, plan }, i) => {
          const kinds = plan.map(p => p.kind).join(' '), q = [n, ...plan.map(p => p.q)], last = i ? shows[i - 1].plan.map(p => p.lv) : [];
          if (plan.length !== before + 1) bad.add(`${plan.length} rounds`); if (q.some((v, k) => k && v >= q[k - 1])) bad.add('nobody goes in a round: ' + q.join(' ')); if (q.at(-1) !== 1 || q.at(-2) < 2) bad.add('who reaches the final, and who wins it: ' + q.slice(-2).join(' ')); if (plan.some(p => p.kind !== p.is) || kinds.indexOf('final') !== kinds.length - 5) bad.add('the kinds of round: ' + kinds); if (!/race/.test(kinds) || !/survival/.test(kinds)) bad.add('only one kind of round: ' + kinds);
          if (new Set(plan.map(p => p.lv)).size !== plan.length) bad.add('the same round twice in one show'); if (plan.some(p => last.includes(p.lv) && (p.kind !== 'survival' || len < 2))) bad.add('a round of the show before');   // (there are too few survivals for two Long shows in a row)
        });
        t.same([...bad], [], `what is wrong with 40 ${words} shows`); t.check(new Set(shows.map(s => s.plan.map(p => p.kind[0] + p.q).join())).size > 10, `40 ${words} shows are all alike`);
      }
      await t.press('#solo'); await t.needs(() => !document.querySelector('#intro').hidden, 3000, 'nothing says what comes first'); const rs = await t.eval(() => ({ rounds: __ko.G.rs.plan.length, n: __ko.G.rs.pl.length, plan: __ko.G.rs.plan.map(p => p.kind), q: __ko.G.rs.qn }));
      t.same([await t.eval(() => [...document.querySelectorAll('#introPlan span')].map(e => e.textContent.toLowerCase())), (await t.text('#introNo')).match(/\d+/g).map(Number), (await t.text('#introQ')).match(/\d+/g).map(Number)], [rs.plan, [1, rs.rounds], [rs.q, rs.n]], 'the rounds on the card, which one this is, and how many of how many go on');
    },
    [HOST]: { spec: { online: { ...ROOM, then: async (a, b, both) => {
      const rs = t => t.eval(() => ({ ph: __ko.G.rs.ph, rn: __ko.G.rs.rn, id: __ko.G.rs.id, rounds: __ko.G.rs.plan.length })); a.need(await both(5000, () => a.eval(() => __ko.G.host)), 'the first player is not the host'); await a.press('#setLen [data-v="0"]'); await a.press('#startShow'); a.need(await both(4000, async () => (await rs(a)).ph === 'round' && (await rs(b)).ph === 'round'), 'the show did not start in both windows'); a.same((await rs(b)).rounds, 3, 'rounds in the second window after the host picked Short');
      // a race and a final, with a short wait before GO
      await a.eval(plan => { const n = __ko.newShow(__ko.G.rs); for (const p of plan) p.kind = __ko.LEVELS[p.lv].kind; __ko.setRS(Object.assign(n, { plan, lv: plan[0].lv, qn: plan[0].q, go: __ko.now() + 1500 })); }, [{ lv: await lv(a, 'whirl'), q: 6 }, { lv: await lv(a, 'spin'), q: 1 }]); const show = await rs(a);
      a.need(await both(8000, () => b.eval(id => __ko.G.rs.id === id && __ko.roundT() > 4, show.id)), 'the race did not start in the second window'); const bots = () => b.eval(() => Object.fromEntries([...__ko.ents.values()].filter(e => e.bot).map(e => [e.id, e.b.pos.z]))), before = await bots(); a.same(Object.keys(before).length, 14, 'computer players in the second window');
      // the host leaves (from here on only the second window's time goes on)
      await a.key('Escape'); await a.press('#leave'); await b.run(4000); const after = await bots(), ran = Object.keys(before).map(k => before[k] - after[k]).sort((x, y) => x - y); b.log.push(ran.map(v => v.toFixed(1)).join(' ')); a.log.push(...b.log); a.same(await rs(b), show, 'the show in the second window four seconds after the host left'); a.check(ran.length === 14 && ran[7] > 4, `four seconds after the host left half of the ${ran.length} computer players got no further than ${ran[7].toFixed(1)} m`);
      await atLine(b); await run(b, 700); a.need(await b.until(() => __ko.G.rs.q.some(i => __ko.G.rs.ro[i] === __ko.Net.uid), 2000), 'after the host left crossing the line does nothing'); await b.eval(() => { const z = __ko.World.zones.find(z => z.type === 'fin'); [...__ko.ents.values()].filter(e => e.bot && !e.fin).slice(0, 5).forEach((e, i) => { e.b.pos.set((z.min[0] + z.max[0]) / 2 + i - 2, z.min[1] + 1, (z.min[2] + z.max[2]) / 2); }); });
      a.need(await b.until(() => __ko.G.rs.rn === 1 && __ko.G.rs.ph === 'round' && __ko.roundT() > 0.1, 25000), 'the final never came'); a.same(await b.eval(() => [__ko.ents.size, !!__ko.me]), [6, true], 'who is in the final, and whether you are'); await drop(b, 'bots'); a.need(await b.until(() => !document.querySelector('#podium').hidden, 9000), 'no podium after the final'); a.same([await b.eval(() => __ko.G.rs.win.map(i => __ko.G.rs.ro[i])), (await stats(b)).w], [[b.uid], 1], 'who won, and the crowns saved');
    } } }, test: onlineTest },
  },
  online: {
    ...ROOM,
    // both ready: the show starts, the same round for both, and what one does the other sees
    then: async (a, b, both) => {
      await a.press('#readyBtn'); await b.press('#readyBtn'); a.need(await both(8000, async () => await a.eval(() => __ko.G.rs.ph === 'round') && await b.eval(() => __ko.G.rs.ph === 'round')), 'both were ready but the show did not start in both windows');
      const r = t => t.eval(() => [__ko.G.rs.id, __ko.G.rs.lv, __ko.G.rs.seed, __ko.G.rs.ro.length, __ko.G.rs.ro.filter(id => !/^b\d+$/.test(id)).length]); const ra = await r(a); a.same(await r(b), ra, 'the round in the second window'); a.same(ra.slice(3), [16, 2], 'contestants, and players among them');
      await a.eval(() => { const b = __ko.me.b; b.pos.x += 0.8; b.yaw = 1; }); await both(700); const p = await a.eval(() => __ko.me.b.pos.toArray()), q = await b.eval(id => { const e = __ko.ents.get(id); return e && !e.hidden && e.b.pos.toArray(); }, a.uid);
      a.check(q && Math.hypot(p[0] - q[0], p[2] - q[2]) < 0.5, `the other window has you at ${q && q.map(v => v.toFixed(1))}, you are at ${p.map(v => v.toFixed(1))}`);
    },
  },
  breaks: [
    { name: 'the colour that was called drops away', find: 't<rd.back&&rd.map[tl.i]!==rd.col', put: 't<rd.back&&rd.map[tl.i]===rd.col', test: COLOUR },
    { name: 'no time to get to the colour', find: 'win=Math.max(1.5,3.1-k*.2)', put: 'win=.3', test: COLOUR },
    { name: 'the floor does not come back', find: 'back:drop+2.2', put: 'back:1e9', test: COLOUR },
    { name: 'a jump is too low for the beam', find: 'JUMPV=9.4', put: 'JUMPV=4', test: BEAMS },
    { name: 'the high beam hangs too low', find: 'const HIGH_BEAM_Y=2.2;', put: 'const HIGH_BEAM_Y=1.5;', test: BEAMS },
    { name: 'the low beam is over your head', find: 'dyn:low([0,.33,0])', put: 'dyn:low([0,2.9,0])', test: BEAMS },
    { name: 'every show is short', find: 'const pre=len===0?2:len===1?(n>=10?3:2):(n>=10?4:3);', put: 'const pre=2;', test: PLAN },
    { name: 'a round knocks nobody out', find: 'F+(left-1),cur-1);', put: 'F+(left-1),cur-1);if(i===1)q=cur;', test: PLAN },
    { name: 'the next show has the same rounds', find: 'const old=avoid?a.filter(i=>avoid.includes(i)):[];', put: 'const old=[];', test: PLAN },
    { name: 'nobody takes the computer players over', find: "if(prev&&(prev.ph==='round'||prev.ph==='results')){", put: 'if(false){', test: HOST },
    { name: 'a new host goes back to the lobby', find: "host now');setRS(Object.assign({},prev));", put: "host now');setRS(lobbyRS(null,defaultSet()));", test: HOST },
    { name: 'the length the host picks is not used', find: 'set[k]=v;setRS(Object.assign({},G.rs,{set}));', put: 'set[k]=v;', test: HOST },
    { name: 'the finish line is not noticed', find: 'e.finRep=true;', put: 'e.finRep=true;continue;', test: 'over the line in time goes through, and counts' },
    { name: 'a race never runs out of time', find: "||alive.length===0||rt>=L.def.time){end=true;for(const i of alive)x.push(i)}", put: '||alive.length===0){end=true;for(const i of alive)x.push(i)}', test: 'too late in a race is out, and the show goes on without you' },
    { name: 'checkpoints are forgotten', find: 'z.idx>e.cp){e.cp=z.idx;', put: 'z.idx>e.cp){', test: 'the slime sends you back to the last checkpoint in a race' },
    { name: 'a survival lets you come back', find: 'if(!knock){', put: 'if(true){', test: 'the slime ends a survival for you' },
    { name: 'crowns are not counted', find: "if(rs.win.includes(myI))bumpStatOnce('w',rs)", put: '', test: 'the last one standing wins the crown, and it is kept' },
    { name: 'a slower practice replaces the best', find: 'nb=!best||ms<best;', put: 'nb=true;', test: 'practice keeps the best time' },
    { name: 'the crown is always within reach', find: 'zone.min[1]=y-1.05;', put: 'zone.min[1]=0;', test: CROWN },
    { name: 'nobody wins Crown Dash when the time is up', find: 'if(back.length){q.push(back[0]);x.splice(x.indexOf(back[0]),1)}}win=q.slice()}', put: '}win=q.slice()}', test: CROWN },
    { name: 'when the time is up the last one wins Crown Dash', find: 'back.sort((a,b)=>far(b)-far(a));if(back.length)', put: 'back.sort((a,b)=>far(a)-far(b));if(back.length)', test: CROWN },
    { name: 'tiles never fall', find: 'if(age>=DELAY){', put: 'if(false){', test: HEX },
    { name: 'tiles fall at once', find: 'const DELAY=1,', put: 'const DELAY=.1,', test: HEX },
    { name: 'a lost final counts as a crown', find: "if(rs.win.includes(myI))bumpStatOnce('w',rs)", put: "bumpStatOnce('w',rs)", test: HEX },
    { name: 'a survival never runs out of time', find: "else if(kind==='survival'){if(alive.length<=rs.qn||rt>=L.def.time){", put: "else if(kind==='survival'){if(alive.length<=rs.qn){", test: LAST },
    { name: 'a survival goes on when few enough are left', find: "else if(kind==='survival'){if(alive.length<=rs.qn||rt>=L.def.time){", put: "else if(kind==='survival'){if(rt>=L.def.time){", test: LAST },
    { name: 'places left over stay empty', find: 'if(end&&!isFinal&&q.length<want){', put: 'if(false){', test: LAST },
    { name: 'the look is not kept', find: "function lookChanged(){store.set('look',myLook);", put: 'function lookChanged(){', test: LOOK },
    { name: 'the practice round is not kept', find: "sel.onchange=()=>store.set('pmap',+sel.value)", put: 'sel.onchange=()=>0', test: LOOK },
    { name: 'computer players all wait in one spot', find: 'steer(b,ai.off*3,edge,inp,1);', put: 'steer(b,0,edge,inp,1);', test: LEDGE },
    { name: 'the pause does not stop the show', find: "if(G.mode!=='online')G.paused=true;", put: '' },
    { name: 'nothing is saved', find: "store.set('stats',stats);", put: '' },
    { name: 'the show does not reach the others', find: "if(G.mode==='online'&&G.host)Net.pubRS(rs);", put: '', test: 'online' },
  ],
};
