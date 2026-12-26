// What the daily puzzles have in common: the record each one keeps in daily:<slug> (the Daily page reads it) and the How to play window
export const TODAY = '20261220', EVE = '20261219';
export const seen = slug => ({ [slug + ':seen']: '1' });
// for a rule's `spec`: a player who won yesterday, four in a row
export const fourInARow = slug => ({ flags: { ...seen(slug), ['daily:' + slug]: JSON.stringify({ v: 1, days: { [EVE]: { done: true, win: true, score: 1, tries: 1, time: 60 } }, played: 6, wins: 5, streak: 4, maxStreak: 4, last: EVE, dist: {} }) } });
const read = (t, slug) => t.eval(([k, d]) => { const o = JSON.parse(localStorage[k] || '{}'), q = (o.days || {})[d] || {}; return { played: o.played, wins: o.wins, streak: o.streak, best: o.maxStreak, last: o.last, win: q.win, score: q.score, tries: q.tries, dist: o.dist }; }, ['daily:' + slug, TODAY]);
export const WON = { played: 7, wins: 6, streak: 5, best: 5, last: TODAY, win: true }, LOST = { played: 7, wins: 5, streak: 0, best: 4, last: TODAY, win: false };
// today is in the record, once, and still only once after the page is opened again
export async function counted(t, slug, want, done) {
  const pick = o => Object.fromEntries(Object.keys(want).map(k => [k, o[k]]));
  t.same(pick(await read(t, slug)), want, 'the day in the record'); await t.run(4000); await t.load(true); await t.run(4000);
  t.check(await t.eval(done), 'the finished puzzle was not finished any more after opening the game again'); t.same(pick(await read(t, slug)), want, 'the record after opening the game again');
}
// an unlimited puzzle leaves it as it was
export const untouched = async (t, slug, act) => { const a = await read(t, slug); await act(); t.same(await read(t, slug), a, 'the daily record after an unlimited puzzle'); };
// the How to play window of the word and country games stands in for a pause
export const help = { pause: t => t.press('#helpBtn'), paused: () => !!document.querySelector('.modal'), resume: t => t.press('.modal .x') };
export const mode = (t, m) => t.press(`.mode .seg button:nth-child(${m === 'daily' ? 1 : 2})`);
// for the end of an unlimited puzzle in the shared test, where nothing was finished for the day yet
export const notCounted = async (t, slug) => t.check(await t.eval(k => !localStorage[k], 'daily:' + slug), 'an unlimited puzzle counted for the day');
// letters on the keyboard, or on the game's own keys on a phone
const ROWS = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm⌫'];
export const letters = async (t, word, first = 0) => { for (const c of word.toLowerCase()) { if (!t.touch) { await t.key(c); continue; } const r = ROWS.findIndex(l => l.includes(c)); await t.press(`.kb > div:nth-child(${r + 1}) > button:nth-child(${ROWS[r].indexOf(c) + 1 + (r === 2 ? first : 0)})`); } };

// ---- midnight ----
export const NEXT = '20261221';
// half a minute before midnight, by a player who won yesterday, four in a row. (Opening the page again puts its clock back to that moment)
export const late = (slug, flags) => ({ ...fourInARow(slug), flags: { ...fourInARow(slug).flags, ...flags }, date: '2026-12-20T23:59:30-05:00' });
export const midnight = async t => { await t.needs(() => new Date().getDate() === 21, 40000, 'midnight never came'); await t.run(3000); };
const record = (t, slug) => t.eval(k => { const o = JSON.parse(localStorage[k] || '{}'); return { won: Object.keys(o.days || {}).filter(d => o.days[d].win).sort(), played: o.played, wins: o.wins, streak: o.streak, best: o.maxStreak, last: o.last, ...o.was && { was: o.was } }; }, 'daily:' + slug);
const won = { done: true, win: true, score: 1, tries: 1, time: 60 }, wins = (days, more) => JSON.stringify({ v: 1, days: Object.fromEntries(days.map(d => [d, won])), dist: {}, ...more });
export const BEGUN = 'a puzzle begun before midnight can be finished after it, for its own day, and then the next one comes', FRESH = 'a puzzle not begun makes way for the next day\'s at midnight', TYPING = 'midnight waits for what you are typing',
  TAB = 'finishing yesterday\'s puzzle in an old tab leaves the new day\'s alone', LONG = 'a streak longer than the days that are kept goes on when yesterday is won last', MISSED = 'a missed day ends the streak',
  WEST = 'a puzzle from a day still to come, begun further east, does not stop today\'s from being kept';
