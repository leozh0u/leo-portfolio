// the trip: six stops in one world, and how you get from each to the next
import {M} from './main.js';
import {makeGround} from './ground.js';
import {fieldSteps,SNARE} from './field.js';
import {makeEggs} from './eggs.js';
const {$,B,Q,still,V,cl,mix,ss,ease,near,D,PI,U,EYE,P,THREE,wr}=M,{exp,log,min,max,abs,tan,atan2,hypot,hypot:hy,sin,cos}=Math;
const HOU=[29.7163,-95.4092],GZ=[23.13,113.26],AKL=P.truth,RE=6.371e6;
const STOPS=[['road','Road'],['field','Stadium'],['drums','Drums'],['chip','Chip'],['city','City'],['home','Home']];
const ix=id=>STOPS.findIndex(s=>s[0]===id),nm=id=>STOPS[ix(id)][1];
const TELL={road:['Auckland','I grew up here and captained New Zealand’s junior fencing team.',AKL],field:['Houston','I study computer science at Rice University, graduating May 2028.',HOU],city:['Guangzhou','I spent summer 2026 here as a software engineer intern at CanSemi.',GZ]};
let at='road',busy=false,queued=null;const km={},been=new Set();
const say=s=>{$('#say').textContent=s};

/* ---------- worlds ---------- */
let G=null,F=null,drum=null,drumP=null;
const ground=()=>G||=makeGround(wr),field=()=>{while(!F)fieldOn();return F};
let Fs=null;const fieldOn=()=>{Fs||=fieldSteps(wr,ground().tex);const s=Fs.next();if(s.done){F=s.value;eggs.board()}};
const getDrum=()=>drumP||=import('./drum.js').then(m=>{drum=m.drum;drum.link(s=>s==='Everything'?openAll():s==='Contact'?location.href=$('header a[href^=mailto]').href:open($('header a').href,'_blank','noopener'));return drum}).catch(e=>{drumP=null;throw e});
const hu=(span,o={})=>{const u=ground().hou;u.uSpan.value=span;u.uRot.value=o.rot||0;u.uFade.value=o.fade||0;u.uVeil.value=o.veil??1};
const cu=(span,o={})=>{const u=ground().chip;u.uSpan.value=span;u.uFade.value=o.fade||0;u.uVeil.value=o.veil??1;if(o.k!=null)u.uK.value=o.k;if(o.mode!=null)u.uMode.value=o.mode};
const drawHou=t=>G.houston(t),drawChip=t=>G.chipDraw(t);
// where you stand on the field: a place and a direction, plus whatever you have turned by
const pose=(e,l)=>{const d=l.clone().sub(e);return{x:e.x,y:e.y,z:e.z,yaw:atan2(-d.x,-d.z),pit:atan2(d.y,hypot(d.x,d.z))}};
const tall=()=>M.W/M.H<.8;
// a narrower window stands further back, so the fencer stays clear of the desk globe
const HOME=()=>tall()?pose(V(0,2.5,9.4),V(0,1.9,-4)):pose(V(0,2.2,cl(7.4+(16/9-M.W/M.H)*10.5,7.4,9.4)),V(0,1.9,-4));
let eye=null;
const mixPose=(a,b,t)=>({x:mix(a.x,b.x,t),y:mix(a.y,b.y,t),z:mix(a.z,b.z,t),yaw:a.yaw+(near(a.yaw/D,b.yaw/D)*D-a.yaw)*t,pit:mix(a.pit,b.pit,t)});
const drawField=t=>{const c=F.cam;c.aspect=M.W/M.H;c.fov=tall()?60:46*M.fov;c.updateProjectionMatrix();c.position.set(eye.x,eye.y,eye.z);c.rotation.set(eye.pit+M.pit,eye.yaw-M.yaw,0);c.updateMatrixWorld();F.render(t);placeMarks()};

