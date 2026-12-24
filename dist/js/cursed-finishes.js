// The same per-die motion uniforms drive both layered and grouped faces.
export const cursedShader=`
#if defined(OOZE)
  vec2 gel=screen+.23*viewPos.z*refract(-V,N,.77).xy;
  float drift=age<0.?1.:1.-smoothstep(.0,2.78,age);
  float impact=length(screen-contactState.xy);
  float ripple=hit*sin(12.*impact-13.*contactState.z)*.22;
  float wobble=drift*(.096*sin(3.1*time+gel.x*4.)+.067*cos(time*2.2+gel.y*3.));
  gel+=vec2(wobble-.5*ripple,ripple+.6*wobble);
  // Round drips hang from the upper membrane and join a lower pool.
  float lane=gel.x*2.74+.47;
  float seed=hash(vec2(floor(lane),2.));
  float drop=fract(lane)-.5;
  float tail=.26-.68*seed+.15*drift*sin(seed*9.+time*2.4);
  float finger=length(vec2(drop*.41,min(0.,gel.y-tail)))-.093;
  finger-=.17*smoothstep(.32,.62,gel.y);
  float bead=length(vec2(drop*.38,gel.y-tail))-.119;
  float pool=gel.y+.34+.056*cos(9.*gel.x+1.21)+loss*.31-win*.45;
  float drip=min(min(finger,bead),.41-gel.y);
  float slime=min(pool,drip+loss*.51);
  slime-=.032*strip(pool-finger,.14);
  float film=1.-smoothstep(-.022,.019,slime);
  vec3 juice=mix(vec3(.009,.807,.528),vec3(.633,.977,.134),win);
  color=mix(vec3(.016,.127,.165),juice*(.68+.27*noise(gel*4.5)),film);
  color+=juice*(.6*strip(slime,.079)+edge*.48);
  color+=vec3(.62,1.,.898)*strip(slime+.017,.016);
  vec2 cell=gel*5.+vec2(.21,-.43*drift);
  vec2 b=fract(cell)-.5;
  float size=.043+.159*hash(floor(cell));
  color+=vec3(.56,1.,.89)*(.4*strip(length(b)-size,.037)+.76*strip(length(b+size*vec2(.53,-.51)),.053));
  color+=.21*shine+.16*rim;
  alpha=.51+.36*film+.23*edge;
  ink=mix(vec3(.007,.069,.069),vec3(.949,1.,.851),digit);
#elif defined(NOXIOUS)
  vec2 vapor=screen+.34*viewPos.z*refract(-V,N,.74).xy;
  vec2 plume=vapor*vec2(2.1,1.63)-vec2(.067,.37)*time;
  float curl=noise(plume*1.51+vec2(.32*time,.0));
  plume+=vec2(.75*cos(2.7*vapor.y+curl*5.+.53*time),curl*.36);
  float wisps=noise(plume*3.89+vec2(.15,-.24)*time);
  float haze=noise(vapor*4.3+curl*1.3-vec2(.16,.24)*time);
  float fog=.82*noise(plume)+.33*wisps+.19*haze-vapor.y*.234;
  float fumes=smoothstep(.39,.972,fog);
  vec3 gas=mix(vec3(.777,1.,.119),vec3(.24,1.,.865),win);
  color=mix(vec3(.106,.013,.178),gas,fumes*fumes);
  color+=vec3(.479,.105,.79)*strip(fog-.49,.213)+.41*gas*strip(fog-.894,.096);
  // The skull forms in the vapor, lingering on a natural one.
  vec2 bone=vec2(abs(vapor.x),vapor.y+.031*sin(1.7*time));
  float skull=length((bone-vec2(.0,.117))*vec2(1.,1.12))-.478;
  float teeth=max(bone.x-.281,abs(bone.y+.241)-.142);
  teeth=max(teeth,.019-abs(fract(bone.x*8.)-.5)*.17);
  float eye=length((bone-vec2(.199,.182))*vec2(1.,1.21))-.125;
  float nose=length((bone-vec2(.0,-.056))*vec2(1.21,1.))-.069;
  float silhouette=max(min(skull,teeth),-min(eye,nose));
  float reveal=max(loss,.68*strip(mod(time,5.6)-2.81,1.18))*(1.-win);
  color=mix(color,gas*(.68+.49*fog),reveal*(1.-smoothstep(-.016,.048,silhouette)));
  color*=1.-.94*reveal*strip(min(eye,nose)+.066,.102);
  color+=vec3(.407,.139,.57)*haze*haze+.24*gas*strip(wisps-.65,.099)*haze;
  color+=edge*vec3(.283,.142,.411)+.137*shine+.123*rim;
  alpha=.76+.2*fumes+.24*edge;
  ink=mix(vec3(.081,.007,.112),vec3(.984,1.,.793),digit);
#elif defined(HELL)
  vec2 fire=screen;
  float t=time*.81;
  float base=noise(vec2(fire.x*4.2,fire.y*2.-t));
  vec2 flow=vec2(fire.x*6.7+.93*base,fire.y*2.84-t*1.54);
  float heat=.76*noise(flow)+.27*noise(flow*2.37)+.55*base-.74*fire.y;
  float flame=smoothstep(.426,1.17,heat+.17*win);
  vec3 blaze=mix(vec3(1.,.151,.007),vec3(1.,.614,.012),win);
  color=vec3(.068,.004,.023)+blaze*flame+vec3(.74,.56,.036)*pow(flame,4.);
  color+=.26*vec3(.91,.021,.001)*strip(heat-.47,.23);
  // Curved horns rise from the brow. The eyes remain above the numeral.
  vec2 h=vec2(abs(screen.x),screen.y);
  color+=blaze*(.46+.61*base)*strip(r-.497,.251)*smoothstep(.0,.31,h.y);
  float head=length((h-vec2(0.,.042))*vec2(1.+.81*max(0.,-h.y),.86))-.378;
  float hornHeight=clamp((h.y-.205)/.431,0.,1.);
  float horn=abs(h.x-.262-.214*sin(1.97*hornHeight))-.124*(1.-hornHeight);
  horn=max(horn,max(.179-h.y,h.y-.636));
  float demon=1.-smoothstep(-.019,.012,min(head,horn));
  color=mix(color,vec3(.046,.005,.025)+.096*blaze*base,demon*(.91-.61*win));
  color+=strip(horn,.022)*blaze*.61;
  float gaze=length(vec2((h.x-.197)*.43,h.y-.243-.31*(h.x-.197)));
  color+=(vec3(1.,.375,.01)+win*.56)*strip(gaze,.053+loss*.016);
  color+=blaze*strip(gaze,.113)*(.44+.2*sin(t*2.4)+loss);
  vec2 spark=screen*vec2(12.,7.)-vec2(.63,1.95)*t;
  float cinder=step(.788,hash(floor(spark)))*strip(length(fract(spark)-.5),.126);
  color+=vec3(1.,.74,.166)*cinder+blaze*edge*(.32+.36*base)*(1.-.71*demon)+.063*shine;
  color*=1.-loss*.69*smoothstep(.09,.31,gaze);
  ink=mix(vec3(.093,.005,.003),vec3(1.,.964,.753),digit);
#endif
`
