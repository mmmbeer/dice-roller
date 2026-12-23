import {DICE_MATERIALS} from './dice-materials.js?v=e6e8b53e4749'
import {createRadiance,advanceRadiance,energize} from './radiance.js?v=86cd90927367'

const illuminated=new Set(DICE_MATERIALS.filter(m=>m.light).map(m=>m.id))

// A damped free surface. Acceleration pushes the liquid against the opposite
// wall, spin drags the surface and a bounce ejects drops. Never change a body.
const clamp=(v,limit)=>Math.min(limit,Math.max(-limit,v))
export function liquidState(seed=0){
  return {slope:0,speed:0,foam:0,phase:seed,vx:0,vy:0,vz:0,spin:0}
}

export function advanceLiquid(s,dt,body){
  if(body){
    const {x,y,z}=body.velocity
    const spin=body.angularVelocity.z+.42*body.angularVelocity.y
    const dx=x-s.vx,dy=y-s.vy,dz=z-s.vz
    s.speed=clamp(s.speed-dx*.007+(spin-s.spin)*.25,13)
    const impact=Math.max(Math.abs(dx),Math.abs(dy),Math.abs(dz))
    s.foam=Math.min(1,s.foam+Math.max(0,impact-35)/780)
    s.vx=x;s.vy=y;s.vz=z;s.spin=spin
  }
  // Integrate at most one physics step at once, including on slow displays.
  while(dt>0){
    const step=Math.min(dt,1/120)
    s.speed+=(-109*s.slope-5.7*s.speed)*step
    s.slope=clamp(s.slope+step*s.speed,.85)
    s.foam*=Math.exp(-1.65*step)
    s.phase+=step*(1+.45*s.foam)
    dt-=step
  }
}

// One scheduler per tray. During a throw or particle tail, reuse those frames.
// Resting lights update at low frequency without redrawing the shadow map.
export function interiorMotion(box,reduced,redraw,picker){
  let theme,active=false,previous=0,timer,frame,idleDelay=0
  const covered=()=>document.hidden||!picker.hidden||!!document.querySelector('dialog[open]')
  function cancel(){
    if(timer!==undefined)clearTimeout(timer)
    if(frame!==undefined)cancelAnimationFrame(frame)
    timer=frame=undefined
  }
  function schedule(){
    if(!idleDelay||timer!==undefined||frame!==undefined||covered()||reduced.matches)return
    const started=performance.now()
    timer=setTimeout(()=>{
      timer=undefined
      frame=requestAnimationFrame(()=>{
        frame=undefined
        // Back off when a slow GPU or long task has delayed the previous frame.
        if(theme!=='liquid-magic'){
          const lag=performance.now()-started-idleDelay
          idleDelay=Math.max(110,Math.min(600,lag>65?idleDelay+90:idleDelay-30))
        }
        if(!active&&!covered()&&!reduced.matches)redraw()
      })
    },idleDelay)
  }
  function sample(die,dt){
    advanceLiquid(die.userData.potion,dt,die.body)
  }
  function begin(dice){
    cancel()
    active=true
    if(theme!=='liquid-magic'){
      for(const die of dice){
        if(die.userData.radiance)energize(die.userData.radiance,theme==='stormglass')
      }
      return
    }
    for(const die of dice){
      const s=die.userData.potion??=liquidState(die.id*1.7)
      s.vx=s.vy=s.vz=s.spin=0
      s.settled=false
    }
    return sample
  }
  function end(){
    active=false
    previous=performance.now()
  }
  function update(id,busy=false){
    const next=illuminated.has(id)?id:null
    if(next!==theme){
      cancel()
      theme=next
      idleDelay=previous=0
      for(const die of box.diceList){
        delete die.userData.potion
        delete die.userData.radiance
      }
    }
    if(!theme)return
    const now=performance.now()
    const motion=!reduced.matches&&!covered()
    const dt=previous?Math.max(0,(now-previous)/1000):0
    previous=now
    let rippling=false
    for(let i=0;i<box.diceList.length;i++){
      const die=box.diceList[i]
      if(theme==='starfield'){
        die.userData.starlight=(motion?now*.001:0)+die.id*1.37
        continue
      }
      if(theme!=='liquid-magic'){
        const glow=die.userData.radiance??=createRadiance(die.id,i)
        advanceRadiance(glow,theme,Math.min(dt,.6),motion)
        continue
      }
      let s=die.userData.potion
      if(!s){
        if(!motion)continue
        s=die.userData.potion=liquidState(die.id*1.7)
        s.speed=die.id%2?7:-7
        s.foam=.85
      }else if(!motion||(!active&&dt>3)){
        s.slope=s.speed=s.foam=0
        s.settled=true
      }else if(!active&&!s.settled){
        advanceLiquid(s,dt)
        s.settled=s.foam<.018&&Math.abs(s.slope)+Math.abs(s.speed)*.1<.012
        if(s.settled)s.slope=s.speed=s.foam=0
      }
      if(!s.settled)rippling=true
    }
    if(!motion||!box.diceList.length||(!rippling&&theme==='liquid-magic')){
      idleDelay=0
      cancel()
      return
    }
    idleDelay=rippling?33:Math.max(idleDelay,box.diceList.length>10?225:110)
    if(!busy&&!active)schedule()
  }
  function resume(){
    cancel()
    previous=0
    if(theme&&!active&&!covered())redraw()
  }
  document.addEventListener('visibilitychange',resume)
  reduced.addEventListener('change',resume)
  const observer=new MutationObserver(resume)
  observer.observe(picker,{attributes:true,attributeFilter:['hidden']})
  for(const dialog of document.querySelectorAll('dialog')){
    observer.observe(dialog,{attributes:true,attributeFilter:['open']})
  }
  return {begin,end,update,schedule}
}
