// the middle of every building another landmark stands in for (rows.py leaves those alone): node tests/play.js tools/landmarks/downtown/cuts.js | grep '^\[\[' > cuts.json
log(await ev(() => JSON.stringify(RP.Landmarks.list.filter(o => !/^d?lofts/.test(o.id)).flatMap(o => (o.cut || []).map(q => [q[0], q[1]])))));
