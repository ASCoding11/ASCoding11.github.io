/* The Locker's checks (locker.js), in the real game. Serve the repo root (python3 -m http.server 8971), then
     node tests/locker-check.js [looks | horns | rules | garage | kept | shop | screen]      (no word: all of them, a few minutes)
   PORT or BASE for the address; SHOTS=folder also saves pictures. Exits 1 if anything fails. */
const L = require('./locker-lib.js'), res = L.res, SHOTS = process.env.SHOTS, only = process.argv[2], STORE = 'slickwater:locker';
const shot = async (p, n) => { if (SHOTS) await p.screenshot({ path: SHOTS + '/' + n + '.png' }); };
const clean = async (p, name) => { const e = await p.evaluate(() => SW.errors.slice()); res(name + ': no errors', !p.errs.length && !e.length, [p.errs.slice(0, 3), e]); await p.context().close(); };
const T = {}, OWN = { v: 1, settings: {}, cash: 700, missions: { 'borrowed-time': { done: true, best: 90 } }, garage: { owned: { car: [1, 2, 3, 4, 5] }, worn: { car: 5 } } }, MINE = { 'slickwater:save': OWN };      // a player with a car of their own, a Skimmer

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
  const p = await L.open(b, { w: 480, h: 300, storage: MINE }), r = await p.evaluate(() => {
    const K = __lockers.slickwater, V = SW.vehicles, G = SW.garage, rig = SW.player.rig, out = { foot: [], car: [], calls: [] }, sum = () => rig.mesh.geometry.uuid;
    __sw.start(); __sw.step(2); const plain = sum(), calls = SW.R.calls, seen = {}; let meshes = 0; SW.R.scene.traverse(() => meshes++);
    for (const s of ['outfit', 'mask']) for (const it of K.items[s]) { K.wear(s, it.no); __sw.step(1); const g = sum(); if (g === plain || seen[g]) out.foot.push(it.name); seen[g] = 1; K.wear(s, 0); if (sum() !== plain) out.foot.push('back from ' + it.name); }
    const v = G.bring(SW.player.pos.x + 3, SW.player.pos.z, 0); V.enter(v); __sw.step(2); const own = SW.R.paint(v.colour);
    for (const s of ['paint', 'livery']) for (const it of K.items[s]) { K.wear(s, it.no); __sw.step(1); const m = v.mesh.userData.paint.material; if (m === own || m.name !== 'locker-car' || Object.keys(SW.Locker._t.cars.mats).length !== 1 || G.worn(s) !== 100 + it.no) out.car.push(it.name); SW.R.draw(); const c1 = SW.R.calls; K.wear(s, 0); SW.R.draw(); if (c1 !== SW.R.calls) out.calls.push(it.name, c1, SW.R.calls); if (v.mesh.userData.paint.material !== own) out.car.push('back from ' + it.name); }
    out.left = Object.keys(SW.Locker._t.cars.mats).length + Object.keys(SW.Locker._t.cars.texs).length; let m2 = 0; SW.R.scene.traverse(() => m2++); out.nodes = [meshes, m2]; return out;
  });
  res('worn in the game: 17 on foot, 14 on the car, and back to plain', !r.foot.length && !r.car.length, r); res('no more draw calls, nothing left behind', !r.calls.length && r.left === 0, r); await clean(p, 'in the game');
};

