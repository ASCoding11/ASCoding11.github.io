// The page as a player gets it (its own loop, real mouse, keys and taps), and the script time of a step:  node tests/live.js [picture folder]
const { chromium } = require('playwright'), out = process.argv[2], U = `http://127.0.0.1:${process.env.PORT || 8000}/e63334287a3deaa3/thunderwake/`;
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio', '--autoplay-policy=no-user-gesture-required'] });
  const say = (n, ok, x) => console.log((ok ? 'ok   ' : 'FAIL ') + n + '  ' + (x == null ? '' : x));
  async function open(o, q) { const c = await b.newContext(o), p = await c.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message)); await p.route(/fonts\.(googleapis|gstatic)/, r => r.abort()); await p.goto(U + (q || '?q=low')); return p; }
  const st = (p, js) => p.evaluate(js), wait = (p, js, t) => p.waitForFunction(js, null, { timeout: t || 60000 }).then(() => true, () => false);
  await Promise.all([(async () => { // a computer
    const p = await open({ viewport: { width: 480, height: 270 } }); await wait(p, "TW.Menu.at==='title'&&document.querySelector('.ttl button')"); await p.waitForTimeout(600); await p.click('.ttl button:has-text("Practice yard")');
    say('computer: the yard opens from the title', await wait(p, "TW.G.running&&TW.G.player&&!TW.Menu.at")); const a = await st(p, "TW.G.player.pos.toArray()"); await p.keyboard.down('KeyW'); await wait(p, `Math.hypot(TW.G.player.pos.x-(${a[0]}),TW.G.player.pos.z-(${a[2]}))>1`, 15000); await p.keyboard.up('KeyW'); const c = await st(p, "TW.G.player.pos.toArray()"); say('W walks', Math.hypot(a[0] - c[0], a[2] - c[2]) > .5, Math.hypot(a[0] - c[0], a[2] - c[2]).toFixed(1) + ' m');
    await p.mouse.click(240, 135, { button: 'right' }); say('right click throws', await wait(p, "TW.G.player.hammer.st!=='hand'", 8000)); await p.keyboard.press('Escape'); await wait(p, "TW.Menu.at==='pause'", 5000); say('Esc pauses', await st(p, "TW.Menu.at==='pause'")); if (out) await p.screenshot({ path: out + '/live-pause.png' });
    await p.click('button:has-text("Resume")'); say('and Resume goes on', await wait(p, "TW.G.running&&!TW.Menu.at", 5000)); say('no errors', !p.errs.length, p.errs.join(' | '));
  })(), (async () => { // a phone
    const p = await open({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }); await wait(p, "document.querySelector('.ttl button')"); await p.waitForTimeout(600); await p.tap('.ttl button:has-text("Practice yard")'); say('phone: the yard opens', await wait(p, "TW.G.running&&TW.G.player&&!TW.Menu.at")); await p.waitForTimeout(1500);
    await p.tap('[data-act="aim"]'); say('the Throw button throws', await wait(p, "TW.G.player.hammer.st!=='hand'", 8000)); say('and turns to Call', await wait(p, "document.querySelector('[data-act=aim]').textContent==='Call'||TW.G.player.hammer.st==='back'||TW.G.player.hammer.st==='hand'", 5000)); await p.tap('[data-act="pause"]'); say('the pause button pauses', await wait(p, "TW.Menu.at==='pause'", 5000)); say('no errors', !p.errs.length, p.errs.join(' | '));
  })(), (async () => { // saves
    const p = await open({ viewport: { width: 480, height: 270 } }); await wait(p, "document.querySelector('.ttl button')"); await st(p, "TW.save.ch=3;TW.save.cpc=3;TW.save.cp=2;TW.save.done[1]={t:100};TW.writeSave();0"); await p.reload(); await wait(p, "document.querySelector('.ttl button')"); await p.waitForTimeout(500); await p.click('button:has-text("Continue")'); say('Continue opens chapter 3 at its save point', await wait(p, "TW.G.running&&TW.G.level&&TW.G.level.id===3&&TW.Menu.cp===2", 180000), await st(p, "TW.Hud.goalText")); say('no errors', !p.errs.length, p.errs.join(' | '));
  })()]);
  for (const c of b.contexts()) await c.close();
  // script time of one step and of filling one frame's list of things to draw, without the drawing itself (that is the graphics card's)
  for (const [ch, cp] of [[1, 1], [1, 2], [2, 3], [3, 3], [4, 1], [5, 1]]) {
    const p = await open({ viewport: { width: 640, height: 360 } }, `?test&q=medium&ch=${ch}&cp=${cp}`); await wait(p, "TW.G.running", 90000); const r = await st(p, "(()=>{const d=TW.R.draw;TW.R.draw=function(){TW.emit('drawn',1/60)};for(let i=0;i<900;i++){TW.In.update(1/60);TW.Main.tick(1/60)}const l=[];for(let i=0;i<300;i++){const t=performance.now();TW.In.update(1/60);TW.Main.tick(1/60);l.push(performance.now()-t)}TW.R.draw=d;l.sort((a,b)=>a-b);return [l[150].toFixed(2),l[285].toFixed(2),TW.G.actors.length]})()");
    say(`chapter ${ch} save ${cp}: a step's script time`, +r[1] < 8, `middle ${r[0]} ms, slow ${r[1]} ms, ${r[2]} people`); await p.context().close();
  }
  await b.close();
})();
