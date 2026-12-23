import {THREE as T} from '../vendor/dice-runtime.js'

// Use the planes of the actual numbered faces, not the narrow bevel triangles.
// Plane distances are expressed in units of the die's bounding radius.
const shapes=new WeakMap()
export function facePlanes(geometry){
  if(shapes.has(geometry))return shapes.get(geometry)
  if(!geometry.boundingSphere)geometry.computeBoundingSphere()
  const {position,normal}=geometry.attributes
  const radius=geometry.boundingSphere.radius,planes=[]
  // A polygon may span several triangles. Duplicate exit distances create false bright seams.
  const seen=new Set()
  for(const {materialIndex,start} of geometry.groups){
    if(!materialIndex||seen.has(materialIndex))continue
    seen.add(materialIndex)
    const n=new T.Vector3().fromBufferAttribute(normal,start).normalize()
    const p=new T.Vector3().fromBufferAttribute(position,start)
    planes.push(new T.Vector4(n.x,n.y,n.z,n.dot(p)/radius))
  }
  const shape={planes,radius}
  shapes.set(geometry,shape)
  return shape
}

export const vertexShader=`
uniform float radius;
varying vec3 pos, n, v, incident, localNormal;
varying vec2 st;
void main(){
  vec4 mv=modelViewMatrix*vec4(position,1.);
  st=uv;
  pos=position/radius;
  n=normalize(normalMatrix*normal);
  localNormal=normal;
  v=-mv.xyz;
  incident=normalize(mv.xyz*mat3(modelViewMatrix));
  gl_Position=projectionMatrix*mv;
}`

export const fragmentShader=`
varying vec3 pos, n, v, incident, localNormal;
varying vec2 st;
uniform vec3 tint;
uniform sampler2D labelMap, faceMap;
uniform float bevel;
#ifdef JEWEL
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
float strip(float d,float w){
  return 1.-smoothstep(w*.32,w,abs(d));
}
// A large softbox, a cool side strip and a warm horizon give each plane
// a different reflection. The reflection stays fixed as the mesh rotates.
vec3 studio(vec3 r){
  float a=dot(r,vec3(.72,.55,.42));
  float b=dot(r,vec3(-.45,.87,.18));
  return vec3(1.,.94,.86)*(strip(a-.21,.24)*.58+strip(a-.23,.072)*.72)
        +vec3(.73,.88,1.)*strip(b+.39,.19)*.86
        +vec3(1.,.82,.55)*strip(r.y-.64,.085)*.94;
}
void main(){
  vec3 N=normalize(n),V=normalize(v);
  float facing=max(dot(N,V),0.);
  float rim=pow(1.-facing,3.);
  vec3 refl=reflect(-V,N);
  vec3 shine=studio(normalize(refl+vec3(pos.xy*.18,0.)));
  vec3 color;
  float alpha=1.;
  float engraving=(1.-texture2D(labelMap,st).r)*(1.-bevel);
  float mask=smoothstep(.18,.72,engraving);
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
  vec3 glow=mix(tint,vec3(.82,1.,1.),.31);
  color=tint*(.085+transmission*.54+facet*.30+vein*.14+.15*N.y)
       +glow*(caustic+rim*.6)+shine*(.12+rim*.36)
       +bevel*(vec3(.17)+glow*.33+shine*.29);
  color+=vec3(1.,.67,.15)*smoothstep(.44,.70,fleck)*.8;
  alpha=clamp(.53+.15*depth+caustic*.25+bevel*.29+rim*.25,.62,.98);
  float digit=smoothstep(.24,.73,texture2D(faceMap,st).g);
  vec3 gold=vec3(1.,.86,.50)+vec3(.04,.12,.23)*strip(st.y-.53,.13);
  vec3 ink=mix(vec3(.10,.044,.017),gold,digit);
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
    vec3 mottled=texture2D(faceMap,st).rgb;
    color=mix(color,mottled*.74+mirror*.31,.56);
    vec3 ink=vec3(.99,.94,.74);
  #else
    vec3 ink=vec3(.079,.051,.063);
  #endif
#endif
  color=mix(color,ink,mask);
  gl_FragColor=vec4(color,mix(alpha,1.,mask));
}`

export function applyFinish(mesh,theme){
  const jewel=theme.kind==='gem'
  if(!jewel&&theme.kind!=='metal'&&theme.id!=='verdigris')return
  const {planes,radius}=facePlanes(mesh.geometry)
  const tint=new T.Color(theme.color)
  const defines=jewel?{JEWEL:1,FACE_COUNT:planes.length}:theme.id==='verdigris'?{PATINA:1}:{}
  const materials=mesh.material
  mesh.material=materials.map((original,index)=>{
    const mat=new T.ShaderMaterial({
      vertexShader,fragmentShader,defines,
      uniforms:{
        planes:{value:planes},radius:{value:radius},tint:{value:tint},
        bevel:{value:index===0?1:0},labelMap:{value:original.bumpMap||original.map},
        faceMap:{value:original.map}
      },
      transparent:jewel,depthTest:true,depthWrite:true,side:T.FrontSide
    })
    // The tally uses the factory's exact embossed digit masks, including d4 faces.
    mat.map=original.map
    mat.bumpMap=original.bumpMap
    original.dispose()
    return mat
  })
}
