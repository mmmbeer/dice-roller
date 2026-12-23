import {applyFinish} from './finishes.js?v=6039b1c74b1d'
import {dieControls} from './die-controls.js?v=906b99ae2eca'
import {faceStamp} from './face-light.js?v=3c785e2a521e'
import {simulateThrow,separate,singleLanding} from './throw-physics.js?v=f8c61cc746ca'
import { DiceBox, THREE } from "../vendor/dice-runtime.js";
import { diceTheme, materialById } from "./dice-materials.js?v=b8f511e7e34e";
import { createDiceParticleSystem } from "./dice-particles.js?v=36695c1c33c2";

const reduced=globalThis.matchMedia?.('(prefers-reduced-motion:reduce)')
const zAxis=new THREE.Vector3(0,0,1)
export function faceUp(die,side,value,angle){
  const normals=die.geometry.getAttribute("normal")
  const target=side===4?zAxis.clone().negate():zAxis
  // The d4 is read at its apex. Percentile faces are numbered by tens.
  const index=side===100?value/10:side===10?value:value+1
  const group=die.geometry.groups.find(g=>g.materialIndex===index)
  if(!group)throw Error('Missing face '+index+' on d'+side)
  const normal=new THREE.Vector3().fromBufferAttribute(normals,group.start).normalize()
  die.quaternion.setFromUnitVectors(normal,target)
  const pos=die.geometry.getAttribute('position'),p=new THREE.Vector3()
  if(side!==4){
    // Align the texture baseline so the top number can be read from the controls.
    const uv=die.geometry.getAttribute('uv'),i=group.start
    const edge=j=>new THREE.Vector3().fromBufferAttribute(pos,j).sub(p.fromBufferAttribute(pos,i))
    const a=edge(i+1),b=edge(i+2)
    const u=a.multiplyScalar(uv.getY(i+2)-uv.getY(i)).addScaledVector(b,uv.getY(i)-uv.getY(i+1))
    u.applyQuaternion(die.quaternion)
    const correction=({8:index%2?-127.5:-7.5,10:-6,100:-6,12:5,20:-7.5})[side]||0
    angle+=correction*Math.PI/180-Math.atan2(u.y,u.x)
  }
  die.rotateOnWorldAxis(zAxis,angle)
  let depth=0
  for(let j=0;j<pos.count;j++)depth=Math.max(depth,-p.fromBufferAttribute(pos,j).applyQuaternion(die.quaternion).z)
  die.position.z=depth
}
export function createDiceTray(container,theme,select){
  let appearance=materialById(theme),particles,active=[],rolling=false
  const box=new DiceBox("#diceCanvas",{
    assetPath:new URL("./assets/dice/",document.baseURI).href,
    framerate:1/60,sounds:false,shadows:true,theme_surface:"green-felt",
    theme_customColorset:diceTheme(appearance),theme_colorset:"custom",
    theme_texture:appearance.texture,theme_material:appearance.surface,
    gravity_multiplier:320,light_intensity:.91,baseScale:60,strength:1.7,iterationLimit:240
  })
  const controls=dieControls(container,box,select)
  let current,disabled=false
  function present(result,busy){
    current=result
    disabled=busy
    controls.draw(current,disabled)
  }
  box.resizeWorld=()=>{}
  const ready=box.initialize().then(()=>{
    particles=createDiceParticleSystem(box)
    box.renderer.setPixelRatio(Math.min(devicePixelRatio,2))
    container.dataset.renderer='webgl'
  })
  const render=()=>box.renderer.render(box.scene,box.camera)
  let work=ready
  function layout(){
    // Hidden or collapsing trays can report zero dimensions during navigation.
    const w=Math.max(1,container.clientWidth),h=Math.max(1,container.clientHeight)
    const n=active.length
    const cols=Math.min(n||1,Math.max(1,Math.round(Math.sqrt(n*w/h))))
    const rows=Math.ceil(n/cols)||1
    const scale=Math.min(w/(cols*152+50),h/(rows*152+50),Math.min(w,h)/435,1.52)
    const x=w/(2*scale),y=h/(2*scale)
    if(x!==box.display.containerWidth||y!==box.display.containerHeight||box.display.currentHeight!==h/2||box.display.currentWidth!==w/2){
      box.desk?.geometry.dispose()
      box.desk?.material.dispose()
      box.light?.shadow.dispose()
      box.setDimensions({x,y})
    }
    return {cols,rows,x,y}
  }
  function clear(){
    for(const die of box.diceList){
      for(const material of die.material)material.dispose()
      if(die.geometry!==box.DiceFactory.geometries[die.notation.type])die.geometry.dispose()
    }
    box.clearDice()
  }
  function arrange(){
    clear()
    const {cols,rows,x,y}=layout()
    const spread=active.length===3 && x>y*1.15 && x>232
    const spots=spread?[[-158,48],[142,22],[-6,-81]]:null
    active.forEach(({sides,value},i)=>{
      const type='d'+sides
      const die=spawn(type,{x:0,y:0,z:70})
      const row=Math.floor(i/cols),width=Math.min(cols,active.length-row*cols)
      const [px,py]=spots?.[i]||[(i%cols-(width-1)/2)*146,((rows-1)/2-row)*142]
      die.position.set(px,py,0)
      faceUp(die,sides,value,[.31,-.25,.12,-.45][i%4])
    })
    render()
    controls.draw(current,disabled)
  }
  async function show(dice){
    active=dice

    await work
    if(!rolling)arrange()
  }
  async function setAppearance(id){
    work=work.then(async()=>{
      appearance=materialById(id)
      box.theme_customColorset=diceTheme(appearance)
      box.theme_texture=appearance.texture
      box.theme_material=appearance.surface
      const oldMaterials=new Set(box.diceList.flatMap(d=>d.material))
      box.DiceFactory.materials_cache={}
      await box.loadTheme({colorset:"custom",texture:appearance.texture,material:appearance.surface})
      for(const die of box.diceList){
        const newDie=box.DiceFactory.create(die.notation.type,box.colorData)
        die.material=newDie.material
        applyFinish(die,appearance)
      }
      for(const m of oldMaterials){m.map?.dispose();m.bumpMap?.dispose();m.dispose()}
      render()
    })
    return work
  }
  let motion=null
  const stage=container.parentElement
  function switchArea(full){
    // Preserve the projected location of each die as the controls fade away or return.
    const before=container.getBoundingClientRect()
    const positions=box.diceList.map(d=>{
      const point=d.position.clone().project(box.camera)
      return {x:before.left+(1+point.x)*before.width/2,y:before.top+(1-point.y)*before.height/2}
    })
    stage.classList.toggle('shaking',full)
    if(!full)container.style.top=matchMedia('(max-height:610px)').matches?'46px':'100px'
    const bounds=layout()
    const rect=container.getBoundingClientRect()
    box.diceList.forEach((d,i)=>{
      const factor=1-d.position.z/box.camera.position.z
      d.position.x=((positions[i].x-rect.left)*2/rect.width-1)*bounds.x*factor
      d.position.y=(1-(positions[i].y-rect.top)*2/rect.height)*bounds.y*factor
    })
    return bounds
  }
  function spawn(type,pos){
    box.spawnDice({type,pos,axis:{x:0,y:1,z:0,a:0},angle:{x:0,y:0,z:0},velocity:{x:0,y:0,z:0}})
    const die=box.diceList.at(-1)
    applyFinish(die,appearance)
    die.body.sleepTimeLimit=.35
    return die
  }
  async function toss(dice,push,impact){
    const bounds=push?switchArea(true):layout()
    const poses=box.diceList.map(d=>({type:d.notation.type,pos:d.position.clone(),rotation:d.quaternion.clone()}))
    clear()
    for(const {sides} of dice){
      const type='d'+sides
      const index=poses.findIndex(p=>p.type===type)
      const pose=index<0?null:poses.splice(index,1)[0]
      const pos=pose?.pos||{x:0,y:0,z:70}
      const die=spawn(type,pos)
      if(pose)die.body.quaternion.copy(pose.rotation)
      die.position.copy(pos)
      die.quaternion.copy(die.body.quaternion)
    }
    particles?.begin(appearance.effect,dice.length)
    const flight=simulateThrow(box,bounds,push,render,box.diceList,impact)
    if(push)motion=flight
    try{await flight.done}finally{
      motion=null
      if(push)switchArea(false)
    }
  }
  async function settleDice(targets){
    const start=performance.now()
    await new Promise(resolve=>{
      function settle(now){
        const fraction=Math.min(1,Math.max(0,now-start)/260)
        for(const {d,from,to,origin,target} of targets){
          d.quaternion.slerpQuaternions(from,to,1-(1-fraction)**3)
          d.position.lerpVectors(origin,target,1-(1-fraction)**3)
        }
        render()
        if(fraction<1)requestAnimationFrame(settle)
        else resolve()
      }
      requestAnimationFrame(settle)
    })
  }
  async function rollOne(dice,index,flick,impact){
    await work
    active=dice
    rolling=true
    const die=box.diceList[index],{sides,value}=dice[index]
    const start=die.position.clone()
    const held=box.diceList.filter(d=>d!==die)
    const {x,y}=layout()
    try{
      // Physics bodies can still have their pre-alignment poses after the last roll.
      // Synchronize them before switching all the other dice to static colliders.
      for(const d of box.diceList){
        const body=d.body
        body.position.copy(d.position)
        body.quaternion.copy(d.quaternion)
        body.velocity.setZero()
        body.angularVelocity.setZero()
        body.type=d===die?body.constructor.DYNAMIC:body.constructor.STATIC
        body.updateMassProperties()
        body.aabbNeedsUpdate=true
        if(d===die)body.wakeUp()
        else body.sleep()
      }
      if(!reduced.matches){
        particles?.begin(appearance.effect,1,[die])
        await simulateThrow(box,{x,y},flick,render,[die],impact).done
      }
      const from=die.quaternion.clone(),origin=die.position.clone()
      faceUp(die,sides,value,.17*Math.sin(index*3.9+2))
      const to=die.quaternion.clone(),target=die.position.clone()
      const landing=current.change.digit?start:singleLanding(target,start,held.map(d=>d.position),{x,y})
      target.x=landing.x
      target.y=landing.y
      if(reduced.matches){render();return}
      await settleDice([{d:die,from,to,origin,target}])
      const stamp=faceStamp(die,sides,value,box.camera,container.getBoundingClientRect(),stage.getBoundingClientRect())
      return {faces:[stamp],material:appearance}
    }finally{particles?.finish();rolling=false}
  }
  async function roll(dice,push,impact){
    await work
    active=dice

    if(reduced.matches){
      container.style.top=matchMedia('(max-height:610px)').matches?'46px':'100px'
      arrange()
      return
    }
    rolling=true
    try{
      await toss(dice,push,impact)
      // Use the same result order for the physical dice, face lights and tally.
      const {x,y,cols,rows}=layout()
      if(box.diceList.length!==dice.length){
        arrange()
      }else{
        const groupPairs=dice.filter(d=>d.sides===10).length>1&&dice.some(d=>d.sides===100)
        const targets=box.diceList.map((d,i)=>{
          const from=d.quaternion.clone(),origin=d.position.clone()
          faceUp(d,dice[i].sides,dice[i].value,.17*Math.sin(i*3.9+2))
          const to=d.quaternion.clone()
          d.quaternion.copy(from)
          const target=d.position.clone()
          target.x=THREE.MathUtils.clamp(target.x,-x+77,x-77)
          target.y=THREE.MathUtils.clamp(target.y,-y+77,y-77)
          return {d,from,to,origin,target}
        })
        // Avoid piling dice on the same edge when the roll controls return.
        if(groupPairs||!separate(targets,x,y)){
          targets.forEach(({target},i)=>{
            const row=Math.floor(i/cols)
            target.x=(i%cols-(Math.min(cols,dice.length-row*cols)-1)/2)*146
            target.y=((rows-1)/2-row)*142
          })
        }
        await settleDice(targets)
      }
      try{
        const rect=container.getBoundingClientRect(),area=stage.getBoundingClientRect()
        const meshes=box.diceList
        const faces=dice.map((d,i)=>faceStamp(meshes[i],d.sides,d.value,box.camera,rect,area))
        return {faces,material:appearance}
      }catch(error){console.warn('Face lighting unavailable',error)}
    }finally{stage.classList.remove('shaking');particles?.finish();rolling=false}
  }
  new ResizeObserver(()=>{
    if(!box.initialized||rolling||!container.clientWidth||!container.clientHeight)return

    arrange()
  }).observe(container)
  return {show,setAppearance,roll,rollOne,present,held:controls.held,focus:controls.focus,nudge:push=>motion?.kick(push)}
}
