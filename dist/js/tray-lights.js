import {spectrumShader} from './prism.js?v=6f90f7925fc9'
import {lightUniforms} from './interior-lights.js?v=9d8f820ecd57'
import {THREE as T} from '../vendor/three.js?v=16c0398441ea'
import {visibleLimit} from './roll.js?v=011aec811261'

function lightMaterial(fairy,source,batch=false){
  const defines={}
  if(fairy)defines.RAINBOW=1
  if(batch)defines.LIGHT_BATCH=1
  return new T.ShaderMaterial({
    defines,
    uniforms:{tone:{value:new T.Color(source)},spill:{value:1},phase:{value:0}},
    transparent:true,depthWrite:false,
    vertexShader:`
      varying vec2 point;
      varying float strength;
      #ifdef LIGHT_BATCH
      attribute vec4 centerSize;
      attribute vec2 energy;
      varying float spill, phase;
      #endif
      void main(){
        #ifdef LIGHT_BATCH
        vec3 center=centerSize.xyz;
        float size=centerSize.w;
        spill=energy.x;
        phase=energy.y;
        #else
        vec3 center=modelMatrix[3].xyz;
        float size=length(modelMatrix[0].xyz);
        #endif
        strength=1.-smoothstep(.44,1.8,center.z/size);
        point=position.xy;
        #ifndef LIGHT_BATCH
        point*=step(.00001,strength);
        #endif
        vec3 floorPoint=vec3(center.xy+size*point,1.);
        gl_Position=projectionMatrix*viewMatrix*vec4(floorPoint,1.);
      }`,
    fragmentShader:`
      varying vec2 point;
      varying float strength;
      uniform vec3 tone;
      #ifdef LIGHT_BATCH
      varying float spill, phase;
      #else
      uniform float spill, phase;
      #endif
      #ifdef RAINBOW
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
  })
}

// Individual patches for WebGL 1 and standalone previews.
const patches=new Map()
let plane
export function setLightPool(mesh,{id,light:source}){
  const old=mesh.getObjectByName('core-light')
  if(old)mesh.remove(old)
  if(!source)return
  const fairy=id==='rainbow'
  if(!patches.has(id)){
    plane??=new T.PlaneGeometry(2,2)
    patches.set(id,lightMaterial(fairy,source))
  }
  const pool=new T.Mesh(plane,patches.get(id))
  pool.material.onBeforeRender=lightUniforms
  pool.name='core-light'
  if(!mesh.geometry.boundingSphere)mesh.geometry.computeBoundingSphere()
  pool.scale.setScalar(mesh.geometry.boundingSphere.radius*(fairy?2.24:1.84))
  pool.renderOrder=-1
  mesh.add(pool)
}

// Keep the full radial falloff while avoiding the transparent corners of a
// square. A circumscribed dodecagon covers the unit disk with 3.22 square units.
function footprint(){
  const geometry=new T.InstancedBufferGeometry()
  const vertices=[],indices=[]
  const step=Math.PI/6,radius=1/Math.cos(step/2)
  for(let i=0;i<12;i++){
    const angle=(i+.5)*step
    vertices.push(radius*Math.cos(angle),radius*Math.sin(angle),0)
    if(i>=2)indices.push(0,i-1,i)
  }
  geometry.setIndex(indices)
  geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  for(const [name,width] of [['centerSize',4],['energy',2]]){
    const buffer=new T.InstancedBufferAttribute(new Float32Array(visibleLimit*width),width)
    geometry.setAttribute(name,buffer.setUsage(T.DynamicDrawUsage))
  }
  return geometry
}

// The camera looks straight down the z axis. Preserve back-to-front blending
// for all overlapping patches, including during a single-die reroll.
const byDepth=(a,b)=>a.position.z-b.position.z||a.id-b.id
export function createTrayLights(scene){
  const geometry=footprint()
  const {centerSize,energy}=geometry.attributes
  const plain=lightMaterial(false,0xffffff,true)
  const rainbow=lightMaterial(true,0xffffff,true)
  const mesh=new T.Mesh(geometry,plain)
  mesh.name='tray-lights'
  mesh.frustumCulled=false
  mesh.renderOrder=-1
  mesh.visible=false
  scene.add(mesh)
  const visible=[]
  let lastTheme
  function update(dice,theme,moved=true){
    const fairy=theme.id==='rainbow'
    // Idle frames can change brightness, but the footprints stay fixed.
    if(moved||theme!==lastTheme){
      lastTheme=theme
      const scale=fairy?2.24:1.84
      visible.length=0
      if(theme.light)for(const die of dice){
        if(die.visible&&die.position.z<1.8*scale*die.geometry.boundingSphere.radius)visible.push(die)
      }
      geometry.instanceCount=visible.length
      mesh.visible=visible.length>0
      if(!mesh.visible)return
      visible.sort(byDepth)
      mesh.material=fairy?rainbow:plain
      if(!fairy)plain.uniforms.tone.value.set(theme.light)
      for(let i=0;i<visible.length;i++){
        const die=visible[i],{x,y,z}=die.position
        centerSize.setXYZW(i,x,y,z,scale*die.geometry.boundingSphere.radius)
      }
      centerSize.needsUpdate=true
    }
    let dirty=false
    for(let i=0;i<visible.length;i++){
      const state=visible[i].userData.radiance
      const power=Math.fround(state?.spill??1)
      const phase=fairy?Math.fround(state?.phase??0):0
      if(energy.getX(i)===power&&energy.getY(i)===phase)continue
      energy.setXY(i,power,phase)
      dirty=true
    }
    if(dirty)energy.needsUpdate=true
  }
  return {update}
}
