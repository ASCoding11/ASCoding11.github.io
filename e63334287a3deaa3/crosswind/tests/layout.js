#!/usr/bin/env node
/* Crosswind: layouts. Six sizes (two computer, two phone sideways, two phone upright), every screen, English and Spanish.
   Measured, not looked at: nothing overlapping, nothing off the screen, no sideways scroll, no cut-off words, and on phones text of 14 px
   or more and touch targets of 48 px or more.   node layout.js   (through slot.sh; SHOTS=dir saves one small picture for each size)
   Prints each different fault once with the places it was seen. */
const { open, check, done } = require('./lib.js'); const path = require('path');
const DESK = [[1366, 768], [1920, 1080]], PHONE = [[844, 390], [667, 375], [390, 844], [360, 640]];
const audit = phone => { const W = innerWidth, H = innerHeight, out = [], app = document.getElementById('app');
  const name = e => (e.id ? '#' + e.id : '') + (e.dataset && e.dataset.k ? '[' + e.dataset.k + ']' : '') + (typeof e.className === 'string' && e.className ? '.' + e.className.trim().split(/\s+/).join('.') : '') || e.tagName.toLowerCase();
  const scroller = e => { for (let p = e.parentElement; p && p !== document.body; p = p.parentElement) { const o = getComputedStyle(p); if (/auto|scroll/.test(o.overflowY + o.overflowX)) return p; } return null; };
  const box = e => { const r = e.getBoundingClientRect(); let b = { l: r.left, t: r.top, r: r.right, b: r.bottom, full: true }; for (let s = scroller(e); s; s = scroller(s)) { const q = s.getBoundingClientRect(); if (b.l < q.left - 1 || b.r > q.right + 1 || b.t < q.top - 1 || b.b > q.bottom + 1) b.full = false; b.l = Math.max(b.l, q.left); b.t = Math.max(b.t, q.top); b.r = Math.min(b.r, q.right); b.b = Math.min(b.b, q.bottom); } return b; };
  const seen = e => { if (!e.offsetParent && getComputedStyle(e).position !== 'fixed') return false; const o = getComputedStyle(e); if (o.visibility === 'hidden' || +o.opacity === 0) return false; const b = box(e); if (b.r - b.l < 2 || b.b - b.t < 2) return false;
    const x = Math.min(W - 1, Math.max(0, (b.l + b.r) / 2)), y = Math.min(H - 1, Math.max(0, (b.t + b.b) / 2)), hit = document.elementFromPoint(x, y); return !!hit && (hit === e || e.contains(hit) || hit.contains(e)); };
  if (document.scrollingElement.scrollWidth > W + 1) out.push('page scrolls sideways');
  const rot = document.getElementById('rotate'); if (rot && !rot.hidden) return { rotate: true, out, text: rot.textContent.trim(), font: parseFloat(getComputedStyle(rot).fontSize) };
  const ctl = [...app.querySelectorAll('button,input,select,a[href],.plate,.tc-zone,.tc-thr,.tc-rudder')].filter(seen).map(e => ({ e, b: box(e), n: name(e) }));
  for (const c of ctl) { const r = c.e.getBoundingClientRect(), sc = scroller(c.e);
    if (!sc && !/tc-zone/.test(c.n) && (r.left < -1 || r.top < -1 || r.right > W + 1 || r.bottom > H + 1)) out.push('off screen: ' + c.n + ' by ' + Math.round(Math.max(-r.left, -r.top, r.right - W, r.bottom - H)) + 'px');
    if (phone && c.b.full && !c.e.closest('#brlb-open,#brlb-ranked') /* the site's own Leaderboard bar, the same on every game */ && /^(BUTTON|INPUT|SELECT|A)$/.test(c.e.tagName) && (r.width < 47.5 || r.height < 47.5)) out.push('touch target under 48: ' + c.n + ' ' + Math.round(r.width) + 'x' + Math.round(r.height)); }
  for (let i = 0; i < ctl.length; i++) for (let j = i + 1; j < ctl.length; j++) { const a = ctl[i], b = ctl[j]; if (a.e.contains(b.e) || b.e.contains(a.e)) continue;
    const w = Math.min(a.b.r, b.b.r) - Math.max(a.b.l, b.b.l), h = Math.min(a.b.b, b.b.b) - Math.max(a.b.t, b.b.t); if (w > 1.5 && h > 1.5) out.push('overlap: ' + a.n + ' and ' + b.n + ' by ' + Math.round(w) + 'x' + Math.round(h)); }
  const tw = document.createTreeWalker(app, NodeFilter.SHOW_TEXT); const small = new Set(), cut = new Set();
  for (let n; (n = tw.nextNode());) { if (!n.nodeValue.trim()) continue; const e = n.parentElement; if (!e || e.closest('svg,#err,#rotate') || !seen(e)) continue; const o = getComputedStyle(e), fs = parseFloat(o.fontSize);
    if (phone && fs < 13.95) small.add(name(e) + ' ' + fs + 'px "' + n.nodeValue.trim().slice(0, 16) + '"');
    for (let p = e, k = 0; p && p !== app && k < 3; p = p.parentElement, k++) { const q = getComputedStyle(p); if (/hidden|clip/.test(q.overflowX) && p.scrollWidth > p.clientWidth + 1) { cut.add(name(p) + ' "' + p.textContent.trim().slice(0, 24) + '"'); break; } } }
  for (const s of small) out.push('text under 14 px: ' + s); for (const s of cut) out.push('words cut off: ' + s);
  for (const s of app.querySelectorAll('*')) { if (s.scrollWidth > s.clientWidth + 2 && /auto|scroll/.test(getComputedStyle(s).overflowX) && s.clientWidth > 0 && seen(s)) out.push('scrolls sideways: ' + name(s) + ' by ' + (s.scrollWidth - s.clientWidth)); }
  return { rotate: false, out }; };

