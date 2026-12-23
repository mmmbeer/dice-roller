import {vertexShader,fragmentShader} from './finish-shaders.js?v=729fac571fc0'
import {setLightPool} from './core-light.js?v=4f080bd14a9f'
import {THREE as T} from '../vendor/three.js?v=16c0398441ea'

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

export function applyFinish(mesh,theme){
  const jewel=theme.kind==='gem'
  setLightPool(mesh,theme.light)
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
  if(theme.id==='verdigris')defines.PATINA=1
  if(theme.finish==='polished'||theme.finish==='rust')defines.POLISHED=1
  if(theme.finish==='rust')defines.RUST=1
  if(special||jewel||defines.POLISHED||defines.CORE)defines.FACE_COUNT=planes.length
  const materials=mesh.material
  mesh.material=materials.map((original,index)=>{
    const mat=new T.ShaderMaterial({
      vertexShader,fragmentShader,defines,
      uniforms:{
        planes:{value:planes},radius:{value:radius},tint:{value:tint},
        bevel:{value:index===0?1:0},labelMap:{value:original.bumpMap||original.map},
        faceMap:{value:original.map}
      },
      transparent:jewel||!!(defines.STORM||defines.STARFIELD||defines.NECROMANCY||defines.LIQUID_MAGIC),depthTest:true,depthWrite:true,side:T.FrontSide
    })
    // The tally uses the factory's exact embossed digit masks, including d4 faces.
    mat.map=original.map
    mat.bumpMap=original.bumpMap
    original.dispose()
    return mat
  })
}
