// Smash Dudes (kerfuffle)
// two players at one keyboard and no computers: the second one stands still unless the test says so
const two = async (t, lives) => {
  await t.press('#menu [data-set=np] [data-v="2"]'); await t.press('#menu [data-set=cpu] [data-v="0"]'); await t.press(`#menu [data-set=stocks] [data-v="${lives}"]`); await t.page.selectOption('#menu [data-sel=stage]', '0');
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
    { name: 'the pause does not stop the fight', find: 'paused=!online;', put: 'paused=false;' },
    { name: 'the statistics are not saved', find: "store.set('stats',S);", put: '' },
    { name: 'hits are not sent', find: "o.expectH=frameNo;Net.send({type:'h'", put: "o.expectH=frameNo;(()=>{})({type:'h'", test: 'online' },
  ],
};
