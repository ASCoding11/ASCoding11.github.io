// The camera: never inside a wall, never looking into or through one, never lost, never filled by the hero's own head.
//   node tests/camera.js [chapters, e.g. 1,2,5] [walls|bot]        PORT=... for another copy of the site
// walls: the hero is stood with their back, side and face to buildings of the chapter's city, on the ground, on roofs, on the walls and in the air, and the view is swung all the way round.
// bot: a bot plays the chapter, really swinging, and every drawn frame outside a scene is checked. It plays by chance, so a few frames in ten thousand are allowed (a corner passed at full speed).
const { chromium } = require('playwright'), bot = (process.env.FLY = 1, require('./story.js').filter(s => s.do && !/Audio/.test(s.do)).map(s => s.do)), CH = (process.argv[2] || '1,2,3,4,5').split(','), ONLY = process.argv[3], NS = 'TL', DIR = 'threeline';
// the most frames in ten thousand that may be wrong
const MAY = { 'inside a wall': 5, 'looks into a wall': 25, 'a wall between': 60, 'a head fills it': 40, 'the hero is out of it': 140 }, SWING = { 'inside a wall': 0, 'looks into a wall': 30, 'a wall between': 60, 'a head fills it': 30, 'the hero is out of it': 300 };
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] }); let bad = 0;
  const one = async (ch, kind) => {
    const ctx = await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true }), p = await ctx.newPage(); p.on('pageerror', e => { bad++; console.log('BAD  a fault on the page: ' + e.message.slice(0, 200)); }); await p.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
    await p.goto(`http://127.0.0.1:${process.env.PORT || 8000}/e63334287a3deaa3/${DIR}/?test&ch=${ch}&q=low`, { waitUntil: 'load' }); await p.waitForFunction(`window.${NS}&&${NS}.G&&${NS}.G.running`, null, { timeout: 90000 }); await p.evaluate(() => { window.AutoRes && AutoRes.off(); }); if (kind === 'bot') for (const s of bot) await p.evaluate(s + ';0');
    const r = await p.evaluate(({ NS, kind }) => {
      const X = window[NS], M = X.Main, R = X.R, W = X.W, C = X.Cam, V = THREE.Vector3, d = new V(), cam = R.camera, T = {}, first = {}, t = {}; let n = 0; R.draw = dt => { X.emit('drawn', dt); R.flash.multiplyScalar(Math.exp(-dt * 9)); };
      const look = at => {
        const P = X.G.player, add = k => { T[k] = (T[k] || 0) + 1; first[k] = first[k] || at + ' ' + C.mode + ' at ' + P.cpos.toArray().map(v => v.toFixed(1)); }, c = cam.position, h = cam.near * Math.tan(cam.fov * Math.PI / 360), w = h * cam.aspect; n++;
        if (W.touch(c, .12, t).n) add('inside a wall'); let clip = 0; [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(s => { d.set(s[0] * w, s[1] * h, -cam.near).applyQuaternion(cam.quaternion); const L = d.length(); d.divideScalar(L); if (W.ray(c.x, c.y, c.z, d.x, d.y, d.z, L)) clip = 1; }); if (clip) add('looks into a wall');
        d.subVectors(P.cpos, c); const L = d.length(); d.divideScalar(L); let hid = L > .5 && !!W.ray(c.x, c.y, c.z, d.x, d.y, d.z, L - .35); if (hid) { d.copy(P.cpos).setY(P.cpos.y + .6).sub(c); const l = d.length(); d.divideScalar(l); hid = !!W.ray(c.x, c.y, c.z, d.x, d.y, d.z, l - .35); d.subVectors(P.cpos, c); } if (hid) add('a wall between'); /* (a kerb that hides her legs is not one) */ const seen = P.actor.root.visible; if (L < 1 && seen) add('a head fills it'); const out = v => { v.project(cam); return Math.abs(v.x) > 1 || Math.abs(v.y) > 1 || v.z > 1; }; if (seen && out(d.copy(P.cpos)) && out(d.copy(P.cpos).setY(P.cpos.y + .7))) add('the hero is out of it');   // (looking up from the street, head and shoulders are enough)
      };
      if (kind === 'bot') { for (let i = 0; i < 1200 * 60 && X.Menu.at !== 'end'; i++) { window.__bot(1 / 60); X.In.update(1 / 60); M.tick(1 / 60); if (X.G.player && !C.cine && !X.G.cine) look(X.G.time.toFixed(1) + 's'); } return { n, T, first, end: X.Menu.at === 'end' }; }
      // nobody else about, and the chapter stands still
      const P = X.G.player, B = W.boxes.filter(b => !b.nocol && b.y0 < 2 && b.y1 > 14 && b.hx > 5 && b.hz > 5 && !b.yaw); X.stopScripts(); X.G.foes.length = 0; X.G.cine = false; C.cine = C.focus = null; C.free = true; let spots = 0;
      for (let k = 0; k < 24 && B.length; k++) {
        const b = B[Math.floor(k * B.length / 24)], side = k % 4, up = k % 3, off = .5, x = side === 0 ? b.x - b.hx - off : side === 1 ? b.x + b.hx + off : b.x, z = side === 2 ? b.z - b.hz - off : side === 3 ? b.z + b.hz + off : b.z, y = up === 0 ? W.floor(x, 3, z).y + .95 : up === 1 ? b.y1 * .6 : b.y1 + .95, hold = new V(up === 2 ? b.x : x, y, up === 2 ? b.z : z);
        if (W.touch(d.copy(hold), .3, t).n) continue; spots++; C.mode = ['ground', k % 2 ? 'wall' : 'air', 'fight'][up]; C.snap(0, 0);
        for (let i = 0; i < 540; i++) { P.cpos.copy(hold); P.v.set(0, 0, 0); C.idle = 0; C.yaw = i / 540 * Math.PI * 4; C.pitch = Math.sin(i / 540 * Math.PI * 6) * 1.0; C.dirs(); C.frame(1 / 60, P); if (i > 5) look('spot ' + k); }
      }
      // while it glides from one hero to the next, the hero is moved far off (chapter 4's three pins): it cuts there, and does not fly through the houses
      const street = (b, o) => new V(b.x, 1, b.z - b.hz - 3 - (o || 0)); C.mode = 'air'; for (let k = 0; k < 16 && B.length; k++) { const p0 = street(B[Math.floor(k * B.length / 16)]), p1 = street(B[Math.floor(((k * 7 + 5) % 16) * B.length / 16)]); p0.y = p1.y = 14; if (W.touch(d.copy(p0), .5, t).n || W.touch(d.copy(p1), .5, t).n) continue; P.v.set(0, 0, 0); P.cpos.copy(p0); C.snap(0, 0); for (let i = 0; i < 8; i++) C.frame(1 / 60, P); C.glide(); P.cpos.x += 1.5; C.frame(1 / 60, P); P.cpos.copy(p1); for (let i = 0; i < 40; i++) { C.frame(1 / 60, P); look('glide ' + k); } }
      return { n, T, first, spots, end: true };
    }, { NS, kind }); await ctx.close();
    const lim = kind === 'bot' ? MAY : SWING, out = [`chapter ${ch}, ${kind === 'bot' ? 'played' : r.spots + ' spots by walls'}: ${r.n} frames`]; if (!r.end || !r.n) { bad++; out.push('  BAD  did not get to the end'); } for (const k in lim) { const v = (r.T[k] || 0) / Math.max(1, r.n) * 1e4, ok = v <= lim[k]; if (!ok) bad++; out.push(`  ${ok ? 'ok  ' : 'BAD '} ${k}: ${r.T[k] || 0} (${v.toFixed(0)} in 10,000, may be ${lim[k]})${r.T[k] ? '  first ' + r.first[k] : ''}`); } console.log(out.join('\n'));
  };
  const jobs = []; CH.forEach((c, i) => (i ? ['bot'] : ['walls', 'bot']).forEach(k => { if (!ONLY || ONLY === k) jobs.push([c, k]); })); await Promise.all([0, 1, 2, 3].map(async () => { while (jobs.length) { const j = jobs.shift(); try { await one(...j); } catch (e) { bad++; console.log('BAD  ' + j + ': ' + e.message.slice(0, 300)); } } }));
  await b.close(); console.log(bad ? 'BAD: ' + bad : 'all ok'); process.exitCode = bad ? 1 : 0;
})();