/* ---------- time ---------- */
const run=new Set();let rate=1;
const tween=(s,f,h)=>new Promise((ok,no)=>{f(0);run.add({p:0,s,f,ok,no,h,v:1})});
// a move that has somewhere unfinished to go slows to a drift just before second t, and picks up again when it is made
const hold=(id,t)=>{const h={t,ok:there(id),turn:1};if(!h.ok)bring(id).then(()=>h.ok=true,e=>h.bad=e);return h};
const pace=(r,h,dt)=>{r.v=h.ok?min(1,r.v+dt*1.6):min(r.v,cl((h.t-r.p*r.s)/.7));h.turn*=exp(-dt*.5*(1-r.v));return r.v};
const HOLD=+Q.get('hold')||0;let gone=0,off=false;
P.pre=dt=>{wet.shift()?.();dt=cl(dt,0,.1);if(HOLD&&off&&run.size){dt=min(1,HOLD-gone);gone+=dt}for(const r of soon.splice(0))r();for(const r of run){if(r.h?.bad){run.delete(r);r.no(r.h.bad);continue}r.p=min(1,r.p+dt*rate*(r.h?pace(r,r.h,dt):1)/r.s);r.f(r.p);if(r.p>=1){run.delete(r);r.ok()}}eggs.tick(dt);ears()};
const fade=(el,a,s=.3)=>{const e=$(el),f=+e.style.opacity||0;return tween(s,p=>{e.style.opacity=mix(f,a,p)})};
addEventListener('pointerdown',()=>{if(busy)rate=3},true);

/* ---------- the globe, off its stand ---------- */
const ball=(x,y,r,k,la,lo)=>{P.ball={x,y,r,k,lat:la,lon:lo}};
const ballShow=o=>{$('#ball').style.opacity=o;P.ballOff=o<=.002;B.classList.toggle('noball',P.ballOff)};
const far=()=>min(M.W,M.H)*.33,spanOf=r=>M.H/r*RE;
{const c=$('#stars'),x=c.getContext('2d');const draw=()=>{const w=c.width=innerWidth,h=c.height=innerHeight;let s=9;const r=()=>(s=s*16807%2147483647)/2147483647;for(let i=0;i<w*h/3600;i++){x.globalAlpha=.12+.6*r()**4;x.fillStyle=r()<.2?'#ffd9b8':'#e6f2f6';x.beginPath();x.arc(r()*w,r()*h,.4+1.1*r()**5,0,7);x.fill()}};draw();addEventListener('resize',draw)}

// the small globe comes up onto the desk for a guess, and again when you step back from something
async function giveGlobe(again){P.want=false;M.phase='look';nextOn();const {x,y,r}=M.lay.s;if(!again){M.hidePins();M.truth(TELL[at][2]);M.reset();M.still0()}
 const la=again?M.lat:14,lo=again?M.lon:near(0,TELL[at][2][1]+130),y0=again&&!P.ballOff?P.now.y:y+r*5,g=++gen;await tween(still?.01:.9,p=>{if(g!==gen)return;const e=1-(1-p)**3;ball(x,mix(y0,y,e),r,0,la,lo);if(p>0&&P.ballOff)ballShow(1)});if(g!==gen)return;P.ball=null;M.lat=la;M.lon=lo;if(P.want){P.want=false;M.open()}}
async function takeGlobe(){const {x,y,r}=P.now,g=++gen;await tween(still?.01:.5,p=>{if(g===gen)ball(x,y+p*p*(M.H-y+r*3),r,0,M.lat,M.lon)});if(g!==gen)return;ballShow(0);P.ball=null}

/* ---------- arriving ---------- */
function body(){B.dataset.at=at;B.classList.toggle('moving',busy);$('#told h2').textContent=TELL[at]?.[0]||'';$('#told p').textContent=TELL[at]?.[1]||'';
 $('#stops').querySelectorAll('a').forEach((a,i)=>{const id=STOPS[i][0];a.classList.toggle('been',been.has(id));id===at?a.setAttribute('aria-current','step'):a.removeAttribute('aria-current')});nextOn()}
