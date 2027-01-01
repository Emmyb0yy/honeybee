// Honeybees, the parts of your own body that stay in view, and the crab spider.
import * as THREE from 'three';
import { Geo, raw } from './geo.js';
import { VERT, FRAG } from './glsl.js';
import { rng, TAU, add, sub, mul, norm, cross, dot, len, mix, mix3, clamp, smooth, wob } from './maths.js';

const SHADE = `
vec3 lit(vec3 p,vec3 N,vec3 V,vec3 alb,float gloss,float pw,float ao,float sh,float e,float hv,float wrap){ if(hv>.001){ vec3 h=alb*hiveLight(p,N,.35+wrap)*ao; vec3 l=normalize(SLOT-p); vec3 H=normalize(l+V); float f=1./(1.+sq(distance(SLOT,p)/13.)); h+=vec3(1.,.86,.62)*pow(sat(dot(N,H)),pw)*gloss*3.*f*uGlow+vec3(1.,.66,.30)*pow(1.-sat(dot(N,V)),3.)*gloss*.35*uGlow; if(hv>.999) return h; return mix(solid(p,N,V,alb,gloss,pw,ao,sh,e),h,hv); } return solid(p,N,V,alb,gloss,pw,ao,sh,e); }
`;
// ---------- a whole bee, about 13 mm long, facing +z ----------
function beeGeo(fur) {
  const g = new Geo(), r = rng(5), leg = [];
  g.ball([0, -0.01, -0.44], [0.205, 0, 0], [0, 0.185, 0.03], [0, -0.03, 0.43], 18, 14, (u, v, d) => [0, d[2], d[1], 0]);
  g.ball([0, 0.02, 0.06], [0.20, 0, 0], [0, 0.19, 0], [0, 0, 0.21], 14, 10, () => [6, 0, 0, 0]);
  g.ball([0, -0.03, 0.34], [0.165, 0, 0], [0, 0.155, 0.02], [0, 0, 0.095], 14, 10, (u, v, d) => [6, 1, d[1], 0]);
  for (const s of [-1, 1]) { g.ball([0.135 * s, 0.0, 0.335], [0.05, 0, 0.02 * s], [0, 0.125, 0], [0, 0, 0.085], 12, 10, (u, v) => [2, u, v, 0]);
    g.tube([[0.03 * s, 0.02, 0.43], [0.07 * s, 0.05, 0.52], [0.12 * s, 0.08, 0.60], [0.15 * s, 0.05, 0.70], [0.17 * s, 0.00, 0.82]], [0.013, 0.013, 0.015, 0.016, 0.012], 5, (u, v) => [3, u, v, 20 + (s > 0 ? 1 : 0)]);
    [[0.15, 0.30, 0.20], [0.04, 0.42, -0.02], [-0.06, 0.44, -0.36]].forEach(([z, w, dz], k) => { const id = 1 + k + (s > 0 ? 3 : 0); g.tube([[0.10 * s, -0.10, z], [w * 0.62 * s, -0.10, z + dz * 0.35], [w * 0.95 * s, -0.24, z + dz * 0.75], [w * 1.08 * s, -0.36, z + dz], [w * 1.22 * s, -0.40, z + dz * 1.25]], [0.030, 0.036, k === 2 ? 0.046 : 0.030, 0.017, 0.010], 5, (u, v) => [3, u, v, id]); if (fur) for (let h = 0; h < 34; h++) { const t = 0.2 + 0.7 * r(), q = [mix(0.10, w * 1.05, t) * s, mix(-0.10, -0.33, t * t), z + dz * t]; leg.push([q, id]); } });
    for (const [L, W, z, tw] of [[0.92, 0.155, 0.10, 0], [0.64, 0.12, -0.06, 0.01]]) g.sheet(5, 8, (u, v) => { const c = u - 0.35; return { p: [s * (0.12 + L * v), 0.13 + tw + 0.03 * v, z - c * 2 * W * Math.pow(Math.sin(Math.PI * Math.min(1, 0.10 + v * 0.80)), 0.7) * (0.5 + 0.6 * v)], n: [0, 1, 0], m: [4, u, v, s > 0 ? 11 : 10] }; }); }
  if (fur) { const put = (n, c, R, L, m, test) => { for (let i = 0; i < n; i++) { const y = 1 - 2 * r(), a = r() * TAU, s = Math.sqrt(1 - y * y), d = [Math.cos(a) * s, y, Math.sin(a) * s]; if (test && !test(d)) continue; const p = [c[0] + d[0] * R[0], c[1] + d[1] * R[1], c[2] + d[2] * R[2]], n0 = norm([d[0] / R[0], d[1] / R[1], d[2] / R[2]]); g.hair(p, norm([n0[0] + (r() - 0.5) * 0.7, n0[1] + (r() - 0.5) * 0.7, n0[2] + (r() - 0.5) * 0.7 - 0.25]), L * (0.6 + 0.7 * r()), 0.0062, n0, [1, r(), 0, m]); } };
    put(1500, [0, 0.02, 0.06], [0.20, 0.19, 0.21], 0.095, 0); put(420, [0, -0.03, 0.34], [0.165, 0.155, 0.095], 0.055, 0, (d) => Math.abs(d[0]) < 0.62); put(900, [0, -0.01, -0.44], [0.205, 0.185, 0.43], 0.06, 0.5, (d) => { const b = (d[2] * 2.6 + 8) % 1; return b < 0.42 || d[2] > 0.62; });
    for (const [q, id] of leg) g.hair(q, norm([r() - 0.5, -r() * 0.5, r() - 0.5]), 0.05, 0.004, [0, 1, 0], [1, r(), 0, id]); }
  return g;
}
const BEE_V = `${VERT}
in vec3 position, normal; in vec4 aM, iP, iF, iU; out vec3 vP, vN, vL; out vec4 vM; out float vK, vA;
void main(){ vec3 q=position, n=normal; float g=aM.w, fly=min(iF.w,1.), sd=iU.w; vA=iF.w>1.5?0.:1.; vL=q; float ph=uT*13.+sd*40.;
  if(g>.75&&g<7.){ float k=floor(g-.5); float side=k>2.5?1.:-1.; float j=mod(k,3.); float w=sin(ph+j*3.1416+(side>0.?3.1416:0.)); vec3 hip=vec3(.10*side,-.10,.15-.105*j); vec3 d=q-hip; float a=.24*w*side*(1.-fly)-side*fly*.25*(1.-j); float c=cos(a),s=sin(a); d.xz=vec2(c*d.x+s*d.z,-s*d.x+c*d.z); d.y+=max(0.,cos(ph+j*3.1416+(side>0.?3.1416:0.)))*.05*(1.-fly)*step(.15,length(d)); if(fly>.5) d.y=d.y*.8-.05*length(d.xz); q=hip+d; }
  if(g>9.5&&g<12.){ float s=g>10.5?1.:-1.; vec3 h=vec3(.12*s,.13,.05); vec3 d=q-h; if(fly>.5){ float a=.95*sin(uT*149.3+sd*50.)+.15; float c=cos(a),z=sin(a)*s; d.xy=vec2(c*d.x-z*d.y,z*d.x+c*d.y); } else { float a=-1.22*s; float c=cos(a),z=sin(a); d.xz=vec2(c*d.x+z*d.z,-z*d.x+c*d.z); d.y+=.05-.10*abs(d.z); d.x*=.75; } q=h+d; }
  if(g>19.){ vec3 h=vec3(0.,.02,.43); vec3 d=q-h; d.x+=.10*sin(uT*5.+sd*30.+g*2.)*d.z; d.y+=.16*sin(uT*3.7+sd*20.+g*3.)*d.z; q=h+d; }
  vec3 f=normalize(iF.xyz), r=normalize(cross(iU.xyz,f)), u=cross(f,r); vP=iP.xyz+(r*q.x+u*q.y+f*q.z)*iP.w; vN=r*n.x+u*n.y+f*n.z; vM=aM; vK=sd; gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.); }`;
