// Quizstream: this page, and the race in a frame inside it (Slipstream with quiz.js). The frame has a clock, a database and a
// picture of its own, so `tie` moves them together with the page's.
const tie = () => {
  const w = () => document.querySelector('#game').contentWindow, run = __clk.run, away = __clk.away;
  window.kid = () => (w() && w().__ss && w().__ss.quiz ? w() : null);
  __clk.run = async (ms, until) => {
    for (let left = ms; left > .001; left -= 50) {
      const k = Math.min(50, left); if (await run(k, until) && until) return true;
      if (window.__fireIn && !__fireIn.tied) { const f = __fireIn; window.__fireIn = o => { f(o); if (w() && w().__fireIn) w().__fireIn(o); }; __fireIn.tied = true; }
      if (w() && w().__clk && /slipstream/.test(w().location.pathname)) { w().__clk.draw = __clk.draw; await w().__clk.run(k); if (until && until()) return true; }
    }
    return !until;
  };
  __clk.away = on => { away(on); if (kid()) kid().__clk.away(on); };
};
const tap = async (t, sel) => { const l = t.page.frameLocator('#game').locator(sel).first(); await (t.touch ? l.tap({ timeout: 8000 }) : l.click({ timeout: 8000 })); await t.run(50); };
const set = t => t.press('#readySets [data-ready="0"]');
// from a set's page to the lobby of the room
const room = async (t, both) => {
  await t.page.fill('#name2', 'Kim ' + t.uid.slice(6, 8)); await t.press('#together'); const t0 = Date.now(); let ok;
  while (!(ok = await t.eval(() => !!kid() && kid().__ss.mode === 'online' && kid().__ss.state === 'lobby')) && Date.now() - t0 < 60000) { await (both || (ms => t.run(ms)))(100); await new Promise(r => setTimeout(r, 5)); }
  t.need(ok, 'the race never opened'); await t.eval(both => { if (!both) __clk.settle(); kid().__clk.settle(); return kid().__clk.run(Math.max(17, __clk.now - kid().__clk.now)); }, !!both);
};
const racing = () => !!kid() && kid().__ss.state === 'race' && !kid().__ss.race.attract && kid().__ss.Net.now() > kid().__ss.race.go;
const race = async t => { await set(t); await room(t); await tap(t, '#ready'); await t.needs(racing, 15000, 'ready, and the race never started'); };
const asked = t => t.needs(() => kid().__ss.quiz.auto, 16000, 'no question came up');
// answer the question that is up: with the right answer or a wrong one, by its number or a tap
const answer = async (t, right = true) => {
  await asked(t); const i = await t.eval(right => { const d = kid().document, a = QuizstreamHost.set.q.find(q => q.q === d.querySelector('#qzQ').textContent).a[0]; return [...d.querySelectorAll('#qzA button span')].findIndex(s => (s.textContent === a) === right); }, right);
  if (t.touch) await tap(t, `#qzA button:nth-child(${i + 1})`); else await t.key(String(i + 1)); return i;
};
const see = (t, sel) => t.eval(sel => kid().document.querySelector(sel).textContent.trim(), sel);
const board = t => t.eval(() => [...document.querySelectorAll('#boardRows tr')].map(r => [...r.children].slice(1).map(c => c.textContent)));
const leave = async t => { await (t.touch ? tap(t, '#pauseBtn') : t.key('Escape')); await tap(t, '#pause .qzExit'); await t.needs(() => document.querySelector('#play').hidden, 2000, 'leaving the race did not lead back to the class board'); };

