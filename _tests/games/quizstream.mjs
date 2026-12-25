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
    'what you miss comes back soon, what you know does not, and nine right answers lead to the fastest car': async t => {
      // from standing still at the same place on the straight: how fast after five seconds on the throttle
      const fast = async () => { await t.eval(() => { const S = kid().__ss, c = S.race.me, a = S.posAt(60, 0); Object.assign(c, { x: a.x, z: a.z, h: a.h, idx: a.i, P: 60, s: 60, lat: 0, k: 0, v: 0, ex: null }); }); await t.key('ArrowUp', 5000); return t.eval(() => kid().__ss.race.me.v); }, seen = [];
      await race(t); await asked(t); const missed = await see(t, '#qzQ'); await answer(t, false); t.same(await see(t, '#qzTag'), 'CAR 1950S', 'the car after a wrong answer in the oldest one'); await t.run(3200); const slow = await fast();
      for (let i = 0; i < 9; i++) { await asked(t); seen.push(await see(t, '#qzQ')); await answer(t); await t.run(1300); }
      const at = seen.indexOf(missed); t.check(at > 0 && at < 8, `the question you missed came back as number ${at + 1} of the next ${seen.length} (0: never)`); t.same(new Set(seen).size, 9, 'different questions among the nine you knew');
      t.same(await see(t, '#qzTag'), 'CAR ROCKET', 'the car after nine right answers'); const v = await fast(); t.check(v > slow * 1.5, `after five seconds the first car does ${slow.toFixed(0)} m/s and the last one ${v.toFixed(0)}`);
      await answer(t); t.same(await see(t, '#qzTag'), 'CAR ROCKET', 'the car after one more right answer');
    },
    'the numbers of every race and visit add up, and the best car and finish stay': { spec: { flags: { 'quizstream:me:lens12': '{"ok":5,"no":3,"rc":2,"lv":4,"bp":2}' } }, test: async t => {
      await race(t); await answer(t); await t.run(1300); await answer(t, false); await t.run(3200); await leave(t); await t.run(2500); t.same(await board(t), [['Kim 01 (you)', '6', '4', '60%', '1990s', '2', 'P2']], 'the class board after one right and one wrong answer more');
      await room(t); await t.until(racing, 100); await tap(t, '#ready').catch(() => {}); await t.needs(racing, 15000, 'the second race never started'); t.same(await see(t, '#qzTag'), 'CAR 1950S', 'the car at the start of the second race'); await answer(t); await t.run(1300); await leave(t); await t.run(2500);
      const row = ['Kim 01 (you)', '7', '4', '64%', '1990s', '2', 'P2']; t.same(await board(t), [row], 'the class board after the second race'); await t.load(true); await set(t); await t.needs(() => document.querySelectorAll('#boardRows tr').length, 5000, 'the class board is empty after opening the page again'); t.same(await board(t), [row], 'the class board after opening the page again');
    } },
    'the class board puts the most right answers first, for today or for everyone': async t => {
      const now = await t.eval(() => Date.now()), put = (n, ok, no, more) => t.db.write([['rooms/qz-lens12/players/' + n, { n, c: '#ff2a36', x: 0, z: 0, h: 0, ts: now, ok, no, rc: 1, bp: 3, lv: 2, ...more }]], null), who = async () => (await board(t)).map(r => r[0]);
      await set(t); await t.run(500); t.check(await t.seen('#boardEmpty'), 'an empty class board does not say so'); await put('Ana', 9, 3); await put('Ben', 9, 1); await put('Cal', 30, 0, { ts: now - 20 * 3600e3, lv: 9, bp: 1, rc: 6 }); await put('Dee', 12, 12); await put('Eli', 0, 0); await put('Fay', 0, 2, { bp: 0, rc: 0, lv: 0 }); await t.run(300);
      t.same(await who(), ['Dee', 'Ben', 'Ana', 'Fay'], 'today, from the top'); t.same((await board(t))[3], ['Fay', '0', '2', '0%', '1950s', '0', '–'], 'who has nothing right and never finished'); await t.page.selectOption('#boardWhen', 'all'); await t.run(100); t.same(await who(), ['Cal', 'Dee', 'Ben', 'Ana', 'Fay'], 'everyone, from the top'); t.same((await board(t))[0], ['Cal', '30', '0', '100%', 'Rocket', '6', 'P1'], 'the line of the best');
      await put('Ana', 40, 3); await t.run(300); t.same((await who())[0], 'Ana', 'the top after Ana answered more, with the page still open');
    },
    'a half-written set is still there, and a set you change keeps its code': async t => {
      const list = () => t.eval(() => [...document.querySelectorAll('#sets li span')].map(e => e.textContent)), row = i => t.eval(i => [...document.querySelectorAll('#qs .q')[i].querySelectorAll('textarea,input')].map(e => e.value), i), shared = () => t.needs(() => !document.querySelector('#vSet').hidden, 15000, 'saving the set never ended');
      await t.press('#newSet'); await t.page.fill('#setTitle', 'Planets'); await t.page.selectOption('#setSecs', '30'); await t.page.fill('#qs .q:nth-child(1) textarea', 'Which is the biggest?'); await t.page.fill('#qs .q:nth-child(1) input.right', 'Saturn'); await t.load(true);
      t.check((await list()).length === 1 && (await list())[0].startsWith('Planets'), 'your sets after closing the page halfway: ' + JSON.stringify(await list())); await t.press('#sets [data-edit]'); t.same([await t.page.inputValue('#setTitle'), await t.page.inputValue('#setSecs'), await row(0)], ['Planets', '30', ['Which is the biggest?', 'Saturn', '', '', '']], 'what you had typed');
      await t.page.fill('#qs .q:nth-child(1) input:nth-child(2)', 'Mars'); await t.press('#share'); await shared(); const code = await t.text('#shareCode'), sent = () => JSON.parse(t.db.at(`rooms/qz-${code.toLowerCase()}/players/${t.uid}/q`)); t.same(sent().q, [['Which is the biggest?', 'Saturn', 'Mars']], 'the questions the class gets');
      await t.load(true); await t.press('#sets [data-edit]'); await t.page.fill('#qs .q:nth-child(1) input.right', 'Jupiter'); await t.press('#share'); await shared(); t.same(await t.text('#shareCode'), code, 'the class code after changing the set'); t.same([sent().s, sent().q], [30, [['Which is the biggest?', 'Jupiter', 'Mars']]], 'the time and questions the class gets after the change'); await t.press('#setBack'); t.same((await list()).length, 1, 'sets in your list');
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
    { name: 'a missed question never comes back', file: 'quiz.js', find: 'queue.splice(Math.min(4, queue.length), 0, asking.qi);', put: '', test: 'what you miss comes back soon, what you know does not, and nine right answers lead to the fastest car' },
    { name: 'newer cars are no faster', file: 'quiz.js', find: 'me.qv = ERAS[lvl].v; me.qa = ERAS[lvl].a;', put: '', test: 'what you miss comes back soon, what you know does not, and nine right answers lead to the fastest car' },
    { name: 'every race starts the numbers again', find: 'base={ok:b.ok|0,no:b.no|0,rc:b.rc|0,lv:b.lv|0,bp:b.bp|0};', put: 'base={ok:0,no:0,rc:0,lv:0,bp:0};', test: 'the numbers of every race and visit add up, and the best car and finish stay' },
    { name: 'the last car replaces the best one', find: 'lv:Math.max(base.lv,o.lv|0)', put: 'lv:o.lv|0', test: 'the numbers of every race and visit add up, and the best car and finish stay' },
    { name: 'the class board is in no order', find: 'rows.sort((a,b)=>(b.ok|0)-(a.ok|0)||(a.no|0)-(b.no|0)||', put: 'rows.sort((a,b)=>', test: 'the class board puts the most right answers first, for today or for everyone' },
    { name: 'Today shows everyone', find: '(!day||t-(+r.ts||0)<16*3600e3)', put: 'true', test: 'the class board puts the most right answers first, for today or for everyone' },
    { name: 'what was half written is lost', find: "ls.set('drafts',[{id:editing.id,title,secs,rows,paste}].concat(", put: "void([{id:editing.id,title,secs,rows,paste}].concat(", test: 'a half-written set is still there, and a set you change keeps its code' },
    { name: 'a changed set gets another code', find: "let code=it.code&&it.uid===uid?it.code:'';", put: "let code='';", test: 'a half-written set is still there, and a set you change keeps its code' },
    { name: 'the class board never hears from the others', find: 'boardVal=s.val()||{};drawBoard()', put: 'boardVal={};drawBoard()', test: 'online' },
    { name: 'the score is not kept', find: 'ls.set(scoreKey(),m);', put: '' },
    { name: 'answers fall off the screen', file: 'quiz.js', find: "'#qzA{display:grid;", put: "'#qzA{margin-top:900px;display:grid;", size: 'phone' },
  ],
};
