import { motion } from "framer-motion";
import { ease } from "../lib/motion";

export default function PageTransition({
  children,
  pageKey,
  cinematic = false,
}) {
  return (
    <motion.div
      key={pageKey}
      className="page-transition"
      initial={cinematic ? { opacity: 0 } : { opacity: 0, y: 28 }}
      animate={{ opacity: 1, y: 0 }}
      exit={cinematic ? { opacity: 0 } : { opacity: 0, y: -18 }}
      transition={{ duration: cinematic ? 0.32 : 0.55, ease }}
    >
      {children}
    </motion.div>
  );
}
