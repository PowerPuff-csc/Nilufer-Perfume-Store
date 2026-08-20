import {
  accentTones,
  baseNotes,
  heartNotes,
  intensities,
  labelTones,
  liquidTones,
  moods,
  noteIndex,
  occasions,
  recipients,
  topNotes,
} from "../data/fragranceNotes";
import { familyById, fragranceFamilies, scentReferences } from "../data/scentArchive";

const NOTE_LOOKUP = {
  top: topNotes,
  heart: heartNotes,
  base: baseNotes,
};

const joinNotes = (ids, stage) => {
  const list = NOTE_LOOKUP[stage] || [];
  return ids
    .map((id) => list.find((note) => note.id === id)?.name || id)
    .filter(Boolean);
};

const listPhrase = (items) => {
  if (!items.length) {
    return "";
  }
  if (items.length === 1) {
    return items[0].toLowerCase();
  }
  if (items.length === 2) {
    return `${items[0].toLowerCase()} and ${items[1].toLowerCase()}`;
  }
  return `${items
    .slice(0, -1)
    .map((item) => item.toLowerCase())
    .join(", ")}, and ${items.at(-1).toLowerCase()}`;
};

export const emptyDraft = () => ({
  recipient: "",
  moods: [],
  family: "",
  topNotes: [],
  heartNotes: [],
  baseNotes: [],
  intensity: "balanced",
  occasions: [],
  memory: "",
  liquidTone: "rose",
  labelTone: "cream",
  accentTone: "gold",
  name: "",
  sourceRef: "",
});

export const createDraftFromReference = (reference, familyId = "") => {
  const matchNote = (name, stage) => {
    const list = NOTE_LOOKUP[stage];
    const lower = name.toLowerCase();
    return (
      list.find((note) => lower.includes(note.name.toLowerCase()))?.id ||
      list.find((note) => lower.includes(note.id.replace("-", " ")))?.id ||
      null
    );
  };

  const pick = (names, stage, count = 2) =>
    names
      .map((name) => matchNote(name, stage))
      .filter(Boolean)
      .filter((id, index, all) => all.indexOf(id) === index)
      .slice(0, count);

  const intensity =
    reference.intensity >= 85
      ? "statement"
      : reference.intensity >= 70
        ? "intense"
        : reference.intensity >= 50
          ? "balanced"
          : "soft";

  const family = familyId || reference.families[0] || "";
  const liquid =
    liquidTones.find((tone) => tone.id === family)?.id ||
    familyById[family]?.id ||
    "rose";

  return {
    ...emptyDraft(),
    family,
    topNotes: pick(reference.topNotes, "top"),
    heartNotes: pick(reference.heartNotes, "heart"),
    baseNotes: pick(reference.baseNotes, "base"),
    intensity,
    occasions: reference.occasions.slice(0, 3),
    moods: (reference.styles || []).slice(0, 3),
    sourceRef: reference.id,
    liquidTone:
      liquidTones.find((tone) => familyById[family]?.liquid && tone.color === familyById[family].liquid)
        ?.id || (family === "woody" ? "amber" : family === "citrus" ? "gold" : liquid),
  };
};

export const createDraftFromFamily = (familyId) => ({
  ...emptyDraft(),
  family: familyId,
  liquidTone:
    {
      floral: "rose",
      amber: "amber",
      woody: "amber",
      fresh: "cream",
      citrus: "gold",
      gourmand: "amber",
      musk: "cream",
      fruity: "rose",
      aromatic: "fig",
      aquatic: "cream",
      leather: "ink",
      green: "fig",
      spicy: "amber",
      powdery: "cream",
    }[familyId] || "rose",
});

export const serializeDraft = (draft) => {
  const params = new URLSearchParams();
  if (draft.family) params.set("family", draft.family);
  if (draft.recipient) params.set("for", draft.recipient);
  if (draft.moods.length) params.set("moods", draft.moods.join(","));
  if (draft.topNotes.length) params.set("top", draft.topNotes.join(","));
  if (draft.heartNotes.length) params.set("heart", draft.heartNotes.join(","));
  if (draft.baseNotes.length) params.set("base", draft.baseNotes.join(","));
  if (draft.intensity) params.set("intensity", draft.intensity);
  if (draft.occasions.length) params.set("wear", draft.occasions.join(","));
  if (draft.name) params.set("name", draft.name);
  if (draft.sourceRef) params.set("ref", draft.sourceRef);
  return params.toString();
};