// horns: heard, short, clean, about as loud as the stock one, and only the player's own horn changes
T.horns = async (b) => {
  const p = await L.open(b, { w: 640, h: 400, storage: MINE }), r = await p.evaluate(async () => {
    const H = SW.Locker._t.HORN, out = {}, SR = 44100;
    for (const no in H) { const c = new OfflineAudioContext(1, SR * 2, SR), end = H[no](c, c.destination, 0.005, 1), d = (await c.startRendering()).getChannelData(0); let pk = 0, best = 0, tail = 0, nan = 0, zc = 0; const w = 4410; for (let i = 0; i < d.length; i++) { if (d[i] !== d[i]) nan++; pk = Math.max(pk, Math.abs(d[i])); if (i > SR * 1.5) tail = Math.max(tail, Math.abs(d[i])); if (i && d[i] * d[i - 1] < 0) zc++; } for (let i = 0; i + w < d.length; i += w / 2) { let s = 0; for (let j = 0; j < w; j++) s += d[i + j] * d[i + j]; best = Math.max(best, Math.sqrt(s / w)); } out[no] = { end: +end.toFixed(2), pk: +pk.toFixed(3), rms: +best.toFixed(3), tail: tail, nan: nan, zc: zc }; }
    return out;
  });
  console.log(JSON.stringify(r)); const base = r[0].rms, ks = Object.keys(r).filter((k) => k !== '0');
  res('six horns, each under 1.5 s, clean and quiet after', ks.length === 6 && ks.every((k) => r[k].end < 1.5 && r[k].tail < 0.002 && !r[k].nan && r[k].pk < 0.95), r); res('each about as loud as the stock horn', ks.every((k) => r[k].rms > base * 0.6 && r[k].rms < base * 1.7), r);
  res('no two alike', new Set(Object.values(r).map((x) => x.zc + ':' + x.pk)).size === 7, r);
  await p.mouse.click(5, 5); const w = await p.evaluate(async () => {
    const K = __lockers.slickwater, V = SW.vehicles, seen = [], was = SW.Locker._t.HORN[5]; SW.Locker._t.HORN[5] = function (c, d, t, a) { seen.push(a); return was(c, d, t, a); }; __sw.start(); K.wear('horn', 5); await new Promise((r) => setTimeout(r, 400));
    const v = SW.garage.bring(SW.player.pos.x + 3, SW.player.pos.z, 0), o = V.spawn('sedan', SW.player.pos.x + 9, SW.player.pos.z, 0); let ev = 0; SW.on('horn', () => ev++); V.enter(v); const out = { ctx: SW.audio.ctx && SW.audio.ctx.state };
    __sw.press('horn', 1); __sw.step(30); __sw.press('horn', 0); __sw.step(2); out.mine = seen.length; out.ev = ev; await new Promise((r) => setTimeout(r, 80)); SW.emit('horn', o); out.theirs = seen.length; K.wear('horn', 0); await new Promise((r) => setTimeout(r, 80)); SW.emit('horn', v); out.plain = seen.length; return out;
  }); res('the horn button plays the tune once; other cars and the plain horn do not', w.ctx === 'running' && w.mine === 1 && w.ev === 1 && w.theirs === 1 && w.plain === 1, w);
  await p.evaluate(() => { SW.game.pause(); SW.Locker.kit.open(); }); await p.click('#locker [data-slot=horn]'); const heard = []; for (const n of [3, 61, 0]) { await p.click('.lk-t[data-no="' + n + '"]'); await p.waitForTimeout(120); heard.push(await p.evaluate(() => SW.Locker.heard)); }
  const lv = await p.evaluate(async () => { const c = SW.audio.ctx, a = c.createAnalyser(); a.fftSize = 2048; const d = new Float32Array(2048), out = []; SW.audio.debug && 0; const cn = AudioNode.prototype.connect; const wait = (t) => new Promise((r) => setTimeout(r, t)); await wait(2500); out.push(c.state); const was = SW.Locker._t.HORN[3]; SW.Locker._t.HORN[3] = function (c, d0, t, v) { d0.connect(a); let q = d0; return was(c, d0, t, v); }; SW.Locker.hear(3); await wait(500); a.getFloatTimeDomainData(d); out.push(c.state, d.some((x) => Math.abs(x) > 0.01), SW.state); SW.Locker._t.HORN[3] = was; return out; }); res('and it sounds though the game is paused behind it', lv[1] === 'running' && lv[2] && lv[3] === 'pause', lv); res('picking a horn in the Locker plays it', heard.join() === '3,61,0', heard);
  await p.evaluate(() => { SW.Locker.heard = -1; }); await p.click('#locker [data-slot=paint]'); await p.click('.lk-t[data-no="1"]'); res('picking a paint is silent', await p.evaluate(() => SW.Locker.heard) === -1); await clean(p, 'horns');
};

