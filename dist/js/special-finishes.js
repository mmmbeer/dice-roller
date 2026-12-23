// Each variant compiles only its own pattern. Object-space details turn
// with the die. The liquid level and the projected horizon stay in view space.
export const specialShader=`
  float edge=edgeLight();
  float digit=smoothstep(.4,.78,texture2D(faceMap,st).g);
  vec3 ink=mix(vec3(.03,.02,.055),vec3(1.,.96,.81),digit);
  vec3 axis=normalize(localNormal);
  vec3 u=normalize(cross(axis,abs(axis.y)<.9?vec3(0.,1.,0.):vec3(1.,0.,0.)));
  vec3 w=cross(axis,u);
  vec2 face=vec2(dot(pos,u),dot(pos,w));
  vec2 screen=viewPos.xy;
  float r=length(screen);
  float angle=atan(screen.y,screen.x+.00001);
  float light=.66+.24*facing+.25*N.y+.1*N.x;
  #ifdef ELECTRONICS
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
    float pulse=strip(fract(track+corner.x*.8)-.5,.15);
    vec3 trace=mix(vec3(.02,.36,.48),vec3(.33,.92,1.),pulse);
    color=vec3(.018,.108,.15)*light+.07*shine
         +trace*(.19*strip(line,.094)+strip(line,.026))
         +vec3(.9,.61,.22)*strip(pad-.072,.038)
         +edge*(vec3(.07,.45,.56)+.24*shine);
    ink=mix(vec3(.01,.04,.08),vec3(.86,1.,1.),digit);
  #elif defined(NECROMANCY)
    vec3 ray=refract(normalize(incident),axis,.64);
    vec3 p=pos+.31*ray;
    float smoke=fieldNoise(p*3.4+fieldNoise(p*6.))+.2*fieldNoise(p*15.);
    float vapor=strip(smoke-.58,.24);
    float spirit=strip(smoke-.58,.027);
    vec3 mist=vec3(.03,.76,.31)*vapor+vec3(.38,.75,.29)*spirit;
    color=vec3(.11,.035,.18)*light+vec3(.27,.045,.39)*smoke*smoke
         +mist*smoothstep(.18,.79,fieldNoise(pos*3.))+.085*shine
         +edge*(vec3(.22,.43,.35)+.23*shine);
    // A skeletal face looks out through the smoke above each inscription.
    vec2 skull=vec2(abs(st.x-.5),st.y-.687)*12.;
    float head=max(strip(length(skull),.98),step(skull.x,.51)*strip(skull.y+.63,.52));
    float eye=strip(length((skull-vec2(.34,-.05))*vec2(1.,1.22)),.29);
    float teeth=strip(skull.y+.71,.31)*step(.39,fract(skull.x*4.5));
    color=mix(color,vec3(.64,1.,.8),head*(1.-eye)*(1.-teeth)*.91*(1.-bevel));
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
    float stream=.74+.26*sin(band*126.+angle*4.+grain*4.);
    vec3 fire=mix(vec3(.74,.18,.91),vec3(1.,.52,.16),smoothstep(-.42,.3,p.x));
    color=vec3(.018,.012,.061)+.57*stars(face*11.,.34,.094)
         +vec3(.21,.067,.41)*strip(ring,.36)+edge*(.19*shine+vec3(.22,.14,.38));
    color*=smoothstep(.326,.38,r);
    color+=fire*(strip(ring,.086)*.8+strip(band,.15)*stream)
          +vec3(1.,.79,.54)*(.72*strip(ring,.023)+strip(band,.033));
  #elif defined(SUNBURST)
    vec2 radial=vec2(cos(angle),sin(angle));
    float rays=noise(radial*24.+r*1.2)+.53*noise(radial*66.);
    float flare=strip(r-.32,.19);
    float heat=clamp(.86-r*.88+.46*rays+.17*flare,.0,1.);
    color=mix(vec3(.98,.19,.015),vec3(1.,.86,.12),heat)*light
         +vec3(.42,.31,.57)*smoothstep(.79,1.,heat)+.15*shine
         +edge*vec3(.54,.39,.16);
    ink=mix(vec3(1.,.87,.33),vec3(.21,.038,.006),digit);
  #elif defined(LIQUID_MAGIC)
    vec3 ray=refract(normalize(incident),axis,.66);
    vec3 p=pos+ray*.34;
    float flow=fieldNoise(p*2.3+.56*fieldNoise(p*3.7));
    float level=screen.y+.16*sin(6.*screen.x+flow*5.)+.32*(flow-.5);
    float meniscus=strip(level,.044);
    float swirl=strip(fract(flow*3.+level*.42)-.5,.11);
    vec3 upper=mix(vec3(.025,.063,.33),vec3(.02,.96,1.),smoothstep(.13,.82,flow));
    vec3 lower=mix(vec3(.22,.01,.44),vec3(1.,.08,.81),smoothstep(.18,.78,flow));
    vec2 bubbles=fract(face*6.+.2)-.5;
    float bubble=strip(length(bubbles)-.144,.053)*step(.75,hash(floor(face*6.+.2)));
    color=mix(lower,upper,smoothstep(-.026,.026,level))*light
         +vec3(.48,.77,1.)*(meniscus+.24*swirl+.58*bubble)
         +.19*shine+edge*(vec3(.31,.35,.56)+.27*shine);
    alpha=.88+.12*min(1.,edge+meniscus+bubble);
    ink=mix(vec3(.12,.01,.22),vec3(1.,.95,1.),digit);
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
    color=glow*(.56+.48*light)+.18*shine;
    color=mix(color,vec3(.038,.058,.014),trefoil*.54);
    color=mix(color,mix(vec3(.035),vec3(.87,1.,.1),warning),edge);
    ink=mix(vec3(.91,1.,.29),vec3(.034,.046,.012),digit);
  #endif
`
