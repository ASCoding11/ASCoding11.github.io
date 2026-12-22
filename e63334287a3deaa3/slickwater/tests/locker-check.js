/* The Locker's checks (locker.js), in the real game. Serve the repo root (python3 -m http.server 8971), then
     node tests/locker-check.js [looks | horns | rules | earned | shop | screen]      (no word: all of them, a few minutes)
   PORT or BASE for the address; SHOTS=folder also saves pictures. Exits 1 if anything fails. */
const L = require('./locker-lib.js'), res = L.res, SHOTS = process.env.SHOTS, only = process.argv[2], STORE = 'slickwater:locker';
const shot = async (p, n) => { if (SHOTS) await p.screenshot({ path: SHOTS + '/' + n + '.png' }); };
const clean = async (p, name) => { const e = await p.evaluate(() => SW.errors.slice()); res(name + ': no errors', !p.errs.length && !e.length && !p.missed.length, [p.errs.slice(0, 3), e, p.missed]); await p.context().close(); };
const T = {};

// every look draws, on the stage and in the game, and unlike the plain one and every other
T.looks = async (b) => {
  for (const low of ['', '&low']) {
    const p = await L.open(b, { w: 640, h: 400, q: 'locker=1' + low }), r = await p.evaluate(async () => {
      const K = __lockers.slickwater, st = K.cfg.stage, W = 128, cv = document.createElement('canvas'), R = new THREE.WebGLRenderer({ canvas: cv, alpha: true, preserveDrawingBuffer: true }), o = document.createElement('canvas'), g = o.getContext('2d', { willReadFrequently: true }), out = { close: [], n: {}, wire: [], desc: [] };
      R.setClearColor(0, 0); o.width = o.height = W; st.setup(R);
      const pic = (k, s, y) => { R.setPixelRatio(1); R.setSize(W, W, false); st.show(k, s); st.draw(R, s, y, 1, true); g.clearRect(0, 0, W, W); g.drawImage(cv, 0, 0, W, W); return g.getImageData(0, 0, W, W).data; };
      const diff = (a, b) => { let n = 0, all = 0; for (let i = 0; i < a.length; i += 4) { if (a[i + 3] > 20 || b[i + 3] > 20) { all++; if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) + Math.abs(a[i + 3] - b[i + 3]) > 40) n++; } } return n / Math.max(1, all); };
      for (const s in K.items) {
        const ps = [{ no: 0, name: 'plain' }].concat(K.items[s]).map((it) => { const k = K.parse(''); k[s] = it.no; if (it.no) { const w = K.wireOf(k); if (K.parse(w)[s] !== it.no || Object.keys(K.parse(w)).some((q) => q !== s && K.parse(w)[q])) out.wire.push(w); if (!it.desc) out.desc.push(it.name); } return { n: it.name, a: pic(k, s, 0.5), b: pic(k, s, 3.6) }; });
        out.n[s] = ps.length - 1; for (let i = 0; i < ps.length; i++) for (let j = 0; j < i; j++) { const d = Math.max(diff(ps[i].a, ps[j].a), diff(ps[i].b, ps[j].b)); if (d < 0.05) out.close.push(ps[i].n + ' / ' + ps[j].n + ' ' + d.toFixed(3)); }
      }
      st.free(); R.dispose(); R.forceContextLoss();
      out.junk = ['o99', 'zz', 'O1', 'o1;', 'o1o', '<b>', null, 7, {}, 'o0061', 'o1'.repeat(30), 'm60p6l6h6'].map((w) => K.wireOf(K.parse(w))).join('');
      return out;
    });
    console.log(JSON.stringify(r.n)); res('each look differs from plain and from the others' + low, !r.close.length, r.close); res('wire strings go round, junk is plain, all have words' + low, !r.wire.length && r.junk === '' && !r.desc.length, r); await clean(p, 'stage' + low);
  }
  const p = await L.open(b, { w: 480, h: 300 }), r = await p.evaluate(() => {
    const K = __lockers.slickwater, V = SW.vehicles, rig = SW.player.rig, out = { foot: [], car: [], calls: [] }, sum = () => { let n = ''; for (const k in rig) { const m = rig[k] && rig[k].children && rig[k].children.filter((c) => c.isMesh)[0]; if (m) n += m.geometry.uuid + ','; } return n; };
    __sw.start(); __sw.step(2); const plain = sum(), calls = SW.R.calls, seen = {}; let meshes = 0; SW.R.scene.traverse(() => meshes++);
    for (const s of ['outfit', 'mask']) for (const it of K.items[s]) { K.wear(s, it.no); __sw.step(1); const g = sum(); if (g === plain || seen[g]) out.foot.push(it.name); seen[g] = 1; K.wear(s, 0); if (sum() !== plain) out.foot.push('back from ' + it.name); }
    const v = V.spawn('coupe', SW.player.pos.x + 3, SW.player.pos.z, 0, { colour: 'carA' }); V.enter(v); __sw.step(2); const own = SW.R.paint('carA'), c0 = SW.R.calls;
    for (const s of ['paint', 'livery']) for (const it of K.items[s]) { K.wear(s, it.no); __sw.step(1); const m = v.mesh.userData.paint.material; if (m === own || m.name !== 'locker-car' || Object.keys(SW.Locker._t.cars.mats).length !== 1) out.car.push(it.name); if (Math.abs(SW.R.calls - c0) > 3) out.calls.push(it.name, SW.R.calls, c0); K.wear(s, 0); if (v.mesh.userData.paint.material !== own) out.car.push('back from ' + it.name); }
    out.left = Object.keys(SW.Locker._t.cars.mats).length + Object.keys(SW.Locker._t.cars.texs).length; let m2 = 0; SW.R.scene.traverse(() => m2++); out.nodes = [meshes, m2]; return out;
  });
  res('worn in the game: 17 on foot, 14 on the car, and back to plain', !r.foot.length && !r.car.length, r); res('no more draw calls, nothing left behind', !r.calls.length && r.left === 0, r); await clean(p, 'in the game');
};

