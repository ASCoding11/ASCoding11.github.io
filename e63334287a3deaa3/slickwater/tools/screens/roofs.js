// node roofs.js: draws roofs.html (the boards on the roofs) and saves assets/screens/roof.webp; prints the list for js/roofads.js. Needs the network for the fonts.
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
(async () => {
  const b = await chromium.launch(), p = await b.newPage(); p.on('pageerror', e => console.log('ERROR', e)); await p.goto('file://' + path.join(__dirname, 'roofs.html')); await p.waitForFunction(() => window.DONE, null, { timeout: 50000 });
  const d = Buffer.from((await p.evaluate(() => sheet.toDataURL('image/webp', 0.84))).split(',')[1], 'base64'); fs.writeFileSync(path.join(__dirname, '../../assets/screens/roof.webp'), d); console.log((d.length / 1e3).toFixed(0) + ' kB', JSON.stringify(await p.evaluate(() => IDS.map(i => [i].concat(AVG[i]))))); await b.close();
})();
