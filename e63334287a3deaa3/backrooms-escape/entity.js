/* Backrooms Escape: the entity. A starved thing 2.8 m tall that stoops under the ceiling, grown rather than built: make.js
   lists its soft shapes and works out the skin round them (in a worker, a few seconds on a phone); here are its bones, what
   the skin is made of, and the parts that are simple enough to make at once. The body is skinned to bones that index.html
   turns (the names and pivots are the old ones: legs at the hip, `upper` leaning from the hip, arms, neck, head, jaw), plus
   knees, elbows, wrists and ankles.
   It is black, and wet, so far off it is a silhouette; only the face is grey, and that fades to black at its edges.
   BE.entity() -> { root, bones, face (lights it up: 0 to 1), body, wear(part, skin), whole, ghost() } */
(function () {
'use strict';
const T = window.THREE, BE = window.BE;
const MK = window.BRMAKE, mix = (a, b, t) => a + (b - a) * t;
// a skin from make.js (or `MK.join`) as a three.js shape
BE.skin = (s) => {
  const g = new T.BufferGeometry(); for (const [n, k, w] of [['position', 'pos', 3], ['normal', 'nrm', 3], ['color', 'col', 3], ['aM', 'mat', 3], ['skinIndex', 'si', 4], ['skinWeight', 'sw', 4]]) if (s[k]) g.setAttribute(n, new T.BufferAttribute(s[k], w));
  g.setIndex(new T.BufferAttribute(s.ix, 1)); g.computeBoundingSphere(); return g;
};
BE.noSkin = () => { // stands in until the real skin is there (with normals, or three.js builds a second shader when they come)
  const g = new T.BufferGeometry(); for (const [n, k] of [['position', 3], ['normal', 3], ['skinIndex', 4], ['skinWeight', 4]]) g.setAttribute(n, new T.Float32BufferAttribute(new Float32Array(3 * k), k)); return g; };

// ---------- its skin ----------
const VERT = `attribute vec3 aM;varying vec3 vP,vN,vR,vO,vC,vM;
#include <common>
#include <skinning_pars_vertex>
void main(){
#include <skinbase_vertex>
vec3 objectNormal=normal;vec3 transformed=position;vR=position;vO=normal;vC=color;vM=aM;
#include <skinnormal_vertex>
#include <skinning_vertex>
vec4 w=modelMatrix*vec4(transformed,1.);vP=w.xyz;vN=mat3(modelMatrix)*objectNormal;gl_Position=projectionMatrix*viewMatrix*w;}`;
const FRAG = `varying vec3 vP,vN,vR,vO,vC,vM;uniform float uLit;
vec2 grain(vec2 u){return texture2D(tNoise,u).rb*.65+texture2D(tNoise,u*2.7+.4).ga*.35;}
void main(){vec3 n=normalize(vN),v=normalize(uEye-vP),b=abs(normalize(vO));b=b*b*b;b/=b.x+b.y+b.z;vec3 c=vC;float ro=vM.x;
vec2 g=grain(vR.zy*vec2(3.4,2.1))*b.x+grain(vR.xz*3.1)*b.y+grain(vR.xy*vec2(3.4,2.1))*b.z;
c*=.62+.76*g.x;ro=clamp(ro+(g.y-.5)*.34,.12,1.);
#ifdef FINE
vec3 q=vec3(dFdx(g.x),dFdy(g.x),0.);vec3 dx=dFdx(vP),dy=dFdy(vP),r1=cross(dy,n),r2=cross(n,dx);float de=dot(dx,r1);vec3 gr=sign(de)*(q.x*r1+q.y*r2);n=normalize(abs(de)*n-gr*.011);
#endif
vec3 d,s;lightAt(vP,n,v,ro,d,s);
gl_FragColor=vec4(show(c*(d+uLit*(.35+.65*max(dot(n,v),0.)))+s*(.42+uLit)+c*vM.z,vP),1.);}`;

BE.entity = function () {
  const { HIP, MOUTH, EY } = MK, root = new T.Group(), bones = [], B = {};
  for (const [name, on, x, y, z] of MK.BONES) { const b = new T.Bone(); b.position.set(x, y, z); (B[on] || root).add(b); b.name = name; B[name] = b; bones.push(b); }
  // the shapes are laid out standing straight with the arms held away from the body
  for (const n in MK.OUT) B[n].rotation.z = MK.OUT[n]; root.updateMatrixWorld(true); const head = B.head;
  const face = { value: 0 }, skin = BE.mat(FRAG, { vert: VERT, u: { uLit: face }, more: { vertexColors: true } }), none = BE.noSkin;
  const body = new T.SkinnedMesh(none(), skin); root.add(body); body.bind(new T.Skeleton(bones), new T.Matrix4()); body.frustumCulled = false; body.layers.enable(1); body.boundingSphere = new T.Sphere(new T.Vector3(0, HIP, 0), 1.7); // (given, or three.js bends every point to find it)
  const jaw = new T.Bone(); jaw.position.set(0, MOUTH, 0.065); head.add(jaw);
  const headM = new T.Mesh(none(), skin); head.add(headM); const jawM = new T.Mesh(none(), skin); jaw.add(jawM); headM.layers.enable(1); jawM.layers.enable(1);
  // strings of skin across the torn corners of the mouth: one end on the skull, one on the jaw, so they stretch as it opens
  { const q = { pos: [], nrm: [], col: [], mat: [], si: [], sw: [], ix: [] }, r = BE.rng(19); for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const z = 0.03 - i * 0.017 + r() * 0.006, a = [s * (0.066 - i * 0.0035), MOUTH + 0.018 + r() * 0.01, z], b = [s * (0.066 - i * 0.004), MOUTH - 0.03, z - 0.004 + r() * 0.01], w = 0.0022 + r() * 0.003, base = q.pos.length / 3, n = 7; for (let j = 0; j < n; j++) { const t = j / (n - 1), th = w * (0.35 + 1.5 * Math.pow(Math.abs(t - 0.5) * 2, 2)); for (let k = 0; k < 5; k++) { const an = k / 5 * 6.2832; q.pos.push(mix(a[0], b[0], t) + Math.cos(an) * th, mix(a[1], b[1], t), mix(a[2], b[2], t) + Math.sin(an) * th * 1.6); q.nrm.push(Math.cos(an), 0, Math.sin(an)); q.col.push(0.032, 0.0115, 0.009); q.mat.push(0.22, 0, 0); q.si.push(0, 1, 0, 0); q.sw.push(1 - t, t, 0, 0); } if (j) for (let k = 0; k < 5; k++) { const x = base + (j - 1) * 5 + k, y = base + (j - 1) * 5 + (k + 1) % 5; q.ix.push(x, x + 5, y, y, x + 5, y + 5); } } }
    { const n = 17, h = 5, b = q.pos.length / 3; for (let i = 0; i < n; i++) for (let j = 0; j < h; j++) { const a = (i / (n - 1) - 0.5) * 3.7, t = j / (h - 1), w = 0.060 - 0.022 * t * t, x = Math.sin(a) * w, z = 0.012 - 0.012 * t * t + Math.cos(a) * (0.055 - 0.02 * t * t); q.pos.push(x, MOUTH + 0.028 - t * 0.078, z); q.nrm.push(-Math.sin(a), 0, -Math.cos(a)); q.col.push(0.010, 0.0032, 0.003); q.mat.push(0.3, 0, 0); q.si.push(0, 1, 0, 0); q.sw.push(1 - t, t, 0, 0); if (i && j) { const x1 = b + i * h + j, x0 = x1 - h; q.ix.push(x0 - 1, x0, x1, x0 - 1, x1, x1 - 1, x0 - 1, x1, x0, x0 - 1, x1 - 1, x1); } } }
    root.updateMatrixWorld(true); const m = new T.SkinnedMesh(BE.skin(MK.join([q])), skin); head.add(m); m.updateMatrixWorld(true); m.bind(new T.Skeleton([head, jaw]), m.matrixWorld); m.frustumCulled = false; }
  // the eyes are made in index.html (they glow a little in the dark, so they stay outside the light)
  B.armL.rotation.z = B.armR.rotation.z = 0;
  const parts = { head: headM, jaw: jawM, body };
  return { root, bones: B, jaw, body, whole: false,
    // one of its three skins is ready (head, jaw or body)
    wear(j, s) { const m = parts[j]; if (!m) return; m.geometry.dispose(); m.geometry = BE.skin(s); delete parts[j]; this.whole = !Object.keys(parts).length; },
    headMesh: headM, jawMesh: jawM, skin, face, EY,
    // its outline in the pose it is in now, black but for a faint grin: for the thing you glimpse down a corridor
    ghost() {
      root.updateMatrixWorld(true); const g = new T.BufferGeometry(), inv = root.matrixWorld.clone().invert(), all = []; let n = 0, k = 0; root.traverse((m) => { if (m.isMesh && m.material === skin) { all.push(m); n += m.geometry.attributes.position.count; k += m.geometry.index.count; } });
      const pos = new Float32Array(n * 3), col = new Float32Array(n * 3), ix = new (n > 65535 ? Uint32Array : Uint16Array)(k), M = new T.Matrix4(); let b = 0, q = 0;
      for (const m of all) {
        const A = m.geometry.attributes, P = A.position.array, G = A.aM.array, I = m.geometry.index.array, c = A.position.count, si = m.isSkinnedMesh && A.skinIndex.array, sw = m.isSkinnedMesh && A.skinWeight.array;
        // where each bone puts a point, straight into the outline's own space
        const E = (m.isSkinnedMesh ? m.skeleton.bones.map((o, i) => M.multiplyMatrices(inv, m.matrixWorld).multiply(m.bindMatrixInverse).multiply(o.matrixWorld).multiply(m.skeleton.boneInverses[i]).multiply(m.bindMatrix).toArray()) : [M.multiplyMatrices(inv, m.matrixWorld).toArray()]);
        for (let i = 0; i < c; i++) {
          const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], o = (b + i) * 3;
          for (let j = 0; j < (si ? 4 : 1); j++) { const w = si ? sw[i * 4 + j] : 1; if (!w) continue; const e = E[si ? si[i * 4 + j] : 0]; pos[o] += w * (e[0] * x + e[4] * y + e[8] * z + e[12]); pos[o + 1] += w * (e[1] * x + e[5] * y + e[9] * z + e[13]); pos[o + 2] += w * (e[2] * x + e[6] * y + e[10] * z + e[14]); }
          if (Math.abs(G[i * 3] - 0.24) < 1e-4) { col[o] = 0.29; col[o + 1] = 0.27; col[o + 2] = 0.21; }
        }
        for (let i = 0; i < I.length; i++) ix[q++] = I[i] + b; b += c;
      }
      g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('color', new T.BufferAttribute(col, 3)); g.setIndex(new T.BufferAttribute(ix, 1)); g.computeBoundingSphere(); return g;
    } };
};
})();