// horns: heard, short, clean, about as loud as the stock one, and only the player's own horn changes
T.horns = async (b) => {
  const p = await L.open(b, { w: 640, h: 400 }), r = await p.evaluate(async () => {
    const H = SW.Locker._t.HORN, out = {}, SR = 44100;
    for (const no in H) { const c = new OfflineAudioContext(1, SR * 2, SR), end = H[no](c, c.destination, 0.005, 1), d = (await c.startRendering()).getChannelData(0); let pk = 0, best = 0, tail = 0, nan = 0, zc = 0; const w = 4410; for (let i = 0; i < d.length; i++) { if (d[i] !== d[i]) nan++; pk = Math.max(pk, Math.abs(d[i])); if (i > SR * 1.5) tail = Math.max(tail, Math.abs(d[i])); if (i && d[i] * d[i - 1] < 0) zc++; } for (let i = 0; i + w < d.length; i += w / 2) { let s = 0; for (let j = 0; j < w; j++) s += d[i + j] * d[i + j]; best = Math.max(best, Math.sqrt(s / w)); } out[no] = { end: +end.toFixed(2), pk: +pk.toFixed(3), rms: +best.toFixed(3), tail: tail, nan: nan, zc: zc }; }
    return out;
  });
  console.log(JSON.stringify(r)); const base = r[0].rms, ks = Object.keys(r).filter((k) => k !== '0');
  res('six horns, each under 1.5 s, clean and quiet after', ks.length === 6 && ks.every((k) => r[k].end < 1.5 && r[k].tail < 0.002 && !r[k].nan && r[k].pk < 0.95), r); res('each about as loud as the stock horn', ks.every((k) => r[k].rms > base * 0.6 && r[k].rms < base * 1.7), r);
  res('no two alike', new Set(Object.values(r).map((x) => x.zc + ':' + x.pk)).size === 7, r);
  await p.mouse.click(5, 5); const w = await p.evaluate(async () => {
    const K = __lockers.slickwater, V = SW.vehicles, seen = [], was = SW.Locker._t.HORN[5]; SW.Locker._t.HORN[5] = function (c, d, t, a) { seen.push(a); return was(c, d, t, a); }; __sw.start(); K.wear('horn', 5); await new Promise((r) => setTimeout(r, 400));
    const v = V.spawn('van', SW.player.pos.x + 3, SW.player.pos.z, 0), o = V.spawn('sedan', SW.player.pos.x + 9, SW.player.pos.z, 0); let ev = 0; SW.on('horn', () => ev++); V.enter(v); const out = { ctx: SW.audio.ctx && SW.audio.ctx.state };
    __sw.press('horn', 1); __sw.step(30); __sw.press('horn', 0); __sw.step(2); out.mine = seen.length; out.ev = ev; await new Promise((r) => setTimeout(r, 80)); SW.emit('horn', o); out.theirs = seen.length; K.wear('horn', 0); await new Promise((r) => setTimeout(r, 80)); SW.emit('horn', v); out.plain = seen.length; return out;
  }); res('the horn button plays the tune once; other cars and the plain horn do not', w.ctx === 'running' && w.mine === 1 && w.ev === 1 && w.theirs === 1 && w.plain === 1, w);
  await p.evaluate(() => { SW.game.pause(); SW.Locker.kit.open(); }); await p.click('#locker [data-slot=horn]'); const heard = []; for (const n of [3, 61, 0]) { await p.click('.lk-t[data-no="' + n + '"]'); await p.waitForTimeout(120); heard.push(await p.evaluate(() => SW.Locker.heard)); } res('picking a horn in the Locker plays it', heard.join() === '3,61,0', heard);
  await p.evaluate(() => { SW.Locker.heard = -1; }); await p.click('#locker [data-slot=paint]'); await p.click('.lk-t[data-no="1"]'); res('picking a paint is silent', await p.evaluate(() => SW.Locker.heard) === -1); await clean(p, 'horns');
};

