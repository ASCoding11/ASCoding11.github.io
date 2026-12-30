// The test's own internet: this checkout as ascoding11.github.io (gzip, ten-minute caching, HTTP/2, like GitHub Pages) and kept copies of the
// code libraries and fonts. Everything else (Firebase, ads, analytics) is refused, so a test never touches real players, rooms or visit counts.
import http2 from 'node:http2'; import zlib from 'node:zlib'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import crypto from 'node:crypto';
import { execFile, execFileSync } from 'node:child_process'; import { promisify } from 'node:util';
const LIBS = /^(cdnjs\.cloudflare\.com|cdn\.jsdelivr\.net|fonts\.googleapis\.com|fonts\.gstatic\.com)$/, SDK = /^\/firebasejs\//;
const TYPES = { html: 'text/html; charset=utf-8', js: 'text/javascript', mjs: 'text/javascript', css: 'text/css', json: 'application/json', svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp', wasm: 'application/wasm', woff2: 'font/woff2', mp3: 'audio/mpeg', ogg: 'audio/ogg', txt: 'text/plain' };
const SQUASH = /text|javascript|json|svg|wasm/;
export const HOST = 'ascoding11.github.io';
export async function serve(root) {
  const keep = path.join(os.tmpdir(), 'phone-speed-cache'); fs.mkdirSync(keep, { recursive: true });
  const key = path.join(keep, 'key.pem'), cert = path.join(keep, 'cert.pem');
  if (!fs.existsSync(cert)) execFileSync('openssl', ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-days', '3650', '-subj', '/CN=phone-speed-test', '-keyout', key, '-out', cert], { stdio: 'ignore' });
  const mem = new Map(), log = [], run = promisify(execFile), going = {};
  const pack = (body, type) => ({ type, raw: body, gz: SQUASH.test(type) ? zlib.gzipSync(body, { level: 6 }) : null });
  async function lib(url) {
    const f = path.join(keep, crypto.createHash('sha1').update(url).digest('hex'));
    if (!fs.existsSync(f)) await (going[url] ||= run('curl', ['-sSfL', '--compressed', '--max-time', '60', '-A', 'Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36', '-w', '%{content_type}', '-o', f + '.part', url]).then(r => { fs.writeFileSync(f + '.type', r.stdout); fs.renameSync(f + '.part', f); }));
    return pack(fs.readFileSync(f), fs.readFileSync(f + '.type', 'utf8'));
  }
  const server = http2.createSecureServer({ key: fs.readFileSync(key), cert: fs.readFileSync(cert), allowHTTP1: true }, async (q, r) => {
    const host = String(q.headers[':authority'] || q.headers.host || '').split(':')[0], u = new URL(q.url, 'https://' + (host || HOST));
    const no = c => { r.writeHead(c, { 'access-control-allow-origin': '*' }); r.end(); };
    try {
      let f;
      if (host === HOST || host === 'ascoding11.com') {
        let p = path.join(root, path.normalize(decodeURIComponent(u.pathname))); if (!p.startsWith(root)) return no(403);
        if (fs.existsSync(p) && fs.statSync(p).isDirectory()) p = path.join(p, 'index.html');
        if (!fs.existsSync(p)) { log.push('missing ' + u.pathname); return no(404); }
        const s = fs.statSync(p), k = p + s.mtimeMs; f = mem.get(k); if (!f) mem.set(k, f = pack(fs.readFileSync(p), TYPES[path.extname(p).slice(1).toLowerCase()] || 'application/octet-stream'));
      } else if (LIBS.test(host) || (host === 'www.gstatic.com' && SDK.test(u.pathname))) { f = mem.get(u.href); if (!f) mem.set(u.href, f = await lib(u.href)); } else return no(503);
      const gz = f.gz && /gzip/.test(q.headers['accept-encoding'] || ''), body = gz ? f.gz : f.raw, h = { 'content-type': f.type, 'content-length': body.length, 'cache-control': 'max-age=600', 'access-control-allow-origin': '*' };
      if (gz) h['content-encoding'] = 'gzip';
      const m = /^bytes=(\d+)-(\d*)$/.exec(q.headers.range || '');   // sound files ask for parts
      if (m && !gz) { const a = +m[1], b = m[2] ? +m[2] : body.length - 1; h['content-range'] = `bytes ${a}-${b}/${body.length}`; h['content-length'] = b - a + 1; r.writeHead(206, h); return r.end(body.subarray(a, b + 1)); }
      r.writeHead(200, h); r.end(body);
    } catch (e) { log.push(String(e.message || e).slice(0, 200)); no(502); }
  });
  server.on('sessionError', () => {}); await new Promise(ok => server.listen(0, '127.0.0.1', ok));
  return { port: server.address().port, log, close: () => server.close() };
}
