import * as THREE from 'three';
import {mergeGeometries,mergeVertices} from '../lib/BufferGeometryUtils.js';
import {NOISE,LAND,SPINES,AT,DRIFT,coastline,dropCoast,regionTex} from './ground.js';
const $=s=>document.querySelector(s),B=document.body,Q=new URLSearchParams(location.search);
const still=matchMedia('(prefers-reduced-motion:reduce)').matches;
const coarse=matchMedia('(pointer:coarse)').matches;
const {PI,sin,cos,hypot,min,max,abs,exp,pow,floor,atan2,sqrt}=Math,TAU=PI*2,D=PI/180;
const cl=(x,a=0,b=1)=>x<a?a:x>b?b:x,mix=(a,b,t)=>a+(b-a)*t,ss=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x)};
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
let seed=7;const R=()=>{seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const RR=(a,b)=>a+R()*(b-a);
const h2=(x,y)=>{let n=Math.imul(x,374761393)+Math.imul(y,668265263)|0;n=Math.imul(n^n>>>13,1274126177);return((n^n>>>16)>>>0)/4294967296};
const vn=(x,y)=>{const i=floor(x),j=floor(y),u=x-i,v=y-j,a=u*u*(3-2*u),b=v*v*(3-2*v);return mix(mix(h2(i,j),h2(i+1,j),a),mix(h2(i,j+1),h2(i+1,j+1),a),b)};
const fbm=(x,y,o=4)=>{let s=0,a=.5;for(let i=0;i<o;i++){s+=a*vn(x,y);x=x*2.03+17.1;y=y*2.03+9.7;a*=.5}return s};
const col=h=>new THREE.Color(h);

/* ---------- light, haze and paint shared by every surface ---------- */
const SEA=-34,HEAD=352;                       // straight ahead is 352 degrees; the sun is west, 19 degrees up
const sunYaw=-96*D,sunAlt=19*D;
const SUN=V(sin(sunYaw)*cos(sunAlt),sin(sunAlt),-cos(sunYaw)*cos(sunAlt)).normalize();
const EYE=V(0,1.27,0);
const U={uSun:{value:SUN},uTime:{value:0},uMood:{value:0},uEye:{value:EYE},uS0:{value:null},uS1:{value:null},uM0:{value:new THREE.Matrix4},uM1:{value:new THREE.Matrix4}};
const COMMON=/*glsl*/`
precision highp float;
#ifndef FRAG
#define gl_Position_ (c.xy*4096.)
#else
#define gl_Position_ gl_FragCoord.xy
#endif
uniform vec3 uSun,uEye;uniform float uTime,uMood;uniform highp sampler2D uS0,uS1;uniform mat4 uM0,uM1;
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float f2(vec2 p){return n2(p)*.55+n2(p*2.1+7.3)*.28+n2(p*4.3+3.1)*.17;}
float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
vec3 hazeCol(vec3 d){vec2 a=normalize(d.xz+1e-5),b=normalize(uSun.xz);float s=dot(a,b)*.5+.5;
 return mix(mix(vec3(.72,.60,.66),vec3(.95,.80,.66),smoothstep(.0,.55,s)),vec3(1.35,.88,.50),pow(s,3.));}
vec3 haze(vec3 c,vec3 P){vec3 d=P-uEye;float l=length(d);float f=.50*(1.-exp(-l/560.))+.22*(1.-exp(-l/6500.));vec3 h=hazeCol(d);h=mix(h,vec3(.43,.62,.74),.62*smoothstep(60.,2500.,l)*(1.-pow(dot(normalize(d.xz),normalize(uSun.xz))*.5+.5,4.)));return mix(c,h,f);}
float pcf(highp sampler2D s,vec3 c,float r,float b){float a=0.;float q=fract(52.9829*fract(dot(gl_Position_,vec2(.06711,.00584))))*6.283;mat2 m=mat2(cos(q),sin(q),-sin(q),cos(q));
 for(int i=0;i<14;i++){float k=(float(i)+.5)/14.;float t=float(i)*2.4;a+=step(c.z-b,texture2D(s,c.xy+m*vec2(cos(t),sin(t))*sqrt(k)*r).r);}return a/14.;}
float inb(vec3 c){vec2 q=abs(c.xy-.5);return 1.-smoothstep(.46,.495,max(q.x,q.y));}
float clouds(vec3 P){float l=length(P.xz);float c=smoothstep(.38,.62,f2(P.xz*.0065+vec2(4.2+uTime*.006,1.7)));return mix(1.,mix(.34,1.,c),smoothstep(34.,95.,l));}
float shadow(vec3 P,vec3 N){vec3 q=P+N*.035;vec3 c=(uM0*vec4(q,1.)).xyz;float w=inb(c),a=1.,b=1.;
 if(w>0.)a=pcf(uS0,c,.0011,.0006);
 if(w<1.){vec3 e=(uM1*vec4(P+N*1.3,1.)).xyz;if(inb(e)>0.)b=pcf(uS1,e,.0011,.0022);}
 return mix(b,a,w)*clouds(P);}
vec3 amb(vec3 n){return mix(vec3(.26,.31,.27),vec3(.40,.60,.86),n.y*.5+.5)*.56+vec3(.16,.08,.03)*max(0.,dot(n,uSun));}
vec3 lit(vec3 alb,vec3 N,float sh,float wrap){float d=dot(N,uSun);float w=smoothstep(-wrap,1.,d);w=mix(w,max(d,0.),.35);
 vec3 c=alb*(amb(N)+vec3(3.45,2.38,1.22)*w*sh);
 float e=smoothstep(-wrap-.05,.12,d)*(1.-smoothstep(.12,.5,d));   // warm bleed at the terminator
 return c+alb*vec3(.55,.18,.04)*e*sh;}
vec3 film(vec3 c){c*=.80;c=(c*(2.2*c+.06))/(c*(2.1*c+.62)+.13);float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,1.06);c=pow(clamp(c,0.,1.),vec3(1./2.2));vec3 dk=pow(c,vec3(1.35))*vec3(.60,.50,.62)+vec3(.030,.045,.085);return mix(c,dk,uMood);}
`;
const mats=[];
function SM(o){const m=new THREE.ShaderMaterial({...o,uniforms:{...U,...(o.uniforms||{})},vertexShader:COMMON+o.vertexShader,fragmentShader:'#define FRAG\n'+COMMON+o.fragmentShader});mats.push(m);return m}
// painted solid: vertex colour, clay grain, optional sway / sprig normals / light through leaves
function solid({grain=[6,.25,.18],trans=0,sway=0,sprig=0,wrap=.35,side=THREE.FrontSide,spec=0}={}){
 return SM({side,vertexColors:true,defines:{...(sprig?{SPRIG:1}:{}),...(sway?{SWAY:1}:{})},uniforms:{uGr:{value:V(...grain)},uK:{value:new THREE.Vector4(trans,sway,wrap,spec)}},
 vertexShader:/*glsl*/`
 uniform vec4 uK;varying vec3 vP,vN,vC,vL;
 #ifdef SPRIG
 attribute vec4 aN;
 #endif
 void main(){vec4 p=vec4(position,1.);vec3 n=normal;vC=color;
 #ifdef USE_INSTANCING
 p=instanceMatrix*p;n=mat3(instanceMatrix)*n;
 #endif
 #ifdef SPRIG
 n=mix(normalize(n),aN.xyz,.78);vC*=aN.w;
 #endif
 vL=position;p=modelMatrix*p;n=mat3(modelMatrix)*n;
 #ifdef SWAY
 float g=n2(p.xz*.35+vec2(uTime*.9,uTime*.4))-.5;float g2=sin(uTime*2.1+p.x*3.+p.y*4.+p.z*2.);
 p.xyz+=vec3(g*1.6+g2*.12,g2*.10,g*.5)*uK.y;
 #endif
 vP=p.xyz;vN=normalize(n);gl_Position=projectionMatrix*viewMatrix*p;}`,
 fragmentShader:/*glsl*/`
 uniform vec3 uGr;uniform vec4 uK;varying vec3 vP,vN,vC,vL;
 void main(){vec3 N=normalize(vN);vec3 V=normalize(uEye-vP);
 #ifndef SPRIG
 if(!gl_FrontFacing)N=-N;
 vec3 q=vL*uGr.x;float g=n3(q)*.6+n3(q*2.7)*.4;
 N=normalize(N+(vec3(n3(q*1.7+3.),n3(q*1.7+9.),n3(q*1.7+17.))-.5)*uGr.z);
 vec3 alb=vC*(1.+(g-.5)*2.*uGr.y);
 #else
 vec3 alb=vC;
 #endif
 float sh=shadow(vP,N);vec3 c=lit(alb,N,sh,uK.z);
 float t=pow(max(0.,dot(-V,uSun)),3.)+.35*max(0.,-dot(N,uSun));c+=alb*vec3(1.9,1.75,.55)*t*uK.x*mix(.25,1.,sh);
 vec3 H=normalize(uSun+V);c+=vec3(1.3,1.,.7)*pow(max(dot(N,H),0.),30.)*uK.w*sh;
 float rim=pow(1.-max(dot(N,V),0.),3.);c+=alb*vec3(.35,.42,.5)*rim*.5;
 gl_FragColor=vec4(film(haze(c,vP)),1.);}`})}

/* ---------- the land ---------- */
const HW=3.15;
const roadPts=[[-70,190,16],[-34,130,9],[-12,76,4],[1.5,36,1.3],[4.1,14,.25],[4.4,0,0],[4.3,-9,-.35],[3.2,-20,-1.05],[-1.2,-33,-2.3],[-10,-47,-4.2],[-20,-65,-6.6],[-23,-88,-8.8],[-12,-110,-10],[6,-128,-11],[14,-150,-12.4],[2,-176,-13],[-28,-192,-11],[-62,-200,-6],[-92,-216,-3],[-125,-250,-8]];
const roadCurve=new THREE.CatmullRomCurve3(roadPts.map(p=>V(p[0],p[2],p[1])),false,'centripetal');
const RN=620,RP=roadCurve.getSpacedPoints(RN),RL=roadCurve.getLength();
const rs=new Float32Array((RN+1)*6);
RP.forEach((p,i)=>{const a=RP[max(0,i-1)],b=RP[min(RN,i+1)];let tx=b.x-a.x,tz=b.z-a.z;const l=hypot(tx,tz);rs.set([p.x,p.y,p.z,tx/l,tz/l,i*RL/RN],i*6)});
const road=(x,z)=>{let bi=0,bd=1e9;for(let i=0;i<=RN;i+=6){const k=i*6,dx=x-rs[k],dz=z-rs[k+2],d=dx*dx+dz*dz;if(d<bd){bd=d;bi=i}}
 bd=1e9;let b2=bi;for(let i=max(0,bi-6);i<=min(RN,bi+6);i++){const k=i*6,dx=x-rs[k],dz=z-rs[k+2],d=dx*dx+dz*dz;if(d<bd){bd=d;b2=i}}
 const k=b2*6,dx=x-rs[k],dz=z-rs[k+2],al=dx*rs[k+3]+dz*rs[k+4];const s=-dx*rs[k+4]+dz*rs[k+3];
 const n=cl(b2+(al>0?1:-1),0,RN)*6,f=min(1,abs(al)/(RL/RN));
 return{d:abs(al)>3?Math.sign(s||1)*sqrt(bd):s,y:mix(rs[k+1],rs[n+1],f),s:rs[k+5]+al}};
const roadAt=(s,off=0)=>{const f=cl(s/RL)*RN,i=min(RN-1,floor(f)),t=f-i,k=i*6,n=k+6;const tx=mix(rs[k+3],rs[n+3],t),tz=mix(rs[k+4],rs[n+4],t);
 return{x:mix(rs[k],rs[n],t)-tz*off,y:mix(rs[k+1],rs[n+1],t),z:mix(rs[k+2],rs[n+2],t)+tx*off,tx,tz}};
const S0=road(0,0).s;
const HILLS=[[-98,-152,38,46],[-165,-225,44,62],[-52,-66,9,24],[12,-158,9,28],[72,-74,17,32],[118,-180,34,58],[44,-124,6,24],[215,-230,58,80],
 [16,98,17,36],[-72,84,24,42],[98,58,27,44],[-150,28,14,46],[10,215,58,80],[-150,205,62,84],[185,150,74,92],[235,-50,56,86],[-250,90,30,80],[330,60,90,120],[60,360,95,130],[-300,300,80,130]];
function ground(x,z){
 const s=-.57*x-.82*z,r=hypot(x,z);
 let y=-30*ss(22,215,s)-42*ss(222,330,s);
 for(const h of HILLS){const a=(x-h[0])/h[3],b=(z-h[1])/h[3],q=a*a+b*b;if(q<9)y+=h[2]*exp(-q*.9)}
 y+=(fbm(x/34+5,z/34+3,3)-.44)*7*ss(10,60,r)+(vn(x/3.1,z/3.1)-.5)*.16*ss(1,7,r)+(vn(x/9,z/9)-.5)*.7*ss(5,18,r);
 y+=.06;
 const q=road(x,z),e=abs(q.d);
 const bank=q.y+.05+.22*ss(HW+.3,HW+2.2,e);
 y=mix(bank,y+.2,ss(HW+1.6,HW+(e>0&&r<20?9:15),e));
 return{y,d:q.d,e,s:q.s}}
const gy=(x,z)=>ground(x,z).y;

const scene=new THREE.Scene();
const L1=o=>{o.layers.set(1);return o};
{ // polar mesh, dense at the feet
 const m=440,n=250,pos=new Float32Array((m*n+1)*3),inf=new Float32Array((m*n+1)*2);let k=0;
 for(let i=0;i<n;i++){const r=.55*pow(760/.55,i/(n-1));for(let j=0;j<m;j++){const a=j/m*TAU,x=sin(a)*r,z=-cos(a)*r,g=ground(x,z);
  let y=g.y;if(g.e<HW+.1)y-=.05+r*.0035*ss(HW+.1,HW-.6,g.e);pos.set([x,y,z],k*3);inf.set([g.d,g.s],k*2);k++}}
 pos.set([0,gy(0,0),0],k*3);inf.set([-4.4,S0],k*2);
 const idx=[];for(let i=0;i<n-1;i++)for(let j=0;j<m;j++){const a=i*m+j,b=i*m+(j+1)%m,c=a+m,d=b+m;idx.push(a,b,c,b,d,c)}
 for(let j=0;j<m;j++)idx.push(k,(j+1)%m,j);
 const g=new THREE.BufferGeometry;g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('aI',new THREE.BufferAttribute(inf,2));g.setIndex(idx);g.computeVertexNormals();
 const M=SM({vertexShader:`attribute vec2 aI;varying vec3 vP,vN;varying vec2 vI;void main(){vP=position;vN=normal;vI=aI;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
 fragmentShader:/*glsl*/`varying vec3 vP,vN;varying vec2 vI;
 vec3 grass(vec3 P,float ste){float a=f2(P.xz*.045),b=f2(P.xz*.33+a*3.);
  vec3 c=mix(vec3(.052,.130,.045),vec3(.165,.200,.048),smoothstep(.3,.72,a));c=mix(c,vec3(.33,.265,.085),smoothstep(.52,.86,b)*.55);return c;}
 void main(){vec3 N=normalize(vN);float l=length(vP.xz);float ste=1.-N.y;
  vec3 c=grass(vP,ste);
  float tr=sin(vP.y*4.6+f2(vP.xz*.09)*9.);float hill=smoothstep(.035,.16,ste)*smoothstep(30.,80.,l)*(1.-smoothstep(.5,1.6,fwidth(vP.y*4.6)));   // sheep tracks round the slopes
  c*=1.-.20*hill*smoothstep(.2,1.,tr);N=normalize(N+vec3(0,1,0)*tr*.10*hill);
  float st=n2(vec2(vP.x*1.7+vP.z*.4,vP.z*5.1-vP.x*.6));c*=.80+.40*st;
  N=normalize(N+vec3(n2(vP.xz*2.3)-.5,0.,n2(vP.xz*2.3+31.)-.5)*.38*(1.-smoothstep(60.,240.,l)));
  float e=abs(vI.x);float gr=1.-smoothstep(3.25,4.05+n2(vP.xz*1.4)*.9,e);
  gr*=step(vP.z,104.);vec3 gv=mix(vec3(.25,.215,.17),vec3(.46,.42,.35),n2(vP.xz*21.));c=mix(c,gv,gr);
  vec2 q=vP.xz-vec2(12.6,-17.);float red=smoothstep(6.4,1.,length(q*vec2(1.,1.25)))*smoothstep(.50,.72,n2(vP.xz*9.)*.6+n2(vP.xz*2.)*.4);c=mix(c,vec3(.42,.035,.028),red*.85);
  float beach=1.-smoothstep(-33.4,-31.4,vP.y+f2(vP.xz*.1)*1.);c=mix(c,vec3(.62,.50,.33),beach);
  float cliff=smoothstep(.22,.4,ste)*smoothstep(-20.,-28.,vP.y);c=mix(c,vec3(.48,.36,.23),cliff);
  float sh=shadow(vP,N);gl_FragColor=vec4(film(haze(lit(c*mix(.72,1.,smoothstep(3.,70.,l)),N,sh,.28),vP)),1.);}`});
 const t=new THREE.Mesh(g,M);t.frustumCulled=false;scene.add(t);
}
{ // road
 const W=10,pos=[],uv=[],idx=[],N=RN*2;
 for(let i=0;i<=N;i++){for(let j=0;j<=W;j++){const u=j/W*2-1,p=roadAt(i/N*RL,u*HW);pos.push(p.x,p.y+.05-.07*u*u,p.z);uv.push(u*HW,i/N*RL-S0)}
  if(i<N)for(let j=0;j<W;j++){const a=i*(W+1)+j,b=a+W+1;idx.push(a,a+1,b,a+1,b+1,b)}}
 const g=new THREE.BufferGeometry;g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();
 const M=SM({side:2,vertexShader:`varying vec3 vP,vN;varying vec2 vU;void main(){vP=position;vN=normal;vU=uv;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
 fragmentShader:/*glsl*/`varying vec3 vP,vN;varying vec2 vU;
 void main(){if(vP.z>104.)discard;vec3 N=normalize(vN);if(N.y<0.)N=-N;float l=length(vP-uEye);float fine=1.-smoothstep(5.,26.,l);
  float chip=n2(vU*46.)*.6+n2(vU*97.)*.4;float blot=f2(vU*vec2(1.1,.25));
  vec3 c=mix(vec3(.105,.112,.128),vec3(.185,.182,.180),blot);c*=1.+(chip-.5)*1.1*fine;
  float a=abs(vU.x);float ty=exp(-pow((abs(a-1.58)-.72)*3.6,2.));c*=1.-.20*ty;
  float wear=smoothstep(.20,.50,n2(vU*vec2(15.,8.))*.5+chip*.5);float aa=max(fwidth(vU.x),.004);
  float dash=step(fract((vU.y+1.2)/10.),.32);float mid=(1.-smoothstep(.065-aa,.065+aa,a))*dash;
  float ed=1.-smoothstep(.055-aa,.055+aa,abs(a-2.82));
  c=mix(c,vec3(.80,.78,.70),max(mid,ed)*mix(.62,.97,wear));
  c=mix(c,vec3(.34,.30,.235),smoothstep(2.92,3.12,a+(n2(vU*vec2(3.,2.3))-.5)*.34)*.85);
  N=normalize(N+vec3(n2(vU*46.)-.5,0.,n2(vU*46.+9.)-.5)*.42*fine);
  vec3 V=normalize(uEye-vP);float sh=shadow(vP,vec3(0,1,0));vec3 k=lit(c,N,sh,.12);
  k+=vec3(1.1,.8,.5)*pow(max(dot(N,normalize(uSun+V)),0.),14.)*.22*sh;
  gl_FragColor=vec4(film(haze(k,vP)),1.);}`});
 const r=new THREE.Mesh(g,M);r.frustumCulled=false;scene.add(r);
}

/* ---------- making things ---------- */
function paint(g,c){const k=typeof c==='function'?c:null,cc=k?null:col(c),p=g.attributes.position,a=new Float32Array(p.count*3);for(let i=0;i<p.count;i++){const q=k?k(p.getX(i),p.getY(i),p.getZ(i)):cc;a.set([q.r,q.g,q.b],i*3)}g.setAttribute('color',new THREE.BufferAttribute(a,3));return g}
const bare=g=>{if(!g.index){const n=g.attributes.position.count;g.setIndex([...Array(n).keys()])}for(const k in g.attributes)if(!['position','normal','color'].includes(k))g.deleteAttribute(k);return g};
const merge=a=>mergeGeometries(a.map(bare));
function tube(pts,rad=8,seg=6,lump=0){ // tapered limb through [x,y,z,r]
 const c=new THREE.CatmullRomCurve3(pts.map(p=>V(p[0],p[1],p[2]))),n=(pts.length-1)*seg,pos=[],idx=[];let u=V(0,0,1);
 for(let i=0;i<=n;i++){const t=i/n,p=c.getPoint(t),d=c.getTangent(t),f=t*(pts.length-1),k=min(pts.length-2,floor(f)),r=mix(pts[k][3],pts[k+1][3],f-k);
  const s=V().crossVectors(d,abs(d.z)>.95?V(1,0,0):u).normalize(),q=V().crossVectors(s,d).normalize();
  for(let j=0;j<=rad;j++){const a=(j%rad)/rad*TAU,w=r*(1+lump*(vn(cos(a)*2+9+p.y*1.2,sin(a)*2+p.y*2)-.5)*2);pos.push(p.x+(s.x*cos(a)+q.x*sin(a))*w,p.y+(s.y*cos(a)+q.y*sin(a))*w,p.z+(s.z*cos(a)+q.z*sin(a))*w)}
  if(i<n)for(let j=0;j<rad;j++){const a=i*(rad+1)+j,b=a+rad+1;idx.push(a,b,a+1,a+1,b,b+1)}}
 const g=new THREE.BufferGeometry;g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();return g}
function loft(secs,n=28,pw=4){ // stacked rounded sections [y,halfX,halfZ,cx,cz]
 const pos=[],idx=[];secs.forEach(([y,a,b,cx=0,cz=0],i)=>{for(let j=0;j<=n;j++){const t=(j%n)/n*TAU,c=cos(t),s=sin(t),e=2/pw;pos.push(cx+Math.sign(c)*pow(abs(c),e)*a,y,cz+Math.sign(s)*pow(abs(s),e)*b)}
  if(i)for(let j=0;j<n;j++){const p=(i-1)*(n+1)+j,q=p+n+1;idx.push(p,q,p+1,p+1,q,q+1)}});
 for(const [i,f] of [[0,1],[secs.length-1,0]]){const c=pos.length/3,q=secs[i];pos.push(q[3]||0,q[0],q[4]||0);for(let j=0;j<n;j++){const p=i*(n+1)+j;f?idx.push(c,p,p+1):idx.push(c,p+1,p)}}
 const g=new THREE.BufferGeometry;g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();return g}
function ball(r,det,f){let g=new THREE.IcosahedronGeometry(1,det);g.deleteAttribute('uv');g.deleteAttribute('normal');g=mergeVertices(g,1e-4);const p=g.attributes.position;for(let i=0;i<p.count;i++){const v=V().fromBufferAttribute(p,i),k=f?f(v):1;p.setXYZ(i,v.x*r[0]*k,v.y*r[1]*k,v.z*r[2]*k)}g.computeVertexNormals();return g}
const add=(g,m,x=0,y=0,z=0,ry=0)=>{const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.rotation.y=ry;scene.add(o);return o};
function inst(g,m,list,norm){const o=new THREE.InstancedMesh(g,m,list.length);if(norm){const a=new Float32Array(list.length*4);list.forEach((l,i)=>a.set(l.n,i*4));g.setAttribute('aN',new THREE.InstancedBufferAttribute(a,4))}list.forEach((l,i)=>o.setMatrixAt(i,l.m));o.computeBoundingSphere();o.boundingSphere.radius+=1;scene.add(o);return o}
const TR=(p,q,s)=>new THREE.Matrix4().compose(p,q,typeof s==='number'?V(s,s,s):s);
const QE=(x,y,z)=>new THREE.Quaternion().setFromEuler(new THREE.Euler(x,y,z,'YXZ'));

/* ---------- the marker posts ---------- */
function post(H=1.17){
 const s=[];for(const [y,k] of [[-.2,1],[0,1],[.15,1],[.5,1],[H-.3,1],[H-.045,1],[H-.018,.965],[H-.004,.88],[H,.74]])s.push([y,.069*k,.034*k]);
 const g=paint(loft(s,48,6),(x,y)=>col('#f4efe2').lerp(col('#8d8a63'),.62*ss(.32,.0,y)));
 const b0=H-.305,b1=H-.15,b=paint(loft([[b0-.003,.0692,.0342],[b0,.0722,.0372],[b0+.004,.073,.038],[b1-.004,.073,.038],[b1,.0722,.0372],[b1+.003,.0692,.0342]],48,6),'#c32318');
 return merge([g,b])}
const paintM=solid({grain:[9,.07,.05],wrap:.42,spec:.10});
const BP=[-.58,-2.72];
let postO;{const g=post(),o=postO=add(g,paintM,BP[0],gy(...BP)+.05,BP[1],-.30);o.rotation.z=-.028;o.rotation.x=.02;
 for(const [s,off] of [[27,-4.35],[27,4.35],[54,-4.3],[54,4.3],[78,-4.3],[-24,-4.3],[-24,4.35],[-52,4.3],[3.5,4.6],[100,4.3]]){const p=roadAt(S0+s,off);const q=add(g,paintM,p.x,gy(p.x,p.z),p.z,atan2(-p.tx,-p.tz)+.1);q.rotation.z=RR(-.04,.04)}}

/* ---------- fence ---------- */
{const posts=[],bats=[],wires=[];const wood=paint(loft([[-.3,.075,.07],[.4,.072,.068],[1.1,.066,.062],[1.2,.055,.05]],12,2.3),(x,y)=>col('#8a7a64').lerp(col('#5d5848'),ss(.5,0,y)));
 const bat=paint(loft([[.08,.021,.018],[1.08,.02,.017]],8,3),'#8f8168');
 for(const [off,a,b] of [[-8.1,-60,92],[8.6,-58,66]]){let prev=null;for(let s=a;s<=b;s+=1.05){const p=roadAt(S0+s,off),y=gy(p.x,p.z),i=Math.round((s-a)/1.05);
   const m=TR(V(p.x,y,p.z),QE(RR(-.03,.03),RR(0,3),RR(-.03,.03)),1);(i%4?bats:posts).push({m});
   if(i%4==0){if(prev)for(const h of [.22,.42,.62,.82,1.02]){const l=hypot(p.x,p.z),r=.0042+l*.00030;wires.push(tube([[prev.x,prev.y+h,prev.z,r],[(prev.x+p.x)/2,(prev.y+y)/2+h-.012,(prev.z+p.z)/2,r],[p.x,y+h,p.z,r]],4,3))}prev={x:p.x,y,z:p.z}}}}
 const fm=solid({grain:[9,.4,.35]});inst(wood,fm,posts);inst(bat,fm,bats);add(paint(merge(wires),'#8e9492'),solid({grain:[1,0,0],spec:.4}))}

/* ---------- pōhutukawa ---------- */
const leafGeo=(n,len,wid,cup=.5)=>{const pos=[],nor=[],idx=[];for(let i=0;i<n;i++){const a=i/n*TAU*2.4+R(),e=mix(.15,1.15,i/n),d=V(cos(a)*cos(e),sin(e),sin(a)*cos(e)),s=V().crossVectors(d,V(0,1,0)).normalize(),u=V().crossVectors(s,d);const k=pos.length/3;
  const P=(t,w,l)=>{const p=d.clone().multiplyScalar(t*len).addScaledVector(s,w*wid).addScaledVector(u,l*len);pos.push(p.x,p.y,p.z);nor.push(u.x,u.y,u.z)};
  P(.05,0,0);P(.45,-.5,.06*cup);P(.45,.5,.06*cup);P(.45,0,-.02);P(.8,-.36,.02);P(.8,.36,.02);P(1,0,-.10*cup);
  idx.push(k,k+3,k+1,k,k+2,k+3,k+1,k+3,k+4,k+3,k+6,k+4,k+3,k+2,k+5,k+3,k+5,k+6)}
 const g=new THREE.BufferGeometry;g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));g.setIndex(idx);return g};
