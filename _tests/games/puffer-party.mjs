// Puffer Party: name something in the category before the pufferfish pops on you
import { onlineTest } from '../lib/online.mjs';
const mine = (t, ms = 40000) => t.needs(() => __pf.B.rs && __pf.B.rs.ph === 'turn' && __pf.B.rs.cur === __pf.Net.uid, ms, 'it was never your turn');
const fits = t => t.eval(() => { const r = __pf.B.rs; return __pf.CATS[r.ck].ents.find(e => /^[a-z ]{3,16}$/i.test(e.raw) && !r.used.includes(e.n)).raw; });
const say = async (t, w) => { if (t.touch) { await t.press('#ans'); await t.page.keyboard.press('Control+A'); await t.page.keyboard.type(w); await t.press('#send'); } else { await t.page.keyboard.press('Control+A'); await t.page.keyboard.type(w); await t.key('Enter'); } await t.run(200); };
const solo = async (t, bots) => { await t.press(`#botSeg [data-n="${bots}"]`); await t.press('#solo'); };
// a bot that always has an answer, a second into its turn (now and then one lets the puffer pop, by chance)
const sure = t => t.eval(() => { setInterval(() => { const B = __pf.B, r = B.rs; if (r && r.ph === 'turn' && r.cur !== __pf.Net.uid && !r.ba) { r.ba = __pf.CATS[r.ck].ents.find(e => !r.used.includes(e.n)).n; r.bt = __pf.Net.now() + 1000; } }, 16); });
const me = t => t.eval(() => { const r = __pf.B.rs, u = __pf.Net.uid; return { lives: r.lv[u], said: r.sc[u], turn: r.cur === u, ph: r.ph }; });
const last = (t, bot) => t.eval(bot => { const r = __pf.B.rs, u = r.pl.find(u => (u === __pf.Net.uid) !== bot); r.lv[u] = 1; }, bot);   // one life left

// bots that answer half a second into their turn, with something that surely counts, and those in __mute never; the puffer pops on whoever has the turn
const quick = t => t.eval(() => { window.__mute = []; let tn = -1; setInterval(() => { const r = __pf.B.rs; if (!r || r.ph !== 'turn' || r.cur === __pf.Net.uid || r.tn === tn) return; tn = r.tn; const now = __pf.Net.now(); r.ba = __mute.includes(r.cur) ? '' : __pf.CATS[r.ck].ents.find(e => !r.used.includes(e.n) && (__pf.judgeAttempt(r, e.raw, now).e || {}).n === e.n).raw; r.bt = r.ba ? now + 500 : 9e15; }, 16); });
const pop = async t => { const was = await t.eval(() => { const r = __pf.B.rs; r.t0 -= r.dur; return r.cur; }); await t.needs(() => __pf.B.rs.ph === 'pop', 3000, 'the time is up and the puffer does not pop'); return was; };
const ring = t => t.eval(() => { const r = __pf.B.rs, i = r.pl.indexOf(__pf.Net.uid); return r.pl.slice(i).concat(r.pl.slice(0, i)); });      // everybody in the order they get the puffer, you first
const topic = (t, k) => t.eval(k => { const r = __pf.B.rs; Object.assign(r, { ck: k, used: [], cc: 0, cn: 15, cs: r.cs + 1 }); __pf.setRS(r); }, k);

const ROOM = {
  join: async (t, room) => { await t.page.fill('#name', t.uid.slice(0, 8)); await t.page.fill('#room', room); await t.press('#joinRoom'); await t.needs(() => __pf.G.scene === 'lobby', 9000, 'could not get into the room: ' + await t.text('#netMsg')); },
  players: () => (__pf.Net.refs ? 1 + [...__pf.Net.others.keys()].filter(k => __pf.Net.live(k)).length : 0),
};

