import {
  GENDER_LABEL,
  POPULAR_FRAGRANCE_FAMILIES,
  POPULAR_SLUG_ALIASES,
  popularPerfumeBySlug,
  popularPerfumes,
} from "../data/popularPerfumes";

const FAMILY_BY_ID = POPULAR_FRAGRANCE_FAMILIES.reduce((map, family) => {
  map[family.id] = family;
  return map;
}, {});

const ORIGIN_INDEX = popularPerfumes.reduce((map, perfume, index) => {
  map[perfume.id] = index;
  return map;
}, {});

const originIndex = (catalog, perfume) => {
  const list = catalog || popularPerfumes;
  const found = list.findIndex((item) => item.id === perfume.id || item.slug === perfume.slug);
  return found >= 0 ? found : ORIGIN_INDEX[perfume.id] ?? 0;
};

export const mergeViralCatalog = (remote) => {
  if (!Array.isArray(remote) || remote.length === 0) {
    return popularPerfumes;
  }

  const localBySlug = Object.fromEntries(popularPerfumes.map((item) => [item.slug, item]));
  const seen = new Set();
  const merged = remote.map((item, index) => {
    const slug = item.slug || item.id;
    seen.add(slug);
    const local = localBySlug[slug] || {};
    const topNotes = item.topNotes?.length ? item.topNotes : local.topNotes || [];
    const heartNotes = item.heartNotes?.length ? item.heartNotes : local.heartNotes || [];
    const baseNotes = item.baseNotes?.length ? item.baseNotes : local.baseNotes || [];
    return {
      ...local,
      ...item,
      id: item.id || local.id || `viral-${slug}`,
      slug,
      category: item.category || GENDER_LABEL[item.gender] || local.category || "",
      fragranceFamily: item.fragranceFamily || local.fragranceFamily || "",
      topNotes,
      heartNotes,
      baseNotes,
      image: item.image || local.image,
      sortOrder: item.sortOrder ?? index,
    };
  });

  popularPerfumes.forEach((item) => {
    if (!seen.has(item.slug)) {
      merged.push(item);
    }
  });

  return merged;
};

export const familyName = (id) => FAMILY_BY_ID[id]?.name || "";

export const genderLabel = (gender) => GENDER_LABEL[gender] || "";

export const getPopularPerfumeBySlug = (slug, catalog = popularPerfumes) => {
  const resolved = POPULAR_SLUG_ALIASES[slug] || slug;
  return catalog.find((item) => item.slug === resolved) || popularPerfumeBySlug[resolved] || null;
};

export const hasFragranceNotes = (perfume) =>
  Boolean(
    perfume?.topNotes?.length ||
      perfume?.heartNotes?.length ||
      perfume?.baseNotes?.length,
  );

export const notesForScene = (perfume) => ({
  top: perfume?.topNotes || [],
  heart: perfume?.heartNotes || [],
  base: perfume?.baseNotes || [],
});

const searchHaystack = (perfume) => {
  const family = familyName(perfume.fragranceFamily);
  const notes = [
    ...(perfume.topNotes || []),
    ...(perfume.heartNotes || []),
    ...(perfume.baseNotes || []),
  ].join(" ");
  return `${perfume.name} ${perfume.brand} ${family} ${perfume.fragranceFamily} ${notes}`.toLowerCase();
};

export const matchesPopularQuery = (perfume, query) => {
  const needle = String(query || "").trim().toLowerCase();
  if (!needle) {
    return true;
  }
  return searchHaystack(perfume).includes(needle);
};

export const filterPopularPerfumes = ({
  catalog = popularPerfumes,
  gender = "all",
  family = "",
  brand = "",
  trending = false,
  query = "",
} = {}) => {
  const needle = String(query || "").trim().toLowerCase();

  return catalog.filter((perfume) => {
    if (!perfume.available) {
      return false;
    }
    if (gender && gender !== "all" && perfume.gender !== gender) {
      return false;
    }
    if (family && perfume.fragranceFamily !== family) {
      return false;
    }
    if (brand && perfume.brand !== brand) {
      return false;
    }
    if (trending && !perfume.trending) {
      return false;
    }
    if (needle && !searchHaystack(perfume).includes(needle)) {
      return false;
    }
    return true;
  });
};

export const sortPopularPerfumes = (list, sort = "featured", catalog = popularPerfumes) => {
  const items = [...list];

  if (sort === "name-asc") {
    return items.sort((a, b) => a.name.localeCompare(b.name, "en"));
  }
  if (sort === "name-desc") {
    return items.sort((a, b) => b.name.localeCompare(a.name, "en"));
  }
  if (sort === "trending") {
    return items.sort((a, b) => {
      if (a.trending !== b.trending) {
        return a.trending ? -1 : 1;
      }
      return originIndex(catalog, a) - originIndex(catalog, b);
    });
  }

  return items.sort((a, b) => {
    if (a.featured !== b.featured) {
      return a.featured ? -1 : 1;
    }
    return originIndex(catalog, a) - originIndex(catalog, b);
  });
};

export const queryPopularPerfumes = (filters, catalog = popularPerfumes) =>
  sortPopularPerfumes(filterPopularPerfumes({ ...filters, catalog }), filters?.sort, catalog);

const withBottles = (list = popularPerfumes) =>
  list.filter((item) => item.available);

export const populatedFamilyFilters = (list = popularPerfumes) => {
  const present = new Set(
    withBottles(list).map((item) => item.fragranceFamily).filter(Boolean),
  );
  return POPULAR_FRAGRANCE_FAMILIES.filter((family) => present.has(family.id));
};

export const populatedBrandFilters = (list = popularPerfumes) =>
  [
    ...new Set(withBottles(list).map((item) => item.brand).filter(Boolean)),
  ].sort((a, b) => a.localeCompare(b, "en"));

export const relatedPopularPerfumes = (perfume, limit = 4, catalog = popularPerfumes) => {
  if (!perfume) {
    return [];
  }

  const scored = catalog
    .filter((item) => item.id !== perfume.id && item.slug !== perfume.slug && item.available)
    .map((item) => {
      let score = 0;
      if (
        perfume.fragranceFamily &&
        item.fragranceFamily === perfume.fragranceFamily
      ) {
        score += 3;
      }
      if (item.gender === perfume.gender) {
        score += 2;
      }
      if (item.brand === perfume.brand) {
        score += 1;
      }
      return { item, score };
    })
    .filter((entry) => entry.score > 0)
    .sort((a, b) => {
      if (b.score !== a.score) {
        return b.score - a.score;
      }
      return originIndex(catalog, a.item) - originIndex(catalog, b.item);
    });

  return scored.slice(0, limit).map((entry) => entry.item);
};

export const popularCountLabel = (count) =>
  count === 1 ? "1 perfume" : `${count} perfumes`;
