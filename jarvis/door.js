// How the website knows its owner, and sends them to their own Jarvis on claude.ai. Their page makes a setup, which they paste
// into the website once. It holds their voiceprint, where their page is and a key, and stays in that browser.
// The voice only opens the door. The lock is Claude's own sign-in: nobody else can open that page.
import { carry } from './where.js';

const START = 'jarvis-setup-', PAGE = /^https:\/\/claude\.ai\/artifact\/[A-Za-z0-9-]{8,60}$/, KEY = /^[a-z0-9]{24}$/;

export const newKey = () => Array.from(crypto.getRandomValues(new Uint8Array(24)), (n) => (n % 36).toString(36)).join('');
/** setup: { link, key, name, hello, voice, others, strict }. hello: a recording of its welcome, and whose voice that is. */
export function wrap(setup) { let s = ''; for (const b of new TextEncoder().encode(JSON.stringify(setup))) s += String.fromCharCode(b); return START + btoa(s); }
/** What was pasted: a setup, null if it's something else, or false if it's a setup that can't be used. */
export function unwrap(text) {
  if (!text.trim().startsWith(START)) return null;
  try { const s = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(text.trim().slice(START.length)), (c) => c.charCodeAt(0)))); return PAGE.test(s.link) && KEY.test(s.key) && s.voice ? s : false; } catch { return false; }
}

/** The address of their page, with what they said. at: when, so that reloading the page doesn't ask for it again. */
export const across = ({ link, key }, text, at = Date.now()) => `${link}#me-${key}-${at}${carry(text).replace('#ask-', '-')}`;
/** What such an address brought: { key, at, text }, or null. Anyone can write one, so it only counts with the right key. */
export function arrived(hash) { const m = /^#me-([a-z0-9]{24})-(\d{13})(?:-([a-z0-9-]{1,1500}))?$/.exec(hash); return m && { key: m[1], at: Number(m[2]), text: (m[3] ?? '').replaceAll('-', ' ').trim() }; }
