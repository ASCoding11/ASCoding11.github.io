// Top Bins: name as much of a list as you can in three minutes
import { football, name, mode, overOnPhone, KIT, DAY, NIGHT, midnight, nightBreak } from './_football.mjs';
import { fourInARow, seen, EVE, WON, LOST, counted, notCounted } from './_daily.mjs';
const list = t => t.eval(() => __game.L[__game.S.i].e.map(e => e[1])), half = l => Math.ceil(l.length / 2);
const outside = t => t.eval(() => { const l = __game.L[__game.S.i], on = l.e.map(e => e[1]); return { player: ['Wayne Hennessey', 'Gianluigi Buffon', 'Manuel Neuer'], club: ['Wrexham', 'Hull City', 'Fulham'], nation: ['Peru', 'Wales', 'Japan'] }[l.type].concat(__game.ITEMS[l.type].map(i => i.label)).find(n => __game.ITEMS[l.type].some(i => i.label === n) && !on.includes(n)); });
const left = async t => { const [m, s] = (await t.text('#clock')).split(':'); return m * 60 + +s; }, near = (a, b) => Math.abs(a - b) <= 1;
const share = async (t, button) => { await t.eval(() => { navigator.clipboard.writeText = async s => { window.__copied = s; }; }); await t.press(button); return t.eval(() => window.__copied); };
const AWAY = 'the clock runs on while you are away, and it can be over when you come back', END = 'the end shows the places you found, the time it took and the names you missed', NAMES = 'a name counts without its accents, as a nickname or as another name of the club or country', PLACE = 'a name fills its own place, on every list';
const ROUND = 'every list comes round once before any comes again, and a day always has the same one', BOX = 'the arrow keys and a click choose from the names under the box', STATS = 'the stats show the wins, the streak, the bar of today and the time to the next list', MISSED = 'a missed day ends the streak, and the best streak stays';
const WAITS = 'before Start the clock stands still, nothing can be typed and no name shows', MORE = 'Unlimited deals list after list, each with a full clock and nothing found, and the one of the day keeps the names you had', SENT = 'the leaderboards get how many names you found, won or lost, and nothing from Unlimited', OFFER = 'the box offers names of the right kind, most of them not on the list';
const full = async t => parseInt(await t.text('#secs')) * 60, found = async t => parseInt(await t.text('#found'));
// a player with six days behind him, five won and the last four in a row, who last played on this day
const played = last => ({ flags: { ...seen('top-bins'), 'daily:top-bins': JSON.stringify({ v: 1, days: { [last]: { done: true, win: true, score: 7, tries: null, time: 60, dist: '7' } }, played: 6, wins: 5, streak: 4, maxStreak: 4, last, dist: { 2: 1, 7: 3, 8: 2 } }) } });
const stats = async t => { const o = {}; for (const [k, id] of [['played', '#fbP'], ['percent', '#fbW'], ['streak', '#fbS'], ['best', '#fbM']]) o[k] = +await t.text(id); return o; }, win = async t => { await t.press('#start'); const l = await list(t); for (const x of l.slice(0, half(l))) await name(t, x); await t.press('#giveUp'); return half(l); };

