import test from 'node:test'
import assert from 'node:assert/strict'
import {DiceBox,THREE as T} from '../dist/vendor/dice-runtime.js'
import {faceStamp} from '../dist/js/face-light.js'
import {DICE_MATERIALS,diceTheme,materialById} from '../dist/js/dice-materials.js'
import {generate,types} from '../dist/js/roll.js'
import {limitFaceTextures,syncDice,refreshMaterials} from '../dist/js/dice-pool.js'
import {facePlanes} from '../dist/js/finishes.js'
import {faceLayers} from '../dist/js/face-layers.js'
import {motionResolution,motionRatio} from '../dist/js/motion-resolution.js'

globalThis.HTMLImageElement=class {}
globalThis.document={
  querySelector:()=>({clientWidth:390,clientHeight:660}),
  createElement:()=>{
    const canvas={}
    const ctx=new Proxy({
      canvas,measureText:()=>({width:100}),
      getImageData:()=>({data:new Uint8ClampedArray(canvas.width*canvas.height*4)})
    },{get:(target,key)=>target[key]||(()=>{})})
    canvas.getContext=()=>ctx
    return canvas
  }
}

const gold=materialById('gold')
async function setup(){
  const box=new DiceBox('#diceCanvas',{baseScale:60,theme_customColorset:diceTheme(gold),sounds:false})
  await box.loadTheme({})
  box.renderer={capabilities:{isWebGL2:true}}
  return box
}

test('Packed channels keep the emboss mask, ink, patina RGB and independent bevel',()=>{
  const image=values=>({image:{width:1,height:1,getContext:()=>({getImageData:()=>({data:values})})}})
  const mats=[{map:image([1,2,3,4])},null,{map:image([5,6,7,8]),bumpMap:image([9,10,11,12])}]
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.BufferAttribute(new Float32Array(18),3))
  geometry.addGroup(0,3,2)
  geometry.addGroup(3,3,0)
  const packed=faceLayers(geometry,mats,false)
  assert.deepEqual([...packed.image.data],[1,2,9,6])
  assert.deepEqual([...geometry.attributes.faceLayer.array],[1,1,1,0,0,0])
  assert.equal(packed.format,T.RGFormat)
  assert.equal(packed.generateMipmaps,true)
  const patina=faceLayers(geometry,mats,true)
  assert.deepEqual([...patina.image.data],[1,2,1,3,9,6,5,7])
  assert.equal(patina.format,T.RGBAFormat)
})

test('Interpolated glints agree with the second nearest hull plane on all seven shapes',async()=>{
  const box=await setup()
  syncDice(box,types.map(sides=>({sides})),gold)
  for(const {geometry,material} of box.diceList){
    const {planes,radius}=facePlanes(geometry)
    const {position,edgeGaps,fifthGap,faceLayer}=geometry.attributes
    assert.equal(material.defines.EDGE_GAPS,1)
    assert.equal(material.defines.FACE_COUNT,undefined)
    assert.equal(material.uniforms.faces.value.image.depth,planes.length+1)
    const layers=new Set()
    for(const {start,count,materialIndex} of geometry.groups){
      const layer=faceLayer.getX(start)
      assert.equal(layer===0,materialIndex===0)
      if(!materialIndex)continue
      layers.add(layer)
      assert.ok(material.digitMasks[materialIndex])
      for(let j=start;j<start+count;j+=3){
        for(let a=0;a<=8;a++)for(let b=0;b<=8-a;b++){
          const point=new T.Vector3(),gaps=[0,0,0,0,0]
          const weights=[a/8,b/8,(8-a-b)/8]
          weights.forEach((w,k)=>{
            const i=j+k
            point.addScaledVector(new T.Vector3().fromBufferAttribute(position,i),w/radius)
            for(let c=0;c<4;c++)gaps[c]+=w*edgeGaps.array[i*4+c]
            gaps[4]+=w*fifthGap.getX(i)
          })
          const expected=planes.map(p=>p.w-point.dot(p)).sort((a,b)=>a-b)[1]
          assert.ok(Math.abs(Math.min(...gaps)-expected)<1e-6)
        }
      }
    }
    assert.equal(layers.size,planes.length)
  }
})

test('Layers survive partial removal, are shared on theme switch, and retire once',async()=>{
  const box=await setup(),dice=generate({20:32}).dice
  syncDice(box,dice,gold)
  const material=box.diceList[0].material
  assert.equal(new Set(box.diceList.map(d=>d.material)).size,1)
  let retired=0
  material.uniforms.faces.value.addEventListener('dispose',()=>retired++)
  syncDice(box,dice.slice(0,4),gold)
  syncDice(box,dice,gold)
  assert.equal(retired,0)
  await refreshMaterials(box,materialById('starfield'))
  assert.equal(retired,1)
  const shared=box.diceList[0].material
  assert.ok(box.diceList.every(d=>d.material===shared&&d.getObjectByName('core-light')))
  shared.uniforms.faces.value.addEventListener('dispose',()=>retired++)
  syncDice(box,[],materialById('starfield'))
  assert.equal(retired,2)
})

