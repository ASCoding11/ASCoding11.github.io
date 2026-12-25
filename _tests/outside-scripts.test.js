// Code from another site only runs if it is byte for byte the file we chose: the browser checks its fingerprint (integrity).
// To change a version, take the new fingerprint from the file in the library's own npm package:
//   openssl dgst -sha384 -binary three.min.js | base64
'use strict';
const { test } = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const { execFileSync } = require('node:child_process');
const ROOT = path.join(__dirname, '..');
const KNOWN = {
  'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js': 'CI3ELBVUz9XQO+97x6nwMDPosPR5XvsxW2ua7N1Xeygeh1IxtgqtCkGfQY9WWdHu',
  'https://cdnjs.cloudflare.com/ajax/libs/three.js/0.160.0/three.module.min.js': '8/hf5tabFfIo0BPku31TKUvGIKpWGYaMwNtlSNqNyZzXgZCMd4lnOGWbJElML9dv',
  'https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js': '3zSEDfvllQohrq0PHL1fOXJuC/jSOO34H46t6UQfobFOmxE5BpjjaIJY5F2/bMnU',
  'https://cdnjs.cloudflare.com/ajax/libs/KaTeX/0.16.9/': 'XjKyOOlGwcjNTAIQHIpgOno0Hl1YQqzUOEleOLALmuqehneUG+vnGctmUb0ZY0l8',
  'https://cdn.jsdelivr.net/npm/chart.js@4.4.3/dist/chart.umd.js': 'tgbB5AKnszdcfwcZtTfuhR3Ko1XZdlDfsLtkxiiAZiVkkXCkFmp+FQFh+V/UTo54'
};
const files = execFileSync('git', ['ls-files', '*.html', '*.js'], { cwd: ROOT, encoding: 'utf8', maxBuffer: 1e8 }).split('\n').filter(f => f && !/^(_tests|\.claude|\.github|lib)\//.test(f) && fs.existsSync(path.join(ROOT, f)));
const uses = [];
for (const f of files) {
  const s = fs.readFileSync(path.join(ROOT, f), 'utf8');
  for (const m of s.matchAll(/https:\/\/(?:cdnjs\.cloudflare\.com|cdn\.jsdelivr\.net|unpkg\.com|esm\.sh|cdn\.skypack\.dev)\/[^\s"'`<>]*/g)) uses.push({ f, s, at: m.index, url: m[0] });
}
test('every outside library is one we know, and carries its fingerprint where it is loaded', () => {
  assert.ok(uses.length > 20);
  for (const u of uses) {
    assert.ok(KNOWN[u.url], u.f + ' loads ' + u.url + ', which has no fingerprint in this test');
    assert.ok(u.s.slice(Math.max(0, u.at - 400), u.at + 900).includes('sha384-' + KNOWN[u.url]), u.f + ' loads ' + u.url + ' without checking it');
  }
});
test('a tag with a fingerprint also asks for the file in the way that lets the browser check it', () => {
  for (const f of files) for (const m of fs.readFileSync(path.join(ROOT, f), 'utf8').matchAll(/<(?:script|link)[^>]*integrity=[^>]*>/g)) assert.match(m[0], /crossorigin="anonymous"/, f);
});
