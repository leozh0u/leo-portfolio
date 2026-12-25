// the hidden things: sheep that drum, a post that fences, one chess problem, a sheep etched in the wiring
import {M} from './main.js';
const {$,B,still,V,cl,mix,ss,ease,PI,EYE,P,THREE}=M,{abs,min,max,hypot,sin,cos,atan2,random}=Math;

export function makeEggs(T){
const say=T.say,pv=V(),scr=(v,cam)=>{pv.copy(v).project(cam);return{x:(pv.x*.5+.5)*M.W,y:(.5-pv.y*.5)*M.H,on:pv.z<1}};
const roadside=()=>(T.at==='road'||T.at==='home')&&!T.busy;

/* ---------- sheep ---------- */
const VOICE=['drums','abc','football','fencing','scratch','skiing','keww','physics'];
let beats=[];
const near=M.flock.map((f,i)=>({f,i})).filter(o=>o.f.r<130).sort((a,b)=>a.f.r-b.f.r);near.forEach((o,k)=>o.k=k);
function sheepAt(x,y){let best=null,bd=1e9;for(const o of near){const f=o.f,s=scr(V(f.x,f.y+.6*f.s,f.z),M.camera);if(!s.on)continue;const r=.8*f.s/f.r*M.H/(2*Math.tan(M.camera.fov*PI/360)),d=hypot(x-s.x,y-s.y);if(d<max(r,18)&&d<bd){bd=d;best=o}}return best}
async function bleat(o){const now=performance.now();o.f.call=1;beats=beats.filter(t=>now-t<5000);beats.push(now);
 const d=T.drum()||await T.getDrum();d.hit(VOICE[o.k%VOICE.length],.95);
 const n=beats.length;if(n<4)return;const g=[1,2,3].map(i=>beats[n-i]-beats[n-i-1]),m=(g[0]+g[1]+g[2])/3;
 if(m>300&&m<1050&&g.every(x=>abs(x-m)<m*.17)){beats=[];d.tempo(60000/m);into(o.f)}}
async function into(f){if(T.busy)return;T.hold(true);const y0=M.yaw,p0=M.pit,f0=M.fov,dx=f.x-M.camera.position.x,dz=f.z-M.camera.position.z,dy=f.y+.7*f.s-M.camera.position.y;
 const y1=y0+atan2(sin(atan2(dx,-dz)-y0),cos(atan2(dx,-dz)-y0)),p1=atan2(dy,hypot(dx,dz))+3.4*M.D;
 await T.tween(still?.01:1.1,p=>{const e=ease(p);M.yaw=mix(y0,y1,min(1,e*1.6));M.pit=mix(p0,p1,min(1,e*1.6));M.fov=mix(f0,.05,e*e);$('#cover').style.opacity=ss(.7,1,p)});
 T.hold(false);await T.jump('drums');T.drum().play(true)}

/* ---------- the post ---------- */
// cut across at even heights, so it can bend like rubber
function rings(src){const g=src.index?src.toNonIndexed():src.clone(),A=Object.entries(g.attributes),st=A.map(([,a])=>a.itemSize),w=st.reduce((a,b)=>a+b,0),py=(()=>{let o=1;for(const[n,a]of A){if(n==='position')return o;o+=a.itemSize}})();
 let tris=[];for(let i=0;i<g.attributes.position.count;i+=3)tris.push([0,1,2].map(k=>A.flatMap(([,a])=>Array.from(a.array.subarray((i+k)*a.itemSize,(i+k+1)*a.itemSize)))));
 for(let y=.03;y<1.17;y+=.03){const out=[];for(const t of tris){const d=t.map(v=>v[py]-y);if(min(...d)>-1e-4||max(...d)<1e-4){out.push(t);continue}
   const k=[0,1,2].find(i=>d[i]*d[(i+1)%3]<=0&&d[i]*d[(i+2)%3]<=0&&abs(d[i])>1e-6),a=t[k],b=t[(k+1)%3],c=t[(k+2)%3],cut=(q,e)=>{const f=cl(d[k]/(d[k]-e));return a.map((v,i)=>v+(q[i]-v)*f)},p=cut(b,d[(k+1)%3]),q=cut(c,d[(k+2)%3]);out.push([a,p,q],[p,b,c],[p,c,q])}tris=out}
 const o=new THREE.BufferGeometry(),flat=tris.flat();let at=0;A.forEach(([n,a],i)=>{const z=st[i],f=new Float32Array(flat.length*z);flat.forEach((v,j)=>{for(let q=0;q<z;q++)f[j*z+q]=v[at+q]});at+=z;o.setAttribute(n,new THREE.BufferAttribute(f,z))});o.computeBoundingSphere();o.boundingSphere.radius+=1;return o}
const post=M.postO,H=1.17;post.geometry=rings(post.geometry);const pa=post.geometry.attributes.position,na=post.geometry.attributes.normal,p0=pa.array.slice(),n0=na.array.slice();
let lean=0,vel=0,side=0,bent=false;
function bend(b,s){if(!bent&&abs(b)+abs(s)<.0005)return;bent=abs(b)+abs(s)>.0005;const m=hypot(b,s)||1e-6,ux=s/m,uz=b/m,c=1.8*m/H;for(let i=0;i<pa.count;i++){const j=i*3,y=max(0,p0[j+1]),t=c*y,C=cos(t),S=sin(t),f=p0[j]*ux+p0[j+2]*uz,d=(1-C)/c+f*(C-1),e=n0[j]*ux+n0[j+2]*uz,g=e*C+n0[j+1]*S-e;
  pa.array[j]=p0[j]+ux*d;pa.array[j+1]=p0[j+1]-y+S/c-f*S;pa.array[j+2]=p0[j+2]+uz*d;na.array[j]=n0[j]+ux*g;na.array[j+1]=n0[j+1]*C-e*S;na.array[j+2]=n0[j+2]+uz*g}na.needsUpdate=pa.needsUpdate=true}
function onPost(x,y){const a=scr(V(post.position.x,post.position.y,post.position.z),M.camera),b=scr(V(post.position.x,post.position.y+H,post.position.z),M.camera);if(!a.on)return false;const h=a.y-b.y,t=cl((a.y-y)/h,0,1);return abs(x-mix(a.x,b.x,t))<max(22,h*.09)&&y>b.y-16&&y<a.y+10}
// a blade in the right hand
const blade=(()=>{const {paint,merge,paintM}=M.make,L=(p,s=20)=>{const g=new THREE.LatheGeometry(p.map(([a,b])=>new THREE.Vector2(a,b)),s);g.rotateX(-PI/2);return g};
 const g=merge([paint(L([[.0085,.03],[.0078,.3],[.0056,.72],[.0046,.9],[.0085,.902],[.0085,.918],[0,.92]],8),'#98a4a8'),paint(L([[.0,.034],[.03,.03],[.052,.012],[.0655,-.022],[.0665,-.024],[.064,-.024],[.05,.008],[0,.028]],28),'#a7b3b7'),paint(L([[0,-.15],[.012,-.148],[.0135,-.1],[.011,-.06],[.014,-.02],[.011,.02],[0,.03]],12),'#24302f')]);
 const o=new THREE.Mesh(g,paintM);o.visible=false;o.scale.setScalar(.78);o.frustumCulled=false;M.scene.add(o);return o})();
let bout=null,thrust=0;const score=$('#score');
const tell=()=>{score.children[0].textContent=bout.me;score.children[1].textContent=bout.it;score.setAttribute('aria-label',`You ${bout.me}, post ${bout.it}`)};
const set=(s,d)=>{bout.s=s;bout.t=0;bout.d=d};
const clack=async(id,v)=>{(T.drum()||await T.getDrum()).hit(id,v)};
async function fence(){if(bout||T.busy)return;clack('fencing',.9);lean=0;vel=-5;
 T.hold(true);const a=M.camera.position.clone(),d=V(sin(-.30),0,cos(-.30)),b=V(post.position.x,post.position.y+1.0,post.position.z).addScaledVector(d,M.W/M.H>1?1.22:1.5),y0=M.yaw,q0=M.pit,f0=M.fov;
 const was={from:document.activeElement?.closest?.('#eggs button'),ballOff:P.ballOff,y0,q0};T.note();B.classList.add('bout');T.ballShow(0);
 await T.tween(still?.01:.9,p=>{const e=ease(p);M.camera.position.lerpVectors(a,b,e);M.yaw=mix(y0,.30,e);M.pit=mix(q0,-.06,e);M.fov=mix(f0,1,e)});
 T.hold(false);bout={me:0,it:0,was,to:5};tell();set('guard',1.1);blade.visible=true;say('En garde.')}
function touch(mine){bout[mine?'me':'it']++;tell();const n=score.children[mine?0:1];n.classList.remove('hit');void n.offsetWidth;n.classList.add('hit');
 if(max(bout.me,bout.it)>=bout.to){set('over',.9)}else set('rest',.75)}
function strike(){if(!bout||bout.s==='over'||bout.s==='rest'||bout.s==='done')return;thrust=1;
 if(bout.s==='back'){vel=-9;clack('fencing',1);touch(true)}
 else if(bout.s==='lunge'){clack('scratch',.8);vel=-6;set('rest',.5)}
 else set('lunge',.16)}
async function leave(){const b=bout;if(!b||b.gone)return;b.gone=true;set('done',9);T.note();blade.visible=false;T.hold(true);const a=M.camera.position.clone();
 await T.tween(still?.01:.8,p=>{const e=ease(p);M.camera.position.lerpVectors(a,EYE,e);M.yaw=mix(.30,b.was.y0,e);M.pit=mix(-.06,b.was.q0,e)});
 bout=null;lean=vel=0;B.classList.remove('bout');if(!b.was.ballOff)T.ballShow(1);T.hold(false);T.body();b.was.from?.focus({preventScroll:true})}
function boutTick(dt){let want=0;const b=bout,quick=1-.07*b.me;b.t+=dt;
 if(b.s==='guard'){want=sin(performance.now()/260)*.05;side=sin(performance.now()/410)*.05;if(b.t>b.d)set('back',.62*quick)}
 else if(b.s==='back'){want=-.42;if(b.t>b.d)set('lunge',.17)}
 else if(b.s==='lunge'){want=.74;if(b.t>b.d){clack('drums',1);touch(false)}}
 else if(b.s==='rest'){if(b.t>b.d)set('guard',.5+random()*1.3)}
 else if(b.s==='over'&&b.t>b.d){b.s='done';const f=T.things.fencing;T.note(f[0],f[1],true);say(`${b.me} to ${b.it}`)}
 const k=b.s==='lunge'?520:b.s==='back'?150:110,c=b.s==='lunge'?38:b.s==='back'?22:9;vel+=((want-lean)*k-vel*c)*dt;lean+=vel*dt;
 if(b.s!=='done'){M.yaw=.30;M.pit=-.06}
 thrust*=Math.exp(-dt*9);const t=M.camera,u=sin(min(1,thrust)*PI*.5),w=still?0:sin(performance.now()/300)*.006;
 blade.quaternion.copy(t.quaternion).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(mix(.13,.12,u),mix(.17,.13,u),0)));
 blade.position.set(mix(.205,.15,u),mix(-.15,-.11,u)+w,mix(-.43,-.58,u)).applyQuaternion(t.quaternion).add(t.position)}

