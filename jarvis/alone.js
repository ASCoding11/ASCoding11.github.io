// What the page uses when it isn't open in Claude: Chrome's own speech recognition, this browser's storage and
// downloads, and ready-made designs. For anything else, you ask Claude in another tab and paste its answer here.
import { alike, normalize } from './grammar.js';
import { here } from './store.js';

const HOUR = 3600e3, WHY = { 'not-allowed': 'not_granted', 'service-not-allowed': 'not_granted', 'audio-capture': 'unavailable', network: 'upstream_error', 'language-not-supported': 'unavailable' };

/** Chrome's speech recognition, made to look like Claude's dictation. */
class Words {
  #r = new (globalThis.SpeechRecognition || globalThis.webkitSpeechRecognition)(); #on = false; #said = { partial: [], final: [], state: [] }; #tell = (what, x) => this.#said[what].forEach((f) => f(x)); #since = 0; #began = 0; #falls = 0;
  constructor() {
    const r = this.#r; Object.assign(r, { continuous: true, interimResults: true, lang: 'en-US' });
    r.onresult = (e) => { let guess = ''; for (let i = e.resultIndex; i < e.results.length; i++) { const { isFinal, 0: { transcript } } = e.results[i]; if (isFinal) this.#tell('final', { text: ` ${transcript}` }); else guess += transcript; } this.#tell('partial', { text: guess }); };
    r.onerror = ({ error }) => { if (WHY[error]) this.#stop(WHY[error]); };
    r.onend = () => { // Chrome gives up after a silence, or a minute or so. Carry on, unless it won't.
      if (!this.#on) return; this.#falls = Date.now() - this.#began < 1000 ? this.#falls + 1 : 0;
      if (this.#falls > 4) this.#stop('upstream_error'); else if (Date.now() - this.#since > HOUR) this.#stop('time_limit'); else { this.#tell('partial', { text: '' }); setTimeout(() => this.#on && this.#go(), 50); }
    };
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.#stop('hidden'); });
  }
  #go() { this.#began = Date.now(); try { this.#r.start(); } catch { /* it's already running */ } }
  #stop(reason) { if (!this.#on) return; this.#on = false; this.#r.abort(); this.#fail?.(Object.assign(new Error(reason), { code: reason })); this.#tell('state', { state: 'idle', reason }); }
  #fail = null;
  start() {
    this.#on = true; this.#since = Date.now(); this.#falls = 0; this.#tell('state', { state: 'starting' });
    return new Promise((ok, no) => { this.#fail = no; this.#r.onstart = () => { this.#fail = null; this.#r.onstart = null; if (this.#on) this.#tell('state', { state: 'listening' }); ok(); }; this.#go(); });
  }
  async stop() { this.#stop('stopped'); }
  onPartial(f) { this.#said.partial.push(f); } onFinal(f) { this.#said.final.push(f); } onState(f) { this.#said.state.push(f); }
}

const shelf = (path) => { // a few named notes, kept in this browser
  const all = () => here.get(path, {}), snap = (id) => ({ id, exists: Object.hasOwn(all(), id), data: () => all()[id] });
  return { doc: (id) => ({ get: async () => snap(id), set: async (v) => { if (!here.set(path, { ...all(), [id]: v })) throw Object.assign(new Error('full'), { code: 'quota_exceeded' }); } }), get: async () => ({ docs: Object.keys(all()).map(snap) }) };
};
const gives = {
  dictation: () => ((globalThis.SpeechRecognition || globalThis.webkitSpeechRecognition) && navigator.mediaDevices ? new Words() : null),
  db: () => ({ collection: (path) => shelf(path.endsWith('projects') ? 'projects' : 'about') }), user: () => ({ id: async () => 'me' }),
  downloads: () => ({ async save({ filename, data }) { const a = document.createElement('a'); a.href = URL.createObjectURL(data); a.download = filename; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); } }),
};
export const alone = { use: async (name) => gives[name]?.() ?? null };

/** The ready-made designs. */
export const designs = () => (designs.all ??= fetch(new URL('./designs.json', import.meta.url)).then((r) => (r.ok ? r.json() : [])).catch(() => []));
const ASKS = /^(?:(?:please|jarvis|can you|could you|i want|i need|i'd like)\s+)*(?:(?:build|design|make|create|model|draw|sketch|show|give|open)\s+)?(?:(?:me|us)\s+)?(?:(?:a|an|the|another|new|some)\s+)*/;
/** The ready-made design they asked for, or null. "Build me a robot arm that waves" isn't one of them. */
export async function readyMade(text) {
  const want = normalize(text).replace(ASKS, '').replace(/ (?:please|for me|project|model|design)$/, ''); if (!want) return null;
  const scored = (await designs()).map((d) => [Math.max(...[d.title.toLowerCase(), ...d.names].map((n) => alike(want, n))), d]).sort((a, b) => b[0] - a[0])[0];
  return scored?.[0] >= 0.85 ? scored[1] : null;
}
