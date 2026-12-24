import {plastics} from './plastic.js?v=e5c93868c462'

const PLASTICS = plastics.map(({id,name,color})=>{
  const [r,g,b]=color.slice(1).match(/../g).map(hex=>{
    const c=parseInt(hex,16)/255
    return c<=.04045?c/12.92:((c+.055)/1.055)**2.4
  })
  const ink=.2126*r+.7152*g+.0722*b>.18?'#000000':'#ffffff'
  return solid(id,name,color,ink,'Solid '+name.toLowerCase()+' plastic')
})

const SOLIDS = [
  jewel("amber", "Amber", "#ff9e12", "Honey amber gemstone with suspended flecks and ribbons of resin"),
  solid("crimson", "Crimson", "#b83246", "#fff4f4", "Deep red lacquer"),
  jewel("sapphire", "Sapphire", "#1053ed", "Deep blue crystal"),
  jewel("emerald", "Emerald", "#06c383", "Translucent green crystal"),
  jewel("ruby", "Ruby", "#e40e46", "Translucent red crystal"),
  jewel("amethyst", "Amethyst", "#a358fa", "Translucent violet crystal"),
  special("obsidian", "Obsidian", "#16141f", "Black volcanic glass with curved fractures and mirror highlights", "glass", null, null),
  solid("ivory", "Ivory", "#e4d8ba", "#160f06", "Aged pale ivory"),
  solid("rose", "Rose Quartz", "#c9788f", "#200d19", "Muted crystalline pink")
];

const METALS = [
  metal("gold", "Gold", "#ffc34a", "Polished yellow gold", "polished"),
  metal("copper", "Copper", "#f58c67", "Polished red copper", "polished"),
  metal("platinum", "Platinum", "#e4ebf6", "Mirror-bright white metal", "polished"),
  metal("rusty-iron", "Rusty Iron", "#995132", "Oxidized iron with worn steel edges", "rust", "#ffeac7"),
  metal("silver", "Brushed Silver", "#c2d2e0", "Cool satin silver"),
  metal("bronze", "Bronze", "#e38c50", "Polished bronze")
]

const TEXTURES = [
  texture("dragon-scale", "Dragon Scale", "#356f58", "#eaffd9", "dragon", "dragon.webp", "none", "shimmer", "Layered emerald scales"),
  texture("starfield", "Starfield", "#18255a", "#ffffff", "none", "astral.webp", "glass", "comet", "Twinkling stars suspended in a violet nebula", "#815add"),
  texture("molten-core", "Molten Core", "#6e2117", "#fff0bf", "none", "fire.webp", "metal", "embers", "Molten lava flowing through cracks in black stone", "#ff4a0b"),
  texture("frost-crystal", "Frost Crystal", "#8ec9d8", "#05101a", "ice", "ice.webp", "glass", "snow", "Clouded ice and frozen veins"),
  texture("stormglass", "Stormglass", "#334a72", "#f4fbff", "none", "cloudy.alt.webp", "glass", "lightning", "Forked lightning flashing through blue storm clouds", "#419bff"),
  texture("ancient-bone", "Ancient Bone", "#c5ad7c", "#140f09", "paper", "paper.webp", "wood", null, "Weathered bone and dark pores"),
  texture("burled-wood", "Burled Wood", "#7c4d2b", "#fff0cf", "wood", "wood.webp", "wood", null, "Warm wood grain and knots"),
  texture("moon-marble", "Moon Marble", "#a9adb4", "#080810", "marble", "marble.webp", "glass", null, "Pale stone with charcoal veins"),
  texture("verdigris", "Verdigris", "#3e8278", "#effffb", "metal", "metal.webp", "metal", null, "Oxidized bronze patina"),
  texture("runestone", "Runestone", "#5d5966", "#fff4cf", "speckles", "speckles.webp", "none", "glyphs", "Dark stone scored with gold runes")
];

