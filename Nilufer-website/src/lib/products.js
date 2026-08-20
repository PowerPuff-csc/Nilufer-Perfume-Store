import { sceneImageFor } from "./productVisuals";

export const mapProduct = (raw) => {
  const variants = Array.isArray(raw?.variants) ? raw.variants : [];
  const variant =
    variants.find((item) => item.available !== false) || variants[0] || null;
  const mapped = {
    id: raw.id,
    slug: raw.slug,
    name: raw.name,
    line: raw.subtitle || "",
    notes: raw.note || "",
    text: raw.description || raw.subtitle || "",
    image: sceneImageFor({ slug: raw.slug, image: raw.image }),
    fragranceNotes: Array.isArray(raw.fragranceNotes) ? raw.fragranceNotes : [],
    price: variant ? Number(variant.price) : 0,
    currency: variant?.currency || "USD",
    variantId: variant?.id || null,
    variants,
    available: Boolean(variant),
    palette: raw.palette || null,
  };

  mapped.sceneImage = sceneImageFor(mapped);
  return mapped;
};

const RESULT_KEYWORDS = {
  soft: ["bella", "donna", "rose", "lily", "vanilla", "floral"],
  deep: ["eterna", "cedar", "amber", "bergamot", "him"],
  fresh: ["nerolli", "neroli", "cotton", "musk", "little"],
  romantic: ["amaranta", "fig", "iris", "unisex"],
};

const RESULT_INDEX = {
  soft: 0,
  deep: 1,
  romantic: 2,
  fresh: 3,
};

export const matchQuizProduct = (products, resultType) => {
  if (!products.length) {
    return null;
  }

  const keys = RESULT_KEYWORDS[resultType] || [];
  const found = products.find((product) => {
    const haystack =
      `${product.slug} ${product.name} ${product.notes} ${product.line}`.toLowerCase();

    return keys.some((key) => haystack.includes(key));
  });

  if (found) {
    return found;
  }

  const index = RESULT_INDEX[resultType] ?? 0;
  return products[index] || products[0];
};
