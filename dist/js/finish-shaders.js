import {carvingFunctions} from './artisan-finishes.js?v=7524fd9880e2'
import {workshopFunctions} from './workshop-finishes.js?v=ada0331c4e61'
import {spectrumShader} from './prism.js?v=6f90f7925fc9'
import {specialShader} from './special-finishes.js?v=932665572b53'
import {coreShader,starsShader} from './core-light.js?v=fc74a38ac989'

export const vertexShader=`
uniform float radius;
#ifdef EDGE_GAPS
attribute vec4 edgeGaps;
attribute float fifthGap;
varying vec4 gaps;
varying float lastGap;
#endif
#ifdef FACE_LAYERS
attribute float faceLayer;
flat out float layer;
#endif
varying vec3 pos, n, v, incident, localNormal;
varying vec2 st;
#ifdef HAMMERED_METAL
varying vec3 hammerTangent;
#endif
#if defined(POLISHED) || defined(SPECIAL) || defined(STORM)
varying vec3 viewPos;
#endif
#ifdef BLACK_HOLE
varying vec3 localNorth;
#endif
void main(){
  vec4 mv=modelViewMatrix*vec4(position,1.);
  st=uv;
  #ifdef EDGE_GAPS
    gaps=edgeGaps;
    lastGap=fifthGap;
  #endif
  #ifdef FACE_LAYERS
    layer=faceLayer;
  #endif
  pos=position/radius;
  #if defined(POLISHED) || defined(SPECIAL) || defined(STORM)
    viewPos=mat3(modelViewMatrix)*pos/length(modelViewMatrix[0].xyz);
  #endif
  #ifdef BLACK_HOLE
    localNorth=normalize(normalMatrix[1]);
  #endif
  #ifdef HAMMERED_METAL
    vec3 basis=abs(normal.y)<.9?vec3(0.,1.,0.):vec3(1.,0.,0.);
    hammerTangent=normalize(normalMatrix*cross(normal,basis));
  #endif
  n=normalize(normalMatrix*normal);
  localNormal=normal;
  v=-mv.xyz;
  incident=normalize(mv.xyz*mat3(modelViewMatrix));
  gl_Position=projectionMatrix*mv;
}`

