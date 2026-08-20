import { scentReferences } from "./scentArchive";

/**
 * @typedef {"men" | "women" | "unisex"} PerfumeGender
 * @typedef {"third-party" | "house" | "inspired"} PerfumeSource
 *
 * Popular Perfume catalog item.
 * `source` keeps third-party names distinct from future NİLÜFER
 * house or inspired fragrances.
 *
 * @typedef {Object} PopularPerfume
 * @property {string} id
 * @property {string} slug
 * @property {string} brand
 * @property {string} name
 * @property {PerfumeGender} gender
 * @property {string} category
 * @property {string} fragranceFamily
 * @property {string[]} topNotes
 * @property {string[]} heartNotes
 * @property {string[]} baseNotes
 * @property {string} description
 * @property {string} image
 * @property {boolean} trending
 * @property {boolean} featured
 * @property {boolean} available
 * @property {PerfumeSource} source
 * @property {string | null} inspiredBy
 */

export const POPULAR_FRAGRANCE_FAMILIES = [
  { id: "floral", name: "Floral" },
  { id: "vanilla", name: "Vanilla" },
  { id: "sweet", name: "Sweet" },
  { id: "woody", name: "Woody" },
  { id: "fresh", name: "Fresh" },
  { id: "amber", name: "Amber" },
  { id: "fruity", name: "Fruity" },
  { id: "spicy", name: "Spicy" },
  { id: "musky", name: "Musky" },
  { id: "gourmand", name: "Gourmand" },
  { id: "tobacco", name: "Tobacco" },
];

export const POPULAR_GENDERS = [
  { id: "all", name: "All" },
  { id: "women", name: "Women" },
  { id: "men", name: "Men" },
  { id: "unisex", name: "Unisex" },
];

export const GENDER_LABEL = {
  men: "Men",
  women: "Women",
  unisex: "Unisex",
};

export const POPULAR_IMAGE_DIR = "/images/perfumes/popular";
export const POPULAR_CARD_BG = "/images/perfumes/perfume-card-bg.png";

/**
 * Optional studio-card layout. Defaults live in CSS (scale `1`, offsets `0`).
 * Only exceptional bottle geometries belong here — not per-product CSS.
 * `imageOffsetY` is pixels upward; `imageOffsetX` is pixels to the right.
 */
export const POPULAR_IMAGE_LAYOUT = {
  "good-girl": { imageScale: 0.9, imageOffsetX: 8 },
  "hypnotic-poison": { imageScale: 0.86 },
  "the-most-wanted": { imageScale: 0.82 },
  "montblanc-explorer": { imageScale: 0.82 },
  "bright-crystal": { imageScale: 0.9 },
  "miss-dior": { imageScale: 0.9 },
  "le-male-le-parfum": { imageScale: 0.92 },
  "le-male-elixir": { imageScale: 0.92 },
  "le-beau-le-parfum": { imageScale: 0.92 },
  "la-belle": { imageScale: 0.9 },
  "1-million": { imageScale: 0.78 },
  "alien": { imageScale: 0.86 },
  flowerbomb: { imageScale: 0.84 },
  "club-de-nuit-intense-man": { imageScale: 0.88 },
  "acqua-di-gio": { imageScale: 0.9 },
};

/** Bottle files that exist under public/images/perfumes/popular. */
export const POPULAR_READY_IMAGES = new Set([
  "1-million",
  "acqua-di-gio",
  "alien",
  "angels-share",
  "arabians-tonka",
  "aventus",
  "baccarat-rouge-540",
  "bianco-latte",
  "black-opium",
  "bleu-de-chanel-edp",
  "bois-imperial",
  "bright-crystal",
  "burberry-her",
  "by-the-fireplace",
  "club-de-nuit-intense-man",
  "coco-mademoiselle",
  "delina",
  "dior-homme-intense",
  "donna-born-in-roma",
  "flowerbomb",
  "good-girl",
  "hawas-ice",
  "hypnotic-poison",
  "imagination",
  "jadore",
  "jazz-club",
  "khamrah",
  "khamrah-qahwa",
  "la-belle",
  "la-vie-est-belle",
  "le-beau-le-parfum",
  "le-male-elixir",
  "le-male-le-parfum",
  "libre",
  "libre-intense",
  "liquid-brun",
  "lost-cherry",
  "miss-dior",
  "montblanc-explorer",
  "myslf-eau-de-parfum",
  "naxos",
  "oud-wood",
  "sauvage-edp",
  "sauvage-elixir",
  "si-eau-de-parfum",
  "stronger-with-you-intensely",
  "supremacy-collectors-edition",
  "the-most-wanted",
  "tobacco-vanille",
  "uomo-born-in-roma-intense",
  "vanilla-28",
  "vulcan-feu",
  "y-eau-de-parfum",
]);

