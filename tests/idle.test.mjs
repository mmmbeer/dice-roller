import test from 'node:test'
import assert from 'node:assert/strict'
import {idleHarness} from '../scripts/idle-profile.mjs'
import {interiorMotion,isLiquid} from '../dist/js/interior-motion.js'
import {DICE_MATERIALS} from '../dist/js/dice-materials.js'

test('Every finish sleeps without outstanding callbacks at phone, dense and desktop sizes',()=>{
  for(const {id,light} of DICE_MATERIALS){
    for(const [count,width,height,seconds] of [[3,390,660,8],[32,390,660,5],[3,1280,800,15]]){
      const run=idleHarness(interiorMotion,{id,count,width,height})
      try{
        run.advance(seconds*1000+50)
        const snapshot=run.stats()
        assert.equal(snapshot.pending,0,id)
        assert.equal(snapshot.redraws>0,!!light,id)
        assert.ok(snapshot.redraws<=seconds*(isLiquid(id)?31:10))
        if(id==='stormglass')for(const die of run.box.diceList)assert.ok(die.userData.radiance.power<.01)
        run.advance(300000)
        assert.deepEqual(run.stats(),snapshot)
      }finally{run.restore()}
    }
  }
})

test('A fresh roll wakes a sleeping tray and the particle tail has exclusive use of frames',()=>{
  const run=idleHarness(interiorMotion,{id:'molten-core',hz:120})
  try{
    run.advance(60000)
    const {motion,box}=run
    const first=box.diceList[0].userData.radiance
    const phase=first.phase
    motion.begin([box.diceList[0]])
    motion.update('molten-core',true)
    assert.ok(Math.abs(first.phase-phase)<.001)
    assert.equal(first.boost,1)
    run.advance(90)
    motion.update('molten-core',true)
    assert.ok(first.phase>phase)
    motion.end()
    motion.update('molten-core',true)
    assert.equal(run.stats().pending,0)
    run.draw()
    assert.equal(run.stats().pending,1)
    run.advance(12000)
    assert.equal(run.stats().pending,0)
    motion.wake()
    run.draw()
    assert.equal(run.stats().pending,1)
    run.setTheme('gold')
    assert.equal(run.stats().pending,0)
  }finally{run.restore()}
})

test('Hidden, reduced motion, covered and empty trays cancel even a queued frame',()=>{
  const run=idleHarness(interiorMotion,{lag:95})
  try{
    for(const state of ['cover','hide','reduce']){
      run.advance(134)
      run[state](true)
      const paused=run.stats()
      assert.equal(paused.pending,0)
      run.advance(60000)
      assert.deepEqual(run.stats(),paused)
      run[state](false)
      assert.equal(run.stats().pending,1)
    }
    run.advance(12000)
    assert.ok(run.stats().redraws<35)
    assert.equal(run.stats().pending,0)
    run.box.diceList.length=0
    run.motion.wake()
    run.draw()
    assert.equal(run.stats().pending,0)
  }finally{run.restore()}
})

test('Only a rerolled Brewer’s die sloshes and both return to idle',()=>{
  const run=idleHarness(interiorMotion,{id:'brewer',count:2})
  try{
    run.advance(10000)
    const [moving,held]=run.box.diceList
    const still={...held.userData.potion}
    const sample=run.motion.begin([moving])
    moving.body={velocity:{x:1350,y:0,z:720},angularVelocity:{y:0,z:0}}
    sample(moving,1/60)
    run.draw()
    assert.ok(moving.userData.potion.slope<0)
    assert.ok(moving.userData.potion.foam>.5)
    assert.deepEqual(held.userData.potion,still)
    run.motion.end()
    run.draw()
    run.advance(10000)
    assert.equal(moving.userData.potion.foam,0)
    assert.equal(moving.userData.potion.slope,0)
    assert.equal(run.stats().pending,0)
  }finally{run.restore()}
})
