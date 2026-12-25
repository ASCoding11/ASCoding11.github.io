// Geometry Run (beatvault): level codes. A pasted code can't freeze the page, and every real level still comes through whole.
'use strict';
const { test } = require('node:test'), assert = require('node:assert/strict'), vm = require('node:vm');
const { src } = require('./lib.js');
const html = src('beatvault/index.html'), code = [];
for (const m of html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)) if (/var BV = \(function|BV\.LEVELS/.test(m[1]) && !code.length) code.push(m[1]);
const box = { Buffer, console, unescape, escape, performance }; box.window = box.self = box.globalThis = box;
vm.createContext(box); try { vm.runInContext(code[0], box); } catch (e) { /* the page part needs a browser; the engine above it has run */ }
const BV = box.BV, plain = x => JSON.parse(JSON.stringify(x));
const make = (o, more) => BV.encode({ name: 'x', track: 'fold', start: { f: 'hop', sp: 1 }, o, ...more });
const play = d => { const L = BV.compile(d), S = BV.newRun(L), t = Date.now(); for (let i = 0; i < 60 && !S.dead; i++) BV.step(L, S); return Date.now() - t; };

test('every built-in level survives being shared as a code', () => {
  assert.ok(BV.LEVELS.length >= 6);
  for (const l of BV.LEVELS) { const d = l.o ? l : l.d || l.data; assert.deepEqual(plain(BV.decode(BV.encode(d)).o), plain(d.o), l.name); }
});

test('everything the editor can place survives too', () => {
  const o = [['b', 3, 0.5, 1, 0.5], ['h', 10, 3], ['c', 12, 6, 4], ['z', 20.5, 0, 0.5], ['m', 24.5, 1.5, 0.45, 0, 2.5, 2, 0], ['w', 30.5, 2.5, 2, 2, 1, 0], ['p', 34.5, 0, 0, 1],
    ['r', 38.5, 2.5, 1], ['k', 40.5, 2.5], ['g', 44, 's', 3], ['g', 48, 'f', 'glide'], ['v', 52, 1, 4.5], ['e', 56.5, 1.5, 3]];
  const d = BV.decode(make(o)); assert.deepEqual(plain(d.o), o); play(d);
});

test('sizes no level uses are left out, and the rest of the level still plays', () => {
  const ok = ['b', 3, 0, 1, 1];
  for (const bad of [['w', 2, 1, 5e7, 2, 1, 0], ['w', 2, 1, 2, 5e7, 1, 0], ['b', 1e12, 0, 1, 1], ['b', 3, 0, 1e12, 1], ['g', 5, 's', 99]]) {
    const d = BV.decode(make([ok, bad])); assert.deepEqual(plain(d.o), [ok]); assert.ok(play(d) < 1000);
  }
  play(BV.decode(make([ok], { start: { f: 'hop', sp: 99 } })));
  assert.throws(() => BV.decode(make([ok], { track: 'constructor' })), /bad/);
});
