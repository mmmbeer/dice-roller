const SOLIDS = [
  solid("amber", "Amber", "#d99a35", "#fff7e6", "Warm golden resin"),
  solid("crimson", "Crimson", "#b83246", "#fff4f4", "Deep red lacquer"),
  jewel("sapphire", "Sapphire", "#1053ed", "Deep blue crystal"),
  jewel("emerald", "Emerald", "#06c383", "Translucent green crystal"),
  jewel("ruby", "Ruby", "#e40e46", "Translucent red crystal"),
  jewel("amethyst", "Amethyst", "#a358fa", "Translucent violet crystal"),
  solid("obsidian", "Obsidian", "#202733", "#ffffff", "Polished near-black"),
  solid("ivory", "Ivory", "#e4d8ba", "#261e15", "Aged pale ivory"),
  solid("rose", "Rose Quartz", "#c9788f", "#fff8fa", "Muted crystalline pink")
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
  texture("frost-crystal", "Frost Crystal", "#8ec9d8", "#102a36", "ice", "ice.webp", "glass", "snow", "Clouded ice and frozen veins"),
  texture("stormglass", "Stormglass", "#334a72", "#f4fbff", "none", "cloudy.alt.webp", "glass", "lightning", "Forked lightning flashing through blue storm clouds", "#419bff"),
  texture("ancient-bone", "Ancient Bone", "#c5ad7c", "#2d2418", "paper", "paper.webp", "wood", null, "Weathered bone and dark pores"),
  texture("burled-wood", "Burled Wood", "#7c4d2b", "#fff0cf", "wood", "wood.webp", "wood", null, "Warm wood grain and knots"),
  texture("moon-marble", "Moon Marble", "#a9adb4", "#171b22", "marble", "marble.webp", "glass", null, "Pale stone with charcoal veins"),
  texture("verdigris", "Verdigris", "#3e8278", "#effffb", "metal", "metal.webp", "metal", null, "Oxidized bronze patina"),
  texture("runestone", "Runestone", "#5d5966", "#fff4cf", "speckles", "speckles.webp", "none", "glyphs", "Dark stone scored with gold runes")
];

// These finishes generate the pattern in the shader. Keep the factory
// textures plain so the engraving mask contains only the numbers.
const SPECIAL = [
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
  special("tron", "Tron", "#053449", "Cyan and orange light trails on polished black facets", "metal", "lightning", "#00dfff")
]

function special(id,name,color,description,surface,effect,light) {
  return Object.freeze({...solid(id,name,color,"#fff8dd",description),kind:"special",surface,effect,light})
}

export const DICE_MATERIALS = Object.freeze([...SOLIDS, ...METALS, ...TEXTURES, ...SPECIAL]);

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
  return luminance > 145 ? "#101722" : "#f5f8fb";
}