const pomGeo=()=>{const pos=[],nor=[],idx=[],c=[];const a0=col('#6d0714'),a1=col('#c4142a'),a2=col('#f08a4a');for(let i=0;i<34;i++){const a=i*2.39996,y=1-i/33*1.02,r=sqrt(max(0,1-y*y)),d=V(cos(a)*r,y,sin(a)*r).normalize(),s=V().crossVectors(d,V(.3,.2,1)).normalize(),k=pos.length/3,l=RR(.8,1.08);
  for(const [t,w,q] of [[0,.05,a0],[.93,.05,a1],[1.05,.055,a2]])for(const m of [-1,1]){pos.push(d.x*t*l+s.x*w*m,d.y*t*l+s.y*w*m,d.z*t*l+s.z*w*m);nor.push(d.x,d.y,d.z);c.push(q.r,q.g,q.b)}
  idx.push(k,k+1,k+2,k+1,k+3,k+2,k+2,k+3,k+4,k+3,k+5,k+4)}
 const g=new THREE.BufferGeometry;g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));g.setIndex(idx);return g};
const leafM=solid({sprig:1,sway:.035,trans:.35,side:2}),pomM=solid({sprig:1,sway:.035,trans:.75,side:2,wrap:.6}),barkM=solid({grain:[3.2,.5,.55]});
function pohutukawa(tx,tz,sc,NL,NF,sd){
 seed=sd;const ty=gy(tx,tz)-.1,blobs=[],limbs=[],core=[];
 for(let i=0;i<27;i++){const a=i*2.39996,q=sqrt((i+.6)/27),r=q*4.5;blobs.push([cos(a)*r,4.1+2.9*sqrt(max(0,1-q*q*.93))+RR(-.35,.35)-(q>.8?.7:0),sin(a)*r*.92,RR(1.15,1.7)*(1-.18*q)])}
 for(let i=0;i<7;i++){const a=i/7*TAU+.4,b=blobs[(i*3+8)%27],l=.55;limbs.push(tube([[cos(a)*.35,-.3,sin(a)*.35,.36],[cos(a)*.30+RR(-.1,.1),.6,sin(a)*.3,.25],[mix(cos(a)*.7,b[0],.25),1.7,mix(sin(a)*.7,b[2],.25),.20],[b[0]*l+RR(-.3,.3),2.9,b[2]*l+RR(-.3,.3),.15],[b[0]*.85,b[1]-.5,b[2]*.85,.07]],9,7,.22));
  const c=blobs[(i*5+14)%27];limbs.push(tube([[mix(cos(a)*.7,b[0],.25),1.7,mix(sin(a)*.7,b[2],.25),.14],[c[0]*.5,2.9+RR(-.2,.3),c[2]*.5,.11],[c[0]*.88,c[1]-.4,c[2]*.88,.05]],7,6,.2))}
 const S=g=>g.scale(sc,sc,sc);
 const bark=add(S(paint(merge(limbs),(x,y,z)=>col('#6d5c4c').lerp(col('#a08d76'),vn(x*3,y*2+z*3)))),barkM,tx,ty,tz);
 for(const b of blobs){const g=ball([b[3]*.84,b[3]*.74,b[3]*.84],5,v=>.86+.3*fbm(v.x*2+b[0]*3,v.y*2+v.z*2));g.translate(b[0],b[1],b[2]);core.push(paint(g,'#3d5f3d'))}
 add(S(merge(core)),solid({grain:[2.2,.5,.6]}),tx,ty,tz);
 const L=[],F=[],cen=V(0,3.9,0);
 const place=(up)=>{for(;;){const b=blobs[floor(R()*27)],d=V(R()*2-1,R()*2-1,R()*2-1);const l=d.length();if(l>1||l<.1)continue;d.multiplyScalar(1/l);if(d.y<up)continue;const p=V(b[0],b[1],b[2]).add(V(d.x,d.y*.88,d.z).multiplyScalar(b[3]*RR(.86,1.03)));
   let hid=false;for(const c of blobs)if(c!==b&&hypot(p.x-c[0],(p.y-c[1])*1.1,p.z-c[2])<c[3]*.80){hid=true;break}if(hid)continue;
   const o=p.clone().sub(cen).setY((p.y-3.9)*1.35).normalize();return{p,d,n:d.clone().multiplyScalar(.62).addScaledVector(o,.5).normalize()}}};
 const up=V(0,1,0),q=new THREE.Quaternion;
 for(let i=0;i<NL;i++){const s=place(-.75);q.setFromUnitVectors(up,s.d.clone().add(V(RR(-.5,.5),RR(-.2,.5),RR(-.5,.5))).normalize());const t=RR(.72,1.22)*(s.d.y<0?.72:1);L.push({m:TR(s.p.multiplyScalar(sc).add(V(tx,ty,tz)),q.clone().multiply(QE(0,RR(0,6),0)),RR(.17,.26)*sc),n:[s.n.x,s.n.y,s.n.z,t]})}
 let guard=0;while(F.length<NF&&guard++<NF*9){const s=place(-.15);const c=fbm(s.p.x*.75+sd,s.p.z*.75+s.p.y*.6,3);if(c<.36+.17*R())continue;q.setFromUnitVectors(up,s.d.clone().add(V(0,.35,0)).normalize());F.push({m:TR(s.p.addScaledVector(s.d,.12).multiplyScalar(sc).add(V(tx,ty,tz)),q.clone(),RR(.125,.19)*sc),n:[s.n.x,s.n.y,s.n.z,RR(.8,1.25)]})}
 inst(paint(leafGeo(9,1,.36),(x,y,z)=>col('#24452f').lerp(col('#6d8a5c'),ss(.3,1.1,hypot(x,y,z))*.85)),leafM,L,1);inst(pomGeo(),pomM,F,1)}
