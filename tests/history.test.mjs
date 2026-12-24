import test from 'node:test'
import assert from 'node:assert/strict'
import {generate,reroll,types} from '../dist/js/roll.js'
import {summarize,matches,changeLabel,groupPage,pageSize} from '../dist/js/history-data.js'

test('Group subtotals add to the original total and ignore unrolled slots',()=>{
  const initial=generate({6:3,20:2,100:1},true)
  const first=reroll(initial,4,()=>20)
  const second=reroll(first,0,()=>1)
  const entry=summarize(second,2)
  assert.deepEqual(entry.groups.map(g=>[g.rolled,g.subtotal]),[[1,1],[1,20],[0,0]])
  assert.equal(entry.groups.reduce((sum,g)=>sum+g.subtotal,0),second.total)
  assert.deepEqual(groupPage(entry.groups[1],second.change).items,
    [{index:1,value:20,critical:false,changed:false}])
  assert.deepEqual(groupPage(entry.groups[2],second.change).items,[])
  assert.equal(matches(entry,'rerolls'),false)
  assert.equal(matches(entry,'ones'),false)
  assert.equal(matches(entry,'twenties'),false)
  assert.equal(matches(summarize(first,1),'twenties'),true)
  assert.equal(changeLabel(first.change),'Rolled d20 #2 · 20')
})

test('Rerolls only count fresh natural results and retain the previous roll',()=>{
  const values=[1,20,20]
  const first=generate({20:3},false,()=>values.shift())
  const second=reroll(first,2,()=>1)
  const third=reroll(second,0,()=>1)
  const a=summarize(first,1),b=summarize(second,2)
  assert.deepEqual([a.twenties,a.ones,b.twenties,b.ones],[2,1,0,1])
  assert.equal(matches(a,'rerolls'),false)
  assert.equal(matches(b,'rerolls'),true)
  assert.equal(changeLabel(second.change),'Rerolled d20 #3 · 20 → 1 (−19)')
  assert.match(changeLabel(third.change),/no change/)
  assert.deepEqual(groupPage(b.groups[0],second.change).items.map(i=>i.critical),[false,false,true])
})

test('A percentile pair is one result with the correct changed digit and delta',()=>{
  const first=generate({100:1},false,()=>90)
  const next=reroll(first,0,()=>10)
  const unit=reroll(next,1,()=>3)
  assert.equal(changeLabel(next.change),'Rerolled d100 #1 tens · 90 → 100 (+10)')
  assert.equal(changeLabel(unit.change),'Rerolled d100 #1 units · 100 → 3 (−97)')
  assert.equal(summarize(next,2).groups[0].subtotal,100)
  assert.equal(groupPage(summarize(unit,3).groups[0],unit.change).items.length,1)
})

test('Even maximum pools include every result, with a bounded first render',()=>{
  const result=generate(Object.fromEntries(types.map(n=>[n,9999])),false,n=>n)
  const entry=summarize(result,1)
  assert.equal(entry.twenties,9999)
  assert.equal(entry.groups.reduce((sum,g)=>sum+g.subtotal,0),result.total)
  for(const group of entry.groups){
    const first=groupPage(group)
    assert.equal(first.items.length,pageSize)
    assert.equal(groupPage(group,null,first.pages-1).items.at(-1).index,9998)
  }
  const later=reroll(result,31,()=>1)
  const page=groupPage(summarize(later,2).groups[0],later.change)
  assert.equal(page.start,24)
  assert.equal(page.items.find(i=>i.changed).index,31)
  assert.equal(groupPage(entry.groups[0],null,0).items.some(i=>i.changed),false)
})