const BEE_F = `${FRAG}${SHADE}
in vec3 vP, vN, vL; in vec4 vM; in float vK, vA; uniform float uWing;
void main(){ float id=floor(vM.x+.5); if(uPass>.5){ o=vec4(1.); return; } float e=eyes(gl_FragCoord.xy); vec3 V=normalize(uCam-vP), N=normalize(vN); if(dot(N,V)<0.) N=-N; float hv=1.-smoothstep(-1.5,.8,vP.z); vec3 a; float gl=.25,pw=26.,wr=0.,ao=1.;
  if(uWing>.5){ float ve=smoothstep(.10,.0,abs(fract(vM.y*3.+.2*sin(vM.z*9.))-.5))+smoothstep(.06,.0,abs(fract(vM.z*4.+vM.y*.7)-.5)); vec3 R=reflect(-V,N); vec3 c=mix(vec3(.42,.32,.18),amb(R,e)*.55+.25*sunCol(e)*pow(sat(dot(R,uSun)),20.),1.-hv); float th=vM.y*3.+vM.z*4.+dot(N,V)*5.; c+=.035*vec3(sin(th),sin(th+2.1),sin(th+4.2)); c=mix(c,vec3(.10,.06,.03),ve*.6); o=vec4(max(c,0.),.26+.30*ve+.25*pow(1.-abs(dot(N,V)),3.)); return; }
  if(id<.5){ float b=fract(vM.y*2.6+8.); float k=smoothstep(.0,.10,b)*(1.-smoothstep(.42,.56,b)); k=max(k,smoothstep(.55,.75,vM.y)); a=mix(vec3(.040,.022,.012),vec3(.46,.21,.045),k*.85); gl=.38; ao=.55+.45*sat(N.y+.6); }
  else if(id<1.5){ a=mix(vec3(.50,.27,.08),vec3(.86,.60,.25),vM.y); if(vM.w>.75) a*=.35; a*=mix(.35,1.15,vM.z); gl=.12; wr=.4; }
  else if(id<2.5){ a=vec3(.018,.012,.010); gl=.9; pw=60.; vec2 h=vec2(vM.y*46.,vM.z*40.); a+=.02*step(.75,fract(h.x+.5*floor(h.y))); }
  else if(id<3.5){ a=vec3(.055,.028,.014); gl=.35; }
  else { a=vec3(.11,.058,.020); gl=.10; ao=.7; }
  a=eye(a,.05,e); vec3 c=lit(vP,N,V,a,gl,pw,ao,mix(shadow(vP,N,gl_FragCoord.xy),1.,hv),e,hv,wr); if(id>.5&&id<1.5&&hv<1.) c+=a*sunCol(e)*pow(sat(dot(-V,uSun)),4.)*.8*(1.-hv); o=vec4(haze(c,vP,e),vA); }`;
