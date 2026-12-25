// Outline and Unfurl: name the country in six guesses (geo-data/six.js runs both)
import { seen, fourInARow, WON, LOST, counted, notCounted, help, letters, mode, night } from './_daily.mjs';
export const FAR = ['Kenya', 'Peru', 'Japan', 'Norway', 'Chad', 'Cuba', 'Fiji', 'Nepal'];
// types a country's name the way a player does: all of it and Enter, or on a phone some letters and a tap on the suggestion
export const say = async (t, name) => {
  if (!t.touch) { const w = await t.eval(n => Geo.norm(n), name); for (const c of w) await t.key(c); await t.key('Enter'); }
  else { await letters(t, (await t.eval(n => Geo.norm(n), name)).split(' ')[0].slice(0, 5), 1); await t.press(`.sugg button:nth-child(${1 + await t.eval(n => [...document.querySelectorAll('.sugg button')].findIndex(e => e.textContent === n), name)})`); }
  await t.run(400);
};
const rad = Math.PI / 180, far = (a, b) => 2 * 6371 * Math.asin(Math.sqrt(Math.sin((b.lat - a.lat) * rad / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin((b.lon - a.lon) * rad / 2) ** 2));

export function six(slug, more = {}) {
  const answer = t => t.eval(() => { const c = Geo.byId[(window.__ol || window.__uf).st.answer]; return { name: c.name, lat: c.lat, lon: c.lon }; });
  const wrong = async t => { const a = (await answer(t)).name; return FAR.filter(n => n !== a); };
  return {
    still: true, flags: seen(slug),
    ready: () => window.__ol || window.__uf,
    playing: () => !(window.__ol || window.__uf).st.done, now: () => [(window.__ol || window.__uf).st.guesses, document.querySelector('.entry input').value],
    play: async t => { const w = await wrong(t); await say(t, w[0]); await say(t, w[1]); },
    ...help, more: async t => say(t, (await wrong(t))[2]),
    restart: async t => { await mode(t, 'free'); await say(t, (await answer(t)).name); await t.needs(() => (window.__ol || window.__uf).st.win, 100, 'the right country did not win'); await notCounted(t, slug); await t.press('#endBox .ghost'); },
    fresh: () => (window.__ol || window.__uf).st.mode === 'free' && !document.querySelector('.g:not(.empty)'),
    toSave: t => mode(t, 'daily'),
    saves: [slug + ':day'], saved: () => document.querySelector('#list').textContent,
    rules: {
      ...night(slug, {
        box: 'input[enterkeyhint=go]',
        at: () => { const { st } = window.__ol || window.__uf; return [st.day, !!st.done]; }, did: () => (window.__ol || window.__uf).st.guesses,
        part: async t => say(t, (await wrong(t))[0]), win: async t => say(t, (await answer(t)).name),
      }),
      'a wrong country shows how far off it is, the right one wins': { spec: fourInARow(slug), test: async t => {
        const a = await answer(t), w = (await wrong(t))[0], km = await t.eval(n => { const c = Geo.find(n); return { lat: c.lat, lon: c.lon }; }, w).then(c => far(c, a)); await say(t, w);
        const [n, d, , p] = await t.eval(() => [...document.querySelectorAll('.g')[0].children].map(e => e.textContent)); t.same([n, p], [w, Math.round(100 * (1 - km / 20015)) + '%'], 'the row of a wrong guess'); t.check(Math.abs(d.replace(/\D/g, '') - km) < 2, `${w} is ${d} away on screen, really ${Math.round(km)} km`);
        if (more.after) await more.after(t, 1); await say(t, a.name); t.same(await t.text('#endBox h2'), `Got it! It's ${a.name}`, 'the words at the end'); if (more.after) await more.after(t, 5);
        await t.run(2500); await t.press('.modal .x'); await t.press('.stageSeg button:nth-child(2)'); await t.needs(() => (window.__ol || window.__uf).globe && !document.querySelector('canvas[aria-label^=Globe]').hidden, 3000, 'the globe did not come');
        await counted(t, slug, { ...WON, score: 2, tries: 2, dist: { 2: 1 } }, () => (window.__ol || window.__uf).st.win && !document.querySelector('#endBox').hidden);
      } },
      'six wrong countries lose, the same one twice does not count': { spec: fourInARow(slug), test: async t => {
        const a = await answer(t), w = await wrong(t); await say(t, w[0]); await say(t, w[0]); t.same([await t.text('#toast.on'), await t.eval(() => document.querySelectorAll('.g:not(.empty)').length)], ['You already guessed ' + w[0], 1], 'the same country twice'); await t.page.fill('.entry input', '');
        for (const x of w.slice(1, 5)) await say(t, x); t.need(await t.eval(() => !(window.__ol || window.__uf).st.done), 'five wrong guesses ended it'); await say(t, w[5]); t.same(await t.text('#endBox h2'), 'It was ' + a.name, 'the words at the end');
        await counted(t, slug, { ...LOST, score: null, tries: 6, dist: { X: 1 } }, () => (window.__ol || window.__uf).st.done && !(window.__ol || window.__uf).st.win);
      } },
      'everything can be reached on a phone when it is over': { size: 'phone', test: async t => { for (const x of (await wrong(t)).slice(0, 6)) await say(t, x); await t.run(4000); await t.press('.modal .x'); await t.fits('the end'); } },
      ...more.rules,
    },
    known: more.known,
    breaks: [
      { name: 'distances are measured wrongly', file: '../geo-data/geo.js', find: 'Math.cos(lat1 * D2R) * Math.cos(lat2 * D2R) * b * b', put: 'b * b', test: 'a wrong country shows how far off it is, the right one wins' },
      { name: 'the streak starts again every day', file: '../geo-data/geo.js', find: 'o.streak > 0) ? o.streak + 1 : 1', put: 'o.streak > 0) ? 1 : 1', test: 'a wrong country shows how far off it is, the right one wins' },
      { name: 'the same country counts twice', file: '../geo-data/geo.js', find: 'if (o.used && o.used(c.id)) {', put: 'if (false) {', test: 'six wrong countries lose, the same one twice does not count' },
      { name: 'the guesses never run out', file: '../geo-data/six.js', find: 'else if (st.guesses.length >= MAX) finish(false);', put: '', test: 'six wrong countries lose, the same one twice does not count' },
      { name: 'the guesses of the day are not kept', file: '../geo-data/six.js', find: 'G.Daily.put(SLUG, {', put: '(function () {})({' },
      { name: 'unlimited counts for the day', file: '../geo-data/six.js', find: "if (st.mode === 'daily') {\n        G.Daily", put: '{ st.day = G.today(); G.Daily' },
      ...(more.breaks || []),
    ],
  };
}
