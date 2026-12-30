// The other places Jarvis can take you. rooms.json lists them: on the owner's own page that's everything of theirs (mine.json),
// and on the website only its public pages. A room that is a claude.ai page opens live, inside this one.
import { $, list, ui } from './bench.js';
import { alike, normalize } from './grammar.js';

const OPEN = /^(?:(?:please|now|ok|okay|hey|just|can you|could you|would you|i want you to|i want to|let's|go ahead and) )*(?:open(?: up)?|launch|bring up|pull up|boot(?: up)?|start(?: up)?|load(?: up)?|go to|take me to|switch to|show me|show) (?:me )?(.+?)(?: (?:please|for me|now))*$/;
const ALL = /^(?:everything|(?:all|all of|the whole|my whole|the entire|my entire|my|the)*(?: of)?(?: my| the)? ?ascoding(?: ?11| eleven)?(?: (?:infrastructure|everything|stuff|setup|world|empire|universe))?|(?:my |the )?(?:whole |entire )?infrastructure)$/;
/** Speech recognition doesn't know the name "ASCoding". */
const mend = (t) => t.replace(/\b(?:a\.? ?s\.?|as|ask|ace|ass|es|asc|ascii|az|s) ?cod(?:ing|in|ed)\b/g, 'ascoding').replace(/\bascending\b(?= (?:o\.? ?s\.?|11|eleven|infra))/g, 'ascoding').replace(/\bo\.? s\b\.?|\boh s\b/g, 'os');
const bare = (t) => t.replace(/^(?:(?:the|my|our|a|new|newly made) )+/, '').replace(/ (?:page|app|artifact|tab|section|website|site)$/, '');

export class Rooms {
  name = ''; self = ''; mine = false; all = []; now = null; #embed = null; #showing = null;
  constructor(claude) {
    this.ready = fetch(new URL('./rooms.json', import.meta.url)).then((r) => (r.ok ? r.json() : {})).catch(() => ({})).then((d) => { this.name = d.name || ''; this.self = d.self || ''; /* where this very page is */ this.mine = !!d.mine; this.all = d.rooms || []; });
    this.claude = claude; $('room-close').onclick = () => this.close();
  }
  /** The room a sentence asks for, 'everything', 'leave', or null. */
  find(text) {
    const t = mend(normalize(text)); if (this.now && (/^(?:close|exit|leave|shut|hide)(?: (?:it|this|that|the (?:page|room|tab)|everything|(?:the |my )?(?:ascoding )?os))?$/.test(t) || /^(?:(?:go|take me) )?back(?: to (?:the |my )?(?:bench|workbench|model|jarvis))?$/.test(t))) return 'leave';
    const m = t.match(OPEN); if (!m || t === 'show everything' || t === 'show me everything') return null; if (ALL.test(m[1])) return this.all.length ? 'everything' : null; return this.called(m[1]);
  }
  /** The room with this name, or null. */
  called(name) { const want = bare(mend(normalize(name))), best = this.all.map((r) => [Math.max(...[r.title, ...(r.names || [])].map((n) => alike(want, bare(normalize(n))))), r]).sort((a, b) => b[0] - a[0])[0]; return want && best?.[0] >= 0.84 ? best[1] : null; }

  /** Shows a room. Returns what Jarvis says about it. */
  async open(room) {
    const all = room === 'everything'; if (all) room = this.all[0]; if (!this.mine) { const to = new URL(room.link, document.baseURI); setTimeout(() => { location.href = to; }, 900); return `Taking you to ${room.title}.`; } // the website: it's another page of this same site
    this.#clear(); this.now = room; ui.away = true; document.body.classList.add('in-room'); $('room').hidden = false; $('room-title').textContent = room.title; $('room-tab').href = room.link; $('room-tab').hidden = !this.#lives(room); this.#rail(); list();
    const stage = $('room-stage'), box = document.createElement('div'), a = document.createElement('a'), p = document.createElement('p'); a.href = room.link; a.target = '_blank'; a.rel = 'noopener'; a.textContent = `Open ${room.title}`; a.className = 'go'; p.textContent = room.says || ''; box.title = room.title; box.append(p, a); stage.replaceChildren(box);
    if (!this.#lives(room)) { p.append(document.createElement('br'), room.needs ? `It needs ${room.needs}, so it opens in its own tab.` : 'It’s on the website, so it opens in its own tab.'); return `${room.title} is ready. Click the button to open it.`; }
    this.#embed ??= await Promise.race([Promise.resolve(this.claude?.use('embed')).catch(() => null), new Promise((ok) => { setTimeout(ok, 5000); })]); if (this.now !== room) return '';
    if (!this.#embed?.render) { p.append(document.createElement('br'), 'I can’t show it inside this page here.'); return `Click the button to open ${room.title}.`; }
    box.className = 'live'; Promise.resolve(this.#embed.render(box, { server: 'Artifacts', tool: 'render_artifact', input: { slug: room.link }, theme: 'dark' })).then((live) => { if (box.isConnected) this.#showing = live; else live?.remove?.(); }, (e) => { console.warn(e); box.className = ''; });
    return all ? `Here’s everything, starting with ${room.title}.` : `Here’s ${room.title}.`;
  }
  #lives(room) { return room.link.startsWith('https://claude.ai/') && !room.needs; }
  #rail() {
    const groups = {}; for (const r of this.all) (groups[r.group || ''] ??= []).push(r);
    $('room-list').replaceChildren(...Object.entries(groups).flatMap(([name, rooms]) => { const h = document.createElement('h3'), ul = document.createElement('ul'); h.textContent = name; ul.append(...rooms.map((r) => { const li = document.createElement('li'), b = document.createElement('button'); b.textContent = r.title; if (r === this.now) b.setAttribute('aria-current', 'true'); b.onclick = () => this.open(r).then((says) => says && this.says?.(says)); li.append(b); return li; })); return [h, ul]; }));
  }
  #clear() { this.#showing?.remove?.(); this.#showing = null; $('room-stage').replaceChildren(); }
  close() { if (!this.now) return; this.#clear(); this.now = null; ui.away = false; document.body.classList.remove('in-room'); $('room').hidden = true; list(); }
}
