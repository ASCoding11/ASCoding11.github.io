// Patch Attack (a preview, open on this machine)
const D = { right: ['ArrowRight', 60, 0], down: ['ArrowDown', 0, 60], left: ['ArrowLeft', -60, 0], up: ['ArrowUp', 0, -60] };
const go = async (t, d, ms) => { if (!t.touch) return t.key(D[d][0], ms); await t.finger('touchStart', [[195, 420]]); await t.finger('touchMove', [[195 + D[d][1], 420 + D[d][2]]]); await t.run(ms); await t.finger('touchEnd'); }, path = async (t, ...a) => { for (const [d, ms] of a) await go(t, d, ms); };
// an arena with nobody in the way: you start in the middle, everyone else stands still at the edge (at: where the first one stands)
const alone = async (t, o = {}) => { await t.eval(o => {
  const { P, S } = __pa, me = P.bodyOf(S, 'me'); for (let k = 0; k < S.grid.length; k++) if (S.grid[k] !== 255) S.grid[k] = 0; P.recount(S); S.calm = 0;
  S.bodies.filter(b => b !== me).forEach((b, i) => { b.bot = b.auto = false; b.driven = true; P.spawn(S, b, !i && o.at ? { x: o.at[0], y: o.at[1] } : { x: Math.cos(i * 0.55) * 820, y: Math.sin(i * 0.55) * 820 }); });
  P.spawn(S, me, { x: 0, y: 0 }); if (o.big) P.disc(S, 0, 0, o.big, k => P.give(S, k, me.land)); if (o.rival) P.disc(S, 700, 0, o.rival, k => P.give(S, k, S.bodies.find(b => b !== me).land));
}, o); await t.run(34); await t.eval(() => { const { P, S } = __pa, me = P.bodyOf(S, 'me'); Object.assign(me, { x: 0, y: 0, h: 0, want: 0 }); __pa.aim.a = 0; }); };
const land = t => t.eval(() => { const { P, S } = __pa; return S.count[P.bodyOf(S, 'me').land] / S.total * 100; }), stats = t => t.eval(() => JSON.parse(localStorage['turf:stats']));
// out of your land and across your own ribbon
const SNIP = [['up', 500], ['right', 800], ['up', 330], ['left', 330], ['down', 600]];
const LOOP = [['right', 1200], ['down', 650], ['left', 1350], ['up', 900]];

