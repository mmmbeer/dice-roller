import {spectrumShader} from './prism.js?v=6f90f7925fc9'
import {count,lightUniforms} from './interior-lights.js?v=73c67733a88a'
import {THREE as T} from '../vendor/three.js?v=16c0398441ea'

// Sparse point stars with a small halo and diffraction spikes on the brightest.
export const starsShader=`
#ifdef STORM
// Piecewise-linear ridges preserve the sharp corners of a lightning leader.
float zigzag(float y,float seed){
  float cell=floor(y);
  return mix(hash(vec2(cell,seed)),hash(vec2(cell+1.,seed)),fract(y))-.5;
}
float leader(float y,float seed){
  return .42*zigzag(y*3.4,seed)+.16*zigzag(y*10.,seed+13.)+.063*zigzag(y*31.,seed+7.);
}
#endif
#ifdef STARFIELD
uniform vec4 starPoints[${count}];
// Track the nearest point along a sight line through the crystal. A small
// bend preserves a coherent constellation across neighboring glass facets.
vec3 starlight(vec3 origin,vec3 direction){
  vec3 delta=vec3(0.);
  float nearest=4.,pulse=0.,depth=0.,warm=0.;
  for(int i=0;i<${count};i++){
    vec4 lamp=starPoints[i];
    vec3 toLight=lamp.xyz-origin;
    float t=dot(toLight,direction);
    vec3 offset=toLight-direction*t;
    float d2=dot(offset,offset);
    if(d2<nearest&&t>0.){
      delta=offset;
      nearest=d2;
      pulse=lamp.w;
      depth=t;
      warm=step(.3,lamp.y);
    }
  }
  vec3 east=normalize(cross(direction,abs(direction.y)<.95?vec3(0.,1.,0.):vec3(1.,0.,0.)));
  vec2 d=abs(vec2(dot(delta,east),dot(delta,cross(direction,east))));
  float r=sqrt(nearest);
  float source=strip(r,.019+.025*pulse);
  float spikes=strip(min(d.x,d.y),.009+.007*pulse)*strip(r,.055+.12*pulse);
  float halo=exp(-r*17.)*1.15+.38*strip(r,.077+.052*pulse);
  vec3 tint=mix(vec3(.22,.61,1.),vec3(1.,.45,.16),warm);
  float intensity=pulse*(1.2-.27*depth);
  return intensity*(vec3(1.,.99,.92)*(1.9*source+spikes)+tint*halo);
}
#endif
#if defined(STARFIELD) || defined(BLACK_HOLE)
vec3 stars(vec2 p,float density,float size){
  vec2 cell=floor(p);
  float magnitude=hash(cell+94.);
  vec2 offset=vec2(hash(cell+7.),hash(cell+28.))*.56+.22;
  vec2 d=abs(fract(p)-offset);
  float r=length(d);
  float flare=smoothstep(.91,.99,magnitude);
  float star=strip(r,size*(.6+.8*magnitude))+.27*strip(r,size*2.8);
  star+=flare*(strip(min(d.x,d.y),.025)*strip(r,.21)+.26*strip(r,.22));
  vec3 hue=mix(vec3(.59,.82,1.),vec3(1.,.84,.54),smoothstep(.61,.9,hash(cell+41.)));
  return hue*star*smoothstep(1.-density,1.,magnitude)*1.45;
}
#endif
`

