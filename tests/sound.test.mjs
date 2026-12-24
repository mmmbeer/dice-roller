import {test} from 'node:test'
import assert from 'node:assert/strict'
import {score,createSound} from '../dist/js/sound.js'
import {cues} from '../dist/js/cues.js'
import {trays} from '../dist/js/trays.js'
import {DICE_MATERIALS} from '../dist/js/dice-materials.js'
import {contain} from '../dist/js/throw-physics.js'

function capture(dice,tray,n=6){
  const heard=[]
  let ms=0
  const fx=score(dice,tray,n,(...event)=>heard.push(event),()=>ms)
  return {...fx,heard,advance:t=>ms+=t}
}
test('All dice and tray combinations use known clips and a rising six-die count',()=>{
  for(const d of DICE_MATERIALS)for(const t of trays){
    const fx=capture(d.id,t.id)
    fx.launch()
    for(const type of ['floor','rim','dice']){
      fx.impact(type,800,-.6)
      fx.advance(100)
    }
    for(let i=0;i<6;i++){
      fx.add(i,6)
      fx.advance(235)
    }
    for(const [name,volume,rate] of fx.heard){
      assert.ok(cues[name])
      assert.ok(volume>0&&volume<=.5)
      assert.ok(rate>0&&rate<=3)
    }
    const notes=fx.heard.slice(4,10).map(e=>e[2])
    assert.equal(notes.length,6)
    assert.ok(notes.every((v,i)=>i===0||v>notes[i-1]))
  }
})
test('Collision speed and position drive level and pan. Ignore chatter and duplicate contacts',()=>{
  const fx=capture('ivory','crimson')
  fx.impact('floor',103,0)
  fx.impact('floor',200,-1)
  fx.impact('floor',1800,1)
  fx.advance(75)
  fx.impact('floor',1800,1)
  assert.deepEqual(fx.heard.map(e=>e[0]),['tap','tap'])
  assert.ok(fx.heard[1][1]>fx.heard[0][1])
  assert.ok(fx.heard[0][3]<0&&fx.heard[1][3]>0)
  fx.advance(75)
  contain({position:{x:500,y:0,z:70},velocity:{x:901,y:0}},45,{x:420,y:260},1400,fx.impact)
  assert.equal(fx.heard.at(-1)[0],'knock')
})
test('Large batches limit overlapping notes and keep the final accent',()=>{
  const fx=capture('molten-core','molten-core',32)
  for(let i=0;i<33;i++){
    fx.add(i,33)
    fx.advance(46)
  }
  assert.ok(fx.heard.length<=19)
  assert.equal(fx.heard.at(-1)[0],'fire')
})
test('Single-die toss has its own sample and one tally',()=>{
  const fx=capture('frost-crystal','frost-crystal',1)
  fx.launch()
  fx.add(0,1)
  assert.ok(['one','skip'].includes(fx.heard[0][0]))
  assert.deepEqual(fx.heard.slice(1).map(e=>e[0]),['note','ice'])
})
test('Mute stops active sound and prevents delayed effects or stale tallies',async t=>{
  const played=[],stopped=[]
  const saved=new Map()
  for(const key of ['AudioContext','document','fetch'])saved.set(key,globalThis[key])
  t.after(()=>{for(const [key,val] of saved)if(val===undefined)delete globalThis[key];else globalThis[key]=val})
  globalThis.document={hidden:false}
  globalThis.fetch=async()=>({ok:true,arrayBuffer:async()=>new ArrayBuffer(10)})
  globalThis.AudioContext=class {
    state='running'
    currentTime=1
    decodeAudioData(data){return data}
    createBufferSource(){return {connect(){},playbackRate:{},start(...args){played.push(args)},stop(){stopped.push(1)}}}
    createGain(){return {connect(){},gain:{}}}
  }
  const audio=createSound()
  audio.setEnabled(true)
  audio.unlock()
  await new Promise(resolve=>setImmediate(resolve))
  const fx=audio.begin('amber','amber',6)
  fx.impact('floor',370,.5)
  assert.equal(played.length,2)
  audio.setEnabled(false)
  assert.equal(stopped.length,2)
  fx.add(0,1)
  audio.setEnabled(true)
  fx.add(0,1)
  assert.equal(played.length,2)
})

test('A pinned tray changes the final accent and keeps the voice of the dice',()=>{
  const fx=capture('amethyst','molten-core',2)
  fx.add(0,2)
  fx.advance(235)
  fx.add(1,2)
  assert.deepEqual(fx.heard.map(e=>e[0]),['note','note','fire'])
})
test('Six coalesced frame arrivals get separate note starts before the accent',()=>{
  const fx=capture('amethyst','amethyst')
  for(let i=0;i<6;i++)fx.add(i,6)
  const starts=fx.heard.map(e=>e[4])
  assert.equal(starts.length,7)
  assert.ok(starts.every((v,i)=>i===0||v>starts[i-1]))
  assert.ok(starts.at(-1)<.41)
})

test('Idle audio suspends after the last note, resumes for the next roll and sleeps immediately when hidden',async t=>{
  t.mock.timers.enable({apis:['setTimeout']})
  const sources=[]
  let ctx
  const mock={
    document:{hidden:false},fetch:async()=>({ok:true,arrayBuffer:async()=>new ArrayBuffer(8)}),
    AudioContext:class{
      constructor(){ctx=this}
      currentTime=0
      state='running'
      async suspend(){this.state='suspended'}
      async resume(){this.state='running'}
      decodeAudioData(data){return data}
      createGain(){return {connect(){},gain:{}}}
      createBufferSource(){
        const src={connect(){},playbackRate:{},start(){sources.push(src)},stop(){}}
        return src
      }
    }
  }
  for(const [key,value] of Object.entries(mock)){
    const original=globalThis[key]
    t.after(()=>{if(original===undefined)delete globalThis[key];else globalThis[key]=original})
    globalThis[key]=value
  }
  const audio=createSound()
  audio.setEnabled(true)
  audio.unlock()
  await new Promise(resolve=>setImmediate(resolve))
  t.mock.timers.tick(900)
  assert.equal(ctx.state,'suspended')
  await new Promise(resolve=>setImmediate(resolve))
  const fx=audio.begin('amber','amber',1)
  assert.equal(ctx.state,'running')
  sources.shift().onended()
  t.mock.timers.tick(4000)
  assert.equal(ctx.state,'running')
  fx.add(0,1)
  fx.finish()
  t.mock.timers.tick(4000)
  assert.equal(ctx.state,'running')
  for(const src of sources)src.onended()
  t.mock.timers.tick(801)
  assert.equal(ctx.state,'suspended')
  await new Promise(resolve=>setImmediate(resolve))
  audio.begin('amber','amber',1)
  document.hidden=true
  audio.silence()
  assert.equal(ctx.state,'suspended')
})