export default {
  ready: () => window.__pa && __pa.state === 'menu' && !document.querySelector('#menu').hidden,
  start: t => t.press('#play'),
  playing: () => __pa.state === 'play' && document.querySelector('#pause').hidden && document.querySelector('#end').hidden, now: () => [__pa.S.t, __pa.me.x.toFixed(1), __pa.me.y.toFixed(1), document.querySelector('#hPct').textContent],
  play: t => path(t, ...LOOP),
  pause: t => (t.touch ? t.press('#pauseBtn') : t.key('Escape')), paused: () => !document.querySelector('#pause').hidden, resume: t => t.press('#resume'),
  more: t => path(t, ['right', 400]),
  restart: async t => { await (t.touch ? t.press('#pauseBtn') : t.key('Escape')); await t.press('#leave'); await t.press('#play'); }, fresh: () => __pa.run.t < 1 && __pa.run.claimed === 0 && document.querySelector('#hKo').textContent === '0',
  toSave: async t => { await t.press('#pauseBtn'); await t.press('#leave'); await t.page.fill('#name', 'Stitch'); await t.press('#lookBtn'); await t.press('#wCo button:nth-child(4)'); await t.press('#wDone'); await t.press('#play'); await alone(t); await path(t, ...LOOP); await path(t, ...SNIP); await t.needs(() => !document.querySelector('#end').hidden, 4000, 'no end card after crossing your own ribbon'); },
  saves: ['turf:stats', 'turf:look', 'turf:name'], saved: () => [__pa.ST.rounds, __pa.ST.best, __pa.ST.cells, __pa.look.col, document.querySelector('#name').value],

  rules: {
    'a loop you bring home is yours': { sizes: ['computer', 'phone'], test: async t => {
      await t.press('#play'); await alone(t); await t.run(100); const had = await land(t); await path(t, ...LOOP.slice(0, 3)); t.same(await land(t), had, 'your land before the loop is closed'); await path(t, LOOP[3]); await t.run(300); const now = await land(t); t.check(now > had + 0.8 && now < had + 3, `a loop of about 280 by 130 took your land from ${had} to ${now} percent`);
      t.same(await t.text('#hPct'), now.toFixed(1) + '%', 'your land on screen'); t.check(await t.eval(() => { const { P, S } = __pa; return P.ownerAt(S, 150, 65) === P.bodyOf(S, 'me').land; }), 'the middle of the loop isn’t yours');
    } },
    'crossing your own ribbon ends the run and your land goes bare': async t => {
      await t.press('#play'); await alone(t); await path(t, ...LOOP); await t.needs(() => __pa.run.claimed > 0, 1500, 'the loop never closed'); const top = await land(t); await path(t, ...SNIP); await t.needs(() => !document.querySelector('#end').hidden, 4000, 'no end card'); await t.fits('the end card'); t.same([await t.text('#eTitle'), await t.text('#eWhy'), await land(t)], ['Snipped at the top', 'You crossed your own ribbon.', 0], 'the end card (you had the most land) and your land');
      const s = await stats(t); t.same([s.rounds, s.best.toFixed(3)], [1, top.toFixed(3)], 'rounds and most land kept'); t.same(await t.text('#eNums b'), top.toFixed(1) + '%', 'most land on the card'); await t.press('#again'); await t.run(200); t.check(await t.eval(() => __pa.state === 'play' && __pa.me.alive && __pa.run.claimed === 0) && await land(t) > 0, 'Play again gives no new patch');
    },
    'cutting a rival’s ribbon snips them, and they can snip you': async t => {
      // the rival walks this line, a few steps a frame
      const ribbon = async (t, x0, y0, x1, y1) => { const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 20); for (let i = 0; i < n; i++) { await t.eval(([x, y, dx, dy]) => { const b = __pa.S.bodies.find(b => b.id !== 'me'); for (let j = 1; j <= 4; j++) b.q.push([x + dx * j / 4, y + dy * j / 4, Math.atan2(dy, dx)]); }, [x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, (x1 - x0) / n, (y1 - y0) / n]); await t.run(17); } };
      await t.press('#play'); await alone(t, { at: [260, -200] }); await ribbon(t, 260, -200, 260, 120); await t.run(50); t.check(await t.eval(() => __pa.S.bodies.find(b => b.id !== 'me').out), 'the rival has no ribbon out'); await go(t, 'right', 2000); t.same(await t.eval(() => { const S = __pa.S, b = S.bodies.find(b => b.id !== 'me'); return [b.alive, S.count[b.land], __pa.me.alive]; }), [false, 0, true], 'the rival, their land, and you'); await t.run(200); t.same([await t.text('#hKo'), await t.eval(() => __pa.ST.kos)], ['1', 1], 'your snips');
      await alone(t, { at: [260, -200] }); await go(t, 'right', 1500); await ribbon(t, 260, -200, 180, -60); await ribbon(t, 180, -60, 180, 60); await t.needs(() => !document.querySelector('#end').hidden, 4000, 'a rival crossed your ribbon and nothing happened'); t.same([await t.text('#eTitle'), (await stats(t)).kos], ['You\'re snipped!', 1], 'the end card, and snips kept'); t.check(/ snipped your ribbon\.$/.test(await t.text('#eWhy')), 'the card doesn’t say who did it');
    },
    'after three minutes the most land wins': async t => {
      const round = async o => { await alone(t, o); await t.run(100); await t.eval(() => { __pa.S.left = 0.5; }); await t.needs(() => !document.querySelector('#end').hidden, 4000, 'the round never ended'); return [await t.text('#eTitle'), (await stats(t)).wins]; };
      await t.press('#modes [data-m=match]'); await t.press('#play'); await t.run(1200); t.same([await t.text('#clock'), await t.eval(() => __pa.S.bodies.length)], ['2:59', 12], 'the clock and the players'); t.same(await round({ big: 200 }), ['You win!', 1], 'the end card and rounds won with the most land'); await t.press('#again'); t.same(await round({ big: 90, rival: 200 }), ['You came 2 of 12', 1], 'and with the second most');
    },
  },
  online: {
    join: async (t, room, seat, both) => { await t.page.fill('#name', 'tester' + seat); await t.page.fill('#room', room); await t.press('#joinRoom'); t.need(await both(15000, () => t.eval(() => !!(__pa.Net.room && __pa.me && __pa.state === 'play'))), 'could not get into the room'); },
    players: () => __pa.Net.humans(),
    then: async (a, b, both) => {
      a.same(await b.eval(() => __pa.Net.rid), await a.eval(() => __pa.Net.rid), 'the round'); await a.key('ArrowRight', 200); await b.key('ArrowRight', 200); await both(2000);
      // each window shows the other player where they really are (one of the two runs the arena for both, so both ways count)
      for (const [t, other, who] of [[a, b, 'second'], [b, a, 'first']]) { const [id, x, y] = await other.eval(() => [__pa.Net.uid, __pa.me.x, __pa.me.y]), v = await t.eval(u => { const v = __pa.V.bodies.get(u); return v && v.alive ? [v.x, v.y] : null; }, id); a.need(v, `the ${who} player can’t be seen in the other window`); const off = Math.hypot(x - v[0], y - v[1]); a.check(off < 120, `the ${who} player is ${Math.round(off)} away from where the other window shows them`); }
    },
  },
  breaks: [
    { name: 'loops claim nothing', find: "if (!S.count[b.land]) continue;        // covered in this same tick, below", put: 'b.out = false; b.tr = []; continue;', test: 'a loop you bring home is yours' },
    { name: 'the stick does nothing', find: "if(d>9){aim.a=Math.atan2(dy,dx);aim.src='touch'}", put: '', test: 'a loop you bring home is yours', size: 'phone' },
    { name: 'your own ribbon is harmless', find: 'const self = a === b; if (!self && !enemies(a, b)) continue;', put: 'const self = a === b; if (self || !enemies(a, b)) continue;', test: 'crossing your own ribbon ends the run and your land goes bare' },
    { name: 'your best is not kept', find: 'if(!team&&run.peak>ST.best){ST.best=run.peak;saveST()}', put: '', test: 'crossing your own ribbon ends the run and your land goes bare' },
    { name: 'snips are not counted', find: 'if(byMe){run.kills++;ST.kos++;', put: 'if(byMe){', test: 'cutting a rival’s ribbon snips them, and they can snip you' },
    { name: 'wins are not counted', find: 'if(win){if(team)ST.tw++;else ST.wins++;', put: 'if(win){', test: 'after three minutes the most land wins' },
    { name: 'your path is never sent', find: 'p:this.packPath()}', put: "p:''}", test: 'online' },
    { name: 'the pause does not stop the arena', find: 'if(!paused){clock+=dt;', put: 'if(1){clock+=dt;' },
    { name: 'your look is not saved', find: "store.set('look',look);$('wMsg')", put: "$('wMsg')" },
  ],
};
