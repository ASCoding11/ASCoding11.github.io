// The Online list: a check-in is sent as seldom as it can be, and nobody who is still here is counted as gone.
'use strict';
const { test } = require('node:test'), assert = require('node:assert/strict');
const { src } = require('./lib.js');
const num = (file, re) => { const m = re.exec(src(file)); assert.ok(m, file + ' no longer has ' + re); return +m[1]; };

test('Online: everyone who counts people online waits longer than a check-in takes', () => {
  const beat = num('social.js', /\bBEAT = (\d+)/);
  assert.ok(beat >= 45000, 'each check-in goes to everyone online: ' + beat + ' ms is too often');
  const slowest = Math.max(beat, 60000);                      // a hidden tab's timers may run only once a minute
  for (const [file, re] of [['social.js', /\bSTALE = (\d+)/], ['hot.js', /\bFRESH = (\d+)/], ['playingnow.js', /\bSOLO_STALE = (\d+)/], ['d06440218d1813a3/index.html', /\bONLINE_STALE=(\d+)/]])
    assert.ok(num(file, re) >= slowest + 10000, file + ' would call people gone who are still here');
});