/* ---------- one chess problem: white to play ---------- */
let C=null;
function board(){if(C)return C;const F=T.field(),{CB,make,things}=F.chess,men=new Map(),S=.034;
 const xz=(f,r)=>[CB.x+(f-3.5)*S,CB.z-(r-3.5)*S];
 const foot=[[0,0],[.0125,0],[.0128,.004],[.0095,.008],[.0062,.013]];
 const FORM={P:l=>[l([...foot,[.0045,.020],[.0075,.022],[.0045,.0235],[.0066,.028],[.0058,.0325],[0,.0355]])],R:l=>[l([...foot,[.0058,.026],[.0092,.029],[.0092,.038],[.0062,.038],[.0062,.034],[0,.034]])],
  Q:l=>[l([...foot,[.0048,.034],[.0085,.037],[.0052,.039],[.0098,.052],[.0062,.050],[0,.053]]),(g=>{g.translate(0,.056,0);return g})(new THREE.SphereGeometry(.0032,10,8))],
  K:(l,b)=>[l([...foot,[.0050,.036],[.0088,.039],[.0052,.041],[.0085,.053],[.0040,.057],[0,.057]]),(g=>{g.translate(0,.063,0);return g})(b(.0026,.013,.0026)),(g=>{g.translate(0,.064,0);return g})(b(.009,.0026,.0026))],
  N:l=>{const s=new THREE.Shape([[-.0085,0],[-.007,.013],[-.0085,.022],[-.0035,.031],[-.001,.036],[.002,.031],[.0105,.024],[.0112,.019],[.008,.0175],[.0025,.0195],[.006,.010],[.0075,0]].map(p=>new THREE.Vector2(...p))),g=new THREE.ExtrudeGeometry(s,{depth:.0064,bevelEnabled:true,bevelSize:.0012,bevelThickness:.0012,bevelSegments:2});g.translate(0,.008,-.0032);return[l(foot),g]}};
 const START=[['K',6,0,1],['Q',2,3,1],['N',7,5,1],['P',5,1,1],['P',6,1,1],['P',7,1,1],['K',7,7,0],['R',5,7,0],['P',6,6,0],['P',7,6,0]];
 const spawn=()=>{for(const m of men.values())things.remove(m.mesh);men.clear();for(const[k,f,r,w]of START){const mesh=make((put,lathe,box)=>FORM[k](p=>lathe(p,40),box).forEach(g=>put(g,w?'#efe3c6':'#2b1c17',.08,0)));const[x,z]=xz(f,r);mesh.position.set(x,CB.y+.003,z);mesh.rotation.y=k==='N'?(w?2.5:-.6):0;things.add(mesh);men.set(f+r*8,{k,w,f,r,mesh})}};
 const spot=make((put,lathe,box)=>put(box(S,.0014,S),'#d8372a',0,.25));spot.visible=false;things.add(spot);spawn();
 return C={CB,men,xz,S,spot,spawn,sel:null,step:0,cur:[2,3],lock:false}}
