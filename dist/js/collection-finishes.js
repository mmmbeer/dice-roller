// Weave and print coordinates follow the facets. The two translucent
// interiors use a refracted projection shared across the whole die.
export const collectionShader=`
#if defined(WICKER)
  vec2 grid=(face+axis.xy)*8.4;
  grid+=.044*sin(grid.yx*1.28);
  vec2 cell=floor(grid);
  vec2 p=fract(grid)-.5;
  // Alternate over and under. The lower strand shows through at the gaps.
  if(mod(cell.x+cell.y,2.)>.5){p=p.yx;cell=cell.yx;}
  float reed=1.-smoothstep(.38,.47,abs(p.x));
  float fiber=noise(vec2((cell.x+p.x)*12.,(cell.y+p.y)*.76));
  float arch=1.-.86*p.y*p.y-1.74*p.x*p.x;
  vec3 cane=mix(vec3(.62,.32,.106),vec3(1.,.78,.43),.45*hash(cell)+.55*fiber);
  color=cane*light*mix(.14+.34*abs(p.x),arch,reed)
       +vec3(.28,.227,.108)*strip(p.x+.19,.12)*reed+.034*shine;
  color=mix(color,vec3(.45,.24,.088)*light,edge*.7);
  ink=mix(vec3(1.,.966,.82),vec3(.077,.029,.009),digit);
#elif defined(CARDBOARD)
  vec2 p=face+axis.xy*.12;
  float pulp=noise(p*87.);
  float fiber=noise(p*vec2(18.,51.));
  vec3 kraft=vec3(.795,.581,.36)*(.78+.23*pulp+.18*fiber)*light;
  float seam=p.x+.14*p.y+.248;
  float tape=1.-smoothstep(.113,.122,abs(seam));
  color=kraft*(1.-.29*strip(seam,.014))+
        tape*(vec3(.085,.083,.041)+.19*shine-.086*strip(abs(seam)-.095,.01));
  // Distressed paired "this way up" stamps and exposed corrugated edges.
  vec2 stamp=mod(p+vec2(.235,.16),vec2(.61,.54))-vec2(.305,.27);
  float dx=abs(abs(stamp.x)-.05);
  float arrows=max(strip(dx,.018)*strip(stamp.y,.111),
      strip(stamp.y-.086+dx,.022)*strip(dx,.061));
  arrows=max(arrows,strip(stamp.y+.096,.016)*strip(stamp.x,.135));
  color*=1.-.83*arrows*smoothstep(.05,.6,pulp);
  float flute=.5+.5*cos(67.*dot(pos,vec3(.96,.63,.45)));
  color=mix(color,vec3(.29,.144,.055)+vec3(.51,.39,.27)*flute,edge);
  ink=mix(vec3(1.,.969,.85),vec3(.056,.029,.013),digit);
#elif defined(SILK)
  // Satin highlights run across the folds and slide with the reflected light.
  float warp=dot(pos,vec3(.69,.57,.36))+.17*sin(4.3*pos.y-2.6*pos.x+1.3*pos.z);
  float wave=sin(10.1*warp+.75*refl.y);
  float tilt=wave-.52*refl.x-.28;
  float lobe=1./(1.+10.*tilt*tilt);
  float thread=noise(face*vec2(93.,9.));
  vec3 fabric=mix(vec3(.153,.015,.145),vec3(.78,.075,.376),.5+.5*wave);
  color=fabric*(.88+.18*thread)*light+vec3(.67,.392,.48)*lobe
       +vec3(.38,.125,.22)*rim+.07*shine+edge*vec3(.134,.039,.054);
  ink=mix(vec3(.062,.009,.043),vec3(1.,.983,.891),digit);
#elif defined(CANDY)
  // Wind two widths of peppermint ribbon through a glossy sugar shell.
  vec2 p=face+.19*axis.xy;
  float turn=atan(p.y,p.x+.00001)*.63661977+length(p)*.91;
  float band=fract(turn);
  float red=1.-smoothstep(.135,.179,abs(band-.267));
  float stripe=strip(band-.635,.067);
  vec3 sugar=mix(vec3(1.,.959,.864),vec3(.929,.015,.097),red);
  sugar=mix(sugar,vec3(.989,.149,.34),stripe);
  float gloss=strip(p.y+.37*p.x+.16*p.x*p.x-.235,.072);
  color=sugar*(.47+.42*facing+.21*N.y+.12*N.x-.081*cos(turn*6.283))
       +.19*shine+.33*gloss;
  color=mix(color,vec3(.69,.052,.119)*light+.37*shine,edge*.88);
  ink=mix(vec3(1.,.99,.95),vec3(.039,.013,.079),digit);
#elif defined(PORCELAIN)
  // Cobalt blossoms and trailing stems under a continuous white glaze.
  vec2 p=face*2.48+axis.xy;
  p.x+=.5*floor(p.y);
  float seed=hash(floor(p));
  vec2 tile=fract(p)-.5;
  float brush=noise(p*15.);
  float a=atan(tile.y,tile.x+.00001)+seed*5.;
  float d=length(tile);
  float petals=.182+.066*cos(5.*a)+.027*brush;
  float bloom=(1.-smoothstep(petals-.02,petals+.018,d))*(.67+.33*cos(a*5.));
  bloom=max(bloom,strip(d,.074));
  float stem=tile.y-.16*sin(tile.x*6.283);
  float vine=strip(stem,.022);
  vec2 leaf=vec2(abs(tile.x)-.349,stem-.099*sign(tile.x));
  float foliage=strip(length(leaf*vec2(.68,1.34)),.094);
  float border=strip(seamDistance()-.066,.013);
  vec3 blue=mix(vec3(.035,.106,.365),vec3(.135,.39,.73),brush);
  vec3 glaze=mix(vec3(.994,.985,.945),blue,max(max(vine,foliage),max(bloom,border)));
  color=mix(glaze,blue,edge)*(.79+.21*light+.12*N.y)+.195*shine+.108*rim;
  ink=mix(vec3(1.,1.,.98),vec3(.009,.035,.156),digit);
#elif defined(JADE)
  // Densely packed green fibers below a milky, light-transmitting rind.
  vec3 ray=refract(normalize(incident),axis,.7);
  vec3 inside=pos+.23*ray;
  float cloud=fieldNoise(inside*3.68);
  float strands=fieldNoise((inside+cloud*.09)*vec3(14.,5.,18.));
  float density=smoothstep(.25,.91,.75*cloud+.44*strands);
  vec3 body=mix(vec3(.014,.246,.151),vec3(.11,.784,.452),density);
  float rind=smoothstep(.54,1.02,.76*cloud+.32*strands+.14*edge);
  body=mix(body,vec3(.795,.994,.774),rind*.9);
  color=body*(.65+.35*light+.12*N.y)+vec3(.195,.368,.195)*(.6*edge+rim)
       +.205*shine+.047*strands;
  alpha=clamp(.69+.21*density+.09*edge,.69,.99);
  ink=mix(vec3(.97,1.,.904),vec3(.004,.079,.044),digit);
#elif defined(TURQUOISE)
  // A dark host-rock matrix with pyrite flecks cuts through blue-green stone.
  vec2 p=face+axis.xy;
  float grain=noise(p*59.);
  float cloud=noise(p*5.);
  vec2 warp=vec2(noise(p*8.),noise(p*9.+7.));
  vec2 vein=cracks(p*2.7+.32*warp+.077*grain);
  float width=.028+.18*cloud*cloud+.055*grain;
  float matrix=1.-smoothstep(width*.26,width,vein.x);
  float copper=smoothstep(.56,.83,grain)*smoothstep(.35,.65,cloud);
  vec3 rock=mix(vec3(.115,.069,.042),vec3(.797,.482,.156),copper);
  vec3 stone=mix(vec3(.018,.602,.556),vec3(.198,.905,.996),.56*vein.y+.44*cloud);
  color=mix(stone,rock,matrix)*(.76+.24*light+.18*N.y+.126*(grain-.5))
       +.135*shine+vec3(.053,.129,.139)*edge;
  ink=mix(vec3(.99,.996,.915),vec3(.009,.038,.068),digit);
#elif defined(SPECTRAL)
  vec2 p=screen+refract(-V,N,.79).xy*viewPos.z*.28;
  float t=glowState.x;
  vec2 drift=vec2(.085*sin(t*.84+p.y*3.5),-.28*t);
  float mist=noise((p+drift)*vec2(4.6,2.2));
  float veil=sin(p.x*9.+mist*4.3+sin(4.*p.y-t));
  float curtain=1./(1.+5.*veil*veil);
  float haze=noise(p*vec2(7.,3.)+vec2(mist,-.24*t));
  // A pale, hollow-eyed apparition rises and fades behind the mist.
  vec2 facePos=p-vec2(.22*sin(t*.85),.35+.066*sin(t*1.38));
  facePos.x+=.043*(haze-.5)+.059*sin(10.*p.y+t)*smoothstep(.0,.28,-facePos.y);
  float ghostHead=length(facePos*vec2(.87,.76));
  float shroud=1.-smoothstep(.09,.192,ghostHead);
  float train=strip(facePos.x,.14)*smoothstep(-.47,.0,facePos.y)*(1.-step(.0,facePos.y));
  float holes=strip(length(vec2(abs(facePos.x)-.062,facePos.y)*vec2(1.28,.73)),.046);
  float form=max(shroud,train)*(.78+.22*sin(t*1.17));
  vec3 ghost=mix(vec3(.107,.23,.81),vec3(.29,1.,.913),mist);
  color=vec3(.018,.091,.205)+ghost*(.19+.42*curtain+.45*haze+.14*glowState.y)
       +vec3(.58,1.,1.)*(.55*edge+.56*rim+.135*strip(veil,.17))+.1*shine;
  color=mix(color,vec3(.72,1.,.98)*(1.-.92*holes),form);
  alpha=min(1.,.37+.23*curtain+.17*mist+.47*edge+.52*form);
  ink=mix(vec3(.003,.017,.085),vec3(.936,1.,1.),digit);
#elif defined(SOUL_TRAP)
  vec2 p=screen+refract(-V,N,.81).xy*viewPos.z*.18;
  float t=glowState.x;
  float age=landingState.x;
  float capture=age<0.?0.:smoothstep(.0,1.33,age);
  float flash=strip(age-.87,.79);
  vec3 spirit=mix(vec3(.28,1.,.848),vec3(1.,.18,.31),max(0.,-landingState.y));
  spirit=mix(spirit,vec3(1.,.87,.29),max(0.,landingState.y));
  color=vec3(.058,.009,.122)+vec3(.27,.034,.43)*noise(p*4.+t*.18)+.104*shine;
  // Three wisps spiral inward on landing. Each has a bright head and
  // a tapering tail that curves back along its orbit.
  for(int i=0;i<3;i++){
    float a=float(i)*2.0944+.79*t+2.1*capture;
    vec2 q=mat2(cos(a),-sin(a),sin(a),cos(a))*p;
    float orbit=.57-.194*capture+.058*sin(t*1.51+a);
    q.x-=orbit-.88*q.y*q.y;
    float head=length(q);
    float tail=strip(q.x,.081)*smoothstep(-.38,.0,q.y)*(1.-smoothstep(.0,.061,q.y));
    color+=spirit*(.74*strip(head,.182)+.87*tail+.16*strip(head,.34))
          +vec3(.94,1.,1.)*strip(head,.067);
  }
  // Gilded cage ribs are fixed to the glass while the lights move inside.
  float cage=strip(fract((face.x+.22*face.y*face.y)*2.84)-.5,.038);
  vec3 brass=vec3(.86,.54,.19)*light+.47*shine;
  color=mix(color,brass,max(edge,.76*cage))+.17*flash*spirit;
  alpha=.91+.09*edge;
  ink=mix(vec3(.042,.005,.074),vec3(1.,.976,.852),digit);
#endif
`