export function buildBees(U, max = 130) {
  const root = new THREE.Group(), sets = [beeGeo(true), beeGeo(false)].map((G, lod) => { const at = ['iP', 'iF', 'iU'].map(() => { const a = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4); a.setUsage(THREE.DynamicDrawUsage); return a; }); // the wings are drawn last, as film
    const split = (w) => { const g = G.build(true), ix = []; for (let i = 0; i < G.i.length; i += 3) if ((G.m[G.i[i] * 4] === 4) === w) ix.push(G.i[i], G.i[i + 1], G.i[i + 2]); g.setIndex(ix); ['iP', 'iF', 'iU'].forEach((k, j) => g.setAttribute(k, at[j])); return g; };
    const a = new THREE.Mesh(split(false), raw(U, BEE_V, BEE_F, { uWing: { value: 0 } })), b = new THREE.Mesh(split(true), raw(U, BEE_V, BEE_F, { uWing: { value: 1 } }, { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor })); a.frustumCulled = b.frustumCulled = false; b.renderOrder = 5; b.userData.noShadow = true; root.add(a, b); return { a, b, at, k: 0 }; });
  return { root, /** list: {p, f, u, s, fly, seed} */ update(cam, list) { for (const s of sets) s.k = 0; for (const b of list) { const d = len(sub(b.p, cam)); const s = sets[d < 34 ? 0 : 1]; if (s.k >= max || d > 900) continue; const i = s.k++ * 4; s.at[0].array.set([...b.p, b.s ?? 1], i); s.at[1].array.set([...b.f, b.fly ?? 0], i); s.at[2].array.set([...b.u, b.seed ?? 0], i); } for (const s of sets) { s.a.visible = s.b.visible = s.k > 0; s.a.geometry.instanceCount = s.b.geometry.instanceCount = s.k; for (const a of s.at) a.needsUpdate = true; } } };
}

