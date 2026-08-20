import { memo } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import GlareHover from "../../bits/GlareHover";
import SpotlightCard from "../../bits/SpotlightCard";
import { familyName, genderLabel } from "../../lib/popularPerfumes";
import { ease } from "../../lib/motion";
import PerfumeImage from "./PerfumeImage";

function PopularPerfumeCard({ perfume, index = 0 }) {
  const family = familyName(perfume.fragranceFamily);
  const meta = family || genderLabel(perfume.gender);

  return (
    <motion.article
      className="popular-card"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        delay: Math.min(index, 6) * 0.07,
        duration: 0.9,
        ease,
      }}
    >
      <SpotlightCard className="product-spotlight">
        <Link to={`/shop/${perfume.slug}`}>
          <div className="product-visual popular-card-visual">
            <GlareHover
              width="100%"
              height="100%"
              background="transparent"
              borderColor="transparent"
              borderRadius="0px"
              glareColor="#fff8ee"
              glareOpacity={0.22}
              className="product-glare"
            >
              <PerfumeImage
                perfume={perfume}
                sizes="(max-width: 760px) 92vw, (max-width: 1180px) 46vw, 32vw"
              />
            </GlareHover>
            <div className="popular-card-floor" aria-hidden="true" />
            <div className="product-image-shade" />
            <span className="product-number">
              {String(index + 1).padStart(2, "0")}
            </span>
            {perfume.trending ? (
              <span className="popular-badge">Trending in Lebanon</span>
            ) : null}
          </div>
          <small>{perfume.brand}</small>
          <h3>{perfume.name}</h3>
        </Link>
        {meta ? (
          <div className="price">
            <span>{meta}</span>
          </div>
        ) : null}
      </SpotlightCard>
    </motion.article>
  );
}

export default memo(PopularPerfumeCard);