// looks only
T.rules = async (b) => {
  const seen = [], q = await L.open(b, { w: 640, h: 400, q: 'x=1', seen: seen, storage: { [STORE]: { v: 1, w: 'o6m7p5l5h5', e: ['o61'], c: { m: 99999 } } } });
  const n = await q.evaluate(() => { const K = __lockers.slickwater; __sw.start(); const v = SW.vehicles.spawn('coupe', SW.player.pos.x + 3, SW.player.pos.z, 0); SW.vehicles.enter(v); __sw.step(2); return { on: K.on(), wire: K.wire(), btn: document.querySelectorAll('.sw-locker-btn').length, text: /Locker/i.test(document.body.innerText), mat: v.mesh.userData.paint.material === SW.R.paint(v.colour), horn: SW.Locker.horn() }; });
  res('a player who is not a captain sees nothing and wears nothing', !n.on && n.wire === '' && !n.btn && !n.text && n.mat && !n.horn, n); res('and nothing of the shop is fetched', !seen.some((u) => /cosmetics\.js|wallet\.js/.test(u)), seen.filter((u) => /cosm|wall/.test(u))); await clean(q, 'not a captain');

  const p = await L.open(b, { w: 480, h: 300 }), r = await p.evaluate(() => {
    const K = __lockers.slickwater, V = SW.vehicles, out = {}, ALL = [{}, { outfit: 6, mask: 7, paint: 5, livery: 5, horn: 5 }, { outfit: 2, mask: 6, paint: 61, livery: 62, horn: 3 }], put = (k) => { for (const s in K.items) K.wear(s, k[s] || 0); }, draw = SW.R.draw;
    SW.R.draw = () => {}; const rnd = Math.random, z = 2 * SW.city.CH + 8 + SW.TUNING.world.lane, spec = JSON.stringify(V.TYPES, (k, v) => (k === 'model' ? undefined : v));
    out.runs = ALL.map((k) => { put(k); __sw.start(); const P = SW.player; __sw.tp(120, z - 6, 1); __sw.press('moveZ', 1); __sw.step(60); __sw.press('moveZ', 0); const foot = [P.radius, P.health, P.pos.x, P.pos.z].join(); const v = V.spawn('coupe', 120, z, Math.PI / 2, { colour: 'carB' }); V.enter(v); __sw.press('moveZ', 1); __sw.step(150); __sw.press('moveX', 0.3); __sw.step(20); __sw.press('moveX', 0); __sw.press('moveZ', 0); const a = [foot, v.pos.x, v.pos.z, v.yaw, v.radius, v.width, v.length, v.colour, v.type, v.health, v.mass].join(); v.vel.set(0, 0, 0); v.speed = 0; V.exit(); V.remove(v); return a; });
    out.spec = spec === JSON.stringify(V.TYPES, (k, v) => (k === 'model' ? undefined : v));
    // what a crime does, dressed and not: the same event, the same heat
    out.heat = ALL.map((k) => { put(k); __sw.start(); __sw.step(5); const H = SW.heat; H.clear(); H.add ? H.add(1) : H.set && H.set(1); const l = H.level; H.clear(); return l + ':' + H.level; });
    put({ paint: 5, livery: 5 }); __sw.start(); const c = V.spawn('cruiser', 120, z, 0); V.enter(c); __sw.step(2); out.cruiser = c.mesh.userData.paint.material === SW.R.paint(c.colour); V.exit(); V.remove(c);
    // a car keeps its look when left, and its body is plain again when the game uses it for another car
    const v = V.spawn('van', 120, z, 0), other = V.spawn('van', 140, z, 0); V.enter(v); __sw.step(1); out.on = v.mesh.userData.paint.material.name; out.other = other.mesh.userData.paint.material.name; V.exit(); __sw.step(1); out.left = v.mesh.userData.paint.material.name; V.remove(v); const w = V.spawn('van', 120, z, 0); out.again = w.mesh.userData.paint.material === SW.R.paint(w.colour); const d = V.spawn('hatch', 130, z, 0); V.enter(d); out.kept = Object.keys(SW.Locker._t.cars.mats).length; SW.R.draw = draw; __sw.step(1); return out;
  });
  res('walking, driving and sizes are the same to the last digit', new Set(r.runs).size === 1, r.runs); res('car specs untouched, and heat the same', r.spec && new Set(r.heat).size === 1, r.heat); res('a patrol car keeps its own colours', r.cruiser);
  res('a car keeps its look when left, others stay plain, bodies come back plain', r.on === 'locker-car' && r.left === 'locker-car' && r.other !== 'locker-car' && r.again && r.kept === 1, r); await clean(p, 'rules');
};