// a stop still asks where it is until it has had its guess
const asks=()=>!!TELL[at]&&km[at]==null;
function nextOn(){B.classList.toggle('next',!busy&&at!=='home');B.classList.toggle('ask',asks()&&M.phase==='look')}
let spot=null,gen=0,walk=0;
function note(h,p,back,link){const see=$('#see');see.hidden=!link;if(link)see.href=link;if(!h){B.classList.remove('noted','back');return}$('#note h2').textContent=h;$('#note p').textContent=p||'';$('#note p').hidden=!p;B.classList.add('noted');B.classList.toggle('back',!!back)}
// set a stop up as if you had always been there
function put(id){at=id;P.desk=id==='field'?.66:1;M.seatGlobe();P.want=false;gen++;walk++;spot=null;note();M.still0();M.fov=1;M.pit=0;M.yaw=0;P.ball=null;M.snapGlobe();$('#void').style.opacity=0;M.camera.position.copy(EYE);
 if(id!=='drums')drum?.leave();
 if(id==='road'||id==='home'){P.world=null;U.uMood.value=id==='home'?1:0;M.yaw=id==='home'?25*D*(M.W/M.H>1.2):M.homeYaw();ballShow(1);M.hidePins();M.truth(AKL);M.reset();M.still0();if(id==='home')M.phase='done'}
 else{M.phase='done';ballShow(0);
  if(id==='field'){field();eye=HOME();F.U.uUp.value=F.U.uNear.value=1;P.world=drawField}
  if(id==='drums')P.world=()=>{};
  if(id==='chip'){const u=ground().chip;u.uDie.value.set(0,0);u.uOff.value.set(0,0);cu(chipSpan(),{mode:0,k:0});P.world=chipIdle}
  if(id==='city'){ground().chip.uC.value.set(0,0);cu(CITY,{mode:1,k:1,veil:.4});P.world=cityIdle}}
 M.cls()}
const CITY=5200,chipSpan=()=>M.W/M.H>1?max(19,9.3*M.H/max(60,min(hypot(M.W/2-468,M.H/2-54)-12,hypot(M.W/2-326,M.H/2-190)-6))):17*M.H/M.W;
const chipIdle=t=>{cu(chipSpan());drawChip(t)};
const cityIdle=t=>{const u=ground().chip;M.yaw=cl(M.yaw,-.8,.8);M.pit=cl(M.pit,-.4,.4);u.uC.value.set(M.yaw*2600,M.pit*2600);cu(CITY*M.fov);drawChip(t)};
async function arrive(push=true){busy=false;rate=1;been.add(at);body();say(nm(at)+(asks()?'. Where am I?':''));if(push&&(!queued||queued===at)&&location.hash.slice(1)!==at)try{history.pushState(null,'','#'+at)}catch{}
 if(!queued&&(at==='field'||at==='city')){if(km[at]==null)await giveGlobe();else nextOn()}
 if(at==='chip')note('CanSemi','Wafer maps and report tooling. Turnaround cut by about 75% for six engineers.');
 if(at==='home'){const k=Object.values(km),s=k.reduce((a,b)=>a+b,0);note('Home',k.length?`${Math.round(s).toLocaleString('en-NZ')} km out over ${['one guess','two guesses','three guesses'][k.length-1]}.`:'Back in Auckland.')}
 body();if(queued){const q=queued;queued=null;if(q!==at)jump(q)}}
async function jump(id){if(busy){queued=id;rate=3;return}if(id===at)return;busy=true;note();body();if(!there(id))try{await(at==='drums'?bring(id):earth(id))}catch(e){console.error(e);busy=false;queued=null;if(at!=='drums')put(at);return body()}await fade('#cover',1,.25);put(id);body();if(id==='drums')drum.show();await new Promise(r=>setTimeout(r,60));await fade('#cover',0,.35);arrive()}
// somewhere that is not made yet: up to the Earth, which turns until it is
async function earth(id,cold){const h=hold(id,1.5),up=!cold&&!still&&!P.ballOff,b=up?{...P.now}:{x:M.W/2,y:M.H/2,r:far()},la=M.lat,lo=M.lon,to=TELL[id]?.[2]||(id==='drums'?HOU:GZ),l2=near(lo,to[1]);M.phase='done';M.hidePins();M.snapGlobe();M.cls();
 await ride(1.6,t=>{const g=part(t,0,1.5),e=still?1:1-(1-part(t,.1,2))*h.turn,v=cold?1:ss(.3,1.2,t);void_(v);if(v>=1)P.world=blank;ball(mix(b.x,M.W/2,g),mix(b.y,M.H/2,g),exp(mix(log(b.r),log(far()),g)),up?ss(.2,1.4,t):1,mix(la,to[0],e),mix(lo,l2,e));ballShow(up?1:ss(cold?0:.5,cold?.5:1.2,t))},h)}

