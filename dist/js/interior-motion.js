import {responds,settles,launch,land,advanceResponse} from './finish-motion.js?v=72d40320b98d'
import {DICE_MATERIALS} from './dice-materials.js?v=a6eb25fea03b'
import {createRadiance,advanceRadiance,energize} from './radiance.js?v=f19bb6ef5403'

export const isLiquid=id=>id==='liquid-magic'||id==='brewer'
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

// One deadline per tray. Rest on the last full-quality frame with no
// polling. Rolls, new layouts, theme changes and uncovering the tray wake it.
export function interiorMotion(box,reduced,redraw,picker){
  let theme,active=false,previous,timer,frame,idleDelay=0,until=0,backoff=0
  let mobile=false,dense=false,starTime=0
  const touch=globalThis.matchMedia?.('(pointer: coarse)')
  const covered=()=>document.hidden||!picker.hidden||!!document.querySelector('dialog[open]')
  function cancel(){
    if(timer!==undefined)clearTimeout(timer)
    if(frame!==undefined)cancelAnimationFrame(frame)
    timer=frame=undefined
  }
  function wake(){
    cancel()
    const canvas=box.renderer?.domElement
    mobile=touch?.matches||Math.min(canvas?.clientWidth,canvas?.clientHeight)<=600
    dense=box.diceList.length>10
    const duration=mobile?(dense?5000:8000):(dense?8000:15000)
    until=performance.now()+duration
    previous=undefined
    idleDelay=backoff=0
  }
  function schedule(){
    if(!idleDelay||timer!==undefined||frame!==undefined||active||reduced.matches||covered())return
    const start=performance.now()
    if(start>=until)return
    const delay=Math.min(idleDelay,until-start)
    timer=setTimeout(()=>{
      timer=undefined
      if(active||reduced.matches||covered())return
      frame=requestAnimationFrame(()=>{
        frame=undefined
        // Reduce submission rate on a slow GPU or after a long task.
        const lag=performance.now()-start-delay
        backoff=Math.max(0,Math.min(450,lag>65?backoff+90:backoff-30))
        if(!active&&!covered()&&!reduced.matches)redraw()
      })
    },delay)
  }
  function sample(die,dt){
    advanceLiquid(die.userData.potion,dt,die.body)
  }
  function begin(dice){
    cancel()
    active=true
    previous=performance.now()
    if(!isLiquid(theme)){
      if(theme)for(const die of dice){
        energize(die.userData.radiance??=createRadiance(die.id),theme==='stormglass')
        if(responds(theme))launch(die,theme)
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
  function end(moving=[],result){
    if(responds(theme))moving.forEach((die,i)=>land(die,result?.dice[result.change?.mesh??i]))
    active=false
    if(theme)wake()
  }
  function update(id,busy=false){
    const next=illuminated.has(id)?id:null
    if(next!==theme){
      theme=next
      wake()
      for(const die of box.diceList){
        delete die.userData.response
        delete die.userData.potion
        delete die.userData.radiance
      }
    }
    if(!theme)return
    const now=performance.now()
    const motion=!reduced.matches&&!covered()
    const dt=previous===undefined?0:Math.max(0,(now-previous)/1000)
    previous=now
    const left=active?Infinity:until-now
    // Slow the animation clock over the final two seconds. Never leave
    // lightning frozen at peak brightness or jump ahead after sleeping.
    const fade=Math.max(0,Math.min(1,left/2000))
    const elapsed=Math.min(dt,.6)*fade
    if(motion&&theme==='starfield')starTime+=elapsed
    const reactive=responds(theme)
    let rippling=false,responding=false
    for(let i=0;i<box.diceList.length;i++){
      const die=box.diceList[i]
      if(theme==='starfield'){
        die.userData.starlight=(motion?starTime:0)+die.id*1.37
        continue
      }
      if(!isLiquid(theme)){
        const glow=die.userData.radiance??=createRadiance(die.id,i)
        advanceRadiance(glow,theme,elapsed,motion,fade)
        if(theme==='dragons-eye')glow.strike=motion?fade:0
        if(reactive&&(motion||reduced.matches)&&advanceResponse(die,theme,Math.min(dt,.6),motion,left<=0))responding=true
        continue
      }
      let s=die.userData.potion
      if(!s){
        if(!motion)continue
        s=die.userData.potion=liquidState(die.id*1.7)
        s.speed=die.id%2?7:-7
        s.foam=.85
      }else if(!motion||(!active&&(dt>3||left<=0))){
        s.slope=s.speed=s.foam=0
        s.settled=true
      }else if(!active&&!s.settled){
        advanceLiquid(s,dt)
        s.settled=s.foam<.018&&Math.abs(s.slope)+Math.abs(s.speed)*.1<.012
        if(s.settled)s.slope=s.speed=s.foam=0
      }
      if(!s.settled)rippling=true
    }
    if(!motion||!box.diceList.length||left<=0||(!responding&&settles(theme))||(!rippling&&isLiquid(theme))){
      idleDelay=0
      cancel()
      return
    }
    const base=rippling?(dense?80:mobile?48:33):(dense?225:mobile?130:110)
    idleDelay=base+backoff+(rippling?0:Math.round(130*(1-fade)))
    if(!busy&&!active)schedule()
  }
  function resume(){
    cancel()
    if(theme&&!active&&!covered()){
      wake()
      redraw()
    }
  }
  document.addEventListener('visibilitychange',resume)
  reduced.addEventListener('change',resume)
  const observer=new MutationObserver(resume)
  observer.observe(picker,{attributes:true,attributeFilter:['hidden']})
  for(const dialog of document.querySelectorAll('dialog')){
    observer.observe(dialog,{attributes:true,attributeFilter:['open']})
  }
  return {begin,end,update,schedule,wake}
}
