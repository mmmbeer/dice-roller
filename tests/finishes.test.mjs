import test from 'node:test'
import assert from 'node:assert/strict'
import {DiceBox} from '../dist/vendor/dice-runtime.js'
import {materialById,diceTheme} from '../dist/js/dice-materials.js'
import {applyFinish,facePlanes} from '../dist/js/finishes.js'
import {types} from '../dist/js/roll.js'

// Exercise the real factory and geometry. Only the canvas drawing is stubbed.
globalThis.HTMLImageElement=class {}
globalThis.document={
  querySelector:()=>({clientWidth:1200,clientHeight:630}),
  createElement:()=>({getContext:()=>new Proxy({measureText:()=>({width:100})},{get:(t,k)=>t[k]||(()=>{})})})
}
async function factory(id){
  const box=new DiceBox('#diceCanvas',{baseScale:60,theme_customColorset:diceTheme(id),sounds:false})
  await box.loadTheme({})
  return side=>box.DiceFactory.create('d'+side,box.colorData)
}

test('Gem refraction uses only numbered planes and keeps the original tally masks',async()=>{
  for(const id of ['emerald','ruby','sapphire','amethyst']){
    const create=await factory(id)
    for(const side of types){
      const mesh=create(side)
      const original=mesh.material.slice()
      applyFinish(mesh,materialById(id))
      const {planes}=facePlanes(mesh.geometry)
      assert.equal(planes.length,side===100?10:side)
      assert.ok(planes.every(p=>p.w>0&&p.w<1))
      for(const {materialIndex:i} of mesh.geometry.groups){
        const mat=mesh.material[i]
        assert.equal(mat.defines.FACE_COUNT,planes.length)
        assert.equal(mat.uniforms.bevel.value,i?0:1)
        assert.equal(mat.transparent,true)
        assert.equal(mat.map,original[i].map)
        assert.equal(mat.bumpMap,original[i].bumpMap)
        if(i)assert.ok(mat.bumpMap?.image)
      }
    }
  }
})
test('Metals stay opaque and regular dice retain the factory material',async()=>{
  for(const id of ['gold','silver','bronze','verdigris','crimson']){
    const create=await factory('gold')
    const mesh=create(20),original=mesh.material
    applyFinish(mesh,materialById(id))
    if(id==='crimson')assert.equal(mesh.material,original)
    else {
      assert.equal(mesh.material[2].isShaderMaterial,true)
      assert.equal(mesh.material[2].transparent,false)
      assert.equal(!!mesh.material[2].defines.PATINA,id==='verdigris')
    }
  }
})
