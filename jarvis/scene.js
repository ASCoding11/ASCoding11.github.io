// What's on the bench: a list of parts, with undo.
export const slug = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60);
const KEEP = ['id', 'name', 'group', 'material', 'color', 'shape', 'at', 'rot', 'explode'];
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

export class Scene {
  title = ''; parts = []; past = []; future = [];
  state() { return structuredClone({ title: this.title, parts: this.parts }); }

  /** Call once before a group of changes; one "undo" takes them all back. */
  checkpoint() { const now = this.state(); if (!same(this.past.at(-1), now)) this.past = [...this.past, now].slice(-60); this.future = []; }
  swap(from, to) {
    const now = this.state(); while (from.length && same(from.at(-1), now)) from.pop();
    if (!from.length) return false;
    to.push(now); this.show(from.pop()); return true;
  }
  undo() { return this.swap(this.past, this.future); }
  redo() { return this.swap(this.future, this.past); }

  /** Adds a part, or replaces the one with the same id. */
  put(part) {
    const p = Object.fromEntries(KEEP.filter((k) => part[k] != null).map((k) => [k, part[k]])), spare = `part-${this.parts.length + 1}`;
    p.id = slug(part.id || part.name || spare) || spare; const plain = p.id.replaceAll('-', ' '); p.name = String(p.name ?? plain[0].toUpperCase() + plain.slice(1));
    if (typeof p.shape !== 'object' || Array.isArray(p.shape)) throw new Error(`${p.name} has no shape`);
    const i = this.parts.findIndex((q) => q.id === p.id); if (i < 0) this.parts.push(p); else this.parts[i] = p;
    return p;
  }
  remove(ids) { const s = new Set(ids.map(slug)), gone = this.parts.filter((p) => s.has(p.id)).map((p) => p.id); this.parts = this.parts.filter((p) => !s.has(p.id)); return gone; }
  recolor(ids, color) { const s = new Set(ids.map(slug)); for (const p of this.parts) if (s.has(p.id)) p.color = color; }
  show({ title, parts }) { this.title = String(title || ''); this.parts = structuredClone(parts); }
}
