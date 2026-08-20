import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import Marquee from "../components/Marquee";
import BlurText from "../bits/BlurText";
import FadeContent from "../bits/FadeContent";
import Magnet from "../bits/Magnet";
import Noise from "../bits/Noise";
import ShinyText from "../bits/ShinyText";
import { useCatalog } from "../context/CatalogContext";
import SeoHead from "../components/SeoHead";
import { expressionLabel } from "../lib/format";
import { ease } from "../lib/motion";

export default function Home() {
  const { products } = useCatalog();
  const countLabel = expressionLabel(products.length || 0);

  return (
    <>
      <SeoHead
        title="Lebanese Fragrance House"
        description="NİLÜFER is a Lebanese fragrance house. Perfume, memory and ritual — composed in Beirut."
        path="/"
      />
      <section className="cinema-hero">
        <Noise patternAlpha={14} patternRefreshInterval={4} />

        <motion.div
          className="cinema-copy"
          initial={{ opacity: 0, y: 38 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{
            duration: 1.25,
            ease,
          }}
        >
          <p className="eyebrow">
            <ShinyText text="Lebanese Fragrance House · Est. 2026" />
          </p>

          <h1>
            <BlurText text="Where fragrance" />
            <BlurText text="comes into bloom." delay={160} />
          </h1>

          <FadeContent blur duration={1.15} delay={0.25}>
            <p className="lead">
              Perfume, memory and ritual — composed to feel intimate,
              luminous and quietly unforgettable.
            </p>
          </FadeContent>

          <Magnet padding={70} magnetStrength={4}>
            <Link className="cinema-link" to="/collection">
              Discover the collection
              <ArrowUpRight size={15} />
            </Link>
          </Magnet>
        </motion.div>

        <motion.span
          className="scroll-cue"
          animate={{ y: [0, 8, 0] }}
          transition={{
            duration: 2.2,
            repeat: Infinity,
          }}
        >
          SCROLL TO ENTER
        </motion.span>
      </section>

      <Marquee />

      <section className="cinema-chapter lily-chapter">
        <Noise patternAlpha={10} patternRefreshInterval={5} />

        <FadeContent className="chapter-copy right" blur duration={1.1}>
          <p className="eyebrow">
            <ShinyText text="Chapter I · The Name" />
          </p>

          <h2>
            <BlurText text="A flower that opens" direction="bottom" />
            <BlurText text="by its own hour." delay={140} direction="bottom" />
          </h2>

          <p>
            NİLÜFER takes its name from the water lily —
            quiet, patient and absolute.
          </p>
        </FadeContent>
      </section>

      <section className="cinema-quote">
        <Noise patternAlpha={8} patternRefreshInterval={6} />

        <h2 className="cinema-quote-title">
          <BlurText text="“A fragrance is a memory" />
          <BlurText text="the body keeps.”" delay={180} />
        </h2>
      </section>

      <section className="cinema-chapter collection-chapter">
        <Noise patternAlpha={10} patternRefreshInterval={5} />

        <FadeContent className="chapter-copy" blur duration={1.1}>
          <p className="eyebrow">
            <ShinyText text="Chapter II · The Collection" />
          </p>

          <h2>
            <BlurText text={`${countLabel}.`} />
            <BlurText text="One quiet signature." delay={140} />
          </h2>

          <Magnet padding={70} magnetStrength={4}>
            <Link className="cinema-link" to="/collection">
              Meet the fragrances
              <ArrowUpRight size={15} />
            </Link>
          </Magnet>
        </FadeContent>
      </section>
    </>
  );
}
