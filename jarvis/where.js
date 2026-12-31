// Which copy of Jarvis this is, and how the website hands a request to the copy on claude.ai.

/** The copy that anyone may open on claude.ai. Each of them uses their own Claude account. pack.py --shared turns this on. */
export const shared = false;
/** Where that copy is, once its owner has shared it. Until then the website doesn't mention it. */
export const sharedAt = '';
export const website = 'https://ascoding11.com/jarvis/';

// claude.ai only passes on an address ending in letters, digits and hyphens, so numbers and signs become words.
const WORDS = [[/['’]/g, ''], [/(\d),(?=\d{3})/g, '$1'], [/(\d)\.(?=\d)/g, '$1 point '], [/(\d)\s*\/\s*(?=\d)/g, '$1 over '], [/(^|\s)[-−](?=\d)/g, '$1minus '], [/(\d)\s*["”″]/g, '$1 inches '], [/%/g, ' percent '], [/°/g, ' degrees '], [/\+/g, ' plus ']];
const START = '#ask-', MOST = 1500;
/** The end of an address that brings these words along, or '' if it can't. */
export function carry(text) {
  let t = text; for (const [from, to] of WORDS) t = t.replace(from, to);
  if (/\p{L}/u.test(t.normalize('NFKD').replace(/[a-z\p{M}]/giu, ''))) return ''; // another alphabet: better nothing than half of it
  t = t.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); return t && t.length <= MOST ? START + t : '';
}
/** The words such an address brought. They came from outside, so they're only ever put in the box for you to send. */
export const carried = (hash) => (/^#ask-[a-z0-9-]{1,1500}$/.test(hash) ? hash.slice(START.length).replaceAll('-', ' ').trim() : '');