const free=(a,f,r)=>{const m=C.men.get(f+r*8);if(m&&m.w)return false;const x=f-a.f,y=r-a.r,ax=abs(x),ay=abs(y);if(!ax&&!ay)return false;const line=()=>{const n=max(ax,ay);for(let i=1;i<n;i++)if(C.men.get(a.f+Math.sign(x)*i+(a.r+Math.sign(y)*i)*8))return false;return true};
 return a.k==='K'?max(ax,ay)===1:a.k==='N'?ax*ay===2:a.k==='Q'?(ax===ay||!ax||!ay)&&line():a.k==='P'?(!x&&!m&&(y===1||y===2&&a.r===1&&line())||(ax===1&&y===1&&!!m)):false};
const NAME={K:'King',Q:'Queen',R:'Rook',N:'Knight',P:'Pawn'},sq=(f,r)=>'abcdefgh'[f]+(r+1);
const mark=(f,r)=>{const[x,z]=C.xz(f,r);C.spot.position.set(x,C.CB.y+.0042,z);C.spot.visible=true};
async function slide(a,f,r,back){const A=a.mesh.position.clone(),[x,z]=C.xz(f,r),far=hypot(x-A.x,z-A.z);await T.tween(still?.01:.28+far*1.4,p=>{const e=ease(p);a.mesh.position.set(mix(A.x,x,e),C.CB.y+.003+sin(p*PI)*(a.k==='N'?.04:.016),mix(A.z,z,e))});clack('abc',.55);if(back)return;
 const m=C.men.get(f+r*8);if(m)m.mesh.visible=false;C.men.delete(a.f+a.r*8);a.f=f;a.r=r;C.men.set(f+r*8,a)}
