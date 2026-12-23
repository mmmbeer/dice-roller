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
  metal("gold", "Burnished Gold", "#ffc65c", "Warm brushed gold"),
  metal("silver", "Brushed Silver", "#c2d2e0", "Cool satin silver"),
  metal("bronze", "Bronze", "#e38c50", "Polished bronze")
]

const TEXTURES = [
  texture("dragon-scale", "Dragon Scale", "#356f58", "#eaffd9", "dragon", "dragon.webp", "none", "shimmer", "Layered emerald scales"),
  texture("starfield", "Starfield", "#18255a", "#ffffff", "astral", "astral.webp", "none", "comet", "A night sky with bright stars"),
  texture("molten-core", "Molten Core", "#6e2117", "#fff0bf", "fire", "fire.webp", "metal", "embers", "Black stone split by lava"),
  texture("frost-crystal", "Frost Crystal", "#8ec9d8", "#102a36", "ice", "ice.webp", "glass", "snow", "Clouded ice and frozen veins"),
  texture("stormglass", "Stormglass", "#334a72", "#f4fbff", "cloudy_2", "cloudy.alt.webp", "glass", "lightning", "Blue glass holding a storm"),
  texture("ancient-bone", "Ancient Bone", "#c5ad7c", "#2d2418", "paper", "paper.webp", "wood", null, "Weathered bone and dark pores"),
  texture("burled-wood", "Burled Wood", "#7c4d2b", "#fff0cf", "wood", "wood.webp", "wood", null, "Warm wood grain and knots"),
  texture("moon-marble", "Moon Marble", "#a9adb4", "#171b22", "marble", "marble.webp", "glass", null, "Pale stone with charcoal veins"),
  texture("verdigris", "Verdigris", "#3e8278", "#effffb", "metal", "metal.webp", "metal", null, "Oxidized bronze patina"),
  texture("runestone", "Runestone", "#5d5966", "#fff4cf", "speckles", "speckles.webp", "none", "glyphs", "Dark stone scored with gold runes")
];

export const DICE_MATERIALS = Object.freeze([...SOLIDS, ...METALS, ...TEXTURES]);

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

function metal(id, name, color, description) {
  return Object.freeze({...solid(id,name,color,"#211927",description),kind:"metal",surface:"metal"})
}

function solid(id, name, color, ink, description) {
  return Object.freeze({ id, name, color, ink, description, kind: "solid", texture: "none", previewAsset: null, surface: "plastic", effect: null });
}

function texture(id, name, color, ink, textureName, previewAsset, surface, effect, description) {
  return Object.freeze({ id, name, color, ink, description, kind: "texture", texture: textureName, previewAsset, surface, effect });
}

function contrastOutline(ink) {
  const value = parseInt(ink.slice(1), 16);
  const luminance = (value >> 16) * .299 + (value >> 8 & 255) * .587 + (value & 255) * .114;
  return luminance > 145 ? "#101722" : "#f5f8fb";
}

