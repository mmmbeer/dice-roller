import test from 'node:test'
import assert from 'node:assert/strict'
import {generate,reroll} from '../dist/js/roll.js'
import {contributions,tally} from '../dist/js/tally.js'
import {timeEntries} from '../dist/js/naturals.js'
import {score} from '../dist/js/sound.js'

const outcomes=r=>contributions(r).map(e=>e.natural??null)
test('Only literal 20 and 1 faces of rolled d20s get effects',()=>{
  const faces=[1,1,1,1,1,1,19,20,20,1]
  const roll=generate({4:1,6:1,8:1,10:1,12:1,20:3,100:2},false,()=>faces.shift())
  assert.deepEqual(outcomes(roll),[null,null,null,null,null,1,null,20,null,null])
  assert.deepEqual(outcomes(generate({20:1},true)),[null])
  assert.deepEqual(outcomes(generate({10:2},false,()=>10)),[null,null])
  assert.deepEqual(outcomes(generate({6:32,20:1},false,s=>s)).slice(-1),[null])
})
test('An individual reroll skips every held natural including a previous 20',()=>{
  const r=generate({6:1,20:2},false,s=>s)
  assert.deepEqual(outcomes(reroll(r,0,()=>1)),[null,null,null])
  assert.deepEqual(outcomes(reroll(r,2,()=>1)),[null,null,1])
  assert.deepEqual(outcomes(reroll(r,1,()=>20)),[null,20,null])
})
test('Natural pauses keep ordinary results and percentile totals in order',()=>{
  for(const n of [1,2,6,12,30,99]){
    const entries=contributions(generate({20:n,100:1},false,()=>1))
    timeEntries(entries,360)
    const arrivals=entries.map(e=>e.start+e.duration)
    assert.ok(arrivals.every((a,i)=>i===0||a>arrivals[i-1]))
    assert.ok(arrivals.at(-1)<3500)
  }
  const ordinary=contributions(generate({20:1},false,()=>17))
  timeEntries(ordinary,360)
  assert.equal(ordinary[0].duration,800)
})
test('Gold chimes climb and the natural one falls without a victory bell',()=>{
  for(const value of [1,20]){
    const sounds=[]
    score('starfield','emerald',1,(...a)=>sounds.push(a)).add(0,1,value)
    const notes=sounds.filter(s=>s[0]==='note')
    assert.ok(notes.length>=3)
    assert.ok(notes.every((s,i)=>!i||s[4]>notes[i-1][4]&&(value===20?s[2]>notes[i-1][2]:s[2]<notes[i-1][2])))
    assert.equal(sounds.some(s=>s[0]==='bell'),value===20)
  }
})
test('Without animation the tally finishes immediately and plays only the active result',async()=>{
  const r=generate({20:2},false,()=>20)
  const heard=[]
  await tally(reroll(r,0,()=>1),null,null,null,(...args)=>heard.push(args))
  assert.deepEqual(heard,[[0,1,1]])
})
test('Mixed result tokens keep the right sides and one value per percentile pair',()=>{
  const values=[1,5,8,5,11,17,20,1]
  const result=generate({4:1,6:1,8:1,10:1,12:1,20:1,100:2},false,()=>values.shift())
  assert.deepEqual(contributions(result).map(e=>[e.sides,e.value]),[
    [4,1],[6,5],[8,8],[10,5],[12,11],[20,17],[100,20],[100,1]
  ])
})
test('A reroll in a large pool keeps the unrendered sum locked',()=>{
  const r=generate({20:99},false,()=>20)
  const entries=contributions(reroll(r,8,()=>1))
  assert.equal(entries.at(-1).remaining,67)
  assert.equal(entries.at(-1).value,67*20)
  assert.deepEqual(entries.filter(e=>!e.held).map(e=>e.offset),[8])
})
