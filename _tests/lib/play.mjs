// One game open in one window, and everything a test can do with it. Time only moves inside run(), until() and hold().
import path from 'node:path';
import { BR, dirOf, openContext, SIZES } from './site.mjs';
import { FakeDb } from './db.mjs';
import { readPng, plain, moved } from './png.mjs';

export const EPOCH = Date.parse(process.env.TEST_DATE || '2026-12-20T15:00:00-05:00'), SEED = 20261220;
const src = f => (typeof f === 'string' ? f : f.toString());
export class Stop extends Error {}

export class Play {
  constructor(game, size, spec) { this.game = game; this.size = size; this.spec = spec; this.touch = size !== 'computer'; this.why = []; this.log = []; }
  bad(text) { if (!this.why.includes(text)) this.why.push(text); }
  // check(what should be true, words for when it isn't): writes the fault down and goes on. need(): stops the test there
  check(v, text) { if (!v) this.bad(text); return !!v; }
  need(v, text) { if (!v) { this.bad(text); throw new Stop(text); } return v; }
  same(a, b, text) { return this.check(JSON.stringify(a) === JSON.stringify(b), `${text}: expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`.slice(0, 300)); }

  async open(browser, site, o = {}) {
    const S = this.spec; this.site = site; this.db = o.db || new FakeDb(); this.url = site.base + '/' + dirOf(this.game) + '/' + (o.query || S.query || '');
    this.ctx = o.ctx || await openContext(browser, site.base, this.size, { epoch: S.date ? Date.parse(S.date) : EPOCH, seed: SEED + (S.numbers || 0) * 104729 + (o.seat || 0) * 7919, draw: S.alwaysDraw, outside: (r, u) => this.db.outside(r, u), context: o.context });
    this.page = await this.ctx.newPage(); this.page.setDefaultTimeout(20000); this.watch(); this.uid = await this.db.attach(this.page);
    const flags = { ...(S.flags || {}), ...(o.flags || {}) };
    if (Object.keys(flags).length) await this.page.addInitScript(f => { try { if (sessionStorage.getItem('__set')) return; sessionStorage.setItem('__set', '1'); for (const k in f) { localStorage.setItem(k, f[k]); sessionStorage.setItem(k, f[k]); } } catch (e) {} }, flags);
    await this.load(); return this;
  }
  watch() {
    const p = this.page, okay = this.spec.allow || [], fine = s => okay.some(r => r.test(s));
    p.on('pageerror', e => { const s = String(e.message || e).split('\n')[0].slice(0, 220), at = (String(e.stack || '').match(/https?:\/\/localhost:\d+(\/[^\s)]+)/) || [])[1]; if (!fine(s)) this.bad('error: ' + s + (at ? ' (' + at.replace(`/${BR}/`, '') + ')' : '')); });
    p.on('console', m => { if (m.type() !== 'error') return; const s = m.text().split('\n')[0].slice(0, 220); if (/^Failed to load resource/.test(s) || fine(s)) return; this.bad('console error: ' + s); });
    p.on('response', r => { const u = new URL(r.url()); if (u.origin === this.site.base && r.status() >= 400 && !/^\/(api\/|cdn-cgi\/|favicon)/.test(u.pathname) && !fine(u.pathname)) this.bad('missing file: ' + u.pathname); });
    p.on('crash', () => this.bad('the page crashed'));
    p.on('dialog', d => d.accept().catch(() => {}));
  }
  async load(again) {
    await (again ? this.page.reload({ waitUntil: 'load', timeout: 90000 }) : this.page.goto(this.url, { waitUntil: 'load', timeout: 90000 }));
    const at = new URL(this.page.url()).pathname, want = new URL(this.url).pathname; this.need(at === want, 'it went to ' + at + ' instead of opening');
    const t0 = Date.now(), ready = this.spec.ready || (() => true); let ok = false;
    while (!(ok = await this.until(ready, 100)) && Date.now() - t0 < (this.why.length ? 10000 : 90000)) await new Promise(r => setTimeout(r, 5));
    if (!ok) this.need(false, 'it never finished loading (' + await this.eval(() => `${document.readyState}, ${Math.round(__clk.now)} ms of its own time, ${__clk.frames} frames, on their way: ${__clk.coming.join(' ') || 'nothing'}`).catch(e => String(e).slice(0, 80)) + ')'); await this.run(this.spec.settle || 500); await this.eval(() => __clk.settle());
    if (this.spec.opened) await this.spec.opened(this);
  }
  close() { return this.ctx && this.ctx.close().catch(() => {}); }

  // ---- looking and doing
  eval(f, a) { return this.page.evaluate(f, a); }
  run(ms) { return this.page.evaluate(ms => __clk.run(ms), ms); }
  until(f, ms = 10000, a) { return this.page.evaluate(([f, ms, a]) => { const g = (0, eval)('(' + f + ')'); return __clk.run(ms, () => g(a)); }, [src(f), ms, a]); }
  async needs(f, ms, text, a) { return this.need(await this.until(f, ms, a), text); }
  // waits (in the game's time) until the button can be seen, then really clicks or taps it: one under something else is a fault
  async press(sel) {
    this.need(await this.until(s => [...document.querySelectorAll(s)].some(e => { const b = e.getBoundingClientRect(); return b.width > 1 && b.height > 1 && (!e.checkVisibility || e.checkVisibility({ visibilityProperty: true })); }), 6000, sel), `“${sel}” never showed up`);
    try { await this.pressNow(sel); } catch (e) { const m = String(e.message), by = /<(.{0,80}?)>.*intercepts pointer events/.exec(m); this.bad(by ? `“${sel}” can't be pressed: <${by[1]}> is over it` : `“${sel}” can't be pressed: ${m.split('\n')[0]}`); throw new Stop(m); }
  }
  async pressNow(sel) { if (this.touch) await this.page.tap(sel, { timeout: 8000 }); else await this.page.click(sel, { timeout: 8000 }); await this.run(50); }
  async key(k, ms = 34) { await this.page.keyboard.down(k); await this.run(ms); await this.page.keyboard.up(k); await this.run(17); }
  async keys(l, ms) { for (const k of l) await this.key(k, ms); }
  async tapAt(x, y) { if (this.touch) await this.page.touchscreen.tap(x, y); else await this.page.mouse.click(x, y); await this.run(50); }
  // fingers: finger('touchStart', [[x, y], ...]) for real multi-touch
  // (a finger that has moved rests for a moment of real time before it is lifted: otherwise the browser may take the end for a flick, and the next tap only stops that)
  async finger(type, pts = []) { if (type === 'touchEnd' && this.moving) await new Promise(ok => setTimeout(ok, 80)); this.moving = type === 'touchMove'; this.cdp ||= await this.ctx.newCDPSession(this.page); await this.cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y], id) => ({ x, y, id })) }); }
  async drag(x0, y0, x1, y1, ms = 200) {
    const n = Math.max(3, Math.round(ms / 34)), at = i => [x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n];
    if (this.touch) { await this.finger('touchStart', [at(0)]); for (let i = 1; i <= n; i++) { await this.finger('touchMove', [at(i)]); await this.run(ms / n); } await this.finger('touchEnd'); }
    else { await this.page.mouse.move(...at(0)); await this.page.mouse.down(); for (let i = 1; i <= n; i++) { await this.page.mouse.move(...at(i)); await this.run(ms / n); } await this.page.mouse.up(); }
    await this.run(34);
  }
  seen(sel) { return this.eval(s => { const e = document.querySelector(s); if (!e) return false; const b = e.getBoundingClientRect(); return b.width > 1 && b.height > 1 && (!e.checkVisibility || e.checkVisibility({ opacityProperty: true, visibilityProperty: true })); }, sel); }
  text(sel) { return this.eval(s => { const e = document.querySelector(s); return e ? e.textContent.trim().replace(/\s+/g, ' ') : null; }, sel); }
  mid(sel) { return this.eval(s => { const b = document.querySelector(s).getBoundingClientRect(); return [b.x + b.width / 2, b.y + b.height / 2]; }, sel); }
  store() { return this.eval(() => Object.fromEntries(Object.entries(localStorage))); }

  async picture(name) {
    await this.eval(() => { __clk.draw = true; return __clk.run(34); }); const buf = await this.page.screenshot({ timeout: 60000 }); if (!this.spec.alwaysDraw) await this.eval(() => { __clk.draw = false; });
    if (process.env.SHOTS) { const fs = await import('node:fs'); fs.mkdirSync(process.env.SHOTS, { recursive: true }); fs.writeFileSync(path.join(process.env.SHOTS, `${this.game}-${this.size}-${name}.png`), buf); }
    return readPng(buf);
  }
  notBlank(img, when) { const p = plain(img); this.log.push(`${when} plain ${p.toFixed(3)}`); this.check(p < (this.spec.plain || 0.985), `the screen is blank ${when} (${Math.round(p * 100)}% of it is one colour)`); }

  // ---- does everything fit: no sideways scrolling, and no button or box that can't be reached
  async fits(when) {
    const f = await this.eval(skip => {
      const out = [], W = innerWidth, H = innerHeight, root = document.scrollingElement, y0 = scrollY; root.scrollLeft = 60; const side = Math.round(root.scrollLeft); root.scrollLeft = 0; scrollTo(0, y0);
      if (side > 4) out.push(`the page scrolls sideways (${root.scrollWidth} px wide on a ${W} px screen)`);
      const tall = root.scrollHeight > H + 4 && !/hidden|clip/.test(getComputedStyle(root).overflowY + getComputedStyle(document.body).overflowY);
      for (const e of document.querySelectorAll('button,a[href],input,select,textarea,[role=button],[data-act]')) {
        if (e.disabled || e.closest('[inert],[aria-hidden=true],#__none' + (skip ? ',' + skip : '')) || (e.checkVisibility && !e.checkVisibility({ opacityProperty: true, visibilityProperty: true }))) continue;
        const b = e.getBoundingClientRect(); if (b.width < 6 || b.height < 6 || getComputedStyle(e).pointerEvents === 'none' || b.right < -1500 || b.bottom < -1500) continue;
        let sx = false, sy = tall, shut = false, wide = null;
        for (let p = e.parentElement; p && p !== document.documentElement; p = p.parentElement) {
          const c = getComputedStyle(p), q = p.getBoundingClientRect(); if (/auto|scroll/.test(c.overflowX) && p.scrollWidth > p.clientWidth + 1) { sx = true; if (/auto|scroll/.test(c.overflowY) && p.scrollWidth > p.clientWidth + 4 && b.right > Math.min(q.right, W) + 3) wide = p; } if (/auto|scroll/.test(c.overflowY) && p.scrollHeight > p.clientHeight + 1) sy = true;
          if (+c.opacity < 0.05 || (q.width < 2 && c.overflow === 'hidden') || (q.height < 2 && c.overflow === 'hidden')) shut = true;
        }
        if (shut) continue;
        if (wide) { out.push(`${wide.id ? '#' + wide.id : '.' + String(wide.className).split(' ')[0]} scrolls sideways: “${(e.innerText || e.getAttribute('aria-label') || '').trim().replace(/\s+/g, ' ').slice(0, 24)}” is past its edge`); continue; }
        const off = Math.max(sx ? 0 : Math.max(-b.left, b.right - W), sy ? 0 : Math.max(-b.top, b.bottom - H));
        if (off > 3) out.push(`${(e.id ? '#' + e.id : e.tagName.toLowerCase() + (e.className && typeof e.className === 'string' ? '.' + e.className.trim().split(/\s+/)[0] : ''))} “${(e.innerText || e.getAttribute('aria-label') || e.placeholder || '').trim().replace(/\s+/g, ' ').slice(0, 24)}” is ${Math.round(off)} px off the screen`);
      }
      return out;
    }, (this.spec.parked || []).join(','));
    f.forEach(x => this.bad(`${when}: ${x}`));
  }
}
export { moved, SIZES };
