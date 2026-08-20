import { useCallback, useMemo, useState } from "react";
import { Search, X } from "lucide-react";
import Noise from "../bits/Noise";
import Silk from "../bits/Silk";
import Waves from "../bits/Waves";
import SeoHead from "../components/SeoHead";
import PopularPerfumeFilters from "../components/popular/PopularPerfumeFilters";
import PopularPerfumeGrid from "../components/popular/PopularPerfumeGrid";
import useViralCatalog from "../hooks/useViralCatalog";
import {
  popularCountLabel,
  populatedBrandFilters,
  populatedFamilyFilters,
  queryPopularPerfumes,
} from "../lib/popularPerfumes";

const INITIAL_FILTERS = {
  gender: "all",
  family: "",
  brand: "",
  trending: false,
  query: "",
  sort: "featured",
};

export default function PopularPerfumes() {
  const catalog = useViralCatalog();
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const openFilters = useCallback(() => setDrawerOpen(true), []);
  const closeFilters = useCallback(() => setDrawerOpen(false), []);

  const families = useMemo(
    () => populatedFamilyFilters(catalog),
    [catalog],
  );
  const brands = useMemo(
    () => populatedBrandFilters(catalog),
    [catalog],
  );
  const results = useMemo(
    () => queryPopularPerfumes(filters, catalog),
    [filters, catalog],
  );
  const resultLabel = popularCountLabel(results.length);

  return (
    <main className="collection-scene shop-scene popular-catalog">
      <SeoHead
        title="Shop"
        description="Perfumes often sought in Lebanon, gathered by NİLÜFER for discovery."
        path="/shop"
      />

      <div className="collection-scene-bg" aria-hidden="true">
        <div className="collection-scene-photo shop-scene-photo" />
        <div className="popular-silk" aria-hidden="true">
          <Silk speed={3.2} scale={1.08} color="#3a1c22" noiseIntensity={1.15} rotation={0.08} />
        </div>
        <div className="collection-scene-shade" />
        <Waves
          lineColor="rgba(232, 196, 168, 0.14)"
          backgroundColor="transparent"
          waveSpeedX={0.008}
          waveSpeedY={0.003}
          waveAmpX={22}
          waveAmpY={10}
          xGap={18}
          yGap={44}
        />
        <Noise patternAlpha={12} patternRefreshInterval={6} />
      </div>

      <div className="shop-gallery-top">
        <div className="shop-gallery-tools">
          <label className={`shop-search${filters.query ? " is-lit" : ""}`}>
            <Search size={16} strokeWidth={1.75} aria-hidden="true" />
            <span className="visually-hidden">Search the shop</span>
            <input
              type="search"
              value={filters.query}
              onChange={(event) =>
                setFilters((current) => ({
                  ...current,
                  query: event.target.value,
                }))
              }
              placeholder="Search by perfume, house or family"
              autoComplete="off"
              spellCheck="false"
            />
            {filters.query ? (
              <button
                className="shop-search-clear"
                type="button"
                onClick={() =>
                  setFilters((current) => ({ ...current, query: "" }))
                }
                aria-label="Clear search"
              >
                <X size={14} strokeWidth={1.75} />
              </button>
            ) : null}
            <span className="shop-search-count">{resultLabel}</span>
          </label>

          <PopularPerfumeFilters
            filters={filters}
            onChange={setFilters}
            families={families}
            brands={brands}
            resultLabel={resultLabel}
            open={drawerOpen}
            onOpen={openFilters}
            onClose={closeFilters}
          />
        </div>
      </div>

      <section className="collection-products popular-products luxury-scroll" aria-live="polite">
        <PopularPerfumeGrid perfumes={results} />
      </section>
    </main>
  );
}
