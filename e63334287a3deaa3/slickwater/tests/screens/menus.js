// Every menu: words on each other, words cut off, buttons too small for a thumb, more than fits without a way to scroll.   W= H= TOUCH=1 LANG=es node tests/play.js tests/screens/menus.js
//   END=1: with everything done and bought, so every list is as long as it gets, and the pages behind the phone's lists as well
const END = process.env.END;
const W0 = await ev(() => [innerWidth, innerHeight, RP.touch]);
const look = name => ev(name => {
  const out = [], w = innerWidth, h = innerHeight, vis = e => { let o = 1; for (let q = e; q && q.nodeType === 1; q = q.parentElement) { const s = getComputedStyle(q); if (s.display === 'none' || s.visibility === 'hidden') return false; o *= +s.opacity; } return o > 0.3; };
  // what of a box can be seen inside everything that scrolls or hides
  const clip = (e, b) => { let sc = null; for (let q = e.parentElement; q; q = q.parentElement) { const s = getComputedStyle(q); if (/auto|scroll|hidden|clip/.test(s.overflowY + s.overflowX)) { const r = q.getBoundingClientRect(); if (!sc && /auto|scroll/.test(s.overflowY)) sc = q; b = [Math.max(b[0], r.left), Math.max(b[1], r.top), Math.min(b[2], r.right), Math.min(b[3], r.bottom)]; } } return [b, sc]; };
  const L = [], tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n; while (n = tw.nextNode()) { const e = n.parentElement; if (!n.data.trim() || /SCRIPT|STYLE|OPTION/.test(e.tagName) || !vis(e) || e.closest('svg')) continue; const r = document.createRange(); r.selectNodeContents(n); const q = r.getBoundingClientRect(); if (q.width < 2) continue; const b = [q.left, q.top, q.right, q.bottom], [c, sc] = clip(e, b); if (c[2] - c[0] < 2 || c[3] - c[1] < 2) { continue; } L.push({ e, b, c, sc, R: [...r.getClientRects()].filter(p => p.top < c[3] - 3 && (getComputedStyle(e).overflowY !== "hidden" || p.top < e.getBoundingClientRect().bottom - 3)), t: n.data.trim().slice(0, 40) }); }
  L.forEach((a, i) => {
    if (a.b[0] < -1 || a.c[2] > w + 1 || (!a.sc && (a.b[1] < -1 || a.b[3] > h + 1))) out.push('off the screen: ' + a.t + ' ' + a.b.map(Math.round));
    if (!a.e.closest('#mapShow')) if (a.c[0] > a.b[0] + 2 || a.c[2] < a.b[2] - 2 && getComputedStyle(a.e).textOverflow !== 'ellipsis' || !a.sc && (a.c[1] > a.b[1] + 4 || a.c[3] < a.b[3] - 4)) out.push('cut: ' + a.t);
    for (let j = i + 1; j < L.length; j++) { const b = L[j]; if (Math.min(a.c[2], b.c[2]) - Math.max(a.c[0], b.c[0]) > 3 && Math.min(a.c[3], b.c[3]) - Math.max(a.c[1], b.c[1]) > 4) {
      if (a.e.className === 'big' || b.e.className === 'big') continue;   // (the phone's clock: its digits have room under them)
      if (!a.R.some(p => b.R.some(q => Math.min(p.right, q.right) - Math.max(p.left, q.left) > 3 && Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top) > 0.34 * Math.min(p.height, q.height)))) continue;   // (line boxes touch, letters don't)
      const m = [(Math.max(a.c[0], b.c[0]) + Math.min(a.c[2], b.c[2])) / 2, (Math.max(a.c[1], b.c[1]) + Math.min(a.c[3], b.c[3])) / 2], top = document.elementFromPoint(m[0], m[1]); let under = !!a.e.closest('#tel') !== !!b.e.closest('#tel'); for (let q = top; q && !(q.contains(a.e) && q.contains(b.e)); q = q.parentElement) { const g = (getComputedStyle(q).backgroundColor.match(/[\d.]+/g) || []).map(Number); if (g.length === 3 || g[3] > 0.8 || q.id === 'tScr' || q.id === 'tel') under = true; } if (under) continue; out.push('on each other: ' + a.t + ' | ' + b.t); } }
  });
  if (RP.touch) document.querySelectorAll('button, select, a.btn, input:not([type=checkbox])').forEach(e => { if (!vis(e) || e.closest('#touch')) return; const r = e.getBoundingClientRect(); if (r.width && r.bottom > 0 && r.top < h && (r.height < 36 || r.width < 36)) out.push('small: ' + (e.id || e.textContent.trim().slice(0, 20)) + ' ' + Math.round(r.width) + 'x' + Math.round(r.height)); });
  document.querySelectorAll('.screen:not([hidden]), .sheet').forEach(e => { if (!vis(e)) return; if (e.scrollHeight > e.clientHeight + 3 && !/auto|scroll/.test(getComputedStyle(e).overflowY)) out.push('more than fits: ' + (e.id || e.className) + ' ' + e.scrollHeight + ' in ' + e.clientHeight); });
  REACH().forEach(s => out.push('no finger reaches ' + s)); return [...new Set(out)];
}, name);
await p.addScriptTag({ url: 'tests/screens/reach-in.js' });
let bad = 0; const see = async name => { await p.waitForTimeout(500); const L = await look(name); bad += L.length; log(name + ': ' + (L.length ? '' : 'fine')); L.slice(0, 14).forEach(s => log('   ' + s)); await shot(name); };
const click = async s => ev(s => { const e = document.querySelector(s); if (!e) return false; e.click(); return true; }, s);
if (END) await ev(async () => {
  await __RP__.start('new'); if (RP.Run.cur) RP.Run.quit(); await __RP__.go(1217, 4239, 0); const S = RP.part('story', { done: {}, cur: null }), o = RP.missions.order; o.forEach((id, i) => { const w = {}; (RP.missions.list[id].medals || []).forEach((m, k) => { if ((i + k) % 3) w[m.id] = 1; }); S.done[id] = { n: 3, best: 1200 + i * 137, medals: w }; });
  S.boxes = { flatiron: 1, grandCentral: 1 }; S.errands = { f: 23, d: 12, fi: 3, di: 2 }; S.orders = { i: 2, n: 12 }; S.cards = { i: 4 }; RP.save.cash = 1284350; RP.Locker.has = () => true;
  const L = RP.t('Your dad’s car is in the pound. He’d left it on a hydrant. He’d want you to know it was a good spot.'); Object.keys(RP.Phone.who).forEach(k => { for (let i = 0; i < 4; i++) RP.Phone.text(k, L, { quiet: 1 }); }); for (let i = 0; i < 9; i++) RP.Phone.news('Scaffolding on 23rd Street turns forty', L, { quiet: 1 }); for (let i = 0; i < 9; i++) RP.Cash.add(i % 2 ? -12345 : 48000, i % 2 ? 'hospital' : 'gift'); __RP__.sim(120); RP.Game.keep(); RP.Game.title(); }); if (END) { await p.waitForFunction(() => !document.getElementById('fade').classList.contains('on'), null, { timeout: 30000, polling: 300 }).catch(() => {}); await p.waitForTimeout(800); }   // (it stays dark until Broadway is in)
