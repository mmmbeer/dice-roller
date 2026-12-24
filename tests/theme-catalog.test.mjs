import test from 'node:test'
import assert from 'node:assert/strict'
import {DICE_MATERIALS,diceTheme} from '../dist/js/dice-materials.js'
import {themeGroups,searchTerms,readFavorites,toggleFavorite} from '../dist/js/theme-catalog.js'
import {trays} from '../dist/js/trays.js'

test('Every finish and tray is available exactly once in the picker',()=>{
  for(const isTray of [true,false]){
    const groups=themeGroups(isTray)
    assert.equal(groups.length,10)
    const ids=groups.flatMap(g=>g.entries.map(e=>e.item.id))
    assert.deepEqual(ids.sort(),(isTray?trays:DICE_MATERIALS).map(m=>m.id).sort())
    assert.equal(new Set(ids).size,ids.length)
  }
})

test('Search handles names, punctuation, descriptions and matching trays',()=>{
  function results(query,tray=false){
    const terms=searchTerms(query)
    return themeGroups(tray).flatMap(g=>g.entries)
      .filter(e=>terms.every(t=>e.keywords.includes(t))).map(e=>e.item.name)
  }
  assert.deepEqual(results("DRAGON'S EYE"),['Dragon’s Eye'])
  assert.deepEqual(results('  trap  soul '),['Soul Trap'])
  assert.deepEqual(results('brass gears'),['Clockwork'])
  assert.deepEqual(results('blue-green gemstone'),['Turquoise'])
  assert.deepEqual(results('clockwork',true),['Watchmaker'])
  assert.ok(results('gems').includes('Jade'))
  assert.deepEqual(results('nonexistent'),[])
})

test('Favorites persist by id and ignore missing finishes and invalid data',t=>{
  let value='["clockwork","clockwork","missing"]'
  globalThis.localStorage={getItem:()=>value,setItem:(_,text)=>{value=text}}
  t.after(()=>delete globalThis.localStorage)
  const saved=readFavorites()
  assert.deepEqual([...saved],['clockwork'])
  toggleFavorite(saved,'turquoise')
  toggleFavorite(saved,'clockwork')
  assert.deepEqual([...readFavorites()],['turquoise'])
  value='invalid'
  assert.equal(readFavorites().size,0)
  delete globalThis.localStorage
  toggleFavorite(saved,'jade')
  assert.ok(saved.has('jade'))
  assert.equal(readFavorites().size,0)
})

function luminance(hex){
  const [r,g,b]=hex.slice(1).match(/../g).map(v=>{
    const c=parseInt(v,16)/255
    return c<=.04045?c/12.92:((c+.055)/1.055)**2.4
  })
  return .2126*r+.7152*g+.0722*b
}
function contrast(a,b){
  const [x,y]=[luminance(a),luminance(b)].sort((a,b)=>a-b)
  return (y+.05)/(x+.05)
}

test('Printed digits have contrasting keylines and solid dice have readable base colors',()=>{
  for(const m of DICE_MATERIALS){
    const {foreground,outline,background}=diceTheme(m)
    assert.ok(contrast(foreground,outline)>=12,m.name)
    if(m.kind==='solid')assert.ok(contrast(foreground,background)>=4.5,m.name)
  }
})

test('Plastic dice use plain factory colors with matching mats',()=>{
  const group=themeGroups(false).find(g=>g.name==='Plastic')
  const colors=new Set()
  for(const {item:m} of group.entries){
    assert.equal(m.kind,'solid')
    assert.equal(m.surface,'plastic')
    assert.equal(m.texture,'none')
    assert.equal(m.effect,null)
    assert.equal(trays.find(t=>t.id===m.id).pattern,'plain')
    colors.add(m.color)
  }
  assert.equal(colors.size,16)
})

test('Original gemstone and volcanic glass IDs still resolve in favorites',()=>{
  const gems=themeGroups(false).find(g=>g.name==='Gems & stone')
  const byId=id=>gems.entries.find(e=>e.item.id===id).item
  assert.equal(byId('amber').kind,'gem')
  assert.equal(byId('obsidian').kind,'special')
  assert.equal(byId('obsidian').surface,'glass')
})