test('Older WebGL keeps grouped materials and original numbered masks',async()=>{
  const box=await setup()
  box.renderer.capabilities.isWebGL2=false
  syncDice(box,[{sides:20}],gold)
  const {material}=box.diceList[0]
  assert.ok(Array.isArray(material))
  assert.equal(material[2].defines.FACE_LAYERS,undefined)
  assert.ok(material[2].bumpMap.image)
})

test('Dense phone rolls start lighter, adapt to sustained stalls and restore full resolution',()=>{
  assert.equal(motionRatio(2,390,660,3),2)
  assert.equal(motionRatio(2,390,660,32),1.5)
  assert.equal(motionRatio(2,660,390,32),1.5)
  assert.equal(motionRatio(1,390,660,32),1)
  assert.ok(motionRatio(2,1280,800,3)**2*1280*800<=1800001)
  const changes=[]
  const motion=motionResolution({domElement:{clientWidth:390,clientHeight:660},
    getPixelRatio:()=>2,setPixelRatio:r=>changes.push(r)},32)
  assert.deepEqual(changes,[])
  for(const t of [0,80,160,240,320])motion.sample(t)
  motion.restore()
  motion.restore()
  assert.deepEqual(changes,[1.5,1,2])
})

test('Only geometry-referenced label ranges are generated without mutating vendor presets',async()=>{
  const reference=await setup(),box=await setup()
  limitFaceTextures(box.DiceFactory)
  for(const side of types){
    const old=reference.DiceFactory.create('d'+side,reference.colorData)
    const current=box.DiceFactory.create('d'+side,box.colorData)
    const ids=new Set(current.geometry.groups.map(g=>g.materialIndex))
    assert.equal(current.material.length,Math.max(...ids)+1)
    for(const id of ids){
      assert.equal(current.material[id].map.image.width,old.material[id].map.image.width)
      if(id)assert.ok(current.material[id].bumpMap?.image)
    }
    const again=box.DiceFactory.create('d'+side,box.colorData)
    assert.ok(again.material.every((m,i)=>m.map===current.material[i].map))
    if(side!==4)assert.ok(box.DiceFactory.get('d'+side).labels.length>current.material.length)
  }
  const entries=box=>Object.values(box.DiceFactory.materials_cache)
  const bytes=box=>entries(box).reduce((sum,{bump,composite})=>{
    return sum+[bump,composite].reduce((n,t)=>n+(t?4*t.image.width*t.image.height:0),0)
  },0)
  assert.equal(entries(reference).length,148)
  assert.equal(entries(box).length,82)
  assert.equal(bytes(reference)-bytes(box),33*1024*1024)
})

test('WebGL 2 retains labels and the correct light count across every procedural finish',async t=>{
  const box=await setup()
  limitFaceTextures(box.DiceFactory)
  const dice=types.map(sides=>({sides,value:sides}))
  syncDice(box,dice,gold)
  const camera=new T.PerspectiveCamera(20,390/660,1,4000)
  camera.position.z=2000
  camera.updateMatrixWorld()
  globalThis.devicePixelRatio=2
  t.after(()=>delete globalThis.devicePixelRatio)
  for(const theme of DICE_MATERIALS.filter(m=>m.texture==='none')){
    await refreshMaterials(box,theme)
    for(const [i,die] of box.diceList.entries()){
      const {sides,value}=dice[i]
      const layered=theme.kind!=='solid'
      assert.equal(!Array.isArray(die.material),layered,theme.id)
      assert.equal(die.children.filter(c=>c.name==='core-light').length,Number(!!theme.light))
      if(!layered)continue
      assert.equal(die.material.defines.FACE_LAYERS,1)
      if(theme.light||theme.finish==='polished')assert.equal(die.material.defines.EDGE_GAPS,1)
      for(const {materialIndex:id} of die.geometry.groups){
        if(id)assert.ok(die.material.digitMasks[id])
      }
      if(theme.id==='starfield'){
        const rect={left:0,top:0,width:390,height:660}
        const stamp=faceStamp(die,sides,value,camera,rect,rect)
        assert.ok(Number.isFinite(stamp.x)&&Number.isFinite(stamp.y))
        if(sides===20)assert.ok(stamp.dieCenter)
      }
    }
  }
})

test('Star lights remain inside every face and matching liquid dice can splash independently',async()=>{
  const box=await setup()
  syncDice(box,[...types,20].map(sides=>({sides})),gold)
  await refreshMaterials(box,materialById('starfield'))
  for(const {geometry,material} of box.diceList){
    const {planes}=facePlanes(geometry)
    const points=material.uniforms.starPoints.value
    assert.ok(points.length>=4)
    for(let j=0;j<points.length;j+=4){
      for(const p of planes)assert.ok(p.x*points[j]+p.y*points[j+1]+p.z*points[j+2]<p.w)
    }
  }
  await refreshMaterials(box,materialById('liquid-magic'))
  const [a,b]=box.diceList.filter(die=>die.notation.type==='d20')
  assert.equal(a.material,b.material)
  for(const [die,slope] of [[a,.6],[b,-.3],[a,.6]]){
    die.userData.potion={phase:7,foam:.4,slope}
    die.material.onBeforeRender(null,null,null,die.geometry,die)
    assert.equal(die.material.uniforms.liquid.value.y,slope)
    assert.equal(die.material.uniformsNeedUpdate,true)
  }
})

