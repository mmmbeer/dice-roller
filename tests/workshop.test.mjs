import test from 'node:test'
import assert from 'node:assert/strict'
import {idleHarness} from '../scripts/idle-profile.mjs'
import {interiorMotion} from '../dist/js/interior-motion.js'
import {lightUniforms} from '../dist/js/interior-lights.js'
import {THREE} from '../dist/vendor/dice-runtime.js'

test('A single reroll updates the right d20 and resets its critical reaction',()=>{
  for(const id of ['dragons-eye','clockwork','frostbite','arcane-runes','mimic','blood-moon','phoenix','ooze','noxious','hell','soul-trap']){
    const run=idleHarness(interiorMotion,{id,count:2})
    try{
      const {box,motion}=run
      const [held,die]=box.diceList
      const state=die.userData.response
      assert.equal(state.critical,0)
      run.advance(16000)
      const shared={uniforms:{landingState:{value:new THREE.Vector4()},
        contactState:{value:new THREE.Vector4()},glowState:{value:new THREE.Vector3()}}}
      for(const [sides,value,expected] of [[20,20,1],[20,1,-1],[12,1,0],[20,13,0]]){
        motion.begin([die])
        assert.equal(state.critical,0)
        assert.equal(state.landed,-1)
        run.advance(90)
        run.draw()
        motion.end([die],{change:{mesh:1},dice:[{sides:20,value:1},{sides,value}]})
        run.draw()
        lightUniforms.call(shared,null,null,null,null,die)
        assert.equal(shared.uniforms.landingState.value.y,expected)
        lightUniforms.call(shared,null,null,null,null,held)
        assert.equal(shared.uniforms.landingState.value.y,0)
        assert.equal(held.userData.response.moving,false)
        run.advance(3400)
        assert.equal(state.critical,0)
      }
    }finally{run.restore()}
  }
})

test('Newly selected finishes wake after the picker closes and sleep once settled',()=>{
  for(const id of ['clockwork','sakura','frostbite','quicksilver','dragon-hoard','holographic-foil','ooze']){
    const run=idleHarness(interiorMotion,{id:'gold',count:32})
    try{
      run.cover(true)
      run.setTheme(id)
      run.advance(6000)
      assert.equal(run.stats().pending,0)
      run.cover(false)
      const state=run.box.diceList[0].userData.response
      if(id==='quicksilver')assert.ok(state.hit>0)
      const angle=state.turn
      run.advance(500)
      if(id==='clockwork')assert.ok(state.turn>angle)
      assert.ok(state.landed>0&&state.landed<1)
      run.advance(3000)
      assert.equal(run.stats().pending,0)
      run.reduce(true)
      assert.equal(state.speed,0)
      assert.equal(state.hit,0)
    }finally{run.restore()}
  }
})

test('Blood Moon shares one heartbeat with the tray and rests at baseline',()=>{
  const run=idleHarness(interiorMotion,{id:'blood-moon',count:1})
  try{
    const glow=run.box.diceList[0].userData.radiance
    run.advance(200)
    assert.ok(glow.power>.25)
    assert.equal(glow.spill,.82+.39*glow.power)
    run.advance(8100)
    assert.equal(glow.power,0)
    assert.equal(run.stats().pending,0)
    run.reduce(true)
    assert.equal(glow.power,0)
    assert.equal(run.stats().pending,0)
  }finally{run.restore()}
})

test('Moving finishes keep reduced motion still and cancel hidden frames',()=>{
  for(const id of ['ooze','noxious','hell','soul-trap','holographic-foil']){
    const run=idleHarness(interiorMotion,{id})
    try{
      run.advance(270)
      run.hide(true)
      const snapshot=run.stats()
      assert.equal(snapshot.pending,0)
      run.advance(30000)
      assert.deepEqual(run.stats(),snapshot)
      run.hide(false)
      run.reduce(true)
      const {radiance,response}=run.box.diceList[0].userData
      const phase=radiance.phase
      assert.equal(response.landed,4)
      assert.equal(response.critical,0)
      assert.equal(response.hit,0)
      run.advance(10000)
      run.draw()
      assert.equal(radiance.phase,phase)
      assert.equal(run.stats().pending,0)
    }finally{run.restore()}
  }
})