const LINE=[['Q',6,7],['N',5,6]];
async function square(f,r){if(C.lock||C.step>1)return;const m=C.men.get(f+r*8);
 if(m&&m.w){C.sel=m;mark(f,r);say(`${NAME[m.k]} ${sq(f,r)}`);return}
 const a=C.sel;if(!a)return;if(!free(a,f,r)){C.sel=null;C.spot.visible=false;return}
 C.lock=true;C.sel=null;mark(f,r);const g=LINE[C.step];
 if(a.k!==g[0]||f!==g[1]||r!==g[2]){const F0=a.f,R0=a.r;await slide(a,f,r,true);await T.tween(.25,()=>{});await slide(a,F0,R0,true);C.spot.visible=false;say('Not that one.');C.lock=false;return}
 await slide(a,f,r);C.step++;
 if(C.step===1){await T.tween(.45,()=>{});const k=C.men.get(5+7*8);await slide(k,6,7);C.spot.visible=false;say('Rook takes g8');C.lock=false;return}
 const k=[...C.men.values()].find(m=>m.k==='K'&&!m.w);await T.tween(still?.01:.5,p=>{k.mesh.rotation.z=-1.45*p*p;k.mesh.position.y=C.CB.y+.003+p*.008});clack('football',.7);C.lock=false;C.spot.visible=false;
 if(T.spot()==='chess')T.note('Checkmate','Queen to g8, then knight to f7.',true)}
