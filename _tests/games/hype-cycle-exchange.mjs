// Hype Cycle Exchange: the Daily Challenge on your own, and a class game with a host. The real results file isn't in the repo: this one is made up
const S = t => t.eval(() => HCEDaily._state()), num = s => +s.replace(/[^\d.−-]/g, '').replace('−', '-');
const row = i => `#dMarket .mrow:nth-child(${i})`, buy = async (t, i, q, side = 'buy') => { await t.page.fill('#dQty', String(q)); await t.press(`${row(i)} .${side}`); };
const price = async (t, i) => num(await t.text(`${row(i)} .pv`)), lock = async t => { await t.press('#dGo2'); await t.needs(() => HCEDaily._state().phase === 'results', 1000, 'the round was not played'); };
const next = async t => { await t.press('#dNext'); await t.run(200); };
const rest = async t => { while ((await S(t)).phase !== 'done') { if ((await S(t)).phase === 'trade') await lock(t); await next(t); } };
const card = () => [document.querySelector('#dailyCardStatus').textContent.replace(/New market in.*/, ''), document.querySelector('#dailyPlay').textContent];
const day = (date, you, mkt) => [`hce.daily.${date}`, JSON.stringify({ v: 1, date, practice: false, phase: 'done', final: { you, mkt } })];
const R = (title, a, b, was) => ({ title, macro: title + ' happened.', prices: { AAA: a, BBB: b }, moves: { AAA: { pct: a / was[0] - 1, story: 'Apples.' }, BBB: was[1] ? { pct: b / was[1] - 1, story: 'Bananas.' } : { pct: 0, delisted: true, story: 'Gone.' } } });
const FILE = { securities: [{ t: 'AAA', label: 'AAA', name: 'Apple Carts', start: 100 }, { t: 'BBB', label: 'BBB', name: 'Banana Stands', start: 50 }], rounds: [R('Year One: rain', 150, 40, [100, 50]), R('Year Two: sun', 200, 0, [150, 40]), R('Year Three: snow', 100, 0, [200, 0])] };

