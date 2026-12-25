// Showdown: no-limit Hold'em against bots or friends
const act = async (t, k) => { if (t.touch) await t.press(`#actions [data-a=${k}]`); else await t.key(k); };
const mine = t => t.needs(() => { const v = __sd.myView(); return v && v.myTurn; }, 60000, 'it was never your turn');
const cheap = async (t, n) => { for (let i = 0; i < n; i++) { await mine(t); await act(t, await t.eval(() => __sd.myView().toCall) > 200 ? 'f' : 'c'); await t.run(300); } };
const menu = async t => { await t.press('#bLeave'); if (await t.seen('#leaveYes')) await t.press('#leaveYes'); await t.needs(() => __sd.G.mode === 'attract', 500, 'Leave did not go back to the menu'); };
// practice against one bot, with these cards: yours, the bot's (which has `chips` left) and the five on the table
const duel = async (t, me, bot, table, chips = 2000) => {
  await t.press('details:has([data-opt=seats]) summary'); await t.press('[data-opt=seats] [data-v="2"]'); await t.press('#practice'); await mine(t);
  await t.eval(([me, bot, table, chips]) => { const E = __sd.G.E, c = __sd.strCards, f = c(table); E.holes = E.seats.map(s => (s ? c(s.bot ? bot : me) : null)); E.seats.find(s => s && s.bot).st = chips - 20; E.deck.push(f[4], 0, f[3], 0, f[2], f[1], f[0], 0); E.changed(); }, [me, bot, table, chips]);
};
const allIn = async t => { await t.press('#actions [data-to]:not(:first-child)'); await act(t, 'r'); await t.needs(() => __sd.G.S.ph === 'show', 20000, 'the hand never ended'); await t.run(300); };
const chips = t => t.eval(() => __sd.G.S.seats.map(s => s && s.s).filter(x => x !== null));

