// Loads the game's page-free files (core, layout, and any others named) into Node: import { load } from './load.mjs'; const CW = load('data', 'aero');
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
export function load(...names) {
  for (const n of ['core', 'layout', ...names]) { const f = new URL('../js/' + n + '.js', import.meta.url); vm.runInThisContext(readFileSync(f, 'utf8'), { filename: f.pathname }); }
  return globalThis.CW;
}
