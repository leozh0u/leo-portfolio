import * as THREE from 'three';
import {toCreasedNormals} from '../lib/BufferGeometryUtils.js';

const VH=()=>innerHeight-(innerWidth<641?90:96),Q='';let active=false,onLink=()=>{},busVol=null,busLow=null,busPan=null,loud=1;
const REDUCED=matchMedia('(prefers-reduced-motion: reduce)').matches;
const FONT='Outfit,"Avenir Next",sans-serif',LCDF=FONT;
const COL={body:'#1b7354',print:'#e4f3ea',pad:'#0f3a2e',coral:'#ef6a4c',lcd:'#f28a6b',lcd2:'#ea7857',ink:'#12241d'};
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),mix=(a,b,t)=>a+(b-a)*t,TAU=Math.PI*2;
const cv=(w,h)=>{const c=document.createElement('canvas');c.width=Math.max(1,Math.round(w));c.height=Math.max(1,Math.round(h));return c};
function rng(s){return()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}

/* ───────────── the twelve ───────────── */
// order is the pad grid, top left to bottom right, and the keyboard block
const V=[
 {id:'wind',   key:'Q',pad:'Rice Wind',    name:'Rice Wind Energy',  line:'Firmware for a three-phase wind turbine controller'},
 {id:'keww',   key:'W',pad:'KEWW',         name:'KEWW',              line:'Founding Engineer on a catering platform'},
 {id:'perch',  key:'E',pad:'Perch',        name:'Perch',             line:'A floating video player for macOS'},
 {id:'physics',key:'R',pad:'Pathfinders',  name:'Physics Pathfinders',line:'Charity president. 600+ students, 22 schools'},
 {id:'fencing',key:'A',pad:'Fencing',      name:'Fencing',           line:'New Zealand junior captain. Now coach at Rice'},
 {id:'blunder',key:'S',pad:'BlunderNet',   name:'BlunderNet',        line:'Chess trainer with 3.25 million puzzles'},
 {id:'scratch',key:'D',pad:'From Scratch', name:'From Scratch',      line:'Co-created crafting game with 1,044 recipes'},
 {id:'abc',    key:'F',pad:'ABC Reads',    name:'ABC Reads',         line:'Chinese reader with on-device text recognition'},
 {id:'football',key:'Z',pad:'Rice Football',name:'Rice Football',    line:'Full-Stack Developer on the staff platform'},
 {id:'drums',  key:'X',pad:'Drums',        name:'Drums',             line:'Rockschool Grade 8, High Distinction'},
 {id:'cansemi',key:'C',pad:'CanSemi',      name:'CanSemi',           line:'Wafer maps and report tooling in Guangzhou'},
 {id:'skiing', key:'V',pad:'Skiing',       name:'Skiing',            line:'For fun'},
];
const IX=Object.fromEntries(V.map((v,i)=>[v.id,i]));

// step:velocity[:bars it plays in, of four]
const GROOVE={
 football:'0:1 7:.6 10:.92 13:.5:8',
 drums:'4:1 9:.2 12:1 15:.24:10',
 cansemi:'0:.8 2:.45 4:.72 6:.5 8:.8 10:.45 11:.22:10 12:.72 14:.5',
 skiing:'6:.45:10 14:.72',
 fencing:'0:.95:1 3:.4 6:.6 11:.45 14:.62',
 blunder:'3:.6 8:.42:5 11:.78',
 scratch:'5:.5:10 13:.62',
 abc:'2:.6 5:.72 8:.5:10 9:.6 13:.7:7',
 wind:'0:.8:5 8:.5:8',
 keww:'7:.55:10 10:.6:5',
 perch:'6:.6:4 15:.62:5',
 physics:'1:.55:12',
};
const pat=V.map(v=>{const a=Array(16).fill(null);GROOVE[v.id].split(' ').forEach(q=>{const[s,vel,m]=q.split(':');a[+s]={v:+vel,m:m?+m:15}});return a});

/* ───────────── drawing helpers for the display ───────────── */
function spline(p,n=12){const o=[];for(let i=0;i<p.length-1;i++){const a=p[i-1]||p[i],b=p[i],c=p[i+1],d=p[i+2]||c;
 for(let k=0;k<n;k++){const t=k/n,q=t*t,r=q*t;o.push(b.map((_,m)=>.5*(2*b[m]+(c[m]-a[m])*t+(2*a[m]-5*b[m]+4*c[m]-d[m])*q+(3*b[m]-a[m]-3*c[m]+d[m])*r)))}}
 o.push(p[p.length-1].slice());return o}
function tube(pts,n=12){const s=spline(pts,n),L=[],R=[],N=s.length;
 for(let i=0;i<N;i++){const a=s[Math.max(0,i-1)],b=s[Math.min(N-1,i+1)];let dx=b[0]-a[0],dy=b[1]-a[1];const l=Math.hypot(dx,dy)||1;dx/=l;dy/=l;const r=Math.max(.2,s[i][2]);
  L.push([s[i][0]-dy*r,s[i][1]+dx*r]);R.push([s[i][0]+dy*r,s[i][1]-dx*r])}
 const p=new Path2D();p.moveTo(...L[0]);L.forEach(q=>p.lineTo(...q));
 const e=s[N-1],f=s[N-2],an=Math.atan2(e[1]-f[1],e[0]-f[0]);p.arc(e[0],e[1],Math.max(.2,e[2]),an+Math.PI/2,an-Math.PI/2,true);
 R.reverse().forEach(q=>p.lineTo(...q));const g=s[0],h=s[1],a2=Math.atan2(h[1]-g[1],h[0]-g[0]);p.arc(g[0],g[1],Math.max(.2,g[2]),a2-Math.PI/2,a2-Math.PI*1.5,true);p.closePath();return p}
const poly=(pts,smooth)=>{const p=new Path2D();(smooth?spline([...pts,pts[0]],12):pts).forEach((q,i)=>i?p.lineTo(q[0],q[1]):p.moveTo(q[0],q[1]));p.closePath();return p};
const circ=(x,y,r)=>{const p=new Path2D();p.arc(x,y,r,0,TAU);return p};
const rr=(x,y,w,h,r)=>{const p=new Path2D();p.roundRect(x,y,w,h,r);return p};
// a segment: cut a gap in whatever is behind it, then fill
function seg(c,p,gap=9){c.save();if(gap){c.globalCompositeOperation='destination-out';c.lineWidth=gap*2;c.lineJoin='round';c.globalAlpha=1;c.stroke(p)}c.restore();c.fill(p)}
function cut(c,fn){c.save();c.globalCompositeOperation='destination-out';c.globalAlpha=1;fn(c);c.restore()}
function tone(c,a,fn){c.save();c.globalAlpha*=a;fn(c);c.restore()}
function line(c,w,...pts){c.lineWidth=w;c.lineCap='round';c.lineJoin='round';c.beginPath();pts.forEach((p,i)=>i?c.lineTo(...p):c.moveTo(...p));c.stroke()}
function burst(c,x,y,r0,r1,n,w,rot=0){for(let i=0;i<n;i++){const a=rot+i/n*TAU,k=i%2?.72:1;line(c,w,[x+Math.cos(a)*r0,y+Math.sin(a)*r0],[x+Math.cos(a)*r1*k,y+Math.sin(a)*r1*k])}}

const KNIGHT=new Path2D('M24 108C24 90 45 80 47 58C40 65 33 65 29 73C25 81 14 81 10 73C6 65 9 58 15 50C19 40 24 31 34 24L35 7L48 17C76 19 93 44 91 78C90 92 87 100 87 108Z');
function knight(c,x,y,s,rot=0,flip=1,gap=9){c.save();c.translate(x,y);c.rotate(rot);c.scale(s*flip,s);c.translate(-54,-140);
 seg(c,KNIGHT,gap/s);seg(c,rr(16,112,78,11,4),3);seg(c,rr(8,126,94,14,5),3);
 cut(c,()=>{c.fill(circ(35,42,4.2));c.lineWidth=3;c.lineCap='round';c.stroke(new Path2D('M54 28C74 36 82 60 78 101'));c.stroke(new Path2D('M12 68L22 65'))});c.restore()}
const BALL=new Path2D('M-112 0C-70 -78 70 -78 112 0C70 78 -70 78 -112 0Z');
function football(c,x,y,s,rot,gap=9){c.save();c.translate(x,y);c.rotate(rot);c.scale(s,s);seg(c,BALL,gap/s);
 cut(c,()=>{c.lineCap='butt';c.lineWidth=9;c.stroke(new Path2D('M-72 -52Q-56 0 -72 52M72 -52Q56 0 72 52'));c.lineCap='round';c.lineWidth=6;c.stroke(new Path2D('M-36 -22Q0 -30 36 -22M-24 -36L-22 -13M-8 -39L-7 -15M8 -39L7 -15M24 -36L22 -13'))});c.restore()}
function turbine(c,x,y,L,a,base,gap=8){seg(c,poly([[x-L*.028,y],[x+L*.028,y],[x+L*.055,base],[x-L*.055,base]]),0);
 for(let i=0;i<3;i++){c.save();c.translate(x,y);c.rotate(a+i*TAU/3);seg(c,new Path2D(`M0 ${-L*.05}C${L*.03} ${-L*.12} ${L*.085} ${-L*.2} ${L*.07} ${-L*.32}C${L*.05} ${-L*.6} ${L*.02} ${-L*.9} 0 ${-L}C${-L*.012} ${-L*.8} ${-L*.028} ${-L*.3} ${-L*.028} ${-L*.05}Z`),gap*.7);c.restore()}
 seg(c,circ(x,y,L*.062),gap*.6);cut(c,()=>c.fill(circ(x,y,L*.02)))}
const DU=[[[15,12,2.4],[20,17,4.4],[26,25,5]],[[7,40,3.6],[16,38.5,3],[24,37,3.8],[23.5,58,3.6],[23,82,3.8],[29,78,3],[38,68,.8]],
 [[50,20,3.4],[68,18.4,2.9],[87,17,4]],[[68,5,3.8],[68,18,3.2],[68,33,3.2]],[[45,37,3.6],[70,34.6,3],[93,33,4.2],[90,39,3.2],[85,46,.9]],
 [[54,43,1.6],[59,46.5,3.4],[64,52,4]],[[47,54,1.6],[52,57.5,3.4],[57,63,4]],[[41,71,3.4],[68,69,2.9],[98,67.4,4.2]],[[74,42,3.8],[73,60,3.6],[64,79,3.2],[41,96,.9]],[[73,78,1.8],[82,85,3.8],[93,95,5]]];
function du(c,x,y,s,n,gap=0){c.save();c.translate(x,y);c.scale(s,s);DU.slice(0,n).forEach(p=>seg(c,tube(p,16),gap/s));c.restore()}
const STONE=[[-62,34],[-78,-6],[-46,-50],[8,-62],[60,-38],[78,8],[54,46],[-20,54]];
function stone(c,x,y,s,gap=0){c.save();c.translate(x,y);c.scale(s,s);seg(c,poly(STONE),gap/s);cut(c,()=>{c.lineWidth=6;c.lineJoin='round';c.lineCap='round';c.stroke(new Path2D('M-46 -50L-18 -8L-62 34M-18 -8L34 -2L60 -38M34 -2L54 46M-18 -8L-20 54'))});c.restore()}
function log(c,x,y,s,gap=0){c.save();c.translate(x,y);c.rotate(-.42);c.scale(s,s);
 const b=new Path2D('M-84 -40L66 -40A19 40 0 0 1 66 40L-84 40A19 40 0 0 1 -84 -40Z');seg(c,b,gap/s);
 cut(c,()=>{c.lineWidth=6;c.beginPath();c.ellipse(66,0,19,40,0,0,TAU);c.stroke();c.lineWidth=4;c.beginPath();c.ellipse(66,0,9,22,0,0,TAU);c.stroke();c.lineWidth=5;c.lineCap='round';c.stroke(new Path2D('M-72 -16L-20 -16M-4 -16L28 -16M-80 12L-46 12M-28 12L30 12'))});c.restore()}
function axe(c,x,y,s,gap=0){c.save();c.translate(x,y);c.rotate(.62);c.scale(s,s);seg(c,tube([[2,-104,9],[0,0,8],[-6,70,9],[-2,126,12]]),gap/s);
 seg(c,new Path2D('M-34 -92L18 -98C48 -112 66 -120 84 -124C100 -86 98 -46 80 -14C64 -28 46 -40 18 -48L-34 -46C-42 -60 -42 -78 -34 -92Z'),6);
 cut(c,()=>{c.lineWidth=5;c.lineCap='round';c.stroke(new Path2D('M66 -108C76 -82 76 -54 66 -32M-12 -98L14 -46M12 -100L-12 -44'))});c.restore()}
function bird(c,x,y,k,w){c.save();c.translate(x,y);c.scale(k,k);
 c.fill(new Path2D('M-84 -90L-53 -105C-46 -134 -6 -138 8 -112C20 -92 48 -78 112 -52L100 -34C74 -36 56 -30 38 -22C12 -10 -30 -14 -46 -44C-54 -60 -54 -72 -55 -84Z'));
 if(w){c.fill(poly([[-22,-74],[34,-62],[44,-74-w*96]],1))}else cut(c,()=>{c.lineWidth=6;c.lineCap='round';c.stroke(new Path2D('M-18 -70C-8 -44 24 -40 56 -54'))});
 cut(c,()=>c.fill(circ(-28,-108,6.5)));if(!w){line(c,6,[-10,-20],[-10,0]);line(c,6,[10,-20],[10,0])}c.restore()}
function pine(c,x,y,s){c.fill(poly([[x,y-s],[x+s*.26,y-s*.52],[x+s*.14,y-s*.52],[x+s*.36,y-s*.12],[x+s*.05,y-s*.12],[x+s*.05,y],[x-s*.05,y],[x-s*.05,y-s*.12],[x-s*.36,y-s*.12],[x-s*.14,y-s*.52],[x-s*.26,y-s*.52]]))}

/* fencer: joints in one space, lunge against en garde */
const LG={hip:[693,632],sh:[737,508],neck:[752,482],head:[772,432],fk:[812,610],fa:[806,712],rk:[590,676],ra:[486,722],we:[818,500],wh:[888,483],tip:[1140,466],be:[664,566],bh:[590,590]},
 EG={hip:[628,596],sh:[652,470],neck:[660,448],head:[676,398],fk:[708,640],fa:[712,712],rk:[556,650],ra:[534,716],we:[712,528],wh:[776,498],tip:[1000,462],be:[584,482],bh:[566,408]};