pohutukawa(12.6,-17.2,1.12,15500,5200,41);
pohutukawa(27,-47,1.05,5000,2200,97);
pohutukawa(-30,-10,1.0,6500,2200,12);
pohutukawa(20,28,1.15,6500,2400,33);

/* ---------- cabbage trees ---------- */
const spikeM=solid({grain:[2,.15,.05],trans:.55,sway:.05,side:2,wrap:.5});
function spikes(n,len,c0,c1,low=-.55){const pos=[],nor=[],cc=[],idx=[],a0=col(c0),a1=col(c1),dead=col('#a98b57');for(let i=0;i<n;i++){const y=mix(1,low,(i+.5)/n),a=i*2.39996+RR(-.2,.2),r=sqrt(1-y*y),d=V(cos(a)*r,y,sin(a)*r),s=V(-sin(a),0,cos(a)),l=len*RR(.82,1.1)*(y<-.2?.85:1),w=len*.036,k=pos.length/3,cx=y<-.3&&R()<.6?dead:null;
  for(let j=0;j<=4;j++){const t=j/4,p=d.clone().multiplyScalar(l*t);p.y-=l*.34*t*t*t*(1-abs(y)*.6);const ww=w*[.7,1,.9,.6,.04][j],q=(cx||a0.clone().lerp(a1,t));for(const m of [-1,1]){pos.push(p.x+s.x*ww*m,p.y,p.z+s.z*ww*m);const v=d.clone().addScaledVector(s,m*.45).normalize();nor.push(v.x,v.y,v.z);cc.push(q.r*(.45+.6*t),q.g*(.45+.6*t),q.b*(.45+.6*t))}
   if(j<4)idx.push(k+j*2,k+j*2+1,k+j*2+2,k+j*2+1,k+j*2+3,k+j*2+2)}}
 const g=new THREE.BufferGeometry;g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));g.setAttribute('color',new THREE.Float32BufferAttribute(cc,3));g.setIndex(idx);return g}
function cabbage(x,z,H,n,sd){seed=sd;const y=gy(x,z),tr=[],hd=[],f=H*.52;tr.push(tube([[0,-.3,0,.24],[.05,f*.4,.03,.17],[RR(-.15,.15),f,0,.15]],9,6,.15));
 for(let i=0;i<n;i++){const a=i/n*TAU+RR(-.3,.3),r=H*RR(.13,.21)*(i?1:.2),t=H*RR(.78,.96)+(i?0:H*.06);tr.push(tube([[0,f*.93,0,.13],[cos(a)*r*.75,mix(f,t,.4),sin(a)*r*.75,.10],[cos(a)*r,t,sin(a)*r,.09]],7,5,.12));const g=spikes(92,H*RR(.155,.185),'#4d6b35','#a3b45c');g.translate(cos(a)*r,t,sin(a)*r);hd.push(g)}
 add(paint(merge(tr),(x,y,z)=>col('#6f6251').lerp(col('#978871'),vn(x*9+z*9,y*7))),barkM,x,y,z);add(merge(hd),spikeM,x,y,z)}
cabbage(-12.4,-20.5,6.1,6,5);cabbage(-16.0,-22.6,4.4,4,8);cabbage(-33,-58,7.5,6,15);cabbage(22,9,6.6,5,24);cabbage(9,58,7,6,61);

/* ---------- tree ferns ---------- */
{seed=88;const pos=[],nor=[],cc=[],idx=[],g0=col('#2f6a33'),g1=col('#8fb84e');const at=t=>V(t*1.9*(1-.10*t),.95*sin(t*2.15)-.62*t*t,0);
 const quad=(p,q,s,w,c)=>{const k=pos.length/3;const n=V().crossVectors(q.clone().sub(p),s).normalize();if(n.y<0)n.negate();for(const [u,m] of [[0,-.7],[0,.7],[.5,-1],[.5,1],[1,0]]){const o=p.clone().lerp(q,u).addScaledVector(s,m*w);o.y-=u*u*.06;pos.push(o.x,o.y,o.z);nor.push(n.x,n.y,n.z);const e=c.clone().multiplyScalar(.65+.5*u);cc.push(e.r,e.g,e.b)}idx.push(k,k+1,k+2,k+1,k+3,k+2,k+2,k+3,k+4)};
 for(let i=0;i<34;i++){const t=.09+.91*i/33,p=at(t),d=at(min(1,t+.02)).sub(at(t-.02)).normalize(),l=.52*pow(sin(PI*pow(t,.62)),.8)+.02;for(const m of [-1,1]){const q=p.clone().add(V(d.x*l*.32,d.y*l*.32-.05,m*l));quad(p,q,d,.026,g0.clone().lerp(g1,t*.8))}}
 for(let i=0;i<12;i++){const a=at(i/12),b=at((i+1)/12);quad(a,b,V(0,0,1),.017,col('#6b5a2c'))}
 const g=new THREE.BufferGeometry;g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));g.setAttribute('color',new THREE.Float32BufferAttribute(cc,3));g.setIndex(idx);
 const L=[],T=[];for(const [x,z,H,s] of [[-9.4,6.4,3.6,1.15],[-12.2,8.8,5.0,1.25],[-8.2,10.6,2.5,1.0],[-14.5,4.9,2.9,1.1],[-20,-26,3.4,1.2],[-9.6,1.9,3.1,1.15],[-11.9,1.5,4.1,1.2],[15.4,7.2,3.6,1.15],[17.8,5.2,2.6,1]]){const y=gy(x,z);const t=tube([[0,-.2,0,.19],[.05,H*.5,0,.10],[0,H,.03,.13]],10,8,.25);t.translate(x,y,z);T.push(paint(t,(a,b,c)=>col('#33281f').lerp(col('#6b523a'),vn(a*14+c*14,b*20))));
  for(let r=0;r<2;r++)for(let i=0;i<10;i++)L.push({m:TR(V(x,y+H-.04,z),QE(0,(i+r*.5)/10*TAU+RR(-.12,.12),r?RR(.25,.5):RR(-.28,.0)),s*RR(.88,1.1))})}
 inst(g,solid({grain:[2,.1,.04],trans:.8,sway:.03,side:2,wrap:.5}),L);add(merge(T),barkM)}

/* ---------- agapanthus and seed heads ---------- */
{seed=19;const lf=[],hd=[],st=[];
 for(const [x,z,n] of [[-4.7,-6.6,9],[-4.9,-5.7,7],[8.4,-7.4,10],[8.9,-8.9,9],[8.6,-10.6,7],[9.1,-5.9,6],[-3.2,2.6,9],[-3.0,4.1,7],[8.7,4,8]])for(let i=0;i<n;i++){const a=R()*TAU,r=sqrt(R())*.55,X=x+cos(a)*r,Z=z+sin(a)*r,y=gy(X,Z);lf.push({m:TR(V(X,y,Z),QE(0,R()*6,0),RR(.85,1.15))});
   if(i%5<3){const h=RR(.68,.98),tx=RR(-.1,.1),tz=RR(-.1,.1);st.push(tube([[X,y,Z,.009],[X+tx*.5,y+h*.6,Z+tz*.5,.008],[X+tx,y+h,Z+tz,.007]],5,3));hd.push({m:TR(V(X+tx,y+h,Z+tz),QE(RR(-.3,.3),R()*6,RR(-.3,.3)),RR(.085,.115))})}}
 inst(spikes(26,.52,'#2f5a2c','#7fa148',.12),spikeM,lf);
 const pos=[],nor=[],cc=[],idx=[],c0=col('#454a8f'),c1=col('#8a97cf');for(let i=0;i<54;i++){const y=1-(i+.5)/54*1.72,a=i*2.39996,r=sqrt(1-y*y),d=V(cos(a)*r,y,sin(a)*r),s=V().crossVectors(d,V(.2,1,.1)).normalize(),u=V().crossVectors(s,d),k=pos.length/3;const P=(v,c)=>{pos.push(v.x,v.y,v.z);nor.push(d.x,d.y,d.z);cc.push(c.r,c.g,c.b)};P(d.clone().multiplyScalar(.3),c0);for(let j=0;j<6;j++){const b=j/6*TAU,w=j%2?.21:.13;P(d.clone().multiplyScalar(j%2?1.02:.86).addScaledVector(s,cos(b)*w).addScaledVector(u,sin(b)*w),j%2?c1:c0)}for(let j=0;j<6;j++)idx.push(k,k+1+j,k+1+(j+1)%6)}
 const g=new THREE.BufferGeometry;g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));g.setAttribute('color',new THREE.Float32BufferAttribute(cc,3));g.setIndex(idx);
 inst(g,solid({grain:[1,0,0],trans:.45,side:2,wrap:.6}),hd);add(paint(merge(st),'#6f9147'),spikeM);
 const hs=merge([paint(tube([[0,0,0,.0032],[.01,.5,0,.0028],[.05,.93,0,.002]],4,3),'#b9a860'),paint(tube([[.045,.80,0,.003],[.055,.86,0,.0085],[.080,.96,0,.0075],[.125,1.08,0,.001]],5,4),'#c9a566')]),sl=[];
 for(let i=0;i<5200&&sl.length<620;i++){const a=R()*TAU,r=RR(1.5,24),x=sin(a)*r,z=-cos(a)*r,q=ground(x,z);if(q.e<HW+.55||q.e>8.6||vn(x*.8+3,z*.8)<.5||hypot(x-BP[0],z-BP[1])<.5)continue;if(abs(atan2(x,-z)-atan2(BP[0],-BP[1]))<.1&&r<2.7)continue;sl.push({m:TR(V(x,q.y,z),QE(RR(-.15,.15),RR(-.6,.6),RR(-.15,.1)),RR(.42,.78))})}
 inst(hs,solid({grain:[1,0,0],trans:.9,sway:.05,wrap:.6}),sl)}