export default {
  query: '?test', limit: 180,
  ready: () => window.__sd && __sd.G.S,
  start: async t => { await t.page.fill('#name', 'Tester'); await t.press('#practice'); await mine(t); },
  playing: () => __sd.G.mode === 'practice' && !!__sd.G.S, now: () => [__sd.G.S.id, __sd.G.S.q, __sd.G.S.ph, __sd.G.S.seats.map(s => s && s.s)],
  play: t => cheap(t, 2), more: t => cheap(t, 1),       // (no pause: practice has no timer, the table waits for you)
  restart: async t => { await menu(t); await t.press('#practice'); await mine(t); }, fresh: () => { const v = __sd.myView(); return __sd.G.S.id === 1 && v.s.s + v.s.b === 2000; },
  toSave: async t => { await act(t, await t.eval(() => __sd.myView().toCall) > 0 ? 'f' : 'c'); await t.until(() => __sd.G.S.ph === 'show', 60000); await t.run(300); await menu(t); },
  saves: ['sd:name', 'sd:pstats', 'sd:av'], saved: () => [document.querySelector('#name').value, localStorage['sd:pstats'], document.querySelector('#foot').textContent],

  rules: {
    'poker hands rank in the right order': async t => {
      const l = [['AsKhQd9c7s3h2d', 'Ace high'], ['2s2hAdKc9s7h4d', 'Pair of Twos'], ['3s3h2d2c9s7hKd', 'Two pair, Threes and Twos'], ['2s2h2dKcAs9h7d', 'Three Twos'], ['As2h3d4c5s9hKd', 'Straight, Five high'], ['TsJhQdKcAs2h2d', 'Straight, Ace high'], ['2s4s6s8s9sAhAd', 'Flush, Nine high'], ['2s2h2d3c3sAhKd', 'Full house, Twos full of Threes'], ['2s2h2d2cAsKhQd', 'Four Twos'], ['Ah2h3h4h5hKsKd', 'Straight flush, Five high'], ['ThJhQhKhAh2s2d', 'Royal flush']];
      const r = await t.eval(l => l.map(([c]) => { const s = __sd.evalHand(__sd.strCards(c), 7); return [s, __sd.handName(s)]; }), l); t.same(r.map(x => x[1]), l.map(x => x[1]), 'what the hands are called'); r.slice(1).forEach((x, i) => t.check(x[0] > r[i][0], `“${x[1]}” should beat “${r[i][1]}”`));
      t.same(await t.eval(() => ['AsKhQdJc9s8h2d', 'AhKsQcJd9h7s3c'].map(c => __sd.evalHand(__sd.strCards(c), 7)).reduce((a, b) => a - b)), 0, 'the same best five cards should be a tie');
    },
    'the better hand takes what both put in, and no more': async t => {
      await duel(t, 'AsAh', 'KsKh', '2c7d9hJc3d', 100); await allIn(t); t.same(await chips(t), [2100, 0], 'chips after aces beat kings, who had only 100');
      t.check(/wins \(200\) with Pair of Aces/.test(await t.eval(() => __sd.G.S.log.join('\n'))), 'the log does not say who won and with what'); t.same(await t.eval(() => JSON.parse(localStorage['sd:pstats'] || '{}')), { h: 1, big: 100 }, 'hands played and the biggest pot won');
      await menu(t); await t.load(true); t.check((await t.text('#foot')).startsWith('Practice: 1 hands played, biggest pot won 100'), 'the menu after opening the game again: ' + await t.text('#foot'));
    },
    'losing everything offers a rebuy': async t => {
      await duel(t, '7c2d', 'AsAh', 'Kc9d8h4c3d', 5000); await t.eval(() => { const E = __sd.G.E, b = E.seats.find(s => s && s.bot), act = E.act; E.act = function (i, k, a) { return act.call(this, i, this.seats[i] === b ? 'c' : k, a); }; });   // the bot calls
      await allIn(t); t.same(await chips(t), [0, 7000], 'chips after seven-two ran into aces'); await t.press('#rebuy'); await t.needs(() => __sd.G.S.id === 2 && __sd.G.S.ph === 'pre', 12000, 'no new hand after the rebuy'); t.same(await t.eval(() => { const s = __sd.G.S.seats.find(s => s && !s.bot); return s.s + s.b; }), 2000, 'chips after buying in again');
    },
    'folding costs only the blind': async t => { await duel(t, '7c2d', 'AsAh', 'Kc9d8h4c3d'); await act(t, 'f'); await t.run(500); t.same([await chips(t), await t.eval(() => __sd.G.S.ph)], [[1990, 2010], 'show'], 'chips after folding the small blind'); },
    // three players all in with 100, 300 and 1,000: the shortest has the best hand, the longest the worst
    'all in for less wins only the main pot': async t => {
      const r = await t.eval(() => {
        let now = 0; const c = __sd.strCards, T = new __sd.Table({ seats: 6, sb: 10, bb: 20, stack: 1000, timer: 0, bots: 0, diff: 2 }, () => now); for (const [u, n] of [['a', 100], ['b', 300], ['c', 1000]]) T.seats[T.seatHuman(u, u, 0)].st = n; T.startHand();
        const at = u => T.seatOf(u), f = c('2c7d9hJc3d'); T.holes[at('a')] = c('AsAh'); T.holes[at('b')] = c('KsKh'); T.holes[at('c')] = c('QsQh'); T.deck.push(f[4], 0, f[3], 0, f[2], f[1], f[0], 0);
        for (let i = 0; i < 6 && T.turn >= 0; i++) T.act(T.turn, 'r', 9999); for (let i = 0; i < 60 && T.ph !== 'show'; i++) { now += 500; T.tick(); } return ['a', 'b', 'c'].map(u => T.seats[at(u)].st);
      }); t.same(r, [300, 400, 700], 'chips of the three after the hand');
    },
  },
  online: {
    join: async (t, room) => { await t.page.fill('#name', t.uid.slice(0, 8)); await t.press('details:has([data-opt=seats]) summary'); await t.press('[data-opt=bots] [data-v="0"]'); await t.page.fill('#room', room); await t.press('#joinRoom'); await t.needs(() => __sd.G.mode === 'online', 12000, 'could not get to the table: ' + await t.text('#netMsg')); },
    players: () => (__sd.G.S ? __sd.G.S.seats.filter(s => s && !s.bot && !s.g).length : 0),
    // each sees only their own cards, and a bet in one window arrives in the other
    then: async (a, b, both) => {
      a.need(await both(12000, async () => await b.eval(() => __sd.G.S.ph === 'pre' && !!__sd.G.hole)), 'the second player never got any cards'); const E = await a.eval(() => [__sd.G.E.holes[__sd.G.E.seatOf(__sd.G.me)], __sd.G.E.holes[__sd.G.E.seats.findIndex(s => s && s.u !== __sd.G.me)]]);
      a.same(await b.eval(() => __sd.G.hole), E[1], 'the second player’s own cards'); a.same(await a.eval(() => __sd.G.hole), E[0], 'the dealer’s own cards'); a.same(await b.eval(() => __sd.G.S.seats.map(s => s && s.sh).filter(Boolean)), [], 'cards of others that the second window was sent');
      const first = await a.eval(() => __sd.myView().myTurn) ? a : b, other = first === a ? b : a; await first.key('ArrowUp'); await first.key('ArrowUp'); const to = await first.eval(() => +document.querySelector('#rn').value); a.check(to > 40, 'the bet did not go up with the arrow key: ' + to); await first.key('r');
      a.need(await both(4000, async () => await other.eval(() => __sd.myView().myTurn)), 'the raise never arrived in the other window'); a.same(await other.eval(() => [__sd.myView().S.cb, __sd.myView().toCall]), [to, to - 20], 'the bet to call in the other window'); await other.key('c');
      a.need(await both(6000, async () => await a.eval(() => __sd.G.S.ph === 'flop') && await b.eval(() => __sd.G.S.ph === 'flop')), 'the call did not bring the flop in both windows'); a.same(await b.eval(() => __sd.G.S.bd), await a.eval(() => __sd.G.S.bd), 'the flop in the other window');
    },
  },
  breaks: [
    { name: 'a flush loses to a straight', find: 'if(fl>=0)return fl;\n  const sh=sHigh(all);if(sh>=0)return 4<<20|sh<<16;', put: 'const sh=sHigh(all);if(sh>=0)return 4<<20|sh<<16;\n  if(fl>=0)return 3<<20|fl&65535;', test: 'poker hands rank in the right order' },
    { name: 'the worse hand wins', find: 'let top=-1;for(const i of p.e)top=Math.max(top,sc[i]);', put: 'let top=9e9;for(const i of p.e)top=Math.min(top,sc[i]);', test: 'the better hand takes what both put in, and no more' },
    { name: 'practice hands are not counted', find: "store.set('pstats',st);", put: '', test: 'the better hand takes what both put in, and no more' },
    { name: 'the rebuy does nothing', find: "if(b.id==='rebuy')doRebuy();", put: '', test: 'losing everything offers a rebuy' },
    { name: 'a fold gives nothing to the winner', find: 's.st+=amt;s.w=amt;', put: 's.w=amt;', test: 'folding costs only the blind' },
    { name: 'the shortest stack takes it all', find: 'const m=Math.min(...lv.map(i=>c[i]));', put: 'const m=Math.max(...lv.map(i=>c[i]));', test: 'all in for less wins only the main pot' },
    { name: 'the dealer ignores what others do', find: "E.act(i,f[2],+f[3]||0);", put: '0;', test: 'online' },
    { name: 'the bots never act', find: 'if(!this.botAt)this.botAt=now+', put: 'if(1)this.botAt=now+9e9+' },
  ],
};