function fencer(c,t,bend){const J={};for(const k in LG)J[k]=[mix(EG[k][0],LG[k][0],t),mix(EG[k][1],LG[k][1],t)];
 const S=1.36,X=p=>[(p[0]-474)*S+42,(p[1]-738)*S+508],T=a=>tube(a.map(([p,r])=>[...X(p),r*S])),m=(a,b,k)=>[mix(a[0],b[0],k),mix(a[1],b[1],k)];
 const off=(p,x,y)=>[p[0]+x,p[1]+y];
 seg(c,T([[off(J.sh,-12,6),20],[J.be,16],[m(J.be,J.bh,.6),11],[J.bh,9]]));
 // rear leg and shoe
 seg(c,T([[off(J.hip,-4,2),35],[m(J.hip,J.rk,.55),31],[J.rk,22],[off(J.rk,-5,4),20]]));
 seg(c,T([[m(J.rk,J.ra,.16),18],[m(J.rk,J.ra,.5),16],[m(J.rk,J.ra,.86),10]]),5);
 const ra=X(J.ra);seg(c,new Path2D(`M${ra[0]+22} ${ra[1]-20}L${ra[0]-8} ${ra[1]-22}C${ra[0]-20} ${ra[1]-8} ${ra[0]-44} ${ra[1]+4} ${ra[0]-54} ${ra[1]+10}Q${ra[0]-60} ${ra[1]+22} ${ra[0]-48} ${ra[1]+22}L${ra[0]+36} ${ra[1]+22}Q${ra[0]+40} ${ra[1]-2} ${ra[0]+22} ${ra[1]-20}Z`),5);
 // front leg and shoe
 seg(c,T([[off(J.hip,2,0),36],[m(J.hip,J.fk,.5),34],[off(J.fk,-6,-2),25],[off(J.fk,0,10),21]]));
 seg(c,T([[m(J.fk,J.fa,.2),18],[m(J.fk,J.fa,.45),18],[m(J.fk,J.fa,.92),10]]),5);
 const fa=X(J.fa);seg(c,new Path2D(`M${fa[0]-20} ${fa[1]-10}L${fa[0]+18} ${fa[1]-10}C${fa[0]+30} ${fa[1]+4} ${fa[0]+56} ${fa[1]+8} ${fa[0]+72} ${fa[1]+18}Q${fa[0]+78} ${fa[1]+35} ${fa[0]+66} ${fa[1]+35}L${fa[0]-22} ${fa[1]+35}Q${fa[0]-28} ${fa[1]+8} ${fa[0]-20} ${fa[1]-10}Z`),5);
 // jacket
 seg(c,T([[off(J.hip,-6,-4),36],[m(J.hip,J.sh,.4),33],[m(J.hip,J.sh,.8),37],[off(J.sh,4,-2),30]]));
 cut(c,()=>{const a=X(off(J.hip,26,-34)),b=X(off(J.sh,30,14)),d=X(m(J.hip,J.sh,.5));c.lineWidth=5;c.lineCap='round';c.beginPath();c.moveTo(...a);c.quadraticCurveTo(d[0]+34,d[1],...b);c.stroke()});
 // sword arm
 seg(c,T([[off(J.sh,8,4),23],[J.we,18],[m(J.we,J.wh,.35),16]]));seg(c,T([[m(J.we,J.wh,.42),18],[m(J.we,J.wh,.7),15],[off(J.wh,-4,1),14]]),5);
 const h=X(J.wh),tp=X(J.tip);const an=Math.atan2(tp[1]-h[1],tp[0]-h[0]);
 c.lineCap='round';const N=26;for(let i=0;i<N;i++){const f=k=>{const q=k/N;return[mix(h[0]+18,tp[0],q),mix(h[1],tp[1],q)-Math.sin(q*Math.PI*.9)*bend]};line(c,mix(10,5,i/N),f(i),f(i+1))}
 c.save();c.translate(h[0]+12,h[1]);c.rotate(an);seg(c,new Path2D('M0 -34C26 -30 34 -12 34 0C34 12 26 30 0 34Q-7 0 0 -34Z'),5);c.restore();
 // mask
 const hd=X(J.head);c.save();c.translate(...hd);c.rotate(.1);seg(c,new Path2D('M-46 8C-52 -34 -26 -60 6 -60C40 -60 58 -34 56 -4C55 22 46 44 30 56C10 68 -20 62 -34 48C-42 38 -45 24 -46 8Z'));
 cut(c,()=>{c.lineWidth=5;c.stroke(new Path2D('M-12 -58C-24 -24 -22 22 -4 62'));c.save();c.clip(new Path2D('M-8 -50C-20 -20 -18 20 0 54C20 56 40 40 48 0C50 -34 30 -52 6 -53Z'));c.lineWidth=2.6;for(let i=-60;i<70;i+=11){c.beginPath();c.moveTo(-30,i);c.quadraticCurveTo(20,i-9,70,i+4);c.stroke();c.beginPath();c.moveTo(i,-70);c.quadraticCurveTo(i+9,0,i-2,70);c.stroke()}c.restore()});c.restore();
}

/* skier, travelling down and right */
function skier(c,x,y,s,rot,crouch){c.save();c.translate(x,y);c.rotate(rot);c.scale(s,s);const k=crouch;
 seg(c,tube([[-104,-1,3],[0,0,5],[96,-2,4.5],[126,-20,2.5]]),7);
 line(c,5,[78,-92+k*20],[-66,-52+k*10]);
 seg(c,tube([[-10,-14,15],[6,-22,14],[10,-32,13]]),6);seg(c,tube([[8,-36,13],[28,-66+k*8,16],[34,-74+k*8,16]]),5);
 seg(c,tube([[34,-76+k*8,17],[0,-92+k*16,21],[-22,-100+k*18,23]]),6);
 seg(c,tube([[-20,-106+k*18,24],[10,-134+k*26,26],[40,-156+k*30,21]]),6);
 seg(c,tube([[36,-148+k*30,14],[44,-112+k*24,12],[78,-94+k*20,10]]),6);
 seg(c,circ(66,-180+k*32,24),6);cut(c,()=>c.fill(rr(70,-190+k*32,26,13,6)));c.restore()}

const ART={
 fencing:{n:5,fps:17,rest:3,draw(c,f){const t=[.45,1,1,1,1][f],b=[4,20,30,24,16][f];
  fencer(c,t,b);
  // the other blade
  if(f){c.lineCap='round';for(let i=0;i<20;i++){const q=i/20,p=k=>[mix(952,796,k),mix(296,30,k)+Math.sin(k*3)*(f<3?-10:-4)];line(c,mix(10,5,q),p(q),p(q+.05))}}
  else for(let i=0;i<20;i++){const p=k=>[mix(960,860,k),mix(312,40,k)];line(c,mix(10,5,i/20),p(i/20),p(i/20+.05))}
  c.save();c.translate(956,300);c.rotate(.92);seg(c,new Path2D('M-34 0C-30 -26 -12 -34 0 -34C12 -34 30 -26 34 0Q0 7 -34 0Z'),5);c.restore();
  seg(c,tube([[972,322,21],[1000,356,25],[1050,420,36]]),5);
  if(f)burst(c,868,144,f===1?26:34,[0,120,104,88,64][f],10,[0,11,10,9,7][f],.32);
  tone(c,.32,()=>line(c,6,[20,540],[980,540]));}},
 drums:{n:5,fps:15,rest:1,draw(c,f){const x=500,y=322,rx=262,ry=74;
  const d=[0,1,.6,.25,0][f],down=f===0||f===1;
  c.fill(new Path2D(`M${x-rx} ${y}L${x-rx} ${y+142}A${rx} ${ry} 0 0 0 ${x+rx} ${y+142}L${x+rx} ${y}A${rx} ${ry} 0 0 1 ${x-rx} ${y}Z`));
  cut(c,()=>{c.lineWidth=6;for(const o of[24,124]){c.beginPath();c.ellipse(x,y+o,rx+4,ry,0,0,Math.PI);c.stroke()}
   for(const a of[.35,.85,1.3,1.84,2.29,2.79]){const lx=x+Math.cos(a)*rx,ly=y+Math.sin(a)*ry;c.fill(rr(lx-9,ly+44,18,62,7))}});
  for(const a of[.35,.85,1.3,1.84,2.29,2.79]){const lx=x+Math.cos(a)*rx,ly=y+Math.sin(a)*ry;c.fill(rr(lx-4,ly+50,8,50,4))}
  cut(c,()=>{c.beginPath();c.ellipse(x,y,rx+2,ry+2,0,0,TAU);c.fill()});
  c.lineWidth=15;c.beginPath();c.ellipse(x,y,rx-6,ry-4,0,0,TAU);c.stroke();
  if(down)for(let i=1;i<4;i++)tone(c,.75-i*.14,()=>{c.lineWidth=7;c.beginPath();c.ellipse(x+30,y+2,i*52*(f?1:.7),i*14*(f?1:.7),0,0,TAU);c.stroke()});
  const st=(px,py,qx,qy)=>{const a=Math.atan2(qy-py,qx-px);seg(c,tube([[px,py,14],[mix(px,qx,.6),mix(py,qy,.6),13],[mix(px,qx,.93),mix(py,qy,.93),6]]),7);c.save();c.translate(qx,qy);c.rotate(a);c.beginPath();c.ellipse(0,0,17,11,0,0,TAU);c.fill();c.restore()};
  const u=1-[1,1,.5,.15,0][f];st(884,mix(150,60,u),536,mix(306,110,u));
  const w=[.1,0,.2,.6,1][f];st(120,mix(40,100,w),438,mix(116,230,w));
  if(down)burst(c,530,298,48,f?112:88,9,10,-.1);}},
 blunder:{n:7,fps:15,rest:6,draw(c,f){
  // board in perspective
  const hz=300,row=[372,408,456,520],X=(u,y)=>500+(u-4)*(y-hz)*1.16;
  for(let r=0;r<3;r++)for(let q=-1;q<9;q++)if((q+r)%2)c.fill(poly([[X(q,row[r]),row[r]],[X(q+1,row[r]),row[r]],[X(q+1,row[r+1]),row[r+1]],[X(q,row[r+1]),row[r+1]]]));
  const t=[0,.22,.42,.62,.82,1,1][f],x=mix(232,700,t),y=mix(430,480,t)-Math.sin(t*Math.PI)*150;
  knight(c,x,y,2.55-(t?0:.02),[0,.16,.1,-.02,-.1,0,0][f],-1,11);
  if(f===5)for(const s of[-1,1]){line(c,11,[700+s*150,462],[700+s*214,440]);line(c,11,[700+s*146,492],[700+s*226,496])}}},
 cansemi:{n:13,fps:22,rest:12,draw(c,f){const x=500,y=270,R=246,N=11,s=40,g=6;const k=rng(4);
  c.lineWidth=9;c.beginPath();c.arc(x,y,R,Math.PI/2+.07,Math.PI/2-.07+TAU);c.stroke();line(c,9,[x-17,y+R-1],[x,y+R-20],[x+17,y+R-1]);
  for(let j=0;j<N;j++)for(let i=0;i<N;i++){const dx=(i-5)*s,dy=(j-5)*s,q=k();if(Math.hypot(Math.abs(dx)+s/2,Math.abs(dy)+s/2)>R-10)continue;
   const p=rr(x+dx-s/2+g/2,y+dy-s/2+g/2,s-g,s-g,4),near=Math.hypot(dx+90,dy-60)<74&&q<.8||q<.07;
   if(j>=f){tone(c,.2,()=>c.fill(p))}else if(near){c.lineWidth=4;c.stroke(rr(x+dx-s/2+g/2+2,y+dy-s/2+g/2+2,s-g-4,s-g-4,3));line(c,5,[x+dx-7,y+dy-7],[x+dx+7,y+dy+7]);line(c,5,[x+dx+7,y+dy-7],[x+dx-7,y+dy+7])}else c.fill(p)}
  if(f<N){const yy=y+(f-5)*s;line(c,8,[150,yy],[x-R-24,yy]);line(c,8,[850,yy],[x+R+24,yy]);c.fill(poly([[x-R-30,yy-16],[x-R-8,yy],[x-R-30,yy+16]]));c.fill(poly([[x+R+30,yy-16],[x+R+8,yy],[x+R+30,yy+16]]))}}},
 wind:{n:9,fps:16,rest:2,spin:2.2,draw(c,f){const a=f/9*TAU/3+.16;
  turbine(c,232,262,116,a+.7,520,6);turbine(c,800,316,84,a+1.5,520,5);
  turbine(c,520,236,222,a,530,10);
  c.fill(new Path2D('M0 540Q240 500 520 520T1000 512L1000 548L0 548Z'));
  const w=(x,y,l)=>line(c,7,[(x+f*24)%1100-60,y],[(x+f*24)%1100-60+l,y]);tone(c,.8,()=>{w(40,96,120);w(700,84,150);w(860,180,90);w(20,396,90);w(690,452,120)});}},
 football:{n:7,fps:14,rest:5,draw(c,f){
  // uprights
  const px=742;line(c,17,[px,540],[px,318]);line(c,17,[px-118,318],[px+118,318]);line(c,15,[px-118,318],[px-118,34]);line(c,15,[px+118,318],[px+118,34]);
  c.fill(rr(px-24,436,48,104,8));
  for(let i=0;i<9;i++){const u=(i-1.5)*140;line(c,7,[u+30,540],[u+84,470])}line(c,9,[0,470],[px-40,470]);line(c,9,[px+40,470],[1000,470]);line(c,9,[0,540],[1000,540]);
  const P=[[208,430,1.24,-.5],[270,330,1.3,-.62],[352,232,1.24,-.5],[470,168,1.1,-.3],[596,142,.92,-.08],[722,156,.76,.1],[744,164,.62,.2]][f];
  football(c,P[0],P[1],P[2],P[3],11);
  if(f<2)burst(c,120,470,30,100-f*20,7,11,-2.4);
  else tone(c,.8,()=>{for(let i=-1;i<2;i++){const a=P[3]+Math.PI,l=60-Math.abs(i)*14,o=122*P[2];line(c,8,[P[0]+Math.cos(a)*(o+14)-Math.sin(a)*i*30,P[1]+Math.sin(a)*(o+14)+Math.cos(a)*i*30],[P[0]+Math.cos(a)*(o+14+l)-Math.sin(a)*i*30,P[1]+Math.sin(a)*(o+14+l)+Math.cos(a)*i*30])}})}},
 physics:{n:10,fps:15,rest:2,draw(c,f){const a=[0,.42,.7,.82,.7,.42,0,-.5,-.8,-.5][f],top=66,L=318,r=46,x0=500;
  c.fill(rr(200,48,600,20,10));line(c,15,[212,58],[180,524]);line(c,15,[788,58],[820,524]);c.fill(rr(140,512,720,28,12));
  for(let i=0;i<5;i++){const x=x0+(i-2)*(r*2+2),an=i===4&&a>0?a:i===0&&a<0?a:0;const bx=x+Math.sin(an)*L,by=top+Math.cos(an)*L;line(c,5,[x,top],[bx,by]);seg(c,circ(bx,by,r),4);cut(c,()=>{c.lineWidth=7;c.lineCap='round';c.beginPath();c.arc(bx,by,r*.62,Math.PI*1.08,Math.PI*1.46);c.stroke()})}
  if(f===0||f===6)burst(c,x0+(f?-1:1)*(r*4+4)+(f?-r:r)*1.0,top+L,24,64,7,8,.2)}},
 keww:{n:9,fps:15,rest:8,draw(c,f){let k=0;const ord=[0,5,2,7,4,1,6,3];
  for(let j=0;j<2;j++)for(let i=0;i<3;i++,k++){const x=176+i*324,y=142+j*254,R=70;
   c.fill(circ(x,y,R));cut(c,()=>{c.lineWidth=4;c.stroke(circ(x,y,R-9));for(let q=0;q<8;q++){const a=q/8*TAU+.39;c.fill(circ(x+Math.cos(a)*(R-22),y+Math.sin(a)*(R-22),6.5))}c.font='600 46px '+LCDF;c.textAlign='center';c.textBaseline='alphabetic';c.fillText(k+1,x,y+16)});
   for(let q=0;q<8;q++){const a=q/8*TAU+.39,on=ord[(q+k*3)%8]<f-(k===5?3:k===2?1:0);c.save();c.translate(x+Math.cos(a)*(R+28),y+Math.sin(a)*(R+28));c.rotate(a);
    if(on){c.fill(rr(-14,-19,27,38,12));}else{c.lineWidth=5;c.stroke(rr(-12,-17,23,34,10))}c.restore()}}}},
 abc:{n:12,fps:15,rest:11,draw(c,f){const S=452,x=500-S/2,y=48;
  c.lineWidth=8;c.stroke(rr(x,y,S,S+4,4));for(const s of[-1,1]){tone(c,.85,()=>{c.lineWidth=8;c.beginPath();const e=s<0?x-24:x+S+24;c.moveTo(e+s*200,y);c.lineTo(e,y);c.lineTo(e,y+S+4);c.lineTo(e+s*200,y+S+4);c.stroke()})}
  tone(c,.4,()=>{c.save();c.setLineDash([13,13]);c.lineCap='butt';c.lineWidth=4;c.beginPath();c.moveTo(500,y+8);c.lineTo(500,y+S);c.moveTo(x+8,y+S/2);c.lineTo(x+S-6,y+S/2);
   c.moveTo(x,y);c.lineTo(x+S,y+S);c.moveTo(x+S,y);c.lineTo(x,y+S);for(const s of[-1,1]){const e=s<0?x-24:x+S+24;c.moveTo(e,y+S/2);c.lineTo(e+s*200,y+S/2);c.moveTo(e,s<0?y:y);c.lineTo(e+s*200,y+200);c.moveTo(e,y+S);c.lineTo(e+s*200,y+S-200)}c.stroke();c.restore()});
  du(c,x+36,y+26,3.84,Math.min(10,f),9);
  }},
 scratch:{n:6,fps:14,rest:5,draw(c,f){const d=[0,26,0,0,0,0][f];
  stone(c,136+d,286,1.24);log(c,434-d,286,1.12);
  line(c,13,[256,286],[300,286]);line(c,13,[278,264],[278,308]);
  line(c,13,[578,272],[626,272]);line(c,13,[578,300],[626,300]);
  if(f>2)axe(c,784,300,[0,0,0,1.16,1.44,1.34][f]);else tone(c,.7,()=>{c.save();c.setLineDash([14,16]);c.lineWidth=7;c.stroke(rr(676,176,212,220,14));c.restore()});
  if(f===1)burst(c,278,286,56,96,8,10,.39);if(f===3||f===4)burst(c,782,286,178,f===3?204:226,14,10,.2)}},
 perch:{n:8,fps:16,rest:7,draw(c,f){const dy=[0,0,0,20,11,-5,0,0][f],up=[176,112,48,0,0,0,0,0][f],W=[1,-.5,1,.2,0,0,0,0][f];
  c.save();c.translate(0,dy);tone(c,.4,()=>c.fill(rr(318,236,452,276,26)));c.fill(rr(282,204,452,276,26));
  cut(c,()=>{c.fill(poly([[470,276],[470,376],[558,326]],1));c.lineWidth=9;c.lineCap='round';c.beginPath();c.moveTo(318,440);c.lineTo(698,440);c.stroke();c.fill(circ(360+f*22,440,15))});c.restore();
  if(f===3)burst(c,628,204+dy,84,112,8,8,.2);
  bird(c,628+up*.9,205+dy-up*.62,1.18,W)}},
 skiing:{n:6,fps:13,rest:3,draw(c,f){const Y=x=>150+x*.315+Math.sin(x*.0065)*22;
  tone(c,.9,()=>{pine(c,872,Y(872)-2,150);pine(c,952,Y(952)+2,206);pine(c,790,Y(790),92)});
  const p=new Path2D();p.moveTo(-10,Y(-10));for(let x=0;x<=1010;x+=10)p.lineTo(x,Y(x));p.lineTo(1010,560);p.lineTo(-10,560);p.closePath();c.fill(p);
  const x=[150,240,336,438,520,590][f];
  cut(c,()=>{c.lineWidth=8;c.lineCap='round';for(const o of[34,54]){c.beginPath();for(let q=-10;q<x;q+=8){const yy=Y(q)+o+Math.sin(q*.024)*13;q<0?c.moveTo(q,yy):c.lineTo(q,yy)}c.stroke()}});
  const s=1.62,k=[.2,.7,1,.35,0,.4][f];skier(c,x+20,Y(x+20)-5,s,.32+(f%2?-.03:.04),k);
  const R=rng(f+3);for(let i=0;i<26;i++){const a=Math.PI+.1+R()*1.0,d=40+R()*150;c.fill(circ(x-110+Math.cos(a)*d,Y(x-110)-8+Math.sin(a)*d*.72,2.5+(1-d/200)*9*R()+1.5))}}},
};

