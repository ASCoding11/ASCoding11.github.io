// Hype Cycle Exchange: the solo Daily Challenge, which needs no server, and getting back into a class game (hosted here with a made-up results file)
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
  const names = await t.eval(() => [...document.querySelectorAll('[id^=row-]')].map(e => e.id.slice(4))), of = f => Object.fromEntries(names.map(f)); t.need(names.length > 1, 'no companies to trade');
  const rounds = [1, 2].map(k => ({ title: 'Round ' + k, macro: 'Made up', moves: of(n => [n, { pct: 0.1, why: 'Made up' }]), prices: of((n, i) => [n, 50 + k * 5 + i]) }));
  await t.page.setInputFiles('#roundsFile', { name: 'rounds.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(rounds)) });
  await t.press('#hostForm button[type=submit]'); await t.needs(() => document.querySelector('#game').checkVisibility(), 2000, 'the hosted game did not open'); return t.eval(() => localStorage['hce.code']);
};

export default {
  still: true, ready: () => window.HCEDaily || document.querySelector('#notice'),
  rules: {
    'the Daily can be played and is saved': async t => { await t.run(500); t.need(await shown(t, '#landing'), 'no start screen'); t.same(await notice(t), '', 'the notice when all is well'); await playDaily(t); },
    'the Daily can be played when Firebase is blocked': async t => {
      await without(t, 'gone'); t.need(await shown(t, '#landing'), 'no start screen');
      await t.eval(() => { document.querySelector('#joinCode').value = 'ABCDE'; document.querySelector('#joinName').value = 'Ann'; }); await t.press('#joinForm button'); t.check(/reload this page/.test(await t.text('#joinMsg')), 'Join did not say to reload');
      t.check(/Daily Challenge still works/.test(await notice(t)), 'nothing says the class games are out and the Daily is not'); await playDaily(t);
      await t.press('#dBack'); t.check(await shown(t, '#landing') && /class games/.test(await notice(t)), 'back on the start screen, the reason is gone');
    },
    'the Daily can be played when the server refuses, and Join says why not': async t => {
      await without(t, 'Promise.reject(new Error("down"))'); t.need(await shown(t, '#landing'), 'no start screen');
      await t.eval(() => { document.querySelector('#joinCode').value = 'ABCDE'; document.querySelector('#joinName').value = 'Ann'; }); await t.press('#joinForm button'); t.check(/Not connected/.test(await t.text('#joinMsg')), 'Join did not say it is not connected'); await playDaily(t);
    },
    'the start screen opens when the server never answers': async t => { await without(t, 'new Promise(() => {})'); t.need(await shown(t, '#landing'), 'no start screen'); await playDaily(t); },
    'a class game opens again after a reload, and after the Daily': async t => {
      const code = await host(t); await t.load(true); await t.run(500); t.need(await shown(t, '#game'), 'the class game did not open again');
      t.url += '?mode=daily'; await t.load(); await t.run(3500); t.check(await shown(t, '#dailyView') && !(await shown(t, '#game')), 'the Daily link did not open the Daily');
      await t.press('#dBack'); await t.run(500); t.check(await shown(t, '#game'), 'closing the Daily did not go back to the class game'); t.same([await notice(t), await t.eval(() => localStorage['hce.code'])], ['', code], 'the notice and the saved game');
    },
    'a class game opens by itself when the lookup works again': async t => {
      await host(t); await without(t, '{ const c = firebase.firestore().collection; let n = 0; firebase.firestore().collection = p => (n++ ? c(p) : { doc: () => ({ get: () => Promise.reject(new Error("offline")) }) }); }', true);
      t.check(await shown(t, '#landing') && /keeps trying/.test(await notice(t)), 'nothing says it keeps trying'); await t.run(3000); t.check(await shown(t, '#game'), 'the class game did not open by itself'); t.same(await notice(t), '', 'the notice over the class game');
    },
    'a first sign-in that fails late says nothing once connected': async t => {
      await without(t, '(window.__n = (window.__n || 0) + 1) > 1 ? __real() : new Promise((_, no) => setTimeout(() => no(new Error("late")), 6000))'); await t.eval(() => dispatchEvent(new Event('online'))); await t.run(1000);
      t.same(await notice(t), '', 'the notice once connected'); await t.run(4000); t.same(await notice(t), '', 'the notice after the first try failed');
    },
    'a class game that can not be looked up is kept, one that is gone is not': async t => {
      const code = await host(t); await without(t, 'firebase.firestore().collection = () => ({ doc: () => ({ get: () => Promise.reject(new Error("offline")) }) })', true);
      t.check(await shown(t, '#landing') && (await notice(t)).includes(code), 'nothing says the class game could not be opened'); t.same(await t.eval(() => localStorage['hce.code']), code, 'the saved game after a failed lookup');
      await t.page.unroute(/gstatic\.com\/firebasejs/); await t.db.write([['fs/games/' + code, null]], t.page); await t.load(true); await t.run(500); t.check(await shown(t, '#landing'), 'no start screen'); t.same(await t.eval(() => localStorage['hce.code'] || ''), '', 'the saved game once it is gone');
    },
    'no word about connecting once connected': async t => { await t.load(true); await t.press('#dailyPlay'); await t.run(3500); await t.press('#dBack'); t.same(await notice(t), '', 'the notice after the Daily'); },
  },
  breaks: [
    { name: 'the Daily is not saved', file: 'daily.js', find: 'localStorage.setItem(k, JSON.stringify(v))', put: 'void 0', test: 'the Daily can be played and is saved' },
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
