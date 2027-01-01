// The online-play lab: several players, each in a separate browser with a separate network, against local stand-ins
// for everything the games talk to. Nothing here can reach the live database, the live relay or any other real server:
// every browser's only way out is a proxy in this file, and the proxy only knows the local stand-ins.
//
//   the site            this checkout (SITE_ROOT=folder for another copy, or another one per player: an old page against a new one)
//   Realtime Database   Google's own emulator, with the rules in rules.json (our best copy: the live ones aren't in the repo)
//   Firestore           Google's own emulator, with firestore.rules (the same)
//   the game relay      the real server code from ASCoding11/game-server, run here
//   sign-in             a small fake that hands every browser an anonymous account
//
// First use downloads the emulators, the Firebase SDK and the relay into ~/.cache/ascoding-online (ONLINE_CACHE to
// change it). Needs Java 21, git and npm. Used by run.mjs and by the tests in tests/.
import { createRequire } from 'node:module';
import { spawn, execFileSync } from 'node:child_process';
import crypto from 'node:crypto'; import fs from 'node:fs'; import http from 'node:http'; import net from 'node:net';
import os from 'node:os'; import path from 'node:path'; import tls from 'node:tls'; import { Duplex } from 'node:stream';

const { chromium, devices } = createRequire(import.meta.url)('playwright');
export const HERE = import.meta.dirname, ROOT = path.resolve(process.env.SITE_ROOT || path.join(HERE, '../../..')), BR = 'e63334287a3deaa3';
// RELAY=off: the site with the relay's off switch used (netrelay-config.js without an address), so every room is on Firebase.
export const RELAY_OFF = process.env.RELAY === 'off';
export const noRelay = t => { const off = t.replace(/url: 'wss[^']*'/, "url: ''"); if (off === t) throw new Error('no address to blank'); return off; };
export const CACHE = process.env.ONLINE_CACHE || path.join(os.homedir(), '.cache/ascoding-online');
export const SITE = 'https://ascoding11.com';
const NS = 'rumblekarts-default-rtdb', PROJECT = 'rumblekarts';
const RTDB_JAR = 'https://storage.googleapis.com/firebase-preview-drop/emulator/firebase-database-emulator-v4.11.2.jar';
const FS_JAR = 'https://storage.googleapis.com/firebase-preview-drop/emulator/cloud-firestore-emulator-v1.19.8.jar';
const RELAY_REPO = 'https://github.com/ASCoding11/game-server';
process.setMaxListeners(0);
export const sleep = ms => new Promise(r => setTimeout(r, ms));
const TYPES = { html: 'text/html; charset=utf-8', js: 'text/javascript', mjs: 'text/javascript', css: 'text/css', json: 'application/json', svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp', wasm: 'application/wasm', woff2: 'font/woff2' };

const freePort = () => new Promise(ok => { const s = net.createServer().listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => ok(p)); }); });
function download(url, file) {
  if (fs.existsSync(file)) return file;
  fs.mkdirSync(path.dirname(file), { recursive: true });
  execFileSync('curl', ['-sSfL', '--max-time', '300', '-o', file + '.part', url]); fs.renameSync(file + '.part', file);
  return file;
}
function waitPort(port, ms = 40000) {
  const t0 = Date.now();
  return new Promise((ok, no) => (function go() {
    const s = net.connect(port, '127.0.0.1', () => { s.destroy(); ok(); });
    s.on('error', () => Date.now() - t0 > ms ? no(new Error('nothing answered on port ' + port)) : setTimeout(go, 150));
  })());
}

