import test from 'node:test'
import assert from 'node:assert/strict'
import {readdirSync,readFileSync} from 'node:fs'
import {DiceBox,THREE} from '../dist/vendor/dice-runtime.js'
import {diceTheme,materialById} from '../dist/js/dice-materials.js'
import {prepareBodies,syncDice,refreshMaterials} from '../dist/js/dice-pool.js'
import {reuseWalls} from '../dist/js/tray-layout.js'
import {landingFace,settleDice,groupTargets} from '../dist/js/dice-landing.js'
import {guideTumble} from '../dist/js/tumble.js'
import {simulateThrow} from '../dist/js/throw-physics.js'
import {generate,types} from '../dist/js/roll.js'
import {createDiceParticleSystem} from '../dist/js/dice-particles.js'

globalThis.HTMLImageElement=class {}
globalThis.document={
  querySelector:()=>({clientWidth:980,clientHeight:650}),
  createElement:()=>{
    const canvas={}
    const context=new Proxy({canvas,measureText:()=>({width:100}),createRadialGradient:()=>({addColorStop(){}})},
      {get:(target,key)=>target[key]||(()=>{})})
    canvas.getContext=()=>context
    return canvas
  }
}
const theme=materialById('emerald')
async function makeBox(){
  const box=new DiceBox('#diceCanvas',{baseScale:60,theme_customColorset:diceTheme(theme),sounds:false})
  await box.loadTheme({})
  box.display.containerWidth=500
  box.display.containerHeight=340
  box.camera=new THREE.PerspectiveCamera()
  box.camera.position.z=2000
  box.world.gravity.set(0,0,-3136)
  reuseWalls(box)
  box.makeWorldBox()
  return box
}

test('All scripts, including generated vendor modules, stay within 500 lines',()=>{
  for(const dir of ['dist','scripts','tests']){
    for(const file of readdirSync(dir,{recursive:true})){
      if(!/\.(?:[cm]?js|tsx?|jsx|cpp|py|sh)$/.test(file))continue
      const lines=readFileSync(dir+'/'+file,'utf8').trimEnd().split('\n').length
      assert.ok(lines<=500,file+' has '+lines+' lines')
    }
  }
})

test('Resizing reuses the five boundaries and three contact pairs',async()=>{
  const box=await makeBox()
  const floor=box.box_body.desk
  for(let i=0;i<100;i++){
    box.display.containerWidth=400+i
    box.makeWorldBox()
  }
  assert.equal(box.box_body.desk,floor)
  assert.equal(box.world.bodies.length,5)
  assert.equal(box.world.contactmaterials.length,3)
  assert.equal(box.box_body.leftWall.position.x,499*.93)
})

test('Repeat throws reuse meshes and bodies. Only removed shapes are released',async()=>{
  const box=await makeBox()
  const dice=generate({20:32}).dice
  syncDice(box,dice,theme)
  const previous=box.diceList.slice()
  let disposed=0
  for(const d of previous)d.material[0].addEventListener('dispose',()=>disposed++)
  for(let i=0;i<30;i++){
    syncDice(box,dice,theme)
    prepareBodies(box.diceList,i%2?previous[0]:null)
  }
  assert.ok(previous.every((mesh,i)=>box.diceList[i]===mesh))
  assert.equal(disposed,0)
  assert.equal(box.world.bodies.length,37)
  assert.equal(previous[1].body.type,previous[1].body.constructor.STATIC)
  prepareBodies(box.diceList)
  assert.ok(previous.every(d=>d.body.type===d.body.constructor.DYNAMIC))
  syncDice(box,generate({6:1,20:1}).dice,theme)
  assert.equal(box.diceList[1],previous[0])
  assert.equal(disposed,31)
  syncDice(box,[],theme)
  assert.equal(box.world.bodies.length,5)
  assert.equal(disposed,32)
})

test('Changing theme clears each old texture once including hidden shapes',async()=>{
  const box=await makeBox()
  syncDice(box,generate({4:1,20:3}).dice,theme)
  const maps=new Set(box.diceList.flatMap(d=>d.material.map(m=>m.map)))
  let freed=0
  for(const map of maps)map.addEventListener('dispose',()=>freed++)
  syncDice(box,generate({20:3}).dice,theme)
  await refreshMaterials(box,materialById('gold'))
  assert.equal(freed,maps.size)
  assert.ok(box.diceList.every(d=>!maps.has(d.material[0].map)))
})

