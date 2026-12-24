/**
 * Matières vivantes : six thèmes à l'essai, dessinés par la puce graphique (SkSL, le langage de Skia).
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
// Onde partie du doigt : k.xy position, k.z secondes écoulées.
float wave(vec2 p,vec4 k,float sp,float w){float r=length(p-k.xy)-k.z*sp;return exp(-r*r/(w*w))*exp(-k.z*1.6)*step(0.,k.z);}
`;

const BODIES: Record<MaterialId, { rim: string; source: string }> = {
  soie: {
    rim: '.16',
    source: `
float fold(vec2 p,float s,vec4 k){vec2 q=p*1.5+s*7.3;q+=.75*vec2(sm(q*1.3+t*.08),sm(q*1.3+9.-t*.07));q=rot(.45+.5*sin(s*2.3))*q;
float m=sin(q.x*6.+3.2*sm(q*vec2(1.1,.7)+t*.04));float f=1.-abs(sin(q.x*4.2+q.y*.8+2.6*sm(q*vec2(1.4,.5)+5.)));return m*.42+.62*f*f+.10*sin(q.x*17.+5.*sm(q*1.6))+1.0*wave(p,k,.55,.07);}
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
float f=step(0.,k.z)*exp(-max(k.z,0.)*1.3);vec3 v=veil(q,h.y*.72,c,mix(c.brg,c,.35),i+2.,.72+1.1*f);s+=v;s+=c*.35*wave(q,k,.6,.09);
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
o=mix(o,mix(o,o*c*1.25,.95),wash*.82*m);o=mix(o,c*.62,line*(.25+.6*wash)*m);o=mix(o,c*.35,smoothstep(.66,.78,v)*.5*m);return o;}
vec3 back(vec2 p){return ink(p*.9,9.,vec3(.20,.22,.28),vec4(0,0,-1,0),0.,.22);}
vec3 zone(vec2 q,vec2 h,vec3 c,float i,vec4 k){float w=exp(-pow(length((q+vec2(0.,.05))/vec2(.21,.25)),2.));vec3 o=ink(q,i,c,k,w,1.);return mix(o,o*mix(vec3(1.),c,.55),.30);}
`,
  },
  kintsugi: {
    rim: '.10',
    source: `
vec3 vor(vec2 x){vec2 n=floor(x),f=fract(x),mg,mr;float md=8.;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 g=vec2(float(i),float(j)),r=g+h2(n+g)-f;float d=dot(r,r);if(d<md){md=d;mr=r;mg=g;}}
md=8.;for(int j=-2;j<=2;j++)for(int i=-2;i<=2;i++){vec2 g=mg+vec2(float(i),float(j)),r=g+h2(n+g)-f;if(dot(mr-r,mr-r)>.00001)md=min(md,dot(.5*(mr+r),normalize(r-mr)));}return vec3(md,n+mg);}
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
vec3 nac(vec2 p,float s,vec3 c,float m,vec4 k){vec2 q=p*1.7+s*5.3;vec2 a=vec2(sm(q+t*.05),sm(q+4.1-t*.045));vec2 w=q+1.5*a+.02*t;float v=sm(w);
float e=.03;vec2 g=vec2(sm(w+vec2(e,0))-sm(w-vec2(e,0)),sm(w+vec2(0,e))-sm(w-vec2(0,e)))/(2.*e);
float ph=v*1.25+dot(g,vec2(.16,.22))+p.y*.5+t*.04+.8*wave(p,k,.5,.13);vec3 ir=.5+.5*cos(6.2831*(ph+vec3(0.,.33,.67)));
vec3 o=mix(vec3(.985,.975,.99),ir,.15);o=mix(o,o*mix(vec3(1.),c,.72)+.05,m);
float sp=pow(clamp(.5+.5*dot(normalize(vec3(-g*.9,1.)),normalize(vec3(-.5,-.7,.5))),0.,1.),9.);o+=sp*.30*(.4+.6*smoothstep(.3,.8,v));o+=.22*wave(p,k,.5,.05);return o;}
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
vec3 zone(vec2 q,vec2 h,vec3 c,float i,vec4 k){float y=(q.y+h.y)/(2.*h.y);float wv=wave(q,k,.5,.05);vec2 u=q*1.25+i*.37+.03*vec2(sin(q.y*9.+t*.6),cos(q.x*8.+t*.5));if(k.z>=0.)u+=normalize(q-k.xy+1e-4)*wv*.09;
vec3 o=mix(c*1.02,c*c*.30+vec3(0.,.02,.06),smoothstep(-.1,1.1,y));float a=caus(u,t*.42),b=caus(u*1.6+.4,t*.5+9.);
o+=mix(c,vec3(1.),.62)*(a*.62+b*.20)*(1.05-.65*y);o+=vec3(1.)*rays(q+i)*.22*(1.-y);o+=wv*.30;o+=mote(q+i*2.)*.22;o*=1.-.22*exp(-dot(q,q)*22.);return o;}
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
o+=c*.16*y*y;o+=mix(c,vec3(1.,.86,.6),.6)*sparks(q,i)*(.45+.55*y+1.2*f);o+=c*.55*wave(q,k,.55,.05);o*=1.-.42*exp(-dot(q,q)*20.);return o;}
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
