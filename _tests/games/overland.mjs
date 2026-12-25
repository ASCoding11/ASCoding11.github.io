// Overland: from one country to another by naming the ones in between
import { seen, fourInARow, WON, LOST, counted, notCounted, help, mode } from './_daily.mjs';
import { say } from './_six.mjs';
// a shortest way, found here from the list of neighbours
const way = t => t.eval(() => { const { a, b } = __ov.st, from = { [a]: null }, q = [a]; for (const x of q) for (const y of Geo.byId[x].nb) if (!(y in from)) { from[y] = x; q.push(y); } const r = []; for (let x = from[b]; x !== a; x = from[x]) r.unshift(Geo.byId[x].name); return r; });
const ISLANDS = ['Fiji', 'Cuba', 'Japan', 'Iceland', 'Malta', 'Jamaica', 'Madagascar', 'Samoa', 'Palau', 'Nauru', 'Tuvalu', 'Bahrain', 'Cyprus', 'Tonga', 'Barbados'];

export default {
  still: true, flags: seen('overland'),
  ready: () => window.__ov,
  playing: () => !__ov.st.done, now: () => __ov.st.guesses,
  play: async t => { await say(t, 'Fiji'); await say(t, 'Cuba'); },
  ...help, more: t => say(t, 'Japan'),
  restart: async t => { await mode(t, 'free'); for (const c of await way(t)) await say(t, c); await t.needs(() => __ov.st.done && __ov.st.win, 100, 'the whole way did not win'); await notCounted(t, 'overland'); await t.press('#endBox .ghost'); },
  fresh: () => __ov.st.mode === 'free' && !__ov.st.guesses.length,
  toSave: t => mode(t, 'daily'),
  saves: ['overland:day'], saved: () => [document.querySelector('#route').textContent, document.querySelector('#need').textContent, document.querySelector('#list').textContent],

  rules: {
    'the shortest way wins, and is perfect': { spec: fourInARow('overland'), test: async t => {
      const w = await way(t); t.same(await t.text('#need b'), String(w.length), 'countries on the shortest way');
      for (const c of w) { t.need(await t.eval(() => !__ov.st.done), 'it ended before the way was whole'); await say(t, c); t.same(await t.eval(() => [...document.querySelectorAll('#list .tag2')].pop().textContent), 'on route', c); }
      t.same(await t.text('#endBox h2'), 'Perfect route!', 'the words at the end'); await counted(t, 'overland', { ...WON, score: 0, tries: w.length, dist: { 0: 1 } }, () => document.querySelector('#endBox h2').textContent === 'Perfect route!');
    } },
    'a country off the way costs a guess, and running out loses': { spec: fourInARow('overland'), test: async t => {
      const w = await way(t), a = await t.eval(() => Geo.byId[__ov.st.a].name); await say(t, a); t.same([await t.text('#toast.on'), await t.eval(() => __ov.st.guesses.length)], [a + ' is where you start', 0], 'naming the country you start in'); await t.page.fill('.entry input', '');
      for (const c of [...w.slice(1), ...ISLANDS].slice(0, w.length + 3)) await say(t, c); t.need(await t.eval(() => !__ov.st.done), 'it ended with a guess left'); t.same(await t.eval(() => [...document.querySelectorAll('#list .tag2')].pop().textContent), 'no land link', 'an island');
      await say(t, 'Barbados'); t.same(await t.text('#endBox h2'), 'Out of guesses', 'the words at the end'); await counted(t, 'overland', { ...LOST, score: null, tries: w.length + 4, dist: { X: 1 } }, () => __ov.st.done && !__ov.st.win);
    } },
    'everything can be reached on a phone when it is over': { size: 'phone', test: async t => { for (const c of await way(t)) await say(t, c); await t.run(4000); await t.press('.modal .x'); await t.fits('the end'); } },
  },
  breaks: [
    { name: 'the way is never found', find: 'if (routeThrough(set)) finish(true);\n  else if', put: 'if', test: 'the shortest way wins, and is perfect' },
    { name: 'a perfect way scores one over', find: 'over = n - st.short;\n  if', put: 'over = n - st.short + 1;\n  if', test: 'the shortest way wins, and is perfect' },
    { name: 'the guesses never run out', find: 'else if (st.guesses.length >= st.max) finish(false);', put: '', test: 'a country off the way costs a guess, and running out loses' },
    { name: 'the start counts as a guess', find: "if (c.id === st.a || c.id === st.b) {", put: 'if (false) {', test: 'a country off the way costs a guess, and running out loses' },
    { name: 'the guesses of the day are not kept', find: "G.store.set(SLUG + ':day', {", put: '(() => {})({' },
    { name: 'unlimited counts for the day', find: "if (st.mode === 'daily') {\n    G.Daily", put: '{ st.day = G.today(); G.Daily' },
  ],
};
