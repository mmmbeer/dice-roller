import {cues} from './cues.js?v=c7fab55456f1'

import {score} from './sound-score.js?v=893f71dda5ee'
export {score}

// Decode one small, same-origin sound bank. Never hold up a roll for audio.
export function createSound(){
  let ctx,bank,bytes,ready,resuming,enabled=false,turn=0
  const live=new Set()
  let playing=false,sleepTimer,suspending
  function suspend(){
    clearTimeout(sleepTimer)
    if(!ctx?.suspend||playing||live.size||suspending)return
    suspending=ctx.suspend().catch(()=>{}).finally(()=>{suspending=null})
  }
  function rest(){
    clearTimeout(sleepTimer)
    if(ctx?.suspend&&!playing&&!live.size)sleepTimer=setTimeout(suspend,800)
  }
  function preload(){
    return bytes??=fetch(new URL('../assets/tray.mp3',import.meta.url))
      .then(r=>{if(!r.ok)throw Error('Audio unavailable');return r.arrayBuffer()})
      .catch(()=>{bytes=null;return null})
  }
  function decode(decoder){
    if(!ready)ready=preload().then(data=>data&&decoder.decodeAudioData(data))
      .catch(()=>null).then(decoded=>{
        bank=decoded
        bytes=null
        if(!bank)ready=null
      })
  }
  function unlock(){
    const Audio=globalThis.AudioContext||globalThis.webkitAudioContext
    if(!enabled||!Audio||document.hidden)return
    try{
      ctx??=new Audio()
      if(ctx.state!=='running'||suspending)resuming=ctx.resume().catch(()=>{})
      decode(ctx)
      rest()
    }catch{}
  }
  function silence(){
    turn++
    for(const source of live)source.stop()
    live.clear()
    playing=false
    suspend()
  }
  function setEnabled(value){
    enabled=value
    if(!enabled)silence()
    else if(!ready){
      preload()
      // Decode before the first gesture without opening the speaker.
      if(globalThis.OfflineAudioContext){
        try{decode(new OfflineAudioContext(1,1,44100))}catch{}
      }
    }
  }
  function play(name,volume,rate,pan=0,delay=0){
    if(!enabled||!bank||ctx?.state!=='running'||document.hidden||live.size>=14)return
    try{
      const [offset,length]=cues[name]
      const source=ctx.createBufferSource(),gain=ctx.createGain()
      source.buffer=bank
      source.playbackRate.value=rate
      gain.gain.value=volume
      source.connect(gain)
      if(pan&&ctx.createStereoPanner){
        const panner=ctx.createStereoPanner()
        panner.pan.value=pan
        gain.connect(panner).connect(ctx.destination)
      }else gain.connect(ctx.destination)
      source.onended=()=>{if(live.delete(source))rest()}
      source.start(ctx.currentTime+delay,offset,length)
      live.add(source)
    }catch{}
  }
  function begin(dice,tray,count){
    // A roll can have long quiet gaps between impacts and the tally.
    playing=true
    clearTimeout(sleepTimer)
    unlock()
    const id=++turn,start=performance.now()
    let launched=false
    const cuesForRoll=score(dice,tray,count,(...args)=>{
      if(id===turn)play(...args)
    })
    function launch(){
      if(launched||id!==turn||!bank||ctx?.state!=='running')return
      launched=true
      cuesForRoll.launch()
    }
    launch()
    if(!launched&&ready)Promise.all([ready,resuming]).then(()=>{
      if(performance.now()-start<750)launch()
    })
    // On slow devices, decoding can finish at the first contact.
    return {
      impact(...args){
        if(performance.now()-start<750)launch()
        cuesForRoll.impact(...args)
      },
      add(...args){
        launched=true
        if(ctx?.state==='suspended'&&resuming){
          resuming.then(()=>{if(id===turn)cuesForRoll.add(...args)})
        }else cuesForRoll.add(...args)
      },
      finish(){
        if(id!==turn)return
        playing=false
        rest()
      }
    }
  }
  return {setEnabled,unlock,begin,silence}
}
