/*
 * Agent 00X: the town's own shadows (js/sunmap.js) and Low's colours. `node e63334287a3deaa3/blacktie/tests/sun-check.js [part]`.
 *   shade    in four places a spot on the ground lies in the shade wherever something solid stands between it and the sun, and the sun gets
 *            to the open ones (Low; the square on Medium too)
 *   drive    along the whole coast road at 32 m/s: one square drawn a picture at most, small enough not to be felt, and the fine sheet always
 *            reaches well past the player; standing still draws nothing; a jump and another time of day draw everything at once
 *   colours  every material on Low takes its exposure, curve and tints from the one shared list, and no material on any quality has a copy
 *            of its own of what they share; none asks for more than the 16 pictures and 224 uniform vectors every phone and laptop has
 */
const { ok, page, run } = require('./lib');
// the shader's own answer for a list of places on the ground (x0, z0 to x1, z1, every st metres), beside a ray to the sun
const ASK = ([x0, z0, x1, z1, st]) => {
  const RP = __RP__.RP, W = RP.W, T = THREE, SM = RP.SunMap, D = RP.R.sunDir, rd = RP.R.renderer, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, P = []; RP._noDraw = true;
  RP.R.followSun(new T.Vector3(cx, W.terrainH(cx, cz), cz)); for (let i = 0; i < 40; i++) SM.draw(0.1);
  for (let z = z0; z <= z1; z += st) for (let x = x0; x <= x1; x += st) { const n = W.terrainN(x, z), g = n.x === undefined ? [n[0], n[1], n[2]] : [n.x, n.y, n.z]; P.push([x, W.terrainH(x, z), z, g[0], g[1], g[2], g[0] * D.x + g[1] * D.y + g[2] * D.z]); }
  const w = 128, h = Math.ceil(P.length / w), A = new Float32Array(w * h * 4), B = new Float32Array(w * h * 4); P.forEach((p, i) => { A.set([p[0], p[1], p[2]], i * 4); B.set([p[4], p[6]], i * 4); });
  const tex = a => { const t = new T.DataTexture(a, w, h, T.RGBAFormat, T.FloatType); t.needsUpdate = true; return { value: t }; };
  const m = new T.ShaderMaterial({ uniforms: { tA: tex(A), tB: tex(B), uSunMap: SM.U, tSunNear: SM.near, tSunFar: SM.far }, depthTest: false, vertexShader: 'void main(){ gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: 'precision highp float; uniform sampler2D tA, tB; vec3 vFogDir = vec3(100.0);\n' + SM.GLSL + '\nvoid main(){ ivec2 c = ivec2(gl_FragCoord.xy); vec2 b = texelFetch(tB, c, 0).xy; gl_FragColor = vec4(sunMap(texelFetch(tA, c, 0).xyz, b.x, b.y), 0.0, 0.0, 1.0); }' });
  const rt = new T.WebGLRenderTarget(w, h, { depthBuffer: false }), sc = new T.Scene(), out = new Uint8Array(w * h * 4); sc.add(new T.Mesh(new T.PlaneGeometry(2, 2), m)); rd.setRenderTarget(rt); rd.render(sc, new T.Camera()); rd.readRenderTargetPixels(rt, 0, 0, w, h, out); rd.setRenderTarget(null);
  const r = { n: 0, shade: 0, sun: 0, leak: 0, more: 0, at: [] };   // (more: in the shade of something you can walk through or that only looks solid: leaves, awnings, rocks)
  P.forEach((p, i) => { if (p[6] < 0.25 || p[1] < 0.3) return; r.n++; const hit = !!W.ray(p[0] + p[3] * 0.3, p[1] + p[4] * 0.3 + 0.1, p[2] + p[5] * 0.3, D.x, D.y, D.z, 500, { noWater: true, skip: b => b.see }), dark = out[i * 4] < 128; if (hit && dark) r.shade++; else if (hit) { r.leak++; if (r.at.length < 6) r.at.push([p[0], p[2]]); } else if (dark) r.more++; else r.sun++; });
  return r;
};
run({
  async shade(b) {
    for (const [q, id, area] of [['low', 'piazza', [-90, -110, 90, 60, 4]], ['low', 'villa', [-200, -60, -60, 100, 4]], ['low', 'free', [820, -130, 960, 60, 4]], ['low', 'chase', [1290, -160, 1500, 20, 5]], ['medium', 'piazza', [-90, -110, 90, 60, 4]]]) {
      const p = await page(b, { q, w: 320, h: 200 }); await p.evaluate(`__RP__.start('${id}')`); const r = await p.evaluate(ASK, area), t = `${id} on ${q}: `;
      ok(r.shade > 60 && r.leak <= 0.03 * r.shade + 3, t + 'whatever something solid stands in front of is in the shade', r); ok(r.sun > 100 && r.sun > r.more * 0.8, t + 'the sun gets to the open ground', r); await p.close();
    }
  },
  async drive(b) {
    const p = await page(b, { w: 320, h: 200 }); await p.evaluate(`__RP__.start('chase')`);
    const r = await p.evaluate(() => {
      const RP = __RP__.RP, SM = RP.SunMap, L = RP.map.driveLine, U = SM.U.value, p = new THREE.Vector3(), o = { squares: 0, most: 0, calls: 0, tris: 0, near: 1e9, far: 1e9, wait: 0, n: 0 }; RP._noDraw = true;
      const at = (x, y, z, dt) => { RP.R.followSun(p.set(x, y, z)); SM.draw(dt); };
      at(L[0][0], L[0][2], L[0][1], 0); o.first = SM.stats.squares; at(L[0][0], L[0][2], L[0][1], 0.1); o.still = SM.stats.squares; let d0 = 0;
      for (let i = 0; i + 1 < L.length; i++) { const a = L[i], c = L[i + 1], d = Math.hypot(c[0] - a[0], c[1] - a[1]);
        for (; d0 < d; d0 += 32 / 30) { const k = d0 / d; at(a[0] + (c[0] - a[0]) * k, a[2] + (c[2] - a[2]) * k, a[1] + (c[1] - a[1]) * k, 1 / 30); const S = SM.stats, qx = p.x - U[0] * p.y, qz = p.z - U[1] * p.y, e = SM.sheets.map(s => Math.min(qx - s.r[0], s.r[2] - qx, qz - s.r[1], s.r[3] - qz)); o.n++; o.squares += S.squares; o.most = Math.max(o.most, S.squares); if (S.squares) { o.calls = Math.max(o.calls, S.calls); o.tris = Math.max(o.tris, S.tris); } o.near = Math.min(o.near, e[0]); o.far = Math.min(o.far, e[1]); o.wait = Math.max(o.wait, SM.wait); }
        d0 -= d; }
      at(-160, 24, 30, 1 / 30); o.jump = [SM.stats.squares, SM.wait]; RP.R.setAtmos('dusk'); at(-160, 24, 30, 1 / 30); o.dusk = [SM.stats.squares, SM.wait]; return o;
    });
    console.log(`drive: ${r.n} pictures, ${r.squares} squares, the largest ${r.calls} calls and ${r.tris} triangles, at most ${r.wait} waiting, the fine sheet reaches ${r.near.toFixed(0)} m or more, the coarse one ${r.far.toFixed(0)} m`);
    ok(r.first === 128 || r.first === 0, 'a start draws all of it at once', r.first); ok(r.still === 0, 'and standing still nothing', r.still); ok(r.most === 1, 'on the road one square a picture at most', r.most);
    ok(r.calls <= 32 && r.tris <= 75000, 'and a small one', [r.calls, r.tris]); ok(r.near > 60 && r.far > 250, 'the shade always reaches well past you', [r.near, r.far]);
    ok(r.jump[0] > 20 && r.jump[1] === 0 && r.dusk[0] === 128 && r.dusk[1] === 0, 'after a jump, and when the time of day changes, everything is there at once', [r.jump, r.dusk]);
  },
  async colours(b) {
    for (const q of ['low', 'medium', 'high']) {
      const p = await page(b, { q, w: 320, h: 200 }); await p.waitForFunction('window.__late', null, { timeout: 60000 });
      for (const id of q === 'low' ? ['villa', 'free'] : ['villa']) {
        const r = await p.evaluate(id => {
          const t = __RP__, RP = t.RP, R = RP.R, gl = R.renderer.getContext(), P = () => RP.G.player.pos, seen = new Set(), bad = new Set(), o = { tex: 0, vec: 0 }; t.start(id); RP._noDraw = false;
          RP.FX.explosion(P().clone().add(new THREE.Vector3(3, 0, 3)), 4); RP.FX.burnAt(P().x + 2, P().y, P().z, 3, 1); t.step(3);
          const shared = { uGrade: R.gradeU.value, uSunMap: RP.SunMap.U.value, tSunNear: RP.SunMap.near.value, tSunFar: RP.SunMap.far.value }, S = [gl.SAMPLER_2D, gl.SAMPLER_3D, gl.SAMPLER_CUBE, gl.SAMPLER_2D_SHADOW, gl.SAMPLER_CUBE_SHADOW, gl.SAMPLER_2D_ARRAY, gl.SAMPLER_2D_ARRAY_SHADOW];
          R.scene.traverse(x => [].concat(x.material || []).forEach(m => {
            const pr = R.renderer.properties.get(m), g = pr.currentProgram && pr.currentProgram.program; if (seen.has(m) || !g) return; seen.add(m); const U = pr.uniforms || m.uniforms || {}, nm = (x.name || x.type) + ' ' + (m.name || m.type); let tx = 0, vc = 0, graded = false;
            for (let i = 0, n = gl.getProgramParameter(g, gl.ACTIVE_UNIFORMS); i < n; i++) { const a = gl.getActiveUniform(g, i), k = a.name.replace(/\[0\]$/, ''); if (S.includes(a.type)) tx += a.size; else vc += a.size * (a.type === gl.FLOAT_MAT4 ? 4 : a.type === gl.FLOAT_MAT3 ? 3 : 1); if (k === 'uGrade') graded = true; if (shared[k] && !(U[k] && U[k].value === shared[k])) bad.add(nm + ': ' + k); }
            if (R.qname === 'low' && m.toneMapped !== false && !graded) bad.add(nm + ' is not graded'); o.tex = Math.max(o.tex, tx); o.vec = Math.max(o.vec, vc);
          })); o.n = seen.size; o.bad = [...bad].slice(0, 6); return o;
        }, id);
        ok(r.n > 40 && !r.bad.length, `${id} on ${q}: every material shares the colours and the shadows`, r); ok(r.tex <= 16 && r.vec <= 224, `${id} on ${q}: within what every graphics chip has`, [r.tex, r.vec]);
      }
      await p.close();
    }
  }
});
