// The graphics card gives up while you play (WEBGL_lose_context), for real, without ?test: what the player sees. A script of its own:   OUT=/tmp/shots/ Q=high N=4 node tests/screens/lost.js
const { chromium } = require('playwright'), E = process.env, OUT = E.OUT; (async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), touch = !!E.TOUCH;
  const c = await b.newContext({ viewport: { width: +(E.W || 844), height: +(E.H || 390) }, hasTouch: touch, isMobile: touch }), p = await c.newPage(), T0 = Date.now(), log = (...a) => console.log(((Date.now() - T0) / 1000).toFixed(0) + 's', ...a);
  p.on('pageerror', e => log('PAGE', e.stack.slice(0, 300))); p.on('console', m => { if (m.type() === 'error') log('err', m.text().slice(0, 200)); }); p.on('dialog', d => { log('DIALOG', d.message()); d.accept(); });
  await p.addInitScript(([l, q]) => { if (l) localStorage.setItem('lang:v1', l); if (!sessionStorage.getItem('t:q')) { sessionStorage.setItem('t:q', '1'); localStorage.setItem('slickwater:note', '2'); localStorage.setItem('slickwater:settings', JSON.stringify({ quality: q })); } }, [E.LANG === 'es' ? 'es' : '', E.Q || 'medium']);
  const ready = async () => { await p.waitForFunction('window.__ready', null, { timeout: 170000 }); await p.waitForTimeout(1500); };
  await p.goto('http://localhost:8973/e63334287a3deaa3/slickwater/'); await ready(); log('ready', await p.evaluate(() => [RP.R.qname, location.search, Object.keys(localStorage).join(',')]));
  for (let i = 0; i < +(E.N || 1); i++) {
    await p.evaluate(async i => { await RP.Game.play(i ? 'load' : 'new'); if (RP.Run.cur) RP.Run.quit(); RP.Talk.hush(); }, i); await p.waitForTimeout(4000);
    log('playing', await p.evaluate(() => { const q = RP.G.player; return [RP.R.qname, RP.G.running, q && q.pos.x | 0, q && q.pos.z | 0, RP.Cash.n]; }));
    await p.evaluate(() => { window.__ready = false; window._old = 1; const g = document.getElementById('view').getContext('webgl2'); setTimeout(() => g.getExtension('WEBGL_lose_context').loseContext(), 50); });
    for (const w of [500, 1500, 4000]) { await p.waitForTimeout(w); await p.screenshot({ path: OUT + 'l' + i + '_' + w + '.jpg', type: 'jpeg', quality: 80, timeout: 60000 }).catch(e => log('shot', e.message.slice(0, 80))); }
    log('after', await p.evaluate(() => [!!window._old, window.RP && RP.G && RP.G.running, document.body.innerText.slice(0, 60)]).catch(e => e.message.slice(0, 80)));
    if (await p.evaluate(() => !!window._old).catch(() => false)) {await p.screenshot({ path: OUT + 'end.jpg', type: 'jpeg', quality: 80 }); await p.click('#lostOk'); await ready(); await p.screenshot({ path: OUT + 'again.jpg', type: 'jpeg', quality: 80 }); log('stayed on the page'); break; }
    await ready(); await p.screenshot({ path: OUT + 'l' + i + '_back.jpg', type: 'jpeg', quality: 80 }); log('back', await p.evaluate(() => [RP.R.qname, location.search, RP.G.running, document.querySelector('#title') && document.querySelector('#title').innerText.replace(/\s+/g, ' ').slice(0, 200)]));
  }
  await b.close();
})().catch(e => { console.log('FAILED', e.message.slice(0, 400)); process.exit(1); });