// each earned look at exactly its condition and not before, for a player who is not a captain
T.earned = async (b) => {
  const NEED = { o61: [{ job: 'borrowed-time' }], o62: [{ job: 'lunch-rush' }], m61: [{ m: 49999 }, { m: 50000 }], m62: [{ lost: 9 }, { lost: 10 }], p62: [{ lost2: 4 }, { lost2: 5 }], l61: [{ clean: 4999 }, { clean: 5000 }], h61: [{ lostvan: 2 }, { lostvan: 3 }] };
  NEED.p61 = [{ 'd-docks': 2000, 'd-downtown': 2000, 'd-oldtown': 9000, 'd-heights': 2000, 'd-park': 1999 }, { 'd-docks': 2000, 'd-downtown': 2000, 'd-oldtown': 2000, 'd-heights': 2000, 'd-park': 2000 }]; NEED.l62 = [{ 'v-hatch': 1000, 'v-sedan': 5000, 'v-coupe': 1000, 'v-pickup': 1000, 'v-van': 999 }, { 'v-hatch': 1000, 'v-sedan': 1000, 'v-coupe': 1000, 'v-pickup': 1000, 'v-van': 1000 }];
  const p = await L.open(b, { w: 480, h: 300, q: 'x=1' }), r = await p.evaluate((NEED) => {
    const K = __lockers.slickwater, out = { early: K.state().e.slice(), bad: [], list: K.cfg.earned.map((e) => K.cfg.slots.filter((s) => s.id === e.slot)[0].key + e.no) }, had = (t) => K.state().e.indexOf(t) >= 0;
    for (const t in NEED) { const n = NEED[t]; if (n[0].job) { K.sync(); if (had(t)) out.bad.push(t + ' early'); SW.save.missions[n[0].job] = { done: false, best: 0 }; K.sync(); if (had(t)) out.bad.push(t + ' early'); SW.save.missions[n[0].job] = { done: true, best: 1 }; SW.emit('mission:done', { id: n[0].job, title: 'x' }, {}); if (!had(t)) out.bad.push(t + ' late'); continue; }
      const st = JSON.parse(localStorage.getItem('slickwater:locker') || '{"v":1,"w":"","e":[],"c":{},"n":[]}'); st.c = n[0]; localStorage.setItem('slickwater:locker', JSON.stringify(st)); K.count('zz', 1); if (had(t)) out.bad.push(t + ' early'); st.c = n[1]; localStorage.setItem('slickwater:locker', JSON.stringify(st)); K.count('zz', 1); if (!had(t)) out.bad.push(t + ' late'); }
    return out;
  }, NEED); res('nine earned looks, none at the start', r.list.length === 9 && r.list.every((t) => NEED[t]) && !r.early.length, r); res('each comes at exactly its condition and not before', !r.bad.length, r.bad); await clean(p, 'conditions');

  // what the game itself counts
  const g = await L.open(b, { w: 480, h: 300, q: 'x=1' }), c = await g.evaluate(() => {
    const K = __lockers.slickwater, V = SW.vehicles, out = {}, z = 2 * SW.city.CH + 8 + SW.TUNING.world.lane; SW.R.draw = () => {}; const out1 = () => { const v = SW.player.vehicle; v.vel.set(0, 0, 0); v.speed = 0; if (!V.exit()) throw new Error('could not get out'); }; __sw.start(); __sw.press('moveZ', 1); __sw.step(60); __sw.press('moveZ', 0); out.foot = K.counter('m');
    const v = V.spawn('van', 120, z, Math.PI / 2); V.enter(v); let x = v.pos.x; __sw.press('moveZ', 1); __sw.step(400); __sw.press('moveZ', 0); const gone = v.pos.x - x; out1(); out.gone = gone; out.m = K.counter('m'); out.van = K.counter('v-van'); out.places = ['docks', 'downtown', 'oldtown', 'heights', 'park'].reduce((n, d) => n + K.counter('d-' + d), 0); out.clean = K.counter('clean');
    V.enter(v); const r0 = SW.Locker._t.run.clean; SW.emit('veh:crash', v, null, 4); out.reset = [r0 > 1, SW.Locker._t.run.clean]; out.bestStays = K.counter('clean') >= out.clean;
    const c = V.spawn('cruiser', 200, z, Math.PI / 2); out1(); V.enter(c); const m0 = K.counter('m'); __sw.press('moveZ', 1); __sw.step(300); __sw.press('moveZ', 0); out1(); out.cruiser = [K.counter('m') > m0, K.counter('v-cruiser')];
    // shaken off, through heat.js itself (its patrol cars taken away, so nobody sees the player): on foot at level 1, in the van at level 2
    const lose = (l) => { const H = SW.heat; H.clear(); H.add(l); out.level = H.level; const o = SW.player.vehicle || SW.player; o.vel.set(0, 0, 0); o.pos.x += o.pos.x < 450 ? 480 : -400; for (let i = 0; i < 90 && H.level; i++) { __sw.step(10); V.list.filter((q) => q.driver === 'patrol').forEach((q) => V.remove(q)); } if (H.level) throw new Error('still wanted'); }; lose(1); out.a = [K.counter('lost'), K.counter('lost2'), K.counter('lostvan')]; V.enter(v); lose(2); out.lv = out.level; out.b = [K.counter('lost'), K.counter('lost2'), K.counter('lostvan')]; return out;
  });
  res('metres driven are counted, not walked: ' + Math.round(c.gone) + ' m', c.foot === 0 && c.gone > 60 && Math.abs(c.m - c.gone) < 3 && Math.abs(c.van - c.gone) < 3 && Math.abs(c.places - c.gone) < 3 && Math.abs(c.clean - c.gone) < 3, c); res('a crash starts the clean run again, the best stays', c.reset[0] && c.reset[1] === 0 && c.bestStays, c); res('a patrol car counts for metres, not as one of the five', c.cruiser[0] && c.cruiser[1] === 0, c); res('each chase shaken off is counted once, by level and van', c.a.join() === '1,0,0' && c.b.join() === '2,1,1' && c.lv === 2, c); await clean(g, 'counting');

  // the note on the result card
  const n = await L.open(b, { w: 1024, h: 640, live: true, q: 'cosmetics=1' }); await n.waitForSelector('.scr-title .sw-locker-btn'); await n.evaluate(() => { __sw.start(); __sw.step(5); SW.save.missions['lunch-rush'] = { done: true, best: 1 }; SW.emit('mission:done', { id: 'lunch-rush', title: 'Lunch Rush' }, { cash: 100, time: 60 }); __sw.step(20); }); await n.waitForTimeout(400); await shot(n, 'result-note'); await n.setViewportSize({ width: 844, height: 390 }); await n.evaluate(() => __sw.step(3)); await n.waitForTimeout(200); await shot(n, 'result-note-844x390'); res('the result card still fits a phone', await n.evaluate(() => { const c = document.querySelector('.res-d').parentElement, b = [...c.querySelectorAll('button')].map((x) => x.getBoundingClientRect()); return b.length >= 3 && b.every((q) => q.top >= 0 && q.bottom <= innerHeight && q.height >= 40); }));
  const t = await n.evaluate(() => { const e = document.querySelector('.lk-note'); return e && e.innerText; }); res('finishing a job says so once on the result card', /Brine Diner Whites/.test(t || ''), t); await n.click('.lk-note button'); res('and Wear it wears it', await n.evaluate(() => SW.Locker.kit.wire()) === 'o62'); await clean(n, 'note');
};