/* ---------- the joins ---------- */
// each one is a single camera move on one clock: it eases at its two ends and nowhere between
// cruise: 0 to 1, with a share a of the time spent getting up to speed and a share b slowing down
const cruise=(p,a,b)=>{p=cl(p);const v=1/(1-(a+b)/2),h=x=>x*x*x-x*x*x*x/2;return p<a?v*a*h(p/a):p>1-b?1-v*b*h((1-p)/b):v*(p-a/2)};
const blank=()=>{},ride=(s,f,h)=>tween(s,p=>f(p*s,p),h),part=(t,a,b)=>ease(cl((t-a)/(b-a))),void_=o=>{$('#void').style.opacity=o};
const p1=z=>max(1.0001,z);
const TRIP={
 // up off the desk until it is the Earth, round to Houston, and down on to the field
 async road(){M.hidePins();M.phase='done';M.snapGlobe();const b={...P.now},la=M.lat,lo=M.lon;P.ball={...b,k:0,lat:la,lon:lo};ballShow(1);M.cls();const h=hold('field',2.2);
  const p0=M.pit,s1=250,fv=(tall()?60:46)*D,Z=tan(fv/2)*2,home=HOME(),z0=log(spanOf(far())),z1=log(home.y*Z),T=8.9,F0=1.6,lo2=near(lo,HOU[1]);let t1=0;
  await ride(T,t=>{const g=part(t,0,2.2),q=cruise((t-F0)/(T-F0),.22,.36),s=exp(mix(z0,z1,q));
   if(s>s1){
    if(s>2.6e6){M.pit=mix(p0,1.2,part(t,0,2));M.camera.position.y=EYE.y+90*cl(t/2.3)**3;void_(ss(1,2,t));if(t>=2)P.world=blank}else{P.world=drawHou;void_(0);
    hu(min(s,3e6),{rot:.7*Math.sin(PI*cl(log(min(s,9e5)/s1)/log(9e5/s1)))**2})}
    const o=ss(6e5,2.2e6,s),e=1-(1-part(t,.2,3.05))*h.turn;if(o>0)ball(mix(b.x,M.W/2,g),mix(b.y,M.H/2,g),exp(mix(log(b.r),log(far()),g))*exp(z0)/s,ss(.2,1.7,t),mix(la,HOU[0],e),mix(lo,lo2,e));ballShow(o);
   }else{if(!t1){t1=t;put('field');body()}
    const p=(t-t1)/(T-t1),y=s/Z,z=mix(0,home.z,ease(p))+46*Math.sin(PI*min(1,p*1.08))**2*(1-p*.5);eye=pose(V(0,y,z),V(0,mix(0,1.9,p),mix(z-.01,-4,ss(0,.35,p))));F.U.uUp.value=ss(.02,.5,p);F.U.uNear.value=ss(.35,.9,p)}},h);eye=home},
 // the camera drops onto the snare and turns; the head becomes the cap of the tempo knob, same place, size and turn, and it bounces back out to the whole machine
 async field(){note();if(!P.ballOff)takeGlobe();const h=hold('drums',1.1),S=V(SNARE.x,1.01,SNARE.z),a={...eye,yaw:eye.yaw-M.yaw,pit:eye.pit+M.pit};M.yaw=M.pit=0;M.still0();M.fov=1;
  const T=3.8,tm=1.8,turn=1.75,R=.4*min(M.W,M.H),d1=.178*M.H/2/(tan((tall()?30:23)*D)*R),dx=a.x-S.x,dy=a.y-S.y,dz=a.z-S.z,d0=hypot(dx,dy,dz),f0=atan2(dx,dz),e0=Math.asin(dy/d0),dm=$('#dm'),hd=$('header');let on=false,Z=0;
  await ride(T,t=>{if(!Z&&t>1.5)Z=R/drum.size('knob');const psi=turn*part(t,.1,T-.15),near_=exp(mix(log(d0),log(d1),cruise(t/tm,.32,.24))),z=t<tm?Z*d1/near_:exp(log(Z)*(1-cruise((t-tm)/(T-tm),.2,.48))),x=ss(tm-.17,tm+.17,t);
   if(x<1){const d=t<tm?near_:d1*Z/z,el=mix(e0,PI/2,part(t,.05,tm*.92)),f=f0+psi,w=part(t,0,tm*.62);eye={x:S.x+d*cos(el)*sin(f),y:S.y+d*sin(el),z:S.z+d*cos(el)*cos(f),yaw:a.yaw+(near(a.yaw/D,f/D)*D-a.yaw)*w,pit:mix(a.pit,-el,w)}}
   else if(!on){on=true;put('drums');body();dm.style.display=dm.style.opacity=hd.style.opacity=''}
   if(x>0){if(!on){dm.style.display='block';dm.style.opacity=x;hd.style.opacity=1-x}drum.at({at:'knob',z:p1(z),roll:turn-psi,skin:1-part(t,tm+.1,tm+.85),near:Z*.5})}},h);drum.rest()},
 // into one hole of the speaker, down its wall, and out over the board the machine runs on
 async drums(){const h=hold('chip',.6),T=4.7,r=drum.size('hole'),dg=hypot(M.W,M.H)/2,zE=2.5*dg/(r*.86),th=r*.86/(2*dg),l0=log(900),l1=log(chipSpan()),w=$('#world'),hd=$('header');let on=false;hd.style.opacity=0;
  await ride(T,t=>{const z=exp(log(zE)*cruise(t/3,.38,0)),s=exp(mix(l0,l1,cruise((t-.8)/(T-.8),.25,.4))),o=ss(2.1,5,z);
   if(!on&&t>=3){on=true;put('chip');P.world=drawChip;body();w.style.visibility='';ground().chip.uMode.value=0}
   if(!on){if(o>0&&P.world!==drawChip){P.world=drawChip;w.style.visibility='visible'}drum.at({at:'hole',z:p1(z),open:o,deep:th,lit:1-ss(log(8),log(160),log(r*z)),near:60})}
   if(o>0)cu(s,{mode:0,k:0,fade:0});hd.style.opacity=ss(T-1.2,T-.3,t)},h);hd.style.opacity=''},
 async chip(){note();const u=ground().chip,o=u.uOff.value.clone(),K=G.SC/G.DIE,l0=log(u.uSpan.value),lo=log(2900/K),up=log(CITY/2900),T=6;P.world=drawChip;let on=false;
  await ride(T,t=>{const s=exp(mix(l0,lo,cruise(t/5,.28,.3))+up*part(t,3.8,T));u.uOff.value.copy(o).multiplyScalar(1-part(t,0,1.7));
   if(!on&&s*K<4200&&t>2){on=true;put('city');P.world=drawChip;body()}
   on?cu(s*K,{mode:1,k:ss(3.8,5.8,t),veil:.4}):cu(s)})},
 // up until China is a coast and the coast is the Earth, round to Auckland, and down on to the desk
 async city(){const u=ground().chip,c=u.uC.value.clone(),told=M.phase==='told',n={...P.now},shown=!P.ballOff,la=M.lat,lo=M.lon,l0=log(u.uSpan.value),l1=log(spanOf(far()));M.phase='done';M.snapGlobe();M.hidePins();M.cls();P.world=drawChip;
  const T=7.2,D0=4.2,a2=near(GZ[1],AKL[1]);let on=false,l;
  await ride(T,t=>{const s=exp(mix(l0,l1,cruise(t/4.4,.24,.3))),e=part(t,2.7,5.9);
   if(!on&&t>=D0){on=true;put('home');body();l=M.lay.s}
   if(!on){u.uC.value.copy(c).multiplyScalar(1-ss(0,1.8,t));cu(min(s,3e6),{veil:mix(.4,1,ss(0,1.4,t))});const o=ss(6e5,2.2e6,s);
    if(o>0){ball(M.W/2,M.H/2,M.H/s*RE,1,mix(GZ[0],AKL[0],e),mix(GZ[1],a2,e));ballShow(o)}else if(shown&&t<.5){const p=t/.5;ball(n.x,n.y+p*p*(M.H-n.y+n.r*3),n.r,0,la,lo);ballShow(1)}
    // the globe's first full size drawing is slow, so it is done early and too faint to see, and its canvas is kept
    else{ball(M.W/2,M.H/2,M.H/7e5*RE,1,...GZ);ballShow(.003);P.ballOff=t>.75}
    if(s>2.6e6)void_(1)}
   else{const p=(t-D0)/(T-D0),q=ease(p);M.pit=mix(1.2,0,ease(cl(p*1.15-.15)));M.camera.position.y=EYE.y+90*(1-p)**3;void_(1-ss(.1,.6,p));ball(mix(M.W/2,l.x,q),mix(M.H/2,l.y,q),exp(mix(log(far()),log(l.r),q)),1-ss(.35,.95,p),mix(GZ[0],AKL[0],e),mix(GZ[1],a2,e))}});
  P.ball=null;M.lat=AKL[0];M.lon=AKL[1]}
};
async function next(){if(busy||at==='home')return;if(at==='field'&&M.phase==='told'){M.close();return}
 if(still)return jump(STOPS[ix(at)+1][0]);busy=off=true;rate=1;walk++;body();$('#ball').style.transition='none';const from=at;let ok=true;try{await TRIP[at]()}catch(e){console.error(e);ok=false}$('#ball').style.transition='';if(!ok){queued=null;put(from)}arrive()}
