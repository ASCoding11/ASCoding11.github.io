'use strict';
// Who counts as here (net.js), without a network: a page that was held up must not think the others have gone.
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm');

function net() {
  const box = { t: 1000, window: {}, sent: [] };
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../net.js'), 'utf8'), { window: box.window, performance: { now: () => box.t }, Date: { now: () => 1e12 + box.t } });
  const N = box.window.KUNet; N.uid = 'me'; N.j = 1; N.upT = box.t;
  N.refs = { me: { update: (o) => { box.sent.push(box.t); return Promise.resolve(o); } } };
  const run = (ms, every) => { for (let i = 0; i < ms; i += every) { box.t += every; N.awake(); } };
  const hear = () => { N.others.set('friend', { ts: N.now(), j: 0, he: 0, heard: N.awake() }); };
  run(1000, 1000);
  return { N, box, run, hear };
}
test('somebody who went quiet is gone after 12 seconds', () => {
  const { N, run, hear } = net(); hear();
  run(11000, 1000); assert.strictEqual(N.live('friend'), true);
  run(2000, 1000); assert.strictEqual(N.live('friend'), false);
});
test('a page that stood still for 14 seconds waits for news before it takes over', () => {
  const { N, run, hear } = net(); hear(); run(2000, 1000);
  run(14000, 14000); assert.strictEqual(N.live('friend'), true); assert.strictEqual(N.elect(false, 0), 'friend');
  hear(); run(4000, 1000); assert.strictEqual(N.live('friend'), true);
  run(9000, 1000); assert.strictEqual(N.live('friend'), false);
});
test('still nothing after the stall: then they are gone', () => {
  const { N, run, hear } = net(); hear(); run(14000, 14000); assert.strictEqual(N.live('friend'), true);
  run(5000, 1000); assert.strictEqual(N.live('friend'), false); assert.strictEqual(N.elect(false, 0), 'me');
});
test('an old entry somebody left behind never counts', () => {
  const { N } = net(); N.others.set('ghost', { ts: N.now() - 60000, j: 0, he: 9, heard: 0 });
  assert.strictEqual(N.live('ghost'), false);
});
test('the drawing loop sends the heartbeat only when the timer is late', () => {
  const { N, box } = net(); N.hbT = box.t;
  for (let i = 0; i < 100; i++) { box.t += 100; N.pulse(4000); }   // 10 s of frames, no timer at all
  assert.strictEqual(box.sent.length, 2);
});
