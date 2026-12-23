// Every gun, big, in the game's own light (ONLY=corsa,vespa node tests/play.js tools/action/guns-sheet.js): to judge the models by
const only = (process.env.ONLY || '').split(',').filter(Boolean), POSE = process.env.POSE || '';
const r = await ev(async ([only, POSE]) => {
  await __RP__.start('new'); if (RP.Run.cur) RP.Run.quit(); RP._noDraw = true;
  const T = THREE, R = RP.R, rn = R.renderer, W = 1600, H = 1000, sc = new T.Scene(); sc.background = new T.Color(0.32, 0.34, 0.37); sc.environment = R.scene.environment; if (R.scene.environmentIntensity) sc.environmentIntensity = R.scene.environmentIntensity;
  const h = new T.HemisphereLight(R.hemi.color, R.hemi.groundColor, R.hemi.intensity), s = new T.DirectionalLight(R.sun.color, R.sun.intensity); s.position.set(-3, 4, 1); sc.add(h, s);
  const ids = only.length ? only : RP.GunModels.ids.filter(k => k !== 'coin'), n = ids.length, col = n > 9 ? 4 : n > 4 ? 3 : n > 1 ? 2 : 1, row = Math.ceil(n / col), info = {};
  const cw = 1, ch = H / W * col / row * cw, cam = new T.OrthographicCamera(0, col * cw, 0, -row * ch, -50, 50); cam.position.set(0, 0, 10); cam.updateMatrixWorld();
  ids.forEach((id, i) => { const g = RP.Weapons.model(id); if (!g) { info[id] = 'none'; return; }
    if (POSE && RP.GunModels.pose) { const q = {}; POSE.split(',').forEach(k => { const [a, b] = k.split(':'); q[a] = +b; }); RP.GunModels.pose(g, q); }
    let tri = 0, calls = 0; g.traverseVisible(o => { if (o.isMesh) { calls++; const q = o.geometry; tri += (q.index ? q.index.count : q.attributes.position.count) / 3; } });
    const box = new T.Box3().setFromObject(g), sz = box.getSize(new T.Vector3()), c = box.getCenter(new T.Vector3()), k = Math.min(0.88 * cw / sz.z, 0.8 * ch / (sz.y + sz.x * 0.5)), o = new T.Group(), q = new T.Group();
    g.position.sub(c); q.add(g); q.rotation.set(0.28, Math.PI / 2 - 0.42, 0, 'XYZ'); q.scale.setScalar(k * 0.94); o.add(q); o.position.set((i % col + 0.5) * cw, -(Math.floor(i / col) + 0.5) * ch, 0); sc.add(o); info[id] = [calls, Math.round(tri)]; });
  const old = rn.getSize(new T.Vector2()), pr = rn.getPixelRatio(), tm = rn.toneMapping; rn.setRenderTarget(null); rn.toneMapping = T.ACESFilmicToneMapping; rn.setPixelRatio(1); rn.setSize(W, H, false); rn.render(sc, cam); const url = rn.domElement.toDataURL('image/png');
  rn.setSize(old.x, old.y, false); rn.setPixelRatio(pr); rn.toneMapping = tm; return { url, info };
}, [only, POSE]);
log(JSON.stringify(r.info)); process.getBuiltinModule('fs').writeFileSync(process.env.OUT || '/tmp/guns.png', Buffer.from(r.url.split(',')[1], 'base64'));
