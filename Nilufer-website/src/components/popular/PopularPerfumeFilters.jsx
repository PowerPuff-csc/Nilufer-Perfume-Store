import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { POPULAR_GENDERS } from "../../data/popularPerfumes";
import { familyName, genderLabel } from "../../lib/popularPerfumes";
import { ease } from "../../lib/motion";

const SORTS = [
  { id: "featured", name: "Featured" },
  { id: "trending", name: "Trending" },
  { id: "name-asc", name: "Name A–Z" },
  { id: "name-desc", name: "Name Z–A" },
];

function refineLabel(filters) {
  if (filters.trending) {
    return "Trending in Lebanon";
  }
  if (filters.brand) {
    return filters.brand;
  }
  if (filters.family) {
    return familyName(filters.family);
  }
  if (filters.gender && filters.gender !== "all") {
    return genderLabel(filters.gender);
  }
  return "All";
}

function FilterBody({ filters, onChange, families, brands, resultLabel }) {
  const set = (key, value) => onChange({ ...filters, [key]: value });

  return (
    <div className="popular-filter-groups">
      <fieldset>
        <legend>Gender</legend>
        <div className="popular-chip-row">
          {POPULAR_GENDERS.map((item) => (
            <button
              key={item.id}
              type="button"
              className={filters.gender === item.id ? "is-active" : ""}
              onClick={() => set("gender", item.id)}
            >
              {item.name}
            </button>
          ))}
        </div>
      </fieldset>

      {families.length > 0 ? (
        <fieldset>
          <legend>Fragrance family</legend>
          <div className="popular-chip-row">
            <button
              type="button"
              className={!filters.family ? "is-active" : ""}
              onClick={() => set("family", "")}
            >
              All
            </button>
            {families.map((family) => (
              <button
                key={family.id}
                type="button"
                className={filters.family === family.id ? "is-active" : ""}
                onClick={() => set("family", family.id)}
              >
                {family.name}
              </button>
            ))}
          </div>
        </fieldset>
      ) : null}

      <fieldset>
        <legend>Collection</legend>
        <div className="popular-chip-row">
          <button
            type="button"
            className={!filters.trending ? "is-active" : ""}
            onClick={() => set("trending", false)}
          >
            All
          </button>
          <button
            type="button"
            className={filters.trending ? "is-active" : ""}
            onClick={() => set("trending", true)}
          >
            Trending in Lebanon
          </button>
        </div>
      </fieldset>

      {brands.length > 0 ? (
        <label className="popular-select-field">
          <span>Brand</span>
          <select
            value={filters.brand}
            onChange={(event) => set("brand", event.target.value)}
          >
            <option value="">All brands</option>
            {brands.map((brand) => (
              <option key={brand} value={brand}>
                {brand}
              </option>
            ))}
          </select>
        </label>
      ) : null}

      <label className="popular-select-field">
        <span>Sort</span>
        <select
          value={filters.sort}
          onChange={(event) => set("sort", event.target.value)}
        >
          {SORTS.map((item) => (
            <option key={item.id} value={item.id}>
              {item.name}
            </option>
          ))}
        </select>
      </label>

      <p className="popular-filter-count">{resultLabel}</p>
    </div>
  );
}

export default function PopularPerfumeFilters({
  filters,
  onChange,
  families,
  brands,
  resultLabel,
  open,
  onOpen,
  onClose,
}) {
  const filterRef = useRef(null);
  const menuRef = useRef(null);
  const sheetRef = useRef(null);
  const [menuBox, setMenuBox] = useState(null);
  const activeLabel = refineLabel(filters);

  useEffect(() => {
    if (!open) {
      setMenuBox(null);
      return undefined;
    }

    const placeMenu = () => {
      const toggle = filterRef.current?.querySelector(".shop-filter-toggle");
      if (!toggle) {
        return;
      }

      const rect = toggle.getBoundingClientRect();
      setMenuBox({
        top: rect.bottom + 6,
        right: Math.max(16, window.innerWidth - rect.right),
        width: Math.min(460, Math.max(rect.width, window.innerWidth - 32)),
      });
    };

    const onPointerDown = (event) => {
      const target = event.target;
      if (
        filterRef.current?.contains(target) ||
        menuRef.current?.contains(target) ||
        sheetRef.current?.contains(target)
      ) {
        return;
      }
      onClose();
    };

    const onKeyDown = (event) => {
      if (event.key === "Escape") {
        onClose();
      }
    };

    placeMenu();
    window.addEventListener("resize", placeMenu);
    window.addEventListener("scroll", placeMenu, true);
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);

    return () => {
      window.removeEventListener("resize", placeMenu);
      window.removeEventListener("scroll", placeMenu, true);
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open, onClose]);

  const body = (
    <FilterBody
      filters={filters}
      onChange={onChange}
      families={families}
      brands={brands}
      resultLabel={resultLabel}
    />
  );

  return (
    <div
      className={`shop-filter popular-shop-filter${open ? " is-open" : ""}`}
      ref={filterRef}
    >
      <button
        className="shop-filter-toggle"
        type="button"
        aria-expanded={open}
        aria-haspopup="dialog"
        onClick={() => (open ? onClose() : onOpen())}
      >
        <span>
          <small>Refine</small>
          {activeLabel}
        </span>
        <ChevronDown size={16} strokeWidth={1.75} />
      </button>

      {typeof document !== "undefined"
        ? createPortal(
            <>
              {open && menuBox ? (
                <div
                  ref={menuRef}
                  className="shop-filter-menu popular-filter-menu popular-filter-menu-portaled"
                  role="dialog"
                  aria-label="Perfume filters"
                  style={{
                    top: menuBox.top,
                    right: menuBox.right,
                    width: menuBox.width,
                  }}
                >
                  {body}
                </div>
              ) : null}

              <AnimatePresence>
                {open ? (
                  <motion.div
                    ref={sheetRef}
                    className="popular-filter-sheet"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.3, ease }}
                    onClick={onClose}
                  >
                    <motion.aside
                      initial={{ y: "100%" }}
                      animate={{ y: 0 }}
                      exit={{ y: "100%" }}
                      transition={{ duration: 0.45, ease }}
                      role="dialog"
                      aria-modal="true"
                      aria-label="Perfume filters"
                      onClick={(event) => event.stopPropagation()}
                    >
                      <header>
                        <p className="eyebrow">Refine</p>
                        <button type="button" onClick={onClose} aria-label="Close filters">
                          <X size={18} />
                        </button>
                      </header>
                      {body}
                      <button className="button" type="button" onClick={onClose}>
                        View {resultLabel}
                      </button>
                    </motion.aside>
                  </motion.div>
                ) : null}
              </AnimatePresence>
            </>,
            document.body,
          )
        : null}
    </div>
  );
}