export default {
  ready: () => document.querySelectorAll('#readySets button').length > 0,
  opened: t => t.eval(tie),
  parked: ['#vSet'],                     // the page behind the race
  start: race, playing: racing,
  now: () => { const c = kid().__ss.race.me; return [c.P.toFixed(1), kid().__ss.quiz.auto]; },
  play: async t => {
    await (t.touch ? t.run(2500) : t.key('ArrowUp', 2500)); t.check(await t.eval(() => kid().__ss.race.me.P) > 8, 'the car did not move'); await asked(t); await t.run(300);
    const out = await t.eval(() => { const w = kid(), r = [...w.document.querySelectorAll('#qzA button, #qzQ')].map(e => e.getBoundingClientRect()); return r.length < 3 || r.some(r => r.left < 0 || r.top < 0 || r.right > w.innerWidth || r.bottom > w.innerHeight || r.height < 12); }); t.check(!out, 'the question or an answer is outside the screen');
    await answer(t); await t.run(1500);
  },
  limit: 240, still: true,                           // (the page itself: the race draws in its frame, and the picture must change)
  pause: t => (t.touch ? tap(t, '#pauseBtn') : t.key('Escape')), paused: () => !kid().document.querySelector('#pause').hidden, resume: t => tap(t, '#resume'), runsOn: true,   // (a room's race goes on for everybody)
  more: t => (t.touch ? t.run(700) : t.key('ArrowUp', 700)),
  restart: async t => { await leave(t); await t.fits('the class board'); await room(t); await t.until(racing, 100); await tap(t, '#ready').catch(() => {}); }, fresh: () => kid().__ss.race.me.P < 80,
  toSave: leave, saves: ['quizstream:name', 'quizstream:me:lens12'], saved: () => [localStorage['quizstream:me:lens12'], document.querySelector('#name').value],

  rules: {
    'a right answer gives a newer car, a wrong one takes it back': async t => {
      await race(t); t.same(await see(t, '#qzTag'), 'CAR 1950S', 'the car at the start'); await answer(t); t.same([await see(t, '#qzTag'), await t.eval(() => kid().__ss.race.me.qe)], ['CAR 1960S', 1], 'the car after a right answer'); await t.run(1300); t.check(!await t.eval(() => kid().__ss.quiz.auto), 'the wheel does not come back after the answer');
      await answer(t); t.same(await see(t, '#qzTag'), 'CAR 1970S', 'the car after two right answers'); const w = (await t.run(1300), await answer(t, false)); t.same(await see(t, '#qzTag'), 'CAR 1960S', 'the car after a wrong answer'); t.check(/^Not quite/.test(await see(t, '#qzMsg')), 'a wrong answer says: ' + await see(t, '#qzMsg'));
      t.check(await t.eval(w => { const b = [...kid().document.querySelectorAll('#qzA button')], q = QuizstreamHost.set.q.find(q => q.q === kid().document.querySelector('#qzQ').textContent); return b[w].className === 'no' && b.find(x => x.className === 'ok').querySelector('span').textContent === q.a[0]; }, w), 'the right answer is not the green one');
    },
    'not answering in time is a wrong answer': async t => { await race(t); await answer(t); await t.run(1300); await asked(t); await t.run(19000); t.same(await see(t, '#qzMsg'), '', 'after 19 of the 20 seconds'); await t.run(1500); t.check(/^Out of time\. .*Back to the 1950s/.test(await see(t, '#qzMsg')), 'when the time is up it says: ' + await see(t, '#qzMsg')); t.same(await see(t, '#qzTag'), 'CAR 1950S', 'the car'); },
    'answers, cars and finishes go on the class board and stay': async t => {
      await race(t); await answer(t); await t.run(1300); await answer(t, false); await t.run(3200);
      await t.eval(() => { const S = kid().__ss, R = S.race, c = R.me, L = S.track.L, P = R.laps * L - 150, a = S.posAt(P, 0), now = (S.Net.now() - R.go) / 1000; Object.assign(c, { x: a.x, z: a.z, h: a.h, idx: a.i, P, s: P % L, lat: 0, k: R.laps - 1, v: 40, lastCross: now - 1, ex: null }); });
      await t.page.keyboard.down('ArrowUp'); const ok = await t.until(() => !kid().document.querySelector('#results').hidden, 12000); await t.page.keyboard.up('ArrowUp'); t.need(ok, 'no results after the last lap'); await t.run(300); t.same(await see(t, '#qzRes'), 'Questions: 1 of 2 right · best car: the 1960s rear-engine cigar', 'the results'); await tap(t, '#results .qzExit'); await t.run(2500);
      const row = ['Kim 01 (you)', '1', '1', '50%', '1960s', '1', 'P1']; t.same(await board(t), [row], 'the class board'); await t.load(true); await set(t); await t.needs(() => document.querySelectorAll('#boardRows tr').length, 5000, 'the class board is empty after opening the page again'); t.same(await board(t), [row], 'the class board after opening the page again');
    },
    'a set you write gets a code that opens it': async t => {
      await t.press('#newSet'); await t.page.fill('#setTitle', 'Rivers'); await t.page.evaluate(() => { document.querySelector('.paste').open = true; }); await t.page.fill('#pasteBox', 'Which is a river?\nNile\nSahara\nAlps\n\nWhich sea is salty?\nDead Sea\nNone'); await t.press('#pasteAdd'); t.check(/^Added 2 questions\./.test(await t.text('#editMsg')), 'pasting two questions says: ' + await t.text('#editMsg'));
      await t.press('#addQ'); await t.page.fill('#qs .q:last-child textarea', 'Half a question'); await t.press('#share'); t.check(/^The outlined questions need/.test(await t.text('#editMsg')), 'a question without answers can be shared: ' + await t.text('#editMsg')); await t.press('#qs .q:last-child [data-del]'); await t.press('#share'); await t.needs(() => !document.querySelector('#vSet').hidden, 15000, 'saving the set never ended');
      const code = await t.text('#shareCode'); t.check(/^[A-Z2-9]{6}$/.test(code), 'the class code is “' + code + '”'); await t.press('#setBack'); await t.eval(() => localStorage.removeItem('quizstream:sets')); await t.load(true); await t.page.fill('#name', 'Kim'); await t.page.fill('#code', code.toLowerCase()); await t.press('#join'); await t.needs(() => !document.querySelector('#vSet').hidden, 15000, 'the code did not open the set');
      t.same([await t.text('#lobTitle'), await t.text('#lobSub')], ['Rivers', '2 questions · 20 seconds each'], 'the set the code opened'); await t.press('#setBack'); await t.page.fill('#code', 'abcdef'); await t.press('#join'); await t.needs(() => /^No class is using the code ABCDEF/.test(document.querySelector('#homeMsg').textContent), 15000, 'a code nobody has does not say so');
    },
  },
  online: {
    join: async (t, name, seat, both) => { await set(t); await room(t, seat ? both : null); },
    players: () => (kid() ? kid().__ss.Net.liveHumans().length : 0),
    then: async (a, b, both) => {
      await tap(a, '#ready'); await tap(b, '#ready'); a.need(await both(20000, async () => await a.eval(racing) && await b.eval(racing)), 'both are ready and the race never starts'); a.same(await a.eval(() => kid().__ss.race.cars.length), 2, 'cars in a race of two (a quiz race has no bots)');
      a.need(await both(9000, () => a.eval(() => kid().__ss.quiz.auto)), 'no question came up'); await answer(a); await both(2500); const p = await a.eval(() => { const c = kid().__ss.race.me; return [c.x, c.z]; }), q = await b.eval(() => { const c = kid().__ss.race.cars.find(c => c.ctrl === 'remote'); return [c.x, c.z, c.qe, c.name]; });
      const d = Math.hypot(p[0] - q[0], p[1] - q[1]); a.check(d < 12, `the other window sees your car ${d.toFixed(0)} m from where it is`); a.same(q.slice(2), [1, 'Kim 01'], 'the car (1960s) and the name the other window sees'); a.same(((await board(b))[0] || []).slice(0, 3), ['Kim 01', '1', '0'], 'your line on the other window’s class board');
    },
  },
  breaks: [
    { name: 'right answers change nothing', file: 'quiz.js', find: 'setLevel(lvl + 1);', put: '', test: 'a right answer gives a newer car, a wrong one takes it back' },
    { name: 'a wrong answer costs nothing', file: 'quiz.js', find: 'setLevel(lvl - 1);', put: '', test: 'a right answer gives a newer car, a wrong one takes it back' },
    { name: 'the time never runs out', file: 'quiz.js', find: 'if (left <= 0) answer(-1);', put: '', test: 'not answering in time is a wrong answer' },
    { name: 'races are not counted', file: 'quiz.js', find: 'cur.counted = true; tot.rc++;', put: 'cur.counted = true;', test: 'answers, cars and finishes go on the class board and stay' },
    { name: 'the last answer never reaches the class board', find: 'if(waitMs<=0)go();else pushT=setTimeout(go,waitMs);', put: '', test: 'answers, cars and finishes go on the class board and stay' },
    { name: 'a set is saved without its last question', find: 'const body=pack(set),parts=[];', put: 'const body=pack({title:set.title,secs:set.secs,q:set.q.slice(0,-1)}),parts=[];', test: 'a set you write gets a code that opens it' },
    { name: 'the class board never hears from the others', find: 'boardVal=s.val()||{};drawBoard()', put: 'boardVal={};drawBoard()', test: 'online' },
    { name: 'the score is not kept', find: 'ls.set(scoreKey(),m);', put: '' },
    { name: 'answers fall off the screen', file: 'quiz.js', find: "'#qzA{display:grid;", put: "'#qzA{margin-top:900px;display:grid;", size: 'phone' },
  ],
};