test('Shared glowing finishes and their pools bind the current die on both render paths',async()=>{
  const box=await setup()
  syncDice(box,[{sides:20},{sides:20}],gold)
  for(const layered of [true,false]){
    box.renderer.capabilities.isWebGL2=layered
    for(const id of ['stormglass','molten-core','electronics','necromancy','black-hole','sunburst','radioactive','cloud','rainbow','tron','druid','opal','holographic-foil','ooze','noxious','hell']){
      await refreshMaterials(box,materialById(id))
      const [a,b]=box.diceList
      assert.equal(a.material===b.material,layered)
      assert.equal(a.getObjectByName('core-light').material,b.getObjectByName('core-light').material)
      for(const [die,i] of [[a,1],[b,2],[a,1]]){
        die.userData.radiance={phase:i,power:.25*i,strike:8*i,spill:.78*i}
        const pool=die.getObjectByName('core-light')
        pool.material.onBeforeRender(null,null,null,pool.geometry,pool)
        assert.equal(pool.material.uniforms.spill.value,.78*i)
        assert.equal(!!pool.material.defines.RAINBOW,id==='rainbow')
        if(id==='rainbow')assert.equal(pool.material.uniforms.phase.value,i)
        const mats=layered?[die.material]:die.material
        for(const mat of mats){
          mat.onBeforeRender(null,null,null,die.geometry,die)
          assert.equal(mat.defines.RADIANCE,1)
          assert.deepEqual(mat.uniforms.glowState.value.toArray(),[i,.25*i,8*i])
          assert.equal(mat.uniformsNeedUpdate,true)
        }
      }
    }
  }
})

test('A single instanced light mesh tracks changing finishes, held dice and empty trays',async()=>{
  const {createTrayLights}=await import('../dist/js/tray-lights.js')
  const box=await setup()
  box.trayLights=createTrayLights(box.scene)
  const mesh=box.scene.getObjectByName('tray-lights')
  const {centerSize,energy}=mesh.geometry.attributes
  assert.equal(mesh.material.depthWrite,false)
  assert.equal(mesh.visible,false)
  const dice=generate({20:32}).dice
  syncDice(box,dice,gold)
  let i=0
  for(const die of box.diceList){
    die.position.set(i,2*i,31-i)
    die.userData.radiance={phase:i,spill:.5+i/64}
    i++
  }
  for(const id of ['cloud','druid','rainbow','brewer','leopard','opal','tron',
    'stained-glass','carbon-fiber','holographic-foil','petrified-wood','sandstone','ooze','noxious','celtic','hammered-metal','hell','wicker','cardboard','silk','candy','spectral','soul-trap','porcelain','jade','turquoise','lava','neon-light','amber','obsidian','coral','granite','polished-marble','plastic-blue']){
    const theme=materialById(id)
    await refreshMaterials(box,theme)
    box.trayLights.update(box.diceList,theme)
    assert.ok(box.diceList.every(d=>!d.getObjectByName('core-light')))
    assert.equal(mesh.visible,!!theme.light)
    assert.equal(mesh.geometry.instanceCount,theme.light?32:0)
    if(!theme.light)continue
    assert.equal(!!mesh.material.defines.RAINBOW,id==='rainbow')
    for(let j=0;j<32;j++){
      const k=31-j
      assert.equal(centerSize.getX(j),k)
      assert.equal(centerSize.getY(j),2*k)
      assert.equal(centerSize.getZ(j),31-k)
      assert.equal(energy.getX(j),.5+k/64)
      assert.equal(energy.getY(j),id==='rainbow'?k:0)
    }
  }
  // Establish a fixed baseline after changing themes. The idle update
  // should only upload brightness when a die's light changes.
  const theme=materialById('tron')
  await refreshMaterials(box,theme)
  box.trayLights.update(box.diceList,theme)
  const positions=centerSize.version,brightness=energy.version
  box.trayLights.update(box.diceList,theme,false)
  assert.equal(energy.version,brightness)
  box.diceList[0].userData.radiance.spill=.125
  box.trayLights.update(box.diceList,theme,false)
  assert.equal(energy.version,brightness+1)
  assert.equal(energy.getX(31),.125)
  assert.equal(centerSize.version,positions)
  box.diceList[0].position.z=999
  box.trayLights.update(box.diceList,theme)
  assert.equal(mesh.geometry.instanceCount,31)
  assert.equal(centerSize.getX(30),1)
  syncDice(box,dice.slice(0,1),theme)
  box.trayLights.update(box.diceList,theme)
  assert.equal(mesh.visible,false)
  box.diceList[0].position.z=0
  box.trayLights.update(box.diceList,theme)
  assert.equal(mesh.geometry.instanceCount,1)
  syncDice(box,[],theme)
  box.trayLights.update(box.diceList,theme)
  assert.equal(mesh.visible,false)
  assert.equal(box.scene.children.filter(c=>c.name==='tray-lights').length,1)
})