P.onTold=d=>{km[at]=d;nextOn()};P.onFree=()=>{if(at==='field'||at==='city')takeGlobe().then(()=>{body()});nextOn()};

/* ---------- things on the field ---------- */
const THINGS={football:['Rice Football','Full-Stack Developer. I co-developed the platform staff use to ask analysts questions and share coaching reports.'],keww:['KEWW','Founding Engineer. A catering platform where one event record drives six linked documents.'],drums:['Drums',''],chess:['BlunderNet','A chess trainer with 3.25 million puzzles, live classrooms and an engine in C++.','https://blundernet.com'],fencing:['Fencing','I captained the New Zealand junior national team and fenced at Junior Worlds. Now I’m co-president and coach at Rice.']};
const marks={};for(const k in THINGS){const b=document.createElement('button');b.textContent=THINGS[k][0];b.onclick=()=>k==='drums'?next():goTo(k);$('#marks').append(b);marks[k]=b}
const pv=V();
function placeMarks(){const ask=M.phase==='look',on=at==='field'&&!busy&&(ask||M.phase==='done'&&P.ballOff);$('#marks').style.display=on?'':'none';if(!on)return;const s=M.lay.s,low=ask?min(M.H-190,$('#ask').offsetTop-52):M.H-190;for(const k in marks){const b=marks[k];pv.copy(F.spots[k].at).project(F.cam);const w=b.offsetWidth,x=(pv.x*.5+.5)*M.W,y=(.5-pv.y*.5)*M.H,v=pv.z<1&&x>-M.W*2&&x<M.W*3&&y>-M.H*.5&&y<M.H;b.style.visibility=v?'':'hidden';const X=cl(x-w/2-(k==='chess'&&M.W>=900?14:0),8,M.W-w-8);let Y=cl(y-20+(k==='chess'?46:0),M.W<640?58:62,low);if(ask&&X+w>s.x-s.r*1.25)Y=min(Y,s.y-s.r*1.25-46);b.style.transform=`translate(${Math.round(X)}px,${Math.round(Y)}px)`}}
// the things themselves: boxes round them, so a hand on the thing is a hand on its name
const SOLID={football:[[-19,20.2,-105.5,19,36.2,-105.5]],keww:[[-8.4,-1.5],[-5.6,-4.6],[-9.8,-6.6],[-13,-2.6],[-13.6,-7.4]].map(([x,z])=>[x-1.2,0,z-1.2,x+1.2,1.05,z+1.2]),drums:[[-.95,0,-.6,.95,1.35,.7]],chess:[[-.9,.7,.02,-.54,.87,.34]],fencing:[[4.9,0,-4.4,6.2,1.9,-3.2]]};
function thingAt(x,y){let best=null,area=1e9;for(const k in SOLID)for(const b of SOLID[k]){let l=1e9,t=1e9,r=-1e9,d=-1e9,ok=true;for(let i=0;i<8;i++){pv.set(b[i&1?3:0],b[i&2?4:1],b[i&4?5:2]).applyMatrix4(F.cam.matrixWorldInverse);if(pv.z>-.1){ok=false;break}pv.applyMatrix4(F.cam.projectionMatrix);const X=(pv.x*.5+.5)*M.W,Y=(.5-pv.y*.5)*M.H;l=min(l,X);r=max(r,X);t=min(t,Y);d=max(d,Y)}
  if(ok&&x>l-6&&x<r+6&&y>t-6&&y<d+6&&(r-l)*(d-t)<area){area=(r-l)*(d-t);best=k}}
 if(best)return best;let bd=90;for(const k in marks){const b=marks[k];if(b.style.visibility==='hidden')continue;const r=b.getBoundingClientRect(),d=hypot(r.x+r.width/2-x,r.y+r.height/2-y);if(d<bd){bd=d;best=k}}return best}
