#!/usr/bin/env node
// The admin page's Code map, made from this repo itself. Notes: _docs/site/code-map.md
//   node .claude/scripts/gen_code_map.mjs            make the map again, seal it to the admin key and save it
//   node .claude/scripts/gen_code_map.mjs --check    say whether the saved map is behind the code (exit code 1 if it is)
//   node .claude/scripts/gen_code_map.mjs --again    make and save it even if nothing on it changed (a new date and line count)
//   node .claude/scripts/gen_code_map.mjs --print    print the map as plain JSON and save nothing
// What goes on the map, the groups and the tour are in code_map.json, next to this file. Everything else is read from
// the code: which file loads which, which calls a server function, which uses what another one hands the page, and
// which games load each shared file. The words on each file come from its line in README.md and its own opening comment.
// Plain Node, nothing to install. It reads only files that git tracks, and reaches no other site.
import fs from 'node:fs'; import path from 'node:path'; import vm from 'node:vm'; import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const ROOT = path.join(HERE, '..', '..');
export const OUT = 'e63334287a3deaa3/d06440218d1813a3/codemap';
export const FORMAT = 'ascoding-code-map/1';
const OWN_SITES = /^https?:\/\/(?:ascoding11\.github\.io|(?:www\.)?ascoding11\.com)(?=\/|$)/;

// ---------- small tools ----------
// "*" is anything but a slash, "**" is anything at all.
const glob = g => new RegExp('^' + g.split('**').map(s => s.split('*').map(x => x.replace(/[.+?^${}()|[\]\\]/g, '\\$&')).join('[^/]*')).join('.*') + '$');
const matcher = list => { const r = (list || []).map(glob); return f => r.some(x => x.test(f)); };
const sum = s => crypto.createHash('sha256').update(s).digest('hex');
const tidy = s => s.replace(/\s+/g, ' ').trim();
function clip(s, n) {
  s = tidy(s); if (s.length <= n) return s;
  const cut = s.slice(0, n), stop = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf(': '));
  return stop > n * 0.5 ? cut.slice(0, stop + 1) : cut.slice(0, cut.lastIndexOf(' ')) + '…';
}

// ---------- reading the repo ----------
export function repoFiles(root = ROOT) {
  const list = execFileSync('git', ['ls-files', '-z'], { cwd: root, encoding: 'utf8', maxBuffer: 1 << 28 }).split('\0').filter(Boolean);
  return [...new Set(list)].filter(f => fs.existsSync(path.join(root, f)));       // (deleted but not committed, or listed twice mid-merge)
}

// README.md is the index of every page, game and shared script: one line each. This reads those lines.
// -> { words: {path: 'what it is'}, notes: {path: '_docs/...md'}, names: {folder: 'Game name'}, kinds: {folder: 'game'}, beside: {path: [path it is listed with]} }
export function readIndex(readme) {
  const out = { words: {}, notes: {}, names: {}, kinds: {}, beside: {} };
  let part = '';
  for (const line of readme.split('\n')) {
    const h = /^## (.+)/.exec(line); if (h) { part = h[1]; continue; }
    let m = /^- \[([^\]]+)\]\(([^)]+)\) `([^`]+)`: (.+)$/.exec(line);          // - [Name](notes) `folder/`: words
    if (m) {
      const at = m[3].replace(/\/$/, '');
      out.names[at] = m[1]; out.notes[at] = m[2]; out.words[at] = tidy(m[4].replace(/\*\([^)]*\)\*/g, ''));
      if (/game/i.test(part)) out.kinds[at] = /archived/i.test(part) ? 'archived game' : /preview/i.test(part) ? 'preview game' : 'game';
      continue;
    }
    m = /^- `([^`]+)` \[notes\]\(([^)]+)\): (.+)$/.exec(line);                  // - `path` [notes](notes): words
    if (m) {
      const at = m[1].replace(/\/$/, ''), words = tidy(m[3].replace(/\*\([^)]*\)\*/g, ''));
      out.notes[at] = m[2]; out.words[at] = words;
      const dir = at.includes('/') && !/\.\w+$/.test(at) ? at + '/' : at.slice(0, at.lastIndexOf('/') + 1);
      for (const b of words.matchAll(/`([\w./-]+\.(?:js|css|html))`/g)) (out.beside[dir + b[1]] = out.beside[dir + b[1]] || []).push(at), (out.beside[b[1]] = out.beside[b[1]] || []).push(at);
      continue;
    }
    m = /^- \*\*([^*]+)\*\* \[notes\]\(([^)]+)\): (.+)$/.exec(line);            // - **Subject** [notes](notes): `file`, ...
    if (m) for (const b of m[3].matchAll(/`([\w./-]+\.(?:js|css|html))`/g)) if (!out.notes[b[1]]) { out.notes[b[1]] = m[2]; out.words[b[1]] = tidy(m[1]); }
  }
  return out;
}

