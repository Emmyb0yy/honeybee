// Shader text shared by every material: noise, the two kinds of eyes, the sky,
// sunlight with shadows, and the light inside the hive.
export const HEAD = `
precision highp float; precision highp int; precision highp sampler2D;
uniform vec3 uCam, uSun; uniform float uT, uPass, uIn, uGlow; uniform vec4 uWipe; uniform vec2 uRes;
uniform mat4 uShM; uniform sampler2D tSh; uniform float uShOn;
float sst(float a,float b,float x){ x=clamp((x-a)/(b-a),0.,1.); return x*x*(3.-2.*x); }
#define smoothstep sst
float sat(float x){ return clamp(x,0.,1.); }
float sq(float x){ return x*x; }
float h11(float p){ p=fract(p*.1031); p*=p+33.33; p*=p+p; return fract(p); }
float h21(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float h31(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.x+p.y)*p.z); }
float vn2(vec2 x){ vec2 i=floor(x),f=fract(x); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
float vn(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.-2.*f); return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fbm2(vec2 p){ float s=.5*vn2(p); p=mat2(.8,.6,-.6,.8)*p*2.03; s+=.25*vn2(p); p=mat2(.8,.6,-.6,.8)*p*2.01; s+=.125*vn2(p); p=mat2(.8,.6,-.6,.8)*p*2.02; s+=.0625*vn2(p); return s/.9375; }
float land(vec2 p){ return 5.*sin(p.x*.0061+1.3)*cos(p.y*.0053+.4)+2.2*sin(p.x*.017+p.y*.013)+14.*(1.-cos(min(length(p-vec2(-250.,550.))/2600.,1.)*3.14159265))-5.; }
`;
// uWipe = (from, to, progress 0..1, facet size in pixels). 0 is human eyes, 1 is bee eyes.
export const EYE = `
vec3 facet(vec2 p){ // centre of the six-sided facet a pixel falls in, and how close it is to the rim
  vec2 s=vec2(1.,1.7320508); p/=uWipe.w; vec2 a=mod(p,s)-s*.5, b=mod(p-s*.5,s)-s*.5; vec2 g=dot(a,a)<dot(b,b)?a:b; vec2 q=abs(g); float e=max(dot(q,vec2(.5,.8660254)),q.x); return vec3((p-g)*uWipe.w,e*2.); }
float eyes(vec2 px){ if(uWipe.z<=0.) return uWipe.x; if(uWipe.z>=1.) return uWipe.y; vec3 f=facet(px); vec2 c=f.xy/uRes-.5; float d=length(c*vec2(uRes.x/uRes.y,1.))/length(vec2(uRes.x/uRes.y,1.)*.5); float k=(uWipe.z*1.5-d*.95-.30*h21(floor(f.xy*.5)))/.2; return mix(uWipe.x,uWipe.y,sat(k)); }
// h is what we see, uv is how much ultraviolet the surface returns. For the bee
// view green light is drawn red, blue drawn green, ultraviolet drawn blue.
vec3 eye(vec3 h,float uv,float e){ if(e<=0.) return h; vec3 b=vec3(h.g*.94+h.r*.03,h.b*1.06,uv*1.15); float l=dot(b,vec3(.34,.44,.22)); b=mix(vec3(l),b,.86); return mix(h,b,e); }
// Leaves are the backdrop a bee's colour vision is set against, so they are drawn close to grey.
vec3 eyeLeaf(vec3 h,float e){ if(e<=0.) return h; float l=h.g*.80+h.b*.2; return mix(h,vec3(l*.80,l*.90,l*.93),e); }
`;
export const LIGHT = `
vec3 sunCol(float e){ return mix(vec3(3.0,2.42,1.66),vec3(2.35,2.4,2.55),e); }
vec3 zen(float e){ return mix(vec3(.20,.42,.80),vec3(.30,.36,.86),e); }
vec3 hor(float e){ return mix(vec3(.80,.88,.93),vec3(.80,.80,1.0),e); }
vec3 skyLo(vec3 d,float e){ float y=max(d.y,0.); vec3 c=mix(hor(e),zen(e),1.-exp(-y*2.6)); float g=sat(dot(d,uSun)); c+=mix(vec3(1.,.78,.46),vec3(.75,.72,1.),e)*(.55*pow(g,7.)+.9*pow(g,60.)); return c; }
vec3 amb(vec3 N,float e){ float k=N.y*.5+.5; vec3 lo=mix(vec3(.10,.13,.05),vec3(.12,.125,.125),e); vec3 hi=mix(vec3(.42,.56,.76),vec3(.50,.53,.76),e); return mix(lo,hi,k*k*(3.-2.*k)*.85+.15*k); }
float shadow(vec3 p,vec3 N,vec2 px){ if(uShOn<.5) return 1.; vec4 q=uShM*vec4(p+N*.12,1.); vec3 s=q.xyz*.5+.5; vec2 ed=abs(s.xy-.5); float w=1.-smoothstep(.40,.495,max(ed.x,ed.y)); if(w<=0.||s.z>1.) return 1.; float a=6.283*fract(52.9829189*fract(dot(px,vec2(.06711056,.00583715)))),r=0.; for(int i=0;i<6;i++){ float t=a+float(i)*2.399963, m=sqrt((float(i)+.5)/6.)*2.1/2048.; r+=step(s.z-.0011,texture(tSh,s.xy+vec2(cos(t),sin(t))*m).r); } return mix(1.,r/6.,w); }
// inside the hive: daylight from the slot ahead, soaked up and spread by the wax
const vec3 SLOT=vec3(1.,43.4,-1.0);
vec3 hiveLight(vec3 p,vec3 N,float wrap){ vec3 l=SLOT-p; float d=length(l); l/=d; float w=sat((dot(N,l)+wrap)/(1.+wrap)); float f=1./(1.+sq(d/13.)); vec3 c=vec3(1.,.83,.56)*w*f*3.3*uGlow; c+=mix(vec3(.62,.34,.11),vec3(.98,.66,.30),N.x*.5+.5)*(.40+.55*f)*uGlow; return c; }
vec3 haze(vec3 c,vec3 p,float e){ vec3 d=p-uCam; float L=length(d); d/=L; float k=1.-exp(-pow(L/5200.,1.1)); return mix(c,skyLo(normalize(vec3(d.x,max(d.y,.01),d.z)),e)*.93,k); }
// something thin and alive in sunlight: soft front light, light leaking through from behind, a sheen
vec3 leafy(vec3 p,vec3 N,vec3 V,vec3 alb,vec3 thru,float gloss,float ao,float sh,float e){ if(dot(N,V)<0.) N=-N; float nl=dot(N,uSun); vec3 S=sunCol(e); vec3 c=alb*(S*sh*sat(nl)*.80+amb(N,e)*ao); float bk=sat(-nl)*.75+.25*pow(sat(dot(-V,uSun)),3.); c+=thru*S*sh*bk*1.05; c+=thru*amb(-N,e)*.30*ao; vec3 H=normalize(uSun+V); float fr=pow(1.-sat(dot(N,V)),4.); c+=(S*sh*pow(sat(dot(N,H)),38.)*.55*step(0.,nl)+amb(reflect(-V,N),e)*(.03+.35*fr)*ao)*gloss; return c; }
vec3 solid(vec3 p,vec3 N,vec3 V,vec3 alb,float gloss,float pw,float ao,float sh,float e){ float nl=dot(N,uSun); vec3 S=sunCol(e); vec3 c=alb*(S*sh*sat((nl+.12)/1.12)*.85+amb(N,e)*ao); vec3 H=normalize(uSun+V); float fr=pow(1.-sat(dot(N,V)),4.); c+=(S*sh*pow(sat(dot(N,H)),pw)*step(0.,nl)+amb(reflect(-V,N),e)*(.05+.6*fr)*ao)*gloss; return c; }
`;
export const VERT = `${HEAD}
uniform mat4 modelMatrix, viewMatrix, projectionMatrix;
vec3 wind(vec3 p,float s){ float a=sin(uT*1.1+p.x*.013+p.z*.017)+.5*sin(uT*2.3+p.x*.031-p.z*.021+s*6.); float b=.35*sin(uT*4.7+s*40.); return vec3(.55,0.,.35)*a+vec3(.3,0.,-.4)*b; }
vec3 rotY(vec3 v,float a){ float c=cos(a),s=sin(a); return vec3(c*v.x+s*v.z,v.y,-s*v.x+c*v.z); }
mat3 toAxis(vec3 n){ vec3 t=normalize(abs(n.y)<.999?vec3(n.y,-n.x,0.):vec3(1.,0.,0.)); t=normalize(t-n*dot(t,n)); return mat3(t,n,cross(t,n)); }
`;
export const FRAG = `${HEAD}${EYE}${LIGHT}
out vec4 o;
`;
