import { Color, MeshPhysicalMaterial, MeshStandardMaterial } from "three";

/**
 * Liquid and metal colors are sampled from the existing product photographs
 * in /public/images — not the generic brief swatches.
 */
export const FRAGRANCE_VARIANTS = {
  "bella-donna": {
    key: "bella-donna",
    name: "BELLA DONNA",
    line: "Women",
    liquid: "#c56b7c",
    attenuation: "#8c3446",
    gold: "#b8925a",
    cap: "#f3ece3",
    labelBg: "#f4efe6",
    labelInk: "#6b2a38",
    labelMeta: "#8a7349",
    fallback: "/images/bella-donna.png",
  },
  eterna: {
    key: "eterna",
    name: "ETERNA",
    line: "Men",
    liquid: "#c49a4a",
    attenuation: "#8a5a28",
    gold: "#8d7349",
    cap: "#f0e8dc",
    labelBg: "#f3eee6",
    labelInk: "#2a221c",
    labelMeta: "#8a7349",
    fallback: "/images/eterna.png",
  },
  nerolli: {
    key: "nerolli",
    name: "NEROLLI",
    line: "Gentle",
    liquid: "#7a1e2c",
    attenuation: "#4a1018",
    gold: "#c4ae7a",
    cap: "#f4efe6",
    labelBg: "#f6f1e8",
    labelInk: "#6b2a38",
    labelMeta: "#a07848",
    fallback: "/images/nerolli.png",
  },
  amaranta: {
    key: "amaranta",
    name: "AMARANTA",
    line: "Unisex",
    liquid: "#e0c078",
    attenuation: "#c4a05a",
    gold: "#c4a06a",
    cap: "#f2ebe3",
    labelBg: "#f7f2ea",
    labelInk: "#5c4030",
    labelMeta: "#a07848",
    fallback: "/images/amaranta.png",
  },
  custom: {
    key: "custom",
    name: "CUSTOM",
    line: "Atelier",
    liquid: "#d9a3a6",
    attenuation: "#9c4a5a",
    gold: "#c4a06a",
    cap: "#f3ece3",
    labelBg: "#f4efe6",
    labelInk: "#6b2a38",
    labelMeta: "#8a7349",
    fallback: "/images/bella-donna.png",
  },
};

const LABEL_TONE = {
  cream: { bg: "#f4efe6", ink: "#6b2a38", meta: "#8a7349" },
  dark: { bg: "#1c1612", ink: "#f4efe6", meta: "#e8d2a2" },
  gold: { bg: "#e8d2a2", ink: "#3a2a18", meta: "#6b4e28" },
};

export const resolveBottleAppearance = ({
  fragrance = "bella-donna",
  liquidColor,
  labelText,
  labelColor,
  accentColor,
  capColor,
  labelTone,
} = {}) => {
  const base = FRAGRANCE_VARIANTS[fragrance] || FRAGRANCE_VARIANTS.custom;
  const tone = LABEL_TONE[labelTone];

  return {
    ...base,
    liquid: liquidColor || base.liquid,
    attenuation: liquidColor || base.attenuation,
    gold: accentColor || base.gold,
    cap: capColor || base.cap,
    name: labelText?.trim() ? String(labelText).trim() : base.name,
    labelBg: labelColor || tone?.bg || base.labelBg,
    labelInk: tone?.ink || base.labelInk,
    labelMeta: tone?.meta || base.labelMeta,
  };
};

export const createBottleMaterials = (compact = false, darkGlass = false) => {
  const glass = new MeshPhysicalMaterial({
    color: darkGlass ? "#241812" : "#f7f4ee",
    metalness: darkGlass ? 0.12 : 0,
    roughness: darkGlass ? 0.04 : compact ? 0.1 : 0.045,
    transmission: darkGlass ? 0.72 : compact ? 0.62 : 1,
    thickness: darkGlass ? 1.85 : compact ? 0.85 : 1.35,
    ior: darkGlass ? 1.56 : 1.5,
    clearcoat: 1,
    clearcoatRoughness: darkGlass ? 0.03 : 0.08,
    attenuationColor: new Color(darkGlass ? "#120c09" : "#e4d8c8"),
    attenuationDistance: darkGlass ? 0.55 : 2.1,
    transparent: true,
    opacity: 1,
    envMapIntensity: darkGlass ? 1.85 : 1.15,
  });

  const liquid = new MeshPhysicalMaterial({
    color: "#c56b7c",
    metalness: darkGlass ? 0.08 : 0.02,
    roughness: darkGlass ? 0.1 : 0.22,
    transmission: darkGlass ? 0.12 : compact ? 0.18 : 0.42,
    thickness: 1.7,
    ior: 1.38,
    transparent: true,
    opacity: darkGlass ? 0.98 : 0.92,
    attenuationColor: new Color("#8c3446"),
    attenuationDistance: darkGlass ? 0.42 : 0.72,
    envMapIntensity: darkGlass ? 1.15 : 0.85,
  });

  const gold = new MeshStandardMaterial({
    color: darkGlass ? "#8a6a38" : "#b8925a",
    metalness: 0.94,
    roughness: darkGlass ? 0.22 : 0.28,
    envMapIntensity: darkGlass ? 1.55 : 1.2,
  });

  const cap = new MeshPhysicalMaterial({
    color: "#f3ece3",
    metalness: 0.08,
    roughness: 0.32,
    clearcoat: 0.72,
    clearcoatRoughness: 0.22,
    sheen: 0.4,
    sheenColor: new Color("#fff8f0"),
    sheenRoughness: 0.45,
    envMapIntensity: 0.7,
  });

  const label = new MeshStandardMaterial({
    color: "#f4efe6",
    roughness: 0.62,
    metalness: 0.04,
    transparent: true,
  });

  return { glass, liquid, gold, cap, label };
};

export const applyBottleAppearance = (materials, look) => {
  if (!materials) {
    return;
  }

  materials.liquid.color.set(look.liquid);
  materials.liquid.attenuationColor.set(look.attenuation || look.liquid);
  materials.gold.color.set(look.gold);
  materials.cap.color.set(look.cap);
  materials.label.color.set(look.labelBg);
};

export const disposeBottleMaterials = (materials) => {
  if (!materials) {
    return;
  }
  Object.values(materials).forEach((material) => material.dispose());
};
