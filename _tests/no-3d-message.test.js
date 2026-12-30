// autores.js when the browser can't draw 3D at all: making a renderer throws, the page says so once (in a box players can
// read, with a way to the games that need no 3D), and the error still reaches the game. A renderer that works is wrapped as before.
'use strict';
const { test } = require('node:test'), assert = require('node:assert/strict');
const fs = require('fs'), path = require('path'), vm = require('vm');
const src = fs.readFileSync(path.join(__dirname, '..', 'e63334287a3deaa3', 'autores.js'), 'utf8');
function page(throws) {
  const made = [], added = {};
  const el = tag => ({ tag, style: {}, children: [], setAttribute(k, v) { this[k] = v; }, appendChild(c) { this.children.push(c); return c; } });
  const body = el('body');
  function Orig(p) { if (throws) throw new Error('Error creating WebGL context.'); this.info = { render: { frame: 0 } }; this._pr = 1; }
  Orig.prototype.setPixelRatio = function (v) { this._pr = v; }; Orig.prototype.getPixelRatio = function () { return this._pr; };
  const w = { THREE: { WebGLRenderer: Orig }, document: { body, documentElement: el('html'), hidden: false, createElement: el },
    location: { pathname: '/e63334287a3deaa3/spire/' }, localStorage: { getItem() { return null; }, setItem() {} },
    requestAnimationFrame() {}, BackRoomLang: { add(o) { Object.assign(added, o); } } };
  w.window = w; vm.runInNewContext(src, w);
  return { w, body, added };
}

test('no 3D: the page says so once, and the error goes on to the game', () => {
  const a = page(true);
  assert.throws(() => new a.w.THREE.WebGLRenderer({}), /WebGL/);
  assert.equal(a.body.children.length, 1); assert.equal(a.body.children[0].id, 'autores-no3d'); assert.equal(a.body.children[0].role, 'alert');
  const card = a.body.children[0].children[0];
  assert.equal(card.children[0].textContent, 'This browser can’t draw 3D'); assert.equal(card.children[2].href, '/play/#puzzle'); assert.equal(card.children[2].target, '_top');
  assert.equal(Object.keys(a.added).length, 3); assert.ok(a.w.AutoRes.no3d);
  assert.throws(() => new a.w.THREE.WebGLRenderer({}), /WebGL/); assert.equal(a.body.children.length, 1, 'said once');
});

test('3D works: nothing is shown and the renderer is wrapped as before', () => {
  const b = page(false);
  const r = new b.w.THREE.WebGLRenderer({});
  assert.equal(b.body.children.length, 0); assert.equal(b.w.AutoRes.no3d, false); r.setPixelRatio(2); assert.equal(r.__want, 2);
});
