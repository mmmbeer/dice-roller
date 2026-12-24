import {test} from 'node:test'
import assert from 'node:assert/strict'
import {count,generate,notation,types} from '../dist/js/roll.js'
import {DICE_MATERIALS,openingMaterial} from '../dist/js/dice-materials.js'
import {existsSync} from 'node:fs'
test('Every theme preview is present',()=>{
 assert.equal(DICE_MATERIALS.length,75)
 for(const m of DICE_MATERIALS)if(m.previewAsset)assert.ok(existsSync('dist/assets/dice/textures/'+m.previewAsset))
})
test('Counts and notation',()=>{
 assert.equal(notation({6:3,20:2}),'3d6 + 2d20')
 assert.deepEqual([-2,0,31.7,1e4,NaN].map(count),[0,0,31,9999,0])
})
test('All dice represented and total equals sum',()=>{
 const result=generate(Object.fromEntries(types.map(s=>[s,9999])))
 assert.equal(result.size,69993)
 assert.equal(result.dice.length,32)
 assert.equal(result.total,result.groups.flatMap(g=>g.values).reduce((a,b)=>a+b,0))
 for(const g of result.groups)assert.ok(g.values.every(n=>n>=1&&n<=g.sides))
})
test('Percentile pairs and double zero',()=>{
 for(let i=0;i<300;i++){
  const r=generate({100:16})
  r.groups[0].values.forEach((v,j)=>assert.equal((r.dice[j*2].value%100+r.dice[j*2+1].value%10)||100,v))
 }
})
import {trays,resolveTray} from '../dist/js/trays.js'
test('Each dice finish matches a tray and can be overridden independently',()=>{
 assert.equal(new Set(trays.map(t=>t.id)).size,DICE_MATERIALS.length)
 for(const material of DICE_MATERIALS){
   assert.equal(resolveTray('match',material.id).id,material.id)
   for(const tray of trays)assert.equal(resolveTray(tray.id,material.id),tray)
 }
 for(const t of trays){
   if(t.texture)assert.ok(existsSync('dist/assets/dice/textures/'+t.texture+'.webp'))
   if(t.pattern!=='plain')assert.ok(existsSync('dist/'+t.pattern+'.svg'))
 }
})

test('Every visit can start with any other finish and its matching tray',()=>{
  const ids=DICE_MATERIALS.map(m=>m.id)
  for(const previous of [undefined,'obsolete',...ids]){
    const choices=ids.filter(id=>id!==previous)
    const picked=choices.map((_,index)=>openingMaterial(previous,()=>(index+.5)/choices.length).id)
    assert.deepEqual(picked,choices)
    for(const id of picked)assert.equal(resolveTray('match',id).id,id)
  }
})
