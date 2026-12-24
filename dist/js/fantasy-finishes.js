import {workshopShader} from './workshop-finishes.js?v=73e2c46336f1'
// Patterns share the face basis, lighting and engraving mask in special-finishes.
// Keep each finish behind its own define so unused patterns cost no GPU work.
export const fantasyShader=`
  #if defined(CLOUD)
    // Two cloud banks at different depths. The upper rims catch sunlight
    // while the gaps between the banks reveal the felt through the glass.
    vec3 ray=refract(-V,N,.85);
    vec2 sky=screen+viewPos.z*mix(-V.xy,ray.xy,.42);
    float time=glowState.x;
    color=mix(vec3(.19,.48,.83),vec3(.65,.88,1.),.49-.42*sky.y);
    alpha=.38;
    for(int i=0;i<2;i++){
      float layerIndex=float(i);
      vec2 p=sky*(1.13-.24*layerIndex)+ray.xy*.09*layerIndex;
      p.x+=layerIndex*1.46-time*(.045+.028*layerIndex);
      p.y+=.56*layerIndex-.32+.05*sin(time*.42+4.*p.x);
      float warp=noise(p*9.)-.5;
      vec2 cell=vec2(fract(p.x+.5)-.5,p.y);
      float puff=min(length(cell-vec2(-.08,.04))-.265,
                     length(cell-vec2(.21,-.035))-.177);
      puff=min(puff,length(cell-vec2(-.32,-.06))-.148);
      float d=min(puff,abs(p.y+.12)*.85-.096)+.076*warp+.023*(noise(p*29.)-.5);
      float cloud=1.-smoothstep(-.062,.045,d);
      float sun=smoothstep(-.21,.11,p.y+.105*warp);
      vec3 cotton=mix(vec3(.56,.71,.91),vec3(1.,.995,.97),sun);
      color=mix(color,cotton,cloud);
      alpha=mix(alpha,.95,cloud);
    }
    color*=.77+.25*light;
    color+=.13*shine+edge*(vec3(.18,.24,.28)+.21*shine);
    alpha=min(1.,alpha+.31*edge+.12*rim);
    ink=mix(vec3(.97,1.,1.),vec3(.035,.12,.265),digit);
  #elif defined(DRUID)
    // A sinuous climbing stem with alternating pairs of pointed leaves.
    // Each new shoot starts at its petiole and opens towards the tip.
    vec2 p=mat2(.89,.456,-.456,.89)*face+axis.xy*.45;
    float time=glowState.x;
    float curl=.104*sin(8.*p.y+axis.z*3.);
    float stem=mod(p.x-curl+.276,.552)-.276;
    float moss=fieldNoise(pos*7.)+.25*fieldNoise(pos*23.);
    color=mix(vec3(.014,.086,.065),vec3(.13,.34,.105),moss)*light;
    color=mix(color,vec3(.66,.73,.24)*light,strip(stem,.024));
    float row=floor(p.y/.21);
    float signX=mod(row,2.)*2.-1.;
    float y=row*.21;
    float root=.104*sin(8.*y+axis.z*3.);
    vec2 leaf=vec2(signX*(mod(p.x-root+.276,.552)-.276),p.y-y);
    float seed=hash(vec2(row,axis.z));
    float growth=1.-.79*smoothstep(.03,.68,glowState.y*(.75+seed));
    leaf/=growth*(.81+.2*seed+.05*sin(time*1.7+row));
    float along=dot(leaf,vec2(.8,.6));
    float across=dot(leaf,vec2(-.6,.8))+.012*sin(along*23.);
    float width=.078*max(0.,sin(clamp(along/.247,0.,1.)*3.14159));
    float blade=1.-smoothstep(-.008,.006,abs(across)-width);
    blade*=smoothstep(0.,.018,min(along,.247-along));
    vec3 green=mix(vec3(.15,.48,.095),vec3(.68,.89,.27),.48+.32*seed+.2*sign(across));
    green+=vec3(.29,.22,.075)*strip(across,.01);
    color=mix(color,green*light,blade);
    color+=.036*shine+edge*(vec3(.43,.32,.075)+.17*shine);
    ink=mix(vec3(.012,.067,.02),vec3(1.,.93,.62),digit);
  #elif defined(RAINBOW)
    float time=glowState.x;
    float arc=dot(screen,vec2(.37,.54))+.135*screen.x*screen.x;
    float hue=arc+.06*sin(3.*arc+time*.8)+time*.048+.05*refl.x;
    vec3 ribbon=spectrum(hue);
    float silk=strip(fract(arc*2.1-.18*time)-.5,.29);
    color=(.17+.82*ribbon)*(.62+.38*light)+.16*silk+.13*shine;
    vec2 grid=(face+axis.xy)*4.8;
    float seed=hash(floor(grid));
    vec2 spark=abs(fract(grid)-vec2(.32+.34*seed,.63-.26*seed));
    float pulse=.5+.5*sin(time*(2.+seed)+seed*47.);
    float glint=strip(min(spark.x,spark.y),.046)*strip(length(spark),.39)
               +strip(length(spark),.12)+.44*strip(length(spark),.27);
    color+=glint*pulse*pulse+edge*(.37+.25*shine)+.16*rim;
    ink=mix(vec3(1.,.99,.91),vec3(.12,.022,.215),digit);
  #elif defined(LEOPARD)
    // Stagger irregular, broken rosettes. Smaller spots are solid black.
    vec2 p=face*3.48+axis.xy*7.;
    p.x+=.47*floor(p.y);
    vec2 tile=floor(p);
    float seed=hash(tile+1.);
    vec2 spot=fract(p)-.5+.15*(vec2(seed,hash(tile+17.))-.5);
    spot.y*=.87+.38*hash(tile+3.);
    float a=atan(spot.y,spot.x+.0001)+seed*17.;
    float fur=noise(face*vec2(137.,65.))-.5;
    float size=.245+.086*seed;
    float d=length(spot)+.038*sin(3.*a)+.019*cos(5.*a)+.05*fur;
    float broken=smoothstep(-.84,-.28,sin(a*3.+seed*5.)+.36*cos(a*5.));
    float ring=strip(d-size,.125)*broken;
    float mark=seed<.18?1.-smoothstep(.115,.196,d):ring;
    vec3 coat=mix(vec3(.76,.39,.12),vec3(1.,.79,.44),fieldNoise(pos*3.));
    coat=mix(coat,vec3(.61,.298,.09),1.-smoothstep(size-.04,size+.06,d));
    color=mix(coat,vec3(.077,.042,.029),mark)*light*(1.+fur*.16);
    color+=.034*shine+edge*vec3(.13,.075,.025);
    ink=mix(vec3(.074,.026,.01),vec3(1.,.99,.89),digit);
  #elif defined(OPAL)
    // Vary color by viewing angle in several strata of irregular flakes.
    vec3 ray=refract(normalize(incident),axis,.71);
    vec3 p=pos+ray*.125;
    float milk=fieldNoise(p*3.7);
    float fire=fieldNoise(p*9.+milk*2.);
    float shard=fieldNoise(p*23.+fire);
    float split=floor(5.*fire+.91*shard);
    float tilt=dot(refl,vec3(.24,.35,.17))+.053*sin(glowState.x*1.23);
    vec3 flash=spectrum(split*.207+tilt+milk*.52);
    float sheen=smoothstep(.37,.79,shard+.13*sin(26.*fire+tilt*13.));
    vec3 pearl=mix(vec3(.51,.65,.86),vec3(1.,.92,.87),milk);
    color=mix(pearl,flash*.84+.16,sheen*.78)*(.55+.47*light);
    color+=.23*shine+rim*.13+edge*(vec3(.21,.25,.26)+.19*shine);
    ink=mix(vec3(.99,.99,1.),vec3(.115,.065,.215),digit);
  #elif defined(TRON)
    // The angle around each face wraps continuously past the last corner.
    // Only the distance to the true hull edge lights up, including on a d12.
    float seam=seamDistance();
    float turn=atan(face.y,face.x+.000001)*.15915494;
    float clock=glowState.x*.32+dot(axis,vec3(.31,.17,.23));
    vec2 arc=fract(vec2(turn-clock,turn-clock+.5)+.5)-.5;
    vec2 head=1.-smoothstep(vec2(.009),vec2(.055),abs(arc));
    vec2 tail=(1.-smoothstep(vec2(.0),vec2(.22),abs(arc)))*step(arc,vec2(0.));
    vec2 gap=abs(vec2(seam)-vec2(.033,.079));
    vec2 rail=(1.-bevel)*(1.-smoothstep(vec2(.008),vec2(.019),gap));
    vec2 glow=(1.-bevel)*(1.-smoothstep(vec2(.0),vec2(.052),gap));
    vec2 intensity=rail*(.86+.48*tail)+glow*(.22+.46*tail+.85*head);
    vec3 blue=vec3(.027,.34,1.),red=vec3(1.,.028,.074);
    color=vec3(.008,.016,.044)*light+.046*shine+.25*edge*blue;
    color+=blue*intensity.x+red*intensity.y;
    color+=vec3(1.,.99,1.)*dot(head,rail*.96+glow*.31);
    ink=mix(vec3(.005,.013,.045),vec3(.85,.94,1.),digit);
  #else
    ${workshopShader}
  #endif
`
