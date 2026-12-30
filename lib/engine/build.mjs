// Refreshes the libraries in this folder from npm. The site itself has no build step; run this only to change a version.
//
//   npm i jolt-physics recast-navigation @recast-navigation/three meshoptimizer fastnoise-lite three@0.187.0 esbuild
//   NODE_PATH=/path/to/node_modules node lib/engine/build.mjs
//
// Effekseer is not on npm: effekseer/effekseer.js and .wasm are copied by hand from the docs/ folder of
// https://github.com/effekseer/EffekseerForWebGL (see _docs/site/engine-tools.md).
import { createRequire } from 'module';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const mods = process.env.NODE_PATH;
const require = createRequire(path.join(mods, 'x.js'));
const esbuild = require('esbuild');
const here = path.dirname(fileURLToPath(import.meta.url));
const at = (...p) => path.join(here, ...p);
const version = (name) => JSON.parse(fs.readFileSync(path.join(mods, name, 'package.json'))).version;
const licence = (name, file = 'LICENSE') => fs.readFileSync(path.join(mods, name, file), 'utf8');

// 'three' is the window.THREE the page already loaded, never a second copy
const useGlobal = { name: 'three-global', setup(b) {
  b.onResolve({ filter: /^three$/ }, () => ({ path: 'three', namespace: 'three-global' }));
  b.onLoad({ filter: /.*/, namespace: 'three-global' }, () => ({ contents: 'module.exports = window.THREE;', loader: 'js' }));
} };
const common = { bundle: true, minify: true, format: 'esm', target: 'es2020', legalComments: 'none', nodePaths: [mods], logLevel: 'warning' };
const bundle = (name, label, entry, outfile, extra = {}) => esbuild.build({ ...common, ...extra, outfile: at(outfile),
  entryPoints: [entry], banner: { js: `/* ${label} ${version(name)} (MIT; licence beside this file) */` } });

for (const f of ['jolt-physics.wasm.js', 'jolt-physics.wasm.wasm']) {
  fs.copyFileSync(path.join(mods, 'jolt-physics/dist', f), at('jolt', f));
  fs.chmodSync(at('jolt', f), 0o644);
}
fs.writeFileSync(at('jolt/LICENSE.txt'), licence('jolt-physics'));

await bundle('recast-navigation', 'recast-navigation-js', at('src/recast.js'), 'recast/recast.min.js', { plugins: [useGlobal] });
const zlib = fs.readFileSync(path.join(mods, '@recast-navigation/wasm/dist/recast-navigation.wasm-compat.js'), 'utf8').match(/^(\/\/.*\n|\s*\n)+/)[0];
fs.writeFileSync(at('recast/LICENSE.txt'), licence('recast-navigation') + '\n\nRecast and Detour, inside it:\n\n' + zlib.replace(/^\/\/ ?/gm, ''));

await bundle('meshoptimizer', 'meshoptimizer', path.join(mods, 'meshoptimizer/index.js'), 'meshopt/meshopt.min.js');
fs.writeFileSync(at('meshopt/LICENSE.txt'), licence('meshoptimizer', 'LICENSE.md'));

await bundle('fastnoise-lite', 'FastNoise Lite', path.join(mods, 'fastnoise-lite/FastNoiseLite.js'), 'noise/fastnoise.min.js');
const noise = fs.readFileSync(path.join(mods, 'fastnoise-lite/FastNoiseLite.js'), 'utf8');
fs.writeFileSync(at('noise/LICENSE.txt'), noise.match(/\/\/ MIT License[\s\S]*?\/\/ SOFTWARE\.\n/)[0].replace(/^\/\/ ?/gm, ''));

for (const d of ['jolt', 'recast', 'meshopt', 'noise', 'effekseer']) for (const f of fs.readdirSync(at(d))) console.log(d + '/' + f, Math.round(fs.statSync(at(d, f)).size / 1024) + ' KB');