export const fragmentShader=`
varying vec3 pos, n, v, incident, localNormal;
varying vec2 st;
#ifdef HAMMERED_METAL
varying vec3 hammerTangent;
#endif
#if defined(POLISHED) || defined(SPECIAL) || defined(STORM)
varying vec3 viewPos;
#endif
#ifdef BLACK_HOLE
varying vec3 localNorth;
#endif
uniform vec3 tint;
#ifdef RADIANCE
// Elapsed time, activity and the seed of the current discharge.
uniform vec3 glowState;
#endif
#if defined(LIQUID_MAGIC) || defined(BREWER)
uniform vec3 liquid;
#endif
#ifdef FACE_LAYERS
flat in float layer;
uniform highp sampler2DArray faces;
#define bevel (1.-step(.5,layer))
#else
uniform sampler2D labelMap, faceMap;
uniform float bevel;
#endif
#ifdef FACE_COUNT
uniform vec4 planes[FACE_COUNT];
#endif

float hash(vec2 p){
  vec3 h=fract(p.xyx*vec3(.1031,.1030,.0973));
  h+=dot(h,h.yzx+33.33);
  return fract((h.x+h.y)*h.z);
}
float noise(vec2 p){
  vec2 i=floor(p),t=fract(p);
  t=t*t*(3.-2.*t);
  return mix(mix(hash(i),hash(i+vec2(1,0)),t.x),
             mix(hash(i+vec2(0,1)),hash(i+1.),t.x),t.y);
}
#if defined(RUST) || defined(CORE) || defined(SPECIAL)
// Blend adjacent slices so the pattern keeps its scale even on vertical faces.
float fieldNoise(vec3 p){
  vec2 offset=vec2(31.,57.);
  vec2 base=p.xy+floor(p.z)*offset;
  return mix(noise(base),noise(base+offset),smoothstep(0.,1.,fract(p.z)));
}
#endif
float strip(float d,float w){
  return 1.-smoothstep(w*.32,w,abs(d));
}
#if defined(RAINBOW) || defined(OPAL) || defined(HOLOGRAPHIC_FOIL)
${spectrumShader}
#endif
${starsShader}
// A large softbox, a cool side strip and a warm horizon give each plane
// a different reflection. The reflection stays fixed as the mesh rotates.
vec3 studio(vec3 r){
  float a=dot(r,vec3(.72,.55,.42));
  float b=dot(r,vec3(-.45,.87,.18));
  return vec3(1.,.94,.86)*(strip(a-.21,.24)*.58+strip(a-.23,.072)*.72)
        +vec3(.73,.88,1.)*strip(b+.39,.19)*.86
        +vec3(1.,.82,.55)*strip(r.y-.64,.085)*.94;
}
#ifdef EDGE_GAPS
varying vec4 gaps;
varying float lastGap;
float seamDistance(){
  vec2 nearest=min(gaps.xy,gaps.zw);
  float edge=min(min(nearest.x,nearest.y),lastGap);
  return edge;
}
#elif defined(POLISHED) || defined(CORE) || defined(SPECIAL)
// The second closest face approaches the surface at a physical edge.
// This also covers bevels narrower than a pixel, without tracing triangle seams.
float seamDistance(){
  float first=2.,second=2.;
  for(int i=0;i<FACE_COUNT;i++){
    float d=planes[i].w-dot(planes[i].xyz,pos);
    second=min(second,max(first,d));
    first=min(first,d);
  }
  return second;
}
#endif
#if defined(POLISHED) || defined(CORE) || defined(SPECIAL)
float edgeLight(){
  return max(bevel,1.-smoothstep(.012,.047,seamDistance()));
}
#endif
${workshopFunctions}
${carvingFunctions}
void main(){
  vec3 N=normalize(n),V=normalize(v);
  float facing=max(dot(N,V),0.);
  float rim=pow(1.-facing,3.);
  vec3 refl=reflect(-V,N);
  vec3 shine=studio(normalize(refl+vec3(pos.xy*.18,0.)));
  vec3 color;
  float alpha=1.;
  #ifdef FACE_LAYERS
    vec4 sampleData=texture(faces,vec3(st.x,1.-st.y,layer));
    vec3 printed=sampleData.bga;
    float emboss=sampleData.r;
  #else
    vec3 printed=texture2D(faceMap,st).rgb;
    float emboss=texture2D(labelMap,st).r;
  #endif
  float engraving=(1.-emboss)*(1.-bevel);
  float mask=smoothstep(.12,.65,engraving);
  vec2 q=pos.xy+pos.z*vec2(.32,-.61);
#ifdef JEWEL
  // Refract into the die, then find where that ray exits the convex hull.
  vec3 ray=refract(normalize(incident),normalize(localNormal),.63);
  float depth=3.,second=3.;
  vec3 back=vec3(0.);
  for(int i=0;i<FACE_COUNT;i++){
    vec4 f=planes[i];
    float toward=dot(f.xyz,ray);
    float d=max(.001,f.w-dot(f.xyz,pos))/max(toward,.0001);
    if(toward>0.001&&d<depth){
      second=depth;
      depth=d;
      back=f.xyz;
    }else if(toward>0.001)second=min(second,d);
  }
  vec3 exitPoint=pos+ray*depth;
  vec2 inside=exitPoint.xy+exitPoint.z*vec2(.4,.7);
  float vein=noise(inside*3.6+noise(q*5.))+.32*noise(inside*11.)+.09*noise(q*36.);
  float fleck=pow(noise(inside*39.),12.)+.7*pow(noise(q*72.),10.);
  float seam=1.-smoothstep(.0,.067,second-depth);
  float facet=abs(dot(back,normalize(vec3(.53,.8,-.25))));
  float caustic=strip(vein-.68,.053)*.24+seam*.37+fleck*.64;
  float transmission=exp(-.98*depth);
  #ifdef AMBER
  // Sample inclusions partway down the refracted ray so they shift against
  // the back facets when the die turns. Longer paths absorb more blue.
  vec3 middle=pos+ray*depth*.43;
  vec2 resin=middle.xy+middle.z*vec2(-.67,.41);
  float flow=noise(resin*vec2(2.4,5.1)+.55*noise(resin*4.));
  float flakes=noise(resin*34.+flow);
  vec3 honey=mix(vec3(.56,.095,.007),tint,smoothstep(.2,.84,flow+.36*transmission));
  color=honey*(.59+.43*facet+.61*transmission+.14*N.y);
  color*=1.-.67*smoothstep(.76,.9,flakes);
  color+=vec3(1.,.67,.14)*(caustic+.4*rim+.19*strip(flow-.55,.046)+.55*strip(flakes-.18,.11));
  color+=shine*(.19+.36*rim)+bevel*(vec3(.54,.32,.08)+.3*shine);
  #else
  vec3 glow=mix(tint,vec3(.82,1.,1.),.31);
  color=tint*(.085+transmission*.54+facet*.30+vein*.14+.15*N.y)
       +glow*(caustic+rim*.6)+shine*(.12+rim*.36)
       +bevel*(vec3(.17)+glow*.33+shine*.29);
  color+=vec3(1.,.67,.15)*smoothstep(.44,.70,fleck)*.8;
  #endif
  alpha=clamp(.53+.15*depth+caustic*.25+bevel*.29+rim*.25,.62,.98);
  float digit=smoothstep(.24,.73,printed.g);
  vec3 gold=vec3(1.,.93,.69)+vec3(.04,.12,.23)*strip(st.y-.53,.13);
  vec3 ink=mix(vec3(.10,.044,.017),gold,digit);
#elif defined(SPECIAL)
${specialShader}
#elif defined(CORE)
${coreShader}
#elif defined(POLISHED)
  float edge=edgeLight();
  float grain=noise(st*vec2(33.,218.))-.5;
  // A slight crown bends the reflections across each flat face. Keep the
  // lights in camera space so they sweep across the bevels during a throw.
  vec3 R=normalize(refl+.58*viewPos+grain*.016);
  float band=dot(R,vec3(.76,.59,-.27));
  float key=strip(band+.13,.25);
  float soft=strip(band+.13,.48);
  float fill=strip(dot(R,vec3(-.46,.8,.39))+.21,.24);
  float sky=.44+.22*N.y+.11*N.z+.09*N.x+.09*R.y;
  vec3 metal=tint*(sky+.22*soft+.30*key+grain*.065)
            +vec3(.70,.85,1.)*(.14+.44*tint)*fill
            +vec3(1.,.95,.87)*(.13*key+.26*strip(band+.13,.055));
  vec3 lip=mix(tint,vec3(1.),.33);
  #ifdef RUST
    // Vary oxide coverage in object space. Pitted patches break up the
    // reflections, with bare steel exposed on the worn ridges.
    float pits=fieldNoise(pos*72.);
    float oxide=.55*fieldNoise(pos*4.5+fieldNoise(pos*8.))+.27*fieldNoise(pos*15.)+.18*pits;
    float rust=smoothstep(.41,.59,oxide);
    vec3 scale=mix(vec3(.25,.085,.04),tint*1.45,smoothstep(.45,.73,oxide));
    vec3 iron=vec3(.46,.51,.57)*(sky+.32*key+.46*fill+.31*soft+grain*.21);
    metal=mix(iron,scale*(.62+.42*pits+.25*N.y),rust);
    lip=vec3(.76,.82,.89);
    vec3 ink=mix(vec3(.07,.034,.02),vec3(1.,.92,.77),smoothstep(.44,.77,printed.g));
  #else
    // Leave headroom for glints and pick out the engraving on dark facets.
    vec3 excess=max(metal-.81,vec3(0.));
    metal=metal-excess+excess/(1.+6.*excess);
    float outline=smoothstep(.42,.80,printed.g);
    vec3 ink=mix(vec3(.073,.044,.052),vec3(1.,.978,.91),outline);
  #endif
  float sweep=dot(viewPos,vec3(.83,.56,0.))+.42*refl.x-.25*refl.y;
  float flare=strip(sweep+.34,.15)+strip(sweep-.62,.095);
  vec3 glint=lip*(.61+.29*N.y+.24*rim)+studio(R)*.52+vec3(1.,.97,.89)*flare;
  color=mix(metal,glint,edge)+edge*(1.-edge)*flare*.42;
#else
  // A satin finish has fine scratches along the face, with broader bands
  // of reflected light. The grain moves with the die rather than the camera.
  float grain=noise(st*vec2(9.,510.))-.5;
  float brush=noise(st*vec2(5.,91.))-.5;
  vec3 mirror=studio(normalize(refl+vec3(pos.xy*.34,0.)+grain*.046));
  float sky=.37+.29*N.y+.18*N.z+.08*N.x;
  color=tint*(sky+grain*.17+brush*.12)+mirror*(.12+.56*tint)
       +bevel*(.24*tint+.18)+rim*.21;
  #ifdef PATINA
    vec3 mottled=printed;
    color=mix(color,mottled*.74+mirror*.31,.56);
    vec3 ink=mix(vec3(.008,.024,.028),vec3(1.,.98,.84),smoothstep(.4,.78,printed.g));
  #else
    vec3 ink=mix(vec3(.045,.026,.033),vec3(1.,.988,.966),smoothstep(.42,.80,printed.g));
  #endif
#endif
  // Limit bright flares before blending the antialiased number and keyline.
  color=mix(clamp(color,0.,1.),ink,mask);
  gl_FragColor=vec4(color,mix(alpha,1.,mask));
}`
