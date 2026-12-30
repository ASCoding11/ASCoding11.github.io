const { parentPort, workerData } = require('worker_threads'), C = require('./common.js'), vm = require('vm'), G = globalThis; const base = workerData.url;
G.self = G; G.onmessage = null; G.onerror = null; G.location = new URL(base); G.fetch = C.makeFetch(() => base); G.ImageBitmap = C.ImageBitmap; G.createImageBitmap = C.createImageBitmap; G.OffscreenCanvas = C.OffscreenCanvas; G.WorkerGlobalScope = Object;
G.importScripts = (...a) => { for (const s of a) { const u = new URL(s, base).href, f = C.fileFor(u); if (!f) throw new Error('importScripts ' + u); vm.runInThisContext(C.fs.readFileSync(f, 'utf8'), { filename: u }); } };
G.postMessage = (d, t) => C.post(parentPort, d, Array.isArray(t) ? t : t && t.transfer); const L = []; G.addEventListener = (t, f) => { if (t === 'message') L.push(f); };
G.importScripts(base); parentPort.on('message', d => { d = C.revive(d); if (G.onmessage) G.onmessage({ data: d }); L.forEach(f => f({ data: d })); });