// only from where you first stand: once something is open, a tap belongs to it
const loose=()=>$('#marks').style.display!=='none'&&at==='field'&&!busy&&!spot&&!B.classList.contains('big');
async function goTo(k){if(busy)return;const s=k&&F.spots[k],a={...eye,yaw:eye.yaw-M.yaw,pit:eye.pit+M.pit};M.yaw=M.pit=0;M.fov=1;M.still0();const b=s?pose(s.eye,s.look):HOME(),was=spot;spot=k;eggs.enter(k);const n=++walk;if(k)note(THINGS[k][0],THINGS[k][1],true,THINGS[k][2]);else note();if(at==='field'&&M.phase==='look'){if(k){if(!P.ballOff)takeGlobe()}else giveGlobe(true)}await tween(still?.01:1.3,p=>{if(n===walk)eye=mixPose(a,b,ease(p))});
 // a name can still be out of sight when the walk back starts, so the keyboard finds it at the end
 if(!k&&was&&n===walk&&B.classList.contains('keys')&&document.activeElement===$('#look')){placeMarks();marks[was].focus({preventScroll:true})}}
$('#back').onclick=()=>eggs.bout?eggs.leave():goTo(null);
const eggs=makeEggs({say,tween,jump,getDrum,note,things:THINGS,field,ground,drawChip:t=>drawChip(t),ballShow,marks,body,get at(){return at},get busy(){return busy},hold(b){busy=b;rate=1;body()},drum:()=>drum,spot:()=>spot});
{const tap=P.tap,look=$('#look');let hot=null;const heat=k=>{if(k===hot)return;marks[hot]?.classList.remove('hot');marks[k]?.classList.add('hot');hot=k;look.classList.toggle('on',!!k)};
 P.tap=(x,y)=>{if(!loose())return tap(x,y);heat(null);const k=thingAt(x,y);if(k)marks[k].click()};
 look.addEventListener('pointermove',e=>{if(e.pointerType==='mouse')heat(!e.buttons&&loose()?thingAt(e.clientX,e.clientY):null)});look.addEventListener('pointerleave',()=>heat(null));$('#marks').addEventListener('click',()=>heat(null))}
