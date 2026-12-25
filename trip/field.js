// Rice Stadium at night, from the fifty yard line. The floor and stands are painted by the same function as the view from above.
import * as THREE from '../lib/three.module.min.js';
import {mergeGeometries} from '../lib/BufferGeometryUtils.js';
import {FLOOR,NOISE} from './ground.js';
const {PI,sin,cos,min,max,abs,hypot,sqrt,floor:fl_,round,atan2,acos:acos_}=Math,TAU=PI*2,V=(x,y,z)=>new THREE.Vector3(x,y,z),mix=(a,b,k)=>a+(b-a)*k,cl=(x,a=0,b=1)=>min(b,max(a,x)),ss=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x);};
export const FOV=46;
export const KIT={x:0,z:0},SNARE=V(.52,1.02,.38);

// what a surface is made of: the third number of aM
const PAINT=0,HEAD=1,BRONZE=2,CHROME=3,CLOTH=4,WOOD=5,PISTE=6,LACQ=7,RUG=8,MESH=9,RUBBER=10,WHITES=11,CHINA=12,LEAF=13,PIECE=14,PLANK=15,LENS=16,KITC=17;
const TABLES=[[-8.4,-1.5,.1],[-5.6,-4.6,.5],[-9.8,-6.6,.9],[-13,-2.6,.3],[-13.6,-7.4,.7]];
const MAST=[[-54,-104],[54,-104],[-54,104],[54,104]],LAMPY=37;

/* ---------- light ---------- */
// one hard floodlight from behind on the right, three soft ones, a warm spot on the kit, bulbs over the tables, a white pool on the piste
const LIT=/*glsl*/`
uniform float uNear,uPix,uTime;uniform sampler2DShadow uS0,uS1,uS2;uniform mat4 uM0,uM1,uM2;
const vec3 KD=vec3(.5448,.7005,-.4607),KC=vec3(.72,.71,.65),SP=vec3(0.,16.,3.5);
const vec2 TAP[12]=vec2[12](vec2(-.326,-.406),vec2(-.840,-.074),vec2(-.696,.457),vec2(-.203,.621),vec2(.962,-.195),vec2(.473,-.480),vec2(.519,.767),vec2(.185,-.893),vec2(.507,.064),vec2(.896,.412),vec2(-.322,-.933),vec2(-.792,-.598));
float pcf(sampler2DShadow s,mat4 M,vec3 P,float r){vec4 q=M*vec4(P,1.);vec3 u=q.xyz/q.w;if(u.x<0.||u.y<0.||u.x>1.||u.y>1.||u.z>1.)return 1.;
 
 #ifdef FEW
 return (texture(s,vec3(u.xy+TAP[3]*r,u.z))+texture(s,vec3(u.xy+TAP[7]*r,u.z)))*.5;
 #else
 float a=0.;for(int i=0;i<12;i++)a+=texture(s,vec3(u.xy+TAP[i]*r,u.z));return a/12.;
 #endif
}
vec3 roll(vec3 c){float l=max(c.r,max(c.g,c.b));if(l>.6){float n=.6+.37*(1.-exp(-(l-.6)/.5));c*=n/l;c=mix(c,vec3(n),smoothstep(.8,4.,l)*.55);}return c;}
// the stadium as a shiny thing sees it
vec3 env(vec3 R,float g){float y=R.y,b=mix(.5,.05,g);
 vec3 c=mix(vec3(.10,.17,.24),vec3(.025,.06,.11),smoothstep(0.,.8,y));
 c=mix(c,vec3(.055,.075,.105),smoothstep(.36+b,.36-b,y));c=mix(c,vec3(.34,.38,.40),smoothstep(.05+b*.4,.0,abs(y-.36))*.35);
 c=mix(c,vec3(.115,.135,.10),smoothstep(.02+b,.02-b,y));c+=vec3(.62,.66,.70)*smoothstep(.12+b*.5,.0,abs(y-.10))*.70;
 float e=mix(6.,260.,g*g),k=mix(.35,2.6,g*g);
 c+=vec3(1.,.97,.90)*k*(pow(max(dot(R,KD),0.),e)+.7*pow(max(dot(R,normalize(vec3(-.62,.5,-.60))),0.),e)+.55*pow(max(dot(R,normalize(vec3(-.55,.45,.70))),0.),e)+.55*pow(max(dot(R,normalize(vec3(.62,.42,.66))),0.),e));
 return c;}
vec3 pools(vec3 P){vec2 a=(P.xz-vec2(-10.2,-4.6))/vec2(5.4,5.),b=(P.xz-vec2(6.6,-2.4))/vec2(3.2,6.);
 return vec3(1.,.63,.31)*.80*exp(-dot(a,a)*dot(a,a)*.8)+vec3(.80,.90,1.)*.42*exp(-dot(b,b));}
// k: x shadow from the floodlight, y open sky, z shadow from the spot
vec3 shade(vec3 P,vec3 N,out vec3 k,out vec3 S,out float cone){
 k=vec3(pcf(uS0,uM0,P+N*.018,.0007),1.,0.);k.y=.28+.72*pcf(uS2,uM2,P+N*.10+vec3(0.,.05,0.),.0085);
 S=SP-P;float sd=length(S);S/=sd;cone=smoothstep(.9890,.9935,dot(S,normalize(SP)));if(cone>0.)k.z=pcf(uS1,uM1,P+N*.008,.0022);
 vec3 l=mix(vec3(.10,.15,.12),vec3(.17,.23,.30),N.y*.5+.5)*k.y;
 l+=KC*max(dot(N,KD),0.)*k.x;
 l+=(vec3(.26,.33,.42)*max(dot(N,vec3(-.62,.62,-.48)),0.)+vec3(.28,.31,.33)*max(dot(N,vec3(-.50,.55,.67)),0.)+vec3(.34,.34,.32)*max(dot(N,vec3(.60,.50,.62)),0.))*(.4+.6*k.y);
 l+=pools(P)*(.62+.38*N.y)*mix(.45,1.,k.y);
 l+=vec3(1.55,1.16,.74)*cone*k.z*max(dot(N,S)*.86+.14,0.);
 return l;}
// how the floodlights lie across the pitch: strongest in the middle distance, less at the ends
float fall(vec3 P){return (.84+.46*exp(-dot(P.xz-vec2(3.,-24.),P.xz-vec2(3.,-24.))/420.))*mix(1.,.52,smoothstep(20.,74.,length(P.xz*vec2(1.5,1.))));}
vec3 lush(vec3 q){float g=max(q.g-max(q.r,q.b),0.);return mix(q,mix(vec3(dot(q,vec3(.3,.6,.1))),q,.80)*vec3(1.04,.93,.84),smoothstep(.02,.12,g));}
vec3 haze(vec3 c,float d){return mix(c,vec3(.10,.17,.23),1.-exp(-d*.0021));}
`;

const PAINTER=/*glsl*/`precision highp float;varying vec3 vC,vW,vN,vL;varying vec3 vM;`+NOISE+LIT+/*glsl*/`
vec3 bump(vec3 N,float h){vec3 a=dFdx(vW),b=dFdy(vW),r=cross(b,N),s=cross(N,a);float d=dot(a,r);return normalize(abs(d)*N-sign(d)*(dFdx(h)*r+dFdy(h)*s));}
vec3 along(vec3 N,float h){vec3 a=dFdx(vW),b=dFdy(vW),r=cross(b,N),s=cross(N,a);float d=dot(a,r);vec3 g=sign(d)*(dFdx(h)*r+dFdy(h)*s);float l=length(g);return l>1e-9?g/l:vec3(0.);}
float fine(float px,float s){return smoothstep(s*.6,s*.16,px);} // how much of a detail of size s survives at this distance
void main(){
 vec3 N=normalize(vN);if(!gl_FrontFacing)N=-N;vec3 a=vC,L=vL,E=cameraPosition,I=normalize(vW-E);float d=length(vW-E),px=d*uPix,m=vM.x,e=vM.y,g=mix(.35,.8,m),f0=.03,sp=1.,wrap=0.,r=length(L.xz);
 int K=int(vM.z*255.+.5);vec3 G=vec3(0.);
 if(K==${HEAD}){float an=atan(L.z,L.x);g=.42;f0=.035;a*=1.-.10*smoothstep(.90,.99,r);a=mix(a,a*vec3(.90,.89,.87),smoothstep(.012,.0,abs(r-.86)-.028)*.8);a*=1.-.16*smoothstep(.006+px,.0,abs(r-.905))-.10*smoothstep(.006+px,.0,abs(r-.815));
  a*=1.-.09*(1.-smoothstep(.0,.34,length(L.xz-vec2(.06,-.04))))*(.6+.4*gn(L.xz*9.));a*=1.+(gh(floor(L.xz*420.))-.5)*.05*fine(px,.002);}
 else if(K==${BRONZE}){m=1.;g=.62;G=along(N,r);float w=sin(r*2400.)*.5+sin(r*1370.+1.)*.5;N=normalize(N+G*w*.10*fine(px,.005));a*=.94+.05*sin(r*520.)*fine(px,.018)+.10*gn(vec2(r*70.,2.));a=mix(a,a*vec3(.86,.72,.55),smoothstep(.05,.03,r)*.5);}
 else if(K==${CHROME}){m=1.;g=.92;}
 else if(K==${CLOTH}){g=0.;f0=0.;wrap=.22;float w=sin(L.x*1500.)*sin(L.z*1500.+L.y*1500.);a*=1.+.05*w*fine(px,.004);a*=.96+.08*gn(L.xz*3.+L.y);}
 else if(K==${WOOD}||K==${PIECE}){float q=gn(vec2(L.x*7.+L.y*3.,(L.z+L.y*.6)*110.))*.6+gn(vec2(L.x*22.,(L.z-L.y)*330.))*.4;float k=K==${PIECE}?.28:.62;a*=1.+(q-.5)*k*fine(px,.012);g=K==${PIECE}?.62:.40;f0=.045;}
 else if(K==${PLANK}){float w=.135,n=floor(L.z/w),f=abs(fract(L.z/w)-.5)*w;float o=gh(vec2(n,3.)),j=abs(mod(L.x+o*2.1,2.1)-1.05);float q=gn(vec2(L.x*3.+n*9.,L.z*70.))*.6+gn(vec2(L.x*9.+n,L.z*240.))*.4*fine(px,.006)+.2*(1.-fine(px,.006));
  a*=(.80+.36*o)*(1.+(q-.5)*.55);a*=1.-.62*max(ln(w*.5-f,.0022,px),ln(j,.0016,px));g=.45;f0=.04;}
 else if(K==${PISTE}){vec2 q=L.xz*mat2(.7071,-.7071,.7071,.7071)/.011;vec2 c=fract(q)-.5;float o=mod(floor(q.x)+floor(q.y),2.);float h=o>.5?.5-abs(c.x):.5-abs(c.y);float k=fine(px,.011);
  a*=mix(.92,.70+.50*h,k);N=normalize(N+vec3(o>.5?c.x:0.,0.,o>.5?0.:c.y)*.8*k);a*=1.-.35*ln(abs(mod(L.z+.65,1.3)-.65),.004,px);a*=.94+.12*gn(L.xz*vec2(2.,.7)+4.);m=.55;g=.34;}
 else if(K==${LACQ}){g=.86;f0=.05;a*=.86+.14*smoothstep(-.2,.2,L.y);a*=1.+(gh(floor(L.xy*700.)+floor(L.z*700.))-.5)*.22*fine(px,.0022);}
 else if(K==${RUG}){float an=atan(L.z,L.x);vec3 re=vec3(.285,.052,.046),cr=vec3(.45,.37,.26),nv=vec3(.070,.105,.165);a=re;
  #define BAND(R,W) ln(abs(r-R),W,px)
  a=mix(a,nv,BAND(1.60,.085));a=mix(a,cr,max(BAND(1.695,.010),BAND(1.505,.010)));
  float t=an*36./6.2832,z=(fract(t)-.5)*6.2832*1.6/36.;a=mix(a,cr,smoothstep(px,-px,abs(z)+abs(r-1.60)-.046));a=mix(a,re,smoothstep(px,-px,abs(z)+abs(r-1.60)-.020));
  float pe=1.02+.13*abs(cos(an*8.));a=mix(a,re*.72,smoothstep(px,-px,r-pe));a=mix(a,cr,ln(abs(r-pe),.008,px)*.9);
  float p2=.52+.10*cos(an*8.);a=mix(a,nv,smoothstep(px,-px,r-p2)*.9);a=mix(a,cr,ln(abs(r-p2),.008,px)*.9);a=mix(a,cr,smoothstep(px,-px,r-.17-.05*cos(an*8.))*.85);
  vec2 q=vec2(an*r,r);float n=gn(L.xz*310.)*.5+gn(L.xz*130.)*.5;a*=.80+.40*mix(.5,n,fine(px,.012));a*=.90+.2*gn(L.xz*5.);N=bump(N,n*.0015*fine(px,.012));g=0.;f0=0.;wrap=.15;}
 else if(K==${MESH}){vec2 q=vec2(atan(L.z,L.x)*.125,L.y)/.0062;vec2 c=abs(fract(q)-.5);float k=fine(px,.0062),w=smoothstep(.26,.40,max(c.x,c.y));a*=mix(.62,mix(.20,1.25,w),k);m=.5;g=.45;sp=mix(.7,w,k);}
 else if(K==${RUBBER}){g=.22;f0=.03;a*=.95+.1*gh(floor(L.xz*300.)+floor(L.y*300.))*fine(px,.004);}
 else if(K==${WHITES}){g=0.;f0=0.;wrap=.26;float h=gn(vec2(L.y*46.+L.x*13.,L.x*19.+L.z*24.))*.6+gn(vec2(L.x*50.-L.y*22.,L.y*31.+L.z*41.))*.4;N=bump(N,h*.0016);a*=.97+.05*h;}
 else if(K==${KITC}){g=0.;f0=0.;wrap=.10;float up=step(.70,L.y),wv=sin(L.x*1400.+L.z*900.)*sin(L.y*1400.),h=gn(vec2(L.y*46.+L.x*13.,L.x*19.+L.z*24.))*.6+gn(vec2(L.x*90.-L.y*42.,L.y*71.+L.z*81.))*.4;N=bump(N,h*.0022);a*=(.94+.10*h)*(1.+.07*wv*fine(px,.0045));
  float w=max(.0024,px*.6),k=.0024/w,t=L.x+.018*sin(L.y*7.);float s=smoothstep(w*2.,w*.6,abs(t-.052))*step(.0,-L.z)+.6*smoothstep(w*2.,w*.6,abs(L.x+.085))+.6*smoothstep(w*2.,w*.6,abs(L.y-1.225))*step(abs(L.x),.24);s*=up*step(abs(L.x),.26)*step(L.y,1.34);
  vec2 q=L.xy-(L.x>0.?vec2(.085,.80):vec2(-.085,.80)),dr=normalize(L.x>0.?vec2(.31,-.295):vec2(-.29,-.32));s+=(1.-up)*step(.42,L.y)*.8*smoothstep(w*2.,w*.6,abs(q.x*dr.y-q.y*dr.x+.012));a*=1.-.46*min(s,1.)*mix(.5,1.,k);a=mix(a,vec3(.12,.21,.38),step(.28,L.y)*step(L.y,.385)*max(ln(abs(L.y-.352),.011,px),ln(abs(L.y-.314),.011,px)));}
 else if(K==${CHINA}){g=.82;f0=.05;a*=1.-.10*smoothstep(.004+px,.0,abs(r-.082));}
 else if(K==${LENS}){g=.9;f0=.12;m=.35;}
 else if(K==${LEAF}){g=.25;wrap=.35;float h=gn(L.xy*60.)+gn(L.zy*60.);a*=.55+.55*h;N=bump(N,h*.006);}
 vec3 k,S;float cone;vec3 l=shade(vW,normalize(N-I*wrap),k,S,cone);
 if(K==${CLOTH}&&vW.x<-2.||K==${CHINA}&&vW.x<-2.){for(int i=0;i<5;i++){vec3 q=T5[i]-vW;float f=dot(q,q);l+=vec3(1.,.62,.28)*.030/(f+.05)*max(q.y+.2,0.);}}
 float fr=pow(clamp(1.+dot(I,N),0.,1.),5.);vec3 R=reflect(I,N),F=mix(vec3(f0),a*1.12,m)+(1.-mix(vec3(f0),a,m))*fr*g*.8;
 vec3 q;float occ=mix(.45,1.,k.y);
 if(K==${BRONZE}){q=vec3(0.);for(int i=-3;i<4;i++){vec3 Ri=reflect(I,normalize(N+G*float(i)*.13));q+=env(Ri,g)+vec3(1.5,1.2,.8)*cone*k.z*(.16+2.2*pow(max(dot(Ri,S),0.),26.))+KC*k.x*1.4*pow(max(dot(Ri,KD),0.),30.);}q/=7.;}
 else q=env(R,g);
 float sh=mix(14.,420.,g*g),am=mix(.12,1.5,g*g);q=q*occ+vec3(1.45,1.12,.76)*cone*k.z*am*pow(max(dot(R,S),0.),sh);
 q+=KC*k.x*am*.5*pow(max(dot(R,KD),0.),sh);
 vec3 c=a*l*(1.-m)+F*q*sp+a*m*l*(K==${CHROME}?.36:.22);
 c=mix(c,vC*1.12,e);c=roll(haze(c,d*(1.-e)));gl_FragColor=vec4(c+(gh(gl_FragCoord.xy)-.5)*.014,1.);}`.replace('T5[i]',`(i==0?${TABLES.map(([x,z],i)=>i<4?`vec3(${x.toFixed(2)},1.02,${z.toFixed(2)}):${i<3?`i==${i+1}?`:''}`:`vec3(${x.toFixed(2)},1.02,${z.toFixed(2)})`).join('')})`);

