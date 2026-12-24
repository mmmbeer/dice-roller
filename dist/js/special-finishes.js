import {stoneShader} from './stone-finishes.js?v=1602f2b407b5'
import {collectionShader} from './collection-finishes.js?v=37b4369f1e0f'
import {fantasyShader} from './fantasy-finishes.js?v=8b984b87a35c'
// Each variant compiles only its own pattern. Object-space details turn
// with the die. The liquid level and the projected horizon stay in view space.
export const specialShader=`
  float edge=edgeLight();
  float digit=smoothstep(.4,.78,printed.g);
  vec3 ink=mix(vec3(.03,.02,.055),vec3(1.,.96,.81),digit);
  vec3 axis=normalize(localNormal);
  vec3 u=normalize(cross(axis,abs(axis.y)<.9?vec3(0.,1.,0.):vec3(1.,0.,0.)));
  vec3 w=cross(axis,u);
  vec2 face=vec2(dot(pos,u),dot(pos,w));
  vec2 screen=viewPos.xy;
  float r=length(screen);
  float angle=atan(screen.y,screen.x+.00001);
  float light=.66+.24*facing+.25*N.y+.1*N.x;
  #if defined(WICKER) || defined(CARDBOARD) || defined(SILK) || defined(CANDY) || defined(SPECTRAL) || defined(SOUL_TRAP) || defined(PORCELAIN) || defined(JADE) || defined(TURQUOISE)
    ${collectionShader}
  #elif defined(OBSIDIAN) || defined(CORAL) || defined(GRANITE) || defined(POLISHED_MARBLE) || defined(LAVA)
    ${stoneShader}
  #elif defined(NEON_LIGHT)
    // Light an inset tube along each physical face boundary. Its bright
    // center stays narrow while the surrounding pink glow fades inward.
    float gap=seamDistance()-.064;
    float power=.92+.08*sin(glowState.x*2.4)+.14*glowState.y;
    float tube=strip(gap,.023);
    float halo=strip(gap,.14);
    color=vec3(.052,.019,.13)*light+.074*shine;
    color+=power*(vec3(1.,.019,.45)*(.47*halo+.51*strip(gap,.052))
                 +vec3(1.,.81,.97)*tube);
    color+=edge*vec3(.24,.023,.18);
    ink=mix(vec3(.005,.12,.26),vec3(.54,1.,1.),digit);
  #elif defined(ELECTRONICS)
    // Copper pads and paired circuit traces. Adjacent cells meet at the
    // same terminals, regardless of the 90-degree turn in each cell.
    vec2 grid=(face+axis.xy)*2.68;
    vec2 tile=floor(grid);
    vec2 p=fract(grid);
    if(hash(tile)>.5)p.x=1.-p.x;
    vec2 corner=p.x+p.y>1.?1.-p:p;
    float track=max(max(corner.x,corner.y),.7071*(corner.x+corner.y));
    float line=abs(abs(track-.5)-.062);
    float pad=length(corner-vec2(.31));
    // Move a narrow packet along each copper trace. The pad glows as
    // the packet crosses it. Track geometry stays anchored to the facet.
    float clock=glowState.x*.84+hash(tile);
    float along=corner.x-corner.y;
    float pulse=strip(fract(along*.7-clock)-.5,.2);
    float contact=strip(fract(-clock)-.5,.24);
    vec3 trace=mix(vec3(.018,.35,.5),vec3(.61,1.,1.),pulse);
    color=vec3(.018,.108,.15)*light+.07*shine
         +trace*((.16+.46*pulse)*strip(line,.105)+strip(line,.029))
         +vec3(1.,.67,.21)*(strip(pad-.072,.038)+contact*strip(pad,.156))
         +edge*(vec3(.07,.45,.56)+.24*shine);
    ink=mix(vec3(.01,.04,.08),vec3(.86,1.,1.),digit);
  #elif defined(NECROMANCY)
    vec3 ray=refract(normalize(incident),axis,.64);
    float time=glowState.x;
    vec3 p=pos+.31*ray;
    p+=vec3(.063*sin(3.*p.y+time),-.115*time,.072*cos(time*.81+3.*p.x));
    float smoke=fieldNoise(p*3.4+fieldNoise(p*6.))+.2*fieldNoise(p*15.);
    float vapor=strip(smoke-.58,.24);
    float spirit=strip(smoke-.58,.027);
    vec3 mist=vec3(.03,.76,.31)*vapor+vec3(.38,.75,.29)*spirit;
    color=vec3(.11,.035,.18)*light+vec3(.27,.045,.39)*smoke*smoke
         +mist*smoothstep(.16,.78,fieldNoise(p*2.6+1.))+.085*shine
         +edge*(vec3(.22,.43,.35)+.23*shine);
    // A skeletal face looks out through the smoke above each inscription.
    vec2 skull=vec2(abs(st.x-.5),st.y-.687)*12.;
    float head=max(strip(length(skull),.98),step(skull.x,.51)*strip(skull.y+.63,.52));
    float eye=strip(length((skull-vec2(.34,-.05))*vec2(1.,1.22)),.29);
    float teeth=strip(skull.y+.71,.31)*step(.39,fract(skull.x*4.5));
    color=mix(color,vec3(.64,1.,.8),head*(1.-eye)*(1.-teeth)*.91*(1.-bevel));
    float gaze=strip(length(skull-vec2(.34,-.05)),.158);
    color+=vec3(.28,.99,.6)*gaze*(.65+.35*sin(2.35*time))*(1.-bevel);
    ink=mix(vec3(.06,.01,.1),vec3(.87,1.,.82),digit);
    alpha=.93+.07*edge;
  #elif defined(BLACK_HOLE)
    float tilt=.31+.33*localNorth.x;
    vec2 p=mat2(cos(tilt),-sin(tilt),sin(tilt),cos(tilt))*screen;
    float grain=fieldNoise(pos*12.)-.5;
    // The hot disk passes in front of the dark center and curves over its far side.
    float lens=sqrt(max(0.,.144-p.x*p.x));
    float band=abs(p.y-.75*lens*step(.025,p.y)-.024*grain);
    float ring=abs(r-.365+.016*grain);
    // Fast inner material overtakes the cooler outer wisps.
    float orbit=angle*3.-glowState.x*2.95;
    float stream=.57+.43*sin(band*96.+orbit+grain*2.);
    float knots=strip(sin(orbit+ring*15.)-.87,.27);
    float current=strip(fract(p.x*.73+.24*band-.58*glowState.x)-.5,.24);
    vec3 fire=mix(vec3(.74,.18,.91),vec3(1.,.52,.16),smoothstep(-.42,.3,p.x));
    color=vec3(.018,.012,.061)+.57*stars(face*11.,.34,.094)
         +vec3(.21,.067,.41)*strip(ring,.36)+edge*(.19*shine+vec3(.22,.14,.38));
    color*=smoothstep(.326,.38,r);
    color+=fire*(strip(ring,.098)*(.5+.53*knots)+strip(band,.15)*stream)
          +vec3(1.,.79,.54)*((.38+.88*knots)*strip(ring,.031)
          +(.43+.95*current)*strip(band,.04));
  #elif defined(SUNBURST)
    float time=glowState.x;
    vec2 radial=vec2(cos(angle),sin(angle));
    float rays=noise(radial*22.+r*1.2)+.53*noise(radial*65.);
    float wave=fract(r*1.32-time*.61-.14*rays);
    float flare=strip(wave-.5,.23)*smoothstep(.28,1.,rays);
    float heat=clamp(.73-r*.92+.48*rays+.50*flare+.08*sin(1.9*time),.0,1.);
    color=mix(vec3(.98,.19,.015),vec3(1.,.86,.12),heat)*light
         +vec3(.42,.31,.57)*smoothstep(.79,1.,heat)+.15*shine
         +edge*vec3(.54,.39,.16);
    ink=mix(vec3(1.,.87,.33),vec3(.21,.038,.006),digit);
  #elif defined(LIQUID_MAGIC) || defined(BREWER)
    // Follow one free surface through the whole die. Bend the viewing ray
    // slightly at each facet, rather than restarting the wave on each face.
    vec3 ray=refract(-V,N,.82);
    vec2 glass=screen+viewPos.z*mix(-V.xy,ray.xy,.34);
    float t=liquid.x,tilt=liquid.y;
    float energy=min(1.,liquid.z+abs(tilt)*.65);
    float x=glass.x;
    float crest=sin(6.2*x-t*5.1)+.44*sin(12.3*x+t*7.6);
    float wave=(.022+.135*energy)*crest+tilt*x;
    float level=glass.y-wave+.075-.11*x*x;
    float depth=sqrt(max(0.,.74-dot(glass,glass)));
    // The far edge is visible through a curved, translucent band of liquid.
    #ifdef BREWER
    // The head rises on impact. Foam follows the same tilted free surface
    // as the ale, with smaller bubbles rising from beneath the rim.
    level-=.29;
    float froth=noise(vec2(x*12.,t*.76))+.35*noise(vec2(x*32.,t));
    float cap=level-.06*froth;
    float top=cap-.16-.13*energy-.035*noise(glass*25.);
    vec2 bubbles=vec2(x+.013*sin(7.*glass.y+t*1.4),glass.y-.31*t)*7.6;
    float seed=hash(floor(bubbles));
    vec2 bead=fract(bubbles)-.5+.28*(seed-.5);
    float ring=strip(length(bead)-.16*seed,.052)*step(.34,seed);
    float fizz=ring+.8*strip(length(bead+vec2(.055,-.07)),.083);
    vec3 ale=mix(vec3(.55,.116,.008),vec3(1.,.65,.038),.34+.47*depth+.31*level);
    ale+=vec3(.99,.73,.23)*(.42*fizz+.22*strip(cap,.14));
    float pores=noise(glass*51.+.25*t);
    vec3 foam=mix(vec3(.95,.69,.32),vec3(1.,.997,.9),smoothstep(-.1,.08,cap+.12*pores));
    vec3 glassColor=vec3(.48,.27,.105)+.11*depth;
    color=mix(ale,foam,smoothstep(-.035,.012,cap));
    color=mix(color,glassColor,smoothstep(-.02,.025,top));
    color=color*(.73+.27*light)+.16*shine+.2*rim+edge*(vec3(.34,.21,.086)+.34*shine);
    alpha=mix(.94,.44,smoothstep(-.03,.05,top))+.32*edge;
    ink=mix(vec3(.135,.039,.006),vec3(1.,.97,.82),digit);
    #else
    float farLevel=level-(.13+.068*sin(4.*x+t*4.))*depth;
    float surface=strip(level,.029);
    float back=strip(farLevel,.024);
    float band=smoothstep(-.024,.016,level)*(1.-smoothstep(-.015,.018,farLevel));
    vec2 current=glass+vec2(.11*sin(t*2.1+glass.y*6.),.16*sin(t*1.8+x*5.)-t*.12);
    float flow=noise(current*3.4+.64*noise(current*5.7));
    float swirl=strip(flow-.52+.08*sin(7.*level),.092);
    vec3 air=mix(vec3(.018,.035,.18),vec3(.025,.37,.51),depth);
    air+=vec3(.01,.6,.75)*strip(farLevel,.29)+vec3(.035,.22,.28)*flow;
    vec3 elixir=mix(vec3(.18,.012,.45),vec3(.99,.035,.65),flow*.83+.26*depth);
    elixir+=vec3(.44,.10,.45)*(swirl*.71+strip(level,.22));
    // Bubbles advect upward inside the fluid. Separate drops follow short
    // ballistic arcs from the agitated surface and sink back into it.
    vec2 grid=(glass+vec2(.024*sin(9.*glass.y+3.*t),-.23*t))*4.9;
    float seed=hash(floor(grid));
    vec2 bubble=fract(grid)-.5;
    float radius=.072+.137*seed;
    float foam=strip(length(bubble)-radius,.048)*step(.46,seed)
              +strip(length(bubble+.46*radius),.065);
    elixir+=vec3(.52,.78,1.)*foam;
    float lane=floor(x*5.);
    float h=hash(vec2(lane,14.));
    float age=fract(t*(1.3+.5*h)+h*4.);
    vec2 drop=vec2(fract(x*5.)-.5+.16*sin(h*27.+age*3.),
                   5.*(level-energy*(.2+.36*h)*4.*age*(1.-age)));
    float size=(.12+.19*h)*smoothstep(.09,.54,energy);
    float bead=1.-smoothstep(size,size+.036,length(drop));
    bead*=smoothstep(.028,.104,level)*smoothstep(.06,.21,energy);
    air=mix(air,vec3(.95,.23,1.)+vec3(.25,.7,.65)*strip(length(drop+.34*size),.11),bead);
    color=mix(elixir,air,smoothstep(-.019,.019,level))*(.78+.24*light)
         +vec3(.16,.67,.67)*band+vec3(.83,1.,1.)*(surface+.66*back)
         +.16*shine+rim*vec3(.25,.42,.56)+edge*(vec3(.29,.36,.51)+.31*shine);
    alpha=.83+.17*min(1.,edge+surface+bead+1.-smoothstep(-.08,.06,level));
    ink=mix(vec3(.095,.004,.19),vec3(1.,.97,1.),digit);
    #endif
  #elif defined(LEATHER)
    // Stitch parallel to the nearest real seam, including on non-triangular faces.
    float distanceToSeam=2.,along=0.;
    for(int i=0;i<FACE_COUNT;i++){
      vec3 other=planes[i].xyz;
      float d=planes[i].w-dot(pos,other);
      if(dot(axis,other)<.98&&d<distanceToSeam){
        distanceToSeam=d;
        along=dot(pos,cross(axis,other));
      }
    }
    float pebble=fieldNoise(pos*41.);
    float grain=fieldNoise(pos*99.);
    float crease=strip(pebble-.48,.122);
    float hide=.66+.28*fieldNoise(pos*5.)+.29*grain-.19*crease;
    float seam=distanceToSeam-.068;
    float stitch=strip(seam,.014)*strip(fract(along*10.)-.5,.41)*(1.-bevel);
    color=tint*light*hide*(1.-.32*strip(seam,.03)-.52*edge)+.038*shine;
    color=mix(color,vec3(1.,.78,.46)*light,stitch);
    ink=mix(vec3(.18,.052,.019),vec3(1.,.85,.54),digit);
  #elif defined(RADIOACTIVE)
    float fleck=fieldNoise(pos*47.);
    float acid=fieldNoise(pos*4.+fieldNoise(pos*7.))+.14*fleck;
    vec3 glow=mix(vec3(.19,.45,.005),vec3(.72,1.,.018),smoothstep(.24,.74,acid));
    vec2 stamp=fract(face*1.85+.5)-.5;
    float radius=length(stamp);
    float fan=step(0.,sin(3.*atan(stamp.y,stamp.x+.00001)));
    float trefoil=max(strip(radius,.061),fan*step(.086,radius)*step(radius,.235));
    float warning=step(.52,fract((pos.x+pos.y*.63+pos.z*.36)*4.));
    // A slower phosphor glow under the warning stencil, with scattered
    // points of light that fade at different times inside the green glass.
    float time=glowState.x;
    float activity=.5+.5*sin(time*2.6+acid*3.2-1.6);
    float sparks=smoothstep(.74,.93,fleck)*smoothstep(.33,.96,activity);
    color=glow*(.31+.45*light+.4*activity)+.15*shine
         +vec3(.77,1.,.53)*sparks+vec3(.34,.41,.08)*strip(acid-.55,.086)*activity;
    color=mix(color,vec3(.038,.058,.014),trefoil*.54);
    color=mix(color,mix(vec3(.035),vec3(.87,1.,.1),warning),edge);
    ink=mix(vec3(.91,1.,.29),vec3(.034,.046,.012),digit);
  #else
    ${fantasyShader}
  #endif
`