// looks only
T.rules = async (b) => {
  const seen = [], q = await L.open(b, { w: 640, h: 400, q: 'x=1', seen: seen, storage: { [STORE]: { v: 1, w: 'o6m7p5l5h5', e: ['o61'], c: { m: 99999 } }, 'slickwater:save': Object.assign({}, OWN, { garage: { owned: { car: [5], paint: [2, 105], livery: [105], horn: [105] }, worn: { car: 5, paint: 105, livery: 105, horn: 105 } } }) } });
  const n = await q.evaluate(() => { const K = __lockers.slickwater; __sw.start(); const v = SW.garage.bring(SW.player.pos.x + 3, SW.player.pos.z, 0); SW.vehicles.enter(v); __sw.step(2); SW.garage.open(); __sw.step(1); return { slots: SW.garage.slots.map((x) => x.id).join(), kept: SW.save.garage.worn.paint, garage: document.querySelector('.scr-garage').innerText, on: K.on(), wire: K.wire(), btn: document.querySelectorAll('.sw-locker-btn').length, text: /Locker/i.test(document.body.innerText), mat: v.mesh.userData.paint.material === SW.R.paint(v.colour), horn: v.hornSeq }; });
  res('a player who is not a captain sees nothing and wears nothing', !n.on && n.wire === '' && !n.btn && !n.text && n.mat && !n.horn && n.slots === 'paint,wheels,horn,car' && n.kept === 105 && !/Gleam/.test(n.garage), n); res('and nothing of the shop is fetched', !seen.some((u) => /cosmetics\.js|wallet\.js/.test(u)), seen.filter((u) => /cosm|wall/.test(u))); await clean(q, 'not a captain');

  const p = await L.open(b, { w: 480, h: 300, storage: MINE }), r = await p.evaluate(() => {
    const K = __lockers.slickwater, V = SW.vehicles, G = SW.garage, out = {}, ALL = [{}, { outfit: 6, mask: 7, paint: 5, livery: 5, horn: 5 }, { outfit: 2, mask: 6, paint: 61, livery: 62, horn: 3 }], put = (k) => { for (const s in K.items) K.wear(s, k[s] || 0); }, draw = SW.R.draw;
    SW.R.draw = () => {}; const rnd = Math.random, z = 2 * SW.city.CH + 8 + SW.TUNING.world.lane, spec = JSON.stringify(V.TYPES, (k, v) => (k === 'model' ? undefined : v));
    out.runs = ALL.map((k) => { put(k); __sw.start(); const P = SW.player; __sw.tp(120, z - 6, 1); __sw.press('moveZ', 1); __sw.step(60); __sw.press('moveZ', 0); const foot = [P.radius, P.health, P.pos.x, P.pos.z].join(); const v = G.bring(120, z, Math.PI / 2); V.enter(v); __sw.press('moveZ', 1); __sw.step(150); __sw.press('moveX', 0.3); __sw.step(20); __sw.press('moveX', 0); __sw.press('moveZ', 0); const a = [foot, v.pos.x, v.pos.z, v.yaw, v.radius, v.width, v.length, v.type, v.health, v.mass].join(); v.vel.set(0, 0, 0); v.speed = 0; V.exit(); return a; });
    out.spec = spec === JSON.stringify(V.TYPES, (k, v) => (k === 'model' ? undefined : v));
    // what a crime does, dressed and not: the same event, the same heat
    out.heat = ALL.map((k) => { put(k); __sw.start(); __sw.step(5); const H = SW.heat; H.clear(); H.add ? H.add(1) : H.set && H.set(1); const l = H.level; H.clear(); return l + ':' + H.level; });
    put({ paint: 5, livery: 5 }); __sw.start(); const c = V.spawn('cruiser', 120, z, 0); V.enter(c); __sw.step(2); out.cruiser = c.mesh.userData.paint.material === SW.R.paint(c.colour); V.exit(); V.remove(c);
    // only the player's own car wears anything; a body is plain again when the game uses it for another car
    const v = G.bring(120, z, 0), other = V.spawn('coupe', 140, z, 0), col = v.colour; V.enter(other); __sw.step(1); out.own = v.mesh.userData.paint.material.name; out.other = other.mesh.userData.paint.material.name; out.col = v.colour === col; V.exit(); const body = v.mesh; V.remove(v); const w = V.spawn('coupe', 120, z, 0); out.again = w.mesh === body && w.mesh.userData.paint.material === SW.R.paint(w.colour); G.own = null; G.bring(130, z, 0); out.kept = Object.keys(SW.Locker._t.cars.mats).length; SW.R.draw = draw; __sw.step(1); return out;
  });
  res('walking, driving and sizes are the same to the last digit', new Set(r.runs).size === 1, r.runs); res('car specs untouched, and heat the same', r.spec && new Set(r.heat).size === 1, r.heat); res('a patrol car keeps its own colours', r.cruiser);
res("only the player's own car wears them, and bodies come back plain", r.own === 'locker-car' && r.other !== 'locker-car' && r.col && r.again && r.kept === 1, r);
  const read = ['heat', 'peds', 'traffic', 'vehicle', 'player', 'actors', 'mission', 'orders'].filter((f) => /SW\.Locker/.test(require('fs').readFileSync(__dirname + '/../js/' + f + '.js', 'utf8'))); res('nothing that plays the game reads the Locker', !read.length, read); await clean(p, 'rules');
};