function chessTap(x,y){board();const F=T.field();let best=null,bd=1e9;for(const m of C.men.values()){const s=scr(m.mesh.position.clone().setY(C.CB.y+.02),F.cam),d=hypot(s.x-x,s.y-y);if(d<bd){bd=d;best=m}}
 const o=V(x/M.W*2-1,1-y/M.H*2,.5).unproject(F.cam).sub(F.cam.position),t=(C.CB.y+.003-F.cam.position.y)/o.y,q=F.cam.position.clone().addScaledVector(o,t),f=Math.round((q.x-C.CB.x)/C.S+3.5),r=Math.round(3.5-(q.z-C.CB.z)/C.S);
 const a=scr(V(C.CB.x,C.CB.y,C.CB.z),F.cam),b=scr(V(C.CB.x+C.S,C.CB.y,C.CB.z),F.cam),cell=hypot(a.x-b.x,a.y-b.y);
 if(best&&best.w&&bd<cell*.55&&!(C.sel&&free(C.sel,f,r)))return square(best.f,best.r);
 if(f>=0&&f<8&&r>=0&&r<8)square(f,r)}

/* ---------- the wiring ---------- */
const SH=[560,-330];
function cityTap(x,y){const u=T.ground().chip,s=u.uSpan.value,px=s/M.H,X=(x/M.W-.5)*M.W*px+u.uC.value.x,Y=(.5-y/M.H)*s+u.uC.value.y;if(hypot(X-SH[0],Y-SH[1])<max(62,22*px))homeward()}
async function homeward(){if(T.busy)return;T.hold(true);clack('drums',.8);const u=T.ground().chip,s0=u.uSpan.value,c0=u.uC.value.clone(),W=P.world;P.world=t=>T.drawChip(t);if(!P.ballOff)T.ballShow(0);M.cls();
 await T.tween(still?.01:1.5,p=>{const e=ease(p);u.uC.value.set(mix(c0.x,SH[0],min(1,e*1.5)),mix(c0.y,SH[1],min(1,e*1.5)));u.uSpan.value=s0*(70/s0)**e;$('#cover').style.opacity=ss(.78,1,p)});P.world=W;T.hold(false);T.jump('home')}

