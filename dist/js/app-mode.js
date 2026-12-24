const $=id=>document.getElementById(id)

function setupFullscreen(showHelp){
  const button=$('fullscreen')
  const root=document.documentElement
  const small=matchMedia('(max-width: 842px), (pointer: coarse)')
  const launchedFull=matchMedia('(display-mode: fullscreen)')
  const active=()=>document.fullscreenElement||document.webkitFullscreenElement
  const enter=root.requestFullscreen||root.webkitRequestFullscreen
  const exit=document.exitFullscreen||document.webkitExitFullscreen
  const available=enter&&exit&&(document.fullscreenEnabled??document.webkitFullscreenEnabled??true)
  function update(){
    const inPage=!!active()
    button.hidden=!inPage&&(!small.matches||launchedFull.matches||!available)
    const label=inPage?'Exit fullscreen':'Enter fullscreen'
    button.title=label
    button.setAttribute('aria-label',label)
    button.classList.toggle('expanded',inPage)
  }
  document.addEventListener('fullscreenchange',update)
  document.addEventListener('webkitfullscreenchange',update)
  for(const query of [small,launchedFull])query.addEventListener('change',update)
  let automatic=true
  button.onclick=async()=>{
    automatic=false
    try{
      if(active())await exit.call(document)
      else await enter.call(root,{navigationUI:'hide'})
    }catch{
      showHelp('This browser can’t switch to fullscreen here. Open the roller from your home screen to hide the browser controls.')
    }
    update()
  }
  update()
  // Call during the input event. A shake can lack transient user activation.
  // Leave the first tap eligible in that case, and respect any manual exit.
  return fromShake=>{
    if(!automatic||!available||active()||launchedFull.matches)return
    if(!matchMedia('(pointer: coarse)').matches&&!(small.matches&&navigator.maxTouchPoints>0))return
    if(fromShake&&navigator.userActivation?.isActive===false)return
    automatic=false
    return request(fromShake)
  }
  async function request(fromShake){
    try{
      await enter.call(root,{navigationUI:'hide'})
    }catch{
      if(fromShake)automatic=true
    }
    update()
  }
}

function waitForActivation(worker){
  return new Promise((resolve,reject)=>{
    function changed(){
      if(worker.state==='activated')resolve()
      else if(worker.state==='redundant')reject(Error('Offline setup interrupted'))
      else return
      worker.removeEventListener('statechange',changed)
    }
    worker.addEventListener('statechange',changed)
    changed()
  })
}

async function saveOffline(){
  const status=$('offlineState'),retry=$('retryOffline')
  if(!('serviceWorker' in navigator)||!window.isSecureContext){
    status.textContent='Offline storage is unavailable in this browser. Open the site in a regular browser window over HTTPS.'
    return
  }
  retry.hidden=true
  status.textContent='Preparing dice, trays and sounds for offline play…'
  try{
    const registration=await navigator.serviceWorker.register('/sw.js',{updateViaCache:'none'})
    const worker=registration.active||registration.installing||registration.waiting
    if(!worker)throw Error('No offline worker')
    await waitForActivation(worker)
    status.textContent='Ready offline. All dice, trays and sounds are saved on this device.'
    status.classList.add('ready')
  }catch{
    status.textContent='Offline setup didn’t finish. Check your connection and allow site storage, then try again.'
    retry.hidden=false
  }
}

export function setupAppMode(){
  const link=$('install'),dialog=$('installDialog'),launch=$('installNow'),help=$('installHelp')
  const standalone=matchMedia('(display-mode: standalone)')
  const installed=()=>standalone.matches||navigator.standalone||
    (matchMedia('(display-mode: fullscreen)').matches&&!document.fullscreenElement&&!document.webkitFullscreenElement)
  const apple=/iPhone|iPad|iPod/.test(navigator.userAgent)||
    (navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1)
  let prompt,added=false
  const menu=help.textContent
  function update(){
    link.hidden=added||installed()
    $('installTitle').textContent=link.hidden?'Offline play':'Install Adventurer’s Dice'
    launch.hidden=!prompt||link.hidden
    help.textContent=link.hidden?'You can open the roller from your device.':
      prompt?'Add the dice roller to your device and play without a connection.':
      apple?'In Safari, tap Share, then Add to Home Screen. Turn on Open as Web App if shown and tap Add.':menu
  }
  function showHelp(message){
    update()
    if(message)help.textContent=message
    dialog.showModal()
  }
  window.addEventListener('beforeinstallprompt',event=>{
    event.preventDefault()
    prompt=event
    update()
  })
  window.addEventListener('appinstalled',()=>{
    added=true
    prompt=null
    update()
  })
  standalone.addEventListener('change',update)
  launch.onclick=async()=>{
    const request=prompt
    if(!request)return
    prompt=null
    launch.hidden=true
    try{
      await request.prompt()
      const {outcome}=await request.userChoice
      if(outcome==='accepted')added=true
    }catch{/* Retain the browser menu instructions if prompting fails. */}
    update()
  }
  link.onclick=()=>showHelp()
  $('offlineDetails').onclick=()=>{
    $('guide').close()
    showHelp()
  }
  $('retryOffline').onclick=saveOffline
  update()
  const firstRoll=setupFullscreen(showHelp)
  if(document.readyState==='complete')saveOffline()
  else window.addEventListener('load',saveOffline,{once:true})
  return firstRoll
}