// A file's own opening comment, as plain words.
export function openingWords(file, text) {
  let c = '';
  if (/\.html$/.test(file)) {
    const t = /<title>([^<]*)<\/title>/i.exec(text.slice(0, 20000));
    return t ? tidy(t[1].replace(/&amp;/g, '&').replace(/&#39;|&rsquo;/g, "'").replace(/&ndash;|&mdash;/g, '-').replace(/&quot;/g, '"')) : '';
  }
  const s = text.slice(0, 6000).replace(/^\uFEFF?(?:#![^\n]*\n)?\s*(?:['"]use strict['"];?\s*)?/, '');
  if (s.startsWith('/*')) c = s.slice(2, s.indexOf('*/') < 0 ? s.length : s.indexOf('*/')).split('\n').map(l => l.replace(/^\s*\*+ ?/, '')).join('\n');
  else if (s.startsWith('//')) { const ls = []; for (const l of s.split('\n')) { if (!/^\s*\/\//.test(l)) break; ls.push(l.replace(/^\s*\/\/+ ?/, '')); } c = ls.join('\n'); }
  c = c.split(/\n\s*\n/)[0];                                                      // the first paragraph says what it is
  return clip(c.replace(/[=*_-]{4,}/g, ' '), 420);
}

// A file's text with its comments blanked out, so an example in a comment is never read as code. Only comments that
// fill their lines: a block that starts a line, a line of //, and <!-- --> in a page. A // after code stays, because
// it can't be told from the // in an address. The line count stays the same.
export function codeOnly(file, text) {
  const blank = c => c.replace(/[^\n]/g, ' ');
  if (/\.html$/.test(file)) text = text.replace(/<!--[\s\S]*?-->/g, blank);
  return text.replace(/^[ \t]*\/\*[\s\S]*?\*\//gm, blank).replace(/^[ \t]*\/\/.*$/gm, blank);
}

// Every place in a file's text that names another file. -> [{ref, how}]
export function refsIn(file, text) {
  const refs = [], html = /\.html$/.test(file);
  if (html) {
    for (const m of text.matchAll(/<(script|link|iframe|a)\b([^>]*)>/gi)) {
      const tag = m[1].toLowerCase(), at = /\b(?:src|href)\s*=\s*(?:"([^"]*)"|'([^']*)')/i.exec(m[2]); if (!at) continue;
      const ref = at[1] ?? at[2];
      if (tag === 'link' && !/rel\s*=\s*["']?(?:stylesheet|manifest|modulepreload)/i.test(m[2])) continue;
      refs.push({ ref, how: tag === 'a' ? 'links to' : tag === 'iframe' ? 'shows' : 'loads' });
    }
    // A list of scripts in an attribute, fetched later: data-looks="../lookfx.js locker.js"
    for (const m of text.matchAll(/\bdata-[\w-]+\s*=\s*"([^"]*\.js[^"]*)"/g)) for (const ref of m[1].split(/\s+/)) if (/\.js(?:[?#].*)?$/.test(ref)) refs.push({ ref, how: 'loads when needed' });
  }
  for (const m of text.matchAll(/\b(?:import|export)\b[^'"`;()]{0,400}?\bfrom\s*(['"])([^'"\n]+)\1|\bimport\s*\(\s*(['"`])([^'"`\n]+)\3|\bimport\s*(['"])([^'"\n]+)\5|\bimportScripts\s*\(\s*(['"])([^'"\n]+)\7/g))
    refs.push({ ref: m[2] ?? m[4] ?? m[6] ?? m[8], how: 'imports' });
  // Any other quoted path: a script added to the page later, a file fetched, a page people are sent to.
  for (const m of text.matchAll(/(['"`])((?:https?:\/\/[\w.-]+)?(?:\.{0,2}\/)*[\w@-][\w@./\[\]-]*(?:\.(?:js|mjs|css|html|json|webmanifest)|\/))(?:[?#][^'"`\n]*)?\1/g)) {
    const before = text.slice(Math.max(0, m.index - 60), m.index), ref = m[2], page = /(?:\/|\.html)$/.test(ref);
    if (html && /\b(?:src|href)\s*=\s*$/.test(before)) continue;                 // a tag: counted above
    if (/\bfrom\s*$|\bimport\s*\(?\s*$|\bimportScripts\s*\(\s*$/.test(before)) continue;
    if (/@import\s+(?:url\(\s*)?$/.test(before)) { refs.push({ ref, how: 'imports' }); continue; }
    if (/\+\s*$/.test(before) && (ref.startsWith('/') || page)) continue;         // the end of an address built in code, not a file
    if (page) {                                                                  // a folder or page: only where people are sent there
      if (/\blocation(?:\.href)?\s*=\s*$|\blocation\.(?:replace|assign)\(\s*$|\bopen\(\s*$|\.href\s*=\s*$/.test(before)) refs.push({ ref, how: 'links to' });
      continue;
    }
    refs.push({ ref, how: 'loads when needed' });
  }
  return refs;
}

// The server functions a file's text calls: "api/wallet/buy" and the like. -> ['wallet/buy', 'market/', ...]
export function apiCallsIn(text) {
  const out = new Set();
  for (const m of text.matchAll(/(?<![\w-])api\/([a-z][\w-]*(?:\/[a-z][\w-]*)*\/?)/g)) out.add(m[1]);
  // A file that talks to the server often keeps the address in one place and passes the rest around: call('wallet/buy'),
  // fetch(API + 'owned?uids=...'). One word counts only as an argument or after a +, where it is being used as an address.
  if (out.size || /['"`]\/api\/['"`]/.test(text)) {
    for (const m of text.matchAll(/(['"`])([a-z][\w-]*(?:\/[a-z][\w-]*)+)\1/g)) out.add(m[2]);
    for (const m of text.matchAll(/[(+]\s*(['"`])([a-z][\w-]*)(?:\?[^'"`\n]*)?\1/g)) out.add(m[2]);
  }
  return [...out];
}

// How many lines a file has, from its bytes: one for each line end, and one more for a last line without one.
export function countLines(buf) { let n = 0; for (let i = 0; i < buf.length; i++) if (buf[i] === 10) n++; return buf.length && buf[buf.length - 1] !== 10 ? n + 1 : n; }

// What a script hands the rest of the page: window.Something = ...
export function givesIn(text) {
  const out = new Set();
  for (const m of text.matchAll(/\bwindow\.([A-Z][A-Za-z0-9_$]{1,40})\s*=(?![=>])/g)) out.add(m[1]);
  return [...out];
}

// ---------- the map ----------
export function buildMap({ root = ROOT, config, files = repoFiles(root), read = f => fs.readFileSync(path.join(root, f), 'utf8'), bytes = f => fs.readFileSync(path.join(root, f)), today = new Date().toISOString().slice(0, 10), commit = '' } = {}) {
  config = config || JSON.parse(fs.readFileSync(path.join(HERE, 'code_map.json'), 'utf8'));
  const all = new Set(files), onMap = matcher(config.files), leftOut = matcher(config.leaveOut), noPlace = matcher(config.notPlaces);
  const index = all.has('README.md') ? readIndex(read('README.md')) : readIndex('');
  const mapped = files.filter(f => onMap(f) && !leftOut(f)).sort();
  const isMapped = new Set(mapped), raw = {}, text = {};
  for (const f of mapped) { raw[f] = read(f); text[f] = codeOnly(f, raw[f]); }

  // Places: every other page (a game, a tool, a reading page). They aren't drawn; the map says which shared files each loads.
  const places = [], placeOf = {};
  for (const f of files) {
    if (!/\.html$/.test(f) || isMapped.has(f) || noPlace(f) || leftOut(f)) continue;
    const dir = f.endsWith('/index.html') ? f.slice(0, -11) : f;
    const p = { id: f, at: dir + (f.endsWith('/index.html') ? '/' : ''), name: index.names[dir] || '', kind: index.kinds[dir] || 'page', notes: index.notes[dir] || '', loads: [] };
    if (!p.name) p.name = p.at;                                                   // not in README by name: its address says what it is
    places.push(p); placeOf[f] = p;
  }

  // Where a quoted path leads: a file on the map, a place, another site, or nothing we know.
  function resolve(from, ref) {
    ref = ref.replace(/[?#].*$/, '');
    if (OWN_SITES.test(ref)) ref = ref.replace(OWN_SITES, '') || '/';
    else if (/^https?:\/\//.test(ref)) return { outside: ref.replace(/^https?:\/\/([^/]+).*$/, '$1') };
    let p = ref.startsWith('/') ? ref.slice(1) : path.posix.normalize(path.posix.join(path.posix.dirname(from), ref));
    if (p === '.' || p === '') p = 'index.html';
    if (p.startsWith('..')) return null;
    if (p.endsWith('/')) p += 'index.html';
    if (!all.has(p) && all.has(p + '/index.html')) p += '/index.html';
    if (!all.has(p) || p === from) return null;
    return isMapped.has(p) ? { file: p } : placeOf[p] ? { place: p } : null;
  }
  // A server function's address -> its file(s). "wallet" is functions/api/wallet.js or the whole folder functions/api/wallet/.
  const serverFiles = mapped.filter(f => f.startsWith('functions/api/'));
  function apiFiles(call) {
    const one = 'functions/api/' + call.replace(/\/$/, '');
    if (isMapped.has(one + '.js')) return [one + '.js'];
    const inside = serverFiles.filter(f => f.startsWith(one + '/'));
    if (inside.length) return call.endsWith('/') || !isMapped.has(one + '/index.js') ? inside : [one + '/index.js'];
    const up = one.slice(0, one.lastIndexOf('/')), any = serverFiles.filter(f => f.startsWith(up + '/['));   // functions/api/market/[action].js
    return up.length > 'functions/api'.length ? any : [];
  }

  const links = new Map(), outside = {}, says = config.says || {};
  const RANK = ['imports', 'loads', 'shows', 'loads when needed', 'keeps for offline', 'calls', 'uses', 'links to'];
  function link(from, to, how, what) {
    if (from === to) return;
    const k = from + '\n' + to, old = links.get(k);
    if (!old) links.set(k, { from, to, how, ...(what ? { what: [what] } : {}) });
    else { if (RANK.indexOf(how) < RANK.indexOf(old.how)) old.how = how; if (what) (old.what = old.what || []).includes(what) || old.what.push(what); }
  }
  for (const f of mapped) {
    for (const r of refsIn(f, text[f])) {
      const to = resolve(f, r.ref); if (!to) continue;
      if (to.outside) (outside[f] = outside[f] || new Set()).add(to.outside);
      else if (to.file) link(f, to.file, r.how === 'loads when needed' && says[f] ? says[f] : r.how);
    }
    if (!f.startsWith('functions/')) for (const c of apiCallsIn(text[f])) for (const s of apiFiles(c)) link(f, s, 'calls', '/api/' + c);
  }
  for (const p of places) {
    const seen = new Set();
    for (const r of refsIn(p.id, codeOnly(p.id, read(p.id)))) { const to = resolve(p.id, r.ref); if (to && to.file && r.how !== 'links to') seen.add(to.file); }
    p.loads = [...seen].sort();
  }

  // What each file hands the page, and who picks it up.
  const gives = {}, givers = {};
  for (const f of mapped) if (/\.(?:js|mjs|html)$/.test(f) && !f.startsWith('functions/')) { gives[f] = givesIn(text[f]); for (const g of gives[f]) (givers[g] = givers[g] || []).push(f); }
  for (const [g, from] of Object.entries(givers)) {
    if (from.length > 2) continue;                                                // a name several files fill in isn't one file's
    const use = new RegExp('\\bwindow\\.' + g.replace(/\$/g, '\\$') + '\\b|(?<![\\w.$])' + g.replace(/\$/g, '\\$') + '(?:\\.[A-Za-z_$]|\\()');
    for (const f of mapped) if (!from.includes(f) && !f.startsWith('functions/') && /\.(?:js|mjs|html)$/.test(f) && use.test(text[f])) for (const d of from) link(f, d, 'uses', 'window.' + g);
  }

  // Groups: by where a file is and who loads it. code_map.json can put a file somewhere else by name.
  const usedBy = {}; for (const p of places) for (const f of p.loads) (usedBy[f] = usedBy[f] || []).push(p.id);
  const gamesUsing = f => (usedBy[f] || []).filter(p => /game/.test(placeOf[p].kind)).length;
  const loaders = {}; for (const l of links.values()) if (l.how !== 'links to') (loaders[l.to] = loaders[l.to] || []).push(l.from);
  const byName = Object.entries(config.groupOf || {}).map(([g, id]) => [glob(g), id]);
  const groupOf = {};
  const rule = f => {
    for (const [r, id] of byName) if (r.test(f)) return id;
    if (f.startsWith('functions/')) return 'server';
    if (f.startsWith('lib/')) return 'games';
    if (/\.html$/.test(f)) return 'pages';
    if (f.startsWith(OUT.slice(0, OUT.lastIndexOf('/')) + '/')) return 'admin';
    if (!f.includes('/') || /^(?:account|analytics)\//.test(f)) return 'site';
    if (gamesUsing(f) >= 3) return 'games';
    return '';
  };
  for (const f of mapped) groupOf[f] = rule(f);
  const pageGroup = f => /d06440218d1813a3\//.test(f) ? 'admin' : f.startsWith('e63334287a3deaa3/') ? 'backroom' : 'site';
  for (let pass = 0; pass < 4; pass++) for (const f of mapped) if (!groupOf[f]) {   // the rest go where whatever loads them is
    const from = (loaders[f] || []).map(l => groupOf[l] === 'pages' ? pageGroup(l) : groupOf[l]).filter(Boolean);
    if (from.length) groupOf[f] = ['backroom', 'games', 'site', 'admin', 'server'].find(g => from.includes(g)) || from[0];
  }
  for (const f of mapped) if (!groupOf[f]) groupOf[f] = (usedBy[f] || []).length ? 'games' : 'loose';

  // Labels: the file's name, with as much of its folder as it takes to tell two apart.
  const short = f => f.replace(/^e63334287a3deaa3\/d06440218d1813a3\//, 'admin/').replace(/^e63334287a3deaa3\//, '').replace(/^functions\//, '');
  const label = {}; const count = {};
  for (const f of mapped) { const b = path.posix.basename(f); count[b] = (count[b] || 0) + 1; }
  for (const f of mapped) { const b = path.posix.basename(f); label[f] = (config.labels || {})[f] || (count[b] > 1 || f.startsWith('functions/api/') ? short(f) : b); }

  // In a group: the files code_map.json names come first, in its order, then the rest by name.
  const named = Object.keys(config.labels || {}), groupAt = config.groups.map(g => g.id);
  const rank = f => (groupAt.indexOf(groupOf[f]) + 1 || 99) * 1000 + (named.indexOf(f) + 1 || 999);
  const words = f => index.words[f] || index.words[f.replace(/\/index\.html$/, '')] || '';
  const beside = f => (index.beside[f] || []).filter(o => o !== f && index.words[o])[0];
  const out = {
    format: FORMAT, made: today, commit, repo: config.repo || '',
    groups: config.groups.map(g => ({ id: g.id, name: g.name, about: g.about })),
    files: mapped.slice().sort((a, b) => rank(a) - rank(b) || (label[a].toLowerCase() < label[b].toLowerCase() ? -1 : label[a].toLowerCase() > label[b].toLowerCase() ? 1 : a < b ? -1 : 1)).map(f => {
      const t = raw[f], w = words(f), b = !w && beside(f);
      return {
        id: f, label: label[f], group: groupOf[f],
        kind: f.startsWith('functions/') ? 'server' : /\.html$/.test(f) ? 'page' : /\.css$/.test(f) ? 'look' : 'script',
        note: w ? w.replace(/\s*\((?:with|see) [^)]*\)\s*$/, '').replace(/^\w/, c => c.toUpperCase()) : b ? 'Listed with ' + path.posix.basename(b) + ': ' + index.words[b].replace(/\s*\((?:with|see) [^)]*\)\s*$/, '') : '',
        docs: index.notes[f] || index.notes[f.replace(/\/index\.html$/, '')] || (b ? index.notes[b] : '') || '',
        own: openingWords(f, t),
        lines: t.split('\n').length,
        gives: (gives[f] || []).filter(g => givers[g].length <= 2).sort(),
        outside: [...(outside[f] || [])].sort()
      };
    }),
    links: [...links.values()].sort((a, b) => a.from < b.from ? -1 : a.from > b.from ? 1 : a.to < b.to ? -1 : 1).map(l => l.what ? { ...l, what: l.what.sort() } : l),
    places: places.map(p => ({ id: p.id, at: p.at, name: p.name, kind: p.kind, notes: p.notes, loads: p.loads })).sort((a, b) => a.id < b.id ? -1 : 1),
    code: { lines: 0, files: 0 }, tour: [], gaps: []
  };
  // How much code the whole repo holds: every page, script, style and tool, without the outside libraries (code_map.json: code, notCode).
  const isCode = matcher(config.code), notCode = matcher(config.notCode);
  for (const f of files) if (isCode(f) && !notCode(f)) { out.code.lines += countLines(bytes(f)); out.code.files++; }
  // The tour: written by hand in code_map.json. A step whose file has gone is left out and listed in gaps.
  const have = new Set(mapped), fill = s => s.replace(/\{(\w+)\}/g, (_, k) => ({ files: mapped.length, links: out.links.length, places: places.length, games: places.filter(p => p.kind === 'game').length }[k] ?? '{' + k + '}'));
  for (const s of config.tour || []) {
    if (!have.has(s.file)) { out.gaps.push('The tour names ' + s.file + ', which is no longer on the map.'); continue; }
    const mine = { here: (usedBy[s.file] || []).length, out: out.links.filter(l => l.from === s.file).length, in: out.links.filter(l => l.to === s.file).length };
    const put = t => fill(t).replace(/\{(here|out|in)\}/g, (_, k) => mine[k]);
    out.tour.push({ file: s.file, title: put(s.title), text: put(s.text) });
  }
  const known = new Set(out.groups.map(g => g.id));
  for (const f of out.files) if (!known.has(f.group)) out.gaps.push(f.id + ' is in a group code_map.json doesn\'t list: ' + f.group);
  for (const part of ['groupOf', 'labels', 'says']) for (const g of Object.keys(config[part] || {})) if (!mapped.some(f => glob(g).test(f))) out.gaps.push('code_map.json names ' + g + ' under ' + part + ', which matches no file on the map.');
  return out;
}

// ---------- what changed since the saved map ----------
// A short fingerprint of each file's part of the map (not its length, which changes with every edit), so --check can
// say what is different without opening the sealed map. All of it can be worked out from this public repo anyway.
export function stampOf(map, { key = '', box = '' } = {}) {
  const sums = {};
  for (const f of map.files) { const { lines, ...rest } = f; void lines; sums[f.id] = sum(JSON.stringify([rest, map.links.filter(l => l.from === f.id)])).slice(0, 10); }
  return { format: FORMAT, made: map.made, commit: map.commit, files: map.files.length, links: map.links.length, places: map.places.length, key, box,
    rest: sum(JSON.stringify([map.groups, map.tour, map.places])).slice(0, 10), sums };
}
export function compare(saved, now) {
  const out = { added: [], gone: [], changed: [], rest: saved.rest !== now.rest };
  for (const f of Object.keys(now.sums)) if (!(f in saved.sums)) out.added.push(f); else if (saved.sums[f] !== now.sums[f]) out.changed.push(f);
  for (const f of Object.keys(saved.sums)) if (!(f in now.sums)) out.gone.push(f);
  out.same = !out.added.length && !out.gone.length && !out.changed.length && !out.rest;
  return out;
}

// ---------- sealing ----------
// Which admin key a map is sealed to: a fingerprint of the public half in adminkey.js. New codes mean a new key, and a new map.
export function keyMark(adminKeySource) { const x = /"x":\s*"([^"]+)"/.exec(adminKeySource), y = /"y":\s*"([^"]+)"/.exec(adminKeySource); return x && y ? sum(x[1] + '.' + y[1]).slice(0, 10) : ''; }
export const boxMark = sealed => sum(String(sealed).trim()).slice(0, 10);
// The site's own BackRoomSeal, from adminkey.js, run on its own with nothing else in reach. Only the two admin codes open the result.
export async function seal(map, adminKeySource) {
  const window = {}, box = vm.createContext({ window, crypto: globalThis.crypto, btoa, TextEncoder, Uint8Array, JSON, String, Promise });
  vm.runInContext(adminKeySource, box, { timeout: 5000 });
  if (typeof window.BackRoomSeal !== 'function') throw new Error('adminkey.js no longer has BackRoomSeal');
  return await window.BackRoomSeal(map);
}

// ---------- run ----------
async function main() {
  const args = process.argv.slice(2), known = ['--check', '--print', '--again'];
  for (const a of args) if (!known.includes(a)) { console.error('No such option: ' + a + '\nSee the top of this file.'); process.exit(2); }
  let commit = ''; try { commit = execFileSync('git', ['rev-parse', '--short', 'HEAD'], { cwd: ROOT, encoding: 'utf8' }).trim(); } catch (e) { /* not a git checkout: the map just doesn't say */ }
  const map = buildMap({ commit }), stampFile = path.join(ROOT, OUT, 'stamp.json'), mapFile = path.join(ROOT, OUT, 'map.txt');
  if (args.includes('--print')) { process.stdout.write(JSON.stringify(map, null, 1) + '\n'); return; }
  const adminKey = fs.readFileSync(path.join(ROOT, 'e63334287a3deaa3/adminkey.js'), 'utf8'), stamp = stampOf(map, { key: keyMark(adminKey) });
  // The saved map: its stamp, if it can be read (mid-merge it may not be), and whether map.txt is the sealed text the stamp goes with.
  let saved = null; try { saved = JSON.parse(fs.readFileSync(stampFile, 'utf8')); if (!saved || !saved.sums) saved = null; } catch (e) { saved = null; }
  const pair = saved && fs.existsSync(mapFile) && boxMark(fs.readFileSync(mapFile, 'utf8')) === saved.box, sameKey = saved && saved.key === stamp.key;
  const say = d => { const few = l => l.slice(0, 12).join(', ') + (l.length > 12 ? ' and ' + (l.length - 12) + ' more' : '');
    if (d.added.length) console.log('  new on the map: ' + few(d.added)); if (d.gone.length) console.log('  gone: ' + few(d.gone));
    if (d.changed.length) console.log('  different notes or links: ' + few(d.changed)); if (d.rest) console.log('  the groups, the tour or the list of games and pages changed'); };
  const other = () => { if (saved && !pair) console.log('  map.txt is missing or is not the one stamp.json goes with'); if (saved && !sameKey) console.log('  the admin key has changed since it was sealed'); };
  for (const g of map.gaps) console.log('Note: ' + g);
  const d = saved && compare(saved, stamp), fine = saved && d.same && pair && sameKey;
  if (args.includes('--check')) {
    if (!saved) { console.log('There is no saved map that can be read. Run this without --check.'); process.exit(1); }
    if (fine) { console.log(`The saved map (${saved.made}) matches the code: ${stamp.files} files, ${stamp.links} links.`); return; }
    console.log(`The saved map (${saved.made}) is behind:`); say(d); other(); console.log('Run node .claude/scripts/gen_code_map.mjs to make it again.'); process.exit(1);
  }
  if (fine && !args.includes('--again')) { console.log(`Nothing to do: the saved map (${saved.made}) already matches the code. (--again saves it anyway, with today's date and line count.)`); return; }
  const sealed = await seal(map, adminKey);
  stamp.box = boxMark(sealed);
  fs.writeFileSync(mapFile, sealed + '\n');
  fs.writeFileSync(stampFile, JSON.stringify(stamp, null, 1) + '\n');
  console.log(`Saved the map: ${stamp.files} files in ${map.groups.filter(g => map.files.some(f => f.group === g.id)).length} groups, ${stamp.links} links, ${stamp.places} games and pages, a tour of ${map.tour.length} steps. ${map.code.lines.toLocaleString('en-US')} lines of code in ${map.code.files.toLocaleString('en-US')} files.`);
  if (saved) { say(d); other(); }
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main().catch(e => { console.error(e.stack || e); process.exit(2); });