addEventListener('keydown',e=>{if(e.key==='Tab'||e.key.startsWith('Arrow'))B.classList.add('keys')},true);addEventListener('pointerdown',()=>B.classList.remove('keys'),true);

/* ---------- the beat follows you ---------- */
const cv=V();
function ears(){if(!drum)return;const on=drum.playing;B.classList.toggle('sound',on&&at!=='drums');if(at==='drums')return drum.volume(1,20000,0);if(!on)return;
 if(at==='chip')drum.volume(.55,1400,0);else if(at==='city')drum.volume(.5,700,0);else if(at==='home'||at==='road'){const c=M.car.position,d=hypot(c.x-EYE.x,c.z-EYE.z);cv.copy(c).project(M.camera);drum.volume(M.car.visible?cl(6/(d+7),.16,.5):.16,cl(14000/(1+d*.12),700,9000),cl(cv.z<1?cv.x:-cv.x,-.8,.8))}else drum.volume(.5,3000,0)}
$('#hush').onclick=()=>drum?.play(false);

/* ---------- links ---------- */
STOPS.forEach(([id,n],i)=>{const li=document.createElement('li'),a=document.createElement('a'),s=document.createElement('span');a.href='#'+id;s.textContent=n;a.append(s);a.onclick=e=>{e.preventDefault();!busy&&i===ix(at)+1&&!(at==='field'&&M.phase==='told')?next():jump(id)};li.append(a);$('#stops').append(li)});
$('#next').onclick=next;$('#ask button').onclick=()=>$('#open').click();
const all=$('#all');
function openAll(){if(!all.open)all.showModal()}all.querySelector('button').onclick=()=>all.close();
$('#every').onclick=e=>{e.preventDefault();openAll()};
addEventListener('popstate',()=>{const h=location.hash.slice(1);if(h==='everything')openAll();else if(ix(h)>=0)jump(h);else if(!h)jump('road')});
addEventListener('keydown',e=>{if(e.key==='Escape'&&B.classList.contains('back'))goTo(null)});

