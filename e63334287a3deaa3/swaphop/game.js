/* Swaphop: drawing, sound and controls. The course and the movement are in core.js. Everything here is made in code: blocks are
   boxes, their studs and signs are drawn on small canvases, sounds are Web Audio, and the runner is MotionKit's brick body. */
(async function () {
  'use strict';
  const T = THREE, G = window.SH, { S, P, BLOCKS, PADS, inp } = G, $ = id => document.getElementById(id), touch = matchMedia('(pointer:coarse)').matches || /[?&]touch/.test(location.search);
  document.body.classList.toggle('touch', touch); const save = { get best() { try { return +localStorage.getItem('swaphop:best') || 0; } catch (e) { return 0; } }, set best(v) { try { localStorage.setItem('swaphop:best', v); } catch (e) {} } };
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, tone = MotionFigure.color;   // tone: a colour as it should look on screen, made ready for the lights

  // ---- the scene: flat bright colours, one sun, square clouds below
  const R = new T.WebGLRenderer({ canvas: $('gl'), antialias: !touch }), scene = new T.Scene(), cam = new T.PerspectiveCamera(62, 1, 0.1, 260), SKY = 0x5cc3ff, SUN = [0.62, 0.62];
  scene.background = new T.Color(SKY);   // the sky and the fog skip the lights, so neither is toned
  scene.fog = new T.Fog(SKY, 45, 130); R.outputEncoding = T.sRGBEncoding; R.shadowMap.enabled = !touch;
  scene.add(new T.HemisphereLight(0xffffff, tone(0x9fb6d6), SUN[0])); const sun = new T.DirectionalLight(tone(0xfff4dd), SUN[1]); scene.add(sun, sun.target);
  if (!touch) { sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); const c = sun.shadow.camera; c.left = c.bottom = -16; c.right = c.top = 16; c.far = 60; sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03; }
  function size() { R.setPixelRatio(Math.min(devicePixelRatio, touch ? 1.5 : 2)); R.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.fov = innerWidth < innerHeight ? 74 : 62; cam.updateProjectionMatrix(); } addEventListener('resize', size); size();

  // ---- textures: one stud to a tile, with a mark on the swap blocks so nobody has to tell orange from blue
  function tile(mark) {
    const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 128, 128);
    x.fillStyle = 'rgba(0,0,0,.2)'; x.beginPath(); x.arc(67, 69, 36, 0, 7); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(64, 64, 35, 0, 7); x.fill(); x.strokeStyle = 'rgba(0,0,0,.13)'; x.lineWidth = 3; x.stroke();
    x.fillStyle = 'rgba(0,0,0,.5)'; if (mark === 'A') { x.beginPath(); x.moveTo(64, 42); x.lineTo(85, 79); x.lineTo(43, 79); x.fill(); } if (mark === 'B') { x.beginPath(); x.arc(64, 64, 19, 0, 7); x.fill(); }
    if (mark === 'kill') { x.fillStyle = '#fff'; x.fillRect(0, 0, 128, 128); x.strokeStyle = 'rgba(60,0,10,.55)'; x.lineWidth = 15; x.beginPath(); x.moveTo(34, 34); x.lineTo(94, 94); x.moveTo(94, 34); x.lineTo(34, 94); x.stroke(); }
    const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t;
  }
  const TEX = { solid: tile(''), A: tile('A'), B: tile('B'), kill: tile('kill') }, COL = { A: 0xff7a1a, B: 0x1f7bff, kill: 0xff1f3a }, mats = {};
  const mat = (tex, col, glow) => mats[tex + col + !!glow] = mats[tex + col + !!glow] || new T.MeshLambertMaterial({ map: tex ? TEX[tex] : null, color: tone(col), emissive: glow ? tone(col) : 0, emissiveIntensity: glow ? 0.45 : 0 });
  function slab(w, h, d) { const g = new T.BoxGeometry(w, h, d), u = g.attributes.uv, n = g.attributes.normal; for (let i = 0; i < u.count; i++) { const X = Math.abs(n.getX(i)) > 0.5, Y = Math.abs(n.getY(i)) > 0.5; u.setXY(i, u.getX(i) * Math.round(X ? d : w), u.getY(i) * Math.max(1, Math.round(Y ? d : h))); } return g; }
  for (const b of BLOCKS) {
    const key = b.kind === 'A' || b.kind === 'B' || b.kind === 'kill' ? b.kind : 'solid', col = COL[b.kind] || b.col, top = mat(key, col, b.kind === 'kill'), side = b.kind === 'kill' ? top : mat('', col), g = slab(b.w, b.h, b.d);
    b.mesh = new T.Mesh(g, [side, side, top, side, side, side]); b.mesh.castShadow = b.mesh.receiveShadow = true; b.box = new T.Group(); b.box.add(b.mesh);
    if (key === 'A' || key === 'B') { b.ghost = new T.LineSegments(new T.EdgesGeometry(g), new T.LineBasicMaterial({ color: tone(key === 'A' ? 0xb84a00 : 0x0b45b0) })); const haze = new T.Mesh(g, new T.MeshBasicMaterial({ color: tone(col), transparent: true, opacity: 0.16, depthWrite: false })); b.ghost.add(haze); b.box.add(b.ghost); }
    scene.add(b.box);
  }
  { // the finish: a square arch
    const e = G.END, g = new T.Group(), m = mat('', 0x14213d), y = mat('', 0xffd23f); [-2.6, 2.6].forEach(x => { const p = new T.Mesh(new T.BoxGeometry(0.7, 4, 0.7), m); p.position.set(x, 2, 0); g.add(p); }); for (let i = 0; i < 8; i++) for (let j = 0; j < 2; j++) { const q = new T.Mesh(new T.BoxGeometry(0.74, 0.5, 0.7), (i + j) % 2 ? m : y); q.position.set(-2.6 + i * 0.743, 4.2 + j * 0.5, 0); g.add(q); } g.position.set(e.x, e.y, e.z + 1); g.traverse(o => { o.castShadow = true; }); scene.add(g);
    const N = 90, c = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), new T.MeshLambertMaterial({ color: 0xffffff }), N), o = new T.Object3D(); let r = 7; const rnd = () => (r = r * 16807 % 2147483647) / 2147483647;
    for (let i = 0; i < N; i++) { const far = i % 3, x = (rnd() - 0.5) * 90; o.position.set(far ? x : Math.sign(x) * (22 + Math.abs(x) * 0.6), far ? -13 - rnd() * 7 : 2 + rnd() * 15, rnd() * (e.z + 90) - 30); o.scale.set(5 + rnd() * 9, 1.4 + rnd() * 1.6, 4 + rnd() * 6); o.updateMatrix(); c.setMatrixAt(i, o.matrix); } c.frustumCulled = false; scene.add(c);
  }
  // a square shadow straight down shows where you will land; crumbs fly when you jump, land or fall
  const spot = new T.Mesh(new T.PlaneGeometry(0.8, 0.8).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: 0x0a1530, transparent: true, opacity: 0.35, depthWrite: false })); scene.add(spot);
  const BITS = 48, bits = new T.InstancedMesh(new T.BoxGeometry(0.16, 0.16, 0.16), new T.MeshLambertMaterial({ color: 0xffffff }), BITS), bit = Array.from({ length: BITS }, () => ({ t: 0, p: [0, 0, 0], v: [0, 0, 0] })), O = new T.Object3D(); let bn = 0; bits.frustumCulled = false; scene.add(bits); bit.forEach((_, i) => bits.setColorAt(i, new T.Color(0xffffff)));
  function burst(x, y, z, n, col) { if (calm) n = Math.ceil(n / 3); const c = tone(col); while (n--) { const q = bit[bn], a = Math.random() * 7; q.t = 0.5; q.p = [x, y + 0.1, z]; q.v = [Math.cos(a) * 3, 2 + Math.random() * 4, Math.sin(a) * 3]; bits.setColorAt(bn, c); bn = (bn + 1) % BITS; } bits.instanceColor.needsUpdate = true; }

  // ---- sound
  let ac = null, mute = false; try { mute = localStorage.getItem('swaphop:mute') === '1'; } catch (e) {}
  function beep(f, f2, d, type, vol, at) { if (!ac || mute) return; const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + (at || 0); o.type = type || 'square'; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f2 || f, t + d); g.gain.setValueAtTime(vol || 0.05, t); g.gain.exponentialRampToValueAtTime(0.0008, t + d); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + d); }
  const tr = (en, vars) => (window.BackRoomLang ? BackRoomLang.t(en, vars) : en.replace(/\{(\w+)\}/g, (m, k) => vars[k]));   // the words in Spanish (es.js), or as they are
  function setMute(v) { mute = v; try { localStorage.setItem('swaphop:mute', v ? '1' : '0'); } catch (e) {} $('mute').textContent = 'Sound: ' + (v ? 'off' : 'on'); } setMute(mute);

  // ---- the runner
  await MotionKit.load('../motionkit/clips/'); const kit = { all: { exaggerate: 60, overlap: 12 }, idle: 'idle', walk: 'walk', run: 'run armSwing=70', sprint: 'sprint armSwing=66', jump: 'jumpHigh legPush=70 armSwing=62' };
  await Promise.all(['idle', 'walk', 'run', 'sprint', 'jumpHigh'].map(MotionKit.need)); const fig = await MotionFigure.body('blocks', undefined, { shirt: 0xff4f79, pants: 0x24407a, hair: 0x3b2417 }), me = new MotionKit.Actor(fig.body, kit); fig.group.traverse(o => { if (o.isMesh) o.castShadow = true; }); scene.add(fig.group);
  let wasAir = false; me.ground = () => S.on ? S.y : -1e4;
  function pose(dt, x, y, z) {
    const air = !S.on; if (air && !wasAir) { me.jumpFall(); if (S.vy > 0) me.S.t = me.S.TL.t0; me.sw = 0.5; } wasAir = air;
    me.vel[0] = S.vx; me.vel[1] = S.vz; me.go(S.vx, S.vz); me.pos[0] = x; me.pos[1] = y; me.pos[2] = z; if (me.air) me.vy = air ? S.vy / P.JUMP * me.S.TL.v : -1; me.update(dt); me.pos[0] = x; me.pos[1] = y; me.pos[2] = z; fig.apply(me.pose, dt); fig.group.position.set(x, y, z); fig.group.rotation.y = me.yaw;
  }

  // ---- controls: keys and mouse, or a stick, a jump button and dragging
  let yaw = 0, pitch = 0.42, playing = false, held = false, said = null; const key = {}, st = { x: 0, y: 0 }; let tJump = false;
  const turn = (dx, dy, k) => { yaw -= dx * k; pitch = Math.max(-0.1, Math.min(1.2, pitch + dy * k)); };
  addEventListener('keydown', e => { if (e.code === 'KeyM' && !e.repeat) setMute(!mute); if (e.code === 'Space') { if (!e.repeat) held = playing; if (held) e.preventDefault(); } if (!playing || S.won) return; key[e.code] = 1; if (e.code === 'KeyR' && !e.repeat) G.spawn(S.pad); if (e.code === 'Escape') pause(); if (/^(Space|Arrow)/.test(e.code)) e.preventDefault(); });
  addEventListener('keyup', e => { key[e.code] = 0; if (e.code === 'Space' && held) { held = false; e.preventDefault(); } });   // (held: a jump still down after the finish must not press the button on the card)
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
  const drop = () => { for (const k in key) key[k] = 0; st.x = st.y = 0; tJump = false; $('stick').firstElementChild.style.transform = ''; }; addEventListener('blur', drop);
  document.addEventListener('mousemove', e => { if (playing && document.pointerLockElement) turn(e.movementX, e.movementY, 0.0024); }); document.addEventListener('pointerlockchange', () => { if (!document.pointerLockElement && playing && !touch && !S.won) pause(); });
  $('gl').addEventListener('click', lock); function lock() { if (touch || !playing) return; try { const p = $('gl').requestPointerLock(); if (p && p.catch) p.catch(() => {}); } catch (e) {} }
  function finger(el, down, move, up) { let id = null; el.addEventListener('pointerdown', e => { if (id !== null) return; e.preventDefault(); id = e.pointerId; try { el.setPointerCapture(id); } catch (_) {} down(e); }); el.addEventListener('pointermove', e => { if (e.pointerId === id) move(e); }); const end = e => { if (e.pointerId === id) { id = null; up(e); } }; el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end); }
  const push = e => { const r = $('stick').getBoundingClientRect(); let x = (e.clientX - r.left) / r.width * 2 - 1, y = (e.clientY - r.top) / r.height * 2 - 1; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } st.x = x; st.y = y; $('stick').firstElementChild.style.transform = `translate(${x * 38}px,${y * 38}px)`; };
  finger($('stick'), push, push, () => { st.x = st.y = 0; $('stick').firstElementChild.style.transform = ''; }); finger($('jump'), () => { tJump = true; }, () => {}, () => { tJump = false; }); let lx = 0, ly = 0; finger($('look'), e => { lx = e.clientX; ly = e.clientY; }, e => { turn(e.clientX - lx, e.clientY - ly, 0.006); lx = e.clientX; ly = e.clientY; }, () => {});
  function read() {
    let r = (key.KeyD || key.ArrowRight || 0) - (key.KeyA || key.ArrowLeft || 0), f = (key.KeyW || key.ArrowUp || 0) - (key.KeyS || key.ArrowDown || 0); if (touch && Math.hypot(st.x, st.y) > 0.15) { r = st.x; f = -st.y; } const l = Math.max(1, Math.hypot(r, f)), s = Math.sin(yaw), c = Math.cos(yaw); inp.x = (f * s - r * c) / l; inp.z = (f * c + r * s) / l; inp.jump = !!(key.Space || tJump);
  }

  // ---- menus
  const best = () => { $('best').textContent = save.best ? tr('Your best time: {t} seconds.', { t: save.best.toFixed(1) }) : ''; }; best();
  function start(fresh) { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); if (fresh) { G.reset(); me.yaw = yaw = 0; pitch = 0.42; } playing = true; $('menu').hidden = $('won').hidden = true; $('hud').hidden = $('side').hidden = false; document.body.classList.add('playing'); if (document.activeElement) document.activeElement.blur(); stage(); lock(); }
  function pause() { if (!playing || S.won) return; playing = false; drop(); if (document.pointerLockElement) document.exitPointerLock(); document.body.classList.remove('playing'); $('menu').hidden = false; $('play').textContent = 'Keep going'; $('again').hidden = false; best(); $('play').focus(); }
  function win() { playing = false; drop(); if (document.pointerLockElement) document.exitPointerLock(); document.body.classList.remove('playing'); const t = S.run, old = save.best, rec = !old || t < old; if (rec) save.best = +t.toFixed(2); said = () => { $('result').textContent = tr(S.falls === 1 ? '{t} seconds, 1 fall.' : '{t} seconds, {n} falls.', { t: t.toFixed(1), n: S.falls }) + ' ' + (rec ? (old ? tr('That beats your {t}.', { t: old.toFixed(1) }) : tr('That is the time to beat.')) : tr('Your best is {t}.', { t: old.toFixed(1) })); }; said(); $('won').hidden = false; $('hud').hidden = $('side').hidden = true; $('replay').focus(); }
  function stage() { $('sName').textContent = `${S.pad + 1}/${PADS.length} ${tr(PADS[S.pad].name)}`; $('sTip').textContent = tr(PADS[S.pad].tip); }
  document.addEventListener('backroom:lang', () => { best(); stage(); if (said) said(); });
  $('play').onclick = () => start(false); $('again').onclick = $('replay').onclick = () => start(true); $('menuBtn').onclick = pause; $('mute').onclick = () => setMute(!mute);

  function events() {
    for (const e of S.ev) {
      if (e.type === 'jump') { beep(S.side ? 330 : 420, S.side ? 560 : 700, 0.12); burst(S.x, S.y, S.z, 5, 0xffffff); }
      if (e.type === 'land' && e.v > 5) { beep(130, 70, 0.08, 'triangle', 0.12); burst(S.x, S.y, S.z, 4, 0xffffff); }
      if (e.type === 'die') { beep(300, 70, 0.35, 'sawtooth', 0.06); burst(e.x, e.y + 0.8, e.z, 18, 0xff4f79); } if (e.type === 'spawn') { eye = null; }
      if (e.type === 'pad') { stage(); [523, 659, 784].forEach((f, i) => beep(f, f, 0.14, 'square', 0.05, i * 0.08)); burst(S.x, S.y, S.z, 14, 0xffd23f); }
      if (e.type === 'win') { [523, 659, 784, 1047].forEach((f, i) => beep(f, f, 0.22, 'square', 0.05, i * 0.11)); burst(S.x, S.y + 1, S.z, 30, 0xffd23f); setTimeout(win, 700); }
    } S.ev.length = 0;
  }
  // ---- every frame
  let last = performance.now(), acc = 0, eye = null, px = S.x, py = S.y, pz = S.z, shown = ''; const look = new T.Vector3();
  function frame(now) {
    const dt = Math.min(0.1, Math.max(0, (now - last) / 1000)); last = now; if (playing) { read(); acc += dt; while (acc >= P.DT) { px = S.x; py = S.y; pz = S.z; G.step(); acc -= P.DT; if (S.ev.some(e => e.type === 'spawn')) { px = S.x; py = S.y; pz = S.z; } } events(); }
    const k = playing ? acc / P.DT : 1, x = px + (S.x - px) * k, y = py + (S.y - py) * k, z = pz + (S.z - pz) * k; pose(dt || 1e-3, x, y, z);
    for (const b of BLOCKS) { b.box.position.set(b.x, b.y - b.h / 2, b.z); if (b.ghost) { const on = G.there(b) && !b.skip; b.mesh.visible = on; b.ghost.visible = !on; } }
    let floor = -99; for (const b of BLOCKS) if (b.kind !== 'kill' && b.mesh.visible && Math.abs(x - b.x) < b.w / 2 + 0.2 && Math.abs(z - b.z) < b.d / 2 + 0.2 && b.y <= y + 0.05) floor = Math.max(floor, b.y); spot.visible = floor > -99; spot.position.set(x, floor + 0.02, z);
    bit.forEach((q, i) => { if (q.t > 0) { q.t -= dt; q.v[1] -= 16 * dt; for (let j = 0; j < 3; j++) q.p[j] += q.v[j] * dt; } O.position.fromArray(q.p); O.scale.setScalar(Math.max(0, q.t * 2)); O.updateMatrix(); bits.setMatrixAt(i, O.matrix); }); bits.instanceMatrix.needsUpdate = true;
    // the camera follows, with its height smoothed so jumps do not shake the view; the menu shows the course from the side
    if (!eye) eye = { y }; eye.y += (y - eye.y) * (1 - Math.exp(-dt * 7)); const far = innerWidth < innerHeight ? 8.5 : 7.5, menu = !playing && !S.going && !S.won, Y = menu ? 0.5 : yaw, H = menu ? 0.34 : pitch; look.set(x, eye.y + 1.5, z); cam.position.set(x - Math.sin(Y) * Math.cos(H) * far, eye.y + 1.5 + Math.sin(H) * far, z - Math.cos(Y) * Math.cos(H) * far); cam.lookAt(look);
    sun.position.set(x + 9, eye.y + 20, z - 8); sun.target.position.set(x, eye.y, z);
    const h = S.run.toFixed(1) + '|' + S.falls + '|' + S.side; if (h !== shown) { shown = h; $('time').textContent = S.run.toFixed(1); $('falls').textContent = S.falls; $('side').children[0].classList.toggle('on', !S.side); $('side').children[1].classList.toggle('on', !!S.side); }
    R.render(scene, cam); requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame); $('play').disabled = false; $('play').textContent = 'Play'; $('play').focus(); window.SHready = { R, start, get yaw() { return yaw; } };
})().catch(e => { document.getElementById('play').textContent = 'Could not load. Reload the page'; throw e; });
