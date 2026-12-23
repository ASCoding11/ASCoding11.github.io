// node make.js <out folder>: draws signs.html and saves rgb.png and glow.png; pack.py turns them into assets/tex/signs.webp
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
(async () => { const b = await chromium.launch(), p = await b.newPage(); await p.goto('file://' + path.join(__dirname, 'signs.html')); await p.waitForFunction(() => window.DONE, null, { timeout: 60000 }); const o = await p.evaluate(() => window.OUT); console.log(await p.title());
  for (const k of ['rgb', 'a']) fs.writeFileSync(path.join(process.argv[2], 'signs_' + k + '.png'), Buffer.from(o[k].split(',')[1], 'base64')); await b.close(); })();
