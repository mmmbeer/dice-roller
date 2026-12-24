// Work in a face basis for engraving, and in object space for continuous
// grain. The lighting comes from the same virtual studio as the metal dice.
export const carvingFunctions=`
#ifdef SANDSTONE
float carving(vec2 p,float mark){
  float x=abs(p.x);
  if(mark<.5){
    // Ankh
    float loop=abs(length((p-vec2(0.,.19))*vec2(1.22,1.))-.143);
    float stem=max(x,abs(p.y+.148)-.185);
    float bar=max(abs(p.y-.024),x-.253);
    return min(loop,min(stem,bar));
  }
  if(mark<1.5){
    // Solar disk above the horizon
    float sun=abs(length(p-vec2(0.,.11))-.154);
    float ridge=abs(p.y+.18-.32*x);
    return min(sun,min(max(ridge,x-.28),max(abs(p.y+.265),x-.28)));
  }
  if(mark<2.5){
    // Eye with a downward stroke and a curved tail
    float lid=abs(abs(p.y-.11)-.126+1.46*x*x);
    float pupil=length(p-vec2(0.,.11))-.029;
    float tail=max(abs(p.y+.177+.059*sin(12.*p.x)),abs(p.x-.115)-.143);
    float stem=max(abs(p.x+.097),abs(p.y+.119)-.143);
    return min(min(lid,pupil),min(tail,stem));
  }
  // Three carved water signs
  float wave=.081*abs(fract(p.x*3.2)-.5)*2.;
  float line=abs(p.y+.044-wave);
  return max(x-.297,min(line,abs(line-.202)));
}
#endif
`

