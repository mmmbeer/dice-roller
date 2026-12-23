import {THREE as T} from '../vendor/three.js?v=16c0398441ea'

// Sparse point stars with a small halo and diffraction spikes on the brightest.
export const starsShader=`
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
  float digit=smoothstep(.4,.78,texture2D(faceMap,st).g);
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
    color=vec3(.026,.036,.125)+vec3(.075,.08,.24)*(core+.26*N.y)
         +light*mist+stars((sky+.37*drift)*6.5,.51,.075)
         +.74*stars((sky+.90*drift)*14.5,.39,.10)
         +shine*(.065+rim*.16)+edge*(vec3(.26,.23,.55)+shine*.43);
    alpha=.94+.06*min(1.,edge+light);
    vec3 ink=mix(vec3(.035,.016,.096),vec3(1.,.96,.8),digit);
  #elif defined(STORM)
    vec3 p=pos+ray*travel*.55;
    float cloud=.55*fieldNoise(p*3.3+fieldNoise(p*6.))+.29*fieldNoise(p*11.)+.16*fieldNoise(p*29.);
    float light=core*smoothstep(.19,.74,cloud);
    // Thin, irregular discharge paths embedded below the glass.
    float bolt=fieldNoise(p*3.6)+.23*fieldNoise(p*13.)+.12*fieldNoise(p*37.);
    float arc=abs(bolt-.65);
    float charge=smoothstep(.23,.67,cloud);
    vec3 glass=mix(vec3(.025,.037,.16),vec3(.22,.17,.57),cloud);
    color=glass*(.61+.34*N.y+.21*facing)
         +vec3(.015,.34,.83)*light
         +vec3(.06,.47,1.)*strip(arc,.14)*charge
         +vec3(.79,1.,1.)*strip(arc,.026)*charge
         +vec3(.06,.17,.31)*rim+shine*(.12+.15*rim)
         +edge*(vec3(.10,.28,.46)+shine*.27);
    alpha=.85+.15*min(1.,light+edge+charge*strip(arc,.14));
    vec3 ink=mix(vec3(.018,.026,.10),vec3(.96,1.,1.),digit);
  #else
    float grit=fieldNoise(pos*65.);
    float rock=fieldNoise(pos*9.)+.35*fieldNoise(pos*22.)+.14*grit;
    float fissure=abs(fieldNoise(pos*3.4+rock*.29)+.18*rock-.63);
    float heat=.59+.41*core;
    float crack=strip(fissure,.069);
    float hot=strip(fissure,.024);
    vec3 crust=vec3(.18,.14,.16)*(.22+rock*.84+grit*.28)*(.85+.48*N.y+.23*facing);
    color=crust+.09*shine+edge*(.12*shine+vec3(.14,.062,.035))
         +vec3(.78,.068,.008)*strip(fissure,.175)*heat
         +vec3(1.,.42,.012)*crack*heat
         +vec3(.55,.56,.23)*hot*heat*heat;
    vec3 ink=mix(vec3(.094,.026,.008),vec3(1.,.96,.79),digit);
  #endif
`

// A single translucent patch per die lets the core cast color on the tray.
// Share both the plane and materials. No lights or idle redraws needed.
const patches=new Map()
let plane
export function setLightPool(mesh,source){
  const old=mesh.getObjectByName('core-light')
  if(old)mesh.remove(old)
  if(!source)return
  if(!patches.has(source)){
    plane??=new T.PlaneGeometry(2,2)
    patches.set(source,new T.ShaderMaterial({
      uniforms:{tone:{value:new T.Color(source)}},
      transparent:true,depthWrite:false,
      vertexShader:`
        varying vec2 point;
        varying float strength;
        void main(){
          vec3 center=modelMatrix[3].xyz;
          float size=length(modelMatrix[0].xyz);
          strength=1.-smoothstep(.44,1.8,center.z/size);
          point=position.xy;
          vec3 floorPoint=vec3(center.xy+size*point,1.);
          gl_Position=projectionMatrix*viewMatrix*vec4(floorPoint,1.);
        }`,
      fragmentShader:`
        varying vec2 point;
        varying float strength;
        uniform vec3 tone;
        void main(){
          float falloff=1.-smoothstep(.23,1.,length(point));
          gl_FragColor=vec4(tone,.46*strength*falloff*falloff);
        }`
    }))
  }
  const pool=new T.Mesh(plane,patches.get(source))
  pool.name='core-light'
  if(!mesh.geometry.boundingSphere)mesh.geometry.computeBoundingSphere()
  pool.scale.setScalar(mesh.geometry.boundingSphere.radius*1.84)
  pool.renderOrder=-1
  mesh.add(pool)
}
