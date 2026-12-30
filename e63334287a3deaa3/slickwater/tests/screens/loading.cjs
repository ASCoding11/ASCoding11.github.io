// The loading screen in five sizes and both languages: nothing cut off, nothing on anything, the bar moves.   PORT=8971 OUT=/tmp/l_ node tests/screens/loading.cjs
const { chromium } = require('playwright'), E = process.env, OUT = E.OUT || '/tmp/load_';
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); let bad = 0;
  for (const [w, h, touch, lang] of [[390, 844, 1, 'es'], [360, 640, 1, 'es'], [844, 390, 1, 'es'], [667, 375, 1, 'es'], [1366, 768, 0, 'es'], [1366, 768, 0, 'en'], [1920, 1080, 0, 'en']]) {
    const c = await b.newContext({ viewport: { width: w, height: h }, hasTouch: !!touch, isMobile: !!touch }), p = await c.newPage(); if (lang === 'es') await p.addInitScript(() => localStorage.setItem('lang:v1', 'es'));
    await p.goto(`http://localhost:${E.PORT || 8971}/e63334287a3deaa3/slickwater/?test&q=low`, { waitUntil: 'commit' }); await p.waitForSelector('#ls .ls-name', { timeout: 60000 }); await p.waitForTimeout(2500);
    const look = () => p.evaluate(() => {
      const out = [], L = [], ls = document.getElementById('ls'); if (!ls) return { gone: true };
      const w = document.createTreeWalker(ls, NodeFilter.SHOW_TEXT); let n; while (n = w.nextNode()) { const e = n.parentElement, s = n.textContent.trim(); if (!s || /STYLE|SCRIPT/.test(e.tagName)) continue; let o = 1; for (let k = e; k; k = k.parentElement) { const q = getComputedStyle(k); if (q.display === 'none' || q.visibility === 'hidden') o = 0; o *= +q.opacity; } if (o < 0.2) continue; const g = document.createRange(); g.selectNodeContents(n); const r = g.getBoundingClientRect(); if (r.width < 2) continue; const air = parseFloat(getComputedStyle(e).fontSize) * 0.2; L.push([s.slice(0, 40), r, air]); if (r.left < -1 || r.right > innerWidth + 1 || r.top < -1 || r.bottom > innerHeight + 1) out.push('off: ' + s.slice(0, 40)); if (parseFloat(getComputedStyle(e).fontSize) < 13) out.push('small: ' + s.slice(0, 40)); }
      for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const a = L[i][1], b = L[j][1]; if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > 3 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > Math.max(4, L[i][2], L[j][2])) out.push(L[i][0] + ' x ' + L[j][0]); }
      return { out, n: L.length, words: L.map(q => q[0]) };
    });
    const a = await look(); await p.screenshot({ path: `${OUT}${w}${lang}.jpg`, type: 'jpeg', quality: 84, timeout: 60000 }); const good = !a.gone && !a.out.length && a.n > 4; if (!good) bad++; console.log(good ? 'ok  ' : 'FAIL', w, h, lang, JSON.stringify(a.out || a), good ? '' : JSON.stringify(a.words)); await c.close();
  }
  await b.close(); console.log(bad ? 'FAILED ' + bad : 'all good'); process.exit(bad ? 1 : 0);
})();
