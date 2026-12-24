import test from 'node:test'
import assert from 'node:assert/strict'
import {DiceBox} from '../dist/vendor/dice-runtime.js'
import {DICE_MATERIALS,materialById,diceTheme} from '../dist/js/dice-materials.js'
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
  for(const id of ['amber','emerald','ruby','sapphire','amethyst']){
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

test('Polished metals follow the edges of every die and preserve the numbered masks',async()=>{
  for(const id of ['gold','copper','platinum','rusty-iron']){
    const theme=materialById(id)
    assert.equal(theme.id,id)
    assert.equal(diceTheme(theme).material,'metal')
    const create=await factory(id)
    for(const side of types){
      const mesh=create(side)
      const original=mesh.material
      applyFinish(mesh,theme)
      for(const {materialIndex:i} of mesh.geometry.groups){
        const mat=mesh.material[i]
        assert.equal(mat.transparent,false)
        assert.equal(mat.defines.POLISHED,1)
        assert.equal(!!mat.defines.RUST,id==='rusty-iron')
        assert.equal(mat.defines.FACE_COUNT,side===100?10:side)
        assert.equal(mat.uniforms.planes.value.length,mat.defines.FACE_COUNT)
        assert.equal(mat.uniforms.bevel.value,i?0:1)
        assert.equal(mat.uniforms.labelMap.value,original[i].bumpMap||original[i].map)
        assert.equal(mat.uniforms.faceMap.value,original[i].map)
      }
    }
  }
})

test('Lit cores keep clean labels, cast one pool per die and release it on theme change',async()=>{
  const plain=await factory('crimson')
  for(const id of ['molten-core','stormglass','starfield']){
    const theme=materialById(id),create=await factory(id)
    // Baked surface textures would contaminate the factory digit mask.
    assert.equal(diceTheme(theme).texture,'none')
    for(const side of types){
      const mesh=create(side)
      const original=mesh.material
      applyFinish(mesh,theme)
      const pool=mesh.getObjectByName('core-light')
      assert.equal(pool.parent,mesh)
      assert.equal(pool.material.depthWrite,false)
      assert.ok(pool.scale.x>mesh.geometry.boundingSphere.radius)
      for(const {materialIndex:i} of mesh.geometry.groups){
        const mat=mesh.material[i]
        assert.equal(mat.defines.CORE,1)
        assert.equal(mat.defines.FACE_COUNT,side===100?10:side)
        assert.equal(mat.transparent,id!=='molten-core')
        assert.equal(!!mat.defines.STARFIELD,id==='starfield')
        assert.equal(!!mat.defines.STORM,id==='stormglass')
        assert.equal(mat.uniforms.bevel.value,i?0:1)
        if(i)assert.equal(mat.uniforms.labelMap.value.image,original[i].bumpMap.image)
      }
      mesh.material=create(side).material
      applyFinish(mesh,theme)
      assert.equal(mesh.children.filter(child=>child.name==='core-light').length,1)
      assert.equal(mesh.getObjectByName('core-light').material,pool.material)
      mesh.material=plain(side).material
      applyFinish(mesh,materialById('crimson'))
      assert.equal(mesh.getObjectByName('core-light'),undefined)
    }
  }
})

test('Special finishes keep their engravings and light settings on every shape',async()=>{
  for(const {id} of DICE_MATERIALS.filter(m=>m.kind==='special')){
    const m=materialById(id)
    assert.equal(m.id,id)
    assert.equal(m.kind,'special')
    const create=await factory(id)
    for(const side of types){
      const mesh=create(side),original=mesh.material
      applyFinish(mesh,m)
      assert.equal(!!mesh.getObjectByName('core-light'),!['obsidian','coral','granite','polished-marble','leather','leopard','kintsugi','damascus-steel','mother-of-pearl','malachite','tigers-eye','stained-glass','carbon-fiber','petrified-wood','sandstone','celtic','hammered-metal','wicker','cardboard','silk','candy','porcelain','jade','turquoise'].includes(id))
      for(const {materialIndex:i} of mesh.geometry.groups){
        const mat=mesh.material[i]
        assert.equal(mat.defines.SPECIAL,1)
        assert.equal(mat.defines[id.toUpperCase().replaceAll('-','_')],1)
        assert.equal(mat.defines.FACE_COUNT,side===100?10:side)
        assert.equal(mat.transparent,['necromancy','liquid-magic','cloud','brewer','dragons-eye','frostbite','sakura','phoenix','ocean-depths','dragon-hoard','stained-glass','ooze','noxious','spectral','soul-trap','jade'].includes(id))
        assert.equal(mat.uniforms.bevel.value,i?0:1)
        if(i)assert.equal(mat.uniforms.labelMap.value.image,original[i].bumpMap.image)
      }
    }
  }
})
