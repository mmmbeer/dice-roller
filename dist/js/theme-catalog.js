import {DICE_MATERIALS} from './dice-materials.js?v=b040e751189d'
import {trays} from './trays.js?v=f0c2fe36ed83'

const categories=[
  ['Classic','amber candy crimson ivory obsidian rose'],
  ['Gems & stone','amethyst emerald jade malachite moon-marble mother-of-pearl opal ruby sandstone sapphire tigers-eye turquoise'],
  ['Metals','bronze silver copper damascus-steel gold hammered-metal platinum quicksilver rusty-iron verdigris'],
  ['Craft & texture','ancient-bone burled-wood cardboard celtic kintsugi leather leopard petrified-wood porcelain silk stained-glass wicker'],
  ['Nature & elements','cloud druid frost-crystal frostbite molten-core ocean-depths sakura stormglass'],
  ['Cosmic','black-hole blood-moon rainbow starfield sunburst void-rift'],
  ['Magic & creatures','arcane-runes brewer dragon-hoard dragon-scale dragons-eye liquid-magic mimic phoenix runestone'],
  ['Dark arts','hell necromancy noxious ooze radioactive soul-trap spectral'],
  ['Technology','carbon-fiber clockwork electronics holographic-foil tron']
]
const normalize=text=>text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f'’]/g,'').replace(/[-&]/g,' ')
export function searchTerms(text){
  return normalize(text).split(/\s+/).filter(Boolean)
}
export function themeGroups(isTray){
  const dice=new Map(DICE_MATERIALS.map(m=>[m.id,m]))
  const items=isTray?new Map(trays.map(t=>[t.id,t])):dice
  return categories.map(([name,ids])=>({
    name,entries:ids.split(' ').map(id=>{
      const item=items.get(id),m=dice.get(id)
      const keywords=normalize([item.name,m.name,id,name,m.description].join(' '))
      return {item,keywords}
    })
  }))
}

const key='adventurers-dice.favorites.v1'
export function readFavorites(){
  try{
    const ids=JSON.parse(localStorage.getItem(key))
    if(Array.isArray(ids))return new Set(DICE_MATERIALS.filter(m=>ids.includes(m.id)).map(m=>m.id))
  }catch{}
  return new Set()
}
export function toggleFavorite(ids,id){
  if(ids.has(id))ids.delete(id)
  else ids.add(id)
  try{localStorage.setItem(key,JSON.stringify([...ids]))}catch{}
}