/* ---------- the wafer: a tester that steps from die to die ---------- */
const N=25,DIE=.62,O=12,look=$('#look'),idx=(x,y)=>(y+O)*N+x+O,real=(x,y)=>abs(x)<=O&&abs(y)<=O&&hypot(abs(x)+.5,abs(y)+.5)*DIE<=7.5;
const W={run:0,on:false,down:false,done:false,todo:[],n:0,rate:0,acc:0,good:0,bad:0,x:0,y:0,hx:0,hy:0,at:null,z:0,a:0,map:0,wave:-1,seen:new Uint8Array(N*N),lit:new Float32Array(N*N),fl:new Float32Array(N*N),ok:new Uint8Array(N*N),lamp:[0,0],over:null,snd:0,total:0};
for(let y=-O;y<=O;y++)for(let x=-O;x<=O;x++)if(real(x,y))W.total++;
const chipOn=()=>T.at==='chip'&&!T.busy;
// how wafers really go wrong: round the edge, along a scratch, in a cluster, and now and then for no reason
function spoil(){let s=(W.run*7919+17)%2147483647;const r=()=>(s=s*48271%2147483647)/2147483647;for(let i=0;i<9;i++)r();
 const ea=r()*6.283,ca=r()*6.283,cr=4+r()*2.5,cx=cos(ca)*cr,cy=sin(ca)*cr,sa=ca+2.2+r()*1.6,sx=cos(sa)*8.5,sy=sin(sa)*8.5,sd=sa+PI+(r()-.5)*.9,sl=8+r()*4,sb=(r()-.5)*.14,line=[];
 for(let t=0,a=sd,x=sx,y=sy;t<sl;t+=.25){line.push([x,y]);x+=cos(a)*.25;y+=sin(a)*.25;a+=sb*.25}
 for(let y=-O;y<=O;y++)for(let x=-O;x<=O;x++){const R=hypot(x,y),e=ss(9.6,11.4,R)*(.34+.5*max(0,cos(atan2(y,x)-ea))),c=.96*Math.exp(-((x-cx)**2+(y-cy)**2)/4.6),l=line.some(p=>hypot(p[0]-x,p[1]-y)<.56)?.93:0;W.ok[idx(x,y)]=(x||y)&&r()<max(e,c,l,.018)?0:1}}
function fresh(){W.run++;W.seen.fill(0);W.lit.fill(0);W.good=W.bad=0;W.done=false;W.wave=-1;W.todo=[];W.rate=0;W.acc=0;spoil()}
const wake=()=>{if(!W.on||W.done){fresh();W.on=true}};
function probe(x,y){if(!real(x,y))return false;W.at=[x,y];const i=idx(x,y);if(W.seen[i])return false;W.seen[i]=1;W.lit[i]=.02;W.fl[i]=1;W.ok[i]?W.good++:W.bad++;W.z=1;
 const now=performance.now(),d=T.drum();if(d?.playing&&now-W.snd>85){W.snd=now;d.hit(W.ok[i]?'physics':'scratch',W.ok[i]?.22:.3)}
 if(W.good+W.bad===W.total)finish();return true}
function finish(){W.done=true;W.down=false;W.todo=[];W.wave=still?-1:0;say(`Every die tested. ${W.good} pass, ${W.bad} fail, on a made-up wafer.`)}
// row by row, turning at each end, from wherever the visitor left it
function sweep(y0,x0){const rows=[];for(let k=0;k<N;k++)rows.push((O-y0+k)%N);let dir=x0>0?-1:1;W.todo=[];for(const k of rows){const y=O-k,r=[];for(let x=-O;x<=O;x++)if(real(x,y)&&!W.seen[idx(x,y)])r.push([x,y]);if(!r.length)continue;if(dir<0)r.reverse();W.todo.push(...r);dir=-dir}W.n=0;W.rate=7}
function whole(){wake();if(still){for(let y=O;y>=-O;y--)for(let x=-O;x<=O;x++)if(real(x,y)&&!W.seen[idx(x,y)]){probe(x,y)}W.lit.fill(1);W.fl.fill(0)}else sweep(O,-1)}
function dieAt(x,y){const u=T.ground().chip,s=u.uSpan.value,X=(x-M.W/2)/M.H*s+u.uOff.value.x,Y=(M.H/2-y)/M.H*s+u.uOff.value.y,c=[Math.round(X/DIE),Math.round(Y/DIE)];return real(...c)?c:null}
look.addEventListener('pointerdown',e=>{if(!chipOn()||W.down||e.button)return;const c=dieAt(e.clientX,e.clientY);if(!c)return;if(still)return whole();wake();W.down=true;W.id=e.pointerId;W.todo=[];W.from=[e.clientX,e.clientY];probe(...c);W.at=c});
look.addEventListener('pointermove',e=>{if(!still){W.lamp=[e.clientX/M.W*2-1,1-e.clientY/M.H*2]}if(!chipOn())return;const c=dieAt(e.clientX,e.clientY);W.over=e.pointerType==='touch'?null:c;
 if(W.down&&e.pointerId===W.id){const[a,b]=W.from,n=Math.ceil(hypot(e.clientX-a,e.clientY-b)/6);for(let i=1;i<=n&&W.down;i++){const q=dieAt(a+(e.clientX-a)*i/n,b+(e.clientY-b)*i/n);if(q)probe(...q)}W.from=[e.clientX,e.clientY]}});
