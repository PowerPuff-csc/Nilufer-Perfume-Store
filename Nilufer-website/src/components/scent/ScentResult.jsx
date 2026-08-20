import { motion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import FadeContent from "../../bits/FadeContent";
import Magnet from "../../bits/Magnet";
import { familyById } from "../../data/scentArchive";
import { composeDescription, labelFor, profileFromDraft } from "../../lib/composition";
import { ease } from "../../lib/motion";
import SparklesText from "../../magic/SparklesText";

export default function ScentResult({
  draft,
  revealed,
  onBack,
  onRequest,
  onSave,
  onShare,
  onRestart,
  status,
}) {
  const family = familyById[draft.family];
  const profile = profileFromDraft(draft);
  const description = composeDescription(draft);

  return (
    <FadeContent
      className={`scent-result ${revealed ? "is-revealed" : ""}`}
      blur
      duration={0.85}
    >
      <p className="eyebrow">Your NİLÜFER composition</p>
      <h2>
        {revealed ? (
          <SparklesText sparklesCount={6} colors={{ first: "#f3debf", second: "#e8b4a0" }}>
            {draft.name.trim() || "Untitled"}
          </SparklesText>
        ) : (
          draft.name.trim() || "Untitled"
        )}
      </h2>
      <p className="lead">{description}</p>

      <dl className="scent-result-meta">
        <div>
          <dt>Top</dt>
          <dd>{draft.topNotes.map(labelFor.note).join(" · ") || "—"}</dd>
        </div>
        <div>
          <dt>Heart</dt>
          <dd>{draft.heartNotes.map(labelFor.note).join(" · ") || "—"}</dd>
        </div>
        <div>
          <dt>Base</dt>
          <dd>{draft.baseNotes.map(labelFor.note).join(" · ") || "—"}</dd>
        </div>
        <div>
          <dt>Family</dt>
          <dd>{family?.name || "—"}</dd>
        </div>
        <div>
          <dt>Mood</dt>
          <dd>{draft.moods.map(labelFor.mood).join(" · ") || "—"}</dd>
        </div>
        <div>
          <dt>Intensity</dt>
          <dd>{labelFor.intensity(draft.intensity)}</dd>
        </div>
        <div>
          <dt>Occasion</dt>
          <dd>{draft.occasions.map(labelFor.occasion).join(" · ") || "—"}</dd>
        </div>
      </dl>

      <ul className="scent-meters scent-result-profile">
        {profile.map((item, index) => (
          <motion.li
            key={item.id}
            initial={{ opacity: 0, x: -12 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.12 + index * 0.05, duration: 0.45, ease }}
          >
            <span>{item.label}</span>
            <b>
              <i style={{ width: `${item.value}%` }} />
            </b>
          </motion.li>
        ))}
      </ul>

      {status && <p className="scent-result-status">{status}</p>}

      <div className="scent-result-actions">
        <button type="button" className="atelier-btn atelier-btn-ghost" onClick={onBack}>
          Back
        </button>
        <Magnet padding={20} magnetStrength={3}>
          <button type="button" className="atelier-btn" onClick={onRequest}>
            Request this perfume
            <ArrowUpRight size={15} />
          </button>
        </Magnet>
        <button type="button" className="atelier-btn atelier-btn-ghost" onClick={onSave}>
          Save
        </button>
        <button type="button" className="atelier-btn atelier-btn-ghost" onClick={onShare}>
          Share
        </button>
        <button type="button" className="atelier-btn atelier-btn-ghost" onClick={onRestart}>
          Start again
        </button>
      </div>
    </FadeContent>
  );
}
