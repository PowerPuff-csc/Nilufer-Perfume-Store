import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import Noise from "../bits/Noise";
import Silk from "../bits/Silk";
import FragranceNotesScene from "../components/product/FragranceNotesScene";
import SeoHead from "../components/SeoHead";
import PerfumeImage from "../components/popular/PerfumeImage";
import PopularPerfumeCard from "../components/popular/PopularPerfumeCard";
import useViralCatalog from "../hooks/useViralCatalog";
import {
  familyName,
  genderLabel,
  getPopularPerfumeBySlug,
  hasFragranceNotes,
  notesForScene,
  relatedPopularPerfumes,
} from "../lib/popularPerfumes";

export default function PopularPerfumeDetail() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const catalog = useViralCatalog();
  const perfume = getPopularPerfumeBySlug(slug, catalog);
  const perfumeReady = perfume?.available ? perfume : null;

  const handleBack = () => {
    if (window.history.state?.idx > 0) {
      navigate(-1);
      return;
    }
    navigate("/shop");
  };

  if (!perfumeReady) {
    return (
      <main className="popular-scene popular-detail popular-detail-empty">
        <SeoHead
          title="Perfume not found"
          description="This perfume could not be found in the shop gallery."
          path={`/shop/${slug || ""}`}
        />
        <div className="popular-detail-copy">
          <p className="eyebrow">NİLÜFER</p>
          <h1>Not in this gallery.</h1>
          <p className="lead">This perfume could not be found.</p>
          <Link className="button" to="/shop">
            <ArrowLeft size={15} />
            Return to the shop
          </Link>
        </div>
      </main>
    );
  }

  const family = familyName(perfumeReady.fragranceFamily);
  const related = relatedPopularPerfumes(perfumeReady, 4, catalog);
  const showNotes = hasFragranceNotes(perfumeReady);

  return (
    <main className="popular-scene popular-detail">
      <SeoHead
        title={`${perfumeReady.name} · ${perfumeReady.brand}`}
        description={perfumeReady.description}
        path={`/shop/${perfumeReady.slug}`}
      />

      <div className="popular-scene-bg" aria-hidden="true">
        <div className="popular-silk">
          <Silk speed={2.6} scale={1.12} color="#2c1418" noiseIntensity={1.2} rotation={0.12} />
        </div>
        <div className="popular-scene-shade" />
        <Noise patternAlpha={11} patternRefreshInterval={6} />
      </div>

      <div className="popular-detail-layout">
        <div className="popular-detail-copy">
          <button className="product-back" type="button" onClick={handleBack}>
            <ArrowLeft size={15} />
            Back to the shop
          </button>
          <p className="eyebrow">{perfumeReady.brand}</p>
          <h1>{perfumeReady.name}</h1>
          <p className="popular-detail-meta">
            <span>{genderLabel(perfumeReady.gender)}</span>
            {family ? <span>{family}</span> : null}
            {perfumeReady.trending ? <span>Trending in Lebanon</span> : null}
          </p>
          {perfumeReady.description ? (
            <p className="lead">{perfumeReady.description}</p>
          ) : null}
          <p className="popular-disclaimer">
            {perfumeReady.brand} is named here for discovery only. NİLÜFER is not
            affiliated with, sponsored by, or endorsed by this house.
          </p>
          {showNotes ? (
            <FragranceNotesScene notes={notesForScene(perfumeReady)} />
          ) : null}
          <Link className="text-link" to="/collection">
            Discover the NİLÜFER collection
          </Link>
        </div>

        <div className="popular-detail-visual">
          <div className="popular-detail-stage">
            <PerfumeImage
              perfume={perfumeReady}
              sizes="(max-width: 900px) 86vw, 42vw"
              loading="eager"
            />
            <div className="popular-card-floor" aria-hidden="true" />
          </div>
        </div>
      </div>

      {related.length > 0 ? (
        <section className="popular-related">
          <p className="eyebrow">In the same light</p>
          <h2>You may also look toward.</h2>
          <div className="products popular-grid popular-related-grid">
            {related.map((item, index) => (
              <PopularPerfumeCard
                key={item.id}
                perfume={item}
                index={index}
              />
            ))}
          </div>
        </section>
      ) : null}
    </main>
  );
}
