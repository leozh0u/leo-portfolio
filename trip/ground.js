// Everything seen from straight above, in one pair of shaders: Houston down to the fifty yard line,
// a circuit board down to its wiring, and the same wiring pulled back out as Guangzhou.
import * as THREE from '../lib/three.module.min.js';

export const NOISE=/*glsl*/`
float gh(vec2 p){p=fract(p*vec2(.1031,.1030)+.137);p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*7.13+p.y*3.7);}
float gn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(gh(i),gh(i+vec2(1,0)),f.x),mix(gh(i+vec2(0,1)),gh(i+vec2(1,1)),f.x),f.y);}
float gf(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*gn(p);p=mat2(1.6,1.2,-1.2,1.6)*p+7.3;a*=.5;}return s;}
float ln(float d,float w,float px){float W=max(w,px*.6);return (1.-smoothstep(W-px*.6,W+px*.6,d))*pow(min(1.,w/W),.62);}
float bx(vec2 p,vec2 b){vec2 d=abs(p)-b;return length(max(d,0.))+min(max(d.x,d.y),0.);}
mat2 rt(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
// irregular blocks: x main edge, y inner edge distance, zw id. uv: place inside the block, 0..1; sz: its size
vec4 cut(vec2 p,float s,float seed,out vec2 uv,out vec2 sz){
 vec2 c=floor(p/s),q=p/s-c,lo=vec2(0),hi=vec2(1);float h=gh(c+seed),D=9.;
 vec2 e=min(q,1.-q);float M=min(e.x,e.y);
 for(int i=0;i<5;i++){vec2 z=hi-lo;h=fract(h*91.73+float(i)*.377+.11);float t=mix(.32,.68,h);
  if(z.x>z.y*mix(.75,1.3,fract(h*7.))){float m=lo.x+z.x*t;D=min(D,abs(q.x-m));if(q.x<m){hi.x=m;h+=.13;}else{lo.x=m;h+=.71;}}
  else{float m=lo.y+z.y*t;D=min(D,abs(q.y-m));if(q.y<m){hi.y=m;h+=.29;}else{lo.y=m;h+=.57;}}}
 uv=(q-lo)/(hi-lo);sz=(hi-lo)*s;return vec4(M*s,min(D,M)*s,c+lo*.713+hi*.291);}
// leafy blobs: alpha and light
vec2 leaf(vec2 p,float s,float n){vec2 c=floor(p/s),o=vec2(0);for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=c+vec2(x,y);float h=gh(g+n);
 vec2 d=p/s-g-vec2(h,gh(g+n+9.1))-.0;float r=.42+.36*fract(h*17.);float w=length(d)+.09*gn(p/s*7.);float a=1.-smoothstep(r-.09,r,w);if(a>o.x*.98&&a>0.)o=vec2(max(a,o.x),clamp(.55-dot(d,vec2(.75,-.66))/r*.6,0.,1.)*(.75+.5*fract(h*31.)));}return o;}
`;

