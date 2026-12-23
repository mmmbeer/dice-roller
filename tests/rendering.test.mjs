import test from 'node:test'
import assert from 'node:assert/strict'
import {DiceBox} from '../dist/vendor/dice-runtime.js'
import {diceTheme} from '../dist/js/dice-materials.js'
import {types} from '../dist/js/roll.js'
import {groupSurfaces} from '../dist/js/dice-pool.js'
import {motionResolution} from '../dist/js/motion-resolution.js'
import {settleDice} from '../dist/js/dice-landing.js'

globalThis.HTMLImageElement=class {}
globalThis.document={
  querySelector:()=>({clientWidth:390,clientHeight:660}),
  createElement:()=>({getContext:()=>new Proxy({measureText:()=>({width:100})},{get:(t,k)=>t[k]||(()=>{})})})
}

function assignments(geometry){
  const indices=[]
  for(const {start,count,materialIndex} of geometry.groups){
    assert.equal(start,indices.length)
    for(let i=0;i<count;i++)indices.push(materialIndex)
  }
  assert.equal(indices.length,geometry.attributes.position.count)
  return indices
}

test('Grouping preserves all vertex labels, UVs and geometry for every shape',async()=>{
  const box=new DiceBox('#diceCanvas',{baseScale:60,theme_customColorset:diceTheme('emerald'),sounds:false})
  await box.loadTheme({})
  for(const side of types){
    const {geometry}=box.DiceFactory.create('d'+side,box.colorData)
    const before=assignments(geometry)
    const uv=geometry.attributes.uv.array.slice()
    const positions=geometry.attributes.position.array.slice()
    const shape=geometry.cannon_shape
    groupSurfaces(geometry)
    assert.deepEqual(assignments(geometry),before)
    assert.deepEqual(geometry.attributes.position.array,positions)
    assert.deepEqual(geometry.attributes.uv.array,uv)
    assert.equal(geometry.cannon_shape,shape)
    assert.equal(geometry.groups.length,(side===100?10:side)+1)
    const groups=geometry.groups
    groupSurfaces(geometry)
    assert.equal(geometry.groups,groups)
  }
})

test('Disjoint ranges and changes in face material keep separate draw calls',()=>{
  const g={groups:[0,3,12,15].map((start,i)=>({start,count:3,materialIndex:i===3?2:1}))}
  groupSurfaces(g)
  assert.deepEqual(g.groups.map(r=>[r.start,r.count,r.materialIndex]),[[0,6,1],[12,3,1],[15,3,2]])
})

function samples(full,times){
  const changes=[]
  const motion=motionResolution({getPixelRatio:()=>full,setPixelRatio:ratio=>changes.push(ratio)})
  for(const time of times)motion.sample(time)
  return {motion,changes}
}

test('Normal frames, isolated stalls and background gaps keep the full resolution',()=>{
  for(const times of [[0,16,32,48,64],[0,200,217,234,300,360,377],[0,70,140,3000,3070,3140]]){
    const {motion,changes}=samples(2,times)
    motion.restore()
    assert.deepEqual(changes,[])
  }
  assert.deepEqual(samples(1,[0,80,160,240,320]).changes,[])
})

test('A sustained slowdown lowers resolution once and restores the original ratio once',()=>{
  for(const [full,dt,expected] of [[2,40,1.5],[2,75,1],[1.25,40,1]]){
    const {motion,changes}=samples(full,[0,dt,2*dt,3*dt,4*dt,5*dt,6*dt])
    assert.deepEqual(changes,[expected])
    motion.restore()
    motion.restore()
    assert.deepEqual(changes,[expected,full])
  }
})

test('Spacing marks the final draw for a full-resolution repaint',async t=>{
  let callback
  globalThis.requestAnimationFrame=fn=>{callback=fn}
  t.after(()=>delete globalThis.requestAnimationFrame)
  const draws=[]
  const target={origin:{distanceToSquared:()=>5},target:{},d:{position:{lerpVectors(){}}}}
  const now=performance.now()
  const done=settleDice([target],(time,final)=>draws.push(final))
  callback(now+10)
  callback(now+400)
  assert.ok(await done)
  assert.deepEqual(draws,[false,true])
  target.origin.distanceToSquared=()=>0
  assert.equal(settleDice([target],()=>assert.fail('Nothing moved')),false)
})
