// Film strips of every move, a frame at a time, to be looked at: a move is not done until its strip has been. What can be put in numbers is in moves.js.
//   node tests/film.js <folder> [moves, by commas, or all] [side|front|three|back|game]
// EVERY= frames between pictures, FROM= the first frame, COLS= pictures a row, CW= CH= their size, PORT= another copy of the site, to compare before and after.
// Landings and slams break the street, and it stays broken: film what happens on the ground first, or by itself.
const { chromium } = require('playwright'), fs = require('fs');
(async () => {
  const [, , out, which, view] = process.argv, COLS = +(process.env.COLS || 10), EVERY = +(process.env.EVERY || 3), CW = +(process.env.CW || 190), CH = +(process.env.CH || 230); fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] }), p = await (await b.newContext({ viewport: { width: 1280, height: 720 } })).newPage(); p.on('pageerror', e => console.log('[e]', (e.stack || e.message).slice(0, 500))); await p.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
  await p.goto(`http://127.0.0.1:${process.env.PORT || 8000}/e63334287a3deaa3/groundbreaker/?test&ch=yard&q=${process.env.Q || 'low'}`, { waitUntil: 'load' }); await p.waitForFunction('window.GB&&GB.G&&GB.G.running&&GB.G.player', null, { timeout: 90000 });
  await p.evaluate(f => { window.FROM = f; }, +(process.env.FROM || 0));
  const names = await p.evaluate(([CW, CH, COLS, EVERY]) => {
    const G = GB.G, P = G.player, M = GB.Main, dt = 1 / 60, V = THREE.Vector3; if (window.AutoRes) AutoRes.off(); const draw0 = GB.R.draw, quick = d => GB.emit('drawn', d);
    for (const k of ['fly', 'boost', 'leap', 'punch', 'hay', 'chase', 'clap', 'dodge', 'slam', 'grab']) P.can[k] = true; G.foes.slice().forEach(f => { f.alive = false; f.gone = true; }); G.foes.length = 0; P.skill = 1; P.god = true; GB.stopScripts(); G.cine = false; GB.Cam.cine = null; P.frozen = false; GB.settings.shake = false;
    const X = P.pos.x, Z = P.pos.z, A = P.auto = {}, floor = GB.W.floor(X, 50, Z).y; GB.R.draw = quick;
    const cam = new THREE.PerspectiveCamera(26, CW / CH, .1, 900), F = window.FILM = {};
    const keys = o => { for (const k in A) delete A[k]; Object.assign(A, o || {}); }, tick = () => { GB.In.update(dt); M.tick(dt); }, run = n => { for (let i = 0; i < n; i++) tick(); };
    const at = (h, mode, yaw) => { keys(); P.place(X, floor + (h || 0), Z, yaw || 0); P.hp = P.hpMax; P.S.stun = P.S.hard = 0; P.S.atk = null; if (P.S.show) { P.S.show.on = false; } P.safe = 0; GB.Cam.snap(0, 0); if (P.drop) P.drop(); P.vel.set(0, 0, 0); if (mode) P.setMode(mode); G.foes.slice().forEach(f => { f.alive = false; f.gone = true; }); G.foes.length = 0; run(50); };
    const near = d => { at(); const f = GB.Foe('collector', { x: X, y: floor, z: Z + d, yaw: Math.PI, hold: 1 }); f.wait = 999; if (window.FRONT) f.actor.setVisible(false); };   // (somebody to fight, d metres ahead, who does nothing; not drawn when filmed from the front, or he would stand in the way)
    const struck = (dmg, force) => { at(60, 'air'); const f = GB.Foe('collector', { x: X, y: floor + 60, z: Z + 2.5, yaw: Math.PI, hold: 1 }); f.wait = 99; run(20); f.hurt(dmg, { dir: new V(0, 0, 1), force, at: f.c.clone(), from: P.cpos.clone(), kind: 'jab' }); F.foe = f; };
    // a move: [set up, frames, what to press at a frame]
    const mv = F.mv = {
      idle: [() => at(), 240, {}, 24], square: [() => { near(6); }, 90, { 30: () => keys({ fire: 1, _fire: true }), 32: () => keys() }, 5], circle: [() => { near(9); run(50); }, 90, { 1: () => { P.slow = 1.4; keys({ x: 1 }); } }, 5],
      walk: [() => { at(); P.slow = 1.4; keys({ y: 1 }); run(40); }, 70, {}], run: [() => { at(); P.slow = 0; keys({ y: 1 }); run(50); }, 60, {}, 2], start: [() => { at(); }, 40, { 1: () => keys({ y: 1 }) }, 2], stop: [() => { at(); keys({ y: 1 }); run(50); }, 60, { 1: () => keys() }], turn: [() => { at(); keys({ y: 1 }); run(50); }, 50, { 1: () => keys({ y: -1 }) }],
      runHop: [() => { at(); P.can.leap = false; P.can.fly = false; keys({ y: 1 }); run(40); }, 60, { 1: () => keys({ y: 1, jump: 1, _jump: true }), 3: () => keys({ y: 1 }) }, 2],
      hop: [() => { at(); P.can.leap = false; P.can.fly = false; }, 60, { 1: () => keys({ jump: 1, _jump: true }), 3: () => keys() }], leapUp: [() => at(), 110, { 1: () => keys({ jump: 1, _jump: true }), 70: () => keys() }, 5], landSoft: [() => { at(4, 'air'); P.can.fly = false; P.setMode('leap'); P.vel.y = -8; }, 70, {}], landHard: [() => { at(40, 'air'); P.can.fly = false; P.setMode('leap'); P.vel.y = -40; for (let i = 0; i < 200 && P.pos.y > floor + 4; i++) tick(); }, 80, {}],
      hover: [() => at(60, 'air'), 240, {}, 24], hoverF: [() => at(60, 'air'), 90, { 1: () => keys({ y: 1 }), 50: () => keys() }, 6], hoverB: [() => at(60, 'air'), 60, { 1: () => keys({ y: -1 }) }, 6], hoverL: [() => at(60, 'air'), 60, { 1: () => keys({ x: -1 }) }, 6], hoverUp: [() => at(60, 'air'), 80, { 1: () => keys({ jump: 1 }), 50: () => keys() }, 6], hoverR: [() => at(60, 'air'), 60, { 1: () => keys({ x: 1 }) }, 6],
      take: [() => at(), 60, { 1: () => keys({ sprint: 1 }) }], fly: [() => { at(60, 'air'); keys({ sprint: 1 }); run(120); }, 120, {}, 12], flyIn: [() => at(60, 'air'), 60, { 1: () => keys({ sprint: 1, y: 1 }) }], boost: [() => { at(120, 'air'); keys({ sprint: 1, y: 1 }); run(400); }, 60, {}, 6], flyTurn: [() => { at(120, 'air'); keys({ sprint: 1, y: 1 }); run(200); }, 100, { 1: () => { GB.Cam.yaw = Math.PI / 2; GB.Cam.dirs(); } }, 6], flyStop: [() => { at(120, 'air'); keys({ sprint: 1, y: 1 }); run(200); }, 90, { 1: () => keys() }, 5], drop: [() => at(60, 'air'), 60, { 1: () => keys({ crouch: 1 }) }], slam: [() => { at(60, 'air'); keys({ crouch: 1 }); for (let i = 0; i < 200 && P.pos.y > floor + 6; i++) tick(); }, 80, {}],
      jab: [() => at(), 40, { 1: () => keys({ fire: 1, _fire: true }), 3: () => keys() }, 2], combo: [() => at(), 100, { 1: () => keys({ fire: 1, _fire: true }), 3: () => keys(), 18: () => keys({ fire: 1, _fire: true }), 20: () => keys(), 36: () => keys({ fire: 1, _fire: true }), 38: () => keys() }], hay: [() => at(), 110, { 1: () => keys({ fire: 1, _fire: true }), 60: () => keys() }, 5], jabAir: [() => at(60, 'air'), 40, { 1: () => keys({ fire: 1, _fire: true }), 3: () => keys() }, 2], clap: [() => at(), 50, { 1: () => keys({ _clap: true }) }, 2], dodge: [() => at(), 60, { 1: () => keys({ x: 1, _dodge: true }), 3: () => keys() }], dodgeAir: [() => at(60, 'air'), 60, { 1: () => keys({ x: 1, _dodge: true }), 3: () => keys() }],
      ...Object.fromEntries(['palm', 'reckon', 'mark', 'levy'].flatMap(a => [['collector', ''], ['assessor', 'Big'], ['clerk', 'Clerk']].map(([k, t]) => [a + t, [() => { at(60, 'air'); P.god = true; const f = GB.Foe(k, { x: X, y: floor + 60, z: Z + (a === 'mark' || a === 'levy' ? 14 : k === 'assessor' ? 9 : 5), yaw: Math.PI }); f.wait = 99; run(30); f.begin(a); F.foe = f; }, 90, {}, 4]]))),
      foeHit: [() => struck(10, 5), 40, {}, 2], foeStag: [() => struck(80, 5), 60, {}, 4], foeFly: [() => struck(20, 46), 120, {}, 6],
      flinch: [() => at(), 40, { 1: () => { P.god = false; P.hurt(5, { kind: 'x', from: P.cpos.clone().setZ(Z + 3), dir: new V(0, 0, -1), at: P.cpos.clone(), force: 3 }); P.god = true; } }, 2], thrown: [() => at(), 130, { 1: () => { P.god = false; P.hurt(5, { kind: 'palm', from: P.cpos.clone().setZ(Z + 3), dir: new V(0, .3, -1).normalize(), at: P.cpos.clone(), force: 34 }); P.god = true; } }, 6], down: [() => { at(); P.risesLeft = 4; P.stay = 0; P.fall(); run(50); }, 300, { 1: () => keys({ up: 1 }) }, 15]
    };
    const sheet = document.createElement('canvas'), cx = sheet.getContext('2d'), r = GB.R.renderer, sz = new THREE.Vector2();
    F.shoot = (name, view, every) => { window.FRONT = view === 'front';
      const m = mv[name], ev = every || m[3] || EVERY, FR = window.FROM || 0, n = Math.floor((m[1] - FR) / ev), rows = Math.ceil(n / COLS), c = new V(), act = P.actor; F.foe = null; G.foes.slice().forEach(f => { f.alive = false; f.gone = true; if (f.actor) { f.actor.setVisible(false); if (f.actor.plates) f.actor.plates.visible = false; } }); G.foes.length = 0; P.can.leap = P.can.fly = true; P.slow = 0; keys(); m[0](); const game = view === 'game', w = game ? Math.round(CH * 16 / 9) : CW; sheet.width = w * COLS; sheet.height = CH * rows; cx.fillStyle = '#222'; cx.fillRect(0, 0, sheet.width, sheet.height); r.getSize(sz); const pr = r.getPixelRatio();
      let k = 0; for (let f = 1; f <= m[1] && k < n; f++) {
        if (m[2][f]) m[2][f](); const shot = f > FR && (f - 1) % ev === 0; if (shot && game) GB.R.draw = draw0; tick(); GB.R.draw = quick; if (!shot) continue;
        if (!game) { // our own camera, beside whoever the move is about
          const who = F.foe ? F.foe.actor : act, sc = F.foe ? F.foe.k.scale : 1, y = F.foe ? F.foe.yaw : P.faceYaw || 0, a = y + { front: 0, three: .8, back: Math.PI }[view]; const an = isNaN(a) ? y + Math.PI / 2 : a, D = 6.3 * sc;
          c.copy(who.root.position); c.y += .92 * sc; cam.position.set(c.x + Math.sin(an) * D, c.y + (view === 'three' ? 1.2 : .3) * sc, c.z + Math.cos(an) * D); cam.lookAt(c); cam.updateMatrixWorld(); act.root.visible = true;
          r.setRenderTarget(null); r.setPixelRatio(1); r.setSize(CW, CH, false); r.setScissorTest(false); r.setViewport(0, 0, CW, CH); r.render(GB.R.scene, cam); cx.drawImage(r.domElement, 0, 0, CW, CH, (k % COLS) * w, Math.floor(k / COLS) * CH, w, CH); r.setPixelRatio(pr); r.setSize(sz.x, sz.y, false);
        }
        else cx.drawImage(r.domElement, (k % COLS) * w, Math.floor(k / COLS) * CH, w, CH);
        cx.fillStyle = '#ff0'; cx.font = '13px sans-serif'; cx.fillText(f, (k % COLS) * w + 4, Math.floor(k / COLS) * CH + 14); k++;
      }
      return sheet.toDataURL('image/jpeg', .9);
    };
    return Object.keys(mv);
  }, [CW, CH, COLS, EVERY]);
  for (const n of (which && which !== 'all' ? which.split(',') : names)) for (const v of (view || 'side').split(',')) { const t = Date.now(), d = await p.evaluate(([n, v, e]) => FILM.shoot(n, v, e), [n, v, +process.env.EVERY || 0]); fs.writeFileSync(`${out}/${n}-${v}.jpg`, Buffer.from(d.split(',')[1], 'base64')); console.log(n, v, ((Date.now() - t) / 1000).toFixed(1) + 's'); }
  await b.close();
})();