// a car wears one paint and one horn, whichever was picked last in the Locker or in Odell's garage; the two are apart on screen
T.garage = async (b) => {
  const p = await L.open(b, { w: 1100, h: 700, storage: MINE }), look = () => p.evaluate(() => { const G = SW.garage, K = SW.Locker.kit, v = G.own; return { g: ['paint', 'livery', 'horn'].map((s) => G.worn(s)).join(), k: K.wire(), mat: v.mesh.userData.paint.material.name, cash: v.mesh.userData.paint.material === SW.R.paint('pntMoss'), horn: typeof v.hornSeq, money: SW.player.cash }; });
  const press = async (t) => { await p.click('.scr-garage :text("' + t + '")'); await p.waitForTimeout(80); }, pick = async (slot, no) => { await p.click('.scr-garage .sw-locker-btn'); await p.click('#locker [data-slot=' + slot + ']'); await p.click('.lk-t[data-no="' + no + '"]'); await p.click('#lockerDone'); await p.waitForTimeout(80); };
  const list = () => p.evaluate(() => ({ tabs: [...document.querySelectorAll('.gar-tabs .seg-b')].map((x) => x.innerText.toLowerCase()).join(), ns: [...document.querySelectorAll('.gar-it')].map((x) => +x.dataset.item).join(), on: [...document.querySelectorAll('.gar-it.on b')].map((x) => x.innerText).join(), note: document.querySelector('.gar-note').innerText }));
  await p.evaluate(() => { __sw.start(); __sw.step(10); SW.garage.open(); __sw.step(1); }); let l = await list(); res('the garage lists only its own cash items', l.tabs === 'resprays,wheels,horns,cars' && l.ns === '0,1,2,3,4,5,6,7,8' && /as it came/i.test(l.on), l);
  await pick('paint', 4); let a = await look(); l = await list(); res('a paint picked in the Locker goes on the car; the garage says so and lists nothing new', a.g === '104,0,0' && a.k === 'p4' && a.mat === 'locker-car' && a.money === 700 && l.on === '' && l.ns === '0,1,2,3,4,5,6,7,8' && /Locker/.test(l.note), [a, l]); await shot(p, 'garage-locker-paint');
  await press('Moss'); a = await look(); res('one press on a cash paint only asks', a.g === '104,0,0' && a.money === 700, a); await press('Moss'); a = await look(); l = await list(); res('the cash paint, picked last, wins, and comes off nowhere else', a.g === '3,0,0' && a.k === '' && a.cash && a.money === 500 && /moss/i.test(l.on) && !/Locker/.test(l.note), [a, l]);
  await pick('livery', 3); await pick('horn', 61); a = await look(); res('a livery goes over the cash paint; a horn too', a.g === '3,103,161' && a.k === 'l3h61' && a.mat === 'locker-car' && a.horn === 'function', a);
  await press('Horns'); await press('Two Tone'); await press('Two Tone'); a = await look(); res('a cash horn, picked last, wins', a.g === '3,103,1' && a.k === 'l3' && a.horn === 'object', a);
  await pick('paint', 2); a = await look(); res('and the Locker paint wins when it was picked last', a.g === '102,103,1' && a.k === 'p2l3' && await p.evaluate(() => SW.state) === 'pause', a);
  await p.reload(); await p.waitForFunction('window.__ready && SW.Locker.kit.wire()'); await p.evaluate(() => { __sw.start(); __sw.step(10); }); a = await look(); res('all of it is there after a reload', a.g === '102,103,1' && a.k === 'p2l3' && a.mat === 'locker-car', a);
  await p.evaluate(() => { SW.garage.open(); __sw.step(1); document.querySelector('.gar-tabs [data-slot=paint]').click(); }); await press('Moss'); a = await look(); res('one press puts an owned cash paint back', a.g === '3,103,1' && a.k === 'l3' && a.money === 400, a);       // 700, less Moss and Two Tone
  await pick('paint', 2); await press('As it came'); a = await look(); const own = await p.evaluate(() => SW.save.garage.owned.paint.filter((n) => n < 100).join()); res('As it came takes a Locker paint off, and the cash paint is still owned', a.g === '0,103,1' && a.k === 'l3' && own === '3', [a, own]);
  // nothing here repeats a cash item: names, and colours by eye distance (CIE Lab)
  const same = await p.evaluate(() => { const lab = (h) => { const c = [1, 3, 5].map((i) => { const v = parseInt(h.substr(i, 2), 16) / 255; return v > 0.04045 ? Math.pow((v + 0.055) / 1.055, 2.4) : v / 12.92; }), f = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116), x = f((c[0] * 0.4124 + c[1] * 0.3576 + c[2] * 0.1805) / 0.9505), y = f(c[0] * 0.2126 + c[1] * 0.7152 + c[2] * 0.0722), z = f((c[0] * 0.0193 + c[1] * 0.1192 + c[2] * 0.9505) / 1.089); return [116 * y - 16, 500 * (x - y), 200 * (y - z)]; };
    const G = SW.garage, K = SW.Locker.kit, P = SW.Locker._t.PAINT, cash = G.items('paint').filter((i) => i.n < 100), near = [], names = [].concat(...G.slots.map((s) => G.items(s.id))).filter((i) => i.n < 100).map((i) => i.name); K.items.paint.filter((i) => i.no < 60).forEach((i) => cash.forEach((c) => { const a = lab(P[i.no].a), q = lab(SW.HEX ? SW.HEX[c.key] : getComputedStyle(document.documentElement).getPropertyValue('--sw-' + c.key).trim()), d = Math.hypot(a[0] - q[0], a[1] - q[1], a[2] - q[2]); near.push([+d.toFixed(0), i.name, c.name]); })); near.sort((a, b) => a[0] - b[0]); return { near: near.slice(0, 5), names: [].concat(...Object.values(K.items)).filter((i) => names.indexOf(i.name) >= 0).map((i) => i.name) }; });
  res('no shop paint is close to a cash paint, and no name is used twice', same.near[0][0] > 20 && !same.names.length, same); console.log(JSON.stringify(same.near)); await clean(p, 'garage');
  const m = await L.open(b, { w: 844, h: 390, touch: true, storage: MINE }), h = await m.evaluate(() => { const was = SW.Locker._t.HORN[4], out = { n: 0 }; SW.Locker._t.HORN[4] = function (c, d, t, a) { out.n++; return was(c, d, t, a); }; window.__h = out; __sw.start(); SW.Locker.kit.wear('horn', 4); const v = SW.garage.bring(SW.player.pos.x + 3, SW.player.pos.z, 0); SW.vehicles.enter(v); __sw.step(10); const q = document.querySelector('.b-horn'), r = q && q.getBoundingClientRect(); return r && [r.x + r.width / 2, r.y + r.height / 2, r.width]; });
  res('the phone has a horn button', !!h && h[2] >= 40, h); if (h) { await m.touchscreen.tap(5, 5); await m.waitForTimeout(300); const cdp = await m.context().newCDPSession(m); await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: h[0], y: h[1] }] }); await m.evaluate(() => __sw.step(4)); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await m.evaluate(() => __sw.step(4)); res('and it plays the Locker horn, once', await m.evaluate(() => __h.n) === 1, await m.evaluate(() => [__h.n, SW.audio.ctx && SW.audio.ctx.state])); await shot(m, 'phone-horn'); } await clean(m, 'phone horn');
};

