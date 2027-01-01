// The lens: motion blur from how far each point moved, depth of field, bloom,
// sun shafts, a filmic curve, the ring of facets as the eyes change, clean edges.
import * as THREE from 'three';
const V = `in vec3 position; out vec2 v; void main(){ v=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }`;
const H = `precision highp float; precision highp sampler2D; in vec2 v; out vec4 o;
float sst(float a,float b,float x){ x=clamp((x-a)/(b-a),0.,1.); return x*x*(3.-2.*x); }
#define smoothstep sst
float ign(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }
`;
export function createPost(renderer, { samples = 0 } = {}) {
  const tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), sc = new THREE.Scene(), quad = new THREE.Mesh(tri); quad.frustumCulled = false; sc.add(quad);
  const mk = (frag, uniforms) => new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: V, fragmentShader: H + frag, uniforms, depthTest: false, depthWrite: false });
  const half = { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }, rt = (o = half) => new THREE.WebGLRenderTarget(4, 4, o);
  const main = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: true, samples }); main.depthTexture = new THREE.DepthTexture(4, 4, THREE.FloatType);
  const shadow = new THREE.WebGLRenderTarget(2048, 2048, { depthBuffer: true }); shadow.depthTexture = new THREE.DepthTexture(2048, 2048, THREE.FloatType);
  const mb = rt(), h1 = rt(), h2 = rt(), h3 = rt(), q1 = rt(), q2 = rt(), r1 = rt(), e1 = rt(), e2 = rt(), ldr = rt({ depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
  const T = (t) => ({ value: t }), px = () => ({ value: new THREE.Vector2() });
  const lens = { uNF: px(), uFA: px() }; // near and far; focus and aperture
  const COC = `uniform vec2 uNF,uFA; float lin(float d){ float z=d*2.-1.; return 2.*uNF.x*uNF.y/(uNF.y+uNF.x-z*(uNF.y-uNF.x)); } float coc(float d,float a){ if(a<.5) return -.0011; float L=lin(d); return clamp(uFA.y*(L-uFA.x)/max(L,1e-5),-1.,1.)*.62; }`;
  const motion = mk(`uniform sampler2D tC,tD; uniform mat4 uInv,uPrev; uniform float uK,uS; void main(){ vec4 c=texture(tC,v); float d=texture(tD,v).r; vec2 vel=vec2(0.); if(c.a>.5){ vec4 w=uInv*vec4(v*2.-1.,d*2.-1.,1.); w/=w.w; vec4 q=uPrev*w; if(q.w>0.) vel=(v-(q.xy/q.w*.5+.5))*uK; } float l=length(vel); if(l>.045) vel*=.045/l; if(l<.0006){ o=vec4(min(c.rgb,40.),c.a); return; } vec3 s=vec3(0.); float w=0.,j=fract(ign(gl_FragCoord.xy)+uS*.618)-.5; for(int i=0;i<11;i++){ vec2 p=v+vel*((float(i)+j)/10.-.5); vec4 a=texture(tC,p); float k=a.a>.5?1.:0.; s+=min(a.rgb,40.)*k; w+=k; } o=vec4(w>0.?s/w:c.rgb,c.a); }`, { tC: T(main.texture), tD: T(main.depthTexture), uInv: { value: new THREE.Matrix4() }, uPrev: { value: new THREE.Matrix4() }, uK: { value: 0.5 }, uS: { value: 0 } });
  const down = mk(`${COC} uniform sampler2D tC,tD; uniform vec2 uP; void main(){ vec3 s=vec3(0.); float c=0.; for(int i=0;i<4;i++){ vec2 q=v+(vec2(i&1,i>>1)-.5)*uP; vec4 a=texture(tC,q); float k=coc(texture(tD,q).r,a.a); s+=min(a.rgb,9.); c=i==0||abs(k)<abs(c)?k:c; } o=vec4(s*.25,c); }`, { ...lens, tC: T(mb.texture), tD: T(main.depthTexture), uP: px() });
  const dof = mk(`uniform sampler2D tH; uniform vec2 uA; uniform float uMaxR,uRot,uN; void main(){ vec4 c0=texture(tH,v); float r0=abs(c0.a); vec3 s=c0.rgb; float w=1.; float rn=ign(gl_FragCoord.xy)*6.283+uRot; float nw=0.;
    for(float i=1.;i<=96.;i++){ if(i>uN) break; float r=sqrt(i/uN)*uMaxR,a=i*2.399963+rn; vec4 t=texture(tH,v+vec2(cos(a),sin(a))*r*uA); float ct=abs(t.a); if(t.a<-.004) nw+=smoothstep(r-.002,r+.002,ct); if(t.a>c0.a) ct=min(ct,max(r0,-t.a)*1.6+.0008); float k=smoothstep(r-.0022,r+.0022,ct); s+=t.rgb*k; w+=k; } o=vec4(s/w,max(r0,smoothstep(.03,.40,nw/uN)*.012)); }`, { tH: T(h1.texture), uA: px(), uMaxR: { value: 0.02 }, uRot: { value: 0 }, uN: { value: 40 } });
  const fill = mk(`uniform sampler2D tH; uniform vec2 uP; void main(){ vec4 c=texture(tH,v); vec4 s=c*2.; float w=2.; float k=smoothstep(.0015,.006,c.a); if(k>0.) for(int i=0;i<8;i++){ float a=float(i)*.7854; vec2 q=vec2(cos(a),sin(a))*(i%2==0?1.35:2.3)*uP; vec4 t=texture(tH,v+q); s+=t*k; w+=k; } o=vec4(s.rgb/w,c.a); }`, { tH: T(h3.texture), uP: px() });
  const bright = mk(`uniform sampler2D tH; uniform vec2 uP; void main(){ vec3 s=vec3(0.); for(int i=0;i<4;i++){ vec3 a=texture(tH,v+(vec2(i&1,i>>1)-.5)*uP*2.).rgb; float l=max(a.r,max(a.g,a.b)); s+=a*smoothstep(.95,2.6,l); } o=vec4(s*.25,1.); }`, { tH: T(h2.texture), uP: px() });
  const blur = mk(`uniform sampler2D tH; uniform vec2 uD; void main(){ vec3 s=texture(tH,v).rgb*.196; s+=(texture(tH,v+uD*1.41).rgb+texture(tH,v-uD*1.41).rgb)*.297; s+=(texture(tH,v+uD*3.29).rgb+texture(tH,v-uD*3.29).rgb)*.094; s+=(texture(tH,v+uD*5.2).rgb+texture(tH,v-uD*5.2).rgb)*.011; o=vec4(s,1.); }`, { tH: T(null), uD: px() });
  const rays = mk(`uniform sampler2D tH; uniform vec2 uL; void main(){ vec2 d=(uL-v)*.05; vec2 q=v+d*fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453); vec3 s=vec3(0.); float w=1.,W=0.; for(int i=0;i<18;i++){ vec2 c=clamp(q,.002,.998); vec3 a=texture(tH,c).rgb; s+=a*w; W+=w; w*=.93; q+=d; } o=vec4(s/W,1.); }`, { tH: T(q1.texture), uL: px() });
  const comp = mk(`uniform sampler2D tC,tD,tH,tQ,tE,tR; uniform float uRay,uSeed,uExp,uVig,uSharp; uniform vec4 uWipe; uniform vec2 uRes; ${COC}
    float h21(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
    vec3 facet(vec2 p,float S){ vec2 s=vec2(1.,1.7320508); p/=S; vec2 a=mod(p,s)-s*.5,b=mod(p-s*.5,s)-s*.5; vec2 g=dot(a,a)<dot(b,b)?a:b; vec2 q=abs(g); float e=max(dot(q,vec2(.5,.8660254)),q.x); return vec3((p-g)*S,e*2.); }
    vec3 aces(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
    vec3 scene(vec2 v){ vec4 A=texture(tC,v); vec3 a=min(A.rgb,9.); vec4 b=texture(tH,v); float c=max(abs(coc(texture(tD,v).r,A.a)),A.a<.5?0.:b.a*.6); return mix(a,b.rgb,smoothstep(.0012,.0042,c)); }
    void main(){ vec3 x; float rim=0.; if(uSharp>.5){ vec3 f=facet(gl_FragCoord.xy,uRes.y/62.); vec2 c=f.xy/uRes, k=vec2(uRes.y/62.*.27)/uRes; x=(texture(tH,c).rgb*2.+texture(tH,c+k*vec2(1,0)).rgb+texture(tH,c-k*vec2(1,0)).rgb+texture(tH,c+k*vec2(0,1)).rgb+texture(tH,c-k*vec2(0,1)).rgb)/6.; x*=1.-.5*smoothstep(.80,1.,f.z); } else x=scene(v);
      if(uWipe.z>0.&&uWipe.z<1.){ vec3 f=facet(gl_FragCoord.xy,uWipe.w); vec2 c=f.xy/uRes-.5; float as=uRes.x/uRes.y; float d=length(c*vec2(as,1.))/length(vec2(as,1.)*.5); float k=(uWipe.z*1.5-d*.95-.30*h21(floor(f.xy*.5)))/.2; float w=smoothstep(0.,.35,k)*(1.-smoothstep(.65,1.3,k)); rim=w*smoothstep(.86,.97,f.z); x*=1.+.20*w; x+=vec3(1.,.96,.88)*rim*.55; }
      x+=texture(tR,v).rgb*uRay; x+=texture(tQ,v).rgb*.16+texture(tE,v).rgb*.22; x*=uExp; vec2 q=v-.5; x*=1.-uVig*dot(q,q)*1.1; x=aces(x*.80); x=pow(x,vec3(1./2.2)); x=mix(x,x*x*(3.-2.*x),.34); float lu=dot(x,vec3(.299,.587,.114)); x=max(mix(vec3(lu),x,1.10),0.); float g=fract(sin(dot(gl_FragCoord.xy+uSeed*17.3,vec2(12.9898,78.233)))*43758.5453); x+=(g-.5)*.010; o=vec4(x,dot(x,vec3(.299,.587,.114))); }`,
    { ...lens, tC: T(mb.texture), tD: T(main.depthTexture), tH: T(h2.texture), tQ: T(q1.texture), tE: T(e1.texture), tR: T(r1.texture), uRay: { value: 0 }, uSeed: { value: 0 }, uExp: { value: 1 }, uVig: { value: 0.5 }, uSharp: { value: 0 }, uWipe: { value: new THREE.Vector4() }, uRes: px() });
  const fxaa = mk(`uniform sampler2D tH; uniform vec2 uP; void main(){ float m=texture(tH,v).a, a=texture(tH,v+vec2(-1,-1)*uP).a, b=texture(tH,v+vec2(1,-1)*uP).a, c=texture(tH,v+vec2(-1,1)*uP).a, d=texture(tH,v+uP).a; float lo=min(m,min(min(a,b),min(c,d))), hi=max(m,max(max(a,b),max(c,d))); if(hi-lo<.045){ o=vec4(texture(tH,v).rgb,1.); return; }
    vec2 dir=vec2(-((a+b)-(c+d)),((a+c)-(b+d))); float rd=max((a+b+c+d)*.03125,.0078); dir=clamp(dir/(min(abs(dir.x),abs(dir.y))+rd),-8.,8.)*uP; vec3 A=.5*(texture(tH,v+dir*(1./3.-.5)).rgb+texture(tH,v+dir*(2./3.-.5)).rgb), B=A*.5+.25*(texture(tH,v-dir*.5).rgb+texture(tH,v+dir*.5).rgb); float l=dot(B,vec3(.299,.587,.114)); o=vec4(l<lo||l>hi?A:B,1.); }`, { tH: T(ldr.texture), uP: px() });
  const pass = (m, t) => { quad.material = m; renderer.setRenderTarget(t); renderer.render(sc, cam); };
  let W = 0, Hh = 0; const prev = new THREE.Matrix4(), cur = new THREE.Matrix4(), lp = new THREE.Vector4();
  function size(w, h) { if (w === W && h === Hh) return; W = w; Hh = h; main.setSize(w, h); mb.setSize(w, h); ldr.setSize(w, h); for (const [k, L] of [[2, [h1, h2, h3]], [4, [q1, q2, r1]], [16, [e1, e2]]]) for (const t of L) t.setSize(Math.ceil(w / k), Math.ceil(h / k)); }
  const two = (a, b, dx, dy) => { blur.uniforms.tH.value = a.texture; blur.uniforms.uD.value.set(dx, 0); pass(blur, b); blur.uniforms.tH.value = b.texture; blur.uniforms.uD.value.set(0, dy); pass(blur, a); };
  /** opt.prev: the camera's view-projection one shutter ago, or null to use the last frame drawn. */
  function render(world, w, h, opt = {}, target = null) {
    size(w, h); renderer.autoClear = false; world.shadows(renderer, shadow);
    const { camera, U, view } = world; renderer.setRenderTarget(main); renderer.clear(true, true, true); renderer.render(world.scene, camera);
    cur.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); const M = motion.uniforms; M.uInv.value.copy(cur).invert(); M.uPrev.value.copy(opt.prev || (opt.cut ? cur : prev)); M.uK.value = opt.shutter ?? view.shutter ?? 0.45; M.uS.value = opt.seed || 0; prev.copy(cur); pass(motion, mb);
    lens.uNF.value.set(camera.near, camera.far); lens.uFA.value.set(view.focus, view.aper); down.uniforms.uP.value.set(1 / w, 1 / h); pass(down, h1);
    dof.uniforms.uA.value.set(h / w, 1); dof.uniforms.uMaxR.value = Math.min(0.03, view.aper * 1.25 + 0.003); dof.uniforms.uRot.value = opt.seed || 0; dof.uniforms.uN.value = opt.taps ?? 36; pass(dof, h3); fill.uniforms.uP.value.set(2 / w, 2 / h); pass(fill, h2);
    bright.uniforms.uP.value.set(2 / w, 2 / h); pass(bright, q1);
    const s = U.uSun.value, c = U.uCam.value, out = view.inHive < 0.5; if (out) lp.set(c.x + s.x * 5000, c.y + s.y * 5000, c.z + s.z * 5000, 1); else lp.set(0, 43.4, 0, 1); lp.applyMatrix4(cur); const front = lp.w > 0; rays.uniforms.uL.value.set(lp.x / lp.w * 0.5 + 0.5, lp.y / lp.w * 0.5 + 0.5); pass(rays, r1); two(r1, q2, 4 / w, 4 / h);
    two(q1, q2, 4 / w, 4 / h); blur.uniforms.tH.value = q1.texture; blur.uniforms.uD.value.set(16 / w, 0); pass(blur, e2); blur.uniforms.tH.value = e2.texture; blur.uniforms.uD.value.set(0, 16 / h); pass(blur, e1); two(e1, e2, 28 / w, 28 / h);
    const u = comp.uniforms, f = view.f, sd = f[0] * s.x + f[1] * s.y + f[2] * s.z; u.uRay.value = front ? (out ? 0.20 * Math.max(0, sd - 0.25) / 0.75 : 0.22) : 0; u.uSeed.value = opt.seed || 0; u.uExp.value = view.expo * (opt.exposure ?? 1); u.uSharp.value = opt.beeSharp ? 1 : 0; u.uWipe.value.copy(U.uWipe.value); u.uRes.value.set(w, h);
    pass(comp, ldr); fxaa.uniforms.uP.value.set(1 / w, 1 / h); pass(fxaa, target); renderer.setRenderTarget(null);
  }
  return { render };
}
