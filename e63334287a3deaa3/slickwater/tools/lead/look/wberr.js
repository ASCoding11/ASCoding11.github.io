const r = await ev(() => { const L = RP.Landmarks, a = L.by.williamsburgBridge, b = L.by['rails-williamsburg']; return { a: a && [a.on, a.tris, a.off, (a.boxes || []).length], b: b && [b.on, b.tris], shells: L.shells.map((m) => m.name + ' ' + m.geometry.index.count / 3 + ' ' + m.geometry.drawRange.count).join(' | ') }; });
log(JSON.stringify(r));