// ---- sign-in: every browser gets its own anonymous account, as Firebase would give it
const b64 = o => Buffer.from(typeof o === 'string' ? o : JSON.stringify(o)).toString('base64url');
export function idToken(uid) {
  const now = Math.floor(Date.now() / 1000);
  return b64({ alg: 'none', typ: 'JWT' }) + '.' + b64({ iss: 'https://securetoken.google.com/' + PROJECT, aud: PROJECT, auth_time: now, user_id: uid, sub: uid, iat: now, exp: now + 3600, provider_id: 'anonymous', firebase: { identities: {}, sign_in_provider: 'anonymous' } }) + '.';
}
export const uidOf = tok => { try { return JSON.parse(Buffer.from(String(tok).split('.')[1], 'base64url')).sub || null; } catch { return null; } };
function authReply(url, body) {
  if (/securetoken/.test(url.host)) { const uid = new URLSearchParams(body).get('refresh_token').slice(3), t = idToken(uid); return { access_token: t, id_token: t, refresh_token: 'rt-' + uid, expires_in: '3600', token_type: 'Bearer', user_id: uid, project_id: '1' }; }
  const j = body ? JSON.parse(body) : {};
  if (/accounts:signUp/.test(url.pathname)) { const uid = 'u' + crypto.randomBytes(13).toString('hex'); return { kind: 'identitytoolkit#SignupNewUserResponse', idToken: idToken(uid), refreshToken: 'rt-' + uid, expiresIn: '3600', localId: uid }; }
  if (/accounts:lookup/.test(url.pathname)) { const uid = uidOf(j.idToken), t = String(Date.now()); return { kind: 'identitytoolkit#GetAccountInfoResponse', users: [{ localId: uid, createdAt: t, lastLoginAt: t, lastRefreshAt: new Date().toISOString() }] }; }
  return {};
}

