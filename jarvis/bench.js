// The 3D bench: parts, camera, view commands, labels and the dial. Shared by the Mac window and the browser version.
import * as THREE from 'three';
import { OrbitControls } from './vendor/addons/OrbitControls.js';
import { toCreasedNormals } from './vendor/addons/BufferGeometryUtils.js';
import Manifold from './vendor/manifold.js';
import { buildSolid, measure, material, explodeOffsets, stl } from './geometry.js';

export const $ = (id) => document.getElementById(id);
/** What the page around the bench sets: `built` hears about each finished part, and the rest drive the dial. Optional: `bands()` gives the
    pitches the microphone hears (0 to 255 each), `speaking` is true while Jarvis talks, `progress` (0 to 1) draws the outer arc,
    `frame(dt)` runs before each picture, and `away` is true while something else covers the bench. */
export const ui = { built() {}, busy: false, welcome: false, mode: 'offline', level: 0, shut: 0, hasMic: false };
export const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const slug = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);

// ---------- stage ----------
const renderer = new THREE.WebGLRenderer({ canvas: $('bench'), antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.NeutralToneMapping;
const stage = new THREE.Scene();
{ // behind everything: a pool of blue light that falls off into the dark
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'), f = g.createRadialGradient(256, 250, 0, 256, 256, 370); f.addColorStop(0, '#0f3474'); f.addColorStop(0.45, '#081f4c'); f.addColorStop(1, '#030d24'); g.fillStyle = f; g.fillRect(0, 0, 512, 512); stage.background = new THREE.CanvasTexture(c); stage.background.colorSpace = THREE.SRGBColorSpace;
}
{ // what the metal reflects: a dark photo studio with long lamps, so edges catch thin bright lines
  const room = new THREE.Scene(), put = (w, h, at, color, power) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power), side: THREE.DoubleSide })); m.position.set(...at); m.lookAt(0, 0, 0); room.add(m); };
  const walls = new THREE.SphereGeometry(9, 32, 24), from = ['#0d2350', '#2b3548', '#8795ad', '#eef3fb'].map((c) => new THREE.Color(c)), c = new THREE.Color(); walls.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: walls.attributes.position.count }, (_, i) => { const h = Math.min(2.999, (walls.attributes.position.getZ(i) / 9 + 1) * 1.5), k = Math.floor(h); return c.copy(from[k]).lerp(from[k + 1], h - k).toArray(); }).flat(), 3)); room.add(new THREE.Mesh(walls, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide }))); // darker towards the floor
  put(7, 3, [0, -1, 6], '#ffffff', 5); put(1, 9, [-6, -2, 1.5], '#eaf3ff', 9); put(1.4, 8, [5, 4, 1], '#a9d6ff', 8); put(8, 1, [1, -6, -1.5], '#9fbfff', 2); put(12, 12, [0, 0, -6], '#0e3f94', 0.9);
  stage.environment = new THREE.PMREMGenerator(renderer).fromScene(room, 0.02).texture; stage.environmentIntensity = 1.15;
}
export const camera = new THREE.PerspectiveCamera(36, 1, 1, 10000); camera.up.set(0, 0, 1);
const controls = new OrbitControls(camera, $('bench')); controls.enableDamping = true; controls.dampingFactor = 0.12;
controls.addEventListener('start', () => { fly = null; });
const sun = new THREE.DirectionalLight('#f4f8ff', 1.9); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.6;
stage.add(sun, sun.target);
const model = new THREE.Group(); stage.add(model);