// Sample inside the die along a refracted ray. The clouds and the bright
// center shift behind the surface as the die rotates. The crust stays fixed.
export const coreShader=`
  vec3 ray=refract(normalize(incident),normalize(localNormal),.68);
  float travel=max(0.,-dot(pos,ray));
  vec3 inner=pos+ray*travel;
  float core=exp(-3.6*dot(inner,inner));
  float edge=edgeLight();
  float digit=smoothstep(.4,.78,printed.g);
  #ifdef STARFIELD
    // Project two layers onto each facet, offset by refraction at different depths.
    vec3 axis=normalize(localNormal);
    vec3 u=normalize(cross(axis,abs(axis.y)<.9?vec3(0.,1.,0.):vec3(1.,0.,0.)));
    vec3 w=cross(axis,u);
    vec2 sky=vec2(dot(pos,u),dot(pos,w))+axis.xy*12.+axis.z*7.;
    vec2 drift=vec2(dot(ray,u),dot(ray,w));
    vec3 p=pos+ray*travel*.72;
    float dust=fieldNoise(p*4.6)+.42*fieldNoise(p*12.)+.18*fieldNoise(p*37.);
    float nebula=strip(dot(p,vec3(.58,.72,.38))+.56*(dust-.79),.44);
    float light=nebula*smoothstep(.34,1.26,dust)*(.65+.55*core);
    vec3 mist=mix(vec3(.18,.36,1.),vec3(.97,.24,.76),smoothstep(.43,.88,fieldNoise(p*3.)));
    vec3 beams=starlight(pos,normalize(mix(normalize(incident),ray,.22)));
    color=vec3(.012,.017,.083)+vec3(.042,.042,.17)*(core+.26*N.y)
         +light*mist*.77+.78*stars((sky+.37*drift)*5.,.47,.091)
         +.51*stars((sky+.90*drift)*11.5,.38,.115)
         +beams+.095*rim+shine*(.052+rim*.12)+edge*(vec3(.23,.20,.54)+shine*.36);
    alpha=.95+.05*min(1.,edge+light+beams.b);
    vec3 ink=mix(vec3(.035,.016,.096),vec3(1.,.96,.8),digit);
  #elif defined(STORM)
    float time=glowState.x,flash=glowState.y,seed=glowState.z;
    vec3 p=pos+ray*travel*.54;
    vec3 mist=p+vec3(.04*sin(time),-.055*time,.03*time);
    float cloud=.66*fieldNoise(mist*3.3+fieldNoise(mist*5.))+.34*fieldNoise(mist*10.);
    float light=core*smoothstep(.19,.74,cloud);
    // A continuous discharge climbs through the glass behind the engraving.
    // Each facet refracts it slightly differently at two interior depths.
    vec3 bend=refract(-V,N,.79);
    vec2 lens=viewPos.xy+viewPos.z*mix(-V.xy,bend.xy,.46);
    float turn=seed*2.4+.25*sin(time*.49);
    vec2 bolt=mat2(cos(turn),-sin(turn),sin(turn),cos(turn))*lens;
    float spine=leader(bolt.y,seed);
    float mainArc=abs(bolt.x-spine);
    float forkA=.23-bolt.y,forkB=bolt.y+.18;
    float fork1=abs(bolt.x-.43*leader(.23,seed)-.82*forkA-.57*spine);
    float fork2=abs(bolt.x-.57*leader(-.18,seed)+1.04*forkB-.43*spine);
    float branches=min(fork1+max(0.,-forkA)+max(0.,forkA-.61),
                       fork2+max(0.,-forkB)+max(0.,forkB-.47));
    float arc=min(mainArc,branches*1.46);
    float field=strip(arc,.22);
    float charge=.12+.88*flash;
    vec3 glass=mix(vec3(.016,.024,.115),vec3(.21,.175,.54),cloud);
    color=glass*(.63+.34*N.y+.21*facing)
         +vec3(.08,.38,.87)*(light*(.61+.64*flash)+field*charge)
         +vec3(.12,.55,1.)*strip(arc,.067)*charge
         +vec3(.9,1.,1.)*strip(arc,.016+.009*flash)*(.17+1.83*flash)
         +vec3(.06,.17,.31)*rim+shine*(.12+.15*rim)
         +edge*(vec3(.10,.28,.46)+shine*.27+flash*vec3(.12,.26,.4));
    alpha=.87+.13*min(1.,light+edge+field*charge);
    vec3 ink=mix(vec3(.018,.026,.10),vec3(.96,1.,1.),digit);
  #else
    float grit=fieldNoise(pos*65.);
    float rock=fieldNoise(pos*9.)+.35*fieldNoise(pos*22.)+.14*grit;
    float fissure=abs(fieldNoise(pos*3.4+rock*.29)+.18*rock-.63);
    // Keep both banks of each fissure fixed in object space. Moving
    // temperature fronts illuminate the channel and its inner walls.
    float t=glowState.x;
    float channel=dot(pos,vec3(.65,-.74,.37))+.32*fieldNoise(pos*2.8+3.1);
    float stream=channel*13.-t*2.35;
    float streak=.5+.5*sin(stream+1.1*sin(channel*6.-t*1.2));
    float eddy=.5+.5*sin(stream*1.93+.77*rock-t*.79);
    float flow=.7*streak+.3*eddy;
    float heat=clamp(.22+.78*flow+.15*core+.24*glowState.y,0.,1.);
    float crack=strip(fissure,.079);
    float hot=strip(fissure,.035);
    vec3 crust=vec3(.17,.135,.15)*(.22+rock*.84+grit*.28)*(.85+.48*N.y+.23*facing);
    vec3 lava=mix(vec3(.68,.036,.005),vec3(1.,.49,.032),heat);
    color=crust+.075*shine+edge*(.12*shine+vec3(.145,.055,.021))
         +vec3(.77,.073,.008)*strip(fissure,.186)*heat
         +lava*crack*(.57+.53*heat)
         +vec3(.78,.6,.34)*hot*smoothstep(.46,1.,heat);
    vec3 ink=mix(vec3(.094,.026,.008),vec3(1.,.96,.79),digit);
  #endif
`

