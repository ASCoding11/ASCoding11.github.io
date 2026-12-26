/* Every choice in every Settings menu can be read in full on a computer: the campaign and Warzone, English and Spanish.
   BASE=http://localhost:8765 CHROME=<chrome> node tests/settings-words.js */
const { chromium } = require('playwright');
const ROOT = (process.env.BASE || 'http://localhost:8765').replace(/\/$/, '') + '/e63334287a3deaa3/';
let bad = 0; const ok = (c, what) => { if (!c) bad++; console.log((c ? '  ok   ' : '  FAIL ') + what); };
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--no-sandbox'] });
  for (const page of ['ironveil/?q=low&unlock&nocine&m=bridge', 'warzone/?q=low']) for (const lang of ['en', 'es']) {
    const x = await b.newContext({ viewport: { width: 1280, height: 680 } }), p = await x.newPage(), errs = []; p.on('pageerror', (e) => errs.push(String(e).slice(0, 200)));
    await p.addInitScript((l) => { sessionStorage.setItem('ironveil:preview', '1'); localStorage.setItem('ironveil:terms', '1'); localStorage.setItem('lang:v1', l); }, lang);
    await p.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
    await p.goto(ROOT + page, { waitUntil: 'load' }); await p.waitForFunction(() => window.__ready, null, { timeout: 120000 });
    await p.evaluate(() => { MO.R.render = () => {}; document.getElementById('b-settings').click(); }); await p.waitForTimeout(500);
    for (const [w, h] of [[1280, 680], [1440, 900], [1920, 1080]]) {
      await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(150);
      const r = await p.evaluate(() => { const out = [], g = document.createElement('canvas').getContext('2d'), card = document.querySelector('#settings .card'), C = card.getBoundingClientRect();
        const all = [...card.querySelectorAll('select')].filter((s) => s.offsetParent);
        for (const s of all) { const c = getComputedStyle(s), room = s.clientWidth - parseFloat(c.paddingLeft) - parseFloat(c.paddingRight) - 16, ls = parseFloat(c.letterSpacing) || 0; g.font = c.fontWeight + ' ' + c.fontSize + ' ' + c.fontFamily;      // (16: the arrow)
          for (const o of s.options) { const need = g.measureText(o.text).width + ls * o.text.length; if (need > room + 1) out.push(s.id + ' "' + o.text + '" ' + Math.round(need) + ' > ' + Math.round(room)); }
          const q = s.getBoundingClientRect(), t = s.parentElement.querySelector('span').getBoundingClientRect(); if (q.right > C.right || t.right > q.left) out.push(s.id + ' runs into its name or out of the card'); }
        return { n: all.length, out: out, wide: card.scrollWidth > card.clientWidth + 1, x: document.documentElement.scrollWidth > innerWidth }; });
      ok(r.n >= 3 && !r.out.length, page.split('/')[0] + ' ' + lang + ' ' + w + ': ' + r.n + ' menus, every choice in full' + (r.out.length ? ': ' + r.out.join('; ') : '')); ok(!r.wide && !r.x, page.split('/')[0] + ' ' + lang + ' ' + w + ': nothing runs off sideways');
      if (process.env.SHOT && w === 1280) await p.screenshot({ path: process.env.SHOT + '/settings-' + page.split('/')[0] + '-' + lang + '.png' });
    }
    ok(!errs.length, 'no page errors' + (errs.length ? ': ' + errs[0] : '')); await x.close();
  }
  await b.close(); console.log(bad ? bad + ' FAILED' : 'all fine'); process.exit(bad ? 1 : 0);
})().catch((e) => { console.log('FAIL ' + e.message); process.exit(1); });
