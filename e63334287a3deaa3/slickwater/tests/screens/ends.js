// When a job ends its last objective fades away with its words on it, and the next one starts clean.   node tests/play.js tests/screens/ends.js
await ev(async () => { await __RP__.start('new'); if (RP.Run.cur) RP.Run.quit(); __RP__.sim(5); });
const till = o => p.waitForFunction(o => +getComputedStyle(document.getElementById('objective')).opacity === o, o, { timeout: 40000 }).catch(() => 0);
const see = () => ev(() => { const e = document.getElementById('objective'); return { cls: e.className, words: [...e.children].map(c => c.textContent), op: +getComputedStyle(e).opacity, text: RP.HUD.obj.text }; });
await ev(() => { RP.HUD.objective('Get out of there', 'Take your time.'); for (let i = 0; i < 12; i++) __RP__.sim(60); }); await till(1); const a = await see();
await ev(() => { RP.HUD.objective('', ''); __RP__.sim(1); }); const b = await see(); await till(0); const c = await see();
await ev(() => { RP.HUD.objective('Lose them', 'Out of sight.'); __RP__.sim(1); }); await till(1); const d = await see(); [a, b, c, d].forEach(q => log(JSON.stringify(q)));
ok('it is there', a.op === 1 && a.words[1]); ok('its words stay while it fades', b.words[1] === a.words[1] && !b.text && /calm/.test(b.cls)); ok('then it is gone', c.op === 0); ok('the next starts clean', d.op === 1 && d.words[1] !== a.words[1] && !/calm/.test(d.cls) && /new/.test(d.cls));