// The same four for every daily puzzle. at: [the day on the screen, is it over]; did: what was played so far; part: begins the puzzle; win: finishes what part began.
// box: where a guess is typed, if it is; key and field: where the puzzle of the day is kept, and what its day is called in there
export function night(slug, { flags, at, did, part, win, box, key = slug + ':day', field = 'day' }) {
  const spec = late(slug, flags), shut = '.modal:not([hidden]) .x';
  // the other tab has won the new day; `more` is what else it saved
  const tab = (more, streak, best) => ({ spec, test: async t => {
    await part(t); await midnight(t); const newer = JSON.stringify({ [field]: NEXT, other: 'tab' });
    await t.eval(a => { for (const [k, v] of a) localStorage[k] = v; }, [[key, newer], ['daily:' + slug, wins([EVE, NEXT], { played: 7, wins: 6, streak: 1, maxStreak: 4, last: NEXT, ...more })]]);
    await win(t); await t.run(1000); t.same(await t.eval(at), [TODAY, true], 'the puzzle at the end'); t.same(await t.eval(k => localStorage[k], key), newer, 'the other tab\'s puzzle');
    t.same(await record(t, slug), { won: [EVE, TODAY, NEXT], played: 8, wins: 7, streak, best, last: NEXT, ...more }, 'the record');
  } });
  return {
    [BEGUN]: { spec, test: async t => {
      t.same(await t.eval(at), [TODAY, false], 'the puzzle at the start'); await part(t); const a = await t.eval(did); await midnight(t);
      t.same([await t.eval(at), await t.eval(did)], [[TODAY, false], a], 'the half-done puzzle after midnight'); await win(t); t.same(await t.eval(at), [TODAY, true], 'the puzzle at the end');
      t.same(await record(t, slug), { won: [EVE, TODAY], played: 7, wins: 6, streak: 5, best: 5, last: TODAY }, 'the record'); await t.run(4000); t.same(await t.eval(at), [TODAY, true], 'the ending, some seconds later');
      if (await t.seen(shut)) { await t.run(62000); t.same(await t.eval(at), [TODAY, true], 'the ending, with the statistics still open'); await t.press(shut); await t.run(3000); } else await t.run(62000);
      t.same(await t.eval(at), [NEXT, false], 'the puzzle after that'); t.same((await record(t, slug)).streak, 5, 'the streak with the next puzzle open');
    } },
    [FRESH]: { spec, test: async t => { await midnight(t); t.same(await t.eval(at), [NEXT, false], 'the puzzle after midnight'); } },
    ...box && { [TYPING]: { spec, test: async t => {
      const typed = v => t.eval(([b, v]) => { const i = document.querySelector(b); if (v !== undefined) { i.value = v; i.dispatchEvent(new Event('input')); } return i.value; }, [box, v]);
      await typed('12'); await midnight(t); t.same([await t.eval(at), await typed()], [[TODAY, false], '12'], 'the puzzle and the half-typed guess after midnight'); await typed(''); await t.run(3000); t.same(await t.eval(at), [NEXT, false], 'the puzzle once the box is empty');
    } } },
    [TAB]: tab({}, 3, 4),
    // 90 days, of which the save has only the last: the other tab wrote down what the streak was when it began a new one
    [LONG]: tab({ was: { n: 90, last: EVE } }, 92, 92),
    [WEST]: { spec: late(slug, { ...flags, [key]: JSON.stringify({ [field]: NEXT, other: 'place' }) }), test: async t => {
      await part(t); await t.run(1000);
      t.same(await t.eval(([k, f]) => JSON.parse(localStorage[k])[f], [key, field]), TODAY, 'the day of the puzzle that is kept'); const a = await t.eval(did); await t.load(true); t.same([await t.eval(at), await t.eval(did)], [[TODAY, false], a], 'the half-done puzzle after opening the game again');
    } },
    [MISSED]: { spec: { flags: { ...spec.flags, ['daily:' + slug]: wins(['20261218'], { played: 6, wins: 5, streak: 4, maxStreak: 4, last: '20261218' }) } }, test: async t => {
      await t.press('#statsBtn'); t.same(await t.eval(() => [...document.querySelectorAll('.modal:not([hidden]) small')].filter(e => /^(current |day )?streak$/i.test(e.textContent)).map(e => e.parentNode.querySelector('b').textContent)), ['0'], 'the streak in the statistics');
      await t.press(shut); await part(t); await win(t); t.same(await record(t, slug), { won: ['20261218', TODAY], played: 7, wins: 6, streak: 1, best: 4, last: TODAY, was: { n: 4, last: '20261218' } }, 'the record, with the streak that ended');
    } },
  };
}
// ways to break it: in the shared script a game's daily record is in (once for each script, not for every game that uses it) ...
export const nightBreaks = file => [
  { name: 'a half-done puzzle is swapped at midnight', find: ': !begun); }', put: ': true); }', test: BEGUN },
  { name: 'the ending goes at once after midnight', find: "Date.now() - endedAt > 60000 && !document.querySelector('.modal')", put: 'true', test: BEGUN },
  { name: 'yesterday\'s puzzle stays when it was not begun', find: 'return k !== today() && (done', put: 'return false && (done', test: FRESH },
  { name: 'an ended streak still shows', find: 'o.last !== addDays(t, 1)) o.streak = 0;', put: 'o.last !== addDays(t, 1)) ;', test: MISSED },
  { name: 'a win in an old tab takes the newer day off the streak', find: 'late = o.last > k && o.last <= addDays(today(), 1);', put: 'late = false;', test: TAB },
  { name: 'a streak that ended is not written down', find: 'o.was = { n: o.streak, last: o.last };', put: '', test: MISSED },
  { name: 'only the days that are kept count', find: 'if (d === was.last) all', put: 'if (false) all', test: LONG },
  { name: 'the streak starts again after midnight', find: file ? 'var o = Daily.read(slug);' : 'const o = Daily.read();', put: file ? 'var o = Daily.load(slug);' : 'const o = Daily.load();', test: BEGUN },
  ...file ? [{ name: 'the shared save lets an old tab win', find: 'if (!(s && s.day > o.day && s.day <= today())) store.set', put: 'store.set', test: TAB },
    { name: 'the shared save gives way to a day still to come', find: 's.day <= today())) store.set', put: 'true)) store.set', test: WEST }] : [],
].map(b => file ? { ...b, file } : b);
// ... and in a game itself: `begun` in its own question whether it is time for the next puzzle, and its own save
export const ownBreaks = (due, begun, save, file) => [
  { name: 'this game\'s half-done puzzle is swapped at midnight', find: due + begun, put: due + 'false', test: BEGUN },
  ...save ? [{ name: 'an old tab saves over the new day\'s puzzle', find: save, put: "(function (s, o) { localStorage[s + ':day'] = JSON.stringify(o); })(SLUG, ", test: TAB }] : [],
].map(b => file ? { ...b, file } : b);
