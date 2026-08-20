const SCENE_IMAGES = {
  "bella-donna": "/images/bella-donna.png",
  eterna: "/images/eterna.png",
  nerolli: "/images/nerolli.png",
  amaranta: "/images/amaranta.png",
};

const BOTTLE_CROPS = {
  "bella-donna": { x: "50%", y: "46%", zoom: 1.72 },
  eterna: { x: "50%", y: "44%", zoom: 1.68 },
  nerolli: { x: "52%", y: "46%", zoom: 1.78 },
  amaranta: { x: "50%", y: "50%", zoom: 1.7 },
};

const NOTE_FALLBACKS = {
  "bella-donna": {
    top: ["White lily"],
    heart: ["Damask rose", "Peony"],
    base: ["Soft musk"],
  },
  eterna: {
    top: ["Bergamot"],
    heart: ["Cedar"],
    base: ["Warm amber"],
  },
  nerolli: {
    top: ["Neroli"],
    heart: ["Orange blossom"],
    base: ["White musk"],
  },
  amaranta: {
    top: ["Green fig"],
    heart: ["Iris"],
    base: ["Sandalwood"],
  },
};

const ATMOSPHERE = {
  "bella-donna": {
    from: "#2a1618",
    to: "#120c0b",
    glow: "rgba(176, 92, 108, 0.28)",
  },
  eterna: {
    from: "#1a120c",
    to: "#0e0a08",
    glow: "rgba(176, 122, 62, 0.26)",
  },
  nerolli: {
    from: "#1c0e10",
    to: "#11090a",
    glow: "rgba(132, 42, 52, 0.28)",
  },
  amaranta: {
    from: "#1c1812",
    to: "#12100c",
    glow: "rgba(196, 168, 122, 0.22)",
  },
};

const splitNotes = (value) =>
  String(value || "")
    .split(/[·|,/]/)
    .map((part) => part.trim())
    .filter(Boolean);

export const prefersReducedMotion = () =>
  typeof window !== "undefined" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export const sceneImageFor = (product) => {
  const slug = product?.slug || "";
  return SCENE_IMAGES[slug] || product?.image || "/images/bella-donna.png";
};

export const onImageError = (event) => {
  if (event?.currentTarget && event.currentTarget.src.indexOf("bella-donna.png") === -1) {
    event.currentTarget.src = "/images/bella-donna.png";
  }
};

export const bottleCropFor = (product) => {
  const slug = product?.slug || "";
  return BOTTLE_CROPS[slug] || { x: "50%", y: "48%", zoom: 1.62 };
};

export const atmosphereFor = (product) => {
  const slug = product?.slug || "";
  if (ATMOSPHERE[slug]) {
    return ATMOSPHERE[slug];
  }

  const palette = Array.isArray(product?.palette) ? product.palette : [];
  if (palette.length >= 2) {
    return {
      from: palette[palette.length - 1],
      to: palette[0],
      glow: palette[1],
    };
  }

  return {
    from: "#160e0d",
    to: "#120c0b",
    glow: "rgba(232, 196, 168, 0.16)",
  };
};

export const notesByStage = (product) => {
  const grouped = { top: [], heart: [], base: [] };
  const staged = Array.isArray(product?.fragranceNotes)
    ? product.fragranceNotes
    : [];

  staged.forEach((item) => {
    const stage = item?.stage;
    if (grouped[stage] && item?.name) {
      grouped[stage].push(item.name);
    }
  });

  if (grouped.top.length || grouped.heart.length || grouped.base.length) {
    return grouped;
  }

  if (product?.notesTop || product?.notesHeart || product?.notesBase) {
    return {
      top: product.notesTop || [],
      heart: product.notesHeart || [],
      base: product.notesBase || [],
    };
  }

  const parts = splitNotes(product?.notes);
  if (parts.length >= 3) {
    return {
      top: [parts[0]],
      heart: [parts[1]],
      base: parts.slice(2),
    };
  }

  if (parts.length === 2) {
    return { top: [parts[0]], heart: [parts[1]], base: [] };
  }

  if (parts.length === 1) {
    return { top: parts, heart: [], base: [] };
  }

  return NOTE_FALLBACKS[product?.slug] || { top: [], heart: [], base: [] };
};
