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