const lift=e=>{if(!W.down||e.pointerId!==W.id)return;W.down=false;if(!W.done&&W.at)sweep(W.at[1],W.at[0])};look.addEventListener('pointerup',lift);look.addEventListener('pointercancel',lift);look.addEventListener('pointerleave',()=>W.over=null);
let cur='';
let lit=false;
function waferTick(dt){if(T.at!=='chip'){if(!lit)return;const u=T.ground().chip;look.style.cursor=cur='';lit=W.on=W.done=W.down=false;W.todo=[];W.map=W.a=0;u.uMap.value.set(0,0,0,0);u.uHead.value.set(0,0,0,0);u.uLamp.value.set(0,0);u.uLit.value=0;return}
 lit=true;const u=T.ground().chip,on=chipOn(),ez=k=>1-Math.exp(-dt*k),c=!on?'':W.over?'pointer':'default';if(c!==cur)look.style.cursor=cur=c;
 const t=performance.now()/1000,L=u.uLamp.value,k=ez(on?5:3);L.x+=((on&&!still?W.lamp[0]+.10*sin(t*.31):0)-L.x)*k;L.y+=((on&&!still?W.lamp[1]+.10*sin(t*.23+1):0)-L.y)*k;
 u.uLit.value+=((on&&W.over?1:0)-u.uLit.value)*ez(14);if(W.over)u.uHov.value.set(...W.over);
 // at rest it waits off centre, or hangs over the die under the mouse
 if(!W.on){if(u.uMap.value.x)u.uMap.value.set(0,0,0,0);const to=on&&W.over||[4,3],f=W.a?ez(16):1;W.hx+=(to[0]-W.hx)*f;W.hy+=(to[1]-W.hy)*f;W.a=cl(W.a+dt*(on?1.8:-4),0,1);u.uHead.value.set(W.hx,W.hy,0,ease(W.a));return}
 if(!on){W.down=false;W.todo=[]}
 // slow enough to follow at first, then as fast as the eye can take it
 if(W.todo.length){W.rate=min(125,W.rate+dt*(W.n<7?3:62));W.acc+=dt*W.rate;while(W.acc>=1&&W.todo.length){W.acc--;W.n++;probe(...W.todo.shift())}}
 const busy=W.down||W.todo.length>0;W.a=cl(W.a+dt*(busy?9:-3.5),0,1);if(!busy&&!W.a&&W.over){W.hx=W.over[0];W.hy=W.over[1]}if(W.at){const f=ez(W.rate>40&&!W.down?60:24);W.hx+=(W.at[0]-W.hx)*f;W.hy+=(W.at[1]-W.hy)*f}W.z=max(0,W.z-dt*5);
 W.map=cl(W.map+dt*(on?8:-3),0,1);if(!on&&!W.map){W.on=W.done=false;W.a=0;return}
 if(W.wave>=0){W.wave+=dt*7.5;if(W.wave>10)W.wave=-1}
 const d=u.uDies.value,p=d.image.data;for(let i=0;i<N*N;i++){if(W.lit[i]>0&&W.lit[i]<1)W.lit[i]=min(1,W.lit[i]+dt*7);W.fl[i]=max(0,W.fl[i]-dt*4.5);p[i*4]=W.ok[i]*255;p[i*4+1]=W.lit[i]*255;p[i*4+2]=W.fl[i]*255;p[i*4+3]=255}d.needsUpdate=true;
 u.uMap.value.set(W.map,max(0,W.wave),0,W.wave<0?0:ss(10,7,W.wave));u.uHead.value.set(W.hx,W.hy,W.z,still?0:ease(W.a)*W.map)}