// moulded marks on the pads, 100x100 box
const MARK={
 fencing(c){line(c,6,[12,86],[84,14]);line(c,6,[88,86],[16,14]);c.save();c.translate(26,72);c.rotate(-.785);c.fill(new Path2D('M0 -15Q14 0 0 15Q-5 0 0 -15Z'));c.restore();c.save();c.translate(74,72);c.rotate(-2.356);c.fill(new Path2D('M0 -15Q14 0 0 15Q-5 0 0 -15Z'));c.restore();line(c,9,[10,88],[20,78]);line(c,9,[90,88],[80,78])},
 drums(c){c.lineWidth=6;c.beginPath();c.ellipse(50,50,36,13,0,0,TAU);c.stroke();c.fill(new Path2D('M14 56C22 72 78 72 86 56L86 78C78 95 22 95 14 78Z'));line(c,6,[92,14],[58,46]);line(c,6,[8,14],[42,46])},
 blunder(c){knight(c,50,92,.62,0,1,4)},
 cansemi(c){c.lineWidth=6;c.stroke(circ(50,50,40));for(let i=-2;i<3;i++)for(let j=-2;j<3;j++)if(Math.abs(i)+Math.abs(j)<4)c.fillRect(50+i*13-5,50+j*13-5,10,10)},
 wind(c){turbine(c,50,42,38,.2,94,4);c.lineWidth=5;c.beginPath();c.moveTo(50,42);c.lineTo(50,94);c.stroke()},
 football(c){football(c,50,50,.42,-.6,0)},
 physics(c){line(c,6,[8,14],[92,14]);for(let i=0;i<4;i++){line(c,3,[21+i*16,14],[21+i*16,66]);c.fill(circ(21+i*16,70,8))}line(c,3,[70,14],[93,56]);c.fill(circ(95,59,8))},
 keww(c){c.fill(circ(50,50,22));for(let q=0;q<8;q++)c.fill(circ(50+Math.cos(q*TAU/8)*37,50+Math.sin(q*TAU/8)*37,8.5))},
 abc(c){c.save();c.translate(4,2);c.scale(.94,.94);du(c,0,0,1,10);c.restore()},
 scratch(c){axe(c,46,54,.42)},
 perch(c){bird(c,50,64,.5,0);c.fill(rr(12,64,76,28,6));cut(c,()=>c.fill(poly([[45,70],[45,86],[59,78]],1)))},
 skiing(c){skier(c,44,84,.5,.3,.3);line(c,5,[4,62],[96,93])},
};

/* ───────────── sound ───────────── */
let AC=null,BUS=null,FX=null,RUN=null,END=null;
// the last thing before the speakers: straight through up to -4 dB, then it bends, and never passes -1
function makeEnd(ac){const g=ac.createGain(),w=ac.createWaveShaper(),k=new Float32Array(4097);for(let i=0;i<4097;i++){const x=(i/2048-1)*2,a=Math.abs(x);k[i]=a<.6?x:Math.sign(x)*(.6+.27*Math.tanh((a-.6)/.27))}w.curve=k;g.gain.value=.5;g.connect(w).connect(ac.destination);return g}
// steer: the bus the beat uses, which fades and pans as you travel
function makeBus(ac,end,steer){
 const inp=ac.createGain(),hp=ac.createBiquadFilter(),comp=ac.createDynamicsCompressor(),clip=ac.createWaveShaper(),out=ac.createGain();
 hp.type='highpass';hp.frequency.value=28;
 comp.threshold.value=-15;comp.ratio.value=3;comp.attack.value=.012;comp.release.value=.14;comp.knee.value=8;
 const cur=new Float32Array(2049);for(let i=0;i<2049;i++){const x=(i/1024-1)*1.6;cur[i]=Math.tanh(x*.95)/Math.tanh(1.52)*.94}clip.curve=cur;clip.oversample='2x';out.gain.value=.72;
 inp.connect(hp).connect(comp).connect(clip).connect(out);if(steer){busLow=ac.createBiquadFilter();busLow.type='lowpass';busLow.frequency.value=20000;busPan=ac.createStereoPanner();busVol=ac.createGain();busVol.gain.value=loud;out.connect(busLow).connect(busPan).connect(busVol).connect(end)}else out.connect(end);
 // small wooden room: a handful of early reflections into a short dark tail
 const sr=ac.sampleRate,len=sr*.55|0,ir=ac.createBuffer(2,len,sr),R=rng(12);
 for(let ch=0;ch<2;ch++){const d=ir.getChannelData(ch);let lp=0;for(let i=0;i<len;i++){const t=i/sr,k=mix(.62,.12,Math.min(1,t/.3));lp+=((R()*2-1)-lp)*k;d[i]=lp*Math.exp(-t/.085)*(t<.012?t/.012:1)*.55}
  [.0043,.0071,.0113,.0167,.0229,.0311].forEach((t,i)=>{const q=(t*(ch?1.13:1)*sr)|0;d[q]+=(i%2?-1:1)*.5*Math.exp(-i*.32)})}
 const send=ac.createGain(),con=ac.createConvolver(),rl=ac.createGain(),lc=ac.createBiquadFilter();con.buffer=ir;con.normalize=true;lc.type='highpass';lc.frequency.value=230;rl.gain.value=.9;send.connect(lc).connect(con).connect(rl).connect(inp);
 const nb=ac.createBuffer(1,sr*2,sr),nd=nb.getChannelData(0);for(let i=0;i<nd.length;i++)nd[i]=R()*2-1;
 // snow: noise with uneven grain
 const sb=ac.createBuffer(1,sr*1,sr),sd=sb.getChannelData(0);let g=1;for(let i=0;i<sd.length;i++){if(i%90===0)g=.35+Math.pow(R(),2.2)*1.5;sd[i]=(R()*2-1)*g}
 return{ac,inp,send,nb,sb,rr:{}};
}
// each pad's trim, so that all twelve land within 3 dB of each other at the speakers, by plain level over two thirds of a second and by K-weighted level over the first 300 ms
const LEV={football:.319,drums:.526,cansemi:2.45,skiing:1.57,fencing:.777,blunder:1.67,scratch:1.34,abc:1.59,wind:2.07,physics:2.03,keww:1.08,perch:1.12};
// bal: 1 a pad struck by itself, .5 inside the beat, where the kick still leads
function voice(B,id,t,vel,step=.16,bal=1){
 const{ac}=B,n=(B.rr[id]=(B.rr[id]||0)+1)-1;
 const chan=(gain,pan,rev)=>{const g=ac.createGain(),p=ac.createStereoPanner(),s=ac.createGain();g.gain.value=gain*Math.pow(LEV[id],bal);p.pan.value=pan;s.gain.value=rev;g.connect(p).connect(B.inp);p.connect(s).connect(B.send);return g};
 const env=(o,pk,a,d,at=t)=>{const g=ac.createGain();g.gain.setValueAtTime(0,at);g.gain.linearRampToValueAtTime(pk,at+a);g.gain.setTargetAtTime(0,at+a,d/3);g.connect(o);return g};
 const osc=(o,type,f,pk,d,at=t,a=.0008,f1,ft)=>{const s=ac.createOscillator();s.type=type;s.frequency.setValueAtTime(f,at);if(f1)s.frequency.exponentialRampToValueAtTime(f1,at+ft);s.connect(env(o,pk,a,d,at));s.start(at);s.stop(at+a+d*2.6);return s};
 const noise=(o,type,f,q,pk,d,at=t,a=.0006,buf=B.nb)=>{const s=ac.createBufferSource(),fl=ac.createBiquadFilter();s.buffer=buf;s.loop=true;fl.type=type;fl.frequency.setValueAtTime(f,at);fl.Q.value=q;s.connect(fl).connect(env(o,pk,a,d,at));s.start(at,Math.random()*.9);s.stop(at+a+d*2.6);return fl};
 const v=vel,h=.45+.55*v; // h: how hard, for brightness
 switch(id){
 case'football':{const c=chan(.66*v,0,.06),ws=ac.createWaveShaper(),k=new Float32Array(513);for(let i=0;i<513;i++)k[i]=Math.tanh((i/256-1)*1.9);ws.curve=k;ws.connect(c);
  const o=osc(ws,'sine',172,.95,.25,t,.001);o.frequency.setValueAtTime(172,t);o.frequency.exponentialRampToValueAtTime(74,t+.032);o.frequency.exponentialRampToValueAtTime(49,t+.13);
  noise(c,'bandpass',1150,.9,.5*h,.03);noise(c,'lowpass',420,.7,.55,.05);osc(c,'triangle',300,.22,.03,t,.0005,110,.03);break}
 case'drums':{const c=chan(1.05*Math.pow(v,.85),.04,.3);osc(c,'triangle',262,.62,.12,t,.0006,196,.03);osc(c,'sine',410,.3,.06,t,.0006,349,.02);
  noise(c,'highpass',1500+(1-v)*900,.5,.62*h,.085+.15*v,t,.001);noise(c,'bandpass',4300,.8,.6*h,.06+.09*v);noise(c,'bandpass',2300,1.4,.5*h,.018);break}
 case'cansemi':{const c=chan(.5*v,.24,.05);noise(c,'highpass',8200,.9,.95,.040+.034*v);noise(c,'bandpass',10800,2.4,.8,.02);osc(c,'square',3136,.14,.014);osc(c,'sine',n%2?6272:4704,.2,.018);break}
 case'skiing':{const c=chan(.46*v,-.2,.16),f=noise(c,'bandpass',1500,.9,1.0,.2,t,.05,B.sb);f.frequency.exponentialRampToValueAtTime(5200,t+.11);f.frequency.exponentialRampToValueAtTime(2300,t+.36);
  const f2=noise(c,'highpass',6200,.6,.3,.14,t,.06,B.sb);f2.frequency.linearRampToValueAtTime(8000,t+.3);break}
 case'fencing':{const c=chan(.27*v,-.32,.26),b=n%2?1:1.0595;[[1,.5,.62],[2.756,.62,.4],[5.404,.42,.24],[8.933,.2,.12]].forEach(([r,g,d],i)=>{osc(c,'sine',784*r*b,g*(i?h:1),d*(.4+.6*v));osc(c,'sine',932.3*r*b*1.003,g*.7*(i?h:1),d*.8*(.4+.6*v),t+.004)});
  const s=noise(c,'bandpass',6800,2.2,1.25*h,.02+.07*v*v);s.frequency.exponentialRampToValueAtTime(3600,t+.12);noise(c,'highpass',5200,.7,.9*h,.012);break}
 case'blunder':{const c=chan(1.0*v,-.14,.2);osc(c,'sine',147,.62,.075,t,.001,122,.03);osc(c,'sine',466,.55,.05);osc(c,'sine',1108,.34*h,.026);osc(c,'sine',1865,.22*h,.014);noise(c,'bandpass',1700,1.1,.55*h,.011);
  noise(c,'bandpass',900,1.4,.12,.03,t+.034);break}
 case'scratch':{const c=chan(.98*v,.18,.18);osc(c,'sine',294,.6,.1,t,.001,233,.04);osc(c,'triangle',587,.26,.05);osc(c,'sine',1420,.2*h,.02);noise(c,'bandpass',2500,1.6,.8*h,.016);noise(c,'bandpass',640,1.2,.5,.045);
  [.041,.066,.083,.108].forEach((q,i)=>noise(c,'bandpass',3300+i*520,5,.42*(1-i*.2),.007,t+q));break}
 case'abc':{ // the four tones of Mandarin, in turn
  const c=chan(.56*v,.34,.24),[f0,f1,f2]=[[784,784,784],[698,784,932],[587,523,622],[1047,932,698]][n%4];
  for(const[m,g,d]of[[1,.75,.12],[2.71,.26,.045],[4.9,.1,.02]]){const o=osc(c,'sine',f0*m,g,d,t,.0007);o.frequency.linearRampToValueAtTime(f1*m,t+.045);o.frequency.linearRampToValueAtTime(f2*m,t+.13)}
  noise(c,'bandpass',2100,1.6,.42*h,.009);break}
 case'wind':{const c=chan(.8*v,0,.34),lf=ac.createGain(),l=ac.createOscillator(),la=ac.createGain();lf.gain.value=.78;l.frequency.value=1/(step*3);la.gain.value=.22;l.connect(la).connect(lf.gain);l.start(t);l.stop(t+3.4);lf.connect(c);
  [[196,.9,22],[294,.62,26],[392,.42,28],[466,.3,30]].forEach(([f,g,q],i)=>noise(lf,'bandpass',f,q,g*2.1,1.25,t,.09+i*.05));
  const a=noise(lf,'bandpass',420,1.1,.42,1.1,t,.14);a.frequency.exponentialRampToValueAtTime(1700,t+.42);a.frequency.exponentialRampToValueAtTime(380,t+1.9);break}
 case'physics':{const c=chan(.52*v,.42,.24);for(let i=0;i<4;i++){const at=t+i*step*3,g=Math.pow(.56,i);osc(c,'sine',3136,.6*g,.085,at);osc(c,'sine',4699,.4*g,.05,at);osc(c,'sine',7480,.24*g,.016,at);noise(c,'bandpass',5200,2,.7*g,.005,at);osc(c,'sine',784,.24*g,.02,at)}break}
 case'keww':{const c=chan(.15*v,-.44,.36);[[2349,0,1],[2794,.017,.8]].forEach(([f,o,g])=>{[[1,.6,1.0],[2.32,.42,.55],[4.25,.24,.28],[6.63,.13,.13]].forEach(([r,a,d])=>{if(f*r<19000)osc(c,'sine',f*r,a*g,d,t+o)});noise(c,'highpass',7000,.7,.5*g,.006,t+o)});break}
 case'perch':{const c=chan(.42*v,.1,.2);[[0,3100,4300,.05],[.075,3500,4700,.045],[.14,4400,2900,.07]].forEach(([d,a,b,l])=>{osc(c,'sine',a,.6,l,t+d,.004,b,l);osc(c,'sine',a*2,.08,l*.7,t+d,.004,b*2,l)});break}
 }
}
function wake(){if(!AC){try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch{}
  AC=new(window.AudioContext||window.webkitAudioContext)({latencyHint:'interactive'});END=makeEnd(AC);BUS=makeBus(AC,END,true)}
 if(AC.state!=='running')AC.resume()}

