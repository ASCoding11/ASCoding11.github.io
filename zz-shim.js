// TEMPORARY, for one branch preview only (never merged): stands between a page of the game and zz-run.html
(function () {
  var C = window.parent !== window && window.parent.__CTX && window.parent.__CTX(window); if (!C) return;
  var def = function (o, k, v) { Object.defineProperty(o, k, { configurable: true, writable: true, value: v }); };
  var store = function (o) { return { getItem: function (k) { return Object.prototype.hasOwnProperty.call(o, k) ? o[k] : null; }, setItem: function (k, v) { o[k] = String(v); }, removeItem: function (k) { delete o[k]; }, clear: function () { for (var k in o) delete o[k]; }, key: function (i) { return Object.keys(o)[i] || null; }, get length() { return Object.keys(o).length; } }; };
  def(window, 'localStorage', store(C.local)); def(window, 'sessionStorage', store(C.session)); C.session['hemlock:preview'] = '1';
  def(window, 'parent', window); 
  Object.defineProperty(navigator, 'webdriver', { configurable: true, get: function () { return true; } });
  Object.defineProperty(navigator, 'maxTouchPoints', { configurable: true, get: function () { return C.touch ? 5 : 0; } }); if (C.touch) window.ontouchstart = null; else delete window.ontouchstart;
  var mm = window.matchMedia.bind(window); window.matchMedia = function (q) { if (/any-pointer:\s*coarse/.test(q)) q = C.touch ? 'all' : 'not all'; else if (/pointer:\s*coarse|hover:\s*none/.test(q)) q = C.mobile ? 'all' : 'not all'; else if (/pointer:\s*fine|hover/.test(q)) q = C.mobile ? 'not all' : 'all'; return mm(q); };
  window.addEventListener('error', function (e) { if (e.message) C.emit('pageerror', { message: e.message, stack: e.error && e.error.stack }); }); window.addEventListener('unhandledrejection', function (e) { C.emit('pageerror', { message: String(e.reason && e.reason.message || e.reason) }); });
  var ce = console.error; console.error = function () { var t = [].map.call(arguments, String).join(' '); C.emit('console', { type: function () { return 'error'; }, text: function () { return t; } }); ce.apply(console, arguments); };
  Element.prototype.setPointerCapture = Element.prototype.releasePointerCapture = function () {}; Element.prototype.hasPointerCapture = function () { return false; };      // (a made-up finger can't be captured)
  var lock = null, told = function () { setTimeout(function () { document.dispatchEvent(new Event('pointerlockchange', { bubbles: true })); }, 5); };
  Object.defineProperty(document, 'pointerLockElement', { configurable: true, get: function () { return lock; } }); Element.prototype.requestPointerLock = function () { lock = this; told(); return Promise.resolve(); }; document.exitPointerLock = function () { if (lock) { lock = null; told(); } };
  Object.defineProperty(window, 'RELAY_ROOMS', { value: function () { return false; } });
  var get = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (k) { return /webgl/.test(k) ? this._gl || (this._gl = fakeGL(this)) : get.apply(this, arguments); };
function fakeGL(canvas) {
  const num = {}; let n = 1000; const real = { TEXTURE0: 33984, TEXTURE_CUBE_MAP_POSITIVE_X: 34069, NO_ERROR: 0, NONE: 0, ZERO: 0, ONE: 1, TRIANGLES: 4, POINTS: 0, LINES: 1, LINE_STRIP: 3, LINE_LOOP: 2, TRIANGLE_STRIP: 5, TRIANGLE_FAN: 6, FLOAT: 5126, UNSIGNED_BYTE: 5121, UNSIGNED_SHORT: 5123, UNSIGNED_INT: 5125, BYTE: 5120, SHORT: 5122, INT: 5124, HALF_FLOAT: 5131, COLOR_ATTACHMENT0: 36064, FRAMEBUFFER_COMPLETE: 36053 }; for (const k in real) num[k] = real[k];
  const f = { getContextAttributes: () => ({ alpha: true, antialias: false, depth: true, stencil: false }), getSupportedExtensions: () => [], getExtension: () => null, isContextLost: () => false, getError: () => 0, getShaderPrecisionFormat: () => ({ precision: 23, rangeMin: 127, rangeMax: 127 }), getShaderInfoLog: () => '', getProgramInfoLog: () => '', getShaderParameter: () => true, checkFramebufferStatus: () => 36053, getAttribLocation: () => -1, getUniformLocation: () => null, clientWaitSync: () => gl.CONDITION_SATISFIED, getSyncParameter: () => gl.SIGNALED, getQueryParameter: () => 1, getUniformBlockIndex: () => 0, getActiveUniform: () => null, getActiveAttrib: () => null, getShaderSource: () => '', readPixels: () => {}, getFramebufferAttachmentParameter: () => null,
    getProgramParameter: (p, k) => k === gl.ACTIVE_UNIFORMS || k === gl.ACTIVE_ATTRIBUTES || k === gl.ACTIVE_UNIFORM_BLOCKS ? 0 : true,
    getParameter: k => k === gl.VERSION ? 'WebGL 2.0' : k === gl.SHADING_LANGUAGE_VERSION ? 'WebGL GLSL ES 3.00' : k === gl.RENDERER ? 'ANGLE (SwiftShader)' : k === gl.VENDOR ? 'none' : k === gl.SCISSOR_BOX || k === gl.VIEWPORT ? [0, 0, canvas.width, canvas.height] : k === gl.MAX_TEXTURE_IMAGE_UNITS || k === gl.MAX_VERTEX_TEXTURE_IMAGE_UNITS || k === gl.MAX_VERTEX_ATTRIBS || k === gl.MAX_VARYING_VECTORS ? 16 : k === gl.MAX_COMBINED_TEXTURE_IMAGE_UNITS ? 32 : k === gl.MAX_SAMPLES ? 4 : k === gl.MAX_VERTEX_UNIFORM_VECTORS || k === gl.MAX_FRAGMENT_UNIFORM_VECTORS ? 1024 : k === gl.MAX_TEXTURE_SIZE || k === gl.MAX_CUBE_MAP_TEXTURE_SIZE ? 8192 : k === gl.MAX_UNIFORM_BUFFER_BINDINGS ? 24 : 0 };
  const noop = () => {}, make = () => ({}); const t = { canvas, drawingBufferWidth: 1, drawingBufferHeight: 1 };
  const gl = new Proxy(t, { get(o, k) { if (k in o) return o[k]; if (typeof k !== 'string') return undefined; if (f[k]) return o[k] = f[k]; if (/^[A-Z][A-Z0-9_]+$/.test(k)) return o[k] = k in num ? num[k] : (/^COLOR_ATTACHMENT(\d+)$/.test(k) ? 36064 + +RegExp.$1 : /^TEXTURE(\d+)$/.test(k) ? 33984 + +RegExp.$1 : /^TEXTURE_CUBE_MAP_(POSITIVE|NEGATIVE)_([XYZ])$/.test(k) ? 34069 + 'XYZ'.indexOf(RegExp.$2) * 2 + (RegExp.$1 === 'NEGATIVE' ? 1 : 0) : (n += 1)); if (/^(create|fenceSync)/.test(k)) return o[k] = make; if (/^[a-z]/.test(k) && k !== 'then') return o[k] = noop; return undefined; } });
  return gl;
}


  for (var n in C.fns) (function (n) { window[n] = function () { return Promise.resolve(C.fns[n].apply(null, JSON.parse(JSON.stringify([].slice.call(arguments))))).then(function (v) { return v === undefined ? undefined : JSON.parse(JSON.stringify(v)); }); }; })(n);
  C.init.forEach(function (s) { (0, eval)(s); });
})();
