/**
 * Matières vivantes, dessinées par la puce graphique (SkSL, le langage de Skia).
 * Chaque matière donne `back`, le fond de l'écran, et `zone`, la zone d'un joueur dans sa couleur.
 *
 * Unités : la largeur de l'écran vaut 1, l'origine est le coin de l'écran (`back`) ou le centre de la zone (`zone`).
 * `h` : demi-taille de la zone, `c` : couleur, `i` : graine, `k` : dernier toucher (x, y, secondes écoulées, négatif si aucun).
 */
import type { MaterialId } from './materials';

const COMMON = `
uniform vec2 size;
uniform float unit;
uniform float t;
uniform vec3 color;
uniform float seed;
uniform vec4 touch;
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
vec2 h2(vec2 p){float n=h1(p);return vec2(n,h1(p+n+17.1));}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*ns(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.7;a*=.5;}return s;}
float sm(vec2 p){return (ns(p)+.3*ns(mat2(1.5,1.1,-1.1,1.5)*p+3.1))/1.3;}
float fbm3(vec2 p){float s=0.,a=.5;for(int i=0;i<3;i++){s+=a*ns(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.7;a*=.5;}return s+.03;}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
float box(vec2 p,vec2 b,float r){vec2 d=abs(p)-b+r;return length(max(d,0.))+min(max(d.x,d.y),0.)-r;}
// Tourbillon autour du doigt : a tours au plus fort, w sa finesse, d la vitesse à laquelle il se défait.
vec2 swirl(vec2 p,vec4 k,float a,float w,float d){if(k.z<0.)return p;vec2 v=p-k.xy;return k.xy+rot(a*exp(-dot(v,v)*w)*smoothstep(0.,.3,k.z)*exp(-k.z*d))*v;}
`;