const HEAD=/*glsl*/`precision highp float;
uniform float uSpan,uTime,uFade;uniform vec2 uRes;varying vec2 vP;`;
const HOU=/*glsl*/`
uniform sampler2D uField;
const vec2 DT=vec2(3600.,4700.);
vec3 pitchCol(vec2 p,float px){ // the field, long axis on y
 vec2 f=vec2(p.y/109.73+.5,.5-p.x/48.77);
 vec3 c;if(f.x>-.06&&f.x<1.06&&f.y>-.12&&f.y<1.12){c=texture2D(uField,vec2((f.x+.06)/1.12,(f.y+.12)/1.24)).rgb;}else c=vec3(.33,.29,.33);
 float g=gn(p*vec2(9.,3.))*.5+gn(p*31.)*.5;c*=1.+(g-.5)*.22*(1.-smoothstep(.02,.2,px));c*=.9+.2*gf(p*.05);
 float Y=p.y/.9144+60.,X=abs(p.x),in_=step(X,24.385),w=0.;
 w=ln(abs(mod(Y+2.5,5.)-2.5)*.9144,.07,px)*step(9.,Y)*step(Y,111.);
 if(px<.6){float e=min(abs(X-5.78),abs(X-23.5));w=max(w,ln(abs(fract(Y)-.5)*.9144-.0,.06,px)*smoothstep(.32+px,.32-px,e)*step(10.,Y)*step(Y,110.)*smoothstep(.6,.2,px));}
 w*=in_;float bd=bx(p,vec2(24.385,54.865));w=max(w,smoothstep(-px,px,bd)*smoothstep(1.46+px,1.46-px,bd));
 return mix(c,vec3(.95,.945,.89)*(.93+.1*g),w*.94);}
// round the bowl: metres along the rows at the reference radius, and how much a row is stretched there
vec2 bowl(vec2 p){vec2 q=abs(p),e=q-vec2(14.,46.);if(e.x>0.&&e.y>0.)return vec2(46.+atan(e.y,e.x)*45.,length(e)/45.);return e.y<=0.&&e.x>e.y?vec2(q.y,1.):vec2(130.69-q.x,1.);}
vec3 stad(vec3 c,vec2 p,float px){
 float ds=bx(p,vec2(14.,46.))-20.;float side=smoothstep(.55,.8,abs(p.x)/(abs(p.x)+max(abs(p.y)-52.,0.)*1.2+1.));
  float outr=36.+42.*side;float a=smoothstep(outr+px,outr-px,ds);
  float row=ds/.86;vec3 st=mix(vec3(.24,.32,.40),vec3(.46,.51,.53),smoothstep(.2,.8,fract(row))*smoothstep(.9,.25,px)+.35*smoothstep(.25,.9,px));
  vec2 bw=bowl(p);float ais=ln(abs(mod(bw.x+5.027,10.053)-5.027)*bw.y,.6,px);st=mix(st,vec3(.68,.68,.64),ais*.6);
  float dk=smoothstep(31.,31.+px,ds)*side;st*=mix(1.,.72+.4*smoothstep(31.,36.,ds),dk);
  st*=mix(1.25,.55,smoothstep(0.,60.,ds));st=mix(st,vec3(.17,.23,.28),smoothstep(outr-3.,outr-2.,ds));
  st=mix(st,vec3(.75,.74,.68),ln(abs(ds-30.5),.7,px)*.7);
  c*=mix(1.,.55,smoothstep(outr+26.,outr,ds));c=mix(c,st,a);
  if(ds<1.){float e=smoothstep(px,-px,ds);c=mix(c,pitchCol(p,px),e);}
  for(int i=0;i<4;i++){vec2 t=vec2(i<2?-54.:54.,(i==0||i==2)?-104.:104.);c+=vec3(1.,.95,.82)*(1.1*exp(-pow(length(p-t)/6.,2.))+.28*exp(-length(p-t)/22.));}
 return c;}
// tree cover as a painted mass: how much there is, and how the light from the upper left falls on it
float gq(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*gn(p);p=mat2(1.6,1.2,-1.2,1.6)*p+7.3;a*=.5;}return s+.015;}
vec2 oaks(vec2 p,float S){float m=gq(p/S);return vec2(m,.5+(m-gq(p/S+vec2(-.62,.78)*.22))*3.2);}
// how much downtown there is here, in three places
float tall(vec2 p){vec2 q=p-DT,a=p-vec2(-4700.,2400.),b=p-vec2(900.,-1100.);return exp(-dot(q,q)/2.25e6)+.8*exp(-dot(a,a)/1.e6)+.7*exp(-dot(b,b)/4.9e5);}
vec3 houston(vec2 p,float px){
 if(px<1.&&bx(p,vec2(14.,46.))<54.)return stad(vec3(0.),p,px);
 float R=length(p-DT);vec2 q=p-DT;
 float wob=gf(p/21000.);
 // land and water in the last of the light
 vec3 land=mix(vec3(.10,.23,.27),vec3(.20,.33,.29),px<200.?gq(p/9000.+3.):mix(gq(p/9000.+3.),gf(p/90000.+3.),smoothstep(200.,900.,px)));float wd=gq(p/2700.+9.);land=mix(land,vec3(.30,.34,.29),smoothstep(.45,.75,wd)*.5*smoothstep(900.,120.,px));
 if(R>24e3){vec2 fv,fz;vec4 fc=cut(p*rt(.05),15200.,4.,fv,fz);land*=mix(1.,.93+.14*gh(fc.zw),smoothstep(24000.,70000.,R)*.9*smoothstep(1500.,300.,px));}
 float lv=max(0.,log2(px/5.)*.5),li=floor(lv),lf=smoothstep(.7,1.,lv-li),S=220.*exp2(li*2.);
 vec2 ok=oaks(p,S);if(lf>0.)ok=mix(ok,oaks(p,S*4.),lf);
 vec3 oak=mix(vec3(.055,.165,.170),vec3(.235,.400,.270),clamp(ok.y,0.,1.));
 float ca=smoothstep(.40,.53,ok.x+(wd-.47)*.9);
 land=mix(land,oak,ca*.62*smoothstep(1500.,300.,px));
 float sea=0.;vec3 wat=vec3(0.);
 if(dot(p,p)>4.8e8){
 #ifdef LAND
 sea=smoothstep(-px,px,shore(p,px,reg(p)));
#else
float coast=dot(p-vec2(52e3,-46e3),normalize(vec2(.72,-.69)))+ (gf(p/26000.)-.5)*30e3+(gf(p/5200.)-.5)*5e3;
 float bay=1.-length((p-vec2(47e3,-14e3))*vec2(1.,.62))/15e3+(gf(p/8000.)-.5)*1.1;
 sea=max(smoothstep(-px,px+240.,coast),smoothstep(-.02,.03+px/9e3,bay));
#endif

 wat=mix(vec3(.13,.31,.40),vec3(.24,.46,.52),gf(p/14000.+uTime*.003)*.9);}
 vec3 c=mix(land,wat,sea);
 float dry=1.-sea;
 // how much city
 float U=smoothstep(62e3,7e3,R+(wob-.5)*52e3)*dry;
 // bayous, each in a green belt
 float by=abs(p.y-900.+1500.*sin(p.x/3100.)+900.*sin(p.x/1270.+1.)-(p.x>0.?p.x*.12:0.));
 by=min(by,abs(p.y-6900.+1700.*sin(p.x/4300.+2.)+620.*sin(p.x/1130.)+p.x*.10));
 by=min(by,abs(p.y+6400.+1900.*sin(p.x/5200.+.6)+700.*sin(p.x/1510.+2.)-p.x*.16));
 float camp=bx(p-vec2(640.,120.),vec2(560.,470.)),sd=bx(p,vec2(150.,185.)),dtn=tall(p),out_=step(0.,camp);
 float bin=smoothstep(60e3,20e3,R)*smoothstep(120.,300.,sd),belt=smoothstep(210.,90.,by+70.*(ok.x-.5))*bin;
 float bay2=ln(by,22.+14.*ok.x,px)*bin;
 // blocks and their streets
 vec2 uv,sz;vec4 b=vec4(1e6);float com=0.,park=0.;
 if(U>.002){vec2 pr=p+(vec2(gn(p/7900.+1.),gn(p/7900.+31.))-.5)*2300.*smoothstep(1500.,9000.,length(p));b=cut(pr,1609.,2.,uv,sz);
 float id=gh(b.zw);
 // shops and warehouses gather in some parts, oaks and houses fill the rest
 com=clamp(smoothstep(.47,.66,(.62*gn(p/4300.+47.)+.38*gn(p/1700.+7.))+.22*(id-.5))+dtn*1.6,0.,1.)*(1.-belt);park=step(.93,gh(b.zw+6.))*(1.-com);
 vec3 town=mix(vec3(.155,.255,.275),vec3(.265,.330,.335),id*.6+.4*com);
 town=mix(town,vec3(.36,.31,.285),.55*com*step(.62,gh(b.zw+3.)));
 town=mix(town,vec3(.20,.37,.27),max(park,belt)*.85);
 town=mix(town,oak,ca*(1.-com*.82)*.9);
 c=mix(c,town,U*.94);}
 // big roofs, each with a lit edge and a shadow
 float mid=smoothstep(26.,11.,px)*smoothstep(.25,.6,com);
 if(mid>0.){vec2 lu,ls;vec4 lt=cut(p,430.,5.,lu,ls);vec2 o=(lu-.5)*ls,h=ls*(.24+.16*gh(lt.zw+4.));float d=bx(o,h),n=gh(lt.zw+5.);
  float k=mid*U*smoothstep(0.,30.,camp)*step(.3,gh(lt.zw+1.))*smoothstep(.75,.35,dtn);
  vec3 rc=n<.3?vec3(.46,.49,.47):n<.55?vec3(.27,.35,.39):n<.75?vec3(.60,.58,.51):n<.9?vec3(.42,.27,.23):vec3(.35,.43,.42);
  rc*=.93+.14*smoothstep(-h.x,h.x,o.y-o.x);rc+=.10*ln(abs(d+3.),2.,px)*step(0.,o.y-o.x);
  c*=1.-.42*k*smoothstep(6.,-6.,bx(o-vec2(9.,-10.),h));c=mix(c,rc,k*smoothstep(px,-px,d));}
 // houses under the trees
 if(px<4.&&camp>0.&&sd>78.){vec2 lu,ls;vec4 lt=cut(p,190.,7.,lu,ls);vec2 o=(lu-.5)*ls,h=ls*.5-6.;float rf=max(abs(o.x)-h.x,abs(o.y)-h.y),n=gh(lt.zw+5.);
  float k=U*smoothstep(4.,1.8,px)*out_*(1.-.6*smoothstep(.15,.45,dtn))*(1.-belt),isR=step(.34,gh(lt.zw+1.))*(1.-park);
  vec3 rc=n<.35?vec3(.29,.37,.41):n<.6?vec3(.47,.47,.44):n<.8?vec3(.45,.30,.25):vec3(.57,.54,.46);
  float rd=ls.x>ls.y?o.y:-o.x;rc*=(rd>0.?1.10:.80)*(.95+.1*gn(p*.9));
  vec3 lawn=mix(vec3(.13,.25,.23),vec3(.20,.35,.26),gn(p/37.));
  c=mix(c,mix(lawn,vec3(.25,.29,.31),com*.6),k*.85);vec2 so=abs(o-vec2(3.5,-4.))-h;c*=1.-.45*k*isR*smoothstep(1.5,-1.5,max(so.x,so.y));
  c=mix(c,rc,k*isR*smoothstep(px,-px,rf));
  vec2 t=leaf(p,17.,3.);float tr=t.x*step(.42,gn(p/70.)+(wd-.47)*.5);c=mix(c,mix(vec3(.06,.17,.17),vec3(.22,.39,.27),t.y),tr*k*.95);
  vec2 wc=floor(p/13.),wp=p-(wc+.3+.4*vec2(gh(wc+2.),gh(wc+7.)))*13.;c+=vec3(1.,.66,.30)*.75*step(.78,gh(wc+4.))*isR*step(rf,-2.)*k*(1.-tr)*exp(-dot(wp,wp)/5.)*smoothstep(3.,1.2,px);}
 c=mix(c,mix(vec3(.075,.225,.285),vec3(.22,.42,.47),.55*gn(p/vec2(170.,90.)+3.)),bay2*.92);
 // street light
 float fl=.5+.5*gn(p/43.),soft=smoothstep(4.,16.,px),nr=1.-soft;
 float main_=ln(b.x,mix(9.,13.,soft),px),sm=ln(b.y,5.,px);
 vec3 lamp=vec3(1.,.70,.36);float lit=U*mix(out_,1.,soft)*smoothstep(-10.,30.,sd)*(1.-.8*bay2);
 c=mix(c,vec3(.25,.29,.31),max(main_,sm*.7)*lit*nr*.85);
 c+=lamp*(main_*mix(.46,.54,soft)*fl*(.55+.9*wob)+sm*mix(.16,.20*(.3+com),soft)*fl)*lit;
 if(px<34.){vec2 g=floor(p/230.),h=vec2(gh(g+3.),gh(g+17.)),d=p-(g+.2+.6*h)*230.;float w=max(9.,px*.85);c+=lamp*(.55+.35*com)*exp(-dot(d,d)/(w*w))*step(.45-.3*com,fract(h.x*19.))*lit*smoothstep(3.,7.,px)*smoothstep(34.,18.,px);}
 c+=lamp*U*soft*(.035+.075*com);
 // downtown: towers that stand up and throw a shadow, and from high up only their light
 if(dtn>.015){float k=smoothstep(26.,13.,px)*smoothstep(10.,40.,camp)*smoothstep(150.,200.,sd);
  c+=vec3(1.,.80,.52)*dtn*(.10+.34*(1.-k))*(.6+.8*gn(p/340.));
  if(k>0.){vec2 tc=floor(p/120.);float sh=0.,ta=0.;vec3 tw=c;
   for(int j=0;j<9;j++){vec2 g=tc+vec2(j%3-1,j/3-1),ce=(g+.5)*120.;float h=gh(g+2.3),h2=gh(g+8.1),H=min(1.,tall(ce)*1.25)*(.25+.75*h2)*210.;if(h<.27||H<24.)continue;
    vec2 o=p-ce-(vec2(h2,fract(h*37.))-.5)*16.,hs=vec2(17.)+17.*vec2(fract(h*53.),fract(h*71.)),L=normalize(ce)*H*.15,D=vec2(.68,-.73);
    sh=max(sh,smoothstep(5.,-3.,bx(o-D*clamp(dot(o,D),0.,H*.42),hs)));
    float up=clamp(dot(o,L)/dot(L,L),0.,1.),wa=smoothstep(px,-px,bx(o-L*up,hs)),rf=bx(o-L,hs),ro=smoothstep(px,-px,rf);
    vec3 gl=mix(vec3(.17,.27,.33),vec3(.33,.42,.46),fract(h*91.));vec2 wn=floor(vec2(dot(o,vec2(.7)),up*H/4.)/vec2(5.,1.));
    gl+=vec3(1.,.70,.36)*mix(.16,.5*step(.62,gh(wn+g)),smoothstep(1.6,.7,px));
    vec3 rc=mix(vec3(.44,.50,.51),vec3(.68,.65,.57),fract(h*23.));rc=mix(rc,vec3(.45,.31,.27),step(.82,fract(h*61.)));rc*=.92+.16*smoothstep(-hs.x,hs.x,o.y-o.x);
    rc=mix(rc,rc*.68,smoothstep(px,-px,bx(o-L-vec2(3.,-2.),hs*.42)));rc+=.12*ln(abs(rf+1.5),1.2,px);
    tw=mix(tw,mix(gl,rc,ro),wa);ta=max(ta,wa);}
   c=mix(mix(c,c*vec3(.38,.46,.55),sh*k),tw,ta*k);}}
 // freeways: three rings and the spokes
 float an=atan(q.y,q.x),fw=0.,gl=0.,nw=smoothstep(8.,2.5,px),wf=mix(1.,.74,nw);
 float s1=R-7300.-500.*sin(an*2.+.7)-260.*sin(an*5.),s2=R-19400.-1300.*sin(an*2.+2.)-700.*sin(an*3.),s3=R-41500.-3600.*sin(an*2.+.4)-1500.*sin(an*5.+1.);
 float r1=abs(s1),r2=abs(s2),r3=abs(s3),fs=r1<r2?s1:s2;
 fw=max(ln(r1,46.*wf,px),max(ln(r2,42.*wf,px)*.95,ln(r3,38.*wf,px)*.8*step(.62,abs(an+.72))));
 gl=exp(-r1/(260.+px*2.))+.8*exp(-r2/(300.+px*2.))+.45*exp(-r3/(300.+px*2.));
 float sp=0.;
 if(R<14e4)for(int i=0;i<8;i++){float a=i==0?.03:i==1?3.1:i==2?2.42:i==3?-.78:i==4?.82:i==5?-2.28:i==6?-1.45:1.72;vec2 d=vec2(cos(a),sin(a));float al=dot(q,d);
  if(al>0.){float as=dot(q,vec2(-d.y,d.x))-900.*sin(al/9000.+float(i)*2.)*smoothstep(0.,9000.,al),ac=abs(as),f=ln(ac,40.*wf,px)*smoothstep(130e3,40e3,al);if(ac<abs(fs))fs=as;sp=max(sp,f);gl+=.55*exp(-ac/(240.+px*2.))*smoothstep(70e3,10e3,al);
   if(px<60.){float cr=fract(al/420.+uTime*(as<0.?.05:-.05)+float(i)*.3);fw+=f*.4*(1.-nw)*smoothstep(.06,.0,abs(cr-.5))*smoothstep(60.,20.,px);}}}
 fw=max(fw,sp)*dry*smoothstep(150.,700.,sd);
 c+=vec3(1.,.62,.28)*gl*.13*dry*mix(.5,1.,smoothstep(3.,30.,px));
 vec3 fr=vec3(1.,.80,.50);
 if(nw>0.){float af=abs(fs),la=ln(abs(mod(af-3.,7.)-3.5),1.1,px)*step(4.,af)*step(af,28.);
  vec3 as_=mix(vec3(.30,.33,.35),vec3(.52,.44,.34),gn(p/70.));as_+=(fs>0.?vec3(1.,.84,.58):vec3(.92,.34,.20))*la*(.30+.60*smoothstep(.35,.8,gn(p/29.)));as_=mix(as_,vec3(.72,.66,.53),ln(af,1.6,px));fr=mix(fr,as_,nw);}
 c=mix(c,fr,clamp(fw,0.,1.)*mix(.86,.96,nw));
 // campus: oaks, tiled roofs, walks
 if(px<14.&&camp<60.){vec2 g=p-vec2(640.,120.);vec3 k=mix(vec3(.13,.27,.23),vec3(.20,.36,.27),gf(p/60.));
  float wk=min(abs(g.y),min(abs(abs(g.y)-150.),abs(abs(g.x+20.)-210.)));k=mix(k,vec3(.58,.53,.45),ln(wk,3.6,px)*.8);
  vec2 cc=vec2(130.,96.);vec2 ci=floor(g/cc),cl=g-(ci+.5)*cc;float h=gh(ci+4.);vec2 hs=h>.5?vec2(46.,9.):vec2(9.,33.);
  float rf=min(bx(cl,hs),bx(cl-vec2(h>.5?34.:0.,h>.5?-18.:22.),h>.5?vec2(8.,20.):vec2(24.,8.)));
  float ridge=h>.5?cl.y:cl.x;vec3 tile=vec3(.62,.31,.22)*(ridge>0.?1.12:.78)*(.9+.2*gn(p*1.1));
  float sh=min(bx(cl-vec2(5.,-6.),hs),9e3);k*=1.-.45*smoothstep(3.,-1.,sh);
  vec2 t=leaf(p,19.,8.);float gr=smoothstep(.36,.5,gn(p/85.+4.));float tr=t.x*gr*smoothstep(1.,7.,wk)*step(2.,rf);
  k=mix(k,mix(vec3(.05,.15,.15),vec3(.22,.42,.28),t.y),tr);
  k=mix(k,tile,smoothstep(px,-px,rf)*step(.2,h));
  k+=lamp*.55*exp(-pow(length(mod(g+vec2(0.,20.),40.)-20.)/5.,2.))*step(wk,12.);
  c=mix(c,k,smoothstep(8.,-2.,camp)*smoothstep(14.,7.,px));}
 // car park round the stadium
 if(px<10.&&sd<96.){float a=smoothstep(82.+20.*gn(p/30.),80.+20.*gn(p/30.),sd)*smoothstep(10.,5.,px);vec3 k=vec3(.20,.27,.31)*(.9+.25*gn(p/11.));
  vec2 s=vec2(2.7,5.4);vec2 m=mod(p,vec2(2.7,17.));k+=.16*ln(abs(m.x-1.35),.07,px)*step(m.y,10.8);
  vec2 id=vec2(floor(p.x/2.7),floor(p.y/17.)*2.+step(5.4,m.y));float has=step(.76,gh(id+5.))*step(m.y,10.8);float cd=bx(vec2(m.x-1.35,mod(m.y,5.4)-2.7),vec2(.72,1.9))-.25;
  vec3 cc=mix(vec3(.62,.66,.66),mix(vec3(.55,.18,.15),vec3(.14,.24,.33),step(.5,gh(id+2.))),step(.45,gh(id+8.)));k=mix(k,cc,has*smoothstep(px,-px,cd));
  vec2 lc=floor(p/52.);k+=lamp*.6*exp(-pow(length(p-(lc+.3+.4*vec2(gh(lc),gh(lc+4.)))*52.)/7.,2.));c=mix(c,k,a);}
 // stadium
 if(sd<60.)c=stad(c,p,px);
 return c;}
`;
const CHIP=/*glsl*/`
uniform float uK,uMode;uniform vec2 uDie,uOff,uHov;uniform float uLit;uniform vec2 uLamp;uniform vec4 uMap;uniform sampler2D uDies;uniform vec4 uHead;
const float DIE=.62;const float SC=6.e5; // one die in window units, and die units to city metres
vec3 film_(float t){return .5+.5*cos(6.2832*(vec3(.86,1.,.92)*t+vec3(.02,.18,.36)));}
float sat(float x){return clamp(x,0.,1.);}
float cov(float d,float px){return sat(.5-d/px);} // how much of a pixel lies inside d<0
float pul(float x,float w,float f){f=max(f,1e-4);vec2 e=vec2(x+f*.5,x-f*.5);e=floor(e)*w+min(fract(e),w);return (e.x-e.y)/f;} // pulse train, exact over a pixel
// grain that stays the same fineness on screen at every zoom
float grain(vec2 p,float px){float l=-log2(px*3.),i=floor(l);float f=exp2(i);return mix(gn(p*f)*.6+gn(p*f*.5+9.)*.4,gn(p*f*2.)*.6+gn(p*f+9.)*.4,l-i);}
const vec2 LT=vec2(-.62,.78); // where the light comes from
// ---- Guangzhou ----
const vec2 AX=vec2(-650.,330.); // the middle of the tall quarter
float ryc(float x){return -760.-300.*sin(x/2300.+.6)-130.*sin(x/870.);}
float rwd(float x){float d=(x-2350.)/900.;return 250.+45.*sin(x/3100.)+120.*exp(-d*d);}
// distance to water, below nought in it. gn2: slow wobble far out
float wet(vec2 p,float wob){
 float riv=abs(p.y-ryc(p.x))-rwd(p.x);
 vec2 ip=p-vec2(2350.,ryc(p.x));riv=max(riv,-(length(max(abs(ip)-vec2(760.,18.),0.))-62.));
 float s=-p.y-900.,o=max(s,0.);
 float arm=min(min(abs(p.x-5200.-.40*s-3200.*sin(s/14e3))-260.-o*.075,abs(p.x+4200.+.30*s-2600.*sin(s/9e3+1.))-120.-o*.022),abs(p.x-2150.-.02*s-3000.*sin(s/11e3))-90.-o*.016);
 return min(riv,max(arm+wob,-s-300.));}
float ringD(vec2 p){float a=atan(p.y,p.x);return length(p*vec2(.62,1.)+vec2(0.,-60.))-1960.-70.*sin(a*3.+.5);}
const vec2 SHP=vec2(560.,-330.);
// two big parks, below nought inside; the first has a lake
float pks(vec2 p){float w=60.*sin(p.x/190.+1.)*sin(p.y/150.);vec2 a=p-vec2(2230.,770.),b=p-vec2(-2300.,930.);
 return min(length(a*vec2(.84,1.))-500.,length(b*vec2(.9,1.))-330.)+w;}
float lake(vec2 p){vec2 a=p-vec2(2300.,720.);return max(length(a*vec2(.62,1.))-205.+38.*sin(a.x/95.+a.y/120.),-length((a-vec2(60.,20.))*vec2(.8,1.))+48.);}
float tall(vec2 p){vec2 d=(p-vec2(-600.,-20.))/vec2(1050.,700.);vec2 e=(p-vec2(3300.,600.))/vec2(520.,420.);return exp(-dot(d,d)*1.25)+.22*exp(-dot(e,e)*1.3);}
float low(vec2 p){return .42+.58*exp(-dot(p,p)/6.5e6);} // roofs come down towards the edge of town
float Dl=1.; // how lit this district is
// roads out of town, few and bent: distance to the nearest, and how bright
vec2 rad(vec2 p,float R){vec2 o=vec2(1e6,0.);for(int i=0;i<7;i++){float a=float(i)*.898+.5*sin(float(i)*2.4)+.25;vec2 e=vec2(cos(a),sin(a));float t=dot(p,e);if(t<0.)continue;
 float d=abs(dot(p,vec2(-e.y,e.x))+(sin(t/7100.+a*5.)*.62+sin(t/2900.+a*9.)*.16)*min(t*.24,3600.));if(d<o.x)o=vec2(d,.55+.45*sin(a*7.));}return o;}
// street lamps from far up: loose points, always a few pixels apart; m is how built up it is here
float dot1(vec2 p,float m){vec2 g=floor(p),f=p-g;float h=gh(g+3.),h2=fract(h*57.31);vec2 d=f-.5-(vec2(fract(h*13.7),fract(h*31.3))-.5)*.62;float r=.13+.13*h2;return step(1.-m,h)*(.35+1.5*h2*h2*h2)*exp(-dot(d,d)/(r*r));}
float lamps(vec2 p,float s,float m){float l=log2(s),i=floor(l),f=l-i,a=exp2(-i);vec2 q=p*rt(.4);return mix(dot1(q*a,m)+.8*dot1(q*rt(.9)*a*.55+7.,m*.6),dot1(q*a*.5,m)+.8*dot1(q*rt(.9)*a*.275+7.,m*.6),f);}
// towns seen from far up: uneven pools of light
float towns(vec2 p,float s){vec2 g=floor(p/s);float o=0.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 c=g+vec2(x,y);float h=gh(c+7.),r=s*(.10+.34*h*h);vec2 d=p-(c+.5+(vec2(gh(c+1.),gh(c+5.))-.5)*.9)*s;o+=step(.30,h)*(.35+h)*exp(-dot(d,d)/(r*r));}return o;}
// the lot under g: its box, the footprint on it, its height (nought: open ground) and what stands there
float lot(vec2 g,vec2 iL,float z,float up,out float dz,out vec2 lo,out vec2 hi,out vec2 a,out vec2 b,out float h,out float ty){
 vec2 uv,sz;vec4 k=cut(g,1500.,31.,uv,sz);lo=g-uv*sz;hi=lo+sz;vec2 bl=lo,bh=hi;ty=gh(k.zw+3.);h=gh(k.zw+17.);
 for(int i=0;i<4;i++){vec2 z=hi-lo;if(max(z.x,z.y)<(ty<.34?140.:ty<.68?230.:200.))break;h=fract(h*91.73+.37);float t=mix(.38,.62,h);
  if(z.x>z.y){float m=lo.x+z.x*t;if(g.x<m){hi.x=m;h+=.13;}else{lo.x=m;h+=.71;}}else{float m=lo.y+z.y*t;if(g.y<m){hi.y=m;h+=.29;}else{lo.y=m;h+=.57;}}}
 h=fract(h*47.31);{vec2 tt=max((lo-g)*iL,(hi-g)*iL);dz=max(min(tt.x,tt.y),0.)+.2;}
 float in_=ty<.34?6.:ty<.68?24.:11.;
 vec2 ea=abs(fract(bl/1500.+.5)-.5),eb=abs(fract(bh/1500.+.5)-.5);
 a=max(lo+in_,bl+mix(vec2(40.),vec2(17.),step(vec2(1e-3),ea)));b=min(hi-in_,bh-mix(vec2(40.),vec2(17.),step(vec2(1e-3),eb)));
 vec2 c=(lo+hi)*.5,he=(b-a)*.5;if(min(he.x,he.y)<11.||h<.05||ty>.95)return 0.;
 float q=fract(h*13.7),H=ty<.34?26.+44.*q:ty<.68?120.+110.*q:70.+190.*q*q;
 float t=tall(c);H=H*mix(.8,1.,q)*low(c)+t*(150.+800.*q*q+90.*q);if((z-dz)>H*up+8.)return 0.; // the ray is still above this roof
 float r=length(hi-lo)*.5;
 if(wet(c,0.)<r+26.||abs(ringD(c))<r*.8+34.||length((c-SHP)*vec2(.8,1.))<150.+r*.5)return 0.;
 if(pks(c)<r+20.)return 0.;
 if(abs(c.x-AX.x)<44.+he.x&&c.y>-640.&&c.y<1240.)return 0.;
 return H;}
// one upright box seen from the lens: colour over what is behind it. z: height at which the ray is over g
void box(inout vec4 o,vec2 wp,vec2 L,vec2 g,float z,vec2 a,vec2 b,float H,float h,float ty,float px){
 float lm=length(L);vec2 iL=1./L,ta=(a-g)*iL,tb=(b-g)*iL,tn=min(ta,tb),tf=max(ta,tb);float s0=max(tn.x,tn.y),s1=min(tf.x,tf.y);
 vec2 n=vec2(-L.y,L.x)/lm,he=(b-a)*.5;float cp=cov(abs(dot(wp-(a+b)*.5,n))-dot(he,abs(n)),px);if(cp<=0.)return;
 if(s1<s0)s0=s1=(s0+s1)*.5;
 float zi=z-s0,zo=z-s1,c=cp*sat((H-zo)*lm/px+.5)*sat(zi*lm/px+.5);if(c<=0.)return;
 float rf=sat((zi-H)*lm/px+.5);
 float w1=fract(h*71.3),w2=fract(h*193.7),w3=fract(h*37.9);
 vec3 base=mix(vec3(.10,.165,.215),vec3(.235,.255,.265),w1);base=mix(base,vec3(.30,.225,.20),step(.72,w2)*.8);
 // walls
 bool sx=tn.x>tn.y;vec2 q=g+L*s0;float u=sx?q.y-a.y:q.x-a.x;float ud=sx?px/max(abs(L.x/L.y),.2):px;
 vec3 wl=base*(sx?(L.x>0.?.86:.50):.62);
 float zz=clamp(zi,0.,H),fu=ud/19.,fz=px/(lm*31.);
 vec2 wc=floor(vec2(u/19.,zz/31.));float on=min(mix(.16,.58,w3)*(ty<.34?.6:1.)*Dl,.85);
 float r=gh(wc+h*97.);float lit=mix(step(1.-on,r)*(.55+.9*fract(r*31.)),on,smoothstep(.7,1.6,max(fu,fz)));
 vec3 wcol=mix(vec3(1.,.70,.36),vec3(1.,.88,.66),fract(r*9.));wcol=mix(wcol,vec3(.62,.86,.92),step(.70,w2+.25*fract(r*5.))*.8);
 float win=pul(u/19.-.2,.62,fu)*pul(zz/31.-.22,.56,fz);
 wl+=wcol*win*lit*1.05*smoothstep(H+4.,H-6.,zz);
 wl+=vec3(1.,.56,.24)*(.62*exp(-zz/26.)+.26*exp(-zz/100.))*min(Dl,1.3);
 if(H>330.){float cr=exp(-(H-zz)/34.);vec3 lc=w1<.4?vec3(1.,.78,.42):w1<.7?vec3(.45,.88,.92):vec3(1.,.50,.36);
  wl+=lc*(cr*.85+.34*pul(u/((sx?he.y:he.x)*.66)-.42,.16,ud/((sx?he.y:he.x)*.66))*smoothstep(H*.15,H*.9,zz));}
 // roof
 vec2 rp=wp-L*H,rr=min(rp-a,b-rp);float e=min(rr.x,rr.y);
 vec3 ro=base*vec3(.74,.90,1.02)*(.85+.4*w3);ro*=.82+.30*smoothstep(-1.,1.,dot((rp-(a+b)*.5)/he,LT));
 float lite=rr.x<rr.y?(rp.x-a.x<b.x-rp.x?1.:0.):(rp.y-a.y<b.y-rp.y?0.:1.);
 ro=mix(ro,mix(base*.62,vec3(.42,.54,.60),lite),ln(e-3.,3.,px)*.75);
 vec2 ac=(rp-mix(a,b,vec2(.32+.36*w2,.34+.32*w1)))/1.;float ad=bx(ac,he*vec2(.24,.20)+1.);ro*=1.-.4*cov(bx(ac-vec2(6.,-7.),he*vec2(.24,.20)+1.),max(px,4.));ro=mix(ro,base*1.55+.04,cov(ad,px));
 if(H>300.)ro+=vec3(1.,.22,.14)*exp(-dot(ac,ac)/110.)*(.55+.45*sin(uTime*2.2+h*40.))*1.3;
 vec3 col=mix(wl,ro,rf);
 o.rgb+=(1.-o.a)*c*col;o.a+=(1.-o.a)*c;}
// cars on a road: d across, al along, w half width
vec3 cars(float d,float al,float w,float px,float flip){
 float s=d>0.?1.:-1.,t=al*s-uTime*(46.+8.*s),n=floor(t/86.),f=t-n*86.;float h=gh(vec2(n,s*3.+w));
 float x=f-22.-40.*fract(h*7.);float lane=abs(abs(d)-w*(h>.55?.36:.70));
 vec3 hd=vec3(1.,.93,.78),tl=vec3(1.,.20,.10);bool red=s*flip>0.;
 float near=ln(lane,3.2,px)*step(.30,h)*(exp(-x*x/(red?70.:46.))+(red?0.:.30*step(0.,x)*exp(-x/17.)));
 vec3 c=(red?tl:hd)*near*1.25;
 vec3 av=(red?tl:hd)*ln(abs(abs(d)-w*.52),w*.32,px)*.24;
 return mix(c,av,smoothstep(7.,22.,px));}
vec3 road(float d,float al,float w,float px,float flip){
 float a=abs(d);vec3 c=mix(vec3(.30,.215,.165),vec3(.46,.30,.18),pul(al/46.,.5,max(px/46.,.6)));
 c+=vec3(1.,.66,.32)*(ln(abs(a-w+2.),2.2,px)*mix(.25+1.1*pow(.5+.5*cos(al*6.2832/46.),8.),.55,smoothstep(8.,20.,px))+ln(a,1.6,px)*.30);
 return c+cars(d,al,w,px,flip);}
// k=0 metal wiring, k=1 streets at night. same lines.
vec3 city(vec2 p,float px,float k){
 float R=length(p);vec2 wp=p;if(R>1700.&&k>0.)wp+=(vec2(gn(p/9000.+4.),gn(p/9000.+24.))-.5)*2700.*smoothstep(1700.,9000.,R)*k;
 vec2 uv,sz;vec4 b=cut(wp,1500.,31.,uv,sz);float id=gh(b.zw),ty=gh(b.zw+3.);
 vec2 lv=uv*sz,rv=sz-lv;
 float up=smoothstep(.25,1.,k); // how far the city has risen out of the wiring
 vec3 c=vec3(0);
 // ---- wiring: copper with thickness, over oxide
 if(k<1.){
  float far=smoothstep(9.,40.,px);
  vec3 ox=mix(vec3(.035,.165,.20),vec3(.075,.285,.30),id)*(.80+.35*uv.y);ox=mix(ox,ox*(.55+film_(id*.6+uv.x*.1)),.30);
  bool fx=id>.5;vec2 fp=fx?p:p.yx;float m=mod(fp.x,34.)-17.;float has=step(12.,b.y)*step(.12,fract(id*13.));
  ox*=1.-.45*ln(abs(m-4.),6.,px)*has*(1.-far);
  vec3 fm=mix(vec3(.42,.30,.20),vec3(.74,.56,.36),.5+.5*sat(-m*.2*(fx?1.:-1.)));
  float seg=step(.18,gh(vec2(floor(fp.x/34.),floor(fp.y/170.+gh(vec2(floor(fp.x/34.),3.))*5.))));
  ox=mix(ox,fm*(.7+.5*id),ln(abs(m),5.,px)*has*seg*.72);
  // the raised lines shade the oxide on their far side
  float sd=min(lv.x,rv.y);ox*=1.-.62*smoothstep(44.,9.,sd)*(1.-.6*far);
  float S=ln(b.y,11.,px),M=ln(b.x,24.,px);S*=mix(1.,.42,smoothstep(6.,45.,px));
  vec2 nn=min(lv.x,rv.x)<min(lv.y,rv.y)?vec2(lv.x<rv.x?1.:-1.,0.):vec2(0.,lv.y<rv.y?1.:-1.);
  float hw=b.x<24.?24.:11.;float t=sat(b.y/hw);float lt=dot(nn,LT)*t*t*t;
  vec3 cu=mix(vec3(.80,.47,.24),vec3(.97,.72,.42),.5+.5*sin(p.x/90.+p.y/130.))*(.94+.12*gn(p*vec2(.9,.12)));
  cu=cu*(1.+.75*lt*(1.-far))+vec3(1.,.9,.7)*.40*(1.-far)*exp(-pow((t*dot(nn,LT)-.42)*4.,2.));
  c=mix(ox,cu,sat(max(S,M)));
  vec2 vc=abs(uv-.5)*sz-sz*.5+26.;float vd=length(vc),von=step(.45,id)*step(60.,min(sz.x,sz.y));
  c=mix(c,vec3(.98,.80,.52)*(1.+.3*sat(.5-vd/20.)),cov(vd-13.,px)*von);c=mix(c,vec3(.45,.26,.15),cov(vd-6.,px)*von);
 }
 if(k<=0.)return c;
 // ---- the city
 float U=1.;if(R>4500.&&R<3e5){U=(1.-smoothstep(9e3,120e3,R+(gf(p/15e3)-.5)*90e3*smoothstep(4500.,3e4,R)))*.9+.1;U*=smoothstep(.30,.56,gf(p/7000.+2.)+smoothstep(14e3,3e3,R));}
 float s=-wp.y-900.;float wob=s>2e3?(gf(p/4200.)-.5)*2600.*smoothstep(2e3,30e3,s):0.;
 float sea=R>2e4&&uSpan>9e4?shore(p,px,reg(p))-4e4*smoothstep(2.4e5,1.0e5,uSpan):-1e6;
 float w=wet(wp,wob),pk=1e3;if(R<3600.){pk=pks(wp);if(pk<0.)w=min(w,lake(wp));}if(sea>-9e3)w=min(w,-sea);
 float alt=uSpan/900.,nr=smoothstep(11.5,7.6,alt); // near enough for buildings, whatever the screen's density
 float tw=tall(wp),md=exp(-R*R/5.5e6);Dl=.42+.42*md+.95*tw;
 float gone=smoothstep(7.,13.,alt); // the street plan gives way to light
 vec2 L=vec2(0.,.44)+(p-uC)/uSpan*.46;if(abs(L.x)<1e-3)L.x=1e-3;
 vec4 o=vec4(0);
 if(nr>0.&&up>0.){
  float tl=tall(wp-L*260.)+tall(wp-L*60.);float z=min(262.*min(low(wp)+.07,1.)+tl*560.,1000.)*up*nr;float hu_=up*nr*smoothstep(.2,.5,U);
  for(int i=0;i<8;i++){vec2 g=wp-L*z,lo,hi,a,e;float h,t;float dz,H=lot(g,1./L,z,hu_,dz,lo,hi,a,e,h,t)*hu_;
   if(H>1.){
    if(H>330.*up){vec2 m=(e-a)*.17;box(o,wp,L,g,z,a+m,e-m,H,h,t,px);H*=.62+.2*fract(h*5.);}
    box(o,wp,L,g,z,a,e,H,h,t,px);if(o.a>.985)break;}
   z-=dz;if(z<=0.)break;}
 }
 // ground
 vec3 A=vec3(0.);float rkA=.4;float water=cov(w,px);if(o.a<.985){
 vec3 G=mix(vec3(.045,.12,.16),vec3(.10,.20,.215),px>200.?mix(gf(p/9000.),gf(p/90000.),smoothstep(200.,900.,px)):px>14.?gf(p/9000.):.5);
 float S=ln(b.y,11.,px),M=ln(b.x,30.,px);
 vec2 gc=fract(wp/1500.+.5)-.5;vec2 gd=gc*1500.;bool vert=abs(gd.x)<abs(gd.y);
 float rd=ringD(wp),sh2=length((wp-SHP)*vec2(.8,1.));
 vec3 amb=vec3(1.,.60,.28)*min(Dl,1.25);
 if(nr>0.){
  vec3 g=mix(vec3(.060,.125,.150),vec3(.045,.135,.115),step(.34,ty)*step(ty,.68)*.8);
  b.y=mix(b.y,400.,step(pk,0.));S*=step(0.,pk);
  float axis=smoothstep(46.+px,46.,abs(wp.x-AX.x))*step(-560.,wp.y)*step(wp.y,1160.);
  float park=max(max(max(smoothstep(px,-px,pk),step(.95,ty)),smoothstep(152.+px,152.,sh2)),max(axis,smoothstep(70.,30.,abs(rd))*.7));
  g*=.8+.4*gn(wp/23.);
  float tr=park>.1?1.:smoothstep(.45,.65,gn(wp/60.+7.))*.8;
  if(tr>.02&&px<12.){vec2 t=leaf(wp,24.,3.);float ta=t.x*tr*smoothstep(12.,20.,b.y)*step(98.,sh2+200.*(1.-step(sh2,150.)));g=mix(g,mix(vec3(.02,.075,.075),vec3(.12,.27,.17),t.y)+amb*.16*exp(-b.y/40.),ta);}
  // lamps down the walks
  if(pk<0.){float t1=abs(pk+14.),t2=wp.x<0.?abs(wp.y-900.-110.*sin(wp.x/150.)):min(abs(wp.x-1960.-46.*sin(wp.y/95.)),abs(wp.y-930.-50.*sin(wp.x/120.))+step(2500.,wp.x)*99.),t3=abs(w-30.);float wl=min(t1,min(t2,t3));
   g*=.72+.5*gn(wp/170.+3.);g=mix(g,vec3(.34,.235,.15),ln(wl,5.,px)*.9);g+=amb*(ln(wl,3.,px)*pow(.5+.5*cos((wp.x+wp.y)*6.2832/64.),5.)*.9+.20*exp(-wl/30.));}
  float wk=ln(abs(abs(wp.x-AX.x)-16.),3.,px)*axis;g+=amb*wk*(.35+.8*pow(.5+.5*cos(wp.y*6.2832/48.),6.));
  g+=amb*(.42*exp(-max(b.x-28.,0.)/42.)+.30*exp(-max(b.y-9.,0.)/16.));
  bool nx=min(lv.x,rv.x)<min(lv.y,rv.y);float al=nx?wp.y:wp.x;
  vec3 st=vec3(.42,.27,.17)*min(.35+.65*Dl,1.15)+vec3(1.,.66,.34)*min(Dl,1.2)*(.55*pow(.5+.5*cos(al*6.2832/58.),4.)*exp(-b.y*b.y/60.));
  float cs=al*(id>.5?1.:-1.)-uTime*22.,cn=floor(cs/120.);st+=mix(vec3(1.,.9,.7),vec3(1.,.24,.12),step(.5,gh(vec2(cn,id))))*exp(-pow((cs-cn*120.-60.)/8.,2.))*ln(abs(b.y-4.),2.6,px)*step(.45,gh(vec2(cn,id+4.)));
  g=mix(g,st,S);
  G=mix(G,g,nr*U);}
 G=mix(G,vec3(.78,.50,.26),S*(1.-nr)*.35*U*(1.-gone));
 // water: the far bank and its lights hang down into it
 vec3 W=mix(vec3(.030,.095,.150),vec3(.075,.205,.265),water>0.?gn(p/vec2(700.,200.)+uTime*.01)*.6+.2:.5);
 if(px<40.&&water>0.){float yb=ryc(wp.x)+rwd(wp.x)-wp.y;float rip=gn(vec2(wp.x/26.,wp.y/5.5+uTime*.5));
  float ny=smoothstep(40.,8.,px);float cx=wp.x/19.+(rip-.5)*.9;float h=gn(vec2(cx,1.)),h2=gn(vec2(wp.x/95.+.15*rip,5.));
  vec3 lc=mix(mix(vec3(1.,.36,.24),vec3(1.,.66,.32),smoothstep(.16,.26,h2)),vec3(.40,.80,.86),smoothstep(.58,.70,h2));
  float tb=tall(vec2(wp.x,-20.));float len=50.+130.*gn(vec2(wp.x/70.,8.))+330.*tb;
  W+=lc*pow(h,2.4)*(.62+2.5*tb)*exp(-max(yb,0.)/len)*(.55+.75*rip)*ny*step(0.,yb+30.);
  W+=vec3(1.,.62,.30)*.34*exp(w/26.)*(.6+.6*rip)*ny;
  W+=vec3(.16,.27,.32)*smoothstep(.62,.9,gn(vec2(wp.x/34.,wp.y/7.-uTime*.35)))*.55*smoothstep(12.,4.,px);
  // boats
  if(px<16.)for(int i=0;i<6;i++){float fi=float(i),dr=mod(fi,2.)*2.-1.;float x=(mod(uTime*(15.+fi*2.)*dr+fi*1730.,10400.)-5200.);
   float lane=dr*(62.+fi*5.)*(abs(x-2350.)<1100.?0.:1.)+(abs(x-2350.)<1100.?dr*(rwd(x)*.5+30.):0.);
   vec2 q=wp-vec2(x,ryc(x)+lane);float sl=(ryc(x+20.)-ryc(x-20.))/40.;q=vec2(q.x+q.y*sl,q.y-q.x*sl)*vec2(dr,1.);if(abs(q.x)>260.||abs(q.y)>90.)continue;
   float wv=abs(abs(q.y)+(q.x-20.)*.17);W+=vec3(.22,.32,.35)*ln(wv,3.,px)*step(q.x,20.)*exp((q.x-20.)/90.);
   float hb=max(abs(q.x)-34.,abs(q.y)+max(q.x-14.,0.)*.42-10.);W*=1.-.5*cov(hb-8.,14.);
   vec3 bc=i==1||i==4?vec3(.45,.85,.90):vec3(1.,.74,.38);W+=bc*.38*exp(-max(hb,0.)/16.);
   W=mix(W,bc*.55+.15,cov(hb,px));W=mix(W,vec3(1.,.95,.82),cov(abs(hb+3.)-1.6,px)*.9);W=mix(W,vec3(.20,.22,.25),cov(bx(q+vec2(8.,0.),vec2(14.,3.4)),px));}}
 // bank walk
 G+=vec3(1.,.70,.38)*ln(abs(w-13.),3.,px)*nr*(.35+.9*pow(.5+.5*cos((wp.x+wp.y*.6)*6.2832/42.),6.));
 G=mix(G,vec3(.15,.19,.20),cov(abs(w-3.)-3.,px)*nr);
 // roads: on land they lie flat, over water they are bridges with a shadow
 float over=step(w,20.);
 if(nr>0.&&water>0.){vec2 q=wp-vec2(26.,-34.);float gx=abs(fract(q.x/1500.+.5)-.5)*1500.;W*=1.-.62*cov(gx-32.,20.)*nr;}
 A=mix(G,W,water);
 float isr=(vert||w>20.)?1.:0.;
 float ri=floor((vert?wp.x:wp.y)/1500.+.5);float rk=(vert?ri==0.:ri==0.)?1.:gh(vec2(ri,vert?3.:9.))>.86?.85:.66;
 rk=mix(rk,1.,min(tw,1.)*.6);rkA=rk*min(Dl,1.);
 if(M*isr>0.&&gone<1.){vec3 rc=vert?road(gd.x,wp.y,30.,px,1.):road(gd.y,wp.x,30.,px,-1.);
 rc=mix(rc,vec3(1.,.80,.48),smoothstep(8.,40.,alt)*.85);
 rc*=mix(rk*(.62+.45*min(Dl,1.2)),1.,1.-nr);
 A=mix(A,rc,M*isr*mix(1.,.8*U*rk,smoothstep(6.5,12.,alt))*(1.-gone));}

 // the ring stands on legs over the streets
 if(abs(rd)<(nr>0.?760.:30.+1.4*px)||(nr>0.&&nr<1.)){vec2 q=wp-L*30.*nr;float a=atan(q.y,q.x*.62),r=mix(ringD(q),rd,1.-nr);
  A*=1.-.55*cov(abs(ringD(wp-vec2(16.,-14.)))-24.,16.)*nr;
  float e=ln(abs(r),25.,px);vec3 k2=mix(road(r,a*1960.,25.,px,-1.)*1.35+vec3(.16,.09,.03),vec3(1.,.84,.54),smoothstep(8.,30.,alt));A+=vec3(1.,.62,.30)*.20*exp(-abs(r)/95.)*nr;
  A=mix(A,vec3(.16,.17,.19),cov(abs(ringD(q+L*9.))-25.,px)*nr);A=mix(A,k2,e);
}
 }
 // buildings over it
 if(nr>0.&&up>0.){
  A=A*(1.-o.a)+o.rgb;}
 if(R>9000.){float r2=abs(length(p*vec2(.82,1.)-vec2(900.,0.))-15500.-1200.*sin(atan(p.y,p.x)*2.+1.));A=mix(A,vec3(1.,.80,.50),ln(r2,24.,px)*(.10+.42*U));}
 if(nr>0.&&up>0.&&abs(wp.x-AX.x)<900.&&abs(wp.y+900.)<1500.){
  // the slim tower on the south bank, waisted and lit from foot to mast
  {vec2 q=wp-vec2(AX.x,-1120.);float LL=dot(L,L),z=dot(q,L)/LL,H=980.*up;float d=dot(q,vec2(-L.y,L.x))/sqrt(LL);
   float v=z/H,r=15.+36.*pow(abs(v-.62)/.62,1.7);if(v>-.1&&v<1.4){
    float a=cov(abs(d)-r,px)*sat(z*sqrt(LL)/px+.5)*sat((H-z)*sqrt(LL)/px+.5);
    vec3 tc=mix(vec3(1.,.50,.26),mix(vec3(1.,.84,.50),vec3(.42,.90,.92),smoothstep(.45,.95,v)),smoothstep(0.,.45,v));
    float ph=asin(clamp(d/r,-1.,1.))*1.9;float f=px/(sqrt(LL)*60.);
    float la=max(pul(z/60.+ph*.5,.34,f),pul(z/60.-ph*.5,.34,f));
    vec3 t=tc*(.28+.95*la)*(.65+.5*sqrt(max(0.,1.-d*d/(r*r))));
    A+=tc*.26*exp(-max(abs(d)-r,0.)/34.)*smoothstep(-.05,.1,v)*smoothstep(1.25,.8,v)*up;
    A=mix(A,t,a*up);A=mix(A,vec3(1.,.72,.5),ln(abs(d),2.2,px)*step(1.,v)*step(v,1.22)*up);}}
 }
 // cable bridges over the main river
 if(px<24.){float bx0=floor(wp.x/1500.+.5)*1500.,yc=ryc(bx0);vec2 q=wp-vec2(bx0,yc);if(abs(q.x)<70.&&abs(q.y)<420.){
  vec2 T=L*270.*up;float sd=q.x>T.x?1.:-1.,t=(sd*31.-T.x)/(abs(q.x-T.x)<1.?sd:q.x-T.x);float y0=T.y+(q.y-T.y)*t;
  float on=step(1.,t)*step(abs(y0),205.)*step(24.,abs(y0));float cb=pul(y0/30.+.44,.12,px*t/30.);
  A=mix(A,vec3(1.,.86,.62),on*cb*.75*min(1.,3./t+.3)*up);
  float hh=length(T),lg=1e3,al=0.;for(int i=0;i<2;i++){vec2 a=vec2(i==0?-33.:33.,0.),d=T-a;float m=sat(dot(q-a,d)/dot(d,d)),e=length(q-a-d*m);if(e<lg){lg=e;al=m*hh;}}
  A=mix(A,mix(vec3(1.,.62,.32),vec3(.98,.95,.85),sat(al/hh)),cov(lg-4.5,px)*up);
  A+=vec3(1.,.8,.5)*.5*exp(-dot(q-T,q-T)/500.)*up;}}
 // lamplight in the air
 float wide=smoothstep(9.,55.,alt),g1=gn(p/2600.+9.)*.6+.2,g2=.5;if(wide>0.&&(nr>0.||R<5e4)){g1=mix(g1,gf(p/2600.+9.),wide);if(nr>0.)g2=gf(p/600.);}
 A+=vec3(1.,.64,.32)*(.10+.75*g1*g1+.5*g2*g2*g2)*U*nr*.09*(1.-water*.7);
 A*=mix(1.,.50+.24*g1+.42*md+.62*tw+.35*water,nr);A+=vec3(1.,.60,.30)*(tw*.15*(1.-.8*water)+.03*md+.15*exp(-max(b.x-20.,0.)/150.)*(1.-water)*U*rkA)*nr;
 // from high up: pools of light, the roads out of town and the river
 if(nr<1.&&R<3e5){float land=1.-water*.92,f1=gn(p/max(620.,alt*22.)+5.),f2=gn(p/2300.+9.);float tn=towns(p+(vec2(gn(p/2300.),f2)-.5)*5200.,8200.)*exp(-R/52e3)+1.5*exp(-R*R/9e6)+.7*exp(-R*R/7e7)*(.4+g1);
  float den=tn*(.35+1.1*f1);float gr=.10+.16*f1+1.75*lamps(p,max(alt,px)*4.2,sat(.10+den*.62));vec2 rd2=rad(p,R);float rl=ln(rd2.x,34.,px)*rd2.y*exp(-R/24e3);
  vec3 gl=mix(vec3(.95,.50,.20),vec3(1.,.86,.62),sat(tn*.55))*(.12*tn+min(den,1.5))*gr*.80*(.25+.75*U);gl+=vec3(1.,.74,.42)*(rl*.55*(.4+f1)+.10*rd2.y*exp(-rd2.x/420.-R/40e3));
  A+=gl*land*(1.-nr);}
 {float y=(p.y-uC.y)/uSpan+.5;A=mix(A,vec3(.235,.285,.345),nr*(.10+.24*y*y));}
 return mix(c,A,k);}
float sheep(vec2 p){float d=length(p*vec2(.78,1.))-1.;for(int i=0;i<9;i++){float a=float(i)*.698;d=min(d,length(p-vec2(cos(a)*1.12,sin(a)*.82))-.36);}
 d=min(d,length((p-vec2(1.72,.34))*vec2(.8,1.))-.42);d=min(d,bx(p-vec2(1.45,.72),vec2(.25,.09)));
 for(int i=0;i<4;i++)d=min(d,bx(p-vec2(i<2?-.75+float(i)*.34:.45+float(i-2)*.34,-1.4),vec2(.09,.5)));return d;}
// etched in the wiring, lit in the park
vec3 etch(vec3 c,vec2 p,float px,float k){if(length(p-SHP)>270.+px*3.)return c;float z=mix(87.,58.,smoothstep(.3,1.,k)),sd=sheep((p-SHP)/z)*z;c=mix(c,vec3(.03,.115,.13),cov(sd,px)*(1.-k)*.82);
 c=mix(c,vec3(.075,.20,.155),cov(sd,px)*k*.8);c+=vec3(1.,.74,.42)*.42*k*exp(-abs(sd)/13.);c*=1.-.5*(1.-k)*cov(abs(sheep((p-SHP-vec2(6.,-8.))/z)*z)-8.,max(px,4.));
 return mix(c,vec3(1.,.93,.78),cov(abs(sd)-mix(8.,6.,k),px)*.96);}
// ---- the die ----
// a layer of thick metal over the wiring, H above it: it passes the lens on the way down
vec3 over_(vec3 c,vec2 P,float D,float z,float pit,float w,float H,bool hz,float n){
 float s=1.-H/D;if(s<.04)return c;float q=(hz?P.y:P.x)*s,al=(hz?P.x:P.y)*s,pz=z*s;
 float v=smoothstep(.25,1.1,w/pz);if(v<=0.)return c;
 float i=floor(q/pit+.5),f=q-i*pit;if(i==0.)return c;float h=gh(vec2(i,n)); // the gap is over the middle
 float W=w*(.6+.9*h);float br=al/(pit*9.)+h*7.;float gap=step(.42,gh(vec2(floor(br),i+n)));float jn=(.5-abs(fract(br)-.5))*pit*9.;
 float d=max(abs(f)-W,W*.8-jn);if(gap<.5)return c;
 float f2=f+(hz?W*1.1:-W*1.1);
 c*=1.-.55*v*smoothstep(0.,W,jn)*smoothstep(W*1.5,W*.6,abs(f2));
 float t=f/W;float l=(hz?1.:-1.)*t;vec3 m=mix(vec3(.62,.36,.20),vec3(.98,.76,.47),.45+.35*l*abs(l));m*=.92+.16*gn(vec2(al/w*.18,f/w*7.));
 m+=vec3(1.,.93,.78)*(.55*exp(-pow((l-.80)*9.,2.))+.12*exp(-pow((l-.1)*3.,2.)));m*=1.-.55*smoothstep(-.72,-1.,l);
 // plugs down to the next layer
 vec2 pc=vec2(mod(al,W*2.6)-W*1.3,f);float pd=length(pc)-W*.36;m=mix(m,vec3(.40,.22,.14),cov(pd,pz)*.75*v);m=mix(m,vec3(1.,.86,.6),cov(abs(pd)-W*.06,pz)*.5);
 return mix(c,m,cov(d,pz)*v);}
// ---- light on the wafer: every die is a fine grating, so the lamp comes back in colours that run out from its reflection
float hump(float x){return exp(-x*x);}
vec3 spec(float w){float b=hump((w-.470)/.050);return vec3(hump((w-.625)/.070)+.10*b,.80*hump((w-.553)/.062)+.34*b,.74*b+.10*hump((w-.6)/.09));}
vec3 shine(vec2 W,float id){vec3 l=normalize(vec3(vec2(-8.5,10.5)+uLamp*vec2(8.,6.)-W,16.)),v=normalize(vec3(-W*.9,27.));vec2 h=l.xy+v.xy;float g=length(h);
 vec3 o=vec3(.95,.93,.86)*(1.15*exp(-g*g*60.)+.34*exp(-g*g*7.));
 for(int i=0;i<4;i++){vec2 e=i==0?vec2(1.,0.):i==1?vec2(0.,1.):i==2?vec2(.7071):vec2(.7071,-.7071);float t=abs(dot(h,e)),s=dot(h,vec2(-e.y,e.x));float a=exp(-pow(s/(.05+.46*t),2.))*(i<2?.85:.8);
  float d=(i<2?1.18:.94)*(.96+.09*id);for(int m=1;m<4;m++)o+=spec(d*t/float(m))*a*(m==1?1.:m==2?.72:.45);}
 return mix(vec3(dot(o,vec3(.3,.5,.2))),o,.80);}
float DI=.5;const vec3 CORAL=vec3(.905,.365,.255);
vec3 die(vec2 q,float px,float seed){ // q -.5...5, px in die units
 vec3 c=vec3(.05,.17,.21);float e=max(abs(q.x),abs(q.y));
 vec2 uv,sz;vec4 b=cut(q+.5,1.,3.,uv,sz);float id=gh(b.zw+2.);DI=id;
 vec3 t=film_(id*.55+seed*.35+q.x*.25);vec3 blk=mix(vec3(.08,.27,.30),t*vec3(.95,.8,.72),.42);
 float ln1=sin((id>.5?uv.x*sz.x:uv.y*sz.y)*900.),ln2=sin((id>.5?uv.y*sz.y:uv.x*sz.x)*260.);
 blk*=1.+(.16*ln1*smoothstep(.003,.0008,px)+.14*ln2*smoothstep(.01,.002,px));
 c=mix(c,blk,smoothstep(.002,.005+px,b.y)*step(e,.45));
 vec2 lv=uv*sz,rv=sz-lv;float rel=smoothstep(.006,.0012,px)*step(e,.45);
 c*=1.-.45*rel*smoothstep(.014,.003,min(lv.x,rv.y));c+=vec3(.95,.85,.7)*.16*rel*smoothstep(.0035,.0015,abs(min(rv.x,lv.y)-.0045));
 vec2 u2,s2;vec4 b2=cut(q*11.+7.5,1.,5.,u2,s2);float h2=gh(b2.zw);c=mix(c,c*(.6+.9*h2),smoothstep(.01,.002,px)*step(e,.45)*.7);
 float r2=smoothstep(.0022,.0005,px)*step(e,.45);
 if(r2>0.){ // cells: memory in rows, logic in bands, each a plate with an edge
  vec2 l2=u2*s2/11.,q2=s2/11.-l2;float ed=min(min(l2.x,q2.x),min(l2.y,q2.y));
  float ph=.0032,f=px/ph;float ar=pul(q.x/ph,.62,f)*pul(q.y/ph*1.6,.66,f*1.6);float ba=pul((h2>.7?q.x:q.y)/ph*1.35,.55,f*1.35);
  vec3 tn=.35+.9*film_(h2*.9+seed*.3+u2.y*.10);float tx=h2<.45?ar:ba;c=mix(c,c*mix(vec3(.62),tn*1.75,tx),r2*.62);
  c*=1.-.5*r2*smoothstep(.0034,.0010,min(l2.x,q2.y));c+=vec3(1.,.86,.62)*.20*r2*smoothstep(.0009+px,.0004,abs(min(q2.x,l2.y)-.0016));}
 c=mix(c,vec3(.95,.72,.42),ln(b2.y/11.,.0008,px)*.55*step(e,.45)*smoothstep(.01,.002,px));
 // bond pads
 float al=abs(q.x)>abs(q.y)?q.y:q.x;float pr=e-.473,pa=mod(al,.036)-.018;float pd=max(abs(pr)-.011,abs(pa)-.011);
 float pin=step(abs(al),.45);c=mix(c,vec3(.96,.78,.50)*(1.+.22*(pa-pr*sign(q.x+q.y))/.011*-.5),cov(pd,px)*pin);
 c=mix(c,vec3(.62,.44,.26),cov(length(vec2(pr,pa))-.0052,px)*pin*.6*smoothstep(.004,.001,px));
 return c;}
vec3 waferCol(vec2 l,float px){ // l: from the chosen die, window units
 vec2 c=floor(l/DIE+.5),q=l/DIE-c;vec2 cell=uDie+c;vec2 W=cell*DIE+q*DIE;float R=length(W);
 float full=step(length((abs(cell)+.5)*DIE),7.5);
 float seed=gh(cell+11.);
 float an=atan(W.y,W.x);
 float pd=px/DIE;
 vec3 d=die(q,pd,seed*.25);float id=DI;
 float P=max(abs(q.x),abs(q.y));
 // far off, the blocks of a die are flat plates of film; each sends the lamp back a little differently
 float far=smoothstep(.0006,.012,pd);
 vec3 si=vec3(.40,.47,.485)*(.62+.55*sat(.5+dot(W,LT)/15.))+vec3(.9,.95,.95)*.22*exp(-pow((dot(W,vec2(.64,.77))-5.6+uLamp.x*4.)/1.7,2.));
 vec3 hue=film_(.34+.10*id+.012*R*R*.16+.03*uLamp.y),pl=mix(vec3(.135,.215,.225),hue*vec3(.56,.55,.47),.45)*(.74+.52*id);
 vec3 glow=vec3(0.);if(far>0.&&R<7.9)glow=shine(W,id);
 vec3 flat_=pl+glow*(.50+.22*id)*(.55+.45*step(P,.45));
 vec3 k=mix(d,flat_*(.72+dot(d,vec3(.9))),.86*far+.10*smoothstep(.0001,.0006,pd));
 // streets between the dies, with their little test marks
 k=mix(mix(vec3(.045,.10,.12),si*.55+glow*.25,far),k,smoothstep(.492,.492-.004-pd*.8,P));
 {float al=abs(q.x)>abs(q.y)?q.y:q.x;k+=vec3(.75,.62,.42)*.35*far*step(.487,P)*pul(al*9.,.34,pd*9.);}
 // what the tester has found so far: a round mark for good, a cross for bad
 if(uMap.x>0.&&full>.5){vec4 s=texture2D(uDies,(cell+12.5)/25.);float g=s.g*uMap.x;if(g>.002){float u=.5-P;float bd=bx(q,vec2(.36))-.09*g;float in_=cov(bd,pd);
   float l2=smoothstep(-.11,0.,bd)*(abs(q.x)>abs(q.y)?-sign(q.x)*.62:sign(q.y)*.78);
   vec3 ok=(vec3(.115,.42,.335)+k*vec3(.42,.46,.42))*(1.+l2*.35),no=(CORAL*(.93+.08*id)+glow*.10)*(1.+l2*.40);
   ok=mix(ok,vec3(.90,.97,.88),cov(length(q)-.115*g,pd)*.92);
   float x=abs(abs(q.x)-abs(q.y))*.7071;no=mix(no,vec3(.20,.045,.04),ln(x,.062,pd)*step(P,.27)*.92);
   k=mix(k,mix(no,ok,step(.5,s.r)),in_*g);}
  k+=vec3(1.,.93,.78)*s.b*.85*uMap.x*smoothstep(.62,.1,length(q));}
 k=mix(k,k*.72+vec3(.40,.375,.32),.62*uMap.w*exp(-pow((R-uMap.y)/1.15,2.))*full);
 // the tester itself: a pale frame with needles that come down on one die at a time
 if(uHead.w>0.){vec2 h=W/DIE-uHead.xy;float up=1.-uHead.z;if(max(abs(h.x),abs(h.y))<2.4){vec2 o=vec2(.16,-.20)*(1.+1.5*up);float sh=max(bx(h-o,vec2(.98))-.14,-(bx(h-o,vec2(.56))-.06));k*=1.-.55*uHead.w*smoothstep(.10+.2*up,-.14,sh);
   float e=bx(h,vec2(.98))-.14,i=bx(h,vec2(.56))-.06;vec2 a=abs(h);bool sd=a.x>a.y;float al=sd?h.y:h.x,ac=max(a.x,a.y);float f=(fract(al*5.)-.5)/5.;
   float nd=max(abs(f)-.022,max(abs(ac-.52)-.13-.03*up,a.x>a.y?a.y-.38:a.x-.38));k=mix(k,vec3(1.,.82,.50),uHead.w*cov(nd,pd));
   float d2=max(e,-i);vec2 n=sd?vec2(sign(h.x),0.):vec2(0.,sign(h.y));float l3=dot(n,LT)*(smoothstep(-.12,0.,e)-smoothstep(.12,0.,i));
   vec3 m=mix(vec3(.80,.845,.80)*(1.+.30*l3),CORAL*(1.+.30*l3),cov(abs(ac-.84)-.035,pd));k=mix(k,m,uHead.w*cov(d2,pd));}}
 float on=uLit*step(length(cell-uHov),.1);k=mix(k,k*1.25+.05,on);k=mix(k,vec3(1.,.97,.9),on*ln(abs(P-.455),.022,pd));
 // cut off dies at the rim are printed too, only dimmer; then a bare edge
 float ex=smoothstep(7.60,7.60-.02-px,R);k=mix(si*.75,k*mix(.70,1.,full),ex);
 if(px<.2)k=mix(k,vec3(.030,.070,.085),cov(max(abs(W.x)-(-7.42-W.y)*.70,W.y+7.42),px)); // the notch
 // deep inside: the wiring that is also a street map, under layers of thicker metal
 float z=pd*SC;if(z<900.&&full>.5){vec2 P2=q*SC;float D=uSpan/DIE*SC;
  if(z<330.){float a=smoothstep(330.,60.,z);vec3 w=city(P2,z,0.);
   vec3 tint=k/max(dot(k,vec3(.33)),.05);w=mix(w,mix(w*tint*1.1,k*1.15,.35),smoothstep(12.,60.,z)*.75);
   if(z<30.)w=etch(w,P2,z,0.);
   k=mix(k,w,a);}
  k=over_(k,P2,D,z,5200.,620.,8200.,true,3.);
  k=over_(k,P2,D,z,21000.,2300.,33000.,false,5.);
  k=over_(k,P2,D,z,84000.,7600.,132000.,true,8.);}
 return R<7.86?k:si*.5;}
// ---- the board ----
vec3 gold(vec3 N,float br){vec3 R=reflect(vec3(0.,0.,-1.),N);
 float e=.40+.22*R.y+.95*smoothstep(.72,.96,dot(R,normalize(vec3(-.55,.62,.62))))+.42*smoothstep(.62,.95,dot(R,normalize(vec3(.80,-.25,.52))))+.30*smoothstep(.90,.99,dot(R,normalize(vec3(.1,-.75,.62))));
 vec3 g=mix(vec3(.30,.155,.06),vec3(1.,.76,.38),sat(e*1.2));return (g+vec3(1.,.93,.78)*smoothstep(.75,1.4,e)*.62)*(1.+(br-.5)*.08);}
float ben(float x,float a,float w,float e){return clamp(x-a,0.,w)-clamp(x-a-64.,0.,e);}
vec2 dr_(vec2 p){return p/max(length(p),1e-3);}
vec2 LQ=LT; // the light, turned with the part being drawn
// what a thing h high throws on the board, and the dark line where it touches
void shd(inout vec3 c,vec2 q,vec2 s,float r,float h){vec2 o=vec2(-LQ.x,-LQ.y)*h*.62;float d=min(bx(q-o*.45,s-r),bx(q-o,s-r))-r;
 c*=1.-.60*smoothstep(.16+h*.34,-.10-h*.22,d);c*=1.-.42*smoothstep(.26,0.,bx(q,s-r)-r);}
// a moulded block: flat top, soft edge that takes the light on one side
void bod(inout vec3 c,vec2 q,vec2 s,float r,float bev,vec3 a,float gl,float px){float d=bx(q,s-r)-r;if(d>px)return;
 vec2 k=abs(q)-s+r,sg=sign(q);vec2 n=k.x>0.&&k.y>0.?normalize(k)*sg:k.x>k.y?vec2(sg.x,0.):vec2(0.,sg.y);float l=dot(n,LQ),e=smoothstep(-bev,0.,d);
 vec3 m=a*(1.+.10*dot(q/s,LQ))*(1.+l*e*.62);m+=gl*max(l,0.)*exp(-pow((d+bev*.6)/(bev*.32),2.));c=mix(c,m,cov(d,px));}
// solder wetted up the end of a part: bright near the metal, dark where it thins to the pad
void sol(inout vec3 c,vec2 q,vec2 s,float px){float d=bx(q,s-.10)-.10;if(d>.12+px)return;c=mix(c,vec3(.80,.60,.32)*.9,cov(d-.07,px));if(d>px)return;
 vec2 n=q/s;float l=dot(n,LQ),u=max(abs(n.x),abs(n.y));vec3 m=mix(vec3(.60,.655,.65),l>0.?vec3(.96,.98,.94):vec3(.20,.26,.28),abs(l)*u*.85);
 vec2 h=q-LQ*s*.42;m+=.55*exp(-dot(h/s,h/s)*16.);c=mix(c,m,cov(d,px));}
void via(inout vec3 c,vec2 q,float r,float px){float v=length(q);if(v>r+px)return;float l=dot(q/max(v,1e-3),LQ);
 c=mix(c,mix(vec3(.50,.31,.13),vec3(1.,.83,.52),.5+.5*l*smoothstep(r*.4,r,v)),cov(v-r,px));c=mix(c,vec3(.02,.065,.065)*(1.-.4*l),cov(v-r*.46,px));}
const vec3 SILK=vec3(.80,.88,.80),TIN=vec3(.80,.83,.80);
// legs along the two long sides
void legs(inout vec3 c,vec2 q,vec2 s,float pt,float px){float o=abs(q.y)-s.y;if(o<-.05||o>.95||abs(q.x)>s.x)return;float n=floor(q.x/pt),f=q.x-(n+.5)*pt;if((abs(n+.5)+.45)*pt>s.x)return;
 float sy=sign(q.y);sol(c,vec2(f,(o-.60)*sy),vec2(pt*.36,.32),px);
 float w=pt*.23,d=max(abs(f)-w,abs(o-.30)-.42);float ly=LQ.y*sy;
 // down from the body, then flat on the pad
 float kn=smoothstep(.16,.30,o)*smoothstep(.46,.32,o);vec3 m=TIN*(.98-.42*kn*step(ly,0.)+.18*kn*step(0.,ly))*(1.-.35*smoothstep(w*.2,w,f*-sign(LQ.x)));m+=.32*exp(-pow((o-.17)/.05,2.));c=mix(c,m,cov(d,px));}
void part(inout vec3 c,vec2 q,float k,float px){
 if(k<2.){vec2 s=k<1.?vec2(.92,.46):vec2(1.02,.58);float e=abs(q.x)-s.x; // resistor, ceramic capacitor
  c=mix(c,SILK,ln(abs(abs(q.y)-s.y-.34),.035,px)*step(abs(q.x),.42)*.85);
  for(int i=0;i<2;i++){float g=i==0?-1.:1.;sol(c,q-vec2(g*(s.x+.10),0.),vec2(.38,s.y+.07),px);}
  shd(c,q,s,.05,k<1.?.42:.80);
  if(k<1.){bod(c,q,s,.05,.07,TIN*.98,.4,px);float d=bx(q,vec2(s.x-.27,s.y));c=mix(c,vec3(.86,.86,.80)*(q.y*LQ.y>0.?1.05:.78),cov(d,px));d=bx(q,vec2(s.x-.27,s.y-.07));c=mix(c,vec3(.070,.085,.095)*(1.+.5*dot(q,LQ))+.10*smoothstep(.30,.0,abs(dot(q,vec2(.8,-.6))+.3)),cov(d,px));}
  else{bod(c,q,s,.09,.16,mix(vec3(.63,.455,.31),TIN,cov(-e-.30,px)*0.+smoothstep(px,-px,-e-.34-.02*sin(q.y*19.))),.30,px);}
  return;}
 if(k<4.){vec2 s=k<3.?vec2(2.25,1.35):vec2(2.15); // chips: legs on two sides, or on four
  c=mix(c,SILK,ln(abs(bx(q,s-.12)),.04,px)*step(s.x-.5,abs(q.x))*(k<3.?1.:0.));
  if(k>2.5){vec2 a=abs(q)-s-.42;c=mix(c,SILK,max(ln(abs(a.x),.04,px)*step(abs(a.y+.20),.24),ln(abs(a.y),.04,px)*step(abs(a.x+.20),.24)));}
  shd(c,q,s+vec2(k>2.5?.5:.0,.5),.05,.28);
  if(k<2.5)legs(c,q,s,.5,px);else{legs(c,q,s,.5,px);vec2 l=LQ;LQ=vec2(l.y,-l.x);legs(c,vec2(q.y,-q.x),s,.5,px);LQ=l;}
  shd(c,q,s,.08,.62);float g=grain(q*1.6,px);vec3 a=vec3(.082,.102,.112)*(.86+.28*g);
  a+=vec3(.10,.135,.14)*smoothstep(2.4,-.4,length((q/s-LQ*.75)*vec2(1.,.8))*1.6);bod(c,q,s,.09,.20,a,.16,px);
  vec2 d=q-vec2(-s.x+.55,s.y-.55);float v=length(d);c=mix(c,vec3(.045,.06,.065)*(1.-.5*dot(d,LQ)/.2),cov(v-.20,px));c+=.13*ln(abs(v-.21),.02,px)*step(dot(d,LQ),0.);
  return;}
 if(k<5.){ // a can with a coral cap edge
  vec2 s=vec2(2.05);float ch=(abs(q.x)+q.y*-1.)*.7071-2.42;for(int i=0;i<2;i++)sol(c,q-vec2(0.,i==0?2.15:-2.15),vec2(.42,.36),px);
  c=mix(c,SILK,ln(abs(max(bx(q,s+.22),ch-.16)),.045,px)*step(.95,abs(q.x)));
  shd(c,q,s-.10,1.8,2.7);
  {float d=max(bx(q,s-.08)-.08,ch);vec3 a=vec3(.085,.105,.11);a*=1.+.9*exp(-pow((d+.08)/.05,2.))*step(0.,dot(q,LQ));c=mix(c,a,cov(d,px));}
  float r=length(q),an=atan(q.y,q.x);vec2 n=q/max(r,1e-3);float l=dot(n,LQ);c*=1.-.5*smoothstep(2.1,1.8,length(q+LQ*.16))*step(1.84,r);
  float br=gn(vec2(r*18.,an*2.))*.6+.4*gn(vec2(r*46.,3.));vec3 al=vec3(.665,.70,.69)*(.93+.14*br);al*=.86+.42*pow(abs(cos(an-2.24)),6.)*smoothstep(0.,.9,r)+.10*pow(abs(cos(an-.75)),12.);
  float w=smoothstep(1.46,1.78,r);al*=1.+l*w*.55;al+=.5*pow(max(l,0.),3.)*exp(-pow((r-1.62)/.05,2.));al*=1.-.4*exp(-pow((r-1.40)/.035,2.))+.2*exp(-pow((r-1.35)/.03,2.));
  al=mix(al,CORAL*(.95+.10*br+l*w*.5)*(.9+.35*pow(abs(cos(an-2.24)),8.)),cov(max(r-1.39,.62-q.x*.94-q.y*.34),px)); // the marked side
  float sc=min(min(abs(q.x),abs(q.y)),9.);al*=1.-.35*ln(abs(sc),.022,px)*step(r,1.05);al+=.16*ln(abs(sc-.045),.02,px)*step(r,1.05);
  c=mix(c,al,cov(r-1.80,px));return;}
 if(k<6.){ // crystal in a drawn can
  vec2 s=vec2(1.55,.02);shd(c,q,vec2(2.40,.86),.85,1.1);float d=bx(q,s)-.86;c=mix(c,SILK,ln(abs(d-.24),.04,px));
  vec2 e=q-vec2(clamp(q.x,-s.x,s.x),0.);vec2 n=e/max(length(e),1e-3);float l=dot(n,LQ);
  vec3 a=vec3(.60,.64,.635)*(1.+.35*l);a+=.35*exp(-pow((d+.07)/.03,2.))*max(l,0.);
  float t=d+.20;a=mix(a,vec3(.70,.735,.72)*(1.+l*.9*smoothstep(-.24,0.,t))*(.97+.06*gn(q*vec2(3.,40.))),cov(t,px));a*=1.-.5*exp(-pow((t-.02)/.03,2.));
  a+=vec3(.26,.27,.25)*smoothstep(.34,.0,abs(q.y-LQ.y*.30-.05*q.x))*smoothstep(.0,-.25,t);c=mix(c,a,cov(d,px));return;}
 if(k<7.){ // film capacitor, a coral box standing on two wires
  vec2 s=vec2(1.72,.80);c=mix(c,SILK,ln(abs(bx(q,s+.18)-.06),.04,px));shd(c,q,s,.10,1.9);float g=grain(q*2.,px);
  bod(c,q,s,.13,.17,CORAL*(.90+.13*g)*(1.+.22*smoothstep(1.5,0.,length(q/s-LQ*.7))),.34,px);
  c=mix(c,CORAL*.72,ln(abs(abs(q.x)-s.x+.34),.022,px)*step(abs(q.y),s.y-.17));return;}
 if(k<8.){ // choke: wire on a core
  vec2 s=vec2(1.55);for(int i=0;i<2;i++)sol(c,q-vec2(i==0?1.58:-1.58,0.),vec2(.34,.95),px);shd(c,q,s,.3,1.3);bod(c,q,s,.34,.16,vec3(.155,.175,.18),.16,px);
  float r=length(q);vec2 n=q/max(r,1e-3);float l=dot(n,LQ);float t=(1.40-r)/.115;vec3 w=mix(vec3(.42,.20,.09),vec3(.97,.63,.36),sat(.55+.5*sin(fract(t)*6.28)*(l>0.?.8:.4)+.3*l));
  w*=1.-.6*smoothstep(1.16,1.0,length(q+LQ*-.16));c=mix(c,vec3(.05,.055,.06),cov(r-1.42,px));c=mix(c,w,cov(r-1.40,px));bod(c,q,vec2(.98),.97,.14,vec3(.20,.22,.225)*(.94+.12*grain(q*2.,px)),.22,px);return;}
 if(k<9.){ // a row of pins
  vec2 s=vec2(5.,.52);shd(c,q,s,.05,1.0);float n=floor(q.x),f=q.x-n-.5;bod(c,q,s,.05,.08,vec3(.075,.092,.10),.14,px);
  if(abs(q.x)<5.&&abs(q.y)<.54){vec2 g=vec2(f,q.y);float ch=abs(f)+abs(q.y)*0.-.44;c*=1.-.55*cov(-ch,px);c*=1.-.6*smoothstep(.34,.16,bx(g+LQ*.22,vec2(.14)));bod(c,g,vec2(.17),.03,.06,vec3(.86,.64,.32),.7,px);}return;}
 // trimmer: a brass screw in a pale box
 {vec2 s=vec2(1.12);for(int i=0;i<3;i++)sol(c,q-vec2(i==0?0.:i==1?-.7:.7,i==0?1.2:-1.2),vec2(.26,.28),px);shd(c,q,s,.08,1.2);bod(c,q,s,.10,.13,vec3(.80,.845,.79),.12,px);
  float r=length(q);float l=dot(q/max(r,1e-3),LQ);c*=1.-.45*exp(-pow((r-.80)/.05,2.));vec3 b=gold(normalize(vec3(q/max(r,1e-3)*smoothstep(.52,.76,r)*.8,1.)),gn(vec2(r*30.,1.)))*.94;
  vec2 t=rt(.62)*q;float sl=bx(t,vec2(.60,.095));b=mix(b,vec3(.17,.10,.05)*(1.+.8*step(0.,-t.y*LQ.y)),cov(sl,px));b+=.35*ln(abs(sl-.02),.018,px)*step(t.y,0.);c=mix(c,b,cov(r-.76,px));
  float a=atan(q.y,q.x);c=mix(c,vec3(.12,.30,.25),ln(abs(r-.97),.025,px)*step(.2,fract(a*2.9)));}
}
// x, y, kind, quarter turn
const int NP=34;
const vec4 PT[NP]=vec4[NP](
 vec4(-13.0,4.0,3.,0.),vec4(-14.3,-1.0,1.,0.),vec4(-11.3,-1.0,0.,0.),vec4(13.1,5.6,4.,0.),vec4(13.2,1.75,5.,0.),vec4(12.0,-1.0,6.,0.),vec4(15.5,-1.35,9.,0.),vec4(11.7,-3.35,0.,0.),vec4(-4.6,12.4,2.,0.),vec4(-0.4,11.6,1.,0.),vec4(-0.4,13.4,0.,0.),vec4(3.0,12.4,6.,1.),vec4(6.4,12.2,7.,0.),vec4(20.4,3.0,8.,1.),vec4(25.0,8.5,3.,0.),vec4(25.5,1.5,4.,0.),vec4(31.0,2.0,4.,0.),vec4(24.6,-5.0,2.,1.),vec4(29.5,-5.4,7.,0.),vec4(20.0,-9.5,1.,1.),vec4(21.9,-9.5,0.,1.),vec4(33.0,9.0,5.,1.),vec4(36.0,-3.0,6.,1.),vec4(-22.0,8.5,4.,0.),vec4(-27.5,8.5,4.,0.),vec4(-21.6,2.4,7.,0.),vec4(-27.0,1.0,2.,0.),vec4(-34.0,3.4,3.,0.),vec4(-23.4,-5.0,6.,0.),vec4(-28.5,-5.4,0.,1.),vec4(-31.0,-5.4,1.,1.),vec4(-34.8,-6.0,9.,0.),vec4(14.0,13.5,8.,0.),vec4(-13.5,13.4,5.,0.));
// n tracks side by side from o, along +x for len, stepping over by w at a; they end in vias
void bus(inout vec3 c,vec2 q,float n,float pt,float a,float w,float len,float st,float px){
 float hw=pt*.17;if(q.x<-1.||q.x>len+n*abs(st)+1.||q.y<min(w,0.)-1.||q.y>n*pt+max(w,0.)+1.)return;
 float y=q.y-clamp(q.x-a,0.,abs(w))*sign(w);bool dg=q.x>a&&q.x<a+abs(w);float i=floor(y/pt);if(i<0.||i>=n)return;float f=(y-(i+.5)*pt)*(dg?.7071:1.);float e=len+i*st;
 vec2 nn=dg?normalize(vec2(-sign(w),1.)):vec2(0.,1.);float m=cov(q.x-e,px)*cov(-q.x,px);
 c=mix(c,vec3(.030,.170,.140),m*ln(abs(f),hw*1.75,px)*.62);float l=f/hw*dot(nn,LQ);c=mix(c,vec3(.115,.435,.335)*(1.+.40*clamp(l,-1.,1.)),m*ln(abs(f),hw,px));
 vec2 v=vec2(q.x-e,q.y-(i+.5)*pt-(e>a?clamp(e-a,0.,abs(w))*sign(w):0.));c=mix(c,vec3(.030,.170,.140),cov(length(v)-pt*.56,px)*.8);via(c,v,pt*.40,px);}
const vec2 POUR=vec2(42.,18.8);
vec3 board(vec2 p,vec2 l,float px){
 float r=length(p);
 float wv=(pul(p.x*.9,.5,px*.9)-.5)*(pul(p.y*.9,.5,px*.9)-.5);
 vec3 c=mix(vec3(.030,.205,.190),vec3(.050,.285,.245),gf(p/22.))*(1.+.16*wv)*(1.+.10*dot(p,LT)/90.);
 float pd=bx(p,POUR-3.)-3.;
 // buses with 45 degree bends, under a coat of lacquer
 if(pd>-1.)for(int i=0;i<3;i++){vec2 q=i==0?p:i==1?p.yx+vec2(31.,7.):-p+vec2(11.,63.);float a=-34.+float(i)*9.,w=18.+float(i)*6.,x2=w*.7;float y=q.y+ben(q.x,a,w,x2);
  bool dg=(q.x>a&&q.x<a+w)||(q.x>a+64.&&q.x<a+64.+x2);float sc=dg?.7071:1.;
  float pt=2.5,n=floor(y/pt),f=(y-(n+.5)*pt)*sc;float h=gh(vec2(n,float(i)+floor((q.x+60.)/150.)));float on=step(.34,h);float end=(h-.6)*170.;float dx=(q.x-end)*(h>.7?1.:-1.);
  float m=on*cov(dx,px);float sg=i==2?-1.:1.;c*=1.-.30*m*ln(abs(f+.42*sg),.46,px);c=mix(c,vec3(.095,.40,.325)*(1.+.42*clamp(f*sg/.46,-1.,1.)),ln(abs(f),.46,px)*m);
  vec2 e=vec2(q.x-end,q.y-((n+.5)*pt-ben(end,a,w,x2)));if(dg)e=vec2(9.);float v=length(e);float lv=dot(e/max(v,1e-3),i==1?LT.yx:LT*sg);
  c=mix(c,mix(vec3(.62,.40,.18),vec3(1.,.84,.54),.5+.5*lv*smoothstep(.45,.95,v)),cov(v-.98,px)*on);c=mix(c,vec3(.03,.09,.10)*(1.-.4*lv),cov(v-.42,px)*on);}
 // the ground plane round the window: copper right under the lacquer, with tracks cut through it
 if(pd<1.){vec3 g=mix(vec3(.060,.305,.238),vec3(.078,.355,.272),gf(p/7.))*(1.+.035*wv)*(1.+.05*(grain(p*.8,px)-.5));
  c=mix(c,vec3(.026,.155,.135),cov(pd,px));float in_=pd+.55;g*=1.+.30*exp(-pow((in_+.05)/.07,2.))*sign(dot(p/POUR,LT));
  LQ=LT;
  // vias that tie the planes together, thinner on the ground than the tracks
  {vec2 s=vec2(3.1),i=floor(p/s),v=p-(i+.5)*s-(vec2(gh(i+3.),gh(i+5.))-.5)*1.3;if(gh(i+21.)>.52&&r>11.2){float d=length(v);g*=1.-.22*exp(-pow((d-.17)/.05,2.));g=mix(g,vec3(.032,.17,.14),cov(d-.10,px));g+=.10*exp(-pow((d-.20)/.05,2.))*max(dot(v/max(d,1e-3),LT),0.);}}
  // from the window to the parts, and on
  {vec2 l0=LT;LQ=vec2(-l0.x,l0.y);bus(g,vec2(-p.x-7.6,p.y-2.0),8.,.5,9.,0.,2.85,0.,px);bus(g,vec2(-p.x-15.8,p.y-2.0),8.,.5,1.0,-3.,9.,.6,px);
   LQ=vec2(l0.y,l0.x);bus(g,vec2(p.y-6.7,p.x+15.0),8.,.5,1.,2.4,5.6,.55,px);LQ=vec2(-l0.y,l0.x);
   LQ=l0;bus(g,vec2(p.x-7.4,p.y-2.9),6.,.40,1.6,1.9,4.4,.5,px);bus(g,vec2(p.x-8.2,p.y+.1),4.,.46,7.,0.,13.,-.5,px);bus(g,vec2(p.x-14.6,p.y-3.3),6.,.46,1.2,3.0,13.,-.7,px);
   LQ=vec2(l0.y,l0.x);bus(g,vec2(p.y-7.2,p.x+5.7),8.,.44,1.4,-1.6,4.4,.0,px);bus(g,vec2(p.y-7.6,p.x-1.6),7.,.44,2.,1.6,7.6,-.5,px);LQ=vec2(-l0.y,l0.x);bus(g,vec2(-p.y-7.6,p.x+3.),9.,.42,2.6,3.2,8.4,-.6,px);LQ=l0;}
  // every finger comes out through the ring to a via of its own
  if(r<10.7){float a=atan(p.y,p.x)*48./6.2832,i=floor(a),f=(a-i-.5)*r*6.2832/48.,R1=mod(i,2.)<.5?9.72:10.16;float d=max(abs(f)-.075,r-R1);
   g=mix(g,vec3(.028,.16,.135),cov(min(d-.10,length(vec2(f,r-R1))-.31),px)*.85);g=mix(g,vec3(.13,.46,.35),cov(d,px));float t=(i+.5)*6.2832/48.;via(g,p-vec2(cos(t),sin(t))*R1,.205,px);}
  g=mix(g,SILK,ln(abs(r-10.62),.045,px)*.9*smoothstep(3.9,4.1,min(abs(p.x)+.6,abs(p.y-.6)))*smoothstep(-2.6,-2.2,p.y+step(0.,p.x)*99.));g=mix(g,SILK,cov(bx(rt(-.785)*p-vec2(0.,10.95),vec2(.22)),px)*.9);
  c=mix(c,g,cov(in_,px));}
 // small parts
 vec2 g=floor((p+17.)/34.);float h=gh(g*1.37+6.3);vec2 q=p-g*34.-(vec2(gh(g+2.),gh(g+8.))-.5)*9.;
 if(length(g*vec2(1.,1.4))>1.6&&h>.36){float h9=fract(h*57.);vec2 s=h>.8?vec2(5.+5.*h9):h>.58?vec2(7.+6.*h9,3.6+2.*h9):vec2(2.4+1.6*h9,1.2+.9*h9);
  float bh=h>.58?1.6:1.;
  c*=1.-.62*smoothstep(2.2,-1.2,bx(q-vec2(1.5,-1.8)*bh,s))-.18*smoothstep(7.,0.,bx(q-vec2(2.,-2.4),s+1.));
  if(h>.58){bool sd=abs(q.x)/s.x>abs(q.y)/s.y&&h>.8;float al=sd?q.y:q.x;float ot=sd?abs(q.x)-s.x:abs(q.y)-s.y;float am=mod(al,1.6)-.8;float pn=max(abs(ot-.8)-1.,abs(am)-.36);
   vec3 tin=mix(vec3(.42,.48,.49),vec3(.93,.95,.92),smoothstep(1.6,.1,ot)*(.6+.4*smoothstep(.36,-.2,abs(am+.1))));c=mix(c,vec3(.52,.46,.30),cov(max(abs(ot-1.2)-1.2,abs(am)-.5),px)*step(abs(al),(sd?s.y:s.x)-.6)*.8);c=mix(c,tin,cov(pn,px)*step(abs(al),(sd?s.y:s.x)-.6));}
  else{float en=bx(q,s+vec2(1.2,.1));c=mix(c,vec3(.80,.83,.80)*(.72+.5*sat(q.y/s.y*.5+.5)),cov(en,px));}
  vec3 bd=h>.58?vec3(.075,.105,.125):h>.47?vec3(.62,.39,.22):vec3(.085,.115,.135);float b=bx(q,s);vec2 u=q/s;
  bd*=.86+.28*sat(.5+dot(u,LT)*.45)+.10*(grain(p,px)-.5);
  float eg=smoothstep(-.9,-.1,b);vec2 nn=abs(u.x)>abs(u.y)*s.x/s.y*0.+abs(u.y)?vec2(sign(u.x),0.):vec2(0.,sign(u.y));bd+=eg*(dot(nn,LT)>0.?vec3(.20,.24,.25):vec3(-.04));
  if(h>.58)bd+=vec3(.16,.22,.25)*smoothstep(.55,.0,abs(dot(u,vec2(.7,-.4))+.55))*.35;
  c=mix(c,bd,cov(b,px));
  if(h>.58){float dt=length(q-vec2(-s.x+1.6,s.y-1.6));c=mix(c,vec3(.035,.05,.06),cov(dt-.62,px));c=mix(c,vec3(.24,.29,.31),ln(abs(dt-.66),.09,px)*step(q.y,s.y-1.6));}}
 // the parts round the window, each placed by hand
 if(abs(p.x)<41.&&p.y>-15.&&p.y<18.)for(int i=0;i<NP;i++){vec4 t=PT[i];vec2 d=p-t.xy;vec2 m=t.z==8.?(t.w>.5?vec2(2.,6.):vec2(6.,2.)):vec2(4.2);if(abs(d.x)>m.x||abs(d.y)>m.y)continue;
  if(t.w>.5){LQ=vec2(LT.y,-LT.x);d=vec2(d.y,-d.x);}else LQ=LT;part(c,d,t.z,px);}
 LQ=LT;
 // the lamp on the lacquer
 {vec2 h=p-vec2(-11.,9.)-uLamp*vec2(7.,5.);c+=vec3(.55,.80,.70)*.085*exp(-dot(h,h)/90.)*smoothstep(9.,9.6,r);}
 c*=1.-.62*smoothstep(1.5,-.2,length(p-vec2(.62,-.78)*.55)-9.12)*step(9.1,r);c+=vec3(.55,.36,.18)*.10*smoothstep(1.3,0.,r-9.1)*step(9.1,r);
 if(r<9.2+px){float an=atan(p.y,p.x);vec2 dr=p/max(r,1e-3);
  // bevelled gold: two shoulders and a flat, turned on a lathe
  float x=(r-8.72)/.40;float sl=sign(x)*smoothstep(.34,.98,abs(x));float tr=gn(vec2(r*min(26.,.5/px),an*6.))*.7+.3*gn(vec2(r*min(70.,.5/px),an*2.));
  vec3 N=normalize(vec3(dr*(sl*.92+(tr-.5)*.03),1.05-abs(sl)*.45));vec3 go=gold(N,tr);
  go*=1.+.30*pow(abs(cos(an*1.-2.25)),10.)*(1.-abs(sl))+.18*pow(abs(cos(an-.6)),14.)*(1.-abs(sl));go*=1.-.45*ln(abs(x+.34),.05,px/.40);go+=vec3(1.,.9,.7)*.25*ln(abs(x+.28),.03,px/.40);
  c=mix(c,go,cov(r-9.12,px));
  // the well, its wall in shade, and gold fingers round it
  float wl=cov(r-8.32,px);vec3 we=vec3(.040,.085,.105)*(1.+.9*smoothstep(-.2,1.,-dot(dr,LT)));
  float fa=an*96./6.2832,ff=(fract(fa)-.5)*r*6.2832/96.;we=mix(we,mix(vec3(.55,.36,.17),vec3(.98,.76,.44),sat(.5-dot(dr,LT)*.6)),cov(max(abs(ff)-.14,abs(r-8.20)-.11),px));
  we*=1.-.6*smoothstep(8.02,8.34,length(p-vec2(.10,-.13)))*step(0.,dot(dr,LT));c=mix(c,we,wl);}
 if(r<8.36){
  if(r<8.+px){vec3 w=waferCol(l,px);w*=mix(1.,smoothstep(8.2,6.9,r),.35);
   w+=vec3(.7,.85,.85)*.30*ln(abs(r-7.95),.035,px)*sat(.4+dot(p/r,LT));c=mix(c,w,cov(r-8.,px));}
  // bond wires from the fingers to the rim of the silicon, and their shadows
  if(r>7.45){for(int i=0;i<2;i++){vec2 o=i==0?vec2(.07,-.10):vec2(0.);vec2 pp=p-o*sat((8.2-r)*(r-7.6)*12.);float rr=length(pp),a=atan(pp.y,pp.x)*96./6.2832,f=(fract(a)-.5)*rr*6.2832/96.;float al=max(7.64-rr,rr-8.2);
    float wd=.026,v=cov(max(abs(f)-wd,al),px);float bl=cov(min(length(vec2(f,rr-7.64)),length(vec2(f,rr-8.2)))-.062,px);
    if(i==0)c*=1.-.45*max(v,bl);else{float hl=sat(.5+f/wd*.5*(dot(vec2(-dr_(p).y,dr_(p).x),LT)>0.?1.:-1.));c=mix(c,mix(vec3(.58,.36,.16),vec3(1.,.86,.58),hl)*(1.+.35*exp(-pow((rr-7.95)*9.,2.))),v);c=mix(c,vec3(1.,.80,.48)*(.85+.3*hl),bl);}}}}
 return c;}
`;
// from very high up: one picture of the land, drawn by the globe while it is round and by the ground from where it is flat, so there is nothing to join.
// Points are metres east and north of the stop, seen from straight above it.
export const AT={hou:[29.7163,-95.4092],gz:[23.13,113.26]};
// mountain spines, longitude and latitude
export const SPINES=[[[-73,-50],[-71,-38],[-69.5,-28],[-68,-20],[-75,-12],[-78.5,-3],[-76,4],[-73.5,8]],[[-150,62],[-137,60],[-125,54],[-117,49],[-111,43],[-106,38],[-105,32]],[[-122,48],[-121,41],[-118.5,36]],[[-104,25],[-99,19],[-91,15]],[[72,36],[78,33],[86,28.5],[95,29]],[[68,36],[75,41],[85,44]],[[80,36],[92,35],[100,33]],[[6,44.5],[8,46.3],[13,47]],[[-1,42.7],[1,42.6]],[[22,48],[25,46]],[[40,43.2],[47,41.6]],[[36,38],[44,38],[50,33],[56,28.5]],[[59,66],[59,56],[57,52]],[[7,61],[12,64],[18,68]],[[-5,32],[3,35.5]],[[37,12],[39,8]],[[36,0],[35,-7]],[[29,-29],[27,-31]],[[147,-37],[150,-33],[152,-28],[146,-19]],[[168.3,-44.7],[171.5,-43]],[[175.6,-39.2],[175.7,-39]],[[138,36.5],[140,38]],[[100,56],[112,58],[130,63],[142,66]],[[88,50],[98,51]],[[-81,36],[-76,41]],[[101,-1],[98,3]],[[138,-4.2],[145,-6]],[[159,56],[161,59]]];
// rivers in km from the stop: the Pearl and its arms; the Mississippi and the Texan rivers
const RIVER={gz:[[[30,-104],[24,-62],[9,-26],[2,-6]],[[-4,-112],[-26,-60],[-60,-14],[-150,22],[-262,34],[-420,92],[-640,60]],[[9,-26],[-26,-22],[-60,-14]],[[2,-6],[-24,40],[-14,130],[-60,230]],[[24,-40],[84,-24],[150,42],[236,150]]],
 hou:[[[640,-120],[560,-30],[470,70],[452,260],[520,480],[440,760]],[[-40,-122],[-90,20],[-210,170],[-420,330]],[[52,-20],[36,120],[-60,320]],[[150,-10],[168,170],[120,330]],[[-262,-420],[-460,-300],[-640,-60],[-900,40]]]};