/* ───────────── state ───────────── */
let sel=IX.fencing,bpm=92,swing=.59,playing=false,step=-1,bar=0,nextT=0,timer=0,queue=[],lastTouch=-1e9,quietBars=0;
const stepDur=()=>60/bpm/4;
// each run of the beat has its own way in, so stopping can close it on notes already queued and still ringing
function strand(){const a=AC.createGain(),b=AC.createGain();a.connect(BUS.inp);b.connect(BUS.send);return{...BUS,inp:a,send:b}}
function shut(r){const t=AC.currentTime;for(const g of[r.inp,r.send]){g.gain.setValueAtTime(1,t);g.gain.linearRampToValueAtTime(0,t+.04)}setTimeout(()=>{r.inp.disconnect();r.send.disconnect()},400)}
function schedule(){if(AC.state!=='running')return;
 while(nextT<AC.currentTime+.12){
  const sd=stepDur(),t=nextT+(step2%2?(swing-.5)*2*sd:0),hits=[];
  pat.forEach((p,i)=>{const h=p[step2];if(h&&h.m>>(bar%4)&1){const id=V[i].id,lay=id==='drums'&&h.v>.5?.007:id==='cansemi'?Math.random()*.003:Math.random()*.002;
   voice(RUN,id,t+lay,clamp(h.v*(.95+Math.random()*.1),0,1),sd,.5);hits.push(i)}});
  queue.push({t,s:step2,hits,bar});nextT+=sd;if(++step2>15){step2=0;bar++}}
}
let step2=0;
function play(on){wake();if(on===playing)return;playing=on;clearInterval(timer);queue=[];
 if(on){step2=0;bar=0;quietBars=0;nextT=AC.currentTime+.06;RUN=strand();schedule();timer=setInterval(schedule,25)}else{if(RUN)shut(RUN);RUN=null;step=-1;stripDirty=true;for(const s of steps3)s.dirty=true}
 el.play?.setAttribute('aria-label',on?'Stop':'Play');playKey.t=on?.5:0;kick()}
function hit(i,vel=1,byHand=true){
 if(byHand){wake();voice(BUS,V[i].id,AC.currentTime+.002,vel,stepDur());touch();select(i);live.textContent=V[i].name+'. '+V[i].line}
 bump(i,vel);if(i===sel)lcdHit(vel);kick()}
function touch(){lastTouch=performance.now();quietBars=0}
function select(i){if(sel===i)return;sel=i;stripDirty=true;lcdSelect();syncSteps();kick()}
function toggle(s,to){const p=pat[sel];const on=to===undefined?!p[s]:to;if(!!p[s]===on)return on;p[s]=on?{v:.85,m:15}:null;touch();stripDirty=true;syncSteps();steps3[s].push=1;kick();return on}

/* ───────────── LCD ───────────── */
let L=null; // {w,h,cw,ch,k,...}
const frames=new Map();
let lcdDirty=true,stripDirty=true,af={i:sel,f:ART[V[sel].id].rest,t:0,on:false},prevF=null,prevT=0,over=null,overT=0;
function frameCanvas(id,f){const key=id+f;if(frames.has(key))return frames.get(key);
 const c=cv(L.cw,L.ch),x=c.getContext('2d');artSpace(x);x.fillStyle=x.strokeStyle=COL.ink;ART[id].draw(x,f);if(frames.size>40)frames.delete(frames.keys().next().value);frames.set(key,c);return c}
function artSpace(x){const s=Math.min(L.artH/560,L.lw/1000)*L.k;x.setTransform(s,0,0,s,(L.lw*L.k-1000*s)/2,L.artY*L.k+(L.artH*L.k-560*s)/2)}
let ghost={id:null,c:null};
function ghostCanvas(id){if(ghost.id===id)return ghost.c;const c=cv(L.cw,L.ch),x=c.getContext('2d');x.globalAlpha=Math.min(.05,.32/ART[id].n);for(let f=0;f<ART[id].n;f++)x.drawImage(frameCanvas(id,f),0,0);ghost={id,c};return c}
function lcdInit(wu,hu,px,compact){const cw=Math.round(clamp(wu*px,500,1700)),lw=1000,k=cw/lw,lh=lw*hu/wu,ch=Math.round(lh*k);
 L={cw,ch,lw,lh,k,compact,ns:compact?82:66,ls:compact?46:33};
 const foot=compact?176:140;L.artY=compact?26:28;L.artH=lh-foot-L.artY;L.nameY=lh-(compact?88:70);L.lineY=lh-(compact?32:27);
 L.c=cv(cw,ch);L.x=L.c.getContext('2d');L.i=cv(cw,ch);L.ix=L.i.getContext('2d');L.b=cv(cw/5,ch/5);L.bx=L.b.getContext('2d');
 // reflector
 const bg=cv(cw,ch),b=bg.getContext('2d');let g=b.createLinearGradient(0,0,cw*.5,ch);g.addColorStop(0,'#f79a7b');g.addColorStop(.5,'#f2886a');g.addColorStop(1,'#e87656');b.fillStyle=g;b.fillRect(0,0,cw,ch);
 const im=b.getImageData(0,0,cw,ch),R=rng(2);for(let i=0;i<im.data.length;i+=4){const n=(R()-.5)*7;im.data[i]+=n;im.data[i+1]+=n;im.data[i+2]+=n}b.putImageData(im,0,0);L.bg=bg;
 const sh=cv(cw,ch),s=sh.getContext('2d');for(const[x0,y0,x1,y1,a,d]of[[0,0,0,1,.42,.05],[0,0,1,0,.3,.028],[0,1,0,0,.1,.03],[1,0,0,0,.12,.02]]){const e=d*cw;const q=s.createLinearGradient(x0*cw,y0*ch,x0*cw+(x1-x0)*e,y0*ch+(y1-y0)*e);q.addColorStop(0,`rgba(70,14,4,${a})`);q.addColorStop(.4,`rgba(70,14,4,${a*.35})`);q.addColorStop(1,'rgba(70,14,4,0)');s.fillStyle=q;s.fillRect(0,0,cw,ch)}L.sh=sh;
 frames.clear();ghost.id=null}
function lcdSelect(){prevF=null;af={i:sel,f:ART[V[sel].id].rest,t:0,on:false};lcdDirty=true}
function lcdHit(){const a=ART[V[sel].id];over=null;if(REDUCED){lcdDirty=true;return}
 if(a.spin){af.on=true;af.v=1;af.i=sel}else{af={i:sel,f:0,t:0,on:true};prevF=null}lcdDirty=true}
function lcdStep(dt,now){const a=ART[V[sel].id];if(af.on){
  if(a.spin){af.t+=dt*af.v*a.fps;af.v*=Math.exp(-dt/a.spin);const f=Math.floor(af.t+a.rest)%a.n;if(f!==af.f){setF(f,now)}if(af.v<.12)af.on=false}
  else{af.t+=dt*a.fps;const f=Math.min(a.n-1,Math.floor(af.t));if(af.t>=a.n){af.on=false;setF(a.rest,now)}else if(f!==af.f)setF(f,now)}}
 if(prevF!==null){lcdDirty=true;if(now-prevT>110)prevF=null}
 if(over&&now>overT){over=null;lcdDirty=true}
 if(over==='tempo'&&!REDUCED)lcdDirty=true}
function setF(f,now){if(f===af.f)return;prevF=af.f;prevT=now;af.f=f;lcdDirty=true}
function fit(x,s,size,max){x.font='500 '+size+'px '+LCDF;const w=x.measureText(s).width;if(w>max)x.font='500 '+Math.floor(size*max/w)+'px '+LCDF}
function lcdPaint(now){const{x,ix,bx,cw,ch,k}=L,v=V[sel];
 ix.setTransform(1,0,0,1,0,0);ix.clearRect(0,0,cw,ch);
 let nm=v.name,ln=v.line;
 if(over){artSpace(ix);ix.fillStyle=ix.strokeStyle=COL.ink;(over==='tempo'?drawTempo:drawSwing)(ix,now)}
 else{if(prevF!==null){ix.globalAlpha=clamp(1-(now-prevT)/110,0,1)*.45;ix.drawImage(frameCanvas(v.id,prevF),0,0);ix.globalAlpha=1}ix.drawImage(frameCanvas(v.id,af.f),0,0)}
 bx.clearRect(0,0,L.b.width,L.b.height);bx.drawImage(L.i,0,0,L.b.width,L.b.height);
 ix.setTransform(k,0,0,k,0,0);ix.fillStyle=COL.ink;ix.textBaseline='alphabetic';ix.textAlign='left';
 const mx=40;fit(ix,nm,L.ns,700);ix.fillText(nm,mx,L.nameY);fit(ix,ln,L.ls,L.compact?920:760);ix.fillText(ln,mx,L.lineY);
 ix.textAlign='right';ix.font='500 '+L.ns+'px '+LCDF;ix.fillText(Math.round(bpm),1000-mx,L.nameY);if(!L.compact){ix.font='500 '+L.ls+'px '+LCDF;ix.fillText('bpm',1000-mx,L.lineY)}
 x.globalAlpha=1;x.drawImage(L.bg,0,0);if(!over)x.drawImage(ghostCanvas(v.id),0,0);
 x.globalAlpha=.26;x.drawImage(L.b,6*k,8*k,cw,ch);x.globalAlpha=.95;x.drawImage(L.i,0,0);x.globalAlpha=1;x.drawImage(L.sh,0,0)}
function drawTempo(c,now){const a=REDUCED?.4:Math.sin(now/1000*bpm/60*Math.PI)*.52;
 c.save();c.translate(250,0);const body=poly([[-54,40],[54,40],[128,520],[-128,520]]);c.fill(body);cut(c,()=>{c.fill(poly([[-34,64],[34,64],[84,400],[-84,400]]))});
 for(let i=0;i<7;i++)line(c,5,[-14-i*2,110+i*36],[14+i*2,110+i*36]);
 c.translate(0,430);c.rotate(a);cut(c,()=>{c.lineWidth=26;c.beginPath();c.moveTo(0,0);c.lineTo(0,-400);c.stroke()});line(c,10,[0,0],[0,-410]);const wy=-mix(330,120,(bpm-60)/110);seg(c,poly([[-34,wy-26],[34,wy-26],[24,wy+26],[-24,wy+26]]),7);c.restore();
 c.font='500 330px '+LCDF;c.textAlign='left';c.textBaseline='alphabetic';c.fillText(Math.round(bpm),470,398)}
function drawSwing(c){const P=Math.round(swing*100),y=430;c.font='500 250px '+LCDF;c.textAlign='center';c.textBaseline='alphabetic';c.fillText(P+'%',500,290);
 line(c,8,[60,y+58],[940,y+58]);for(let i=0;i<4;i++){const x=90+i*220;c.fill(circ(x,y,30));line(c,8,[x,y+36],[x,y+58]);const u=x+220*swing;c.lineWidth=9;c.stroke(circ(u,y,25));line(c,8,[u,y+36],[u,y+58])}}

