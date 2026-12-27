// Overland: from one country to another by naming the ones in between
import { TODAY, EVE, seen, fourInARow, WON, LOST, counted, untouched, notCounted, help, mode, night, ownBreaks, TYPING } from './_daily.mjs';
import { say } from './_six.mjs';
// a shortest way, found here from the list of neighbours
const way = t => t.eval(() => { const { a, b } = __ov.st, from = { [a]: null }, q = [a]; for (const x of q) for (const y of Geo.byId[x].nb) if (!(y in from)) { from[y] = x; q.push(y); } const r = []; for (let x = from[b]; x !== a; x = from[x]) r.unshift(Geo.byId[x].name); return r; });
const ISLANDS = ['Fiji', 'Cuba', 'Japan', 'Iceland', 'Malta', 'Jamaica', 'Madagascar', 'Samoa', 'Palau', 'Nauru', 'Tuvalu', 'Bahrain', 'Cyprus', 'Tonga', 'Barbados'];
const names = t => t.eval(() => __ov.st.guesses.map(id => Geo.byId[id].name));
// half a minute before midnight, by a player who won yesterday, four in a row. (Opening the page again puts its clock back to that moment)
const LATE = { ...fourInARow('overland'), date: '2026-12-20T23:59:30-05:00' };
const past = async t => { await t.needs(() => Geo.today() === '20261221', 40000, 'midnight never came'); await t.run(3000); };
// the whole way before midnight, but for Enter after the last country: that comes after it
const winLate = async t => { const w = await way(t), last = w.pop(); for (const c of w) await say(t, c); for (const c of await t.eval(n => Geo.norm(n), last)) await t.key(c); await past(t); await t.key('Enter'); };
const DETOUR = 'a detour wins too and says how many over, and the same country twice costs nothing', FREE = 'a lost unlimited trip leaves the half-done trip of the day alone', NIGHT = 'a trip finished after midnight counts for its own day', KEEPS = 'midnight takes no guesses and no streak away';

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
    ...night('overland', { box: 'input[enterkeyhint=go]', at: () => [__ov.st.day, !!__ov.st.done], did: () => __ov.st.guesses, part: t => say(t, 'Fiji'), win: async t => { for (const c of await way(t)) await say(t, c); } }),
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
    [DETOUR]: { spec: fourInARow('overland'), test: async t => {
      // a neighbour of the start that is on no shortest way, and a country far from all of them (counted out here, from the list of neighbours)
      const w = await way(t), [near, far] = await t.eval(() => {
        const from = s => { const d = { [s]: 0 }, q = [s]; for (const x of q) for (const y of Geo.byId[x].nb) if (!(y in d)) { d[y] = d[x] + 1; q.push(y); } return d; }, { a, b } = __ov.st, A = from(a), B = from(b);
        const over = c => A[c.id] + B[c.id] - A[b], l = Geo.list.filter(c => c.id !== a && c.id !== b && c.id in A); return [l.find(c => A[c.id] === 1 && over(c) > 0), l.find(c => over(c) > 4)].map(c => c && c.name);
      }); t.need(near && far, 'this trip has no country to go round by');
      await say(t, near); await say(t, near); t.same(await names(t), [near], 'the guesses after the same country twice'); await t.page.fill('.entry input', ''); await say(t, far);
      t.same(await t.eval(() => [...document.querySelectorAll('#list .tag2')].map(e => e.textContent)), ['close', 'off track'], `what it says about ${near} and ${far}`); for (const c of w) { t.need(await t.eval(() => !__ov.st.done), 'it ended before the way was whole'); await say(t, c); }
      const [win, line, route] = await t.eval(() => [__ov.st.win, document.querySelector('#endBox p').textContent, [...document.querySelectorAll('#endBox p b')].pop().textContent.split(' → ')]); t.same([win, line.match(/\d+/g)], [true, [String(w.length + 2), '2']], 'won, and the guesses and how many over in “' + line + '”');
      t.check(route.length === w.length + 2 && await t.eval(r => { const l = r.map(n => Geo.find(n)); return l[0].id === __ov.st.a && l.at(-1).id === __ov.st.b && l.slice(1).every((c, i) => c.nb.includes(l[i].id)); }, route), 'the shortest way shown at the end is not one: ' + route.join(', '));
      await counted(t, 'overland', { ...WON, score: 2, tries: w.length + 2, dist: { 2: 1 } }, () => __ov.st.done && __ov.st.win);
    } },
    [FREE]: { spec: fourInARow('overland'), test: async t => {
      const [first] = await way(t); await say(t, first); await say(t, 'Cuba'); const had = await names(t), trip = await t.text('#route'); t.same(had, [first, 'Cuba'], 'the guesses of the day');
      await untouched(t, 'overland', async () => { await mode(t, 'free'); t.same(await names(t), [], 'the guesses on an unlimited trip'); for (const c of ISLANDS) if (await t.eval(() => !__ov.st.done)) await say(t, c); t.need(await t.eval(() => __ov.st.done && !__ov.st.win), 'the unlimited trip was not lost'); });
      await mode(t, 'daily'); t.same([await names(t), await t.text('#route')], [had, trip], 'the trip of the day after an unlimited one'); await t.load(true); t.same([await names(t), await t.text('#route')], [had, trip], 'the trip of the day after opening the game again');
    } },
    [NIGHT]: { spec: LATE, test: async t => {
      await winLate(t); await t.needs(() => __ov.st.done && __ov.st.win, 100, 'the way was named, but it did not win'); const days = () => t.eval(() => { const o = JSON.parse(localStorage['daily:overland']); return [Object.keys(o.days).filter(d => o.days[d].win).sort(), o.played, o.wins, o.last]; }), want = [[EVE, TODAY], 7, 6, TODAY];
      t.same(await days(), want, 'the days won, played, wins and the last day'); await t.run(4000); await t.press('.modal .x'); await t.run(62000); t.same([await t.eval(() => [__ov.st.day, __ov.st.done, __ov.st.guesses.length]), await days()], [['20261221', false, 0], want], 'the new trip, and the record beside it');
    } },
    [KEEPS]: { spec: LATE, test: async t => {
      const [first] = await way(t); await say(t, first); await past(t); t.same(await names(t), [first], 'the guesses left after midnight');
      await t.eval(() => localStorage.removeItem('overland:day')); await t.load(true); await winLate(t); t.same(await t.eval(() => JSON.parse(localStorage['daily:overland']).streak), 5, 'the streak after a win past midnight');
    } },
    'everything can be reached on a phone when it is over': { size: 'phone', test: async t => { for (const c of await way(t)) await say(t, c); await t.run(4000); await t.press('.modal .x'); await t.fits('the end'); } },
  },
  breaks: [
    ...ownBreaks('G.Daily.due(st.day, st.done, ', 'st.t0', 'G.Daily.put(SLUG, '),
    { name: 'a detour scores all its guesses', find: 'score: win ? over : null', put: 'score: win ? n : null', test: DETOUR },
    { name: 'a detour is never seen', find: "s <= D + 2 ? 'yellow'", put: "s <= D ? 'yellow'", test: DETOUR },
    { name: 'the same country counts twice', find: 'used: id => st && (st.guesses.indexOf(id) >= 0)', put: 'used: () => false', test: DETOUR },
    { name: 'the shortest way shown leaves a country out', find: 'if (!cur) break; r.push(cur); }', put: 'if (!cur) break; r.push(cur); }\n  r.splice(1, 1);', test: DETOUR },
    { name: 'an unlimited trip is saved over the day', find: "function save() { if (st.mode === 'daily') G.Daily.put(SLUG, {", put: "function save() { G.store.set(SLUG + ':day', {", test: FREE },
    { name: 'a loss in unlimited ends the streak', find: "if (st.mode === 'daily') {\n    G.Daily.finish(SLUG, st.day,", put: '{ G.Daily.finish(SLUG, G.today(),', test: FREE },
    { name: 'a trip counts for the day it is finished on', find: 'G.Daily.finish(SLUG, st.day,', put: 'G.Daily.finish(SLUG, G.today(),', test: NIGHT },
    { name: 'midnight takes away what you are typing', find: '&& !box.input.value) start', put: ') start', test: TYPING },
    { name: 'the way is never found', find: 'if (routeThrough(set)) finish(true);\n  else if', put: 'if', test: 'the shortest way wins, and is perfect' },
    { name: 'a perfect way scores one over', find: 'over = n - st.short;\n  if', put: 'over = n - st.short + 1;\n  if', test: 'the shortest way wins, and is perfect' },
    { name: 'the guesses never run out', find: 'else if (st.guesses.length >= st.max) finish(false);', put: '', test: 'a country off the way costs a guess, and running out loses' },
    { name: 'the start counts as a guess', find: "if (c.id === st.a || c.id === st.b) {", put: 'if (false) {', test: 'a country off the way costs a guess, and running out loses' },
    { name: 'the guesses of the day are not kept', find: 'G.Daily.put(SLUG, {', put: '(() => {})({' },
    { name: 'unlimited counts for the day', find: "if (st.mode === 'daily') {\n    G.Daily", put: '{ st.day = G.today(); G.Daily' },
  ],
};
