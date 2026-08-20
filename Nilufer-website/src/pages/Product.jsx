import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Heart, Minus, Plus, ShoppingBag } from "lucide-react";
import { getProductBySlug } from "../api/catalog";
import BottleFigure from "../components/product/BottleFigure";
import FragranceNotesScene from "../components/product/FragranceNotesScene";
import { useBag } from "../context/BagContext";
import { useCatalog } from "../context/CatalogContext";
import { useProductTransition } from "../context/ProductTransitionContext";
import { useWishlist } from "../context/WishlistContext";
import { formatMoney } from "../lib/format";
import { mapProduct } from "../lib/products";
import {
  atmosphereFor,
  notesByStage,
  sceneImageFor,
} from "../lib/productVisuals";
import SeoHead from "../components/SeoHead";

export default function Product() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { add } = useBag();
  const { has, toggle } = useWishlist();
  const { setDestination } = useProductTransition();
  const { products } = useCatalog();
  const cached = products.find((item) => item.slug === slug) || null;
  const [product, setProduct] = useState(cached);
  const [qty, setQty] = useState(1);
  const [loading, setLoading] = useState(!cached);
  const [error, setError] = useState("");

  const handleBack = () => {
    if (window.history.state?.idx > 0) {
      navigate(-1);
      return;
    }

    navigate("/collection");
  };

  useEffect(() => {
    let active = true;
    setError("");
    setQty(1);
    if (!cached) {
      setLoading(true);
    }

    getProductBySlug(slug)
      .then((data) => {
        if (!active) {
          return;
        }
        if (!data) {
          setProduct(null);
          setError("This fragrance could not be found.");
          return;
        }
        setProduct(mapProduct(data));
      })
      .catch((err) => {
        if (active) {
          setProduct(null);
          setError(err.message || "This fragrance could not be found.");
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [slug]);

  if (loading && !product) {
    return (
      <main className="product-cinema product-cinema-loading">
        <p className="status-message">Preparing this fragrance…</p>
      </main>
    );
  }

  if (error || !product) {
    return (
      <main className="product-page">
        <div className="product-details">
          <p className="eyebrow">NİLÜFER</p>
          <h1>Not yet in bloom.</h1>
          <p className="lead">{error || "This fragrance could not be found."}</p>
          <button className="button" type="button" onClick={handleBack}>
            <ArrowLeft size={15} />
            Back to the collection
          </button>
        </div>
      </main>
    );
  }

  const notes = notesByStage(product);
  const atmosphere = atmosphereFor(product);
  const scene = sceneImageFor(product);

  return (
    <main
      className="product-cinema is-static"
      style={{
        ["--product-glow"]: atmosphere.glow,
        ["--product-from"]: atmosphere.from,
        ["--product-to"]: atmosphere.to,
      }}
    >
      <SeoHead
        title={product.name}
        description={product.text || product.subtitle || "A NİLÜFER fragrance composed in Beirut."}
        path={`/product/${product.slug}`}
        image={scene}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "Product",
            name: product.name,
            description: product.text || product.subtitle,
            image: scene?.startsWith("http") ? scene : `${window.location.origin}${scene}`,
            brand: { "@type": "Brand", name: "NİLÜFER" },
            offers: {
              "@type": "Offer",
              priceCurrency: product.currency || "USD",
              price: product.price,
              availability: "https://schema.org/InStock",
            },
          }).replace(/</g, "\\u003c"),
        }}
      />

      <div
        className="product-cinema-atmosphere"
        style={{ backgroundImage: `url('${scene}')` }}
      />

      <div className="product-cinema-pin">
        <div className="product-cinema-copy">
          <button className="product-back" type="button" onClick={handleBack}>
            <ArrowLeft size={15} />
            Back
          </button>
          <p className="eyebrow product-cinema-line">
            {product.line || "NİLÜFER"}
          </p>
          <h1 className="product-cinema-title">
            <span>{product.name}</span>
          </h1>
          <p className="lead product-cinema-text">{product.text}</p>
          <p className="product-cinema-price">
            {formatMoney(product.price, product.currency)}
          </p>
          <div className="product-cinema-cta">
            <div className="quantity">
              <button
                type="button"
                onClick={() => setQty(Math.max(1, qty - 1))}
                aria-label="Decrease quantity"
              >
                <Minus size={14} />
              </button>
              <span>{qty}</span>
              <button
                type="button"
                onClick={() => setQty(qty + 1)}
                aria-label="Increase quantity"
              >
                <Plus size={14} />
              </button>
            </div>
            <button
              className="button"
              type="button"
              disabled={!product.variantId}
              onClick={() => add(product, qty)}
            >
              Add to bag
              <ShoppingBag size={15} />
            </button>
            <button
              className={`button ghost ${has(product) ? "is-saved" : ""}`}
              type="button"
              onClick={() => toggle(product)}
            >
              <Heart size={15} />
              {has(product) ? "Saved" : "Save"}
            </button>
          </div>

          <FragranceNotesScene notes={notes} />

          <p className="product-cinema-gift">
            Gift wrapping and a personal note are available at checkout.
          </p>
        </div>

        <div className="product-cinema-stage">
          <BottleFigure
            product={product}
            className="product-cinema-bottle"
            imgRef={setDestination}
          />
        </div>
      </div>
    </main>
  );
}
