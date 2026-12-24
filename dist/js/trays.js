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
  ['tron','Light Grid','#062237','#020611','#00eaff','circuit']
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
