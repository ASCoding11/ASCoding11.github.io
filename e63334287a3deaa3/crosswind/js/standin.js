/* Crosswind stand-ins: a tiny, plain version of every part that is not there (not written yet, or left out by ?only=), so each
   part can be run by itself. Nothing here is meant to be good. They are also the shortest description of what each part must
   have: the same names, the same shapes. Goes away (with its line in index.html) when every part is in. */
(function () {
  'use strict';
  const miss = [], need = (name, make) => { if (CW[name]) return; miss.push(name); CW[name] = make(); }, no = () => {}, { clamp, damp } = CW;
  const box = (w, h, d, c, x, y, z, to) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ color: CW.lin(c), roughness: 0.7 })); m.position.set(x, y, z); to.add(m); return m; };

  need('AIRCRAFT', () => CW.SPEC);
  need('Air', () => ({ wind(x, y, z, t, out) { const w = CW.wx; out.x = -Math.sin(w.from) * w.wind; out.y = 0; out.z = Math.cos(w.from) * w.wind; return out; } }));
  // flies like a toy: speed follows the power, bank turns it, the stick turns the nose
  need('Craft', () => (id, o) => {
    const s = CW.SPEC[id], q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ'), g = {}, wd = {}, f = new THREE.Vector3(); let sp = 0;
    const c = { id, spec: s, assist: o.assist, pos: { x: 0, y: 0, z: 0 }, quat: q, vel: { x: 0, y: 0, z: 0 }, omega: { x: 0, y: 0, z: 0 }, mass: s.mass, fuel: 100, crashed: null,
      controls: { pitch: 0, roll: 0, yaw: 0, throttle: 0, brake: 0, trim: 0, flaps: 0, gear: 1, spoilers: 0, reverse: false, parkBrake: false },
      out: { ias: 0, cas: 0, tas: 0, gs: 0, mach: 0, alt: 0, agl: 0, vs: 0, pitch: 0, bank: 0, hdg: 0, track: 0, aoa: 0, beta: 0, ball: 0, g: 1, turn: 0, rpm: [0, 0], n1: [0, 0], power: 0, flow: 0, oilT: 80, flapDeg: 0, gearPos: 1, spoiler: 0, ail: 0, elev: 0, rud: 0, stalled: false, buffet: 0, warn: false, shake: 0, onGround: false, wow: [false, false, false], surface: 'air', legs: [0, 0, 0], steer: 0, engines: [true, true], lights: { nav: true, beacon: true, strobe: true, landing: false } },
      reset(p) { Object.assign(c.pos, { x: p.x, y: p.y, z: p.z }); e.set(p.pitch, -p.hdg, 0); q.setFromEuler(e); sp = p.speed; c.controls.throttle = p.throttle; c.controls.flaps = p.flaps; c.controls.gear = p.gear; c.crashed = null; c.step(1e-6, CW.env); },
      crash(why) { if (c.crashed) return; c.crashed = why; sp = 0; CW.emit('crash', { why, x: c.pos.x, y: c.pos.y, z: c.pos.z }); }, failEngine(n) { c.out.engines[n] = false; }, setEngine(on) { c.out.engines.fill(on); },
      step(dt, env) {
        const k = c.controls, r = c.out; if (c.crashed) return; env.ground(c.pos.x, c.pos.z, g); env.wind(c.pos.x, c.pos.y, c.pos.z, 0, wd);
        const on = c.pos.y - g.h - s.cgH < 0.05; e.setFromQuaternion(q); sp = damp(sp, r.engines[0] ? s.v.no * k.throttle : 0, on && k.brake ? 1 : 0.12, dt);
        e.x = clamp(e.x + k.pitch * 0.4 * dt * clamp(sp / s.v.r, 0, 1), on ? s.restPitch : -1.2, 1.2); if (on) { e.z = 0; e.y -= k.yaw * 0.3 * dt * clamp(sp / 5, 0, 1); } else { e.z = clamp(e.z - k.roll * dt, -1.2, 1.2); e.y += Math.tan(e.z) * 9.8 / Math.max(20, sp) * dt; } q.setFromEuler(e);
        f.set(0, 0, -1).applyQuaternion(q); const lift = sp > s.v.s1 ? 0 : -(s.v.s1 - sp) * 0.3; c.vel.x = f.x * sp + (on ? 0 : wd.x); c.vel.y = on && (sp < s.v.r || k.pitch <= 0) ? 0 : f.y * sp + lift; c.vel.z = f.z * sp + (on ? 0 : wd.z);
        c.pos.x += c.vel.x * dt; c.pos.y += c.vel.y * dt; c.pos.z += c.vel.z * dt; env.ground(c.pos.x, c.pos.z, g); const was = r.onGround;
        if (c.pos.y < g.h + s.cgH + 0.02) { if (!was && r.vs < -6) c.crash('hard'); if (g.surface === 'water') c.crash('water'); c.pos.y = g.h + s.cgH; }
        r.onGround = c.pos.y < g.h + s.cgH + 0.05; if (r.onGround && !was && dt > 1e-4) CW.emit('touchdown', { vs: r.vs, gs: sp, ias: sp, pitch: e.x, bank: -e.z, crab: 0, g: 1.2, x: c.pos.x, z: c.pos.z, hdg: r.hdg, bounce: 0 }); if (!r.onGround && was) CW.emit('liftoff', { x: c.pos.x, z: c.pos.z });
        r.ias = r.cas = r.tas = sp; r.gs = Math.hypot(c.vel.x, c.vel.z); r.alt = c.pos.y; r.agl = c.pos.y - g.h - s.cgH; r.vs = c.vel.y; r.pitch = e.x; r.bank = -e.z; r.hdg = CW.wrap2(-e.y); r.track = CW.wrap2(Math.atan2(c.vel.x, -c.vel.z)); r.turn = -Math.tan(e.z) * 9.8 / Math.max(20, sp);
        r.power = k.throttle; r.rpm[0] = r.engines[0] ? CW.lerp(s.rpmIdle || 0, s.rpmMax || 0, k.throttle) : 0; r.n1[0] = r.n1[1] = CW.lerp(0.2, 1, k.throttle); r.flapDeg = damp(r.flapDeg, s.flaps[k.flaps], 1, dt); r.gearPos = damp(r.gearPos, k.gear, 0.6, dt); r.ail = k.roll; r.elev = k.pitch; r.rud = k.yaw; r.surface = r.onGround ? g.surface : 'air'; r.wow.fill(r.onGround); r.stalled = r.warn = !r.onGround && sp < s.v.s1;
      } };
    return c;
  });
  need('Auto', () => c => ({ on: false, mode: {}, engage(m) { this.on = true; this.mode = m; CW.emit('autopilot', { on: true }); }, off() { if (this.on) CW.emit('autopilot', { on: false }); this.on = false; }, step() { c.controls.roll = 0; c.controls.pitch = clamp(-c.out.pitch * 2, -1, 1); } }));
  need('input', () => {
    const down = new Set(), by = {}; for (const a of CW.ACTIONS) for (const k of a.keys) by[k] = a;
    return { look: { dx: 0, dy: 0, wheel: 0, zoom: false }, stick: { x: 0, y: 0 }, held: id => CW.ACTIONS.find(a => a.id === id).keys.some(k => down.has(k)), clear() { down.clear(); }, reset: no, frame: no,
      init() {
        addEventListener('keydown', e => { const a = by[e.code]; if (!a || /INPUT|SELECT/.test(e.target.tagName)) return; if (CW.state() === 'play') e.preventDefault(); if (!e.repeat && !a.hold) CW.emit('action', { id: a.id }); down.add(e.code); }); addEventListener('keyup', e => down.delete(e.code));
        const v = CW.$('view'); let on = false; v.addEventListener('pointerdown', () => { on = true; }); addEventListener('pointerup', () => { on = false; }); addEventListener('pointermove', e => { if (on) { this.look.dx += e.movementX; this.look.dy += e.movementY; } }); v.addEventListener('wheel', e => { this.look.wheel += e.deltaY; }, { passive: true });
        CW.on('action', a => { const c = CW.sim.craft; if (!c || CW.state() !== 'play') return; const k = c.controls; if (a.id === 'flapsDown') k.flaps = Math.min(k.flaps + 1, c.spec.flaps.length - 1); if (a.id === 'flapsUp') k.flaps = Math.max(0, k.flaps - 1); if (a.id === 'gear' && c.spec.retract) k.gear = 1 - k.gear; });
      },
      step(dt, c, forced) { const k = c.controls, h = this.held, ax = (a, b) => (h(b) ? 1 : 0) - (h(a) ? 1 : 0); k.pitch = damp(k.pitch, ax('noseDown', 'noseUp'), 6, dt); k.roll = damp(k.roll, ax('rollL', 'rollR'), 6, dt); k.yaw = damp(k.yaw, ax('yawL', 'yawR'), 6, dt); k.throttle = clamp(k.throttle + ax('thrDown', 'thrUp') * 0.5 * dt, 0, 1); k.brake = h('brake') ? 1 : 0; if (forced) Object.assign(k, forced); } };
  });
  need('touch', () => ({ init: no, show: no, frame: no }));

  need('World', () => {
    const W = { scene: new THREE.Scene(), inner: new THREE.Scene() }; let R;
    const day = new THREE.Color();
    W.init = async canvas => {
      R = W.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); R.outputEncoding = THREE.sRGBEncoding; R.toneMapping = THREE.ACESFilmicToneMapping; R.autoClear = false;
      for (const s of [W.scene, W.inner]) { const l = new THREE.DirectionalLight(0xffffff, 1.6); l.name = 'sun'; s.add(l, l.target, new THREE.HemisphereLight(0xbfd6e6, 0x556644, 0.8)); }
      W.scene.fog = new THREE.Fog(0xbfd6e6, 4000, 40000);
      const n = 220, g = new THREE.PlaneGeometry(CW.LAND.size, CW.LAND.size, n, n); g.rotateX(-Math.PI / 2); const p = g.attributes.position, col = new Float32Array(p.count * 3);
      for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), h = CW.roughHeight(x, z); p.setY(i, h - 0.3); day.copy(CW.lin(h < 0 ? '#12384F' : h > CW.LAND.snow ? '#E9EEF3' : h > 900 ? '#77736C' : h > 300 ? '#3E4F2A' : '#6E7F42')); col[i * 3] = day.r; col[i * 3 + 1] = day.g; col[i * 3 + 2] = day.b; }
      g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals(); W.scene.add(new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true })));
      const sea = new THREE.Mesh(new THREE.PlaneGeometry(2e5, 2e5), new THREE.MeshLambertMaterial({ color: CW.lin('#12384F') })); sea.rotation.x = -Math.PI / 2; W.scene.add(sea);
      const flat = (f, u, v, l, w, c, up) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(l, w), new THREE.MeshLambertMaterial({ color: CW.lin(c), polygonOffset: true, polygonOffsetFactor: -up * 4, polygonOffsetUnits: -up * 4 })), a = f.at(u, v); m.rotation.set(-Math.PI / 2, 0, Math.PI / 2 - f.hdg); m.rotation.order = 'YXZ'; m.rotation.set(-Math.PI / 2, Math.PI / 2 - f.hdg, 0); m.position.set(a.x, CW.padHeight(f, a.x, a.z) + up * 0.02, a.z); if (f.rise) m.rotateY(-Math.atan(f.rise / f.len)); W.scene.add(m); };
      for (const id of CW.FIELD_IDS) { const f = CW.FIELDS[id]; flat(f, 0, 0, f.pad.u * 2, f.pad.v * 2, '#6E7F42', 1); flat(f, 0, 0, f.len, f.wid, '#4A4B4C', 3); for (let u = -f.len / 2 + 30; u < f.len / 2; u += 61) flat(f, u, 0, 36, 0.9, '#ffffff', 4); for (const a of f.apron) flat(f, a.u, a.v, a.hu * 2, a.hv * 2, '#77787a', 3); }
    };
    W.ready = async () => {}; W.obstacle = () => null;
    W.ground = (x, z, o) => { const h = CW.roughHeight(x, z), w = CW.waterAt(x, z, h), e = 4; if (w > h) { o.h = w; o.surface = 'water'; o.nx = o.nz = 0; o.ny = 1; return o; } const a = CW.roughHeight(x + e, z) - CW.roughHeight(x - e, z), b = CW.roughHeight(x, z + e) - CW.roughHeight(x, z - e), l = Math.hypot(a, 2 * e, b); o.h = h; o.nx = -a / l; o.ny = 2 * e / l; o.nz = -b / l; o.surface = CW.fieldSurface(x, z) || (h > CW.LAND.snow ? 'snow' : h > 900 ? 'rock' : 'grass'); return o; };
    W.update = (dt, cam) => { const s = CW.sunAt(CW.wx.hour), n = s.moon ? 0.03 : 1; for (const sc of [W.scene, W.inner]) { const l = sc.getObjectByName('sun'); l.position.set(s.dir.x, s.dir.y, s.dir.z).multiplyScalar(100); l.intensity = 1.6 * n; sc.children.find(o => o.isHemisphereLight).intensity = 0.8 * (n < 1 ? 0.08 : 1); } day.copy(CW.lin('#BFD6E6')).multiplyScalar(n < 1 ? 0.02 : 1); R.setClearColor(day); W.scene.fog.color.copy(day); W.scene.fog.far = CW.wx.vis; W.scene.fog.near = CW.wx.vis * 0.05; };
    const sum = { calls: 0, triangles: 0 };
    W.render = (dt, cam, inner) => { R.clear(); R.render(W.scene, cam); sum.calls = R.info.render.calls; sum.triangles = R.info.render.triangles; if (inner) { R.clearDepth(); R.render(W.inner, inner); sum.calls += R.info.render.calls; sum.triangles += R.info.render.triangles; } };
    W.resize = (w, h) => { R.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5)); R.setSize(w, h, false); };
    W.info = () => ({ calls: sum.calls, triangles: sum.triangles, geometries: R.info.memory.geometries, textures: R.info.memory.textures, programs: R.info.programs.length });
    W.fx = no; W.mapImage = n => { const c = document.createElement('canvas'); c.width = c.height = n; return c; }; return W;
  });

  need('Planes', () => ({ build(id) {
    const s = CW.SPEC[id], root = new THREE.Group(), body = new THREE.Group(), w = s.jet ? 3.95 : 1.1; root.add(body);
    box(w, w, s.len * 0.9, '#EEF1F2', 0, 0, (s.noseZ + s.tailZ) / 2, body); box(s.span, s.jet ? 0.5 : 0.18, s.chord, '#EEF1F2', 0, s.wingY, s.wingZ, root); box(s.span * 0.32, 0.12, s.chord * 0.6, '#0F6E78', 0, 0.3, s.tailZ - s.chord * 0.4, body); box(0.15, s.height * 0.45, s.chord * 0.7, '#E2583E', 0, s.height * 0.3, s.tailZ - s.chord * 0.4, body);
    for (const g of s.gear) { const m = new THREE.Mesh(new THREE.CylinderGeometry(g.r, g.r, g.r * 0.6, 16), new THREE.MeshStandardMaterial({ color: 0x111111 })); m.rotation.z = Math.PI / 2; m.position.set(g.x, g.y + g.r, g.z); body.add(m); }
    const prop = s.jet ? null : box(0.12, s.propR * 2, 0.06, '#222222', 0, 0, s.noseZ + 0.05, root);
    return { root, wingEye: null, setInside(on) { body.visible = !on; }, update(c, dt) { if (prop && c) prop.rotation.z += c.out.rpm[0] / 60 * CW.TAU * dt; }, still: no, dispose() { root.traverse(o => { if (o.geometry) { o.geometry.dispose(); o.material.dispose(); } }); } };
  }, side: () => document.createElement('canvas') }));
  need('Cockpit', () => ({ build(id) {
    const s = CW.SPEC[id], root = new THREE.Group(), cv = document.createElement('canvas'), x = cv.getContext('2d'); cv.width = 512; cv.height = 128; const t = CW.tex(cv), w = s.jet ? 3.4 : 1.1; let n = 0;
    box(w, 0.42, 0.05, '#2a2d30', 0, s.eye.y - 0.42, s.eye.z - 0.72, root); const p = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.15), new THREE.MeshBasicMaterial({ map: t })); p.position.set(s.eye.x, s.eye.y - 0.32, s.eye.z - 0.69); root.add(p);
    return { root, zoom: { yaw: 0, pitch: -0.42, fov: 26 }, update(c) { if (n++ % 6) return; const o = c.out; x.fillStyle = '#101214'; x.fillRect(0, 0, 512, 128); x.fillStyle = '#fff'; x.font = '700 40px B612,sans-serif'; x.fillText(CW.kt(o.ias).toFixed(0) + ' kt  ' + CW.ft(o.alt).toFixed(0) + ' ft', 16, 52); x.fillText(CW.hdg3(o.hdg) + '  ' + CW.fpm(o.vs).toFixed(0) + ' fpm', 16, 106); t.needsUpdate = true; }, dispose() { root.traverse(o => { if (o.geometry) { o.geometry.dispose(); o.material.dispose(); } }); t.dispose(); } };
  } }));

  need('audio', () => ({ init: no, frame: no, silence: no, play: no }));
  need('hud', () => { let e; return { init() { e = document.createElement('div'); e.style.cssText = 'position:absolute;left:50%;bottom:16px;transform:translateX(-50%);background:var(--plate);padding:8px 16px;font:700 20px var(--f-text);white-space:nowrap'; CW.$('hud').append(e); }, show(on) { CW.$('hud').hidden = !on; }, reset: no, resize: no, say: no, frame(dt, s) { const o = s.craft.out; e.textContent = CW.kt(o.ias).toFixed(0) + ' kt · ' + CW.ft(o.alt).toFixed(0) + ' ft · ' + CW.hdg3(o.hdg) + ' · ' + Math.round(s.craft.controls.throttle * 100) + '%'; } }; });
  need('LESSONS', () => []); need('CHALLENGES', () => []);
  need('flights', () => ({ init: no, begin: no, step: no, end: no, phase: () => null }));
  need('menus', () => {
    const M = { cur: null, init: no, hide() { M.cur = null; CW.$('screens').textContent = ''; },
      show(n) {
        M.hide(); M.cur = n; const d = document.createElement('div'); d.id = n; d.style.cssText = 'position:absolute;left:0;top:0;bottom:0;width:min(320px,100%);overflow:auto;padding:24px;background:var(--paper);pointer-events:auto;display:flex;flex-direction:column;gap:8px'; const h = document.createElement('h1'); h.textContent = n === 'title' ? CW.NAME : n; h.style.cssText = 'font:600 40px var(--f-title);margin:0'; d.append(h);
        const b = (t, f) => { const q = document.createElement('button'); q.textContent = t; q.onclick = f; q.style.minHeight = '48px'; d.append(q); return q; };
        if (n === 'title') { b('Fly now', () => CW.app.start({})); for (const c of CW.CRAFT_IDS) for (const s of ['runway', 'final']) b(c + ', ' + s, () => CW.app.start({ craft: c, field: c === 'isobar' ? 'merrin' : 'alder', start: s })); b('Settings', no).dataset.go = 'settings'; }
        else { if (n === 'pause') b('Resume', () => CW.app.resume()); b('Restart', () => CW.app.restart()); b('Leave', () => CW.app.menu()); } CW.$('screens').append(d); d.querySelector('button').focus();
      } }; return M;
  });
  CW.standins = miss; if (CW.testing && miss.length) console.info('Crosswind stand-ins: ' + miss.join(', '));
})();
