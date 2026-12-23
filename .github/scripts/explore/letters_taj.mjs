// letters_taj.mjs QURAN.json FONT.woff2 OUT.webp : the writing on the Taj Mahal, set once here so that a visitor's browser needs no Arabic
// font. QURAN.json is quran.json from the npm package quran-json, the font is Amiri Quran (@fontsource/amiri-quran, SIL Open Font
// License). quran-json is CC BY-SA 4.0, so OUT.webp is too. Each band is a strip of plain ink on nothing, HH dots high; the list of strips it prints goes into explore/taj-mahal/art.js.
import { createRequire } from 'module'; import fs from 'fs'; import { execFileSync } from 'child_process';
const { chromium } = createRequire(import.meta.url)('playwright'), [, , QF, FF, OUT] = process.argv, Q = JSON.parse(fs.readFileSync(QF)), HH = 116, W = 4096;
// name: chapter, first verse, then how long each strip is (metres) for a band B metres high; the verses run on from strip to strip
const SETS = [
  ['s', 36, 1, [21.6, 14.6, 21.6], 1.02], ['w', 36, 22, [21.6, 14.6, 21.6], 1.02], ['n', 36, 45, [21.6, 14.6, 21.6], 1.02], ['e', 36, 65, [21.6, 14.6, 21.6], 1.02],
  ['gs', 89, 15, [15.4, 11.4, 15.4], 0.92], ['gn', [93, 94, 95], 1, [15.4, 11.4, 15.4], 0.92], ['m', 91, 1, [12.0, 8.6, 12.0], 0.72], ['h', 67, 1, [6.6, 6.6, 6.6, 6.6, 6.6, 6.6, 6.6, 6.6], 0.62]
];
const br = await chromium.launch(), pg = await br.newPage(); await pg.setContent('<canvas id=c></canvas>');
const png = await pg.evaluate(async ({ font, SETS, HH, W, T }) => {
  const ff = new FontFace('AQ', `url(data:font/woff2;base64,${font})`); await ff.load(); document.fonts.add(ff);
  const strips = [], c = document.getElementById('c'), g = c.getContext('2d'), F = HH * 0.545, SQ = 0.84; g.font = `${F}px AQ`;
  const wide = t => g.measureText(t).width * SQ;
  SETS.forEach(([name, ch, v0, lens, B]) => { let v = v0 - 1; const words = []; const vs = [].concat(ch).flatMap(c => T[c]), rest = () => { while (words.length < 60 && v < vs.length) { words.push(...vs[v].replace('\u06DE', '').split(' '), '\u06DD'); v++; } }; rest();
    lens.forEach((L, i) => { const px = Math.round(L / B * HH) - 24; let n = 1; rest(); while (n < words.length && wide(words.slice(0, n + 1).join(' ')) < px * 1.04) n++; const t = words.splice(0, n); strips.push({ name: name + i, t: t.join(' '), w: px + 24, k: px / wide(t.join(' ')) }); }); });
  let x = 0, y = 0; strips.slice().sort((a, b) => b.w - a.w).forEach(s => { s.done = 0; }); const order = strips.slice().sort((a, b) => b.w - a.w), rows = []; order.forEach(s => { let r = rows.find(r => r.x + s.w + 4 <= W); if (!r) { r = { x: 0, y: rows.length * (HH + 4) }; rows.push(r); } s.x = r.x; s.y = r.y; r.x += s.w + 4; });
  c.width = W; c.height = rows.length * (HH + 4); g.fillStyle = '#000'; g.textBaseline = 'alphabetic'; g.direction = 'rtl'; g.textAlign = 'left';
  strips.forEach(s => { g.save(); g.beginPath(); g.rect(s.x, s.y, s.w, HH); g.clip(); g.translate(s.x + 12, s.y + HH * 0.655); g.scale(SQ * s.k, 1.0); g.font = `${F}px AQ`; g.lineWidth = F * 0.03; g.strokeStyle = '#000'; g.fillText(s.t, 0, 0); g.strokeText(s.t, 0, 0); g.restore(); });
  return { png: c.toDataURL('image/png').split(',')[1], list: strips.map(s => [s.name, s.x, s.y, s.w, HH]), k: strips.map(s => [s.name, +s.k.toFixed(2)]) };
}, { font: fs.readFileSync(FF).toString('base64'), SETS, HH, W, T: Object.fromEntries(SETS.flatMap(s => s[1]).map(c => [c, Q[c - 1].verses.map(v => v.text)])) });
await br.close(); fs.writeFileSync('/tmp/letters.png', Buffer.from(png.png, 'base64')); execFileSync('convert', ['/tmp/letters.png', '-define', 'webp:alpha-quality=45', '-define', 'webp:method=6', '-quality', '20', OUT]);
console.log(JSON.stringify(Object.fromEntries(png.list.map(([n, ...r]) => [n, r])))); console.error(png.k.map(k => k.join(':')).join(' '), fs.statSync(OUT).size);
