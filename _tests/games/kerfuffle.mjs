// Smash Dudes (kerfuffle)
// two players at one keyboard and no computers: the second one stands still unless the test says so
const two = async (t, lives, stage = '0') => {
  await t.press('#menu [data-set=np] [data-v="2"]'); await t.press('#menu [data-set=cpu] [data-v="0"]'); await t.press(`#menu [data-set=stocks] [data-v="${lives}"]`); await t.page.selectOption('#menu [data-sel=stage]', stage);
  await t.press('#practice'); await t.needs(() => KERFUFFLE.phase === 'play' && KERFUFFLE.fighters.every(f => f.ground && f.state === 'idle'), 6000, 'the fight did not start');
};
// side by side on the ground, the second one with this much damage
const face = (t, dmg, x = 0) => t.eval(([dmg, x]) => { const [a, b] = KERFUFFLE.fighters; for (const f of [a, b]) { f.y = 0; f.vx = f.vy = 0; f.inv = 0; } a.x = x; b.x = x + a.C.hw + b.C.hw + 8; a.face = 1; b.face = -1; b.dmg = dmg; window.__v = 0; }, [dmg, x]);
const hit = async (t, key, ms) => { const d = await t.eval(() => KERFUFFLE.fighters[1].dmg); await t.key(key, ms); await t.needs(d => { const b = KERFUFFLE.fighters[1]; if (b.dmg > d) __v = Math.max(__v, Math.hypot(b.vx, b.vy)); return __v > 0; }, 1500, 'the punch never landed', d); return t.eval(() => [KERFUFFLE.fighters[1].dmg, __v]); };
const stats = t => t.eval(() => { const s = JSON.parse(localStorage['kerfuffle:stats'] || '{}'); return [s.games || 0, s.wins || 0, s.kos || 0]; });
const end = t => t.needs(() => !document.querySelector('#end').hidden, 8000, 'no results after the last knockout');

