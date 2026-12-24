// Each finish has a matching surface, trim, and inlay. Users can also pin any surface.
const surfaces = [
  ['amber','Amber Glow','#86501e','#30170c','#f7c071','sun'],
  ['crimson','Crimson Velvet','#85293d','#300e1b','#f5bf82','rose'],
  ['sapphire','Royal Blue','#244f8f','#0c183c','#badcff','compass'],
  ['emerald','Green Felt','#19604c','#081f1b','#e5c483','knot'],
  ['amethyst','Arcane Violet','#513367','#1d122c','#e8c599','seal'],
  ['ruby','Wine Velvet','#7c1637','#2a091f','#ffd999','seal'],
  ['gold','Imperial Gold','#694422','#24130e','#ffdc8a','sun','metal'],
  ['copper','Copper Rose','#773e34','#261117','#ffb491','rose','metal'],
  ['platinum','Platinum Night','#393f5b','#101522','#e7eeff','moon','metal'],
  ['rusty-iron','Iron Forge','#493b37','#151417','#ffc696','knot','metal'],
  ['silver','Silver Mist','#435871','#161a2c','#dff3ff','compass','metal'],
  ['bronze','Antique Bronze','#70462e','#24121a','#ffc894','knot','metal'],
  ['obsidian','Black Felt','#292831','#0c0b0e','#bdb8ca','plain'],
  ['ivory','Ivory Inlay','#7a6851','#322c26','#fff1cb','rose'],
  ['rose','Rose Silk','#904663','#38162b','#ffc9bd','rose'],
  ['dragon-scale','Dragon Hide','#1e6556','#081e1c','#e4c077','knot','dragon'],
  ['starfield','Night Sky','#2d3a7b','#060922','#cfdaff','moon','astral'],
  ['molten-core','Lava Rock','#802e19','#210d14','#ffab60','sun','fire'],
  ['frost-crystal','Frozen Lake','#3d758a','#112637','#c1efff','snow','ice'],
  ['stormglass','Storm Clouds','#40577d','#141830','#b8d5ed','compass','cloudy.alt'],
  ['ancient-bone','Old Parchment','#816043','#2d1c12','#ffeecc','compass','paper'],
  ['burled-wood','Walnut','#754424','#26140a','#e5b985','plain','wood'],
  ['moon-marble','Moonstone','#575967','#1f2028','#e1e5ff','moon','marble'],
  ['verdigris','Aged Copper','#336968','#112526','#ebb992','sun','metal'],
  ['runestone','Runic Slate','#504c5c','#161420','#efdcb6','seal','speckles'],
  ['electronics','Electronics','#0b4151','#04121e','#6ceaf9','circuit'],
  ['necromancy','Necromancy','#3e2656','#0e0a1c','#8df5c7','skull','cloudy.alt'],
  ['black-hole','Black Hole','#1e1538','#050512','#efb9ff','orbit','astral'],
  ['sunburst','Sunburst','#913a15','#2b0c17','#ffe295','corona','fire'],
  ['liquid-magic','Liquid Magic','#48246e','#10143b','#8df3f5','potion','cloudy.alt'],
  ['leather','Leather','#854627','#2a120e','#edbd82','hide','paper'],
  ['radioactive','Radioactive','#36421b','#11150b','#d0ff60','hazard','metal'],
  ['cloud','High Sky','#39649c','#101e42','#d9f5ff','compass','cloudy.alt'],
  ['druid','Sacred Grove','#235534','#091d1b','#e7cf79','knot','wood'],
  ['rainbow','Fairy Ring','#4e2967','#110d2e','#f9ceff','moon','astral'],
  ['brewer','Oak Barrel','#713c1e','#21100b','#ffcf74','seal','wood'],
  ['leopard','Savanna','#6e4828','#25120e','#ffd699','hide','paper'],
  ['opal','Pearl Shell','#485476','#160f2c','#abfff3','rose','marble'],
  ['tron','Light Grid','#0b2050','#020611','#387aff','circuit'],
  ['dragons-eye','Dragon’s Lair','#552718','#180e15','#ffb939','sun','dragon'],
  ['clockwork','Watchmaker','#62401d','#160f10','#ffd481','compass','metal'],
  ['frostbite','Polar Night','#245377','#091429','#cefaff','snow','ice'],
  ['quicksilver','Mercury','#465371','#101421','#dcecff','orbit','metal'],
  ['kintsugi','Indigo Porcelain','#224282','#09173d','#ffd784','rose','paper'],
  ['sakura','Cherry Garden','#8a4262','#281329','#ffdddf','rose','cloudy.alt'],
  ['arcane-runes','Rune Circle','#41246d','#100b23','#ebc5ff','seal','speckles'],
  ['mimic','Treasure Vault','#653622','#211011','#f7b944','skull','wood'],
  ['blood-moon','Eclipse','#62091e','#0d0612','#ff5068','moon','cloudy.alt'],
  ['void-rift','Worlds Beyond','#301561','#090717','#cd87ff','orbit','astral'],
  ['phoenix','Ash and Ember','#7c3115','#260c13','#ffca64','corona','fire'],
  ['ocean-depths','Midnight Reef','#005784','#001633','#6cebe6','compass','cloudy.alt'],
  ['dragon-hoard','Dragon’s Vault','#674320','#221317','#ffd265','knot','dragon'],
  ['damascus-steel','Swordsmith','#46536a','#101722','#c7d7e5','knot','metal'],
  ['mother-of-pearl','Abalone','#735d80','#221b3a','#bdfbf1','rose','marble'],
  ['malachite','Copper Mine','#15553b','#031d1c','#98eab0','seal','marble'],
  ['tigers-eye','Golden Dusk','#723c17','#21100a','#ffc555','sun','wood'],
  ['stained-glass','Rose Window','#423475','#0f1029','#ffcf68','rose','marble'],
  ['carbon-fiber','Graphite','#343d4a','#0b1018','#87adcc','circuit','metal'],
  ['holographic-foil','Prism','#49478b','#0c1637','#8dfffa','orbit','metal'],
  ['petrified-wood','Jasper Forest','#723927','#231416','#f4c188','knot','wood'],
  ['sandstone','Sun Temple','#986239','#382321','#ffda91','sun','paper'],
  ['ooze','Slime Pit','#075848','#041b24','#70ffd8','potion','cloudy.alt'],
  ['noxious','Poison Well','#422457','#150b21','#d4f643','skull','cloudy.alt'],
  ['celtic','Emerald Knot','#134a38','#041910','#efc260','knot','speckles'],
  ['hammered-metal','Silversmith','#525965','#171b25','#e2f2ff','compass','metal'],
  ['hell','Infernal Gate','#701c0f','#16060c','#ff992e','skull','fire']
]
export const trays=surfaces.map(([id,name,center,edge,trim,pattern,texture])=>
  ({id,name,center,edge,trim,pattern,texture}))
export function resolveTray(preference,dice){
  return trays.find(t=>t.id===preference)||trays.find(t=>t.id===dice)||trays[4]
}
export function paint(el,t){
  for(const key of ['center','edge','trim'])el.style.setProperty('--'+key,t[key])
  el.style.setProperty('--texture',t.texture?'url(assets/dice/textures/'+t.texture+'.webp)':'none')
  el.style.setProperty('--texture-size',(t.id==='leather'||['metal','fire','cloudy.alt','astral'].includes(t.texture))?'cover':'')
  el.style.setProperty('--inlay',t.pattern==='plain'?'none':'url('+t.pattern+'.svg)')
  el.dataset.pattern=t.pattern
  el.dataset.tray=t.id
}
