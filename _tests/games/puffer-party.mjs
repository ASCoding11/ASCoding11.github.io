// Puffer Party: name something in the category before the pufferfish pops on you
const mine = (t, ms = 40000) => t.needs(() => __pf.B.rs && __pf.B.rs.ph === 'turn' && __pf.B.rs.cur === __pf.Net.uid, ms, 'it was never your turn');
const fits = t => t.eval(() => { const r = __pf.B.rs; return __pf.CATS[r.ck].ents.find(e => /^[a-z ]{3,16}$/i.test(e.raw) && !r.used.includes(e.n)).raw; });
const say = async (t, w) => { if (t.touch) { await t.press('#ans'); await t.page.keyboard.press('Control+A'); await t.page.keyboard.type(w); await t.press('#send'); } else { await t.page.keyboard.press('Control+A'); await t.page.keyboard.type(w); await t.key('Enter'); } await t.run(200); };
const solo = async (t, bots) => { await t.press(`#botSeg [data-n="${bots}"]`); await t.press('#solo'); };
// a bot that always has an answer, a second into its turn (now and then one lets the puffer pop, by chance)
const sure = t => t.eval(() => { setInterval(() => { const B = __pf.B, r = B.rs; if (r && r.ph === 'turn' && r.cur !== __pf.Net.uid && !r.ba) { r.ba = __pf.CATS[r.ck].ents.find(e => !r.used.includes(e.n)).n; r.bt = __pf.Net.now() + 1000; } }, 16); });
const me = t => t.eval(() => { const r = __pf.B.rs, u = __pf.Net.uid; return { lives: r.lv[u], said: r.sc[u], turn: r.cur === u, ph: r.ph }; });
const last = (t, bot) => t.eval(bot => { const r = __pf.B.rs, u = r.pl.find(u => (u === __pf.Net.uid) !== bot); r.lv[u] = 1; }, bot);   // one life left

