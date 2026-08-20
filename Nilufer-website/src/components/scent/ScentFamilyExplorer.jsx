import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { fragranceFamilies } from "../../data/scentArchive";
import { ease } from "../../lib/motion";

export default function ScentFamilyExplorer({
  activeId,
  onSelect,
  references = [],
}) {
  const family =
    fragranceFamilies.find((item) => item.id === activeId) || fragranceFamilies[0];
  const related = references
    .filter((item) => item.families.includes(family.id))
    .slice(0, 4);

  return (
    <section className="scent-families" style={{ "--family-glow": family.atmosphere }}>
      <div className="scent-family-index">
        <p className="eyebrow">Fragrance families</p>
        <h2>A library of character.</h2>
        <ul>
          {fragranceFamilies.map((item, index) => (
            <li key={item.id}>
              <button
                type="button"
                className={item.id === family.id ? "is-active" : ""}
                onClick={() => onSelect(item.id)}
              >
                <span>{String(index + 1).padStart(2, "0")}</span>
                {item.name}
              </button>
            </li>
          ))}
        </ul>
      </div>

      <motion.article
        key={family.id}
        className="scent-family-panel"
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease }}
      >
        <p className="eyebrow">{family.season}</p>
        <h3>{family.name}</h3>
        <p className="lead">{family.description}</p>
        <p className="scent-family-mood">{family.mood.join(" · ")}</p>
        <div className="scent-family-notes">
          {family.notes.map((note) => (
            <span key={note}>{note}</span>
          ))}
        </div>
        <p>{family.character}</p>
        {related.length > 0 && (
          <p className="scent-family-refs">
            In conversation with {related.map((item) => item.name).join(", ")}.
          </p>
        )}
        <Link className="button" to={`/create-your-scent?family=${family.id}`}>
          Create a scent from this family
        </Link>
      </motion.article>
    </section>
  );
}