const HALF=4.2e6,CELLS=640;
let coastP=null;export const dropCoast=()=>{coastP=null}; // it is large, so let go of it once the globe and both regions are made
export const coastline=()=>coastP||=fetch('./lib/coast.json').then(r=>r.json()).then(j=>j.map(f=>{const r=[];let a=0,b=0;for(let i=0;i<f.length;i+=2)r.push([(a+=f[i])/10,(b+=f[i+1])/10]);return r}));
// the coast round a stop, measured once: km to the shore (sea positive), km to a river, and how mountainous. Made in short turns, so nothing waits for it
const REG={};export const region=k=>REG[k]||=(async()=>{const land=await coastline(),n=CELLS,cell=2*HALF/n,rad=Math.PI/180,RE=6.371e6,[la0,lo0]=AT[k],s0=Math.sin(la0*rad),c0=Math.cos(la0*rad);
 let t0=performance.now();const rest=async()=>{if(performance.now()-t0>5){await new Promise(r=>setTimeout(r));t0=performance.now()}};
 // in cells from the corner; what is round the back of the Earth is folded out past the edge, so every shore stays closed
 const at=(lo,la)=>{const f=(lo-lo0)*rad,sl=Math.sin(la*rad),cl=Math.cos(la*rad),cf=Math.cos(f);let x=cl*Math.sin(f),y=sl*c0-cl*s0*cf;const z=sl*s0+cl*c0*cf;if(z<0){const h=(1-z)/Math.max(1e-6,Math.hypot(x,y));x*=h;y*=h}return[(x*RE+HALF)/cell-.5,(y*RE+HALF)/cell-.5]};
 const dist=new Float32Array(n*n).fill(1e3),riv=new Float32Array(n*n).fill(1e3),mt=new Float32Array(n*n).fill(1e3),odd=new Uint8Array(n*(n+1));
 const seg=(o,x0,y0,x1,y1,R)=>{const a=Math.max(0,Math.ceil(Math.min(x0,x1)-R)),b=Math.min(n-1,Math.floor(Math.max(x0,x1)+R)),c=Math.max(0,Math.ceil(Math.min(y0,y1)-R)),d=Math.min(n-1,Math.floor(Math.max(y0,y1)+R)),dx=x1-x0,dy=y1-y0,q=1/(dx*dx+dy*dy||1);
  for(let j=c;j<=d;j++)for(let i=a;i<=b;i++){const u=i-x0,v=j-y0,t=Math.min(1,Math.max(0,(u*dx+v*dy)*q)),e=u-dx*t,f=v-dy*t,g=e*e+f*f,m=j*n+i;if(g<o[m])o[m]=g}};
 const line=(o,l,R)=>{for(let i=1;i<l.length;i++)seg(o,...l[i-1],...l[i],R)};
 for(const f of land){const l=f.map(p=>at(...p));l.push(l[0]);for(let i=1;i<l.length;i++){const[x0,y0]=l[i-1],[x1,y1]=l[i];
   for(let j=Math.max(0,Math.ceil(Math.min(y0,y1))),e=Math.min(n-1,Math.ceil(Math.max(y0,y1))-1);j<=e;j++)odd[j*(n+1)+Math.min(n,Math.max(0,Math.ceil(x0+(x1-x0)*(j-y0)/(y1-y0))))]^=1;
   if(Math.max(x0,x1)>-4&&Math.min(x0,x1)<n+4&&Math.max(y0,y1)>-4&&Math.min(y0,y1)<n+4&&Math.hypot(x1-x0,y1-y0)<60)seg(dist,x0,y0,x1,y1,3);if(!(i&1023))await rest()}await rest()}
 for(const r of RIVER[k])line(riv,r.map(p=>p.map(v=>(v*1e3+HALF)/cell-.5)),7);
 for(const l of SPINES){const q=l.map(p=>at(...p));if(q.some(p=>p[0]>-20&&p[0]<n+20&&p[1]>-20&&p[1]<n+20))line(mt,q,30);await rest()}
 for(let i=0;i<n*n;i++)dist[i]=Math.sqrt(dist[i]);await rest();
 // further out than that, from one cell to the next
 const D2=Math.SQRT2;for(let j=0;j<n;j++){for(let i=0;i<n;i++){const m=j*n+i;let v=dist[m];if(i)v=Math.min(v,dist[m-1]+1);if(j){v=Math.min(v,dist[m-n]+1);if(i)v=Math.min(v,dist[m-n-1]+D2);if(i<n-1)v=Math.min(v,dist[m-n+1]+D2)}dist[m]=v}if(!(j&63))await rest()}
 for(let j=n-1;j>=0;j--){for(let i=n-1;i>=0;i--){const m=j*n+i;let v=dist[m];if(i<n-1)v=Math.min(v,dist[m+1]+1);if(j<n-1){v=Math.min(v,dist[m+n]+1);if(i<n-1)v=Math.min(v,dist[m+n+1]+D2);if(i)v=Math.min(v,dist[m+n-1]+D2)}dist[m]=v}if(!(j&63))await rest()}
 // a coast that goes round the far side comes out inside out, so go by the stop, which is on land
 let flip=0;for(let i=0,j=n>>1;i<=n>>1;i++)flip^=odd[j*(n+1)+i];flip^=1;
 const out=new Uint16Array(n*n*4),H=THREE.DataUtils.toHalfFloat,km=cell/1e3;
 for(let j=0;j<n;j++){let o=flip;for(let i=0;i<n;i++){o^=odd[j*(n+1)+i];const m=j*n+i,g=Math.sqrt(mt[m])*km;out[m*4]=H((o?-1:1)*Math.min(400,dist[m]*km));out[m*4+1]=H(Math.min(90,Math.sqrt(riv[m])*km));out[m*4+2]=H(Math.exp(-g*g/3.2e4));out[m*4+3]=H(1)}if(!(j&15))await rest()}
 return out})();
