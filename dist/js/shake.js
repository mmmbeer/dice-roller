// All measurements are local. Only the last gravity estimate and gesture are kept.
const quiet={valid:true}
function valid(a){
  return a&&Number.isFinite(a.x)&&Number.isFinite(a.y)&&Number.isFinite(a.z)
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
    const linear=event.acceleration,gravity=event.accelerationIncludingGravity
    const direct=valid(linear),hasGravity=valid(gravity)
    if(!direct&&!hasGravity)return null
    const dt=now-lastTime
    lastTime=now
    if(dt>350)baseline=null
    // The stationary path can run dozens of times per second. Keep the
    // fallback baseline in place and allocate only for a real impulse.
    if(hasGravity){
      if(!baseline)baseline={x:gravity.x,y:gravity.y,z:gravity.z}
      else{
        const alpha=1-Math.exp(-Math.max(0,dt)/220)
        baseline.x+=alpha*(gravity.x-baseline.x)
        baseline.y+=alpha*(gravity.y-baseline.y)
        baseline.z+=alpha*(gravity.z-baseline.z)
      }
    }
    const ax=direct?linear.x:gravity.x-baseline.x
    const ay=direct?linear.y:gravity.y-baseline.y
    const az=direct?linear.z:gravity.z-baseline.z
    if(previous&&now-previous.time>430){
      previous=null
      turns=0
      locked=false
    }
    const squared=ax*ax+ay*ay+az*az
    if(squared<10.5*10.5)return quiet
    const magnitude=Math.sqrt(squared)
    const unit=[ax/magnitude,ay/magnitude,az/magnitude]
    const peak={time:now,unit}
    if(!previous||(!locked&&now-first>650)){
      previous=peak
      turns=0
      first=now
      return quiet
    }
    const elapsed=now-previous.time
    // Only count distinct impulses pointed in opposite directions.
    if(elapsed<55||unit.reduce((sum,v,i)=>sum+v*previous.unit[i],0)>-.38)return quiet
    previous=peak
    if(++turns<2)return quiet
    const radians=angle*Math.PI/180,c=Math.cos(radians),s=Math.sin(radians)
    const [x,y,z]=unit
    const push={x:-(x*c-y*s),y:-(x*s+y*c),z,strength:Math.min(1.45,Math.max(.85,magnitude/17))}
    const start=!locked
    locked=true
    return {valid:true,push,start}
  }
  return {reset,sample}
}

export function setupShake({button,notice,canRoll,roll,nudge,preferred=true,remember,picker,rollButton}){
  const Motion=window.DeviceMotionEvent
  if(!Motion||!window.isSecureContext||!(navigator.maxTouchPoints>0||matchMedia('(pointer:coarse)').matches))return
  const detector=gestureDetector()
  const needsGesture=typeof Motion.requestPermission==='function'
  let enabled=preferred&&!needsGesture,askOnRoll=preferred&&needsGesture
  let listening=false,receiving=false,watchdog,toast,restUntil=0,announce=false
  button.hidden=false
  function message(text){
    clearTimeout(toast)
    notice.textContent=text
    toast=setTimeout(()=>notice.textContent='',3200)
  }
  function updateButton(){
    button.setAttribute('aria-pressed',String(enabled))
    button.title=enabled?'Turn off shake to roll':'Enable shake to roll'
  }
  function pause(){
    if(listening)window.removeEventListener('devicemotion',onMotion)
    listening=receiving=false
    clearTimeout(watchdog)
    detector.reset()
  }
  function stop(){
    enabled=askOnRoll=false
    pause()
    updateButton()
  }
  function sync(){
    if(!enabled||document.hidden||!picker.hidden||document.querySelector('dialog[open]')||
       (rollButton.disabled&&rollButton.getAttribute('aria-busy')!=='true')){
      pause()
      return
    }
    if(listening)return
    try{window.addEventListener('devicemotion',onMotion,{passive:true})}
    catch{stop();return}
    listening=true
    watchdog=setTimeout(()=>{
      if(receiving||document.hidden)return
      stop()
      if(announce)message('No motion data. Check motion access or use Roll.')
    },4500)
  }
  function onMotion(event){
    if(!listening||document.hidden)return
    const now=performance.now()
    const signal=detector.sample(event,now,window.screen.orientation?.angle??window.orientation??0)
    if(!signal)return
    if(!receiving){
      receiving=true
      clearTimeout(watchdog)
      if(announce)message('Shake to roll is on')
      announce=false
    }
    if(!signal.push)return
    if(!signal.start){nudge(signal.push);return}
    if(now<restUntil||!canRoll())return
    notice.textContent=''
    restUntil=now+1500
    roll(signal.push).finally(()=>{restUntil=Math.max(restUntil,performance.now()+550)})
  }
  async function enable(manual){
    askOnRoll=false
    button.disabled=true
    try{
      if(needsGesture&&await Motion.requestPermission()!=='granted'){
        stop()
        remember(false)
        message('Motion access denied. You can still tap Roll.')
        return
      }
      enabled=true
      announce=manual
      if(manual)remember(true)
      updateButton()
      sync()
    }catch{
      stop()
      message('Motion access unavailable. You can still tap Roll.')
    }finally{button.disabled=false}
  }
  button.onclick=()=>{
    if(!enabled)return enable(true)
    stop()
    remember(false)
    message('Shake to roll is off')
  }
  document.addEventListener('visibilitychange',sync)
  const observer=new MutationObserver(sync)
  observer.observe(picker,{attributes:true,attributeFilter:['hidden']})
  observer.observe(rollButton,{attributes:true,attributeFilter:['disabled']})
  for(const dialog of document.querySelectorAll('dialog')){
    observer.observe(dialog,{attributes:true,attributeFilter:['open']})
  }
  updateButton()
  sync()
  return {
    firstRoll(){if(askOnRoll&&!button.disabled)return enable(false)},
    ready:()=>listening&&receiving&&canRoll()
  }
}