export default {
  ready: () => window.__pf && __pf.CATL.length > 100 && __pf.DWE,
  start: async t => { await t.page.fill('#name', 'Tester'); await sure(t); await solo(t, 3); await mine(t); },
  playing: () => __pf.G.scene === 'game', now: () => [__pf.B.rs.tn, __pf.B.rs.ph, __pf.B.rs.used, __pf.B.rs.lv],
  play: async t => { await say(t, await fits(t)); await mine(t); await say(t, await fits(t)); },
  more: async t => { await mine(t); await say(t, await fits(t)); },
  // a bot is a life down and your last one goes, then Play again
  restart: async t => { await mine(t); await last(t, false); await t.eval(() => { const r = __pf.B.rs; r.lv[r.pl.find(u => u !== __pf.Net.uid)] = 2; r.t0 -= r.dur - 1500; }); await t.needs(() => __pf.G.scene === 'over', 12000, 'no results after the last life'); await t.fits('results'); await t.press('#rematch'); await t.run(500); },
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
    'your best run counts answers in a row, a pop starts it again, and the end lists both': { spec: { flags: { 'pufferparty:answers': '10', 'pufferparty:streak': '1' } }, test: async t => {
      await quick(t); await solo(t, 1); for (let i = 0; i < 2; i++) { await mine(t); await say(t, await fits(t)); } await mine(t); await pop(t); await mine(t); await say(t, await fits(t)); await mine(t); t.same(await me(t), { lives: 2, said: 3, turn: true, ph: 'turn' }, 'after two answers, a pop and one more');
      await last(t, false); await pop(t); await t.needs(() => __pf.G.scene === 'over', 9000, 'the game goes on without any lives'); t.same(await t.eval(() => [...document.querySelectorAll('#oList li.me .st b')].map(b => b.textContent)), ['3', '2'], 'your answers and your best run in the results');
      await t.press('#oLeave'); t.same([await t.text('#mAns'), await t.text('#mStreak')], ['13', '2'], 'answers and best run on the menu, which had 10 and 1'); await t.load(true); t.same([await t.text('#mAns'), await t.text('#mStreak')], ['13', '2'], 'the same after opening the page again');
    } },
    'whoever is out is passed over, and the results go by who lasted longest': async t => {
      await quick(t); await solo(t, 3); await mine(t); const [you, a, b, c] = await ring(t); await t.eval(([a, b, c]) => { const l = __pf.B.rs.lv; l[a] = 1; l[b] = 2; l[c] = 3; __mute = [a]; }, [a, b, c]); await say(t, await fits(t)); t.same(await t.eval(() => __pf.B.rs.cur), a, 'who has the puffer after you');
      await pop(t); const order = [], n = await t.eval(() => __pf.B.rs.tn); for (let i = 1; i <= 4; i++) { await t.needs(n => __pf.B.rs.ph === 'turn' && __pf.B.rs.tn >= n, 9000, 'no next turn', n + i); order.push(await t.eval(() => __pf.B.rs.cur)); if (order[i - 1] === you) await say(t, await fits(t)); } t.same(order, [b, c, you, b], 'the next four with the puffer, once the first one after you is out');
      await mine(t); await last(t, false); await pop(t); await t.needs(() => __pf.G.scene === 'over', 9000, 'you are out, only bots are left, and the game goes on'); t.same(await t.eval(() => [...document.querySelectorAll('#oList .nm')].map(e => e.textContent.replace(' (bot)', ''))), await t.eval(l => l.map(u => __pf.B.rs.nm[u]), [c, b, you, a]), 'the results: three lives left, two, you, and the first one out');
    },
    'after enough answers there is a new category, with more time for that turn': async t => {
      await quick(t); await solo(t, 1); await mine(t); await topic(t, 'countries'); await say(t, 'Brazil'); await mine(t); const name = await t.text('#catName'); await t.eval(() => { const r = __pf.B.rs; r.cc = r.cn - 1; }); await say(t, 'Portugal');
      const r = await t.eval(() => { const r = __pf.B.rs; return { k: r.ck, n: r.used.length, more: r.dur - __pf.fuseFor(r), ph: r.ph, turn: r.cur === __pf.Net.uid }; }); t.check(r.k !== 'countries' && await t.text('#catName') !== name, 'the category is still ' + await t.text('#catName')); t.same([r.n, r.ph, r.turn], [0, 'turn', false], 'answers said in the new category, and the bot has the puffer'); t.check(r.more >= 1000, `that turn is ${r.more} ms longer than it would be`);
      await mine(t); t.same(await t.eval(() => __pf.B.rs.dur - __pf.fuseFor(__pf.B.rs)), 0, 'the extra milliseconds a turn later');
    },
    'a slip of the finger counts, another spelling of the same does not, and a word has to be right': async t => {
      await quick(t); await solo(t, 1); await mine(t); await topic(t, 'countries'); await say(t, 'Untied States'); t.same([await me(t), await t.eval(() => ((__pf.B.rs.last || {}).a || '').toLowerCase())], [{ lives: 3, said: 1, turn: false, ph: 'turn' }, 'united states'], 'after “Untied States”'); await mine(t); await say(t, 'USA'); t.same((await me(t)).said, 1, 'your answers after “USA”'); t.check(/already said/.test(await t.text('#hint')), 'it says: ' + await t.text('#hint'));
      await topic(t, 'w-b'); await say(t, 'bannana'); t.same((await me(t)).said, 1, 'your answers after “bannana” as a word with a B'); await say(t, 'cat'); t.same((await me(t)).said, 1, 'your answers after “cat” as a word with a B'); await say(t, 'banana'); t.same((await me(t)).said, 2, 'your answers after “banana”');
    },
    'after a pop the next one begins a new round, with another category and more time again, but less than in the round before': async t => {
      await quick(t); await solo(t, 3); await t.needs(() => __pf.B.rs.ph === 'turn', 9000, 'it never began'); const dur = () => t.eval(() => __pf.B.rs.dur), first = await dur(); await mine(t); await say(t, await fits(t)); await mine(t); const [, next] = await ring(t), short = await dur(), was = await t.eval(() => [__pf.B.rs.rd, __pf.B.rs.ck]);
      await pop(t); await t.needs(() => __pf.B.rs.ph === 'count', 6000, 'no new round after the pop'); t.same(await t.eval(() => [__pf.B.rs.rd, __pf.B.rs.cur, __pf.B.rs.used.length]), [was[0] + 1, next, 0], 'the round, who begins it, and what was said in it'); t.check(await t.eval(() => __pf.B.rs.ck) !== was[1], 'the category is the one of the round before');
      await t.needs(() => __pf.B.rs.ph === 'turn', 6000, 'the new round never began'); const now = await dur(); t.check(now > short, `${now} ms for its first turn, and ${short} for the last one before the pop`); t.check(now < first, `${now} ms for its first turn, and ${first} for that of the round before`);
    },
    'an answer sent a blink after the time is up still counts, a little later it is too late': async t => {
      const at = async ms => { await mine(t); await t.page.keyboard.press('Control+A'); await t.page.keyboard.type(await fits(t)); await t.run(await t.eval(() => __pf.B.rs.t0 + __pf.B.rs.dur - __pf.Net.now()) + ms); await t.key('Enter'); await t.run(50); return me(t); };
      await quick(t); await solo(t, 1); t.same(await at(150), { lives: 3, said: 1, turn: false, ph: 'turn' }, 'after an answer a sixth of a second late'); const m = await at(480); t.same([m.lives, m.said, m.turn], [3, 1, true], 'your lives, your answers and is it your turn, after an answer half a second late'); await t.needs(() => __pf.B.rs.ph === 'pop', 1500, 'the puffer does not pop'); t.same((await me(t)).lives, 2, 'your lives after that pop');
    },
    'you play as many bots as you pick, another day too, and the results name your deepest answer': async t => {
      const picked = () => t.eval(() => [...document.querySelectorAll('#botSeg [aria-pressed=true]')].map(b => +b.dataset.n)), n = await t.eval(() => Math.max(...[...document.querySelectorAll('#botSeg button')].map(b => +b.dataset.n))); t.check(!(await picked()).includes(n), 'the most bots are picked from the start: the test has to pick another'); await quick(t); await solo(t, n); await mine(t); t.same(await t.eval(() => [__pf.B.rs.pl.length, document.querySelectorAll('#ring .seat').length]), [n + 1, n + 1], 'players, and seats on the ring');
      await t.load(true); t.same(await picked(), [n], 'the bots picked when the page is opened again'); await quick(t); await t.press('#solo'); await mine(t); t.same(await t.eval(() => __pf.B.rs.pl.length), n + 1, 'players then');
      // three answers: a common one, the rarest there is, a common one
      await topic(t, 'countries'); const [a, deep, b] = await t.eval(() => { const c = __pf.CATS.countries, l = c.ents.filter(e => /^[a-z]{4,12}$/i.test(e.raw)).map(e => [__pf.rarity(c, e), e.raw]).sort((x, y) => x[0] - y[0]); return [l[0], l[l.length - 1], l[1]]; }); t.check(deep[0] > b[0] && b[0] > 0, `how rare they are: ${a}, ${b} and ${deep}`);
      for (const w of [a, deep, b]) { await t.eval(() => { const r = __pf.B.rs; r.cn = 40; r.used = []; }); await say(t, w[1]); await mine(t); } t.same((await me(t)).said, 3, 'your answers'); await last(t, false); await pop(t); await t.needs(() => __pf.G.scene === 'over', 9000, 'the game goes on without any lives'); t.same((await t.text('#oList li.me .deep b')).toLowerCase(), deep[1].toLowerCase(), 'your deepest answer in the results');
    },
    'online, when the host leaves the match goes on without them, and they can only watch when they come back': { spec: { online: { ...ROOM, then: async (a, b, both) => {
      const out = u => b.eval(u => [__pf.B.host, __pf.B.rs.ph !== 'lobby' && __pf.B.rs.ph !== 'over', __pf.B.rs.out.includes(u)], u); await quick(a); await quick(b); a.need(await both(6000, () => a.eval(() => __pf.B.host)), 'nobody became the host'); await a.press('#startGame'); a.need(await both(9000, () => b.eval(() => __pf.B.rs.ph === 'turn')), 'the match did not start in the other window');
      const bot = await a.eval(() => { const r = structuredClone(__pf.B.rs), u = r.pl.find(u => r.bots[u]); r.lv[u] = 2; __pf.setRS(r); return u; }), all = await a.eval(() => __pf.B.rs.pl.length); a.check(all > 2, 'there are no bots in the match'); if ((await me(a)).turn) { await say(a, await fits(a)); await both(500); } a.need(await both(20000, async () => (await me(b)).turn), 'the guest never got the puffer');
      await a.press('#quit'); await both(1500); a.same(await out(a.uid), [true, true, true], 'the other window: is it the host now, does the match go on, is the one who left out'); a.same(await b.eval(u => [__pf.B.rs.lv[u], __pf.B.rs.pl.length - __pf.B.rs.out.length], bot), [2, all - 1], 'the lives of a bot that had lost one, and how many are left'); a.need(await both(9000, () => b.eval(() => __pf.B.rs.ph === 'turn' && __pf.B.rs.cur === __pf.Net.uid)), 'the turn of the one who stayed never began'); await say(b, await fits(b)); a.same((await me(b)).said, 1, 'the answers of the one who stayed'); a.need(await both(9000, () => b.eval(() => __pf.B.rs.ph === 'turn' && __pf.B.rs.cur !== __pf.Net.uid)), 'nobody has the puffer after that answer');
      await a.press('#joinRoom'); a.need(await both(9000, () => a.eval(() => __pf.G.scene === 'game')), 'whoever comes back does not see the match'); await both(1000); a.same(await out(a.uid), [true, true, true], 'the same once the one who left is back');
    } } }, test: onlineTest },
  },
  online: {
    ...ROOM,
    then: async (a, b, both) => {
      a.need(await both(6000, () => a.eval(() => __pf.B.host)), 'nobody became the host'); await a.press('#botsChk'); await both(500); await a.press('#startGame'); a.need(await both(12000, async () => await b.eval(() => __pf.B.rs.ph === 'turn')), 'the match did not start in the other window');
      const answer = async (x, y) => { const w = await fits(x); await say(x, w); a.need(await both(5000, async () => (await me(y)).turn), `the answer in the ${x === a ? 'first' : 'second'} window never reached the other`); a.same((await y.eval(() => __pf.B.rs.last.a)).toLowerCase(), w.toLowerCase(), 'the answer the other window shows'); };
      if ((await me(a)).turn) await answer(a, b); await answer(b, a); await answer(a, b); await last(a, true); await both(200);         // the guest runs out of time on their last life
      a.need(await both(20000, async () => await a.eval(() => __pf.G.scene === 'over') && await b.eval(() => __pf.G.scene === 'over')), 'the match did not end with one left'); a.same([await a.text('#oTitle'), await b.text('#oTitle'), await a.eval(() => localStorage['pufferparty:wins'])], ['You win!', 'tester01 wins!', '1'], 'the results in the two windows, and the win saved');
    },
  },
  breaks: [
    { name: 'the same answer counts again', find: 'o.used.push(e.n);', put: '', test: 'a new answer that fits passes the puffer on, others do not' },
    { name: 'answers are not counted', find: "store.set('answers',", put: "store.set('answerz',", test: 'a new answer that fits passes the puffer on, others do not' },
    { name: 'How to play does not stop the fuse', find: "if(Net.solo&&G.scene==='game'){holdAt=Net.now();", put: "if(false){", test: 'alone, How to play stops the fuse' },
    { name: 'the fuse loses the time How to play was open', find: 'holdAt=0;shiftSolo(Net.now()-from)', put: 'holdAt=0', test: 'alone, How to play stops the fuse' },
    { name: 'the fuse never gets shorter', find: 'start-FUSE_STEP*rs.ra', put: 'start', test: 'the time gets shorter with every answer' },
    { name: 'a pop costs nothing', find: 'o.lv[u]=left?0:Math.max(0,(o.lv[u]|0)-1);', put: '', test: 'out of time costs a life, and the last life loses' },
    { name: 'the winner is not found', find: 'if(alive.length===1)win=alive[0];', put: 'if(alive.length===1)win=null;', test: 'the last one left wins' },
    { name: 'the host never reads the answers of others', find: 'const o=Net.others.get(u),pa=o&&parseAttempt(o.a,rs);', put: 'const pa=null;', test: 'online' },
    { name: 'the best run is not kept', find: "store.set('streak',st)", put: '0' },
    { name: 'a pop does not end a run', find: "(o.lv[u]|0)-1);o.st[u]=0;", put: "(o.lv[u]|0)-1);", test: 'your best run counts answers in a row, a pop starts it again, and the end lists both' },
    { name: 'the best run in the results is the last one', find: "b.textContent=String(rs.bs[u]|0)", put: "b.textContent=String(rs.st[u]|0)", test: 'your best run counts answers in a row, a pop starts it again, and the end lists both' },
    { name: 'players who are out still get the puffer', find: 'if(rs.out.indexOf(v)<0)return v}return null}', put: 'return v}return null}', test: 'whoever is out is passed over, and the results go by who lasted longest' },
    { name: 'the bots play on without you', find: '||!humansAlive(o).length)return endRS(o,now);\n  o.rd++', put: ')return endRS(o,now);\n  o.rd++', test: 'whoever is out is passed over, and the results go by who lasted longest' },
    { name: 'the first one out comes before those who lasted', find: 'o.eo=(o.eo|0)+1;o.el[u]=o.eo}\n  o.pop=', put: 'o.eo=(o.eo|0)-1;o.el[u]=o.eo}\n  o.pop=', test: 'whoever is out is passed over, and the results go by who lasted longest' },
    { name: 'the category never changes', find: 'if(o.cc>=o.cn){', put: 'if(o.cc>=99){', test: 'after enough answers there is a new category, with more time for that turn' },
    { name: 'no more time for a new category', find: 'bonus=NEWCAT_BONUS', put: 'bonus=0', test: 'after enough answers there is a new category, with more time for that turn' },
    { name: 'typing has to be perfect', find: 'if(p){let e;try{e=DWE.check(p,text)}', put: 'if(p){let e;try{e=c.map.get(norm(text))||null}', test: 'a slip of the finger counts, another spelling of the same does not, and a word has to be right' },
    { name: 'word rounds take a slip too', find: 'if(p){let e;try{e=DWE.check(p,text)}catch(err){e=undefined}if(e!==undefined)', put: 'if(c.words)return check0(Object.assign({},c,{words:0}),text);if(p){let e;try{e=DWE.check(p,text)}catch(err){e=undefined}if(e!==undefined)', test: 'a slip of the finger counts, another spelling of the same does not, and a word has to be right' },
    { name: 'a match keeps the lives of the last one', find: 'rs.lv[u]=LIVES;rs.sc[u]=0;', put: 'rs.lv[u]=prev&&prev.lv[u]||LIVES;rs.sc[u]=0;' },
    { name: 'a new round keeps the category', find: 'o.rd++;o.ra=0;setCat(o,pickCat(o));', put: 'o.rd++;o.ra=0;o.used=[];', test: 'after a pop the next one begins a new round, with another category and more time again, but less than in the round before' },
    { name: 'whoever popped begins the new round', find: 'o.cur=nextAlive(o,o.pop?o.pop.u:o.cur);', put: '', test: 'after a pop the next one begins a new round, with another category and more time again, but less than in the round before' },
    { name: 'the new round keeps the short fuse', find: 'o.rd++;o.ra=0;', put: 'o.rd++;', test: 'after a pop the next one begins a new round, with another category and more time again, but less than in the round before' },
    { name: 'every round is as long as the first', find: 'FUSE0-ROUND_CUT*(rs.rd-1)', put: 'FUSE0', test: 'after a pop the next one begins a new round, with another category and more time again, but less than in the round before' },
    { name: 'the puffer pops the moment the time is up', find: 'rs.dur+POP_LAG', put: 'rs.dur', test: 'an answer sent a blink after the time is up still counts, a little later it is too late' },
    { name: 'answers after the time is up count too', find: 'const GRACE=400;', put: 'const GRACE=4000;', test: 'an answer sent a blink after the time is up still counts, a little later it is too late' },
    { name: 'there are always three bots', find: 'Net.solo?1+G.soloBots', put: 'Net.solo?4', test: 'you play as many bots as you pick, another day too, and the results name your deepest answer' },
    { name: 'the number of bots is not kept', find: "store.set('bots',G.soloBots);", put: '', test: 'you play as many bots as you pick, another day too, and the results name your deepest answer' },
    { name: 'the deepest answer is the last one', find: 'if(R&&R>=(o.dp[u]|0))', put: 'if(R)', test: 'you play as many bots as you pick, another day too, and the results name your deepest answer' },
    { name: 'a new host begins all over', find: 'const base=B.lastRS?copy(B.lastRS):lobbyRS(null);', put: 'const base=lobbyRS(null);', test: 'online, when the host leaves the match goes on without them, and they can only watch when they come back' },
    { name: 'whoever left stays in the match', find: 'if(isBot(u)||isHere(u)||u===rs.cur)continue;', put: 'continue;', test: 'online, when the host leaves the match goes on without them, and they can only watch when they come back' },
  ],
};
