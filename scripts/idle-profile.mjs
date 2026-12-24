// Node-only scheduler benchmark. Use the production scheduler with a virtual
// clock and count its redraw requests, excluding the initial tray layout.
import {resolve} from 'node:path'
import {pathToFileURL,fileURLToPath} from 'node:url'

export function idleHarness(factory,{id='stormglass',count=3,width=390,height=660,hz=60,lag=0}={}){
  let now=0,seq=0,theme=id,handler,redraws=0,last=0
  const pending=new Map(),listeners={}
  const picker={hidden:true}
  const reduced={matches:false,addEventListener(_,fn){listeners.reduced=fn}}
  const doc={hidden:false,querySelector:()=>null,querySelectorAll:()=>[],
    addEventListener(name,fn){listeners[name]=fn}}
  const box={renderer:{domElement:{clientWidth:width,clientHeight:height}},
    diceList:Array.from({length:count},(_,id)=>({id,userData:{}}))}
  function at(time,fn){
    pending.set(++seq,{time,fn})
    return seq
  }
  const mock={
    document:doc,performance:{now:()=>now},
    MutationObserver:class{constructor(fn){handler=fn}observe(){}},
    setTimeout:(fn,ms)=>at(now+ms,fn),clearTimeout:key=>pending.delete(key),
    requestAnimationFrame:fn=>at((Math.floor(now*hz/1000)+1)*1000/hz+lag,fn),
    cancelAnimationFrame:key=>pending.delete(key),
    matchMedia:()=>({matches:width<=600})
  }
  const saved=new Map()
  for(const [key,val] of Object.entries(mock)){
    saved.set(key,Object.getOwnPropertyDescriptor(globalThis,key))
    Object.defineProperty(globalThis,key,{value:val,configurable:true})
  }
  function restore(){
    for(const [key,descriptor] of saved){
      if(descriptor)Object.defineProperty(globalThis,key,descriptor)
      else delete globalThis[key]
    }
  }
  function advance(ms){
    const end=now+ms
    while(pending.size){
      const [key,{time,fn}]=[...pending].sort((a,b)=>a[1].time-b[1].time)[0]
      if(time>end)break
      pending.delete(key)
      now=time
      fn(now)
      if(redraws>100000)throw Error('Runaway redraws')
    }
    now=end
  }
  function draw(){
    redraws++
    last=now
    motion.update(theme)
  }
  const motion=factory(box,reduced,draw,picker)
  motion.update(theme)
  return {box,motion,advance,restore,draw,
    setTheme(id){theme=id;motion.update(theme)},
    cover(open){picker.hidden=!open;handler()},
    hide(hidden){doc.hidden=hidden;listeners.visibilitychange()},
    reduce(matches){reduced.matches=matches;listeners.reduced()},
    stats:()=>({redraws,lastMs:Math.round(last),pending:pending.size})}
}

if(resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const root=resolve(process.argv[2]||'.')
  const {interiorMotion}=await import(pathToFileURL(resolve(root,'dist/js/interior-motion.js')))
  for(const [count,width,height] of [[3,390,660],[32,390,660],[3,1280,800]]){
    for(const id of ['starfield','stormglass','molten-core','electronics','necromancy','black-hole','sunburst','radioactive','liquid-magic','gold']){
      const run=idleHarness(interiorMotion,{id,count,width,height})
      try{
        run.advance(60000)
        const first=run.stats()
        run.advance(240000)
        const {redraws,lastMs,pending}=run.stats()
        console.log(width,count,id,first.redraws,redraws,lastMs,pending)
      }finally{run.restore()}
    }
  }
}
