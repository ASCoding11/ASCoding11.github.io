// The pictures on Walter's postcards (assets/story/cards/<place>.jpg), taken in the game from the very spots in js/story/cards.js.
// Needs a web server on the repo's root (see tests/play.js):   OUT=<folder>/ W=960 H=640 node tests/play.js tools/story/cards.js   (ONLY=diner,dumbo for some)
// Then: python3 tools/story/cards.py <folder>   (an old print: faded, a white edge, small)
let warm = false; const ONLY = (process.env.ONLY || '').split(',').filter(Boolean);
await ev(async () => { await __RP__.start('new'); if (RP.Run.cur) RP.Run.quit();
  const s = document.createElement('style'); s.textContent = '#fade{opacity:0!important} #hud,#hud *,body>*:not(canvas):not(:has(canvas)){visibility:hidden!important}'; document.head.appendChild(s);
  window.EYE = null; RP.sys.add('cardshoot', { order: 999, frame: () => { if (!EYE) return; const c = RP.R.camera; c.position.set(EYE[0], EYE[1], EYE[2]); c.lookAt(EYE[3], EYE[4], EYE[5]); c.fov = 50; c.updateProjectionMatrix(); c.updateMatrixWorld(true); } }); });
for (const [id, hour] of (await ev(() => RP.Story.cards.LIST.map((c, i) => [c[0], [9.5, 16.5, 10, 20.2, 17, 11, 15.5, 9, 17.5, 16, 8.5, 18.6][i]]))).filter(q => !ONLY.length || ONLY.includes(q[0]))) {
  await ev(async ([id, hour]) => { const c = RP.Story.cards.LIST.find(q => q[0] === id), P = RP.G.player, s = Math.sin(c[3]), q = Math.cos(c[3]); await __RP__.go(c[1], c[2], 0); RP.Clock.set(hour); for (let i = 0; i < 6; i++) __RP__.sim(60);
    const y = RP.W.ground(c[1], c[2], 2).y, x = c[1] - s * 5, z = c[2] - q * 5; P.pos.set(x, RP.W.ground(x, z, 2).y, z);
    EYE = [c[1], y + 1.65, c[2], c[1] + s * 10, y + 1.65 + Math.tan(c[4]) * 10, c[2] + q * 10]; if (RP.Rooms) RP.Rooms.now = true; for (let i = 0; i < 40; i++) { __RP__.sim(4); await new Promise(r => setTimeout(r, 250)); if (i > 6 && !(RP.Rooms && RP.Rooms.busy())) break; } __RP__.sim(20); __RP__.step(1); await new Promise(r => setTimeout(r, 1500)); __RP__.step(2); return 0; }, [id, hour]);
  if (!warm) { warm = true; await shot('warm'); await ev(() => __RP__.step(2)); }   // (the first picture of a run can come out black)
  await shot('postcard-' + id);
}
