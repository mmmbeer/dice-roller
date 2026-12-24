import {artisanShader} from './artisan-finishes.js?v=7524fd9880e2'
import {cursedShader} from './cursed-finishes.js?v=ee229c19e473'
import {mineralShader} from './mineral-finishes.js?v=b4e870e0c3c2'
import {mythicShader} from './mythic-finishes.js?v=82dacd862986'
// These patterns run in the existing face pass. Each program compiles only
// the helpers for its own finish, including on the grouped WebGL 1 path.
export const workshopFunctions=`
#ifdef RESPONSIVE
uniform vec4 contactState; // contact or gaze xy, seconds since hit, impulse
uniform vec4 landingState; // seconds since landing, critical sign, drive angle, speed
#endif
#if defined(FROSTBITE) || defined(KINTSUGI) || defined(TURQUOISE)
// Distance between the two closest sites gives fine, branching fault lines.
vec2 cracks(vec2 p){
  vec2 tile=floor(p),f=fract(p);
  float a=5.,b=5.,seed=0.;
  for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
    vec2 g=vec2(float(i),float(j));
    vec2 s=vec2(hash(tile+g),hash(tile+g+21.));
    vec2 d=g+.17+.66*s-f;
    float r=dot(d,d);
    b=min(b,max(a,r));
    if(r<a){a=r;seed=s.y;}
  }
  return vec2(b-a,seed);
}
#endif
#ifdef CLOCKWORK
// The pitch radius and tooth count scale together. Use opposite angles for
// mating wheels. The recessed spokes reveal the movement below the gears.
vec3 gear(vec3 under,vec2 offset,float radius,float teeth,float rot,float glow){
  vec2 q=offset/radius;
  float d=length(q);
  if(d>1.13)return under;
  float a=atan(q.y,q.x+.00001)-rot;
  float tooth=smoothstep(-.33,.34,cos(a*teeth));
  float border=.91+.17*tooth;
  float spoke=strip(sin(3.*a)*d,.085);
  float plate=max(max(spoke,1.-smoothstep(.27,.3,d)),smoothstep(.70,.74,d));
  float rim=strip(d-.78,.04)+strip(d-border+.04,.065)+strip(d-.27,.05);
  float reflection=.5+.5*cos(2.*a+2.*rot+.3);
  vec3 brass=mix(vec3(.47,.212,.038),vec3(1.,.79,.39),reflection);
  brass*=.69+.32*tooth;
  brass+=rim*vec3(.57,.44,.22)+glow*vec3(.73,.45,.09);
  brass=mix(brass,vec3(.14,.07,.023),1.-smoothstep(.13,.16,d));
  brass+=vec3(.81,.78,.68)*strip(d,.12);
  return mix(under,brass,plate*(1.-smoothstep(border-.02,border+.02,d)));
}
#endif
#ifdef ARCANE_RUNES
float stroke(vec2 p,vec2 a,vec2 b){
  vec2 v=b-a;
  return length(p-a-v*clamp(dot(p-a,v)/dot(v,v),0.,1.));
}
float glyph(vec2 p,float id){
  float shape=mod(id,5.);
  p.x=abs(p.x);
  float spine=stroke(p,vec2(0.,-.72),vec2(0.,.72));
  if(shape<.5)return min(spine,stroke(p,vec2(.52,.15),vec2(0.,.72)));
  if(shape<1.5)return min(stroke(p,vec2(.45,0.),vec2(0.,.7)),
    stroke(p,vec2(.45,0.),vec2(0.,-.7)));
  if(shape<2.5)return min(spine,stroke(p,vec2(.52,.66),vec2(0.,-.13)));
  if(shape<3.5)return min(stroke(p,vec2(.47,-.71),vec2(0.,.7)),stroke(p,vec2(0.,-.2),vec2(.45,-.2)));
  return min(spine,stroke(p,vec2(.44,.62),vec2(.44,-.62)));
}
#endif
`

