// node small.js: assets/screens/small.webp, all the sheets at a quarter of their size in one row (and more.webp in the foot of one more), for the screens' first picture. make.js runs it.
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), dir = path.join(__dirname, '../../assets/screens');
module.exports = async () => {
  const n = fs.readdirSync(dir).filter(f => /^\d+\.webp$/.test(f)).length, src = f => 'data:image/webp;base64,' + fs.readFileSync(path.join(dir, f)).toString('base64'), files = [...Array(n).keys()].map(i => src(i + '.webp')).concat(fs.existsSync(path.join(dir, 'more.webp')) ? [src('more.webp')] : []);
  const b = await chromium.launch(), p = await b.newPage(), out = await p.evaluate(async ([files, n]) => {
    const c = document.createElement('canvas'); c.width = 512 * (n + 1); c.height = 512; const g = c.getContext('2d'); g.imageSmoothingQuality = 'high';
    for (let i = 0; i < files.length; i++) { const m = new Image(); m.src = files[i]; await m.decode(); g.drawImage(m, 512 * i, i < n ? 0 : 416, 512, i < n ? 512 : 96); } return c.toDataURL('image/webp', 0.5); }, [files, n]);
  await b.close(); const d = Buffer.from(out.split(',')[1], 'base64'); fs.writeFileSync(path.join(dir, 'small.webp'), d); console.log('small.webp ' + (d.length / 1e3).toFixed(0) + ' kB');
};
if (require.main === module) module.exports();
