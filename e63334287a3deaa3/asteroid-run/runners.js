/*
 * Asteroid Run's eight runners, as solid figures that really run: Pip, Brick, Vex, Moppet, Twitch, Wisp, Clink and Spool.
 *
 *   const RUN = window.AsteroidRunners(THREE, S, { U })     S: the shape tools, ../chromaflage/shapes.js, U: TILES.U (time)
 *   RUN.wear(ch)                 be this runner (from CHARS). Its shape is made the first time.
 *   RUN.root                     where it stands: feet on the ground at the origin, up is +y, running toward -z. In a scene of its own
 *   RUN.scene                    (drawn after the tunnel, so it never sinks into a wall at a corner)
 *   RUN.pose(dt, p)              once a frame. p: { d how far it has run, ground, vh up speed, vu sideways speed, float, dead, up, bounce }
 *   RUN.hop(), RUN.land(v)       a second jump in the air; landing, and how hard
 *   RUN.tumble(t, spin)          falling away into space
 *   RUN.portrait(ch, renderer, size, back)   a small picture of a runner on a canvas: from the front, for the menu, or from
 *                                behind in a pose (back: 0 and 1 the two running steps, 2 in the air), for the Wardrobe
 *
 * STYLE  Toys you would want to pick up: one clear body shape each, readable from behind as a silhouette in half a second, two
 *        colours (col and col2 from CHARS), a dark outline like the old drawings, and a warm light on the back. That light is the
 *        last spark from the story, which every runner carries: Brick has it in a crack, Twitch is a firefly, Vex burns it.
 *
 * LOOKS ONLY: nothing here is asked where the runner is or what it hits. Each stands as tall and as wide as its old drawing.
 * A figure is one mesh in one draw (and one more for the outline). Its moving pieces are bones worked out here: each point says
 * which one or two bones it follows (`bn`). 0 body, 1 2 feet, 3 4 hands, 5 the top (antenna, magnet), 6 7 whatever else moves.
 */
