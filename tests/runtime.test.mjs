import test from 'node:test'
import assert from 'node:assert/strict'
import {readdirSync,readFileSync} from 'node:fs'
import {DiceBox,THREE} from '../dist/vendor/dice-runtime.js'
import {diceTheme,materialById} from '../dist/js/dice-materials.js'
import {prepareBodies,syncDice,refreshMaterials} from '../dist/js/dice-pool.js'
import {reuseWalls} from '../dist/js/tray-layout.js'
import {faceStamp} from '../dist/js/face-light.js'
import {drawNatural} from '../dist/js/naturals.js'
import {faceUp,landingFace,settleDice,groupTargets} from '../dist/js/dice-landing.js'
import {guideTumble} from '../dist/js/tumble.js'
import {simulateThrow} from '../dist/js/throw-physics.js'
import {generate,types} from '../dist/js/roll.js'
import {createDiceParticleSystem} from '../dist/js/dice-particles.js'

globalThis.HTMLImageElement=class {}
globalThis.document={
  querySelector:()=>({clientWidth:980,clientHeight:650}),
  createElement:()=>{
    const canvas={}
    const context=new Proxy({canvas,getImageData:()=>({data:[]}),measureText:()=>({width:100}),createRadialGradient:()=>({addColorStop(){}})},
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
      const {face,depth}=landingFace(mesh,die,0)
      mesh.body.position.z=depth
      const guide=guideTumble(mesh.body,face,depth)
      mesh.body.angularVelocity.set(23,-14,6)
      for(let i=1;i<=120;i++){
        if(i===100)mesh.body.quaternion.set(0,1,0,0)
        guide.advance(i/120,1/120)
        mesh.quaternion.copy(mesh.body.quaternion)
        if(i>=90)assert.ok(guide.finished)
        if(guide.finished)assertVisible(mesh,die)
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
  let stableFrames=0
  const flight=simulateThrow(box,bounds,signal,()=>{
    const locked=meshes.every((mesh,i)=>mesh.quaternion.angleTo(faces[i].face)<1e-5)
    stableFrames=locked?stableFrames+1:0
    if(count>=142)check()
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
  assert.ok(stableFrames>=4,'Faces must be stable before the tally')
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


test('A high throw retains spin until the die approaches the tray',async()=>{
  const box=await makeBox()
  const die={sides:8,value:3}
  syncDice(box,[die],theme)
  const mesh=box.diceList[0],body=mesh.body
  const {face,depth}=landingFace(mesh,die,0)
  const guide=guideTumble(body,face,depth)
  body.position.z=depth+180
  body.velocity.set(780,0,-500)
  body.angularVelocity.set(20,-5,8)
  for(let i=1;i<=72;i++)guide.advance(i/120,1/120)
  assert.equal(guide.finished,false)
  assert.equal(body.angularVelocity.x,20)
  body.position.z=depth+45
  guide.advance(.61,1/120)
  body.position.z=depth+55
  body.velocity.z=430
  body.angularVelocity.set(17,6,4)
  guide.advance(.66,1/120)
  assert.equal(body.angularVelocity.x,17)
  body.velocity.z=-440
  for(let i=82;i<=192;i++)guide.advance(i/120,1/120)
  assert.ok(guide.finished)
  mesh.quaternion.copy(body.quaternion)
  assertVisible(mesh,die)
})

test('Stronger throws take longer to brake and reach the result with very little spin',async()=>{
  const box=await makeBox()
  const die={sides:20,value:17}
  syncDice(box,[die],theme)
  const mesh=box.diceList[0],body=mesh.body
  const {face,depth}=landingFace(mesh,die,0)
  function duration(speed){
    const guide=guideTumble(body,face,depth)
    body.position.z=depth+15
    body.quaternion.set(0,0,0,1)
    body.velocity.set(speed*40,0,-200)
    body.angularVelocity.set(speed,-5,8)
    for(let i=1;i<=150;i++){
      const lastSpeed=body.angularVelocity.length()
      guide.advance(i/120,1/120)
      if(guide.finished){
        assert.ok(lastSpeed<.5,'Final angular speed was '+lastSpeed)
        assert.equal(body.angularVelocity.length(),0)
        return i
      }
    }
    assert.fail('Die did not settle')
  }
  assert.ok(duration(36)>duration(10)+8)
})

test('Natural effects follow the projected d20 outline independently of its top face',async t=>{
  const box=await makeBox()
  syncDice(box,generate({20:2},false,()=>20).dice,theme)
  t.after(()=>delete globalThis.devicePixelRatio)
  const stage={left:7.25,top:104.5}
  for(const [width,height,dpr] of [[980,500,1],[354,385.5,2],[560,260,1.25]]){
    globalThis.devicePixelRatio=dpr
    const rect={left:stage.left+18,top:stage.top+46,width,height}
    const camera=new THREE.PerspectiveCamera(20,width/height,1,5000)
    camera.position.z=Math.max(450,height)/(2*Math.tan(Math.PI/18))
    camera.updateMatrixWorld()
    for(const [i,value] of [1,20].entries()){
      const die=box.diceList[i]
      for(const edge of [-1,0,1]){
        die.position.set(edge*(width/2-85),edge*50,0)
        faceUp(die,20,value,edge*.17)
        const face=faceStamp(die,20,value,camera,rect,stage)
        const verts=die.geometry.attributes.position
        const xs=[],ys=[]
        for(let j=0;j<verts.count;j++){
          const p=new THREE.Vector3().fromBufferAttribute(verts,j)
          p.applyQuaternion(die.quaternion).add(die.position).project(camera)
          xs.push(18+(1+p.x)*width/2)
          ys.push(46+(1-p.y)*height/2)
        }
        const mid=a=>(Math.min(...a)+Math.max(...a))/2
        const moves=[]
        const ctx=new Proxy({
          translate:(x,y)=>moves.push([x,y]),measureText:()=>({width:120}),
          createRadialGradient:()=>({addColorStop(){}}),createLinearGradient:()=>({addColorStop(){}})
        },{get:(o,k)=>o[k]??(()=>{})})
        drawNatural(ctx,{natural:value,faces:[face],source:face,label:true},.45,'#fff',width+36,height+150)
        assert.ok(Math.hypot(moves[0][0]-mid(xs),moves[0][1]-mid(ys))<1e-6)
        assert.equal(moves.at(-1)[0],0,'caption stays horizontally centered')
      }
    }
  }
})

test('A 120 Hz phone drains particles at 30 draws per second or less without extending their life',async t=>{
  const box=await makeBox()
  syncDice(box,generate({20:1}).dice,theme)
  box.renderer={capabilities:{isWebGL2:true}}
  const particles=createDiceParticleSystem(box)
  let frame,draws=0
  globalThis.matchMedia=()=>({matches:true})
  globalThis.requestAnimationFrame=fn=>{frame=fn;return 1}
  globalThis.cancelAnimationFrame=()=>{frame=null}
  t.after(()=>{
    particles.destroy()
    delete globalThis.requestAnimationFrame
    delete globalThis.cancelAnimationFrame
    delete globalThis.matchMedia
  })
  particles.begin('comet',1)
  let now=performance.now()
  for(let i=0;i<12;i++)particles.tick(now+=20)
  assert.ok(particles.system.getCount()>0)
  particles.finish(()=>draws++)
  for(let i=0;frame&&i<120;i++){
    const next=frame
    frame=null
    next(now+=1000/120)
  }
  assert.ok(draws>0&&draws<=30)
  assert.equal(particles.system,null)
  assert.equal(frame,null)
})

import {launch,advanceResponse,land} from '../dist/js/finish-motion.js'
for(const id of ['quicksilver','phoenix','ooze'])test(id+' responds to actual tray collisions and detaches from a reused body',async()=>{
  const box=await makeBox()
  syncDice(box,[{sides:20}],materialById(id))
  const [die]=box.diceList
  die.body.position.set(0,0,165)
  die.body.velocity.set(80,0,-400)
  launch(die,id)
  const state=die.userData.response
  for(let i=0;i<60&&!state.hit;i++){
    box.world.step(1/120)
    advanceResponse(die,id,1/120,true,false)
  }
  assert.ok(state.hit>0)
  assert.ok(Math.hypot(state.x,state.y)<=1.01)
  const listener=state.listener
  land(die,{sides:20,value:10})
  assert.equal(state.listener,null)
  assert.equal(die.body.hasEventListener('collide',listener),false)
  launch(die,'dragons-eye')
  die.body.velocity.set(750,-750,0)
  advanceResponse(die,'dragons-eye',.12,true,false)
  assert.ok(state.x>0&&state.y<0)
  land(die,{sides:20,value:20})
})

test('Color and engraving maps agree on bold digits and scaled round outlines',async()=>{
  const box=await makeBox()
  for(const side of types){
    const die=box.DiceFactory.create('d'+side,box.colorData)
    const face=die.material.at(-1)
    const color=face.map.image.getContext('2d')
    const mask=face.bumpMap.image.getContext('2d')
    assert.match(color.font,/^bold /)
    assert.equal(color.font,mask.font)
    assert.equal(color.lineWidth,mask.lineWidth)
    assert.ok(color.lineWidth>=8)
    assert.equal(color.lineJoin,'round')
  }
})