export const parseDraftParams = (search) => {
  const params = new URLSearchParams(search);
  const family = params.get("family") || "";
  const refId = params.get("ref") || "";
  const reference = scentReferences.find((item) => item.id === refId);

  let draft = reference
    ? createDraftFromReference(reference, family)
    : family
      ? createDraftFromFamily(family)
      : emptyDraft();

  const list = (key) =>
    (params.get(key) || "")
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);

  if (params.get("for")) draft = { ...draft, recipient: params.get("for") };
  if (params.get("moods")) draft = { ...draft, moods: list("moods").slice(0, 3) };
  if (params.get("top")) draft = { ...draft, topNotes: list("top").slice(0, 3) };
  if (params.get("heart")) draft = { ...draft, heartNotes: list("heart").slice(0, 3) };
  if (params.get("base")) draft = { ...draft, baseNotes: list("base").slice(0, 3) };
  if (params.get("intensity")) draft = { ...draft, intensity: params.get("intensity") };
  if (params.get("wear")) draft = { ...draft, occasions: list("wear") };
  if (params.get("name")) draft = { ...draft, name: params.get("name") };

  return { draft, reference: reference || null, started: Boolean(family || refId) };
};

export const composeDescription = (draft) => {
  const family = familyById[draft.family];
  const top = listPhrase(joinNotes(draft.topNotes, "top"));
  const heart = listPhrase(joinNotes(draft.heartNotes, "heart"));
  const base = listPhrase(joinNotes(draft.baseNotes, "base"));
  const opening = family
    ? family.id === "floral"
      ? "A luminous floral composition"
      : family.id === "woody"
        ? "A quietly grounded woody composition"
        : family.id === "amber"
          ? "A golden amber composition"
          : family.id === "fresh"
            ? "A clean, airy composition"
            : family.id === "citrus"
              ? "A sunlit citrus composition"
              : family.id === "gourmand"
                ? "A warm gourmand composition"
                : `A ${family.name.toLowerCase()} composition`
    : "A personal composition";

  const parts = [opening];
  if (top) parts.push(`opening with ${top}`);
  if (heart) parts.push(`${top ? "unfolding into" : "woven through"} ${heart}`);
  if (base) parts.push(`before settling into ${base}`);

  let text = parts[0];
  if (parts.length === 2) text = `${parts[0]} ${parts[1]}.`;
  else if (parts.length === 3) text = `${parts[0]} ${parts[1]}, ${parts[2]}.`;
  else if (parts.length === 4) text = `${parts[0]} ${parts[1]}, ${parts[2]}, ${parts[3]}.`;
  else text = `${opening}.`;

  if (draft.memory.trim()) {
    text += ` It was shaped around a memory: ${draft.memory.trim()}`;
    if (!text.endsWith(".")) text += ".";
  }

  return text;
};

export const attractionCopy = (reference) => {
  const familyNames = reference.families
    .map((id) => familyById[id]?.name.toLowerCase())
    .filter(Boolean);
  const heart = reference.heartNotes.slice(0, 2).map((note) => note.toLowerCase());
  const base = reference.baseNotes.slice(0, 2).map((note) => note.toLowerCase());

  return `You may be drawn to ${listPhrase(familyNames) || "this character"} — especially ${listPhrase(
    [...heart, ...base].slice(0, 3),
  )}.`;
};

export const profileFromDraft = (draft) => {
  const family = familyById[draft.family];
  const has = (id) =>
    [...draft.topNotes, ...draft.heartNotes, ...draft.baseNotes].includes(id);

  const clamp = (value) => Math.max(12, Math.min(96, Math.round(value)));

  return [
    {
      id: "fresh",
      label: "Fresh",
      value: clamp(
        (family?.id === "fresh" || family?.id === "citrus" || family?.id === "aquatic" ? 72 : 28) +
          (has("bergamot") || has("lemon") || has("mint") ? 18 : 0),
      ),
    },
    {
      id: "floral",
      label: "Floral",
      value: clamp(
        (family?.id === "floral" || family?.id === "powdery" ? 78 : 24) +
          (has("rose") || has("jasmine") || has("peony") ? 16 : 0),
      ),
    },
    {
      id: "sweet",
      label: "Sweet",
      value: clamp(
        (family?.id === "gourmand" || family?.id === "fruity" ? 74 : 22) +
          (has("vanilla") || has("tonka") || has("peach") ? 16 : 0),
      ),
    },
    {
      id: "woody",
      label: "Woody",
      value: clamp(
        (family?.id === "woody" || family?.id === "leather" ? 76 : 20) +
          (has("sandalwood") || has("cedar") || has("oud") ? 16 : 0),
      ),
    },
    {
      id: "warm",
      label: "Warm",
      value: clamp(
        (family?.id === "amber" || family?.id === "spicy" ? 80 : 26) +
          (has("amber") || has("cinnamon") || has("benzoin") ? 14 : 0),
      ),
    },
    {
      id: "musky",
      label: "Musky",
      value: clamp(
        (family?.id === "musk" || family?.id === "powdery" ? 74 : 24) +
          (has("musk") || has("cashmere") ? 18 : 0),
      ),
    },
    {
      id: "intensity",
      label: "Intensity",
      value: clamp(
        (intensities.find((item) => item.id === draft.intensity)?.richness || 0.62) * 100,
      ),
    },
  ];
};