export const regionTex=async k=>{const t=new THREE.DataTexture(await region(k),CELLS,CELLS,THREE.RGBAFormat,THREE.HalfFloatType);t.minFilter=t.magFilter=THREE.LinearFilter;t.needsUpdate=true;return t};
const RIVS=['hou','gz'].map(k=>RIVER[k].flatMap((r,q)=>r.slice(1).map((b,i)=>{const w=q?1.5:k==='hou'?2.2:3.4,f=v=>(v*1e3).toFixed(1);return[`vec4(${[...r[i],...b].map(f)})`,`vec2(${f(w*(1-.75*i/r.length))},${f(w*(1-.75*(i+1)/r.length))})`]})));
const NR=RIVS[0].length,NA=NR+RIVS[1].length;
export const LAND=/*glsl*/`
#define LAND
uniform highp sampler2D uReg;uniform float uHou; // uHou: 1 round Houston, 0 round Guangzhou
const vec4 RVS[${NA}]=vec4[${NA}](${RIVS.flat().map(r=>r[0])});const vec2 RVW[${NA}]=vec2[${NA}](${RIVS.flat().map(r=>r[1])});
float gD,gDet; // metres to the shore, sea positive; and how light or dark the detail is here, about 1
vec3 nd(vec2 p){vec2 i=floor(p),f=p-i,u=f*f*(3.-2.*f),v=6.*f*(1.-f);float a=gh(i),b=gh(i+vec2(1,0)),c=gh(i+vec2(0,1)),d=gh(i+vec2(1,1)),e=a-b-c+d;return vec3(a+(b-a)*u.x+(c-a)*u.y+e*u.x*u.y,v*(vec2(b-a,c-a)+e*u.yx));}
// ribs that run across d, about one to a cell and kept in step with each other: x is how high, y which side of the crest. Spurs on a hillside, swell on the sea
vec2 rib(vec2 p,vec2 d){vec2 i=floor(p),f=p-i,a=vec2(0.);for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 o=vec2(x,y);float h=gh(i+o);vec2 q=f-o-.15-.7*vec2(h,fract(h*57.31));float w=max(0.,1.-dot(q,q)*.76),m=dot(q,d)*6.283;a+=vec2(cos(m),sin(m))*w*w;}return a/max(length(a),.22);}
vec4 reg(vec2 p){return texture2D(uReg,p/${(2*HALF).toFixed(1)}+.5);}
float shore(vec2 p,float px,vec4 r){float d=r.x*1e3,m=d;
 if(uHou>.5){d=max(d,1.5e4-length((p-vec2(56e3,-34e3))*vec2(1.,.62)));d=max(d,9e3-length(p-vec2(212e3,2e3)));}
 else if(length(p)<3e5){ // the Pearl narrows to its head; the map alone would leave a square bay there
  float y=-2.4e4-p.y,e=5.5e3*sqrt(clamp(y/2.2e4,0.,1.))+2.9e4*pow(clamp(y/9e4,0.,1.),1.6)-abs(p.x-mix(9e3,34e3,clamp(y/8e4,0.,1.)));if(y<0.)e=min(e,y);
  d=max(min(d,max(e,max((-9.5e4-p.y)*.6,(abs(p.x-2e4)-1.5e5)*.6))),min(e,(p.y+1.6e5)*.6));}
 // the map is drawn to a tenth of a degree; coves and spits from there down
 float k=smoothstep(3.6e4,1.6e4,abs(d));if(k>0.){float f=(gn(p/2.4e4+13.)-.5)*1.2e4+(gn(p/1.0e4+29.)-.5)*6e3;if(px<2.4e3)f+=(gn(p/4.1e3+3.)-.5)*2.8e3*smoothstep(2.4e3,1.2e3,px);if(px<9e2)f+=(gn(p/1.6e3+5.)-.5)*1.2e3*smoothstep(9e2,4e2,px);if(px<3e2)f+=(gn(p/6e2+8.)-.5)*5e2*smoothstep(3e2,1.4e2,px);d+=f*k;}
 // the long sand bars off Texas
 if(uHou>.5&&px<1.1e3&&abs(m-1.1e4)<1e4){float b=abs(m-1.1e4+(gn(p/3e4)-.5)*6e3+(gn(p/1.1e4+6.)-.5)*3e3)-1.4e3+5e3*smoothstep(.50,.66,gn(p/3.6e4+21.))+3e3*smoothstep(5e2,1.1e3,px);d=min(d,b>0.?b*6.:b);}
 return d;}
vec3 daylight(vec2 p,float px){vec4 r=reg(p);float d=shore(p,px,r);gD=d;gDet=1.;
 float sl=clamp(length(vec2(dFdx(d),dFdy(d)))/px,.4,6.),aa=smoothstep(-1.,1.,d/(px*sl)),big=gn(p/3.1e5+2.)*.62+gn(p/1.05e5+7.)*.38;
 vec3 land=vec3(0.),sea=land;float dl=1.,ds=1.;
 if(aa<1.){
  // hills, and the spurs and gullies water has cut down their sides. Only what the screen can show is drawn; every size of it stays put on the ground
  float mt=r.z,hill=max(smoothstep(.40,.66,gn(p/1.7e5+31.)*.7+big*.3)*smoothstep(-1e4,-7e4,d),mt),lv=log2(4.2e5/px),k0=floor(lv-8.6)+1.,lit=0.,wd=0.,low=0.;vec2 g1=vec2(0.),g2=g1;
  vec2 pw=p+(vec2(gn(p/4.1e4+3.),gn(p/4.1e4+33.))-.5)*2.2e4;
  for(int i=0;i<6;i++){float k=k0+float(i),R=exp2(lv-k),w=smoothstep(8.,14.,R)*smoothstep(300.,150.,R);mat2 m=rt(k*1.3+.4);vec2 q=m*pw*exp2(k)/4.2e5+k*17.3,G=vec2(0.);
   if(i<5){vec3 n=nd(q);G=n.yz*m;if(R>30.){lit+=1.5*dot(G,vec2(-.62,.78))*w*smoothstep(30.,60.,R);low+=(.5-n.x)*w*.5;}}
   float e=smoothstep(8.,13.,R)*smoothstep(76.,48.,R);if(e>0.){vec2 S=g1+g2*.8;S=vec2(S.y,-S.x);S/=length(S)+.35;vec2 v=rib(q*1.15,(m*S)*1.05);lit-=2.5*dot(S,vec2(-.62,.78))*sign(v.y)*pow(abs(v.y),.55)*e*mix(.40,1.,hill);low-=v.x*e*.34;}
   wd+=(gn(q*1.13+vec2(41.,7.))-.5)*smoothstep(8.,14.,R)*smoothstep(300.,150.,R)*.9;g2=g1;g1=G;}
  lit*=mix(.72,1.,hill)*(1.+mt*.45);
  float dry=uHou>.5?smoothstep(-2.0e5,-9.5e5,p.x+(big-.5)*6e5):.55*mt;
  land=mix(vec3(.435,.560,.270),vec3(.620,.670,.360),smoothstep(.30,.70,big));land=mix(land,vec3(.850,.700,.440),dry);land=mix(land,vec3(.60,.52,.42),mt*.6);
  land*=1.+.22*(gn(p/2.2e4+51.)-.5);
  float wood=smoothstep(-.09,.09,wd+hill*.14-dry*.55+(big-.5)*.5+low*.30-.05);
  vec3 wo=mix(vec3(.175,.350,.225),vec3(.270,.440,.240),smoothstep(-.1,.35,wd));land=mix(land,wo,wood*.80);land=mix(land,land*vec3(.80,.90,.84),smoothstep(.15,.6,low)*(1.-wood*.5));
  float s=clamp(lit*.17,-.55,.60);land*=1.+s;land+=vec3(.05,.04,.0)*max(s,0.);dl=(1.+s)*mix(1.12,.72,wood);
  // farmland in strips and squares on the open ground
  float near=smoothstep(2.1e2,1.05e2,px);if(near>0.&&wood<1.){vec2 uv,sz;vec4 b=cut(rt(.05+.4*(1.-uHou))*p,5200.,4.,uv,sz);float id=gh(b.zw),k=near*(1.-wood)*(1.-hill*.6);land*=1.+k*.26*(id-.5);land=mix(land,land*vec3(1.20,1.08,.86),k*.6*step(.70,gh(b.zw+3.)));land*=1.-.16*k*ln(b.x,40.,px);}
  // towns: pale and broken, thick where the visitor is going
  float tw=max(exp(-dot(p,p)/(3.2e4*3.2e4)),.8*smoothstep(.74,.86,gn(p/2.9e4+41.)))*smoothstep(1.2e3,5e2,px);if(tw>.02){vec2 t=rt(.5)*p;float f=gn(t/4.3e3+3.)*.55+gn(rt(.9)*p/1.7e3+3.)*.45*smoothstep(6e2,3e2,px)+.225*smoothstep(3e2,6e2,px);vec3 tc=vec3(.68,.665,.60)*(1.+s*.4)*(.80+.34*f);
   // the same mile blocks the street plan below is cut from
   if(near>0.){vec2 uv,sz,q=p+(vec2(gn(p/7900.+1.),gn(p/7900.+31.))-.5)*2300.*smoothstep(1500.,9000.,length(p)),mi=floor(q/1609.);vec4 b=cut(q,1609.,2.,uv,sz);float id=gh(mi+4.),lot=smoothstep(1.2e2,7e1,px);tc*=1.+near*(.34*(id-.5)-.10+.30*lot*(gh(b.zw)-.5));tc=mix(tc,vec3(.40,.49,.33),near*.55*step(.84,gh(mi+9.)));tc=mix(tc,vec3(.82,.79,.69),near*.55*ln(b.x,30.,px));}
   land=mix(land,tc,smoothstep(.47,mix(.63,.52,near),f+tw*.17-.06)*smoothstep(.02,.30,tw)*mix(.66,.86,near));}
  // big rivers wander, and open out as they come down
  if(r.y<48.){vec2 w=p+(vec2(gn(p/3.1e4+3.),gn(p.yx/2.7e4+19.))-.5)*2.6e4+(vec2(gn(p/7e3+5.),gn(p.yx/7e3+9.))-.5)*7e3;float rv=1e9;for(int i=uHou>.5?0:${NR};i<(uHou>.5?${NR}:${NA});i++){vec2 a=RVS[i].xy,b=RVS[i].zw-a,q=w-a;float t=clamp(dot(q,b)/dot(b,b),0.,1.);rv=min(rv,length(q-b*t)-mix(RVW[i].x,RVW[i].y,t));}
   land=mix(land,vec3(.31,.47,.28)*(1.+s),smoothstep(1.3e4,0.,rv)*.5);land=mix(land,vec3(.235,.420,.445),clamp(1.-rv/px,0.,1.)*.95);}
  // the shore: marsh here, sand there
  float sh=smoothstep(-2.6e3-px*2.5,-px*.5,d);land=mix(land,mix(vec3(.30,.44,.27),vec3(.90,.83,.62),smoothstep(.40,.56,gn(p/6e4+17.))),sh*.7);
 }
 if(aa>0.){float s0=max(d,0.),l2=log2(6e4/px);
  sea=mix(vec3(.140,.285,.365),vec3(.205,.370,.430),gn(p/6.1e5+3.)*.6+gn(p/1.9e5+8.)*.4);
  // swell: crests that run in trains and turn slowly with the wind
  float sw=0.,wa=.75+(gn(p/4.2e5+4.)-.5)*3.;vec2 wd=vec2(cos(wa),sin(wa));
  for(int i=0;i<3;i++){float k=floor(l2-6.)+float(i)+1.,R=exp2(l2-k),w=smoothstep(8.,14.,R)*smoothstep(64.,34.,R);if(w>0.)sw+=rib(p*exp2(k)/6e4+k*9.7,rt(.35*sin(k*2.1))*wd*1.1).x*w*(R>30.?.5:.7);}
  sw*=.35+1.1*smoothstep(.25,.75,gn(p/9e4+61.));ds=1.-.085*sw;sea*=ds;
  float sf=s0*(.55+.9*gn(p/3e4+77.));sea=mix(sea,vec3(.215,.520,.530)*(1.-.10*sw),.74*exp(-sf/2.6e4));sea=mix(sea,vec3(.46,.62,.52)*(1.-.08*sw),.60*exp(-s0/(4.5e3+px)));}
 gDet=mix(dl,ds,aa);return mix(land,sea,aa);}
`;
const CLOUD=/*glsl*/`
// round heads of cloud, r of their full size, run together where they touch: how high above the edge, and which way they face
vec3 puff(vec2 p,float r){vec2 i=floor(p),f=p-i;vec3 o=vec3(1e-6,0.,0.);for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 c=vec2(x,y);float h=gh(i+c+3.7);vec2 q=f-c-.08-.84*vec2(h,fract(h*41.7));float s=r*(.38+.46*fract(h*17.3)),w=exp((s*s-dot(q,q))*11.);o+=vec3(w,q*w);}return vec3(log(o.x)/11.,o.yz/o.x);}
vec3 veil(vec3 c,vec2 p,float span,vec3 hi,vec3 lo){float up=smoothstep(2.0e6,7e5,span),h=smoothstep(1.4e5,4.6e5,span),a=smoothstep(7e3,6e4,span)*smoothstep(0.,.06,up);if(a<=0.)return c;float s=mix(2.2e4,1.5e5,smoothstep(4e4,1.2e6,span));
 vec2 q=p/s+vec2(uTime*.004,0.)+uHou*vec2(3.7,1.9);float n=gf(q+.6*gf(q*1.7+3.)),m=gf(q+vec2(.05,-.05)+.6*gf(q*1.7+3.));
 // high above: fields of cumulus, thick in the middle of a bank and thinning to single heads, and the shade they throw
 float k=smoothstep(.50,.72,n),l=clamp(.5+(n-m)*6.,0.,1.);
 if(h>0.){float lo2=.86-.28*up,z=smoothstep(lo2,lo2+.30,n),z2=smoothstep(lo2,lo2+.30,m),e=0.,sh=0.,t=.5;vec2 u=q+(vec2(gn(q*9.),gn(q*9.+31.))-.5)*.07;const vec2 L=vec2(-.62,.78);
  if(z2>0.)sh=smoothstep(0.,.10,puff(u*8.+vec2(.42,-.42),.8*smoothstep(0.,.05,z2)+z2*.8).x);
  if(z>0.){mat2 r1=rt(.6),r2=rt(1.9);vec3 A=puff(u*8.,.8*smoothstep(0.,.05,z)+z*.8),B=puff(r1*u*19.,1.),C=puff(r2*u*43.,1.);float w=A.x+B.x*.42+C.x*.20+(gn(u*90.)-.5)*.10;e=smoothstep(-.03,.40,w)*mix(.62,1.,smoothstep(.1,.7,z));t=.60+.46*dot(A.yz,L)+.40*dot(B.yz,r1*L)+.30*dot(C.yz,r2*L)+(n-m)*2.2+.30*smoothstep(.1,.6,w);}
  c*=1.-.34*h*a*sh*(1.-e);k=mix(k,e,smoothstep(0.,.5,h));l=mix(l,clamp(t,0.,1.),h);}
 return mix(c,mix(lo,hi,l),k*a*.94);}
`;
const V='varying vec2 vP;void main(){vP=position.xy;gl_Position=vec4(position.xy,0.,1.);}';
const GR='float gg=gh(gl_FragCoord.xy+fract(uTime)*61.)-.5;c+=gg*.018;';

