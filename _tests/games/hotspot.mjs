// Hotspot: find the country, from how far away each guess is
import { night, ownBreaks, TYPING } from './_daily.mjs';
const ROWS = ['qwertyuiop', 'asdfghjkl', '-zxcvbnm'];
const guess = async (t, name) => {
  for (const c of name.toLowerCase()) { if (t.touch) { const r = ROWS.findIndex(x => x.includes(c)); await t.press(`.kb div:nth-child(${r + 1}) button:nth-child(${ROWS[r].indexOf(c) + 1})`); } else await t.key(c, 17); }
  if (t.touch) await t.press('.inrow .cta'); else await t.key('Enter', 17); await t.run(900);
};
// names in one word of countries this far from the answer, not guessed yet
const away = (t, lo, hi, n = 1) => t.eval(([lo, hi, n]) => Geo.list.filter(c => /^[A-Z][a-z]{3,8}$/.test(c.name) && c.id !== __hs.st.answer && !__hs.st.guesses.includes(c.id) && Geo.borderKm(c.id, __hs.st.answer) >= lo && Geo.borderKm(c.id, __hs.st.answer) <= hi).slice(0, n).map(c => c.name), [lo, hi, n]);
const answer = t => t.eval(() => Geo.byId[__hs.st.answer].name), find = t => t.eval(() => __hs.guess(Geo.byId[__hs.st.answer].name));
const yesterday = async t => { await t.eval(() => { localStorage['daily:hotspot'] = JSON.stringify({ v: 1, days: { 20261219: { done: true, win: true, score: 5, tries: 5 } }, played: 5, wins: 5, streak: 5, maxStreak: 5, last: '20261219', dist: { '4-6': 5 } }); }); await t.load(true); };
const day = t => t.eval(() => { const o = JSON.parse(localStorage['daily:hotspot']), d = o.days[20261220] || {}; return [o.played, o.wins, o.streak, o.maxStreak, d.done, d.win, d.tries]; });
const list = t => t.eval(() => [...document.querySelectorAll('#list .g')].map(e => [e.querySelector('.nm').textContent, e.querySelector('.km').textContent]));

