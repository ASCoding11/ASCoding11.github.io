/*
 * The public pages a buyer is sent to, in Spanish: no line is left in English, switching back gives the exact English
 * again, and every English line in the page's es.js still matches the page. Run it from anywhere with the repo served on
 * port 8962: node e63334287a3deaa3/shop/tests/pageses.test.mjs
 */
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const ROOT = new URL('../../../', import.meta.url), BASE = process.env.BASE || 'http://localhost:8962';
// The same word in both languages, a name or an address: right to stay as it is.
const SAME = /^(ASCoding|Marketplace|EN|ES|English|Español|No|©.*|github\.com.*|ASCoding11\/.*|[^A-Za-z]*)$/;
let bad = 0;
const check = (name, ok, more) => { console.log((ok ? 'ok   ' : 'FAIL ') + name + (ok || !more ? '' : '\n     ' + more)); if (!ok) bad++; };

const lines = () => {
  const out = [], w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n; (n = w.nextNode());) if (!n.parentElement.closest('script,style,noscript,[data-lang-toggle],svg')) { const s = n.data.replace(/\s+/g, ' ').trim(); if (s) out.push(s); }
  document.querySelectorAll('main [placeholder]').forEach(e => out.push(e.placeholder));
  return out;
};
const browser = await chromium.launch();
for (const dir of ['terms', 'contact', 'marketplace']) {
  const open = async (lang) => {
    const cx = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: 'en-US' });
    await cx.addInitScript(l => { if (!sessionStorage.getItem('t')) { sessionStorage.setItem('t', '1'); localStorage.setItem('lang:v1', l); } }, lang);
    const page = await cx.newPage(), errs = [];
    page.on('pageerror', e => errs.push(String(e)));
    await page.route(u => !u.href.startsWith(BASE), r => r.abort());
    await page.goto(BASE + '/' + dir + '/', { waitUntil: 'load' });
    await page.waitForTimeout(400);
    return { cx, page, errs };
  };
  const a = await open('en'), en = await a.page.evaluate(lines);
  const b = await open('es'), es = await b.page.evaluate(lines);
  check(dir + ': same number of lines in both', en.length === es.length, en.length + ' and ' + es.length);
  const left = en.filter((s, i) => s === es[i] && !SAME.test(s));
  check(dir + ': nothing left in English', !left.length, left.join('\n     '));
  await b.page.click('[data-lang-toggle] >> text=EN'); await b.page.waitForTimeout(300);
  const back = await b.page.evaluate(lines);
  check(dir + ': switching to English gives the English back', JSON.stringify(back) === JSON.stringify(en), back.filter((s, i) => s !== en[i]).join('\n     '));
  // Every key in es.js is on the page or in its script, word for word
  // (the Marketplace's are partly the server's, and many are joined up in code, so there most of a line's
  // neighbouring words have to be found together, and every word of a very short one)
  const market = dir === 'marketplace', files = [dir + '/index.html'].concat(market ? ['functions/_market.js'] : []);
  const html = files.map(f => readFileSync(new URL(f, ROOT), 'utf8')).join('\n').replace(/&amp;/g, '&').replace(/\\'/g, "'").replace(/\s+/g, ' ');
  const keys = [...readFileSync(new URL(dir + '/es.js', ROOT), 'utf8').matchAll(/^ {2}"((?:[^"\\]|\\.)*)":/gm)].map(m => JSON.parse('"' + m[1] + '"'));
  const joined = k => { const w = k.split(' ').filter(x => /^[^{}·]*[a-z][^{}·]*$/i.test(x)), two = w.slice(1).map((x, i) => w[i] + ' ' + x); return w.length < 5 ? w.every(x => html.includes(x.replace(/\W/g, ''))) : two.filter(x => html.includes(x)).length >= two.length / 2; };
  const gone = keys.filter(k => !k.split(/\{\w+\}/).every(p => html.includes(p.trim())) && !(market && joined(k)));
  check(dir + ': all ' + keys.length + ' lines of es.js are still the page\'s own', keys.length > 20 && !gone.length, gone.join('\n     '));
  if (process.env.SHOT) { await b.page.click('[data-lang-toggle] >> text=ES'); await b.page.waitForTimeout(200); await b.page.screenshot({ path: process.env.SHOT + dir + '-es.png', fullPage: true }); await a.page.screenshot({ path: process.env.SHOT + dir + '-en.png' }); }
  check(dir + ': no errors', !a.errs.length && !b.errs.length, a.errs.concat(b.errs).join('\n     '));
  if (dir === 'contact') {
    const c = await open('es');
    await c.page.click('button[type=submit]'); await c.page.waitForTimeout(200);
    check('contact: the form answers in Spanish', (await c.page.innerText('form')).includes('Primero escribe unas palabras.'), await c.page.innerText('form'));
    await c.cx.close();
  }
  await a.cx.close(); await b.cx.close();
}
await browser.close();
console.log(bad ? bad + ' failed' : 'all passed'); process.exit(bad ? 1 : 0);