// ---- the stand-in servers
// The kept copy of the relay follows its main branch: tests against a server that has been replaced prove nothing. With no
// connection the copy at hand is used, and the run says so. A GAME_SERVER folder is never touched.
let looked = false;
export function freshRelay(gs) {
  if (looked) return; looked = true;
  const git = (...a) => execFileSync('git', ['-C', gs, ...a], { encoding: 'utf8', timeout: 30000, stdio: ['ignore', 'pipe', 'ignore'] }).trim(), was = git('rev-parse', 'HEAD');
  try { git('fetch', '--depth', '1', 'origin', 'HEAD'); } catch (_) { console.warn(`Couldn't look for a newer game relay: testing with ${was.slice(0, 7)}`); return; }
  const now = git('rev-parse', 'FETCH_HEAD'); if (now === was) return;
  git('reset', '--hard', now); fs.rmSync(path.join(gs, 'node_modules'), { recursive: true, force: true });   // (installed again before it starts)
  console.log(`Game relay: ${was.slice(0, 7)} is now ${now.slice(0, 7)}`);
}
// Two tests that start in the same moment can be given the same port, and then one of them talks to the other's server. So once more.
export const startLab = o => bootLab(o).catch(() => bootLab(o));
async function bootLab({ firestore = false, quiet = true } = {}) {
  fs.mkdirSync(CACHE, { recursive: true });
  const kids = [], lab = { players: [], blocked: new Set(), kids };
  const java = (jar, args) => { const k = spawn('java', ['-Xmx512m', '-jar', jar, ...args], { stdio: quiet ? 'ignore' : 'inherit', cwd: CACHE }); kids.push(k); };
  lab.rtdbPort = await freePort();
  java(download(RTDB_JAR, path.join(CACHE, 'rtdb.jar')), ['--host', '127.0.0.1', '--port', String(lab.rtdbPort)]);
  if (firestore) { lab.fsPort = await freePort(); java(download(FS_JAR, path.join(CACHE, 'firestore.jar')), ['--host', '127.0.0.1', '--port', String(lab.fsPort), '--rules', path.join(HERE, 'firestore.rules')]); }
  const gs = process.env.GAME_SERVER || path.join(CACHE, 'game-server');
  if (!fs.existsSync(gs)) execFileSync('git', ['clone', '--depth', '1', RELAY_REPO, gs], { stdio: 'inherit' });
  else if (!process.env.GAME_SERVER) freshRelay(gs);
  if (!fs.existsSync(path.join(gs, 'node_modules'))) execFileSync('npm', ['ci'], { cwd: gs, stdio: 'inherit' });
  lab.relayPort = await freePort();
  const boot = `import { start } from ${JSON.stringify(path.join(gs, 'src/index.js'))};
    const uidOf = t => JSON.parse(Buffer.from(String(t).split('.')[1], 'base64url')).sub;
    await start({ port: ${lab.relayPort}, verify: async t => { const uid = uidOf(t); if (!uid) throw new Error('no uid'); return { uid }; } });`;
  kids.push(spawn(process.execPath, ['--input-type=module', '-e', boot], { stdio: quiet ? 'ignore' : 'inherit', cwd: gs }));
  await Promise.all([waitPort(lab.rtdbPort), waitPort(lab.relayPort), firestore && waitPort(lab.fsPort)]);
  lab.db = async (method, p, v, uid) => {   // straight to the database: as its owner, or as a player (uid) with the rules on
    const q = uid ? '&auth=' + idToken(uid) : '', r = await fetch(`http://127.0.0.1:${lab.rtdbPort}/${p}.json?ns=${NS}${q}`, { method, headers: uid ? {} : { Authorization: 'Bearer owner' }, body: v === undefined ? undefined : JSON.stringify(v) });
    return { ok: r.ok, status: r.status, v: await r.json().catch(() => null) };
  };
  const text = JSON.parse(fs.readFileSync(path.join(HERE, 'rules.json'), 'utf8')); let rules;
  for (let i = 0; i < 20; i++) {   // on a busy machine its port is open before it can take rules
    rules = await lab.db('PUT', '.settings/rules', text).catch(e => ({ ok: false, v: String(e.message || e) })); if (rules.ok || rules.status === 400) break; await sleep(500);
  }
  if (!rules.ok) { kids.forEach(k => k.kill('SIGKILL')); throw new Error(`the database refused rules.json: ${rules.status || ''} ${JSON.stringify(rules.v)}`); }
  lab.peek = async (room, p = '') => RELAY_OFF ? (await lab.db('GET', ['rooms', room, p].filter(Boolean).join('/'))).v : (await (await fetch(`http://127.0.0.1:${lab.relayPort}/peek?room=${encodeURIComponent(room)}&path=${encodeURIComponent(p)}`, { headers: { Authorization: 'Bearer ' + idToken('lab') } })).json()).v;
  lab.player = o => makePlayer(lab, o);
  // Somebody who isn't a browser: writes whatever it likes into a room as its own account. For full rooms and for cheats.
  const sdk = createRequire(path.join(gs, 'package.json'))('@colyseus/sdk'), shim = fs.readFileSync(path.join(ROOT, BR, 'netrelay.js'), 'utf8');
  lab.stranger = (on, room, uid = 'x' + crypto.randomBytes(13).toString('hex')) => {
    if (RELAY_OFF) on = 'fb';
    if (on === 'fb') return { uid, set: (p, v) => lab.db('PUT', `rooms/${room}/${p}`, v, uid), update: (p, v) => lab.db('PATCH', `rooms/${room}/${p}`, v, uid), remove: p => lab.db('DELETE', `rooms/${room}/${p}`, undefined, uid), get: async p => (await lab.db('GET', `rooms/${room}/${p}`, undefined, uid)).v, close: async () => {} };
    const win = { Colyseus: sdk }; new Function('window', shim)(win); win.NetRelay.config({ url: 'ws://127.0.0.1:' + lab.relayPort, getToken: () => idToken(uid) });
    const db = win.NetRelay.database({ ref: () => null }, () => true), ref = p => db.ref(`rooms/${room}/${p}`), say = q => q.then(() => ({ ok: true }), e => ({ ok: false, why: String(e.message || e) }));
    return { uid, ref, set: (p, v) => say(ref(p).set(v)), update: (p, v) => say(ref(p).update(v)), remove: p => say(ref(p).remove()), get: async p => (await ref(p).once('value')).val(), close: async () => { for (const c of Object.values(win.NetRelay._conns)) if (c.room) await c.room.leave(true).catch(() => {}); } };
  };
  lab.stop = async () => { for (const p of lab.players.splice(0)) await p.close().catch(() => {}); for (const k of kids) k.kill('SIGKILL'); };
  process.on('exit', () => kids.forEach(k => { try { k.kill('SIGKILL'); } catch {} }));
  return lab;
}