export default {
  ...football('top-bins'),
  start: t => t.press('#start'),
  playing: () => __game.S.t0 > 0 && !__game.S.done, now: () => [__game.S.f, document.querySelector('#clock').textContent],
  runsOn: true,                              // the three minutes go on under How to play, as they do when the page is closed
  play: async t => { const l = await list(t); await name(t, l[0]); await name(t, await outside(t)); await name(t, l[1]); },
  more: async t => name(t, (await list(t))[2]),
  restart: async t => { await mode(t, 'unl'); await t.press('#start'); for (const n of new Set(await list(t))) if (await t.eval(() => !__game.S.done)) await name(t, n); await t.needs(() => __game.S.done && document.querySelector('#res .lbl').textContent === 'Top bins!', 100, 'the whole list did not end it'); await notCounted(t, 'top-bins'); await t.press('#nextB'); await t.press('#start'); },
  fresh: () => !__game.S.f.length && document.querySelector('[data-m=unl]').classList.contains('on'),
  saved: () => [__game.S.f, document.querySelector('#slots').textContent],

  rules: {
    [NIGHT]: midnight('top-bins', t => t.press('#start'), async t => { const l = await list(t); for (const x of l.slice(0, half(l))) await name(t, x); await t.press('#giveUp'); }),
    'half of the list is a win, and only names on it count': { spec: fourInARow('top-bins'), test: async t => {
      const l = await list(t), n = half(l); await t.press('#start'); await name(t, await outside(t)); t.same(await t.text('#found'), `0 of ${l.length} found`, 'after a name that is not on the list'); await name(t, l[0]); await name(t, l[0]); t.same(await t.text('#found'), `1 of ${l.length} found`, 'after the same name twice');
      for (const x of l.slice(1, n)) await name(t, x); t.same(await t.eval(() => [...document.querySelectorAll('.slots .ok .nm')].map(e => e.textContent)), l.slice(0, n), 'the names in their places'); await t.press('#giveUp');
      t.same(await t.text('#res .big'), `${n} / ${l.length}`, 'the score at the end'); await counted(t, 'top-bins', { ...WON, score: n, dist: { [Math.min(10, n)]: 1 } }, () => __game.S.done && !document.querySelector('#res').hidden);
    } },
    'after three minutes it is over, and less than half is a loss': { spec: fourInARow('top-bins'), test: async t => {
      const l = await list(t), n = half(l) - 1; await t.press('#start'); const at = await t.eval(() => __clk.now); for (const x of l.slice(0, n)) await name(t, x); await t.run(178000 - await t.eval(at => __clk.now - at, at)); t.need(await t.eval(() => !__game.S.done), 'it ended before the three minutes were over'); t.check(/^0:0[12]$/.test(await t.text('#clock')), 'the clock near the end: ' + await t.text('#clock'));
      await t.run(3000); t.same([await t.text('#res .lbl'), await t.text('#res .big')], ["Time's up", `${n} / ${l.length}`], 'the words at the end'); await counted(t, 'top-bins', { ...LOST, score: n, dist: { [n]: 1 } }, () => __game.S.done);
    } },
    [AWAY]: { spec: fourInARow('top-bins'), test: async t => {
      const l = await list(t); await t.press('#start'); await name(t, l[0]); await name(t, l[1]); const a = await left(t); await mode(t, 'unl'); await t.run(60000); await mode(t, 'daily'); const b = await left(t); t.check(near(a - b, 60), `a minute in Unlimited took ${a - b} seconds off the clock`);
      // the page closed and opened again when `s` seconds have gone by since Start (the test's own clock begins again with the page)
      const back = async s => { await t.eval(([k, s]) => { const o = JSON.parse(localStorage[k]); o.t0 = Date.now() - __clk.now - s * 1000; localStorage[k] = JSON.stringify(o); }, ['top-bins:day:' + DAY, s]); await t.load(true); await t.run(500); return s + await t.eval(() => __clk.now) / 1000; };
      const gone = await back(100), c = await left(t); t.check(near(c, 180 - gone), `the clock after opening the game again: ${c} instead of ${180 - gone}`); await t.run(5000); t.check(near(c - await left(t), 5), 'the clock stands still after opening the game again'); t.same(await t.text('#found'), `2 of ${l.length} found`, 'what was found');
      await back(200); t.need(await t.eval(() => __game.S.done), 'the three minutes went by with the page closed, and it is not over'); t.same(await t.text('#res .big'), `2 / ${l.length}`, 'the score then'); await counted(t, 'top-bins', { ...LOST, score: 2, dist: { 2: 1 } }, () => __game.S.done);
    } },
    [END]: { spec: fourInARow('top-bins'), test: async t => {
      const l = await list(t), mine = [1, 3, 4], squares = l.map((_, i) => (mine.includes(i) ? '🟩' : '⬛')).join(''); await t.press('#start'); const at = await t.eval(() => __clk.now); for (const i of mine) await name(t, l[i]); await t.run(40000);
      await t.eval(() => { window.__yes = window.confirm; window.confirm = () => false; }); await t.press('#giveUp'); t.need(await t.eval(() => !__game.S.done && !document.querySelector('.slots .miss')), '“Give up” did not wait for a yes'); await t.eval(() => { window.confirm = window.__yes; }); await t.press('#giveUp');
      const took = await t.eval(at => (__clk.now - at) / 1000, at), stood = await left(t); t.check(near(stood, 180 - took), `the clock at the end: ${stood} after ${took} seconds`); await t.run(5000); t.same(await left(t), stood, 'the clock five seconds later'); await t.press('#fbSt .x');
      t.same([await t.text('#res .sq'), await t.eval(() => [...document.querySelectorAll('.slots .miss .nm')].map(e => e.textContent))], [squares, l.filter((_, i) => !mine.includes(i))], 'the squares and the names that were missed'); t.check(near(await t.eval(d => JSON.parse(localStorage['daily:top-bins']).days[d].time, DAY), took), 'the time in the record');
      await t.load(true); const [head, row] = (await share(t, '#shareB')).split('\n'), n = head.match(/\d+/g).map(Number); t.same([n.slice(0, 3), row], [[50, 3, l.length], squares], 'the number of the list, the score and the squares in what is shared'); t.check(near(n[3] * 60 + n[4], took), `the time in what is shared: ${head}`);
    } },
    [NAMES]: async t => {
      for (const type of ['player', 'club', 'nation']) {
        // the list of this kind with the most other spellings, on the day it comes round; what is typed for each: the last other spelling, or the name in plain letters
        const l = await t.eval(type => {
          const plain = s => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase(), other = e => { const s = e[2] ? e[2].split('|').pop() : e[1]; return plain(s) !== e[1] && plain(s) !== e[1].toLowerCase() && /^[ -~]+$/.test(plain(s)) ? plain(s) : ''; };
          const most = Math.max(...__game.L.filter(l => l.type === type).map(l => l.e.filter(other).length)), i = __game.L.findIndex(l => l.type === type && l.e.filter(other).length === most); for (let d = 0; d < 99 && (__game.S.i !== i || d < 1); d++) { __fb.setToday(FBK.addDays('20261220', d)); __game.setMode('daily'); }
          return __game.S.i === i && __game.L[i].e.map((e, j) => [j, other(e), e[1]]).filter(x => x[1]);
        }, type); t.need(l && l.length > 2, `no list of this kind with other spellings: ${type}`); await t.press('#start');
        for (const [i, typed, full] of l) { await name(t, typed); t.same(await t.eval(i => document.querySelectorAll('.slots li')[i].querySelector('.nm').textContent, i), full, `the place for “${typed}”`); }
      }
    },
    [PLACE]: async t => {
      const wrong = await t.eval(() => {
        const out = []; __game.L.forEach((l, i) => { for (let d = 0; d < 99 && __game.S.i !== i; d++) { __fb.setToday(FBK.addDays('20261220', d)); __game.setMode('daily'); }
          l.e.forEach((e, j) => { const S = __game.S, it = __game.ITEMS[l.type].find(x => x.label === e[1]), got = () => S.f.map(k => l.e[k][1]).join(' and '); S.t0 = Date.now(); S.done = false; S.f = []; __game.guess(it); const once = got(); __game.guess(it); if (once !== e[1]) out.push(`${e[1]} fills the place of ${once || 'nobody'}`); else if (got() !== e[1]) out.push(`${e[1]} twice fills ${got()}`); }); }); return out;
      }); wrong.forEach(w => t.bad('named: ' + w));
    },
    [ROUND]: async t => {
      const [n, got] = await t.eval(() => [__game.L.length, [...Array(__game.L.length * 2).keys()].map(d => { __fb.setToday(FBK.addDays('20261220', d)); __game.setMode('daily'); return document.querySelector('#title').textContent; })]), first = got.slice(0, n);
      t.same(new Set(first).size, n, `different lists in ${n} days`); t.same(got.slice(n), first, 'the lists of the next round'); await t.load(true); t.same(await t.text('#title'), first[0], 'the list of the day after opening the game again');
    },
    [BOX]: async t => {
      // two letters of a name on the list, not found yet, that is not the first under the box; how far down it is
      const offer = async () => { const found = await t.eval(() => __game.S.f.map(i => __game.L[__game.S.i].e[i][1])); for (const n of await list(t)) { if (found.includes(n)) continue; await t.page.fill('#pick input', n.slice(0, 2)); await t.run(50); const at = await t.eval(n => [...document.querySelectorAll('#pick .sugg li')].findIndex(e => e.firstChild.textContent === n), n); if (at > 0) return [n, at]; } t.need(false, 'no name on this list comes second under the box'); };
      const places = () => t.eval(() => [...document.querySelectorAll('.slots .ok .nm')].map(e => e.textContent).sort()); await t.press('#start'); await t.run(300);
      const [a, i] = await offer(); for (let k = 0; k < i; k++) await t.key('ArrowDown'); await t.key('Enter'); await t.run(200); t.same(await places(), [a], `the names found after ${i} times down and Enter`); t.same(await t.eval(() => document.querySelector('#pick input').value), '', 'what is left in the box');
      const [b, j] = await offer(); await t.press(`#pick .sugg li:nth-child(${j + 1})`); await t.run(200); t.same(await places(), [a, b].sort(), `the names found after a click on the name in place ${j + 1}`);
    },
    [STATS]: { spec: played(EVE), test: async t => {
      await t.press('#fbStats'); t.same(await stats(t), { played: 6, percent: 83, streak: 4, best: 4 }, 'the stats before'); await t.press('#fbSt .x'); const n = await win(t), bar = Math.min(10, n); await t.needs(() => !document.querySelector('#fbSt').hidden, 3000, 'the stats did not open at the end');
      const look = async when => {
        t.same(await stats(t), { played: 7, percent: 86, streak: 5, best: 5 }, 'the stats ' + when); t.same(await t.eval(() => [...document.querySelectorAll('#fbD .me')].map(e => [parseInt(e.parentNode.previousSibling.textContent), +e.textContent])), [[bar, ({ 2: 1, 7: 3, 8: 2 }[bar] || 0) + 1]], 'the bar of today ' + when);
        const [says, left] = await t.eval(() => { const d = new Date(), m = new Date(d); m.setHours(24, 0, 0, 0); return [document.querySelector('#fbCd').textContent, (m - d) / 1000]; }), [h, m, s] = says.split(':'); t.check(Math.abs(h * 3600 + m * 60 + +s - left) < 3, `the next list comes in ${says}, and midnight is ${left.toFixed(0)} seconds away`);
      }; await look('after a win'); await t.load(true); await t.press('#fbStats'); await look('after opening the game again');
    } },
    [MISSED]: { spec: played('20261218'), test: async t => {
      await t.press('#fbStats'); t.same(await stats(t), { played: 6, percent: 83, streak: 0, best: 4 }, 'the stats two days after the last list'); await t.press('#fbSt .x'); await win(t); await t.needs(() => !document.querySelector('#fbSt').hidden, 3000, 'the stats did not open at the end'); t.same(await stats(t), { played: 7, percent: 86, streak: 1, best: 4 }, 'the stats after a win');
    } },
    [WAITS]: async t => {
      const all = await full(t), marks = await t.eval(() => __game.L[__game.S.i].e.map(e => e[0])), names = () => t.eval(() => [...document.querySelectorAll('#slots .nm, #slots .v')].map(e => e.textContent).join(''));
      const right = async when => { t.same([await left(t), await t.seen('#start'), await t.seen('#pick input')], [all, true, false], 'the clock, Start and the box ' + when); t.same([await t.eval(() => [...document.querySelectorAll('#slots .rk')].map(e => e.textContent)), await names()], [marks, ''], 'what the places say ' + when); };
      await right('at first'); await t.run(20000); await right('20 seconds later'); await t.load(true); await right('after opening the game again'); await t.press('#start'); await t.run(5000);
      const now = await left(t); t.check(near(now, all - 5), `the clock five seconds after Start: ${now} of ${all}`); t.same([await t.seen('#start'), await t.seen('#pick input'), await names()], [false, true, ''], 'Start, the box and the names then');
    },
    [MORE]: async t => {
      const all = await full(t), l = await list(t), titles = []; await t.press('#start'); await name(t, l[1]); await name(t, l[3]); await mode(t, 'unl');
      for (let i = 1; i <= 12; i++) {
        t.same([await left(t), await found(t), await t.seen('#start')], [all, 0, true], `the clock, the names found and Start on list ${i}`); titles.push(await t.text('#title')); await t.press('#start'); await name(t, (await list(t))[0]); await t.press('#giveUp');
        t.same((await t.text('#res .big')).split(' / ')[0], '1', `the score of list ${i}`); await t.press('#nextB');
      }
      t.check(new Set(titles).size > 3, `twelve lists, and only these: ${[...new Set(titles)].join(', ')}`); const mine = () => t.eval(() => [...document.querySelectorAll('.slots .ok .nm')].map(e => e.textContent));
      await mode(t, 'daily'); t.same(await mine(), [l[1], l[3]], 'the names on the list of the day after that'); await t.load(true); t.same(await mine(), [l[1], l[3]], 'and after opening the game again');
    },
    [SENT]: { spec: fourInARow('top-bins'), test: async t => {
      await t.eval(() => { window.__sent = []; const S = BackRoomStats; for (const k of ['add', 'max', 'min']) { const f = S[k]; S[k] = (...a) => { window.__sent.push(a.join(' ')); return f.apply(S, a); }; } }); const sent = () => t.eval(() => window.__sent.splice(0).sort());
      const play = async n => { await t.press('#start'); for (const x of (await list(t)).slice(0, n)) await name(t, x); await t.press('#giveUp'); await t.run(2000); }, next = async day => { await t.press('#fbSt .x'); await t.eval(d => { __fb.setToday(d); __game.load(); }, day); };
      await mode(t, 'unl'); await play(half(await list(t))); t.same(await sent(), [], 'sent after a win in Unlimited'); await mode(t, 'daily'); await play(2); t.same(await sent(), ['found 2'], 'sent after a loss with two names');
      await next('20261221'); const n = half(await list(t)); await play(n); t.same(await sent(), ['found ' + n, 'streak 1', 'wins 1'], `sent after a win with ${n} names`); await next('20261222'); await play(0); t.same(await sent(), [], 'sent after a list without a name');
    } },
    [OFFER]: async t => {
      for (const type of ['player', 'club', 'nation']) {
        t.need(await t.eval(type => { for (let d = 0; d < 99; d++) { __fb.setToday(FBK.addDays('20261220', d)); __game.setMode('daily'); if (__game.L[__game.S.i].type === type) return true; } return false; }, type), 'no list of this kind: ' + type); await t.press('#start');
        const got = new Set(); for (const c of 'abcdefghijklmnopqrstuvwxyz') { await t.page.fill('#pick input', c); await t.run(17); for (const n of await t.eval(() => [...document.querySelectorAll('#pick .sugg li[data-i]')].map(e => e.firstChild.textContent))) got.add(n); } await t.page.fill('#pick input', '');
        const on = await list(t), others = [...got].filter(n => !on.includes(n)), known = await t.eval(() => ({ player: FBK.PL.map(p => p.name), club: Object.values(FBK.F.CLUBS).map(c => c[0]), nation: Object.values(FBK.F.NATIONS).map(c => c[0]) }));
        t.check(others.length > 2 * on.length, `on a list of ${on.length} (${type}) the box offers only ${others.length} other names`); t.same(others.filter(n => !known[type].includes(n) && Object.values(known).flat().includes(n)), [], `names of another kind on a list of this one: ${type}`);
      }
    },
    'everything can be reached on a phone when it is over': overOnPhone(async t => { await t.press('#start'); await t.press('#giveUp'); }),
  },
  breaks: [
    { name: 'the last word is enough, also when two clubs share it', find: '&&only(l.type,w[w.length-1])', put: '', test: PLACE },
    nightBreak,
    { name: 'the clock begins again when you come back', find: 'if(S.t0&&!S.done){', put: 'if(S.t0&&!S.done){S.t0=Date.now();', test: AWAY },
    { name: 'the clock stands still when you come back', find: 'if(remaining()<=0)finishNow();else tick=setInterval(onTick,250)', put: 'if(remaining()<=0)finishNow()', test: AWAY },
    { name: 'time that ran out while away is not noticed', find: 'if(remaining()<=0)finishNow();else tick=setInterval(onTick,250)', put: 'if(remaining()>0)tick=setInterval(onTick,250)', test: AWAY },
    { name: 'the squares are the first ones', find: "st.f.indexOf(i)>=0?'🟩'", put: "i<st.f.length?'🟩'", test: END },
    { name: 'the time shared is the time left', find: 'fmt(st.el)', put: 'fmt(SECS-st.el)', test: END },
    { name: 'Give up does not ask', find: "!S.done&&confirm('Give up and see the full list?')", put: '!S.done', test: END },
    { name: 'the names missed stay hidden', find: 'show=ok||S.done', put: 'show=ok', test: END },
    { name: 'accents have to be typed', file: KIT, find: ".normalize('NFD')", put: '', test: NAMES },
    { name: 'other spellings are forgotten', find: "String(e[2]||'').split('|')", put: "''.split('|')", test: NAMES },
    { name: 'the same name counts twice', find: 'if(!free.length){', put: 'if(!free.length){S.f.push(hit);render();', test: 'half of the list is a win, and only names on it count' },
    { name: 'half is not enough', find: 'n>=Math.ceil(l.e.length/2)', put: 'n>Math.ceil(l.e.length/2)', test: 'half of the list is a win, and only names on it count' },
    { name: 'the clock never ends it', find: 'function onTick(){if(remaining()<=0){finishNow();return}', put: 'function onTick(){', test: 'after three minutes it is over, and less than half is a loss' },
    { name: 'any score is a win', find: 'pass=n>=Math.ceil(l.e.length/2)', put: 'pass=true', test: 'after three minutes it is over, and less than half is a loss' },
    { name: 'every other list never comes', file: KIT, find: 'permCache[ck][((d % n) + n) % n]', put: 'permCache[ck][((d * 2 % n) + n) % n]', test: ROUND },
    { name: 'the lists come at random', find: 'const i=K.dailyIndex(L.length,SLUG)', put: 'const i=Math.floor(Math.random()*L.length)', test: ROUND },
    { name: 'Enter takes the first name, wherever the arrows are', file: KIT, find: 'hi = (hi + 1) % list.length; moved = true; mark();', put: 'mark();', test: BOX },
    { name: 'a click takes the first name', file: KIT, find: "choose(list[+li.getAttribute('data-i')])", put: 'choose(list[0])', test: BOX },
    { name: 'the win % is the number of wins', file: KIT, find: 'Math.round(100 * o.wins / o.played)', put: 'o.wins', test: STATS },
    { name: 'the bar of today is not marked', file: KIT, find: "(k === mine ? ' class=\"me\"' : '')", put: "''", test: STATS },
    { name: 'the stats do not open at the end', find: 'setTimeout(K.openStats,1400)', put: '', test: STATS },
    { name: 'a missed day keeps the streak', file: KIT, find: 'o.last === addDays(t, 1) ? o.streak : 0; }', put: 'true ? o.streak : 0; }', test: MISSED },
    { name: 'the best streak is the last one', file: KIT, find: 'o.maxStreak = Math.max(o.maxStreak, o.streak);', put: 'o.maxStreak = o.streak;', test: MISSED },
    { name: 'the clock runs before Start', find: 't0:0,done:false', put: 't0:Date.now(),done:false', test: WAITS },
    { name: 'the names can be read before Start', find: 'show=ok||S.done', put: 'show=ok||S.done||!S.t0', test: WAITS },
    { name: 'Unlimited always has the same list', find: 'S=newState(Math.floor(Math.random()*L.length))', put: 'S=newState(0)', test: MORE },
    { name: 'Unlimited is kept where the daily one is', find: "if(mode==='daily')K.store.set(dayKeyS(),S)", put: 'K.store.set(dayKeyS(),S)', test: MORE },
    { name: 'only a win tells how many were found', find: "if(n>0)B.max('found',n)", put: "if(pass)B.max('found',n)", test: SENT },
    { name: 'Unlimited is sent as the daily one', find: "if(mode==='daily'){K.finish", put: 'if(true){K.finish', test: SENT },
    { name: 'the box gives the list away', find: 'items:ITEMS[l.type],', put: 'items:ITEMS[l.type].filter(x=>l.e.some(e=>e[1]===x.label)),', test: OFFER },
    { name: 'the box offers players on every list', find: 'items:ITEMS[l.type],', put: 'items:ITEMS.player,', test: OFFER },
    { name: 'the names found are not kept', find: "if(mode==='daily')K.store.set(dayKeyS(),S)", put: '' },
    { name: 'unlimited counts for the day', find: "if(mode==='daily'){K.finish", put: 'if(true){K.finish' },
  ],
};