// These finishes generate the pattern in the shader. Keep the factory
// textures plain so the engraving mask contains only the numbers.
const SPECIAL = [
  special("coral", "Coral", "#ff6b59", "Salmon coral with fluted pores and pale rims", "none", null, null),
  special("granite", "Granite", "#b6aba4", "Speckled quartz, pink feldspar and dark mica", "none", null, null),
  special("polished-marble", "Polished Marble", "#f5f1e9", "Glossy white marble with smoky gray veins and threads of gold", "glass", null, null),
  special("lava", "Lava", "#ff510a", "Flowing orange lava with rafts of cooling basalt", "metal", "embers", "#ff4b08"),
  special("neon-light", "Neon Light", "#ff1497", "Glowing pink neon tubes and ice blue numbers on midnight glass", "glass", null, "#ff139d"),
  special("electronics", "Electronics", "#097087", "Electric pulses racing along copper circuits", "metal", "lightning", "#19ceff"),
  special("necromancy", "Necromancy", "#37204e", "Ghost lights drifting through violet glass", "glass", "spirits", "#39efaf"),
  special("black-hole", "Black Hole", "#141325", "Streams of light orbiting a dark center", "glass", "comet", "#a856fb"),
  special("sunburst", "Sunburst", "#ff9622", "Solar flares rippling across golden rays", "glass", "solar", "#ffa324"),
  special("liquid-magic", "Liquid Magic", "#ac38cd", "A glowing pink potion that splashes inside turquoise glass", "glass", "potion", "#c349ff"),
  special("leather", "Leather", "#964823", "Chestnut hide with waxed thread", "wood", null, null),
  special("radioactive", "Radioactive", "#9ace17", "Pulsing green light beneath black hazard markings", "metal", "isotope", "#b6ff16"),
  special("cloud", "Cloud Nine", "#8bbbe6", "Soft clouds drifting inside translucent blue glass", "glass", null, "#9ad6ff"),
  special("druid", "Druid’s Grove", "#276239", "Climbing vines with unfurling leaves and gold veins", "wood", "shimmer", "#85d44b"),
  special("rainbow", "Fairy Rainbow", "#eb8cea", "Shimmering rainbow bands that cast a spectrum of light", "glass", "fairy", "#f48bff"),
  special("brewer", "Brewer’s Dice", "#cf700e", "Bubbling amber ale with a foamy head", "glass", null, "#ff9919"),
  special("leopard", "Leopard Print", "#cb873f", "Black rosettes on a tawny coat", "plastic", null, null),
  special("opal", "Opal", "#badde2", "Pearl white stone with flashes of iridescent color", "glass", "comet", "#9eebff"),
  special("tron", "Tron", "#1034af", "Bright pulses follow blue and red borders on polished black facets", "metal", "lightning", "#1861ff"),
  special("dragons-eye", "Dragon’s Eye", "#ea841d", "A slitted pupil tracks the throw and contracts on impact", "glass", "embers", "#ff8517"),
  special("clockwork", "Clockwork", "#ba8239", "Interlocking brass gears wind down behind the numbers", "metal", null, "#e5952d"),
  special("frostbite", "Frostbite", "#75d7fb", "Fractures spread through translucent ice as the die settles", "glass", "snow", "#8cdfff"),
  special("quicksilver", "Quicksilver", "#9baec4", "Polished liquid metal ripples out from collisions", "metal", null, "#92aed4"),
  special("kintsugi", "Kintsugi", "#fff1d6", "Cobalt porcelain repaired with seams of polished gold", "glass", null, null),
  special("sakura", "Sakura", "#ffafca", "Suspended cherry petals tumble and settle in rose resin", "glass", null, "#ff88b4"),
  special("arcane-runes", "Arcane Runes", "#743cb4", "Carved symbols light up in sequence on dark stone", "metal", "glyphs", "#9c54ff"),
  special("mimic", "Mimic", "#86431e", "A brass-bound wooden chest with hungry teeth and a darting tongue", "wood", null, "#df4e33"),
  special("blood-moon", "Blood Moon", "#990926", "Crimson veins pulse beneath black obsidian", "glass", null, "#fa002e"),
  special("void-rift", "Void Rift", "#7736de", "Jagged violet tears reveal a drifting starry horizon", "glass", null, "#8832ff"),
  special("phoenix", "Phoenix", "#fb7020", "Fiery feathers and embers flare on impact inside smoky glass", "glass", "embers", "#ff6115"),
  special("ocean-depths", "Ocean Depths", "#0266a6", "Bubbles rise through deep blue glass under shifting shafts of light", "glass", null, "#00bded"),
  special("dragon-hoard", "Dragon Hoard", "#eeb237", "Gold coins and cut gems tumble in amber", "glass", null, "#ffac21"),
  special("damascus-steel", "Damascus Steel", "#74869a", "Folded steel with flowing layers of dark and bright metal", "metal", null, null),
  special("mother-of-pearl", "Mother of Pearl", "#f7dff2", "Iridescent layers of pink, ivory and sea green", "glass", null, null),
  special("malachite", "Malachite", "#0c925e", "Concentric bands of polished green stone", "glass", null, null),
  special("tigers-eye", "Tiger’s Eye", "#cd750b", "A golden reflection sweeps across fine amber fibers", "glass", null, null),
  special("stained-glass", "Stained Glass", "#136acc", "Translucent jewel-colored panels joined with dark lead seams", "glass", null, null),
  special("carbon-fiber", "Carbon Fiber", "#3f4c61", "Diagonal carbon twill with directional reflections", "metal", null, null),
  special("holographic-foil", "Holographic Foil", "#a0caff", "Prismatic diffraction bands shift across embossed foil", "metal", null, "#79acff"),
  special("petrified-wood", "Petrified Wood", "#b45732", "Mineralized growth rings of jasper, ochre and pale quartz", "wood", null, null),
  special("sandstone", "Sandstone", "#dba96a", "Carved hieroglyphs on warm, weathered stone", "wood", null, null),
  special("ooze", "Ooze", "#04e697", "Suspended bubbles and sticky teal gel wobble on impact", "glass", null, "#16ffc4"),
  special("noxious", "Noxious", "#c1f228", "Sulfurous fumes swirl inside smoky violet glass", "glass", null, "#bada29"),
  special("celtic", "Celtic", "#176149", "Braided gold knotwork on deep green enamel", "metal", null, null),
  special("hammered-metal", "Hammered Metal", "#9cabb9", "Silver hammer marks catch the light as the die turns", "metal", null, null),
  special("hell", "Hell", "#d92b0b", "A horned shadow watches through flames and rising cinders", "metal", "embers", "#ff310c"),
  special("wicker", "Wicker", "#bd7b39", "Honey brown rattan reeds woven into a basket pattern", "wood", null, null),
  special("cardboard", "Cardboard", "#c99661", "Corrugated kraft paper with packing tape and shipping arrows", "wood", null, null),
  special("silk", "Silk", "#c61d72", "Rippling raspberry satin with a pink directional sheen", "plastic", null, null),
  special("candy", "Candy", "#ed2244", "Glossy red and white peppermint swirls with pink stripes", "plastic", null, null),
  special("spectral", "Spectral", "#64e4ec", "Ghostly veils of drifting cyan light in translucent blue glass", "glass", "spirits", "#5dcaff"),
  special("soul-trap", "Soul Trap", "#7723ba", "Three glowing spirits spiral into a gilded violet glass cage", "glass", "spirits", "#a855ff"),
  special("porcelain", "Porcelain", "#f7f4ed", "Cobalt blue blossoms and vines beneath a white ceramic glaze", "glass", null, null),
  special("jade", "Jade", "#53c789", "Translucent green gemstone with milky clouds and fine mineral fibers", "glass", null, null),
  special("turquoise", "Turquoise", "#21c6c8", "Blue-green gemstone with a dark brown matrix and golden pyrite flecks", "glass", null, null)
]