// ---------- your own body, in the camera's space ----------
const LIMB_V = `${VERT}
in vec3 position, normal; in vec4 aM; out vec3 vP, vN; out vec4 vM; uniform float uAlong;
void main(){ vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; vN=normalize(mat3(modelMatrix)*normal); vM=aM; gl_Position=projectionMatrix*viewMatrix*w; }`;
const LIMB_F = `${FRAG}${SHADE}
in vec3 vP, vN; in vec4 vM; uniform float uPollen, uHv, uKind; uniform mat4 modelMatrix;
void main(){ if(uPass>.5){ o=vec4(1.); return; } float e=eyes(gl_FragCoord.xy); vec3 V=normalize(uCam-vP), N=normalize(vN); if(dot(N,V)<0.) N=-N; float id=floor(vM.x+.5); vec3 a; float gl=.3,pw=30.,wr=.1,ao=1.,uv=.05;
  if(id<.5){ float seg=fract(vM.z*vM.w); a=mix(vec3(.085,.040,.016),vec3(.19,.095,.035),smoothstep(.75,1.,seg)*.8); a*=.75+.5*vn2(vec2(vM.y*20.,vM.z*vM.w*9.)); gl=.32; if(uPollen>0.){ vec2 gc=vec2(vM.y*13.,vM.z*vM.w*mix(26.,9.,step(2.,vM.w))), gi=floor(gc), gf=fract(gc)-.5-.5*(vec2(h21(gi+3.),h21(gi+9.))-.5); float g=step(1.-.34*uPollen,h21(gi))*smoothstep(.30,.16,length(gf)); a=mix(a,vec3(.98,.62,.08),g); } }
  else if(id<1.5){ a=mix(vec3(.52,.28,.08),vec3(.95,.68,.30),vM.y); if(vM.w>.5) a*=.55; a*=mix(.30,1.2,vM.z); gl=.10; wr=.45; if(uPollen>0.) a=mix(a,vec3(1.,.64,.06),step(1.-.30*uPollen,h11(vM.y*713.))*smoothstep(.2,.8,vM.z)); }
  else if(id<2.5){ a=vec3(.10,.05,.02); gl=.05; ao=.5; }
  else if(id<3.5){ a=vec3(.98,.60,.05)*(.75+.4*h11(vM.w*77.)); uv=.06; }
  else { a=vec3(.36,.13,.045); gl=.6; }
  a=eye(a,uv,e); vec3 q=vP; vec3 c=lit(q,N,V,a,gl,pw,ao,mix(shadow(vP,N,gl_FragCoord.xy),1.,uHv),e,uHv,wr); if(id>.5&&id<1.5) c+=a*sunCol(e)*(pow(sat(dot(-V,uSun)*.5+.5),3.)*.55)*(1.-uHv); o=vec4(c,0.); }`;
