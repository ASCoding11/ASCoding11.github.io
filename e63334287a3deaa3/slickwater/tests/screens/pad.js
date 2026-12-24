// The map with a controller, and the title's line under Continue.   OUT=/tmp/p_ node tests/play.js tests/screens/pad.js
const is = (n, ok, x) => log((ok ? 'ok   ' : 'BAD  ') + n + (x == null ? '' : '  ' + JSON.stringify(x)));
await ev(async () => {
  window.gp = { connected: true, id: 'Xbox', index: 0, mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) }; navigator.getGamepads = () => [gp];
  window.tap = i => { gp.buttons[i] = { pressed: true, value: 1 }; RP.Menu.pad(0.016); gp.buttons[i] = { pressed: false, value: 0 }; RP.Menu.pad(0.016); };
  await __RP__.start('new'); if (RP.Run.cur) RP.Run.quit(); await RP.Atlas.load(); await __RP__.go(840, 1500, 3.6); __RP__.sim(10); RP.Game.pause(true); RP.Menu.map('pause'); RP.Map.go(607, 1807, 1.6); });
await ev(() => { const f = document.activeElement; gp.axes = [0.6, 0, 0, 0]; const v = RP.Map.view.x; RP.Menu.pad(0.016); RP.Map.move(0.1); gp.axes = [0, 0, 0, 0]; window._m = [RP.Map.view.x > v, document.activeElement === f, !!RP.Map.aim]; });
is('the stick moves the map, not the menu', await ev(() => _m.every(Boolean)), await ev(() => _m));
await ev(() => { const s = document.querySelector('#mapView').clientWidth > 760 ? 165 * (innerWidth > 1000 && innerHeight > 620 && RP.uiScale || 1) : 0; RP.Map.view.x = 607; RP.Map.view.z = 1807; RP.Map.view.x -= s / RP.Map.view.s; RP.Map.drawNow(); tap(0); });
is('A takes what is in the ring', await ev(() => !!RP.Map.picked() && !document.getElementById('mapPick').hidden), await ev(() => document.getElementById('mpName').textContent));
is('and A again is the way there', await ev(() => { if (document.activeElement.id !== 'mapWay') return false; if (RP.Marks.all.pin) return true; tap(0); return !!RP.Marks.all.pin; }));
is('B closes the card, not the map', await ev(() => { tap(1); return !RP.Map.picked() && !document.getElementById('map').hidden; }));
await ev(() => tap(2)); is('X lists the known places, nearest first', await ev(() => { const L = [...document.querySelectorAll('#mapFound .pl')]; return document.getElementById('map').classList.contains('finding') && L.length > 8; }), await ev(() => [...document.querySelectorAll('#mapFound .pl b')].slice(0, 5).map(b => b.textContent)));
is('the bar of buttons is clear of the list and the card', await ev(() => { const a = document.getElementById('mapPad').getBoundingClientRect(), b = document.getElementById('mapSide').getBoundingClientRect(); return !a.width || a.left >= b.right; }));
await p.waitForTimeout(400); await shot('known');
is('down and A choose the second', await ev(() => { const n = document.querySelectorAll('#mapFound .pl b')[1].textContent; tap(13); tap(0); return document.getElementById('mpName').textContent === n; })); await p.waitForTimeout(600); await shot('chosen');
await ev(() => { tap(1); tap(5); }); await p.waitForTimeout(500); is('RB shows one kind alone', await ev(() => RP.Atlas.only === RP.Atlas.SHOW[0] && document.querySelectorAll('#mapList .own').length > 5));
is('the bar of buttons is still clear', await ev(() => { const a = document.getElementById('mapPad').getBoundingClientRect(), b = document.getElementById('mapSide').getBoundingClientRect(); return !a.width || a.left >= b.right && a.right < innerWidth - 150; }), await ev(() => Math.round(document.getElementById('mapPad').getBoundingClientRect().right))); await shot('kind');
await ev(() => { tap(4); }); await p.waitForTimeout(200); is('LB goes back to everything', await ev(() => !RP.Atlas.only)); await ev(() => { tap(4); }); await p.waitForTimeout(200); is('and round to the last', await ev(() => RP.Atlas.only === RP.Atlas.SHOW[5]));
await ev(() => tap(1)); await p.waitForTimeout(200); is('B ends it, the map stays', await ev(() => !RP.Atlas.only && !document.getElementById('map').hidden));
is('B: back to Pause', await ev(() => { tap(1); return !document.getElementById('pause').hidden; }));
await ev(() => { RP.Game.keep(); RP.save.cash = 12400; RP.save.story.done = { 'borrowed-time': { n: 1, medals: {} } }; RP.Game.title(); }); await p.waitForTimeout(500);
is('the title says where you are', await ev(() => { const w = document.getElementById('goOnWhere'), r = w.getBoundingClientRect(); return !w.hidden && /Jonah/.test(w.textContent) && /12,400/.test(w.textContent) && r.right <= innerWidth; }), await ev(() => document.getElementById('goOnWhere').textContent));
is('and it all fits', await ev(() => [...document.querySelectorAll('.title .menu .btn')].every(b => { const r = b.getBoundingClientRect(); return !r.width || r.bottom <= innerHeight && r.right <= innerWidth; }))); await shot('title');
await ev(() => document.getElementById('btnPlay').click()); is('starting over says what goes', await ev(() => /zero|cero/.test(document.getElementById('goOnWhere').textContent) && document.getElementById('btnPlay').nextElementSibling.id === 'goOnWhere')); await shot('sure');
is('the question stands on one line and all still fits', await ev(() => document.getElementById('btnPlay').offsetHeight < 60 && [...document.querySelectorAll('.title .menu .btn')].every(b => { const r = b.getBoundingClientRect(); return !r.width || r.bottom <= innerHeight; })));