function special(id,name,color,description,surface,effect,light) {
  return Object.freeze({...solid(id,name,color,"#fff8dd",description),kind:"special",surface,effect,light})
}

export const DICE_MATERIALS = Object.freeze([...SOLIDS, ...METALS, ...TEXTURES, ...SPECIAL, ...PLASTICS]);

// Only the appearance changes on load. Roll outcomes use their own source.
export function openingMaterial(previousId, random = Math.random) {
  const choices = DICE_MATERIALS.filter(item => item.id !== previousId);
  return choices[Math.floor(random() * choices.length)];
}

export function materialById(id) {
  return DICE_MATERIALS.find(material => material.id === id) || SOLIDS[0];
}

export function diceTheme(materialOrId) {
  const material = typeof materialOrId === "string" ? materialById(materialOrId) : materialOrId;
  return {
    name: `Roll Guardian ${material.name}`,
    foreground: material.ink,
    background: material.color,
    outline: contrastOutline(material.ink),
    texture: material.texture,
    material: material.surface
  };
}

function jewel(id, name, color, description) {
  return Object.freeze({...solid(id,name,color,"#ffe6a9",description),kind:"gem",surface:"glass"})
}

function metal(id, name, color, description, finish="satin", ink="#211927") {
  return Object.freeze({...solid(id,name,color,ink,description),kind:"metal",surface:"metal",finish})
}

function solid(id, name, color, ink, description) {
  return Object.freeze({ id, name, color, ink, description, kind: "solid", texture: "none", previewAsset: null, surface: "plastic", effect: null });
}

function texture(id, name, color, ink, textureName, previewAsset, surface, effect, description, light=null) {
  return Object.freeze({ id, name, color, ink, description, kind: "texture", texture: textureName, previewAsset, surface, effect, light });
}

function contrastOutline(ink) {
  const value = parseInt(ink.slice(1), 16);
  const luminance = (value >> 16) * .299 + (value >> 8 & 255) * .587 + (value & 255) * .114;
  return luminance > 145 ? "#070612" : "#fffef8";
}