/* ---------- shapes ---------- */
const cyl=(r0,r1,h,s=28,open=false)=>new THREE.CylinderGeometry(r0,r1,h,s,1,open),box=(a,b,c)=>new THREE.BoxGeometry(a,b,c),ball=(r,s=16,t=12)=>new THREE.SphereGeometry(r,s,t),lathe=(p,s=36)=>new THREE.LatheGeometry(p.map(([a,b])=>new THREE.Vector2(a,b)),s);
const tube=(pts,r,n=24,s=8,shut=false)=>new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts,shut,'centripetal'),n,r,s,shut);
// a box with rounded edges: every vertex belongs to one corner
const rbox=(w,h,d,r,k=2)=>{const s=2*k+1,g=box(1,1,1);const b=new THREE.BoxGeometry(1,1,1,s,s,s),p=b.attributes.position,n=b.attributes.normal,H=[w/2-r,h/2-r,d/2-r];g.dispose();
 for(let i=0;i<p.count;i++){const v=[p.getX(i),p.getY(i),p.getZ(i)].map(x=>{const j=round((x+.5)*s);return j<=k?-(1-j/k):1-(s-j)/k;}),c=[p.getX(i),p.getY(i),p.getZ(i)].map((x,a)=>round((x+.5)*s)<=k?-H[a]:H[a]),u=v.map(x=>Math.tan(x*PI/4)),l=hypot(...u);p.setXYZ(i,...c.map((q,a)=>q+u[a]/l*r));n.setXYZ(i,...u.map(q=>q/l));}return b;};
// a cloth over a round table, with folds that deepen towards the hem
const drape=(R,H,seed)=>{const nt=200,nv=16,pos=[],ix=[];const f=t=>.55*cos(13*t+seed*7)+.30*cos(21*t+seed*3)+.25*cos(8*t+seed*5);
 for(let j=0;j<=nv;j++)for(let i=0;i<nt;i++){const t=i/nt*TAU;let r,y;if(j<4){r=[0,.5,.94,.985][j]*R;y=H;}else{const v=(j-4)/(nv-4);const w=f(t),s=w>0?w*.9:w*1.15;r=R+.010+.045*sqrt(v)+(.004+.085*v**.8)*s;y=H-.012-(H-.02)*v;}pos.push(cos(t)*r,y,-sin(t)*r);}
 for(let j=0;j<nv;j++)for(let i=0;i<nt;i++){const a=j*nt+i,b=j*nt+(i+1)%nt;ix.push(a,a+nt,b,b,a+nt,b+nt);}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(ix);g.computeVertexNormals();return g;};
// a smooth skin round a distance function (surface nets), in steps; skin() is the same in one go, or hands back one already made
let asked=null,made=null;
const skin=(...a)=>{if(made)return made.shift();if(asked){asked.push(a);return a.stub=new THREE.BoxGeometry(.01,.01,.01)}const g=skinSteps(...a);for(;;){const s=g.next();if(s.done)return s.value}};
function* skinSteps(f,lo,hi,s){const n=lo.map((a,i)=>Math.ceil((hi[i]-a)/s)+1),[nx,ny,nz]=n,val=new Float32Array(nx*ny*nz).fill(1),B=6,id=(i,j,k)=>i+nx*(j+ny*k),lim=s*B*.95;
 for(let k=0;k<nz;k+=B){yield;for(let j=0;j<ny;j+=B)for(let i=0;i<nx;i+=B){const c=f(lo[0]+(i+B/2)*s,lo[1]+(j+B/2)*s,lo[2]+(k+B/2)*s);const far=abs(c)>lim;
  for(let z=k;z<min(k+B,nz);z++)for(let y=j;y<min(j+B,ny);y++)for(let x=i;x<min(i+B,nx);x++)val[id(x,y,z)]=far?c:f(lo[0]+x*s,lo[1]+y*s,lo[2]+z*s);}}
 const at=new Int32Array(nx*ny*nz).fill(-1),pos=[],nor=[],ix=[];const E=[[0,1],[2,3],[4,5],[6,7],[0,2],[1,3],[4,6],[5,7],[0,4],[1,5],[2,6],[3,7]];
 for(let k=0;k<nz-1;k++){if(!(k%4))yield;for(let j=0;j<ny-1;j++)for(let i=0;i<nx-1;i++){const v=[];let m=0;for(let c=0;c<8;c++){v[c]=val[id(i+(c&1),j+(c>>1&1),k+(c>>2))];if(v[c]<0)m|=1<<c;}if(!m||m===255)continue;
  let x=0,y=0,z=0,q=0;for(const[a,b]of E){if((v[a]<0)===(v[b]<0))continue;const t=v[a]/(v[a]-v[b]);x+=mix(a&1,b&1,t);y+=mix(a>>1&1,b>>1&1,t);z+=mix(a>>2,b>>2,t);q++;}
  const X=lo[0]+(i+x/q)*s,Y=lo[1]+(j+y/q)*s,Z=lo[2]+(k+z/q)*s,h=s*.6,g=[f(X+h,Y,Z)-f(X-h,Y,Z),f(X,Y+h,Z)-f(X,Y-h,Z),f(X,Y,Z+h)-f(X,Y,Z-h)],l=hypot(...g)||1;at[id(i,j,k)]=pos.length/3;pos.push(X,Y,Z);nor.push(g[0]/l,g[1]/l,g[2]/l);}}
 yield;
 const quad=(a,b,c,d,up)=>{if(min(a,b,c,d)<0)return;up?ix.push(a,b,c,a,c,d):ix.push(a,c,b,a,d,c);};
 for(let k=1;k<nz-1;k++)for(let j=1;j<ny-1;j++)for(let i=1;i<nx-1;i++){const o=val[id(i,j,k)]<0;
  if(o!==val[id(i+1,j,k)]<0)quad(at[id(i,j-1,k-1)],at[id(i,j,k-1)],at[id(i,j,k)],at[id(i,j-1,k)],o);
  if(o!==val[id(i,j+1,k)]<0)quad(at[id(i-1,j,k-1)],at[id(i-1,j,k)],at[id(i,j,k)],at[id(i,j,k-1)],o);
  if(o!==val[id(i,j,k+1)]<0)quad(at[id(i-1,j-1,k)],at[id(i,j-1,k)],at[id(i,j,k)],at[id(i-1,j,k)],o);}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));g.setIndex(ix);return g;};

