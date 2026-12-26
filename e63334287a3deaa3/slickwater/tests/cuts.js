// Which places the hand-made buildings stand for, as a file: OUT=/tmp/cuts.json Q=low node tests/play.js tests/cuts.js   (then: python3 -B tools/landmarks/plain.py /tmp/cuts.json, what is still an ordinary building)
const cuts = await ev(() => { const o = []; RP.Landmarks.list.forEach(d => (d.cut || []).forEach(c => o.push([c[0], c[1], c[2] || 2, d.id]))); return o; }), to = process.env.OUT || '/tmp/cuts.json';
(await import('fs')).writeFileSync(to, JSON.stringify(cuts)); log(cuts.length, 'buildings in', to);