// nothing done in the game gives a look; one an old save earned stays, worn and in the garage too, for a player who is no captain
T.kept = async (b) => {
  const OLD = { v: 1, w: 'o61p62h61', e: ['o61', 'p62', 'h61'], c: { m: 60000, lost: 12 }, n: ['o61', 'p62', 'h61'], q: 0 };
  const n = await L.open(b, { w: 1024, h: 640, live: true, open: true, q: 'cosmetics=1', storage: MINE }); await n.waitForSelector('.scr-title .sw-locker-btn');
  const r = await n.evaluate(() => { const K = SW.Locker.kit; __sw.start(); __sw.step(5); for (const id of ['borrowed-time', 'lunch-rush']) { SW.save.missions[id] = { done: true, best: 1 }; SW.emit('mission:done', { id: id, title: 'x' }, { cash: 100, time: 60 }); } __sw.step(20); return { e: K.state().e, c: Object.keys(K.state().c || {}).filter((k) => k !== 'wins'), n: (K.cfg.earned || []).length, mine: [].concat(...Object.values(K.items)).filter((i) => K.owns(i)).length }; });
  await n.waitForTimeout(400); await shot(n, 'result'); res('jobs done give no look and count nothing', !r.e.length && !r.c.length && !r.n && !r.mine, r); res('and the result card says nothing of one', !/earn|Brine Diner/i.test(await n.innerText('body'))); await clean(n, 'result');
  const p = await L.open(b, { w: 480, h: 300, live: true, open: true, q: 'cosmetics=1', storage: Object.assign({ [STORE]: OLD }, MINE) }); await p.waitForSelector('.scr-title .sw-locker-btn', { state: 'attached' });
  const k = await p.evaluate(() => { const K = SW.Locker.kit; __sw.start(); __sw.step(10); return { wire: K.wire(), mine: [].concat(...Object.values(K.items)).filter((i) => K.owns(i)).map((i) => i.name).join(), car: SW.garage.own && SW.garage.own.mesh.userData.paint.material.name }; });
  res('looks an old save earned are still theirs and worn, and no others', k.wire === 'o61p62h61' && k.mine === 'Odell\u2019s Overalls,Midnight Shift,Ferry Whistle', k); await clean(p, 'kept');
};