export function* fieldSteps(renderer,tex){
 const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(FOV,1,.05,2600);cam.rotation.order='YXZ';const coarse=matchMedia('(pointer:coarse)').matches;
 const U={uTime:{value:0},uField:{value:tex},uUp:{value:0},uNear:{value:0},uPix:{value:.001}};for(let i=0;i<3;i++){U['uS'+i]={value:null};U['uM'+i]={value:new THREE.Matrix4()};}

 yield;
 // ---- floor and stands
 const P=[],arc=(cx,cy,a0)=>{for(let i=0;i<=30;i++){const a=a0+PI/2*i/30;P.push([cx,cy,cos(a),sin(a)]);}};
 const seg=(x0,y0,x1,y1,nx,ny,n)=>{for(let i=1;i<n;i++)P.push([mix(x0,x1,i/n),mix(y0,y1,i/n),nx,ny]);};
 arc(14,46,0);seg(14,46,-14,46,0,1,4);arc(-14,46,PI/2);seg(-14,46,-14,-46,-1,0,14);arc(-14,-46,PI);seg(-14,-46,14,-46,0,-1,4);arc(14,-46,PI*1.5);seg(14,-46,14,46,1,0,14);
 const sideOf=(x,y)=>ss(.55,.8,abs(x)/(abs(x)+max(abs(y)-52,0)*1.2+1));
 const D=[1,1.01,8,16,24,31,31.02,34,45,56,67,1e3,1001],pos=[],aD=[],ix=[],n=P.length,J=D.length;
 D.forEach((d0,j)=>P.forEach(([bx,by,nx,ny])=>{const s=sideOf(bx+nx*64,by+ny*64),out=36+42*s,d=min(d0,out),x=bx+nx*(20+d),y=by+ny*(20+d);
  const h=j==0||j==J-1?0:d<=31.001?1.6+(d-1)*.52:mix(17.2+(d-31)*.5,j==6?23.5:23.5+(d-31)*.46,s);pos.push(x,h,-y);aD.push(j>=J-2?99:d,out);}));
 for(let j=0;j<J-1;j++)for(let i=0;i<n;i++){const a=j*n+i,b=j*n+(i+1)%n;ix.push(a,b,a+n,b,b+n,a+n);}
 const bowl=new THREE.BufferGeometry();bowl.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));bowl.setAttribute('aD',new THREE.Float32BufferAttribute(aD,2));bowl.setIndex(ix);
 const fl=new THREE.PlaneGeometry(1700,1700);fl.rotateX(-PI/2);fl.setAttribute('aD',new THREE.Float32BufferAttribute(new Float32Array(8),2));
 const fm=new THREE.ShaderMaterial({uniforms:U,side:THREE.DoubleSide,vertexShader:`attribute vec2 aD;uniform float uUp;varying vec3 vW;varying float vY;varying vec2 vD;void main(){vec3 p=position;vY=p.y;vD=aD;p.y*=uUp;vW=p;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
  fragmentShader:`precision highp float;varying vec3 vW;varying float vY;varying vec2 vD;uniform float uTime;`+FLOOR+LIT.replace('uPix,uTime;','uPix;')+/*glsl*/`
// turf seen from standing height: short strokes leaning every way
float turf(vec2 p,float px){float a=gn(p*rt(.5)*vec2(120.,20.)),b=gn(p*rt(-.7)*vec2(110.,18.)+7.),c=gn(p*rt(1.5)*vec2(130.,22.)+3.);float f=smoothstep(.022,.004,px);
 return mix(.5,max(a*.95,max(b,c*.9))-.12,f)*.62+gn(p*vec2(16.,11.))*.24*smoothstep(.12,.02,px)+.12*smoothstep(.02,.12,px)+gn(p*1.3)*.14;}
const vec3 WALL=vec3(.075,.135,.235);
// people in seats. f: up the slope inside a row, w: along the row in metres, seen at pr, pt metres a pixel
vec3 seats(float id,float f,float w,float pr,float pt,float hot,float see,out float glow){glow=0.;
 float k=smoothstep(.42,.16,max(pt,pr/see));float n=floor(w/.56);vec2 q=vec2((w/.56-n-.5)*.56,.88-(.97-f)*.97*see);vec2 h=vec2(gh(vec2(n,id)),gh(vec2(n+31.,id+17.)));
 float fill=.50+.42*smoothstep(.35,.65,gn(vec2(w*.09+3.,id*.23)));
 vec3 seat=vec3(.115,.175,.265),c=seat*.55;float P_=max(pr,pt);
 c=mix(c,seat*(.9+.5*q.y),smoothstep(P_,-P_,bx(q-vec2(0.,.30),vec2(.20,.22))-.03));
 float t=h.y;vec3 cl=t<.30?vec3(.12,.20,.36):t<.50?vec3(.42,.43,.42):t<.62?vec3(.42,.13,.10):t<.72?vec3(.46,.33,.16):t<.86?vec3(.16,.17,.20):vec3(.20,.30,.30);cl*=.75+.5*fract(h.x*37.);
 float on=step(h.x,fill);vec2 o=vec2((fract(h.x*91.)-.5)*.10,.02*sin(uTime*(1.+h.y)+h.x*40.));
 float body=smoothstep(P_,-P_,bx(q-o-vec2(0.,.24),vec2(.13,.24))-.09);float head=smoothstep(P_,-P_,length(q-o-vec2(0.,.71))-.125);
 vec3 sk=mix(vec3(.45,.30,.22),vec3(.20,.125,.09),fract(h.y*53.));sk=mix(sk,vec3(.07,.055,.05),smoothstep(-.02,.05,q.y-o.y-.735));
 c=mix(c,cl*(.62+.55*smoothstep(.0,.5,q.y)),body*on);c=mix(c,sk,head*on);
 vec3 av=mix(seat*.75,vec3(.215,.205,.21),fill*.72);c=mix(av*(.9+.2*gh(vec2(floor(w/1.7),id))),c,k);
 float ph=gh(vec2(n+7.,id+3.));if(ph>.9905){float tw=smoothstep(.25,.6,sin(uTime*.35+ph*9000.));vec2 z=q-o-vec2(.08,.52);float s=max(.05,P_*.9);glow=tw*on*exp(-dot(z,z)/(s*s))*min(1.,.09/s+.25);}
 return c*hot;}
vec3 stands(vec2 p,float ds,float out_){vec2 q=abs(p)-vec2(14.,46.);vec2 g=normalize(max(q,0.)+1e-5)*sign(p);if(max(q.x,q.y)<=0.)g=vec2(sign(p.x),0.);
 vec3 I=normalize(vW-cameraPosition);float d=length(vW-cameraPosition);vec2 b=bowl(p);float sg=(p.x<0.?1.:0.)+(p.y<0.?2.:0.);
 bool up=ds>31.01;float sl=.50;vec3 T=normalize(vec3(g.x,sl,-g.y)),A=vec3(-g.y,0.,-g.x);
 float pr=d*uPix*sqrt(max(1.-dot(I,T)*dot(I,T),0.004)),pt=d*uPix;pr=d*uPix*1.0/max(sqrt(max(1.-dot(I,T)*dot(I,T),0.)),.12);pt=d*uPix/max(sqrt(max(1.-dot(I,A)*dot(I,A),0.)),.12);
 float row=(up?ds-31.:ds-1.)/.86,id=floor(row),f=fract(row);float rad=b.y>1.0001?(20.+(up?31.:1.)+(id+.5)*.86)/45.:1.;
 float st=mod(b.x+5.027,10.053)-5.027,sec=floor((b.x+5.027)/10.053)+sg*20.;float w=st*rad;
 // light: the pitch spills on to the first rows, the lamps catch the far side, the top goes dark
 float hot=mix(1.35,.36,smoothstep(0.,30.,ds));if(up)hot=mix(.52,.30,smoothstep(31.,70.,ds));hot*=.80+.32*smoothstep(-.3,.9,dot(normalize(vec3(-g.x*.46,1.,g.y*.46)),KD));hot*=.88+.24*gn(p*.05+2.);
 float gw;float see=clamp(sqrt(max(1.-dot(I,T)*dot(I,T),0.)),.2,1.);vec3 c=seats(id+(up?60.:0.)+sec*131.,f,w,d*uPix,pt,hot,see,gw);
 float da=abs(w)-.62;float ai=smoothstep(pt,-pt,da);float step_=mix(.72,1.12,smoothstep(.45-pr,.45+pr,f));step_=mix(.92,step_,smoothstep(.6,.2,pr));vec3 con=vec3(.30,.315,.32)*hot*step_;
 c=mix(c*(1.-.35*smoothstep(.35,.0,da)),con,ai);c+=vec3(1.,.72,.40)*.22*exp(-pow(max(abs(abs(w)-.62)-.03,0.)/max(.05,pt),2.))*smoothstep(.4,.0,abs(f-.3)-pr*.2)*step(mod(id,3.),.5)*smoothstep(.7,.3,pt);
 // way out half way up, one in two sections
 float vo=bx(vec2(st*rad-5.027*rad*sign(st),ds-15.4),vec2(1.5,1.35));if(!up&&mod(sec,2.)<1.){}
 float rail=ln(abs(ds-16.6),.10,pr*.9);if(!up)c=mix(c,vec3(.34,.37,.39)*hot,rail*.55);
 if(!up&&ds>30.2&&out_>40.)c=mix(c,vec3(.20,.22,.24),smoothstep(30.2,30.6,ds));
 float rim=out_-ds;c=mix(c,vec3(.060,.085,.115),smoothstep(2.2+pr,2.2-pr,rim));c=mix(c,vec3(.36,.38,.38),ln(abs(rim-2.2),.10,pr)*.7);
 return c+vec3(.95,.97,1.)*gw*1.1;}
// upright faces: padded wall round the pitch, suites under the upper deck, the outside
vec3 wall(vec2 p,float ds){vec2 b=bowl(p);float d=length(vW-cameraPosition),px=d*uPix;float r=b.y>1.0001?(20.+ds)/45.:1.;
 if(ds<2.){float x=b.x*r;float pan=abs(mod(x,2.4)-1.2);vec3 c=WALL*(1.05+.35*smoothstep(0.,1.4,vY))*(.94+.12*smoothstep(1.2,.7,pan));c*=1.-.45*ln(1.2-pan,.02,px);c=mix(c,vec3(.70,.70,.66),smoothstep(px,-px,abs(vY-1.52)-.06));c*=.55+.45*smoothstep(0.,.35,vY);return c*1.35;}
 if(ds<40.&&vY>17.){float x=b.x*r,k=vY-17.2;vec3 c=vec3(.085,.115,.150);float u=abs(mod(x,3.2)-1.6);float win=smoothstep(px,-px,bx(vec2(u,k-2.5),vec2(1.42,.95)));float h=gh(vec2(floor(x/3.2),p.x<0.?1.:2.));
  c=mix(c,mix(vec3(.06,.10,.14),vec3(.92,.66,.36),step(.38,h)*(.55+.45*h))*(.75+.35*smoothstep(1.6,3.4,k)),win*.85);c=mix(c,vec3(.075,.15,.27),smoothstep(px,-px,abs(k-5.2)-.62));c=mix(c,vec3(.55,.57,.56),ln(abs(k-5.9),.06,px)*.8);return c;}
 return vec3(.075,.105,.14);}
void main(){vec2 p=vec2(vW.x,-vW.z);vec3 dx=dFdx(vW),dy=dFdy(vW);float d=length(vW-cameraPosition);float px=min(max(length(dx.xz),length(dy.xz)),.35*(length(dx.xz)+length(dy.xz))+.0004);
 vec3 c;float n=uNear;
 if(vY<.05&&vD.x<.5){c=houston(p,max(px,.002));if(n>0.){float ds=bx(p,vec2(14.,46.))-20.;vec3 N=vec3(0.,1.,0.);vec3 q=c;
   if(ds<1.5){float t=turf(p,px);q=lush(q)*(.70+.62*t);vec3 k,S;float co;vec3 I=(vW-cameraPosition)/d;
    float b=gn(p*3.1)-.5;vec3 l=shade(vW,normalize(vec3(b*.10,1.,(t-.5)*.22)),k,S,co);l*=fall(vW);
    q=q*l*1.02;q+=vec3(.55,.62,.42)*pow(max(dot(reflect(I,normalize(vec3(b*.3,1.,(t-.5)*.5))),KD),0.),9.)*.13*k.x*t;
    q*=1.-.35*smoothstep(-1.6,1.,ds);}else q*=.6;
   c=mix(c,roll(q),n);}}
 else{float ds=bx(p,vec2(14.,46.))-20.;vec3 fn=normalize(cross(dx,dy));bool up=vD.x<98.&&abs(fn.y)>mix(.02,.5,smoothstep(.2,1.,length(fn.xz)));
  if(n<1.)c=houston(p,max(px,.002));
  if(n>0.){bool flat_=vD.x>1.02&&vD.x<98.&&!(vD.x>31.&&vD.x<31.02);vec3 q=flat_?stands(p,ds,vD.y):wall(p,ds);c=n<1.?mix(c,q,n):q;c=roll(c);}}
 c=mix(c,vec3(.10,.17,.23),(1.-exp(-d*.0021))*n);gl_FragColor=vec4(c+(gh(gl_FragCoord.xy)-.5)*.014,1.);}`});
 // standing grass near the places people look from; it takes the colour of the pitch under it
 const lawn=(()=>{const N=coarse?16000:52000,B=6,v=[],q=[];let s=9;const r=()=>(s=s*16807%2147483647)/2147483647;for(let i=0;i<B;i++){const a=i/B*TAU+r(),d=.012+.030*r(),x=cos(a)*d,z=sin(a)*d,b=r()*TAU,l=.022+.03*r(),h=.034+.030*r();v.push(x-cos(b)*.0036,0,z-sin(b)*.0036,x+cos(b)*.0036,0,z+sin(b)*.0036,x+sin(b)*l,h,z-cos(b)*l);q.push(r(),r(),r());}
  const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));g.setAttribute('aT',new THREE.Float32BufferAttribute(q.map((x,i)=>x*0+q[i-i%3]),1));
  const E=[[0,7.4,1],[-4.6,2.4,1],[2.6,.8,1],[.2,3.4,.6]],o=[],c=cos(.42),n=sin(.42);while(o.length<N*4){const x=(r()*2-1)*14,z=mix(-13,7.5,r());let k=0;for(const[a,b,w]of E)k=max(k,w*ss(12,2.5,hypot(x-a,z-b)));if(r()>k||hypot(x,z)<2.14)continue;const X=x-6.4,Z=z+2.2;if(abs(X*c-Z*n)<.86&&abs(X*n+Z*c)<6.9)continue;if(TABLES.some(([a,b])=>hypot(x-a,z-b)<.95))continue;o.push(x,z,r()*TAU,.75+.6*r());}
  g.setAttribute('aI',new THREE.InstancedBufferAttribute(new Float32Array(o),4));g.instanceCount=N;
  const m=new THREE.Mesh(g,new THREE.ShaderMaterial({uniforms:U,side:THREE.DoubleSide,vertexShader:`#define FEW\nprecision highp float;attribute vec4 aI;attribute float aT;uniform float uTime;varying vec3 vC;`+FLOOR+LIT.replace('uPix,uTime;','uPix;')+/*glsl*/`
void main(){float c=cos(aI.z),s=sin(aI.z);vec3 r=vec3(aI.x,0.,aI.y);float d=distance(r,cameraPosition),k=aI.w*smoothstep(13.5,8.,d)*uNear;vec3 p=position*vec3(1.+d*.10,1.,1.+d*.10);p=vec3(p.x*c-p.z*s,p.y*k,p.x*s+p.z*c);p.x+=.006*sin(uTime*1.3+aI.x*2.+aI.y)*p.y*20.;
 vec3 q=lush(pitchCol(vec2(aI.x,-aI.y),.03)),K,S;float co;vec3 l=shade(r+vec3(0.,.02,0.),vec3(0.,1.,0.),K,S,co)*fall(r);float t=step(.01,position.y);q*=mix(mix(.66,.92,smoothstep(4.,9.,d)),mix(1.06+.34*aT,1.02+.1*aT,smoothstep(5.,10.,d)),t)*mix(vec3(1.),vec3(1.08,1.02,.80),t*aT);vC=roll(q*l+t*KC*K.x*vec3(.05,.06,.02));
 gl_Position=projectionMatrix*viewMatrix*vec4(r+p,1.);if(k<.05)gl_Position=vec4(2.,2.,2.,1.);}`,fragmentShader:`precision highp float;varying vec3 vC;`+NOISE+`void main(){gl_FragColor=vec4(vC+(gh(gl_FragCoord.xy)-.5)*.014,1.);}`}));m.frustumCulled=false;scene.add(m);return m;})();
 const ground=new THREE.Mesh(fl,fm),stands=new THREE.Mesh(bowl,fm);ground.frustumCulled=stands.frustumCulled=false;scene.add(stands,ground);

 yield;
 // ---- sky, brighter where the lamps are
 const lampDir=MAST.slice(0,2).map(([x,z])=>V(x,LAMPY,z).normalize());
 const sky=new THREE.Mesh(new THREE.SphereGeometry(2000,32,24),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,uniforms:U,vertexShader:`varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);}`,
  fragmentShader:`precision highp float;varying vec3 vD;uniform float uTime;`+NOISE+`void main(){vec3 d=normalize(vD);float h=max(d.y,0.);vec3 c=mix(vec3(.19,.255,.30),vec3(.045,.12,.19),smoothstep(0.,.40,h));c=mix(c,vec3(.02,.06,.11),smoothstep(.32,1.,h));
  vec2 q=d.xz/(h+.16);float n=gf(q*1.1+uTime*.006+.7*gf(q*2.2)),m=gf(q*1.1+uTime*.006+vec2(.06,.05)+.7*gf(q*2.2));c=mix(c,mix(vec3(.07,.14,.20),vec3(.30,.33,.34),clamp(.45+(n-m)*5.,0.,1.)),smoothstep(.46,.72,n)*.62*smoothstep(.02,.2,h));
  vec2 s=q*52.;float st=step(.985,gh(floor(s)))*smoothstep(.24,.0,length(fract(s)-.5));c+=vec3(.9,.92,.85)*st*smoothstep(.2,.6,h)*smoothstep(.5,.4,n)*.8;
  ${lampDir.map(v=>`c+=vec3(.62,.66,.62)*(.20*pow(max(dot(d,vec3(${v.toArray().map(x=>x.toFixed(4))})),0.),40.)+.10*pow(max(dot(d,vec3(${v.toArray().map(x=>x.toFixed(4))})),0.),9.));`).join('')}
  gl_FragColor=vec4(c+(gh(gl_FragCoord.xy)-.5)*.018,1.);}`}));sky.frustumCulled=false;sky.renderOrder=-1;scene.add(sky);

 yield;
 // ---- building things
 const mat=new THREE.ShaderMaterial({uniforms:U,vertexShader:`attribute vec3 color,aL;attribute vec4 aM;varying vec3 vC,vW,vN,vL,vM;void main(){vC=color;vM=aM.xyz;vL=aL;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vN=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*w;}`,fragmentShader:PAINTER,side:THREE.DoubleSide}),parts=[];let bag=parts,K=PAINT,LS=1;
 const C=h=>{const n=parseInt(h.slice(1),16);return[n>>16,n>>8&255,n&255];};
 const put=(g,col,m=0,e=0,x=0,y=0,z=0,rx=0,ry=0,rz=0)=>{const k=g.attributes.position.count,p=g.attributes.position,c=C(col),a=new Uint8Array(k*3),b=new Uint8Array(k*4),l=new Float32Array(k*3),dyed=g.userData.dyed,tint=!dyed&&g.userData.tint;if(dyed)a.set(dyed);
  if(!g.index)g.setIndex([...Array(k).keys()]);for(let i=0;i<k;i++){if(!dyed)a.set(tint?C(tint(p.getX(i),p.getY(i),p.getZ(i))||col):c,i*3);b[i*4]=m*255;b[i*4+1]=e*255;b[i*4+2]=K;l[i*3]=p.getX(i)*LS;l[i*3+1]=p.getY(i)*LS;l[i*3+2]=p.getZ(i)*LS;}
  const o=new THREE.Object3D();o.rotation.set(rx,ry,rz,'YXZ');o.position.set(x,y,z);o.updateMatrix();g.applyMatrix4(o.matrix);
  g.setAttribute('color',new THREE.BufferAttribute(a,3,true));g.setAttribute('aM',new THREE.BufferAttribute(b,4,true));g.setAttribute('aL',new THREE.BufferAttribute(l,3));g.deleteAttribute('uv');bag.push(g);return g;};
 const as=(k,f,s=1)=>{const w=K,q=LS;K=k;LS=s;const r=f();K=w;LS=q;return r;};
 const group=f=>{const was=bag;bag=[];f();const g=mergeGeometries(bag);bag=was;return g;};
 const set=(g,x,y,z,rx=0,ry=0,rz=0)=>{const o=new THREE.Object3D();o.rotation.set(rx,ry,rz,'YXZ');o.position.set(x,y,z);o.updateMatrix();bag.push(g.clone().applyMatrix4(o.matrix));};
 const rod=(a,b,r,col='#c9d0d1',m=0,r1=r,s=10)=>{const d=b.clone().sub(a),g=cyl(r1,r,d.length(),s);g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0,1,0),d.clone().normalize()));const c=a.clone().add(b).multiplyScalar(.5);return put(g,col,m,0,c.x,c.y,c.z);};
 const CH='#cdd4d5',RED='#b3261d',COAT='#ece8dc',BLACK='#1a2226';

 yield;
 // ---- the kit. drum: shell, hoops, lugs and rods, heads
 const drum=(r,h,x,y,z,rx=0,rz=0,{col=RED,seg=72,wood=false,lug=r>.24?8:6}={})=>{const g=group(()=>{
   as(wood?CHROME:LACQ,()=>put(cyl(r,r,h-.012,seg,true),col));
   if(!wood)as(CHROME,()=>{for(const s of[1,-1])put(cyl(r+.0015,r+.0015,.004,seg,true),CH,0,0,0,s*(h/2-.042),0);});
   for(const s of[1,-1]){as(HEAD,()=>put(lathe([[r+.003,s*(h/2-.012)],[r+.002,s*(h/2-.003)],[r-.004,s*h/2],[r*.6,s*h/2],[0,s*h/2]],seg),COAT),1/r);
    as(r>.26?LACQ:CHROME,()=>put(lathe((r>.26?[[r+.004,.016],[r+.007,.020],[r+.018,.020],[r+.021,.016],[r+.021,-.026],[r+.018,-.030],[r+.005,-.030]]:[[r+.004,-.004],[r+.004,.010],[r+.0055,.0142],[r+.009,.0155],[r+.0125,.0142],[r+.013,.012],[r+.0085,.009],[r+.0085,-.016],[r+.0125,-.019],[r+.012,-.0215],[r+.005,-.0215]]).map(([a,b])=>[a,s*(h/2+b)]),seg),r>.26?col:CH));}
   for(let i=0;i<lug;i++){const a=(i+.5)/lug*TAU,u=cos(a),v=sin(a),q=r+.0135;as(CHROME,()=>{for(const s of[1,-1]){put(cyl(.0032,.0032,h*.30,8),CH,0,0,u*q,s*h*.35,v*q);put(rbox(.016,.012,.016,.003,1),CH,0,0,u*(r+.012),s*(h/2-(r>.26?.004:.018)),v*(r+.012),0,-a);put(cyl(.0038,.0038,.012,6),CH,0,0,u*(r+.012),s*(h/2+(r>.26?.006:-.008)),v*(r+.012));}
     put(new THREE.CapsuleGeometry(.0085,h*.30,4,10),CH,0,0,u*(r+.010),0,v*(r+.010));put(rbox(.012,.024,.026,.004,1),CH,0,0,u*(r+.004),0,v*(r+.004),0,-a);});}});
  set(g,x,y,z,rx,0,rz);};
 const cym=(r,x,y,z,rx=0,rz=0,flip=false)=>{const b=min(.055,r*.24),t=flip?-1:1;const g=group(()=>{as(BRONZE,()=>put(lathe([[r,-.026],[r*.97,-.0225],[r*.8,-.0135],[r*.55,-.004],[b*1.5,.004],[b*1.12,.008],[b*.95,.016],[b*.68,.0235],[b*.3,.027],[.004,.0275],[.004,.0262],[b*.3,.0257],[b*.68,.022],[b*.95,.0145],[b*1.15,.0062],[r*.55,-.0055],[r*.8,-.015],[r,-.027]].map(([a,h])=>[a,h*t]),96),'#d8a650'));
   if(!flip){as(CLOTH,()=>put(cyl(.013,.013,.012,16),'#8c2a22',0,0,0,.034,0));as(CHROME,()=>{put(cyl(.004,.004,.05,8),CH,0,0,0,.052,0);put(cyl(.0075,.0065,.014,10),CH,0,0,0,.048,0);for(const s of[1,-1])put(rbox(.014,.008,.004,.0018,1),CH,0,0,s*.010,.054,0,0,0,s*.5);});}});set(g,x,y,z,rx,0,rz);};
 const tripod=(x,z,y,r=.27,a0=.4,top=.012)=>as(CHROME,()=>{rod(V(x,.19,z),V(x,y*.62,z),.0135,CH,0,.0135,14);rod(V(x,y*.6,z),V(x,y,z),top*.75,CH,0,top*.75,12);put(cyl(.019,.019,.034,16),CH,0,0,x,y*.61,z);put(rbox(.03,.010,.008,.003,1),CH,0,0,x+.03,y*.61,z);put(cyl(.020,.020,.03,16),CH,0,0,x,.40,z);
   for(let i=0;i<3;i++){const a=i*TAU/3+a0,u=cos(a),v=sin(a);for(const s of[.007,-.007]){rod(V(x+u*.016-v*s,.40,z+v*.016+u*s),V(x+u*r-v*s,.186,z+v*r+u*s),.0055);rod(V(x+u*.016-v*s,.235,z+v*.016+u*s),V(x+u*r*.56-v*s,.285,z+v*r*.56+u*s),.0045);}}
   as(RUBBER,()=>{for(let i=0;i<3;i++){const a=i*TAU/3+a0;put(ball(.016,12,8),BLACK,0,0,x+cos(a)*(r+.004),.182,z+sin(a)*(r+.004));}});});
 // riser: boards on a black drum with a brass edge, and a round rug
 as(PLANK,()=>put(lathe([[2.10,.150],[1.5,.150],[0,.150]],128),'#6d4a33'));as(PAINT,()=>{put(lathe([[2.10,.150],[2.118,.147],[2.125,.138],[2.125,.112],[2.118,.106],[2.09,.104]],128),'#b98d4a',.75);put(cyl(2.09,2.11,.106,128,true),'#1b262d',.1,0,0,.053,0);});
 as(RUG,()=>put(lathe([[1.735,.1505],[1.735,.158],[1.725,.161],[1.2,.161],[.6,.161],[0,.161]],128),'#7a1c17'));
 for(let i=0;i<420;i++){const a=i/420*TAU;as(CLOTH,()=>rod(V(cos(a)*1.73,.157,sin(a)*1.73),V(cos(a+.006*sin(i*7))*1.772,.1525,sin(a+.006*sin(i*7))*1.772),.0028,'#b9a884',0,.0018,4));}
 const by=.47;drum(.29,.42,0,by,-.35,PI/2,0,{seg:96});drum(.165,.22,-.205,.985,-.33,.36,.10);drum(.18,.24,.205,.98,-.33,.36,-.10);drum(.225,.38,-.72,.54,.18,0,0,{seg:88});drum(.178,.14,SNARE.x,.94,SNARE.z,0,0,{col:'#c4ccce',seg:144,wood:true,lug:10});
 as(CHROME,()=>{ // tom mount, bass spurs, floor tom legs, snare basket
  rod(V(0,.74,-.38),V(0,.90,-.36),.014,CH,0,.014,16);put(rbox(.075,.030,.045,.008),CH,0,0,0,.905,-.36);put(cyl(.032,.036,.018,20),CH,0,0,0,.762,-.38);for(const s of[1,-1]){rod(V(s*.02,.905,-.36),V(s*.06,.93,-.345),.010);rod(V(s*.27,.50,-.52),V(s*.42,.172,-.62),.009);put(rbox(.03,.05,.04,.008,1),CH,0,0,s*.286,.50,-.50);}
  for(const a of[.5,2.6,4.7]){const u=cos(a),v=sin(a),X=-.72+u*.247,Z=.18+v*.247;rod(V(X,.185,Z),V(X,.70,Z),.0065);put(rbox(.024,.055,.034,.006,1),CH,0,0,-.72+u*.238,.56,.18+v*.238,0,-a);as(RUBBER,()=>put(ball(.014,12,8),BLACK,0,0,X,.180,Z));}
  for(let i=0;i<3;i++){const a=i*TAU/3+.9,u=cos(a),v=sin(a);rod(V(SNARE.x+u*.015,.815,SNARE.z+v*.015),V(SNARE.x+u*.186,.862,SNARE.z+v*.186),.007);rod(V(SNARE.x+u*.186,.860,SNARE.z+v*.186),V(SNARE.x+u*.190,.892,SNARE.z+v*.190),.007);}put(ball(.020,16,12),CH,0,0,SNARE.x,.81,SNARE.z);
  put(rbox(.03,.075,.022,.005,1),CH,0,0,SNARE.x+cos(2.2)*.192,.945,SNARE.z+sin(2.2)*.192,0,-2.2);});
 tripod(SNARE.x,SNARE.z,.81,.24,1.4);tripod(.98,.12,1.10,.26,.2,.010);cym(.178,.98,1.035,.12,.03,.02,true);cym(.178,.98,1.062,.12,.03,.02);
 tripod(-1.04,-.44,1.40,.30,.7);cym(.255,-1.04,1.405,-.44,.30,.14);tripod(.84,-.66,1.50,.31,.1);cym(.235,.84,1.505,-.66,.32,-.16);
 // pedals and throne
 const pedal=(x,z,ry)=>{const g=group(()=>{as(CHROME,()=>{put(rbox(.095,.008,.30,.003,1),CH,0,0,0,.006,.02);put(rbox(.080,.010,.235,.004),'#aeb7ba',0,0,0,.052,.02,.22);for(let i=0;i<5;i++)put(rbox(.062,.004,.010,.0015,1),'#59656a',0,0,0,.036+i*.0092,.10-i*.041,.22);for(const s of[1,-1])rod(V(s*.05,.008,-.13),V(s*.05,.13,-.13),.007);rod(V(-.055,.128,-.13),V(.055,.128,-.13),.006);rod(V(0,.128,-.13),V(0,.235,-.17),.004);});as(CLOTH,()=>put(new THREE.CapsuleGeometry(.022,.028,6,14),'#e6dfcc',0,0,0,.245,-.175,0,0,PI/2));});set(g,x,.162,z,0,ry);};pedal(0,.07,0);pedal(.90,.40,.35);
 as(RUBBER,()=>put(lathe([[0,.585],[.15,.585],[.172,.592],[.180,.612],[.176,.640],[.155,.655],[.08,.660],[0,.661]],64),'#20292e',0,0,-.05,0,.92));as(PAINT,()=>put(new THREE.TorusGeometry(.176,.0045,8,64),'#8a2a22',0,0,-.05,.612,.92,PI/2));tripod(-.05,.92,.585,.24,.5,.022);
 as(WOOD,()=>{for(const[x0,z0,x1,z1]of[[-.21,.02,.14,-.09],[-.19,.10,.16,.03]]){const a=V(SNARE.x+x0,1.036,SNARE.z+z0),b=V(SNARE.x+x1,1.034,SNARE.z+z1),t=b.clone().add(b.clone().sub(a).normalize().multiplyScalar(.035));rod(a,b,.0072,'#dcb87c',0,.0072,20);rod(b,t,.0072,'#dcb87c',0,.0036,20);put(ball(.0055,16,12),'#ead9b0',0,0,t.x,t.y,t.z);put(ball(.0072,16,12),'#dcb87c',0,0,a.x,a.y,a.z);}});

 // chessboard on the floor tom
 const CB=V(-.72,.755,.18);as(WOOD,()=>{put(rbox(.308,.022,.308,.004),'#4a2b1c',0,0,CB.x,CB.y-.012,CB.z);for(let i=0;i<64;i++){const f=i%8,r=i>>3;put(box(.034,.003,.034),(f+r)&1?'#5b3622':'#d0a873',0,0,CB.x+(f-3.5)*.034,CB.y,CB.z+(r-3.5)*.034);}});

 yield;
 // ---- tables laid for an event
 const GOLD='#c49a52';
 const chair=group(()=>{as(PAINT,()=>{const L=[-.172,.172];put(rbox(.40,.030,.40,.012),GOLD,.35,0,0,.438,0);
   for(const x of L){rod(V(x*1.05,0,.178),V(x,.43,.170),.0115,GOLD,.35,.0165);const b=[V(x*1.06,0,-.205),V(x,.44,-.176),V(x*.98,.70,-.196),V(x*.95,.935,-.246)];put(tube(b,.0145,14,10),GOLD,.35);put(ball(.0165,10,8),GOLD,.35,0,b[3].x,b[3].y,b[3].z);for(const y of[.13,.22])rod(V(x*1.03,y,.176),V(x*1.04,y,-.194),.0085,GOLD,.35);}
   for(const[y,z]of[[.13,.176],[.22,.174],[.16,-.197]])rod(V(L[0]*1.03,y,z),V(L[1]*1.03,y,z),.0085,GOLD,.35);
   for(const[y,z,r]of[[.555,-.182,.0095],[.80,-.214,.0095],[.865,-.228,.0095],[.925,-.244,.0135]])put(tube([V(L[0]*.97,y,z),V(-.09,y,z-.018),V(.09,y,z-.018),V(L[1]*.97,y,z)],r,10,8),GOLD,.35);
   for(let i=0;i<6;i++){const x=(i-2.5)*.054,k=.018*(1-(x/.17)**2);rod(V(x,.555,-.182-k),V(x,.80,-.214-k),.0068,GOLD,.35,.0068,8);}});
  as(CLOTH,()=>put(rbox(.375,.052,.375,.024,3),'#efe8d8',0,0,0,.476,.004));});
 const place=group(()=>{as(PAINT,()=>put(lathe([[.150,.006],[.147,.011],[.118,.0065],[0,.006]],40),GOLD,.6));as(CHINA,()=>{put(lathe([[.119,.010],[.122,.021],[.118,.0225],[.086,.013],[.080,.0115],[0,.0115]],40),'#f3f0e6');put(lathe([[.030,.008],[.031,.010],[.005,.013],[.004,.075],[.012,.085],[.032,.105],[.037,.135],[.034,.175],[.0325,.175],[.035,.135],[.030,.108],[0,.092]],24),'#b9cbd2',.35,0,.135,0,-.155);});
  as(CLOTH,()=>{put(rbox(.066,.016,.155,.007),'#a62a22',0,0,0,.024,0);put(rbox(.069,.018,.022,.005,1),GOLD,.5,0,0,.024,.01);});
  as(CHROME,()=>{for(const[x,w]of[[-.178,.012],[.176,.014],[.200,.012]]){put(rbox(.006,.004,.12,.0018,1),CH,0,0,x,.008,.045);put(rbox(w,.004,.075,.0018,1),CH,0,0,x,.008,-.05);}});});
 // foliage: folded leaves on a mound, with open roses among them
 const blade=(l,w)=>{const g=new THREE.BufferGeometry(),p=[0,0,0,-w,.10*l,.35*l,0,.02*l,.40*l,w,.10*l,.35*l,-w*.7,.08*l,.72*l,0,-.02*l,.74*l,w*.7,.08*l,.72*l,0,-.10*l,l];g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setIndex([0,1,2,0,2,3,1,4,5,1,5,2,2,5,6,2,6,3,4,7,5,5,7,6]);g.computeVertexNormals();return g;};
 const rose=(R,c,c2)=>{for(let k=0;k<3;k++){const n=6-k,q=R*(1-k*.27);for(let i=0;i<n;i++){const a=i/n*TAU+k*.6,g=new THREE.SphereGeometry(q*.60,8,6,0,TAU,0,PI*.5);g.scale(1,.42,.85);g.rotateZ(-(.45+k*.38));put(g,k?c2:c,0,0,cos(a)*q*.52,R*(.12+k*.17),sin(a)*q*.52,0,-a,0);}}put(ball(R*.22,8,6),c2,0,0,0,R*.62,0);};
 const posy=(R,n,seed)=>group(()=>{let s=seed;const r=()=>(s=s*16807%2147483647)/2147483647;as(LEAF,()=>{put(new THREE.SphereGeometry(R*.86,20,10,0,TAU,0,PI/2).scale(1,.72,1),'#1a3322');
   for(let i=0;i<n*5;i++){const a=r()*TAU,h=r(),q=sqrt(1-h*h),l=R*(.34+.16*r());put(blade(l,l*.27),['#3d6b36','#2f5a35','#55803f','#274a34'][i%4],0,0,cos(a)*q*R*.80,h*R*.62,sin(a)*q*R*.80,-(.15+h*.9)+(r()-.5)*.9,PI/2-a+(r()-.5)*1.2,(r()-.5)*.8);}});
  for(let i=0;i<n/5;i++){const a=i*2.39996,h=1-(i+.6)/(n/5)*.92,q=sqrt(1-h*h),f=group(()=>as(WHITES,()=>rose(R*.27,...[['#efe3cf','#f7eedd'],['#b8372a','#cf4a38'],['#efe3cf','#f7eedd'],['#dd9a45','#eeb765']][i%4])));set(f,cos(a)*q*R*.96,h*R*.80,sin(a)*q*R*.96,acos_(h)*.9,PI/2-a);}});
 const flowers=posy(.17,46,11);
 TABLES.forEach(([x,z,s],i)=>{as(CLOTH,()=>put(drape(.92,.760,s*9+1),i%2?'#f0eadc':'#e9e2d3',0,0,x,0,z));as(PAINT,()=>put(lathe([[.13,.762],[.125,.80],[.142,.835],[.137,.836],[.12,.80]],32),GOLD,.6,0,x,0,z));set(flowers,x,.83,z,0,i*1.3);
  for(let k=0;k<3;k++){const a=k*TAU/3+s*5,X=x+cos(a)*.30,Z=z+sin(a)*.30;as(CHINA,()=>put(lathe([[.030,.761],[.034,.765],[.036,.83],[.0345,.83],[.032,.768]],20),'#e8c79a',0,.35,X,0,Z));put(ball(.016,10,8),'#ffd98e',0,1,X,.815,Z);}
  for(let k=0;k<8;k++){const a=k/8*TAU+s,u=cos(a),v=sin(a),q=1.20+.05*sin(k*5+i*3);set(chair,x+u*q,0,z+v*q,0,-a-PI/2+.10*sin(k*3+i));set(place,x+u*.715,.7615,z+v*.715,0,-a+PI/2);}});

 yield;
 // ---- festoon lights: posts in planted tubs, bulbs a fixed distance apart
 const poles=[[-4.7,-.5],[-7,-9.2],[-15.6,-9.6],[-16,0],[-9,4.3]],TOP=3.72;const tub=group(()=>{as(WOOD,()=>{for(let i=0;i<20;i++){const a=i/20*TAU;put(rbox(.018,.38,.084,.006,1),i%2?'#6b4a30':'#5d402b',0,0,cos(a)*.27,.19,sin(a)*.27,0,-a);}});as(PAINT,()=>{for(const y of[.08,.31])put(new THREE.TorusGeometry(.282,.007,6,48),'#39434a',.6,0,0,y,0,PI/2);put(cyl(.26,.26,.02,32),'#2d211a',0,0,0,.33,0);});});const bush=posy(.27,60,5);
 poles.forEach(([x,z],i)=>{as(PAINT,()=>{put(cyl(.028,.034,TOP,16),'#28333a',.3,0,x,TOP/2,z);put(ball(.045,16,12),'#28333a',.3,0,x,TOP+.02,z);});set(tub,x,0,z,0,i);set(bush,x,.32,z,0,i*2);});
 const bulbs=[],wire='#141c21';poles.forEach(([x,z],i)=>{for(const j of[(i+1)%5,(i+2)%5]){const[a,b]=poles[j],A=V(x,TOP-.05-(j===(i+2)%5?.16:0),z),B=V(a,TOP-.05-(j===(i+2)%5?.16:0),b),len=A.distanceTo(B),sag=.055*len+.12,at=t=>{const p=A.clone().lerp(B,t);p.y-=sag*4*t*(1-t);return p;};
  as(RUBBER,()=>put(tube([...Array(17).keys()].map(k=>at(k/16)),.0065,48,5),wire));const far=j===(i+2)%5?5.2:2.2,m=fl_((len-far)/.74);for(let k=0;k<=m;k++){const p=at(.5+(k-m/2)*.74/len);if(bulbs.some(q=>hypot(q.x-p.x,q.z-p.z)<.60))continue;p.y-=.085;bulbs.push(p);}}});
 bulbs.forEach(p=>{as(RUBBER,()=>put(cyl(.015,.018,.05,10),wire,0,0,p.x,p.y+.055,p.z));put(lathe([[.012,.036],[.030,.010],[.036,-.012],[.028,-.036],[0,-.047]],12),'#ffdc9a',0,1,p.x,p.y,p.z);});

 yield;
 // ---- the piste, two épéeists on guard, the box and the reels
 {const piste=()=>{const WH='#e9e7df';
  as(PISTE,()=>put(rbox(1.6,.022,13.2,.008,1),'#aeb6b8',.6,0,0,.012,0));as(PAINT,()=>{for(const z of[-5.6,-2,2,5.6])put(box(1.58,.0024,.055),'#f1ede0',0,0,0,.0238,z);put(box(1.58,.0024,.055),'#b3261d',0,0,0,.0238,0);for(const s of[1,-1])put(rbox(.045,.028,13.2,.010,1),'#3b464c',.4,0,s*.815,.014,0);});
  // a fencer facing +x, weapon in the right hand (+z)
  const cap=(a,b,r0,r1)=>{const d=b.map((q,i)=>q-a[i]),dd=d[0]**2+d[1]**2+d[2]**2;return(x,y,z)=>{const X=x-a[0],Y=y-a[1],Z=z-a[2],t=cl((X*d[0]+Y*d[1]+Z*d[2])/dd);return hypot(X-d[0]*t,Y-d[1]*t,Z-d[2]*t)-r0-(r1-r0)*t;};},sm=(a,b,k)=>{const h=max(k-abs(a-b),0)/k;return min(a,b)-h*h*k*.25;};
  const dye=(h,k)=>'#'+[1,3,5].map(i=>round(min(255,parseInt(h.slice(i,i+2),16)*k)).toString(16).padStart(2,'0')).join('');
  // where the cloth gathers: a point, the way the folds run across, how far they reach, how deep they are
  const fencer=(q)=>{const {hand,elbow,lean:w}=q,sh=[.18+w,1.275,.05],bk=[-.15+w,1.275,-.045],e2=[-.405+w,1.150,-.05],h2=[-.500+w,1.355,-.03],mid=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t));
   const K1=[.395,.505,.055],K2=[-.375,.480,-.135],A1=[.372,.110,.030],A2=[-.485,.110,-.030];
   const J=[[elbow,[.75,.55,0],.12,.0095],[e2,[.35,-.9,.1],.12,.0090],[K1,[.15,.95,0],.13,.0088],[K2,[-.25,.95,0],.13,.0088],[[.02+w*.4,.93,0],[.22,.97,.10],.17,.0098],[[.17+w,1.20,0],[.8,-.6,0],.11,.0078],[[-.15+w,1.19,0],[.8,.6,0],.11,.0078],[[.11,.74,.03],[.62,-.78,.12],.15,.0066],[[-.11,.74,-.03],[.62,.78,.12],.15,.0066]];
   const fold=(x,y,z)=>{let s=0;for(const[c,n,R,A]of J){const X=x-c[0],Y=y-c[1],Z=z-c[2],k=(X*X+Y*Y+Z*Z)/(R*R);if(k>4)continue;const u=X*n[0]+Y*n[1]+Z*n[2];s+=A*Math.exp(-k*1.1)*(1-2*abs(sin(u*50+1.5*sin(X*17-Y*11+Z*29+c[0]*9)))**.7);}return s+.0016*sin(x*31+y*13-z*22+2*sin(y*19+z*13));};
   const thigh=[cap([.085,.800,.045],K1,.122,.092),cap([-.085,.800,-.03],K2,.122,.092),cap(K1,[.390,.425,.052],.090,.074),cap(K2,[-.398,.402,-.115],.090,.074),cap([-.05,.84,0],[.05,.84,.005],.128,.128)];
   const cuff=[cap([.390,.428,.052],[.389,.402,.051],.0745,.0725),cap([-.398,.405,-.115],[-.405,.380,-.108],.0745,.0725)];
   const sock=[cap(K1,[.386,.300,.036],.050,.0605),cap([.386,.300,.036],A1,.0605,.040),cap(K2,[-.432,.290,-.090],.050,.0605),cap([-.432,.290,-.090],A2,.0605,.040)];
   const coat=[cap([-.045,.79,0],[.055,.79,.005],.158,.158),cap([-.020,.86,0],[.005+w,1.08,0],.163,.158),cap([.030,.86,0],[.045+w,1.08,0],.160,.155),cap([-.06+w,1.185,-.02],[.095+w,1.185,.02],.138,.138)],arm=[cap(sh,elbow,.080,.063),cap(elbow,hand,.063,.050),cap(bk,e2,.080,.062),cap(e2,h2,.060,.046)];
   const collar=cap([.02+w,1.30,0],[.045+w,1.425,0],.078,.072),gaunt=cap(mid(elbow,hand,.42),mid(elbow,hand,.92),.072,.055),fist=[cap(hand,[hand[0]+.045,hand[1]+.002,hand[2]],.050,.046),cap(mid(elbow,hand,.8),hand,.047,.050)];
   const jacket=(x,y,z)=>{let b=1;for(const c of coat)b=sm(b,c(x,y,z),.09);let a=1;for(const c of arm)a=sm(a,c(x,y,z),.03);a=max(a,(x-h2[0])*-.42+(y-h2[1])*.90-.004);return max(sm(min(sm(b,a,.055),collar(x,y,z)),collar(x,y,z),.03),.742+.10*abs(x)-y);};
   const under=(x,y,z)=>{let d=1;for(const c of thigh)d=sm(d,c(x,y,z),.05);d=max(d,min(.402-y+(x<0?-.02:0),1));for(const c of cuff)d=min(d,c(x,y,z));return d+.045*ss(-.004,.05,y-.742-.10*abs(x));};
   const socks=(x,y,z)=>{let d=1;for(const c of sock)d=sm(d,c(x,y,z),.03);return max(d,.055-y);};
   const mitt=(x,y,z)=>{let d=max(gaunt(x,y,z),-((x-elbow[0])*(hand[0]-elbow[0])+(y-elbow[1])*(hand[1]-elbow[1])+(z-elbow[2])*(hand[2]-elbow[2]))/hypot(hand[0]-elbow[0],hand[1]-elbow[1],hand[2]-elbow[2])+.105);for(const c of fist)d=sm(d,c(x,y,z),.02);return d;};
   const parts=(x,y,z)=>{const F=fold(x,y,z);return[jacket(x,y,z)+F,under(x,y,z)+F*1.1,socks(x,y,z)+.0011*sin(y*230),mitt(x,y,z)+F*.35];};
   const G=skin((x,y,z)=>min(...parts(x,y,z)),[-.68,.05,-.36],[.86,1.52,.34],.0105);
   G.userData.tint=(x,y,z)=>{const p=parts(x,y,z),i=p.indexOf(min(...p)),F=fold(x,y,z),k=1-.42*cl(.18+F*78),c=i===2?'#e9e7e0':i===3?'#7f8a92':i===1?'#dcdad1':'#ebe5d6';
    let q=k;if(i===1)q*=mix(.70,1,ss(0,.06,.742+.10*abs(x)-y));if(i===2)q*=mix(.60,1,ss(0,.05,(x<0?.375:.398)-y));if(i===0)q*=mix(.72,1,ss(.0,.05,mitt(x,y,z)));if(i===1||i===0)q*=mix(.80,1,ss(.80,.95,y)+ss(.72,.55,y));return dye(c,round(q*24)/24);};
   as(KITC,()=>put(G,WH));
   // shoes: a gum sole a little wider than the upper, two stripes
   for(const[a,b,s]of[[[.352,.045,.026],[.548,.030,.026],1],[[-.482,.045,-.002],[-.468,.030,-.196],-1]]){const u=cap(a,b,.043,.033),t=cap([a[0],a[1]+.045,a[2]],[a[0]+(b[0]-a[0])*.16,a[1]+.045,a[2]+(b[2]-a[2])*.16],.046,.044),flat=(x,z)=>{const X=b[0]-a[0],Z=b[2]-a[2],k=cl(((x-a[0])*X+(z-a[2])*Z)/(X*X+Z*Z));return[hypot(x-a[0]-X*k,z-a[2]-Z*k)-mix(.045,.041,k)+.006*sin(k*PI),k];};
    const up=(x,y,z)=>max(sm(u(x,y,z),t(x,y,z),.045),.018-y,y-.116),so=(x,y,z)=>max(flat(x,z)[0]-.004,abs(y-.0125)-.0125);const g=skin((x,y,z)=>min(up(x,y,z),so(x,y,z)),[min(a[0],b[0])-.07,-.012,min(a[2],b[2])-.07],[max(a[0],b[0])+.07,.13,max(a[2],b[2])+.07],.0062);
    g.userData.tint=(x,y,z)=>{const k=flat(x,z)[1];return y<.0245?'#a8763f':y<.031?'#4a4640':y>.107?'#3a4148':abs(k-.40-y*1.1)<.030||abs(k-.62-y*1.1)<.030?'#25406b':k>.80?'#c9cbc8':'#e4e4df';};as(CLOTH,()=>put(g,WH));}
   // the free hand, loose and open
   {const d=[h2[0]-e2[0],h2[1]-e2[1],h2[2]-e2[2]],l=hypot(...d),n=d.map(v=>v/l),s=[n[1],-n[0],0],P=(f,a,c)=>[h2[0]+n[0]*f+s[0]*a,h2[1]+n[1]*f+s[1]*a,h2[2]+c],F=[cap(P(-.02,0,0),P(.035,0,0),.027,.028),cap(P(.035,0,-.012),P(.082,0,-.014),.026,.024)];
    for(let i=0;i<4;i++){const c=-.036+i*.0165,L=[.040,.047,.044,.034][i];F.push(cap(P(.092,0,c),P(.092+L*.7,.006,c*1.1),.0098,.0088),cap(P(.092+L*.7,.006,c*1.1),P(.092+L*1.1,.030,c*1.12),.0088,.0075));}F.push(cap(P(.045,.004,.012),P(.090,.026,.036),.0125,.0095));
    const g=skin((x,y,z)=>{let v=1;for(const c of F)v=sm(v,c(x,y,z),.008);return v;},[h2[0]-.17,h2[1]-.05,h2[2]-.08],[h2[0]+.09,h2[1]+.20,h2[2]+.07],.0052);as(CLOTH,()=>put(g,'#b98a68'));}
   const hx=.085+w,hy=1.560;as(MESH,()=>{const m=new THREE.SphereGeometry(1,56,40,PI*.5-.02,PI*1.04,.1,PI*.80);const p=m.attributes.position;for(let i=0;i<p.count;i++){let X=p.getX(i),Y=p.getY(i),Z=p.getZ(i);X=X*.128+.034*max(X,0)*(1-Y*Y*.6);p.setXYZ(i,X,Y*.166,Z*.110);}m.computeVertexNormals();put(m,'#8b969b',.4,0,hx,hy,0);});
   as(CLOTH,()=>{const e=[];for(let i=0;i<40;i++){const t=i/40*TAU;e.push(V(hx-.004,hy+cos(t)*.166,sin(t)*.114));}put(tube(e,.0115,72,8,true),'#e2dfd4');});
   // the bib: a stiff skirt from the jaw to the breastbone, edged in navy
   {const ax=cap([hx+.004,hy-.075,0],[hx+.050,hy-.275,0],.106,.104),lo=(x,y)=>y-(hy-.262)-(hx+.10-x)*.62,f=(x,y,z)=>max(ax(x,y,z)-.004*sin(Math.atan2(z,x-hx)*9)*cl((hy-.12-y)*8),-lo(x,y),y-hy+.080),g=skin(f,[hx-.15,hy-.31,-.14],[hx+.19,hy-.05,.14],.0075);g.userData.tint=(x,y)=>y>hy-.098?'#8f948f':dye('#e6e3d9',mix(.80,1,ss(.03,.13,hy-.05-y)));as(KITC,()=>put(g,WH));
    const e=[];for(let i=0;i<48;i++){const t=i/48*TAU;let y=hy-.27,X=0;for(let n=0;n<8;n++){X=hx+.004+.046*cl((hy-.075-y)/.2)+cos(t)*.1055;y=hy-.262+(hx+.10-X)*.62;}e.push(V(X,y,sin(t)*.1055));}as(CLOTH,()=>put(tube(e,.0062,96,8,true),'#25406b'));
    const D=V(...hand).sub(V(...elbow)),n=D.clone().normalize(),o=V(...elbow).addScaledVector(n,.107),qt=new THREE.Quaternion().setFromUnitVectors(V(0,0,1),n),ring=new THREE.TorusGeometry(mix(.072,.055,cl((.107/D.length()-.42)/.5))+.001,.0055,8,40);ring.applyQuaternion(qt);as(CLOTH,()=>put(ring,'#3c464e',0,0,o.x,o.y,o.z));}
   as(CLOTH,()=>{const s=new THREE.SphereGeometry(1,28,20,-PI*.5+PI,PI,0,PI*.86);s.rotateY(PI);s.scale(.112,.148,.100);put(s,'#24262a',0,0,hx-.004,hy+.004,0);});as(RUBBER,()=>{const s=[];for(let i=0;i<=14;i++){const t=-.5+i/14*1.9;s.push(V(hx-sin(t+.4)*.126-.006,hy+cos(t+.4)*.166,0));}put(tube(s,.012,24,8),'#d9d6cb');});
   // the weapon
   const h=V(hand[0]+.052,hand[1]+.002,hand[2]),d=V(...q.aim).normalize(),turn=new THREE.Quaternion().setFromUnitVectors(V(0,1,0),d),L=(k,g,c)=>as(k,()=>{g.applyQuaternion(turn);put(g,c,0,0,h.x,h.y,h.z);});
   L(CHROME,lathe([[.066,-.020],[.0675,-.018],[.0655,-.006],[.058,.014],[.042,.028],[.022,.035],[.006,.037],[.006,.0355],[.022,.0335],[.041,.0265],[.0565,.013],[.0645,-.006],[.066,-.020]],64),'#d6dcdd');L(RUBBER,lathe([[.0,-.115],[.012,-.110],[.0145,-.075],[.0115,-.045],[.0145,-.02],[.012,.020]],14),'#23292c');L(CHROME,cyl(.0024,.0048,.82,10).translate(0,.445,0),'#cfd6d8');L(CHROME,cyl(.0042,.0042,.018,12).translate(0,.863,0),'#8d979b');
   // cord from the back of the jacket
   as(RUBBER,()=>put(tube([V(-.150,.90,.04),V(-.25,.87,.05),V(-.42,.55,.10),V(-.75,.10,.16),V(-1.3,.030,.20),V(-3.2,.030,.22),V(-4.55,.030,.10),V(-4.72,.17,0)],.0042,60,6),'#2a3136'));};
  const A=group(()=>fencer({hand:[.600,1.150,.10],elbow:[.385,1.045,.125],lean:.01,aim:[1,.055,-.045]})),B=group(()=>fencer({hand:[.715,1.225,.075],elbow:[.470,1.110,.105],lean:.060,aim:[1,-.075,-.045]}));
  set(A,-.02,.022,1.86,0,PI/2);set(B,.02,.022,-1.80,0,-PI/2);
  for(const s of[1,-1]){as(PAINT,()=>{put(rbox(.24,.20,.30,.03),'#27333a',.15,0,0,.115,s*6.72);put(cyl(.075,.075,.252,32),'#8b979b',.6,0,0,.125,s*6.72,0,0,PI/2);});}
  // scoring box: two lamps, two scores
  as(PAINT,()=>{const X=1.75,q=.09;rod(V(X,.03,0),V(X,.93,0),.020,'#2c373d',.4,.020,16);for(let i=0;i<3;i++){const a=i*TAU/3;rod(V(X,.22,0),V(X+cos(a)*.30,.012,sin(a)*.30),.012,'#2c373d',.4);}
   put(rbox(.13,.32,.78,.022),'#20292f',.1,0,X,1.09,0);put(rbox(.012,.27,.73,.005,1),'#0d1317',0,0,X-.062,1.09,0);for(const[s,c]of[[1,'#ff4a38'],[-1,'#48d67c']]){put(rbox(.02,.115,.30,.009),c,0,s>0?.95:.30,X-.066,1.150,s*.185);
    for(const[a,b,w,h]of[[0,.045,.044,.008],[0,-.045,.044,.008],[.026,.0225,.008,.036],[-.026,.0225,.008,.036],[.026,-.0225,.008,.036],[-.026,-.0225,.008,.036]])put(box(.006,h,w),'#ffb24a',0,1,X-.070,1.015+b,s*q*2+a);}});};
  // the skins are the slow part: ask what is wanted, make them in steps, then put it all together
  const want=asked=[],got=[];group(piste);asked=null;for(const a of want){const g=skinSteps(...a);let r;while(!(r=g.next()).done)yield;got.push(r.value);const tint=a.stub.userData.tint;if(tint){const p=r.value.attributes.position,c=new Uint8Array(p.count*3);for(let i=0;i<p.count;i++){if(i%1200===0)yield;c.set(C(tint(p.getX(i),p.getY(i),p.getZ(i))),i*3);}r.value.userData.dyed=c;}}yield;made=got;const g=group(piste);made=null;
  set(g,6.4,0,-2.2,0,.42);}

 yield;
 // ---- goal posts, floodlights, the big screen's frame
 as(PAINT,()=>{for(const s of[1,-1]){const z=s*56.5,Y='#e2b93b';put(tube([V(0,0,z+s*2.1),V(0,1.9,z+s*2.1),V(0,2.75,z+s*1.75),V(0,3.05,z+s*.9),V(0,3.05,z)],.10,40,20),Y,.1);put(cyl(.24,.24,1.85,28),'#1d3a63',0,0,0,.93,z+s*2.1);rod(V(-2.86,3.05,z),V(2.86,3.05,z),.075,Y,.1,.075,16);for(const q of[-1,1]){rod(V(q*2.82,3.05,z),V(q*2.82,12.6,z),.055,Y,.1,.055,16);put(box(.02,.10,1.0),'#c8362a',0,0,q*2.82,12.5,z+s*.5);}}});
 const lamps=[];as(PAINT,()=>{for(const[x,z]of MAST){const f=atan2(-x,-z*.55),M='#2b3a43';for(const[a,b]of[[-1.3,-1.3],[1.3,-1.3],[-1.3,1.3],[1.3,1.3]])rod(V(x+a,0,z+b),V(x+a*.4,LAMPY,z+b*.4),.15,M,.2,.10);
   for(let y=2;y<LAMPY-3;y+=3.4){const k=t=>1.3*(1-.6*t/LAMPY),a=k(y),b=k(y+3.4);for(const[u,v,p,q]of[[-1,1,1,1],[1,1,-1,1],[-1,-1,1,-1],[-1,-1,-1,1],[1,-1,1,1]])rod(V(x+u*a,y,z+v*a),V(x+p*b,y+3.4,z+q*b),.055,M,.2,.055,6);}
   const g=group(()=>{put(rbox(10.4,.22,.5,.08,1),M,.2,0,0,-3.0,-.5);put(rbox(10.4,.22,.5,.08,1),M,.2,0,0,0,-.5);for(let r=0;r<4;r++)for(let c=0;c<7;c++){const X=(c-3)*1.45,Y=(r-1.5)*1.5;put(cyl(.62,.40,.5,20),'#36454e',.3,0,X,Y,-.25,PI/2);put(cyl(.56,.56,.05,20),'#fffbf0',0,1,X,Y,.16,PI/2);}});set(g,x,LAMPY,z,.22,f);lamps.push(V(x,LAMPY,z));}});
 const SCR=V(0,28.2,-105.5),SW=38,SH=16;as(PAINT,()=>{const F='#151f26';put(rbox(SW+2,SH+2,1.6,.3),F,.15,0,SCR.x,SCR.y,SCR.z-1.0);for(const s of[1,-1]){put(rbox(SW+1.3,.42,.5,.12,1),'#33424b',.3,0,0,SCR.y+s*(SH/2+.42),SCR.z);put(rbox(.42,SH+1.3,.5,.12,1),'#33424b',.3,0,s*(SW/2+.42),SCR.y,SCR.z);rod(V(s*12.5,6,SCR.z-1),V(s*12.5,SCR.y-SH/2,SCR.z-1),.55,'#2b3a43',.2,.55,20);}
  for(let i=-4;i<5;i++)rod(V(i*4.4,SCR.y+SH/2+.9,SCR.z-1),V(i*4.4,SCR.y+SH/2+1.7,SCR.z-.3),.07,'#2b3a43',.2);rod(V(-19.6,SCR.y+SH/2+1.7,SCR.z-.3),V(19.6,SCR.y+SH/2+1.7,SCR.z-.3),.09,'#2b3a43',.2);});

 yield;
 // ---- what the screen shows: one play, drawn as the coaches draw it
 const Q=1.5,sc=document.createElement('canvas');sc.width=1024*Q;sc.height=432*Q;const sx=sc.getContext('2d'),st=new THREE.CanvasTexture(sc);st.colorSpace=THREE.NoColorSpace;st.generateMipmaps=true;st.minFilter=THREE.LinearMipmapLinearFilter;st.anisotropy=4;
 const screen=new THREE.Mesh(new THREE.PlaneGeometry(SW,SH),new THREE.ShaderMaterial({uniforms:{m:{value:st},uPix:U.uPix},vertexShader:'varying vec2 u;varying float d;void main(){u=uv;vec4 v=modelViewMatrix*vec4(position,1.);d=length(v.xyz);gl_Position=projectionMatrix*v;}',
  fragmentShader:`precision highp float;uniform sampler2D m;uniform float uPix;varying vec2 u;varying float d;void main(){vec2 p=u*vec2(${SW.toFixed(1)},${SH.toFixed(1)});float px=d*uPix;vec3 c=texture2D(m,u).rgb;c=mix(c,c*c*(3.-2.*c),.35)*1.12;
   vec2 g=abs(fract(p+.5)-.5);c*=1.-.16*smoothstep(.02+px*.6,.0,min(g.x,g.y))*smoothstep(.4,.05,px);vec2 l=abs(fract(p/.12)-.5);c*=mix(1.,1.35*smoothstep(.5,.28,max(l.x,l.y)),smoothstep(.05,.02,px));
   c*=.90+.14*u.y;c+=vec3(.02,.03,.035);gl_FragColor=vec4(c,1.);}`}));screen.position.copy(SCR);scene.add(screen);
 const PL=[[[60,310],[60,180],[205,62]],[[250,282],[250,205],[372,196]],[[760,282],[760,214],[640,164]],[[960,310],[960,62]],[[512,350],[566,368],[710,322],[840,292]]];
 const DEF=[[156,196,238,132],[332,122,330,150],[462,186,428,222],[566,186,574,214],[704,126,692,132],[898,176,912,112],[424,58,508,74]]; // where each starts and where the coverage takes them
 const along=(r,t)=>{let L=0;const s=[];for(let i=1;i<r.length;i++){const d=hypot(r[i][0]-r[i-1][0],r[i][1]-r[i-1][1]);s.push(d);L+=d;}t*=L;const o=[r[0]];for(let i=1;i<r.length;i++){if(t<=s[i-1]){const k=t/s[i-1];o.push([mix(r[i-1][0],r[i][0],k),mix(r[i-1][1],r[i][1],k)]);return o;}t-=s[i-1];o.push(r[i]);}return o;};
 let lastS=-1;const drawScreen=t=>{const k=(t%9)/9,f=fl_(t*15);if(f===lastS)return;lastS=f;const g=sx,p=ss(.12,.62,k),line=(q,c,w)=>{g.strokeStyle=c;g.lineWidth=w;g.beginPath();q.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.stroke();};
  g.setTransform(Q,0,0,Q,0,0);for(let i=0;i<8;i++){g.fillStyle=i&1?'#1d6a4c':'#175c43';g.fillRect(0,i*48,1024,48);}
  g.lineCap='butt';for(let i=0;i<8;i++)line([[0,i*48],[1024,i*48]],'rgba(240,240,228,.42)',2.5);for(let y=0;y<384;y+=9.6)for(const x of[392,632])line([[x-6,y],[x+6,y]],'rgba(240,240,228,.34)',2);
  g.textAlign='center';g.textBaseline='middle';g.fillStyle='rgba(240,240,228,.36)';g.font='600 40px Outfit,"Avenir Next",sans-serif';for(const[y,n]of[[48,'30'],[144,'40'],[240,'50']])for(const s of[1,-1]){g.save();g.translate(s>0?28:996,y);g.rotate(s*PI/2);g.fillText(n,0,0);g.restore();}
  line([[0,264],[1024,264]],'#ffcf4d',5);g.lineCap=g.lineJoin='round';
  const heads=PL.map(r=>{const q=along(r,p);line(r,'rgba(255,253,246,.16)',5);line(q,'rgba(255,253,246,.22)',16);line(q,'#fffdf6',6.5);return q[q.length-1];});
  DEF.forEach(([x,y,a,b])=>{x=mix(x,a,p);y=mix(y,b,p);for(const[c,w]of[['rgba(10,40,34,.55)',15],['#ff7058',8]]){line([[x-13,y-13],[x+13,y+13]],c,w);line([[x+13,y-13],[x-13,y+13]],c,w);}});
  for(let i=0;i<5;i++)heads.push([432+i*40,286]);heads.forEach(([x,y])=>{g.beginPath();g.arc(x,y,14,0,7);g.fillStyle='#175c43';g.fill();g.lineWidth=6.5;g.strokeStyle='#fffdf6';g.stroke();});
  const b=ss(.62,.82,k);if(k>.6&&k<.97){const e=heads[0],x=mix(512,e[0],b),y=mix(322,e[1],b)-sin(b*PI)*50;g.save();g.translate(x,y);g.rotate(-.55);g.beginPath();g.moveTo(-19,0);g.quadraticCurveTo(0,-17,19,0);g.quadraticCurveTo(0,17,-19,0);g.fillStyle='#b5622f';g.fill();g.lineWidth=2;g.strokeStyle='#fff3df';g.stroke();line([[-7,0],[7,0]],'#fff3df',2.5);g.restore();}
  g.fillStyle='#0f2a45';g.fillRect(0,384,1024,48);g.fillStyle='#fffdf6';g.font='600 30px Outfit,"Avenir Next",sans-serif';g.textAlign='left';g.fillText('1st & 10',26,410);g.fillStyle='rgba(255,253,246,.18)';g.fillRect(190,405,808,7);g.fillStyle='#ffcf4d';g.fillRect(190,405,808*k,7);
  st.needsUpdate=true;};
 document.fonts?.load('600 30px Outfit').then(()=>{lastS=-1;},()=>{});

 yield;
 const things=new THREE.Mesh(mergeGeometries(parts),mat);parts.length=0;things.frustumCulled=false;scene.add(things);

 yield;
 // ---- glow: lamps, bulbs, candles, and the shaft over the kit
 const GQ=new THREE.PlaneGeometry(1,1),flames=TABLES.map(([x,z])=>V(x,.88,z)),gl=new THREE.InstancedMesh(GQ,new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{},vertexShader:'varying vec2 u;varying float vS;void main(){u=position.xy*2.;vec3 c=instanceMatrix[3].xyz;float s=instanceMatrix[0].x;vS=s;vec4 v=viewMatrix*vec4(c,1.);v.xy+=position.xy*s;v.z+=min(s*.1,1.);gl_Position=projectionMatrix*v;}',
  fragmentShader:'varying vec2 u;varying float vS;void main(){float r=length(u);float g=exp(-r*r*5.)*.5+exp(-r*22.)*.5;if(vS>5.)g=exp(-r*r*8.)*.50+exp(-r*9.)*.42+.16*exp(-abs(u.y)*46.)*exp(-abs(u.x)*3.4);g*=smoothstep(1.,.6,r);gl_FragColor=vec4((vS>5.?vec3(.94,.97,.92):vec3(1.,.64,.28))*g*(vS>5.?.92:.62),1.);}'}),lamps.length+bulbs.length+flames.length);
 const m4=new THREE.Matrix4();let gi=0;const glow=(p,s)=>{m4.makeScale(s,s,s);m4.setPosition(p);gl.setMatrixAt(gi++,m4);};lamps.forEach(p=>glow(p,46));bulbs.forEach(p=>glow(p,.50));flames.forEach(p=>glow(p,1.2));gl.frustumCulled=false;scene.add(gl);
 const shaft=(r0,r1,h,col,a,s)=>new THREE.Mesh(new THREE.CylinderGeometry(r0,r1,h,s,1,true),new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,uniforms:U,vertexShader:'varying vec3 vN,vP;varying float h;void main(){h=uv.y;vec4 v=modelViewMatrix*vec4(position,1.);vP=v.xyz;vN=normalMatrix*normal;gl_Position=projectionMatrix*v;}',fragmentShader:`varying vec3 vN,vP;varying float h;uniform float uNear;void main(){float f=abs(dot(normalize(vN),normalize(vP)));gl_FragColor=vec4(vec3(${col})*pow(f,2.2)*${a}*(.25+h)*smoothstep(0.,.25,h)*uNear,1.);}`}));
 const cone=shaft(.35,2.35,16,'1.,.82,.52','.085',64);cone.position.set(0,8.1,1.45);cone.rotation.x=-.19;scene.add(cone);

 yield;
 // ---- shadows: baked once, and the kit's again when a chess piece moves
 const LIGHTS=[[()=>{const c=new THREE.OrthographicCamera(-17,17,12.5,-12.5,1,70),f=V(-2.6,0,-3);c.position.copy(f).addScaledVector(V(.5448,.7005,-.4607),36);c.lookAt(f);return c;},coarse?2048:4096],[()=>{const c=new THREE.PerspectiveCamera(18.5,1,10,19);c.position.set(0,16,3.5);c.up.set(0,0,-1);c.lookAt(0,.3,.05);return c;},2048],[()=>{const c=new THREE.OrthographicCamera(-17,17,12.5,-12.5,1,14);c.up.set(0,0,-1);c.position.set(-2.6,10,-3);c.lookAt(-2.6,0,-3);return c;},512]];
 const dark=new THREE.MeshBasicMaterial({side:THREE.DoubleSide,colorWrite:false,polygonOffset:true,polygonOffsetFactor:1.6,polygonOffsetUnits:3});
 const maps=LIGHTS.map(([mk,s],i)=>{const rt=new THREE.WebGLRenderTarget(s,s,{depthTexture:new THREE.DepthTexture(s,s,THREE.UnsignedIntType)}),d=rt.depthTexture;d.compareFunction=THREE.LessEqualCompare;d.minFilter=d.magFilter=THREE.LinearFilter;const c=mk();c.updateMatrixWorld();c.updateProjectionMatrix();
  U['uM'+i].value.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);U['uS'+i].value=d;return[rt,c];});
 const others=[lawn,ground,stands,sky,screen,gl,cone];
 const bake=(...w)=>{const vis=others.map(o=>o.visible),tv=things.visible,was=renderer.getRenderTarget();others.forEach(o=>o.visible=false);things.visible=true;scene.overrideMaterial=dark;for(const i of w){renderer.setRenderTarget(maps[i][0]);renderer.clear();renderer.render(scene,maps[i][1]);}scene.overrideMaterial=null;renderer.setRenderTarget(was);others.forEach((o,i)=>o.visible=vis[i]);things.visible=tv;};
 for(const i of[0,1,2]){yield;bake(i);}let men=0;const moved=()=>{let s=things.children.length;things.children.forEach((c,i)=>{s+=(i+1)*(c.position.x*3+c.position.y*7+c.position.z*5+c.rotation.z+(c.visible?1:0));});if(abs(s-men)<1e-6)return;men=s;bake(1);};

 const spots={
  keww:{at:V(-6.2,1.75,-4.6),eye:V(-4.15,2.45,3.05),look:V(-10.7,.75,-1.6)},
  football:{at:V(0,40.6,-105),eye:V(0,16,-58),look:V(0,23.4,-105)},
  fencing:{at:V(5.67,2.18,-3.84),eye:V(2.3,2.7,1.9),look:V(5.4,.16,-2.0)},
  drums:{at:V(0,1.75,0),eye:V(.2,2.0,3.4),look:V(0,.8,0)},
  chess:{at:V(-1.46,1.18,.18),eye:V(-.57,1.48,.46),look:V(-.665,.755,.31)}};
 // an upright screen sees a narrow slice, so it stands further back and higher at home, and has its own places to stand
 const TALL={keww:{at:V(-5.6,1.5,-4.6)},football:{eye:V(0,18,-26),look:V(0,17,-105)},fencing:{at:V(5.6,2.2,-3.9)},chess:{at:V(-3.45,1.0,.18),eye:V(-.70,1.74,.50),look:V(-.72,.755,.33)}},wide={},H0=V(0,2.5,9.4);let isTall=false;
 const stand=()=>{const t=cam.aspect<.8;if(t!==isTall){isTall=t;for(const k in TALL)for(const j in TALL[k]){wide[k+j]??=spots[k][j].clone();spots[k][j].copy(t?TALL[k][j]:wide[k+j]);}}
  if(!t)return;const w=1-ss(.1,6,cam.position.distanceTo(H0));if(w<=0)return;cam.position.y+=2.7*w;cam.position.z+=5.0*w;cam.rotation.x-=.015*w;cam.fov=mix(cam.fov,80,w);cam.updateProjectionMatrix();cam.updateMatrixWorld();};
 const make=f=>{const was=bag;bag=[];as(PIECE,()=>f(put,lathe,box));const g=mergeGeometries(bag);bag=was;const o=new THREE.Mesh(g,mat);o.frustumCulled=false;return o};
 const size=new THREE.Vector2();
 return{scene,cam,U,spots,chess:{CB,make,things},render(t){U.uTime.value=t;stand();lawn.visible=U.uNear.value>.05;things.visible=gl.visible=screen.visible=U.uUp.value>.35;if(screen.visible){drawScreen(t);moved();}renderer.getDrawingBufferSize(size);U.uPix.value=2*Math.tan(cam.fov*PI/360)/size.y;renderer.render(scene,cam);}};
}
export function makeField(renderer,tex){const g=fieldSteps(renderer,tex);for(;;){const s=g.next();if(s.done)return s.value}}