// when the server can't be reached
// (these open the page without waiting for the start screen: whether it comes is what they test)
const away = test => ({ test, spec: { ready: () => window.HCEDaily } });
const seen = s => { const e = document.querySelector(s); return !!e && e.checkVisibility(); };
const shown = (t, s) => t.eval(seen, s), notice = t => t.eval(() => (document.querySelector('#notice').hidden ? '' : document.querySelector('#notice').textContent));
// five rounds: buy ten of the first company, lock in, look at the result, go on
const playDaily = async t => {
  await t.press('#dailyPlay'); t.need(await shown(t, '#dailyView'), 'the Daily did not open');
  await t.press('#dailyView .act .buy');
  for (let i = 0; i < 5; i++) { await t.press('#dGo'); await t.press('#dNext'); }
  t.check(await t.eval(() => window.HCEDaily._state().phase === 'done' && !!window.HCEDaily._state().final), 'the Daily did not finish');
  t.check(await t.eval(() => Object.keys(localStorage).some(k => k.startsWith('hce.daily.') && JSON.parse(localStorage[k]).phase === 'done')), 'the finished Daily was not saved');
  t.same(await notice(t), '', 'the notice while the Daily is open');
};
// opens the page again as a new visitor with Firebase out of reach: no script at all ('gone'), or one whose sign-in ends as `signIn` says
// (`stay`: still signed in, and `signIn` is code to run after the script)
const without = async (t, signIn, stay) => {
  await t.page.route(/gstatic\.com\/firebasejs/, r => (signIn === 'gone' ? r.abort() : /firebase-app-/.test(r.request().url()) ? r.fulfill({ contentType: 'text/javascript', body: stay ? `${t.db.script()};${signIn};` : `localStorage.removeItem('__uid');${t.db.script()};window.__real = firebase.auth().signInAnonymously;firebase.auth().signInAnonymously = () => ${signIn};` }) : r.fallback()));
  await t.load(true); await t.run(3500);
};
const host = async t => {
  await t.page.setInputFiles('#roundsFile', { name: 'rounds.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(FILE)) });
  await t.press('#hostForm button[type=submit]'); await t.needs(() => document.querySelector('#game').checkVisibility(), 2000, 'the hosted game did not open'); return t.eval(() => localStorage['hce.code']);
};

export default {
  still: true, ready: () => window.HCEDaily && (HCEDaily.isOpen() || !document.querySelector('#landing').hidden || !document.querySelector('#game').hidden), start: t => t.press('#dailyPlay'), playing: () => HCEDaily.isOpen() && !document.querySelector('#dPlay').hidden, now: () => HCEDaily._state(),
  play: async t => { await buy(t, 2, 10); await buy(t, 3, 5, 'sell'); await lock(t); await t.run(500); await t.fits('results'); await next(t); },
  pause: t => t.press('#dBack'), paused: () => !HCEDaily.isOpen() && !document.querySelector('#landing').hidden, resume: t => t.press('#dailyPlay'),       // (no clock in the Daily: leaving it for the menu and coming back)
  more: async t => { await buy(t, 1, 3); await lock(t); await next(t); },
  restart: async t => { await rest(t); await t.fits('final results'); await t.press('.d-actions button:nth-child(2)'); }, fresh: () => { const s = HCEDaily._state(); return s.practice && s.round === 0 && s.cash === 10000 && !s.trades; },
  toSave: t => t.press('#dBack'), saves: ['hce.daily.2026-12-20'], saved: card,

  rules: {
    'shares are worth the new price after every round': async t => {
      await t.press('#dailyPlay'); const p0 = await price(t, 2), q0 = await price(t, 3); await buy(t, 2, 20); await buy(t, 3, 10, 'sell'); const cash = 10000 - 20 * p0 + 10 * q0; t.same([num(await t.text('#dCash')), num(await t.text('#dValue')), await t.text(row(2) + ' .pos'), await t.text(row(3) + ' .pos')], [+cash.toFixed(2), 10000, 'Own 20', 'Short 10'], 'cash, value and shares after buying 20 and shorting 10');
      await lock(t); const p1 = await price(t, 2), q1 = await price(t, 3), v = +(cash + 20 * p1 - 10 * q1).toFixed(2); t.check(p1 !== p0 && q1 !== q0, 'the prices did not move'); t.same(num(await t.text('#dValue')), v, `the value with the first at ${p1} and the shorted one at ${q1}`); t.check(await t.eval(b => document.querySelector(b).disabled, row(2) + ' .buy'), 'trading goes on after the round');
      t.same(await t.eval(() => { const a = JSON.stringify(HCEDaily.generate('daily-2026-12-20')), r = Math.random; Math.random = () => 0.1; const b = JSON.stringify(HCEDaily.generate('daily-2026-12-20')); Math.random = r; return a === b && a !== JSON.stringify(HCEDaily.generate('daily-2026-12-21')); }), true, 'one market a day, the same for everyone');
    },
    'nobody can spend or short more than they have': async t => {
      await t.press('#dailyPlay'); const p = await price(t, 2), most = Math.floor(10000 / p + 1e-9); await buy(t, 2, most + 1); t.same([await t.text('#dMsg'), await t.text('#dCash')], [`Not enough cash. You can buy up to ${most} shares of ${await t.text(row(2) + ' .co b')}.`, '$10,000.00'], 'after buying one too many');
      await buy(t, 2, most + 1, 'sell'); t.same([await t.text('#dMsg'), await t.text('#dTrades')], ["That short is too big. Your shorts can't be worth more than your whole portfolio.", '0'], 'after shorting one too many'); await buy(t, 2, most, 'sell'); t.same([await t.text(row(2) + ' .pos'), await t.text('#dTrades')], ['Short ' + most, '1'], 'after shorting as many as allowed');
    },
    'the day counts once, with its streak and best return': async t => {
      await t.eval(l => l.forEach(([k, v]) => { localStorage[k] = v; }), [day('2026-12-15', 0.3, 0.1), day('2026-12-18', 0.1, 0.05), day('2026-12-19', -0.1, 0.05)]); await t.load(true); await t.press('#dailyPlay'); await rest(t);      // all in cash: 0%
      const mkt = await t.eval(() => HCEDaily._state().final.mkt), won = mkt < 0, stats = () => t.eval(() => [...document.querySelectorAll('.d-stats .v')].map(v => v.textContent)), want = ['4', won ? '75%' : '50%', '3', '3', '+30.0%'];
      t.same([await t.text('.d-badge'), await t.text('.d-big')], [won ? 'You beat the market' : 'The market won today', '0.0%'], `the result in cash, with the market at ${mkt}`); t.same(await stats(), want, 'days played, days won, streak, best streak and best return');
      await t.load(true); t.same(await stats(), want, 'the result after opening the page again'); await t.press('#dBack'); t.same((await t.eval(card))[1], 'See today\'s result', 'the button on the menu'); await t.press('#dailyPlay'); t.same([await t.seen('#dPlay'), await stats()], [false, want], 'pressing it: the result again, no second go');
    },
    'the Daily can be played when Firebase is blocked': away(async t => {
      await without(t, 'gone'); t.need(await shown(t, '#landing'), 'no start screen');
      await t.eval(() => { document.querySelector('#joinCode').value = 'ABCDE'; document.querySelector('#joinName').value = 'Ann'; }); await t.press('#joinForm button'); t.check(/reload this page/.test(await t.text('#joinMsg')), 'Join did not say to reload');
      t.check(/Daily Challenge still works/.test(await notice(t)), 'nothing says the class games are out and the Daily is not'); await playDaily(t);
      await t.press('#dBack'); t.check(await shown(t, '#landing') && /class games/.test(await notice(t)), 'back on the start screen, the reason is gone');
    }),
    'the Daily can be played when the server refuses, and Join says why not': away(async t => {
      await without(t, 'Promise.reject(new Error("down"))'); t.need(await shown(t, '#landing'), 'no start screen');
      await t.eval(() => { document.querySelector('#joinCode').value = 'ABCDE'; document.querySelector('#joinName').value = 'Ann'; }); await t.press('#joinForm button'); t.check(/Not connected/.test(await t.text('#joinMsg')), 'Join did not say it is not connected'); await playDaily(t);
    }),
    'the start screen opens when the server never answers': away(async t => { await without(t, 'new Promise(() => {})'); t.need(await shown(t, '#landing'), 'no start screen'); await playDaily(t); }),
    'a class game opens again after a reload, and after the Daily': async t => {
      const code = await host(t); await t.load(true); await t.run(500); t.need(await shown(t, '#game'), 'the class game did not open again');
      t.url += '?mode=daily'; await t.load(); await t.run(3500); t.check(await shown(t, '#dailyView') && !(await shown(t, '#game')), 'the Daily link did not open the Daily');
      await t.press('#dBack'); await t.run(500); t.check(await shown(t, '#game'), 'closing the Daily did not go back to the class game'); t.same([await notice(t), await t.eval(() => localStorage['hce.code'])], ['', code], 'the notice and the saved game');
    },
    'a class game opens by itself when the lookup works again': away(async t => {
      await host(t); await without(t, '{ const c = firebase.firestore().collection; let n = 0; firebase.firestore().collection = p => (n++ ? c(p) : { doc: () => ({ get: () => Promise.reject(new Error("offline")) }) }); }', true);
      t.check(await shown(t, '#landing') && /keeps trying/.test(await notice(t)), 'nothing says it keeps trying'); await t.run(3000); t.check(await shown(t, '#game'), 'the class game did not open by itself'); t.same(await notice(t), '', 'the notice over the class game');
    }),
    'a first sign-in that fails late says nothing once connected': away(async t => {
      await without(t, '(window.__n = (window.__n || 0) + 1) > 1 ? __real() : new Promise((_, no) => setTimeout(() => no(new Error("late")), 6000))'); await t.eval(() => dispatchEvent(new Event('online'))); await t.run(1000);
      t.same(await notice(t), '', 'the notice once connected'); await t.run(4000); t.same(await notice(t), '', 'the notice after the first try failed');
    }),
    'a class game that can not be looked up is kept, one that is gone is not': away(async t => {
      const code = await host(t); await without(t, 'firebase.firestore().collection = () => ({ doc: () => ({ get: () => Promise.reject(new Error("offline")) }) })', true);
      t.check(await shown(t, '#landing') && (await notice(t)).includes(code), 'nothing says the class game could not be opened'); t.same(await t.eval(() => localStorage['hce.code']), code, 'the saved game after a failed lookup');
      await t.page.unroute(/gstatic\.com\/firebasejs/); await t.db.write([['fs/games/' + code, null]], t.page); await t.load(true); await t.run(500); t.check(await shown(t, '#landing'), 'no start screen'); t.same(await t.eval(() => localStorage['hce.code'] || ''), '', 'the saved game once it is gone');
    }),
    'no word about connecting once connected': async t => { await t.load(true); await t.press('#dailyPlay'); await t.run(3500); await t.press('#dBack'); t.same(await notice(t), '', 'the notice after the Daily'); },
  },
  // a class game: the host on a computer with the made-up file, a player on a phone
  online: {
    stays: Infinity, size2: 'phone', players: () => (document.querySelector('#game').hidden ? 0 : 1 + document.querySelectorAll('#board tr[data-id]').length),
    join: async (t, room, seat) => {
      if (!seat) { await t.page.setInputFiles('#roundsFile', { name: 'rounds.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(FILE)) }); await t.run(200); await t.press('#hostForm button'); await t.needs(() => document.querySelector('#hostCode').textContent.length === 5, 5000, 'could not open a class game'); t.db.code = await t.text('#hostCode'); return; }
      await t.page.fill('#joinCode', t.db.code.toLowerCase()); await t.page.fill('#joinName', 'Pat'); await t.press('#joinForm button'); await t.needs(() => !document.querySelector('#game').hidden, 5000, 'could not join: ' + await t.text('#joinMsg'));
    },
    then: async (a, b, both) => {
      const trade = async (t, side, q) => { await b.page.fill('#qty', String(q)); await b.press(`#row-${t} .${side}`); await both(300); return b.text('#tradeMsg'); }, worth = async () => [await b.text('#sAfter'), await a.text('#board .val')];
      const open = async () => { await a.press('#openBtn'); a.need(await both(3000, () => b.eval(() => document.querySelector('#phaseChip').textContent === 'Trading open')), 'trading did not open for the player'); }, reveal = async () => { await a.press('#revealBtn'); await both(800); };
      await a.fits('hosting'); await a.page.selectOption('#durSel', '60'); await both(300); a.same(await b.eval(() => document.querySelector('#row-AAA .buy').disabled), true, 'Buy before trading opens is off'); await open(); await b.fits('trading');
      a.same([await trade('AAA', 'buy', 10), await trade('BBB', 'sell', 10), await b.text('#sCash')], ['Bought 10 AAA at $100.00.', 'Shorted 10 BBB at $50.00.', '$9,500.00'], 'two trades'); await a.press('#closeBtn'); await both(500); await reveal();
      a.same(await worth(), ['$10,420.00', '$10,420.00'], 'worth after tax in both windows: 9,500 + 10 x 150 - 10 x 40, less 30% of the 600 gained');
      await open(); a.same(await trade('AAA', 'sell', 5), 'Sold 5 AAA at $150.00. Gain $250.00, tax paid $75.00.', 'selling after one year'); await b.load(true); await both(500); a.same([await b.text('#row-AAA .pos'), await b.text('#sCash')], ['Own 5', '$10,175.00'], 'the player after opening the page again'); await a.press('#closeBtn'); await both(500); await reveal();
      a.same([await b.text('#row-BBB .px .chg'), await b.eval(() => document.querySelector('#row-BBB .buy').disabled)], ['Bankrupt', true], 'a stock at zero'); await open(); a.same(await trade('AAA', 'sell', 5), 'Sold 5 AAA at $200.00. Gain $500.00, tax paid $75.00.', 'selling after two years, at 15%');
      await a.run(56000); await b.run(56000); a.need(await both(6000, async () => await b.text('#phaseChip') === 'Trading closed' && await a.eval(() => !document.querySelector('#revealBtn').disabled)), 'trading does not close when the minute is over'); await a.press('#revealBtn'); await both(14500);
      a.same([await a.text('#pdSub'), await b.text('#pdSub'), await b.text('#pdMe')], ['Pat wins!', 'You win!', 'You finished #1 of 1 with $10,950.00 (+9.5%).'], 'the podium in the two windows'); await b.press('#pdClose'); await both(300); a.same([await b.seen('#pdStage'), await b.seen('#tab-podium')], [false, true], 'the podium on screen and its button, after closing it');
    },
  },
  breaks: [
    { name: 'shares keep the price they were bought at', file: 'daily.js', find: 'const revealedCount = () => S.round + (S.phase === "trade" ? 0 : 1);', put: 'const revealedCount = () => S.round;', test: 'shares are worth the new price after every round' },
    { name: 'money can be spent twice', file: 'daily.js', find: 'if (cash < -.005){', put: 'if (false){', test: 'nobody can spend or short more than they have' },
    { name: 'a missed day keeps the streak', file: 'daily.js', find: 'dayNum(d.date) === dayNum(prev) + 1 ? run + 1 : 1', put: 'true ? run + 1 : 1', test: 'the day counts once, with its streak and best return' },
    { name: 'long-term gains are taxed at 30%', find: 'heldYears(lot) >= LT_YEARS ? LT_RATE : ST_RATE', put: 'false ? LT_RATE : ST_RATE', test: 'online' },
    { name: 'the clock runs out and nothing happens', find: 'if (left <= 0 && isHost && !busy) hostUpdate(', put: 'if (false) hostUpdate(', test: 'online' },
    { name: 'the day is not saved', file: 'daily.js', find: 'const save = () => { if (S && !S.practice) store.set(key(S.date), S); };', put: 'const save = () => {};' },
    { name: 'Lock in does nothing', file: 'daily.js', find: '$("dGo2").addEventListener("click", lockIn);', put: '', size: 'phone' },
    { name: 'no Firebase, no page', find: 'if (!linked) cantReach(', put: 'if (!linked) void (', test: 'the Daily can be played when Firebase is blocked' },
    { name: 'the start screen waits for the sign-in', find: 'if (!code && $("landing").hidden) showLanding();', put: '', test: 'the Daily can be played when the server refuses, and Join says why not' },
    { name: 'nobody gives up on a silent server', find: '}, 3000);', put: '}, 3e8);', test: 'the start screen opens when the server never answers' },
    { name: 'closing the Daily forgets the class game', find: 'if (apart) showNotice(apart); resume(); }', put: 'if (apart) showNotice(apart); }', test: 'a class game opens again after a reload, and after the Daily' },
    { name: 'a failed lookup drops the saved game', find: 'if (g && !g.exists) store.del', put: 'if (!g || !g.exists) store.del', test: 'a class game that can not be looked up is kept, one that is gone is not' },
    { name: 'it says connecting for good', find: 'if (!apart && (!uid || looking)) cantReach(', put: 'if ($("landing").hidden) cantReach(', test: 'no word about connecting once connected' },
    { name: 'one failed lookup and it gives up', find: 'lookAgain = setTimeout(resume,', put: 'lookAgain = setTimeout(() => {},', test: 'a class game opens by itself when the lookup works again' },
    { name: 'an old failure speaks up after all', find: 'if (uid) return; // a later try got through first', put: '', test: 'a first sign-in that fails late says nothing once connected' },
  ],
};