// with the catalogue live, a player who is not a captain: look, ask, not now, buy
T.shop = async (b) => {
  const p = await L.open(b, { live: true, q: 'cosmetics=1' }); await p.waitForFunction('window.BackRoomWallet', null, { timeout: 20000 }); await p.waitForSelector('.scr-title .sw-locker-btn', { timeout: 10000 });
  await p.evaluate(() => { while (BackRoomWallet.balance() < 6000) if (BackRoomWallet.earn(200, 'test') === false) throw new Error('the wallet would not take the test money'); }); const bal = () => p.evaluate(() => BackRoomWallet.balance()), wire = () => p.evaluate(() => SW.Locker.kit.wire()), had = await bal();
  await p.click('.scr-title .sw-locker-btn'); await p.click('#locker [data-slot=livery]'); await p.click('.lk-t[data-no="4"]'); await p.waitForTimeout(600); res('a look not owned is tried on, not worn', await wire() === '' && /Trying on/.test(await p.innerText('.lk-tag')), await p.innerText('.lk-tag')); await shot(p, 'try-on');
  await p.click('#lockerBuy'); res('buying asks first', await p.isVisible('#lockerYes') && await bal() === had); await shot(p, 'ask'); await p.click('#lockerNo'); res('Not now costs nothing', await bal() === had && await wire() === '');
  await p.click('#lockerBuy'); await p.waitForFunction('!document.getElementById("lockerYes").disabled'); await p.click('#lockerYes'); await p.waitForFunction('SW.Locker.kit.wire() === "l4"', null, { timeout: 8000 }).catch(() => {}); res('buying takes the price and wears it', await wire() === 'l4' && await bal() < had, [await wire(), had, await bal()]);
  await p.click('.lk-t[data-no="61"]'); res('an earned look says how, and is not for sale', /Drive 5 km in a row/.test(await p.innerText('.lk-info')) && !(await p.locator('#lockerBuy').count()) && await wire() === 'l4'); await p.click('#lockerDone');
  await p.evaluate(() => { __sw.start(); __sw.step(5); const v = SW.vehicles.spawn('sedan', SW.player.pos.x + 3, SW.player.pos.z, 0); SW.vehicles.enter(v); window.__v = v; __sw.step(2); }); res('the next car driven wears it', await p.evaluate(() => __v.mesh.userData.paint.material.name) === 'locker-car');
  await p.reload(); await p.waitForFunction('window.__ready && SW.Locker.kit && SW.Locker.kit.wire() === "l4"', null, { timeout: 30000 }).catch(() => {}); res('and it is still worn after a reload', await wire() === 'l4'); await clean(p, 'shop');
};

