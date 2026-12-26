// node make.js <work folder>: draws every name of names1 to 6.txt with signs.html, in black and white and four times its size (sheet_*.png),
// and writes signs.json: what each sign is for and how wide it is. pack.py makes assets/tex/signs*.webp of them.
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), out = process.argv[2];
const lines = f => fs.readFileSync(path.join(__dirname, f), 'utf8').split('\n').filter(l => l && l[0] !== '#').map(l => l.split('|'));
const flat = [].concat(...[1, 2, 3, 4, 5].map(n => lines('names' + n + '.txt'))).map(l => ({ kinds: l[0].split(' '), areas: l[1].split(' '), words: l[2], small: l[3], font: l[4], style: l[5], col: l[6].split('/') }));
const tall = lines('names6.txt').map(l => ({ kinds: l[0].split(' '), areas: l[1].split(' '), words: l[2], font: l[3], style: l[4], col: l[5].split('/'), tall: 1 }));
const ICONS = [...Array.from('🍕☕✂🔑👞🦷👓🍺🍷🍸🥯🍦🐟🌷📖💿🎸🐕🧵💎⌚💊👗🍜🌮🥐🍗🚲'), 'OPEN', 'ATM', '24 HRS', 'SALE'];   // what KINDS in js/city/shopfront.js counts, from 0
const hang = /^(bar|pub|wine|coffee|italian|french|books|records|tattoo|pizza|bakery|vintage|comedy|theatre|antiques|candy|hotel|barber|boutique|sushi|ramen|burger|steak|games|tailor|florist|optician|toys)$/;
const square = flat.filter(s => s.kinds.some(k => hang.test(k)) && /^[ -~é]*$/.test(s.words) && s.words.length < 24).filter((s, i, a) => i % Math.max(1, Math.floor(a.length / 64)) === 0).slice(0, 64);
if (flat.length > 640 || tall.length > 48) throw new Error('too many signs: ' + flat.length + ' ' + tall.length);
(async () => {
  const b = await chromium.launch(), p = await b.newPage(); await p.goto('file://' + path.join(__dirname, 'signs.html')); await p.waitForLoadState('networkidle');
  const got = await p.evaluate(t => window.ready(t), [...flat, ...tall].map(s => s.words + s.small).join('') + ICONS.join('')); got.filter(g => !g[1]).forEach(g => console.log('FONT MISSING', g[0]));
  const save = async (name, fn, list) => { const r = await p.evaluate(([f, l]) => window[f](l), [fn, list]); fs.writeFileSync(path.join(out, 'sheet_' + name + '.png'), Buffer.from(r[0].split(',')[1], 'base64')); return r[1]; };
  for (let i = 0; i < 640; i += 32) { const l = []; for (let k = i; k < i + 32; k++) l.push(flat[k] ? [flat[k].words, flat[k].small, flat[k].font] : null); (await save('f' + String(i / 32).padStart(2, '0'), 'flat', l)).forEach((w, k) => { if (flat[i + k]) flat[i + k].w = Math.round(w); }); }
  (await save('t', 'tall', tall.map(s => [s.words, s.font]))).forEach((w, k) => { tall[k].w = Math.round(w); });
  (await save('q', 'square', square.map(s => [s.words, s.font]))).forEach((w, k) => { square[k].sq = k; }); await save('i', 'icons', ICONS); await b.close();
  fs.writeFileSync(path.join(out, 'signs.json'), JSON.stringify({ flat, tall })); console.log(flat.length, 'signs', tall.length, 'upright', square.length, 'square');
})();
