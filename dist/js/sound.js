import {cues} from './cues.js?v=c7fab55456f1'

// The tray determines how hard a landing sounds. The dice supply the tally voice.
const padded=new Set(['leather','crimson','emerald','obsidian','rose','dragon-scale','ancient-bone'])
const ringing=new Set(['electronics','liquid-magic','sunburst','radioactive','frost-crystal','stormglass','moon-marble','verdigris','emerald','sapphire','ruby','amethyst','gold','copper','platinum','rusty-iron','silver','bronze'])
const voices={
  electronics:['coin',1.08,'ice'], necromancy:['note',.44,'spell'],
  'black-hole':['note',.38,'bell'], sunburst:['coin',.87,'fire'],
  'liquid-magic':['glass',.89,'spell'], leather:['knock',.79,'tap'],
  radioactive:['click',1.18,'ice'],
  ruby:['note',.7,'bell'], gold:['coin',.75,'bell'],
  copper:['coin',.68,'coin'], platinum:['coin',.99,'bell'], 'rusty-iron':['coin',.52,'knock'],
  silver:['coin',.93,'note'], bronze:['coin',.61,'knock'],
  amber:['knock',1,'coin'], crimson:['note',.65,'fire'],
  emerald:['note',.79,'coin'], sapphire:['note',.86,'ice'],
  amethyst:['note',.74,'bell'], obsidian:['note',.53,'spell'],
  ivory:['knock',1.34,'note'], rose:['note',.98,'bell'],
  'dragon-scale':['coin',.62,'fire'], starfield:['note',.92,'bell'],
  'molten-core':['knock',.71,'fire'], 'frost-crystal':['note',1.02,'ice'],
  stormglass:['glass',.72,'spell'], 'ancient-bone':['knock',1.14,'spell'],
  'burled-wood':['knock',.9,'knock'], 'moon-marble':['note',.68,'ice'],
  verdigris:['coin',.76,'coin'], runestone:['note',.55,'spell']
}
const scale=[0,2,4,7,9,12]

export function score(dice,tray,count,play,clock=()=>performance.now()){
  const soft=padded.has(tray)
  const [tone,pitch,accent]=voices[dice]||voices.amethyst
  const finish=voices[tray]?.[2]||accent
  const launch=count===1?(Math.random()<.5?'one':'skip'):soft?'soft':count>=5?'many':'few'
  let hitAt=-Infinity,noteAt=-Infinity
  return {
    launch(){
      play(launch,soft ? .32 : .42,(.94+Math.random()*.12)*(soft ? .91 : 1))
    },
    impact(kind,speed,x){
      const now=clock()
      if(speed<145||now-hitAt<58)return
      hitAt=now
      const sample=kind==='dice'?(ringing.has(dice)?'glass':'click')
        :kind==='rim'||tray==='burled-wood'?'knock'
        :soft?'tap':ringing.has(tray)?'glass':'clack'
      const gain=(.075+.23*Math.min(1,speed/1500))*(soft&&kind==='floor' ? .64 : 1)
      play(sample,gain,.86+Math.random()*.29,Math.max(-1,Math.min(1,x))*.64)
    },
    add(index,total,natural){
      const now=clock(),last=index===total-1
      // Preserve each note on ordinary rolls even when one frame lands several dice.
      // Group only very large rolls so the soundtrack never trails far behind.
      if(total>12&&!last&&now-noteAt<82)return
      noteAt=Math.max(now,Math.min(now+360,noteAt+Math.min(68,360/Math.max(1,total-1))))
      const delay=(noteAt-now)/1000
      if(natural){
        const high=natural===20
        const root=Math.max(.59,Math.min(.86,pitch))
        const notes=high?[0,4,7,12]:[0,-5,-9]
        const spacing=last?(high ? .078 : .15):.054
        notes.forEach((step,i)=>play('note',i===0 ? .26 : .18,root*2**(step/12),0,delay+i*spacing))
        if(last&&high)play('bell',.14,1,0,delay+.21)
        return
      }
      const degree=total===1?0:Math.round(index*5/(total-1))
      const rate=pitch*2**(scale[degree]/12)
      play(tone,last ? .35 : total>10 ? .16 : .235,rate,0,delay)
      if(last&&finish!==tone)play(finish,finish==='bell' ? .13 : .17,1,0,delay+.04)
    }
  }
}

// Decode one small, same-origin sound bank. Never hold up a roll for audio.
export function createSound(){
  let ctx,bank,bytes,ready,resuming,enabled=false,turn=0
  const live=new Set()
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
    if(!enabled||!Audio)return
    try{
      ctx??=new Audio()
      if(ctx.state!=='running')resuming=ctx.resume().catch(()=>{})
      decode(ctx)
    }catch{}
  }
  function silence(){
    turn++
    for(const source of live)source.stop()
    live.clear()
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
      source.onended=()=>live.delete(source)
      source.start(ctx.currentTime+delay,offset,length)
      live.add(source)
    }catch{}
  }
  function begin(dice,tray,count){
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
        cuesForRoll.add(...args)
      }
    }
  }
  return {setEnabled,unlock,begin,silence}
}