export const bottleVisual = (draft) => {
  const family = familyById[draft.family];
  const liquid =
    liquidTones.find((tone) => tone.id === draft.liquidTone)?.color ||
    family?.liquid ||
    "#9c4a5a";
  const accent =
    accentTones.find((tone) => tone.id === draft.accentTone)?.color || "#c4a06a";
  const richness =
    intensities.find((item) => item.id === draft.intensity)?.richness || 0.62;
  const atmosphere =
    moods.find((mood) => draft.moods.includes(mood.id))?.atmosphere ||
    family?.atmosphere ||
    "rgba(176, 122, 62, 0.16)";

  return {
    liquid,
    accent,
    richness,
    atmosphere,
    labelTone: draft.labelTone || "cream",
    name: draft.name.trim() || "Untitled",
  };
};

export const searchArchive = (query) => {
  const q = query.trim().toLowerCase();
  if (!q) {
    return { families: [], notes: [], references: [] };
  }

  const families = fragranceFamilies.filter((family) => {
    const haystack = `${family.name} ${family.description} ${family.notes.join(" ")} ${family.mood.join(" ")}`.toLowerCase();
    return haystack.includes(q);
  });

  const notes = Object.values(noteIndex).filter((note, index, all) => {
    if (all.findIndex((item) => item.id === note.id) !== index) {
      return false;
    }
    return `${note.name} ${note.character}`.toLowerCase().includes(q);
  });

  const references = scentReferences.filter((item) => {
    const haystack = [
      item.name,
      item.house,
      ...item.families,
      ...item.topNotes,
      ...item.heartNotes,
      ...item.baseNotes,
    ]
      .join(" ")
      .toLowerCase();
    return haystack.includes(q);
  });

  return { families, notes, references };
};

export const filterReferences = (filters) =>
  scentReferences.filter((item) => {
    if (filters.family && !item.families.includes(filters.family)) {
      return false;
    }
    if (filters.note) {
      const notes = [...item.topNotes, ...item.heartNotes, ...item.baseNotes]
        .join(" ")
        .toLowerCase();
      if (!notes.includes(filters.note.toLowerCase())) {
        return false;
      }
    }
    if (filters.season && !item.seasons.includes(filters.season)) {
      return false;
    }
    if (filters.time && filters.time !== "both" && item.time !== "both" && item.time !== filters.time) {
      return false;
    }
    if (filters.style && !(item.styles || []).includes(filters.style)) {
      return false;
    }
    if (typeof filters.freshMin === "number" && item.freshness < filters.freshMin) {
      return false;
    }
    if (typeof filters.sweetMin === "number" && item.sweetness < filters.sweetMin) {
      return false;
    }
    if (typeof filters.warmMin === "number" && item.warmth < filters.warmMin) {
      return false;
    }
    if (filters.intensity && item.intensity < filters.intensity) {
      return false;
    }
    return true;
  });

export const toggleLimited = (list, value, max = 3) => {
  if (list.includes(value)) {
    return list.filter((item) => item !== value);
  }
  if (list.length >= max) {
    return list;
  }
  return [...list, value];
};

export const draftToPayload = (draft) => ({
  name: draft.name.trim() || "Untitled composition",
  recipient: draft.recipient,
  moods: draft.moods,
  families: draft.family ? [draft.family] : [],
  topNotes: joinNotes(draft.topNotes, "top"),
  heartNotes: joinNotes(draft.heartNotes, "heart"),
  baseNotes: joinNotes(draft.baseNotes, "base"),
  intensity: draft.intensity,
  occasions: draft.occasions,
  memory: draft.memory,
  bottleOptions: {
    liquidTone: draft.liquidTone,
    labelTone: draft.labelTone,
    accentTone: draft.accentTone,
  },
  sourceRef: draft.sourceRef || null,
});

export const labelFor = {
  recipient: (id) => recipients.find((item) => item.id === id)?.label || id,
  mood: (id) => moods.find((item) => item.id === id)?.label || id,
  family: (id) => familyById[id]?.name || id,
  intensity: (id) => intensities.find((item) => item.id === id)?.label || id,
  occasion: (id) => occasions.find((item) => item.id === id)?.label || id,
  note: (id) => noteIndex[id]?.name || id,
  liquid: (id) => liquidTones.find((item) => item.id === id)?.label || id,
  label: (id) => labelTones.find((item) => item.id === id)?.label || id,
  accent: (id) => accentTones.find((item) => item.id === id)?.label || id,
};

export const STORAGE_KEY = "nilufer-composition";
