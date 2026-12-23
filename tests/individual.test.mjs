import test from 'node:test'
import assert from 'node:assert/strict'
import {urlCounts,generate,reroll,notation,slots} from '../dist/js/roll.js'
test('URL presets replace defaults and combine supported sides',()=>{
  assert.equal(notation(urlCounts('?d6=6').counts),'6d6')
  assert.equal(notation(urlCounts('?d4=0&d6=99&d20=2&d100=1').counts),'99d6 + 2d20 + 1d100')
  assert.equal(urlCounts('?utm_source=test').counts,null)
  assert.equal(notation(urlCounts('?d6=0').counts),'')
})
test('Invalid and repeated counts are rejected without dropping valid parameters',()=>{
  for(const input of ['100','999','-1','1e1','5.5','2foo','+4','','%20','Infinity','0x10','2&d6=3']){
    const p=urlCounts('?d6='+input+'&d8=3')
    assert.equal(p.invalid,true,input)
    assert.equal(notation(p.counts),'3d8')
  }
})
test('An individual reroll preserves every other value and original snapshot',()=>{
 const old=generate({4:1,6:6,20:1})
 const before=structuredClone(old)
 const next=reroll(old,4,sides=>sides)
 assert.deepEqual(old,before)
 assert.equal(next.groups[1].values[3],6)
 assert.equal(next.total,old.total+6-old.dice[4].value)
 assert.deepEqual(next.dice.filter((_,i)=>i!==4),before.dice.filter((_,i)=>i!==4))
 assert.throws(()=>reroll(old,8))
})
test('Preview placeholders are excluded from totals',()=>{
 let r=generate({6:6},true)
 r=reroll(r,5,()=>3)
 assert.equal(r.total,3)
 r=reroll(r,1,()=>4)
 r=reroll(r,5,()=>1)
 assert.equal(r.total,5)
})
test('Percentile tens and units may each change independently including double zero',()=>{
 let r=generate({10:1,100:2},true)
 r=reroll(r,3,()=>7)
 r=reroll(r,4,()=>3)
 assert.equal(r.total,73)
 assert.equal(r.dice[3].value,70)
 r=reroll(r,3,()=>10)
 assert.equal(r.total,3)
 r=reroll(r,4,()=>10)
 assert.equal(r.total,100)
 assert.equal(r.change.digit,'units')
 assert.deepEqual(r.groups[1].values,[null,100])
})
test('Large pools retain the hidden dice and still total correctly',()=>{
 const r=generate({6:99,100:8})
 assert.equal(slots(r).length,32)
 const next=reroll(r,31,()=>5)
 assert.equal(next.total,next.groups.flatMap(g=>g.values).reduce((x,y)=>x+y,0))
 assert.equal(next.size,107)
})
import {singleLanding} from '../dist/js/throw-physics.js'
test('A crowded landing clears the locked dice and stays in bounds',()=>{
 const held=[{x:139,y:142},{x:42,y:111},{x:80,y:-66}]
 const original=structuredClone(held)
 const target=singleLanding({x:140,y:145},{x:-120,y:-120},held,{x:220,y:230})
 assert.ok(Math.abs(target.x)<=143&&Math.abs(target.y)<=153)
 assert.ok(held.every(p=>Math.hypot(target.x-p.x,target.y-p.y)>=118))
 assert.deepEqual(held,original)
})

test('The roll count tracks logical dice across held and repeated percentile digits',()=>{
  const preview=generate({6:1,100:2},true)
  assert.equal(preview.rolled,0)
  const tens=reroll(preview,1)
  const units=reroll(tens,2)
  assert.equal(tens.rolled,1)
  assert.equal(units.rolled,1)
  assert.equal(reroll(units,0).rolled,2)
  const large=generate({4:9999,20:9999})
  assert.equal(reroll(large,0).rolled,large.size)
})