/* ---------- sheep ---------- */
const flock=[];let headsI;
{seed=3;const curl=v=>{let m=9;const s=4.6,x=v.x*s,y=v.y*s,z=v.z*s;for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)for(let k=-1;k<2;k++){const a=floor(x)+i,b=floor(y)+j,c=floor(z)+k,d=hypot(a+h2(a*7+b*31,c)-x,b+h2(b*5+c*17,a)-y,c+h2(c*3+a*13,b)-z);if(d<m)m=d}return 1.03-.13*m*m};
 const wool=(x,y,z)=>col('#efe4cd').lerp(col('#c7b592'),ss(.62,.3,y));
 const body=ball([.56,.37,.345],22,curl);body.translate(0,.66,0);const neck=ball([.25,.24,.21],12,curl);neck.rotateZ(.5);neck.translate(.46,.80,0);const rump=ball([.09,.11,.08],8,curl);rump.translate(-.56,.68,0);
 const legs=[];for(const [x,z] of [[.3,.15],[.3,-.15],[-.32,.16],[-.32,-.16]])legs.push(paint(tube([[x,.42,z,.068],[x+.01,.24,z,.042],[x,.05,z,.036],[x+.015,-.02,z,.045]],8,3),(a,y)=>col('#d8cbb4').lerp(col('#40372f'),ss(.12,.04,y))));
 const bodyG=merge([paint(body,wool),paint(neck,wool),paint(rump,wool),...legs]);
 const face=ball([.165,.092,.082],10,v=>1-.18*ss(0,1,v.x));face.rotateZ(-.5);face.translate(.15,-.03,0);const cap=ball([.12,.105,.11],10,curl);cap.translate(.02,.06,0);
 const h=[paint(face,(x)=>col('#e9dcc4').lerp(col('#4a3b36'),ss(.255,.29,x))),paint(cap,'#efe4cd')];
 for(const m of [-1,1]){const e=ball([.035,.022,.095],4);e.rotateX(m*.32);e.translate(.01,.045,m*.165);h.push(paint(e,'#dcc3a6'));const i=ball([.013,.017,.011],4);i.translate(.125,.025,m*.076);h.push(paint(i,'#1d1716'))}
 const headG=merge(h);
 const P=[[-6.4,-10.2,-.5,1],[-8.2,-13.6,2.6,0],[-9.8,-10.6,.6,0],[-7.4,-17.2,1.2,0],[-13,-15,-.4,0]];
 const cl2=(cx,cz,r,n)=>{for(let i=0;i<n;i++){const a=R()*TAU,q=sqrt(R())*r;P.push([cx+cos(a)*q,cz+sin(a)*q,R()*TAU,0])}};
 cl2(16,-42,8,7);cl2(-34,-34,12,8);cl2(8,-84,14,9);cl2(-75,-120,22,12);cl2(60,-62,18,9);cl2(-24,30,12,8);cl2(28,48,14,9);cl2(48,14,14,8);cl2(-60,62,18,8);cl2(16,-28,2.5,2);
 for(const [x,z,a,k] of P){const g=ground(x,z);if(g.e<9.2)continue;flock.push({x,y:g.y,z,a,s:RR(.92,1.1)*(1+hypot(x,z)*.0022),graze:k?0:R()<.62?1:0,ph:R()*30,hero:k,r:hypot(x,z)})}
 const wm=solid({grain:[14,.10,.25],wrap:.55});
 inst(bodyG,wm,flock.map(f=>({m:TR(V(f.x,f.y,f.z),QE(0,f.a,0),f.s)})));headsI=inst(headG,wm,flock.map(f=>({m:headM(f,0)})))}
function headM(f,t){let down=f.graze,yaw=0;const k=(t+f.ph)%19;
 if(f.graze){down=1-ss(12,13,k)*(1-ss(17,18.2,k));yaw=(1-down)*sin(f.ph)*.8+sin(t*1.7+f.ph)*.05}else yaw=mix(sin(f.ph)*.5,-sin(f.ph+2)*.8,ss(5,6.2,k)*(1-ss(13,14.4,k)));
 if(f.hero){down=0;const at=atan2(f.z,-f.x)-f.a,q=ss(6.5,8,k)*(1-ss(15,16.6,k));yaw=mix(atan2(sin(at),cos(at))*.8,-.5,q)}
 if(f.call>0){const c=ss(0,.35,f.call)*ss(1,.9,f.call),at=atan2(f.z,-f.x)-f.a;down*=1-c;yaw=mix(yaw,atan2(sin(at),cos(at))*.8,c)}
 const m=TR(V(f.x,f.y,f.z),QE(0,f.a,0),f.s);return m.multiply(TR(V(mix(.63,.72,down),mix(.92,.24,down)+down*sin(t*5+f.ph)*.012,0),QE(0,yaw,-down*.55),1.12))}

