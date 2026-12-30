// A game opens whatever this browser's storage says: blocked, or holding something it can't use.
'use strict';
const { test } = require('node:test'), assert = require('node:assert/strict');
const { src, fn, line } = require('./lib.js');
const JUNK = ['"x"', '-1', '[]', '{}', 'null', '{"v":1}', '{"v":1,"lv":null}', '{"v":1,"lv":3}', '{"v":1', ''];

function geometryRun(localStorage) {
  const s = src('beatvault/index.html'), a = s.indexOf("  function load(k, def) { try"), b = s.indexOf('  document.documentElement.classList.toggle', a);
  return new Function('localStorage', 'window', 'matchMedia', s.slice(a, b) + ';return { SAVE, SET, EDIT }')(localStorage, { matchMedia: 1 }, () => ({ matches: true }));   // Reduce Motion is on
}
test('Geometry Run opens with storage blocked and Reduce Motion on', () => {
  const o = geometryRun({ getItem() { throw new Error('Access is denied for this document.'); } });
  assert.equal(o.SET.fx, 1); assert.deepEqual([o.SAVE.lv, o.EDIT.lv], [{}, []]);
});
test('Geometry Run opens with a save it can not use, and reads a good one', () => {
  for (const v of JUNK) { const o = geometryRun({ getItem: () => v }); assert.equal(typeof o.SAVE.lv, 'object', v); assert.ok(o.SAVE.lv && Array.isArray(o.EDIT.lv), v); }
  assert.equal(geometryRun({ getItem: k => (k === 'beatvault:save' ? '{"v":1,"lv":{"a":{"b":70}}}' : null) }).SAVE.lv.a.b, 70);
});
test('Lokop\'s menu is set up whatever its saved options are', () => {
  const l = line('lunge-line/index.html', "for (const k of OPTS) if (k in opt)"), run = opt => { const el = {}; new Function('opt', 'OPTS', '$', l)(opt, ['oThr'], () => el); return el.checked; };
  for (const v of ['x', -1, null, true]) assert.equal(run(v), undefined);
  assert.equal(run({ oThr: 1 }), true);
});
test('Abyssal opens with a save it can not use', () => {
  for (const v of JUNK) { const s = new Function('localStorage', 'STORE_KEY', fn('abyssal/index.html', 'function loadStore()') + ';return loadStore()')({ getItem: () => v }, 'k'); assert.ok(s.days && s.packs, v); }
});