// with the catalogue live, a player who is not a captain: look, see the odds, open the shop, wear what they won
T.shop = async (b) => {
  const p = await L.open(b, { live: true, open: true, q: 'cosmetics=1', storage: MINE }); await p.waitForFunction('window.BackRoomWallet', null, { timeout: 20000 }); await p.waitForSelector('.scr-title .sw-locker-btn', { timeout: 10000 });
  const wire = () => p.evaluate(() => SW.Locker.kit.wire());
  await p.click('.scr-title .sw-locker-btn'); await p.click('#locker [data-slot=livery]'); await p.click('.lk-t[data-no="4"]'); await p.waitForTimeout(600); res('a look not owned is tried on, not worn', await wire() === '' && /Trying on/.test(await p.innerText('.lk-tag')), await p.innerText('.lk-tag')); await shot(p, 'try-on');
  const say = (await p.innerText('.lk-info')).replace(/\s+/g, ' '); res('it says the chance, the drop and what a drop costs', /\d% chance in .+ emeralds? .*to open/.test(say), say);
  await p.click('#lockerShop'); await p.waitForSelector('#gameShop iframe'); res('the button opens this game’s shop, and nothing is sold here', await p.evaluate(() => { const s = document.querySelector('#gameShop iframe').src; GameShop.close(); return /shop\/\?in=slickwater/.test(s); }) && await wire() === '');
  const id = await p.evaluate(() => SW.Locker.kit.items.livery.find((i) => i.no === 4).id);
  await p.route('https://ascoding11.com/api/owned*', (r) => r.fulfill({ contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: JSON.stringify({ players: { winner1: [id] } }) }));
  await p.evaluate(() => window.__captains.as('winner1')); await p.waitForFunction((id) => GameShop.can(id), id, { timeout: 10000 });
  await p.evaluate((id) => document.dispatchEvent(new CustomEvent('gameshop:wear', { detail: { id }, cancelable: true })), id); res('a look just won is put on from the shop', await wire() === 'l4', await wire());
  await p.click('.lk-t[data-no="61"]'); res('a look that used to be earned is in the drops', /\d% chance in/.test(await p.innerText('.lk-info')) && !/earn/i.test(await p.innerText('#locker')) && await p.locator('#lockerShop').count() === 1 && await wire() === 'l4', await p.innerText('.lk-info')); await p.click('#lockerDone');
  await p.evaluate(() => { __sw.start(); __sw.step(5); __sw.step(5); }); res('their own car wears it, and only what they have is on the garage list', await p.evaluate(() => SW.garage.own.mesh.userData.paint.material.name === 'locker-car' && SW.garage.items('livery').map((i) => i.n).join() === '104' && !SW.garage.item('paint', 101)), await p.evaluate(() => [SW.garage.own.mesh.userData.paint.material.name, SW.garage.items('livery').map((i) => i.n).join(), !!SW.garage.item('paint', 101), SW.Locker.kit.wire()]));
  await p.reload(); await p.waitForFunction('window.__ready && window.__captains', null, { timeout: 60000 }); await p.evaluate(() => window.__captains.as('winner1')); await p.waitForFunction('SW.Locker.kit && SW.Locker.kit.wire() === "l4"', null, { timeout: 30000 }).catch(() => {}); res('and it is still worn after a reload', await wire() === 'l4'); await clean(p, 'shop');
};