// The floor: a fine blueprint grid in real millimetres that fades into the dark.
const matCanvas = document.createElement('canvas'); matCanvas.width = matCanvas.height = 2048;
const matTexture = new THREE.CanvasTexture(matCanvas); matTexture.colorSpace = THREE.SRGBColorSpace; matTexture.anisotropy = 8;
const mat = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshStandardMaterial({ map: matTexture, color: '#b9c4d8', envMapIntensity: 0.35, roughness: 0.9, transparent: true })); mat.receiveShadow = true; stage.add(mat);
export const world = { stage, model, controls, paper: mat }; // for what else the page puts in the scene
let matStep = 0;
function printMat(step) {
  if (step === matStep) return; matStep = step;
  const g = matCanvas.getContext('2d'), W = 2048, edge = 24, cells = 20, c = (W - 2 * edge) / cells, mid = W / 2, fade = (stops) => { const f = g.createRadialGradient(mid, mid, 0, mid, mid, mid); for (const [at, a] of stops) f.addColorStop(at, `rgba(0,0,0,${a})`); return f; };
  g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.clearRect(0, 0, W, W); g.fillStyle = '#0d3b8c'; g.fillRect(0, 0, W, W); g.strokeStyle = g.fillStyle = '#cfe6ff';
  for (let i = 0; i <= cells * 5; i++) {
    const p = edge + (i * c) / 5, axis = i === cells * 2.5, cell = i % 5 === 0;
    g.globalAlpha = axis ? 0.75 : cell ? 0.3 : 0.1; g.lineWidth = axis ? 2 : 1.2; g.beginPath(); g.moveTo(p, 0); g.lineTo(p, W); g.moveTo(0, p); g.lineTo(W, p); g.stroke();
  }
  g.globalAlpha = 0.9; g.lineWidth = 1.6; for (let x = 0; x <= cells; x += 5) for (let y = 0; y <= cells; y += 5) { const u = edge + x * c, v = edge + y * c; g.beginPath(); g.moveTo(u - 12, v); g.lineTo(u + 12, v); g.moveTo(u, v - 12); g.lineTo(u, v + 12); g.stroke(); }
  g.globalAlpha = 0.8; g.font = '400 19px Mona, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'top';
  for (let i = 2; i < cells; i += 2) { const v = (i - cells / 2) * step; if (!v) continue; const label = `${+v.toFixed(2)}${i === cells - 2 ? ' mm' : ''}`, p = edge + i * c; g.fillText(label, p + 7, mid + 7); g.fillText(label, mid + 7, W - p + 7); }
  g.globalCompositeOperation = 'destination-in'; g.globalAlpha = 1; g.fillStyle = fade([[0, 1], [0.35, 0.92], [0.7, 0.4], [1, 0]]); g.fillRect(0, 0, W, W);
  matTexture.needsUpdate = true; mat.scale.setScalar(((W * step) / c));
}
document.fonts.load('400 19px Mona').finally(() => { const s = matStep; matStep = 0; printMat(s || 10); });

// ---------- the parts ----------
let M; // the geometry engine
export const bench = new Map(); // id -> { part, solid, info, mesh, lines, offset, goal }
export const view = { amount: 0, ids: null, xray: new Set(), hidden: new Set(), isolated: null, section: null, dims: false, labels: null, edges: true, spin: 0, focus: null };
let fly = null, building = Promise.resolve();

