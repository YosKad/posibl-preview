// Every piece is modelled here from code. Units: a ring's radius is about 1 (roughly 9 mm).
// Gems are convex solids described by their facet planes; the shader follows light inside them, facet by facet.
import * as THREE from 'three';
import {METALS, GEMS} from './catalog.js';
import {ConvexGeometry} from 'three/addons/geometries/ConvexGeometry.js';
const {PI, sin, cos, abs, max, min, pow, sqrt} = Math, TAU = PI * 2, V = (x, y, z) => new THREE.Vector3(x, y, z);
const rad = d => d * PI / 180;

/* ---------- light ---------- */
export function studio(renderer) {
  const make = dark => {
    const s = new THREE.Scene();
    s.add(new THREE.Mesh(new THREE.SphereGeometry(20, 48, 32), new THREE.ShaderMaterial({side: THREE.BackSide, uniforms: {k: {value: dark}},
      vertexShader: 'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec3 p;uniform float k;void main(){float y=p.y*.5+.5;vec3 c=mix(vec3(.07,.055,.05),vec3(.50,.56,.62),smoothstep(.2,.85,y));c*=mix(1.,.45+.55*step(.0,sin(p.x*9.+p.y*7.)*sin(p.z*8.-p.y*5.)),k);gl_FragColor=vec4(c*mix(1.,.62,k),1.);}`})));
    const box = (x, y, z, w, h, i, c = 0xffffff) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({color: new THREE.Color(c).multiplyScalar(i), side: THREE.DoubleSide})); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
    box(-9, 6, 7, 7, 9, 7, 0xfff4e6); box(10, 4, 3, 3, 12, 6, 0xeaf3ff); box(0, 13, 0, 11, 7, 5); box(-7, 2, -10, 4, 10, 4, 0xffe4cc); box(6, -3, 11, 9, 1.2, 2.2); box(0, 2, -13, 16, 1.4, 3);
    box(-13, 0, 0, .9, 16, .02); box(3, 7, 12, 1.2, 9, .02); // black flags give metal its edges
    if (dark) for (let i = 0; i < 46; i++) { const a = i * 2.39996, y = 1 - (i + .5) / 46 * 1.5, r = sqrt(max(0, 1 - y * y)); box(cos(a) * r * 12, y * 12, sin(a) * r * 12, .8 + i % 3 * .5, .8 + i % 4 * .4, 7 + i % 5 * 5, [0xffffff, 0xfff0dd, 0xe2efff][i % 3]); }
    return s;
  };
  const pm = new THREE.PMREMGenerator(renderer), metal = pm.fromScene(make(0), .012).texture;
  const rt = new THREE.WebGLCubeRenderTarget(256, {type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter});
  new THREE.CubeCamera(.1, 50, rt).update(renderer, make(1));
  return {metal, gem: rt.texture};
}

/* ---------- metal ---------- */
let wear; // faint uneven polish, so metal never looks like plastic
function wearMap() {
  if (wear) return wear; const n = 256, c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'); x.fillStyle = 'rgb(0,150,0)'; x.fillRect(0, 0, n, n);
  let s = 7; const r = () => (s = s * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < 900; i++) { x.strokeStyle = `rgba(0,${r() > .5 ? 215 : 95},0,${.05 + r() * .12})`; x.lineWidth = .4 + r(); x.beginPath(); const a = r() * n, b = r() * n, t = r() * 6.3, l = 6 + r() * 40; x.moveTo(a, b); x.lineTo(a + cos(t) * l, b + sin(t) * l); x.stroke(); }
  wear = new THREE.CanvasTexture(c); wear.wrapS = wear.wrapT = THREE.RepeatWrapping; wear.repeat.set(5, 1); return wear;
}
const metalMat = env => new THREE.MeshPhysicalMaterial({color: METALS.yellow.c, metalness: 1, side: THREE.DoubleSide, roughness: .15, roughnessMap: wearMap(), envMap: env.metal, envMapIntensity: 1.25});

/* ---------- gems ---------- */
// support(az): how far the outline reaches in that direction
const outline = {
  round: () => 1,
  pear: a => { const c = cos(a - PI / 2); return max(1, 1.5 * c); }, // tip towards +z
  oval: a => sqrt(pow(.8 * cos(a), 2) + pow(1.1 * sin(a), 2))
};
function brilliant(shape = 'round', crown = 34, pav = 41) {
  const s = outline[shape], P = [], h = .025, tb = shape === 'round' ? .57 : .6;
  const add = (az, tilt, d, dn = 1) => P.push([sin(tilt) * cos(az), dn * cos(tilt), sin(tilt) * sin(az), d]);
  const topY = h + (1 - tb) * Math.tan(rad(crown)); P.push([0, 1, 0, topY]);
  for (let i = 0; i < 8; i++) {
    const a = i * PI / 4, b = a + PI / 8, t = rad(crown), q = rad(pav), st = rad(crown * .62);
    add(a, t, sin(t) * s(a) + cos(t) * h); add(a, q, sin(q) * s(a) + cos(q) * h, -1);
    add(b, st, sin(st) * tb * .93 * s(b) + cos(st) * topY);
    for (const o of [-1, 1]) { const u = b + o * PI / 16, g = rad(crown + 6.5), l = rad(pav + 1.6); add(u, g, sin(g) * s(u) + cos(g) * h); add(u, l, sin(l) * s(u) + cos(l) * h, -1); }
  }
  for (let i = 0; i < 16; i++) { const a = (i + .5) * PI / 8; P.push([cos(a), 0, sin(a), s(a) * .995]); }
  return P;
}
function stepCut(w = .78, l = 1.08, cut = .3) {
  const P = [[0, 1, 0, .3]], sides = [[0, w], [PI / 2, l], [PI, w], [-PI / 2, l]];
  for (const k of [1, 3, 5, 7]) sides.push([k * PI / 4, (w + l - cut) / Math.SQRT2]);
  for (const [a, s] of sides) {
    P.push([cos(a), 0, sin(a), s]);
    [[48, 0], [36, .035], [24, .09]].forEach(([t, k]) => { const q = rad(t); P.push([sin(q) * cos(a), cos(q), sin(q) * sin(a), sin(q) * (s - k) + cos(q) * (.03 + k * 1.05)]); });
    [[56, 0], [46, .1], [36, .3]].forEach(([t, k]) => { const q = rad(t); P.push([sin(q) * cos(a), -cos(q), sin(q) * sin(a), sin(q) * (s - k) + cos(q) * (.03 + k * 1.3)]); });
  }
  return P;
}
function solid(P) {
  const pts = [], n = P.length, det = (a, b, c) => a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0]) + a[2] * (b[0] * c[1] - b[1] * c[0]), seen = new Set;
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) for (let k = j + 1; k < n; k++) {
    const a = P[i], b = P[j], c = P[k], D = det(a, b, c); if (abs(D) < 1e-4) continue;
    const f = (u, v, w) => (a[3] * (b[v] * c[w] - b[w] * c[v]) - b[3] * (a[v] * c[w] - a[w] * c[v]) + c[3] * (a[v] * b[w] - a[w] * b[v])) / D;
    const p = [f(0, 1, 2), f(1, 2, 0), f(2, 0, 1)]; let ok = true;
    for (let m = 0; m < n && ok; m++) if (P[m][0] * p[0] + P[m][1] * p[1] + P[m][2] * p[2] > P[m][3] + 1e-4) ok = false;
    if (!ok) continue; const key = p.map(v => Math.round(v * 500)).join(); if (!seen.has(key)) { seen.add(key); pts.push(V(...p)); }
  }
  return new ConvexGeometry(pts);
}
const cuts = {}, CUT = {round: () => brilliant(), pear: () => brilliant('pear', 33, 40), step: () => stepCut()};
function cut(name) { if (!cuts[name]) { const p = CUT[name](); cuts[name] = {planes: p.map(q => new THREE.Vector4(...q)), geo: solid(p)}; } return cuts[name]; }
function gemMat(env, name, bounces) {
  const c = cut(name), n = c.planes.length;
  return new THREE.ShaderMaterial({
    uniforms: {env: {value: env.gem}, pl: {value: c.planes}, ab: {value: V(...GEMS.diamond.a)}, gain: {value: 1}},
    vertexShader: `varying vec3 vP;varying vec3 vC;flat varying mat3 vR;
      void main(){mat4 m=modelMatrix;
      #ifdef USE_INSTANCING
      m=modelMatrix*instanceMatrix;
      #endif
      vP=position;vC=(inverse(m)*vec4(cameraPosition,1.)).xyz;vR=mat3(normalize(m[0].xyz),normalize(m[1].xyz),normalize(m[2].xyz));gl_Position=projectionMatrix*viewMatrix*m*vec4(position,1.);}`,
    fragmentShader: `uniform samplerCube env;uniform vec4 pl[${n}];uniform vec3 ab;uniform float gain;varying vec3 vP;varying vec3 vC;flat varying mat3 vR;
      vec3 sky(vec3 d,float l){d=vR*d;return min(textureLod(env,vec3(-d.x,d.yz),l).rgb,vec3(26.));}
      float fr(float c,float e){float g=e*e-1.+c*c;if(g<=0.)return 1.;g=sqrt(g);float a=(g-c)/(g+c),b=(c*(g+c)-1.)/(c*(g-c)+1.);return .5*a*a*(1.+b*b);}
      void main(){vec3 I=normalize(vP-vC),N=vec3(0,1,0);float bd=1e5;
        for(int i=0;i<${n};i++){float e=abs(dot(pl[i].xyz,vP)-pl[i].w)+step(0.,dot(pl[i].xyz,I))*9.;if(e<bd){bd=e;N=pl[i].xyz;}}
        float F=fr(-dot(I,N),2.42);vec3 col=sky(reflect(I,N),1.)*F;vec3 d=refract(I,N,1./2.42),p=vP,T=vec3(1.-F);
        for(int b=0;b<${bounces};b++){float t=1e5;vec3 n=N;
          for(int i=0;i<${n};i++){float c=dot(pl[i].xyz,d);if(c>1e-4){float q=(pl[i].w-dot(pl[i].xyz,p))/c;if(q<t){t=q;n=pl[i].xyz;}}}
          t=max(t,0.);p+=d*t;T*=exp(-ab*t);float R=fr(dot(d,n),1./2.42);
          if(R<1.){vec3 o1=refract(d,-n,2.38),o2=refract(d,-n,2.42),o3=refract(d,-n,2.47);if(dot(o1,o1)<.1)o1=o2;if(dot(o3,o3)<.1)o3=o2;
            col+=T*(1.-R)*vec3(sky(o1,.6).r,sky(o2,.6).g,sky(o3,.6).b);}
          T*=R;d=reflect(d,n);p+=d*1e-3;}
        col+=T*vec3(.5);gl_FragColor=vec4(col*gain,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
}

/* ---------- forms ---------- */
// A ring band: angle 0 is the top. w/t = half width and half thickness by angle, flat = height where the top is planed off
function band({R = 1, w = () => .1, t = () => .07, sq = 2.6, flat = 9, N = 260, M = 28}) {
  const pos = [], uv = [], idx = [], pw = (v, e) => Math.sign(v) * pow(abs(v), 2 / e);
  for (let i = 0; i <= N; i++) { const a = i / N * TAU, W = w(a), T = t(a);
    for (let j = 0; j <= M; j++) { const b = j / M * TAU, r = R + T + T * pw(cos(b), sq), z = W * pw(sin(b), sq); let y = r * cos(a); if (y > flat) y = flat; pos.push(r * sin(a), y, z); uv.push(i / N * 4, j / M); } }
  for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = i * (M + 1) + j, b = a + M + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const nn = g.attributes.normal; for (let j = 0; j <= M; j++) { nn.setXYZ(N * (M + 1) + j, nn.getX(j), nn.getY(j), nn.getZ(j)); } // hide the seams
  for (let i = 0; i <= N; i++) { const a = i * (M + 1); nn.setXYZ(a + M, nn.getX(a), nn.getY(a), nn.getZ(a)); }
  return g;
}
const wire = (pts, r, closed = false, seg = 48, sides = 12) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, closed), seg, r, sides, closed);
const ball = (r, p) => { const g = new THREE.SphereGeometry(r, 20, 14); g.translate(p.x, p.y, p.z); return g; };
const hoop = (R, r, y = 0) => { const g = new THREE.TorusGeometry(R, r, 14, 64); g.rotateX(PI / 2); g.translate(0, y, 0); return g; };

export function build(id, env, {mobile = false} = {}) {
  const G = new THREE.Group(), M = metalMat(env), gems = [], B = mobile ? 5 : 7;
  const metal = g => { const m = new THREE.Mesh(g, M); G.add(m); return m; };
  const gem = (name, main = true, b = B) => { const m = gemMat(env, name, b); m.userData.main = main; gems.push(m); return m; };
  const many = (geo, mat, frames) => { const m = new THREE.InstancedMesh(geo, mat, frames.length); frames.forEach((f, i) => m.setMatrixAt(i, f)); G.add(m); return m; };
  // frame with +y pointing along n
  const at = (p, n, s = 1, tw = 0) => new THREE.Matrix4().compose(p, new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), n.clone().normalize()).multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), tw)), V(s, s, s));
  const chain = (curve, count, L = .055, r = .0135) => { const g = new THREE.TorusGeometry(L * .62, r, 8, 20); g.scale(1.45, 1, 1); const f = [];
    for (let i = 0; i < count; i++) { const u = (i + .5) / count, p = curve.getPointAt(u), t = curve.getTangentAt(u), q = new THREE.Quaternion().setFromUnitVectors(V(1, 0, 0), t).multiply(new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), i % 2 ? .75 : -.8)); f.push(new THREE.Matrix4().compose(p, q, V(1, 1, 1))); } return many(g, M, f); };
  const pave = (frames, s = 1) => { const pm = gem('round', false, mobile ? 3 : 4); pm.uniforms.gain.value = 1.5; many(cut('round').geo, pm, frames.map(f => f.clone().scale(V(s, s, s)))); };
  const beads = (frames, r) => many(new THREE.SphereGeometry(r, 10, 8), M, frames);
  let info = {y: 0, size: 1.35, floor: true, tilt: 0};

  if (id === 'dawn') { // solitaire
    const top = 1.14, near = a => pow(max(0, cos(a)), 14);
    metal(band({w: a => .105 - .045 * near(a) - .012 * cos(a), t: a => .062 + .012 * near(a), sq: 2.3}));
    const head = new THREE.Group(); G.add(head); const gr = .41, gy = top + .47;
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + PI / 6, d = V(cos(a), 0, sin(a)); const P = (r, y) => V(d.x * r, y, d.z * r);
      metal(wire([P(.07, top - .05), P(.17, top + .12), P(.34, gy - .1), P(gr + .012, gy + .02), P(gr - .025, gy + .085)], .026)); metal(ball(.034, P(gr - .035, gy + .088))); }
    metal(hoop(.2, .021, top + .16));
    const st = new THREE.Mesh(cut('round').geo, gem('round')); st.scale.setScalar(gr); st.position.y = gy; G.add(st); G.userData.stone = st; info = {...info, size: 1.55, mid: 1.3};
  }
  if (id === 'orbit') { // eternity
    const n = 30, f = [], b = []; metal(band({R: .96, w: () => .135, t: () => .035, sq: 4}));
    for (const z of [-1, 1]) { const g = band({R: 1.03, w: () => .021, t: () => .048, sq: 3}); g.translate(0, 0, z * .125); metal(g); }
    for (let i = 0; i < n; i++) { const a = i / n * TAU, d = V(sin(a), cos(a), 0); f.push(at(d.clone().multiplyScalar(1.115), d)); const c = a + PI / n, e = V(sin(c), cos(c), 0); for (const z of [-1, 1]) b.push(at(e.clone().multiplyScalar(1.12).add(V(0, 0, z * .072)), e)); }
    pave(f, .112); beads(b, .021); info = {...info, size: 1.35, mid: 1.13};
  }
  if (id === 'stem') { // twining vine with a step cut stone
    for (const k of [0, 1]) { const p = []; for (let i = 0; i < 90; i++) { const a = i / 90 * TAU, q = a * 7 + k * PI, r = 1.07 + .045 * cos(q); p.push(V(r * sin(a), r * cos(a), .06 * sin(q))); } metal(wire(p, k ? .036 : .046, true, 420, 12)); }
    const leaf = () => { const p = [], idx = [], X = 44, Y = 20; for (const s of [1, -1]) for (let i = 0; i <= X; i++) for (let j = 0; j <= Y; j++) { const u = i / X, v = j / Y * 2 - 1, w = .155 * pow(sin(PI * pow(u, .8)), .85); p.push(u * .5, .07 * sin(u * PI * .9) + .075 * pow(abs(v), 1.3) * sin(PI * u) + .009 * sin(u * 26 - abs(v) * 7) * sin(PI * u) + s * .013 * (1 - v * v) * sin(PI * min(1, u + .02)), v * w); }
      const o = (X + 1) * (Y + 1); for (const s of [0, 1]) for (let i = 0; i < X; i++) for (let j = 0; j < Y; j++) { const a = s * o + i * (Y + 1) + j, b = a + Y + 1; s ? idx.push(a, b, a + 1, b, b + 1, a + 1) : idx.push(a, a + 1, b, b, a + 1, b + 1); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(p.map((v, i) => v).filter((v, i) => i % 3 !== 1), 2)); g.setIndex(idx); g.computeVertexNormals(); return g; };
    [[.42, .18, .5], [-.42, -.18, .5 + PI], [.62, -.12, -.35], [-.62, .12, PI - .35]].forEach(([a, z, y], i) => { const m = metal(leaf()); m.position.set(1.11 * sin(a), 1.13 * cos(a), z * .3); m.rotation.set(0, 0, 0); m.rotateZ(-a * .9); m.rotateY(y); m.scale.setScalar(i < 2 ? .92 : .75); });
    const gy = 1.46, st = new THREE.Mesh(cut('step').geo, gem('step')); st.scale.setScalar(.37); st.position.y = gy; st.rotation.y = PI / 2; G.add(st); G.userData.stone = st;
    for (const x of [-1, 1]) for (const z of [-1, 1]) { const e = V(x * .355, 0, z * .245); metal(wire([V(x * .08, 1.08, z * .06), V(e.x * .6, gy - .17, e.z * .6), V(e.x, gy, e.z), V(e.x * .92, gy + .085, e.z * .92)], .026)); metal(ball(.036, V(e.x * .9, gy + .088, e.z * .9))); }
    info = {...info, size: 1.5, mid: 1.17};
  }
  if (id === 'seal') { // signet, engraved live
    const f = a => pow(max(0, cos(a)), 5); metal(band({w: a => .13 + .46 * f(a), t: a => .062 + .13 * f(a), sq: 2.5, flat: 1.19, N: 320, M: 48}));
    const c = document.createElement('canvas'); c.width = c.height = 512; const tx = new THREE.CanvasTexture(c); tx.anisotropy = 8;
    const em = new THREE.MeshPhysicalMaterial({color: METALS.yellow.c, metalness: 1, roughness: .34, envMap: env.metal, envMapIntensity: 1.15, bumpMap: tx, bumpScale: 6, aoMap: tx, map: tx, transparent: true, alphaTest: .02}); em.userData.metal = true;
    const face = new THREE.Mesh(new THREE.PlaneGeometry(.82, .82), em); face.rotation.x = -PI / 2; face.position.y = 1.1925; G.add(face); G.userData.engraveMat = em;
    G.userData.engrave = s => { const x = c.getContext('2d'); x.clearRect(0, 0, 512, 512); x.save(); x.beginPath(); x.ellipse(256, 256, 236, 236, 0, 0, 7); x.clip(); x.fillStyle = '#f4f4f4'; x.fillRect(0, 0, 512, 512); x.strokeStyle = '#4a4238'; x.lineWidth = 7; x.beginPath(); x.arc(256, 256, 214, 0, 7); x.stroke(); x.fillStyle = '#4a4238'; x.textAlign = 'center'; x.textBaseline = 'middle'; const t = (s || 'ש').slice(0, 3); x.font = `400 ${[300, 300, 210, 160][t.length]}px "Miriam Libre","David Libre",serif`; x.fillText(t, 256, 268); x.restore(); tx.needsUpdate = true; };
    G.userData.engrave('ש'); info = {...info, tilt: .62};
  }
  if (id === 'drop' || id === 'pearl') { // necklaces
    const side = s => new THREE.CatmullRomCurve3([V(s * 1.32, 2.3, -.5), V(s * 1.12, 1.45, -.2), V(s * .72, .62, 0), V(s * .3, .1, .06), V(0, -.06, .08)]);
    [-1, 1].forEach(s => chain(side(s), 62));
    if (id === 'drop') {
      const st = new THREE.Mesh(cut('pear').geo, gem('pear')); st.position.set(0, -.86, .1); st.rotation.x = PI / 2; st.scale.set(.35, .35, -.35); G.add(st); G.userData.stone = st;
      const f = [], b = [], n = 26; // the halo follows the pear outline
      const th = Math.asin(.667), T = V(0, .525, 0), A = V(.35 * cos(th), .35 * .667, 0), arc = []; for (let i = 0; i <= 60; i++) { const a = PI - th + (PI + 2 * th) * i / 60; arc.push(V(.35 * cos(a), .35 * sin(a), 0)); }
      const loop = [...arc, A.clone().lerp(T, .33), A.clone().lerp(T, .66), A.clone().lerp(T, .94), V(-A.x * .06, T.y - .02, 0), V(-A.x, A.y, 0).lerp(T, .66), V(-A.x, A.y, 0).lerp(T, .33)].map(p => V(p.x, p.y - .86, .1));
      const grow = k => { const c = V(0, -.8, .1); return new THREE.CatmullRomCurve3(loop.map(p => { const d = p.clone().sub(c); return c.clone().add(d.multiplyScalar(1 + k / d.length())); }), true); };
      metal(new THREE.TubeGeometry(grow(.012), 160, .02, 10, true)); const o = metal(new THREE.TubeGeometry(grow(.135), 160, .017, 10, true)); const hal = grow(.073);
      for (let i = 0; i < n; i++) { const p = hal.getPointAt(i / n); f.push(at(p.clone().add(V(0, 0, .012)), V(0, 0, 1))); b.push(at(hal.getPointAt((i + .5) / n).add(V(0, 0, .03)), V(0, 0, 1))); }
      pave(f, .052); beads(b, .013);
      const bk = metal(new THREE.TubeGeometry(grow(.073), 160, .052, 8, true)); bk.scale.z = .45; bk.position.z = .02;
      metal(wire([V(-.03, -.13, .1), V(-.06, 0, .1), V(0, .07, .1), V(.06, 0, .1), V(.03, -.13, .1), V(0, -.2, .1)], .02, true));
    } else {
      const pm = new THREE.MeshPhysicalMaterial({color: '#F6EEE6', roughness: .22, clearcoat: 1, clearcoatRoughness: .08, iridescence: .55, iridescenceIOR: 1.5, iridescenceThicknessRange: [180, 420], envMap: env.metal, envMapIntensity: .95});
      const p = new THREE.Mesh(new THREE.SphereGeometry(.33, 64, 48), pm); p.position.set(0, -.62, .08); p.scale.y = .97; G.add(p);
      const cp = new THREE.LatheGeometry([[.0, .1], [.05, .095], [.1, .07], [.14, .02], [.15, -.02], [.13, -.025], [0, 0]].map(q => new THREE.Vector2(...q)), 40); cp.translate(0, -.32, .08); metal(cp); metal(wire([V(-.03, -.2, .08), V(-.055, -.03, .08), V(0, .05, .08), V(.055, -.03, .08), V(.03, -.2, .08)], .019, true));
      const st = new THREE.Mesh(cut('round').geo, gem('round')); st.scale.setScalar(.075); st.position.set(0, -.11, .125); st.rotation.x = PI / 2; G.add(st); metal(new THREE.TorusGeometry(.078, .015, 10, 32).translate(0, -.11, .12));
    }
    info = {y: id === 'drop' ? -.42 : -.3, size: 1.15, floor: false, swing: true, tilt: 0};
  }
  if (id === 'rope') { // twisted hoops
    for (const s of [-1, 1]) { const o = new THREE.Group(); G.add(o); for (let k = 0; k < 3; k++) { const p = []; for (let i = 0; i <= 150; i++) { const u = i / 150, a = -PI / 2 + .16 + u * (TAU - .32), q = a * 9 + k * TAU / 3, th = .078 * pow(sin(PI * min(1, max(0, u * .98 + .01))), .45), r = .62 + th * cos(q); p.push(V(r * cos(a + PI), r * sin(a + PI), th * sin(q))); } const m = metal(wire(p, .058, false, 460, 12)); o.add(m); }
      const post = metal(wire([V(-.1, .6, 0), V(0, .66, 0), V(.1, .6, 0)], .02)); o.add(post); o.position.x = s * .82; o.rotation.y = s * -.55; }
    info = {y: 0, size: 1.55, floor: false, swing: true};
  }
  if (id === 'cascade') { // drop earrings
    for (const s of [-1, 1]) { const o = new THREE.Group(), add = m => o.add(m), stones = [[.62, .17], [.18, .13], [-.17, .11], [-.47, .095]]; G.add(o);
      stones.forEach(([y, r], i) => { const st = new THREE.Mesh(cut('round').geo, i ? (o.userData.g ??= gem('round', false, 5)) : gem('round')); st.scale.setScalar(r); st.position.set(0, y, .03); st.rotation.x = PI / 2; add(st); add(metal(new THREE.TorusGeometry(r * 1.05, .021, 10, 40).translate(0, y, .02)));
        const cup = new THREE.LatheGeometry([[r * 1.04, 0], [r * .7, -r * .55], [r * .25, -r * .75]].map(q => new THREE.Vector2(...q)), 32); cup.rotateX(PI / 2); cup.translate(0, y, .02); const cm = metal(cup); add(cm);
        const n = stones[i + 1]; if (n) for (const k of [0]) add(metal(new THREE.TorusGeometry(.035, .011, 8, 20).rotateY(PI / 2).translate(0, (y - r + n[0] + n[1]) / 2, .02))); });
      add(metal(wire([V(0, -.58, .02), V(0, -.7, .02)], .012))); const pt = new THREE.Mesh(cut('pear').geo, gem('pear')); pt.scale.set(.17, .17, -.17); pt.rotation.x = PI / 2; pt.position.set(0, -.95, .03); add(pt);
      const a = Math.asin(.667), T = V(0, -.95 + .255, .02), L = []; for (let i = 0; i <= 40; i++) { const q = PI - a + (PI + 2 * a) * i / 40; L.push(V(.182 * cos(q), -.95 + .182 * sin(q), .02)); } L.push(T.clone().add(V(0, .02, 0))); add(metal(wire(L, .018, true, 120, 10)));
      o.position.x = s * .5; o.rotation.y = s * -.12; o.position.y = .1; }
    info = {y: -.12, size: 1.3, floor: false, swing: true};
  }
  if (id === 'stream' || id === 'links') { // bracelets, lying down
    const A = 1.32, Bz = 1.1, pts = []; for (let i = 0; i < 120; i++) { const a = i / 120 * TAU; pts.push(V(A * cos(a), 0, Bz * sin(a))); } const cv = new THREE.CatmullRomCurve3(pts, true); cv.arcLengthDivisions = 800;
    if (id === 'stream') { const n = 40, f = [], c = [], b = []; for (let i = 0; i < n; i++) { const p = cv.getPointAt(i / n), t = cv.getTangentAt(i / n), o = V(p.x / (A * A), .0, p.z / (Bz * Bz)).normalize(); const q = p.clone().add(V(0, .12, 0)); f.push(at(q.clone().addScaledVector(o, .035), o)); c.push(at(q, o));
        for (const y of [-1, 1]) for (const k of [-1, 1]) b.push(at(q.clone().addScaledVector(o, .05).addScaledVector(t, k * .062).add(V(0, y * .062, 0)), o)); }
      const cup = new THREE.LatheGeometry([[.03, -.075], [.066, -.05], [.094, .012], [.096, .03], [.086, .032], [.06, -.02]].map(q => new THREE.Vector2(...q)), 28); many(cup, M, c); beads(b, .0185); pave(f, .088); }
    else { const n = 13, lk = []; for (let i = 0; i <= 80; i++) { const a = i / 80 * TAU, sx = Math.sign(cos(a)); lk.push(V(.105 * sx * (abs(cos(a)) > 1e-3 ? 1 : 0) + .085 * cos(a), .085 * sin(a), 0)); } const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(lk.slice(0, 80), true), 90, .037, 12, true), f = [];
      for (let i = 0; i < n * 2; i++) { const u = i / (n * 2), p = cv.getPointAt(u), t = cv.getTangentAt(u); f.push(new THREE.Matrix4().compose(p.clone().add(V(0, .115, 0)), new THREE.Quaternion().setFromUnitVectors(V(1, 0, 0), t).multiply(new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), i % 2 ? .78 : -.78)), V(.92, 1, 1))); } many(g, M, f); }
    info = {y: 0, size: 1.42, mid: .12, floor: true, flatLay: true};
  }

  const box = new THREE.Box3().setFromObject(G); if (info.floor && !info.flatLay) { G.position.y = -box.min.y; info.mid = (box.max.y - box.min.y) / 2; info.size = info.mid * 1.2; } const spin = new THREE.Group(); spin.add(G);
  Object.assign(spin.userData, info, {id, stone: G.userData.stone, engrave: G.userData.engrave,
    metal(k) { M.color.set(METALS[k].c); G.userData.engraveMat?.color.set(METALS[k].c); }, gem(k) { gems.forEach(g => { if (g.userData.main) g.uniforms.ab.value.set(...GEMS[k].a.map(v => v * (g.userData.k || 1))); }); }, hasGem: gems.some(g => g.userData.main)});
  return spin;
}

/* ---------- soft contact shadow, baked once from above ---------- */
export function shadow(renderer, obj, size = 4.2) {
  const n = 128, rt = new THREE.WebGLRenderTarget(n, n), cam = new THREE.OrthographicCamera(-size / 2, size / 2, size / 2, -size / 2, 0, 3), s = new THREE.Scene(); cam.position.y = -.01; cam.lookAt(0, 1, 0);
  const mat = new THREE.ShaderMaterial({side: THREE.DoubleSide, vertexShader: 'varying float y;void main(){mat4 m=modelMatrix;\n#ifdef USE_INSTANCING\nm=modelMatrix*instanceMatrix;\n#endif\nvec4 w=m*vec4(position,1.);y=w.y;gl_Position=projectionMatrix*viewMatrix*w;}', fragmentShader: 'varying float y;void main(){gl_FragColor=vec4(vec3(exp(-max(y,0.)*2.2)),1.);}'});
  const parent = obj.parent; s.add(obj); s.overrideMaterial = mat; const old = renderer.getRenderTarget(), al = renderer.getClearAlpha(); renderer.setRenderTarget(rt); renderer.setClearColor(0, 1); renderer.clear(); renderer.render(s, cam); const d = new Uint8Array(n * n * 4); renderer.readRenderTargetPixels(rt, 0, 0, n, n, d); renderer.setRenderTarget(old); renderer.setClearColor(0, al); if (parent) parent.add(obj); else s.remove(obj); rt.dispose();
  let a = Float32Array.from({length: n * n}, (_, i) => d[i * 4] / 255); const sharp = blur(a, 2), soft = blur(blur(a, 7), 6);
  function blur(src, r) { let q = src; for (let pass = 0; pass < 2; pass++) for (const [dx, dy] of [[1, 0], [0, 1]]) { const o = new Float32Array(n * n); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { let v = 0; for (let k = -r; k <= r; k++) { const X = x + k * dx, Y = y + k * dy; if (X >= 0 && Y >= 0 && X < n && Y < n) v += q[Y * n + X]; } o[y * n + x] = v / (2 * r + 1); } q = o; } return q; }
  const c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'), im = x.createImageData(n, n); for (let i = 0; i < n * n; i++) { im.data[i * 4] = 18; im.data[i * 4 + 1] = 28; im.data[i * 4 + 2] = 44; im.data[i * 4 + 3] = min(255, 255 * (sharp[i] * .5 + soft[i] * .75)); } x.putImageData(im, 0, 0);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({map: t, transparent: true, depthWrite: false, toneMapped: false})); m.rotation.x = -PI / 2; m.scale.y = -1; m.material.side = THREE.DoubleSide; m.position.y = .002; m.renderOrder = -1; return m;
}
