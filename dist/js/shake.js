// All measurements are local. Only the last gravity estimate and gesture are kept.
const axes=['x','y','z']
const norm=a=>Math.hypot(...a)
function read(a){
  if(!a||!axes.every(k=>Number.isFinite(a[k])))return null
  return axes.map(k=>a[k])
}

export function gestureDetector(){
  let baseline,previous,first,turns,lastTime,locked
  function reset(){
    baseline=previous=first=null
    turns=0
    lastTime=-Infinity
    locked=false
  }
  reset()
  function sample(event,now,angle=0){
    const linear=read(event.acceleration),gravity=read(event.accelerationIncludingGravity)
    if(!linear&&!gravity)return null
    const dt=now-lastTime
    lastTime=now
    if(dt>350)baseline=null
    // Some phones only supply gravity-inclusive samples. Track slow orientation changes.
    if(gravity){
      const alpha=1-Math.exp(-Math.max(0,dt)/220)
      baseline=baseline?baseline.map((v,i)=>v+alpha*(gravity[i]-v)):gravity
    }
    const a=linear||gravity.map((v,i)=>v-baseline[i])
    const magnitude=norm(a)
    if(previous&&now-previous.time>430){
      previous=null
      turns=0
      locked=false
    }
    if(magnitude<10.5)return {valid:true}
    const unit=a.map(v=>v/magnitude)
    const peak={time:now,unit}
    if(!previous||(!locked&&now-first>650)){
      previous=peak
      turns=0
      first=now
      return {valid:true}
    }
    const elapsed=now-previous.time
    // Only count distinct impulses pointed in opposite directions.
    if(elapsed<55||unit.reduce((sum,v,i)=>sum+v*previous.unit[i],0)>-.38)return {valid:true}
    previous=peak
    if(++turns<2)return {valid:true}
    const radians=angle*Math.PI/180,c=Math.cos(radians),s=Math.sin(radians)
    const [x,y,z]=unit
    const push={x:-(x*c-y*s),y:-(x*s+y*c),z,strength:Math.min(1.45,Math.max(.85,magnitude/17))}
    const start=!locked
    locked=true
    return {valid:true,push,start}
  }
  return {reset,sample}
}

export function setupShake({button,notice,canRoll,roll,nudge}){
  const Motion=window.DeviceMotionEvent
  if(!Motion||!window.isSecureContext||!(navigator.maxTouchPoints>0||matchMedia('(pointer:coarse)').matches))return
  button.hidden=false
  const detector=gestureDetector()
  let enabled=false,watchdog,toast,receiving=false,restUntil=0
  function message(text){
    clearTimeout(toast)
    notice.textContent=text
    toast=setTimeout(()=>notice.textContent='',3200)
  }
  function stop(){
    enabled=false
    receiving=false
    window.removeEventListener('devicemotion',onMotion)
    clearTimeout(watchdog)
    detector.reset()
    button.setAttribute('aria-pressed','false')
    button.title='Enable shake to roll'
  }
  function listen(){
    detector.reset()
    receiving=false
    window.addEventListener('devicemotion',onMotion,{passive:true})
    clearTimeout(watchdog)
    watchdog=setTimeout(()=>{
      if(receiving||document.hidden)return
      stop()
      message('No motion data. Check motion access or use Roll dice.')
    },4500)
  }
  function onMotion(event){
    if(!enabled||document.hidden)return
    const now=performance.now()
    const signal=detector.sample(event,now,window.screen.orientation?.angle??window.orientation??0)
    if(!signal)return
    if(!receiving){
      receiving=true
      clearTimeout(watchdog)
      message('Shake to roll is on')
    }
    if(!signal.push)return
    if(!signal.start){nudge(signal.push);return}
    if(now<restUntil||!canRoll())return
    notice.textContent=''
    restUntil=now+1500
    roll(signal.push).finally(()=>{restUntil=Math.max(restUntil,performance.now()+550)})
  }
  button.onclick=async()=>{
    if(enabled){stop();message('Shake to roll is off');return}
    button.disabled=true
    try{
      if(typeof Motion.requestPermission==='function'&&await Motion.requestPermission()!=='granted'){
        message('Motion access denied. You can still tap Roll dice.')
        return
      }
      enabled=true
      button.setAttribute('aria-pressed','true')
      button.title='Turn off shake to roll'
      message('Checking motion access…')
      listen()
    }catch{
      stop()
      message('Motion access unavailable. You can still tap Roll dice.')
    }finally{button.disabled=false}
  }
  document.addEventListener('visibilitychange',()=>{
    if(!enabled)return
    if(document.hidden){
      window.removeEventListener('devicemotion',onMotion)
      clearTimeout(watchdog)
      detector.reset()
    }else listen()
  })
}