function draw(item) {
  let solid = item.solid, cut = null;
  if (view.section) {
    const box = bounds([...bench.values()], false), axis = 'xyz'.indexOf(view.section), mid = box.getCenter(new THREE.Vector3()).toArray()[axis];
    const n = [0, 0, 0]; n[axis] = axis === 1 ? 1 : -1;
    solid = cut = item.solid.trimByPlane(n, axis === 1 ? mid + 0.01 : -mid + 0.01);
  }
  const m = solid.getMesh(), raw = new THREE.BufferGeometry();
  raw.setAttribute('position', new THREE.BufferAttribute(m.vertProperties, 3)); raw.setIndex(new THREE.BufferAttribute(m.triVerts, 1));
  const smooth = m.triVerts.length ? toCreasedNormals(raw, 0.6) : raw;
  item.mesh.geometry.dispose(); item.mesh.geometry = smooth;
  item.lines.geometry.dispose(); item.lines.geometry = m.triVerts.length && m.triVerts.length < 180000 ? new THREE.EdgesGeometry(raw, 32) : new THREE.BufferGeometry();
  raw.dispose(); cut?.delete();
}
function paint(item) {
  const look = material(item.part.material), ghost = view.xray.has(item.part.id), o = ghost ? 0.2 : look.opacity || 1, mm = item.mesh.material;
  mm.color.set(item.part.color || look.color); mm.metalness = item.part.color ? Math.min(look.metal, 0.35) : look.metal; mm.roughness = look.rough;
  if (mm.transparent !== o < 1) { mm.transparent = o < 1; mm.needsUpdate = true; }
  mm.opacity = o; mm.depthWrite = o === 1; item.mesh.castShadow = o === 1; item.lines.visible = view.edges; item.lines.material.opacity = ghost ? 0.8 : 0.45;
  item.lines.material.color.set(ghost ? '#dcefff' : '#a9d4ff');
  item.mesh.visible = !view.hidden.has(item.part.id) && (!view.isolated || view.isolated.has(item.part.id));
}
export function addPart(part, { fresh = true, n } = {}) {
  building = building.then(async () => {
    await engine;
    let solid;
    try { solid = buildSolid(M, part); } catch (e) { ui.built(n, part.id, String(e?.message || e).slice(0, 300)); return; }
    ui.built(n, part.id); drop(part.id);
    const mesh = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshStandardMaterial({ side: THREE.DoubleSide })); mesh.receiveShadow = true; mesh.userData.id = part.id;
    const lines = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ transparent: true })); mesh.add(lines); model.add(mesh);
    const item = { part, solid, info: measure(solid, part.material), mesh, lines, goal: new THREE.Vector3() };
    bench.set(part.id, item);
    if (view.section) for (const i of bench.values()) draw(i); else draw(item);
    paint(item); arrange();
    // New parts slide in from the direction they would be assembled.
    if (fresh && !calm) { const d = new THREE.Vector3(...(Array.isArray(part.explode) && part.explode.some(Boolean) ? part.explode : [0, 0, item.info.size[2] + 20])); mesh.position.copy(item.goal).addScaledVector(d, 0.6); } else mesh.position.copy(item.goal);
    list(); settle();
    await new Promise(requestAnimationFrame);
  }).catch((e) => console.error(e));
  return building;
}
function drop(id) {
  const i = bench.get(id); if (!i) return;
  model.remove(i.mesh); i.mesh.geometry.dispose(); i.mesh.material.dispose(); i.lines.geometry.dispose(); i.lines.material.dispose(); i.solid.delete(); bench.delete(id);
}
function wipe() { for (const id of [...bench.keys()]) drop(id); Object.assign(view, { amount: 0, ids: null, isolated: null, section: null, focus: null }); view.xray.clear(); view.hidden.clear(); }

function arrange() {
  const chosen = [...bench.values()].filter((i) => !view.ids || view.ids.has(i.part.id));
  const off = view.amount ? explodeOffsets(chosen.map((i) => ({ id: i.part.id, min: i.info.min, max: i.info.max, explode: view.ids ? undefined : i.part.explode }))) : {};
  for (const i of bench.values()) i.goal.set(...(off[i.part.id] || [0, 0, 0])).multiplyScalar(view.amount);
}
function bounds(items, moved = true) {
  const b = new THREE.Box3();
  for (const i of items) { const s = moved ? i.goal : new THREE.Vector3(); b.expandByPoint(new THREE.Vector3(...i.info.min).add(s)); b.expandByPoint(new THREE.Vector3(...i.info.max).add(s)); }
  return b;
}
const shown = () => [...bench.values()].filter((i) => i.mesh.visible);