function limb(r0, r1, segs, hairs, hl, seed, bulge = 0.1, arc = 0) { const g = new Geo(), r = rng(seed), n = Math.max(6, segs * 6), pts = [], rad = [], bow = (t) => arc * 4 * t * (1 - t); for (let i = 0; i <= n; i++) { const t = i / n, s = (t * segs) % 1; pts.push([0, bow(t), -t]); rad.push(mix(r0, r1, t) * (1 - bulge + bulge * 1.8 * Math.sin(Math.PI * s)) * (t > 0.985 ? 0.5 : 1)); } g.tube(pts, rad, 9, (u, v) => [0, u, v, segs]); for (let i = 0; i < hairs; i++) { const t = r(), a = r() * TAU, d = [Math.cos(a), Math.sin(a), 0], R = mix(r0, r1, t); g.hair([d[0] * R, d[1] * R + bow(t), -t], norm([d[0], d[1], -0.35 - 0.6 * r()]), hl * (0.5 + 0.8 * r()), 0.0022, d, [1, r(), 0, 1]); } return g; }
export function buildSelf(U) {
  const V = { uPollen: { value: 0 }, uHv: { value: 0 }, uAlong: { value: 0 }, uKind: { value: 0 } }, mat = raw(U, LIMB_V, LIMB_F, V), root = new THREE.Group(); root.matrixAutoUpdate = false;
  const mesh = (g) => { const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.matrixAutoUpdate = false; m.userData.noShadow = true; root.add(m); return m; };
  const gS = limb(0.0085, 0.0100, 1, 420, 0.010, 3).build(), gFl = limb(0.0095, 0.0080, 10, 900, 0.0045, 4, 0.10, 0.055).build(), gFe = limb(0.030, 0.026, 1, 420, 0.050, 6).build(), gTi = limb(0.026, 0.020, 1, 460, 0.050, 7).build(), gTa = limb(0.017, 0.010, 5, 330, 0.030, 8, 0.2).build(), gPr = limb(0.012, 0.006, 14, 90, 0.006, 9, 0.08).build();
  const face = new Geo(), r = rng(21); face.ball([0, 0, 0], [0.150, 0, 0], [0, 0.080, 0], [0, 0, 0.13], 18, 12, () => [2, 0, 0, 0]); for (let i = 0; i < 5200; i++) { const y = r() * 1.1 - 0.1, a = r() * TAU, s = Math.sqrt(Math.max(0, 1 - y * y)), d = [Math.cos(a) * s, y, Math.sin(a) * s], n = norm([d[0], d[1] * 1.6, d[2]]); face.hair([d[0] * 0.15, d[1] * 0.08, d[2] * 0.13], norm([n[0] + (r() - 0.5) * 0.8, n[1] + (r() - 0.5) * 0.6, n[2] + (r() - 0.5) * 0.8 - 0.5]), 0.045 * (0.5 + 0.9 * r()), 0.0017, n, [1, r(), 0, 0]); }
  const mFace = mesh(face.build()), A = [-1, 1].map((s) => ({ s, sc: mesh(gS), fl: mesh(gFl) })), Lg = [-1, 1].map((s) => ({ s, fe: mesh(gFe), ti: mesh(gTi), ta: mesh(gTa) })), pr = mesh(gPr);
  const X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3();
  const lay = (m, a, b, th = 1) => { const d = sub(a, b), L = len(d); Z.set(d[0] / L, d[1] / L, d[2] / L); X.set(0.2, 1, 0.1).cross(Z).normalize(); Y.copy(Z).cross(X); m.matrix.set(X.x * th, Y.x * th, Z.x * L, a[0], X.y * th, Y.y * th, Z.y * L, a[1], X.z * th, Y.z * th, Z.z * L, a[2], 0, 0, 0, 1); };
  return { root, V, /** view: from the story; probe: camera-space point the tongue reaches for */
    pose(view, camMatrix, probe) { const t = view.t, tall = view.aspect < 1, kx = tall ? 0.60 : 1, ky = tall ? 1.42 : 1.05 * Math.tan(view.fov * Math.PI / 360) / Math.tan(31 * Math.PI / 180), fl = view.fly, fast = clamp(view.speed / 90) * fl; root.matrix.copy(camMatrix); root.matrixWorldNeedsUpdate = true;
      const P = (x, y, z) => [x * kx, y * ky, z]; V.uHv.value = view.inHive; V.uPollen.value = smooth(25.5, 28, t);
      const f0 = P(0, -0.385, -0.50); mFace.matrix.set(1, 0, 0, f0[0], 0, 1, 0, f0[1] + 0.004 * wob(t * 3, 8), 0, 0, 1, f0[2], 0, 0, 0, 1);
      for (const a of A) { const w1 = wob(t * (1.6 + 1.4 * view.sip + view.walk), 10 + a.s), w2 = wob(t * (2.1 + 1.6 * view.walk), 20 + a.s), buzz = 0.004 * fl * Math.sin(t * 171 + a.s); const b = P(0.040 * a.s, -0.315, -0.46), el = P((0.215 + 0.018 * w1 - 0.02 * fast) * a.s, -0.165 + 0.014 * w2 + buzz, -0.62), down = view.legs * 0.06; const tip = P((0.375 + 0.05 * w2 - 0.05 * fast) * a.s, 0.045 + 0.05 * w1 - down * 1.5 + 0.06 * fast + buzz * 2 - view.waggle * 0.02, -1.02 + 0.03 * w1 + 0.10 * fast); lay(a.sc, b, el); lay(a.fl, el, tip); }
      for (const l of Lg) { const g = Math.sin(t * 9 + (l.s > 0 ? Math.PI : 0)), lift = Math.max(0, Math.cos(t * 9 + (l.s > 0 ? Math.PI : 0))), k = view.legs, w = view.walk; const rub = view.sip * Math.sin(t * 11 + l.s) * 0.05; const hip = P(0.20 * l.s, -0.62, -0.30), tuck = P((0.335 + 0.01 * wob(t * 2, 30 + l.s)) * l.s, -0.43 + 0.008 * Math.sin(t * 60), -0.60), reach = P((0.33 - view.sip * 0.10 + 0.01 * wob(t * 1.4, 40 + l.s)) * l.s, -0.44 + 0.07 * lift * w, -1.10 + 0.16 * g * w + rub + 0.05 * w); const tg = mix3(tuck, reach, k); const kn = add(mix3(hip, tg, 0.42), P(0.10 * l.s, 0.19 - 0.03 * k, 0.03)), an = add(mix3(kn, tg, 0.62), P(0.02 * l.s, 0.035, 0)); lay(l.fe, hip, kn); lay(l.ti, kn, an); lay(l.ta, an, tg); }
      pr.visible = view.sip > 0.02; if (pr.visible) { const b = P(0, -0.37, -0.56), q = probe || P(0, -0.4, -1.6); const wob2 = 0.03 * Math.sin(t * 8); lay(pr, b, mix3(b, add(q, [wob2, wob2 * 0.5, 0]), view.sip), 1.3); } } };
}

