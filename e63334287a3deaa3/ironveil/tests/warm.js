/* WWII: Frontline: every shader is built behind the loading screen, so nothing in a fight stops the picture while one is made. A mission is started and a small
   fight played by hand (soldiers of each kind, a grenadier's arm up, your own grenade, both guns, aiming, the rifle butt, a blast, the wounded, the dead and
   what they drop), and no shader may be new after the mission's start. Then a man in every loadout is shot: the table of his
   triangles that a wound needs must be there already. Q=high or medium for the other presets.
     BASE=http://localhost:8765 node e63334287a3deaa3/ironveil/tests/warm.js [mission ...] */
const { chromium } = require('playwright');
const HOME = (process.env.BASE || 'http://localhost:8765') + '/e63334287a3deaa3/ironveil/?unlock&nocine&q=' + (process.env.Q || 'low') + '&m=';
const ALL = ['nightdrop', 'bridge', 'railyard', 'battery', 'crossroads', 'chateau', 'radiomast', 'clocktower'], want = process.argv.slice(2);
let failed = 0; const check = (ok, s, x) => { if (!ok) failed++; console.log((ok ? '  ok   ' : '  FAIL ') + s + (ok || x === undefined ? '' : ': ' + JSON.stringify(x))); };
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--no-sandbox'] });
  for (const id of want.length ? want : ALL) {
    const ctx = await browser.newContext({ viewport: { width: 400, height: 220 }, hasTouch: true, isMobile: true }), p = await ctx.newPage(), errs = []; p.setDefaultTimeout(300000); p.on('pageerror', (e) => errs.push(String(e.stack || e).slice(0, 300)));
    await p.addInitScript(() => { sessionStorage.setItem('ironveil:preview', '1'); localStorage.setItem('ironveil:terms', '1'); }); await p.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
    await p.goto(HOME + id); await p.waitForFunction(() => window.__ready); await p.evaluate(() => { window.requestAnimationFrame = () => 0; __mo.deploy(false); }); await p.waitForFunction(() => /intro|play/.test(MO.mission.state));
    const r = await p.evaluate(() => {
      const R = MO.R, I = MO.input, P = MO.player, pr = R.renderer.info.programs, seen = new Set(pr.map((q) => q.id)), late = [], n = pr.length; let men = 0; P.god = true;
      // what a new shader was for: the first thing in the scene drawn with it
      const who = (q) => { let w = ''; R.scene.traverse((o) => { for (const m of w ? [] : [].concat(o.material || [])) { const x = R.renderer.properties.get(m); if (x && x.programs && [...x.programs.values()].includes(q)) { const c = []; for (let u = o; u && u !== R.scene; u = u.parent) c.push(u.name || u.type); w = c.join(' < '); } } }); return w || 'a shadow'; };
      const draw = (what) => { R.render(MO.time, 0.016); for (const q of pr) if (!seen.has(q.id)) { seen.add(q.id); late.push(what + ': ' + q.type + ', ' + who(q)); } };
      const press = (k) => { I[k] = true; __mo.step(1); I[k] = false; };
      const cut = MO.wounds.made(), hurt = []; const bare = () => MO.squad.list.filter((s) => s.bands && !s.bands.every((m) => MO.wounds.made(m.geometry))).length, first = MO.squad.list.length; if (bare()) hurt.push(bare() + ' squadmates at the start'); __mo.step(60); draw('the start');
      for (let i = 0; i < 10; i++) { const x = P.pos.x - Math.sin(P.yaw) * 6, z = P.pos.z - Math.cos(P.yaw) * 6, s = MO.enemies.spawn(['r', 's'][i % 2], x, z, {}); men++; draw('a man comes in');
        if (i === 2 || i === 5) { s.windT = MO.time + 5; for (let k = 0; k < 8; k++) MO.jobs.posed(s); draw('a grenade held up'); s.windT = 0; }
        if (i === 3) { press('nadeP'); for (let k = 0; k < 12; k++) { __mo.step(15); draw('your grenade'); } }
        if (i === 4) { press('swapP'); __mo.step(40); draw('the other gun'); I.aim = true; __mo.step(25); draw('aiming'); I.fire = true; __mo.step(8); draw('firing'); I.fire = I.aim = false; }
        if (i === 6) { press('meleeP'); __mo.step(10); draw('the rifle butt'); } if (i === 8) { MO.fx.explosion(x, 0, z, 1); draw('a blast'); __mo.step(10); draw('its smoke'); }
        if (s.alive) s.hit(i % 3 ? 9999 : 20, i % 2 === 0, 1, 0); __mo.step(6); draw('a man hit'); if (s.alive) s.hit(9999, false, 0, 1); __mo.step(20); draw('a man falling'); __mo.step(150); draw('a man down'); }
      for (const kind of ['r', 's']) for (let ki = 0; ki < MO.gear.KITS[kind].length; ki++) { MO.gear.force = { [kind]: ki }; const s = MO.enemies.spawn(kind, P.pos.x - Math.sin(P.yaw) * 6, P.pos.z - Math.cos(P.yaw) * 6, {}), was = MO.wounds.made(); __mo.step(2); s.hp = 1e6;
        s.hit(20, false, 0, -1, false, { x: s.x, y: s.y + 1.2, z: s.z, dy: 0, zone: 'chest' }); __mo.step(1); if (!s.wd || !s.wd.mesh) hurt.push(kind + ki + ' shows no wound'); else if (MO.wounds.made() > was) hurt.push(kind + ki); s.remove(); MO.enemies.list.splice(MO.enemies.list.indexOf(s), 1); } MO.gear.force = null;
      const mates = MO.squad.list.filter((s) => s.bands && s.group), before = MO.wounds.made(); if (bare()) hurt.push(bare() + ' squadmates later on'); for (const s of mates) MO.wounds.struck(s, 20, false, 0, -1, { x: s.x, y: s.y + 1.2, z: s.z, dy: 0 }, 'chest'); __mo.step(1); if (MO.wounds.made() > before) hurt.push('a squadmate');
      return { cut: cut, hurt: hurt, n: n, mates: first + ' then ' + mates.length, late: late, men: men, errors: MO.errors }; });
    check(!r.late.length && r.men === 10, id + ': ' + r.n + ' shaders, all there before the fight', r.late); check(r.cut > 0 && !r.hurt.length, id + ': a first hit on any loadout finds what it needs (' + r.cut + ' parts ready, ' + r.mates + ' squadmates)', r.hurt); check(!errs.length && !r.errors.length, id + ': no errors', errs.concat(r.errors)); await ctx.close(); }
  await browser.close(); console.log(failed ? failed + ' failed' : 'all passed'); process.exit(failed ? 1 : 0);
})().catch((e) => { console.log(e); process.exit(1); });