// the painted field: turf bands, lines and numbers
export function fieldTexture(max=8){
 const c=document.createElement('canvas');c.width=2048;c.height=1024;const g=c.getContext('2d'),t=new THREE.CanvasTexture(c);let seed;const rnd=()=>(seed=seed*16807%2147483647)/2147483647;
 const draw=()=>{seed=7;const L=120,wd=53.33,X=y=>((y/L+.06)/1.12)*2048,Y=v=>((v/wd+.12)/1.24)*1024,sx=2048/1.12/L;
 g.fillStyle='#4d8a4b';g.fillRect(0,0,2048,1024);
 for(let i=-2;i<26;i++){g.fillStyle=i&1?'#467c3a':'#689a48';g.fillRect(X(i*5),0,X(5)-X(0)+1,1024);}
 g.globalAlpha=.10;for(let i=0;i<1500;i++){g.fillStyle=i&1?'#e6f0a0':'#123f35';const x=rnd()*2048,y=rnd()*1024;g.beginPath();g.ellipse(x,y,8+rnd()*60,1+rnd()*4,(rnd()-.5)*.3,0,7);g.fill();}g.globalAlpha=1;
 g.fillStyle='#22426b';g.fillRect(X(0),Y(0),X(10)-X(0),Y(wd)-Y(0));g.fillRect(X(110),Y(0),X(10)-X(0),Y(wd)-Y(0));
 // numbers read from the nearer sideline, as they do on a real field; the lines are drawn in the shader
 g.fillStyle='#f3f1e4';g.font='600 64px Outfit,"Avenir Next",sans-serif';g.textAlign='center';g.textBaseline='middle';
 for(let k=1;k<10;k++){const n=String((k<=5?k:10-k)*10),x=X(10+k*10);for(const[v,r]of[[9,Math.PI],[wd-9,0]]){g.save();g.translate(x,Y(v));g.rotate(r);g.scale(1,1.15);g.fillText(n[0],-29,3);g.fillText(n[1],29,3);
  if(k!==5){const d=(k<5?-1:1)*(r?-1:1);g.beginPath();g.moveTo(d*62,-20);g.lineTo(d*62,-4);g.lineTo(d*76,-12);g.fill();}g.restore();}}t.needsUpdate=true;};
 draw();document.fonts?.load('600 64px Outfit','0123456789').then(draw,()=>{});
 t.anisotropy=max;t.colorSpace=THREE.NoColorSpace;return t;}

