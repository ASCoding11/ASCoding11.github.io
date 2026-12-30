// One browser that stays open for many scripts, so that each doesn't build all the shaders again. Not a test: node tests/browser.js /tmp/ws & then WS=$(cat /tmp/ws) node tests/play.js ...
// (one for each script that runs at the same time: a browser draws for all its pages in one place)
const { chromium } = require('playwright'), fs = require('fs');
(async () => { const s = await chromium.launchServer({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-angle-features=enableParallelCompileAndLink', '--gpu-program-cache-size-kb=262144'] }); fs.writeFileSync(process.argv[2] || '/tmp/ws', s.wsEndpoint()); })();
