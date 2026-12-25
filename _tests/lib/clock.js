/* Runs in the page before any of the game's own code. The page's clock only moves when the test says so, one 60th of a second at a
   time, and random numbers come from a fixed seed. So a game does exactly the same thing on a fast computer, on a slow one and on the
   tenth run, and half a minute of play takes a second or two. Also: other people's servers can't be reached from here at all. */
(() => {
  if (window.__clk) return;
  const W = window, CFG = W.__clkCfg || {}, RealDate = Date, realPerf = performance.now.bind(performance), realTimeout = W.setTimeout.bind(W), realError = W.reportError.bind(W);
  const FRAME = 1000 / 60, EPOCH = CFG.epoch;
  let hidden = false, now = 0, sub = 0, ids = 1, frames = 0, seed = CFG.seed >>> 0;
  const timers = new Map(), rafs = new Map();
  const clk = W.__clk = { draw: !!CFG.draw, real: { now: realPerf, timeout: realTimeout }, get now() { return now; }, get frames() { return frames; }, get waiting() { return rafs.size; }, get coming() { return [...coming].map(q => q.what.slice(-80)); } };

  // ---- time
  const add = (fn, ms, every, args) => { const id = ids++; ms = Math.max(1, +ms || 0); timers.set(id, { id, at: now + ms, every: every ? ms : 0, fn, args }); return id; };
  W.setTimeout = (fn, ms, ...a) => add(fn, ms, false, a);
  W.setInterval = (fn, ms, ...a) => add(fn, ms, true, a);
  W.clearTimeout = W.clearInterval = id => { timers.delete(+id); };
  W.requestAnimationFrame = fn => { const id = ids++; rafs.set(id, fn); return id; };
  W.cancelAnimationFrame = id => { rafs.delete(+id); };
  W.requestIdleCallback = (fn, o) => add(() => fn({ didTimeout: false, timeRemaining: () => 12 }), 1, false, []);
  W.cancelIdleCallback = id => { timers.delete(+id); };
  // (the clock creeps on by a hair at every look, so a loop that waits for time to pass always ends)
  const perf = () => now + (sub = Math.min(sub + 0.0005, FRAME * 4));
  Object.defineProperty(Performance.prototype, 'now', { configurable: true, writable: true, value: perf });
  function FakeDate(...a) {
    if (!new.target) return new RealDate(EPOCH + now).toString();
    return a.length ? new RealDate(...a) : new RealDate(EPOCH + now);
  }
  FakeDate.prototype = RealDate.prototype; FakeDate.now = () => Math.floor(EPOCH + now); FakeDate.parse = RealDate.parse; FakeDate.UTC = RealDate.UTC;
  Object.defineProperty(FakeDate, 'name', { value: 'Date' }); W.Date = FakeDate;
  Object.defineProperty(Event.prototype, 'timeStamp', { configurable: true, get() { return now; } });
  if (W.BaseAudioContext) Object.defineProperty(BaseAudioContext.prototype, 'currentTime', { configurable: true, get() { return now / 1000; } });

  // ---- chance
  Math.random = () => { seed = (seed + 0x6D2B79F5) >>> 0; let t = seed; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  Crypto.prototype.getRandomValues = function (a) { const b = new Uint8Array(a.buffer, a.byteOffset, a.byteLength); for (let i = 0; i < b.length; i++) b[i] = Math.random() * 256; return a; };
  Crypto.prototype.randomUUID = function () { const h = n => Array.from({ length: n }, () => Math.floor(Math.random() * 16).toString(16)).join(''); return `${h(8)}-${h(4)}-4${h(3)}-a${h(3)}-${h(12)}`; };

  // ---- files and pictures on their way: the clock stands still until they are here (15 real seconds at most for each), so they always
  // arrive at the same moment of the game
  const coming = new Set();
  const expect = clk.expect = what => { const q = { t: realPerf(), what: String(what || '') }; coming.add(q); return () => coming.delete(q); };
  const arrived = async () => { while (coming.size) { for (const q of coming) if (realPerf() - q.t > 15000) coming.delete(q); if (coming.size) await new Promise(ok => realTimeout(ok, 1)); } };
  const wait = (o, k) => { const f = o && o[k]; if (f) o[k] = function (...a) { const done = expect(k + ' ' + (this && this.url || (a[0] && a[0].url) || a[0] || '')); let p; try { p = f.apply(this, a); } catch (e) { done(); throw e; } if (p && p.then) p.then(done, done); else done(); return p; }; };
  wait(W, 'fetch'); wait(W, 'createImageBitmap'); wait(HTMLImageElement.prototype, 'decode'); if (W.BaseAudioContext) wait(BaseAudioContext.prototype, 'decodeAudioData');
  for (const k of ['arrayBuffer', 'json', 'text', 'blob']) wait(Response.prototype, k);
  const hear = el => { const done = expect(el.src || el.href); el.addEventListener('load', done, { once: true }); el.addEventListener('error', done, { once: true }); };
  const send = XMLHttpRequest.prototype.send; XMLHttpRequest.prototype.send = function (...a) { this.addEventListener('loadend', expect(), { once: true }); return send.apply(this, a); };
  const src = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, 'src');
  Object.defineProperty(HTMLImageElement.prototype, 'src', { ...src, set(v) { if (v && this.loading !== 'lazy') hear(this); src.set.call(this, v); } });
  new MutationObserver(l => { if (document.readyState === 'complete') for (const m of l) for (const n of m.addedNodes) if ((n.tagName === 'SCRIPT' && n.src) || (n.tagName === 'LINK' && n.rel === 'stylesheet')) hear(n); }).observe(document, { childList: true, subtree: true });

  // work given to another thread counts as on its way until that thread has done it and sent its answer. (A line after the game's own
  // code there tells us when a job is through, however many answers it had; the game never sees that word)
  if (W.Worker) {
    const Real = W.Worker, WORD = '__clk: done', drop = URL.revokeObjectURL.bind(URL); URL.revokeObjectURL = u => { realTimeout(() => drop(u), 20000); };
    W.Worker = class Worker extends Real {
      constructor(url, o) {
        const u = JSON.stringify(new URL(url, document.baseURI).href), job = `addEventListener('message', () => postMessage(${JSON.stringify(WORD)}));`;
        const code = o && o.type === 'module' ? `await import(${u}); ${job}` : `{ const get = importScripts; importScripts = (...l) => get(...l.map(x => new URL(x, ${u}).href)); } importScripts(${u}); ${job}`;
        super(URL.createObjectURL(new Blob([code], { type: 'text/javascript' })), o);
        let jobs = 0, through = 0, said = 0, done = null; const look = all => { if (done && (all || (through >= jobs && said >= jobs))) { done(); done = null; } };
        this.addEventListener('message', e => { if (e.data === WORD) { through++; e.stopImmediatePropagation(); } else said++; realTimeout(look, 0); });
        this.addEventListener('error', () => look(true)); const post = this.postMessage, end = this.terminate;
        this.postMessage = (...a) => { jobs++; done ||= expect('a worker'); return post.apply(this, a); };
        this.terminate = () => { look(true); return end.call(this); };
      }
    };
  }

  // ---- one turn of the real event loop, so promises, files and messages get theirs between two callbacks
  const line = new MessageChannel(), waiting = []; line.port1.onmessage = () => { const f = waiting.shift(); if (f) f(); };
  const breathe = () => new Promise(ok => { waiting.push(ok); line.port2.postMessage(0); });
  const call = (fn, a) => { try { typeof fn === 'function' ? fn.apply(W, a) : (0, eval)(String(fn)); } catch (e) { realError(e); } };
  async function tick(dt) {
    const to = now + dt;
    for (;;) {
      let t = null; for (const q of timers.values()) if (q.at <= to && (!t || q.at < t.at || (q.at === t.at && q.id < t.id))) t = q;
      if (!t) break;
      if (t.at > now) { now = t.at; sub = 0; }
      if (t.every) t.at += t.every; else timers.delete(t.id);
      call(t.fn, t.args); await breathe();
    }
    now = to; sub = 0; if (coming.size) await arrived();
    if (rafs.size && !hidden) { const l = [...rafs.values()]; rafs.clear(); frames++; for (const f of l) call(f, [now]); }
    if (++beat % 3 === 0) css();
    await breathe();
  }
  // the page's own CSS movements (a menu fading in) keep the game's time too, not the wall clock's
  const moving = new WeakMap();
  function css() {
    for (const a of document.getAnimations()) {
      let m = moving.get(a); if (!m) { if (a.playState !== 'running') continue; moving.set(a, m = { at: now, end: a.effect ? a.effect.getComputedTiming().endTime : 0 }); a.pause(); }
      if (m.over) continue; const age = (now - m.at) * Math.abs(a.playbackRate || 1);
      try { if (age >= m.end) { m.over = true; a.finish(); } else a.currentTime = age; } catch (e) { m.over = true; }
    }
  }
  let busy = null, beat = 0;
  clk.run = async (ms, until) => {          // until: stop early once this is true; the answer is whether it came true
    while (busy) await busy; let free; busy = new Promise(ok => { free = ok; });
    try { const end = now + ms; if (until && until()) return true; while (now < end - 0.001) { await tick(Math.min(FRAME, end - now)); if (until && until()) return true; } css(); if (coming.size) await arrived(); return !until; } finally { busy = null; free(); }
  };
  // from here on everything is the same in every run: loading can take a few turns more or less, playing can't
  clk.settle = s => { const to = Math.ceil((now + 1) / 2000) * 2000, by = to - now; now = to; sub = 0; for (const t of timers.values()) t.at += by; seed = (s == null ? CFG.seed : s) >>> 0; };
  clk.seed = s => { seed = s >>> 0; };

  // ---- the page goes to the background and comes back, as when somebody answers a message on their phone (no frames are drawn meanwhile)
  Object.defineProperty(Document.prototype, 'hidden', { configurable: true, get: () => hidden });
  Object.defineProperty(Document.prototype, 'visibilityState', { configurable: true, get: () => (hidden ? 'hidden' : 'visible') });
  clk.away = on => { hidden = on; document.dispatchEvent(new Event('visibilitychange', { bubbles: true })); W.dispatchEvent(new Event(on ? 'blur' : 'focus')); };
  // a key let go of while another tab is open: this page never hears it (Chrome's keyboard would still tell it here)
  let deaf = false; clk.deaf = on => { deaf = on; }; W.addEventListener('keyup', e => { if (deaf && e.isTrusted) e.stopImmediatePropagation(); }, true);

  // ---- drawing in 3D is by far the slowest part without a graphics card: it is only done when a picture is wanted
  for (const G of [W.WebGLRenderingContext, W.WebGL2RenderingContext]) if (G) for (const k of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced', 'drawRangeElements', 'clear', 'blitFramebuffer']) {
    const f = G.prototype[k]; if (f) G.prototype[k] = function (...a) { if (clk.draw) return f.apply(this, a); };
  }
  // (and many things drawn with one call, which three.js does through an extension)
  for (const G of [W.WebGLRenderingContext, W.WebGL2RenderingContext]) if (G) {
    const get = G.prototype.getExtension, mine = new WeakSet();
    G.prototype.getExtension = function (n) {
      const x = get.call(this, n); if (!x || !/multi_draw/i.test(n) || mine.has(x)) return x; mine.add(x);
      for (const k in x) if (/^multiDraw/.test(k) && typeof x[k] === 'function') { const f = x[k]; x[k] = function (...a) { if (clk.draw) return f.apply(x, a); }; }
      return x;
    };
  }

  // (2D: only a big canvas that is painted again in every single frame, and then every tenth frame; one the game reads back is left alone)
  const seen = new WeakMap(), P2 = CanvasRenderingContext2D.prototype, look = c => { let m = seen.get(c); if (!m) seen.set(c, m = { at: -1, row: 0, read: false }); if (m.at !== frames) { m.row = m.at === frames - 1 ? m.row + 1 : 0; m.at = frames; m.big = c.width * c.height > 150000 && c.isConnected; } return m; };
  const read = P2.getImageData; P2.getImageData = function (...a) { look(this.canvas).read = true; return read.apply(this, a); };
  for (const k of ['fill', 'stroke', 'fillRect', 'strokeRect', 'clearRect', 'drawImage', 'fillText', 'strokeText', 'putImageData']) {
    const f = P2[k]; P2[k] = function (...a) { if (!clk.draw && frames % 10) { const m = look(this.canvas); if (m.big && m.row > 10 && !m.read) return; } else look(this.canvas); return f.apply(this, a); };
  }

  // ---- nobody outside: no sockets, no beacons (requests are stopped by the test itself)
  const Net = W.WebSocket; W.WebSocket = class extends EventTarget {
    constructor(url) { super(); this.url = String(url); this.readyState = 0; (W.__netTried ||= []).push(this.url); W.setTimeout(() => { this.readyState = 3; for (const k of ['error', 'close']) { const e = k === 'close' ? new CloseEvent('close', { code: 1006 }) : new Event(k); this['on' + k] && this['on' + k](e); this.dispatchEvent(e); } }, 50); }
    send() {} close() { this.readyState = 3; }
  };
  Object.assign(W.WebSocket, { CONNECTING: 0, OPEN: 1, CLOSING: 2, CLOSED: 3 }); if (Net) navigator.sendBeacon = () => true;
  // pointer lock isn't there in an automated browser: say yes, so games that wait for it go on
  let locked = null;
  Object.defineProperty(Document.prototype, 'pointerLockElement', { configurable: true, get: () => locked });
  Element.prototype.requestPointerLock = function () { locked = this; W.setTimeout(() => document.dispatchEvent(new Event('pointerlockchange')), 1); return Promise.resolve(); };
  Document.prototype.exitPointerLock = function () { if (!locked) return; locked = null; W.setTimeout(() => document.dispatchEvent(new Event('pointerlockchange')), 1); };
  Element.prototype.requestFullscreen = function () { return Promise.resolve(); };
  if (W.ScreenOrientation) ScreenOrientation.prototype.lock = () => Promise.resolve();
})();