// ---------- camera ----------
function aim(box, { dir, close = 1.22 } = {}) {
  if (box.isEmpty()) return;
  const c = box.getCenter(new THREE.Vector3()), r = Math.max(box.getSize(new THREE.Vector3()).length() / 2, 0.5);
  const half = Math.min(camera.fov / 2, THREE.MathUtils.radToDeg(Math.atan(Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.aspect)));
  move(c, dir || camera.position.clone().sub(controls.target), (r * close) / Math.sin(THREE.MathUtils.degToRad(half)));
}
function move(target, dir, dist) {
  const from = new THREE.Spherical().setFromVector3(turnUp(camera.position.clone().sub(controls.target))), to = new THREE.Spherical().setFromVector3(turnUp(dir.clone().setLength(dist)));
  to.phi = Math.min(Math.PI - 0.02, Math.max(0.02, to.phi));
  const spin = ((to.theta - from.theta + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
  fly = { t: 0, a: controls.target.clone(), b: target.clone(), from, to, spin };
  if (calm) step(1);
}
const turnUp = (v) => new THREE.Vector3(v.x, v.z, -v.y), turnBack = (v) => new THREE.Vector3(v.x, -v.z, v.y); // Spherical assumes Y is up
function step(dt) {
  if (!fly) return;
  fly.t = Math.min(1, fly.t + dt / 0.75); const k = calm ? 1 : 1 - (1 - fly.t) ** 3, f = fly;
  const s = new THREE.Spherical(f.from.radius * (f.to.radius / f.from.radius) ** k, f.from.phi + (f.to.phi - f.from.phi) * k, f.from.theta + f.spin * k);
  controls.target.lerpVectors(f.a, f.b, k); camera.position.copy(controls.target).add(turnBack(new THREE.Vector3().setFromSpherical(s)));
  if (k >= 1) fly = null;
}
const ISO = new THREE.Vector3(0.75, -1.15, 0.72);
let settleTimer;
function settle(dir) { // refit once a burst of new parts has landed
  clearTimeout(settleTimer); settleTimer = setTimeout(() => { if (!view.focus) aim(bounds(shown()), { dir: dir || (firstLook ? ISO : undefined) }); firstLook = false; }, 120);
}
let firstLook = true;

// ---------- view commands ----------
const SIDES = { front: [0, -1, 0.02], back: [0, 1, 0.02], left: [-1, 0, 0.02], right: [1, 0, 0.02], top: [0, -0.02, 1], bottom: [0, -0.02, -1], iso: ISO.toArray() };
function pick(ids) {
  if (!Array.isArray(ids) || !ids.length) return null;
  const s = new Set(ids.map(slug)), hit = [...bench.values()].filter((i) => s.has(i.part.id) || s.has(slug(i.part.name)) || (i.part.group && s.has(slug(i.part.group)))).map((i) => i.part.id);
  return hit.length ? new Set(hit) : null;
}
export const COMMANDS = {
  explode({ amount, by, ids }) {
    view.ids = pick(ids); view.focus = null; view.isolated = null;
    view.amount = Math.max(0, Math.min(3, by !== undefined ? view.amount + by : amount ?? 1));
    if (view.amount && bench.size === 1) $('reply').textContent = 'This is all one piece, so I moved in closer instead.';
    if (!view.amount) view.ids = null;
    repaint(); arrange();
    aim(bounds(view.ids ? shown().filter((i) => view.ids.has(i.part.id)) : shown()), { close: view.amount && bench.size > 1 ? 1.12 : 1.22 });
  },
  focus({ ids, isolate }) { const s = pick(ids); if (!s) return; view.focus = s; for (const i of s) view.hidden.delete(i); view.isolated = isolate ? s : null; repaint(); aim(bounds([...bench.values()].filter((i) => s.has(i.part.id))), { close: 1.5 }); },
  zoom({ factor }) { const d = camera.position.clone().sub(controls.target), now = fly ? fly.to.radius : d.length(); move(fly ? fly.b : controls.target, d, now * Math.max(0.05, Math.min(20, Number(factor) || 0.7))); },
  look({ side }) { aim(bounds(view.focus ? [...bench.values()].filter((i) => view.focus.has(i.part.id)) : shown()), { dir: new THREE.Vector3(...(SIDES[side] || SIDES.iso)) }); },
  rotate({ dir, degrees }) {
    const a = THREE.MathUtils.degToRad(Number(degrees) || 45), s = new THREE.Spherical().setFromVector3(turnUp(camera.position.clone().sub(controls.target))), t = fly ? fly.b : controls.target, r = fly ? fly.to.radius : s.radius;
    if (dir === 'left') s.theta += a; if (dir === 'right') s.theta -= a; if (dir === 'up') s.phi += a; if (dir === 'down') s.phi -= a;
    s.phi = Math.min(Math.PI - 0.05, Math.max(0.05, s.phi)); s.radius = 1;
    const spin = dir === 'left' ? a : dir === 'right' ? -a : 0; move(t, turnBack(new THREE.Vector3().setFromSpherical(s)), r); if (fly && spin) fly.spin = spin;
  },
  spin({ on, speed }) { view.spin = on ? Number(speed) || 1 : 0; },
  xray({ on, ids }) { const s = pick(ids) || new Set(bench.keys()); for (const i of s) on ? view.xray.add(i) : view.xray.delete(i); repaint(); },
  section({ axis }) { view.section = 'xyz'.includes(axis || '?') ? axis : null; for (const i of bench.values()) draw(i); if (view.section) aim(bounds(shown()), { dir: new THREE.Vector3(...{ x: [1.3, -0.6, 0.5], y: [0.5, -1.3, 0.5], z: [0.4, -0.7, 1.2] }[view.section]) }); },
  visible({ ids, on }) { const s = pick(ids); if (!s) return; for (const i of s) on ? view.hidden.delete(i) : view.hidden.add(i); if (on && view.isolated) view.isolated = null; repaint(); },
  dims({ on }) { view.dims = !!on; }, labels({ on }) { view.labels = !!on; }, edges({ on }) { view.edges = !!on; repaint(); },
  reset() { view.hidden.clear(); view.isolated = view.focus = null; view.spin = 0; repaint(); aim(bounds(shown()), { dir: ISO }); },
};
function repaint() { for (const i of bench.values()) paint(i); list(); }

// ---------- words around the model ----------
const grams = (g) => (g >= 1000 ? `${(g / 1000).toFixed(g < 10000 ? 2 : 1)} kg` : g >= 10 ? `${Math.round(g)} g` : `${g.toFixed(1)} g`);
const mm = (v) => `${v >= 100 ? Math.round(v) : +v.toFixed(1)} mm`;
export function list() {
  const ul = $('parts').firstElementChild, items = [...bench.values()]; ul.replaceChildren(...items.map((i) => {
    const li = document.createElement('li'), b = document.createElement('button'), n = document.createElement('span'), w = document.createElement('small');
    n.textContent = i.part.name; w.textContent = grams(i.info.grams); b.append(n, w); b.style.setProperty('--swatch', i.part.color || material(i.part.material).color);
    b.classList.toggle('off', !i.mesh.visible); b.classList.toggle('on', !!view.focus?.has(i.part.id)); b.onclick = () => COMMANDS.focus({ ids: [i.part.id] }); li.append(b); return li;
  }));
  $('parts').hidden = !items.length;
  const s = bounds(items, false).getSize(new THREE.Vector3());
  $('total').textContent = items.length ? `${items.length} part${items.length > 1 ? 's' : ''}, ${grams(items.reduce((a, i) => a + i.info.grams, 0))}, ${mm(s.x)} by ${mm(s.y)} by ${mm(s.z)}` : '';
  $('empty').hidden = (!!items.length && !ui.welcome) || !$('enroll').hidden || ui.busy;
}
const NS = 'http://www.w3.org/2000/svg';
function annotate() {
  const svg = $('notes'), W = innerWidth, H = innerHeight, out = [];
  const px = (v) => { const p = v.clone().project(camera); return [((p.x + 1) * W) / 2, ((1 - p.y) * H) / 2, p.z]; };
  const el = (n, a, text) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); if (text) e.textContent = text; return e; };
  const wanted = view.labels ?? (view.amount > 0.3 && bench.size > 1);
  if (wanted) {
    const small = W <= 760, foot = small ? 270 : 170; // on a phone: the biggest parts only, with the names along the sides
    let tags = shown().filter((i) => !view.focus || view.focus.has(i.part.id)).map((i) => ({ i, at: px(new THREE.Vector3(...i.info.min).add(new THREE.Vector3(...i.info.max)).multiplyScalar(0.5).add(i.mesh.position)) })).filter((t) => t.at[2] < 1 && t.at[0] > 0 && t.at[0] < W && t.at[1] > 0 && t.at[1] < H);
    tags = tags.sort((a, b) => b.i.info.volume - a.i.info.volume).slice(0, small ? 10 : 24);
    const mid = tags.reduce((a, t) => a + t.at[0], 0) / (tags.length || 1), lo = Math.min(...tags.map((t) => t.at[0])), hi = Math.max(...tags.map((t) => t.at[0]));
    tags.sort((a, b) => a.at[0] - b.at[0]); const cut = Math.ceil(tags.length / 2);
    [tags.slice(0, cut), tags.slice(cut)].forEach((side, right) => {
      const panel = W > 760 ? 290 : 20, reach = Math.min(230, W * 0.2);
      const x = small ? (right ? W - 12 : 12) : right ? Math.min(W - panel - 130, Math.max(hi, mid) + reach) : Math.max(170, Math.min(lo, mid) - reach);
      side.sort((a, b) => a.at[1] - b.at[1]); const gap = Math.min(30, (H - 100 - foot) / Math.max(1, side.length)); let y = small ? 130 : 100;
      const ys = side.map((t) => (y = Math.max(y, t.at[1] - 10) + gap) - gap), over = Math.max(0, (ys.at(-1) || 0) - (H - foot));
      side.forEach((t, k) => {
        const ty = ys[k] - over, g = el('g', {}), name = t.i.part.name, way = right ? -1 : 1, from = x + way * (small ? name.length * 7 + 6 : 6), bend = from + way * 16;
        g.append(el('path', { d: `M${t.at[0]} ${t.at[1]}L${bend} ${ty}H${from}` }), el('circle', { cx: t.at[0], cy: t.at[1], r: 2.6 }), el('text', { x, y: ty + 4.5, 'text-anchor': !!right !== small ? 'start' : 'end' }, name)); out.push(g);
      });
    });
  }
  if (view.dims && shown().length) {
    const items = view.focus ? shown().filter((i) => view.focus.has(i.part.id)) : shown(), b = bounds(items), s = b.getSize(new THREE.Vector3()), g = 0.09 * s.length(), cam = camera.position;
    const x = cam.x > controls.target.x ? b.max.x : b.min.x, y = cam.y > controls.target.y ? b.max.y : b.min.y, sx = x === b.max.x ? g : -g, sy = y === b.max.y ? g : -g, ox = x === b.max.x ? b.min.x - g : b.max.x + g;
    const V = (...a) => new THREE.Vector3(...a);
    for (const [p, q, l] of [[V(b.min.x, y + sy, b.min.z), V(b.max.x, y + sy, b.min.z), s.x], [V(x + sx, b.min.y, b.min.z), V(x + sx, b.max.y, b.min.z), s.y], [V(ox, y, b.min.z), V(ox, y, b.max.z), s.z]]) {
      const a = px(p), c = px(q); if (a[2] > 1 || c[2] > 1) continue;
      const L = Math.hypot(c[0] - a[0], c[1] - a[1]); if (L < 14) continue; const nx = (-(c[1] - a[1]) / L) * 6, ny = ((c[0] - a[0]) / L) * 6, d = el('g', { class: 'dim' });
      d.append(el('path', { d: `M${a[0]} ${a[1]}L${c[0]} ${c[1]}M${a[0] - nx} ${a[1] - ny}l${2 * nx} ${2 * ny}M${c[0] - nx} ${c[1] - ny}l${2 * nx} ${2 * ny}` }), el('text', { x: (a[0] + c[0]) / 2, y: (a[1] + c[1]) / 2 + 5, 'text-anchor': 'middle' }, mm(l))); out.push(d);
    }
  }
  svg.replaceChildren(...out);
}

