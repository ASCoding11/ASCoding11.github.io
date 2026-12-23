/* Spanish check: BASE=... node tests/es-check.js   (exit 1 on any failure). About 40 s.
   1. every string in the game's code that reaches the player has a Spanish entry in js/es.js, with the same {parts}
   2. played in Spanish, nothing asks lang.js for words it does not have, and no button or panel is cut off on a small phone */
const fs = require('fs'), path = require('path'), { open } = require('./bot.js');
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const SAME = ['Grand Burglary', 'Grand', 'Burglary', 'Odell', 'Nell', 'Dov', 'Pip', 'Marlow', 'Drayman', 'Loadstar', 'Skimmer', 'Harbor Patrol cruiser'];        // names; the last is never shown
const JS = path.join(__dirname, '../js'), files = []; (function walk(d) { fs.readdirSync(d).forEach((f) => { const q = path.join(d, f); if (fs.statSync(q).isDirectory()) walk(q); else if (f.endsWith('.js') && f !== 'es.js') files.push(q); }); })(JS);
const dict = {}; new Function('window', 'BackRoomLang', fs.readFileSync(path.join(JS, 'es.js'), 'utf8'))({ BackRoomLang: 1 }, { add: (d) => Object.assign(dict, d) });
const Q = "('(?:[^'\\\\\\n]|\\\\.)*'|\"(?:[^\"\\\\\\n]|\\\\.)*\")", PATTERNS = ['\\bT\\(', '\\b(?:title|brief|giver|keys|touch|name|tip|gate|picking|take|taking|got|bring|clear): ', "\\b(?:toast|hint|banner|objective|btn|fail)\\((?:'\\w+', )?", "\\bsay\\('\\w+', ", '\\?\\s*', ':\\s*'].map((p) => new RegExp(p + Q, 'g'));
const words = new Map();
files.forEach((f) => { const t = fs.readFileSync(f, 'utf8').replace(/\/\*[\s\S]*?\*\//g, ''); PATTERNS.forEach((re) => { let m; while ((m = re.exec(t))) { let s; try { s = (0, eval)(m[1]); } catch (e) { continue; } if (/^[A-Z{]/.test(s) && /[a-z]{2}|^[A-Z]{4,}$/.test(s) && !SAME.includes(s)) words.set(s, path.basename(f)); } }); });
const missing = [...words.keys()].filter((s) => !(s in dict)); ok(words.size > 250, words.size + ' strings found in the code'); ok(!missing.length, 'every one has Spanish' + (missing.length ? ': ' + JSON.stringify(missing) : ''));
const parts = (s) => (s.match(/\{\w+\}/g) || []).sort().join(), bad = Object.keys(dict).filter((k) => parts(k) !== parts(dict[k])); ok(!bad.length, 'the {parts} match ' + JSON.stringify(bad));
(async () => {
  let b = null;
  for (const phone of [false, true]) {
    const o = await open({ browser: b, w: phone ? 667 : 1100, h: phone ? 320 : 640, touch: phone, mobile: phone, save: { v: 1, settings: {}, cash: 900, missions: ['borrowed-time', 'lunch-rush', 'slow-tail', 'wedding-cake'].reduce((m, k) => { m[k] = { done: true, best: 90 }; return m; }, {}) } }); b = o.b; const p = o.p;
    await p.evaluate(() => { localStorage.setItem('lang:v1', 'es'); }); await p.addInitScript(() => { window.__miss = {}; let L; Object.defineProperty(window, 'BackRoomLang', { configurable: true, get: () => L, set: (v) => { const t = v.t; v.t = (en, vars) => { const r = t(en, vars); window.__asked = (window.__asked || 0) + 1; if (window.__log1) window.__log1(en, r); return r; }; L = v; } }); window.__say = []; window.__log1 = (en, r) => { window.__say.push([en, r]); }; });
    await p.reload(); await p.waitForFunction('window.__ready');
    const r = await p.evaluate(() => {
      const cut = [], look = (name) => { document.querySelectorAll('#app .btn, #app .tb, #app .seg-b, #app h2, #app .obj, #app .plate').forEach((e) => { const q = e.getBoundingClientRect(); if (!q.width || !q.height || getComputedStyle(e).visibility === 'hidden') return; const face = e.querySelector('.face, span') || e; const cs = getComputedStyle(face); if (face.scrollWidth > face.clientWidth + 2 && cs.display !== 'inline' && cs.textOverflow !== 'ellipsis') cut.push(name + ': ' + e.textContent.slice(0, 40)); if (q.left < -1 || q.right > innerWidth + 1) cut.push(name + ' off the side: ' + e.textContent.slice(0, 40)); });
        const bx = [...document.querySelectorAll('#hud [data-box], #touch [data-box]')].map((e) => [e.getAttribute('data-box'), e.getBoundingClientRect(), getComputedStyle(e)]).filter((q) => SW.state === 'play' && q[1].width && q[2].visibility !== 'hidden' && +q[2].opacity > 0.1);
        bx.forEach((a, i) => bx.slice(i + 1).forEach((c) => { if (Math.min(a[1].right, c[1].right) - Math.max(a[1].left, c[1].left) > 1 && Math.min(a[1].bottom, c[1].bottom) - Math.max(a[1].top, c[1].top) > 1) cut.push(name + ': ' + a[0] + ' over ' + c[0]); })); };
      const click = (s) => { const e = document.querySelector(s); if (e) e.click(); __sw.step(1); }, T = document.querySelector('.scr-title') || document.querySelector('#screens');
      SW.R.draw = () => {}; const title = T.innerText.replace(/\s+/g, ' '); look('title'); __sw.start(); __sw.step(30); look('playing');
      SW.mission.list.forEach((d) => { if (d.repeat ? SW.mission.start(d.id) : (SW.save.missions[d.id] = SW.save.missions[d.id] || { done: true, best: 80 }, SW.mission.replay(d.id))) { __sw.step(200); look(d.id); SW.mission.fail('x'); __sw.step(40); } });
      SW.heat.add(1); __sw.step(120); look('heat'); SW.heat.clear(); __sw.step(5); SW.game.pause(); __sw.step(1); look('pause'); const pause = document.querySelector('.scr-pause').innerText.replace(/\s+/g, ' ');
      ['howto', 'settings', 'jobs'].forEach((k) => { click('.scr-pause [data-act=' + k + ']'); look(k); click('.scr-' + k + ' [data-act=back]'); }); SW.game.resume(); SW.garage.open(); __sw.step(1); look('garage'); document.querySelectorAll('.scr-garage [data-slot]').forEach((e, i) => { document.querySelectorAll('.scr-garage [data-slot]')[i].click(); look('garage ' + i); });
      const seen = {}; window.__say.forEach((q) => { if (q[0] === q[1]) seen[q[0]] = 1; }); return { title, pause, cut: [...new Set(cut)], same: Object.keys(seen), asked: window.__say.length, errors: SW.errors, lang: document.documentElement.lang };
    });
    const w = phone ? 'phone' : 'computer'; ok(r.lang === 'es' && /jugar|continuar/i.test(r.title) && /En pausa/i.test(r.pause), w + ': the title and the menus are in Spanish'); const es = new Set(Object.values(dict));
    const left = r.same.filter((s) => /[A-Za-z]{2}/.test(s) && !es.has(s) && !SAME.includes(s) && s !== 'x' && ![...es].some((e) => e.includes('{') && new RegExp('^' + e.replace(/[.*+?^$()|[\]\\]/g, '\\$&').replace(/\{\w+\}/g, '.+') + '$').test(s))); ok(!left.length, w + ': ' + r.asked + ' words asked for, none without Spanish ' + JSON.stringify(left));
    ok(!r.cut.length, w + ': nothing cut off, off the screen or on top of anything else ' + JSON.stringify(r.cut)); ok(!r.errors.length && !p.errs.length, w + ': no errors ' + JSON.stringify(r.errors.concat(p.errs))); await o.ctx.close();
  }
  await b.close(); console.log(fails ? 'FAILED: ' + fails : 'all Spanish checks passed'); process.exit(fails ? 1 : 0);
})();
