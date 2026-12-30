// What Jarvis keeps: saved projects, things to remember and routines go in this page's own database, where only you can
// read them. The model on the bench, small settings and your voiceprint stay in this browser.
import { alike, normalize } from './grammar.js';
import { slug } from './scene.js';

/** This browser's own memory. It can be missing or full, so nothing may depend on it. */
export const here = {
  get(key, spare = null) { try { return JSON.parse(localStorage.getItem(`jarvis-${key}`)) ?? spare; } catch { return spare; } },
  set(key, value) { try { value === null ? localStorage.removeItem(`jarvis-${key}`) : localStorage.setItem(`jarvis-${key}`, JSON.stringify(value)); return true; } catch { return false; } },
};
const plain = (v) => JSON.parse(JSON.stringify(v));
const inTime = (job, ms) => Promise.race([job, new Promise((_, no) => { setTimeout(() => no(new Error('no answer')), ms); })]);

export class Store {
  about = { memory: [], routines: {} }; names = new Map(); // project id -> title
  #mine = null; #projects = null; #ready; #saving = Promise.resolve();

  constructor(claude) { this.#ready = this.#open(claude).catch((e) => console.warn('No database here:', e)); }
  async #open(claude) {
    const [db, user] = await Promise.all([claude?.use('db'), claude?.use('user')]), id = await user?.id(); if (!db || !id) return;
    const mine = db.collection(`data/users/${id}`), projects = db.collection(`data/users/${id}/lists/projects`);
    const [about, saved] = await inTime(Promise.all([mine.doc('about').get(), projects.get()]), 15000);
    if (about.exists) this.about = { memory: [], routines: {}, ...plain(about.data()) };
    for (const d of saved.docs) this.names.set(d.id, d.data().title);
    this.#mine = mine; this.#projects = projects;
  }

  /** Waits for what was saved before. True if there's somewhere to save. */
  async ready() { await this.#ready; return !!this.#projects; }

  async #keepAbout() {
    if (!(await this.ready())) return;
    this.#saving = this.#saving.then(() => this.#mine.doc('about').set(plain(this.about))).catch((e) => console.warn('Not remembered:', e)); await this.#saving;
  }
  remember(text) { this.about.memory = [...this.about.memory, String(text).slice(0, 300)].slice(-80); return this.#keepAbout(); }
  routine(name, steps) { if (!name) return; delete this.about.routines[name]; if (steps.length) this.about.routines[name] = steps; return this.#keepAbout(); }

  async save(title, parts) {
    if (!(await this.ready())) throw new Error('This page can’t save projects right now. Reload it and try again.');
    const id = slug(title) || 'untitled';
    try { await this.#projects.doc(id).set(plain({ title, parts, saved: new Date().toISOString() })); } catch (e) {
      console.warn(e); throw new Error(e?.code === 'quota_exceeded' ? 'There’s no room left for more projects.' : e?.code === 'invalid_argument' ? 'This model is too big to save.' : 'That didn’t save. Check your connection and try again.');
    }
    this.names.set(id, title);
  }

  /** "Open my arm": the saved project that means, or null. */
  async named(text) {
    const m = normalize(text).match(/^(?:open|load|bring up|pull up) ((?:(?:the|my) )?(.+))$/); if (!m) return null; await this.ready();
    return [...this.names].find(([id]) => m.slice(1).some((name) => alike(slug(name), id) >= 0.85))?.[1] ?? null;
  }

  /** The saved project that sounds most like this name, or the sample. */
  async load(name) {
    await this.ready(); const want = slug(name), all = ['sample-planetary-gearbox', ...this.names.keys()];
    const [best, score] = all.map((k) => [k, alike(want, k)]).sort((a, b) => b[1] - a[1])[0], id = score >= 0.6 ? best : want && all.find((k) => k.includes(want)); if (!id) return null;
    if (!this.names.has(id)) return (await fetch(new URL('./sample.json', import.meta.url))).json();
    const snap = await this.#projects.doc(id).get(); return snap.exists ? plain(snap.data()) : null;
  }
}