// ---------- voice dial ----------
export const UNSURE = 'I’m not sure that was you, so I didn’t do it.';
export const STATES = { asleep: 'Say “Jarvis”', awake: 'Listening', working: 'Working', confirm: 'Waiting for your yes', enrolling: 'Listening', typing: 'Ready', offline: 'Jarvis isn’t running' };
const COLOR = { you: [255, 184, 92], jarvis: [150, 226, 255], rest: [160, 196, 245], shut: [120, 145, 190] }, BARS = 96, TURN = Math.PI * 2;
const bars = new Float32Array(BARS), tint = [...COLOR.rest]; let power = 0, lit = 0, filled = 0, spin = 0;
/** What each bar around the core should be: the real pitches of your voice if the page can hear them, or else made up from how loud it is. */
function sound(time) {
  const real = ui.speaking ? null : ui.bands?.(), half = BARS / 2;
  for (let i = 0; i < half; i++) {
    const made = (calm ? 0 : 0.05 + 0.04 * Math.sin(i * 0.55 + time / 700) * Math.sin(i * 0.21 - time / 1100)) + ui.level * (0.35 + 0.65 * Math.abs(Math.sin(i * 0.9 + time / 90) * Math.sin(i * 0.37 - time / 210))), v = real ? (real[2 + Math.floor((i / half) ** 1.4 * 90)] / 255) ** 1.6 + 0.04 : made;
    for (const k of [i, BARS - 1 - i]) bars[k] += (v - bars[k]) * (v > bars[k] ? 0.55 : 0.16); // jumps up, falls slowly; the same on both sides
  }
}
function dial(time) {
  const el = $('dial'), size = Math.round(el.clientWidth * (devicePixelRatio > 1 ? 3 : 2)); if (el.width !== size) el.width = el.height = size;
  const g = el.getContext('2d'), { mode } = ui, awake = !['asleep', 'offline', 'off'].includes(mode), blocked = performance.now() < ui.shut, talk = ui.speaking || mode === 'enrolling';
  if (ui.speaking && !calm) ui.level = Math.max(ui.level, ui.loud?.() ?? 0.45 + 0.3 * Math.sin(time / 130) * Math.sin(time / 47)); // the browser doesn't say how loud its own voice is, but the page's voice does
  el.classList.toggle('talking', talk); sound(time); power += (Math.max(ui.level, bars.reduce((x, y) => x + y, 0) / BARS) - power) * 0.25; ui.level *= 0.86; lit += ((awake || ui.speaking ? 1 : 0.7) - lit) * 0.08; filled += ((ui.progress ?? 0) - filled) * 0.08;
  const want = blocked ? COLOR.shut : ui.speaking ? COLOR.jarvis : awake ? COLOR.you : COLOR.rest; for (let i = 0; i < 3; i++) tint[i] += (want[i] - tint[i]) * 0.14;
  const rgb = tint.map(Math.round).join(), color = (a) => `rgba(${rgb},${a})`, white = (a) => `rgba(255,255,255,${a})`, t = calm ? 0 : time / 1000, fast = mode === 'working' ? 3.2 : talk ? 1.5 : awake ? 1 : 0.35;
  const ring = (r, from, to, width, style) => { g.beginPath(); g.arc(0, 0, r, from, to); g.lineWidth = width; g.strokeStyle = style; g.stroke(); };
  spin += calm ? 0 : fast * 0.012; g.setTransform(size / 200, 0, 0, size / 200, size / 2, size / 2); g.clearRect(-100, -100, 200, 200); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round';

  const glow = g.createRadialGradient(0, 0, 0, 0, 0, 96); glow.addColorStop(0, color((0.1 + power * 0.3) * lit)); glow.addColorStop(1, color(0)); g.fillStyle = glow; g.fillRect(-100, -100, 200, 200);
  // a hairline scale with one light going round it. While you read the lines, the arc shows how far you are.
  for (let i = 0; i < 120; i++) { const a = (i / 120) * TURN, r = i % 30 ? 86 : 82; g.beginPath(); g.moveTo(Math.cos(a) * r, Math.sin(a) * r); g.lineTo(Math.cos(a) * 89, Math.sin(a) * 89); g.lineWidth = 0.7; g.strokeStyle = color((i % 30 ? 0.35 : 0.9) * lit); g.stroke(); }
  if (ui.progress != null) { ring(95, 0, TURN, 0.7, color(0.3)); if (filled > 0.004) ring(95, -TURN / 4, -TURN / 4 + filled * TURN, 1.8, white(0.95)); }
  for (let i = 0; i < 24; i++) ring(78, spin + i * 0.05, spin + (i + 1) * 0.05, 1.1, color((i / 24) ** 2 * lit)); ring(78, 0, TURN, 0.6, color(0.2 * lit));
  // the voice: three fine lines that swell with each pitch
  const tip = (i, by, turn) => { const a = ((i + 0.5) / BARS) * TURN - TURN / 4 + turn, r = 46 + bars[i % BARS] * by; return [Math.cos(a) * r, Math.sin(a) * r]; };
  for (const [by, turn, width, style] of [[30, 0, 1.3, white(0.9 * lit)], [21, spin * 0.25, 0.9, color(0.7 * lit)], [-24, -spin * 0.25, 0.9, color(0.45 * lit)]]) {
    g.beginPath(); for (let i = 0; i <= BARS; i++) { const [x, y] = tip(i, by, turn), [u, v] = tip(i + 1, by, turn); if (!i) g.moveTo((x + u) / 2, (y + v) / 2); else g.quadraticCurveTo(x, y, (x + u) / 2, (y + v) / 2); } g.lineWidth = width; g.strokeStyle = style; g.stroke();
  }
  const heart = 2.6 + power * 9 + (calm ? 0 : Math.sin(t * 2) * 0.3); g.fillStyle = white(0.95 * lit); g.beginPath(); g.arc(0, 0, heart, 0, TURN); g.fill(); ring(0.1 + heart * 3.4, 0, TURN, 0.8, color(0.5 * lit));
}
let stateNote = '', noteUntil = 0;
export function showState() { $('state').textContent = performance.now() < noteUntil ? stateNote : STATES[!ui.hasMic && (ui.mode === 'asleep' || ui.mode === 'awake') ? 'typing' : ui.mode] || ''; }
export function note(text, ms) { stateNote = text; noteUntil = performance.now() + ms; showState(); setTimeout(showState, ms + 30); }

