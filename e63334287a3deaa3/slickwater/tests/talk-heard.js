// node tests/play.js tests/talk-heard.js (LANG=es too): every line of the story's talk has a recording; what is said on the road, about the streets and on Walter's postcards is heard and not
// only read (their recordings are asked for by who says them, not by a mission); and what a weak signal lost is asked for again by the next scene.
const wait = (f, a, ms = 8000) => p.waitForFunction(f, a, { timeout: ms, polling: 100 }).then(() => true, () => false);
await ev(async () => { RP.Audio.init(); await __RP__.start('new'); if (RP.Run && RP.Run.cur) RP.Run.quit(); RP.Audio.hold(false); __RP__.sim(5); });
// (tools/story/voice.py leaves noises to the subtitles, QUIET there. Lost Property came last and has no recordings yet: an owner's question, _docs/games/slickwater-next.md)
const QUIET = ['Speech! Speech!', 'Awww!', 'Laaa?', 'Ha! ... Why?', 'AAAAAH.', 'Hm hm hmmm.', '...', 'LAAAAAAAAAAAA!'], YET = ['lost-property'];
const none = await ev(async ([QUIET, YET]) => {
  const T = RP.Talk, out = {};
  for (const g of ['en', 'es']) { const V = await (await fetch('assets/story/voice/' + g + '.json')).json(), bad = []; let n = 0, yet = 0; for (const k in T.S) for (const x of T.S[k].L) { if (!x.en || !x.who || QUIET.includes(x.en)) continue; n++; const v = V[T.S[k].of]; if (v && v.at[T.hash(x.who, x.en)]) continue; if (YET.includes(T.S[k].of)) yet++; else bad.push(k + ': ' + x.who + ' ' + x.en.slice(0, 40)); } out[g] = { lines: n, yet, bad: bad.length, some: bad.slice(0, 6) }; }
  return out;
}, [QUIET, YET]);
log(JSON.stringify(none)); ok('every line is recorded (but for ' + YET.join(', ') + ')', !none.en.bad && !none.es.bad && none.en.lines > 1000);
const has = k => { const b = RP.Talk.bufs[(window.BackRoomLang && BackRoomLang.get() === 'es' ? 'es/' : 'en/') + k]; return !!(b && b.b); };
ok('nothing is fetched for a street nobody drives on yet', !(await ev(has, 'ways')) && !(await ev(has, 'road')));
// a few seconds in a car
await ev(async () => { await __RP__.go(28.5, 172, 0); __RP__.sim(20); const V = RP.Vehicles, q = RP.G.player, v = V.spawn('saloon', q.pos.x + 2, q.pos.z, 0); RP.Talk.hush(); V.enter(q, v); __RP__.sim(60 * 9); });
log('in a car', await ev(() => !!RP.G.player.vehicle)); ok('the streets\' voices are there after a few seconds in a car', await wait(has, 'ways') && await wait(has, 'road'));
await ev(() => { const C = RP.Story.cards; RP.Talk.hush(); RP.Talk.ready('cards'); }); ok('the postcards\' too', await wait(has, 'cards'));
for (const k of ['ways/fdrdrive-m', 'road/j1', 'cards/first']) {
  const r = await ev(k => { const T = RP.Talk; T.hush(); T.hold = 0; T.play(k, { prio: 2 }); for (let i = 0; i < 90 && !T.now; i++) __RP__.sim(1); return T.now ? { who: T.now.l.who, src: !!T.now.src, dur: +T.now.dur.toFixed(2) } : null; }, k); log(k, JSON.stringify(r)); ok(k + ' is heard', r && r.src);
}
// the signal goes while a mission's voices come
const lost = await ev(async () => { const T = RP.Talk, f = window.fetch, say = console.warn; T.hush(); console.warn = () => {}; window.fetch = u => String(u).indexOf('/voice/') >= 0 ? Promise.reject(new Error('no signal')) : f(u); const a = await T.ready('last-stop'); window.fetch = f; console.warn = say; const k = Object.keys(T.S).find(q => q.startsWith('last-stop/')); T.play(k, { prio: 2 }); return [a, k]; });
log(lost.join(' ')); ok('what the signal lost is asked for again', lost[0] === false && await wait(has, 'last-stop')); await ev(() => RP.Talk.hush());
// the three last missions' voices are kept, no more; the ones everybody hears stay
const kept = await ev(async () => { const T = RP.Talk; for (const m of ['evidence', 'slow-tail', 'wedding-cake', 'golden-gull']) await T.ready(m); return Object.keys(T.bufs).map(k => k.slice(3)); }); log(kept.join(' '));
ok('three missions\' voices are kept, no more', !kept.includes('last-stop') && !kept.includes('evidence') && kept.includes('golden-gull') && kept.includes('slow-tail') && kept.includes('ways') && kept.includes('cards'));
