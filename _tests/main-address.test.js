// The address each public page gives search engines: ascoding11.com, on both addresses the site is served at, so Google
// doesn't take one for a copy of the other (_docs/site/search-engines.md).
'use strict';
const { test } = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const { ROOT } = require('./lib.js');
const routes = JSON.parse(fs.readFileSync(path.join(ROOT, '_routes.json'), 'utf8')).include;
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
  const missed = pages.filter(p => p.startsWith('/play/') && !/noindex/.test(headOf(p)) && !routes.includes(p));
  assert.deepEqual(missed, [], 'add these to _routes.json: ' + missed.join(', '));
});

test('_routes.json stays inside what Cloudflare allows', () => {
  assert.ok(routes.length <= 100, routes.length + ' rules (100 at most)');
  assert.equal(new Set(routes).size, routes.length, 'an address is listed twice');
  for (const r of routes) assert.ok(r.startsWith('/') && r.length <= 100, r);
});
