// builds the shells of IDS once more and prints what goes wrong
const r = await ev((ids) => { const L = RP.Landmarks, o = {}; ids.split(' ').forEach((id) => { const e = L.by[id]; if (!e) { o[id] = 'NO SUCH'; return; } try { const k = new L.Kit(); e.shell(k); o[id] = 'ok ' + k.X.length / 3; } catch (x) { o[id] = String(x && x.stack || x).slice(0, 900); } }); return o; }, process.env.IDS || 'williamsburgBridge');
log(JSON.stringify(r, null, 1).replace(/\\n/g, '\n'));