// ---------- the spider: a white crab spider, about 8 mm across the body ----------
export function buildSpider(U) {
  const g = new Geo(), r = rng(3); g.ball([0, 0.30, -0.30], [0.40, 0, 0], [0, 0.30, 0.03], [0, -0.02, 0.38], 24, 18, (u, v, d) => [1, d[0], d[2], 0]); g.ball([0, 0.26, 0.18], [0.23, 0, 0], [0, 0.17, 0], [0, 0, 0.21], 18, 12, (u, v, d) => [2, d[0], d[1], 0]);
  for (const [x, y, z, R] of [[-0.05, 0.36, 0.36, 0.024], [0.05, 0.36, 0.36, 0.024], [-0.13, 0.36, 0.33, 0.028], [0.13, 0.36, 0.33, 0.028], [-0.06, 0.41, 0.29, 0.018], [0.06, 0.41, 0.29, 0.018]]) g.ball([x, y, z], [R, 0, 0], [0, R, 0], [0, 0, R], 8, 6, () => [3, 0, 0, 0]);
  for (const s of [-1, 1]) { g.tube([[0.05 * s, 0.20, 0.35], [0.06 * s, 0.13, 0.44], [0.045 * s, 0.06, 0.45]], [0.045, 0.035, 0.012], 7, (u, v) => [2, 0.2, v, 0]); [[1.18, 1.25, 0.15, 0.066], [0.98, 1.12, -0.05, 0.060], [-0.55, 0.62, 0, 0.040], [-1.1, 0.62, 0, 0.040]].forEach(([yaw, L, up, w], k) => { const d = [Math.cos(yaw) * s, 0, Math.sin(yaw)], h = [0.17 * s, 0.22, 0.20 - k * 0.09], a = add(add(h, d, L * 0.42), [0, 1, 0], 0.34 + up), b = add(add(h, d, L * 0.80), [0, 1, 0], 0.16 + up * 0.7), c = add(add(h, add(d, [0.1 * s, 0, 0.25]), L), [0, 1, 0], k < 2 ? 0.05 : -0.20); g.tube([h, mix3(h, a, 0.5), a, mix3(a, b, 0.5), b, mix3(b, c, 0.5), c], [w, w * 1.1, w * 0.85, w * 0.8, w * 0.6, w * 0.45, w * 0.22], 8, (u, v) => [4, u, v, (k + 1) * s]); }); }
  const mat = raw(U, `${VERT}
in vec3 position, normal; in vec4 aM; out vec3 vP,vN; out vec4 vM; uniform float uGrab;
void main(){ vec3 q=position; if(aM.x>3.5&&abs(aM.w)<2.5){ float s=sign(aM.w); vec3 h=vec3(.17*s,.22,.15); vec3 d=q-h; float L=length(d); float a=(uGrab*.75*min(L,1.)+.04*sin(uT*2.3+aM.w))*s; float c=cos(a),z=sin(a); d.xz=vec2(c*d.x-z*d.z,z*d.x+c*d.z); d.y+=.32*uGrab*L+.02*sin(uT*3.+aM.w*2.)*L; q=h+d; } vec4 w=modelMatrix*vec4(q,1.); vP=w.xyz; vN=normalize(mat3(modelMatrix)*normal); vM=aM; gl_Position=projectionMatrix*viewMatrix*w; }`, `${FRAG}
in vec3 vP,vN; in vec4 vM;
void main(){ if(uPass>.5){ o=vec4(1.); return; } float e=eyes(gl_FragCoord.xy); vec3 V=normalize(uCam-vP),N=normalize(vN); if(dot(N,V)<0.) N=-N; float id=floor(vM.x+.5); vec3 a=vec3(.90,.89,.84); float uv=.80,gl=.30; if(id<1.5){ a=mix(a,vec3(.86,.80,.62),.5*smoothstep(.45,.75,vn(vP*9.))); a=mix(a,vec3(.93,.70,.74),.55*smoothstep(.62,.78,abs(vM.y))*smoothstep(.5,-.4,vM.z)); } if(id>2.5&&id<3.5){ a=vec3(.03,.02,.03); uv=.05; gl=1.2; } a*=.92+.12*vn(vP*22.); vec3 A=eye(a,uv,e); vec3 c=leafy(vP,N,V,A*.92,A*.35,gl,mix(.55,1.,sat(N.y*.5+.6)),shadow(vP,N,gl_FragCoord.xy),e); c+=A*vec3(.10,.22,.62)*e*.55*(id<2.5||id>3.5?1.:0.); o=vec4(haze(c,vP,e),1.); }`, { uGrab: { value: 0 } });
  const m = new THREE.Mesh(g.build(), mat); m.frustumCulled = false; m.matrixAutoUpdate = false;
  return { root: m, pose(p, f, u, s, grab) { f = norm(f); const x = norm(cross(u, f)), y = cross(f, x); m.matrix.set(x[0] * s, y[0] * s, f[0] * s, p[0], x[1] * s, y[1] * s, f[1] * s, p[1], x[2] * s, y[2] * s, f[2] * s, p[2], 0, 0, 0, 1); m.matrixWorldNeedsUpdate = true; mat.uniforms.uGrab.value = grab; } };
}