/* ---------- where a tap goes ---------- */
P.press=()=>{if(bout&&!bout.gone)strike()};
P.tap=(x,y)=>{if(bout||T.busy||M.phase==='told'||M.phase==='fly')return;
 if(roadside()){if(onPost(x,y))return fence();const s=sheepAt(x,y);if(s)bleat(s)}
 else if(T.at==='field'){if(T.spot()==='chess')chessTap(x,y);else if(!T.spot()&&M.phase==='done'){let b=null,bd=90;for(const k in T.marks){const e=T.marks[k];if(!e.offsetWidth||e.style.visibility==='hidden')continue;const r=e.getBoundingClientRect(),d=hypot(r.x+r.width/2-x,r.y+r.height/2-y);if(d<bd){bd=d;b=e}}b?.click()}}
 else if(T.at==='city')cityTap(x,y)};
const DO={sheep:()=>bleat(near[beats.length%3]),post:fence,etched:homeward,wafer:()=>{if(chipOn()&&!W.todo.length)whole()}};
const eggs=$('#eggs');for(const[k,n,w]of[['sheep','Sheep','road home'],['post','Marker post','road home'],['etched','Etched sheep','city'],['wafer','Test the wafer','chip']]){const b=document.createElement('button');b.textContent=n;b.dataset.in=w;b.onclick=()=>DO[k]();eggs.append(b)}
[...document.styleSheets].find(s=>!s.href)?.insertRule('[data-at=chip] #eggs [data-in~=chip]{display:block}');[...document.styleSheets].find(s=>!s.href)?.insertRule('#eggs button[data-in=chip]{left:50%;bottom:auto;top:96px;transform:translateX(-50%);background:#051a1e}');
addEventListener('keydown',e=>{if(bout&&!bout.gone){if(e.key==='Escape'){e.stopImmediatePropagation();leave()}else if((e.key===' '||e.key==='Enter')&&bout.s!=='done'&&e.target!==$('#back')){e.preventDefault();if(!e.repeat)strike()}return}
 if(T.at==='field'&&T.spot()==='chess'&&!T.busy&&document.activeElement===$('#look')){const k={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,1],ArrowDown:[0,-1]}[e.key];board();if(k){e.preventDefault();e.stopImmediatePropagation();C.cur=[cl(C.cur[0]+k[0],0,7),cl(C.cur[1]+k[1],0,7)];mark(...C.cur);const m=C.men.get(C.cur[0]+C.cur[1]*8);say(sq(...C.cur)+(m?` ${m.w?'white':'black'} ${NAME[m.k]}`:''))}else if(e.key==='Enter'||e.key===' '){e.preventDefault();square(...C.cur)}}},true);

/* ---------- what the view is called, and where the keyboard goes ---------- */
const VIEW={road:'Roadside view',home:'Roadside view',field:'Stadium view',drums:'Drum machine',chip:'Chip view',city:'City view'};
const name=()=>$('#look').setAttribute('aria-label',T.at==='field'&&T.spot()==='chess'?'Chessboard':VIEW[T.at]);
new MutationObserver(name).observe(B,{attributes:true,attributeFilter:['data-at']});
let last=null,seen=false;

return{board,leave,enter(k){name();if(B.classList.contains('keys')){if(k==='chess')$('#look').focus();else if(!k&&last){const b=T.marks[last];setTimeout(()=>b.focus({preventScroll:true}),still?60:200)}}last=k;if(k==='chess'){board();if(C.step>1){C.spawn();C.step=0}C.sel=null;C.spot.visible=false}},get bout(){return bout},fence,strike,bleat,near,square,homeward,get C(){return C},wafer:W,
 tick(dt){waferTick(dt);if(!seen){seen=true;requestAnimationFrame(()=>requestAnimationFrame(()=>B.classList.add('ready')))}
  for(const o of near)if(o.f.call>0)o.f.call=max(0,o.f.call-dt*1.1);if(bout)boutTick(dt);else if(abs(lean)+abs(vel)>.001){vel+=(-lean*110-vel*5)*dt;lean+=vel*dt}else lean=vel=0;if(!bout)side=0;bend(cl(lean,-1.1,.86),side)}}}