// how far the globe has turned from the stop, in metres, while the ground is what is drawn
export const DRIFT={value:new THREE.Vector2()};
export function makeGround(renderer){
 const tex=fieldTexture(renderer.capabilities.getMaxAnisotropy());
 const base=()=>({uSpan:{value:1e4},uTime:{value:0},uFade:{value:0},uRes:{value:new THREE.Vector2(1,1)},uRot:{value:0},uC:{value:new THREE.Vector2()},uVeil:{value:1},uReg:{value:null},uDrift:DRIFT});
 const P='uniform float uRot,uVeil;uniform vec2 uC,uDrift;';
 const DY='float dy=smoothstep(11.6,uHou>.5?12.3:12.4,log(uSpan));gDet=1.;vec3 day=dy>0.?daylight(p,px):vec3(0.);';
 // one texel a die: r good or bad, g how far lit, b the flash as the probe lands
 const dies=new THREE.DataTexture(new Uint8Array(25*25*4),25,25);dies.needsUpdate=true;
 const hm=new THREE.ShaderMaterial({depthTest:false,depthWrite:false,vertexShader:V,uniforms:{...base(),uField:{value:tex},uHou:{value:1}},
  fragmentShader:HEAD+P+NOISE+LAND+HOU+CLOUD+`void main(){vec2 u=rt(uRot)*(vP*vec2(uRes.x/uRes.y,1.)*.5);vec2 p=u*uSpan+uC+uDrift;float px=uSpan/uRes.y;${DY}vec3 c=dy<1.?mix(houston(p,px)*mix(1.,gDet,dy),day,dy):day;
   c=veil(c,p,uSpan*uVeil,mix(vec3(.80,.80,.78),vec3(.96,.97,.95),dy),mix(vec3(.33,.42,.50),vec3(.56,.66,.70),dy));c=mix(c,vec3(.02,.06,.09),uFade);${GR}gl_FragColor=vec4(c,1.);}`});
 const cm=new THREE.ShaderMaterial({depthTest:false,depthWrite:false,vertexShader:V,uniforms:{...base(),uHou:{value:0},uK:{value:0},uMode:{value:0},uDie:{value:new THREE.Vector2()},uOff:{value:new THREE.Vector2()},uHov:{value:new THREE.Vector2(99,99)},uLit:{value:0},uLamp:{value:new THREE.Vector2()},uMap:{value:new THREE.Vector4(0,0,0,0)},uHead:{value:new THREE.Vector4(0,0,0,0)},uDies:{value:dies}},
  fragmentShader:HEAD+P+NOISE+LAND+CHIP+CLOUD+`void main(){vec2 u=rt(uRot)*(vP*vec2(uRes.x/uRes.y,1.)*.5);vec3 c;float px=uSpan/uRes.y;
   if(uMode<.5){vec2 l=u*uSpan+uOff;c=board(l+uDie*DIE,l,px);}else{vec2 p=u*uSpan+uC+uDrift;${DY}if(dy<1.)c=city(p,px,uK)*mix(1.,gDet,dy);if(px<60.)c=etch(c,p,px,uK);if(dy>0.)c=mix(c,day,dy);
    c=veil(c,p,uSpan*uVeil,mix(vec3(.42,.50,.58),vec3(.96,.97,.95),dy),mix(vec3(.10,.18,.27),vec3(.56,.66,.70),dy));}
   c=mix(c,vec3(.02,.06,.09),uFade);${GR}gl_FragColor=vec4(c,1.);}`});
 const quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2),hm);quad.frustumCulled=false;
 const scene=new THREE.Scene();scene.add(quad);const cam=new THREE.Camera();const sz=new THREE.Vector2();
 const draw=(m,t)=>{quad.material=m;m.uniforms.uTime.value=t;renderer.getDrawingBufferSize(sz);m.uniforms.uRes.value.copy(sz);renderer.render(scene,cam);};
 return{hou:hm.uniforms,chip:cm.uniforms,tex,DIE:.62,SC:6e5,
  houston:t=>draw(hm,t),chipDraw:t=>draw(cm,t),compile:async k=>{const q=k==='hou'?hm:cm,t=await regionTex(k==='hou'?'hou':'gz');q.uniforms.uReg.value=t;renderer.initTexture(t);quad.material=q;return renderer.compileAsync(scene,cam);}};}
// the same field and stands, as the floor of the 3D stadium
export const FLOOR=NOISE+HOU;
