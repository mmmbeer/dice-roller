// Stone patterns use local coordinates so the grain travels with the die.
export const stoneShader=`
#if defined(OBSIDIAN)
  // Overlapping shell-shaped fractures catch thin bands of reflected sky.
  vec3 glass=pos+.036*fieldNoise(pos*5.);
  float shell=min(length(glass-vec3(.51,.34,-.36)),length(glass+vec3(.44,.31,-.53)));
  float ripple=fract(shell*4.2+.21*fieldNoise(pos*3.));
  float lip=strip(ripple-.15,.105);
  float reflection=dot(refl,vec3(.44,.62,-.39))+.46*screen.x+.25*screen.y;
  float flash=strip(reflection+.24+.075*ripple,.26);
  color=vec3(.032,.026,.051)+vec3(.083,.073,.096)*ripple*light;
  color+=vec3(.52,.57,.69)*(flash*(.29+.45*lip)+.13*lip+.46*rim);
  color+=shine*(.17+.19*lip)+edge*(vec3(.094,.108,.16)+.37*shine);
  ink=mix(vec3(.014,.008,.03),vec3(.97,.99,1.),digit);
#elif defined(CORAL)
  // Offset rows of small calices, with radial ridges around each hollow.
  vec2 bed=face*5.8+axis.xy*3.4;
  bed+=.26*vec2(noise(bed),noise(bed+17.));
  bed.x+=.5*mod(floor(bed.y),2.);
  vec2 cell=floor(bed);
  vec2 cup=fract(bed)-.5;
  cup+=.14*(vec2(hash(cell),hash(cell+11.))-.5);
  float d=length(cup)*(.87+.36*hash(cell-7.));
  float ribs=.5+.5*cos(12.*atan(cup.y,cup.x+.00001));
  float pulp=fieldNoise(pos*8.);
  color=mix(vec3(.71,.11,.13),vec3(1.,.55,.39),pulp);
  color*=.51+.49*smoothstep(.08,.25,d);
  color+=vec3(.43,.38,.31)*strip(d-.28,.139)*(.64+.36*ribs);
  color=color*light+.095*edge+.063*shine;
  ink=mix(vec3(.17,.018,.035),vec3(1.,.99,.91),digit);
#elif defined(GRANITE)
  vec3 rock=pos*15.;
  float chips=fieldNoise(rock);
  float mineral=fieldNoise(rock*.54+19.);
  float grit=fieldNoise(rock*2.84);
  float mica=smoothstep(.65,.755,chips+.35*(grit-.5));
  float quartz=smoothstep(.51,.59,mineral+.26*(chips-.5));
  color=mix(vec3(.55,.51,.51),vec3(.87,.76,.69),quartz);
  color=mix(color,vec3(.94,.91,.87),smoothstep(.66,.78,grit));
  color=mix(color,vec3(.125,.106,.119),mica);
  color=color*(light+.47*(grit-.5))+.074*shine+.086*edge;
  ink=mix(vec3(1.,.98,.94),vec3(.045,.028,.037),digit);
#elif defined(POLISHED_MARBLE)
  vec3 stone=pos*2.1;
  float curl=fieldNoise(stone)+.31*fieldNoise(stone*3.1)+.091*fieldNoise(stone*9.);
  float bed=dot(pos,vec3(.66,.29,-.39))+.53*curl;
  float vein=fract(bed*2.1)-.5;
  float fine=fract(bed*3.9+.39*curl)-.5;
  vec3 marble=mix(vec3(.80,.81,.85),vec3(1.,.99,.946),curl);
  marble-=vec3(.39,.36,.31)*(.47*strip(vein,.19)+.82*strip(vein,.047));
  marble=mix(marble,vec3(.76,.52,.21),strip(fine,.039)*smoothstep(.35,.86,curl));
  vec3 gloss=studio(normalize(refl+.53*viewPos));
  color=marble*(.36+.58*light)+.22*gloss+.11*rim+edge*(.087+.12*gloss);
  ink=mix(vec3(1.,.995,.94),vec3(.035,.044,.079),digit);
#elif defined(LAVA)
  // A slow current of hot melt carries islands of dark cooling crust.
  float time=glowState.x;
  vec3 current=pos*3.3+vec3(.15,.34,-.09)*time;
  float warp=fieldNoise(current*1.28+vec3(0.,0.,time*.12));
  float heat=fieldNoise(current+warp*.79)+.21*fieldNoise(current*3.+warp);
  float grit=fieldNoise(pos*34.);
  float crust=smoothstep(.65,.72,heat+.058*(grit-.5));
  vec3 melt=mix(vec3(.79,.034,.0),vec3(1.23,.51,.012),smoothstep(.0,.21,.67-heat));
  melt+=vec3(.17,.46,.28)*strip(heat-.32,.153);
  color=mix(melt,vec3(.21,.085,.069)*light*(.35+grit),crust);
  color+=edge*vec3(.27,.087,.023)+.055*shine;
  ink=mix(vec3(.12,.009,.002),vec3(1.,1.,.94),digit);
#endif
`