let S=null;
function stripInit(wu,hu,px,xs){const cw=Math.round(clamp(wu*px,600,2600)),ch=Math.round(hu*cw/wu),c=cv(cw,ch),bg=cv(cw,ch),b=bg.getContext('2d');
 const g=b.createLinearGradient(0,0,cw*.2,ch);g.addColorStop(0,'#f59676');g.addColorStop(1,'#ea7a5a');b.fillStyle=g;b.fillRect(0,0,cw,ch);
 const e=ch*.2,q=b.createLinearGradient(0,0,0,e);q.addColorStop(0,'rgba(70,14,4,.42)');q.addColorStop(.4,'rgba(70,14,4,.14)');q.addColorStop(1,'rgba(70,14,4,0)');
 S={c,x:c.getContext('2d'),cw,ch,bg,sh:q,e,xs:xs.map(v=>v*cw/wu),u:cw/wu}}
const ROWS=['wind','keww','perch','physics','fencing','abc','scratch','blunder','skiing','cansemi','drums','football'].map(q=>IX[q]);
function stripPaint(){const{x,cw,ch,xs,u}=S,p=ch*.1,rh=(ch-p*2)/12,w=(xs[1]-xs[0])*.74;x.drawImage(S.bg,0,0);
 if(step>=0){x.fillStyle='rgba(18,36,29,.17)';x.fillRect(xs[step]-w*.66,0,w*1.32,ch)}
 ROWS.forEach((i,r)=>{const y=p+r*rh;for(let s=0;s<16;s++){const h=pat[i][s],on=!!h,now=on&&s===step,me=i===sel;
  const hh=rh*(me?.92:.62),ww=on?w*mix(.42,1,h.v)*(now?1.12:1):w;const X=xs[s]-w/2,Y=y+(rh-hh)/2;
  if(on){x.fillStyle='rgba(70,14,4,.24)';x.beginPath();x.roundRect(X+u*.01,Y+u*.016,ww,hh,hh*.3);x.fill()}
  x.fillStyle=on?COL.ink:me?'rgba(18,36,29,.15)':'rgba(18,36,29,.065)';x.globalAlpha=on&&!me?.86:1;x.beginPath();x.roundRect(X,Y,ww,hh,hh*.3);x.fill();x.globalAlpha=1}});
 x.fillStyle=S.sh;x.fillRect(0,0,cw,S.e)}

/* ───────────── the machine ───────────── */
const canvas=document.getElementById('dm'),ui=document.getElementById('dmui'),live=document.getElementById('say');
const R3=new THREE.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'high-performance'});R3.setClearColor('#0d2a24',1);
R3.toneMapping=THREE.NeutralToneMapping;R3.toneMappingExposure=1;R3.shadowMap.enabled=true;R3.shadowMap.type=THREE.PCFSoftShadowMap;
const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(15,1,1,200);
const TILT=.095;
// studio: one large softbox up and to the left, a dim ceiling, a dark floor
{const e=new THREE.Scene();const box=(w,h,x,y,z,i,c='#fff')=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color:new THREE.Color(c).multiplyScalar(i),side:THREE.DoubleSide}));m.position.set(x,y,z);m.lookAt(0,0,0);e.add(m)};
 e.background=new THREE.Color(.16,.17,.17);box(9,6,-4.5,6.5,8,9,'#fff6ec');box(30,3,0,-13,5,.8,'#ffd9c8');box(3,14,14,2,5,1.1,'#dff3ff');
 const p=new THREE.PMREMGenerator(R3);scene.environment=p.fromScene(e,.03).texture;scene.environmentIntensity=.95;p.dispose()}
const key=new THREE.DirectionalLight('#fff3e6',2.6);key.castShadow=true;key.shadow.mapSize.set(innerWidth<700?2048:4096,innerWidth<700?2048:4096);key.shadow.radius=5;key.shadow.bias=-.0004;key.shadow.normalBias=.012;scene.add(key,key.target);
const glare=new THREE.PointLight('#fff0df',70,0,2);scene.add(glare);

// fine grain, tiled
function normalFrom(h,w,H,amp,wrap){const o=cv(w,H),x=o.getContext('2d'),im=x.createImageData(w,H),d=im.data;const at=(a,b)=>wrap?h[((b+H)%H)*w+(a+w)%w]:h[clamp(b,0,H-1)*w+clamp(a,0,w-1)];
 for(let j=0;j<H;j++)for(let i=0;i<w;i++){const dx=(at(i-1,j)-at(i+1,j))*amp,dy=(at(i,j+1)-at(i,j-1))*amp,l=1/Math.hypot(dx,dy,1),q=(j*w+i)*4;d[q]=(dx*l*.5+.5)*255;d[q+1]=(dy*l*.5+.5)*255;d[q+2]=(l*.5+.5)*255;d[q+3]=255}x.putImageData(im,0,0);return o}
const tex=(c,srgb)=>{const t=new THREE.CanvasTexture(c);if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=16;return t};
const grain=(()=>{const n=256,h=new Float32Array(n*n),R=rng(5);for(let i=0;i<h.length;i++)h[i]=R();const s=new Float32Array(n*n);for(let j=0;j<n;j++)for(let i=0;i<n;i++)s[j*n+i]=(h[j*n+i]*9+h[j*n+(i+1)%n]+h[((j+1)%n)*n+i]+h[j*n+(i+n-1)%n]+h[((j+n-1)%n)*n+i])/13;return normalFrom(s,n,n,1.1,true)})();
const rrShape=(w,h,r,cx=0,cy=0,S=THREE.Shape)=>{const s=new S(),x=cx-w/2,y=cy-h/2;r=Math.min(r,w/2,h/2);s.moveTo(x+r,y);s.lineTo(x+w-r,y);s.absarc(x+w-r,y+r,r,-Math.PI/2,0);s.lineTo(x+w,y+h-r);s.absarc(x+w-r,y+h-r,r,0,Math.PI/2);s.lineTo(x+r,y+h);s.absarc(x+r,y+h-r,r,Math.PI/2,Math.PI);s.lineTo(x,y+r);s.absarc(x+r,y+r,r,Math.PI,Math.PI*1.5);return s};
// smooth the bevels, keep the faces dead flat
function flatCaps(g,crease){const o=toCreasedNormals(g,crease),n=o.attributes.normal,p=o.attributes.position;for(const q of g.groups)if(q.materialIndex===0)for(let i=q.start;i<q.start+q.count;i+=3){const up=(p.getX(i+1)-p.getX(i))*(p.getY(i+2)-p.getY(i))-(p.getY(i+1)-p.getY(i))*(p.getX(i+2)-p.getX(i))>0?1:-1;for(let j=0;j<3;j++)n.setXYZ(i+j,0,0,up)}return o}
function slab(w,h,r,depth,bev,segs=6){const g=new THREE.ExtrudeGeometry(rrShape(w,h,r),{depth:depth-bev,bevelEnabled:true,bevelThickness:bev,bevelSize:bev,bevelOffset:-bev,bevelSegments:segs,curveSegments:10});return flatCaps(g,.6)}

let M=null,pads3=[],steps3=[],playKey={},knobs=[],keys3=[],el={},D=null,unitPx=100;

function layout(asp){
 const port=asp<.85,o={port,pads:[],steps:[],links:[]};
 if(!port){
  const W=clamp(9*asp*.985,12.2,17.6),H=9,m=.56,l=-W/2,t=H/2;Object.assign(o,{W,H,r:.42});
  o.name={x:l+m+.02,y:t-.9,s:.42};
  o.lcd={w:Math.min(6.9,W*.445),h:4.62};o.lcd.x=l+m+o.lcd.w/2;o.lcd.y=t-1.42-o.lcd.h/2;
  const px0=l+m+o.lcd.w+.5,pw=W/2-m-px0,cp=pw/4,rp=o.lcd.h/3+.02;
  for(let i=0;i<12;i++){const w=cp-.3,h=rp-.42;o.pads.push({x:px0+cp*(i%4+.5)+.03*(i%4-1.5),y:t-1.42-h/2-rp*(i/4|0),w,h})}
  const lw=[1.18,1.18,1.36];let x=W/2-m-.0;for(let i=2;i>=0;i--){o.links.unshift({x:x-lw[i]/2,y:t-.76,w:lw[i],h:.5});x-=lw[i]+.07}
  o.grille={x0:l+m+3.1,x1:x-.35,y:t-.76,rows:5};
  const sy=t-6.42,x0=l+m+4.02,sw=W/2-m-x0,pit=(sw-.36)/16;
  o.strip={x:x0+sw/2,y:sy-.42,w:sw,h:.92};
  for(let i=0;i<16;i++)o.steps.push({x:x0+pit*(i+.5)+.12*(i>>2),y:sy-1.5,w:pit-.07,h:.86});
  o.play={x:l+m+.64,y:sy-1.07,w:1.28,h:1.72};
  o.knobs=[{id:'tempo',x:l+m+2.07,y:sy-.93,r:.5,label:'Tempo'},{id:'swing',x:l+m+3.36,y:sy-.93,r:.31,label:'Swing'}];o.knobLabelY=sy-1.88;
  o.fs=.185;o.screws=[[l+.3,t-.3],[-l-.3,t-.3],[l+.3,-t+.3],[-l-.3,-t+.3]];o.screwR=.12;
 }else{
  const W=9,H=clamp(9/asp*1.0,14.6,20.4),m=.42,l=-W/2,t=H/2;Object.assign(o,{W,H,r:.55});
  o.name={x:l+m+.12,y:t-1.02,s:.5};const lw=[1.52,1.52,1.78];let x=W/2-m;for(let i=2;i>=0;i--){o.links.unshift({x:x-lw[i]/2,y:t-.86,w:lw[i],h:.8});x-=lw[i]+.07}
  const cw=W-m*2,free=H-14.55,lh=clamp(4.1+free*.27,4.0,5.5);
  o.lcd={x:0,w:cw,h:lh,y:t-1.6-lh/2};let y=t-1.6-lh-.3;
  o.strip={x:0,y:y-.45,w:cw,h:.9};y-=1.12;const pit=(cw-.12)/8,sh=clamp(.8+free*.03,.8,.98);
  for(let i=0;i<16;i++)o.steps.push({x:l+m+pit*(i%8+.5)+(i%8>3?.12:0),y:y-sh/2-(sh+.2)*(i>>3),w:pit-.11,h:sh});
  y-=sh*2+.2+.32;const bot=-t+.42+1.5,rp=(y-bot-.12)/3,cp=cw/4;
  for(let i=0;i<12;i++){const w=cp-.2,h=rp-.52;o.pads.push({x:l+m+cp*(i%4+.5),y:y-h/2-rp*(i/4|0),w,h})}
  o.play={x:l+m+1.55,y:-t+.42+.7,w:3.1,h:1.3};
  o.knobs=[{id:'tempo',x:1.05,y:-t+.42+.92,r:.54,label:'Tempo'},{id:'swing',x:3.2,y:-t+.42+.92,r:.42,label:'Swing'}];o.knobLabelY=null;
  o.fs=.275;o.screws=[[l+.3,t-.3],[-l-.3,t-.3],[l+.3,-t+.3],[-l-.3,-t+.3]];o.screwR=.12;
 }
 return o}

function printBody(px){const{W,H}=D,k=Math.min(px,4096/Math.max(W,H)),c=cv(W*k,H*k),x=c.getContext('2d'),m=cv(W*k,H*k),y=m.getContext('2d');
 const X=v=>(v+W/2)*k,Y=v=>(H/2-v)*k;
 x.fillStyle=COL.body;x.fillRect(0,0,c.width,c.height);y.fillStyle='rgb(0,112,240)';y.fillRect(0,0,c.width,c.height); // g rough, b metal
 // contact shade around everything that stands proud
 const shade=(o,r,a,dx,dy,b)=>{x.save();x.shadowColor=`rgba(1,22,14,${a})`;x.shadowBlur=b*k;x.shadowOffsetX=dx*k+1e4;x.shadowOffsetY=dy*k;x.fillStyle='#000';x.beginPath();x.roundRect(X(o.x-o.w/2)-1e4,Y(o.y+o.h/2),o.w*k,o.h*k,r*k);x.fill();x.restore()};
 D.pads.forEach(p=>{shade(p,.2,.6,.03,.05,.2);shade(p,.2,.34,.1,.16,.5)});D.steps.forEach(p=>shade(p,.1,.5,.02,.04,.14));D.links.forEach(p=>shade(p,.1,.45,.02,.04,.16));shade(D.play,.2,.6,.05,.08,.3);
 D.knobs.forEach(n=>{shade({x:n.x,y:n.y,w:n.r*2,h:n.r*2},n.r,.7,.08,.13,.35);shade({x:n.x,y:n.y,w:n.r*2,h:n.r*2},n.r,.4,.2,.32,.8)});
 const both=fn=>{x.fillStyle=x.strokeStyle=COL.print;fn(x);y.fillStyle=y.strokeStyle='rgb(0,150,0)';fn(y)};
 const text=(s,tx,ty,size,al='left',a=1,f=FONT)=>both(q=>{q.globalAlpha=q===x?a:1;q.font=`500 ${size*k}px ${f}`;q.textAlign=al;q.textBaseline='alphabetic';q.fillText(s,X(tx),Y(ty));q.globalAlpha=1});
 text('Leo Zhou',D.name.x,D.name.y,D.name.s);
 x.font=`500 ${D.fs*k}px ${FONT}`;const lab=D.fs*Math.min(1,(D.pads[0].w-(D.port?0:.3))/Math.max(...V.map(v=>x.measureText(v.pad).width/k)));
 D.pads.forEach((p,i)=>{const ty=p.y-p.h/2-(D.port?.31:.25),s=lab;
  if(D.port)text(V[i].pad,p.x,ty,s,'center');else{text(V[i].pad,p.x-p.w/2+.05,ty,s);text(V[i].key,p.x+p.w/2-.05,ty,D.fs,'right',.82)}});
 // sequencer: a rule under each beat
 if(!D.port)for(let b=0;b<4;b++){const a=D.steps[b*4],z=D.steps[b*4+3];text(b+1,a.x-a.w/2+.03,a.y-a.h/2-.26,D.fs);both(q=>{q.globalAlpha=q===x?.75:1;q.fillRect(X(a.x-a.w/2+.2),Y(a.y-a.h/2-.195),(z.x+z.w/2-a.x+a.w/2-.2)*k,.018*k);q.globalAlpha=1})}
 // knob scales
 D.knobs.forEach(n=>{both(q=>{q.lineCap='butt';for(let i=0;i<=20;i++){const a=(-225+i*13.5)*Math.PI/180,r0=n.r+.1,r1=r0+(i%5?.07:.13);if(n.r<.5&&i%2&&i%5)continue;q.lineWidth=(i%5?.014:.022)*k;q.globalAlpha=q===x?(i%5?.7:1):1;q.beginPath();q.moveTo(X(n.x)+Math.cos(a)*r0*k,Y(n.y)+Math.sin(a)*r0*k);q.lineTo(X(n.x)+Math.cos(a)*r1*k,Y(n.y)+Math.sin(a)*r1*k);q.stroke();q.globalAlpha=1}});
  if(D.port)text(n.label,n.x,-D.H/2+.4,.27,'center');else text(n.label,n.x,D.knobLabelY,D.fs,'center')});
 return[c,m]}