// A single translucent patch per die lets the core cast color on the tray.
// Share both the plane and materials. Vary intensity without adding scene lights.
const patches=new Map()
let plane
export function setLightPool(mesh,{id,light:source}){
  const old=mesh.getObjectByName('core-light')
  if(old)mesh.remove(old)
  if(!source)return
  const fairy=id==='rainbow'
  if(!patches.has(id)){
    plane??=new T.PlaneGeometry(2,2)
    patches.set(id,new T.ShaderMaterial({
      defines:fairy?{RAINBOW:1}:{},
      uniforms:{tone:{value:new T.Color(source)},spill:{value:1},phase:{value:0}},
      transparent:true,depthWrite:false,
      vertexShader:`
        varying vec2 point;
        varying float strength;
        void main(){
          vec3 center=modelMatrix[3].xyz;
          float size=length(modelMatrix[0].xyz);
          strength=1.-smoothstep(.44,1.8,center.z/size);
          // Collapse the quad when the light can no longer reach the felt.
          point=position.xy*step(.00001,strength);
          vec3 floorPoint=vec3(center.xy+size*point,1.);
          gl_Position=projectionMatrix*viewMatrix*vec4(floorPoint,1.);
        }`,
      fragmentShader:`
        varying vec2 point;
        varying float strength;
        uniform vec3 tone;
        uniform float spill;
        #ifdef RAINBOW
        uniform float phase;
        ${spectrumShader}
        #endif
        void main(){
          #ifdef RAINBOW
          float radius=length(point);
          float angle=atan(point.y,point.x+.00001);
          vec3 hue=spectrum(angle*.159155+phase*.048+.14*radius);
          float rays=.85+.15*sin(angle*12.-phase*1.5);
          float fade=1.-smoothstep(.24,.98,radius);
          gl_FragColor=vec4(hue+.09,.76*spill*strength*fade*fade*rays);
          #else
          float falloff=1.-smoothstep(.23,1.,length(point));
          gl_FragColor=vec4(tone,.46*spill*strength*falloff*falloff);
          #endif
        }`
    }))
  }
  const pool=new T.Mesh(plane,patches.get(id))
  pool.material.onBeforeRender=lightUniforms
  pool.name='core-light'
  if(!mesh.geometry.boundingSphere)mesh.geometry.computeBoundingSphere()
  pool.scale.setScalar(mesh.geometry.boundingSphere.radius*(fairy?2.24:1.84))
  pool.renderOrder=-1
  mesh.add(pool)
}