await see('title');
for (const [b, n, back] of [['#btnMissions', 'jobs', '#missionsBack'], ['#btnSettings', 'settings', '#setBack'], ['#btnControls', 'controls', '#ctlBack']]) {
  await click(b); await see(n); const T = await ev(n => [...document.querySelectorAll('.screen:not([hidden]) .tabs button')].filter(e => e.offsetWidth).length, n);
  for (let i = 1; i < T; i++) { await ev(i => [...document.querySelectorAll('.screen:not([hidden]) .tabs button')].filter(e => e.offsetWidth)[i].click(), i); await see(n + i); } await click(back); }
if (await click('#credOpen, #btnCredits, #setCredits')) { await see('credits'); await click('#credBack'); }
await ev(() => RP.Menu.show('note')); await see('note'); await ev(() => RP.Menu.show('lost')); await see('lost'); await ev(() => RP.Menu.show('title'));
await ev(async END => { await __RP__.start(END ? 'load' : 'new'); if (RP.Run.cur) RP.Run.quit(); __RP__.step(5); RP.Game.pause(true); }, END); await see('pause');
for (const [b, n, back] of [['#pClothes', 'clothes', '#wearDone'], ['#pCars', 'cars', '#carDone'], ['#pSettings', 'settings again', '#setBack']]) if (await click(b)) { await p.waitForTimeout(700); await see(n); await click(back); }
await ev(async () => { RP.Menu.map(); await RP.Atlas.load(); await RP.Atlas.near(); }); await see('map');
await ev(() => { RP.Map.choose(RP.Atlas.find('flatiron', 0, 0)[0], true, 1.7); }); await see('mapcard'); await ev(() => { document.getElementById('mapWay').click(); }); await see('mapway');
await ev(() => { const f = document.getElementById('mapFind'); f.value = 'park'; f.dispatchEvent(new Event('input')); }); await see('mapfind'); await click('#mapBack'); await ev(() => { RP.Game.pause(false); __RP__.step(3); });
for (const a of [null, 'mail', 'people', 'jobs', 'news', 'bank', 'gear', 'radio', 'camera']) { await ev(a => { RP.Phone.close(); __RP__.step(3); RP.Phone.open(a); __RP__.step(6); }, a); await p.waitForFunction(() => { const t = document.getElementById('tel'); return !t.getAnimations().length && t.getBoundingClientRect().bottom <= innerHeight; }, null, { timeout: 6000 }).catch(() => {}); await see('phone ' + (a || 'home')); }
if (END) for (const [a, n] of [['mail', 0], ['people', 0], ['people', 1], ['jobs', 0], ['jobs', 3], ['news', 0]]) { await ev(([a, n]) => { RP.Phone.close(); __RP__.step(3); RP.Phone.open(a); __RP__.step(6); const b = document.querySelectorAll('#tel .lr')[n]; if (b) b.click(); __RP__.step(6); }, [a, n]); await p.waitForTimeout(600); await see('phone ' + a + ' ' + n); }
await ev(() => { RP.Phone.close(); __RP__.step(3); });
ok(W0.join(' ') + ': ' + bad + ' things to look at', !bad);
