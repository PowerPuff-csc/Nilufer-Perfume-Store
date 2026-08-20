import { AnimatePresence, motion } from "framer-motion";
import { Search, X } from "lucide-react";
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { fragranceFamilies } from "../../data/scentArchive";
import { searchArchive } from "../../lib/composition";
import { ease } from "../../lib/motion";

export default function ScentSearch({ onSelectReference }) {
  const [query, setQuery] = useState("");
  const results = useMemo(() => searchArchive(query), [query]);
  const open =
    query.trim().length > 1 &&
    (results.families.length || results.notes.length || results.references.length);

  return (
    <div className="scent-search">
      <label className="scent-search-field">
        <Search size={16} aria-hidden="true" />
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search a perfume, note or fragrance family..."
          aria-label="Search the scent archive"
        />
        {query && (
          <button type="button" onClick={() => setQuery("")} aria-label="Clear search">
            <X size={14} />
          </button>
        )}
      </label>

      <AnimatePresence>
        {open && (
          <motion.div
            className="scent-search-results"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.35, ease }}
          >
            {results.families.length > 0 && (
              <section>
                <p className="eyebrow">Families</p>
                {results.families.map((family) => (
                  <Link
                    key={family.id}
                    to={`/create-your-scent?family=${family.id}`}
                    className="scent-search-row"
                  >
                    <strong>{family.name}</strong>
                    <span>{family.character}</span>
                  </Link>
                ))}
              </section>
            )}

            {results.notes.length > 0 && (
              <section>
                <p className="eyebrow">Notes</p>
                {results.notes.slice(0, 6).map((note) => (
                  <button
                    key={note.id}
                    type="button"
                    className="scent-search-row"
                    onClick={() =>
                      onSelectReference?.({
                        type: "note",
                        value: note.name,
                      })
                    }
                  >
                    <strong>{note.name}</strong>
                    <span>{note.character}</span>
                  </button>
                ))}
              </section>
            )}

            {results.references.length > 0 && (
              <section>
                <p className="eyebrow">References</p>
                {results.references.slice(0, 8).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className="scent-search-row"
                    onClick={() => {
                      onSelectReference?.(item);
                      setQuery("");
                    }}
                  >
                    <strong>{item.name}</strong>
                    <span>
                      {item.house}
                      {fragranceFamilies.find((family) => family.id === item.families[0])
                        ? ` · ${fragranceFamilies.find((family) => family.id === item.families[0]).name}`
                        : ""}
                    </span>
                  </button>
                ))}
              </section>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
