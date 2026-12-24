import {responds} from './finish-motion.js?v=72d40320b98d'
import {constellation,lightUniforms} from './interior-lights.js?v=9d8f820ecd57'
import {addEdgeDistances} from './edge-distances.js?v=9e82e6670b31'
import {faceLayers} from './face-layers.js?v=b801454d8907'
import {vertexShader,fragmentShader} from './finish-shaders.js?v=f9a70d4d0f07'
import {setLightPool} from './tray-lights.js?v=fc26e94b4d1d'
import {THREE as T} from '../vendor/three.js?v=16c0398441ea'

const translucent=new Set([
  'stormglass','starfield','necromancy','liquid-magic','brewer','cloud','dragons-eye',
  'frostbite','sakura','phoenix','ocean-depths','dragon-hoard','stained-glass','ooze','noxious','spectral','soul-trap','jade'
])
// Use the numbered faces to measure distances in units of the bounding radius.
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

export function applyFinish(mesh,theme,layered=false,batchLights=false){
  const jewel=theme.kind==='gem'
  if(!batchLights)setLightPool(mesh,theme)
  const special=theme.kind==='special'
  if(!special&&!theme.light&&!jewel&&theme.kind!=='metal'&&theme.id!=='verdigris')return
  const {planes,radius}=facePlanes(mesh.geometry)
  const tint=new T.Color(theme.color)
  const defines={}
  if(special){
    defines.SPECIAL=1
    defines[theme.id.toUpperCase().replaceAll('-','_')]=1
  }else if(theme.light)defines.CORE=1
  if(theme.id==='starfield')defines.STARFIELD=1
  if(theme.id==='stormglass')defines.STORM=1
  if(jewel)defines.JEWEL=1
  if(theme.id==='amber')defines.AMBER=1
  if(theme.id==='verdigris')defines.PATINA=1
  if(theme.finish==='polished'||theme.finish==='rust')defines.POLISHED=1
  if(theme.finish==='rust')defines.RUST=1
  if(special||jewel||defines.POLISHED||defines.CORE)defines.FACE_COUNT=planes.length
  const materials=mesh.material
  const transparent=jewel||translucent.has(theme.id)
  const interior={}
  if(responds(theme.id)){
    defines.RESPONSIVE=1
    interior.contactState={value:new T.Vector4(0,0,4,0)}
    interior.landingState={value:new T.Vector4()}
  }
  if(defines.STARFIELD)interior.starPoints={value:constellation(planes)}
  if(defines.LIQUID_MAGIC||defines.BREWER)interior.liquid={value:new T.Vector3()}
  if(theme.light&&!defines.STARFIELD&&!interior.liquid){
    defines.RADIANCE=1
    interior.glowState={value:new T.Vector3(0,.5,0)}
  }
  const make=maps=>{
    const material=new T.ShaderMaterial({
      vertexShader,fragmentShader,defines,transparent,
      uniforms:{planes:{value:planes},radius:{value:radius},tint:{value:tint},...interior,...maps}
    })
    if(theme.light)material.onBeforeRender=lightUniforms
    return material
  }
  if(layered){
    let texture
    try{texture=faceLayers(mesh.geometry,materials,defines.PATINA)}
    catch(error){console.warn('Using individual face textures',error)}
    if(texture){
      defines.FACE_LAYERS=1
      if(!jewel&&defines.FACE_COUNT&&addEdgeDistances(mesh.geometry,{planes,radius})){
        defines.EDGE_GAPS=1
        // Only refraction and leather stitches still need the hull planes.
        if(!defines.LEATHER)delete defines.FACE_COUNT
      }
      const mat=make({faces:{value:texture}})
      mat.digitMasks=materials.map(m=>m.bumpMap?.image)
      mat.addEventListener('dispose',()=>texture.dispose())
      mesh.material=mat
      for(const original of materials)original.dispose()
      return
    }
  }
  mesh.material=materials.map((original,index)=>{
    const mat=make({
      bevel:{value:index===0?1:0},labelMap:{value:original.bumpMap||original.map},
      faceMap:{value:original.map}
    })
    mat.map=original.map
    mat.bumpMap=original.bumpMap
    original.dispose()
    return mat
  })
}