export default {
  ready: () => window.KERFUFFLE,
  start: async t => { await t.press('#practice'); await t.needs(() => KERFUFFLE.phase === 'play', 6000, 'the fight did not start'); },
  playing: () => KERFUFFLE.mode === 'local' && KERFUFFLE.phase === 'play' && document.querySelector('#pause').hidden,
  now: () => [KERFUFFLE.matchT.toFixed(2), ...KERFUFFLE.fighters.map(f => Math.round(f.x))],
  play: async t => {
    if (t.touch) { const [x, y] = await t.mid('#stick'); await t.drag(x, y, x + 45, y, 500); await t.press('#tJump'); await t.run(500); await t.press('#tAtk'); await t.press('#tSpc'); } else { await t.key('d', 400); await t.key(' '); await t.run(500); await t.key('a', 300); await t.key('j'); await t.key('k'); }
    await t.run(600);
  },
  pause: t => t.press('#tPause'), paused: () => !document.querySelector('#pause').hidden, resume: t => t.press('#resume'),
  more: t => t.run(600),
  restart: async t => { await t.eval(() => { const f = KERFUFFLE.fighters.find(f => f.me); f.stocks = 1; f.x = -2000; }); await end(t); await t.fits('the results'); await t.press('#again'); },
  fresh: () => KERFUFFLE.matchT < 1 && KERFUFFLE.fighters.every(f => f.stocks === 3 && f.dmg === 0),
  saves: ['kerfuffle:prefs', 'kerfuffle:stats', 'kerfuffle:name'], saved: () => [localStorage['kerfuffle:stats'], document.querySelector('#name').value],

  rules: {
    'a hit adds damage, and sends you further the more you have': async t => {
      await two(t, 3); await face(t, 0); const [d, slow] = await hit(t, 'i', 34); t.check(d >= 5 && d <= 30, `a smash gave ${d}% damage`); await t.run(1500);
      await face(t, 100); const [d2, fast] = await hit(t, 'i', 34); t.check(d2 > 100, 'the second smash gave no damage'); t.check(fast > slow * 1.5, `launched at ${slow.toFixed(1)} from 0% and at ${fast.toFixed(1)} from 100%`);
    },
    'a knockout takes a life and the last one standing wins': async t => {
      await two(t, 2); t.same(await t.eval(() => KERFUFFLE.fighters.map(f => f.stocks)), [2, 2], 'lives at the start');
      const out = async () => { await face(t, 190, 300); await hit(t, 'i', 34); await t.needs(() => KERFUFFLE.fighters[1].y < -9000 || KERFUFFLE.fighters[1].dmg === 0, 4000, 'a smash at 190% by the edge of the stage did not knock them out'); };
      await out(); t.same(await t.eval(() => KERFUFFLE.fighters.map(f => [f.stocks, f.dmg, f.kos, f.falls])), [[2, 0, 1, 0], [1, 0, 0, 1]], 'lives, damage, knockouts and falls of both after one knockout'); await t.needs(() => KERFUFFLE.fighters[1].state !== 'ko', 4000, 'the one knocked out never came back'); await t.run(4000);
      await out(); await end(t); t.check(/^(?!Player 2).* wins!$/.test(await t.text('#endTitle')), 'the results say “' + await t.text('#endTitle') + '”'); t.same(await stats(t), [1, 1, 2], 'matches, wins and knockouts saved');
      await t.load(true); t.same((await t.text('#pbMenu')).replace(/\s/g, ''), '1/1', 'wins and matches on the menu after opening the game again');
    },
    'falling off your last life loses': async t => {
      await two(t, 1); await t.eval(() => { KERFUFFLE.fighters[0].x = -700; }); await end(t); t.same(await t.text('#endTitle'), 'Player 2 wins!', 'the results'); t.same(await stats(t), [1, 0, 0], 'matches, wins and knockouts saved');
    },
    'a shield stops a punch, but not a grab': async t => {
      await two(t, 3); await face(t, 0); await t.page.keyboard.down('/'); await t.run(200); const hp = await t.eval(() => KERFUFFLE.fighters[1].shieldHP); await t.key('j'); await t.run(400);
      const [d, hp2] = await t.eval(() => [KERFUFFLE.fighters[1].dmg, KERFUFFLE.fighters[1].shieldHP]); t.same(d, 0, 'damage through a shield'); t.check(hp2 < hp - 2, `the shield went from ${hp} to ${hp2}: the punch never reached it`);
      await t.run(600); await face(t, 0); await t.key('u'); t.check(await t.until(() => KERFUFFLE.fighters[1].state === 'held', 600), 'a grab did not go through the shield'); await t.page.keyboard.up('/');
    },
    'when the time is up the most lives win, and then the least damage': async t => {
      // the last quarter of a second of the match: the game is stepped to there with everyone standing still
      const last = o => t.eval(o => { const K = KERFUFFLE, end = 240; while (K.matchT < end - .25 && K.phase === 'play') K.step(); K.fighters.forEach((f, i) => { f.stocks = o[i][0]; f.dmg = o[i][1]; }); return K.phase; }, o), rows = () => t.eval(() => [...document.querySelectorAll('#endRows tr')].map(r => [r.cells[1].textContent.startsWith(KERFUFFLE.fighters[1].name) ? 2 : 1, ...[2, 3, 4].map(i => r.cells[i].textContent)]));
      await two(t, 3); await face(t, 0); await hit(t, 'i', 34); const given = await t.eval(() => Math.round(KERFUFFLE.fighters[1].dmg)); await t.run(1500); t.same(await last([[1, 0], [2, 150]]), 'play', 'the match just before the time is up'); await end(t); t.check((await t.text('#endTitle')).startsWith('Player 2 '), 'one life against two, and the results say “' + await t.text('#endTitle') + '”'); t.same(await rows(), [[2, '0', '0', '0%'], [1, '0', '0', given + '%']], 'who comes first, with knockouts, falls and damage given');
      await t.press('#again'); await t.needs(() => KERFUFFLE.phase === 'play', 6000, 'the rematch did not start'); await last([[3, 40], [3, 60]]); await end(t); t.same([(await rows())[0][0], await stats(t)], [1, [2, 1, 0]], 'who comes first with as many lives but less damage, and matches, wins and knockouts saved');
    },
    'the Super needs a full bar, which fights fill, and it empties it': async t => {
      const bar = () => t.eval(() => KERFUFFLE.fighters.map(f => f.meter)), sup = () => t.eval(() => { const f = KERFUFFLE.fighters[0]; return !!(f.move && f.move.super); }); await two(t, 3); t.same(await bar(), [0, 0], 'the bars at the start'); await face(t, 0); await hit(t, 'i', 34); const [a, b] = await bar(); t.check(a > b && b > 0, `after a smash the bar of the one who hit is at ${a}, of the one hit at ${b}`); await t.run(1500);
      await face(t, 0); await t.eval(() => { KERFUFFLE.fighters[0].meter = 99; }); await t.key('o'); t.same([await sup(), (await bar())[0]], [false, 99], 'a Super, and the bar, after pressing it at 99'); await t.run(300); await face(t, 0); await t.eval(() => { KERFUFFLE.fighters[0].meter = 100; }); await t.key('o'); t.same(await sup(), true, 'a Super after pressing it with a full bar'); t.check((await bar())[0] < 50, 'the bar is still full after a Super'); await t.needs(() => KERFUFFLE.fighters[1].dmg > 15, 3000, 'the Super gave them no damage from right beside them');
    },
    'a shield held for long breaks, one raised just in time stops the other one instead': async t => {
      await two(t, 3); await face(t, 0); await t.page.keyboard.down('/'); await t.run(1000); const hp = await t.eval(() => KERFUFFLE.fighters[1].shieldHP); t.check(await t.until(() => KERFUFFLE.fighters[1].state === 'dizzy', 6000), `the shield is at ${Math.round(hp)} after a second and never breaks`); await t.page.keyboard.up('/'); await t.run(800); t.same(await t.eval(() => KERFUFFLE.fighters[1].state), 'dizzy', 'the one whose shield broke, almost a second later'); await t.needs(() => KERFUFFLE.fighters[1].state === 'idle', 4000, 'the one whose shield broke never got up');
      // held up a moment before the smash arrives, against held up for long
      const smash = async early => { await face(t, 0); await t.eval(() => { KERFUFFLE.fighters[1].shieldHP = 90; }); if (early) { await t.page.keyboard.down('/'); await t.run(300); } await t.key('i', 34); t.need(await t.until(() => { const f = KERFUFFLE.fighters[0]; return f.move && f.mf >= f.move.hits[0].f[0] - 2; }, 1500), 'no smash'); const hp = await t.eval(() => KERFUFFLE.fighters[1].shieldHP); if (!early) await t.page.keyboard.down('/'); await t.run(150); const r = await t.eval(() => [KERFUFFLE.fighters[1].dmg, KERFUFFLE.fighters[1].shieldHP, KERFUFFLE.fighters[0].hitlag]); await t.page.keyboard.up('/'); await t.run(1200); return { dmg: r[0], lost: hp - r[1], stuck: r[2] }; };
      const long = await smash(true), just = await smash(false); t.same([long.dmg, just.dmg], [0, 0], 'damage through a shield held for long, and through one raised just in time'); t.check(long.lost > 10 && just.lost < 5, `the smash took ${long.lost.toFixed(1)} off a shield held for long and ${just.lost.toFixed(1)} off one raised just in time`); t.check(just.stuck > long.stuck + 5, `frames the one who smashed is still stopped: ${long.stuck} after a held shield, ${just.stuck} after one raised just in time`);
    },
    'the fighters and the match you pick are kept, played, and played again in a rematch': async t => {
      await t.press('#menu [data-set=np] [data-v="2"]'); await t.page.selectOption('#menu [data-sel=stage]', '2'); await t.press('#menu .picker[data-k=ch] button:nth-child(4)'); await t.press('#menu .picker[data-k=ch2] button:nth-child(6)'); await t.press('#menu [data-set=cpu] [data-v="1"]'); await t.press('#menu [data-set=stocks] [data-v="5"]'); await t.load(true);
      const now = () => t.eval(() => { const K = KERFUFFLE; return [K.fighters.map(f => K.CHARS.indexOf(f.C)).slice(0, 2), K.fighters.length, K.fighters.map(f => f.stocks), K.STAGES.findIndex(S => S.name === K.stage.name)]; }), want = [[3, 5], 3, [5, 5, 5], 2]; await t.press('#practice'); await t.needs(() => KERFUFFLE.phase === 'play', 6000, 'the fight did not start'); t.same(await now(), want, 'fighters, how many, lives and the stage');
      await t.eval(() => { for (const f of KERFUFFLE.fighters.slice(1)) { f.stocks = 1; f.x = -2500; } }); await end(t); await t.press('#again'); await t.needs(() => KERFUFFLE.phase === 'play' && KERFUFFLE.matchT < 2, 6000, 'the rematch did not start'); t.same(await now(), want, 'fighters, how many, lives and the stage of the rematch');
    },
    'a grab holds them: punch adds damage, the way you press is the way they fly, and shaking gets them free sooner': async t => {
      const grab = async () => { await face(t, 0); await t.key('u'); await t.needs(() => KERFUFFLE.fighters[1].state === 'held', 600, 'the grab did not catch them'); }, them = () => t.eval(() => { const b = KERFUFFLE.fighters[1]; return { x: b.vx, y: b.vy, dmg: b.dmg, st: b.state }; });
      const thrown = async key => { await grab(); await t.key(key, 150); await t.needs(() => KERFUFFLE.fighters[1].state === 'hit', 1500, 'pressing ' + key + ' while holding them did not throw them'); const b = await them(); await t.run(1800); return b; };
      await two(t, 3); await grab(); await t.key('j'); await t.run(150); const p = await them(); t.same(p.st, 'held', 'the one held, after a punch'); t.check(p.dmg > 0, 'a punch at the one held gave no damage'); await t.key('d', 150); await t.run(1800);
      const ahead = await thrown('d'), back = await thrown('a'), up = await thrown('w'); t.check(ahead.x > 2 && back.x < -2, `thrown ahead at ${ahead.x.toFixed(1)}, back at ${back.x.toFixed(1)}`); t.check(up.y < -4 && Math.abs(up.x) < 2, `thrown up at ${up.x.toFixed(1)} across and ${up.y.toFixed(1)} up`); t.check(ahead.dmg > 0 && back.dmg > 0 && up.dmg > 0, `damage of the three throws: ${ahead.dmg}, ${back.dmg}, ${up.dmg}`);
      // how long they are held (in presses of a twentieth of a second), pressing Attack all the time or nothing
      const held = async shake => { await grab(); let n = 0; while (n < 60 && (await them()).st === 'held') { if (shake) await t.key(','); else await t.run(51); n++; } const b = await them(); t.same(b.dmg, 0, 'damage after getting free'); await t.run(1500); return n; }, still = await held(false), shaken = await held(true); t.check(still > 10 && still < 60, `held for ${still} twentieths of a second without doing anything`); t.check(shaken < still * 0.7, `held for ${still} twentieths of a second without doing anything, and for ${shaken} while shaking`);
    },
    'a Smash held longer hits harder, and goes off by itself in the end': async t => {
      await two(t, 3); await face(t, 0); const [tap, v] = await hit(t, 'i', 34); await t.run(1500); await face(t, 0); const [long, w] = await hit(t, 'i', 700); t.check(long > tap * 1.15 && w > v, `a tap gave ${tap}% and launched at ${v.toFixed(1)}, held for 0.7 s it gave ${long}% and ${w.toFixed(1)}`); await t.run(1500);
      await face(t, 0); await t.page.keyboard.down('i'); await t.run(700); t.same(await t.eval(() => KERFUFFLE.fighters[1].dmg), 0, 'damage while the Smash is still held back'); const off = await t.until(() => KERFUFFLE.fighters[1].dmg > 0, 2500); await t.page.keyboard.up('i'); t.check(off, 'a Smash that is never let go never comes'); const most = await t.eval(() => KERFUFFLE.fighters[1].dmg); t.check(most > long, `${most}% from a Smash held to the end, ${long}% from one held for 0.7 s`);
    },
    'one more jump in the air, and at the edge of the stage you hang on and climb back up': async t => {
      const me = () => t.eval(() => { const f = KERFUFFLE.fighters[0]; return { x: f.x, y: f.y, vy: f.vy, st: f.state, ground: f.ground }; }), top = () => t.needs(() => { const f = KERFUFFLE.fighters[0]; return !f.ground && f.vy >= 0; }, 2000, 'they never came down again'), jumps = async () => { const up = []; for (let i = 0; i < 3; i++) { await t.key(' ', 100); up.push((await me()).vy < -4); await top(); } await t.needs(() => KERFUFFLE.fighters[0].state === 'idle', 3000, 'they never landed'); return up; };
      await two(t, 3); await t.eval(() => { const [a, b] = KERFUFFLE.fighters; a.x = 110; b.x = 400; }); t.same(await jumps(), [true, true, false], 'whether three presses of Jump, each at the top of the last one, take them higher'); t.same(await jumps(), [true, true, false], 'the same after landing');
      const edge = await t.eval(() => { const f = KERFUFFLE.fighters[0]; f.y = 0; f.x = KERFUFFLE.stage.l + 10; f.vx = 0; return KERFUFFLE.stage.l; }); await t.key('a', 68); await t.needs(() => KERFUFFLE.fighters[0].state === 'ledge', 1500, 'they fell past the edge of the stage without holding on'); const a = await me(); await t.run(1000); const b = await me(); t.same([b.st, b.y], ['ledge', a.y], 'a second later: hanging on, at the same height'); t.check(b.x < edge && b.y > 0, `hanging at ${b.x.toFixed(0)}, ${b.y.toFixed(0)}: not beside the stage`);
      await t.key('d'); await t.run(400); const c = await me(); t.check(c.ground && c.y === 0 && c.x > edge, `after climbing they are at ${c.x.toFixed(0)}, ${c.y.toFixed(0)}: not on the stage`); t.same(await t.eval(() => KERFUFFLE.fighters[0].stocks), 3, 'lives after all that');
    },
    'after a fall you come back over the stage, and for a moment nothing hurts you': async t => {
      await two(t, 3); await t.eval(() => { const b = KERFUFFLE.fighters[1]; b.dmg = 80; b.x = 3000; }); await t.needs(() => KERFUFFLE.fighters[1].state === 'respawn', 4000, 'the one who fell never came back'); t.same(await t.eval(() => KERFUFFLE.fighters.map(f => [f.stocks, f.dmg, f.kos])), [[3, 0, 0], [2, 0, 0]], 'lives, damage and knockouts of both: nobody pushed them'); await t.run(1000);
      await t.key('ArrowDown'); await t.needs(() => KERFUFFLE.fighters[1].state !== 'respawn', 500, 'they can not leave the place they come back to'); const x = await t.eval(() => KERFUFFLE.fighters[1].x); t.check(Math.abs(x) < 300, `they came back at ${x.toFixed(0)}: not over the stage`);
      // the same punch from beside them at once, and when the moment is over
      const punch = async () => { await t.eval(() => { const [a, b] = KERFUFFLE.fighters; a.x = 0; b.x = a.C.hw + b.C.hw + 8; a.y = b.y = 0; a.vx = a.vy = b.vx = b.vy = 0; a.face = 1; }); await t.key('j'); await t.run(150); return t.eval(() => KERFUFFLE.fighters[1].dmg); }; t.same(await punch(), 0, 'damage from a punch just after they came back'); await t.run(2500); t.check(await punch() > 0, 'the same punch two and a half seconds later does nothing either'); t.same(await t.eval(() => KERFUFFLE.fighters[1].stocks), 2, 'lives in the end');
    },
    'in the Magma Forge a geyser throws up whoever stands on it, once each time': async t => {
      // the first three times it comes up: one stands where the first of them is, the other between two of them
      const watch = () => t.eval(() => { const K = KERFUFFLE, out = [[], []]; let top = 0; const put = () => K.fighters.forEach((f, i) => { if (f.ground && f.state === 'idle') f.x = i ? 105 : -250; }); while (K.matchT < 40 && K.phase === 'play') { put(); const was = K.fighters.map(f => f.dmg); K.step(); K.fighters.forEach((f, i) => { if (f.dmg !== was[i]) out[i].push(+K.matchT.toFixed(1)); }); top = Math.min(top, K.fighters[0].y); } return { on: out[0], beside: out[1], top, stocks: K.fighters.map(f => f.stocks) }; });
      await two(t, 3, '2'); const g = await watch(); t.same([g.on.length, g.beside.length, g.stocks], [1, 0, [3, 3]], 'times hurt, standing on the first geyser and between two of them, and lives, after 40 seconds'); t.check(g.on[0] > 9 && g.on[0] < 11, `it came after ${g.on[0]} s; it starts to glow after 8`); t.check(g.top < -40, `it threw them ${Math.round(-g.top)} high`);
    },
  },
  online: {
    join: async (t, room) => { await t.page.fill('#name', t.uid.slice(0, 8)); await t.page.fill('#room', room); await t.press('#joinRoom'); await t.needs(() => !document.querySelector('#lobby').hidden, 12000, 'could not get into the room: ' + await t.text('#netMsg')); },
    players: () => KERFUFFLE.Net.humans().length,
    then: async (a, b, both) => {
      await a.press('#hostBox [data-set=cpu] [data-v="0"]'); await a.press('#startOnline'); const on = () => KERFUFFLE.mode === 'online' && KERFUFFLE.phase === 'play' && KERFUFFLE.fighters.length === 2 && KERFUFFLE.fighters.every(f => f.ground);
      a.need(await both(12000, async () => await a.eval(on) && await b.eval(on)), 'the match did not start in both windows');
      await a.eval(() => { const f = KERFUFFLE.fighters.find(f => f.me); f.x = -30; f.face = 1; }); await b.eval(() => { const f = KERFUFFLE.fighters.find(f => f.me); f.x = 30; }); await both(600);
      await a.page.keyboard.down('j'); await both(50); await a.page.keyboard.up('j'); await both(1500);
      const [mine, seen] = [await b.eval(() => KERFUFFLE.fighters.find(f => f.me).dmg), await a.eval(() => KERFUFFLE.fighters.find(f => !f.me).dmg)];
      a.check(mine > 0, 'a punch in one window did nothing in the other'); a.check(Math.abs(mine - seen) <= 1, `the one hit has ${mine}% damage, the one who hit sees ${seen}%`);
    },
  },
  breaks: [
    { name: 'damage does not count in a launch', find: 'const L=(p.b+p.g*.29*o.dmg)', put: 'const L=(p.b+p.g*.29*10)', test: 'a hit adds damage, and sends you further the more you have' },
    { name: 'a knockout takes no life', find: 'f.stocks--;f.falls++;', put: 'f.falls++;', test: 'a knockout takes a life and the last one standing wins' },
    { name: 'wins are not saved', find: 'if(w===myFighter)S.wins=(S.wins||0)+1;', put: '', test: 'a knockout takes a life and the last one standing wins' },
    { name: 'the one who lost is named the winner', find: 'function pickWinner(alive){return alive', put: 'function pickWinner(alive){return fighters.slice().sort((a,b)=>a.stocks-b.stocks)[0];return alive', test: 'falling off your last life loses' },
    { name: 'shields stop nothing', find: "if((o.state==='shield'||o.state==='sstun')&&!p.thrown){", put: 'if(false){', test: 'a shield stops a punch, but not a grab' },
    { name: 'lives do not count when the time is up', find: 'b.stocks-a.stocks||a.dmg-b.dmg', put: 'a.dmg-b.dmg', test: 'when the time is up the most lives win, and then the least damage' },
    { name: 'damage does not count when the time is up', find: 'b.stocks-a.stocks||a.dmg-b.dmg', put: 'b.stocks-a.stocks||b.dmg-a.dmg', test: 'when the time is up the most lives win, and then the least damage' },
    { name: 'the match never ends by time', find: 'if(alive.length<=1||(timeLimit&&matchT>=timeLimit))', put: 'if(alive.length<=1)', test: 'when the time is up the most lives win, and then the least damage' },
    { name: 'the Super needs no full bar', find: 'f.meter>=100', put: 'f.meter>=0', test: 'the Super needs a full bar, which fights fill, and it empties it' },
    { name: 'the bar stays full after a Super', find: 'f.meter=0;f.bSup=0;', put: 'f.bSup=0;', test: 'the Super needs a full bar, which fights fill, and it empties it' },
    { name: 'a shield never breaks', find: 'if(f.shieldHP<=0)shieldBreak(f);', put: 'if(false)shieldBreak(f);', test: 'a shield held for long breaks, one raised just in time stops the other one instead' },
    { name: 'a shield raised in time is like any other', find: "if(o.state==='shield'&&o.st<FEEL.parryWindow){", put: 'if(false){', test: 'a shield held for long breaks, one raised just in time stops the other one instead' },
    { name: 'the settings of the match are not saved', find: "prefs[k]=/^-?\\d+$/.test(v)?+v:v;store.set('prefs',prefs);", put: 'prefs[k]=/^-?\\d+$/.test(v)?+v:v;', test: 'the fighters and the match you pick are kept, played, and played again in a rematch' },
    { name: 'the second player gets any fighter', find: 'ch:prefs.ch2,ctl', put: 'ch:prefs.ch,ctl', test: 'the fighters and the match you pick are kept, played, and played again in a rematch' },
    { name: 'a throw back goes ahead', find: 'g:.66,dir:-1}', put: 'g:.66,dir:1}', test: 'a grab holds them: punch adds damage, the way you press is the way they fly, and shaking gets them free sooner' },
    { name: 'a punch at someone held does nothing', find: 'const p={d:d*f.C.P,', put: 'const p={d:0,', test: 'a grab holds them: punch adds damage, the way you press is the way they fly, and shaking gets them free sooner' },
    { name: 'shaking does not help in a grab', find: 'f.grabT-=5;f.mashT=6', put: 'f.mashT=6', test: 'a grab holds them: punch adds damage, the way you press is the way they fly, and shaking gets them free sooner' },
    { name: 'holding a Smash adds nothing', find: '&&att.charge?1+att.charge/FEEL.chargeMax*.4:1', put: '&&att.charge?1:1', test: 'a Smash held longer hits harder, and goes off by itself in the end' },
    { name: 'a Smash can be held for ever', find: '||f.charge>=FEEL.chargeMax', put: '', test: 'a Smash held longer hits harder, and goes off by itself in the end' },
    { name: 'you can jump in the air for ever', find: 'f.jumps--;', put: '', test: 'one more jump in the air, and at the edge of the stage you hang on and climb back up' },
    { name: 'landing does not give the jump back', find: 'f.jumps=f.C.jumps-1;f.airDodged=false;f.used={};f.ff=false;f.coyote=0;', put: 'f.airDodged=false;f.used={};f.ff=false;f.coyote=0;', test: 'one more jump in the air, and at the edge of the stage you hang on and climb back up' },
    { name: 'nobody holds on to the edge', find: 'function grabLedge(f){', put: 'function grabLedge(f){return;', test: 'one more jump in the air, and at the edge of the stage you hang on and climb back up' },
    { name: 'nothing keeps you safe after a fall', find: "setState(f,'air');f.inv=100;", put: "setState(f,'air');f.inv=0;", test: 'after a fall you come back over the stage, and for a moment nothing hurts you' },
    { name: 'you are never hurt again after a fall', find: "setState(f,'air');f.inv=100;", put: "setState(f,'air');f.inv=1e6;", test: 'after a fall you come back over the stage, and for a moment nothing hurts you' },
    { name: 'the geysers never come', find: "if(stage.hz!=='geyser'||phase!=='play')return;", put: 'return;', test: 'in the Magma Forge a geyser throws up whoever stands on it, once each time' },
    { name: 'a geyser hurts everybody', find: 'if(Math.abs(f.x-g.x)<GEYSER.w+f.C.hw&&', put: 'if(', test: 'in the Magma Forge a geyser throws up whoever stands on it, once each time' },
    { name: 'a geyser hurts again and again', find: 'f.hz===g.n)continue;', put: 'f.inv>0)continue;', test: 'in the Magma Forge a geyser throws up whoever stands on it, once each time' },
    { name: 'the pause does not stop the fight', find: 'paused=!online;', put: 'paused=false;' },
    { name: 'the statistics are not saved', find: "store.set('stats',S);", put: '' },
    { name: 'hits are not sent', find: "o.expectH=frameNo;Net.send({type:'h'", put: "o.expectH=frameNo;(()=>{})({type:'h'", test: 'online' },
  ],
};