function markNormal(id,w,h,scale){const pw=420,ph=Math.round(pw*h/w),c=cv(pw,ph),x=c.getContext('2d');x.fillStyle=x.strokeStyle='#fff';const s=Math.min(pw,ph)*scale/100;x.setTransform(s,0,0,s,pw/2-50*s,ph/2-50*s);(MARK[id]||id)(x);
 const src=x.getImageData(0,0,pw,ph).data;let a=new Float32Array(pw*ph);for(let i=0;i<a.length;i++)a[i]=src[i*4+3]/255;
 for(let p=0;p<2;p++){const b=new Float32Array(a.length),r=2;for(let j=0;j<ph;j++)for(let i=0;i<pw;i++){let s=0,n=0;for(let q=-r;q<=r;q++){const u=clamp(i+q,0,pw-1);s+=a[j*pw+u];n++}b[j*pw+i]=s/n}const d=new Float32Array(a.length);for(let j=0;j<ph;j++)for(let i=0;i<pw;i++){let s=0,n=0;for(let q=-r;q<=r;q++){const u=clamp(j+q,0,ph-1);s+=b[u*pw+i];n++}d[j*pw+i]=s/n}a=d}
 const R=rng(9);const g=new Float32Array(a.length);for(let j=0;j<ph;j++)for(let i=0;i<pw;i++){const u=i/pw-.5,v=j/ph-.5;g[j*pw+i]=a[j*pw+i]*5+(u*u+v*v)*34*-1*-1+R()*.16}
 return[normalFrom(g,pw,ph,.55,false),c]}

const tint=(mk,a,b)=>{const c=cv(mk.width,mk.height),x=c.getContext('2d'),t=cv(mk.width,mk.height),y=t.getContext('2d');y.drawImage(mk,0,0);y.globalCompositeOperation='source-in';y.fillStyle=b;y.fillRect(0,0,t.width,t.height);x.fillStyle=a;x.fillRect(0,0,c.width,c.height);x.drawImage(t,0,0);return c};
const glowTex=(()=>{const c=cv(128,128),x=c.getContext('2d'),g=x.createRadialGradient(64,64,10,64,64,64);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.45,'rgba(255,255,255,.34)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,128,128);return tex(c)})();
const litTex=(()=>{const c=cv(128,128),x=c.getContext('2d'),g=x.createRadialGradient(64,64,4,64,64,82);g.addColorStop(0,'#fff');g.addColorStop(.55,'#b9b9b9');g.addColorStop(1,'#5a5a5a');x.fillStyle=g;x.fillRect(0,0,128,128);return tex(c,true)})();
function conic(n,base,hi,seed){const c=cv(512,512),x=c.getContext('2d'),g=x.createConicGradient(-2.2,256,256);const st=[[0,1],[.07,.55],[.16,.12],[.3,.3],[.42,.2],[.5,.85],[.58,.35],[.7,.08],[.84,.3],[.94,.6],[1,1]];const A=new THREE.Color(base),B=new THREE.Color(hi);st.forEach(([p,v])=>g.addColorStop(p,'#'+A.clone().lerp(B,v).getHexString()));x.fillStyle=g;x.fillRect(0,0,512,512);
 const R=rng(seed);for(let r=4;r<256;r+=1.1){x.strokeStyle=R()<.5?`rgba(255,255,255,${R()*.12})`:`rgba(0,0,0,${R()*.13})`;x.lineWidth=.9;x.beginPath();x.arc(256,256,r,0,TAU);x.stroke()}return tex(c,true)}

let part=null;
function build(){part=null;while(!buildOn());}
const buildOn=()=>{part||=steps_();if(!part.next().done)return false;part=null;return true};
function* steps_(){
 const W=innerWidth,H=VH(),dpr=Math.min(2,devicePixelRatio||1);R3.setPixelRatio(dpr);R3.setSize(W,H,false);cam.aspect=W/H;
 if(M){scene.remove(M);M.traverse(o=>{o.geometry?.dispose();for(const m of[o.material].flat())if(m){for(const k in m)if(m[k]?.isTexture&&m[k]!==glowTex&&m[k]!==litTex)m[k].dispose();m.dispose()}})}
 D=layout(W/H);M=new THREE.Group();scene.add(M);pads3=[];steps3=[];knobs=[];keys3=[];ui.replaceChildren();el={};
 // camera: fit the body to the window
 const place=d=>{cam.position.set(0,-Math.sin(TILT)*d,Math.cos(TILT)*d);cam.lookAt(0,0,0);cam.updateProjectionMatrix();cam.updateMatrixWorld()};
 let lo=5,hi=190;const pad=D.port?.985:.968;for(let i=0;i<30;i++){const d=(lo+hi)/2;place(d);let mx=0;for(const sx of[-1,1])for(const sy of[-1,1]){const p=new THREE.Vector3(sx*D.W/2,sy*D.H/2,0).project(cam);mx=Math.max(mx,Math.abs(p.x)/(1-(1-pad)*(D.port?1:H/W)),Math.abs(p.y)/pad)}mx>1?lo=d:hi=d}place(hi);
 {// centre vertically
  const a=new THREE.Vector3(0,D.H/2,0).project(cam).y,b=new THREE.Vector3(0,-D.H/2,0).project(cam).y;cam.setViewOffset(W,H,0,-(a+b)/4*H,W,H);cam.updateMatrixWorld()}
 const P=(x,y,z=0)=>{const p=new THREE.Vector3(x,y,z).project(cam);return[(p.x+1)/2*W,(1-p.y)/2*H]};
 unitPx=Math.hypot(P(1,0)[0]-P(0,0)[0],0);const px=unitPx*dpr*1.12;
 key.position.set(-7,9,13);const ext=Math.max(D.W,D.H)*.62;Object.assign(key.shadow.camera,{left:-ext,right:ext,top:ext,bottom:-ext,near:1,far:40});key.shadow.camera.updateProjectionMatrix();key.shadow.map?.dispose();key.shadow.map=null;
 glare.position.set(-D.W*.34,D.H*.42,7.5);glare.intensity=D.port?52:78;

 // surface underneath
 const gT=tex(grain);gT.wrapS=gT.wrapT=THREE.RepeatWrapping;gT.repeat.set(80*unitPx*dpr/256,80*unitPx*dpr/256);
 const desk=new THREE.Mesh(new THREE.PlaneGeometry(80,80),new THREE.MeshStandardMaterial({color:'#0d3a2d',roughness:.9,normalMap:gT,normalScale:new THREE.Vector2(.12,.12)}));desk.position.z=-1.0;desk.receiveShadow=true;M.add(desk);

 yield;
 // plate with real openings
 const sh=rrShape(D.W,D.H,D.r),GAP=.055;const hole=(o,r,g=GAP)=>sh.holes.push(rrShape(o.w+g*2,o.h+g*2,r+g,o.x,o.y,THREE.Path));
 hole(D.lcd,.16,.0);hole(D.strip,.1,.0);D.pads.forEach(p=>hole(p,.2));const span=(a,b)=>hole({x:(a.x-a.w/2+b.x+b.w/2)/2,y:a.y,w:b.x+b.w/2-a.x+a.w/2,h:a.h},.11,.045);for(let i=0;i<16;i+=4)span(D.steps[i],D.steps[i+3]);hole(D.play,.2);span(D.links[0],D.links[2]);
 const bev=.035,pg=new THREE.ExtrudeGeometry(sh,{depth:.9-bev,bevelEnabled:true,bevelThickness:bev,bevelSize:bev,bevelOffset:-bev,bevelSegments:3,curveSegments:14});pg.translate(0,0,-.9);
 yield;
 const[pc,pm]=printBody(px);yield;const map=tex(pc,true),mr=tex(pm),nt=tex(grain);for(const t of[map,mr]){t.repeat.set(1/D.W,1/D.H);t.offset.set(.5,.5)}nt.wrapS=nt.wrapT=THREE.RepeatWrapping;const gr=unitPx*dpr/256*1.0;nt.repeat.set(gr,gr);
 const top=new THREE.MeshPhysicalMaterial({map,metalnessMap:mr,roughnessMap:mr,metalness:1,roughness:1,normalMap:nt,normalScale:new THREE.Vector2(.03,.03)});moulded(top,unitPx*dpr);
 const edge=new THREE.MeshStandardMaterial({color:'#4fc497',metalness:1,roughness:.26});
 const plate=new THREE.Mesh(flatCaps(pg,.7),[top,edge]);plate.castShadow=plate.receiveShadow=true;M.add(plate);
 yield;
 const floor=new THREE.Mesh(new THREE.PlaneGeometry(D.W-.3,D.H-.3),new THREE.MeshStandardMaterial({color:'#04100b',roughness:1}));floor.position.z=-.5;M.add(floor);

 yield;
 // displays
 lcdInit(D.lcd.w,D.lcd.h,px,D.port);const xs=D.port?Array.from({length:16},(_,i)=>D.strip.w/16*(i+.5)):D.steps.map(s=>s.x-(D.strip.x-D.strip.w/2));stripInit(D.strip.w,D.strip.h,px,xs);
 const screen=(o,c)=>{const t=tex(c,true);t.minFilter=THREE.LinearMipmapLinearFilter;const m=new THREE.Mesh(new THREE.PlaneGeometry(o.w,o.h),new THREE.MeshBasicMaterial({map:t,toneMapped:false}));m.position.set(o.x,o.y,-.09);M.add(m);return t};
 L.t=screen(D.lcd,L.c);S.t=screen(D.strip,S.c);
 {const c=cv(512,340),x=c.getContext('2d'),g=x.createLinearGradient(0,0,330,250);g.addColorStop(0,'rgba(255,255,255,.17)');g.addColorStop(.62,'rgba(255,255,255,.05)');g.addColorStop(.625,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,512,340);
  const m=new THREE.Mesh(new THREE.PlaneGeometry(D.lcd.w,D.lcd.h),new THREE.MeshBasicMaterial({map:tex(c,true),transparent:true,toneMapped:false,depthWrite:false}));m.position.set(D.lcd.x,D.lcd.y,-.05);M.add(m);M.userData.glass=m}

 const button=(tag,label,o,z,cls)=>{const e=document.createElement(tag);if(tag==='button')e.type='button';if(cls!=='link')e.setAttribute('aria-label',label);else e.textContent=label;const q=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>P(o.x+a*o.w/2,o.y+b*o.h/2,z)),x0=Math.min(...q.map(v=>v[0])),x1=Math.max(...q.map(v=>v[0])),y0=Math.min(...q.map(v=>v[1])),y1=Math.max(...q.map(v=>v[1]));
  Object.assign(e.style,{left:x0+'px',top:y0+'px',width:x1-x0+'px',height:y1-y0+'px'});ui.append(e);return e};
 // name on the machine doubles as the page title; links are keys
 const capMat=(color,extra)=>new THREE.MeshPhysicalMaterial({color,roughness:.6,metalness:0,sheen:.35,sheenRoughness:.5,sheenColor:new THREE.Color(color==='#fff'||color==='#ffffff'?COL.pad:color).lerp(new THREE.Color('#fff'),.35),...extra});
 ['Résumé','Contact','Everything'].forEach((s,i)=>{const o=D.links[i],q=px*(D.port?4:1),c=cv(o.w*q,o.h*q),x=c.getContext('2d');x.fillStyle=COL.pad;x.fillRect(0,0,c.width,c.height);x.fillStyle=COL.print;x.font=`600 ${(D.port?.3:.2)*q}px ${FONT}`;x.textAlign='center';x.textBaseline='middle';x.fillText(s,c.width/2,c.height*.53);
  const t=tex(c,true);t.repeat.set(1/o.w,1/o.h);t.offset.set(.5,.5);const g=slab(o.w,o.h,.11,.4,.05,4),m=new THREE.Mesh(g,[capMat('#ffffff',{map:t}),capMat(COL.pad)]);m.position.set(o.x,o.y,-.28);m.castShadow=m.receiveShadow=true;M.add(m);
  const k={m,z0:-.28,z:0,t:0,v:0,depth:.09};keys3.push(k);const e=button('a',s,o,.12,'link');e.href='#';e.addEventListener('click',q=>{q.preventDefault();k.v=-1.6;kick();onLink(s)});e.draggable=false});

 // pads
 for(let i=0;i<V.length;i++){yield;const v=V[i],o=D.pads[i],[nm,mk]=markNormal(v.id,o.w,o.h,.8),t=tex(nm),cc=tint(mk,COL.pad,'#1d5141'),ct=tex(cc,true),et=tex(tint(mk,'#000','#fff'));et.repeat.set(1/o.w,1/o.h);et.offset.set(.5,.5);ct.repeat.set(1/o.w,1/o.h);ct.offset.set(.5,.5);t.repeat.set(1/o.w,1/o.h);t.offset.set(.5,.5);
  const m=new THREE.Mesh(slab(o.w,o.h,.2,.62,.1,7),[capMat('#fff',{map:ct,emissive:new THREE.Color('#ff5a36'),emissiveMap:et,emissiveIntensity:0,normalMap:t,normalScale:new THREE.Vector2(1.25,1.25)}),capMat(COL.pad)]);m.position.set(o.x,o.y,-.4);m.castShadow=m.receiveShadow=true;M.add(m);
  const lamp=new THREE.Mesh(new THREE.PlaneGeometry(o.w+.2,o.h+.2),new THREE.MeshBasicMaterial({color:'#000',toneMapped:false}));lamp.position.set(o.x,o.y,-.34);M.add(lamp);
  const spill=new THREE.Mesh(new THREE.PlaneGeometry(o.w+.9,o.h+.9),new THREE.MeshBasicMaterial({color:COL.coral,map:glowTex,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false}));spill.position.set(o.x,o.y,.004);M.add(spill);
  pads3.push({m,lamp,spill,z0:-.4,z:0,v:0,t:0,depth:.15,glow:i===sel?.6:0,flash:0,held:false});
  const e=button('button',v.name,o,.2);e.dataset.pad=i;
  e.addEventListener('pointerdown',q=>{if(q.button)return;q.preventDefault();e.focus({preventScroll:true});pads3[i].held=true;hit(i,1)});
  const up=()=>{pads3[i].held=false;if(AC&&AC.state!=='running')AC.resume();kick()};e.addEventListener('pointerup',up);e.addEventListener('pointercancel',up);e.addEventListener('lostpointercapture',up);
  e.addEventListener('click',q=>{if(!q.detail)hit(i,1)})}

 yield;
 // steps
 let paint=null;
 D.steps.forEach((o,i)=>{const beat=(i>>2)%2,mt=capMat(beat?'#17503f':'#123f32',{emissive:new THREE.Color('#ff5a36'),emissiveIntensity:0,emissiveMap:litTex.clone(),roughness:.5});mt.emissiveMap.repeat.set(1/o.w,1/o.h);mt.emissiveMap.offset.set(.5,.5);mt.emissiveMap.needsUpdate=true;
  const m=new THREE.Mesh(slab(o.w,o.h,.11,.5,.07,5),mt);m.position.set(o.x,o.y,-.36);m.castShadow=m.receiveShadow=true;M.add(m);
  const spill=new THREE.Mesh(new THREE.PlaneGeometry(o.w+.6,o.h+.6),new THREE.MeshBasicMaterial({color:'#ff6a45',map:glowTex,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false}));spill.position.set(o.x,o.y,.006);M.add(spill);
  steps3.push({m,mt,spill,z0:-.36,z:0,v:0,t:0,depth:.1,lit:0,off:mt.color.clone(),on:new THREE.Color('#c23a20')});
  const e=button('button','Step '+(i+1),o,.12);el['s'+i]=e;
  e.addEventListener('pointerdown',q=>{if(q.button)return;q.preventDefault();e.releasePointerCapture?.(q.pointerId);wake();const on=toggle(i);paint={on,id:q.pointerId};if(on&&!playing)voice(BUS,V[sel].id,AC.currentTime+.002,.8,stepDur())});
  e.dataset.step=i;e.addEventListener('click',q=>{if(!q.detail){wake();toggle(i)}})});
 onStepMove=q=>{if(!paint||q.pointerId!==paint.id)return;const s=document.elementFromPoint(q.clientX,q.clientY)?.dataset?.step;if(s!==undefined)toggle(+s,paint.on)};
 onStepUp=()=>{paint=null};

 yield;
 // play
 {const o=D.play,[nm,mk]=markNormal(x=>{const s=D.port?.9:1;x.save();x.translate(50,50);x.scale(s,s);x.beginPath();x.moveTo(-38,-22);x.lineTo(-2,0);x.lineTo(-38,22);x.closePath();x.lineJoin='round';x.lineWidth=5;x.fill();x.stroke();x.fill(rr(12,-19,34,38,3));x.restore()},o.w,o.h,.72);
  const c=tint(mk,'#e8573a','#5a1609');
  const t=tex(nm),q=tex(c,true);for(const z of[t,q]){z.repeat.set(1/o.w,1/o.h);z.offset.set(.5,.5)}
  const m=new THREE.Mesh(slab(o.w,o.h,.2,.62,.1,7),[capMat('#fff',{map:q,normalMap:t}),capMat('#e8573a')]);m.position.set(o.x,o.y,-.4);m.castShadow=m.receiveShadow=true;M.add(m);
  playKey={m,z0:-.4,z:0,v:0,t:playing?.5:0,depth:.17};const e=el.play=button('button',playing?'Stop':'Play',o,.2);e.addEventListener('pointerdown',q=>{if(q.button)return;q.preventDefault();e.focus({preventScroll:true});play(!playing)});e.addEventListener('pointerup',()=>AC&&AC.state!=='running'&&AC.resume());e.addEventListener('click',q=>{if(!q.detail)play(!playing)})}

 yield;
 // knobs
 D.knobs.forEach(n=>{const g=new THREE.Group();g.position.set(n.x,n.y,0);M.add(g);const turn=new THREE.Group();g.add(turn);const hgt=n.r*.95+.12;
  const metal=new THREE.MeshStandardMaterial({color:'#d8dcd8',metalness:1,roughness:.3});
  // skirt, knurled wall, chamfer
  const teeth=Math.round(n.r*110),N=teeth*4,pos=[],idx=[],prof=[[n.r*1.0,0],[n.r*1.0,.05],[n.r*.93,.08],[n.r*.925,.12],[n.r*.905,hgt-.05],[n.r*.87,hgt-.01],[n.r*.80,hgt]];
  prof.forEach(([r,z],j)=>{for(let i=0;i<=N;i++){const a=i/N*TAU,kn=j>=3&&j<=4?[0,1,1,0][i%4]*-.045*n.r:j===5?[0,1,1,0][i%4]*-.018*n.r:0;pos.push(Math.cos(a)*(r+kn),Math.sin(a)*(r+kn),z)}});
  for(let j=0;j<prof.length-1;j++)for(let i=0;i<N;i++){const a=j*(N+1)+i,b=a+N+1;idx.push(a,a+1,b+1,a,b+1,b)}
  const kg=new THREE.BufferGeometry();kg.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));kg.setIndex(idx);const wall=new THREE.Mesh(toCreasedNormals(kg,.35),metal);wall.castShadow=wall.receiveShadow=true;turn.add(wall);
  const cap=new THREE.Mesh(new THREE.CircleGeometry(n.r*.805,72),new THREE.MeshBasicMaterial({map:conic(0,'#7d8884','#fbfcf8',n.r*100|0)}));cap.position.z=hgt;g.add(cap);
  if(n.id==='tempo'){skin=new THREE.Mesh(new THREE.CircleGeometry(n.r*.775,96),new THREE.MeshBasicMaterial({color:'#f1e4cf',toneMapped:false,transparent:true,opacity:0}));skin.position.z=hgt+.03;skin.visible=false;g.add(skin);D.cap={x:n.x,y:n.y,z:hgt,r:n.r*.805}}
  const ring=new THREE.Mesh(new THREE.RingGeometry(n.r*.775,n.r*.805,72),new THREE.MeshBasicMaterial({color:'#5e6a65'}));ring.position.z=hgt+.001;g.add(ring);
  const mark=new THREE.Mesh(slab(n.r*.1,n.r*.42,n.r*.05,.02,.006,2),new THREE.MeshStandardMaterial({color:'#e24a2c',roughness:.5}));mark.position.set(0,n.r*.53,hgt);turn.add(mark);
  const get=()=>n.id==='tempo'?(bpm-60)/110:(swing-.5)/.2,set=v=>{v=clamp(v,0,1);if(n.id==='tempo')bpm=60+Math.round(v*110);else swing=.5+Math.round(v*20)/100;K.want=v;touch();over=n.id;overT=performance.now()+1100;lcdDirty=true;aria();kick()};
  const e=button('div',n.label,{x:n.x,y:n.y,w:n.r*2.15,h:n.r*2.15},hgt*.6);e.setAttribute('role','slider');e.tabIndex=0;const K={turn,get,want:get(),cur:get(),e};knobs.push(K);
  const aria=()=>{e.setAttribute('aria-valuemin',n.id==='tempo'?60:50);e.setAttribute('aria-valuemax',n.id==='tempo'?170:70);e.setAttribute('aria-valuenow',n.id==='tempo'?bpm:Math.round(swing*100));e.setAttribute('aria-valuetext',n.id==='tempo'?bpm+' beats per minute':Math.round(swing*100)+'%')};aria();
  let dr=null;e.addEventListener('pointerdown',q=>{q.preventDefault();e.focus({preventScroll:true});try{e.setPointerCapture(q.pointerId)}catch{}const b=e.getBoundingClientRect();dr={cx:b.left+b.width/2,cy:b.top+b.height/2,x:q.clientX,y:q.clientY,v:get(),R:b.width/2}});
  e.addEventListener('pointermove',q=>{if(!dr)return;const ax=dr.x-dr.cx,ay=dr.y-dr.cy,bx=q.clientX-dr.cx,by=q.clientY-dr.cy;let d;
   if(Math.hypot(ax,ay)>dr.R*.42&&Math.hypot(bx,by)>dr.R*.3){d=Math.atan2(by,bx)-Math.atan2(ay,ax);if(d>Math.PI)d-=TAU;if(d<-Math.PI)d+=TAU;d/=(270*Math.PI/180)}else d=((q.clientX-dr.x)-(q.clientY-dr.y))/220;
   dr.x=q.clientX;dr.y=q.clientY;dr.v=clamp(dr.v+d,0,1);set(dr.v)});
  const end=()=>dr=null;e.addEventListener('pointerup',end);e.addEventListener('pointercancel',end);
  e.addEventListener('wheel',q=>{q.preventDefault();set(get()-Math.sign(q.deltaY)*(n.id==='tempo'?1/110:1/20))},{passive:false});
  e.addEventListener('keydown',q=>{const s=n.id==='tempo'?1/110:1/20,d={ArrowUp:s,ArrowRight:s,ArrowDown:-s,ArrowLeft:-s,PageUp:s*10,PageDown:-s*10,Home:-1,End:1}[q.key];if(d){q.preventDefault();set(get()+d)}})});

 yield;
 // screws
 const sm=new THREE.MeshBasicMaterial({map:(()=>{const t=conic(0,'#5d6a65','#eef2ee',3),c=t.image,x=c.getContext('2d');x.save();x.translate(256,256);x.rotate(.5);x.beginPath();for(let i=0;i<6;i++){const a=i*TAU/6;x.lineTo(Math.cos(a)*118,Math.sin(a)*118)}x.closePath();const g=x.createLinearGradient(-80,-80,80,80);g.addColorStop(0,'#050b08');g.addColorStop(1,'#33403b');x.fillStyle=g;x.fill();x.lineWidth=8;x.strokeStyle='rgba(255,255,255,.35)';x.stroke();x.restore();x.lineWidth=22;x.strokeStyle='rgba(8,24,17,.75)';x.beginPath();x.arc(256,256,246,0,TAU);x.stroke();t.needsUpdate=true;return t})()});
 D.screws.forEach(([x,y],i)=>{const m=new THREE.Mesh(new THREE.CircleGeometry(D.screwR,160),sm);m.position.set(x,y,.006);m.rotation.z=i*.9;M.add(m)});
 mouth();if(D.port)reach();lcdDirty=stripDirty=true;syncSteps(true);kick();
}
// on a phone the keys are smaller than a fingertip: each one's touch area grows to 44 px into the gaps, never onto a neighbour's key
function reach(T=44){
 const q=s=>[...ui.querySelectorAll(s)].map(e=>{const n=k=>parseFloat(e.style[k]);return{e,l:n('left'),t:n('top'),r:n('left')+n('width'),b:n('top')+n('height')}});
 const put=(o,l,t,r,b)=>Object.assign(o.e.style,{left:l+'px',top:t+'px',width:r-l+'px',height:b-t+'px'});
 // one row, lower and upper limits, and the gap the edges are counted from
 const row=(a,lo,hi,c)=>{const n=a.length,x=[];x[c]=(a[c-1].r+a[c].l)/2;for(let i=c-1;i>0;i--)x[i]=clamp(x[i+1]-T,a[i-1].r,a[i].l);for(let i=c+1;i<n;i++)x[i]=clamp(x[i-1]+T,a[i-1].r,a[i].l);
  x[0]=Math.max(2,Math.min(a[0].l,x[1]-T));x[n]=Math.min(innerWidth-2,Math.max(a[n-1].r,x[n-1]+T));
  a.forEach((o,i)=>{const g=Math.max(0,T-o.b+o.t)/2;let t=o.t-g,b=o.b+g;if(t<lo){b+=lo-t;t=lo}if(b>hi){t=Math.max(lo,t-b+hi);b=hi}put(o,x[i],t,x[i+1],b)})};
 const L=q('a'),S=q('[data-step]'),P=q('[data-pad]'),mid=(S[0].b+S[8].t)/2;
 row(L,2,S[0].t,1);row(S.slice(0,8),L[0].b,mid,4);const low=(S[8].b+P[0].t)/2;row(S.slice(8),mid,low,4);
 for(let j=0;j<3;j++)for(let i=0;i<4;i++){const o=P[j*4+i],up=j?(P[j*4+i-4].b+o.t)/2:low,dn=((j<2?P[j*4+i+4].t:Math.min(...q('[role=slider]').map(k=>k.t),parseFloat(el.play.style.top)))+o.b)/2,g=Math.max(0,T-o.b+o.t)/2;o.up=Math.max(up,o.t-g);o.dn=Math.min(dn,o.b+g)}
 P.forEach(o=>put(o,o.l,o.up,o.r,o.dn));
 for(const o of q('[role=slider]')){const g=Math.max(0,T-o.r+o.l)/2;put(o,o.l-g,o.t-g,o.r+g,o.b+g)}}