// ---- one player's network. Everything the browser sends or gets passes through here, so a fault hits the way it does
// on a phone: below the page, the browser and the database's own code.
class Line {
  constructor() { this.delay = 0; this.jitter = 0; this.state = 'up'; this.pipes = new Set(); this.waiting = []; this.bytes = { up: 0, down: 0 }; this.msgs = { up: 0, down: 0 }; this.docs = 0;  /* Firestore documents read, which is what it bills for */ }
  slow(delay, jitter = 0) { this.delay = delay; this.jitter = jitter; }
  stall() { this.state = 'stall'; }                                  // a dead spot: nothing arrives, nothing says so
  cut() { this.state = 'cut'; for (const p of [...this.pipes]) p.kill(); }   // Wi-Fi off: every connection ends, new ones fail
  restore() { this.state = 'up'; this.waiting.splice(0).forEach(f => f()); }
  ready() { return this.state === 'stall' ? new Promise(r => this.waiting.push(r)) : Promise.resolve(); }
}
// The emulator sends a listener its whole list again after every change (RESET). The real Firestore sends, and bills, only what changed.
function countDocs(line) {
  const had = line.had ||= new Map(), again = line.again ||= new Set(), it = /"documentChange":\{"document":\{"name":"([^"]+)"[\s\S]*?"updateTime":"([^"]+)"\},"targetIds":\[(\d+)|"targetChangeType":"(RESET|CURRENT)","targetIds":\[(\d+)|"(?:documentDelete|found|missing)"/g; let buf = '';
  return d => { buf += d; let m, end = 0; while ((m = it.exec(buf))) { end = it.lastIndex; if (m[4]) again[m[4] === 'RESET' ? 'add' : 'delete'](m[5]); else if (!m[1]) line.docs++; else { const k = m[3] + m[1]; if (!again.has(m[3]) || had.get(k) !== m[2]) line.docs++; had.set(k, m[2]); } } buf = buf.slice(end); it.lastIndex = 0; };
}
class Pipe extends Duplex {   // the browser's socket, with the line's faults applied both ways
  constructor(sock, line) {
    super(); this.sock = sock; this.line = line; this.order = { up: Promise.resolve(), down: Promise.resolve() }; this.last = { up: 0, down: 0 }; line.pipes.add(this);
    sock.on('data', d => this.later('up', d, () => this.push(d))); sock.on('end', () => this.later('up', null, () => this.push(null)));
    sock.on('error', () => this.kill()); sock.on('close', () => { line.pipes.delete(this); this.destroy(); });
  }
  later(way, d, fn) {
    if (d) { this.line.bytes[way] += d.length; this.line.msgs[way]++; }
    const at = Math.max(this.last[way], Date.now() + (this.line.delay + Math.random() * this.line.jitter) / 2); this.last[way] = at;
    this.order[way] = this.order[way].then(async () => { const w = at - Date.now(); if (w > 0) await sleep(w); await this.line.ready(); if (!this.destroyed) fn(); });
  }
  _read() {}
  _write(d, e, cb) { this.later('down', d, () => { if (!this.sock.destroyed) this.sock.write(d); }); cb(); }
  _final(cb) { this.later('down', null, () => this.sock.end()); cb(); }
  // The server hung up: the browser hears about it, but like everything else not before the line is back.
  _destroy(e, cb) { this.line.pipes.delete(this); this.line.ready().then(() => this.sock.destroy()); cb(null); }
  kill() { this.line.pipes.delete(this); this.sock.destroy(); this.destroy(); }
}

let CERT = null;
function cert() {
  if (CERT) return CERT;
  const k = path.join(CACHE, 'lab.key'), c = path.join(CACHE, 'lab.crt');
  if (!fs.existsSync(c)) execFileSync('openssl', ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-keyout', k, '-out', c, '-days', '3650', '-subj', '/CN=lab'], { stdio: 'ignore' });
  return CERT = { key: fs.readFileSync(k), cert: fs.readFileSync(c) };
}

function makeProxy(lab, line, root, patch) {
  const forward = (q, r, port, rewrite) => {
    const up = http.request({ host: '127.0.0.1', port, method: q.method, path: rewrite ? rewrite(q.url) : q.url, headers: { ...q.headers, host: '127.0.0.1:' + port } }, a => { r.writeHead(a.statusCode, a.headers); if (port === lab.fsPort) a.on('data', countDocs(line)); a.pipe(r); });
    up.on('error', () => { try { r.writeHead(502); r.end(); } catch {} }); q.pipe(up); r.on('close', () => up.destroy());
  };
  const withNs = u => /[?&]ns=/.test(u) ? u : u + (u.includes('?') ? '&' : '?') + 'ns=' + NS;
  const portOf = host => /firebaseio\.com$/.test(host) || host === '127.0.0.1' && true ? lab.rtdbPort : /colyseus\.cloud$/.test(host) ? lab.relayPort : host === 'firestore.googleapis.com' ? lab.fsPort : 0;
  const inner = http.createServer((q, r) => {
    const host = String(q.headers.host || '').split(':')[0], url = new URL('https://' + host + q.url);
    r.setHeader('Access-Control-Allow-Origin', q.headers.origin || '*'); r.setHeader('Access-Control-Allow-Headers', q.headers['access-control-request-headers'] || '*'); r.setHeader('Access-Control-Allow-Methods', '*');
    if (host === 'ascoding11.com') {
      let p = path.join(root(), path.normalize(decodeURIComponent(url.pathname)));
      if (fs.existsSync(p) && fs.statSync(p).isDirectory()) p = path.join(p, 'index.html');
      if (!p.startsWith(root()) || !fs.existsSync(p)) { r.writeHead(404); return r.end(); }
      r.writeHead(200, { 'Content-Type': TYPES[path.extname(p).slice(1).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-store' });
      const fix = patch(url.pathname) || (RELAY_OFF && url.pathname === `/${BR}/netrelay-config.js` && noRelay); if (fix) return r.end(fix(fs.readFileSync(p, 'utf8')));
      return fs.createReadStream(p).pipe(r);
    }
    if (/^(identitytoolkit|securetoken)\.googleapis\.com$/.test(host)) {
      if (q.method === 'OPTIONS') { r.writeHead(204); return r.end(); }
      let b = ''; q.on('data', d => b += d); return q.on('end', () => { r.writeHead(200, { 'Content-Type': 'application/json' }); r.end(JSON.stringify(authReply(url, b))); });
    }
    const port = portOf(host); if (port) return forward(q, r, port, port === lab.rtdbPort ? withNs : null);
    if (/^(www\.gstatic\.com|cdnjs\.cloudflare\.com|cdn\.jsdelivr\.net)$/.test(host) && /\.(m?js|css|wasm)$/.test(url.pathname)) {
      try { const f = download(url.href, path.join(CACHE, 'libs', host, url.pathname)); return setTimeout(() => { r.writeHead(200, { 'Content-Type': TYPES[path.extname(f).slice(1)] }); fs.createReadStream(f).pipe(r); }, line.libs || 0); } catch {}   // line.libs: how long (ms) each library file takes to come
    }
    lab.blocked.add(host); r.writeHead(404); r.end();   // an error, not an empty answer: phones wait half a minute for Google's sign-in script otherwise
  });
  inner.on('upgrade', (q, sock, head) => {
    const host = String(q.headers.host || '').split(':')[0], port = portOf(host); if (!port) { lab.blocked.add(host); return sock.destroy(); }
    const u = port === lab.rtdbPort ? withNs(q.url) : q.url, up = net.connect(port, '127.0.0.1', () => {
      up.write(`GET ${u} HTTP/1.1\r\n` + Object.entries({ ...q.headers, host: port === lab.rtdbPort ? NS + '.firebaseio.com' : '127.0.0.1:' + port }).map(([k, v]) => k + ': ' + v).join('\r\n') + '\r\n\r\n'); if (head.length) up.write(head); up.pipe(sock); sock.pipe(up);
    });
    const end = () => { up.destroy(); sock.destroy(); }; up.on('error', end); up.on('close', end); sock.on('error', end); sock.on('close', end);
  });
  const outer = http.createServer((q, r) => { lab.blocked.add(q.url); r.writeHead(502); r.end(); });
  outer.on('connect', async (q, sock) => {
    sock.on('error', () => {}); if (line.state === 'cut') return sock.destroy();
    await line.ready(); if (line.state === 'cut' || sock.destroyed) return sock.destroy();
    sock.write('HTTP/1.1 200 OK\r\n\r\n'); const pipe = new Pipe(sock, line);
    const t = new tls.TLSSocket(pipe, { isServer: true, ...cert() }); t.on('error', () => {}); pipe.on('close', () => t.destroy()); inner.emit('connection', t);
  });
  return outer;
}

// ---- one player
// Drawing is switched off by default and frames come 30 a second (3D on a machine with no graphics card would swamp it);
// the games still run in full: only the picture is missing.
const NO_DRAW = () => {
  for (const C of [self.WebGLRenderingContext, self.WebGL2RenderingContext]) if (C) for (const f of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'drawRangeElements', 'clear', 'clearBufferfv', 'blitFramebuffer', 'generateMipmap', 'bufferSubData', 'texSubImage2D', 'finish', 'flush']) if (C.prototype[f]) C.prototype[f] = () => {};
  document.addEventListener('DOMContentLoaded', () => { const st = document.createElement('style'); st.textContent = 'canvas{opacity:0!important}*{backdrop-filter:none!important;filter:none!important;animation-duration:.01s!important;animation-iteration-count:1!important}'; document.head.appendChild(st); });
  const raf = self.requestAnimationFrame.bind(self); let q = [], going = false, last = 0;
  const go = t => { if (t - last < 28) return raf(go); last = t; going = false; const now = q; q = []; for (const f of now) try { f(t); } catch (e) { setTimeout(() => { throw e; }); } };
  let n = 0; const dead = new Set(); self.requestAnimationFrame = f => { const id = ++n; q.push(t => dead.delete(id) || f(t)); if (!going) { going = true; raf(go); } return id; }; self.cancelAnimationFrame = id => dead.add(id);
};
// The page's own idea of being on screen, so a test can lock the phone: hidden, no frames, then no timers at all.
const HIDE = off => { let hid = false; const raf = self.requestAnimationFrame.bind(self), held = [];
  Object.defineProperty(document, 'hidden', { get: () => hid, configurable: true }); Object.defineProperty(document, 'visibilityState', { get: () => hid ? 'hidden' : 'visible', configurable: true });
  self.requestAnimationFrame = f => hid ? (held.push(f), -1) : raf(f);
  const send = WebSocket.prototype.send; WebSocket.prototype.send = function (d) { const n = typeof d === 'string' ? d.length : d.byteLength ?? d.size; if (/colyseus/.test(this.url) && n > (self.__lab.big || 0)) self.__lab.big = n; return send.call(this, d); };   // the biggest message to the relay, which takes 4096 bytes
  self.__lab = { hide(h) { if (h === hid) return; hid = h; if (!h) held.splice(0).forEach(f => raf(f)); document.dispatchEvent(new Event('visibilitychange', { bubbles: true })); self.dispatchEvent(new Event(h ? 'blur' : 'focus')); } }; if (off) self.__lab.big = 0; };   // off: no relay, so no messages to it

const SKEW = ms => { const D = Date, now = D.now.bind(D); self.Date = class extends D { constructor(...a) { a.length ? super(...a) : super(now() + ms); } static now() { return now() + ms; } }; };

// COMPUTER=1: computers only. Every player gets a computer's screen, and whatever needs a phone (lock) is left for later.
export const COMPUTER = process.env.COMPUTER === '1', LATER = 'needs a phone';

async function makePlayer(lab, { name = 'Player', phone = false, root = ROOT, draw = false, storage, skew = 0, patch = {} } = {}) {
  // skew: how many ms this phone's own clock is ahead (or behind)
  // patch: { '/path/': text => text } changes a page on its way to this player only (to open up a page with no debug object)
  const line = new Line(); let at = root; const proxy = makeProxy(lab, line, () => at, f => patch[f]);
  await new Promise(ok => proxy.listen(0, '127.0.0.1', ok));
  const browser = await chromium.launch({ channel: 'chromium', proxy: { server: 'http://127.0.0.1:' + proxy.address().port, bypass: '<-loopback>' }, args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--mute-audio', '--ignore-certificate-errors', '--disable-quic'] });
  if (COMPUTER) phone = false; const { defaultBrowserType, ...ph } = devices['iPhone 13'];
  const ctx = await browser.newContext({ ...(phone ? { ...ph, deviceScaleFactor: 1 } : { viewport: { width: 960, height: 600 } }), ignoreHTTPSErrors: true, serviceWorkers: 'block', storageState: storage });
  if (!draw) await ctx.addInitScript(NO_DRAW); await ctx.addInitScript(HIDE, RELAY_OFF); if (skew) await ctx.addInitScript(SKEW, skew);
  const p = { name, phone, line, ctx, browser, errors: [], logs: [], page: null, setRoot: r => { at = r; } };
  p.open = async url => {
    const page = p.page = await ctx.newPage();
    page.on('pageerror', e => p.errors.push(String(e.message || e).split('\n')[0].slice(0, 200) + ((String(e.stack || '').match(/[^\s(/]+\/[^\s(/]*:\d+:\d+/g) || []).slice(0, 3).map(w => ' < ' + w).join('')))); page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') p.logs.push(m.text().slice(0, 240)); });
    page.on('dialog', d => d.accept().catch(() => {})); p.cdp = await ctx.newCDPSession(page);
    await page.goto(SITE + url, { waitUntil: 'load', timeout: 90000 }); return page;
  };
  p.eval = (f, a) => p.page.evaluate(f, a);
  p.reload = () => p.page.reload({ waitUntil: 'load', timeout: 90000 });
  // Lock the phone or switch apps: the page is hidden at once, stops running a few seconds later, and the phone drops its connections after about 10 s.
  p.lock = async ms => { if (COMPUTER) throw new Error(LATER);
    await p.eval(() => __lab.hide(true)); const t0 = Date.now(), left = () => ms - (Date.now() - t0);
    if (left() > 3000) { await sleep(3000); await p.cdp.send('Debugger.enable'); await p.cdp.send('Debugger.pause'); p.eval(() => 0).catch(() => {}); if (left() > 7000) { await sleep(7000); p.line.cut(); } }
    await sleep(Math.max(0, left())); p.line.restore(); await p.cdp.send('Debugger.resume').catch(() => {}); await p.cdp.send('Debugger.disable').catch(() => {}); await p.eval(() => __lab.hide(false));
  };
  p.leave = () => p.page.close({ runBeforeUnload: false });     // the tab is closed
  p.close = async () => { await browser.close().catch(() => {}); proxy.closeAllConnections?.(); proxy.close(); };
  lab.players.push(p); return p;
}

export async function until(fn, ms = 10000, every = 200) { const t0 = Date.now(); let v; for (;;) { try { v = await fn(); } catch { v = null; } if (v) return v; if (Date.now() - t0 > ms) return null; await sleep(every); } }

// One run at a time on a machine: more browsers than that and the 3D games fall behind for reasons that aren't theirs.
export async function turn(slots = +process.env.SLOTS || 1) {
  const dir = path.join(CACHE, 'turns'); fs.mkdirSync(dir, { recursive: true });
  for (;;) {
    for (let i = 0; i < slots; i++) {
      const f = path.join(dir, 'slot' + i);
      try { fs.writeFileSync(f, String(process.pid), { flag: 'wx' }); const free = () => { try { if (fs.readFileSync(f, 'utf8') === String(process.pid)) fs.unlinkSync(f); } catch {} }; process.on('exit', free); return free; }
      catch { try { process.kill(+fs.readFileSync(f, 'utf8'), 0); } catch (e) { if (e.code === 'ESRCH') try { fs.unlinkSync(f); } catch {} } }
    }
    await sleep(1000);
  }
}