export const artisanShader=`
#if defined(STAINED_GLASS)
  // A rose window on each face. Every colored pane meets an opaque lead bead.
  float d=length(face);
  float theta=atan(face.y,face.x+.00001);
  float petal=theta*1.27324+8.;
  float wedge=floor(petal);
  float arc=abs(fract(petal)-.5);
  float arch=.443-.122*pow(2.*arc,2.);
  float outer=step(arch,d);
  float dividers=d*.7854*(.5-arc);
  float gap=min(abs(d-.17),min(abs(d-arch),abs(d-.605)));
  gap=min(gap,max(.17-d,dividers));
  gap=min(gap,max(.605-d,.3927*d*abs(fract(petal*2.)-.5)));
  float lead=max(edge,1.-smoothstep(.011,.025,gap));
  float key=mod(wedge+3.*outer+floor(d*1.65)+floor(axis.z*3.),5.);
  vec3 pane=key<1.?vec3(.045,.29,1.):key<2.?vec3(.96,.033,.194):
            key<3.?vec3(.015,.88,.69):key<4.?vec3(.64,.135,.99):vec3(1.,.62,.028);
  if(d<.17)pane=vec3(1.,.75,.084);
  float glass=noise(face*11.)+.23*noise(face*31.);
  color=pane*(.61+.29*light+.29*glass)+.17*shine+.23*rim+.21*strip(gap-.026,.019);
  color=mix(color,vec3(.023,.021,.048)+.102*shine+.064*strip(gap-.008,.005),lead);
  alpha=mix(.71+.11*glass,1.,lead);
  ink=mix(vec3(.014,.005,.052),vec3(1.,.985,.91),digit);
#elif defined(CARBON_FIBER)
  // Two-over, two-under twill. The next row shifts one tow to the side.
  vec2 weave=mat2(.94,-.342,.342,.94)*face*12.6;
  vec2 cell=floor(weave),f=fract(weave);
  float warp=step(2.,mod(cell.x-cell.y,4.));
  float across=mix(f.y,f.x,warp);
  float along=mix(f.x+mod(cell.x-cell.y,2.),f.y+mod(cell.y-cell.x+1.,2.),warp);
  float arch=sin(1.5707963*along);
  float rounding=sin(across*3.14159);
  float fiber=.8+.2*cos(18.85*across);
  vec3 ray=reflect(normalize(incident),axis);
  float slope=mix(dot(ray,w),dot(ray,u),warp)+.36*(across-.5);
  float glint=strip(slope+.36*refl.y-.16,.56);
  float spec=(.10+.21*warp+.51*glint)*(.49+.51*arch)*(.42+.58*rounding)*fiber;
  color=vec3(.026,.031,.042)+vec3(.73,.84,.98)*spec*light;
  color+=.097*shine+edge*(.08+.19*shine)+.079*rim;
  ink=mix(vec3(.006,.017,.028),vec3(.89,.979,1.),digit);
#elif defined(HOLOGRAPHIC_FOIL)
  // A moving diffraction order crosses fine embossed triangular facets.
  // The reflection remains incident-angle dependent after the sweep ends.
  vec2 film=vec2(face.x+.57735*face.y,1.1547*face.y)*4.8;
  vec2 bits=fract(film);
  float cut=step(1.,bits.x+bits.y);
  float seed=hash(floor(film)+cut*23.);
  float tilt=dot(refl,vec3(.48,-.63,.25))+.26*dot(incident,vec3(.65,.32,.73));
  float drift=age<0.?1.:1.-smoothstep(0.,2.54,age);
  float order=dot(screen,vec2(.64,-.36))+.27*length(face)+tilt+.17*seed+.45*drift*sin(time*1.8);
  vec3 rainbow=spectrum(order);
  float glint=strip(fract(order+.35)-.5,.124);
  float groove=.5+.5*cos(113.*dot(face,vec2(.71,.33)));
  color=(vec3(.364,.392,.489)+rainbow*.56)*(.64+.25*light+.13*seed+.054*groove);
  color+=glint*vec3(.56,.55,.63)+.19*shine+.19*rim+edge*vec3(.41,.45,.49);
  ink=mix(vec3(1.,.987,1.),vec3(.053,.019,.154),digit);
#elif defined(PETRIFIED_WOOD)
  // Cut through a tilted trunk, with silica-filled fissures across its rings.
  vec2 trunk=vec2(pos.x+.31*pos.z,pos.y-.22*pos.z)-vec2(.28,-.23);
  float grain=fieldNoise(pos*3.3);
  float dist=length(trunk*vec2(.83,1.12))+.091*grain+.012*fieldNoise(pos*14.);
  float ring=dist*11.4+.31*sin(dist*12.);
  float layer=fract(ring);
  float dark=strip(layer-.21,.113);
  float quartz=strip(layer-.71,.15);
  float hue=.5+.5*sin(dist*13.+.78*sin(7.*dist)+2.*grain);
  vec3 wood=mix(vec3(.311,.09,.043),vec3(.87,.433,.159),hue);
  wood=mix(wood,vec3(.18,.243,.285),smoothstep(.69,.95,grain));
  wood*=1.-.49*dark;
  wood=mix(wood,vec3(.975,.78,.515),quartz*(.36+.45*hue));
  float split=strip(sin(4.*atan(trunk.y,trunk.x+.001)+.53*grain)*dist,.028);
  color=mix(wood,vec3(.905,.76,.58),split*.83)*light+.102*shine+.14*rim;
  color+=edge*vec3(.21,.123,.061);
  ink=mix(vec3(.086,.026,.012),vec3(1.,.967,.815),digit);
#elif defined(SANDSTONE)
  vec2 course=face*vec2(2.99,2.51)+.5;
  float row=floor(course.y);
  float symbol=mod(floor(course.x)+3.*row+floor(dot(axis,vec3(3.,2.,4.))),4.);
  vec2 p=fract(course)-.5;
  float groove=carving(p,symbol);
  float dark=1.-smoothstep(.027,.069,groove);
  float bevelLight=1.-smoothstep(.029,.084,carving(p+vec2(.021,.044),symbol));
  float sand=noise(face*52.)+.33*noise(face*102.);
  float strata=sin(34.*pos.y+15.*pos.z+3.*noise(q*5.));
  float line=strip(abs(p.y)-.44,.024);
  vec3 stone=vec3(.806,.568,.311)+vec3(.17,.173,.117)*(sand-.42+.28*strata);
  color=stone*(.71+.29*light)*(1.-.29*line);
  color+=vec3(.285,.254,.185)*bevelLight;
  color=mix(color,vec3(.322,.144,.043)+.143*bevelLight,dark*.92);
  color+=.073*shine+edge*vec3(.17,.142,.092);
  ink=mix(vec3(1.,.879,.601),vec3(.089,.039,.023),digit);
#elif defined(CELTIC)
  // Alternating over-and-under crossings in a gold braid around each face.
  float d=length(face);
  float theta=atan(face.y,face.x+.0001);
  float curl=sin(4.*theta);
  float front=sign(cos(4.*theta));
  vec2 ropes=abs(d-.342+vec2(-1.,1.)*.103*curl*front);
  float first=ropes.x;
  float second=ropes.y;
  float seam=mix(first,second,smoothstep(.067,.082,first));
  float rimWire=abs(d-.51);
  float band=min(seam,2.12*rimWire);
  float gold=1.-smoothstep(.032,.05,band);
  float shadow=1.-smoothstep(.049,.073,band);
  float enamel=fieldNoise(pos*5.);
  color=vec3(.009,.221,.144)*(.48+.71*enamel)*light+.065*shine;
  vec3 braid=vec3(.94,.601,.149)*(.73+.21*cos(theta*3.+refl.x)+.22*light);
  braid+=vec3(.51,.46,.34)*strip(band-.024,.012)+.29*shine;
  braid*=1.-.38*strip(band,.012);
  color=mix(color*(1.-.79*shadow),braid,max(gold,.74*edge));
  ink=mix(vec3(.016,.043,.021),vec3(1.,.968,.741),digit);
#elif defined(HAMMERED_METAL)
  // Overlap four irregular hammer strikes. Their weighted slopes meet
  // continuously, so the dents have no square borders or sharp creases.
  vec2 metal=mat2(.96,.28,-.28,.96)*face*5.38+axis.xy*8.29;
  vec2 tile=floor(metal);
  vec2 slope=vec2(0.);
  float depth=0.;
  for(int i=0;i<4;i++){
    vec2 at=vec2(mod(float(i),2.),floor(float(i)*.5));
    vec2 center=tile+at;
    vec2 seed=vec2(hash(center),hash(center+21.3));
    vec2 punch=fract(metal)-at-(seed-.5)*.44;
    float d=dot(punch,punch)*(1.63+.48*seed.y);
    float strike=(1.-smoothstep(.17,.98,d))*(.59+.56*seed.x);
    slope+=strike*punch;
    depth+=strike*max(0.,1.-d);
  }
  vec3 tangent=normalize(hammerTangent);
  vec3 bent=normalize(N-(tangent*slope.x+cross(N,tangent)*slope.y)*.79);
  vec3 reflection=reflect(-V,bent);
  float shade=.47+.22*bent.y+.24*reflection.x-.18*reflection.y+.12*(1.-depth);
  color=vec3(.84,.87,.90)*shade+.45*studio(reflection)+.11*rim;
  color+=vec3(.117,.105,.072)*strip(depth-.17,.164)+edge*(.095+.22*shine);
  ink=mix(vec3(.946,.987,1.),vec3(.038,.048,.077),digit);
#endif
`