// Read the actual face plane in world space independently of landingFace.
function assertVisible(mesh,{sides,value}){
  const index=sides===100?value/10:sides===10?value:value+1
  const group=mesh.geometry.groups.find(g=>g.materialIndex===index)
  const normal=new THREE.Vector3().fromBufferAttribute(mesh.geometry.attributes.normal,group.start)
  normal.normalize().applyQuaternion(mesh.quaternion)
  assert.ok(Math.abs(normal.z-(sides===4?-1:1))<1e-5,'d'+sides+' value '+value)
}

test('Every drawn face is visible before rest and remains fixed through collisions',async()=>{
  const box=await makeBox()
  for(const sides of types){
    const die={sides,value:1}
    syncDice(box,[die],theme)
    const mesh=box.diceList[0]
    for(let value=sides===100?10:1;value<=sides;value+=sides===100?10:1){
      die.value=value
      const {face}=landingFace(mesh,die,0)
      const guide=guideTumble(mesh.body,face)
      mesh.body.angularVelocity.set(23,-14,6)
      for(let i=1;i<=120;i++){
        if(i===88)mesh.body.quaternion.set(0,1,0,0)
        guide.advance(i/120,1/120)
        mesh.quaternion.copy(mesh.body.quaternion)
        if(i>=66)assertVisible(mesh,die)
      }
    }
  }
})

test('Shake reversal, percentile pairing and spacing preserve the last visible faces',async t=>{
  const box=await makeBox()
  const {dice}=generate({4:1,6:1,8:1,10:1,12:1,20:1,100:2})
  const meshes=box.diceList
  syncDice(box,dice,theme)
  meshes.forEach((d,i)=>d.position.set(146*(i%5-2),i<5?-110:110,72))
  const faces=meshes.map((d,i)=>landingFace(d,dice[i],i))
  prepareBodies(meshes)
  const bounds={x:500,y:340,cols:5,rows:2}
  let frame,now=performance.now(),count=0
  globalThis.requestAnimationFrame=fn=>{frame=fn}
  t.after(()=>delete globalThis.requestAnimationFrame)
  const signal={x:1,y:.25,z:.2,strength:1}
  const check=()=>meshes.forEach((mesh,i)=>assertVisible(mesh,dice[i]))
  const flight=simulateThrow(box,bounds,signal,()=>{
    if(count>=83)check()
  },meshes,()=>{},faces)
  function run(){
    while(frame&&count++<400){
      const next=frame
      frame=null
      next(now+=1000/60)
      if(count===45)flight.kick({...signal,x:-1})
    }
    assert.ok(count<400)
  }
  run()
  await flight.done
  assert.ok(count>=90)
  check()
  const targets=groupTargets(meshes,dice,bounds,faces)
  const spacing=settleDice(targets,check)
  run()
  await spacing
  check()
})

test('Particle updates need no independent render or animation loop during a throw',async()=>{
  const box=await makeBox()
  syncDice(box,generate({6:3}).dice,theme)
  for(const isWebGL2 of [true,false]){
    box.renderer={capabilities:{isWebGL2},extensions:{has:()=>false}}
    const particles=createDiceParticleSystem(box)
    particles.begin('comet',3)
    try{
      const points=box.scene.children.find(m=>m.isPoints)
      assert.ok(points)
      let released=0
      for(const part of [points.geometry,points.material,particles.texture]){
        part.addEventListener('dispose',()=>released++)
      }
      const start=performance.now()
      for(let step=1;step<=30;step++)particles.tick(start+step*16)
      assert.ok(particles.system.getCount()>0)
      assert.equal(particles.frame,null)
      particles.destroy()
      assert.equal(released,3)
      assert.equal(points.parent,null)
    }finally{particles.destroy()}
  }
})

test('Particle tails stop requesting frames and remove the points after the final particle',async t=>{
  const box=await makeBox()
  syncDice(box,generate({20:1}).dice,theme)
  box.renderer={capabilities:{isWebGL2:true}}
  const particles=createDiceParticleSystem(box)
  let frame,draws=0
  globalThis.requestAnimationFrame=fn=>{frame=fn}
  t.after(()=>{particles.destroy();delete globalThis.requestAnimationFrame})
  particles.begin('shimmer',1)
  let now=performance.now()
  for(let i=0;i<16;i++)particles.tick(now+=20)
  particles.finish(()=>draws++)
  while(frame&&draws<100){
    const next=frame
    frame=null
    next(now+=20)
  }
  assert.ok(draws>0&&draws<100)
  assert.equal(particles.system,null)
  assert.equal(box.scene.children.some(mesh=>mesh.isPoints),false)
})