/* ---------- the car keeps left ---------- */
const car=new THREE.Group;{const m=solid({grain:[3,.05,.04],spec:.55,wrap:.4});
 const L=(s,n,p)=>{const g=loft(s,n,p);g.rotateZ(-PI/2);return g}; // sections along +x; first half-size is height
 const bodyC=col('#a9c3c0'),low=paint(L([[-1.98,.20,.60,-.58],[-1.93,.27,.74,-.58],[-1.6,.31,.80,-.59],[-.8,.32,.82,-.59],[.4,.32,.82,-.59],[1.3,.29,.80,-.57],[1.8,.25,.74,-.54],[1.93,.19,.62,-.52]],36,3.6),(x,y)=>y<.40?col('#4a443b'):bodyC);
 const cab=paint(L([[-1.78,.10,.62,-.90],[-1.5,.27,.68,-1.02],[-1.1,.32,.70,-1.07],[-.1,.32,.70,-1.07],[.35,.27,.69,-1.02],[.95,.08,.66,-.88]],36,3.4),(x,y,z)=>y>1.31?bodyC:col('#22333b'));
 const parts=[low,cab];for(const [x,z] of [[1.22,.72],[1.22,-.72],[-1.25,.72],[-1.25,-.72]]){const w=loft([[-.1,.29,.29],[-.08,.315,.315],[.08,.315,.315],[.1,.29,.29]],24,2);w.rotateX(PI/2);w.translate(x,.315,z);parts.push(paint(w,'#1f2122'));const h=loft([[-.115,.17,.17],[.115,.17,.17]],18,2);h.rotateX(PI/2);h.translate(x,.315,z);parts.push(paint(h,'#c9c5b8'))}
 for(const z of [.52,-.52]){const h=ball([.05,.09,.13],6);h.translate(1.9,.60,z);parts.push(paint(h,'#fff3d2'))}
 car.add(new THREE.Mesh(merge(parts),m));const sh=new THREE.Mesh(new THREE.PlaneGeometry(6.4,3.4).rotateX(-PI/2),SM({transparent:true,depthWrite:false,vertexShader:`varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`varying vec2 u;void main(){vec2 q=max(abs(u)-vec2(.52,.4),0.);gl_FragColor=vec4(.03,.06,.09,.62*exp(-dot(q,q)*22.));}`}));sh.position.set(0,.06,0);sh.renderOrder=2;car.add(sh);car.traverse(o=>o.layers.set(1));scene.add(car)}
function drive(t){ // comes towards you on your right
 const T=34,k=((t+13.7)%T)/T,s=S0+122-k*215,p=roadAt(s,1.62);car.visible=k<.97;car.position.set(p.x,p.y+.02,p.z);car.rotation.y=atan2(p.tz,-p.tx);const a=roadAt(s-1.2),b=roadAt(s+1.2);car.rotation.z=atan2(a.y-b.y,2.4)}

/* ---------- grass ---------- */
{seed=101;
 const M=SM({side:2,vertexShader:/*glsl*/`attribute vec4 aB,aP,aQ;attribute vec3 aG;varying vec3 vC;
 void main(){float t=position.y,sc=aP.w;float az=aB.x+aQ.x;vec2 d=vec2(cos(az),sin(az)),s=vec2(-d.y,d.x);float h=sc*aB.z,le=aB.y+aQ.w;
  vec3 g=vec3(aP.x,aP.y,aP.z);vec3 p=g;p.xz+=d*aB.w*sc+d*le*t*t*h+s*position.x*aQ.y;p.y+=h*(t-.30*le*t*t);
  float w=n2(g.xz*.22+vec2(uTime*1.15,uTime*.35));float w2=sin(uTime*2.6+g.x*2.1+g.z*1.7+aB.x);
  p.xz+=vec2(.95,-.25)*((w-.35)*.55+w2*.045)*t*t*h;p.y-=abs(w-.35)*.16*t*t*h;
  vec3 N=normalize(aG*1.15+vec3(d.x,0,d.y)*.5+vec3(s.x,0,s.y)*sign(position.x)*.22);
  float l=length(g.xz);float a=f2(g.xz*.045),b=f2(g.xz*.33+a*3.);
  vec3 tip=mix(vec3(.095,.215,.062),vec3(.27,.315,.070),smoothstep(.3,.72,a));tip=mix(tip,vec3(.60,.44,.13),smoothstep(.46,.82,b)*.72);
  tip*=mix(.74,1.24,aQ.z);tip=mix(tip,vec3(.60,.46,.20),step(.90,fract(aQ.z*17.+aB.x))*.7);
  vec3 root=mix(vec3(.016,.052,.036),tip*.48,smoothstep(8.,80.,l));
  vec3 alb=mix(root,tip,smoothstep(0.,.9,t));
  float sh=shadow(g+vec3(0,h*.35,0),vec3(0,1,0));vec3 V=normalize(uEye-p);
  vec3 c=lit(alb,N,sh*mix(.45,1.,t),.55);
  c+=alb*vec3(2.2,1.65,.42)*(.30*t+pow(max(dot(-V,uSun),0.),3.)*1.2*t)*sh;
  vC=film(haze(c,p));gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
  fragmentShader:`varying vec3 vC;void main(){gl_FragColor=vec4(vC,1.);}`});
 const tuft=(n,seg)=>{const p=[],b=[],ix=[];for(let i=0;i<n;i++){const az=i*2.39996+RR(-.3,.3),le=RR(.15,.95),h=RR(.55,1.1),of=RR(.03,.42);for(let j=0;j<=seg;j++){const t=j/seg,w=(1-pow(t,1.7))*.5+.03;const k=p.length/3;for(const m of [-1,1]){p.push(m*w,t,0);b.push(az,le,h,of)}if(j<seg)ix.push(k,k+1,k+2,k+1,k+3,k+2)}}return{p:new THREE.Float32BufferAttribute(p,3),b:new THREE.Float32BufferAttribute(b,4),ix}};
 const q=coarse?.55:1;
 for(const [r0,r1,N,n,seg,md,secs] of [[.75,15,36000,9,4,0,12],[13,72,52000,7,3,1,16],[62,430,52000,6,2,2,16]]){
  const T=tuft(n,seg),S=Array.from({length:secs},()=>[]);
  for(let i=0;i<N*q;i++){const a=R()*TAU,u=R(),r=md?r0*pow(r1/r0,md==2?pow(u,.85):u):mix(r0,r1,pow(u,.8)),x=sin(a)*r,z=-cos(a)*r,g=ground(x,z);
   if(g.e<HW-.02+R()*.45||g.y<SEA+2.4)continue;if(hypot(x-BP[0],z-BP[1])<.10)continue;
   const e=.4+r*.004,gx=ground(x+e,z).y-g.y,gz=ground(x,z+e).y-g.y,nn=V(-gx/e,1,-gz/e).normalize();
   const verge=ss(HW+.2,HW+1.2,g.e)*(1-ss(7.6,8.8,g.e)),near=1-ss(1.2,2.6,r);
   let h=mix(RR(.10,.19),RR(.24,.46)*(0.75+.6*vn(x*.6,z*.6)),verge)*(1-.45*near);if(r<3.1&&abs(Math.atan2(x,-z)-Math.atan2(BP[0],-BP[1]))<.09)h*=.55;
   h=max(h,r*.0052*RR(.7,1.2));S[floor(a/TAU*secs)%secs].push(x,g.y-.02,z,h,R()*TAU,max(RR(.0085,.0155),r*.00105),R(),RR(-.1,.35),nn.x,nn.y,nn.z)}
  S.forEach((d,si)=>{const c=d.length/11;if(!c)return;const P=new Float32Array(c*4),K=new Float32Array(c*4),G=new Float32Array(c*3);for(let i=0;i<c;i++){for(let j=0;j<4;j++){P[i*4+j]=d[i*11+j];K[i*4+j]=d[i*11+4+j]}for(let j=0;j<3;j++)G[i*3+j]=d[i*11+8+j]}
   const g=new THREE.InstancedBufferGeometry;g.setAttribute('position',T.p);g.setAttribute('aB',T.b);g.setIndex(T.ix);g.setAttribute('aP',new THREE.InstancedBufferAttribute(P,4));g.setAttribute('aQ',new THREE.InstancedBufferAttribute(K,4));g.setAttribute('aG',new THREE.InstancedBufferAttribute(G,3));g.instanceCount=c;
   const bx=new THREE.Box3;for(let i=0;i<c;i++)bx.expandByPoint(V(P[i*4],P[i*4+1],P[i*4+2]));g.boundingSphere=bx.getBoundingSphere(new THREE.Sphere);g.boundingSphere.radius+=1.5;scene.add(L1(new THREE.Mesh(g,M)))})}}

/* ---------- across the water ---------- */
function patch(cx,cz,w,d,nx,nz,f,tint,rough=1){const yaw=atan2(cx,-cz),pos=[],idx=[];for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){const u=(i/nx*2-1)*w,v=(j/nz*2-1)*d;const y=f(u,v);pos.push(cx+u*cos(yaw)-v*-sin(yaw)*-1,SEA-4+y,cz+u*sin(yaw)+v*cos(yaw));if(i<nx&&j<nz){const a=j*(nx+1)+i,b=a+nx+1;idx.push(a,b,a+1,a+1,b,b+1)}}
 const g=new THREE.BufferGeometry;g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();
 const m=new THREE.Mesh(g,SM({side:2,uniforms:{uC:{value:col(tint)},uF:{value:rough}},vertexShader:`varying vec3 vP,vN;void main(){vP=position;vN=normal;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
 fragmentShader:/*glsl*/`uniform vec3 uC;uniform float uF;varying vec3 vP,vN;void main(){if(vP.y<-34.5)discard;vec3 N=normalize(vN);if(N.y<0.)N=-N;float a=n3(vP*.028*uF),b=n3(vP*.0085*uF);N=normalize(N+vec3(a-.5,0.,n3(vP*.028*uF+7.)-.5)*.6);
  vec3 c=uC*(.55+.9*b)*(.7+.6*a);c=mix(c,vec3(.10,.095,.09),(1.-smoothstep(-34.,-14.,vP.y))*.6);gl_FragColor=vec4(film(haze(lit(c,N,clouds(vP),.3),vP)),1.);}`}));scene.add(L1(m));return m}
const at=(yaw,r)=>[sin(yaw*D)*r,-cos(yaw*D)*r];
{const RW=1560; // Rangitoto: long even flanks, a steeper scoria cone, a shoulder either side
 patch(...at(5.5,5000),RW*1.02,RW*1.02,260,90,(u,v)=>{const r=hypot(u,v)/RW,b=(fbm(u*.004+9,v*.004,4)-.45);if(r>1)return 0;const g=(x,s)=>exp(-x*x/(2*s*s));
  let y=350*pow(1-r,1.16)+18*ss(1,.93,r);y+=128*g(r,.080)-34*g(r,.026);y+=54*g(hypot(u+300,v+60)/RW,.052)+46*g(hypot(u-318,v-30)/RW,.056);return y+4+b*26*ss(1,.8,r)},'#1d4a44');
 const low=(yaw,r,w,h,t,s,rf)=>patch(...at(yaw,r),w,w*.32,170,16,(u,v)=>{const e=max(0,1-pow(abs(u/w),2.6))*max(0,1-pow(abs(v/(w*.32)),2));return 4+h*pow(e,.55)*(.28+1.15*fbm(u/w*3.2+s,v/w*3+s,4))},t,rf);
 low(28.5,5300,1150,190,'#7f9a58',4.4,1);low(52,6200,1700,230,'#5f8060',9.2,1);low(-15.5,7600,1500,150,'#5c7d68',2.2,1);low(-33,6400,1500,150,'#5f7f60',6.1,1);low(-29,2300,260,62,'#8c9d52',1.3,2);low(-58,5200,1900,120,'#5b7a62',7.7,1);low(-88,4700,2000,95,'#5b7a62',3.1,1);low(-116,4300,1500,130,'#5f7d60',8.8,1);
 // the city, a long way west
 seed=55;const c=[];const bx=(yaw,w,h)=>{const [x,z]=at(yaw,4560),g=new THREE.BoxGeometry(w,h,w*.7);g.translate(0,h/2,0);g.rotateY(-yaw*D);g.translate(x,SEA+42,z);c.push(paint(g,R()<.3?'#c9c3b2':R()<.5?'#6f8790':'#8f9a98'))};
 for(let i=0;i<58;i++){const u=RR(-1,1)*RR(.3,1);bx(-83+u*4.6,RR(26,52),RR(50,95)+130*exp(-u*u*7)*R())}
 const [tx,tz]=at(-82.2,4500),k=[[0,17],[190,12],[206,24],[214,36],[232,36],[244,25],[256,20],[262,11],[300,9],[303,5],[372,2]].map(([y,r])=>[y,r,r]),tw=loft(k,18,2);tw.translate(tx,SEA+42,tz);c.push(paint(tw,'#b9bdb8'));
 const city=new THREE.Mesh(merge(c),solid({grain:[.02,.2,0]}));scene.add(L1(city))}
{ // sea
 const g=new THREE.RingGeometry(90,11500,160,60);g.rotateX(-PI/2);{const p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),r=hypot(x,z),k=90*pow(11500/90,(r-90)/11410)/r;p.setXYZ(i,x*k,SEA,z*k)}}
 const m=new THREE.Mesh(g,SM({vertexShader:`varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,fragmentShader:/*glsl*/`varying vec3 vP;
 void main(){vec3 d=vP-uEye;float l=length(d);vec3 V=-d/l;vec2 p=vP.xz;vec2 r=normalize(p);vec2 q=vec2(atan(p.x,-p.y)*l*.006,l*.012);   // strokes that lie across the view
  float t=uTime*.05;float a=f2(vec2(p.x*.010+t,p.y*.045-t*.5)),b=n2(vec2(p.x*.05-t*3.,p.y*.22+t*2.));
  vec3 deep=vec3(.018,.150,.215),shal=vec3(.085,.40,.40);
  vec3 c=mix(shal,deep,smoothstep(180.,1100.,l+a*420.));c*=.82+.42*a;
  float f=pow(1.-max(V.y,0.),6.);c=mix(c,hazeCol(d)*vec3(.52,.78,.92),f*.40);
  float s=max(dot(normalize(d.xz),normalize(uSun.xz)),0.);float gl=pow(s,26.)*smoothstep(.42,.72,b*.6+a*.4);c+=vec3(2.6,1.7,.9)*gl;c+=vec3(.9,.62,.36)*pow(s,7.)*.55;
  c+=vec3(.5,.55,.5)*smoothstep(.66,.80,b*.55+a*.45)*.34*clouds(vP);
  c=haze(c,vP);c=mix(c,hazeCol(d)*.94,smoothstep(4500.,11000.,l)*.50);gl_FragColor=vec4(film(c),1.);}`}));m.frustumCulled=false;scene.add(L1(m))}
const boats=[];for(const [yaw,r,s,h] of [[-3.5,900,1,1],[13.5,1500,1.15,-1],[-41,1100,1,1],[-66,1500,1.2,-1]]){const sail=(p,c)=>{const g=new THREE.BufferGeometry;g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.computeVertexNormals();return paint(g,c)};
 const hull=loft([[0,2.6,1],[.9,4.4,1.3],[1.3,4.7,1.35]],16,2.4);hull.computeVertexNormals();
 const g=merge([paint(hull,'#e9e2d2'),sail([.1,1.8,0,-4,1.9,.7,.1,14.5,0],'#fff6e4'),sail([.6,1.8,0,.6,12.6,0,4.7,1.6,.5],'#ffe9cf')]);const o=new THREE.Mesh(g,solid({grain:[1,0,0],side:2,wrap:.9,trans:.3}));const [x,z]=at(yaw,r);o.position.set(x,SEA,z);o.scale.setScalar(s*1.5);o.rotation.y=-yaw*D+(h<0?PI:0);o.userData={yaw,r,h};scene.add(L1(o));boats.push(o)}

/* ---------- sky ---------- */
{const m=new THREE.Mesh(new THREE.SphereGeometry(11800,48,32),SM({side:THREE.BackSide,depthWrite:false,vertexShader:`varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+uEye,1.);}`,fragmentShader:/*glsl*/`varying vec3 vP;
 void main(){vec3 d=normalize(vP);float e=max(d.y,0.);float s=dot(d,uSun);vec3 h=hazeCol(d);
  vec3 top=mix(vec3(.040,.20,.36),vec3(.11,.31,.42),pow(s*.5+.5,2.));vec3 mid=mix(vec3(.20,.47,.60),vec3(.72,.66,.50),pow(s*.5+.5,3.6));
  vec3 c=mix(h,mid,smoothstep(-.02,.19,e));c=mix(c,top,smoothstep(.06,.56,e));
  float br=f2(vec2(atan(d.x,-d.z)*5.,d.y*26.));c*=.965+.07*br;
  float ci=f2(vec2(atan(d.x,-d.z)*2.6+d.y*2.,d.y*17.+3.));c=mix(c,h*1.12,smoothstep(.56,.86,ci)*.34*smoothstep(.12,.3,e)*(1.-smoothstep(.5,.8,e)));
  c+=vec3(1.3,.75,.32)*pow(max(s,0.),9.)*.40+vec3(2.,1.35,.7)*pow(max(s,0.),110.)*.9+vec3(9.,7.,4.)*smoothstep(.9994,.9997,s);
  vec3 k=film(c);float g=pow(s*.5+.5,3.);vec3 q=mix(mix(vec3(.80,.42,.30),vec3(.98,.60,.30),g),vec3(.36,.29,.40),smoothstep(0.,.26,e));q=mix(q,vec3(.075,.13,.25),smoothstep(.16,.75,e));q*=.92+.16*br;q=mix(q,q*1.25+vec3(.10,.03,.02),smoothstep(.56,.86,ci)*.5*smoothstep(.05,.2,e)*(1.-smoothstep(.4,.8,e)));gl_FragColor=vec4(mix(k,q,uMood),1.);}`}));m.renderOrder=-5;m.frustumCulled=false;scene.add(L1(m))}

const camera=new THREE.PerspectiveCamera(46,1,.12,13000);camera.position.copy(EYE);camera.rotation.order='YXZ';camera.layers.enable(1);
const wr=new THREE.WebGLRenderer({canvas:$('#world'),antialias:true,powerPreference:'high-performance'});wr.autoClear=true;

/* clouds: marched once into an atlas, then drifted as painted flats */
const cloudCards=[];
{const T=8,rt=new THREE.WebGLRenderTarget(2048,2048,{type:THREE.HalfFloatType,depthBuffer:false,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter});
 const yaws=[-24,14,42,82,128,176,232,286],q=new THREE.Mesh(new THREE.PlaneGeometry(2,2),SM({depthTest:false,uniforms:{uL:{value:V()},uSd:{value:0},uH:{value:V()}},vertexShader:`varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}`,
 fragmentShader:/*glsl*/`uniform vec3 uL,uH;uniform float uSd;varying vec2 u;
 float dens(vec3 p){float d=9.;for(int i=0;i<9;i++){float f=float(i);float k=h21(vec2(f,uSd)),m=h21(vec2(f+9.,uSd+2.));float x=(f/8.*2.-1.)*1.5+(k-.5)*.4;float e=1.-abs(x)/1.9;float r=(.20+.34*e)*(.75+.5*m);
   vec3 c=vec3(x,r*.62+e*e*.55*m,(k-.5)*.7*e);d=min(d,length(p-c)-r)-.0;}
  float n=n3(p*3.1+uSd*7.)*.44+n3(p*6.7+uSd)*.29+n3(p*14.)*.17+n3(p*29.)*.10;d+=(n-.5)*.60;d=max(d,-(p.y-.10-.10*n));return clamp(-d*13.,0.,1.);}
 void main(){vec2 q=vec2((u.x*2.-1.)*2.1,u.y*2.1-.12);float T=1.,li=0.,dt=.055;float j=h21(gl_FragCoord.xy)*dt;
  for(int i=0;i<44;i++){vec3 p=vec3(q,1.2-float(i)*dt-j);float d=dens(p);if(d>.01){float s=0.;for(int k=1;k<7;k++)s+=dens(p+uL*float(k)*.085);float b=exp(-s*1.05);float a=1.-exp(-d*dt*17.);li+=T*a*(b+.16*smoothstep(.0,1.3,p.y));T*=1.-a;if(T<.02)break;}}
  float A=1.-T;float l=A>0.?li/A:0.;vec3 sh=mix(vec3(.36,.47,.64),uH,.30),lg=vec3(2.1,1.62,1.12);vec3 c=mix(sh,lg,smoothstep(.03,.80,l));c=mix(c,uH*1.02,.10+.30*(1.-smoothstep(0.,.35,u.y)));gl_FragColor=vec4(c*A,A);}`}));q.frustumCulled=false;
 const s=new THREE.Scene;s.add(q);const oc=new THREE.OrthographicCamera;wr.setRenderTarget(rt);wr.setClearColor(0,0);wr.clear();wr.autoClear=false;
 yaws.forEach((y,i)=>{const a=y*D,rgt=V(cos(a),0,sin(a)),tow=V(-sin(a),0,cos(a)),b=q.material.uniforms;b.uL.value.set(SUN.dot(rgt),SUN.y+.15,SUN.dot(tow)).normalize();b.uSd.value=[1.3,23.7,8.7,12.4,16.1,19.8,31.5,27.2][i];const k=pow(cos(a-sunYaw)*.5+.5,3.4);b.uH.value.set(mix(.62,1.25,k),mix(.72,.9,k),mix(.82,.6,k));rt.viewport.set((i%2)*1024,floor(i/2)*512,1024,512);wr.setRenderTarget(rt);wr.render(s,oc)});
 rt.viewport.set(0,0,2048,2048);wr.setRenderTarget(null);wr.autoClear=true;
 const cards=[[0,-19,5.6,25],[1,17,7.0,30],[2,49,5.5,28],[3,84,6,34],[4,126,8,36],[5,176,6.5,34],[6,232,7.5,34],[7,284,6.5,22],[2,63,14,20],[4,104,15,18],[6,206,16,22],[7,-48,11,18],[3,150,17,16],[5,258,14,20]];
 for(const [t,yaw,el,w] of cards){const g=new THREE.PlaneGeometry(1,.5);const m=new THREE.Mesh(g,SM({transparent:true,depthWrite:false,uniforms:{uA:{value:rt.texture},uT:{value:new THREE.Vector2((t%2)*.5,floor(t/2)*.25)}},vertexShader:`varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`uniform sampler2D uA;uniform vec2 uT;varying vec2 u;void main(){vec4 c=texture2D(uA,uT+clamp(u,.004,.996)*vec2(.5,.25));if(c.a<.004)discard;gl_FragColor=vec4(film(c.rgb/c.a),smoothstep(0.,.92,c.a));}`}));
  m.userData={yaw,el,w};m.scale.setScalar(2*9000*Math.tan(w*D/2));m.renderOrder=-4;scene.add(L1(m));cloudCards.push(m)}}
function drift(t){for(const c of cloudCards){const {yaw,el,w}=c.userData,a=(yaw+t*.045)*D,e=(el+w*.12)*D;c.position.set(sin(a)*cos(e)*9000,sin(e)*9000,-cos(a)*cos(e)*9000).add(EYE);c.lookAt(EYE)}
 for(const b of boats){const u=b.userData,[x,z]=at(u.yaw+u.h*t*.012,u.r);b.position.set(x,SEA,z);b.rotation.z=.05*sin(t*.6+u.r)}}

/* sun shadows, baked once: nothing that casts them moves */
{const depth=new THREE.MeshBasicMaterial({side:THREE.DoubleSide});for(const [i,ext,size,cx,cz] of [[0,34,coarse?2048:4096,0,-6],[1,250,coarse?2048:4096,0,-40]]){const rt=new THREE.WebGLRenderTarget(size,size,{depthTexture:new THREE.DepthTexture(size,size,THREE.FloatType)});rt.depthTexture.minFilter=rt.depthTexture.magFilter=THREE.NearestFilter;
 const c=new THREE.OrthographicCamera(-ext,ext,ext*(i?.6:.75),-ext*(i?.6:.75),1,ext*4);const f=V(cx,-2,cz);c.position.copy(f).addScaledVector(SUN,ext*2);c.lookAt(f);c.updateMatrixWorld();scene.overrideMaterial=depth;wr.setRenderTarget(rt);wr.clear();wr.render(scene,c);
 const m=new THREE.Matrix4().set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);U['uM'+i].value.copy(m);U['uS'+i].value=rt.depthTexture}
 scene.overrideMaterial=null;wr.setRenderTarget(null)}

/* ---------- the globe ---------- */
const br=new THREE.WebGLRenderer({canvas:$('#ball'),antialias:true,alpha:true,premultipliedAlpha:true});br.setClearColor(0,0);
const bs=new THREE.Scene,bc=new THREE.OrthographicCamera(0,1,1,0,-30000,30000),root=new THREE.Group,tip=new THREE.Group,ring=new THREE.Group,pitchG=new THREE.Group,spin=new THREE.Group;
bs.add(root);root.add(tip);tip.add(ring);ring.add(pitchG);pitchG.add(spin);tip.rotation.x=.17;
// the same noise as n3, kept in a small block so that it costs one read
const grain=(()=>{const n=64,a=new Uint8Array(n*n*n);let k=20071;for(let i=0;i<a.length;i++){k=k*16807%2147483647;a[i]=k>>11&255}const t=new THREE.Data3DTexture(a,n,n,n);t.format=THREE.RedFormat;t.unpackAlignment=1;t.minFilter=t.magFilter=THREE.LinearFilter;t.wrapS=t.wrapT=t.wrapR=THREE.RepeatWrapping;t.needsUpdate=true;return t})();
const GU={uGr:{value:grain},uMap:{value:null},uHt:{value:null},uBio:{value:null},uLod:{value:0},uOn:{value:0},uReg:{value:null},uHou:{value:1},uDay:{value:0},uPx:{value:1},uE:{value:V()},uN:{value:V()},uC:{value:V()}};
const STUDIO=/*glsl*/`precision highp float;
float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
const vec3 KEY=vec3(-.62,.56,.55);
vec3 room(vec3 d,float r){float k=smoothstep(.55-r*.6,.95,dot(d,normalize(KEY)));float s=smoothstep(.2-r*.3,.5+r*.2,d.x)*smoothstep(.75+r*.2,.5-r*.3,abs(d.y-.1));return mix(vec3(.10,.085,.06),vec3(.42,.58,.70),smoothstep(-.5,.8,d.y))*.75+vec3(3.4,2.5,1.5)*k+vec3(.35,.5,.62)*s;}
vec3 mlit(vec3 a,vec3 N,float o){float d=dot(N,normalize(KEY));float w=smoothstep(-.30,1.,d);vec3 c=a*(mix(vec3(.24,.22,.19),vec3(.40,.54,.70),N.y*.5+.5)*.72*o+vec3(3.0,2.2,1.32)*w*mix(.6,1.,o));c+=a*vec3(.25,.42,.55)*smoothstep(.45,1.,N.x)*.55;return c;}
vec3 film(vec3 c){c*=.80;c=(c*(2.2*c+.06))/(c*(2.1*c+.62)+.13);float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,1.06);return pow(clamp(c,0.,1.),vec3(1./2.2));}
`;
const earthM=new THREE.ShaderMaterial({uniforms:GU,vertexShader:STUDIO+/*glsl*/`uniform sampler2D uHt;uniform float uOn,uDay;varying vec3 vO,vN;varying mat3 vM;
 void main(){vO=position;vec3 p=position;vec2 u=vec2(atan(p.x,p.z)/6.2831853+.5,asin(clamp(p.y,-1.,1.))/3.14159265+.5);float h=textureLod(uHt,u,3.).r*uOn;p*=1.+h*.020*(1.-uDay);vM=mat3(modelViewMatrix);vN=normalize(vM*position);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
 fragmentShader:STUDIO+NOISE+LAND+/*glsl*/`uniform float uDay,uPx;uniform vec3 uE,uN,uC;uniform lowp sampler3D uGr;float g3(vec3 p){vec3 i=floor(p),f=p-i;return texture(uGr,(i+f*f*(3.-2.*f)+.5)/64.).r;}uniform sampler2D uMap,uHt,uBio;uniform float uLod,uOn;varying vec3 vO,vN;varying mat3 vM;
 // close up the map is stretched, so it is read as a smooth curve rather than as squares
 vec4 soft(vec2 u,vec2 s){vec2 p=u*s-.5,f=fract(p);p-=f;vec2 a=1.-f,w0=a*a*a/6.,w1=(4.-6.*f*f+3.*f*f*f)/6.,w3=f*f*f/6.,w2=1.-w0-w1-w3,g0=w0+w1,g1=w2+w3,A=(p-.5+w1/g0)/s,B=(p+1.5+w3/g1)/s;
  return g0.y*(g0.x*textureLod(uHt,A,0.)+g1.x*textureLod(uHt,vec2(B.x,A.y),0.))+g1.y*(g0.x*textureLod(uHt,vec2(A.x,B.y),0.)+g1.x*textureLod(uHt,B,0.));}
 vec3 seen;
 const mat3 T1=mat3(.36,.48,-.80,-.80,.60,0.,.48,.64,.60),T2=mat3(.60,0.,.80,.48,.80,-.36,-.64,.60,.48);
 float crest(vec3 p,float m){vec3 P=T1*p,Q=T2*p;float x=n3(P*150.),y=n3(Q*340.+3.+x*1.3),z=n3(P*800.+7.+y*1.5),a=1.-abs(x*2.-1.),b=1.-abs(y*2.-1.),c=1.-abs(z*2.-1.);
  return mix(x*.030,a*a*.042,m)*seen.x+mix(y*.010,b*b*(.4+a)*.019,m)*seen.y+mix(z*.003,c*c*(.4+b)*.008,m)*seen.z;}
 void main(){vec3 o=normalize(vO);
  // on the way down to a stop the globe takes on the picture the ground is drawn with, so the one can stand in for the other
  vec3 day=vec3(0.);float here=0.;if(uDay>0.){vec2 p=vec2(dot(o,uE),dot(o,uN))*6.371e6;here=smoothstep(4.1e6,3.1e6,max(abs(p.x),abs(p.y)))*step(.3,dot(o,uC));if(here>0.||uDay>=1.)day=daylight(p,uPx);if(uDay>=1.){gl_FragColor=vec4(day,1.);return;}}
  vec2 g=vec2(atan(o.x,o.z),asin(clamp(o.y,-1.,1.)));vec2 u=vec2(g.x/6.2831853+.5,g.y/3.14159265+.5),sz=vec2(textureSize(uHt,0));
  float cl=max(cos(g.y),.06),lo=max(uLod,0.),R=sz.x/6.2831853*exp2(-uLod),Z=uOn*(1.-smoothstep(-1.4,.1,uLod));vec2 e=vec2(1./sz.x/cl,1./sz.y)*exp2(lo)*1.1;
  vec4 H,x0,x1,y0,y1;if(Z>0.){H=soft(u,sz);x1=2.*soft(u+vec2(e.x,0),sz);y1=2.*soft(u+vec2(0,e.y),sz);x0=y0=2.*H;}
  else{H=textureLod(uHt,u,lo);x0=textureLod(uHt,u-vec2(e.x,0),lo);x1=textureLod(uHt,u+vec2(e.x,0),lo);y0=textureLod(uHt,u-vec2(0,e.y),lo);y1=textureLod(uHt,u+vec2(0,e.y),lo);}
  // from far off the land stands up at the edge; close to, it runs down into the sea
  float dn=mix(1.,smoothstep(.62,.985,H.a),Z),hx=(x1.r-x0.r)*dn,hy=(y1.r-y0.r)*dn;
  vec3 E=normalize(vec3(o.z,0.,-o.x)+1e-6),N=cross(o,E);float k=.051*sz.x/6.2831853/exp2(lo)/2.2;
  float ld=smoothstep(.42,.58,textureLod(uMap,u,max(uLod-.4,0.)).r)*uOn,edge=H.a-.46;
  if(Z>0.){seen=smoothstep(2.5,7.,R/vec3(150.,340.,800.))*Z;float w=.17*exp2(uLod)+.01;if(abs(edge)<.34)edge+=((g3(T1*o*240.)-.5)*.30+(g3(T2*o*620.)-.5)*.20*seen.y+(g3(T1*o*1500.)-.5)*.10*seen.z)*Z*(1.-H.b*.3);ld=mix(ld,smoothstep(-w,w,edge)*uOn,min(1.,Z*2.));}
  float near=here*smoothstep(0.,.18,uDay);if(near>0.){edge=mix(edge,-gD/9e4,near);ld=mix(ld,smoothstep(1.5,-1.5,gD/uPx),near);dn=mix(dn,1.,near);}
  vec3 n=normalize(o-(E*hx+N*hy)*k*uOn);float rock=0.,m=0.;
  if(Z>0.){m=smoothstep(.02,.34,H.b);float c0=edge>-.12?crest(o,m):0.;vec3 px=dFdx(o),py=dFdy(o),r1=cross(py,o),r2=cross(o,px);n=normalize(n-(r1*dFdx(c0)+r2*dFdy(c0))/dot(px,r1)*.051*mix(.16,1.35,m)*ld);rock=c0*24.;}
  if(Z<1.){vec3 q=o*63.;n=normalize(n+(vec3(n3(q),n3(q+5.),n3(q+11.))-.5)*.05*(1.+ld)*(1.-Z));}
  vec2 G=g*57.29578;float la=abs(G.y);vec3 L=vec3(0),S=L;
  float t1=g3(T2*o*44.)-.5,t2=g3(T1*o*120.+2.+t1*1.6)-.5,t3=0.;if(Z>0.&&ld>0.){if(seen.y>0.)t3=(g3(T2*o*330.+4.+t2*1.8)-.5)*seen.y;if(seen.z>0.)t3+=(g3(T1*o*900.+9.+t2*2.)-.5)*seen.z*.8;}
  if(ld>0.){float br=n3(o*5.)*.6+n3(o*13.)*.4;L=textureLod(uBio,u+vec2(t1+t2*.5,t2-t1*.4)*vec2(.006/cl,.012),0.).rgb;
  L=mix(L,L*1.3+vec3(.10,.070,.045),smoothstep(.62,1.05,H.r)*(1.-Z*.55));
  L*=1.+(t1*.34+t2*.42)*mix(.55,1.,Z)+t3*.55;L=mix(L,L*vec3(.70,.86,.66),smoothstep(.02,.28,t2+t3*.7)*.7*Z*smoothstep(.02,-.10,L.r-L.g));
  L=mix(L,vec3(.30,.235,.165)*(.75+rock*.5),m*Z*.55*smoothstep(.25,.95,rock+t2));L=mix(L,vec3(.78,.79,.77),Z*smoothstep(.34,.60,H.b)*smoothstep(1.22,1.62,H.r+rock*.22+t2*.45)*smoothstep(24.,38.,la)*.72);
  L=mix(L,vec3(.42,.35,.19),Z*.42*smoothstep(-.12,.22,t1+t3*.5)*(1.-smoothstep(.0,.13,edge)));L*=.80+.42*br;}
  float sho=H.g;if(ld<1.){float sh2=mix(sho,sho*(.72+t1*.9+t2*.8),Z);S=mix(vec3(.007,.050,.085),vec3(.022,.150,.185),smoothstep(.04,mix(.55,.72,Z),sh2));S*=.82+.36*g3(o*3.2+4.);S*=1.+(t2*.12+t3*.10)*Z;
  S=mix(S,vec3(.10,.27,.27),Z*.42*smoothstep(-.34,-.02,edge+t2*.16)*smoothstep(-.30,.25,t1+t2));
  vec2 gr=abs(fract(G/30.+.5)-.5)*30.;float w=.16*exp2(lo);float gl=max(1.-smoothstep(w*.5,w*1.6,gr.x*cl),1.-smoothstep(w*.5,w*1.6,gr.y));S+=vec3(.012,.026,.03)*gl*(1.-smoothstep(70.,82.,la)*.8)*(1.-Z);}
  vec3 a=mix(S,L,ld);float oc=mix(1.-.42*(1.-Z*.8)*smoothstep(.10,.62,sho)*(1.-smoothstep(.62,.95,sho)),1.,ld);
  vec3 W=normalize(vM*n);vec3 c=mlit(a,W,oc);vec3 Rf=reflect(vec3(0,0,-1),W);float fr=pow(1.-max(W.z,0.),4.);c+=room(Rf,.75)*(mix(.030,.012,ld)+fr*.10);
  gl_FragColor=vec4(mix(film(c)*mix(1.,gDet,near),day,here*uDay),1.);}`});
const earth=new THREE.Mesh(new THREE.SphereGeometry(1,560,320),earthM);{ // orient so lon 0 faces +z
 const p=earth.geometry.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i);p.setX(i,x);p.setZ(i,z)}}
spin.add(earth);
const objM=(c,metal=0,grain=0)=>new THREE.ShaderMaterial({side:2,vertexColors:c==null,uniforms:{uC:{value:col(c??'#fff')},uK:{value:new THREE.Vector2(metal,grain)}},vertexShader:`varying vec3 vN,vO,vC;void main(){vO=position;vC=vec3(1.);
 #ifdef USE_COLOR
 vC=color;
 #endif
 vN=normalize(mat3(modelViewMatrix)*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:STUDIO+`uniform vec3 uC;uniform vec2 uK;varying vec3 vN,vO,vC;void main(){vec3 N=normalize(vN);if(!gl_FrontFacing)N=-N;vec3 R=reflect(vec3(0,0,-1),N);float g=n3(vO*vec3(5.,34.,5.)+n3(vO*3.)*4.);vec3 a=uC*vC*(1.+(g-.5)*uK.y);float fr=pow(1.-max(N.z,0.),4.);
 vec3 c=mix(mlit(a,N,1.)+room(R,.25)*(.028+fr*.16),a*room(R,.32)*1.25+a*.12,uK.x);gl_FragColor=vec4(film(c),1.);}`});
const brass=objM('#d2a45a',1),wood=objM('#3d2114',0,.8);
{ // stand: turned base, short stem, yoke, sliding ring
 const lathe=p=>new THREE.LatheGeometry(p.map(q=>new THREE.Vector2(...q)),96);
 tip.add(new THREE.Mesh(lathe([[0,-1.66],[.60,-1.66],[.625,-1.645],[.63,-1.61],[.615,-1.585],[.57,-1.572],[.545,-1.558],[.53,-1.53],[.40,-1.485],[.22,-1.455],[.13,-1.42],[.10,-1.37],[.115,-1.33],[.155,-1.29],[.155,-1.255],[.11,-1.225],[.085,-1.19],[0,-1.18]]),wood));
 const Y=new THREE.TorusGeometry(1.19,.030,18,120,PI);Y.rotateZ(PI);tip.add(new THREE.Mesh(Y,brass));
 for(const m of [-1,1]){const k=ball([.052,.052,.052],10);k.translate(m*1.19,.02,0);tip.add(new THREE.Mesh(k,brass));const a=new THREE.CylinderGeometry(.017,.017,.12,14);a.rotateZ(PI/2);a.translate(m*1.13,.02,0);tip.add(new THREE.Mesh(a,brass))}
 pitchG.add(new THREE.Mesh(new THREE.TorusGeometry(1.085,.017,14,200),brass));
 for(const m of [-1,1]){const a=new THREE.CylinderGeometry(.018,.018,.13,14);a.translate(0,m*1.055,0);pitchG.add(new THREE.Mesh(a,brass));const k=ball([.034,.044,.034],8);k.translate(0,m*1.135,0);pitchG.add(new THREE.Mesh(k,brass))}
 const sh=new THREE.Mesh(new THREE.PlaneGeometry(3.4,1.05),new THREE.ShaderMaterial({transparent:true,depthWrite:false,vertexShader:`varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`varying vec2 u;void main(){float a=exp(-dot(u*vec2(1.7,2.),u*vec2(1.7,2.))*1.6);gl_FragColor=vec4(vec3(0.,.02,.03)*a*.75,a*.75);}`,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor}));sh.position.set(.22,-1.64,-1.4);sh.renderOrder=-1;root.add(sh)}
