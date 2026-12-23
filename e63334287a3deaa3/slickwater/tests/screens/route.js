// Search a house number on the big map, press one button, follow the line there.   OUT=/tmp/w_ node tests/play.js tests/screens/route.js
const wait = ms => p.waitForTimeout(ms), say = (good, n) => log((good ? 'ok   ' : 'BAD  ') + n);
await ev(async () => { await __RP__.start('new'); if (RP.Run.cur) RP.Run.quit(); await __RP__.go(-93, 740, 0); __RP__.sim(20); RP.Map.open(); }); await wait(900);
const typed = async q => { await p.evaluate(() => { const b = document.querySelector('#mapFind input,#mpFind input,#map input[type=search],#map input'); b.focus(); }); await p.keyboard.type(q, { delay: 15 }); await wait(4000); };
await typed('350 fifth avenue'); await shot('typed');
log(await ev(() => [...document.querySelectorAll('input')].filter(i => i.offsetWidth).map(i => i.id + '=' + i.value).join() + ' | ' + [...document.querySelectorAll('#mapHits>*,#mpHits>*,.hit,[role=option]')].map(e => e.id + e.textContent).slice(0, 6).join(' / ')));
await p.keyboard.press('Enter'); await wait(900); await shot('chosen');
const btn = await ev(() => { const b = document.querySelector('#mapWay'); return b && { t: b.textContent, on: b.offsetWidth > 0 && !b.disabled }; }); say(btn && btn.on, 'one button: ' + JSON.stringify(btn));
await p.click('#mapWay'); await wait(600); await shot('way');
const w = await ev(() => { const g = RP.Gps, r = RP.Marks && RP.Marks.route; return { marks: Object.keys(RP.Marks || {}), way: Object.keys(g), r: r && (Array.isArray(r) ? r.length : typeof r) }; }); log(JSON.stringify(w));
await ev(() => { if (RP.Map.isOpen && RP.Map.isOpen()) RP.Map.close(); __RP__.step(3); __RP__.sim(20); }); await wait(500); await shot('street');