/* ---------- later scenes are made in small steps: ahead of time while nothing moves, or on the way there ---------- */
const log_=[],soon=[],made={},job={};let wet=[],need=null;
// the first drawing of a scene is the slow one, so draw it once into a corner that the next frame covers
const inCorner=f=>new Promise(ok=>wet.push(()=>{const a=performance.now();wr.setScissorTest(true);wr.setScissor(0,0,1,1);f();wr.setScissorTest(false);log_.push(['draw',Math.round(performance.now()-a)]);ok()}));
const turn=()=>new Promise(r=>busy||!window.requestIdleCallback?soon.push(r):requestIdleCallback(r,{timeout:120}));
const steps=(id,n,f)=>(async()=>{for(let r;!r;){do await turn();while((busy||M.phase==='fly')&&!need?.includes(id));const a=performance.now();do r=f();while(!r&&performance.now()-a<6);log_.push([n,Math.round(performance.now()-a)])}})();
const MAKE={
 ground:()=>steps('ground','ground',ground),
 async hou(){await make('ground');await G.compile('hou');await inCorner(()=>G.houston(0))},
 async chip(){await make('ground');await G.compile('chip');await inCorner(()=>G.chipDraw(0))},
 async field(){await make('hou');await steps('field','field',()=>F||(fieldOn(),F));await wr.compileAsync(F.scene,F.cam);
  await inCorner(()=>{const u=F.U,a=u.uUp.value,b=u.uNear.value;u.uUp.value=u.uNear.value=1;F.cam.updateMatrixWorld();F.render(0);u.uUp.value=a;u.uNear.value=b})},
 async drums(){await getDrum();await steps('drums','drum',()=>drum.ready.next().value)}};
const make=id=>job[id]||=MAKE[id]().then(()=>{made[id]=1},e=>{job[id]=null;throw e});
// what each stop is made of; whatever you are on your way to goes first
const PART={field:['field','hou','ground'],drums:['drums'],chip:['chip','ground'],city:['chip','ground']};
const there=id=>!PART[id]||!!made[PART[id][0]];
const bring=async id=>{if(there(id))return;need=PART[id];try{await make(need[0])}finally{need=null}};
async function ahead(){try{await make('hou');await make('chip');
 if(P.ballOff&&!busy){P.ballOff=false;await inCorner(()=>{});await turn();if(!busy)P.ballOff=true}
 await make('field');await make('drums')}catch(e){console.error(e)}log_.push(['all',Math.round(performance.now())])}

/* ---------- start ---------- */
{const h=Q.get('at')||location.hash.slice(1),g=Q.get('go');body();been.add('road');
 const start=async id=>{if(!there(id)){busy=true;body();await earth(id,true);await fade('#cover',1,.25)}put(id);if(id==='drums')drum.show();if(busy){body();await new Promise(r=>setTimeout(r,60));await fade('#cover',0,.35)}await arrive(false)};
 if(h==='everything')openAll();else if(ix(h)>0){if(Q.has('done'))km.field=km.city=1;await start(h)}
 if(Q.has('done')){M.phase='done';M.cls();ballShow(0);P.ball=null;body()}if(Q.has('spot'))goTo(Q.get('spot'));
 if(g){M.phase='done';next()}
 else setTimeout(ahead,900)}
window.__s={log:log_,eggs,M,G:()=>G,cu:(...a)=>cu(...a),set eye(e){eye=e},get eye(){return eye},put,F:()=>F,next,jump,goTo,get at(){return at},get busy(){return busy},km,run};
