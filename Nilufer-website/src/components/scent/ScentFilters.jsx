import { AnimatePresence, motion } from "framer-motion";
import { SlidersHorizontal, X } from "lucide-react";
import { useState } from "react";
import { fragranceFamilies } from "../../data/scentArchive";
import { ease } from "../../lib/motion";

const seasons = ["spring", "summer", "autumn", "winter"];
const times = [
  ["", "Any hour"],
  ["day", "Day"],
  ["night", "Night"],
];
const styles = ["elegant", "romantic", "fresh", "mysterious", "seductive", "clean", "bold"];

export default function ScentFilters({ filters, onChange }) {
  const [open, setOpen] = useState(false);

  const set = (key, value) => onChange({ ...filters, [key]: value });

  const body = (
    <div className="scent-filter-groups">
      <label>
        <span>Family</span>
        <select
          value={filters.family}
          onChange={(event) => set("family", event.target.value)}
        >
          <option value="">All families</option>
          {fragranceFamilies.map((family) => (
            <option key={family.id} value={family.id}>
              {family.name}
            </option>
          ))}
        </select>
      </label>
      <label>
        <span>Note</span>
        <input
          type="search"
          value={filters.note}
          onChange={(event) => set("note", event.target.value)}
          placeholder="Rose, oud, vanilla..."
        />
      </label>
      <label>
        <span>Season</span>
        <select
          value={filters.season}
          onChange={(event) => set("season", event.target.value)}
        >
          <option value="">All seasons</option>
          {seasons.map((season) => (
            <option key={season} value={season}>
              {season}
            </option>
          ))}
        </select>
      </label>
      <label>
        <span>Day / Night</span>
        <select
          value={filters.time}
          onChange={(event) => set("time", event.target.value)}
        >
          {times.map(([value, label]) => (
            <option key={label} value={value}>
              {label}
            </option>
          ))}
        </select>
      </label>
      <label>
        <span>Style</span>
        <select
          value={filters.style}
          onChange={(event) => set("style", event.target.value)}
        >
          <option value="">All styles</option>
          {styles.map((style) => (
            <option key={style} value={style}>
              {style}
            </option>
          ))}
        </select>
      </label>
      <label>
        <span>Intensity</span>
        <input
          type="range"
          min="0"
          max="90"
          step="10"
          value={filters.intensity || 0}
          onChange={(event) => set("intensity", Number(event.target.value))}
        />
      </label>
    </div>
  );

  return (
    <div className="scent-filters">
      <div className="scent-filters-desktop">{body}</div>
      <button
        type="button"
        className="scent-filters-toggle"
        onClick={() => setOpen(true)}
      >
        <SlidersHorizontal size={15} />
        Refine
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            className="scent-filter-sheet"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3, ease }}
          >
            <motion.aside
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ duration: 0.45, ease }}
              role="dialog"
              aria-label="Archive filters"
            >
              <header>
                <p className="eyebrow">Refine the archive</p>
                <button type="button" onClick={() => setOpen(false)} aria-label="Close filters">
                  <X size={18} />
                </button>
              </header>
              {body}
              <button type="button" className="button" onClick={() => setOpen(false)}>
                View results
              </button>
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
