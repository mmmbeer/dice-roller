import {applyFinish} from './finishes.js?v=236a454794fc'
import {diceTheme} from './dice-materials.js?v=b8f511e7e34e'

// Dice Box emits a group per triangle. Combine only adjacent ranges that
// already use the same material. Leave vertex order, UVs and face IDs intact.
const grouped=new WeakSet()
export function groupSurfaces(geometry){
  if(grouped.has(geometry))return
  const surfaces=[]
  for(const range of geometry.groups){
    const previous=surfaces.at(-1)
    if(previous&&previous.materialIndex===range.materialIndex&&previous.start+previous.count===range.start){
      previous.count+=range.count
    }else surfaces.push({...range})
  }
  geometry.groups=surfaces
  grouped.add(geometry)
}

// The list stays in result order. Reuse the matching shapes even when adding
// a smaller die shifts all subsequent indices.
export function syncDice(box,dice,theme){
  if(dice.length===box.diceList.length&&dice.every(({sides},i)=>box.diceList[i].notation.type==='d'+sides))return
  const available=new Map()
  for(const mesh of box.diceList){
    const type=mesh.notation.type
    if(!available.has(type))available.set(type,[])
    available.get(type).push(mesh)
  }
  box.diceList.length=0
  for(const {sides} of dice){
    const type='d'+sides
    const previous=available.get(type)?.shift()
    if(previous){
      box.diceList.push(previous)
      continue
    }
    box.spawnDice({type,pos:{x:0,y:0,z:70},axis:{x:0,y:1,z:0,a:0},
      angle:{x:0,y:0,z:0},velocity:{x:0,y:0,z:0}})
    const die=box.diceList.at(-1)
    groupSurfaces(die.geometry)
    die.position.copy(die.body.position)
    die.body.sleepSpeedLimit=30
    die.body.sleepTimeLimit=.22
    applyFinish(die,theme)
  }
  for(const unused of available.values()){
    for(const die of unused){
      box.scene.remove(die)
      box.world.removeBody(die.body)
      for(const material of die.material)material.dispose()
      if(die.geometry!==box.DiceFactory.geometries[die.notation.type])die.geometry.dispose()
    }
  }
}

// The factory owns face textures across count changes. Free even those for
// shapes no longer on the table, once per texture, when retiring a theme.
export async function refreshMaterials(box,theme){
  const factory=box.DiceFactory
  const textures=new Set()
  for(const entry of Object.values(factory.materials_cache)){
    textures.add(entry.composite)
    textures.add(entry.bump)
  }
  box.theme_customColorset=diceTheme(theme)
  box.theme_texture=theme.texture
  box.theme_material=theme.surface
  await box.loadTheme({colorset:'custom',texture:theme.texture,material:theme.surface})
  factory.materials_cache={}
  for(const die of box.diceList){
    for(const material of die.material){
      textures.add(material.map)
      textures.add(material.bumpMap)
      material.dispose()
    }
    die.material=factory.create(die.notation.type,box.colorData).material
    applyFinish(die,theme)
  }
  for(const texture of textures)texture?.dispose()
}

// Alignment moves the visible meshes after simulation. Restore their poses
// and release any previously held bodies before a new full throw.
export function prepareBodies(meshes,selected){
  for(const mesh of meshes){
    const moving=!selected||selected===mesh
    const body=mesh.body
    body.position.copy(mesh.position)
    body.quaternion.copy(mesh.quaternion)
    body.velocity.setZero()
    body.angularVelocity.setZero()
    body.force.setZero()
    body.torque.setZero()
    body.type=moving?body.constructor.DYNAMIC:body.constructor.STATIC
    body.updateMassProperties()
    body.updateInertiaWorld(true)
    body.aabbNeedsUpdate=true
    if(moving)body.wakeUp()
    else body.sleep()
  }
}
