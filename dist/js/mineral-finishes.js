// Object-space strata stay attached to the die. The specular bands follow
// the view and surface normals, so no time uniform or idle frames are needed.
export const mineralShader=`
#if defined(DAMASCUS_STEEL)
  vec3 steel=pos*vec3(2.45,2.85,2.15);
  float folds=fieldNoise(steel)+.24*fieldNoise(steel*2.5);
  float grain=dot(pos,vec3(.19,.59,.34))+.41*folds;
  float layer=fract(grain*10.8);
  float nickel=strip(layer-.35,.225)+.65*strip(layer-.78,.083);
  vec3 forged=mix(vec3(.072,.096,.14),vec3(.48,.57,.67),nickel);
  float gleam=strip(refl.y+.56*refl.x+.51*screen.x-.13,.49);
  color=forged*(.57+.49*light+.52*gleam)+shine*(.12+.19*nickel);
  color+=vec3(.56,.65,.75)*edge*(.37+.67*gleam)+.19*rim;
  ink=mix(vec3(.009,.023,.054),vec3(1.,.975,.855),digit);
#elif defined(MOTHER_OF_PEARL)
  vec3 shell=pos*2.48;
  float nacre=fieldNoise(shell)+.17*fieldNoise(shell*3.6);
  float film=nacre+.24*pos.y-.17*pos.z;
  float fringe=sin(57.*film)*.035;
  float shift=5.9*film+3.1*(1.-facing)+dot(refl,vec3(.74,-.81,.28));
  vec3 pearl=vec3(.826,.849,.849)+vec3(.19,.151,.149)*cos(shift+vec3(0.,2.094,4.189));
  color=pearl*(.64+.33*light+fringe)+.21*shine+.17*rim;
  color+=edge*vec3(.23,.206,.159)+.11*strip(fract(film*4.)-.6,.14);
  ink=mix(vec3(1.,1.,.95),vec3(.104,.066,.213),digit);
#elif defined(MALACHITE)
  // Different growth centers meet in arcs. A small warp breaks the uniformity
  // of the mineral rings without creating seams at face boundaries.
  vec3 stone=pos+.074*fieldNoise(pos*3.6);
  float a=length(stone-vec3(.39,.41,.56));
  float b=length(stone-vec3(-.54,-.29,.14));
  float c=length(stone-vec3(.19,-.18,-.72));
  float width=min(a,min(.78*b+.12,c))+.012*fieldNoise(pos*15.);
  float band=cos(54.*width+1.4*sin(18.*width));
  float growth=.41+.24*band+.22*sin(24.*width)+.11*cos(109.*width);
  vec3 mineral=mix(vec3(.008,.079,.06),vec3(.047,.642,.322),growth);
  mineral=mix(mineral,vec3(.47,.91,.63),.67*strip(band-.77,.35));
  color=mineral*light+.13*shine+.14*rim+edge*vec3(.095,.32,.21);
  ink=mix(vec3(.003,.06,.028),vec3(1.,.977,.799),digit);
#elif defined(TIGERS_EYE)
  vec3 fiber=normalize(vec3(.95,.31,-.29));
  float across=dot(pos,fiber)+.036*fieldNoise(pos*4.);
  float threads=noise(vec2(across*68.,pos.z*2.9));
  float silk=.5+.5*sin(across*18.+.74*sin(6.*pos.y));
  // The moving line of light runs along the parallel mineral fibers.
  float slope=dot(reflect(normalize(incident),axis),fiber);
  float band=across+.53*slope+.13*refl.y;
  vec3 wood=mix(vec3(.083,.023,.006),vec3(.66,.28,.037),.6*silk+.4*threads);
  vec3 flash=vec3(1.,.63,.14)*strip(band,.46)+vec3(.64,.54,.36)*strip(band,.115);
  color=wood*light+flash*(.49+.53*threads)+.13*shine+edge*vec3(.35,.17,.044);
  ink=mix(vec3(.06,.012,.005),vec3(1.,.969,.843),digit);
#endif
`
