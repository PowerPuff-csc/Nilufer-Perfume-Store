import { motion } from "framer-motion";
import { toggleLimited } from "../../lib/composition";
import { ease } from "../../lib/motion";

export default function NoteSelector({ notes, selected, onChange, max = 3 }) {
  return (
    <div className="note-selector">
      {notes.map((note, index) => {
        const active = selected.includes(note.id);
        return (
          <motion.button
            key={note.id}
            type="button"
            className={active ? "is-active" : ""}
            onClick={() => onChange(toggleLimited(selected, note.id, max))}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.03, duration: 0.4, ease }}
            aria-pressed={active}
          >
            <strong>{note.name}</strong>
            <span>{note.character}</span>
          </motion.button>
        );
      })}
    </div>
  );
}