export default {
  still: true, flags: { 'hotspot:seen': '1' },
  ready: () => window.__hs && __hs.st,
  playing: () => !__hs.st.done && !document.querySelector('.modal'),
  now: () => [__hs.st.mode, __hs.st.guesses],
  play: async t => { for (const [lo, hi] of [[4000, 20000], [900, 4000]]) await guess(t, (await away(t, lo, hi))[0]); t.same((await list(t)).length, 2, 'countries in the list after two guesses'); const [x, y] = await t.mid('#globe'); if (!t.touch) await t.drag(x, y, x + 90, y + 20); },
  more: async t => guess(t, (await away(t, 300, 20000))[0]),
  restart: async t => { await find(t); await t.run(500); await t.fits('found'); await t.needs(() => document.querySelector('.modal'), 4000, 'the statistics did not open after the country was found'); await t.fits('statistics'); await t.press('.modal .x'); await t.press('#endBox .row button:nth-child(2)'); },
  fresh: () => __hs.st.mode === 'free' && !__hs.st.guesses.length,
  toSave: t => t.press('.seg button:nth-child(1)'), saves: ['hotspot:day', 'daily:hotspot'], saved: () => [__hs.st.guesses, __hs.st.win, document.querySelector('#list').textContent, localStorage['daily:hotspot']],

  rules: {
    ...night('hotspot', { box: 'input[enterkeyhint=go]', at: () => [__hs.st.day, !!__hs.st.done], did: () => __hs.st.guesses, part: async t => guess(t, (await away(t, 900, 9000))[0]), win: find }),
    'finding the country counts once, with its streak': async t => {
      await yesterday(t); await guess(t, (await away(t, 900, 9000))[0]); t.need(await t.eval(() => !__hs.st.done), 'a wrong country ended the game'); const name = await answer(t); await find(t); await t.run(300);
      t.same(await t.text('#endBox h2'), 'Found it in 2 guesses!', 'the end card'); t.check((await t.text('#endBox p')).includes(name), 'the end card does not name the country'); t.same(await day(t), [6, 6, 6, 6, true, true, 2], 'the record after finding it in two'); await t.load(true); t.same(await t.text('#endBox h2'), 'Found it in 2 guesses!', 'the end card after opening the game again'); t.same(await day(t), [6, 6, 6, 6, true, true, 2], 'the record after opening the game again');
    },
    'the nearest is on top, and neighbours are 0 km away': async t => {
      const km = await t.eval(() => [['fr', 'es'], ['gb', 'fr'], ['cl', 'no']].map(([a, b]) => Geo.borderKm(a, b))); t.same([km[0], km[1] > 15 && km[1] < 70, km[2] > 10000], [0, true, true], `Spain, Britain and Norway from France, France and Chile (${km.map(Math.round)} km)`);
      t.same(await t.eval(() => Geo.list.flatMap(c => c.nb.filter(n => Geo.byId[n] && Math.round(Geo.borderKm(c.id, n)) !== 0).map(n => `${c.name} and ${Geo.byId[n].name}`)).slice(0, 4)), [], 'neighbours that are not 0 km apart');
      const near = await t.eval(() => Geo.byId[Geo.byId[__hs.st.answer].nb[0]]?.name), l = [...await away(t, 6000, 20000), ...await away(t, 100, 1000), ...await away(t, 2000, 4000)]; for (const n of l) await guess(t, n);
      t.same((await list(t)).map(x => x[0]), [l[1], l[2], l[0]], 'the list from the top'); t.check((await t.text('.info')).startsWith('3 guesses'), 'it says ' + await t.text('.info')); if (near) { await t.eval(n => __hs.guess(n), near); await t.run(300); t.same((await list(t))[0], [near, '0 km'], 'a neighbour'); }
    },
    'giving up is offered after ten guesses, shows the country and ends the streak': async t => {
      await yesterday(t); const l = await away(t, 1, 20000, 10); for (const n of l.slice(0, 9)) await t.eval(n => __hs.guess(n), n); await t.run(300); t.check(!await t.seen('.reveal'), 'giving up is offered after nine guesses'); await guess(t, l[9]); await t.press('.reveal'); t.check(await t.eval(() => !__hs.st.done), 'one tap gave up'); await t.press('.reveal');
      t.same(await t.text('#endBox h2'), 'It was ' + await answer(t), 'the end card'); t.same(await day(t), [6, 5, 0, 5, true, false, 10], 'the record after giving up');
    },
    'a country that is not one, or one you had, costs nothing': async t => {
      const [n] = await away(t, 900, 9000), left = () => t.eval(() => __hs.st.guesses.length); await guess(t, n); await guess(t, n); t.same([await left(), await t.text('#toast')], [1, 'You already guessed ' + n], 'guesses after the same country twice'); await t.eval(() => { document.querySelector('.inrow input').value = ''; }); await guess(t, 'zzz'); t.same(await left(), 1, 'guesses after a word that is not a country');
    },
    'the Leaderboard and the Ranked switch never lie over the game': async t => {
      await t.run(9000); // they used to come back to the corner after 8 quiet seconds, over the colour key and the letters
      t.same(await t.eval(() => { const box = e => e.getBoundingClientRect(), on = [...document.querySelectorAll('[id^="brlb"]')].map(box).filter(r => r.width); return [...document.querySelectorAll('.legend,.inrow input,.inrow .cta,.kb button')].filter(e => { const a = box(e); return on.some(b => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom); }).map(e => e.className || e.textContent || e.tagName); }), [], 'covered by the Leaderboard buttons');
      await t.press('#lbBtn'); await t.needs(() => document.querySelector('.lbd-modal')?.getClientRects().length, 4000, 'the trophy did not open the Leaderboard'); await t.press('.lbd-modal .lbd-top > button:last-child');
      const mode = () => t.eval(() => localStorage['ranked:v1'] || '{}'); await t.press('#statsBtn'); await t.press('.modal #brlb-ranked button:nth-child(2)'); t.same(await mode(), '{"hotspot":0}', 'the choice after pressing Unranked in the statistics'); await t.press('.modal .x');
      await t.press('#statsBtn'); await t.press('.modal #brlb-ranked button:nth-child(1)'); t.same(await mode(), '{}', 'the choice after pressing Ranked the second time the statistics are open');
    },
    'every day has a country of its own': async t => { const r = await t.eval(() => { const l = []; for (let i = 0, k = Geo.today(); i < 100; i++, k = Geo.addDays(k, 1)) l.push(Geo.answerFor('hotspot', k)); return [new Set(l.slice(0, 60)).size > 50, l.every((x, i) => Geo.byId[x] && Geo.rings(x).length && x !== l[i - 1])]; }); t.same(r, [true, true], 'more than 50 different countries in 60 days, every one drawn on the globe and none twice running'); },
  },
  breaks: [
    { name: 'midnight takes away what you are typing', find: '&& !box.input.value) start', put: ') start', test: TYPING },
    ...ownBreaks('G.Daily.due(st.day, st.done, ', 'st.t0', 'G.Daily.put(SLUG, '),
    { name: 'wins are not counted', file: '../geo-data/geo.js', find: 'if (res.win) o.wins++;', put: '', test: 'finding the country counts once, with its streak' },
    { name: 'countries are measured from middle to middle', file: '../geo-data/geo.js', find: 'if (A && A.nb.indexOf(b) >= 0) d = 0;', put: 'if (true) d = km(a, b);', test: 'the nearest is on top, and neighbours are 0 km away' },
    { name: 'the furthest is on top', find: 'sort((a, b) => dist(a) - dist(b)', put: 'sort((a, b) => dist(b) - dist(a)', test: 'the nearest is on top, and neighbours are 0 km away' },
    { name: 'giving up is never offered', find: 'st.guesses.length >= 10', put: 'st.guesses.length >= 100', test: 'giving up is offered after ten guesses, shows the country and ends the streak' },
    { name: 'the same country counts twice', file: '../geo-data/geo.js', find: 'if (o.used && o.used(c.id)) {', put: 'if (false) {', test: 'a country that is not one, or one you had, costs nothing' },
    { name: 'the same country day after day', file: '../geo-data/geo.js', find: 'c * L; if (c < 0) c = 0; return cycleOrder(name, ids, c)[(i + (off || 0)) % L]', put: 'c * L; if (c < 0) c = 0; return cycleOrder(name, ids, c)[(i >> 1) % L]', test: 'every day has a country of its own' },
    { name: 'the Leaderboard buttons float in the corner', find: ' data-board-in="#lbHold"', put: '', test: 'the Leaderboard and the Ranked switch never lie over the game' },
    { name: 'the Ranked switch is nowhere to be found', file: '../geo-data/geo.js', find: 'if (o.board) { body.appendChild(o.board); o.board.hidden = false; }', put: '', test: 'the Leaderboard and the Ranked switch never lie over the game' },
    { name: 'the game in progress is not kept', find: "function saveDaily() { if", put: 'function saveDaily() { return; if' },
    { name: 'the keys on the phone do nothing', file: '../geo-data/geo.js', find: 'else input.value += ch;', put: '', size: 'phone' },
  ],
};
