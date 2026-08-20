import { progressStages } from "../../data/fragranceNotes";

const STEP_TO_STAGE = [
  "intro",
  "mood",
  "mood",
  "family",
  "top",
  "heart",
  "base",
  "intensity",
  "memory",
  "memory",
  "bottle",
  "reveal",
];

export default function CompositionProgress({ step }) {
  const active = STEP_TO_STAGE[step] || "intro";

  return (
    <ol className="composition-progress" aria-label="Composition progress">
      {progressStages.map((stage) => (
        <li key={stage.id} className={stage.id === active ? "is-active" : ""}>
          <span>{stage.label}</span>
        </li>
      ))}
    </ol>
  );
}
