// A tap that is over before the next picture still counts (Esc, E, a thumb's button).   node tests/play.js tests/screens/tap.js
await ev(async () => { await __RP__.start('new'); if (RP.Run.cur) RP.Run.quit(); __RP__.sim(5); });
const tap = code => ev(code => { dispatchEvent(new KeyboardEvent('keydown', { code, bubbles: true })); dispatchEvent(new KeyboardEvent('keyup', { code, bubbles: true })); __RP__.step(1); return [RP.In.down('interact'), RP.G.paused]; }, code);
ok('E counts for one picture', (await tap('KeyE'))[0]); ok('and only one', !(await ev(() => { __RP__.step(1); return RP.In.down('interact'); })));
ok('Esc pauses', (await tap('Escape'))[1]); ok('Esc again goes on', !(await tap('Escape'))[1]);
