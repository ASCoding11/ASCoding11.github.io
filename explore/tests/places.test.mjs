// Checks every place in explore/ without opening a browser: node explore/tests/places.test.mjs
// Its files are there and agree with each other, the spots the map takes you to are out of doors and near their sight,
// and the page is on the list, in the sitemap and in 404.html's typed addresses.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url)), root = path.resolve(here, '../..'), dir = path.join(root, 'explore'), require = createRequire(import.meta.url);
const read = p => fs.readFileSync(path.join(root, p), 'utf8');
const inside = (x, y, ring) => { let c = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const a = ring[i], b = ring[j]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
const indoors = (P, x, y) => P.buildings.find(b => inside(x, y, b.p[0]) && !b.p.slice(1).some(h => inside(x, y, h)));

const places = fs.readdirSync(dir).filter(d => fs.existsSync(path.join(dir, d, 'place.js')));
assert.ok(places.length, 'there is at least one place');
const hub = read('explore/index.html'), sitemap = read('sitemap.xml'), typed = read('404.html').match(/var PLACES = \[([^\]]*)\]/)[1];
const VER = read('explore/js/world.js').match(/VER = '(\d+)'/)[1];
globalThis.self = globalThis.window = globalThis;

for (const id of places) {
  globalThis.EX = {}; require(path.join(dir, id, 'place.js')); const place = globalThis.EX.place, P = JSON.parse(read(`explore/${id}/place.json`)), page = read(`explore/${id}/index.html`);
  assert.equal(place.id, id);
  for (const f of ['ground.bin', 'sky.bin', 'preview.jpg', 'preview-640.webp', 'preview-1280.webp', ...(place.sets || []), ...(place.far ? ['far.json', 'far.webp'] : []), ...(place.statues ? ['statues.bin', 'statues-lo.bin'] : [])]) assert.ok(fs.existsSync(path.join(dir, id, f)), `${id}/${f} is missing`);
  const [nx, ny, step] = P.grid, [x0, x1, y0, y1] = P.world, ground = zlib.gunzipSync(fs.readFileSync(path.join(dir, id, 'ground.bin')));
  assert.ok(ground.length >= nx * ny * 2, `${id}: ground.bin is shorter than its grid`); assert.ok(Math.abs((nx - 1) * step - (x1 - x0)) <= step && Math.abs((ny - 1) * step - (y1 - y0)) <= step, `${id}: the ground's grid doesn't cover the map`);
  assert.equal(P.trees.length % 4, 0); assert.ok(P.trees.every(Number.isFinite));

  const lie = (() => { const d = new Int16Array(ground.buffer.slice(ground.byteOffset, ground.byteOffset + nx * ny * 2)), g = new Float32Array(nx * ny); for (let j = 0, k = 0, left = 0; j < ny; j++) { let v = left += d[k]; g[k++] = v / 100; for (let i = 1; i < nx; i++) { v += d[k]; g[k++] = v / 100; } } return (x, y) => g[Math.min(ny - 1, Math.max(0, Math.round((y1 - y) / step))) * nx + Math.min(nx - 1, Math.max(0, Math.round((x - x0) / step)))]; })();   // how high the ground is there; with `level` a flight's heights count from the monument's foot, so they can be below zero
  const seen = new Set(), within = (p, m) => p[0] > x0 - m && p[0] < x1 + m && p[1] > y0 - m && p[1] < y1 + m;
  for (const s of place.sights) {
    assert.ok(!seen.has(s.id), `${id}: two sights are called ${s.id}`); seen.add(s.id);
    assert.ok(s.name && s.by && s.text.length > 40, `${id}/${s.id}: needs a name, a line under it and its story`);
    assert.ok(within(s.go, 0), `${id}/${s.id}: you arrive off the map`); const b = s.go[4] === undefined && indoors(P, s.go[0], s.go[1]); assert.ok(!b, `${id}/${s.id}: you arrive inside ${b && (b.n || 'a building')}`);
    assert.ok(Math.hypot(s.x - s.go[0], s.y - s.go[1]) < Math.max(110, (s.tall || 0) * 0.7, s.r * 1.5), `${id}/${s.id}: you arrive too far from it`);   // tall: how high it is in metres, for something you can only see whole from further back
    if (s.fly) for (const p of s.fly.from) assert.ok(within(p, 60) && p[2] > (place.level ? lie(p[0], p[1]) : 0) + 1, `${id}/${s.id}: its flight leaves the map or the air`);
  }
  for (const v of place.vines || []) {   // plants on the walls
    assert.ok(P.buildings.some(b => b.n === v.n), `${id}: ivy on ${v.n}, which the map doesn't have`); assert.ok(['english', 'boston', 'hydrangea'].includes(v.kind) && v.cover > 0 && v.cover <= 1, `${id}: what grows on ${v.n}`);
  }
  assert.equal(!!place.vines, page.includes('js/vines.js'), `${id}: loads vines.js when it has ivy, and only then`);
  for (const l of place.lifts || []) {   // doors that lead up or down inside something tall
    assert.ok(l.at.length === 4 && l.at.every(Number.isFinite) && within(l.at, 0), `${id}: a lift stands off the map`);
    for (const t of l.to) assert.ok(typeof t[0] === 'string' && t.length === 6 && t.slice(1).every(Number.isFinite) && within(t.slice(1), 0) && place.lifts.some(m => Math.hypot(m.at[0] - t[1], m.at[1] - t[2]) < 25 && Math.abs(m.at[3] - t[5]) < 2), `${id}: the lift to ${t[0]} leaves you where there is no way back`);
  }
  assert.ok(!indoors(P, place.start[0], place.start[1]), `${id}: the walk starts inside a building`);

  assert.ok(page.includes(`<link rel="canonical" href="https://ascoding11.github.io/explore/${id}/">`) && page.includes('name="robots" content="index,follow'), `${id}: canonical link or robots tag`);
  assert.match(page, /openstreetmap\.org\/copyright/, `${id}: the map's credit`);
  assert.ok(hub.includes(`href="${id}/"`) && hub.includes(`/explore/${id}/"`), `${id}: not on explore/index.html`);
  assert.ok(sitemap.includes(`/explore/${id}/</loc>`), `${id}: not in sitemap.xml`); assert.ok(typed.includes(`'${id}'`), `${id}: not in PLACES in 404.html`);
  const vers = new Set([...page.matchAll(/(?:\.\.\/js\/[a-z]+\.js|place\.js(?:on)?|explore\.css)\?v=(\d+)/g)].map(m => m[1])); assert.deepEqual([...vers], [VER], `${id}: its ?v= numbers and VER in js/world.js differ`);
  console.log(`${id}: ${P.buildings.length} buildings, ${P.trees.length / 4} trees, ${place.sights.length} sights. Fine.`);
}
