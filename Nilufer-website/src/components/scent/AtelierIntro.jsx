import { motion } from "framer-motion";
import BlurText from "../../bits/BlurText";
import FadeContent from "../../bits/FadeContent";
import ShinyText from "../../bits/ShinyText";
import { ease } from "../../lib/motion";

export default function AtelierIntro({ onBegin, inspiredBy }) {
  return (
    <motion.div
      className="atelier-intro"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.6, ease }}
    >
      <p className="eyebrow">
        <ShinyText text="The NİLÜFER atelier" />
      </p>
      <h1>
        <BlurText text="Compose a fragrance" />
        <BlurText text="that belongs only to you." delay={140} />
      </h1>
      <FadeContent blur duration={0.9} delay={0.15}>
        <p className="lead">Shape your scent through memory, mood and instinct.</p>
      </FadeContent>
      {inspiredBy && (
        <p className="atelier-inspired">Inspired by {inspiredBy}.</p>
      )}
      <button type="button" className="atelier-btn" onClick={onBegin}>
        Begin your composition
      </button>
      <p className="atelier-whisper">Your scent. Your story. Your NİLÜFER.</p>
    </motion.div>
  );
}
