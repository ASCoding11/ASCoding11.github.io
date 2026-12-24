// ?t=play&p=phone,total&gl=real   ?t=locker&p=looks   ?t=look (a scene to look at)
var Q = new URLSearchParams(location.search), out = document.getElementById('out'), lines = [], CT = [], T0 = Date.now();
var log = function () { lines.push([].map.call(arguments, function (a) { return typeof a === 'string' ? a : JSON.stringify(a); }).join(' ').slice(0, +Q.get('max') || 700)); out.textContent = lines.join('\n'); };
window.__CTX = function (w) { return CT.filter(function (c) { return c.f && c.f.contentWindow === w; })[0]; };
var sleep = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
function glob(g) { if (typeof g === 'function') return { test: function (u) { return g(new URL(u)); } }; if (g instanceof RegExp) return g; var s = '', i = 0; while (i < g.length) { var c = g[i]; if (c === '*' && g[i + 1] === '*') { s += '.*'; i += 2; if (g[i] === '/') { s = s.slice(0, -2) + '(?:.*/)?'; i++; } continue; } s += c === '*' ? '[^/]*' : c.replace(/[.+?^$()|[\]\\{}]/g, '\\$&'); i++; } return new RegExp('^' + s + '$'); }
var enc = function (v) { return v === undefined ? undefined : JSON.parse(JSON.stringify(v, function (k, x) { return typeof x === 'number' && !isFinite(x) ? '\u0001' + x : x; }) || 'null', function (k, x) { return typeof x === 'string' && x[0] === '\u0001' ? Number(x.slice(1)) : x; }); };
function Page(ctx) {
  var o = ctx.o, vp = o.viewport || { width: 1280, height: 720 }, on = {}, routes = [], mx = 0, my = 0, P = {};
  var ask = function (url, f) { var res = null, r = { request: function () { return { url: function () { return url; } }; }, abort: function () { f({ abort: 1 }); }, continue: function () { f({}); }, fallback: function () { f({}); }, fulfill: function (q) { f({ fulfill: q }); } }, m = routes.concat(ctx.routes).filter(function (x) { return x[0].test(url); })[0]; if (!m) return false; m[1](r); return true; };
  var c = { touch: !!o.hasTouch, fake: Q.get('gl') !== 'real', local: ctx.local, session: {}, get init() { return ctx.init; }, emit: function (t, v) { (on[t] || []).forEach(function (f) { f(v); }); }, routeNow: function (url) { var a = null; ask(url, function (x) { a = x; }); return a; }, route: function (url) { if (!routes.concat(ctx.routes).some(function (x) { return x[0].test(url); })) return null; return new Promise(function (r) { ask(url, r); }); } }; CT.push(c);
  var f = c.f = document.createElement('iframe'); f.width = vp.width; f.height = vp.height; var W = function () { return f.contentWindow; }, D = function () { return W().document; };
  P.c = c; P.context = function () { return ctx; }; P.setDefaultTimeout = function () {}; P.on = function (t, g) { (on[t] = on[t] || []).push(g); }; P.url = function () { return W().location.href; };
  P.goto = async function (u) { var l = new Promise(function (r) { f.addEventListener('load', r, { once: true }); }); f.src = u; if (!f.isConnected) document.body.appendChild(f); await l; };
  P.reload = async function () { var l = new Promise(function (r) { f.addEventListener('load', r, { once: true }); }); W().location.reload(); await l; };
  P.evaluate = async function (fn, arg) { var w = W(); w.__arg = arg === undefined ? undefined : w.JSON.parse(JSON.stringify(arg)); var v = w.eval(typeof fn === 'function' ? '(' + String(fn) + ')' : fn); if (typeof v === 'function') v = v(w.__arg); return enc(await v); };
  P.waitForFunction = async function (fn, arg, q) { var t = Date.now(), max = q && q.timeout || 120000, e0 = ''; while (Date.now() - t < max) { try { if (await P.evaluate(fn, arg)) return; e0 = ''; } catch (e) { e0 = String(e); } await sleep(40); } throw new Error('timed out: ' + String(fn).slice(0, 120) + ' ' + e0); };
  P.waitForTimeout = sleep; P.waitForSelector = function (s) { return P.waitForFunction('!!document.querySelector(' + JSON.stringify(s) + ')'); }; P.close = async function () { f.remove(); CT.splice(CT.indexOf(c), 1); };
  P.setViewportSize = async function (s) { f.width = s.width; f.height = s.height; await sleep(120); }; P.route = async function (g, h) { routes.unshift([glob(g), h]); }; P.unroute = async function () { routes.length = 0; }; P.screenshot = async function () { throw new Error('no screenshot'); };
  var pt = function (t, K, e, x, y, more) { var w = W(); e.dispatchEvent(new w[K](t, Object.assign({ bubbles: true, cancelable: true, composed: true, clientX: x, clientY: y, view: w }, more))); };
  P.mouse = { move: async function (x, y) { var e = D().elementFromPoint(x, y) || D().body, q = { movementX: x - mx, movementY: y - my, pointerType: 'mouse', pointerId: 1 }; mx = x; my = y; pt('pointermove', 'PointerEvent', e, x, y, q); pt('mousemove', 'MouseEvent', e, x, y, q); await sleep(4); }, click: async function (x, y) { var e = D().elementFromPoint(x, y) || D().body; pt('pointerdown', 'PointerEvent', e, x, y, { pointerId: 1, pointerType: 'mouse' }); pt('mousedown', 'MouseEvent', e, x, y); pt('pointerup', 'PointerEvent', e, x, y, { pointerId: 1, pointerType: 'mouse' }); pt('mouseup', 'MouseEvent', e, x, y); e.click(); await sleep(10); } };
  P.touchscreen = { tap: async function (x, y) { var w = W(), e = D().elementFromPoint(x, y); if (!e) return; var b = { pointerId: 2, pointerType: 'touch', isPrimary: true }; pt('pointerdown', 'PointerEvent', e, x, y, b); var t = new w.Touch({ identifier: 1, target: e, clientX: x, clientY: y }); e.dispatchEvent(new w.TouchEvent('touchstart', { bubbles: true, cancelable: true, touches: [t], targetTouches: [t], changedTouches: [t] })); await sleep(25); pt('pointerup', 'PointerEvent', e, x, y, b); if (e.dispatchEvent(new w.TouchEvent('touchend', { bubbles: true, cancelable: true, changedTouches: [t] }))) e.click(); await sleep(10); } };
  var find = async function (s) { for (var i = 0; i < 150; i++) { var q = D().querySelector(s), r = q && q.getBoundingClientRect(); if (r && r.width && q.checkVisibility({ checkVisibilityCSS: true })) { q.scrollIntoView({ block: 'nearest' }); r = q.getBoundingClientRect(); var h = D().elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); if (h && (q.contains(h) || h.contains(q))) return [q, r]; } await sleep(40); } throw new Error('cannot press ' + s); };
  P.click = async function (s) { var q = await find(s); await P.mouse.click(q[1].left + q[1].width / 2, q[1].top + q[1].height / 2); }; P.tap = async function (s) { var q = await find(s); await P.touchscreen.tap(q[1].left + q[1].width / 2, q[1].top + q[1].height / 2); };
  P.focus = async function (s) { D().querySelector(s).focus(); }; P.selectOption = async function (s, v) { var e = D().querySelector(s); e.value = String(v && v.value || v); e.dispatchEvent(new (W().Event)('input', { bubbles: true })); e.dispatchEvent(new (W().Event)('change', { bubbles: true })); }; P.locator = function (s) { return { count: async function () { return D().querySelectorAll(s).length; } }; };
  var key = function (t) { return async function (k) { var w = W(), code = k.length === 1 ? (/\d/.test(k) ? 'Digit' + k : 'Key' + k.toUpperCase()) : k; (D().activeElement || D().body).dispatchEvent(new w.KeyboardEvent(t, { key: k === 'Space' ? ' ' : k, code: code, bubbles: true, cancelable: true })); }; };
  P.keyboard = { down: key('keydown'), up: key('keyup'), press: async function (k, q) { await P.keyboard.down(k); await sleep(q && q.delay || 5); await P.keyboard.up(k); } };
  return P;
}
var browser = { newContext: async function (o) { var x = { o: o || {}, local: {}, init: [], routes: [], pages: [] }; x.newPage = async function () { var p = Page(x); x.pages.push(p); return p; }; x.addInitScript = async function (f, a) { x.init.push(typeof f === 'string' ? f : '(' + f + ')(' + (a === undefined ? '' : JSON.stringify(a)) + ')'); }; x.route = async function (g, h) { x.routes.unshift([glob(g), h]); }; x.close = async function () { for (var p of x.pages) await p.close(); }; return x; }, close: async function () {} };
var get = function (p) { var x = new XMLHttpRequest(); x.open('GET', p, false); x.send(); if (x.status !== 200) throw new Error('no ' + p); return x.responseText; };
var FS = { readFileSync: get, readdirSync: function () { return MISSIONS; }, existsSync: function () { return true; } }, VM = { runInNewContext: function (code, box) { if (!box.window) box.window = box; var k = Object.keys(box); return new Function('box', 'with (box) { ' + code + '\n}')(box); } };
var req = function (n) { return { playwright: { chromium: { launch: async function () { return browser; } } }, fs: FS, vm: VM, buffer: { Buffer: {} }, path: { join: function () { return [].join.call(arguments, '/'); } }, './pilot.js': {} }[n]; };
var AF = Object.getPrototypeOf(async function () {}).constructor, DIR = '/e63334287a3deaa3/ironwing/tests';
(async function () {
  var names = (Q.get('p') || '').split(',');
  if (Q.get('wait')) { log('press the page'); await new Promise(function (r) { addEventListener('click', r, { once: true }); }); }
  for (var i = 0; i < names.length; i++) {
    var t1 = Date.now(), con = { log: log, error: log, warn: log };
    try {
      if (Q.get('t') === 'locker') {
        var t = get(DIR + '/locker.mjs'); t = t.slice(t.indexOf('let n = 0; const ok')).replace(/'localhost'/g, 'location.hostname');
        await new AF('chromium', 'read', 'vm', 'BASE', 'GAME', 'SHOTS', 'ONLY', 'assert', 'console', 'srv', 'part', t)({ launch: async function () { return browser; } }, function (p) { return get('/' + p); }, VM, '', '/e63334287a3deaa3/ironwing/', '', [names[i]], { ok: function (c, m) { if (!c) throw new Error('FAIL ' + m); } }, con, { close: function () {} }, function (k) { return String(k) === names[i]; });
      } else if (Q.get('t') === 'look') { await new AF('browser', 'log', 'sleep', 'Q', get('/zz-look.js'))(browser, log, sleep, Q); }
      else {
        var s = get(DIR + '/' + (Q.get('t') || 'play') + '.js').replace(/^#!.*/, '').replace(/const con = \[\]; for[\s\S]*?ok\(con\.every[^\n]*\n/, "console.log('  (contrast on white: not looked at here)');\n");
        await new Promise(function (r) { new Function('require', 'process', 'console', '__dirname', 'module', 'exports', s)(req, { env: { BASE: '' }, argv: ['', '', names[i]], exit: r, stdout: { write: log } }, con, DIR, {}, {}); });
      }
    } catch (e) { log('FAIL', names[i], 'stopped', String(e.stack || e).slice(0, 600)); }
    CT.slice().forEach(function (c) { if (c.f) c.f.remove(); }); CT.length = 0; log('== ' + names[i] + ' ' + Math.round((Date.now() - t1) / 1000) + ' s');
  }
  log('ALL DONE ' + Math.round((Date.now() - T0) / 1000) + ' s'); document.body.className = 'done'; document.title = 'done';
})();
