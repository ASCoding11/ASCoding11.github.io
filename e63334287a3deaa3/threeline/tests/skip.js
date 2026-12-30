// One press of {jump} skips any scene and leaves a slide with what matters; whoever presses nothing sees all of it. Every scene has its slide, in both
// languages, it fits the window and stays up long enough to be read.   node tests/skip.js   (python3 -m http.server 8000 in the repo's root first)
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
(async () => {
  let bad = 0; const ok = (v, t) => { if (!v) bad++; console.log((v ? 'ok   ' : 'BAD  ') + t); };
  const src = fs.readdirSync(path.join(__dirname, '../js/levels')).map(f => fs.readFileSync(path.join(__dirname, '../js/levels', f), 'utf8')).join('\n'), used = new Set();
  for (const m of src.matchAll(/(?:K\.talk\(|'(?:jo|win|mum)', '\w+', )\[[^'\]]*(?:K\.tear[^']*)?'(c\d_[a-z])\d+'/g)) used.add(m[1]);
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] });
  for (const lang of ['en', 'es']) {
    const p = await (await b.newContext({ viewport: { width: 1280, height: 720 } })).newPage(), errs = []; p.on('pageerror', e => errs.push(e.message)); if (lang === 'es') await p.addInitScript(() => localStorage.setItem('lang:v1', 'es')); await p.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
    await p.goto(`http://127.0.0.1:${process.env.PORT || 8000}/e63334287a3deaa3/threeline/?test&ch=brawl&foe=hand&st=brick&q=low&hero=marlow`); await p.waitForFunction('window.TL&&TL.G.running&&TL.G.player', null, { timeout: 120000 });
    const r = await p.evaluate(() => {
      const G = TL.G, K = TL.Kit, dt = 1 / 60, out = {}, el = n => document.getElementById(n); TL.R.draw = d => TL.emit('drawn', d); let A = {}; const tick = () => { TL.In.fake = A; TL.In.update(dt); TL.Main.tick(dt); }; for (let i = 0; i < 30; i++) tick(); TL.stopScripts(); G.foes.slice().forEach(f => { f.gone = true; f.alive = false; });
      const say0 = TL.say; let said = [], fn = 0, back = null; TL.say = (i, o) => { said.push(i); return say0(i, o); };
      // a scene, with keys pressed at given moments: [seconds, action]. Until it is over
      const go = keys => { said = []; fn = 0; back = null; const o = { slide: 0, at: null, t: 0, text: '' }; TL.run(function* () { back = yield* K.talk(['c1_a1', 'c1_a3', .3, () => { fn++; }, 'c1_a4', 'c1_a5'], {}); }); let i = 0; for (; i < 60 * 60 && back === null; i++) { const s = i / 60; A = {}; keys.forEach(k => { if (s >= k[0] && s < k[0] + .1) A[k[1]] = 1; }); tick(); if (el('slide').classList.contains('on')) { o.slide += dt; if (o.at === null) { o.at = s; o.text = el('slide').innerText; } } if (el('skip').classList.contains('on')) o.hint = 1; } o.t = i / 60; A = {}; for (i = 0; i < 10; i++) tick(); return Object.assign(o, { said: said.join(' '), fn, back, cine: G.cine, left: el('slide').classList.contains('on') || el('skip').classList.contains('on') }); };
      out.whole = go([]); out.early = go([[.1, 'jump']]); out.skip = go([[1.2, 'jump']]); out.twice = go([[1.2, 'jump'], [2.4, 'jump']]); out.use = go([[1.2, 'use'], [2.4, 'use']]); out.click = go([[1.2, 'fire']]);
      // every slide: does it fit, is there time to read it
      out.fit = []; out.rec = Object.keys(TL.RECAPS); const st = document.createElement('style'); st.textContent = '*{transition:none!important}'; document.head.appendChild(st);
      out.rec.forEach(k => { const q = TL.RECAPS[k], it = K.slide(q); it.next(); const e = el('slide'), box = [...e.children].slice(0, 3).map(c => c.getBoundingClientRect()), len = parseFloat(e.children[4].style.animationDuration), n = TL.T(q[1]).length + TL.T(q[2]).length; if (box[0].top < 40 || box[2].bottom > innerHeight - 60 || box.some(x => x.left < 20 || x.right > innerWidth - 20)) out.fit.push(k + ' does not fit'); if (n / len > 21) out.fit.push(k + ' too quick: ' + (n / len).toFixed(0) + ' letters a second'); if (q.length !== 3) out.fit.push(k + ' is not a title and two lines'); TL.Hud.slide(null); });
      out.missing = Object.keys(TL.missing || {}).filter(k => !/^(Benny|Marlow|Tolly Crake|Halogen|Nell Quill|Ada Quill)$/.test(k)); return out;
    });
    const L = lang + ', '; if (process.env.SHOT) { await p.evaluate(() => { const G = TL.G; TL.Hud.bars(true); TL.Hud.slide(TL.RECAPS.c1_g, 9); }); await p.waitForTimeout(1500); await p.screenshot({ path: process.env.SHOT + '-' + lang + '.png' }); }
    ok(!errs.length, L + 'no faults in the page ' + errs.join(' | ')); ok(r.whole.said === 'c1_a1 c1_a3 c1_a4 c1_a5' && !r.whole.slide && !r.whole.back && r.whole.hint && r.whole.fn === 1, L + `nothing pressed: every line, no slide, and it says how to skip (${r.whole.t.toFixed(1)} s)`);
    ok(!r.early.back && !r.early.slide, L + 'a jump under way as the scene begins does not skip it');
    ok(r.skip.back && r.skip.at - 1.2 < .1 && r.skip.fn === 1 && r.skip.said === 'c1_a1', L + 'one press: the slide is there at once, no more talk, and what the scene does still happens'); ok(r.skip.slide > 4 && r.skip.slide < 14 && !r.skip.cine && !r.skip.left, L + `the slide goes by itself after ${r.skip.slide.toFixed(1)} s and the game goes on`);
    ok(r.twice.back && r.twice.slide < 1.4 && !r.twice.cine && !r.twice.left, L + `a second press goes on (${r.twice.t.toFixed(1)} s in all)`); ok(r.use.back && r.use.slide < 1.4, L + 'the use key does the same'); ok(!r.click.back && r.click.said === r.whole.said && r.click.t < r.whole.t - .5, L + 'a click goes on to the next line only');
    ok(!r.fit.length, L + 'every slide fits and can be read ' + r.fit.join(', ')); if (lang === 'es') ok(!r.missing.length, 'all of it is in Spanish ' + r.missing.join(' | ')); else { const no = [...used].filter(k => !r.rec.includes(k)), extra = r.rec.filter(k => !used.has(k)); ok(used.size > 20 && !no.length && !extra.length, `every scene has its slide (${used.size}) ${no.join(' ')} ${extra.length ? 'slides without a scene: ' + extra.join(' ') : ''}`); }
  }
  console.log(bad ? 'BAD: ' + bad : 'all ok'); await b.close(); process.exit(bad ? 1 : 0);
})();
