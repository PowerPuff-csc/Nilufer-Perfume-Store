import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Heart, Plus } from "lucide-react";
import BlurText from "../bits/BlurText";
import GlareHover from "../bits/GlareHover";
import Magnet from "../bits/Magnet";
import SpotlightCard from "../bits/SpotlightCard";
import TiltedCard from "../bits/TiltedCard";
import { useBag } from "../context/BagContext";
import { useCatalog } from "../context/CatalogContext";
import { useProductTransition } from "../context/ProductTransitionContext";
import { useWishlist } from "../context/WishlistContext";
import { formatMoney } from "../lib/format";
import { ease } from "../lib/motion";
import { prefersReducedMotion } from "../lib/productVisuals";

export default function Products({
  title = "Begin with a signature.",
  variant = "default",
}) {
  const { products, loading, error } = useCatalog();
  const { add } = useBag();
  const { has, toggle } = useWishlist();
  const { startFromCard } = useProductTransition();
  const navigate = useNavigate();

  return (
    <section
      className={
        variant === "scene"
          ? "collection-products"
          : variant === "stage"
            ? "section signature-stage"
            : "section"
      }
    >
      {variant !== "scene" && (
        <>
          <p className="eyebrow">The atelier selection</p>
          <h2>
            <BlurText text={title} direction="bottom" />
          </h2>
        </>
      )}

      {loading && <p className="status-message">The collection is opening…</p>}
      {error && <p className="status-message status-error">{error}</p>}
      {!loading && !error && products.length === 0 && (
        <p className="status-message">
          No fragrances are published yet. Please check back soon.
        </p>
      )}

      <div
        className="products"
        style={
          variant === "stage"
            ? { "--signature-cols": Math.min(products.length || 1, 4) }
            : undefined
        }
      >
        {products.map((product, index) => (
          <motion.article
            key={product.slug}
            initial={{ opacity: 0, y: 25 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{
              delay: index * 0.08,
              duration: 0.8,
              ease,
            }}
          >
            <SpotlightCard className="product-spotlight">
              <Link
                to={`/product/${product.slug}`}
                onClick={(event) => {
                  const imageEl = event.currentTarget.querySelector("img");
                  if (startFromCard({ event, product, imageEl })) {
                    navigate(`/product/${product.slug}`);
                  }
                }}
              >
                <TiltedCard
                  className="product-tilt"
                  rotateAmplitude={9}
                  scaleOnHover={1.03}
                  showMobileWarning={false}
                  showTooltip={false}
                  captionText={product.name}
                >
                  <div className="product-visual">
                  <GlareHover
                    width="100%"
                    height="100%"
                    background="transparent"
                    borderColor="transparent"
                    borderRadius="0px"
                    glareColor="#fff8ee"
                    glareOpacity={0.26}
                    className="product-glare"
                  >
                    <motion.img
                      src={product.image}
                      alt={`${product.name} perfume`}
                      loading="lazy"
                      data-product-transition-id={product.id}
                      whileHover={
                        prefersReducedMotion() ? undefined : { scale: 1.045 }
                      }
                      transition={{
                        duration: 0.9,
                        ease,
                      }}
                    />
                  </GlareHover>

                  <div className="product-image-shade" />

                  <span className="product-number">
                    {String(index + 1).padStart(2, "0")}
                    </span>
                  </div>
                </TiltedCard>

                <small>{product.line}</small>
                <h3>{product.name}</h3>
                <p>{product.notes}</p>
              </Link>

              <div className="price">
                <span>{formatMoney(product.price, product.currency)}</span>
                <button
                  type="button"
                  className={`wish-button ${has(product) ? "is-saved" : ""}`}
                  aria-label={`Save ${product.name}`}
                  onClick={() => toggle(product)}
                >
                  <Heart size={14} />
                </button>

                <Magnet padding={36} magnetStrength={2.8}>
                  <button
                    onClick={() => add(product)}
                    aria-label={`Add ${product.name} to bag`}
                    disabled={!product.variantId}
                  >
                    <Plus size={16} />
                  </button>
                </Magnet>
              </div>
            </SpotlightCard>
          </motion.article>
        ))}
      </div>
    </section>
  );
}
