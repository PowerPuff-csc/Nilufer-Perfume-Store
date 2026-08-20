import Products from "../components/Products";
import BlurText from "../bits/BlurText";
import Noise from "../bits/Noise";
import ShinyText from "../bits/ShinyText";
import Waves from "../bits/Waves";
import { useCatalog } from "../context/CatalogContext";
import SeoHead from "../components/SeoHead";
import { expressionLabel } from "../lib/format";

export default function Collection() {
  const { products } = useCatalog();
  const countLabel = expressionLabel(products.length || 0);

  return (
    <main className="collection-scene">
      <SeoHead
        title="The collection"
        description="NİLÜFER house fragrances — composed in Beirut and made to be remembered."
        path="/collection"
      />
      <div className="collection-scene-bg" aria-hidden="true">
        <div className="collection-scene-photo" />
        <div className="collection-scene-shade" />
        <Waves
          lineColor="rgba(232, 196, 168, 0.18)"
          backgroundColor="transparent"
          waveSpeedX={0.01}
          waveSpeedY={0.004}
          waveAmpX={26}
          waveAmpY={12}
          xGap={16}
          yGap={40}
        />
        <Noise patternAlpha={10} patternRefreshInterval={5} />
      </div>

      <header className="collection-scene-copy">
        <p className="eyebrow">
          <ShinyText text="The collection" />
        </p>
        <h1>
          <BlurText text="Made to be remembered." />
        </h1>
        <p className="lead">
          {countLabel}, each with its own quiet language.
        </p>
      </header>

      <Products variant="scene" title="Find the one that answers." />
    </main>
  );
}