export const workshopShader=`
#ifdef RESPONSIVE
  float time=glowState.x;
  float age=landingState.x;
  float eventFade=1.-smoothstep(1.2,2.65,age);
  float win=max(0.,landingState.y)*eventFade;
  float loss=max(0.,-landingState.y)*eventFade;
  float hit=contactState.w*exp(-contactState.z*5.);
#endif
#if defined(DRAGONS_EYE)
  vec3 ray=refract(-V,N,.83);
  vec2 eye=screen+.11*viewPos.z*ray.xy;
  vec2 gaze=.15*contactState.xy+.047*vec2(sin(time*1.42),cos(time*1.8));
  vec2 iris=eye-gaze-vec2(0.,.08);
  float dist=length(iris);
  float a=atan(iris.y,iris.x+.00001);
  vec2 radial=iris/max(.001,dist);
  float fibers=noise(radial*28.+dist*2.)+.51*noise(radial*74.+dist*5.);
  float dark=strip(dist-.55,.10);
  vec3 amber=mix(vec3(.54,.085,.007),vec3(1.,.88,.12),fibers*.77);
  amber+=vec3(.92,.47,.045)*strip(dist-.235,.19);
  amber+=win*vec3(.87,.65,.13);
  float slit=abs(iris.x)+iris.y*iris.y*.62;
  float pupil=1.-smoothstep(.111,.13,slit+.076*hit);
  amber=mix(amber,vec3(.023,.008,.004)+win*vec3(1.22,.78,.08),pupil);
  amber*=1.-.84*dark;
  float blink=glowState.z*strip(mod(time,5.7)-3.24,.24);
  float lid=.41*(1.-max(loss,blink))-.79*eye.x*eye.x-abs(eye.y-.08);
  vec2 scales=face*9.;
  scales.x+=.5*floor(scales.y);
  float ridge=strip(fract(scales.y)-.21-.65*abs(fract(scales.x)-.5),.174);
  vec3 skin=(vec3(.024,.108,.077)+vec3(.21,.32,.10)*ridge)*light;
  color=mix(skin,amber,smoothstep(.002,.032,lid));
  color+=strip(lid,.043)*vec3(.59,.31,.063)+.18*shine+.21*rim;
  color+=vec3(.98,.99,.91)*strip(length((iris-vec2(-.15,.19))*vec2(.63,1.)),.072)*step(.03,lid);
  color+=edge*vec3(.23,.29,.071);
  alpha=.91+.09*edge;
  ink=mix(vec3(.044,.012,.012),vec3(1.,.98,.87),digit);
#elif defined(CLOCKWORK)
  float drive=landingState.z;
  vec2 p=screen+viewPos.z*refract(-V,N,.88).xy*.11;
  float brass=fieldNoise(pos*14.);
  color=vec3(.073,.039,.021)+vec3(.24,.12,.055)*brass;
  color=gear(color,p-vec2(-.225,.096),.36,18.,drive,win);
  color=gear(color,p-vec2(.375,.096),.24,12.,-drive*1.5+.2618,win);
  color=gear(color,p-vec2(-.225,-.484),.22,11.,-drive*18./11.+.4284,win);
  float spark=strip(fract(angle*2.55+.11)-.5,.074)*strip(r-.19-.57*fract(age*2.2),.157);
  color+=vec3(1.8,.98,.25)*spark*loss;
  color+=edge*(vec3(.63,.36,.074)+.41*shine)+.085*shine;
  // Keep moving specular highlights away from the result.
  color*=mix(.32,.96,smoothstep(.14,.5,max(abs(screen.x),abs(screen.y)*1.22)));
  ink=mix(vec3(.013,.006,.002),vec3(1.,.99,.94),digit);
#elif defined(FROSTBITE)
  vec3 ray=refract(normalize(incident),axis,.74);
  vec3 p=pos+ray*.21;
  float ice=fieldNoise(p*4.)+.24*fieldNoise(p*16.);
  vec2 fault=cracks((face+axis.xy)*3.5+.24*ice);
  float frost=smoothstep(-.58,.6,age-.82+1.32*r);
  float split=strip(fault.x,.038+.045*loss)*frost;
  float halo=strip(fault.x,.17)*frost;
  vec2 spoke=abs(vec2(cos(angle*3.),sin(angle*3.)));
  float stem=strip(r*spoke.y,.029);
  float branch=strip(fract((r*spoke.x-r*spoke.y)*6.)-.5,.13)*strip(r*spoke.y,.135);
  float bloom=(stem+branch)*win*(1.-smoothstep(age*1.8,age*1.8+.23,r));
  color=mix(vec3(.028,.19,.42),vec3(.62,.91,1.),ice)*light;
  color+=vec3(.25,.63,.94)*halo*.44+split*vec3(.75,.96,1.);
  color+=bloom*vec3(.85,1.,1.)+.21*shine+.22*rim+edge*vec3(.37,.59,.74);
  color*=1.-loss*.81*strip(fault.x,.039);
  alpha=min(1.,.62+.23*ice+.43*edge+.36*halo);
  ink=mix(vec3(.96,1.,1.),vec3(.006,.055,.18),digit);
#elif defined(QUICKSILVER)
  vec2 delta=screen-contactState.xy;
  float d=length(delta),t=contactState.z;
  float wave=d-t*1.54;
  float slope=sin(wave*34.)*strip(wave,.53)*contactState.w*exp(-1.8*t);
  vec3 bent=normalize(N+.67*viewPos+vec3(.49*slope*delta/max(.01,d),0.));
  vec3 R=reflect(-V,bent);
  float horizon=R.y+.14*sin(R.x*4.)+.17*R.z;
  float sky=smoothstep(-.15,.07,horizon);
  color=mix(vec3(.089,.107,.17),vec3(.86,.93,1.),sky);
  color+=vec3(.61,.65,.71)*strip(horizon+.37,.26);
  color-=vec3(.49,.41,.34)*strip(horizon-.66,.47);
  color+=.45*studio(R)+.21*rim+edge*(.17+.16*shine);
  ink=mix(vec3(.94,.98,1.),vec3(.025,.046,.105),digit);
#elif defined(KINTSUGI)
  vec2 ceramic=face+axis.xy*1.79;
  vec2 fault=cracks(ceramic*2.24+.07*noise(ceramic*17.)+.025*noise(ceramic*61.));
  float gold=strip(fault.x,.064);
  float lip=strip(fault.x,.105);
  float petal=strip(length(ceramic)-.22-.063*cos(atan(ceramic.y,ceramic.x+.001)*6.),.019);
  vec3 china=mix(vec3(.95,.91,.817),vec3(.024,.16,.40),step(.74,fault.y));
  vec3 metal=mix(vec3(.64,.29,.035),vec3(1.,.86,.38),.48+.34*N.y+.18*refl.x);
  color=china*(.72+.28*light)*(1.-.43*lip-.26*petal)+.125*shine;
  color=mix(color,metal+.55*shine+.28*strip(fault.x,.016),gold);
  color+=edge*vec3(.16,.099,.042);
  ink=mix(vec3(1.,.97,.81),vec3(.013,.049,.15),digit);
#elif defined(SAKURA)
  vec3 ray=refract(-V,N,.78);
  float drift=age<0.?1.:exp(-1.37*age);
  color=mix(vec3(.77,.24,.46),vec3(1.,.77,.82),.54+.42*screen.y);
  alpha=.66;
  // Two refracted planes at different depths hold pale and carmine petals.
  for(int i=0;i<2;i++){
    float layerId=float(i);
    vec2 field=screen+ray.xy*viewPos.z*(.15+.24*layerId);
    field+=drift*vec2(.14*sin(2.8*time+layerId+field.y),-.41-.17*cos(2.1*time+field.x));
    field=field*(2.31+.71*layerId)+vec2(1.37,2.81)*layerId;
    float seed=hash(floor(field)+11.);
    vec2 p=fract(field)-.5+.30*vec2(seed-.5,hash(floor(field)+32.)-.5);
    float spin=seed*6.28+drift*(2.2*sin(time*2.+seed*3.)+1.4);
    p=mat2(cos(spin),sin(spin),-sin(spin),cos(spin))*p;
    p.x/=.82+.18*sin(3.*time+seed*4.)*drift;
    float cut=length(p*vec2(1.31,.84))+.065*strip(p.x,.082)*step(.06,p.y)+.19*max(0.,-p.y);
    float petal=1.-smoothstep(.193,.214,cut);
    vec3 rose=mix(vec3(.87,.035,.265),vec3(1.,.98,.98),seed*.85+.27+p.y);
    rose+=.2*strip(p.x,.018);
    color=mix(color,rose,petal*(.7+.3*layerId));
    alpha+=petal*.22;
  }
  color=color*(.75+.25*light)+.20*shine+.12*rim+edge*vec3(.29,.16,.19);
  ink=mix(vec3(1.,.92,.94),vec3(.25,.009,.094),digit);
#elif defined(ARCANE_RUNES)
  float turn=angle*.15915494*12.+6.;
  vec2 p=vec2(fract(turn)-.5,r-.542)*vec2(3.32,7.4);
  float carved=glyph(p,floor(turn));
  float sweep=fract((floor(turn)-time*2.1)/12.);
  float lit=win+(1.-win)*smoothstep(.45,1.,sweep);
  float flicker=abs(sin(age*13.))*(1.-smoothstep(.12,.74,age));
  float lightLevel=1.-loss*(1.-flicker);
  float stone=fieldNoise(pos*9.)+.29*fieldNoise(pos*63.);
  color=vec3(.14,.107,.22)*stone*light+.036*shine;
  color+=vec3(.41,.14,.79)*(strip(r-.704,.021)+strip(r-.39,.015)+.42*edge);
  color*=1.-.78*strip(carved,.227);
  color+=vec3(.42,.16,.96)*lightLevel*(.26+lit)*strip(carved,.35);
  color+=vec3(.77,.71,1.)*lightLevel*(.19+lit)*strip(carved,.108)+win*vec3(.36,.17,.57)*strip(r-.55,.31);
  ink=mix(vec3(.037,.007,.087),vec3(.96,.915,1.),digit);
#elif defined(MIMIC)
  float x=screen.x;
  float grain=noise(vec2(4.*screen.x,49.*screen.y+sin(7.*x)))+.29*noise(screen*80.);
  color=mix(vec3(.18,.054,.009),vec3(.64,.283,.076),grain)*light;
  float strap=abs(abs(x)-.54);
  float stud=length(vec2(strap,mod(screen.y+.15,.3)-.15));
  vec3 metal=vec3(.91,.564,.14)*(.66+.36*light);
  color=mix(color,metal*.77,strip(strap,.085));
  color+=vec3(.74,.58,.37)*strip(stud,.045);
  float y=screen.y+.244-.33*x*x;
  float peek=strip(mod(time,4.9)-2.6,.84);
  float snap=1.-smoothstep(.14,.45,age);
  float open=mix(.25+.33*peek+.37*landingState.w,1.,win);
  open=mix(open,.01+.92*snap,loss);
  float jaw=.036+open*.234-.29*x*x;
  float inside=1.-smoothstep(-.012,.009,abs(y)-jaw);
  float tooth=abs(fract(x*6.8+step(0.,y)*.5)-.5);
  float fang=step(jaw-(.47-tooth)*.32,abs(y))*step(tooth,.47);
  vec3 mouth=mix(vec3(.087,.006,.021),vec3(1.,.924,.67),fang);
  float coin=length(fract(screen*8.+vec2(.35,0.))-.5);
  vec3 hoard=vec3(.65,.24,.006)+vec3(.71,.68,.09)*strip(coin,.53)+.46*strip(coin-.35,.075);
  mouth=mix(mouth,hoard,win);
  color=mix(color,mouth,inside);
  float reach=open*(1.-win);
  float tongue=length(vec2((x-.24-.085*sin(8.*y+time*3.))*.87,(y+.29*reach)*.57));
  color=mix(color,vec3(.87,.083,.27)+.29*strip(tongue-.072,.027),strip(tongue,.135)*smoothstep(.26,.5,reach));
  color+=edge*(.53*metal+.28*shine)+.046*shine;
  ink=mix(vec3(.054,.014,.004),vec3(1.,.963,.78),digit);
#else
  ${mythicShader}
  ${mineralShader}
  ${artisanShader}
  ${cursedShader}
#endif
`
