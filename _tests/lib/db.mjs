// The other half of fakefire.js: one database in memory for one test. Every window's writes go to every other window before the
// writer's clock moves on, so two windows stepped in turn always see the same things at the same moments.
import fs from 'node:fs'; import path from 'node:path';
const PAGE = fs.readFileSync(path.join(import.meta.dirname, 'fakefire.js'), 'utf8');
export class FakeDb {
  constructor() { this.tree = {}; this.pages = new Map(); this.n = 0; this.gone = new Map(); }
  put(p, v) { const k = p.split('/'); let o = this.tree; for (let i = 0; i < k.length - 1; i++) { if (o[k[i]] === null || typeof o[k[i]] !== 'object') { if (v === null) return; o[k[i]] = {}; } o = o[k[i]]; } if (v === null) delete o[k[k.length - 1]]; else o[k[k.length - 1]] = v; }
  at(p) { return p.split('/').reduce((o, k) => (o && typeof o === 'object' ? o[k] : undefined), this.tree) ?? null; }
  // from: the window that wrote it (null: the test itself, as if somebody far away had)
  async write(ops, from) { for (const [p, v] of ops) this.put(p, v); await Promise.all([...this.pages.keys()].filter(q => q !== from && !this.gone.get(q)).map(q => q.evaluate(o => { window.__fireTree = undefined; if (window.__fireIn) __fireIn(o); }, ops).catch(() => {}))); }
  async attach(page) {
    const uid = 'tester' + String(++this.n).padStart(2, '0') + 'AAAAAAAAAAAAAAAAAAAA', later = new Map(); this.pages.set(page, later);
    await page.exposeBinding('__fireOut', (_, ops) => (this.gone.get(page) ? undefined : this.write(ops, page))); await page.exposeBinding('__fireLater', (_, p, v) => { if (v === undefined) later.delete(p); else later.set(p, v); });
    await page.addInitScript(u => { window.__fireUid = u; }, uid);
    page.on('close', () => this.left(page)); return uid;
  }
  // the script tag for Firebase is answered with the stand-in, holding what the database holds at that moment
  script() { return `window.__fireTree=${JSON.stringify(JSON.stringify(this.tree))};\n${PAGE}`; }
  // the window closed or lost its connection: the database does what it was told to do then
  // No signal for longer than the server waits: what the page left for later is done, and nothing gets in or out until back().
  async cut(page) { const l = this.pages.get(page); this.gone.set(page, true); if (l.size) { await this.write([...l], page); l.clear(); } await page.evaluate(() => window.__line(false)); }
  async back(page, path) { this.gone.delete(page); await page.evaluate(o => { window.__fireTree = undefined; window.__fireIn(o); window.__line(true); }, [[path, this.at(path)]]); }
  async left(page) { const l = this.pages.get(page); if (!l) return; this.pages.delete(page); if (l.size) await this.write([...l], page); }
  outside(r, u) { if (!/^https:\/\/www\.gstatic\.com\/firebasejs\//.test(u)) return false; return r.fulfill({ contentType: 'text/javascript', body: /firebase-app-compat/.test(u) ? this.script() : '/* in the stand-in */' }).then(() => true); }
}