(async () => {
  const faults = new Map(), note = (f, where) => { if (!faults.has(f)) faults.set(f, []); faults.get(f).push(where); }; let looked = 0, rotated = 0, rotateBad = [];
  async function run(w, sizes, phone, tag) { const p = w.page; await p.addScriptTag({ path: path.join(__dirname, 'pilot-page.js') });
    const at = async (screen, lang) => { for (const [W, H] of sizes) { await p.setViewportSize({ width: W, height: H }); await p.waitForTimeout(140); const r = await p.evaluate(audit, phone); looked++;
        const where = W + 'x' + H + ' ' + lang + ' ' + screen; if (r.rotate) { rotated++; const st = await p.evaluate(() => CW.state()); if (st === 'play' || r.font < 14 || !r.text) rotateBad.push(where + ' state ' + st + ' "' + r.text + '"'); }
        for (const f of r.out) note(f.replace(/ by \d+(x\d+)?(px)?$/, ''), where + (/( by .*)$/.exec(f) || ['', ''])[1]);
        if (process.env.SHOTS && lang === 'es' && /^(title|play primer)$/.test(screen)) await p.screenshot({ path: path.join(process.env.SHOTS, tag + '-' + W + 'x' + H + '-' + screen.replace(/ /g, '') + '.jpg'), type: 'jpeg', quality: 60 }); } };
    for (const lang of ['en', 'es']) { await p.evaluate(l => BackRoomLang.set(l), lang);
      for (const s of ['title', 'school', 'challenges', 'settings', 'logbook', 'controls']) { await p.evaluate(s => { if (CW.state() !== 'menu') CW.app.menu('title'); CW.menus.show(s); }, s); await at(s, lang); }
      await p.keyboard.press('Escape'); await p.evaluate(() => { const m = document.querySelector('.kb-modal,.keybinds,[class*=keybind]'); if (m && m.remove && !m.closest('#app')) 0; CW.menus.show('free'); }); await at('free aircraft', lang);
      for (const t of ['tab-place', 'tab-weather']) { await p.evaluate(t => { const b = document.querySelector('[data-k="' + t + '"]'); if (b) b.click(); }, t); await at('free ' + t, lang); }
      await p.evaluate(() => CW.menus.show('brief', { mode: 'lesson', id: 'takeoff' })); await at('brief lesson', lang);
      await p.evaluate(() => CW.menus.show('brief', { mode: 'challenge', id: 'gale' })); await at('brief challenge', lang);
      for (const craft of ['primer', 'tussock', 'isobar']) { await p.setViewportSize({ width: sizes[0][0], height: sizes[0][1] });
        await p.evaluate(async c => { CW.test.freeze(true); await CW.test.start({ mode: 'free', craft: c, field: c === 'isobar' ? 'merrin' : 'alder', start: 'final', assist: 'easy' }); CW.test.step(1); CW.test.render(); }, craft); await at('play ' + craft, lang);
        if (craft === 'primer') { await p.setViewportSize({ width: sizes[0][0], height: sizes[0][1] }); await p.evaluate(() => { if (CW.state() === 'paused') CW.app.resume(); CW.test.camera('chase'); CW.test.step(0.2); CW.test.render(); }); await at('play chase', lang);
          await p.evaluate(() => { if (CW.state() === 'play') CW.app.pause(); }); await at('pause', lang); await p.evaluate(() => CW.menus.show('map')); await at('map', lang); } }
      await p.setViewportSize({ width: sizes[0][0], height: sizes[0][1] });
      await p.evaluate(async () => { await PILOT.begin({ mode: 'lesson', id: 'landing', assist: 'easy' }, 'idle'); let s; do s = PILOT.advance(30); while (s.state === 'play' && s.t < 700); await PILOT.begin({ mode: 'lesson', id: 'takeoff', assist: 'easy' }, 'good'); PILOT.advance(8); CW.test.render(); }); await at('lesson step', lang);
      await p.evaluate(async () => { await PILOT.begin({ mode: 'lesson', id: 'landing', assist: 'easy' }, 'good'); let s; do s = PILOT.advance(30); while (s.state === 'play' && s.t < 700); CW.test.render(); }); await at('report', lang);
      await p.evaluate(() => CW.app.menu('title')); }
    check(w.page.bad.length === 0, tag + ': clean console', w.page.bad.slice(0, 4).join(' | ')); }
  const a = await open({ context: { reducedMotion: 'reduce' } }), b = await open({ browser: a.browser, context: { reducedMotion: 'reduce', viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 } });
  await Promise.all([run(a, DESK, false, 'desk'), run(b, PHONE, true, 'phone')]); await a.browser.close();
  const kinds = {}; for (const [f, where] of faults) { const k = f.split(':')[0]; kinds[k] = (kinds[k] || 0) + 1; console.log('FAULT ' + f + '   <- ' + where.length + ' places, e.g. ' + where.slice(0, 3).join('; ')); }
  for (const k of ['overlap', 'off screen', 'touch target under 48', 'text under 14 px', 'words cut off', 'scrolls sideways', 'page scrolls sideways']) check(!kinds[k], 'no ' + k, kinds[k] ? kinds[k] + ' different' : undefined);
  check(rotateBad.length === 0, 'phone upright in a flight: prompt shown, game paused, readable', rotateBad.slice(0, 3).join('; ') || rotated + ' times');
  console.log(looked + ' screen and size pairs measured'); done('layout');
})();
