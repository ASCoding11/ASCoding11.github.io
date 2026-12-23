// node marks.js <assets/tex/marks.webp>: draws marks.html (graffiti, posters, wall fittings) and saves it with its alpha
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
(async () => { const b = await chromium.launch(), p = await b.newPage(); await p.goto('file://' + path.join(__dirname, 'marks.html')); await p.waitForFunction(() => window.DONE, null, { timeout: 60000 });
  const f = await p.evaluate(() => [...document.fonts].filter(f => f.status === 'loaded').map(f => f.family).join(', ')); console.log('fonts: ' + f);
  const o = await p.evaluate(() => document.getElementById('c').toDataURL('image/webp', 0.86)); fs.writeFileSync(process.argv[2], Buffer.from(o.split(',')[1], 'base64')); await b.close(); })();