let onStepMove=()=>{},onStepUp=()=>{};
addEventListener('pointermove',q=>{onStepMove(q);if(q.pointerType==='mouse'&&!REDUCED){lightX=(q.clientX/innerWidth-.5);lightY=(q.clientY/innerHeight-.5);kick()}});addEventListener('pointerup',()=>{onStepUp();if(AC&&AC.state!=='running')AC.resume()});addEventListener('pointercancel',()=>onStepUp());
let lightX=0,lightY=0,lx=0,ly=0;
function syncSteps(now){steps3.forEach((s,i)=>{el['s'+i]?.setAttribute('aria-pressed',!!pat[sel][i])})}
function bump(i,vel){const p=pads3[i];p.v-=2.2+vel*3.2;p.flash=Math.max(p.flash,.35+vel*.65)}

/* ───────────── loop: draws only while something moves ───────────── */
let raf=0,last=0;const kick=()=>{if(active&&!raf){last=performance.now();raf=requestAnimationFrame(tick)}};
function spring(k,dt,target,pow=900,damp=34){let busy=false;for(let i=0;i<2;i++){const h=dt/2;k.v+=((target-k.z)*pow-k.v*damp)*h;k.z+=k.v*h;if(k.z<-k.depth){k.z=-k.depth;if(k.v<0)k.v=0}}if(Math.abs(k.v)>.002||Math.abs(k.z-target)>.0006)busy=true;else{k.z=target;k.v=0}k.m.position.z=k.z0+k.z;return busy}
const lampC=new THREE.Color('#ff6844'),tmp=new THREE.Color();
function tick(now){raf=-1;const dt=clamp((now-last)/1000,.001,.033);last=now;let busy=playing;
 if(playing&&AC){const t=AC.currentTime-(AC.outputLatency||0);while(queue.length&&queue[0].t<=t){const q=queue.shift();step=q.s;stripDirty=true;q.hits.forEach(i=>hit(i,pat[i][q.s]?.v??.6,false));
   if(q.s===0&&q.bar&&performance.now()-lastTouch>9000&&++quietBars%2===0){const o=TOUR[(TOUR.indexOf(sel)+1)%TOUR.length];select(o);if(pat[o][0])lcdHit()}}}
 pads3.forEach((p,i)=>{busy=spring(p,dt,p.held?-.11:0)||busy;const g=i===sel?.62:0;p.glow+=(g-p.glow)*Math.min(1,dt*18);p.flash*=Math.exp(-dt*9);if(p.flash<.004)p.flash=0;if(p.flash||Math.abs(g-p.glow)>.004)busy=true;const b=Math.min(1.25,p.glow+p.flash*.9);p.lamp.material.color.copy(lampC).multiplyScalar(b*1.15);p.spill.material.opacity=b*.16;p.m.material[0].emissiveIntensity=b*1.25});
 steps3.forEach((s,i)=>{if(s.push){s.v-=4;s.push=0}busy=spring(s,dt,0)||busy;const on=!!pat[sel][i],cur=i===step,w=cur?(on?2.6:.95):on?1:0;const d=w-s.lit;s.lit+=d*Math.min(1,dt*(d>0?60:13));if(Math.abs(d)>.01)busy=true;else s.lit=w;
  s.mt.emissiveIntensity=s.lit*.62;s.mt.color.lerpColors(s.off,s.on,Math.min(1,s.lit));s.spill.material.opacity=Math.min(.5,s.lit*.17)});
 if(playKey.m)busy=spring(playKey,dt,playKey.t?-.1:0)||busy;keys3.forEach(k=>{busy=spring(k,dt,0)||busy});
 knobs.forEach(k=>{k.want=k.get();k.cur+=(k.want-k.cur)*Math.min(1,dt*26);if(Math.abs(k.want-k.cur)>.0005)busy=true;k.turn.rotation.z=(135-k.cur*270)*Math.PI/180});
 lx+=(lightX-lx)*Math.min(1,dt*6);ly+=(lightY-ly)*Math.min(1,dt*6);if(Math.abs(lightX-lx)+Math.abs(lightY-ly)>.002)busy=true;glare.position.set(-D.W*.34+lx*D.W*.5,D.H*.42-ly*D.H*.4,7.5);if(M.userData.glass)M.userData.glass.material.map.offset.set(-lx*.05,0);
 lcdStep(dt,now);if(af.on||over||prevF!==null)busy=true;
 if(lcdDirty){lcdPaint(now);L.t.needsUpdate=true;lcdDirty=false}if(stripDirty){stripPaint();S.t.needsUpdate=true;stripDirty=false}
 R3.render(scene,cam);raf=busy&&active?requestAnimationFrame(tick):0}
