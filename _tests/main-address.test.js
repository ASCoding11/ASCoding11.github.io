// The address each public page gives search engines. A page whose canonical link names ascoding11.github.io has to be
// listed in _routes.json, or ascoding11.com sends it out unchanged (functions/_middleware.js) and it looks like a copy.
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

test('every page Google may list says ascoding11.com is its main address', () => {
  const missed = pages.filter(p => {
    const head = fs.readFileSync(path.join(ROOT, p, p.endsWith('/') ? 'index.html' : ''), 'utf8').split(/<\/head>/i)[0];
    return /rel="canonical" href="https:\/\/ascoding11\.github\.io/.test(head) && !/name="robots" content="[^"]*noindex/.test(head) && !routes.includes(p);
  });
  assert.ok(pages.length > 60);
  assert.deepEqual(missed, [], 'add these to _routes.json: ' + missed.join(', '));
});

test('_routes.json stays inside what Cloudflare allows', () => {
  assert.ok(routes.length <= 100, routes.length + ' rules (100 at most)');
  assert.equal(new Set(routes).size, routes.length, 'an address is listed twice');
  for (const r of routes) assert.ok(r.startsWith('/') && r.length <= 100, r);
});
