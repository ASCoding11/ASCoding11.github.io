// Outline: name the country from its shape
import { six, say, FAR } from './_six.mjs';
import { fourInARow, mode, nightBreaks, ownBreaks } from './_daily.mjs';
// how much of the picture the shape fills, and how much of it differs from the last time this looked
const look = t => t.eval(() => { const c = document.querySelector('#shape'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data, now = [], old = window.__shape || []; for (let i = 3; i < d.length; i += 4) now.push(d[i] > 200); window.__shape = now; return [now.filter(x => x).length / now.length, now.filter((x, i) => x !== old[i]).length / now.length]; });
const answer = t => t.eval(() => Geo.byId[__ol.st.answer].name), wrong = async t => { const a = await answer(t); return FAR.filter(n => n !== a); };
// the guesses on the page: the country, the arrow, and how near it is in %
const rows = t => t.eval(() => [...document.querySelectorAll('.g:not(.empty)')].map(e => [e.querySelector('.nm').textContent, e.querySelector('.ar').textContent, parseInt(e.querySelector('.pc').textContent)]));
const SHAPE = 'the shape is drawn, and is another one for another country', ARROW = 'the arrow points from the guess to the answer', NAMES = 'half a name, another name and the Guess button all work, and no country costs nothing', SHARE = 'Share copies a line of squares and an arrow for every guess, and gives nothing away', STATS = 'the statistics at the end have the right numbers, and mark today';
export default six('outline', {
  rules: {
    [SHAPE]: async t => { const [a] = await look(t); await mode(t, 'free'); const [b, other] = await look(t); t.check(a > 0.02 && b > 0.02, `the shapes fill ${(a * 100).toFixed(1)}% and ${(b * 100).toFixed(1)}% of their pictures`); t.check(other > 0.02, `the shape of another country differs in only ${(other * 100).toFixed(1)}% of its picture`); },
    [ARROW]: async t => {
      // countries straight west, east, south and north of the answer, where there are any: the arrow has to point back
      const l = await t.eval(() => { const a = Geo.byId[__ol.st.answer], r = {}; for (const c of Geo.list) { const x = (a.lon - c.lon + 540) % 360 - 180, y = a.lat - c.lat; if (Math.abs(y) <= 3 && Math.abs(x) >= 20 && Math.abs(x) < 150) r[x > 0 ? '➡' : '⬅'] ||= c.name; else if (Math.abs(x) <= 3 && Math.abs(y) >= 10) r[y > 0 ? '⬆' : '⬇'] ||= c.name; } return Object.entries(r); });
      t.need(l.length > 1, 'too few countries straight beside or above the answer to try'); for (const [, n] of l) await say(t, n); t.same((await rows(t)).map(([n, a]) => [a[0], n]), l, 'the arrows and the countries named');
      await say(t, await answer(t)); t.same((await rows(t)).at(-1)[2], 100, 'how near the right country is, in %');
    },
    [NAMES]: async t => {
      const n = () => t.eval(() => __ol.st.guesses.length), clear = () => t.page.fill('.entry input', ''), a = await answer(t), type = async w => { for (const c of w) await t.key(c); };
      await type('zzz'); await t.key('Enter'); t.same([await n(), await t.seen('#toast.on')], [0, true], 'guesses after a word that is no country, and whether it says so'); await clear(); await type('ma'); await t.key('Enter'); t.same(await n(), 0, 'guesses after two letters that many countries begin with');
      await t.key('ArrowDown'); await t.key('ArrowDown'); const picked = await t.eval(() => { const l = [...document.querySelectorAll('.sugg button')]; return [l.findIndex(e => e.classList.contains('hi')), l[1].textContent]; }); t.same(picked[0], 1, 'the suggestion picked with the arrow key'); await t.key('Enter'); t.same((await rows(t)).at(-1)[0], picked[1], 'the country named with it');
      await type('kaza'); await t.press('.inrow .cta'); t.same((await rows(t)).at(-1)[0], 'Kazakhstan', 'the country named with half its name and the Guess button');
      for (const [w, is] of [['uk', 'United Kingdom'], ['holland', 'Netherlands'], ['usa', 'United States']]) if (is !== a) { await type(w); await t.key('Enter'); t.same((await rows(t)).at(-1)[0], is, 'the country named with ' + w); }
    },
    [SHARE]: async t => {
      const w = (await wrong(t)).slice(0, 3), a = await answer(t); for (const n of [...w, a]) await say(t, n); const on = await rows(t); await t.eval(() => { navigator.clipboard.writeText = s => { window.__copied = s; return Promise.resolve(); }; }); await t.press('#endBox .cta');
      const text = await t.eval(() => window.__copied || ''), [top, ...lines] = text.split('\n'), day = (await t.text('.mode button')).match(/#\d+/)[0]; t.check(top.startsWith('Outline') && top.includes(day) && top.endsWith('4/6'), `the first line, on day ${day} after four guesses: ${top}`);
      // five squares for 100%: a green one for every 20%, a yellow one when half of the next is there
      t.same(lines.slice(0, 4), on.map(([, arrow, p]) => ('🟩'.repeat(p / 20) + (p % 20 >= 10 ? '🟨' : '') + '⬛'.repeat(5)).match(/^.{5}/u)[0] + arrow), `the squares of ${on.map(x => x[2] + '%')}`); t.check(![...w, a].some(n => text.includes(n)), 'the text names a country: ' + text.replace(/\n/g, ' / '));
    },
    [STATS]: { spec: fourInARow('outline'), test: async t => {
      const numbers = () => t.eval(() => [...document.querySelectorAll('.modal .st4 b')].map(e => +e.textContent)), bars = () => t.eval(() => [...document.querySelectorAll('.modal .dist > div')].map(e => +e.querySelector('i').textContent));
      await t.press('#statsBtn'); t.same([await numbers(), await bars()], [[6, 83, 4, 4], [0, 0, 0, 0, 0, 0, 0]], 'played, wins in %, streak and longest streak, and the bars, before today'); await t.press('.modal .x');
      const w = await wrong(t); await say(t, w[0]); await say(t, w[1]); await say(t, await answer(t)); await t.needs(() => document.querySelector('.modal .st4'), 4000, 'the statistics did not open after a win'); t.same([await numbers(), await bars()], [[7, 86, 5, 5], [0, 0, 1, 0, 0, 0, 0]], 'the same after a win in three');
      t.same(await t.eval(() => [...document.querySelectorAll('.modal .dist > div')].map(e => e.querySelector('.me') ? 1 : 0)), [0, 0, 1, 0, 0, 0, 0], 'the bar marked as today’s'); const left = () => t.eval(() => document.querySelector('#cd').textContent.split(':').reduce((s, x) => s * 60 + +x, 0)); t.check(Math.abs(await left() - await t.eval(() => (new Date(2026, 11, 21) - new Date()) / 1000)) < 2, 'the time to the next puzzle is not the time to midnight: ' + await t.text('#cd'));
    } },
  },
  breaks: [
    ...nightBreaks('../geo-data/geo.js'),
    ...ownBreaks('G.Daily.due(st.day, st.done, ', 'st.t0', 'G.Daily.put(SLUG, ', '../geo-data/six.js'),
    { name: 'the shape is always France', find: 'G.drawShape(c, st.answer,', put: "G.drawShape(c, 'fr',", test: SHAPE },
    { name: 'the arrow points away from the answer', file: '../geo-data/six.js', find: 'd = G.km(id, st.answer), b = G.bearing(id, st.answer)', put: 'd = G.km(id, st.answer), b = G.bearing(st.answer, id)', test: ARROW },
    { name: 'east and west are swapped', file: '../geo-data/geo.js', find: '(b.lon - a.lon) * D2R;', put: '(a.lon - b.lon) * D2R;', test: ARROW },
    { name: 'two letters name the first country', file: '../geo-data/geo.js', find: '(hi >= 0 ? items[hi] : null)', put: 'items[Math.max(0, hi)]', test: NAMES },
    { name: 'only the full name works', file: '../geo-data/geo.js', find: '[c.name].concat(c.aliases)', put: '[c.name]', test: NAMES },
    { name: 'the squares are one short', file: '../geo-data/six.js', find: 'var f = Math.floor(p / 20)', put: 'var f = Math.floor(p / 25)', test: SHARE },
    { name: 'the shared text names the countries', file: '../geo-data/six.js', find: 'return squares(', put: "return G.byId[id].name + ' ' + squares(", test: SHARE },
    { name: 'the % of wins is wrong', file: '../geo-data/geo.js', find: 'Math.round(100 * s.wins / played)', put: 'Math.round(100 * s.streak / played)', test: STATS },
    { name: 'the guesses it took are not counted', file: '../geo-data/geo.js', find: 'o.dist[res.dist] = (o.dist[res.dist] || 0) + 1', put: 'o.dist[res.dist] = o.dist[res.dist] || 0', test: STATS },
    { name: 'today is not marked', file: '../geo-data/geo.js', find: "class: d[0] === meKey ? 'me' : ''", put: "class: ''", test: STATS },
  ],
});