const ll=(lat,lon,r=1)=>V(sin(lon*D)*cos(lat*D)*r,sin(lat*D)*r,cos(lon*D)*cos(lat*D)*r);
async function paintGlobe(){
 const land=await coastline();const W=coarse?2048:4096,H=W/2,c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');x.fillStyle='#000';x.fillRect(0,0,W,H);
 const X=l=>(l+180)/360*W,Y=l=>(90-l)/180*H;x.fillStyle='#f00';x.beginPath();for(const r of land){r.forEach((p,i)=>i?x.lineTo(X(p[0]),Y(p[1])):x.moveTo(X(p[0]),Y(p[1])));x.closePath()}x.fill('evenodd');
 // mountain spines, green channel
 x.globalCompositeOperation='lighter';x.lineJoin=x.lineCap='round';
 const M=SPINES;
 for(const [w,a] of [[120,.045],[70,.065],[34,.11],[20,.13],[9,.15]]){x.strokeStyle=`rgba(0,255,0,${a})`;x.lineWidth=w*W/4096;for(const m of M){x.beginPath();m.forEach((p,i)=>i?x.lineTo(X(p[0]),Y(p[1])):x.moveTo(X(p[0]),Y(p[1])));x.stroke()}}
 const t=new THREE.CanvasTexture(c);t.wrapS=THREE.RepeatWrapping;t.colorSpace=THREE.NoColorSpace;t.anisotropy=8;
 const rt=new THREE.WebGLRenderTarget(W,H,{type:THREE.HalfFloatType,depthBuffer:false,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter,wrapS:THREE.RepeatWrapping});
 const s=new THREE.Scene,q=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({uniforms:{uMap:{value:t}},vertexShader:`varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}`,fragmentShader:STUDIO+/*glsl*/`uniform sampler2D uMap;varying vec2 u;
 vec2 bl(float r,float lod){vec2 s=vec2(0.);float w=0.;float k=1./max(cos((u.y-.5)*3.14159),.12);for(int i=0;i<40;i++){float f=(float(i)+.5)/40.,a=float(i)*2.39996;float g=exp(-f*2.);s+=textureLod(uMap,u+vec2(cos(a)*k*.5,sin(a))*sqrt(f)*r,lod).rg*g;w+=g;}return s/w;}
 float ridge(vec3 p){float s=0.,a=.56,w=1.;for(int i=0;i<4;i++){float n=1.-abs(n3(p)*2.-1.);n*=n*w;s+=n*a;w=clamp(n*1.9,0.,1.);p=p*2.13+vec3(3.1,1.7,5.3);a*=.52;}return s;}
 void main(){float la=(u.x-.5)*6.28318,ph=(u.y-.5)*3.14159;vec3 o=vec3(sin(la)*cos(ph),sin(ph),cos(la)*cos(ph));
  vec2 a=bl(.0017,0.),b=bl(.011,2.);vec3 wp=vec3(n3(o*24.),n3(o*24.+7.),n3(o*24.+13.))-.5+(vec3(n3(o*62.),n3(o*62.+7.),n3(o*62.+13.))-.5)*.45;
  float m=textureLod(uMap,u+wp.xy*vec2(.0052/max(cos(ph),.12),.0104),2.).g*.6+bl(.009,2.).g*.4;float r=ridge((o+wp*.016)*34.);float ro=n3(o*22.)*.6+n3(o*60.)*.4;
  float land=smoothstep(.30,.70,a.r);float h=land*(.46+.18*smoothstep(.5,1.,b.r)+(ro-.5)*.20+m*(.35+2.1*r));gl_FragColor=vec4(h,b.r,m,a.r);}`}));q.frustumCulled=false;s.add(q);
 br.setRenderTarget(rt);br.render(s,new THREE.OrthographicCamera);br.setRenderTarget(null);GU.uMap.value=t;GU.uHt.value=rt.texture;
 // what grows where: by latitude and rainfall, with soft uneven borders
 const bt=new THREE.WebGLRenderTarget(1024,512,{type:THREE.HalfFloatType,depthBuffer:false,wrapS:THREE.RepeatWrapping});
 const dry=[[10,22,24,8],[46,24,14,9],[133,-25,13,7],[62,38,18,8],[95,42,20,6],[-111,32,9,9],[21,-24,7,8],[-69,-28,5,16],[72,27,6,5]],semi=[[-101,40,8,11],[-103,25,6,6],[-118,41,6,6],[10,13,30,4],[42,3,9,9],[24,-19,15,7],[133,-22,19,12],[-41,-9,6,6],[-65,-37,7,8],[-4,39,5,3.5],[34,39,8,3],[65,49,28,4],[103,38,16,7],[78,21,6,8],[0,34,14,3]];
 const sp=l=>l.map(v=>`s=max(s,spot(G,vec4(${v.map(n=>n.toFixed(1))})));`).join('');
 q.material=new THREE.ShaderMaterial({vertexShader:q.material.vertexShader,fragmentShader:STUDIO+`varying vec2 u;float spot(vec2 g,vec4 s){vec2 d=(g-s.xy)/s.zw;return exp(-dot(d,d));}float dryness(vec2 G){float s=0.;${sp(dry)}return s;}float steppe(vec2 G){float s=0.;${sp(semi)}return s;}
 void main(){vec2 g=(u-.5)*vec2(6.2831853,3.14159265),G=g*57.29578;vec3 o=vec3(sin(g.x)*cos(g.y),sin(g.y),cos(g.x)*cos(g.y));float la=abs(G.y),br=n3(o*5.)*.6+n3(o*13.)*.4,f=(n3(o*17.)-.5)*.6+(n3(o*41.)-.5)*.4;
  float d=smoothstep(.22,.72,dryness(G)+(br-.5)*.4+f*.25),t=smoothstep(.20,.80,steppe(G)+(br-.5)*.3+f*.45);
  vec3 L=mix(vec3(.050,.150,.070),vec3(.125,.190,.072),smoothstep(8.,42.,la+(br-.5)*22.));L=mix(L,vec3(.090,.165,.062),smoothstep(.02,.22,f)*.6);L=mix(L,vec3(.245,.232,.088),t*.8);L=mix(L,vec3(.47,.270,.110),d);L=mix(L,vec3(.36,.225,.105),d*smoothstep(-.02,.22,f)*.6);
  L=mix(L,vec3(.085,.140,.092),smoothstep(48.,60.,la+(br-.5)*10.)*.8);L=mix(L,vec3(.150,.170,.130),smoothstep(63.,70.,la+(br-.5)*8.));
  float ice=max(smoothstep(64.,70.,-G.y),max(spot(G,vec4(-41,74,17,11))*1.6,smoothstep(74.,80.,G.y)));gl_FragColor=vec4(mix(L,vec3(.80,.82,.79),smoothstep(.35,.7,ice+(br-.5)*.3)),1.);}`});
 br.setRenderTarget(bt);br.render(s,new THREE.OrthographicCamera);br.setRenderTarget(null);GU.uBio.value=bt.texture;GU.uOn.value=1;dirty=true;
 for(const k in AT){const t=await regionTex(k);br.initTexture(t);REGS[k]={t,...frame(...AT[k])}}dropCoast()}
