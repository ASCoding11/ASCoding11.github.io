// Runs inside a game's page before any of its own scripts (put there by measure.mjs). It counts what the game does each
// frame, keeps track of the memory it holds, can switch the drawing off, can run the clock faster than real time, and has
// two thumbs that play. Everything is on window.__phone. Never loaded by the site itself.
(() => {
  if (window.__phone) return;
  const P = window.__phone = { frames: [], on: false, noDraw: false, gpu: null, long: [], bot: false, errors: [] };
  const R = { now: performance.now.bind(performance), date: Date, raf: requestAnimationFrame.bind(window), caf: cancelAnimationFrame.bind(window),
    st: setTimeout.bind(window), ct: clearTimeout.bind(window) };
  P.realNow = R.now;

  // ---- workers: the browser can only slow down the page's own thread, so an answer from a worker is held back for as long as
  // a processor this many times slower would still be busy with it. The worker itself says how long it was busy.
  const CPU = 1, COMPUTER = false, Work = window.Worker;
  P.noGL = COMPUTER;   // while a game loads on a computer its 3D pictures aren't drawn: this machine has no graphics card, and at that size its slow drawing would be most of the time
  if (Work && CPU > 1) window.Worker = class Worker extends Work {
    constructor(url, o) {
      super(URL.createObjectURL(new Blob([`(() => { let t = 0; const post = self.postMessage.bind(self); addEventListener('message', () => { t = performance.now(); });
        self.postMessage = (m, ...a) => { const n = performance.now(); post({ busy: n - t, m }, ...a); t = n; }; })(); importScripts(${JSON.stringify(new URL(url, location.href).href)});`])), o);
      this.due = R.now();
      super.addEventListener('message', e => {
        if (e.late) return; e.stopImmediatePropagation(); this.due += e.data.busy * CPU;
        R.st(() => { const m = new MessageEvent('message', { data: e.data.m, ports: [...e.ports] }); m.late = true; this.dispatchEvent(m); }, Math.max(0, this.due - R.now()));
      });
    }
    postMessage(...a) { this.due = Math.max(this.due, R.now()); super.postMessage(...a); }
  };

  // ---- the clock: real until P.fast(), then every frame is exactly 1/60 s of game time and runs as soon as the last one is done
  let fast = false, vnow = 0, epoch = 0, ids = 1;
  const timers = new Map(), rafs = new Map();
  const now = () => fast ? vnow : R.now();
  performance.now = now;
  const D = R.date, FD = function (...a) { return new.target ? Reflect.construct(D, a.length ? a : [FD.now()], new.target === FD ? D : new.target) : new D(FD.now()).toString(); };
  FD.now = () => fast ? Math.round(epoch + vnow) : D.now(); FD.parse = D.parse; FD.UTC = D.UTC; FD.prototype = D.prototype; window.Date = FD;
  function addTimer(fn, ms, args, every) {
    const id = ids++, t = { id, fn, args, every: every ? Math.max(4, +ms || 0) : 0, at: now() + Math.max(0, +ms || 0), h: 0 };
    timers.set(id, t); if (!fast) arm(t); return id;
  }
  function arm(t) { t.h = R.st(() => fire(t), Math.max(0, t.at - R.now())); }
  function fire(t) {
    if (!timers.has(t.id)) return;
    if (t.every) { t.at = Math.max(t.at + t.every, now() - 1000); if (!fast) arm(t); } else timers.delete(t.id);
    P.timerRuns = (P.timerRuns || 0) + 1;
    if (typeof t.fn === 'function') t.fn(...t.args); else (0, eval)(String(t.fn));
  }
  window.setTimeout = (fn, ms, ...a) => addTimer(fn, ms, a, false);
  window.setInterval = (fn, ms, ...a) => addTimer(fn, ms, a, true);
  window.clearTimeout = window.clearInterval = id => { const t = timers.get(id); if (t) { R.ct(t.h); timers.delete(id); } };
  window.requestAnimationFrame = cb => { const id = ids++; rafs.set(id, cb); ask(); return id; };
  window.cancelAnimationFrame = id => { rafs.delete(id); };
  P.resting = () => rafs.size === 0;   // nothing asked for another frame: a puzzle waiting for the player
  let asked = false, last = 0;
  function ask() { if (asked || fast || P.stopped) return; asked = true; R.raf(t => { asked = false; if (!fast) frame(t); }); }
  const C = P.c = { calls: 0, tris: 0, c2d: 0, blur: 0, grad: 0, up: 0 };
  function frame(t) {
    if (P.hidden) return;
    const list = [...rafs.values()]; rafs.clear();
    if (P.on && last) P.frames.push([t - last, 0, 0, 0, 0, 0, 0, 0]);
    last = t; for (const k in C) C[k] = 0;
    const t0 = R.now();
    for (const cb of list) { try { cb(t); } catch (e) { P.errors.push(String(e && e.message || e)); R.st(() => { throw e; }, 0); } }
    const work = R.now() - t0;
    if (P.on && P.frames.length) { const f = P.frames[P.frames.length - 1]; f[1] = work; f[2] = C.calls; f[3] = C.tris; f[4] = C.c2d; f[5] = C.blur; f[6] = C.grad; f[7] = C.up; }
    P.drew = (P.drew || 0) + (C.calls + C.c2d > 0 ? 1 : 0); P.ticks = (P.ticks || 0) + 1;
    if (P.gpu && !P.noDraw && C.calls + C.c2d > 0) { const g0 = R.now(); if (C.calls) syncGL(); if (C.c2d) sync2D(); P.gpu.push([R.now() - g0, R.now() - t0]); }
    if (P.bot) try { thumbs(t); } catch (e) { P.botError = String(e); }
    if (rafs.size || P.bot) ask();
  }
  const ch = new MessageChannel(); let pump = null;
  ch.port1.onmessage = () => pump && pump();
  // Run `seconds` of game time as fast as the machine can, as a screen of `fps` pictures a second would show it. until() can end it early.
  P.fast = (seconds, until, fps = 60) => new Promise(done => {
    if (!fast) { epoch = D.now() - R.now(); vnow = R.now(); fast = true; for (const t of timers.values()) R.ct(t.h); }
    const end = vnow + seconds * 1000, r0 = R.now();
    pump = () => {
      vnow += 1000 / fps;
      for (let guard = 0; guard < 400; guard++) {
        let next = null; for (const t of timers.values()) if (t.at <= vnow && (!next || t.at < next.at)) next = t;
        if (!next) break;
        try { fire(next); } catch (e) { P.errors.push(String(e && e.message || e)); }
      }
      frame(vnow);
      if (vnow >= end || (until && until()) || P.abort) { pump = null; done({ real: (R.now() - r0) / 1000, ended: vnow < end }); } else ch.port2.postMessage(0);
    };
    ch.port2.postMessage(0);
  });
  P.vnow = now;

  // ---- sound: in fast time a note must stop when the game's clock says so, not the sound card's
  const BAC = window.BaseAudioContext, ASN = window.AudioScheduledSourceNode, acs = P.audio = new Set();
  if (BAC) {
    const cur = Object.getOwnPropertyDescriptor(BAC.prototype, 'currentTime');
    Object.defineProperty(BAC.prototype, 'currentTime', { configurable: true, get() { const t = cur.get.call(this); if (!fast || !(this instanceof AudioContext)) return t; if (this.__v0 === undefined) { this.__v0 = vnow; this.__t0 = t; } return this.__t0 + (vnow - this.__v0) / 1000; } });
    for (const K of [ASN, window.AudioBufferSourceNode]) if (K && Object.hasOwn(K.prototype, 'start')) {
      const st = K.prototype.start; K.prototype.start = function (w, ...a) { return st.call(this, fast && this.context instanceof AudioContext ? 0 : (w || 0), ...a); };
    }
    if (ASN) { const sp = ASN.prototype.stop; ASN.prototype.stop = function (w) { if (!fast || !(this.context instanceof AudioContext)) return sp.call(this, w || 0);
      const ms = ((w || 0) - this.context.currentTime) * 1000; if (ms <= 0) return sp.call(this, 0); addTimer(() => { try { sp.call(this, 0); } catch (e) {} }, ms, [], false); }; }
    for (const n of ['AudioContext', 'webkitAudioContext']) if (window[n]) { const A = window[n]; window[n] = new Proxy(A, { construct(T, a, nt) { const c = Reflect.construct(T, a, nt); acs.add(c); return c; } }); }
  }

  // ---- memory held outside the script heap: pictures and shapes on the graphics card, canvases, decoded sounds
  const held = { tex: new Set(), buf: new Set(), rb: new Set(), cv: new Set(), snd: new Set() }, info = new WeakMap();
  const note = (kind, o) => { if (!o) return null; let r = info.get(o); if (!r) { r = { ref: new WeakRef(o), bytes: 0 }; info.set(o, r); held[kind].add(r); } return r; };
  const drop = (kind, o) => { const r = o && info.get(o); if (r) held[kind].delete(r); };
  P.held = () => { const out = {}; for (const k in held) { let b = 0, n = 0; for (const r of held[k]) { const o = r.ref.deref(); if (!o) { held[k].delete(r); continue; } n++; b += k === 'cv' ? o.width * o.height * 4 : r.bytes; } out[k] = { n, mb: +(b / 1048576).toFixed(2) }; } return out; };
  const mk = document.createElement; Document.prototype.createElement = function (n) { const e = mk.apply(this, arguments); if (/^canvas$/i.test(n)) note('cv', e); return e; };
  if (window.OffscreenCanvas) window.OffscreenCanvas = new Proxy(OffscreenCanvas, { construct(T, a, nt) { const c = Reflect.construct(T, a, nt); note('cv', c); return c; } });
  if (BAC) {
    const size = b => b.length * b.numberOfChannels * 4, cb = BAC.prototype.createBuffer, dd = BAC.prototype.decodeAudioData;
    BAC.prototype.createBuffer = function () { const b = cb.apply(this, arguments); note('snd', b).bytes = size(b); return b; };
    BAC.prototype.decodeAudioData = function (d, ok, no) { return dd.call(this, d, b => { note('snd', b).bytes = size(b); ok && ok(b); }, no); };
  }

  // ---- WebGL: what reaches the graphics card
  let ctxGL = null; const px = new Uint8Array(4);
  function syncGL() { ctxGL.__rp.call(ctxGL, 0, 0, 1, 1, ctxGL.RGBA, ctxGL.UNSIGNED_BYTE, px); }
  const BPP = f => ({ 0x881A: 8, 0x8814: 16, 0x822F: 4, 0x8C3A: 4, 0x8229: 1, 0x822B: 2, 0x81A5: 2, 0x81A6: 4, 0x88F0: 4, 0x8CAC: 4 })[f] || 4;
  for (const G of [window.WebGLRenderingContext, window.WebGL2RenderingContext]) {
    const g = G && G.prototype; if (!g) continue;
    g.__rp = g.readPixels;
    const bound = new WeakMap(), st = gl => { let s = bound.get(gl); if (!s) { s = { tex: {}, unit: 0, buf: {}, rb: null }; bound.set(gl, s); ctxGL = gl; } return s; };
    const wrap = (n, f) => { const o = g[n]; if (typeof o === 'function') g[n] = function () { return f.call(this, o, arguments); }; };
    const draw = (n, ci, ii) => wrap(n, function (o, a) { C.calls++; const m = a[0], k = a[ci]; C.tris += (m === 4 ? k / 3 : m === 5 || m === 6 ? Math.max(0, k - 2) : 0) * (ii === undefined ? 1 : a[ii]); ctxGL = this; if (!P.noDraw && !P.noGL) return o.apply(this, a); });
    draw('drawArrays', 2); draw('drawElements', 1); draw('drawArraysInstanced', 2, 3); draw('drawElementsInstanced', 1, 4); draw('drawRangeElements', 3);
    wrap('activeTexture', function (o, a) { st(this).unit = a[0]; return o.apply(this, a); });
    wrap('bindTexture', function (o, a) { st(this).tex[st(this).unit + ':' + a[0]] = a[1]; return o.apply(this, a); });
    const cur = (gl, t) => { const s = st(gl); return s.tex[s.unit + ':' + (t >= 0x8515 && t <= 0x851A ? 0x8513 : t)]; };
    const put = (gl, a, w, h, d, f, lod) => { const r = note('tex', cur(gl, a[0])); if (r) { r.faces = r.faces || {}; r.faces[a[0] + ':' + lod] = w * h * d * BPP(f); r.bytes = Object.values(r.faces).reduce((x, y) => x + y, 0) * (r.mip ? 1.33 : 1); } };
    wrap('texImage2D', function (o, a) { const s = a.length < 9 ? a[5] : null, w = s ? (s.videoWidth || s.naturalWidth || s.width) : a[3], h = s ? (s.videoHeight || s.naturalHeight || s.height) : a[4]; if (s || a[8]) C.up += w * h; put(this, a, w || 0, h || 0, 1, a[2], a[1]); return o.apply(this, a); });
    wrap('texSubImage2D', function (o, a) { const s = a.length < 9 ? a[6] : null; C.up += s ? (s.naturalWidth || s.width) * (s.naturalHeight || s.height) : a[4] * a[5]; return o.apply(this, a); });
    wrap('texImage3D', function (o, a) { put(this, a, a[3], a[4], a[5], a[2], a[1]); return o.apply(this, a); });
    wrap('texStorage2D', function (o, a) { put(this, a, a[3], a[4], a[0] === 0x8513 ? 6 : 1, a[2], 0); const r = info.get(cur(this, a[0])); if (r && a[1] > 1) { r.mip = 1; r.bytes *= 1.33; } return o.apply(this, a); });
    wrap('texStorage3D', function (o, a) { put(this, a, a[3], a[4], a[5], a[2], 0); return o.apply(this, a); });
    wrap('generateMipmap', function (o, a) { const r = info.get(cur(this, a[0]) || {}); if (r && !r.mip) { r.mip = 1; r.bytes *= 1.33; } return o.apply(this, a); });
    wrap('deleteTexture', function (o, a) { drop('tex', a[0]); return o.apply(this, a); });
    wrap('bindBuffer', function (o, a) { st(this).buf[a[0]] = a[1]; return o.apply(this, a); });
    wrap('bufferData', function (o, a) { const r = note('buf', st(this).buf[a[0]]); if (r) r.bytes = typeof a[1] === 'number' ? a[1] : a[1] ? a[1].byteLength : 0; return o.apply(this, a); });
    wrap('deleteBuffer', function (o, a) { drop('buf', a[0]); return o.apply(this, a); });
    wrap('bindRenderbuffer', function (o, a) { st(this).rb = a[1]; return o.apply(this, a); });
    wrap('renderbufferStorage', function (o, a) { const r = note('rb', st(this).rb); if (r) r.bytes = a[2] * a[3] * BPP(a[1]); return o.apply(this, a); });
    wrap('renderbufferStorageMultisample', function (o, a) { const r = note('rb', st(this).rb); if (r) r.bytes = a[1] * a[3] * a[4] * BPP(a[2]); return o.apply(this, a); });
    wrap('deleteRenderbuffer', function (o, a) { drop('rb', a[0]); return o.apply(this, a); });
    P.programs = 0; wrap('linkProgram', function (o, a) { P.programs++; return o.apply(this, a); });
  }
  // ---- 2D canvas: counted, and skipped like WebGL's drawing when it is switched off (this machine paints them with its processor, a phone with its graphics card)
  const flat = new Set(), gc = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (k) { const x = gc.apply(this, arguments); if (k === '2d' && x && !x.__seen) { x.__seen = 1; flat.add(new WeakRef(x)); } return x; };
  for (const K of [window.CanvasRenderingContext2D, window.OffscreenCanvasRenderingContext2D]) {
    const c = K && K.prototype; if (!c) continue;
    for (const m of ['drawImage', 'fill', 'stroke', 'fillRect', 'strokeRect', 'fillText', 'strokeText', 'putImageData', 'clearRect']) { const f = c[m]; if (f) c[m] = function () { if (m !== 'clearRect') C.c2d++; if (P.on && this.shadowBlur > 0) C.blur++; if (!P.noDraw) return f.apply(this, arguments); }; }
    for (const m of ['createLinearGradient', 'createRadialGradient', 'createPattern']) { const f = c[m]; if (f) c[m] = function () { C.grad++; return f.apply(this, arguments); }; }
  }
  const grab = CanvasRenderingContext2D.prototype.getImageData;
  function sync2D() { for (const r of flat) { const x = r.deref(); if (!x) { flat.delete(r); continue; } if (x.canvas.isConnected && x.canvas.width * x.canvas.height > 40000 && x.canvas.clientWidth) grab.call(x, 0, 0, 1, 1); } }
  try { new PerformanceObserver(l => { for (const e of l.getEntries()) P.long.push([Math.round(e.startTime), Math.round(e.duration)]); }).observe({ type: 'longtask', buffered: true }); } catch (e) {}

  // ---- finding and tapping things
  const NEVER = /pause|menu|leave|quit|exit|setting|sound|mute|music|full|chat|party|leader|shop|locker|feedback|help|share|invite|replay|again|home|back|login|sign|account|theme|lang|how|key|control|new game|restart|reset|give up|\bskip all|×|✕|close|friend|online|copy|photo|record|clip|news|store|buy|vote|report/i;
  P.seen = el => {
    if (!el || !el.isConnected) return false;
    const r = el.getBoundingClientRect(); if (r.width < 4 || r.height < 4 || r.bottom < 0 || r.right < 0) return false;
    const s = getComputedStyle(el); if (s.visibility === 'hidden' || s.display === 'none' || +s.opacity < 0.05) return false;
    const x = r.left + r.width / 2, y = r.top + r.height / 2; if (y > innerHeight || x > innerWidth || y < 0 || x < 0) return 'off';
    const top = document.elementFromPoint(x, y); return !!top && (top === el || el.contains(top) || top.contains(el));
  };
  // Is a loading screen still over the game? What a finger in the middle of the screen would touch says so.
  P.covered = () => { if (window.LoadScreen && LoadScreen.up) return true; for (let e = document.elementFromPoint(innerWidth / 2, innerHeight / 2); e && e !== document.body; e = e.parentElement) if (/load|splash|boot/i.test(e.id + ' ' + (e.getAttribute('class') || '')) && e.clientWidth > innerWidth * .8 && e.clientHeight > innerHeight * .8) return true; return false; };
  P.find = sel => { if (/^js:/.test(sel)) return sel; for (const el of document.querySelectorAll(sel)) if (P.seen(el)) return el; return null; };
  // The same, but scrolls a list inside the page to bring it into view first, as a player would.
  P.reach = sel => { const e = P.find(sel); if (e) return e; for (const el of document.querySelectorAll(sel)) if (el.offsetParent && el.getBoundingClientRect().width > 4) { el.scrollIntoView({ block: 'center' }); if (P.seen(el)) return el; } return null; };
  const ev = (K, type, el, o) => el.dispatchEvent(new K(type, Object.assign({ bubbles: true, cancelable: true, composed: true, view: window }, o)));
  for (const m of ['setPointerCapture', 'releasePointerCapture']) { const f = Element.prototype[m]; Element.prototype[m] = function (id) { try { return f.call(this, id); } catch (e) {} }; }
  const touches = new Map();
  // On a computer (COMPUTER): the left thumb is the W A S D keys, the right one the mouse. A game that asks for the mouse gets it (a made-up
  // click may not lock it), so looking round and the pause that Esc brings work as they do for a player.
  const keysDown = new Set(), key = (code, on) => { if (on === keysDown.has(code)) return; on ? keysDown.add(code) : keysDown.delete(code); const o = { code, key: code === 'Escape' ? code : code.slice(3).toLowerCase(), keyCode: code === 'Escape' ? 27 : code.charCodeAt(3) }; ev(KeyboardEvent, on ? 'keydown' : 'keyup', document.activeElement || document.body, o); };
  let lock = null; if (COMPUTER) { const say = e => { lock = e; Promise.resolve().then(() => document.dispatchEvent(new Event('pointerlockchange', { bubbles: true }))); };
    Object.defineProperty(document, 'pointerLockElement', { configurable: true, get: () => lock }); Element.prototype.requestPointerLock = function () { say(this); return Promise.resolve(); }; Document.prototype.exitPointerLock = () => { if (lock) say(null); }; }
  const mouse = { x: 0, y: 0 };
  function hand(kind, id, x, y) {
    if (id === 0) { const q = touches.get(0) || touches.set(0, { x, y }).get(0), dx = x - q.x, dy = y - q.y, on = kind === 'move'; key('KeyW', on && dy < -12); key('KeyS', on && dy > 12); key('KeyA', on && dx < -12); key('KeyD', on && dx > 12); if (kind === 'end') touches.delete(0); return true; }
    const el = lock || document.elementFromPoint(x, y) || document.body, o = { clientX: x, clientY: y, screenX: x, screenY: y, movementX: Math.round(x - mouse.x), movementY: Math.round(y - mouse.y), button: 0, buttons: kind === 'end' ? 0 : 1, detail: 1 }, p = { ...o, pointerId: 1, pointerType: 'mouse', isPrimary: true, pressure: kind === 'end' ? 0 : .5 };
    if (kind === 'start') { o.movementX = o.movementY = p.movementX = p.movementY = 0; } mouse.x = x; mouse.y = y;
    const n = { start: 'down', move: 'move', end: 'up' }[kind], a = ev(PointerEvent, 'pointer' + n, el, { ...p, button: kind === 'move' ? -1 : 0 }); return ev(MouseEvent, 'mouse' + n, el, o) && a || true;
  }
  P.pause = sel => { if (P.tap(sel)) return true; if (!COMPUTER) return false; if (lock) document.exitPointerLock(); else { key('Escape', true); key('Escape', false); } return true; };
  function touch(kind, id, x, y) {   // kind: start, move, end
    if (COMPUTER) return hand(kind, id, x, y);
    const el = kind === 'start' ? (document.elementFromPoint(x, y) || document.body) : (touches.get(id) || {}).el; if (!el) return;
    const p = { pointerId: 100 + id, pointerType: 'touch', isPrimary: id === 0, clientX: x, clientY: y, screenX: x, screenY: y, button: kind === 'move' ? -1 : 0, buttons: kind === 'end' ? 0 : 1, pressure: kind === 'end' ? 0 : .5, width: 20, height: 20 };
    const T = new Touch({ identifier: id, target: el, clientX: x, clientY: y, screenX: x, screenY: y, pageX: x, pageY: y, radiusX: 10, radiusY: 10, force: .5 });
    ev(PointerEvent, 'pointer' + { start: 'down', move: 'move', end: 'up' }[kind], el, p);
    if (kind === 'end') touches.delete(id); else touches.set(id, { el, T });
    const all = [...touches.values()].map(t => t.T);
    const ok = ev(TouchEvent, 'touch' + kind, el, { touches: all, targetTouches: all.filter(t => t.target === el), changedTouches: [T] });
    if (kind === 'end' && ok) { const m = { clientX: x, clientY: y, button: 0, detail: 1 }; ev(MouseEvent, 'mousedown', el, m); ev(MouseEvent, 'mouseup', el, m); }
    return ok;
  }
  P.tap = sel => {
    if (/^js:/.test(sel)) { (0, eval)(sel.slice(3)); return true; }   // a step no button can do (games.mjs)
    const el = typeof sel === 'string' ? P.reach(sel) : sel; if (!el) return false;
    if (P.seen(el) === 'off') el.scrollIntoView({ block: 'center' });
    const r = el.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
    if (lock) document.exitPointerLock(); const a = touch('start', 7, x, y); const b = touch('end', 7, x, y); if (a !== false && b !== false && P.seen(el) === true) el.click(); return true;   // (no click if the touch itself brought something up over it, as on a phone)
  };
  document.addEventListener('click', e => { const a = e.target.closest && e.target.closest('a[href]'); if (a && P.bot) e.preventDefault(); }, true);
  window.open = () => null;

  // ---- the thumbs: the left one pushes a stick about, the right one looks round and taps whatever can be tapped
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const L = { id: 0, down: false, t: 0 }, Q = { id: 1, down: false, t: 0 };
  P.thumbs = { left: true, right: true, taps: .55, area: null, swipe: false };
  function thumbs(t) {
    const W = innerWidth, H = innerHeight, o = P.thumbs;
    if (P.each && t - (P.eachAt || 0) > 900) { P.eachAt = t; for (const s of P.each) { const e = P.find(s); if (e) { P.tap(e); P.agains = (P.agains || 0) + 1; return; } } }
    if (o.left) {
      if (!L.down && t > L.t) { L.x = W * .2; L.y = H * (H > W ? .8 : .72); L.a = rnd() * 6.28; L.until = t + 900 + rnd() * 2600; touch('start', 0, L.x, L.y); L.down = true; }
      else if (L.down && t > L.until) { touch('end', 0, L.px || L.x, L.py || L.y); L.down = false; L.t = t + 150 + rnd() * 400; }
      else if (L.down) { L.a += (rnd() - .5) * .25; L.px = L.x + Math.cos(L.a) * 46; L.py = L.y + Math.sin(L.a) * 46; touch('move', 0, L.px, L.py); }
    }
    if (o.right) {
      if (!Q.down && t > Q.t) {
        const list = rnd() < o.taps ? [...document.querySelectorAll(o.only || 'button,[role=button],.tbtn,[data-k],[data-key],td,.cell')].filter(e => (o.only || !NEVER.test((e.id || '') + ' ' + (e.className || '') + ' ' + (e.getAttribute('aria-label') || '') + ' ' + e.textContent.slice(0, 40))) && !e.disabled && P.seen(e) === true) : [];
        if (list.length) { const r = list[Math.floor(rnd() * list.length)].getBoundingClientRect(); Q.x = r.left + r.width / 2; Q.y = r.top + r.height / 2; Q.drag = 0; Q.el = document.elementFromPoint(Q.x, Q.y); Q.until = t + 60 + rnd() * 350; }
        else { const a = o.area || [.5, .3, .95, .75]; Q.x = W * (a[0] + rnd() * (a[2] - a[0])); Q.y = H * (a[1] + rnd() * (a[3] - a[1])); Q.a = o.swipe ? Math.floor(rnd() * 4) * 1.5708 : rnd() * 6.28; Q.drag = o.tapOnly ? 0 : o.swipe ? 9 : 1.2 + rnd() * 3; Q.el = null; Q.until = t + (o.tapOnly ? 90 : o.swipe ? 220 : 300 + rnd() * 900); }
        Q.px = Q.x; Q.py = Q.y; Q.ok = touch('start', 1, Q.x, Q.y); Q.down = true;
      } else if (Q.down && t > Q.until) { const ok = touch('end', 1, Q.px, Q.py); Q.down = false; Q.t = t + (o.gap || 120) + rnd() * 300; if (Q.el && Q.ok !== false && ok !== false && Q.el.isConnected) Q.el.click(); }
      else if (Q.down && Q.drag) { Q.px += Math.cos(Q.a) * Q.drag; Q.py += Math.sin(Q.a) * Q.drag; touch('move', 1, Q.px, Q.py); }
    }
  }
  P.lift = () => { for (const q of [L, Q]) if (q.down) { touch('end', q.id, q.px || q.x, q.py || q.y); q.down = false; } };
  // As when the player switches app: no frames, and the page is told it is hidden.
  P.hide = v => { P.hidden = v; const say = (k, x) => Object.defineProperty(document, k, { configurable: true, get: () => x }); say('hidden', v); say('visibilityState', v ? 'hidden' : 'visible'); document.dispatchEvent(new Event('visibilitychange', { bubbles: true })); if (!v) ask(); };
})();
