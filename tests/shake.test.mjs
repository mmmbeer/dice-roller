import test from 'node:test'
import assert from 'node:assert/strict'
import {gestureDetector} from '../dist/js/shake.js'
import {impulse,contain,buttonImpulse} from '../dist/js/throw-physics.js'
const event=(x,y=0,z=0)=>({acceleration:{x,y,z}})
test('Noise, ordinary handling and single impacts do not start a roll',()=>{
  const d=gestureDetector()
  assert.equal(d.sample({acceleration:{x:null,y:null,z:null}},0),null)
  for(let i=0;i<120;i++)assert.ok(!d.sample(event(Math.sin(i)*4,3,3),i*16).push)
  for(const [time,x] of [[2000,22],[2110,-18],[2600,24],[2700,18],[2800,19]])assert.ok(!d.sample(event(x),time).push)
})
test('Two reversals start one roll, sustained motion adds pushes and quiet rearms',()=>{
  const {sample}=gestureDetector()
  const shake=t=>[14,-16,17,-17,16,-17,14].map((a,i)=>sample(event(a),t+i*90))
  for(const run of [shake(0),shake(1200)]){
    assert.equal(run.filter(s=>s.start).length,1)
    assert.equal(run[2].start,true)
    assert.equal(run.filter(s=>s.push).length,5)
  }
})
test('Gravity fallback detects shakes while rejecting a slow turn',()=>{
  const {sample}=gestureDetector()
  const g=(x,z,t)=>sample({accelerationIncludingGravity:{x,y:0,z}},t)
  for(let i=0;i<80;i++)assert.ok(!g(9.8*Math.sin(i/50),9.8*Math.cos(i/50),i*20).push)
  g(0,9.8,2200)
  const hits=[18,-18,18].map((a,i)=>g(a,9.8,2250+i*90))
  assert.equal(hits[2].start,true)
})
test('Landscape orientation maps the impulse into the tray',()=>{
  const {sample}=gestureDetector()
  const s=[18,-18,18].map((a,i)=>sample(event(a),100*i,90)).at(-1)
  assert.ok(Math.abs(s.push.x)<1e-6&&s.push.y<0)
})
test('Launch and reflection preserve inward motion on all four walls',()=>{
  const bounds={x:270,y:480}
  for(const axis of ['x','y'])for(const sign of [-1,1]){
    const push={x:0,y:0,z:0,strength:1,[axis]:sign}
    const {velocity}=impulse(push,bounds,()=>.5)
    assert.ok(velocity[axis]*sign>1000&&velocity.z>0)
    const body={position:{x:0,y:0,z:150,[axis]:sign*bounds[axis]},velocity}
    contain(body,60,bounds,2700)
    assert.ok(body.position[axis]*sign<bounds[axis]-60)
    assert.ok(body.velocity[axis]*sign<0)
    const reflected=body.velocity[axis]
    contain(body,60,bounds,2700)
    assert.equal(reflected,body.velocity[axis])
  }
})
import {contributions} from '../dist/js/tally.js'
import {generate} from '../dist/js/roll.js'
test('The two percentile meshes light up together and add one value',()=>{
  const r=generate({4:1,10:2,100:2},false,sides=>sides)
  const parts=contributions(r)
  assert.deepEqual(parts.map(e=>[e.offset,e.count,e.total]),[[0,1,4],[1,1,14],[2,1,24],[3,2,124],[5,2,224]])
})
test('Large rolls add the unrendered remainder exactly once',()=>{
  const r=generate({6:31,100:200})
  const parts=contributions(r)
  assert.equal(parts.length,r.shown+1)
  assert.equal(parts.at(-1).count,0)
  assert.equal(parts.reduce((n,p)=>n+p.value,0),r.total)
})
test('6d6 has six different directions with minimum lateral speed and spin',()=>{
  for(const bounds of [{x:217,y:380},{x:655,y:226}]){
    for(let trial=0;trial<200;trial++){
      const base=trial*Math.PI/100
      const angles=new Set()
      for(let i=0;i<6;i++){
        const {velocity:v,angle:w}=buttonImpulse({x:0,y:0},bounds,i,6,base)
        assert.ok(Math.hypot(v.x,v.y)>=1349)
        assert.ok(v.z>=610&&v.z<=820)
        assert.ok(Math.hypot(w.x,w.y)>=19.99)
        angles.add(Math.atan2(v.y,v.x))
      }
      assert.equal(angles.size,6)
    }
  }
})
test('A die near a wall launches inward',()=>{
 const {velocity:v}=buttonImpulse({x:198,y:-200},{x:220,y:240},0,1,-Math.PI/4,()=>.5)
 assert.ok(v.x<0&&v.y>0)
})
