// Die-local coordinates anchor the shell. Refracted view coordinates move
// the contents behind it without additional geometry or texture uploads.
export const mythicShader=`
#if defined(BLOOD_MOON)
  float beat=glowState.y;
  float rock=fieldNoise(pos*3.7);
  float fault=rock+.24*fieldNoise(pos*10.9)+.063*fieldNoise(pos*23.);
  float veins=strip(fault-.635,.052)+.63*strip(fault-.85,.026);
  float haze=strip(fault-.635,.142)+.43*strip(fault-.85,.082);
  float alive=1.-loss*smoothstep(-.08,.12,screen.y+age*1.88-.83);
  vec3 ruby=vec3(1.,.017,.076);
  color=vec3(.032,.012,.038)*(.56+rock)+.103*shine+.052*rim;
  color+=ruby*alive*(veins*(.43+.83*beat)+haze*(.18+.27*beat)+edge*.33);
  float disc=r-.508-.021*sin(9.*angle+time*2.);
  float flare=.63+.22*sin(13.*angle+time)+.15*sin(31.*angle-time*3.);
  color*=1.-win*.92*(1.-smoothstep(-.035,.017,disc));
  color+=win*(ruby*(1.25*strip(disc,.074)+flare*strip(disc,.28))+
    vec3(1.,.48,.24)*strip(disc,.028)+edge*ruby*.67);
  ink=mix(vec3(.082,.003,.014),vec3(1.,.945,.859),digit);
#elif defined(VOID_RIFT)
  float clock=glowState.x;
  // Keep the opening in view even on a narrow top face. The projected
  // angle follows a local axis with a small tilt toward the viewer.
  vec2 dir=vec2(dot(incident,vec3(.17,.84,.34)),dot(incident,vec3(.89,-.21,.15)));
  float tilt=1.45*dir.x+.93*dir.y;
  vec2 cut=mat2(cos(tilt),sin(tilt),-sin(tilt),cos(tilt))*screen;
  float jag=noise(vec2(cut.y*5.4,pos.z*4.1))-.5;
  float tear=cut.x+.42*jag+.13*(noise(q*17.)-.5);
  float fork=abs(tear-.52*cut.y+.15)-.054;
  float gap=min(abs(tear)-.212-.10*jag,fork);
  vec2 sky=screen+refract(-V,N,.75).xy*viewPos.z*.21;
  vec2 dots=sky*19.+vec2(.61*clock,0.);
  float star=step(.795,hash(floor(dots)))*strip(length(fract(dots)-.5),.128);
  float farHill=.14*noise(vec2(7.*sky.x-.57*clock,3.))+.14*noise(vec2(2.*sky.x,clock*.1));
  float hill=.22*noise(vec2(9.*sky.x-1.1*clock,7.));
  float horizon=sky.y+.23+.09*sin(clock*.63);
  vec3 beyond=mix(vec3(.18,.036,.58),vec3(1.,.41,.84),strip(horizon-.25,.48));
  beyond+=star+vec3(.44,.64,1.)*strip(length(sky-vec2(.014,.34))-.099,.017);
  beyond=mix(vec3(.24,.055,.46),beyond,smoothstep(farHill,farHill+.018,horizon));
  beyond=mix(vec3(.072,.021,.206),beyond,smoothstep(hill-.12,hill-.109,horizon));
  vec3 stone=vec3(.063,.039,.122)*(.39+fieldNoise(pos*7.))*light+.082*shine;
  color=mix(beyond,stone,smoothstep(-.012,.015,gap));
  float flux=.72+.28*cos(7.*pos.y-clock*2.1);
  color+=vec3(.48,.09,1.)*(edge*.47+flux*strip(gap,.148));
  color+=vec3(.78,.74,1.)*strip(gap,.031);
  ink=mix(vec3(.025,.003,.085),vec3(1.,.951,.98),digit);
#elif defined(PHOENIX)
  vec2 glass=screen+.32*viewPos.z*refract(-V,N,.77).xy;
  float smoke=noise(glass*4.7-vec2(.17,.49)*time)+.31*noise(glass*12.-time*.51);
  color=vec3(.061,.031,.065)+vec3(.21,.128,.132)*smoke*(.55+loss);
  // Curl the quill and taper the vanes. Split the barbs toward the tips.
  vec2 plume=glass;
  plume.x+=.11*sin(3.1*plume.y+.68*time)+.13*plume.y;
  float stalk=floor(plume.x*2.24+.5);
  float y=plume.y+.083*sin(stalk*5.+1.4*time)-.18*abs(stalk);
  float x=plume.x-.44643*stalk-.144*y*y;
  float width=.168*(1.-smoothstep(.18,.69,abs(y)));
  float ribs=fract(13.*(y-.86*abs(x))+.15*stalk);
  float vane=1.-smoothstep(width*.72,width+.012,abs(x)+.06*strip(ribs-.5,.19));
  float quill=strip(x,.024)*strip(y,.72);
  float cut=vane*(.39+.52*ribs)+quill;
  float flash=hit*(.53+.76*strip(length(screen-contactState.xy),.68));
  float emberTime=time*.62;
  vec2 flecks=vec2(glass.x*13.,glass.y*8.-emberTime*3.1);
  flecks.x+=.32*sin(flecks.y*.87+time);
  float cinder=strip(length(fract(flecks)-.5),.16)*step(.73,hash(floor(flecks)));
  float flame=strip(r-age*.94+.24*(smoke-.58),.38);
  vec3 fire=mix(vec3(1.,.146,.013),vec3(1.,.72,.057),win);
  color+=(1.-loss)*(fire*(cut*(.86+.38*smoke)+edge*(.39+1.58*flash)+2.3*win*flame)
         +vec3(1.,.72,.19)*(quill*.83+cinder*(.48+2.*hit)+win*.44*vane));
  color+=.12*shine+.083*rim;
  alpha=.848+.15*edge;
  ink=mix(vec3(.113,.019,.004),vec3(1.,.98,.83),digit);
#elif defined(OCEAN_DEPTHS)
  float t=glowState.x;
  vec2 water=screen+.28*viewPos.z*refract(-V,N,.73).xy;
  float depth=smoothstep(-.83,.91,water.y);
  float ray=water.x*(1.+.42*water.y)-.27*water.y;
  float beams=.54+.24*cos(ray*19.+1.3*sin(t*.7))+.22*sin(32.*ray-t*.89);
  float sea=noise(water*3.+vec2(t*.19,t*-.15));
  vec3 waterColor=mix(vec3(.008,.026,.154),vec3(.009,.58,.79),depth*(.52+.53*sea));
  color=waterColor+vec3(.12,.59,.67)*beams*depth*depth;
  float caustic=strip(sin(ray*9.+.6*t)+sin(12.*water.y+t+3.*sea),.37);
  color+=vec3(.13,.41,.43)*caustic*(.08+.6*depth*depth);
  for(int i=0;i<2;i++){
    float plane=float(i);
    vec2 cell=(water+plane*.21*refract(-V,N,.72).xy)*(4.52+4.1*plane);
    float lane=hash(vec2(floor(cell.x),plane));
    cell.y-=t*(.52+lane*.91)+lane*5.2;
    float seed=hash(floor(cell));
    vec2 offset=fract(cell)-.5;
    offset.x+=.147*sin(t*1.27+seed*32.+water.y*3.5);
    offset.y+=.33*(seed-.5);
    float size=.08+.173*seed;
    float bubble=length(offset);
    float ring=strip(bubble-size,.034)+.44*strip(bubble-size,.095);
    float gleam=strip(length(offset+size*vec2(.46,-.57)),.061);
    color+=vec3(.56,.923,1.)*(gleam+.54*ring)*step(.49,seed)*(1.-.38*plane);
    color+=vec3(.53,.883,1.)*strip(bubble,.078)*step(seed,.49);
  }
  color+=.14*shine+.19*rim+vec3(.16,.69,.83)*edge;
  alpha=.794+.2*edge;
  ink=mix(vec3(.002,.029,.113),vec3(.91,1.,1.),digit);
#elif defined(DRAGON_HOARD)
  float motion=age<0.?1.:1.-smoothstep(.0,2.61,age);
  vec2 ray=refract(-V,N,.79).xy*viewPos.z;
  color=vec3(.38,.126,.012)*light+.12*shine;
  alpha=.67;
  // Two depths of treasure. Each cell has a persistent position and spin
  // rate. Collapse the motion envelope to zero to leave a stable still frame.
  for(int i=0;i<2;i++){
    float layerIndex=float(i);
    vec2 field=(screen+ray*(.12+.31*layerIndex))*(3.65-1.06*layerIndex);
    field+=vec2(.47,1.61)*layerIndex+vec2(.47,.29)*landingState.z;
    float lane=hash(vec2(floor(field.x),layerIndex));
    field.y-=motion*(.86+.42*cos(time*1.73+lane*7.));
    vec2 cell=floor(field);
    float seed=hash(cell+layerIndex*14.);
    vec2 p=fract(field)-.5;
    p+=vec2(seed-.5,hash(cell+22.)-.5)*.23;
    p.x+=.076*motion*sin(time*2.+seed*6.);
    float spin=seed*6.28+motion*(2.3+1.63*sin(time*(1.6+seed)+seed*3.));
    p=mat2(cos(spin),sin(spin),-sin(spin),cos(spin))*p;
    p.y/=.56+.37*abs(cos(spin*1.83));
    float d=length(p);
    float facet=atan(p.y,p.x+.001);
    vec3 gold=mix(vec3(.71,.272,.004),vec3(1.,.87,.24),.57+p.y+1.23*p.x);
    gold+=vec3(.47,.46,.24)*(strip(d-.269,.042)+strip(p.x+.061,.037)*strip(p.y,.18));
    gold*=1.-.43*strip(d-.32,.027);
    if(seed>.68){
      d=max(max(abs(p.x),abs(p.y)),.727*(abs(p.x)+abs(p.y)));
      vec3 gem=seed>.88?vec3(.042,.98,.59):seed>.77?vec3(.12,.48,1.):vec3(1.,.037,.149);
      gold=gem*(.62+.39*cos(floor(facet*1.273)*1.57+spin))+.36*strip(d-.164,.041);
    }
    gold+=.89*strip(length(p-vec2(-.109,.158)),.068);
    float item=1.-smoothstep(.312,.343,d);
    color=mix(color,gold*(.72+.28*layerIndex),item);
    alpha+=item*.25;
  }
  color*=.64+.36*smoothstep(.1,.45,r);
  color+=.134*shine+.14*rim+edge*vec3(.63,.395,.086);
  ink=mix(vec3(.089,.023,.003),vec3(1.,.975,.799),digit);
#endif
`
