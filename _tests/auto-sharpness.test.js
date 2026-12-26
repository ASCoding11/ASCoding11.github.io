// autores.js, the 3D games' automatic sharpness: a game that slows down is drawn less sharp, and gets its sharpness back once
// it runs smoothly again, on a 60 Hz screen too (it used to need frames under 15 ms, which a 60 Hz screen never shows).
// A computer that can't keep up with a sharper picture tries it less and less often. No browser: made-up frame times.
'use strict';
const { test } = require('node:test'), assert = require('node:assert/strict');
const fs = require('fs'), path = require('path'), vm = require('vm');
const src = fs.readFileSync(path.join(__dirname, '..', 'e63334287a3deaa3', 'autores.js'), 'utf8');
const KEY = 'autores:/e63334287a3deaa3/spire/';

function page(saved) {
  const store = saved === undefined ? {} : { [KEY]: String(saved) }; let next = null, now = 1000, late = 0;
  function Orig() { this.info = { render: { frame: 0 } }; this._pr = 1; }
  Orig.prototype.setPixelRatio = function (v) { this._pr = v; }; Orig.prototype.getPixelRatio = function () { return this._pr; };
  const w = { THREE: { WebGLRenderer: Orig }, document: { hidden: false }, location: { pathname: '/e63334287a3deaa3/spire/' },
    localStorage: { getItem: k => k in store ? store[k] : null, setItem(k, v) { store[k] = v; } }, requestAnimationFrame(f) { next = f; } };
  w.window = w; vm.runInNewContext(src, w);
  const r = new w.THREE.WebGLRenderer({}); r.setPixelRatio(2);
  const p = { w, r, seen: [], get scale() { return w.AutoRes.scale; }, get saved() { return parseFloat(store[KEY]); },
    frame(ms, draw = true) { if (draw) r.info.render.frame++; now += ms; const was = p.scale, f = next; next = null; f(now); if (p.scale !== was) p.seen.push({ at: now, from: was, to: p.scale }); },
    // seconds of play on a screen of hz where a picture takes work(scale) ms: a late one waits for the screen's next turn, as in a browser
    play(s, work, hz = 60) { const turn = 1000 / hz, end = now + s * 1000; while (now < end) { late += Math.max(work(p.scale), turn); const n = Math.max(1, Math.floor(late / turn + 1e-6)); late -= n * turn; p.frame(n * turn); } },
    still(s) { const end = now + s * 1000; while (now < end) p.frame(1000 / 60, false); } };
  return p;
}
const easy = () => 5, all = ms => () => ms, size = (base, pixels) => s => base + pixels * s * s;
const ups = p => p.seen.filter(x => x.to > x.from), near = (a, b) => assert.ok(Math.abs(a - b) < 0.001, a + ' should be ' + b);

for (const hz of [60, 75, 120, 144]) test('a slow spell passes: full sharpness comes back at ' + hz + ' Hz', () => {
  const p = page(); p.play(5, easy, hz); near(p.scale, 1);
  p.play(12, all(30), hz); assert.ok(p.scale <= 0.6, 'dropped to ' + p.scale); near(p.r._pr, 2 * p.scale); near(p.saved, p.scale);
  p.play(70, easy, hz); near(p.scale, 1); near(p.r._pr, 2);
  assert.ok(p.seen.every(x => Math.abs(x.to - x.from) < 0.21), 'never more than two steps at a time');
  p.play(65, easy, hz); near(p.saved, 1);
});

test('a blurry picture remembered from an earlier visit sharpens again', () => {
  const p = page(0.5); near(p.scale, 0.5); near(p.r._pr, 1); p.play(4, easy); near(p.scale, 0.5); p.play(30, easy); near(p.scale, 1);
});

test('a hitch now and then does not keep it blurry', () => {
  const p = page(0.5); for (let i = 0; i < 15; i++) { p.play(4, easy); p.frame(120); } near(p.scale, 1);
});