const TOUR=['fencing','blunder','wind','drums','abc','cansemi','skiing','keww','perch','football','scratch','physics'].map(q=>IX[q]);

const away=e=>!active||!!e.target.closest?.('#all,#next,#stops');
addEventListener('keydown',e=>{if(away(e))return;if(e.metaKey||e.ctrlKey||e.altKey)return;if(e.code==='Space'){e.preventDefault();if(!e.repeat)play(!playing);return}
 const i=V.findIndex(v=>'Key'+v.key===e.code);if(i>=0&&!e.repeat){pads3[i].held=true;hit(i,1)}});
addEventListener('keyup',e=>{if(!active)return;if(e.code==='Space'&&!away(e))e.preventDefault();const i=V.findIndex(v=>'Key'+v.key===e.code);if(i>=0){pads3[i].held=false;kick()}});
addEventListener('blur',()=>{pads3.forEach(p=>p.held=false);kick()});
document.addEventListener('visibilitychange',()=>{if(!AC)return;document.hidden?AC.suspend():playing&&AC.resume()});
addEventListener('pointerdown',()=>ui.classList.add('mouse'),true);addEventListener('keydown',()=>ui.classList.remove('mouse'),true);
document.addEventListener('contextmenu',e=>{if(e.target.closest('#dmui'))e.preventDefault()});
let rz=0;addEventListener('resize',()=>{clearTimeout(rz);rz=setTimeout(()=>{if(active)build();else{stale=true;part=null}},80)});
if(!document.fonts.check('500 40px Outfit'))document.fonts.load('500 40px Outfit').then(()=>{if(active)build();else stale=true}).catch(()=>{});


// still states for checking: ?s=<id>, ?s=play, ?s=tempo, ?s=swing

/* the trip: a lens. It starts on the tempo knob, where the snare head was, and leaves through a hole: one of the speaker's, or a screw socket on a tall screen */
let stale=true,skin=null,maw=null,lens={z:1,at:'knob',roll:0};
function holeAt(){const g=D.grille;if(g)return{x:g.x0+.125*Math.round(Math.floor((g.x1-g.x0)/.125)/2),y:g.y,r:.034,n:0,a:0};const[x,y]=D.screws[1];return{x,y,r:D.screwR*118/256,n:6,a:.9-.5}}
// the plate up close. The speaker's holes and the case's grain are worked out in the plate's own material, at the size they are seen, so they take the same light as the rest and stay sharp however near the camera is
const PITCH=[.125,.108],LIP=.17,uPx={value:.005};let pxAt1=.005;
const GRID=g=>{const n=Math.floor((g.x1-g.x0)/PITCH[0]),i=Math.round(n/2);return`
 vec2 cell(vec2 p){float r=clamp(floor(p.y/.108+.5),-2.,2.),o=.5*mod(abs(r),2.);return vec2((clamp(floor(p.x/.125-o+.5),${(-i).toFixed(1)},${(n-1-i).toFixed(1)})+o)*.125,r*.108);}`};
function moulded(m,res){const o=holeAt(),g=D.grille;pxAt1=1/res;uPx.value=pxAt1;m.onBeforeCompile=s=>{s.uniforms.uPx=uPx;s.uniforms.uO={value:new THREE.Vector2(o.x,o.y)};
 s.vertexShader='uniform vec2 uO;varying vec2 vG;varying vec3 vT,vB;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvG=position.xy-uO;vT=normalize(normalMatrix*vec3(1.,0.,0.));vB=normalize(normalMatrix*vec3(0.,1.,0.));');
 s.fragmentShader=`uniform float uPx;varying vec2 vG;varying vec3 vT,vB;float hM=0.,hL=0.;vec2 hQ=vec2(0.);
 float gH(ivec2 c,int k){uint n=uint(c.x)*1597334677u^uint(c.y)*3812015801u^uint(k)*2798796415u;n=(n^(n>>15u))*2246822519u;n^=n>>13u;return float(n&65535u)/65535.;}
 vec2 gD(vec2 p,int k){vec2 c=floor(p),f=p-c,u=f*f*(3.-2.*f),d=6.*f*(1.-f);ivec2 i=ivec2(c);float a=gH(i,k),b=gH(i+ivec2(1,0),k),e=gH(i+ivec2(0,1),k),g=gH(i+ivec2(1,1),k);
  return d*vec2(mix(b-a,g-e,u.y),mix(e-a,g-b,u.x));}
 // the same tooth at every distance: four sizes of grain, the finest about five pixels across
 vec2 tooth(vec2 p){float l=log2(.012/(uPx*4.5)),n=floor(l),f=l-n;vec2 s=vec2(0.);for(int j=0;j<4;j++){float k=n-2.+float(j),w=j==0?1.-f:j==3?f:1.;mat2 r=mat2(.8,.6,-.6,.8);vec2 q=p*exp2(k)/.012;s+=w*(j==3||j==2?1.:.62)*(gD(q,int(k))+.6*(gD(r*q*1.7,int(k)+40)*r));}return s;}
 ${g?GRID(g):''}
 `+s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
 ${g?`{hQ=vG-cell(vG);float r=length(hQ),w=uPx*.8,lip=max(.034*${LIP},uPx*2.4);hM=1.-smoothstep(-w,w,r-.034);hL=clamp((.034+lip-r)/lip,0.,1.);}`:''}`)
 .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n roughnessFactor=mix(roughnessFactor,.34,smoothstep(0.,.3,hL));')
 .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
 {float near=smoothstep(.0016,.0005,uPx);vec2 t=near>0.?tooth(vG)*near*.026*(1.-.75*smoothstep(0.,.2,hL)):vec2(0.);
  float th=.40*mix(.55,1.,smoothstep(.0085,.005,uPx))*smoothstep(0.,.15,hL)+.9*smoothstep(.7,1.,hL)*smoothstep(.003,.0012,uPx);vec2 d=-hQ/max(length(hQ),1e-6);
  normal=normalize(mix(normal,normalize(vNormal),near)-vT*t.x-vB*t.y);normal=normalize(normal*cos(th)+(vT*d.x+vB*d.y)*sin(th));}`)
 .replace('#include <opaque_fragment>','outgoingLight=mix(outgoingLight,vec3(.0012,.006,.004)+vec3(.004,.022,.015)*smoothstep(.2,1.,dot(hQ,vec2(.62,-.78))/.034),hM);\n#include <opaque_fragment>');};
 m.customProgramCacheKey=()=>'moulded'+(g?GRID(g):'')}
// inside the holes: the wall and what is behind it, in true perspective. uZ is how near we are, uTh how deep the holes are
function mouth(){const o=holeAt(),g=D.grille;maw={o,u:{uZ:{value:1},uTh:{value:0},uR:{value:o.r},uN:{value:o.n},uA:{value:o.a},uOn:{value:0},uLit:{value:0}}};
 const V_='varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',F_=`varying vec2 p;uniform float uZ,uTh,uR,uN,uA,uOn,uLit;
 ${g?GRID(g):'vec2 cell(vec2 p){return vec2(0.);}'}
 float rim(vec2 q){if(uN<1.)return length(q)/uR;float a=atan(q.y,q.x)-uA,k=6.2831853/uN;a=mod(a,k)-k*.5;return length(q)*cos(a)/(uR*cos(k*.5));}
 float inside(float d){float w=max(fwidth(d),1e-6)*.75;return 1.-smoothstep(-w,w,d);}
 float beyond(vec2 c){return dot(c,c)<1e-6?1.:smoothstep(5.,26.,uZ);}`;
 const add=(w,h,order,frag,more)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.ShaderMaterial({uniforms:maw.u,vertexShader:V_,fragmentShader:F_+frag,transparent:true,depthWrite:false,depthTest:false,toneMapped:false,...more}));m.position.set(o.x,o.y,0);m.renderOrder=order;m.visible=false;M.add(m);return m};
 const w=g?2.4:o.r*3.2,h=g?.62:o.r*3.2;
 maw.m=[add(w,h,21,`
  void main(){vec2 c=cell(p),q=p-c;float r=rim(q),d=inside(r-1.),k=uTh*uZ+1e-5,s;
   if(uN<1.){float a=k*k*dot(p,p)+1e-12,b=k*dot(q,p),e=dot(q,q)-uR*uR;s=(sqrt(max(b*b-a*e,0.))-b)/a;}else s=(1./max(r,1e-4)-1.)/k;s=clamp(s,0.,1.);
   vec2 o=p*(1.+k)-c;float open=inside(rim(o)-1.);vec2 n=normalize(q+k*s*p+1e-7);
   float li=max(dot(n,vec2(.62,-.78)),0.),lo=max(dot(n,vec2(-.62,.78)),0.);
   vec3 w=vec3(.012,.055,.040)+vec3(.085,.42,.30)*(.14+1.25*li*li)*exp(-s*1.9);w*=1.-.55*lo*exp(-s*1.5);w*=.95+.05*sin(s*110.);w+=vec3(.03,.07,.05)*smoothstep(.7,1.,s)*(1.-.5*li);w+=vec3(.62,.80,.62)*uLit*pow(s,2.2)*.4;
   w*=smoothstep(1.,.965,r)*.35+.65;
   float on=beyond(c);w=mix(w*.5,w,on);vec3 v=mix(w,mix(vec3(.004,.016,.012),vec3(.42,.62,.50),uLit*step(dot(c,c),1e-6)),open);gl_FragColor=vec4(v,d*uOn);}`),
 add(w,h,22,`
  void main(){vec2 c=cell(p);float k=uTh*uZ,open=inside(rim(p*(1.+k)-c)-1.)*inside(rim(p-c)-1.);gl_FragColor=vec4(0.,0.,0.,open*uOn*(1.-uLit*.7)*beyond(c));}`,{blending:THREE.CustomBlending,blendSrc:THREE.ZeroFactor,blendDst:THREE.OneMinusSrcAlphaFactor})];
}
// where a place on the machine sits on the canvas at rest, and how big it is there
function spot(at){const o=at==='knob'?D.cap:{...holeAt(),z:0},p=new THREE.Vector3;cam.clearViewOffset();cam.updateMatrixWorld();M.updateMatrixWorld(true);
 const to=(x,y)=>{p.set(x,y,o.z);M.localToWorld(p);p.project(cam);return[(p.x*.5+.5)*innerWidth,(.5-p.y*.5)*VH()]},a=to(o.x,o.y),b=to(o.x+o.r,o.y);return{x:a[0],y:a[1],r:Math.hypot(b[0]-a[0],b[1]-a[1])}}
const cl1=v=>clamp(v,0,1),sm=v=>{v=cl1(v);return v*v*(3-2*v)},R2=new THREE.Matrix4();
function lensSet(){const W=innerWidth,H=VH(),el=R3.domElement,z=lens.z;if(!lens.p||z<=1){cam.clearViewOffset();el.style.transform='';return}
 // the canvas stops above the footer; while travelling it stretches over it and the lens widens to match
 const lz=Math.log(z),h=mix(H,innerHeight,sm(lz/.7)),{x,y}=lens.p,g=1-sm(lz/Math.log(lens.near)),sx=(x-W/2)*g,sy=(y-H/2)*g,cx=x-sx/z,cy=y-sy/z;
 el.style.transform=`scaleY(${h/H})`;cam.setViewOffset(W,H,cx-W/z/2,cy-h/z/2,W/z,h/z);
 if(lens.roll){const c=Math.cos(lens.roll),s=Math.sin(lens.roll);R2.set(c,-s*h/W,0,0,s*W/h,c,0,0,0,0,1,0,0,0,0,1);cam.projectionMatrix.premultiply(R2);cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert()}}
const fresh=()=>{if(stale){stale=false;while(!buildOn());lens.p=null}};
let set=[-1,0,0];
export const drum={V,
 // one frame of a journey. at: 'knob' or 'hole'; z: how many times life size; roll; skin: how much of the drum's skin is left on the knob; open, lit: the hole
 at(o){active=true;fresh();if(lens.at!==o.at||!lens.p){lens.at=o.at;lens.p=spot(o.at);lens.near=o.near||30}lens.z=o.z;uPx.value=pxAt1/o.z;lens.roll=o.roll||0;lensSet();skin.visible=o.skin>0;skin.material.opacity=o.skin||0;
  if(maw){const u=maw.u;u.uZ.value=o.z;u.uOn.value=o.open||0;u.uLit.value=o.lit||0;u.uTh.value=o.deep||0;for(const m of maw.m)m.visible=o.open>0}
  ui.style.pointerEvents=o.z>1?'none':'';cancelAnimationFrame(raf);raf=0;tick(performance.now());if(o.z>1){cancelAnimationFrame(raf);raf=0}},
 size(at){fresh();const p=spot(at);lensSet();return p.r},
 rest(){lens.p=null;this.at({at:'knob',z:1});lens.p=null},
 // made ready a little at a time, before anyone gets here: each call is one small step, true when there is nothing left
 ready:(function*(){for(;;){if(stale){if(buildOn()){stale=false;lens.p=null}yield false;continue}
  const seen=new Set;scene.traverse(o=>{for(const m of[o.material].flat())if(m)for(const k in m)if(m[k]?.isTexture)seen.add(m[k])});for(const t of seen){if(stale)break;R3.initTexture(t);yield false}
  if(stale)continue;const c=R3.compileAsync(scene,cam);let ok=false;c.then(()=>ok=true,()=>ok=true);while(!ok)yield false;if(stale)continue;
  const all=[];scene.traverse(o=>{if(o.isMesh)all.push(o)});for(let i=0;i<all.length&&!active&&!stale;i+=5){const v=all.map(o=>o.visible);all.forEach((o,j)=>o.visible=j>=i&&j<i+5);R3.render(scene,cam);all.forEach((o,j)=>o.visible=v[j]);yield false}
  if(stale)continue;return true}})(),
 leave(){active=false;cancelAnimationFrame(raf);raf=0;lens.p=null;lens.z=1;cam.clearViewOffset();R3.domElement.style.transform=''},
 show(){this.rest()},
 pick(id){select(IX[id]);lcdHit()},
 play,wake,hit(id,v=1){wake();FX||=makeBus(AC,END,false);voice(FX,id,AC.currentTime+.002,v,stepDur());touch()},
 tempo(b){bpm=Math.round(clamp(b,60,170));stale=true},
 get playing(){return playing},get step(){return step},get ac(){return AC},get bpm(){return bpm},
 volume(v,low=20000,pan=0,s=.12){const w=[v,low,pan];if(set.every((x,i)=>Math.abs(x-w[i])<=.01*Math.abs(x)+.0005))return;loud=v;if(!busVol)return;set=w;const t=AC.currentTime;busVol.gain.setTargetAtTime(v,t,s);busLow.frequency.setTargetAtTime(low,t,s);busPan.pan.setTargetAtTime(pan,t,s)},
 link(f){onLink=f},get dbg(){return{active,lens,D,raf}}};
