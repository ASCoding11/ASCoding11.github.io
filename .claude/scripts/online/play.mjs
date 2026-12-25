// What a test does with a game's page: open it, join a room, and ask it who it thinks is there.
import { BR, sleep, until } from './lab.mjs';
import { GAMES } from './games.mjs';
export const roomOf = (d, code) => (GAMES[d].k ? GAMES[d].k + '-' : '') + code;
export async function newPlayer(lab, d, o = {}) { const g = GAMES[d]; return lab.player({ ...o, patch: g.patch ? { [`/${BR}/${d}/`]: g.patch } : {} }); }

export async function openGame(p, d, hash = '') {
  const ids = { name: 'name', room: 'room', join: 'joinRoom', ...GAMES[d].ids }; p.game = d; p.ids = ids;
  await p.open(`/${BR}/${d}/${GAMES[d].query || ''}${hash}`);
  if (!await until(() => p.eval(j => { const e = document.getElementById(j); return !!e && !e.disabled; }, ids.join), 45000)) throw new Error('no join button on ' + d);
}
export async function join(p, code, name = p.name, wait = 25000) {
  const g = GAMES[p.game]; await sleep(600);
  await p.eval(([id, n, c]) => { const s = (i, v) => { const e = document.getElementById(i); if (!e) return; e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); }; s(id.name, n); s(id.room, c); document.getElementById(id.join).click(); }, [p.ids, name, code]);
  return !!await until(() => p.eval(h => { const H = window[h], N = H && (H.Net || H.NET || H.N); return !!(N && (N.refs || N.room)); }, g.hook), wait);
}
// Who this page thinks is in the room, itself included, and who it thinks runs the round.
export const view = p => p.eval(([h, who]) => {
  const H = window[h] || {}, N = H.Net || H.NET || H.N || {}, G = H.G || {}, S = who ? new Function('H', 'return ' + who)(H) : N.others instanceof Map ? [...N.others] : N.others && typeof N.others === 'object' && Object.keys(N.others).length ? Object.entries(N.others) : (() => { const m = H.remotes || H.others || H.karts || H.ents; return m instanceof Map ? [...m] : []; })();
  const now = Date.now() + (N.offset || 0), seen = {};
  for (const [u, o] of S) { if (!o || u === N.uid || !/^[ux][0-9a-f]{26}$/.test(u)) continue; const v = o.v && typeof o.v === 'object' ? o.v : o, ts = +(o.ts || v.ts) || 0; let live = true; try { live = typeof N.live === 'function' ? !!N.live(u) : ts ? now - ts < 12000 : true; } catch { live = ts ? now - ts < 12000 : true; } if (live) seen[u] = String(v.n || o.n || o.name || ''); }
  let host = null; try { host = N.amHost || G.host === true || N.isHost === true ? N.uid : N.hostUid || N.host || G.hostUid || null; } catch {}
  return { uid: N.uid || null, in: !!(N.refs || N.room), who: seen, host: typeof host === 'string' ? host : host && host.uid || null };
}, [GAMES[p.game].hook, GAMES[p.game].who || '']);
// What the page is telling the player right now (menu message, notices)
export const says = p => p.eval(() => [...new Set([...document.querySelectorAll('#netMsg,#msg,.err,[id*=Msg],[id*=msg],[id*=toast],[class*=toast],[id*=banner],[id*=netKeep],[role=status],[role=alert]')].filter(e => { const c = getComputedStyle(e), b = e.getBoundingClientRect(); return b.width > 2 && b.height > 2 && c.visibility !== 'hidden' && +c.opacity > .05 && e.innerText && e.innerText.trim(); }).map(e => e.innerText.trim().replace(/\s+/g, ' ').slice(0, 160)))].slice(0, 5));
export const nodes = async (lab, d, code) => { const r = roomOf(d, code); return (GAMES[d].on === 'relay' ? await lab.peek(r, 'players') : (await lab.db('GET', `rooms/${r}/players`)).v) || {}; };