const ARCHIVE_BY_ID = scentReferences.reduce((map, item) => {
  map[item.id] = item;
  return map;
}, {});

const ARCHIVE_NOTE_MAP = {
  aventus: "aventus",
  "baccarat-rouge-540": "br540",
  "black-opium": "black-opium",
  "coco-mademoiselle": "coco-mademoiselle",
  jadore: "jadore",
  "la-vie-est-belle": "la-vie-est-belle",
};

const notesFromArchive = (slug) => {
  const archive = ARCHIVE_BY_ID[ARCHIVE_NOTE_MAP[slug]];
  if (!archive) {
    return { topNotes: [], heartNotes: [], baseNotes: [] };
  }
  return {
    topNotes: [...(archive.topNotes || [])],
    heartNotes: [...(archive.heartNotes || [])],
    baseNotes: [...(archive.baseNotes || [])],
  };
};

const createPerfume = (item) => {
  const notes = notesFromArchive(item.slug);
  const layout = POPULAR_IMAGE_LAYOUT[item.slug] || {};
  return {
    category: GENDER_LABEL[item.gender] || "",
    fragranceFamily: "",
    topNotes: notes.topNotes,
    heartNotes: notes.heartNotes,
    baseNotes: notes.baseNotes,
    description: "",
    trending: false,
    featured: false,
    available: true,
    source: "third-party",
    inspiredBy: null,
    ...layout,
    ...item,
    image: item.image || `${POPULAR_IMAGE_DIR}/${item.slug}.webp`,
    available:
      item.available !== false && POPULAR_READY_IMAGES.has(item.slug),
  };
};

const catalogueCopy = (brand, name, gender) => {
  const audience =
    gender === "men"
      ? "a men's fragrance"
      : gender === "women"
        ? "a women's fragrance"
        : "a unisex fragrance";
  return `${name} is ${audience} by ${brand}, presented in NİLÜFER's popular perfume catalogue for discovery.`;
};

/**
 * Third-party fragrance names listed for discovery only.
 * Fragrance notes are included solely where they already exist
 * in this project's scent archive. All other note arrays stay empty.
 */