// the screen: fits, keys, every word in Spanish
T.screen = async (b) => {
  for (const s of [[1366, 768], [390, 844, 1], [844, 390, 1]]) {
    const n = s[0] + 'x' + s[1], p = await L.open(b, { w: s[0], h: s[1], touch: !!s[2] }); await p.waitForSelector('.sw-locker-btn', { state: 'attached' }); await shot(p, 'title-' + n);
    const m = await p.evaluate(() => { const bs = [...document.querySelectorAll('.scr-title .menu .btn')].map((x) => { const r = x.getBoundingClientRect(); return [x.innerText, r.left, r.top, r.right, r.bottom]; }), bad = []; bs.forEach((a, i) => { if (a[3] - a[1] < 40 || a[4] - a[2] < 40 || a[1] < 0 || a[2] < 0 || a[3] > innerWidth || a[4] > innerHeight) bad.push(a); for (let j = 0; j < i; j++) { const c = bs[j]; if (a[1] < c[3] - 1 && c[1] < a[3] - 1 && a[2] < c[4] - 1 && c[2] < a[4] - 1) bad.push([a[0], c[0]]); } }); return { n: bs.length, bad: bad }; }); if (s[0] !== 390) res('title menu fits, ' + n, m.n >= 4 && !m.bad.length, m);
    const pm = await p.evaluate(() => { __sw.start(); __sw.step(3); SW.game.pause(); const bs = [...document.querySelectorAll('.scr-pause .menu .btn')].filter((x) => x.offsetParent).map((x) => x.getBoundingClientRect()); return bs.filter((r) => r.width < 40 || r.height < 40 || r.bottom > innerHeight || r.right > innerWidth).length + ':' + bs.length; }); await p.waitForTimeout(300); await shot(p, 'pause-' + n); if (s[0] !== 390) res('pause menu fits, ' + n, /^0:/.test(pm) && pm !== '0:0', pm);
    await p.evaluate(() => SW.Locker.kit.open());
    for (const slot of ['outfit', 'mask', 'paint', 'livery', 'horn']) {
      await p.click('#locker [data-slot=' + slot + ']'); await p.waitForFunction('__lockers.slickwater.busyThumbs() === 0', null, { timeout: 60000 }); await p.click('.lk-t[data-no="' + (slot === 'mask' ? 7 : 5) + '"]'); await p.waitForTimeout(500);
      const f = await p.evaluate(() => { const bad = [], R = (e) => e.getBoundingClientRect(), card = R(document.querySelector('.lk-card')); document.querySelectorAll('#locker .lk-tabs button,#lockerDone,#locker .lk-info .lk-b').forEach((e) => { const r = R(e); if (r.width < 40 || r.height < 39.5 || r.left < 0 || r.top < 0 || r.right > innerWidth || r.bottom > innerHeight) bad.push([e.innerText, r.width, r.height]); if (e.scrollWidth > e.clientWidth + 1) bad.push('cut ' + e.innerText); }); const st = R(document.querySelector('.lk-stage')), i = R(document.querySelector('.lk-info')), g = R(document.querySelector('.lk-grid')); if (st.height < 90 || st.bottom > i.top + 1 || i.bottom > card.bottom + 1 || g.height < 80 || document.querySelector('.lk-grid').scrollWidth > document.querySelector('.lk-grid').clientWidth + 1 || (g.left < i.right - 1 && g.top < i.bottom - 1)) bad.push(['layout', st.height, i.bottom, card.bottom, g.height]); return bad; });
      res(slot + ' fits, ' + n, !f.length, f); await shot(p, slot + '-' + n);
    }
    if (s[0] === 1366) {
      await p.focus('.lk-t[data-no="3"]'); await p.keyboard.press('ArrowDown'); res('arrow keys do not move the menu behind', await p.evaluate(() => !!document.activeElement.closest('#locker'))); await p.focus('.lk-t[data-no="3"]'); await p.keyboard.press('Enter'); res('Enter picks', await p.evaluate(() => SW.Locker.kit.worn().horn) === 3); await p.focus('.lk-t[data-no="2"]'); await p.keyboard.press('Space'); res('Space picks', await p.evaluate(() => SW.Locker.kit.worn().horn) === 2);
      await p.keyboard.press('Escape'); await p.waitForTimeout(150); res('Esc closes the Locker and leaves the game paused', await p.evaluate(() => !SW.Locker.isOpen() && SW.state === 'pause'), await p.evaluate(() => SW.state)); await p.evaluate(() => { SW.Locker.kit.open(); __sw.step(1); }); res('still paused behind it', await p.evaluate(() => SW.state) === 'pause');
      const es = await p.evaluate(() => { const c = SW.Locker.kit.cfg, w = []; c.slots.forEach((s) => w.push(s.label, s.plain, s.plainDesc)); for (const s in SW.Locker.kit.items) SW.Locker.kit.items[s].forEach((i) => w.push(i.name, i.desc)); return { miss: w.filter((x) => !c.es[x]), n: w.length }; }); res('all ' + es.n + ' words and lines have their Spanish', !es.miss.length, es.miss);
    }
    await clean(p, n);
  }
};

(async () => { const b = await L.launch(); for (const k in T) if (!only || only === k) { console.log('-- ' + k); try { await T[k](b); } catch (e) { res(k + ' ran to its end', false, String(e.stack || e).slice(0, 700)); } } await L.finish(b); })();