window.AsteroidRunners = function (THREE, S, E) {
  'use strict';
  const PI = Math.PI, TAU = PI * 2, { sin, cos, abs, max, min, floor, hypot, sign, pow } = Math, { rbox, turn, curve, tube, beam, slab, rand } = S, NB = 8;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), lerp = (a, b, t) => a + (b - a) * t;
  const lin = (h) => { const c = new THREE.Color(h).convertSRGBToLinear(); return [c.r, c.g, c.b]; };
  const mix = (a, b, t) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString();
  const INK = '#171a33', WHITE = '#fbfbff', GOLD = '#c98f35', SPARK = '#ffc65a';

  // ================================================================ the figure's material
  const U = { uT: E.U.uT, uB: { value: [...Array(NB)].map(() => new THREE.Matrix4()) }, uUp: { value: new THREE.Vector3(0, 1, 0) }, uBack: { value: new THREE.Vector3(0, 0, 1) }, uSide: { value: new THREE.Vector3(1, 0, 0) }, uBounce: { value: new THREE.Color(.3, .4, 1) }, uLamp: { value: new THREE.Vector3() }, uDim: { value: 1 }, uW: { value: .011 } };
  const VERT = (out) => `
    attribute vec3 tone,k,bn${out ? ',sn' : ''}; uniform mat4 uB[${NB}]; uniform float uW;
    varying vec3 vC,vK,vN,vW;
    void main(){ mat4 m=uB[int(bn.x+.5)]; if(bn.z>0.)m=m*(1.-bn.z)+uB[int(bn.y+.5)]*bn.z; m=modelMatrix*m;
      vec4 w=m*vec4(position,1.); vN=${out ? 'mat3(m)*sn; float d=length(cameraPosition-w.xyz); w.xyz+=vN*uW*(.6+d*.1);' : 'normalize(mat3(m)*normal);'} vC=tone; vK=k; vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`;
  const FRAG = `
    uniform vec3 uUp,uBack,uSide,uBounce,uLamp; uniform float uT,uDim; varying vec3 vC,vK,vN,vW;
    void main(){ vec3 n=normalize(vN),v=normalize(cameraPosition-vW); float up=dot(n,uUp)*.5+.5,nv=clamp(dot(n,v),0.,1.);
      vec3 key=normalize(uUp*.95+uBack*.7-uSide*.55); float d=dot(n,key); d=clamp(d*.8+.2,0.,1.);
      vec3 l=mix(uBounce*.5+.03,vec3(.42,.46,.58),up)+vec3(1.12,1.05,.95)*d;
      // the glow on its back lights the figure too
      vec3 q=uLamp-vW; float r=dot(q,q); l+=vec3(1.9,1.0,.32)*(.35+.65*clamp(dot(n,normalize(q)),0.,1.))/(1.+r*34.)*.8;
      vec3 c=vC*l*uDim*(1.-.22*vK.z); float g=vK.x; vec3 h=normalize(v+key);
      c+=vec3(1.,.98,.94)*pow(clamp(dot(n,h),0.,1.),10.+150.*g*g)*g*.75*uDim;
      // light from the far end of the tunnel, round the edges; soft and wide on fur and cloud (vK.z)
      float e=pow(1.-nv,mix(3.2,1.7,vK.z)); c+=(mix(uBounce,vec3(1.),.45)*.75+vC*vK.z*.25)*e*(.35+.65*up)*uDim;
      c=mix(c,vC*(.95+.25*nv+.07*sin(uT*9.)),min(1.,vK.y)); c+=vC*max(0.,vK.y-1.);
      c=c*(1.+c*.12)/(1.+c*.62)*1.32; gl_FragColor=vec4(pow(max(c,0.),vec3(.4545)),1.); }`;
  const mat = new THREE.ShaderMaterial({ uniforms: U, vertexShader: VERT(0), fragmentShader: FRAG });
  const inkMat = new THREE.ShaderMaterial({ uniforms: U, vertexShader: VERT(1), fragmentShader: 'void main(){ gl_FragColor=vec4(.035,.04,.12,1.); }', side: THREE.BackSide });

  // ================================================================ making shapes
  let parts = [];
  // o: b the bone, to: a second bone, w(p): how much of it; k how shiny, g how much it glows, f how soft (fur, cloud), ink: false for no outline
  const add = (hex, o, fn) => { const g = S.G(); fn(g); parts.push({ g, c: lin(hex), o: o || {} }); return g; };
  // a ball with radii r. o: nu, nv how finely; bend(p, u): moves a point (u: where on the round ball it was); from, to: only this much of it, from one end (0) to the other (1); ax: 2 when its ends point along z
  function ell(g, c, r, o) {
    o = o || {}; const nu = o.nu || 20, nv = o.nv || 12, a = o.from || 0, b = o.to == null ? 1 : o.to, st = g.n, m = max(2, Math.ceil(nv * (b - a)));
    for (let i = 0; i <= m; i++) { const t = lerp(a, b, i / m) * PI, y = -cos(t), s = sin(t); for (let j = 0; j <= nu; j++) { const e = j / nu * TAU, u = o.ax === 2 ? [cos(e) * s, sin(e) * s, y] : [sin(e) * s, y, cos(e) * s], p = [c[0] + u[0] * r[0], c[1] + u[1] * r[1], c[2] + u[2] * r[2]]; if (o.bend) o.bend(p, u); const l = hypot(u[0] / r[0], u[1] / r[1], u[2] / r[2]) || 1; g.v(p[0], p[1], p[2], u[0] / r[0] / l, u[1] / r[1] / l, u[2] / r[2] / l); } }
    for (let i = 0; i < m; i++) for (let j = 0; j < nu; j++) { const p = st + i * (nu + 1) + j, q = p + nu + 1; g.q(p, p + 1, q + 1, q); }
    if (o.bend) g.soft(st); return g;
  }
  // a rough lump of rock with flat sides
  function lump(g, c, r, seed, sq, n) {
    const R = rand(seed), geo = new THREE.IcosahedronGeometry(1, n == null ? 1 : n), P = geo.attributes.position, seen = new Map();
    for (let t = 0; t < P.count; t += 3) { const q = [0, 1, 2].map((e) => { const x = P.getX(t + e), y = P.getY(t + e), z = P.getZ(t + e), key = [x, y, z].map((v) => v.toFixed(2)).join(); let p = seen.get(key); if (!p) { const k = 1 + (R() - .5) * .2, f = (v) => sign(v) * pow(abs(v), sq || .75) * k; p = [c[0] + f(x) * r[0], c[1] + f(y) * r[1], c[2] + f(z) * r[2]]; seen.set(key, p); } return p; });
      const u = [0, 1, 2].map((e) => q[1][e] - q[0][e]), w = [0, 1, 2].map((e) => q[2][e] - q[0][e]), m = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = hypot(...m) || 1; g.t(...q.map((p) => g.v(p[0], p[1], p[2], m[0] / l, m[1] / l, m[2] / l))); }
    return g;
  }
  const side = (fn) => { fn(-1, 0); fn(1, 1); };
  const alongTo = (a, b) => { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = d[0] * d[0] + d[1] * d[1] + d[2] * d[2] || 1; return (p) => clamp(((p[0] - a[0]) * d[0] + (p[1] - a[1]) * d[1] + (p[2] - a[2]) * d[2]) / l, 0, 1); };
  // a leg or an arm: it hangs between two bones and stretches as they move apart
  const limb = (hex, b0, b1, a, b, r0, r1, o) => { const p = [...Array(6)].map((_, i) => [0, 1, 2].map((e) => lerp(a[e], b[e], i / 5) + (e === 0 ? sin(i / 5 * PI) * (o && o.bow || 0) * sign(a[0]) : 0))); add(hex, Object.assign({ b: b0, to: b1, w: alongTo(a, b), k: .3 }, o || {}), (g) => tube(g, p, 1, 8, { size: (t) => [lerp(r0, r1, t), lerp(r0, r1, t)], caps: 0 })); };
  const shoe = (hex, s, x, r, o) => { o = o || {}; const b = s < 0 ? 1 : 2; add(hex, { b, k: o.k == null ? .5 : o.k }, (g) => ell(g, [x, r[1] * .62, -r[2] * .22], r, { nu: 14, nv: 9, bend: (p) => { if (p[1] < .018) p[1] = .018; } })); if (o.sole !== null) add(o.sole || WHITE, { b, k: .2 }, (g) => ell(g, [x, .022, -r[2] * .22], [r[0] * 1.07, .032, r[2] * 1.06], { nu: 14, nv: 6, bend: (p) => { if (p[1] < 0) p[1] = 0; } })); };
  // an eye on the front: white, a dark middle and a spark of light. n: which way it looks (across, up)
  const eye = (x, y, z, r, b, o) => { o = o || {}; add(o.white || WHITE, { b: b || 0, k: .7 }, (g) => ell(g, [x, y, z], [r, r * (o.tall || 1.1), r * .55], { nu: 14, nv: 9 })); add(INK, { b: b || 0, k: .9, ink: false }, (g) => ell(g, [x * (o.in || .93), y - r * .05, z - r * .36], [r * .56, r * .64, r * .3], { nu: 12, nv: 8 })); add(WHITE, { b: b || 0, k: 1, g: .6, ink: false }, (g) => ell(g, [x * (o.in || .93) - r * .2, y + r * .24, z - r * .62], [r * .19, r * .19, r * .1], { nu: 8, nv: 6 })); };
  const smile = (y, z, w, b, hex) => add(hex || INK, { b: b || 0, k: .3, ink: false }, (g) => tube(g, [...Array(7)].map((_, i) => { const t = i / 6 * 2 - 1; return [t * w, y + t * t * w * .5, z + t * t * w * .22]; }), .009, 6));
  // the lantern with the last spark in it, hanging by its ring from (x, y, z)
  const lantern = (x, y, z, s, b) => {
    const o = { b: b == null ? 6 : b }; lampAt = [x, y - .1 * s, z, o.b];
    add(SPARK, { b: o.b, g: 1.55 }, (g) => turn(g, [[0, -.165], [.043, -.16], [.056, -.14], [.056, -.065], [.04, -.045], [0, -.042]].map((q) => [q[0] * s, q[1] * s]), 12, { x, y, z }));
    add(GOLD, { b: o.b, k: .75 }, (g) => { turn(g, [[0, -.2], [.056, -.2, 1], [.066, -.19], [.066, -.168], [.05, -.158, 1], [0, -.158]].map((q) => [q[0] * s, q[1] * s, q[2]]), 12, { x, y, z }); turn(g, [[.044, -.052], [.066, -.048], [.064, -.034], [.03, -.012], [.012, -.004], [0, -.004]].map((q) => [q[0] * s, q[1] * s]), 12, { x, y, z });
      for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + PI / 4; tube(g, [[x + cos(a) * .061 * s, y - .17 * s, z + sin(a) * .061 * s], [x + cos(a) * .066 * s, y - .105 * s, z + sin(a) * .066 * s], [x + cos(a) * .059 * s, y - .045 * s, z + sin(a) * .059 * s]], .007 * s, 5, { caps: 0 }); }
      tube(g, [...Array(12)].map((_, i) => { const a = i / 12 * TAU; return [x + cos(a) * .024 * s, y + .014 * s + sin(a) * .024 * s, z]; }), .007 * s, 5, { closed: true }); });
  };
  let lampAt = [0, .5, .3, 0];
  // a path over an egg-shaped body: th round from the back (0) to the front (PI), y up; out: how far off its skin
  const skin = (c, r) => (a, y, out) => { const v = clamp((y - c[1]) / r[1], -1, 1), s = Math.sqrt(max(0, 1 - v * v)), k = 1 + (out || 0) / ((r[0] + r[2]) / 2); return [c[0] + sin(a) * s * r[0] * k, y, c[2] + cos(a) * s * r[2] * k]; };

  // ================================================================ the runners. col and col2 are theirs in CHARS
  const MAKE = {
    pip(c, c2) {
      const C = [0, .485, 0], R = [.285, .335, .265], on = skin(C, R), at = (a, y, o) => { const p = on(a, y, o), k = 1 - .1 * (y - C[1]) / R[1]; return [p[0] * k, y, p[2] * k]; };
      add(c, { k: .45 }, (g) => ell(g, C, R, { nu: 26, nv: 18, bend: (p, u) => { const k = 1 - .1 * u[1]; p[0] *= k; p[2] *= k; } }));
      add(mix(c, '#ffffff', .55), { k: .3 }, (g) => ell(g, [0, .43, -.052], [.2, .235, .226], { nu: 20, nv: 14 }));
      for (const [a, y, r] of [[.62, .66, .062], [-.8, .61, .045], [.95, .47, .042], [-.55, .35, .055], [.5, .31, .038]]) add(mix(c, c2, .62), { k: .35, ink: false }, (g) => { const p = at(a, y), st = g.n; ell(g, [0, 0, 0], [r, r, .014], { nu: 12, nv: 6 }); const v = (y - C[1]) / R[1]; g.move(st, { rx: -v * 1.05, order: 'YXZ', ry: 0 }); g.move(st, { ry: a }); g.move(st, { x: p[0], y, z: p[2] }); });
      add(c2, { b: 5, k: .3 }, (g) => tube(g, curve([[0, .8, 0], [.012, .87, .01], [0, .935, .02]], 4), .015, 7)); add('#ff4fa0', { b: 5, k: .8 }, (g) => ell(g, [0, .965, .022], [.058, .058, .058], { nu: 14, nv: 10 }));
      // a harness for the lantern
      side((s) => add(mix(c2, INK, .35), { k: .3 }, (g) => { const p = []; for (let i = 0; i <= 18; i++) { const a = lerp(-.38, PI + .38, i / 18), y = C[1] + sin(a) * R[1] * .885, k = 1 - .1 * sin(a) * .885; p.push([s * .135 * k, y + sin(a) * .008, cos(a) * R[2] * .885 * k + cos(a) * .01]); } tube(g, p, .017, 7, { caps: 0 }); }));
      add(mix(c2, INK, .35), { k: .3 }, (g) => { const p = []; for (let i = 0; i < 28; i++) p.push(at(i / 28 * TAU, .37, .012)); beam(g, p, .012, .045, .004, { closed: true, side: [0, 0, 1] }); });
      add(GOLD, { k: .7 }, (g) => rbox(g, -.035, .585, .25, .035, .625, .33, .01, 1)); lantern(0, .6, .345, 1.25);
      side((s, i) => { limb(mix(c, c2, .35), 0, 3 + i, [s * .25, .5, 0], [s * .335, .375, -.02], .042, .03); add(c2, { b: 3 + i, k: .5 }, (g) => ell(g, [s * .345, .35, -.02], [.055, .058, .055], { nu: 12, nv: 9 })); limb(mix(c, c2, .5), 0, 1 + i, [s * .12, .22, 0], [s * .125, .07, .01], .05, .038); shoe(c2, s, s * .13, [.085, .07, .125]); eye(s * .1, .58, -.235, .082); });
      smile(.44, -.285, .06);
    },
    brick(c, c2) {
      add(c, { k: .08 }, (g) => lump(g, [0, .49, 0], [.27, .315, .215], 5, .62, 1)); add(mix(c, c2, .35), { k: .06 }, (g) => { lump(g, [-.19, .66, .05], [.14, .13, .14], 8, .7); lump(g, [.2, .56, .04], [.12, .17, .15], 3, .7); lump(g, [.05, .27, .08], [.2, .1, .15], 12, .7); });
      // moss on top
      add('#6fae4e', { k: 0, f: .7 }, (g) => { for (const [x, y, z, r] of [[-.05, .79, .02, .13], [.1, .77, -.05, .1], [-.19, .775, .06, .08], [.02, .77, .13, .09]]) ell(g, [x, y, z], [r, .035, r * .9], { nu: 12, nv: 7 }); }); add('#8fcf68', { k: 0, f: .7 }, (g) => { for (const [x, z, h] of [[-.08, .06, .07], [.0, .02, .1], [.07, .08, .06]]) tube(g, curve([[x, .8, z], [x + .01, .8 + h * .6, z + .01], [x + .035, .8 + h, z + .02]], 3), .012, 5, { size: (t) => [1 - t * .8, 1 - t * .8] }); });
      // the spark is in a crack in his back
      lampAt = [0, .5, .3, 0]; const glow = (p, w) => add('#ff9d3c', { g: 1.4 }, (g) => beam(g, p, w, .02, .004, { side: [1, 0, 0], size: (t) => [1 - abs(t - .45) * 1.5, 1] }));
      glow([[-.1, .7, .226], [-.045, .61, .245], [-.075, .54, .25], [.0, .47, .252], [-.02, .4, .25], [.06, .33, .238]], .05); glow([[.0, .48, .25], [.08, .53, .25], [.12, .6, .238]], .036); glow([[-.06, .55, .25], [-.15, .5, .235]], .03);
      add(SPARK, { g: 1.7 }, (g) => lump(g, [-.012, .485, .245], [.058, .07, .028], 4, .9, 0));
      side((s, i) => { limb(c2, 0, 3 + i, [s * .27, .5, 0], [s * .37, .36, -.02], .055, .05, { k: .05 }); add(mix(c, c2, .25), { b: 3 + i, k: .08 }, (g) => lump(g, [s * .385, .33, -.02], [.095, .09, .095], 20 + i, .7)); limb(c2, 0, 1 + i, [s * .14, .24, 0], [s * .15, .1, .01], .075, .065, { k: .05 }); add(mix(c2, INK, .15), { b: 1 + i, k: .08 }, (g) => lump(g, [s * .155, .065, -.025], [.11, .064, .14], 31 + i, .6)); });
      eye(0, .57, -.225, .115, 0, { tall: 1 }); add(mix(c, c2, .6), { k: .05 }, (g) => rbox(g, -.14, .665, -.3, .14, .72, -.17, .02, 1)); smile(.38, -.232, .06);
    },
    vex(c, c2) {
      const C = [0, .5, 0], R = [.2, .375, .195], at = skin(C, R), hi = mix(c, '#ffffff', .5);
      add(c, { k: .8 }, (g) => ell(g, C, R, { nu: 26, nv: 20, bend: (p, u) => { const k = 1 - .16 * max(0, u[1]) + .02 * u[1]; p[0] *= k; p[2] = p[2] * k + .035 * u[1] * u[1] * sign(u[1]); } }));
      side((s) => add(hi, { k: .8 }, (g) => { const p = []; for (let i = 0; i <= 14; i++) { const y = lerp(.2, .78, i / 14), q = at(s * .55, y, .004), v = (y - .5) / .375, k = 1 - .14 * max(0, v); p.push([q[0] * k, y, q[2] * k + .035 * v * v * sign(v)]); } beam(g, p, .035, .012, .004, { side: [1, 0, 0], size: (t) => [sin(t * PI) * .8 + .2, 1] }); }));
      // a swept-back crest, and one more fin down the back
      const fin = (hex, b, pts, t, x, o) => add(hex, Object.assign({ b, k: .7 }, o || {}), (g) => slab(g, curve(pts.map((p) => [p[0], p[1], 0]), 4, true).map((p) => [p[0], p[1]]), { o: [(x || 0) + t / 2, 0, 0], u: [0, 0, -1], v: [0, 1, 0] }, t, t * .4, t * .4));
      fin(c2, 5, [[.11, .79], [.07, .92], [-.02, 1.0], [-.21, 1.05], [-.14, .94], [-.125, .83]], .05); fin(mix(c2, c, .35), 5, [[-.12, .76], [-.18, .84], [-.29, .86], [-.23, .75], [-.19, .62]], .038);
      // her arms are blades
      side((s, i) => add(c2, { b: 3 + i, k: .7 }, (g) => { const st = g.n; slab(g, curve([[-.055, 0], [-.05, -.18], [-.02, -.31], [.03, -.2], [.035, -.02], [-.02, .06]].map((p) => [p[0], p[1], 0]), 3, true).map((p) => [p[0], p[1]]), { o: [.018, 0, 0], u: [0, 0, -1], v: [0, 1, 0] }, .036, .014, .014); g.move(st, { rx: .75, rz: s * .42, x: s * .19, y: .56, z: .02 }); }));
      // the spark is her engine
      add(mix(c2, INK, .4), { k: .7 }, (g) => { const st = g.n; turn(g, [[0, -.07], [.075, -.06], [.085, 0], [.072, .05], [.092, .1, 1], [.078, .1, 1], [.06, .05]], 16); g.move(st, { rx: PI / 2 - .18, y: .42, z: .2 }); }); add(GOLD, { k: .8 }, (g) => { const st = g.n; turn(g, [[.088, .0], [.094, .012], [.088, .024]], 16); g.move(st, { rx: PI / 2 - .18, y: .42, z: .2 }); });
      add(SPARK, { b: 6, g: 1.8 }, (g) => { const st = g.n; turn(g, [[0, .05], [.058, .07], [.06, .11], [.036, .2], [0, .3]], 12); g.move(st, { rx: PI / 2 - .18, y: .42, z: .2 }); }); lampAt = [0, .41, .36, 6];
      side((s, i) => { limb(c2, 0, 1 + i, [s * .09, .2, 0], [s * .1, .1, .01], .045, .034, { k: .6 }); const x = s * .105, b = 1 + i; add(c2, { b, k: .8 }, (g) => ell(g, [x, .1, -.03], [.066, .055, .115], { nu: 14, nv: 9, bend: (p) => { if (p[1] < .062) p[1] = .062; } })); add('#d8fbff', { b, k: 1, g: .25 }, (g) => { rbox(g, x - .009, 0, -.17, x + .009, .045, .12, .006, 1); for (const z of [-.08, .05]) rbox(g, x - .012, .035, z - .014, x + .012, .07, z + .014, .004, 1); }); });
      // racing goggles
      add(INK, { k: .5 }, (g) => { const p = []; for (let i = 0; i < 26; i++) { const a = i / 26 * TAU, q = at(a, .665, .012); p.push([q[0] * .93, .665, q[2] * .93 + .007]); } beam(g, p, .014, .045, .004, { closed: true, side: [0, 0, 1] }); }); side((s) => { add(INK, { k: .5 }, (g) => ell(g, [s * .078, .66, -.165], [.078, .068, .042], { nu: 16, nv: 9 })); eye(s * .076, .66, -.182, .058, 0, { white: '#e9fbff' }); }); smile(.5, -.206, .045);
    },
    moppet(c, c2) {
      const C = [0, .47, 0], pale = mix(c, '#ffffff', .45), deep = mix(c, c2, .38), N = 150; add(deep, { k: 0, f: .6 }, (g) => ell(g, C, [.255, .265, .245], { nu: 20, nv: 14 }));
      // fluff all over: each tuft bends down and back, dark at the root and pale at the tip
      const R = rand(6), tuft = (g, u, len, w) => { const n = 6, m = 4, st = g.n, up = [0, 1, 0]; let a = [u[1] * 0 - u[2], 0, u[0]]; let l = hypot(...a); if (l < .1) a = [1, 0, 0], l = 1; a = a.map((v) => v / l); const b = [u[1] * a[2] - u[2] * a[1], u[2] * a[0] - u[0] * a[2], u[0] * a[1] - u[1] * a[0]], p0 = [C[0] + u[0] * .235, C[1] + u[1] * .245, C[2] + u[2] * .225], tw = R() * 3; for (let i = 0; i <= m; i++) { const t = i / m, r = w * [.85, 1.05, .92, .55, 0][i], d = -.06 * t * t - .02 * t, z = .055 * t * t; for (let j = 0; j <= n; j++) { const e = j / n * TAU + tw, x = cos(e) * r, y = sin(e) * r, q = [0, 1, 2].map((k) => p0[k] + u[k] * len * t + a[k] * x + b[k] * y); q[1] += d; q[2] += z; const nn = [0, 1, 2].map((k) => u[k] * (.9 + t) + (a[k] * cos(e) + b[k] * sin(e)) * .5), h = hypot(...nn); g.v(q[0], q[1], q[2], nn[0] / h, nn[1] / h, nn[2] / h); } } for (let i = 0; i < m; i++) for (let j = 0; j < n; j++) { const p = st + i * (n + 1) + j, q = p + n + 1; g.q(p, p + 1, q + 1, q); } };
      const dirs = []; for (let i = 0; i < N; i++) { const y = 1 - (i + .5) / N * 1.86, r = Math.sqrt(max(0, 1 - y * y)), a = i * 2.39996; const u = [cos(a) * r, y, sin(a) * r]; if (u[2] < -.72 && u[1] < .55 && u[1] > -.5) continue; dirs.push(u); }
      [[mix(c, c2, .14), .1, .07, 0], [c, .125, .062, 1], [mix(c, '#ffffff', .28), .14, .05, 2]].forEach(([hex, len, w, k]) => add(hex, { k: .05, f: .9 }, (g) => dirs.forEach((u, i) => { if (i % 3 === k) tuft(g, u, len + (u[1] > .5 ? .045 : 0), w); })));
      add(mix(c, '#fff2f8', .75), { k: .15, f: .3 }, (g) => ell(g, [0, .47, -.13], [.185, .17, .145], { nu: 20, nv: 12 }));
      // a scarf, with the lantern hanging from the knot
      add(c2, { k: .15 }, (g) => { const p = []; for (let i = 0; i < 28; i++) { const a = i / 28 * TAU; p.push([sin(a) * .29, .315 + .02 * cos(a), cos(a) * .275]); } tube(g, p, .038, 8, { closed: true }); ell(g, [0, .335, .3], [.05, .045, .035], { nu: 10, nv: 8 }); }); side((s) => add(mix(c2, INK, .12), { b: 7, k: .15 }, (g) => { const st = g.n; rbox(g, -.035, -.17, -.012, .035, 0, .012, .01, 1); g.move(st, { rz: s * .4, x: s * .035, y: .325, z: .31 }); })); lantern(0, .475, .395, 1.15);
      add(GOLD, { k: .7 }, (g) => tube(g, [[0, .34, .3], [0, .42, .37], [0, .49, .395]], .008, 5));
      // spring legs
      side((s, i) => { const x = s * .12, w = alongTo([x, .24, 0], [x, .07, 0]); add('#c9cfe6', { b: 0, to: 1 + i, w, k: .9 }, (g) => { const p = []; for (let q = 0; q <= 40; q++) { const t = q / 40, a = t * TAU * 3.5; p.push([x + cos(a) * .042, lerp(.25, .062, t), sin(a) * .042]); } tube(g, p, .011, 6); }); shoe(c2, s, x, [.082, .062, .118]); add(c, { b: 3 + i, k: .05, f: .9 }, (g) => ell(g, [s * .31, .4, -.09], [.062, .058, .062], { nu: 12, nv: 9 })); eye(s * .078, .515, -.256, .06); add('#ff7fbf', { k: .1, ink: false }, (g) => ell(g, [s * .13, .445, -.235], [.03, .019, .014], { nu: 8, nv: 6 })); }); smile(.44, -.278, .038);
      add(c2, { b: 5, k: .1, f: .6 }, (g) => { for (const [x, z, h, d] of [[0, .02, .14, 0], [-.05, 0, .1, -.05], [.05, .01, .1, .05]]) tube(g, curve([[x, .72, z], [x + d * .4, .72 + h * .6, z + .01], [x + d, .72 + h, z + .05]], 3), .03, 6, { size: (t) => [1 - t * .75, 1 - t * .75] }); });
    },
    twitch(c, c2) {
      const C = [0, .37, 0], R = [.27, .22, .31], stripe = mix(c2, INK, .25);
      // a fat little firefly: bands from the nose (-z) back to a tail that glows
      [[0, .3, c], [.3, .4, stripe], [.4, .52, c], [.52, .62, stripe], [.62, .72, c], [.72, .79, stripe]].forEach(([a, b, h]) => add(h, { k: .55 }, (g) => ell(g, C, R, { nu: 24, nv: 30, ax: 2, from: a, to: b }))); add('#ffb52e', { g: .7, k: .6 }, (g) => ell(g, C, R, { nu: 22, nv: 30, ax: 2, from: .79, to: .87 })); add('#ffe07a', { g: 1.3 }, (g) => ell(g, C, R, { nu: 22, nv: 30, ax: 2, from: .87, to: 1 })); lampAt = [0, .37, .33, 0];
      side((s) => { add(stripe, { b: 5, k: .3 }, (g) => tube(g, curve([[s * .1, .53, -.12], [s * .14, .7, -.13], [s * .215, .81, -.06]], 5), .013, 6)); add(c2, { b: 5, k: .8 }, (g) => ell(g, [s * .222, .825, -.05], [.045, .045, .045], { nu: 12, nv: 9 })); });
      // two pairs of wings
      side((s, i) => { for (const [ry, rz, l, w, z] of [[.55, .62, .4, .1, 0], [.95, 1.12, .28, .075, .07]]) add('#e8f8ff', { b: 6 + i, k: 1, g: .3 }, (g) => { const st = g.n, o = []; for (let q = 0; q < 18; q++) { const t = q / 18 * TAU; o.push([sin(t) * w * (.55 + .45 * (-cos(t) * .5 + .5)), l * .5 - cos(t) * l * .5]); } slab(g, o, { o: [0, 0, -.005], u: [1, 0, 0], v: [0, 1, 0] }, .01, .003, .003); g.move(st, { rx: ry * .55, rz: -s * rz, order: 'XYZ' }); g.move(st, { x: s * .05, y: .55, z: .06 + z }); }); });
      side((s, i) => { limb(stripe, 0, 3 + i, [s * .23, .34, -.09], [s * .315, .25, -.13], .024, .02); add(c2, { b: 3 + i, k: .5 }, (g) => ell(g, [s * .325, .235, -.135], [.042, .044, .042], { nu: 10, nv: 8 })); limb(stripe, 0, 1 + i, [s * .11, .2, 0], [s * .12, .07, .01], .03, .024); shoe('#ff5a4a', s, s * .125, [.08, .066, .13]); });
      eye(-.115, .43, -.25, .06); eye(.115, .43, -.25, .06); eye(0, .485, -.262, .06); smile(.34, -.305, .05);
    },
    wisp(c, c2) {
      const pale = mix(c, '#ffffff', .45), o = { k: .04, f: 1 };
      add(c, o, (g) => { ell(g, [0, .4, 0], [.29, .21, .24], { nu: 24, nv: 14, bend: (p, u) => { if (u[1] < -.35) p[1] = lerp(p[1], .245, .6); } }); ell(g, [-.215, .4, .02], [.16, .15, .16], { nu: 18, nv: 12 }); ell(g, [.215, .4, .0], [.165, .155, .165], { nu: 18, nv: 12 }); });
      add(pale, o, (g) => { for (const [x, y, z, r] of [[-.13, .57, .02, .17], [.13, .575, -.02, .175], [0, .67, 0, .185], [.02, .52, .14, .15], [-.17, .47, .13, .12], [.18, .46, .13, .125], [0, .53, -.12, .16]]) ell(g, [x, y, z], [r, r * .95, r], { nu: 18, nv: 12 }); });
      add(WHITE, { b: 5, k: .04, f: 1 }, (g) => tube(g, curve([[.02, .81, 0], [.04, .9, .01], [-.02, .955, .02], [-.075, .91, .02], [-.05, .865, .015]], 5), .034, 8, { size: (t) => [1 - t * .65, 1 - t * .65] }));
      // the spark glows inside, low in the back
      lampAt = [0, .4, .26, 0]; add('#ffcf70', { g: 1.2 }, (g) => { for (const [x, y, z, r] of [[0, .385, .215, .085], [.095, .345, .19, .05], [-.09, .35, .195, .055]]) ell(g, [x, y, z], [r, r * .85, r * .8], { nu: 14, nv: 10 }); });
      side((s, i) => { add(c, { b: 3 + i, k: .04, f: 1 }, (g) => { ell(g, [s * .37, .36, -.03], [.07, .062, .07], { nu: 12, nv: 9 }); ell(g, [s * .345, .39, 0], [.045, .04, .045], { nu: 10, nv: 8 }); });
        // rain-drop feet
        add(c2, { b: 1 + i, k: 1 }, (g) => { const st = g.n; turn(g, [[0, 0], [.04, .006], [.062, .035], [.055, .075], [.026, .125], [0, .165]], 14); g.move(st, { rx: .3, sz: 1.35 }); g.move(st, { x: s * .1, z: -.02 }); }); eye(s * .085, .5, -.262, .06); add('#8fd8f4', { k: .1, ink: false }, (g) => ell(g, [s * .15, .425, -.232], [.032, .02, .02], { nu: 8, nv: 6 })); }); smile(.43, -.272, .036);
    },
    clink(c, c2) {
      const navy = mix(c2, '#5b6fae', .3), steel = '#cfd6ea';
      add(navy, { k: .5 }, (g) => rbox(g, -.235, .19, -.165, .235, .7, .165, .06, 3, { fine: 1 })); add(mix(navy, INK, .35), { k: .4 }, (g) => { rbox(g, -.25, .3, -.18, .25, .335, .18, .012, 1); rbox(g, -.25, .575, -.18, .25, .61, .18, .012, 1); });
      // the panel on his back: vents, rivets and the jar with the spark
      add(c, { k: .6 }, (g) => rbox(g, -.165, .35, .15, .165, .56, .19, .018, 2)); add(mix(c, INK, .55), { k: .2 }, (g) => { for (let i = 0; i < 3; i++) for (const s of [-1, 1]) rbox(g, s * .118 - .032, .41 + i * .037, .185, s * .118 + .032, .425 + i * .037, .194, .003, 1); }); add(steel, { k: .9 }, (g) => { for (const x of [-.145, .145]) for (const y of [.37, .54]) ell(g, [x, y, .19], [.011, .011, .008], { nu: 8, nv: 6 }); for (const x of [-.21, .21]) for (const y of [.235, .655]) ell(g, [x, y, .163], [.013, .013, .008], { nu: 8, nv: 6 }); });
      lantern(0, .55, .25, 1.15, 0); add(GOLD, { k: .7 }, (g) => { rbox(g, -.06, .325, .185, .06, .35, .31, .008, 1); rbox(g, -.02, .54, .185, .02, .565, .27, .006, 1); });
      // a horseshoe magnet for a head, ends up
      const arc = []; arc.push([-.165, .97, 0]); for (let i = 0; i <= 14; i++) { const a = PI + i / 14 * PI; arc.push([cos(a) * .165, .885 + sin(a) * .165, 0]); } arc.push([.165, .97, 0]); add(c, { b: 5, k: .8 }, (g) => beam(g, arc, .1, .11, .02, { side: [0, 0, 1] })); side((s) => add(steel, { b: 5, k: .95 }, (g) => rbox(g, s * .165 - .053, .965, -.058, s * .165 + .053, 1.06, .058, .014, 1))); add(mix(navy, INK, .4), { b: 5, k: .5 }, (g) => turn(g, [[.0, .68], [.09, .68, 1], [.09, .7], [.06, .73], [0, .73]], 14));
      add('#7feaff', { b: 7, g: 1.2 }, (g) => { for (const r of [.05, .085]) tube(g, [...Array(9)].map((_, i) => { const a = i / 8 * PI; return [cos(a) * (.165 + r * .3), 1.08 + sin(a) * r, 0]; }), .007, 5, { size: (t) => { const k = .3 + sin(t * PI); return [k, k]; } }); });
      side((s, i) => { limb(steel, 0, 3 + i, [s * .23, .52, 0], [s * .325, .4, -.03], .03, .026, { k: .9 }); add(mix(navy, INK, .2), { k: .6 }, (g) => ell(g, [s * .238, .52, 0], [.045, .055, .055], { nu: 12, nv: 9 })); add(c, { b: 3 + i, k: .7 }, (g) => { const st = g.n; beam(g, [...Array(9)].map((_, q) => { const a = PI * 1.25 - q / 8 * PI * 1.5 - PI / 2 + PI * .25; return [sin(a) * .046, -cos(a) * .046, 0]; }), .026, .04, .008, { side: [0, 0, 1] }); g.move(st, { x: s * .335, y: .36, z: -.035 }); }); limb(steel, 0, 1 + i, [s * .125, .2, 0], [s * .13, .08, .01], .036, .032, { k: .9 }); shoe(c, s, s * .135, [.09, .07, .125], { sole: '#3b4266' }); });
      add('#141a33', { k: .9 }, (g) => rbox(g, -.18, .38, -.185, .18, .62, -.15, .03, 2)); side((s) => { add('#7feaff', { g: 1.1 }, (g) => ell(g, [s * .075, .525, -.186], [.036, .05, .01], { nu: 12, nv: 8 })); }); smile(.44, -.192, .05, 0, '#7feaff');
    },
    spool(c, c2) {
      const wood = c2, edge = mix(c2, '#ffffff', .22), disc = (y0, y1) => add(wood, { k: .5 }, (g) => turn(g, [[0, y0], [.265, y0], [.292, y0 + .012], [.298, (y0 + y1) / 2], [.292, y1 - .012], [.265, y1], [.0, y1]], 30));
      disc(.2, .272); disc(.715, .79); add(edge, { k: .5 }, (g) => { for (const y of [.236, .752]) turn(g, [[.293, y - .008], [.303, y], [.293, y + .008]], 30); }); add(INK, { k: .2 }, (g) => turn(g, [[.0, .794], [.055, .794, 1], [.06, .788]], 16)); add(edge, { k: .4 }, (g) => turn(g, [[.06, .788], [.066, .797], [.085, .797], [.09, .788]], 18));
      // the thread, wound round and round
      const wind = []; for (let i = 0; i <= 13; i++) { const y = .272 + i * .0341; wind.push([.192 + .012 * sin(i * 1.7), y, 0]); if (i < 13) wind.push([.226 + .01 * sin(i * 1.7), y + .017]); } [[c, 0], [mix(c, c2, .3), 1]].forEach(([h, k]) => add(h, { k: .3, f: .25 }, (g) => { for (let i = k; i < 13; i += 2) turn(g, [wind[i * 2], [wind[i * 2 + 1][0] - .006, wind[i * 2 + 1][1] - .009], wind[i * 2 + 1], [wind[i * 2 + 1][0] - .006, wind[i * 2 + 1][1] + .009], wind[i * 2 + 2]], 26); }));
      // a needle stuck through it, and the loose end trailing behind
      add('#dfe6f5', { b: 5, k: 1 }, (g) => { tube(g, [[.3, .33, .2], [.0, .66, .235], [-.27, .955, .235]], .013, 7, { size: (t) => [min(1, t * 4 + .1), min(1, t * 4 + .1)] }); const p = []; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; p.push([-.295 + cos(a + .8) * .022 * (1 + .9 * abs(cos(a))), .985 + sin(a + .8) * .022 * (1 + .9 * abs(cos(a))), .235]); } tube(g, p, .009, 6, { closed: true }); });
      add('#a8ffe6', { b: 0, to: 7, w: (p) => clamp((p[2] - .2) / .4, 0, 1), g: .85 }, (g) => tube(g, curve([[.2, .33, .1], [.24, .3, .24], [.17, .24, .36], [.24, .2, .48], [.2, .19, .62]], 6), .013, 6)); lantern(0, .575, .315, 1.15); add(GOLD, { k: .7 }, (g) => rbox(g, -.02, .57, .2, .02, .6, .325, .006, 1));
      side((s, i) => { limb(c, 0, 3 + i, [s * .2, .52, 0], [s * .35, .39, -.02], .026, .024, { bow: .03 }); add(c2, { b: 3 + i, k: .3 }, (g) => { ell(g, [s * .362, .365, -.02], [.055, .06, .052], { nu: 12, nv: 9 }); ell(g, [s * .335, .385, -.055], [.022, .03, .022], { nu: 8, nv: 6 }); }); limb(c, 0, 1 + i, [s * .13, .21, 0], [s * .135, .07, .01], .034, .03); shoe(c2, s, s * .14, [.088, .07, .125]); eye(s * .085, .545, -.205, .068); }); smile(.42, -.236, .05);
    }
  };

  // ---- a list of parts becomes one mesh
  function build(ch) {
    parts = []; lampAt = [0, .5, .3, 0]; const h = (n) => '#' + n.toString(16).padStart(6, '0'); (MAKE[ch.id] || MAKE.pip)(h(ch.col), h(ch.col2));
    let n = 0, m = 0; for (const p of parts) { n += p.g.n; m += p.g.I.length; }
    const P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Float32Array(n * 3), K = new Float32Array(n * 3), B = new Float32Array(n * 3), I = new Uint16Array(m), Q = new Float32Array(n * 3); let v = 0, i = 0;
    for (const { g, c, o } of parts) {
      P.set(g.P, v * 3); N.set(g.N, v * 3); const sum = new Map(), key = (q) => ((g.P[q * 3] * 5e3) | 0) + ',' + ((g.P[q * 3 + 1] * 5e3) | 0) + ',' + ((g.P[q * 3 + 2] * 5e3) | 0);
      for (let q = 0; q < g.n; q++) { const k = key(q), s = sum.get(k) || [0, 0, 0]; for (let e = 0; e < 3; e++) s[e] += g.N[q * 3 + e]; sum.set(k, s); }
      for (let q = 0; q < g.n; q++) { const e = (v + q) * 3, p = [g.P[q * 3], g.P[q * 3 + 1], g.P[q * 3 + 2]], s = sum.get(key(q)), l = hypot(...s) || 1; C.set(c, e); K[e] = o.k == null ? .35 : o.k; K[e + 1] = o.g || 0; K[e + 2] = o.f || 0; B[e] = o.b || 0; B[e + 1] = o.to || 0; B[e + 2] = o.w ? o.w(p) : 0; if (o.ink !== false && !(o.g > .8)) { Q[e] = s[0] / l; Q[e + 1] = s[1] / l; Q[e + 2] = s[2] / l; } }
      for (let q = 0; q < g.I.length; q++) I[i + q] = g.I[q] + v; v += g.n; i += g.I.length;
    }
    const geo = new THREE.BufferGeometry(), at = (k, a) => geo.setAttribute(k, new THREE.BufferAttribute(a, 3)); at('position', P); at('normal', N); at('tone', C); at('k', K); at('bn', B); at('sn', Q); geo.setIndex(new THREE.BufferAttribute(I, 1));
    const fig = new THREE.Group(), a = new THREE.Mesh(geo, mat), b = new THREE.Mesh(geo, inkMat); a.frustumCulled = b.frustumCulled = false; fig.add(a, b); fig.lamp = lampAt; fig.tris = m / 3; return fig;
  }
  const scene = new THREE.Scene(), root = new THREE.Group(), body = new THREE.Group(); scene.add(root); root.add(body);
  // the light round the spark
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ uniforms: { uT: U.uT, uK: { value: 1 } }, vertexShader: 'varying vec2 q; void main(){ q=position.xy*2.; vec4 c=modelViewMatrix*vec4(0.,0.,0.,1.); c.xy+=position.xy*length(modelMatrix[0].xyz); c.z+=.12; gl_Position=projectionMatrix*c; }', fragmentShader: 'uniform float uT,uK; varying vec2 q; void main(){ float a=max(0.,1.-length(q)); gl_FragColor=vec4(vec3(1.,.62,.22)*a*a*uK*(.62+.06*sin(uT*9.)+.04*sin(uT*23.)),1.); }', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); halo.renderOrder = 2; body.add(halo);
  const figs = {}, figure = (ch) => figs[ch.id] || (figs[ch.id] = build(ch)); let fig = null, who = null;

  // ================================================================ moving them
  const B = U.uB.value, m1 = new THREE.Matrix4(), e1 = new THREE.Euler(), q1 = new THREE.Quaternion(), p1 = new THREE.Vector3(), s1 = new THREE.Vector3();
  // bone i: turned and moved about a point (x, y, z); on: the bone it rides on
  function bone(i, x, y, z, dx, dy, dz, rx, ry, rz, on, sx, sy, sz) { sx = sx || 1; sy = sy || sx; sz = sz || sx; const m = B[i]; m.compose(p1.set(x + dx, y + dy, z + dz), q1.setFromEuler(e1.set(rx, ry, rz)), s1.set(sx, sy, sz)); m1.makeTranslation(-x, -y, -z); m.multiply(m1); if (on != null) m.premultiply(B[on]); }
  const WAY = { pip: { st: .2, lift: .13 }, brick: { st: .17, lift: .11, heavy: 1 }, vex: { st: .26, lift: .07, lean: .24 }, moppet: { st: .17, lift: .15, bob: .07 }, twitch: { st: .17, lift: .12, fast: 1 }, wisp: { st: .11, lift: .06, bob: .035, hover: .03 }, clink: { st: .18, lift: .13 }, spool: { st: .18, lift: .13 } };
  const P0 = { air: 0, sq: 0, sv: 0, roll: 0, flip: 0, lag: 0, lagv: 0, sway: 0, swayv: 0, wing: 0 };
  function still() { Object.assign(P0, { air: 0, sq: 0, sv: 0, roll: 0, flip: 0, lag: 0, lagv: 0, sway: 0, swayv: 0 }); }
  function pose(dt, p) {
    if (!fig) return; const w = WAY[who.id] || WAY.pip, ph = p.d / 2.2 * TAU * (w.fast ? 1.25 : 1), s = P0, t = U.uT.value, h = min(.05, dt);
    s.air += ((p.ground ? 0 : 1) - s.air) * min(1, h * 16); const air = s.air, run = 1 - air, vh = p.vh || 0, roll = clamp((p.vu || 0) * -.035, -.32, .32); s.roll += (roll - s.roll) * min(1, h * 18);
    // a squash when it lands, that springs back; loose things trail behind
    s.sv += (-s.sq * 420 - s.sv * 21) * h; s.sq += s.sv * h; const ay = clamp(-vh * .06, -.6, .6) * air + sin(ph * 2) * .16 * run; s.lagv += ((ay - s.lag) * 160 - s.lagv * 13) * h; s.lag += s.lagv * h; s.swayv += ((clamp((p.vu || 0) * .06, -.6, .6) - s.sway) * 130 - s.swayv * 11) * h; s.sway += s.swayv * h;
    if (s.flip > 0) s.flip = max(0, s.flip - h * 3.1);
    const bob = (w.bob || .045) * abs(sin(ph)) * run + (w.hover ? sin(t * 5) * w.hover * .5 + w.hover : 0), sy = 1 + s.sq + clamp(vh * .012, -.08, .12) * air - .035 * abs(cos(ph)) * run, sx = 1 / Math.sqrt(sy), lean = (w.lean || .13) * run + clamp(vh * -.02, -.2, .16) * air;
    bone(0, 0, .2, 0, 0, bob, 0, -lean, sin(ph) * .1 * run, s.roll * .8 + (w.heavy ? sin(ph) * .06 * run : 0), null, sx, sy, sx);
    for (let i = 0; i < 2; i++) {
      const q = ph + i * PI, c = cos(q), z = -sin(q) * w.st, up = max(0, c) * w.lift, x = (i ? 1 : -1) * .13, f = p.float ? 1 : 0;
      // on the ground a foot goes back flat and comes forward lifted; in the air one leg leads and one trails
      const az = (i ? .15 : -.12) * (vh > 0 ? 1 : .55), ay2 = (i ? .07 : .11) + (vh > 0 ? .02 : -.03) + bob;
      bone(1 + i, x, .05, 0, s.roll * -.12, lerp(up, ay2, air), lerp(z, az, air), lerp((z > 0 ? -.95 * z / w.st * max(0, c) - .12 * z / w.st : -.45 * z / w.st * max(0, c)), i ? -.75 : -.2, air), 0, 0);
      const hz = sin(q) * w.st * .75, k = i ? 1 : -1; bone(3 + i, k * .3, .42, 0, k * (.03 * air + .05 * f), lerp(.03 + abs(hz) * .3, vh > 0 ? .15 : .1, air) + f * .05 * sin(t * 14), lerp(hz, -.03, air), lerp(-hz * 1.6, -.4, air), 0, k * lerp(0, .5 + f * .3, air), 0);
    }
    const id = who.id; bone(5, 0, id === 'clink' ? .7 : .8, 0, 0, 0, 0, s.lag * 1.1, 0, -s.sway * .8, 0); bone(6, 0, .6, .33, 0, 0, 0, clamp(-s.lag * 1.2 + .1 * run, -.7, .7), 0, -s.sway * 1.1, 0); bone(7, 0, .33, .3, 0, 0, 0, clamp(s.lag * 1.3, -.8, .8), s.sway * .8, 0, 0);
    if (id === 'twitch') { s.wing += h * (air > .4 ? 62 : 26); const f = sin(s.wing) * (air > .4 ? .55 : .2) + (air > .4 ? .1 : .28); bone(6, -.05, .55, .08, 0, 0, 0, 0, -f * .5, f, 0); bone(7, .05, .55, .08, 0, 0, 0, 0, f * .5, -f, 0); }
    if (id === 'vex') { const f = .85 + .2 * sin(t * 40) + (p.fast ? .5 : 0); bone(6, 0, .42, .24, 0, 0, 0, 0, 0, 0, 0, 1, 1, f); }
    if (id === 'clink') { const f = p.pull ? 1 + .25 * sin(t * 18) : .001; bone(7, 0, 1.08, 0, 0, 0, 0, s.lag, 0, -s.sway * .8, 0, f); }
    if (id === 'wisp') bone(5, 0, .78, 0, 0, 0, 0, s.lag * 1.4, 0, -s.sway, 0);
    body.rotation.y = body.rotation.z = 0; body.position.x = 0; body.rotation.x = s.flip > 0 ? -TAU * (1 - (1 - s.flip) * (1 - s.flip) * (3 - 2 * (1 - s.flip))) : 0; body.position.y = s.flip > 0 ? .45 * (1 - cos(body.rotation.x)) : 0; if (s.flip > 0) body.position.z = .45 * sin(-body.rotation.x); else body.position.z = 0;
    lampPlace(1);
  }
  function lampPlace(k) { const L = fig.lamp; halo.position.set(L[0], L[1], L[2]).applyMatrix4(B[L[3]]); halo.scale.setScalar(.62); halo.material.uniforms.uK.value = k; root.updateMatrixWorld(true); U.uLamp.value.setFromMatrixPosition(halo.matrixWorld); }

  // ================================================================ small pictures
  let shot = null;
  function portrait(ch, renderer, out, back) {
    const size = out * 2;   // drawn twice as big, then made smaller, so its edges are smooth
    if (shot && shot.rt.width !== size) shot.rt.setSize(size, size); if (!shot) { shot = { rt: new THREE.WebGLRenderTarget(size, size), cam: new THREE.PerspectiveCamera(24, 1, .1, 20), sc: new THREE.Scene() }; shot.sc.add(shot.holder = new THREE.Group()); }
    const was = { fig, who }, keep = [U.uUp, U.uBack, U.uSide].map((u) => u.value.clone()), bn = U.uBounce.value.clone(), lamp = U.uLamp.value.clone(), dim = U.uDim.value, w0 = U.uW.value, s = Object.assign({}, P0), bt = [body.rotation.x, body.position.y, body.position.z];
    const f = figure(ch); fig = f; who = ch; still(); const old = B.map((m) => m.clone()); const b0 = back != null; pose(back === 2 ? .05 : 0, back === 2 ? { d: 0, ground: 0, vh: 2 } : { d: back === 1 ? 1.65 : back === 0 ? .55 : .28, ground: 1 }); if (back === 2) { P0.air = 1; pose(0, { d: 0, ground: 0, vh: 2 }); }
    // seen from the front, a little to one side
    U.uUp.value.set(0, 1, 0); U.uBack.value.set(b0 ? 0 : -.35, .1, b0 ? 1 : -1).normalize(); U.uSide.value.set(b0 ? 1 : -1, 0, 0); U.uBounce.value.setRGB(.32, .36, .8); U.uLamp.value.set(0, .5, .6); U.uDim.value = 1; U.uW.value = .015;
    const home = f.parent; shot.holder.add(f); f.updateMatrixWorld(true); const c = shot.cam; c.fov = b0 ? Math.atan(.54 / 9) * 360 / PI : 22; c.updateProjectionMatrix(); if (b0) c.position.set(0, .54, 9); else c.position.set(-.95, .84, -2.75); c.up.set(0, 1, 0); c.lookAt(0, b0 ? .54 : .52, 0); c.updateMatrixWorld(true);
    const target = renderer.getRenderTarget(), auto = renderer.autoClear, cc = new THREE.Color(), ca = renderer.getClearAlpha(); renderer.getClearColor(cc); renderer.setClearColor(0, 0); renderer.setRenderTarget(shot.rt); renderer.autoClear = true; renderer.render(shot.sc, c);
    const px = new Uint8Array(size * size * 4); renderer.readRenderTargetPixels(shot.rt, 0, 0, size, size, px); renderer.setRenderTarget(target); renderer.setClearColor(cc, ca); renderer.autoClear = auto;
    let can = document.createElement('canvas'); can.width = can.height = size; let g = can.getContext('2d'); const im = g.createImageData(size, size); for (let y = 0; y < size; y++) im.data.set(px.subarray((size - 1 - y) * size * 4, (size - y) * size * 4), y * size * 4); g.putImageData(im, 0, 0); { const c = document.createElement('canvas'); c.width = c.height = out; g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(can, 0, 0, out, out); can = c; }
    shot.holder.remove(f); if (home) home.add(f); fig = was.fig; who = was.who; old.forEach((m, i) => B[i].copy(m)); [U.uUp, U.uBack, U.uSide].forEach((u, i) => u.value.copy(keep[i])); U.uBounce.value.copy(bn); U.uLamp.value.copy(lamp); U.uDim.value = dim; U.uW.value = w0; Object.assign(P0, s); body.rotation.x = bt[0]; body.position.y = bt[1]; body.position.z = bt[2]; if (fig) lampPlace(1);
    return can;
  }
  return {
    scene, root, body, U, halo, pose, still, portrait, get fig() { return fig; }, figure,
    wear(ch) { const f = figure(ch); if (fig && fig !== f) body.remove(fig); fig = f; who = ch; body.add(f); still(); },
    tumble(t, spin) { body.rotation.set(-spin * t * 1.3, 0, spin * t * .8); const c = p1.set(0, .5, 0).applyEuler(body.rotation); body.position.set(-c.x, .5 - c.y, -c.z); },
    hop() { P0.flip = 1; }, land(v) { P0.sv -= clamp(v, 1.2, 9) * .42; },
    // which way the figure's light comes from, and the colour the tunnel throws back on it
    light(up, colour, dark) { U.uUp.value.copy(up); U.uBack.value.set(0, 0, 1); U.uSide.value.crossVectors(up, U.uBack.value).normalize(); const c = colour; U.uBounce.value.setRGB(pow(c.r, 2.2), pow(c.g, 2.2), pow(c.b, 2.2)).multiplyScalar(dark ? .35 : 1); U.uDim.value += ((dark ? .72 : 1) - U.uDim.value) * .1; }
  };
};