export default {
  ready: () => window.__pf && __pf.CATL.length > 100 && __pf.DWE,
  start: async t => { await t.page.fill('#name', 'Tester'); await sure(t); await solo(t, 3); await mine(t); },
  playing: () => __pf.G.scene === 'game', now: () => [__pf.B.rs.tn, __pf.B.rs.ph, __pf.B.rs.used, __pf.B.rs.lv],
  play: async t => { await say(t, await fits(t)); await mine(t); await say(t, await fits(t)); },
  more: async t => { await mine(t); await say(t, await fits(t)); },
  // the last life goes, then Play again
  restart: async t => { await mine(t); await last(t, false); await t.eval(() => { __pf.B.rs.t0 -= __pf.B.rs.dur - 1500; }); await t.needs(() => __pf.G.scene === 'over', 12000, 'no results after the last life'); await t.fits('results'); await t.press('#rematch'); await t.run(500); },
  fresh: () => { const r = __pf.B.rs; return r.rd === 1 && r.pl.every(u => r.lv[u] === 3 && !r.sc[u]) && !r.used.length; },
  toSave: async t => { await t.press('#quit'); },
  saves: ['pufferparty:answers', 'pufferparty:streak', 'pufferparty:bots'], saved: () => ['#mAns', '#mStreak', '#mWins'].map(s => document.querySelector(s).textContent).concat(document.querySelector('#name').value),

  rules: {
    'a new answer that fits passes the puffer on, others do not': async t => {
      await sure(t); await solo(t, 1); await mine(t); await say(t, 'zzqqzz'); t.same([(await me(t)).turn, await t.text('#hint')], [true, '“zzqqzz” doesn\'t fit'], 'after something that is not in the category');
      const w = await fits(t); await say(t, w); t.same(await me(t), { lives: 3, said: 1, turn: false, ph: 'turn' }, 'after a right answer'); await mine(t);
      t.need((await t.eval(() => __pf.B.rs.used.length)) >= 2, 'what was said is not remembered'); await say(t, w); t.same([await me(t), await t.text('#hint')], [{ lives: 3, said: 1, turn: true, ph: 'turn' }, w + ' was already said'], 'after saying the same again');
      await t.press('#quit'); t.same([await t.text('#mAns'), await t.text('#mStreak')], ['1', '1'], 'answers and best run on the menu');
    },
    'the time gets shorter with every answer': async t => {
      await sure(t); await solo(t, 1); const l = []; for (let i = 0; i < 6; i++) { await t.needs(i => __pf.B.rs.ph === 'turn' && __pf.B.rs.tn === i + 1, 20000, `turn ${i + 1} never came`, i); l.push(await t.eval(() => __pf.B.rs.dur)); if ((await me(t)).turn) await say(t, await fits(t)); }
      t.same(l, [12000, 11550, 11100, 10650, 10200, 9750], 'milliseconds for the first six turns');
      t.same(await t.eval(() => [[0, 1], [40, 1], [0, 3], [0, 30]].map(([ra, rd]) => __pf.fuseFor({ ra, rd }))), [12000, 4500, 11000, 8000], 'the shortest, and later rounds');
    },
    'out of time costs a life, and the last life loses': async t => {
      await solo(t, 1); await mine(t); const left = await t.eval(() => __pf.B.rs.t0 + __pf.B.rs.dur - __pf.Net.now()); await t.run(left - 200); t.same(await me(t), { lives: 3, said: 0, turn: true, ph: 'turn' }, 'just before the end'); await t.run(1500);
      t.same([await me(t), await t.text('#bnB'), await t.text('#bnS')], [{ lives: 2, said: 0, turn: true, ph: 'pop' }, 'POP!', 'You lose a life'], 'after the time ran out'); await last(t, false); await mine(t); t.same(await t.eval(() => __pf.B.rs.rd), 2, 'the round after a pop');
      await t.needs(() => __pf.G.scene === 'over', 20000, 'the game goes on without any lives'); const [bot, title] = await t.eval(() => [__pf.B.rs.nm[__pf.B.rs.pl.find(u => u !== __pf.Net.uid)], document.querySelector('#oTitle').textContent]); t.same(title, bot + ' wins!', 'the results');
    },
    'alone, How to play stops the fuse': async t => {
      const left = () => t.eval(() => __pf.B.rs.t0 + __pf.B.rs.dur - __pf.Net.now()); await solo(t, 1); await mine(t); await t.run(1000); const a = await left(); await t.press('#helpBtn'); await t.run(20000); const m = await me(t); t.need(m.lives === 3 && m.turn, 'the fuse burns on while How to play is open');
      await t.key('Escape'); const b = await left(); t.check(Math.abs(a - b) < 400, `${a} ms were left before reading How to play, ${b} ms after it`); await say(t, await fits(t)); t.same((await me(t)).said, 1, 'answers after coming back'); await t.run(300); t.check(await t.eval(() => __pf.B.rs.tn > 1), 'the bot never got its turn');
    },
    'the last one left wins': async t => { await solo(t, 1); await t.needs(() => __pf.B.rs.ph === 'turn', 9000, 'it never began'); if ((await me(t)).turn) await say(t, await fits(t)); await last(t, true); await t.eval(() => { __pf.B.rs.ba = ''; __pf.B.rs.bt = 9e15; }); await t.needs(() => __pf.G.scene === 'over', 20000, 'the other player has no lives left and the game goes on'); t.same([await t.text('#oTitle'), await t.text('#oList li.me .rk')], ['You win!', '★'], 'the results'); },
  },
  online: {
    join: async (t, room) => { await t.page.fill('#name', t.uid.slice(0, 8)); await t.page.fill('#room', room); await t.press('#joinRoom'); await t.needs(() => __pf.G.scene === 'lobby', 9000, 'could not get into the room: ' + await t.text('#netMsg')); },
    players: () => (__pf.Net.refs ? 1 + [...__pf.Net.others.keys()].filter(k => __pf.Net.live(k)).length : 0),
    then: async (a, b, both) => {
      a.need(await both(6000, () => a.eval(() => __pf.B.host)), 'nobody became the host'); await a.press('#botsChk'); await both(500); await a.press('#startGame'); a.need(await both(12000, async () => await b.eval(() => __pf.B.rs.ph === 'turn')), 'the match did not start in the other window');
      const answer = async (x, y) => { const w = await fits(x); await say(x, w); a.need(await both(5000, async () => (await me(y)).turn), `the answer in the ${x === a ? 'first' : 'second'} window never reached the other`); a.same((await y.eval(() => __pf.B.rs.last.a)).toLowerCase(), w.toLowerCase(), 'the answer the other window shows'); };
      if ((await me(a)).turn) await answer(a, b); await answer(b, a); await answer(a, b); await last(a, true); await both(200);         // the guest runs out of time on their last life
      a.need(await both(20000, async () => await a.eval(() => __pf.G.scene === 'over') && await b.eval(() => __pf.G.scene === 'over')), 'the match did not end with one left'); a.same([await a.text('#oTitle'), await b.text('#oTitle'), await a.eval(() => localStorage['pufferparty:wins'])], ['You win!', 'tester01 wins!', '1'], 'the results in the two windows, and the win saved');
    },
  },
  known: [{ test: 'alone, How to play stops the fuse', has: 'the fuse burns on', bug: 'alone against bots there is no pause: the fuse burns on while How to play is open' }],
  breaks: [
    { name: 'the same answer counts again', find: 'o.used.push(e.n);', put: '', test: 'a new answer that fits passes the puffer on, others do not' },
    { name: 'answers are not counted', find: "store.set('answers',", put: "store.set('answerz',", test: 'a new answer that fits passes the puffer on, others do not' },
    { name: 'the fuse never gets shorter', find: 'start-FUSE_STEP*rs.ra', put: 'start', test: 'the time gets shorter with every answer' },
    { name: 'a pop costs nothing', find: 'o.lv[u]=left?0:Math.max(0,(o.lv[u]|0)-1);', put: '', test: 'out of time costs a life, and the last life loses' },
    { name: 'the winner is not found', find: 'if(alive.length===1)win=alive[0];', put: 'if(alive.length===1)win=null;', test: 'the last one left wins' },
    { name: 'the host never reads the answers of others', find: 'const o=Net.others.get(u),pa=o&&parseAttempt(o.a,rs);', put: 'const pa=null;', test: 'online' },
    { name: 'the best run is not kept', find: "store.set('streak',st)", put: '0' },
    { name: 'a match keeps the lives of the last one', find: 'rs.lv[u]=LIVES;rs.sc[u]=0;', put: 'rs.lv[u]=prev&&prev.lv[u]||LIVES;rs.sc[u]=0;' },
  ],
};