test('a computer too slow for the next step up keeps the one below, and tries less and less often', () => {
  const p = page(); p.play(900, size(0, 46));                   // 0.8: 29 ms, 0.7: 22.5, 0.6: 16.6
  assert.ok(p.scale >= 0.59 && p.scale <= 0.71, 'settled at ' + p.scale); near(p.saved, 0.6);
  const u = ups(p).map(x => x.at); assert.ok(u.length >= 3 && u.length <= 7, u.length + ' tries in fifteen minutes');
  for (let i = 2; i < u.length; i++) assert.ok(u[i] - u[i - 1] > (u[i - 1] - u[i - 2]) * 1.5, 'each wait is longer than the last');
  let bad = 0; for (const x of ups(p)) { const back = p.seen.find(y => y.at > x.at); if (back) { assert.ok(back.to < back.from, 'a failed try goes back down'); bad += back.at - x.at; } }
  assert.ok(bad < 15000, 'tries cost ' + Math.round(bad / 1000) + ' s of fifteen minutes');
});

test('a step that only just keeps up is left alone', () => {
  const p = page(); p.play(600, size(2, 24)); near(p.scale, 0.9); assert.equal(p.seen.length, 1);   // 1: 26 ms, 0.9: 21.4
});

test('rested in a light menu, a slow computer is back down within seconds of play', () => {
  const p = page(0.5); p.play(40, easy); near(p.scale, 1);
  const from = p.seen.length; p.play(9, size(4, 40)); assert.ok(p.scale <= 0.6, 'still at ' + p.scale + ' after 9 s'); assert.ok(p.seen.length > from);
  near(p.saved, p.scale);
});

test('always slow: straight down to half, and it stays there', () => {
  const p = page(); p.play(15, all(40)); near(p.scale, 0.5); const n = p.seen.length; p.play(300, all(40)); assert.equal(p.seen.length, n); near(p.saved, 0.5);
});

test('under four pictures a second still counts as slow; single long gaps do not', () => {
  const p = page(); for (let i = 0; i < 20; i++) p.frame(400); assert.ok(p.scale < 1);
  const q = page(); q.play(2, easy); for (let i = 0; i < 10; i++) { q.frame(2000); q.play(1, easy); } near(q.scale, 1); assert.equal(q.seen.length, 0);
});

test('nothing changes while the game draws nothing, is on hold, hidden or switched off', () => {
  const p = page(0.5); p.still(60); near(p.scale, 0.5); for (let i = 0; i < 200; i++) p.frame(40, false); assert.equal(p.seen.length, 0);
  p.w.AutoRes.hold(true); p.play(30, easy); p.play(10, all(40)); near(p.scale, 0.5); p.w.AutoRes.hold(false);
  p.w.document.hidden = true; p.play(30, easy); near(p.scale, 0.5); p.w.document.hidden = false; assert.equal(p.seen.length, 0);
  p.play(30, easy); near(p.scale, 1);
  const q = page(0.5); q.w.AutoRes.off(); near(q.scale, 1); near(q.r._pr, 2); q.play(20, all(40)); near(q.scale, 1);
});

test('a game may say on every frame whether it is on hold (Golf Tour does): it still gets less sharp and sharper', () => {
  const p = page(), said = (on, ms) => () => { p.w.AutoRes.hold(on); return ms; };
  p.play(12, said(false, 30)); assert.ok(p.scale <= 0.6, 'dropped to ' + p.scale); p.play(70, said(false, 5)); near(p.scale, 1);
  p.play(10, said(true, 40)); near(p.scale, 1);
});

test("a game's own sharpness setting still counts", () => {
  const p = page(0.5); p.r.setPixelRatio(1.5); near(p.r._pr, 0.75); p.play(40, easy); near(p.r._pr, 1.5); p.r.setPixelRatio(1); near(p.r._pr, 1);
});