// ---------- what the page can ask for ----------
export const later = (job) => { building = building.then(job).catch(console.error); return building; };
export const command = (cmd, options = {}) => later(() => COMMANDS[cmd]?.(options));
export const remove = (ids) => later(() => { ids.forEach(drop); arrange(); list(); settle(); });
export const ready = () => building;
export const printFile = () => stl([...bench.values()].map((i) => i.solid));
/** Shows a whole model. fit: it's a different one, so look at it afresh; otherwise the exploded view and cut stay as they are. */
export function load({ title, parts }, fit) {
  const keep = { amount: view.amount, section: view.section };
  later(() => { wipe(); if (fit) firstLook = true; $('title').textContent = title || ''; list(); });
  for (const p of parts) addPart(p, { fresh: false });
  if (!fit) later(() => { Object.assign(view, keep); arrange(); if (keep.section) for (const i of bench.values()) draw(i); });
}

let downAt; const ray = new THREE.Raycaster();
$('bench').addEventListener('pointerdown', (e) => { downAt = [e.clientX, e.clientY]; });
$('bench').addEventListener('dblclick', (e) => {
  if (Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 4) return;
  ray.setFromCamera(new THREE.Vector2((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2), camera);
  const hit = ray.intersectObjects(shown().map((i) => i.mesh), false)[0]; if (hit) COMMANDS.focus({ ids: [hit.object.userData.id] });
});

// ---------- run ----------
function resize() { renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); }
addEventListener('resize', resize); resize();
camera.position.copy(ISO).setLength(420); printMat(10);
let last = performance.now(), floor = 0, slow = 0, sharp = Math.min(devicePixelRatio, 2);
function frame(now) {
  const took = now - last, dt = Math.min(0.05, took / 1000); last = now;
  if (took < 1000) slow = Math.max(0, slow + (took > 42 ? 1 : -2)); if (slow > 24 && sharp > 0.6) { slow = 0; sharp *= 0.75; renderer.setPixelRatio(sharp); } // a slow computer gets a slightly softer picture that keeps moving
  if (ui.away) { dial(now); requestAnimationFrame(frame); return; }
  for (const i of bench.values()) i.mesh.position.lerp(i.goal, calm ? 1 : 1 - Math.exp(-dt * 6));
  step(dt);
  if (view.spin && !fly) camera.position.sub(controls.target).applyAxisAngle(new THREE.Vector3(0, 0, 1), dt * 0.5 * view.spin).add(controls.target);
  controls.update();
  const items = [...bench.values()], box = bounds(items), rest = bounds(items, false), size = items.length ? Math.max(1, rest.getSize(new THREE.Vector3()).length()) : 150;
  const raw = size / 9, p = 10 ** Math.floor(Math.log10(raw)); printMat([1, 2, 5, 10].find((k) => k * p >= raw) * p);
  floor += ((items.length ? box.min.z : 0) - 0.002 * size - floor) * (calm ? 1 : 1 - Math.exp(-dt * 7)); mat.position.z = floor;
  const d = camera.position.distanceTo(controls.target), far = items.length ? box.getSize(new THREE.Vector3()).length() : 200; camera.near = Math.max(0.01, d / 200); camera.far = d + far * 4 + mat.scale.x * 2; camera.updateProjectionMatrix();
  const c = items.length ? box.getCenter(new THREE.Vector3()) : new THREE.Vector3(), R = Math.max(far, size) * 0.75; sun.target.position.copy(c); sun.position.copy(c).add(new THREE.Vector3(-0.5, -0.65, 1.5).multiplyScalar(R * 2));
  Object.assign(sun.shadow.camera, { left: -R, right: R, top: R, bottom: -R, near: R * 0.2, far: R * 6 }); sun.shadow.camera.updateProjectionMatrix(); sun.shadow.normalBias = size * 0.002;
  ui.frame?.(dt); renderer.render(stage, camera); annotate(); dial(now); requestAnimationFrame(frame);
}
const engine = Manifold({ locateFile: () => new URL('./vendor/manifold.wasm', import.meta.url).href }).then((m) => { m.setup(); M = m; });
engine.catch((e) => { console.error(e); $('reply').textContent = 'The 3D engine didn’t start. Reload this window.'; });
requestAnimationFrame(frame);
window.jarvis = { bench, view, camera, target: controls.target, ready }; // for tests
