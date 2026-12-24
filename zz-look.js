// how light the sea is: ?t=look&gl=real&p=q0&ids=dawnstrike,blackwater&w=844&h=390&touch=1  (p: the quality)
const ql = (Q.get('p') || 'q0').split(',')[0].slice(1), w = +(Q.get('w') || 640), h = +(Q.get('h') || 360), touch = !!Q.get('touch');
const c = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: touch, isMobile: touch });
await c.addInitScript(() => { localStorage.setItem('ironwing:preview', '1'); localStorage.setItem('ironwing:terms', '1'); });
const p = await c.newPage(); p.on('pageerror', e => log('pageerror', e)); p.on('console', m => { if (m.type() !== 'log') log(m.type(), m.text().slice(0, 300)); });
await p.goto('/e63334287a3deaa3/ironwing/?q=' + ql + '&test&unlock&nocine'); await p.waitForFunction(() => window.IW && IW.state && IW.state() === 'menu'); await p.evaluate(() => { __IW__.pauseLoop(true); });
log('renderer', await p.evaluate(() => { const g = IW.world.renderer.getContext(), e = g.getExtension('WEBGL_debug_renderer_info'); return e ? g.getParameter(e.UNMASKED_RENDERER_WEBGL) : 'none'; }));
const see = () => p.evaluate(() => { const v = document.getElementById('view'), c = document.createElement('canvas'); c.width = 32; c.height = 32; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(v, 0, 0, 32, 32); const d = g.getImageData(0, 0, 32, 32).data, row = y => { let s = [0, 0, 0]; for (let x = 0; x < 32; x++) for (let k = 0; k < 3; k++) s[k] += d[(y * 32 + x) * 4 + k]; return s.map(q => Math.round(q / 32)).join('/'); }; return [2, 10, 18, 22, 26, 30].map(row); });
const view = (await p.evaluate(() => 0), async (n) => p.evaluate(n => { let t; for (let i = 0; i < n; i++) { __IW__.step(2); __IW__.render(1 / 30); } const v = document.getElementById('view'), c = document.createElement('canvas'); c.width = 32; c.height = 32; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(v, 0, 0, 32, 32); const d = g.getImageData(0, 0, 32, 32).data, row = y => { let s = [0, 0, 0]; for (let x = 0; x < 32; x++) for (let k = 0; k < 3; k++) s[k] += d[(y * 32 + x) * 4 + k]; return s.map(q => Math.round(q / 32)).join('/'); }; return [2, 10, 18, 22, 26, 30].map(row); }, n));
for (const id of (Q.get('ids') || 'school,dawnstrike,atoll,longreach,fleetshield,reefraid,blackwater,thunderhead,narrows,lastlight').split(',')) {
  await p.evaluate(id => { IW.save.diff = 1; return __IW__.start(id, 0); }, id); await p.waitForFunction(() => IW.state() === 'play');
  const o = [id, 'first', (await view(1)).join(' '), '| 5th', (await view(4)).join(' ')];
  await p.evaluate(() => { __IW__.god(true); __IW__.teleport(-3000, 500, -3000, 0.3, -0.12, 1, 120); }); o.push('| flying', (await view(12)).join(' ')); log(o.join(' '));
  if (Q.get('hold')) { document.body.appendChild(p.c.f); await sleep(+Q.get('hold') * 1000); }
}
if (Q.get('keep')) { log('HOLDING'); await p.evaluate(() => __IW__.pauseLoop(false)); await sleep(600000); }