const BODIES: Record<MaterialId, { rim: string; source: string }> = {
  soie: {
    rim: '.16',
    source: `
// Le tissu pincé entre deux doigts.
float pinch(vec2 p,vec4 k){if(k.z<0.)return 0.;vec2 d=p-k.xy;float r=length(d);return exp(-k.z*1.1)*smoothstep(0.,.12,k.z)*(.60*sin(atan(d.y,d.x)*7.+r*9.)*smoothstep(0.,.05,r)*exp(-r*7.)-.9*exp(-r*r*160.));}
float fold(vec2 p,float s,vec4 k){vec2 q=p*1.5+s*7.3;q+=.75*vec2(sm(q*1.3+t*.08),sm(q*1.3+9.-t*.07));q=rot(.45+.5*sin(s*2.3))*q;
float m=sin(q.x*6.+3.2*sm(q*vec2(1.1,.7)+t*.04));float f=1.-abs(sin(q.x*4.2+q.y*.8+2.6*sm(q*vec2(1.4,.5)+5.)));return m*.42+.62*f*f+.10*sin(q.x*17.+5.*sm(q*1.6))+pinch(p,k);}
vec3 satin(vec2 p,float s,vec3 c,vec4 k){float e=.006,a=fold(p,s,k);vec2 g=vec2(fold(p+vec2(e,0),s,k)-a,fold(p+vec2(0,e),s,k)-a)/e;
vec3 n=normalize(vec3(-g*.13,1.)),l=normalize(vec3(-.55,-.65,.62)),hv=normalize(l+vec3(0,0,1));
float d=max(dot(n,l),0.),sp=pow(max(dot(n,hv),0.),30.),sh=pow(1.-n.z,1.4);
vec3 o=c*(.20+.98*d*d+.10*a);o+=mix(c,vec3(1.),.45)*sp*.34;o+=c*c*sh*.7;return o;}
vec3 back(vec2 p){return satin(p*.8,5.,vec3(.10,.085,.10),vec4(0,0,-1,0));}
vec3 zone(vec2 q,vec2 h,vec3 c,float i,vec4 k){return satin(q,i+1.,c,k)*(1.-.20*exp(-dot(q,q)*24.));}
`,
  },
  aurore: {
    rim: '.10',
    source: `
vec3 veil(vec2 p,float base,vec3 a,vec3 b,float s,float amp){vec3 o=vec3(0);for(int j=0;j<4;j++){float f=float(j)+s*3.1;
float x=p.x+.10*ns(vec2(p.y*2.2+f,t*.13+f));float y=base-.09*float(j)+.075*sin(x*5.+f*2.1+t*.22)+.10*(ns(vec2(x*4.+f*5.,t*.16))-.5);
float u=y-p.y,ray=.30+.95*ns(vec2(x*34.+f*13.,t*.45))*ns(vec2(x*11.+f*3.,t*.2+4.))*1.7;
float I=smoothstep(-.012,.022,u)*exp(-u*4.6)*ray*(1.-.16*float(j));o+=I*mix(a,b,clamp(u*2.6,0.,1.))*amp;
o+=mix(a,vec3(1.),.5)*exp(-u*u*2600.)*ray*.35*amp;}return o;}
float stars(vec2 p){vec2 g=p*46.,i=floor(g);vec2 o=h2(i)*.8+.1;float m=step(.86,h1(i+3.));return m*smoothstep(.09,.0,length(fract(g)-o))*(.55+.45*sin(t*1.6+h1(i)*40.));}
vec3 back(vec2 p){float H=(size.y/size.x),y=p.y/H;vec3 s=mix(vec3(.012,.022,.07),vec3(.03,.10,.16),y);s+=stars(p)*.8;s+=veil(p,.50,vec3(.16,.95,.58),vec3(.38,.18,.85),1.,.62);
float r=H*.93-.10*fbm(vec2(p.x*3.,2.))-.05*abs(sin(p.x*7.+1.));s=mix(s,vec3(.008,.02,.045),smoothstep(-.003,.003,p.y-r));return s;}
vec3 zone(vec2 q,vec2 h,vec3 c,float i,vec4 k){float y=(q.y+h.y)/(2.*h.y);vec3 s=mix(vec3(.018,.03,.09),c*.16+vec3(.01,.02,.05),y);s+=stars(q+i*3.3)*.7*(1.-y);
float f=step(0.,k.z)*exp(-max(k.z,0.)*1.3);vec3 v=veil(q,h.y*.72,c,mix(c.brg,c,.35),i+2.,.72+.35*f);s+=v;if(k.z>=0.){float x=q.x-k.x+.020*sin(q.y*14.+k.z*4.),w=.016+.12*k.z;s+=mix(c,vec3(1.),.45)*exp(-x*x/(w*w))*(.35+1.1*ns(vec2(q.x*62.,k.z*2.)))*(.25+.75*smoothstep(.03,-.04,q.y-k.y))*exp(-k.z*1.4)*1.15;}
s*=1.-.30*exp(-dot(q,q)*26.);return s;}
`,
  },
  encre: {
    rim: '.0',
    source: `
float marb(vec2 p,float s,vec4 k){vec2 q=p*2.1+s*11.7;float dr=0.;if(k.z>=0.){vec2 d=p-k.xy;float r=length(d);dr=.42*exp(-r*7.)*smoothstep(0.,1.2,k.z)*exp(-k.z*.35);}
vec2 a=vec2(fbm3(q+t*.035),fbm3(q+5.2-t*.03));vec2 b=vec2(fbm3(q+2.6*a+1.7),fbm3(q+2.6*a+8.3));return fbm(q+2.4*b)+dr;}
vec3 paper(vec2 p){return vec3(.957,.953,.937)-.035*fbm(p*vec2(60.,14.))-.02*ns(p*220.);}
vec3 ink(vec2 p,float s,vec3 c,vec4 k,float clear,float force){float v=marb(p,s,k);vec3 o=paper(p+s);float l=abs(fract(v*9.)-.5)*2.;
float line=smoothstep(.30,.02,l),wash=smoothstep(.26,.62,v);float m=mix(1.,.30,clear)*force;
o=mix(o,mix(o,o*c*1.25,.95),wash*.82*m);o=mix(o,c*.62,line*(.25+.6*wash)*m);o=mix(o,c*.35,smoothstep(.66,.78,v)*.5*m);if(k.z>=0.){float R=.17*(1.-exp(-k.z*2.)),n=fbm(p*13.+s),l2=length(p-k.xy)*(1.+1.5*(n-.45));float b=smoothstep(R,R*.62,l2);o=mix(o,c*(.26+.30*n),b*exp(-k.z*.75)*.88);o=mix(o,c*.22,smoothstep(.016,.0,abs(l2-R*.86))*exp(-k.z*.9)*.5);}return o;}
vec3 back(vec2 p){return ink(p*.9,9.,vec3(.20,.22,.28),vec4(0,0,-1,0),0.,.22);}
vec3 zone(vec2 q,vec2 h,vec3 c,float i,vec4 k){float w=exp(-pow(length((q+vec2(0.,.05))/vec2(.21,.25)),2.));vec3 o=ink(q,i,c,k,w,1.);return mix(o,o*mix(vec3(1.),c,.55),.30);}
`,
  },
  kintsugi: {
    rim: '.10',
    source: `
vec3 vor(vec2 x){vec2 n=floor(x),f=fract(x),mg,mr;float md=8.;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 g=vec2(float(i),float(j)),r=g+h2(n+g)-f;float d=dot(r,r);if(d<md){md=d;mr=r;mg=g;}}
md=8.;for(int j=-2;j<=2;j++)for(int i=-2;i<=2;i++){vec2 g=mg+vec2(float(i),float(j)),r=g+h2(n+g)-f;if(dot(mr-r,mr-r)>.00001)md=min(md,dot(.5*(mr+r),normalize(r-mr)));}return vec3(md,n+mg);}
// L'or des veines s'illumine au passage d'une onde partie du doigt.
float wave(vec2 p,vec4 k,float sp,float w){float r=length(p-k.xy)-k.z*sp;return exp(-r*r/(w*w))*exp(-k.z*1.6)*step(0.,k.z);}
vec3 cer(vec2 p,float s,vec3 c,vec4 k,float sc,float gl,float cl){vec2 q=p*sc+s*13.1;q+=.22*vec2(fbm(q*2.3),fbm(q*2.3+7.))+.035*vec2(ns(q*14.),ns(q*14.+5.));vec3 v=vor(q);
float w=.020+.030*ns(q*3.1),id=h1(v.yz+s);vec3 o=c*(.62+.35*id+.30*fbm(p*7.+id*9.));
vec2 tl=(h2(v.yz)-.5);float li=dot(normalize(vec3(tl*.75,1.)),normalize(vec3(-.4+.25*sin(t*.35),-.7,.8)));o*=.42+.78*li;
o+=vec3(1.,.95,.85)*pow(max(li,0.),46.)*.20;o*=.55+.45*smoothstep(0.,.16,v.x);
float g=smoothstep(w,w*.55,v.x)*(1.-cl*exp(-pow(length((p+vec2(0.,.05))/vec2(.19,.25)),4.)));float sw=.5+.5*sin((p.x*.8+p.y)*7.-t*.9+s*2.+3.*ns(p*9.));float gr=ns(p*90.)*.5+ns(p*37.)*.5;
vec3 au=mix(vec3(.50,.29,.07),vec3(1.,.80,.36),clamp(.18+.65*sw*gr+.55*(1.-v.x/w)*.6,0.,1.));au+=vec3(1.,.92,.66)*pow(sw,10.)*gr*.7;
float f=wave(p,k,.62,.10);au+=vec3(1.,.85,.45)*f*1.6;o+=vec3(1.,.66,.22)*f*exp(-v.x*11.)*.75;return mix(o,au*gl,g);}
vec3 back(vec2 p){return cer(p,7.,vec3(.085,.08,.085),vec4(0,0,-1,0),1.9,.62,0.);}
vec3 zone(vec2 q,vec2 h,vec3 c,float i,vec4 k){return cer(q,i+.37,c,k,3.1,1.,.88);}
`,
  },
  opale: {
    rim: '.35',
    source: `
vec3 nac(vec2 p,float s,vec3 c,float m,vec4 k){p=swirl(p,k,5.5,26.,.8);vec2 q=p*1.7+s*5.3;vec2 a=vec2(sm(q+t*.05),sm(q+4.1-t*.045));vec2 w=q+1.5*a+.02*t;float v=sm(w);
float e=.03;vec2 g=vec2(sm(w+vec2(e,0))-sm(w-vec2(e,0)),sm(w+vec2(0,e))-sm(w-vec2(0,e)))/(2.*e);
float ph=v*1.25+dot(g,vec2(.16,.22))+p.y*.5+t*.04;vec3 ir=.5+.5*cos(6.2831*(ph+vec3(0.,.33,.67)));
vec3 o=mix(vec3(.985,.975,.99),ir,.15);o=mix(o,o*mix(vec3(1.),c,.72)+.05,m);
float sp=pow(clamp(.5+.5*dot(normalize(vec3(-g*.9,1.)),normalize(vec3(-.5,-.7,.5))),0.,1.),9.);o+=sp*.30*(.4+.6*smoothstep(.3,.8,v));return o;}
vec3 back(vec2 p){return nac(p*.8,8.,vec3(.93,.92,1.),.3,vec4(0,0,-1,0))*.97;}
vec3 zone(vec2 q,vec2 h,vec3 c,float i,vec4 k){return nac(q,i,c,.82,k);}
`,
  },
  abysses: {
    rim: '.14',
    source: `
float caus(vec2 p,float T){vec2 P=mod(p*6.2831,6.2831)-250.,i=P;float c=1.;for(int n=0;n<5;n++){float u=T*(1.-3.5/float(n+1));i=P+vec2(cos(u-i.x)+sin(u+i.y),sin(u-i.y)+cos(u+i.x));c+=1./length(vec2(P.x/(sin(i.x+u)/.005),P.y/(cos(i.y+u)/.005)));}c/=5.;c=1.17-pow(c,1.4);return clamp(pow(abs(c),8.),0.,1.4);}
float rays(vec2 p){float a=p.x+p.y*.42;return pow(ns(vec2(a*7.,t*.22))*.6+ns(vec2(a*17.+3.,t*.3))*.4,2.2);}
float mote(vec2 p){float o=0.;for(int j=0;j<3;j++){float f=float(j);vec2 g=p*(9.+5.*f)+vec2(.3*sin(t*.25+f),t*(.18+.08*f)),i=floor(g);vec2 c=.2+.6*h2(i+f*9.);o+=step(.62,h1(i+f))*smoothstep(.10,.0,length(fract(g)-c))*(.5+.5*sin(t+h1(i)*30.));}return o;}
vec3 back(vec2 p){float y=p.y*(size.x/size.y);vec3 o=mix(vec3(.02,.26,.36),vec3(.004,.03,.08),smoothstep(0.,.8,y));o+=vec3(.35,.85,.9)*rays(p)*.55*exp(-y*2.6);o+=vec3(.4,1.,.9)*mote(p)*.35;return o;}
vec3 zone(vec2 q,vec2 h,vec3 c,float i,vec4 k){float y=(q.y+h.y)/(2.*h.y);vec2 u=q*1.25+i*.37+.03*vec2(sin(q.y*9.+t*.6),cos(q.x*8.+t*.5));
vec3 o=mix(c*1.02,c*c*.30+vec3(0.,.02,.06),smoothstep(-.1,1.1,y));float a=caus(u,t*.42),b=caus(u*1.6+.4,t*.5+9.);
o+=mix(c,vec3(1.),.62)*(a*.62+b*.20)*(1.05-.65*y);o+=vec3(1.)*rays(q+i)*.22*(1.-y);if(k.z>=0.&&k.z<3.2)for(int j=0;j<16;j++){float f=float(j),r=h1(vec2(f,i)),e=h1(vec2(i,f+3.)),z=max(k.z-.35*e,0.);vec2 b=k.xy+vec2((r-.5)*.15*(1.+z)+.013*sin(z*7.+f),-(.13+.24*r)*z-.05*z*z);float R=(.005+.017*e)*smoothstep(0.,.25,z),d=length(q-b)/(R+1e-4);o+=(vec3(.75)+c*.3)*(smoothstep(1.,.86,d)*smoothstep(.45,1.,d)*.75+smoothstep(.32,.10,length((q-b)/(R+1e-4)+vec2(.36,.40)))*.9+.07*step(d,1.))*smoothstep(3.2,2.,k.z);}o+=mote(q+i*2.)*.22;o*=1.-.22*exp(-dot(q,q)*22.);return o;}
`,
  },
  braise: {
    rim: '.10',
    source: `
// Étincelles qui montent en se balançant, sur trois profondeurs.
float sparks(vec2 p,float s){float o=0.;for(int j=0;j<3;j++){float f=float(j);vec2 g=p*(8.+5.*f);g.y+=t*(1.5+.6*f);g.x+=.45*sin(g.y*.7+f*2.+s)+f*3.7+s;vec2 i=floor(g),c=.2+.6*h2(i+f*9.);
o+=step(.74,h1(i+f+s))*smoothstep(.13-.02*f,.0,length((fract(g)-c)*vec2(1.,.72)))*(.55+.45*sin(t*7.+h1(i)*40.));}return o;}
// Chaleur : un souffle qui monte, étiré vers le haut, plus fort en bas.
float heat(vec2 p,float y,float s){vec2 u=vec2(p.x*4.6+s*5.1,p.y*2.5+t*.95);u.x+=1.1*(ns(vec2(p.y*5.+t*1.5,p.x*2.5+s))-.5);float w=fbm3(u*1.15+vec2(0.,t*.35));return fbm(u+vec2(1.3*w,.9*w))*1.55+y*1.45-1.42;}
vec3 fire(vec3 base,vec3 c,float e){vec3 o=mix(base,c*.34,smoothstep(-.28,.10,e));o=mix(o,c*1.04,smoothstep(.02,.42,e));o=mix(o,mix(c,vec3(1.,.93,.74),.62)*1.12,smoothstep(.40,.86,e));return o;}
vec3 back(vec2 p){float H=size.y/size.x,y=p.y/H;vec3 c=vec3(1.,.36,.14);vec3 o=mix(vec3(.055,.028,.036),vec3(.15,.05,.045),y*y);float e=min(heat(p*.8,y,3.)-.62,.16);o=mix(o,fire(o,c*.55,e),.75);o+=c*.10*y*y*(.8+.2*sin(t*2.3)*ns(vec2(t*3.,2.)));o+=vec3(1.,.62,.28)*sparks(p*.9,2.)*(.25+.5*y);return o;}
vec3 zone(vec2 q,vec2 h,vec3 c,float i,vec4 k){float y=(q.y+h.y)/(2.*h.y);float f=step(0.,k.z)*exp(-max(k.z,0.)*1.7);
float e=heat(q,y,i)+f*.42*exp(-length((q-k.xy)*vec2(1.,.55))*3.2)+.10*f;vec3 o=fire(c*.07+vec3(.030,.018,.022),c,e);
o+=c*.16*y*y;o+=mix(c,vec3(1.,.86,.6),.6)*sparks(q,i)*(.45+.55*y+1.2*f);if(k.z>=0.&&k.z<2.6)for(int j=0;j<18;j++){float f=float(j),r=h1(vec2(f,i)),a=-1.5708+(h1(vec2(i,f))-.5)*2.7,z=k.z;vec2 b=k.xy+vec2(cos(a),sin(a))*(.16+.42*r)*z*(1.-.22*z)+vec2(.012*sin(z*9.+f),.24*z*z);float d=length(q-b);o+=mix(c,vec3(1.,.90,.62),.60)*(.000085/(d*d+.000030))*exp(-z*1.15)*(.65+.35*sin(z*22.+f*3.));}o*=1.-.42*exp(-dot(q,q)*20.);return o;}
`,
  },
  velours: {
    rim: '.06',
    source: `
// Velours : sombre de face, lumineux là où le poil fuit le regard.
float drape(vec2 p,float s){vec2 q=rot(.5+.4*sin(s*1.9))*p*1.25+s*6.1;q+=.55*vec2(sm(q*1.1+t*.05),sm(q*1.1+8.-t*.045));return .62*sin(q.x*4.6+2.4*sm(q*vec2(.9,.6)+3.))+.30*sin(q.x*9.+q.y*2.+3.*sm(q*1.2+t*.03));}
vec3 velvet(vec2 p,float s,vec3 c,vec4 k){float e=.008,a=drape(p,s);vec2 g=vec2(drape(p+vec2(e,0),s)-a,drape(p+vec2(0,e),s)-a)/e;float f=0.;if(k.z>=0.){vec2 d=p-k.xy;float r=length(d),b=exp(-r*r*55.)*exp(-k.z*.7)*smoothstep(0.,.15,k.z);g+=d*b*60.;f=b;}
vec3 n=normalize(vec3(-g*.17,1.)),l=normalize(vec3(-.6,-.7,.45));float pile=.5*ns(p*230.)+.5*ns(rot(.8)*p*vec2(150.,330.)),nap=sm(p*2.6+s*3.),d=max(dot(n,l),0.),rimL=pow(1.-n.z,1.25);
vec3 o=c*(.27+.52*d*d);o+=mix(c,vec3(1.),.18)*rimL*(1.25+.8*nap)*(.55+.75*max(dot(n.xy,l.xy)+.45,0.));o+=c*.12*nap;return o*(.86+.28*pile)+c*f*.22;}
vec3 back(vec2 p){return velvet(p*.75,4.,vec3(.07,.24,.17),vec4(0,0,-1,0))*.52;}
vec3 zone(vec2 q,vec2 h,vec3 c,float i,vec4 k){vec3 o=velvet(q,i,c,k)*(1.-.22*exp(-dot(q,q)*22.));if(k.z>=0.&&k.z<3.4){vec2 d=q-k.xy;float a=atan(d.y,d.x)/6.28318+.5,r=length(d),pr=k.z*2.3,m=0.;for(int j=0;j<3;j++){float f=float(j),R=(.030+.036*f)*(1.+.24*cos((a*5.+.5*f)*6.28318)),l=smoothstep(.0052,.0026,abs(r-R))*step(a,pr-.28*f)*smoothstep(-.5,.2,sin(a*6.28318*(16.+13.*f)));m=max(m,l);}o=mix(o,vec3(1.,.84,.50)*(.80+.35*sin(a*20.-t*3.)),m*smoothstep(3.4,2.3,k.z));}float b=abs(box(q,h-.020,.044)),s=.5+.5*sin((q.x*.9+q.y)*5.-t*.55+i);return mix(o,mix(vec3(.52,.34,.12),vec3(1.,.86,.55),s*s*s),smoothstep(.0030,.0012,b)*.9);}
`,
  },
  neon: {
    rim: '.13',
    source: `
// Filaments de lumière tendus dans du verre noir.
vec3 strings(vec2 p,float s,vec3 a,vec3 b,float amp,vec4 k){vec3 o=vec3(0);float pl=0.;if(k.z>=0.){float dx=abs(p.x-k.x);pl=.085*exp(-dx*3.6)*sin(k.z*21.-dx*17.)*exp(-k.z*1.7);}
for(int j=0;j<15;j++){float f=float(j)/14.,u=f-.5;float en=.55+.45*sin(p.x*3.4+s+t*.21);float y=amp*(.60*sin(p.x*3.1+t*.33+s+u*1.5)+.34*sin(p.x*6.7-t*.24+s*2.+u*3.1))+u*amp*(.30+1.3*en*cos(p.x*2.2+t*.17+s*.7))+pl*(1.-abs(u));
float d=abs(p.y-y),w=.45+.55*sin(p.x*5.+f*9.+t*.8+s);vec3 c=mix(a,b,f);o+=c*(.00115/(d+.0011))*(.35+.65*w*w)+mix(c,vec3(1.),.75)*smoothstep(.0026,.0,d)*(.30+.55*w*w);}return o;}
vec3 back(vec2 p){float H=size.y/size.x;vec3 o=mix(vec3(.040,.028,.085),vec3(.020,.012,.045),p.y/H);vec4 no=vec4(0,0,-1,0);o+=strings(vec2(p.x,p.y-H*.30),1.,vec3(1.,.25,.62),vec3(.35,.35,1.),.15,no)*.20;return o+strings(vec2(p.x+.4,p.y-H*.80),4.,vec3(.24,.80,1.),vec3(.75,.25,1.),.12,no)*.16;}
vec3 zone(vec2 q,vec2 h,vec3 c,float i,vec4 k){vec3 hu=mix(c,c.brg,.45);float fl=h.y*.62;vec3 o=mix(vec3(.030,.026,.050),c*.085+vec3(.012,.010,.022),(q.y+h.y)/(2.*h.y));vec2 p=q;float m=1.;if(q.y>fl){p.y=2.*fl-q.y;p.x+=.004*sin(q.y*190.+t);m=.30*smoothstep(h.y*1.02,fl,q.y);}
vec4 kk=k;o+=strings(p-vec2(0.,h.y*.06),i,c,hu,min(h.y*.62,.20),kk)*m;o+=c*exp(-abs(q.y-fl)*240.)*.16;o+=vec3(1.)*smoothstep(.0,-.9,q.y/h.y+q.x*.6)*.035;return o*(1.-.45*exp(-dot(q*vec2(.9,1.2),q*vec2(.9,1.2))*30.));}
`,
  },
  brume: {
    rim: '.20',
    source: `
// Collines dans la brume, à l'heure dorée.
float ridge(float x,float f,float s){float u=x+t*.010*(1.+f)+s*3.7+f*5.3;return .070*sin(u*2.6+f)+.042*(ns(vec2(u*4.2,f+s))-.5)*2.+.012*(ns(vec2(u*13.,f+s))-.5)*2.;}
vec3 hills(vec2 p,float y0,float dy,vec3 far,vec3 near,vec3 mist,vec3 sky,float s,vec2 sun){vec3 o=sky;for(int j=0;j<6;j++){float f=float(j),u=f/5.,d=p.y-(y0+dy*f+ridge(p.x,f,s)*(.55+.12*f));vec3 c=mix(far,near,pow(u,1.25));float lit=exp(-length(p-sun)*(2.6+u));
vec3 b=mix(c,mist,smoothstep(0.,dy*2.3,d)*(.86-.42*u));b+=vec3(1.,.80,.48)*(exp(-max(d,0.)*85.)*.20+.10)*lit;o=mix(o,b,smoothstep(-.0022,.0022,d));}return o;}
vec3 back(vec2 p){float H=size.y/size.x;vec2 sun=vec2(.72,H*.52);vec3 sky=mix(vec3(.985,.965,.915),vec3(.995,.915,.80),smoothstep(0.,.75,p.y/H));return hills(p,H*.68,H*.055,vec3(.93,.87,.84),vec3(.80,.72,.74),vec3(.985,.935,.86),sky,1.,sun);}
vec3 zone(vec2 q,vec2 h,vec3 c,float i,vec4 k){float y=(q.y+h.y)/(2.*h.y);vec2 sun=vec2(h.x*.60*(h1(vec2(i,4.))>.5?1.:-1.),-h.y*.22);vec3 mist=mix(vec3(1.,.955,.875),c,.13),sky=mix(mix(vec3(.995,.97,.925),c,.34),mix(vec3(1.,.925,.79),c,.10),smoothstep(0.,.60,y));
float r=length(q-sun);sky+=vec3(.10,.085,.05)*exp(-r*r*30.);sky=mix(sky,vec3(1.,.985,.93),smoothstep(.052,.049,r)*.92);
vec3 o=hills(q,h.y*.16,h.y*.155,mix(c,mist,.66),c*.72,mist,sky,i,sun);if(k.z>=0.&&k.z<4.)for(int j=0;j<9;j++){float n=float(j),r=h1(vec2(n,i)),e=h1(vec2(i,n+2.)),z=k.z;vec2 b=k.xy+vec2(sun.x<0.?1.:-1.,1.)*vec2((.05+.13*r)*z+.11*(e-.5),-(.06+.09*e)*z-.022*z*z*r+.09*(r-.5));float sz=.025*(.7+.6*e)*(1.-.12*z)*smoothstep(0.,.15,z);vec2 d=(q-b)/sz;float x=abs(d.x),w=sin(t*9.+n*2.3+z*3.)*.55,l=-x*(.35+w)+x*x*(.45+.5*w);o=mix(o,c*.30+vec3(.05,.03,.03),smoothstep(.10,.0,abs(d.y-l)-.13*(1.05-x))*step(x,1.)*smoothstep(4.,2.6,z));}return o*(.985+.03*ns(q*260.));}
`,
  },
  mercure: {
    rim: '.16',
    source: `
// Métal liquide : une surface lisse où se reflète un studio sombre, traversé de panneaux de lumière.
float pool(vec2 p,float s,vec4 k){vec2 q=p*1.15+s*4.7;q+=.55*vec2(sm(q*1.2+t*.07),sm(q*1.2+6.-t*.06));float v=ns(q*1.7+t*.05)+.28*ns(q*3.3-t*.06);if(k.z>=0.){float r=length(p-k.xy);v+=1.25*exp(-r*r*75.)*(.45+.55*cos(k.z*8.5))*exp(-k.z*1.25)*smoothstep(0.,.07,k.z);}return v;}
vec3 studio(float y,vec3 c){vec3 o=mix(c*.10,c*.62,smoothstep(-.9,.0,y));o=mix(o,c*.16,smoothstep(.02,.16,y));o=mix(o,mix(c,vec3(1.),.32),smoothstep(.30,.52,y)*smoothstep(.86,.60,y));return mix(o,c*.50,smoothstep(.80,1.,y));}
vec3 metal(vec2 p,float s,vec3 c,vec4 k){float e=.008,a=pool(p,s,k);vec2 g=vec2(pool(p+vec2(e,0),s,k)-a,pool(p+vec2(0,e),s,k)-a)/e;vec3 n=normalize(vec3(-g*.31,1.)),r=reflect(vec3(0,0,-1.),n);
float y=-r.y*.80+r.x*.38+.10*sin(t*.16+s)+.10;vec3 o=studio(y,c);o+=mix(c,vec3(1.),.7)*pow(max(dot(n,normalize(vec3(-.34,-.46,1.))),0.),90.)*.42;return o*(.88+.12*n.z);}
vec3 back(vec2 p){return metal(p*.62,6.,vec3(.20,.225,.265),vec4(0,0,-1,0))*.78;}
vec3 zone(vec2 q,vec2 h,vec3 c,float i,vec4 k){return metal(q,i,c*1.04+.02,k)*(1.-.30*exp(-dot(q,q)*24.));}
`,
  },
  sakura: {
    rim: '.22',
    source: `
// Un pétale échancré : négatif à l'intérieur, dans une boîte de rayon 1.
float petal(vec2 a){a.x=abs(a.x);return max(length(vec2(a.x+.62,a.y*.92+.05))-1.10,.24-length(a-vec2(0.,-.98)));}
// La pluie de pétales, sur quatre profondeurs.
vec3 fall(vec3 o,vec2 p,float s,vec3 c,float amt,float den){for(int j=0;j<4;j++){float f=float(j),sc=11.-2.*f;vec2 g=p*sc+vec2(s*3.1+f*5.3-t*(.20+.05*f),-t*(.42+.13*f));g.x+=.40*sin(t*.45+f*2.+p.y*2.4);vec2 i=floor(g);float r=h1(i+f*7.+s);if(r<den)continue;vec2 e=h2(i+f*3.+s),u=fract(g)-.5-(e-.5)*.42-.07*vec2(sin(t*1.3+r*40.),cos(t+r*30.));float fl=.34+.66*abs(sin(t*1.1+r*50.));vec2 a=rot(r*40.+t*(e.x-.5)*2.)*u/.225;a.x/=fl;float b=.06+.06*abs(f-2.),d=petal(a);
o=mix(o,o*mix(vec3(1.),c,.40),smoothstep(.5,-.3,petal(a-vec2(.22,.30)))*.22*amt);vec3 pc=mix(vec3(1.,.955,.965),vec3(.965,.56,.70),smoothstep(-.5,1.1,a.y))*(.92+.10*fl);o=mix(o,pc,smoothstep(b,-b,d)*amt);}return o;}
float trees(float x,float s,float k){return .62*pow(ns(vec2(x*3.2*k+s,s)),1.2)+.26*ns(vec2(x*8.*k,s+2.))+.12*ns(vec2(x*21.*k,s+4.));}
float limb(float x,float y0,float s){return y0-.16*x+.030*sin(x*8.+s)+.012*sin(x*21.+s)+.005*sin(t*.8+x*4.);}
// La branche fleurie. x : distance depuis le bord d'où elle part.
vec3 bough(vec3 o,vec2 p,float y0,float len,float s,float amt){if(p.y>y0+.16)return o;float q=1.-p.x/len,l=limb(p.x,y0,s);float w=.0105*max(q,0.)+.0012;float tw=abs(p.y-l+(p.x-len*.35)*.55)-.0026,on2=step(len*.35,p.x)*step(p.x,len*.75);float d=abs(p.y-l)-w;vec3 bark=mix(vec3(.34,.20,.22),vec3(.50,.33,.32),smoothstep(.3,-.6,(p.y-l)/w));if(q>0.)o=mix(o,bark,smoothstep(.0015,-.0015,d)*amt);o=mix(o,bark,smoothstep(.0015,-.0015,tw)*on2*amt);
float n=19.;vec2 g=p*n,b=floor(g);float best=-1.;vec3 fc=o;float fm=0.;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 id=b+vec2(float(i),float(j)),e=h2(id+s),c=id+.5+.62*(e-.5);vec2 wc=c/n;float dl=abs(wc.y-limb(wc.x,y0,s)-.008);float clump=.018+.062*ns(vec2(wc.x*11.+s,2.));if(dl>clump||wc.x>len*1.02)continue;float z=h1(id+s+4.);if(z<best)continue;vec2 v=g-c+.03*vec2(sin(t+e.x*9.),cos(t*.8+e.y*9.));float R=.50+.26*e.y,r=length(v)/R,a=atan(v.y,v.x)+e.x*6.3;float lobe=abs(cos(a*2.5)),rr=.60+.40*sqrt(lobe)-.13*smoothstep(.93,1.,lobe);if(r>rr+.04)continue;
best=z;vec3 x=mix(vec3(.93,.38,.56),vec3(1.,.80,.87),smoothstep(.04,.42,r));x=mix(x,vec3(1.,.955,.97),smoothstep(.40,.95,r));x*=.86+.14*smoothstep(.0,.35,lobe);x*=.90+.12*z;x=mix(x,vec3(1.,.86,.50),smoothstep(.10,.05,abs(r-.22))*step(.72,sin(a*10.)));fc=x;fm=smoothstep(rr+.04,rr-.04,r);}return mix(o,fc,fm*amt);}
vec3 garden(vec2 p,float H,float s,vec3 c,vec3 hi,vec3 lo){float wl=H*.66;vec2 q=p;float wet=step(wl,p.y);if(wet>.5){q.y=2.*wl-p.y;q.x+=.010*(ns(vec2(p.x*7.,p.y*70.-t*.7))-.5)*(1.+(p.y-wl)*9.);}
vec3 o=mix(hi,lo,smoothstep(-.9*H,.6*H,q.y));vec3 pk=vec3(.985,.72,.80);float e1=wl-.05-.17*trees(p.x,s,1.),e2=wl-.012-.105*trees(p.x,s+5.,1.6);float n=ns(q*38.+s)*.6+ns(q*17.)*.4;
o=mix(o,mix(mix(pk,lo,.46),vec3(1.,.93,.95),n*.45),smoothstep(-.014,.014,q.y-e1));o=mix(o,mix(pk*(.80+.24*n),mix(pk*.80,c,.30),smoothstep(0.,.10,q.y-e2)),smoothstep(-.006,.006,q.y-e2));
if(wet>.5){float y=p.y-wl;o=mix(o,c*.86,.24+.9*y);o+=vec3(1.,.96,.97)*smoothstep(.70,.86,ns(vec2(p.x*9.+t*.10,p.y*85.)))*.22;vec2 g=vec2(p.x*24.+t*.22,p.y*58.),i=floor(g);vec2 u=fract(g)-.5-(h2(i+s)-.5)*.5;o=mix(o,vec3(1.,.85,.90),step(.74-1.0*y,h1(i+s))*smoothstep(.27,.20,length(u*vec2(.75,1.))));o+=vec3(1.)*exp(-y*140.)*.20;}return o;}
vec3 back(vec2 p){float H=size.y/size.x;vec3 o=mix(vec3(1.,.955,.965),vec3(.995,.90,.93),p.y/H);vec3 g=garden(vec2(p.x,p.y-H*.80),H*.24,2.,vec3(.93,.72,.80),vec3(1.,.93,.95),vec3(1.,.94,.96));o=mix(o,g,.42*smoothstep(H*.66,H*.82,p.y));o=bough(o,vec2(1.-p.x,p.y),H*.115,.75,3.,.45);return fall(o,p,3.,vec3(.96,.62,.74),.50,.66);}
vec3 zone(vec2 q,vec2 h,vec3 c,float i,vec4 k){vec3 o=garden(q,h.y,i,c,mix(c,vec3(1.),.26),mix(mix(c,vec3(1.,.94,.95),.70),vec3(1.),.12));o+=vec3(1.,.95,.92)*.16*exp(-dot(q,q)*20.);o=bough(o,vec2(h.x-q.x,q.y),-h.y*.62,min(h.x*1.45,.62),i,1.);vec2 p=q;if(k.z>=0.)p=swirl(q,k,1.7,9.,.7);o=fall(o,p,i,c,1.,.52);
if(k.z>=0.&&k.z<3.){for(int j=0;j<16;j++){float f=float(j),r=h1(vec2(f,i)),a=f*.3927+k.z*(3.4-r)+r,R=(.05+.20*r)*(1.-exp(-k.z*2.4));vec2 u=q-k.xy-vec2(cos(a),sin(a)*.8)*R-vec2(-.03,.05)*k.z*k.z*r;u=rot(a*1.7+f)*u/.0165;u.x/=.45+.55*abs(sin(k.z*4.+f));float m=smoothstep(.10,-.10,petal(u))*smoothstep(3.,1.7,k.z)*smoothstep(0.,.08,k.z);o=mix(o,mix(vec3(1.,.96,.97),vec3(.96,.52,.68),smoothstep(-.5,1.1,u.y)),m);}}return o;}
`,
  },
  cosmos: {
    rim: '.10',
    source: `
float dust(vec2 p,float n,float th){vec2 g=p*n,i=floor(g);float r=h1(i+n);return step(th,r)*smoothstep(.085,.0,length(fract(g)-.2-.6*h2(i+n)))*(.35+.65*r)*(.65+.35*sin(t*(.6+r)+r*90.));}
// Nébuleuse : des voiles de gaz, éclairés de l'intérieur et barrés de poussière sombre.
vec3 gas(vec2 p,float s,vec3 a,vec3 b,vec3 night,vec4 k){vec2 q=p*1.55+s*4.3;if(k.z>=0.)q=swirl(p,k,4.5,14.,.6)*1.55+s*4.3;
vec2 w=vec2(fbm3(q+t*.018),fbm3(q+5.2-t*.015));float n=fbm(q+2.1*w),m=fbm(q*1.7+3.*w.yx+vec2(2.,t*.012));float g=.16+.84*smoothstep(.30,.82,n),dk=smoothstep(.46,.68,m),fil=pow(1.-abs(2.*fract(n*2.6+m*.8)-1.),5.);
vec3 o=night+a*g*(.52+.42*g);o+=mix(a,b,.75)*smoothstep(.42,.75,1.-m)*g*.55;o+=mix(b,vec3(1.,.93,.86),.55)*pow(g,3.)*(1.-dk)*.34;o+=mix(a,vec3(1.),.35)*fil*g*.24;o*=1.-.66*dk*(1.-.4*g);
float st=dust(p+s,58.,.86)*.55+dust(p+s*2.+t*.0015,27.,.90)*.85;return o+vec3(.92,.95,1.)*st*(1.-.5*dk);}
vec3 back(vec2 p){return gas(p*.72,2.,vec3(.10,.13,.42),vec3(.34,.12,.40),vec3(.012,.016,.045),vec4(0,0,-1,0))*.70;}
vec3 zone(vec2 q,vec2 h,vec3 c,float i,vec4 k){float f=step(0.,k.z)*exp(-max(k.z,0.)*1.2);vec3 o=gas(q,i,c,mix(c,c.gbr,.50),c*.045+vec3(.008,.010,.028),k);if(k.z>=0.){float r=length(q-k.xy);o+=mix(c,vec3(1.),.55)*(.010/(r+.012))*f*.8+c*exp(-r*7.)*f*.45;vec2 d=abs(q-k.xy),e=abs(rot(.7854)*(q-k.xy));float L=26.-18.*f;o+=mix(c,vec3(1.),.7)*f*(exp(-d.x*260.-d.y*L)+exp(-d.y*260.-d.x*L)+.45*(exp(-e.x*300.-e.y*L*1.8)+exp(-e.y*300.-e.x*L*1.8)));}return o*(1.-.40*exp(-dot(q,q)*22.));}
`,
  },
  manga: {
    rim: '.0',
    source: `
// Trame de points à 45 degrés : le ton (0 à 1) règle leur taille.
float tone(vec2 p,float n,float v){vec2 g=fract(rot(.7854)*p*n)-.5;float r=.72*sqrt(clamp(v,0.,1.));return smoothstep(r+.09,r-.09,length(g))*step(.004,v);}
// Lignes de vitesse : des coins d'encre qui visent le centre.
float speed(vec2 p,float n,float in0,float s){float r=length(p),a=(atan(p.y,p.x)/6.28318+.5)*n,i=floor(a);float ra=in0+.20*ns(vec2(i*3.7+s,t*1.1))+.10*h1(vec2(i,s)),w=(r-ra)*(.75+1.1*h1(vec2(i,s+4.)));return smoothstep(.0,.06,w-abs(fract(a)-.5))*step(ra,r);}
vec3 back(vec2 p){float H=size.y/size.x;vec3 o=vec3(.972,.968,.955);float v=.5*smoothstep(.15,1.1,(1.-p.x)*.5+p.y/H*.8+.22*sin(p.x*3.+t*.15)-.25);return mix(o,vec3(.73,.73,.76),tone(p+vec2(t*.004,0.),46.,v*.62)*.75);}
vec3 zone(vec2 q,vec2 h,vec3 c,float i,vec4 k){vec3 pap=mix(vec3(1.,.995,.98),c,.10),ink=c*.16+vec3(.02,.02,.03);vec2 e=q/vec2(min(h.x*2.2,.42),min(h.y*1.9,.42))*.42;float r=length(e);
float v=smoothstep(.10,.42,r+.10*sin(q.x*4.+q.y*6.-t*.5+i));vec3 o=mix(pap,c,tone(q,40.,v*.80));o=mix(o,c,smoothstep(.36,.46,r+.05*sin(t*.4+i)));o=mix(o,ink,speed(e+.012*vec2(sin(t*.7),cos(t*.6)),84.,.215,i));
if(k.z>=0.){vec2 d=q-k.xy;float a=(atan(d.y,d.x)/6.28318+.5)*15.,z=k.z,R=.17*(1.-exp(-z*13.))*(1.-smoothstep(.30,.75,z));float sp=1.-2.*abs(fract(a)-.5),w=R*(.50+.62*sp*(.55+.75*h1(vec2(floor(a),i)))),x=length(d)-w;if(R>.004){o=mix(o,ink,smoothstep(.010,.006,x));o=mix(o,mix(vec3(1.),c,.12*tone(d,46.,.5)),smoothstep(.001,-.003,x));}}
float b=box(q,h-.013,.050);return mix(o,ink,smoothstep(-.0045,-.0020,b)*smoothstep(.0045,.0020,b));}
`,
  },
  village: {
    rim: '.10',
    source: `
float on(float d){return smoothstep(.0013,-.0013,d);}
// Boules éclairées par le haut, en aplats : nuages et feuillages. x : lumière, y : présence. e : hauteur du bord.
vec2 puffs(vec2 p,float n,float s,float e,float amp){if(p.y<e-amp-1.2/n)return vec2(0);vec2 g=p*n,b=floor(g);float best=-9.,l=.2,m=0.;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 id=b+vec2(float(i),float(j)),o=h2(id+s),c=id+.5+.5*(o-.5)+.05*vec2(sin(t*.5+o.x*9.),cos(t*.4+o.y*9.));vec2 w=c/n;if(w.y<e-amp*ns(vec2(w.x*3.1+s,s))*1.25)continue;vec2 d=(g-c)/(.64+.34*o.y);float q=dot(d,d);if(q>1.)continue;float z=c.y+.35*o.x;if(z>best){best=z;l=.5+.5*dot(vec3(d,sqrt(1.-q)),normalize(vec3(-.5,-.78,.35)));m=1.;}}if(p.y>e+.9/n)m=1.;return vec2(l,m);}
vec3 cel(vec3 a,vec3 b,vec3 c,float l){return mix(mix(a,b,smoothstep(.46,.50,l)),c,smoothstep(.78,.82,l));}
// Un rang de maisons rondes, serrées. w : largeur, b : le sol, hz : brume du lointain.
vec3 street(vec3 o,vec2 p,float b,float w,float s,vec3 c,vec3 haze,float hz){if(p.y<b-w*2.25)return o;float gx=p.x/w+s*5.7,id=floor(gx),u=(fract(gx)-.5)*w;vec2 r=h2(vec2(id,s));float k3=h1(vec2(id,s+5.)),y=p.y-b,m=0.;vec3 k=o;
vec3 wall=mix(vec3(.98,.90,.74),mix(vec3(.97,.84,.66),c,.16),step(.5,k3)),alt=mix(vec3(.86,.40,.20),vec3(.22,.52,.44),step(.5,r.y)),roof=mix(c*.94,alt,step(.70,h1(vec2(id,s+7.))));
for(int j=1;j>=0;j--){float f=float(j);if(f>.5&&r.x<.42)continue;float B=w*(.34+.12*r.y)*(1.-.40*f),h0=w*(.62+.62*r.x),ht=f>.5?w*.34:h0,yb=f>.5?-h0-w*.10:0.,ye=yb-ht,x=u/B,ax=abs(x);
float bd=max(ax*B-B,max(ye-y,y-yb-w*.3));if(bd<.003){vec3 wc=wall*mix(1.,.72,smoothstep(.30,.34,x))*mix(1.,.93,smoothstep(-.70,-.74,x));wc*=mix(.70,1.,smoothstep(ye+w*.055,ye+w*.065,y));
float sh=w*.30,fy=(y-ye)/sh,fl=floor(fy),v=fract(fy);wc=mix(wc,roof*(x>.32?.62:.86),step(v,.13)*step(.5,fl));
float cx=(asin(clamp(x,-1.,1.))/2.5+.5)*3.,ci=floor(cx);vec2 q=vec2((fract(cx)-.5)*B*.74,(v-.60)*sh);float wr=step(.55,h1(vec2(id+fl,s+ci))),wd=mix(max(abs(q.x)-w*.050,abs(q.y)-w*.066),length(q)-w*.060,wr);float has=step(.22,h1(vec2(id*3.+ci,fl+s)))*step(ax,.93);
vec3 gl=mix(vec3(.16,.27,.36),vec3(.45,.66,.76),step(.0,q.x*.8-q.y-w*.012)*step(q.x*.8-q.y,w*.050));wc=mix(wc,mix(wall*.52,vec3(.45,.27,.17),.5),on(wd-w*.018)*has);wc=mix(wc,gl,on(wd)*has);k=mix(k,wc,on(bd));m=max(m,on(bd));}
float E=B*1.24,a2=abs(u)/E,rd,rl=(u<-E*.10?1.12:(u>E*.34?.68:.92));if(k3<.42){float tip=-w*.045*a2*a2*a2;float pr=w*.30*(1.-.35*f)*pow(max(1.-a2,0.),1.30)+w*.045;rd=max(abs(u)-E,max(ye+tip-pr-y,y-ye-tip-w*.018));}else if(k3<.74){vec2 q=vec2(u/(B*1.12),(y-ye)/(w*.30*(1.-.3*f)));rd=max((length(q)-1.)*w*.22,y-ye-w*.02);rd=min(rd,max(abs(u)-B*1.20,abs(y-ye)-w*.028));}
else{rd=max(abs(u)-B*1.13,abs(y-ye+w*.02)-w*.045);if(f<.5&&r.x<.42){float tx=u-B*.25,ty=y-ye;float tk=max(abs(tx)-w*.125,abs(ty+w*.27)-w*.105);float lg=max(abs(abs(tx)-w*.09)-w*.011,abs(ty+w*.10)-w*.08);float cp=max(abs(tx)-w*.155*(1.+(ty+w*.375)/w*3.2),max(-ty-w*.46,ty+w*.375));vec3 tc=mix(vec3(.72,.50,.32),c,.25)*(tx>w*.04?.70:1.);tc*=1.-.28*on(abs(abs(ty+w*.27)-w*.055)-w*.008);k=mix(k,vec3(.38,.27,.22),on(lg));k=mix(k,tc,on(tk));k=mix(k,alt*(tx>w*.03?.7:1.),on(cp));m=max(m,max(on(lg),max(on(tk),on(cp))));}}
vec3 rc=roof*rl;if(k3<.42)rc*=.90+.10*smoothstep(-.1,.1,sin(u/w*62./(.45+a2)));k=mix(k,rc,on(rd));k=mix(k,rc*.55,on(abs(rd+w*.006)-w*.007)*.55);m=max(m,on(rd));}
float wy=b-w*1.18+.030*sin(p.x*6.+s*2.);return mix(mix(o,mix(k,haze,hz),m),vec3(.25,.22,.26),on(abs(p.y-wy)-.0010)*.45*(1.-hz));}
vec3 cliff(vec3 o,vec2 p,float top,float s,vec3 c,vec3 haze){float x=p.x+.04*sin(s*5.);float e=top+.030*(ns(vec2(x*7.+s,1.))-.5)+.10*smoothstep(.10,.13,abs(x-.12*sin(s))-.07)+.16*smoothstep(.20,.24,abs(x-.12*sin(s))-.07),d=p.y-e;if(d<-.03)return o;
float col=ns(vec2(x*17.+1.2*ns(vec2(x*5.,p.y*5.)),s)),cr=ns(vec2(x*46.,p.y*4.+s));vec3 r=mix(vec3(.98,.76,.48),vec3(.76,.50,.34),smoothstep(.48,.53,col));r=mix(r,vec3(.58,.40,.34),smoothstep(.70,.74,cr)*.55);r=mix(r,vec3(1.,.88,.68),smoothstep(.030,.026,d)*step(col,.5)*.7);r=mix(r,c,.06);
float gt=.012+.020*ns(vec2(x*28.,s));vec3 g=mix(vec3(.30,.58,.28),vec3(.52,.76,.34),step(d,gt*.45));vec2 q=vec2(d+.016*ns(vec2(x*60.,s+3.)),0.);r=mix(r,g,step(q.x,gt));return mix(o,mix(r,haze,.08+.26*smoothstep(0.,.22,d)),on(-d-.016*ns(vec2(x*60.,s+3.))));}
vec3 town(vec2 p,float H,float s,vec3 c,vec3 top,vec3 low,float z){float w1=.100*z,w2=.150*z,w3=.225*z;vec3 o=low,hz=mix(low,vec3(1.),.35);
if(p.y<H*.50){o=mix(top,low,smoothstep(-1.,.25,p.y/H));if(p.y<H*.26){vec2 cl=puffs(p+vec2(t*.008,0.),13./z,s,-H*.02,H*.80);o=mix(o,cel(vec3(.66,.80,.95),vec3(.90,.955,1.),vec3(1.,.998,.985),cl.x),cl.y);}o=cliff(o,p,-H*.36,s,c,hz);}
if(p.y<H*.62)o=street(o,p,H*.48,w1,s,c,hz,.38);if(p.y<H*.76){vec2 tr=puffs(p,17./z,s+4.,H*.52,H*.13);o=mix(o,mix(cel(vec3(.17,.40,.27),vec3(.32,.58,.30),vec3(.56,.77,.36),tr.x),hz,.20),tr.y);}
if(p.y<H*.90)o=street(o,p,H*.74,w2,s+1.,c,hz,.13);vec2 t2=puffs(p,13./z,s+6.,H*.80,H*.16);o=mix(o,mix(cel(vec3(.13,.35,.24),vec3(.27,.53,.27),vec3(.50,.73,.32),t2.x),hz,.06),t2.y);o=street(o,p,H*1.12,w3,s+2.,c,hz,0.);
vec2 t3=puffs(p,10./z,s+8.,H*.97,H*.20);return mix(o,cel(vec3(.09,.28,.20),vec3(.21,.46,.24),vec3(.44,.68,.29),t3.x),t3.y);}
float leaf(vec2 p,float n,float s,float sp){vec2 g=p*n+vec2(-t*sp,-t*sp*.45);g.y+=.5*sin(g.x*1.1+s);vec2 i=floor(g),e=h2(i+s),u=rot(t*(e.x-.5)*3.+e.y*6.3)*(fract(g)-.5-(e-.5)*.4);u.y*=1.6+1.2*sin(t*1.4+e.x*20.);return step(.74,h1(i+s+3.))*smoothstep(.02,-.02,length(vec2(abs(u.x)+.10,u.y))-.17);}
vec3 back(vec2 p){float H=size.y/size.x;vec3 pale=mix(vec3(.80,.915,.985),vec3(.95,.975,.985),p.y/H);if(p.y<H*.50)return pale;vec3 o=town(vec2(p.x-.5,p.y-H*.80),H*.24,2.,vec3(.90,.46,.24),vec3(.50,.76,.95),vec3(.84,.95,.99),1.15);return mix(pale,o,.36*smoothstep(H*.52,H*.72,p.y));}
vec3 zone(vec2 q,vec2 h,vec3 c,float i,vec4 k){float z=clamp(h.y/.30,.50,1.);vec3 o=town(q,h.y,i,c,mix(vec3(.12,.45,.90),c,.08),vec3(.66,.89,.99),z);vec2 p=q;if(k.z>=0.){vec2 d=q-k.xy;float r=length(d);p-=d/(r+.03)*.30*k.z*exp(-k.z*1.2)*exp(-r*2.6);if(k.z<3.&&r<.44)for(int j=0;j<18;j++){float f=float(j),e=h1(vec2(f,i)),g=h1(vec2(i,f+4.)),a=f*.349+k.z*(1.2+1.6*e);vec2 u=q-k.xy-vec2(cos(a),sin(a)*.75)*(.05+.25*g)*(1.-exp(-k.z*2.3))-vec2(-.05,.035)*k.z*k.z*e;u=rot(a*2.+f)*u/(.017+.011*e);u.y*=1.7+1.2*sin(k.z*5.+f);float m=smoothstep(.12,-.12,length(vec2(abs(u.x)+.55,u.y))-1.15)*smoothstep(3.,1.9,k.z)*smoothstep(0.,.08,k.z);o=mix(o,mix(mix(vec3(.28,.60,.22),vec3(.70,.86,.30),e),vec3(.95,.55,.18),step(.80,g))*(u.y>0.?.82:1.08),m);}}
o=mix(o,vec3(.40,.68,.26),leaf(p,8.,i,.50)*.95);o=mix(o,vec3(.62,.80,.32),leaf(p+.3,5.6,i+4.,.75)*.95);o*=1.-.30*exp(-dot(q*vec2(1.,1.15),q*vec2(1.,1.15))*26.);return mix(o,c*1.02,on(-box(q,h-.0125,.050)));}
`,
  },
  tokyo: {
    rim: '.10',
    source: `
float on(float d){return smoothstep(.0014,-.0014,d);}
// Une enseigne verticale : des signes inventés, faits de traits.
float glyph(vec2 u,float s){vec2 a=abs(u);if(max(a.x,a.y)>.42)return 0.;float o=0.;for(int j=0;j<3;j++){float f=float(j),r=h1(vec2(s,f)),r2=h1(vec2(s+3.,f));vec2 v=j==1?u.yx:u;float y=(floor(r*3.)-1.)*.28;o=max(o,step(abs(v.y-y),.055)*step(abs(v.x),.22+.18*r2));}return max(o,step(abs(u.x-(h1(vec2(s,9.))-.5)*.5),.055)*step(a.y,.36));}
vec3 tower(vec3 o,vec2 p,float b,float w,float s,float tall,vec3 c,vec3 c2,vec3 haze,float hz,float neon,float fl){float gx=p.x/w+s*3.3,id=floor(gx),u=fract(gx)-.5;vec2 r=h2(vec2(id,s));float ht=tall*(.45+.75*r.x),top=b-ht,W=.40+.10*r.y;float y=p.y-top;float bd=max((abs(u)-W)*w,-y);bd=min(bd,max((abs(u-(r.y-.5)*.4)-.10)*w,-y-w*.18));bd=min(bd,max((abs(u-(r.x-.5)*.5)-.008)*w,-y-w*.52));
vec3 k=mix(vec3(.030,.030,.075),c*.13,.55)*(u>W*.35?.72:1.12);vec2 g=vec2(u*w,y)*vec2(62.,46.)/(w*5.+.35),gi=floor(g),gf=abs(fract(g)-.5);float l=step(.60,h1(gi+id*7.+s))*step(max(gf.x*1.05,gf.y*1.25),.33)*step(w*.10,y)*step(abs(u),W-.05);float wm=h1(gi+id+2.);k+=mix(mix(vec3(1.,.78,.45),c,.35),c2,step(.80,wm))*l*(.30+.55*wm);
k=mix(k,haze,hz*(.55+.45*smoothstep(0.,ht,y)));o=mix(o,k,on(bd));
if(neon>0.&&r.y>.34){float sx=(r.x>.5?1.:-1.)*(W-.13)*w,nw=w*.115,ny=y-ht*.16;float nh=nw*2.*floor(2.+3.*r.y);vec2 v=vec2(u*w-sx,ny);float d=max(abs(v.x)-nw,max(-v.y,v.y-nh));vec3 nc=mix(c,c2,step(.5,h1(vec2(id,s+8.))));nc=mix(nc,vec3(1.),.12);float fk=.86+.14*step(.08,ns(vec2(t*7.,id)))+fl;o=mix(o,nc*.16,on(d));vec2 cu=vec2(v.x/nw*.5,fract(v.y/nw*.5)-.5);o+=mix(nc,vec3(1.),.45)*glyph(cu,floor(v.y/nw*.5)+id*5.)*on(d)*fk*1.05*neon;o+=nc*on(abs(d+nw*.10)-nw*.045)*fk*neon;o+=nc*exp(-max(d,0.)*26./(w*5.))*.26*fk*neon;}return o;}
vec3 city(vec2 p,float H,float s,vec3 c,float z,float fl){vec3 c2=mix(c.brg,vec3(1.,.55,.80),.35),low=mix(c,vec3(.95,.45,.55),.22)*.62;float y=p.y/H;vec3 o=mix(vec3(.022,.022,.070)+c*.05,low,smoothstep(-1.,.55,y));o+=low*.30*fbm3(vec2(p.x*2.5+t*.02,p.y*5.+s));
o=tower(o,p,H*.62,.085*z,s,H*1.05,c,c2,low,.72,0.,0.);o=tower(o,p,H*.62,.135*z,s+1.,H*.86,c,c2,low,.38,.45,fl*.5);o=tower(o,p,H*.62,.215*z,s+2.,H*.66,c,c2,low,.10,1.,fl);
for(int j=0;j<3;j++){float f=float(j),yy=-H*(.44-.10*f)+.05*(p.x+.1*f)*(p.x-.2)*2.+.045*sin(p.x*3.+f+s);o=mix(o,vec3(.012,.012,.03),on(abs(p.y-yy)-.0011)*.75);}return o;}
float rain(vec2 p,float n,float s){vec2 g=vec2(p.x*n+p.y*n*.10,p.y*3.2-t*(3.6+.6*s));vec2 i=vec2(floor(g.x),0.);g.y+=h1(i+s)*9.;i.y=floor(g.y);vec2 f=fract(g);return step(.58,h1(i+s))*smoothstep(.10,.0,abs(f.x-.5))*smoothstep(.0,.5,f.y)*smoothstep(.62,.5,f.y);}
vec3 wet(vec2 p,float H,float s,vec3 c,float z,float fl,vec4 k){float g=H*.62;if(p.y<g)return city(p,H,s,c,z,fl);float d=p.y-g;
vec2 m=vec2(p.x+.013*(ns(vec2(p.x*9.,p.y*85.-t*1.3))-.5),g-d*1.55-.05*(ns(vec2(p.x*46.,p.y*7.))-.5)*smoothstep(0.,.1,d));vec3 o=city(m,H,s,c,z,fl)*(.62-.8*d)+c*.02;return o+mix(c,vec3(1.),.4)*exp(-d*150.)*.16;}
vec3 back(vec2 p){float H=size.y/size.x;vec4 no=vec4(0,0,-1,0);vec3 o=wet(vec2(p.x-.5,p.y-H*.66),H*.34,3.,vec3(.42,.36,.98),1.15,0.,no)*.55;o=mix(o,vec3(.035,.032,.085),smoothstep(H*.62,H*.25,p.y)*.85);return o+vec3(.5,.55,.9)*(rain(p,42.,1.)*.10);}
vec3 zone(vec2 q,vec2 h,vec3 c,float i,vec4 k){float f=step(0.,k.z)*exp(-max(k.z,0.)*2.2),z=clamp(h.y/.30,.55,1.);vec3 o=wet(q,h.y,i,c,z,f*.9,k);o+=mix(c,vec3(1.),.65)*(rain(q,36.,1.)*.20+rain(q+.3,21.,2.)*.22);if(k.z>=0.&&k.z<2.8){vec3 c2=mix(c.brg,vec3(1.,.80,.45),.45);float z=k.z,z0=max(z-.16,0.);for(int j=0;j<26;j++){float n=float(j),R=j<16?.235:.125,a=j<16?n*.3927:n*.6283+.3;R*=.90+.20*h1(vec2(n,i));vec2 v=vec2(cos(a),sin(a))*R,A=k.xy+v*(1.-exp(-z*3.))+vec2(0.,.045*z*z),B=k.xy+v*(1.-exp(-z0*3.))+vec2(0.,.045*z0*z0),ab=B-A,w=q-A;float u=clamp(dot(w,ab)/(dot(ab,ab)+1e-6),0.,1.),d=length(w-ab*u);vec3 g=mix(j<16?c:c2,vec3(1.),.45);o+=g*(.000050/(d*d+.000018))*(1.-.75*u)*exp(-z*.95)*(.70+.30*sin(z*30.+n*5.))*.62;}o+=mix(c,vec3(1.),.4)*exp(-dot(q-k.xy,q-k.xy)*18.)*exp(-z*4.)*.55;}return o*(1.-.46*exp(-dot(q*vec2(1.,1.2),q*vec2(1.,1.2))*26.));}
`,
  },
  pixel: {
    rim: '.0',
    source: `
const float PX=104.;
// Tramage ordonné 4 x 4, comme sur les vieilles consoles.
float bayer(vec2 i){vec2 a=mod(i,2.),b=mod(floor(i/2.),2.);float x=mod(a.x+a.y,2.)*2.+a.y,y=mod(b.x+b.y,2.)*2.+b.y;return (x*4.+y+.5)/16.;}
// Objets de jeu, 8 x 8 points : une ligne = un octet. Cœur, gemme, potion, épée, clé, pièce, étoile, crâne.
float rowOf(float n,float y){
if(n<.5)return y<1.?102.:y<2.?255.:y<3.?255.:y<4.?255.:y<5.?126.:y<6.?60.:y<7.?24.:0.;
if(n<1.5)return y<1.?60.:y<2.?126.:y<3.?255.:y<4.?255.:y<5.?126.:y<6.?60.:y<7.?24.:0.;
if(n<2.5)return y<1.?60.:y<2.?24.:y<3.?24.:y<4.?60.:y<5.?126.:y<6.?255.:y<7.?255.:126.;
if(n<3.5)return y<1.?3.:y<2.?7.:y<3.?14.:y<4.?28.:y<5.?184.:y<6.?112.:y<7.?96.:144.;
if(n<4.5)return y<1.?0.:y<2.?112.:y<3.?216.:y<4.?143.:y<5.?221.:y<6.?112.:0.;
if(n<5.5)return y<1.?60.:y<2.?126.:y<3.?110.:y<4.?110.:y<5.?110.:y<6.?110.:y<7.?126.:60.;
if(n<6.5)return y<1.?24.:y<2.?24.:y<3.?255.:y<4.?126.:y<5.?60.:y<6.?126.:y<7.?102.:66.;
return y<1.?60.:y<2.?126.:y<3.?219.:y<4.?219.:y<5.?126.:y<6.?60.:y<7.?36.:0.;}
float bit(float n,vec2 c){if(c.x<0.||c.x>7.||c.y<0.||c.y>7.)return 0.;return mod(floor(rowOf(n,c.y)/exp2(7.-c.x)),2.);}
// Un étage d'objets qui montent. sz : points d'écran par point d'objet.
vec3 items(vec3 o,vec2 id,float sz,float s,vec3 c,float sp,float amt){float cell=sz*17.;vec2 g=id+vec2(s*37.,floor(t*sp*8.));float col=floor(g.x/cell);g.y+=floor(h1(vec2(col,s))*cell);vec2 k=vec2(col,floor(g.y/cell));float r=h1(k+s);if(r<.38)return o;vec2 e=h2(k+s+2.);
vec2 f=mod(g,cell)-floor((.12+.36*e)*cell)-vec2(0.,floor(sin(t*1.6+r*30.)*1.5+.5)*sz*.5);vec2 a=floor(f/sz);float n=floor(h1(k+s+8.)*8.),b=bit(n,a);vec3 pal=n<.5?vec3(1.,.27,.36):n<1.5?vec3(.30,.86,1.):n<2.5?vec3(.72,.42,1.):n<3.5?vec3(.80,.87,.96):n<5.5?vec3(1.,.80,.25):n<6.5?vec3(1.,.90,.42):vec3(.93,.92,.86);pal=mix(pal,mix(c,vec3(1.),.25),.16);
if(b>.5){float sh=(1.-bit(n,a+vec2(0.,1.)))+(1.-bit(n,a+vec2(1.,0.)));float hi=(1.-bit(n,a-vec2(0.,1.)))*(1.-min(sh,1.));vec3 q=pal*(sh>.5?.62:1.);q=mix(q,vec3(1.),hi*.62);if(a.x==2.&&a.y==(n==2.?5.:2.)&&n<2.5)q=vec3(1.);return mix(o,q,amt);}
float ed=max(max(bit(n,a+vec2(1.,0.)),bit(n,a-vec2(1.,0.))),max(bit(n,a+vec2(0.,1.)),bit(n,a-vec2(0.,1.))));return mix(o,vec3(.03,.02,.07)+c*.06,ed*amt*.85);}
vec3 space(vec2 id,float v,vec3 a,vec3 b,float s){float n=floor(clamp(v,0.,.999)*6.+bayer(id))/6.;vec3 o=mix(a,b,n);for(int j=0;j<2;j++){float f=float(j);vec2 g=id+vec2(0.,floor(t*(3.+5.*f)));o+=vec3(.75,.85,1.)*step(.9935+.002*f,h1(g+s+f*7.))*(.35+.65*step(.5,fract(t*.7+h1(g+3.)*9.)));}return o;}
vec3 back(vec2 p){float H=size.y/size.x;vec2 id=floor(p*PX);vec3 o=space(id,p.y/H+.10*sin(p.x*5.+t*.2),vec3(.050,.040,.115),vec3(.165,.090,.270),2.);return items(o,id,1.,3.,vec3(.40,.30,.75),.5,.20);}
vec3 zone(vec2 q,vec2 h,vec3 c,float i,vec4 k){vec2 id=floor((q+h)*PX),p=(id+.5)/PX-h;float y=(p.y+h.y)/(2.*h.y);vec3 o=space(id,y+.10*sin(p.x*8.+t*.3+i),c*.15+vec3(.025,.02,.06),c*.90,i);float cl=exp(-dot(p*vec2(1.,1.1),p*vec2(1.,1.1))*30.);
o=items(o,id,1.,i+1.,c,.55,.72*(1.-cl));o=items(o,id,2.,i+5.,c,1.,1.-.72*cl);o*=1.-.34*cl;
if(k.z>=0.&&k.z<1.4){vec3 hi=mix(c,vec3(1.,.95,.8),.5);for(int j=0;j<18;j++){float f=float(j),a=f*.349+h1(vec2(f,i)),v=.22+.52*h1(vec2(f,i+2.));vec2 s=k.xy+vec2(cos(a),sin(a))*v*k.z*(1.-.28*k.z)+vec2(0.,.36*k.z*k.z);vec2 d=abs(p-(floor(s*PX)+.5)/PX);float z=(k.z<.5?2.6:k.z<.9?1.6:.6)/PX;if(max(d.x,d.y)<z)o=mix(hi,vec3(1.),step(mod(f,3.),.5));}
vec2 d=abs(p-(floor(k.xy*PX)+.5)/PX);float r=max(d.x,d.y)-floor(k.z*.55*PX)/PX;o=mix(o,mix(hi,vec3(1.),.5),step(abs(r),.8/PX)*step(bayer(id),1.1-k.z*1.3));}return o;}
`,
  },
};

/** Le grain cache les paliers de couleur dans les dégradés sombres. */
const GRAIN = 'o += (h1(xy + fract(t)) - .5) / 170.;';

export const backSource = (id: MaterialId) => `${COMMON}${BODIES[id].source}
half4 main(vec2 xy) {
  vec3 o = back(xy / unit);
  ${GRAIN}
  return half4(half3(clamp(o, 0., 1.)), 1.);
}`;

/** Le liseré de lumière suit les coins arrondis de la zone. */
export const zoneSource = (id: MaterialId) => `${COMMON}${BODIES[id].source}
half4 main(vec2 xy) {
  vec2 h = size / unit * .5;
  vec2 q = xy / unit - h;
  vec3 o = zone(q, h, color, seed, touch);
  o += ${BODIES[id].rim} * smoothstep(-.012, 0., box(q, h, .062)) * (.5 - .5 * q.y / h.y);
  ${GRAIN}
  return half4(half3(clamp(o, 0., 1.)), 1.);
}`;
