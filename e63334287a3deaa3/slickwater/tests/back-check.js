// The browser's own gestures on a phone (TOUCH=1 W=844 H=390 node tests/play.js tests/back-check.js): two fingers or a double tap never leave the page zoomed in
// (nothing in the game can zoom it out again), and the Back key or swipe pauses instead of leaving: play → pause, a menu → the one before it, the title or pause → away.
const c = await p.context().newCDPSession(p), zoom = () => ev(() => visualViewport.scale), W2 = p.viewportSize(), tick = async () => { await ev(() => { __RP__.step(24); }); await p.waitForTimeout(300); };
const back = async () => { await ev(() => { window.__here = 1; history.back(); }); await p.waitForTimeout(400); await tick(); };
const up = () => ev(() => { const s = RP.Menu.open(); return (s ? s.id : 'play') + (RP.G.paused ? '' : ' running'); });
const touch = (type, ...x) => c.send('Input.dispatchTouchEvent', { type, touchPoints: x.map((x, id) => ({ x, y: W2.height / 2, id })) }), mid = W2.width / 2;
const pinch = async () => { await touch('touchStart', mid - 20, mid + 20); for (let i = 1; i < 12; i++) { await touch('touchMove', mid - 20 - i * 10, mid + 20 + i * 10); await p.waitForTimeout(20); } await touch('touchEnd'); await tick(); };
await ev(() => { __RP__.title ? __RP__.title() : RP.Game.title(); }); await tick(); await pinch(); log('title, pinched: ' + await zoom()); ok('the title can\'t be left zoomed in', await zoom() < 1.01);
await ev(() => document.querySelector('.screen:not([hidden]) [id$=Settings]').click()); await tick(); log(await up()); await pinch(); log('settings, pinched: ' + await zoom()); ok('nor Settings', await zoom() < 1.01);
await back(); ok('Back in Settings goes back to the title', await up() === 'title');
await ev(async () => { await __RP__.start('new'); }); await ev(() => { __RP__.sim(300); }); await tick(); log(await up()); ok('playing', await up() === 'play running');
await p.touchscreen.tap(W2.width * 0.6, W2.height * 0.3); await tick(); await back(); log('Back while playing: ' + await up()); ok('Back pauses', await up() === 'pause');
await ev(() => document.getElementById('pSettings').click()); await tick(); await back(); ok('Back in its Settings goes back to it', await up() === 'pause');
await ev(() => document.getElementById('pResume').click()); await tick(); await ev(() => document.getElementById('tPause') && RP.Menu.map(null)); await tick(); await back(); log('Back on the map: ' + await up()); ok('Back on the map goes back to the street', await up() === 'play running');
await tick(); await back(); ok('and pauses again', await up() === 'pause');
await Promise.all([p.waitForURL(u => !/slickwater/.test(String(u)), { timeout: 8000 }).catch(() => {}), ev(() => { setTimeout(() => history.back(), 50); })]); await p.waitForTimeout(500); ok('Back on the pause screen leaves', !/slickwater/.test(p.url()));
