import {createRadiance,advanceRadiance,energize} from '../dist/js/radiance.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {advanceLiquid,liquidState,interiorMotion} from '../dist/js/interior-motion.js'
import {constellation,count,lightUniforms} from '../dist/js/interior-lights.js'

const body=(x,y=0,z=0,spin=0)=>({velocity:{x,y,z},angularVelocity:{y:0,z:spin}})

test('Liquid leans against launch, responds to spin and splashes on vertical impacts',()=>{
  const left=liquidState(),right=liquidState(),vertical=liquidState(),spin=liquidState()
  const launch=body(1600),copy=structuredClone(launch)
  advanceLiquid(left,.08,launch)
  advanceLiquid(right,.08,body(-1600))
  assert.ok(left.slope<-.3)
  assert.equal(right.slope,-left.slope)
  assert.deepEqual(launch,copy)
  advanceLiquid(vertical,1/120,body(0,0,850))
  assert.ok(vertical.foam>.95)
  advanceLiquid(spin,.08,body(0,0,0,24))
  assert.ok(spin.slope>.2)
})

test('The free surface oscillates, remains bounded and comes to rest across frame rates',()=>{
  const s=liquidState()
  for(let i=0;i<150;i++){
    advanceLiquid(s,1/120,body(i%2?2222:-1300,500,720,30))
    assert.ok(Math.abs(s.slope)<=.85&&s.foam<=1)
  }
  const slower={...s}
  let reversed=false
  const sign=Math.sign(s.slope)
  for(let i=0;i<360;i++){
    advanceLiquid(s,1/120)
    if(sign*s.slope<0)reversed=true
  }
  for(let i=0;i<45;i++)advanceLiquid(slower,1/15)
  assert.ok(reversed)
  assert.ok(Math.abs(s.slope)<.001&&s.foam<.01)
  assert.ok(Math.abs(s.slope-slower.slope)<1e-8)
})

test('Shared star uniforms keep the same coordinates while individual stars brighten and fade',()=>{
  const coords=constellation([])
  const mat={uniforms:{starPoints:{value:coords}}}
  const bind=time=>{
    lightUniforms.call(mat,null,null,null,null,{userData:{starlight:time}})
    return coords.slice()
  }
  const a=bind(0),b=bind(.65)
  assert.equal(a.length,4*count)
  for(let i=0;i<a.length;i++)if(i%4!==3)assert.equal(a[i],b[i])
  const change=Array.from({length:count},(_,i)=>b[4*i+3]-a[4*i+3])
  assert.ok(Math.max(...change)>.4&&Math.min(...change)<-.4)
  assert.equal(mat.uniformsNeedUpdate,true)
  assert.deepEqual(a,bind(0))
})

test('Idle frames pause behind the picker, during throws, in hidden tabs and for reduced motion',t=>{
  const pending=new Set()
  let resume,visibility
  const reduced={matches:false,addEventListener(_,fn){resume=fn}}
  const picker={hidden:true}
  const diceList=[1,2].map(id=>({id,userData:{},body:body(1300)}))
  const mock={document:{hidden:false,querySelector:()=>null,querySelectorAll:()=>[],
    addEventListener(_,fn){visibility=fn}},MutationObserver:class{observe(){}},
    setTimeout(fn){pending.add(fn);return fn},clearTimeout(fn){pending.delete(fn)}}
  for(const [key,value] of Object.entries(mock)){
    const old=globalThis[key]
    globalThis[key]=value
    t.after(()=>{if(old===undefined)delete globalThis[key];else globalThis[key]=old})
  }
  let id='starfield'
  const paint=()=>anim.update(id)
  const anim=interiorMotion({diceList},reduced,paint,picker)
  paint();paint()
  assert.equal(pending.size,1)
  picker.hidden=false
  resume()
  assert.equal(pending.size,0)
  picker.hidden=true
  resume()
  assert.equal(pending.size,1)
  document.hidden=true
  visibility()
  assert.equal(pending.size,0)
  document.hidden=false
  visibility()
  reduced.matches=true
  resume()
  assert.equal(pending.size,0)
  reduced.matches=false
  for(id of ['stormglass','molten-core','electronics','necromancy','black-hole','sunburst','radioactive','cloud','rainbow','tron','druid','opal']){
    paint()
    assert.equal(pending.size,1)
    anim.begin([diceList[0]])
    assert.equal(diceList[0].userData.radiance.boost,1)
    assert.equal(diceList[1].userData.radiance.boost,0)
    assert.equal(pending.size,0)
    anim.end()
    reduced.matches=true
    resume()
    assert.equal(pending.size,0)
    reduced.matches=false
  }
  id='liquid-magic'
  paint()
  assert.equal(diceList[0].userData.radiance,undefined)
  assert.equal(pending.size,1)
  const held={...diceList[1].userData.potion}
  const step=anim.begin([diceList[0]])
  step(diceList[0],1/120)
  paint()
  assert.deepEqual(diceList[1].userData.potion,held)
  assert.equal(pending.size,0)
  anim.end()
  anim.update(id,true)
  assert.equal(pending.size,0)
  paint()
  assert.equal(pending.size,1)
  id='gold'
  paint()
  assert.equal(pending.size,0)
  assert.equal(diceList[0].userData.potion,undefined)
})

test('Stormglass staggers strikes, changes their paths and lets the afterglow fade',()=>{
  const a=createRadiance(3,0),b=createRadiance(4,1)
  assert.ok(a.next<b.next)
  const old=a.strike
  advanceRadiance(a,'stormglass',a.next,true)
  advanceRadiance(b,'stormglass',a.age,true)
  assert.notEqual(a.strike,old)
  assert.ok(a.power>.99&&b.power<.01)
  assert.ok(a.spill>b.spill)
  const next=a.next,seed=a.strike
  energize(a,true)
  assert.equal(a.next,next)
  advanceRadiance(a,'stormglass',.4,true)
  assert.ok(a.power>.1&&a.power<.4)
  assert.equal(a.strike,seed)
  advanceRadiance(a,'stormglass',1.4,true)
  assert.ok(a.power<.02)
  advanceRadiance(a,'stormglass',next-a.age+.001,true)
  assert.notEqual(a.strike,seed)
  assert.ok(a.power>.99)
})

test('Moving dice accelerate their own glow. A reduced motion snapshot stays fixed',()=>{
  for(const id of ['stormglass','molten-core','electronics','necromancy','black-hole','sunburst','radioactive','cloud','rainbow','tron','druid','opal']){
    const held=createRadiance(8),moving=createRadiance(8)
    energize(moving,id==='stormglass')
    advanceRadiance(held,id,.2,true)
    advanceRadiance(moving,id,.2,true)
    assert.ok(moving.phase>held.phase,id)
    advanceRadiance(moving,id,.2,false)
    const snapshot={...moving}
    advanceRadiance(moving,id,3,false)
    assert.deepEqual(moving,snapshot)
    assert.equal(moving.spill,1)
  }
})
