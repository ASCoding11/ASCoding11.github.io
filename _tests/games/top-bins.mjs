// Top Bins: name as much of a list as you can in three minutes
import { football, name, mode, overOnPhone, KIT, DAY, NIGHT, midnight, nightBreak } from './_football.mjs';
import { fourInARow, WON, LOST, counted, notCounted } from './_daily.mjs';
const list = t => t.eval(() => __game.L[__game.S.i].e.map(e => e[1])), half = l => Math.ceil(l.length / 2);
const outside = t => t.eval(() => { const l = __game.L[__game.S.i], on = l.e.map(e => e[1]); return { player: ['Wayne Hennessey', 'Gianluigi Buffon', 'Manuel Neuer'], club: ['Wrexham', 'Hull City', 'Fulham'], nation: ['Peru', 'Wales', 'Japan'] }[l.type].concat(__game.ITEMS[l.type].map(i => i.label)).find(n => __game.ITEMS[l.type].some(i => i.label === n) && !on.includes(n)); });
const left = async t => { const [m, s] = (await t.text('#clock')).split(':'); return m * 60 + +s; }, near = (a, b) => Math.abs(a - b) <= 1;
const share = async (t, button) => { await t.eval(() => { navigator.clipboard.writeText = async s => { window.__copied = s; }; }); await t.press(button); return t.eval(() => window.__copied); };
const AWAY = 'the clock runs on while you are away, and it can be over when you come back', END = 'the end shows the places you found, the time it took and the names you missed', NAMES = 'a name counts without its accents, as a nickname or as another name of the club or country', PLACE = 'a name fills its own place, on every list';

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
    'everything can be reached on a phone when it is over': overOnPhone(async t => { await t.press('#start'); await t.press('#giveUp'); }),
  },
  known: [{ test: PLACE, has: 'Leicester City', bug: 'on the list of Premier League champions (25 December 2026, then every 14 days) Leicester City lights up Manchester City, and Manchester City named twice gives you Leicester too' }],
  breaks: [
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
    { name: 'the names found are not kept', find: "if(mode==='daily')K.store.set(dayKeyS(),S)", put: '' },
    { name: 'unlimited counts for the day', find: "if(mode==='daily'){K.finish", put: 'if(true){K.finish' },
  ],
};
