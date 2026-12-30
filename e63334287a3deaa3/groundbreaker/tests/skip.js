/*
 * One press ends a scene and leaves what matters on a slide; the next press goes on, and the game is where it would have been. Every scene of every chapter:
 * node tests/skip.js [chapter]   (serve the repo's root on 8000 first)
 */
const { chromium } = require('playwright'), bot = require('./bot.js'), only = +process.argv[2] || 0, PORT = process.env.PORT || 8000;
let bad = 0; const ok = (s, w) => { console.log((s ? 'ok   ' : 'BAD  ') + w); if (!s) bad++; };
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] });
  async function open(qs) {
    const p = await (await b.newContext({ viewport: { width: 640, height: 360 } })).newPage(); p.on('pageerror', e => ok(false, 'fault: ' + e.message)); await p.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
    await p.goto(`http://127.0.0.1:${PORT}/e63334287a3deaa3/groundbreaker/?test&q=low&` + qs); await p.waitForFunction('GB.G.running', null, { timeout: 60000 }); await p.evaluate(b => { window.AutoRes && AutoRes.off(); GB.R.draw = dt => GB.emit('drawn', dt); (0, eval)(b);
      window.step = (n, f) => { for (let i = 0; i < n; i++) { if (f) f(i); GB.In.update(1 / 60); GB.Main.tick(1 / 60); if (window.each) each(); } }; window.press = (a, n) => { GB.In.fake = { [a || 'jump']: 1 }; step(n || 3); GB.In.fake = null; step(3); }; }, bot({ watch: 1 })); return p;
  }
  // ---------------------------------------------------------------- the first scene of chapter 3, by hand
  if (!only) {
    const p = await open('ch=3&cp=0'), r = await p.evaluate(() => {
      const G = GB.G, S = GB.Stage, on = q => document.querySelector(q).classList.contains('on'), o = {}, look = () => ({ slide: !!G.slide, skipping: !!G.skipping, cine: !!G.cine });
      GB.In.fake = { jump: 1 }; step(60); o.held = look(); GB.In.fake = null; step(5); { const e = document.querySelector('#skip'), q = e.getBoundingClientRect(); document.querySelectorAll('#hud *').forEach(x => { x.style.pointerEvents = 'auto'; x.style.transition = 'none'; }); const top = document.elementsFromPoint(q.left + q.width / 2, q.top + q.height / 2).filter(x => x.closest('#hud'))[0]; o.top = top && (top.id || top.tagName); o.hint = on('#skip') && /Skip/.test(e.textContent) && (top === e || e.contains(top)); }
      press('fire'); o.fire = look(); press('jump'); o.one = look(); const e = document.querySelector('#slide'); o.words = on('#slide') && [e.children[0], e.children[1], e.children[2]].map(x => x.textContent).join('|') === GB.RECAPS.c3a.join('|'); const t0 = G.time; step(60); o.still = G.time === t0; o.quiet = !GB.talking;
      press('jump'); const t1 = G.time; let n = 0; while (G.cine && n++ < 200) step(1); o.frames = n; o.after = look(); o.gone = !on('#slide') && !on('#skip'); o.free = !G.player.frozen; o.part = G.level.part; return o; });
    ok(!r.held.slide && !r.held.skipping, 'a jump already held when a scene begins does not skip it'); ok(r.hint, 'the corner says how to skip, and nothing lies over it' + (r.hint ? '' : ': ' + r.top)); ok(r.fire.cine && !r.fire.slide, 'fire goes on to the next line and leaves the scene running');
    ok(r.one.slide && r.one.cine && r.words, 'one press leaves the title and both lines on a slide'); ok(r.still && r.quiet, 'the world waits behind it, and nobody talks'); ok(!r.after.slide && !r.after.skipping && !r.after.cine && r.gone && r.free, 'the next press ends the scene: he can move (' + r.frames + ' pictures)');
    const w = await p.evaluate(() => { const G = GB.G; GB.Stage.begin('c3b'); step(60); press('jump'); const a = !!G.slide, len = G.slide && G.slide.len; step(Math.ceil((len || 0) * 60) + 30); const b = !G.slide || !G.slide.hold; GB.Stage.end(); step(3); return [a, b, len, !G.slide && !G.skipping]; });
    ok(w[0] && w[1] && w[2] > 5 && w[2] < 16, 'a slide goes on by itself after ' + (w[2] || 0).toFixed(1) + ' s'); ok(w[3], 'nothing of it is left'); await p.close();
    // a front page can be put away
    const q = await open('ch=1&cp=0'), s = await q.evaluate(() => { step(20); press('jump'); const a = GB.G.player.frozen; step(60); const h = document.querySelector('#skip').textContent; press('jump'); step(6); return [a, h, GB.G.player.frozen]; });
    ok(s[0] && /Go on/.test(s[1]) && !s[2], 'a front page can be put away, but not by accident'); await q.close();
  }
  // ---------------------------------------------------------------- every scene there is, skipped as soon as it can be, by the bot that plays the rest
  for (let c = 1; c <= 5; c++) { if (only && c !== only) continue;
    const p = await open('ch=' + c + '&cp=0&dbgbot'), r = await p.evaluate(async c => {
      const G = GB.G, S = GB.Stage, seen = [], slow = []; let n = 0, was = null, wait = 0, long = 0, scene = 0, scenes = 0; const rec = GB.Hud.slide; GB.Hud.slide = (r, l) => { if (r && r[0]) { const k = Object.keys(GB.RECAPS).find(k => GB.RECAPS[k] === r); seen.push(k); } rec(r, l); };
      const T = Date.now(); while (n < 60 * 1500 && GB.Menu.at !== 'end' && Date.now() - T < 280000) {
        const P = G.player; if (GB.Menu.at === 'fail' || GB.Menu.at === 'over') return { fail: GB.Menu.at, part: G.level.part, seen }; if (P) { P.hp = Math.max(P.hp, P.hpMax * (c === 3 && G.level.part === 3 ? 0 : .7)); }
        window.__bot(1 / 60); if (wait > 0) { wait--; GB.In.fake = null; } else if (S.canSkip() || G.slide && G.slide.hold && G.slide.t > .5 || GB.Hud.reading()) { GB.In.fake = { jump: 1 }; wait = 6; }
        if (G.skipping) { long++; if (long > 400) return { stuck: 'part ' + G.level.part, seen }; } else { if (long > 90) slow.push([seen[seen.length - 1], long]); long = 0; }
        GB.In.update(1 / 60); GB.Main.tick(1 / 60); n++; if (n % 600 === 0) await new Promise(r => setTimeout(r)); }
      return { at: GB.Menu.at, part: G.level && G.level.part, seen, slow, left: { slide: !!G.slide, skipping: !!G.skipping }, min: (n / 3600).toFixed(1), want: Object.keys(GB.RECAPS).filter(k => k[1] == c) }; }, c);
    ok(r.at === 'end', 'chapter ' + c + ' ends with every scene skipped' + (r.at === 'end' ? ' (' + r.min + ' min)' : ': ' + JSON.stringify(r))); if (r.at === 'end') { ok(r.want.every(k => r.seen.includes(k)), 'every recap was shown: ' + r.seen.length + ' of ' + r.want.length + (r.want.filter(k => !r.seen.includes(k)).map(k => ', not ' + k).join(''))); ok(!r.left.slide && !r.left.skipping, 'and none is left standing'); if (r.slow.length) console.log('     slow to run through: ' + JSON.stringify(r.slow)); }
    await p.close(); }
  await b.close(); console.log(bad ? bad + ' to fix' : 'a scene can be skipped, and what matters stays'); process.exit(bad ? 1 : 0);
})();