// the screen: fits, keys, every word in Spanish
T.screen = async (b) => {
  for (const s of [[1366, 768], [390, 844, 1], [844, 390, 1]]) {
    const n = s[0] + 'x' + s[1], p = await L.open(b, { w: s[0], h: s[1], touch: !!s[2] }); await p.waitForSelector('.sw-locker-btn', { state: 'attached' }); await shot(p, 'title-' + n);
    const m = await p.evaluate(() => { const bs = [...document.querySelectorAll('.scr-title .menu .btn')].map((x) => { const r = x.getBoundingClientRect(); return [x.innerText, r.left, r.top, r.right, r.bottom]; }), bad = []; bs.forEach((a, i) => { if (a[3] - a[1] < 40 || a[4] - a[2] < 40 || a[1] < 0 || a[2] < 0 || a[3] > innerWidth || a[4] > innerHeight) bad.push(a); for (let j = 0; j < i; j++) { const c = bs[j]; if (a[1] < c[3] - 1 && c[1] < a[3] - 1 && a[2] < c[4] - 1 && c[2] < a[4] - 1) bad.push([a[0], c[0]]); } }); return { n: bs.length, bad: bad }; }); if (s[0] !== 390) res('title menu fits, ' + n, m.n === 4 && !m.bad.length, m);
    const pm = await p.evaluate(() => { __sw.start(); __sw.step(3); SW.game.pause(); const bs = [...document.querySelectorAll('.scr-pause .menu .btn')].map((x) => x.getBoundingClientRect()); return bs.filter((r) => r.width < 40 || r.height < 40 || r.bottom > innerHeight || r.right > innerWidth).length + ':' + bs.length; }); await p.waitForTimeout(300); await shot(p, 'pause-' + n); if (s[0] !== 390) res('pause menu fits, ' + n, /^0:/.test(pm) && pm !== '0:0', pm);
    await p.evaluate(() => SW.Locker.kit.open());
    for (const slot of ['outfit', 'mask', 'paint', 'livery', 'horn']) {
      await p.click('#locker [data-slot=' + slot + ']'); await p.waitForFunction('__lockers.slickwater.busyThumbs() === 0', null, { timeout: 60000 }); await p.click('.lk-t[data-no="' + (slot === 'mask' ? 7 : 5) + '"]'); await p.waitForTimeout(500);
      const f = await p.evaluate(() => { const bad = [], R = (e) => e.getBoundingClientRect(), card = R(document.querySelector('.lk-card')); document.querySelectorAll('#locker .lk-tabs button,#lockerDone,#locker .lk-info .lk-b').forEach((e) => { const r = R(e); if (r.width < 40 || r.height < 39.5 || r.left < 0 || r.top < 0 || r.right > innerWidth || r.bottom > innerHeight) bad.push([e.innerText, r.width, r.height]); if (e.scrollWidth > e.clientWidth + 1) bad.push('cut ' + e.innerText); }); const st = R(document.querySelector('.lk-stage')), i = R(document.querySelector('.lk-info')), g = R(document.querySelector('.lk-grid')); if (st.height < 90 || st.bottom > i.top + 1 || i.bottom > card.bottom + 1 || g.height < 80 || document.querySelector('.lk-grid').scrollWidth > document.querySelector('.lk-grid').clientWidth + 1 || (g.left < i.right - 1 && g.top < i.bottom - 1)) bad.push(['layout', st.height, i.bottom, card.bottom, g.height]); return bad; });
      res(slot + ' fits, ' + n, !f.length, f); await shot(p, slot + '-' + n);
    }
    if (s[0] === 1366) {
      await p.focus('.lk-t[data-no="3"]'); await p.keyboard.press('ArrowDown'); res('arrow keys do not move the menu behind', await p.evaluate(() => !!document.activeElement.closest('#locker'))); await p.focus('.lk-t[data-no="3"]'); await p.keyboard.press('Enter'); res('Enter picks', await p.evaluate(() => SW.Locker.kit.worn().horn) === 3); await p.focus('.lk-t[data-no="2"]'); await p.keyboard.press('Space'); res('Space picks', await p.evaluate(() => SW.Locker.kit.worn().horn) === 2);
      await p.keyboard.press('Escape'); await p.waitForTimeout(150); res('Esc closes the Locker and leaves the game paused', await p.evaluate(() => !SW.Locker.isOpen() && SW.state === 'pause'), await p.evaluate(() => SW.state)); await p.evaluate(() => { SW.Locker.kit.open(); __sw.step(1); }); res('still paused behind it', await p.evaluate(() => SW.state) === 'pause');
      const es = await p.evaluate(() => { const c = SW.Locker.kit.cfg, w = []; c.slots.forEach((s) => w.push(s.label, s.plain, s.plainDesc)); for (const s in SW.Locker.kit.items) SW.Locker.kit.items[s].forEach((i) => w.push(i.name, i.desc)); c.earned.forEach((e) => w.push(e.how)); return { miss: w.filter((x) => !c.es[x]), n: w.length }; }); res('all ' + es.n + ' words and lines have their Spanish', !es.miss.length, es.miss);
    }
    await clean(p, n);
  }
};

(async () => { const b = await L.launch(); for (const k in T) if (!only || only === k) { console.log('-- ' + k); try { await T[k](b); } catch (e) { res(k + ' ran to its end', false, String(e.stack || e).slice(0, 700)); } } await L.finish(b); })();