// the land round each stop, and how the globe goes over to it: 0 far off, 1 from where the ground alone could be drawn
const REGS={},frame=(la,lo)=>({c:ll(la,lo),e:V(cos(lo*D),0,-sin(lo*D)),n:V(-sin(lo*D)*sin(la*D),cos(la*D),-cos(lo*D)*sin(la*D))}),ROUND=2.6e6;let handed=false;
function nearing(b){const c=b?ll(b.lat,b.lon):null,s=b?H/b.r*6.371e6:1e9,r=c&&Object.entries(REGS).sort((x,y)=>y[1].c.dot(c)-x[1].c.dot(c))[0];DRIFT.value.set(0,0);GU.uDay.value=0;if(!r||b.k<.5)return;const g=r[1];
 GU.uDay.value=1-ss(Math.log(3.4e6),Math.log(1.2e7),Math.log(s));GU.uReg.value=g.t;GU.uHou.value=r[0]==='hou'?1:0;GU.uPx.value=s/H/wr.getPixelRatio();GU.uE.value.copy(g.e);GU.uN.value.copy(g.n);GU.uC.value.copy(g.c);if(s<ROUND)DRIFT.value.set(c.dot(g.e),c.dot(g.n)).multiplyScalar(6.371e6)}

// pins: a map pin for the guess, a marker post for the answer
const mkPin=()=>{const g=new THREE.Group,n=new THREE.CylinderGeometry(.006,.003,.12,10);n.translate(0,.06,0);g.add(new THREE.Mesh(n,objM('#cfd2cf',1)));const h=ball([.036,.036,.036],14);h.translate(0,.135,0);g.add(new THREE.Mesh(h,objM('#f4b93a')));return g};
const guessPin=mkPin(),truePin=new THREE.Group;{const g=post();g.scale(.17,.17,.17);truePin.add(new THREE.Mesh(g,objM(null)))}
guessPin.visible=truePin.visible=false;spin.add(guessPin,truePin);
const AKL=[-36.85,174.76];const P={desk:1,truth:AKL,world:null,ball:null,onTold:null,onFree:null,shadow:null};let guess=null,arc=null;
const seat=(o,p,l=0)=>{o.position.copy(p).multiplyScalar(1.012+l);o.quaternion.setFromUnitVectors(V(0,1,0),p)};seat(truePin,ll(...AKL));
const kmTo=(a,b)=>{const p=a[0]*D,q=b[0]*D,s=sin((q-p)/2)**2+cos(p)*cos(q)*sin((b[1]-a[1])*D/2)**2;return 2*6371.0088*Math.asin(min(1,sqrt(s)))};
function buildArc(){if(arc){spin.remove(arc);arc.geometry.dispose()}const a=ll(...guess),b=ll(...P.truth),w=max(1e-4,a.angleTo(b)),N=220,M=10,pos=[],idx=[];const Q3=[];
 let ax=V().crossVectors(a,b);if(ax.lengthSq()<1e-8)ax=V().crossVectors(a,V(0,1,0));ax.normalize();for(let i=0;i<=N;i++){const t=i/N;Q3.push(a.clone().applyAxisAngle(ax,w*t).multiplyScalar(1.02+sin(PI*t)*min(.30,.06+w*.105)*min(1,w*4)))}
 const r=.0085*min(1,.35+w*2);for(let i=0;i<=N;i++){const d=Q3[min(N,i+1)].clone().sub(Q3[max(0,i-1)]).normalize(),u=Q3[i].clone().normalize(),s=V().crossVectors(d,u).normalize(),v=V().crossVectors(s,d);for(let j=0;j<=M;j++){const q=j/M*TAU;pos.push(Q3[i].x+(s.x*cos(q)+v.x*sin(q))*r,Q3[i].y+(s.y*cos(q)+v.y*sin(q))*r,Q3[i].z+(s.z*cos(q)+v.z*sin(q))*r);if(i<N&&j<M){const e=i*(M+1)+j,f=e+M+1;idx.push(e,f,e+1,e+1,f,f+1)}}}
 const g=new THREE.BufferGeometry;g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();arc=new THREE.Mesh(g,objM('#e8402c'));arc.userData={n:idx.length,ax,a,w,step:M*6,N};g.setDrawRange(0,0);spin.add(arc)}

/* ---------- state ---------- */
let W=1,H=1,dirty=true,yaw=0,pit=0,vy=0,vp=0,fov=1,baseF=46,homeYaw=0;
let big=0,bigT=0,hover=false,zoom=1,zoomT=1,lat=14,lon=28,vlat=0,vlon=0,phase='look',t0=0,drop=0,lay={s:{},b:{}},aim=null;
function resize(){W=innerWidth;H=innerHeight;const dp=min(devicePixelRatio||1,2)*qual;wr.setPixelRatio(dp);wr.setSize(W,H,false);br.setPixelRatio(min(devicePixelRatio||1,2));br.setSize(W,H,false);bc.right=W;bc.top=H;bc.updateProjectionMatrix();
 const a=W/H;baseF=a>1.2?46:a>.8?56:67;const nh=a>1.2?0:-7*D;if(yaw===homeYaw)yaw=nh;homeYaw=nh;camera.aspect=a;
 seatGlobe();
 const cv=$('#compass'),d=min(devicePixelRatio||1,2);cv.width=cv.clientWidth*d;cv.height=cv.clientHeight*d;dirty=true}
// where the globe sits, small and opened. P.desk is its size on the desk
function seatGlobe(){const ph=W<=640;lay=ph?{s:{r:min(46,W*.118),x:W-min(46,W*.118)*1.56,y:H-min(46,W*.118)*1.7-84},b:{r:min(W*.405,H*.235),x:W/2,y:H*.545}}:{s:{r:cl(H*.118,74,122)*P.desk},b:{r:min(H*.315,W*.25)}};
 if(!ph){lay.s.x=W-lay.s.r*1.2-46;lay.s.y=H-lay.s.r*1.7-102;lay.b.x=W-lay.b.r*1.24-(W>1100?W*.055:24);lay.b.y=H*.43}
 B.style.setProperty('--ring',lay.b.x-lay.b.r*1.24+'px');
 const o=$('#open').style,s=lay.s;o.left=s.x-s.r*1.25+'px';o.top=s.y-s.r*1.25+'px';o.width=s.r*2.5+'px';o.height=s.r*2.9+'px';
 const p=$('#pad').style,b=lay.b;p.left=b.x-b.r+'px';p.top=b.y-b.r+'px';p.width=p.height=b.r*2+'px';
 for(const k of ['#guess']){$(k).style.left=b.x+'px';$(k).style.top=min(H-70,b.y+b.r*1.74+10)+'px'}dirty=true}
let qual=1,rez=false;
function compass(){const c=$('#compass'),x=c.getContext('2d'),d=min(devicePixelRatio||1,2),w=c.width/d,h=c.height/d;x.setTransform(d,0,0,d,0,0);x.clearRect(0,0,w,h);const hd=((HEAD+yaw/D)%360+360)%360;x.textAlign='center';x.fillStyle=x.strokeStyle='#fffdf6';x.lineCap='round';
 for(let i=-60;i<=60;i++){const v=Math.round(hd/5)*5+i*5;let q=v-hd;if(abs(q)>62)continue;const X=w/2+q*w/124,m=((v%360)+360)%360,al=cl((58-abs(q))/22);x.globalAlpha=al;const n={0:'N',90:'E',180:'S',270:'W'}[m];
  if(n){x.font='600 20px Outfit,"Avenir Next",sans-serif';x.fillText(n,X,h-3)}else if(m%45==0){x.font='500 13px Outfit,"Avenir Next",sans-serif';x.fillText({45:'NE',135:'SE',225:'SW',315:'NW'}[m],X,h-5)}
  x.lineWidth=m%45==0?2.6:1.8;x.globalAlpha=al*(m%15?.7:1);x.beginPath();x.moveTo(X,8);x.lineTo(X,m%15?12:16);x.stroke()}
 x.globalAlpha=1;x.fillStyle='#d8372a';x.beginPath();x.moveTo(w/2-5,0);x.lineTo(w/2+5,0);x.lineTo(w/2,9);x.fill()}