export const popularPerfumes = [
  createPerfume({
    id: "popular-liquid-brun",
    slug: "liquid-brun",
    brand: "French Avenue",
    name: "Liquid Brun",
    gender: "men",
    fragranceFamily: "gourmand",
    trending: true,
    featured: true,
    description: catalogueCopy("French Avenue", "Liquid Brun", "men"),
  }),
  createPerfume({
    id: "popular-stronger-with-you-intensely",
    slug: "stronger-with-you-intensely",
    brand: "Giorgio Armani",
    name: "Stronger With You Intensely",
    gender: "men",
    fragranceFamily: "sweet",
    trending: true,
    description: catalogueCopy(
      "Giorgio Armani",
      "Stronger With You Intensely",
      "men",
    ),
  }),
  createPerfume({
    id: "popular-le-male-le-parfum",
    slug: "le-male-le-parfum",
    brand: "Jean Paul Gaultier",
    name: "Le Male Le Parfum",
    gender: "men",
    fragranceFamily: "amber",
    trending: true,
    description: catalogueCopy(
      "Jean Paul Gaultier",
      "Le Male Le Parfum",
      "men",
    ),
  }),
  createPerfume({
    id: "popular-y-eau-de-parfum",
    slug: "y-eau-de-parfum",
    brand: "Yves Saint Laurent",
    name: "Y Eau de Parfum",
    gender: "men",
    fragranceFamily: "fresh",
    trending: true,
    description: catalogueCopy("Yves Saint Laurent", "Y Eau de Parfum", "men"),
  }),
  createPerfume({
    id: "popular-club-de-nuit-intense-man",
    slug: "club-de-nuit-intense-man",
    brand: "Armaf",
    name: "Club de Nuit Intense Man",
    gender: "men",
    fragranceFamily: "woody",
    trending: true,
    description: catalogueCopy("Armaf", "Club de Nuit Intense Man", "men"),
  }),
  createPerfume({
    id: "popular-le-male-elixir",
    slug: "le-male-elixir",
    brand: "Jean Paul Gaultier",
    name: "Le Male Elixir",
    gender: "men",
    fragranceFamily: "gourmand",
    description: catalogueCopy("Jean Paul Gaultier", "Le Male Elixir", "men"),
  }),
  createPerfume({
    id: "popular-myslf-eau-de-parfum",
    slug: "myslf-eau-de-parfum",
    brand: "Yves Saint Laurent",
    name: "MYSLF Eau de Parfum",
    gender: "men",
    fragranceFamily: "musky",
    description: catalogueCopy(
      "Yves Saint Laurent",
      "MYSLF Eau de Parfum",
      "men",
    ),
  }),
  createPerfume({
    id: "popular-hawas-ice",
    slug: "hawas-ice",
    brand: "Rasasi",
    name: "Hawas Ice",
    gender: "men",
    fragranceFamily: "fresh",
    description: catalogueCopy("Rasasi", "Hawas Ice", "men"),
  }),
  createPerfume({
    id: "popular-le-beau-le-parfum",
    slug: "le-beau-le-parfum",
    brand: "Jean Paul Gaultier",
    name: "Le Beau Le Parfum",
    gender: "men",
    fragranceFamily: "woody",
    description: catalogueCopy(
      "Jean Paul Gaultier",
      "Le Beau Le Parfum",
      "men",
    ),
  }),
  createPerfume({
    id: "popular-bleu-de-chanel-edp",
    slug: "bleu-de-chanel-edp",
    brand: "Chanel",
    name: "Bleu de Chanel Eau de Parfum",
    gender: "men",
    fragranceFamily: "woody",
    trending: true,
    featured: true,
    description: catalogueCopy(
      "Chanel",
      "Bleu de Chanel Eau de Parfum",
      "men",
    ),
  }),
  createPerfume({
    id: "popular-uomo-born-in-roma-intense",
    slug: "uomo-born-in-roma-intense",
    brand: "Valentino",
    name: "Uomo Born in Roma Intense",
    gender: "men",
    fragranceFamily: "spicy",
    description: catalogueCopy(
      "Valentino",
      "Uomo Born in Roma Intense",
      "men",
    ),
  }),
  createPerfume({
    id: "popular-aventus",
    slug: "aventus",
    brand: "Creed",
    name: "Aventus",
    gender: "men",
    fragranceFamily: "woody",
    trending: true,
    featured: true,
    description: catalogueCopy("Creed", "Aventus", "men"),
  }),
  createPerfume({
    id: "popular-sauvage-edp",
    slug: "sauvage-edp",
    brand: "Dior",
    name: "Sauvage Eau de Parfum",
    gender: "men",
    fragranceFamily: "fresh",
    trending: true,
    description: catalogueCopy("Dior", "Sauvage Eau de Parfum", "men"),
  }),
  createPerfume({
    id: "popular-sauvage-elixir",
    slug: "sauvage-elixir",
    brand: "Dior",
    name: "Sauvage Elixir",
    gender: "men",
    fragranceFamily: "spicy",
    description: catalogueCopy("Dior", "Sauvage Elixir", "men"),
  }),
  createPerfume({
    id: "popular-dior-homme-intense",
    slug: "dior-homme-intense",
    brand: "Dior",
    name: "Homme Intense",
    gender: "men",
    fragranceFamily: "woody",
    description: catalogueCopy("Dior", "Homme Intense", "men"),
  }),
  createPerfume({
    id: "popular-montblanc-explorer",
    slug: "montblanc-explorer",
    brand: "Montblanc",
    name: "Explorer",
    gender: "men",
    fragranceFamily: "woody",
    description: catalogueCopy("Montblanc", "Explorer", "men"),
  }),
  createPerfume({
    id: "popular-the-most-wanted",
    slug: "the-most-wanted",
    brand: "Azzaro",
    name: "The Most Wanted",
    gender: "men",
    fragranceFamily: "spicy",
    description: catalogueCopy("Azzaro", "The Most Wanted", "men"),
  }),
  createPerfume({
    id: "popular-1-million",
    slug: "1-million",
    brand: "Rabanne",
    name: "1 Million",
    gender: "men",
    fragranceFamily: "spicy",
    description: catalogueCopy("Rabanne", "1 Million", "men"),
  }),
  createPerfume({
    id: "popular-acqua-di-gio",
    slug: "acqua-di-gio",
    brand: "Giorgio Armani",
    name: "Acqua di Giò",
    gender: "men",
    fragranceFamily: "fresh",
    description: catalogueCopy("Giorgio Armani", "Acqua di Giò", "men"),
  }),
  createPerfume({
    id: "popular-supremacy-collectors-edition",
    slug: "supremacy-collectors-edition",
    brand: "Afnan",
    name: "Supremacy Collector's Edition",
    gender: "men",
    fragranceFamily: "woody",
    description: catalogueCopy(
      "Afnan",
      "Supremacy Collector's Edition",
      "men",
    ),
  }),
  createPerfume({
    id: "popular-libre",
    slug: "libre",
    brand: "Yves Saint Laurent",
    name: "Libre",
    gender: "women",
    fragranceFamily: "floral",
    trending: true,
    featured: true,
    description: catalogueCopy("Yves Saint Laurent", "Libre", "women"),
  }),
  createPerfume({
    id: "popular-libre-intense",
    slug: "libre-intense",
    brand: "Yves Saint Laurent",
    name: "Libre Intense",
    gender: "women",
    fragranceFamily: "floral",
    trending: true,
    description: catalogueCopy("Yves Saint Laurent", "Libre Intense", "women"),
  }),
  createPerfume({
    id: "popular-black-opium",
    slug: "black-opium",
    brand: "Yves Saint Laurent",
    name: "Black Opium",
    gender: "women",
    fragranceFamily: "gourmand",
    trending: true,
    featured: true,
    description: catalogueCopy("Yves Saint Laurent", "Black Opium", "women"),
  }),
  createPerfume({
    id: "popular-coco-mademoiselle",
    slug: "coco-mademoiselle",
    brand: "Chanel",
    name: "Coco Mademoiselle",
    gender: "women",
    fragranceFamily: "floral",
    trending: true,
    featured: true,
    description: catalogueCopy("Chanel", "Coco Mademoiselle", "women"),
  }),
  createPerfume({
    id: "popular-good-girl",
    slug: "good-girl",
    brand: "Carolina Herrera",
    name: "Good Girl",
    gender: "women",
    fragranceFamily: "gourmand",
    trending: true,
    description: catalogueCopy("Carolina Herrera", "Good Girl", "women"),
  }),
  createPerfume({
    id: "popular-la-vie-est-belle",
    slug: "la-vie-est-belle",
    brand: "Lancôme",
    name: "La Vie Est Belle",
    gender: "women",
    fragranceFamily: "gourmand",
    description: catalogueCopy("Lancôme", "La Vie Est Belle", "women"),
  }),
  createPerfume({
    id: "popular-hypnotic-poison",
    slug: "hypnotic-poison",
    brand: "Dior",
    name: "Hypnotic Poison",
    gender: "women",
    fragranceFamily: "vanilla",
    description: catalogueCopy("Dior", "Hypnotic Poison", "women"),
  }),
  createPerfume({
    id: "popular-jadore",
    slug: "jadore",
    brand: "Dior",
    name: "J'adore",
    gender: "women",
    fragranceFamily: "floral",
    description: catalogueCopy("Dior", "J'adore", "women"),
  }),
  createPerfume({
    id: "popular-miss-dior",
    slug: "miss-dior",
    brand: "Dior",
    name: "Miss Dior",
    gender: "women",
    fragranceFamily: "floral",
    description: catalogueCopy("Dior", "Miss Dior", "women"),
  }),
  createPerfume({
    id: "popular-alien",
    slug: "alien",
    brand: "Mugler",
    name: "Alien",
    gender: "women",
    fragranceFamily: "amber",
    description: catalogueCopy("Mugler", "Alien", "women"),
  }),
  createPerfume({
    id: "popular-flowerbomb",
    slug: "flowerbomb",
    brand: "Viktor & Rolf",
    name: "Flowerbomb",
    gender: "women",
    fragranceFamily: "floral",
    description: catalogueCopy("Viktor & Rolf", "Flowerbomb", "women"),
  }),
  createPerfume({
    id: "popular-si-eau-de-parfum",
    slug: "si-eau-de-parfum",
    brand: "Giorgio Armani",
    name: "Sì",
    gender: "women",
    fragranceFamily: "fruity",
    description: catalogueCopy("Giorgio Armani", "Sì", "women"),
  }),
  createPerfume({
    id: "popular-vanilla-28",
    slug: "vanilla-28",
    brand: "Kayali",
    name: "Vanilla 28",
    gender: "women",
    fragranceFamily: "vanilla",
    trending: true,
    description: catalogueCopy("Kayali", "Vanilla 28", "women"),
  }),
  createPerfume({
    id: "popular-la-belle",
    slug: "la-belle",
    brand: "Jean Paul Gaultier",
    name: "La Belle",
    gender: "women",
    fragranceFamily: "fruity",
    description: catalogueCopy("Jean Paul Gaultier", "La Belle", "women"),
  }),
  createPerfume({
    id: "popular-burberry-her",
    slug: "burberry-her",
    brand: "Burberry",
    name: "Her",
    gender: "women",
    fragranceFamily: "fruity",
    description: catalogueCopy("Burberry", "Her", "women"),
  }),
  createPerfume({
    id: "popular-donna-born-in-roma",
    slug: "donna-born-in-roma",
    brand: "Valentino",
    name: "Donna Born in Roma",
    gender: "women",
    fragranceFamily: "vanilla",
    description: catalogueCopy("Valentino", "Donna Born in Roma", "women"),
  }),
  createPerfume({
    id: "popular-delina",
    slug: "delina",
    brand: "Parfums de Marly",
    name: "Delina",
    gender: "women",
    fragranceFamily: "floral",
    description: catalogueCopy("Parfums de Marly", "Delina", "women"),
  }),
  createPerfume({
    id: "popular-bright-crystal",
    slug: "bright-crystal",
    brand: "Versace",
    name: "Bright Crystal",
    gender: "women",
    fragranceFamily: "floral",
    description: catalogueCopy("Versace", "Bright Crystal", "women"),
  }),
  createPerfume({
    id: "popular-khamrah",
    slug: "khamrah",
    brand: "Lattafa",
    name: "Khamrah",
    gender: "unisex",
    fragranceFamily: "gourmand",
    trending: true,
    featured: true,
    description: catalogueCopy("Lattafa", "Khamrah", "unisex"),
  }),
  createPerfume({
    id: "popular-khamrah-qahwa",
    slug: "khamrah-qahwa",
    brand: "Lattafa",
    name: "Khamrah Qahwa",
    gender: "unisex",
    fragranceFamily: "gourmand",
    trending: true,
    description: catalogueCopy("Lattafa", "Khamrah Qahwa", "unisex"),
  }),
  createPerfume({
    id: "popular-imagination",
    slug: "imagination",
    brand: "Louis Vuitton",
    name: "Imagination",
    gender: "unisex",
    fragranceFamily: "fresh",
    trending: true,
    featured: true,
    description: catalogueCopy("Louis Vuitton", "Imagination", "unisex"),
  }),
  createPerfume({
    id: "popular-baccarat-rouge-540",
    slug: "baccarat-rouge-540",
    brand: "Maison Francis Kurkdjian",
    name: "Baccarat Rouge 540",
    gender: "unisex",
    fragranceFamily: "amber",
    trending: true,
    featured: true,
    description: catalogueCopy(
      "Maison Francis Kurkdjian",
      "Baccarat Rouge 540",
      "unisex",
    ),
  }),
  createPerfume({
    id: "popular-angels-share",
    slug: "angels-share",
    brand: "Kilian",
    name: "Angels' Share",
    gender: "unisex",
    fragranceFamily: "gourmand",
    trending: true,
    description: catalogueCopy("Kilian", "Angels' Share", "unisex"),
  }),
  createPerfume({
    id: "popular-naxos",
    slug: "naxos",
    brand: "Xerjoff",
    name: "Naxos",
    gender: "unisex",
    fragranceFamily: "tobacco",
    trending: true,
    description: catalogueCopy("Xerjoff", "Naxos", "unisex"),
  }),
  createPerfume({
    id: "popular-by-the-fireplace",
    slug: "by-the-fireplace",
    brand: "Maison Margiela",
    name: "By the Fireplace",
    gender: "unisex",
    fragranceFamily: "gourmand",
    description: catalogueCopy("Maison Margiela", "By the Fireplace", "unisex"),
  }),
  createPerfume({
    id: "popular-jazz-club",
    slug: "jazz-club",
    brand: "Maison Margiela",
    name: "Jazz Club",
    gender: "unisex",
    fragranceFamily: "tobacco",
    description: catalogueCopy("Maison Margiela", "Jazz Club", "unisex"),
  }),
  createPerfume({
    id: "popular-bois-imperial",
    slug: "bois-imperial",
    brand: "Essential Parfums",
    name: "Bois Impérial",
    gender: "unisex",
    fragranceFamily: "woody",
    description: catalogueCopy("Essential Parfums", "Bois Impérial", "unisex"),
  }),
  createPerfume({
    id: "popular-tobacco-vanille",
    slug: "tobacco-vanille",
    brand: "Tom Ford",
    name: "Tobacco Vanille",
    gender: "unisex",
    fragranceFamily: "tobacco",
    featured: true,
    description: catalogueCopy("Tom Ford", "Tobacco Vanille", "unisex"),
  }),
  createPerfume({
    id: "popular-oud-wood",
    slug: "oud-wood",
    brand: "Tom Ford",
    name: "Oud Wood",
    gender: "unisex",
    fragranceFamily: "woody",
    description: catalogueCopy("Tom Ford", "Oud Wood", "unisex"),
  }),
  createPerfume({
    id: "popular-lost-cherry",
    slug: "lost-cherry",
    brand: "Tom Ford",
    name: "Lost Cherry",
    gender: "unisex",
    fragranceFamily: "fruity",
    description: catalogueCopy("Tom Ford", "Lost Cherry", "unisex"),
  }),
  createPerfume({
    id: "popular-arabians-tonka",
    slug: "arabians-tonka",
    brand: "Montale",
    name: "Arabians Tonka",
    gender: "unisex",
    fragranceFamily: "gourmand",
    description: catalogueCopy("Montale", "Arabians Tonka", "unisex"),
  }),
  createPerfume({
    id: "popular-bianco-latte",
    slug: "bianco-latte",
    brand: "Giardini di Toscana",
    name: "Bianco Latte",
    gender: "unisex",
    fragranceFamily: "vanilla",
    description: catalogueCopy(
      "Giardini di Toscana",
      "Bianco Latte",
      "unisex",
    ),
  }),
  createPerfume({
    id: "popular-vulcan-feu",
    slug: "vulcan-feu",
    brand: "French Avenue",
    name: "Vulcan Feu",
    gender: "unisex",
    fragranceFamily: "spicy",
    description: catalogueCopy("French Avenue", "Vulcan Feu", "unisex"),
  }),
];

export const POPULAR_SLUG_ALIASES = {
  "myslf-edp": "myslf-eau-de-parfum",
  explorer: "montblanc-explorer",
  si: "si-eau-de-parfum",
  her: "burberry-her",
};

export const popularPerfumeBySlug = popularPerfumes.reduce((map, perfume) => {
  map[perfume.slug] = perfume;
  return map;
}, {});

export const popularPerfumeById = popularPerfumes.reduce((map, perfume) => {
  map[perfume.id] = perfume;
  return map;
}, {});
