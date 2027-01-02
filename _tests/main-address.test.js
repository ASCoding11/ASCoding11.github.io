// The address each public page gives search engines: ascoding11.com, on both addresses the site is served at, so Google
// doesn't take one for a copy of the other (_docs/site/search-engines.md).
'use strict';
const { test } = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const { ROOT } = require('./lib.js');
const { include, exclude = [] } = JSON.parse(fs.readFileSync(path.join(ROOT, '_routes.json'), 'utf8')), routes = include.concat(exclude);
const covers = (rule, p) => rule.endsWith('/*') ? p === rule.slice(0, -2) || p.startsWith(rule.slice(0, -1)) : p === rule;
const pages = [];
(function look(dir, depth) {
  for (const d of fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true })) {
    if (d.isDirectory()) { if (depth < 3 && !/^[._]|^node_modules$/.test(d.name)) look(path.join(dir, d.name), depth + 1); }
    else if (/\.html$/.test(d.name)) pages.push('/' + path.join(dir, d.name).split(path.sep).join('/').replace(/(^|\/)index\.html$/, '$1'));
  }
})('', 0);

const headOf = p => fs.readFileSync(path.join(ROOT, p, p.endsWith('/') ? 'index.html' : ''), 'utf8').split(/<\/head>/i)[0];

test('every page Google may list says ascoding11.com is its main address', () => {
  const open = pages.map(p => [p, headOf(p)]).filter(([, head]) => !/name="robots" content="[^"]*noindex/.test(head));
  const wrong = [];
  let named = 0;
  for (const [p, head] of open) {
    const at = 'https://ascoding11.com' + (p === '/privacy.html' ? '/privacy' : p);
    for (const m of head.matchAll(/(?:rel="canonical" href|(?:property|name)="(?:og|twitter):url" content)="([^"]*)"/g)) {
      named++;
      if (m[1] !== at) wrong.push(p + ' says ' + m[1]);
    }
  }
  assert.ok(named > 150, 'only ' + named + ' addresses found');
  assert.deepEqual(wrong, []);
});

test('ascoding11.com runs its Function on every Games page, which adds the AdSense site code', () => {
  const missed = pages.filter(p => p.startsWith('/play/') && !/noindex/.test(headOf(p)) && !(include.some(r => covers(r, p)) && !exclude.some(r => covers(r, p))));
  assert.deepEqual(missed, [], '_routes.json leaves these out (one "/play/*" line covers every Games page): ' + missed.join(', '));
});

test('_routes.json stays inside what Cloudflare allows', () => {
  assert.ok(routes.length <= 100, routes.length + ' rules (100 at most)');
  assert.equal(new Set(routes).size, routes.length, 'an address is listed twice');
  for (const r of routes) assert.ok(r.startsWith('/') && r.length <= 100, r);
});

// Cloudflare turns down the whole deploy if one line already covers another, so a new game's own /play/<name>/ line must
// not come back next to "/play/*".
test('no line in _routes.json is already covered by another', () => {
  for (const list of [include, exclude]) {
    const twice = list.filter(r => list.some(o => o !== r && o.endsWith('/*') && covers(o, r)));
    assert.deepEqual(twice, [], 'take these out of _routes.json, a wider line already covers them: ' + twice.join(', '));
  }
});