const cls=()=>{B.classList.toggle('big',bigT>0);B.classList.toggle('pinned',!!guess);B.classList.toggle('sent',phase=='fly'||phase=='told');B.classList.toggle('told',phase=='told');B.classList.toggle('done',phase=='done')};
function open(byHover){if(P.ball&&!byHover)P.want=true;if(bigT||phase!='look'||P.ball||P.lock)return;hover=!!byHover;bigT=1;vlon=0;cls()}
function close(){if(phase=='fly')return;if(phase=='told')return free();if(!bigT)return;const f=document.activeElement===$('#pad')||document.activeElement===$('#guess');bigT=0;zoomT=1;hover=false;cls();if(f)$('#open').focus({preventScroll:true})}
function pinAt(la,lo){guess=[la,lo];guessPin.visible=true;seat(guessPin,ll(la,lo));drop=still?1:0;cls();dirty=true}
function send(){if(!guess||phase!='look')return;phase='fly';t0=now;hover=false;zoomT=1;buildArc();const c=lon;lon=((c+180)%360+360)%360-180;cls();$('#km').textContent='0 km'}
function free(){phase='done';bigT=0;zoomT=1;cls();P.onFree?.();$('#look').focus({preventScroll:true})}
function reset(){phase='look';guess=null;guessPin.visible=truePin.visible=false;if(arc){spin.remove(arc);arc=null}bigT=0;zoomT=1;yawTo=homeYaw;cls();$('#look').focus({preventScroll:true})}
let yawTo=null,now=0,mt=0;
const pick=(cx,cy)=>{const r=lay.b.r*zoom,x=(cx-lay.b.x)/r,y=-(cy-lay.b.y)/r,q=x*x+y*y;if(q>1)return null;spin.updateWorldMatrix(true,false);const m=new THREE.Matrix4().extractRotation(spin.matrixWorld).invert(),v=V(x,y,sqrt(1-q)).applyMatrix4(m).normalize();return[Math.asin(v.y)/D,atan2(v.x,v.z)/D]};

// scene
{const el=$('#look');let id=null,x=0,y=0,mv=0,pts=new Map,pd=0;
 el.addEventListener('pointerdown',e=>{P.press?.();pts.set(e.pointerId,[e.clientX,e.clientY]);el.setPointerCapture(e.pointerId);if(pts.size==1){id=e.pointerId;x=e.clientX;y=e.clientY;mv=0;vy=vp=0;yawTo=null;el.classList.add('held')}});
 el.addEventListener('pointermove',e=>{if(pts.has(e.pointerId))pts.set(e.pointerId,[e.clientX,e.clientY]);if(pts.size==2){const [a,b]=[...pts.values()],d=hypot(a[0]-b[0],a[1]-b[1]);if(pd)fov=cl(fov*pd/d,.4,1.15);pd=d;return}if(e.pointerId!==id)return;const dx=e.clientX-x,dy=e.clientY-y;x=e.clientX;y=e.clientY;mv+=abs(dx)+abs(dy);const k=camera.fov*D/H*1.15;yaw-=dx*k;pit=cl(pit+dy*k,-.42,.62);const q=16.7/max(8,e.timeStamp-mt);mt=e.timeStamp;vy=mix(vy,-dx*k*q,.5);vp=mix(vp,dy*k*q,.5)});
 const up=e=>{pts.delete(e.pointerId);pd=0;if(e.pointerId!==id)return;id=null;el.classList.remove('held');if(mv<6){if(bigT)close();else if(e.type==='pointerup')P.tap?.(e.clientX,e.clientY)}if(still||e.timeStamp-mt>90)vy=vp=0};el.addEventListener('pointerup',up);el.addEventListener('pointercancel',up);
 el.addEventListener('wheel',e=>{e.preventDefault();fov=cl(fov*exp(e.deltaY*.0012),.4,1.15)},{passive:false});
 el.addEventListener('keydown',e=>{const k={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,1],ArrowDown:[0,-1]}[e.key];if(k){e.preventDefault();yawTo=null;if(still){yaw+=k[0]*.09;pit=cl(pit+k[1]*.06,-.42,.62)}else{vy+=k[0]*.012;vp+=k[1]*.008}}else if(e.key=='+'||e.key=='=')fov=cl(fov*.88,.4,1.15);else if(e.key=='-')fov=cl(fov/.88,.4,1.15)})}
// globe
{const o=$('#open'),el=$('#pad');let tm=0,id=null,x=0,y=0,mv=0,pts=new Map,pd=0;
 for(const k of['pointerenter','pointermove'])o.addEventListener(k,e=>{if(e.pointerType=='mouse'&&!e.buttons&&(k=='pointerenter'||hypot(e.movementX,e.movementY)>3)){clearTimeout(tm);tm=setTimeout(()=>open(true),110)}});o.addEventListener('pointerleave',()=>clearTimeout(tm));
 o.addEventListener('click',e=>{clearTimeout(tm);open(false);if(!e.detail)el.focus()});
 let lv=0;addEventListener('pointermove',e=>{if(!bigT||!hover||phase!='look'||e.pointerType!='mouse'||e.buttons)return;const d=hypot(e.clientX-lay.b.x,e.clientY-lay.b.y),k=e.clientX>lay.b.x-lay.b.r*1.25&&e.clientY>lay.b.y-lay.b.r*1.15;clearTimeout(lv);if(!k&&d>lay.b.r*1.2)lv=setTimeout(close,260)});
 el.addEventListener('pointerdown',e=>{if(phase!='look')return;pts.set(e.pointerId,[e.clientX,e.clientY]);el.setPointerCapture(e.pointerId);aim=null;if(pts.size==1){id=e.pointerId;x=e.clientX;y=e.clientY;mv=0;vlat=vlon=0;el.classList.add('held')}else mv=99});
 el.addEventListener('pointermove',e=>{if(pts.has(e.pointerId))pts.set(e.pointerId,[e.clientX,e.clientY]);if(pts.size==2){const [a,b]=[...pts.values()],d=hypot(a[0]-b[0],a[1]-b[1]);if(pd)zoomT=zoom=cl(zoom*d/pd,1,3.4);pd=d;return}if(e.pointerId!==id)return;const dx=e.clientX-x,dy=e.clientY-y;x=e.clientX;y=e.clientY;mv+=abs(dx)+abs(dy);if(mv<5)return;const k=57.3/(lay.b.r*zoom);const a=-dx*k/max(.45,cos(lat*D)),b=dy*k;lon+=a;lat=cl(lat+b,-80,80);const q=16.7/max(8,e.timeStamp-mt);mt=e.timeStamp;vlon=mix(vlon,a*q,.5);vlat=mix(vlat,b*q,.5)});
 const up=e=>{pts.delete(e.pointerId);pd=0;if(e.pointerId!==id)return;id=null;el.classList.remove('held');if(mv<5&&e.type=='pointerup'){const p=pick(e.clientX,e.clientY);if(p)pinAt(...p)}if(still||e.timeStamp-mt>90)vlat=vlon=0};el.addEventListener('pointerup',up);el.addEventListener('pointercancel',up);
 el.addEventListener('wheel',e=>{e.preventDefault();if(phase=='look')zoomT=cl(zoomT*exp(-e.deltaY*.0016),1,3.4)},{passive:false});
 el.addEventListener('keydown',e=>{if(phase!='look')return;const k={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,1],ArrowDown:[0,-1]}[e.key],s=(e.shiftKey?1.5:7)/zoom;if(k){e.preventDefault();aim=[lat,lon];lon+=k[0]*s;lat=cl(lat+k[1]*s,-80,80);if(aim)pinAt(lat,((lon+180)%360+360)%360-180)}else if(e.key=='Enter'||e.key==' '){e.preventDefault();guess?send():pinAt(lat,((lon+180)%360+360)%360-180)}else if(e.key=='+'||e.key=='=')zoomT=cl(zoomT*1.25,1,3.4);else if(e.key=='-')zoomT=cl(zoomT/1.25,1,3.4)})}
$('#guess').onclick=send;addEventListener('keydown',e=>{if(e.key=='Escape')close()});

/* ---------- frame ---------- */
const ease=t=>t<.5?4*t*t*t:1-pow(-2*t+2,3)/2,near=(a,b)=>a+((b-a+540)%360+360)%360-180;
let last=0,slow=0,nfr=0;
function tick(ms){now=ms/1000;const dt=min(.5,now-last||.016);last=now;if(rez){rez=false;resize()}const t=still?4:now;U.uTime.value=t;
 if(yawTo!=null){yaw=mix(yaw,yawTo,1-exp(-dt*2.2));pit=mix(pit,0,1-exp(-dt*2.2));if(abs(yaw-yawTo)<.0004){yaw=yawTo;yawTo=null}}
 if(!$('#look').classList.contains('held')){const f=exp(-dt*4.6),g=(1-f)*60/4.6;yaw+=vy*g;pit=cl(pit+vp*g,-.42,.62);vy*=f;vp*=f}
 if(yawTo==null&&abs(yaw)>TAU)yaw-=Math.sign(yaw)*TAU;
 camera.fov=baseF*fov;camera.rotation.set(pit-(W/H>1.2?3.4:6.5)*D,-yaw,0);camera.updateProjectionMatrix();P.pre?.(dt,t);
 nearing(P.ball);
 if(!P.world){drift(t);drive(t);if(!still||!nfr){let u=false;flock.forEach((f,i)=>{if(f.r<60||f.call!=null){headsI.setMatrixAt(i,headM(f,t));u=true}});if(u)headsI.instanceMatrix.needsUpdate=true}
 wr.render(scene,camera);compass()}else P.world(t,dt);
 // globe
 big=still?bigT:mix(big,bigT,1-exp(-dt*7.5));if(abs(big-bigT)<.0008)big=bigT;zoom=still?zoomT:mix(zoom,zoomT,1-exp(-dt*10));const e=big;
 let X=mix(lay.s.x,lay.b.x,e),Y=mix(lay.s.y,lay.b.y,e)-sin(e*PI)*18,Rr=mix(lay.s.r,lay.b.r,e)*zoom;
 if(phase=='look'||phase=='done'){if(!bigT&&!still)lon+=dt*3.2;if(!$('#pad').classList.contains('held')){const f=exp(-dt*4),g=(1-f)*15;lon+=vlon*g;lat=cl(lat+vlat*g,-80,80);vlon*=f;vlat*=f}}
 else if(phase=='fly'&&arc){const Tt=still?.01:1.5+arc.userData.w*.75,p=cl((now-t0-.35)/Tt),k=ease(p),u=arc.userData;arc.geometry.setDrawRange(0,floor(k*u.N)*u.step);
  const hd=u.a.clone().applyAxisAngle(u.ax,u.w*mix(k*.96,.5,k*k*(u.w<1.5?1:.42))),la=Math.asin(cl(hd.y,-1,1))/D*.8,lo=near(lon,atan2(hd.x,hd.z)/D),s=still?1:1-exp(-dt*4.2);lat=mix(lat,la,s);lon=mix(lon,lo,s);
  $('#km').textContent=Math.round(kmTo(guess,P.truth)*k).toLocaleString('en-NZ')+' km';
  if(p>=1){phase='told';t0=now;truePin.visible=true;yawTo=P.world?null:W/H>1.2?25*D:homeYaw;cls();P.onTold?.(kmTo(guess,P.truth))}}
 const pk=1/pow(zoom,.85);if(drop<1)drop=min(1,drop+dt*3.4);const bn=drop<1?abs(cos(drop*PI*1.5))*(1-drop)*.45:0;if(guess){seat(guessPin,ll(...guess),bn);guessPin.scale.setScalar(pk*mix(1.7,1,e))}
 if(truePin.visible){const q=still?1:cl((now-t0)/.55);truePin.scale.setScalar(pk*(q<1?1+2.7*pow(q-1,3)+1.7*pow(q-1,2):1))}
 {const b=P.ball,k=b?b.k:0;if(b){X=b.x;Y=b.y;Rr=b.r;lat=b.lat;lon=b.lon}P.now={x:X,y:Y,r:Rr};for(const o of standO){o.visible=k<.98;o.position.y=o.userData.y-k*k*3.4}for(const o of ringO){o.visible=k<.98;o.scale.setScalar(1+k*k*3)}}
 root.position.set(X,H-Y,0);root.scale.setScalar(Rr);{const e2=max(e,P.ball?P.ball.k:0);ring.rotation.z=mix(-.36,0,e2);tip.rotation.x=mix(.17,0.10,e2);pitchG.rotation.x=(lat*D)-tip.rotation.x*e2;}spin.rotation.y=-lon*D;
 if(!P.ballOff){GU.uLod.value=Math.log2((GU.uHt.value?.image?.width||4096)/(TAU*Rr*br.getPixelRatio()));
  // from here down the ground is the same picture, so only one of them is drawn. While it is only being got ready, too faint to see, a corner is enough
  const faint=parseFloat($('#ball').style.opacity)<=.01;br.setScissorTest(faint);if(faint)br.setScissor(W/2,H/2,8,8);
  if(P.ball?.k>=1&&H/Rr*6.371e6<ROUND&&!faint){if(!handed)br.clear();handed=true}else{br.render(bs,bc);handed=false}}
 // give up resolution before frame rate
 if(++nfr>40&&!document.hidden){const lo=devicePixelRatio>1?.6:.85;if(dt<.2)slow=mix(slow,dt,.05);if(slow>.0225&&qual>lo&&!B.classList.contains('moving')){qual=max(lo,qual-.15);slow=.012;nfr=0;rez=true}}
 requestAnimationFrame(tick)}
const standO=[...tip.children.filter(c=>c!==ring),...root.children.filter(c=>c!==tip)],ringO=pitchG.children.filter(c=>c!==spin);standO.forEach(o=>o.userData.y=o.position.y);
resize();addEventListener('resize',resize);paintGlobe();
// jump to a state: ?s=open|pin|reveal&g=lat,lon&yaw=deg&pit=deg&t=seconds
{if(Q.has('yaw'))yaw=+Q.get('yaw')*D;if(Q.has('pit'))pit=+Q.get('pit')*D;if(Q.has('fov'))fov=+Q.get('fov');const s=Q.get('s'),g=(Q.get('g')||'-42,-72').split(',').map(Number);
 if(s){open(false);big=1;if(s!='open'){lat=g[0]*.6;lon=g[1];pinAt(...g)}if(s=='reveal')setTimeout(send,60)}}
export const M={$,B,Q,still,coarse,V,cl,mix,ss,ease,near,D,PI,TAU,U,EYE,P,scene,camera,wr,THREE,flock,postO,make:{paint,merge,paintM},car,ll,kmTo,reset,cls,open,close,seatGlobe,headM,ground,
 get W(){return W},get H(){return H},get baseF(){return baseF},get lay(){return lay},get phase(){return phase},set phase(v){phase=v},get yaw(){return yaw},set yaw(v){yaw=v;yawTo=null},get pit(){return pit},set pit(v){pit=v},get fov(){return fov},set fov(v){fov=v},get lat(){return lat},set lat(v){lat=v},get lon(){return lon},set lon(v){lon=v},get zoom(){return zoom},still0(){vy=vp=vlat=vlon=0;yawTo=null},hidePins(){guess=null;guessPin.visible=truePin.visible=false;if(arc){spin.remove(arc);arc=null}},truth(p){P.truth=p;seat(truePin,ll(...p))},snapGlobe(){big=bigT=0;zoom=zoomT=1},homeYaw:()=>homeYaw};
cls();window.__g={M,get st(){return{phase,lat,lon,guess,big,qual,slow,yaw}},wr,br,kmTo};
tick(performance.now());requestAnimationFrame(()=>requestAnimationFrame(()=>performance.mark('first')));
