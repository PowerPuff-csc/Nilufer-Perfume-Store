import { useState } from "react";
import { POPULAR_CARD_BG } from "../../data/popularPerfumes";
import PerfumePlaceholder from "./PerfumePlaceholder";

export default function PerfumeImage({
  perfume,
  className = "",
  sizes = "(max-width: 760px) 50vw, (max-width: 1100px) 33vw, 25vw",
  loading = "lazy",
}) {
  const [status, setStatus] = useState("loading");
  const loaded = status === "loaded";
  const showBottle = Boolean(perfume?.image) && status !== "error";
  const showStudio = showBottle && loaded;
  const alt = perfume ? `${perfume.brand} ${perfume.name}` : "Perfume";
  const scale = perfume?.imageScale ?? 1;
  const offsetX = perfume?.imageOffsetX ?? 0;
  const offsetY = perfume?.imageOffsetY ?? 0;

  return (
    <div
      className={`perfume-image perfume-image-frame${showStudio ? " has-studio" : ""} ${className}`.trim()}
      style={{
        "--perfume-image-scale": scale,
        "--perfume-image-offset-x": `${offsetX}px`,
        "--perfume-image-offset-y": `${offsetY}px`,
      }}
    >
      {showStudio ? (
        <img
          className="perfume-card-bg"
          src={POPULAR_CARD_BG}
          alt=""
          aria-hidden="true"
          loading="eager"
          decoding="async"
        />
      ) : null}

      {!loaded && <PerfumePlaceholder />}

      {showBottle ? (
        <>
          {showStudio ? (
            <span className="perfume-contact-shadow" aria-hidden="true" />
          ) : null}
          <span className="perfume-bottle-layer">
            <img
              className={`perfume-bottle${loaded ? " is-loaded" : ""}`}
              src={perfume.image}
              alt={alt}
              loading={loading}
              decoding="async"
              sizes={sizes}
              onLoad={() => setStatus("loaded")}
              onError={() => {
                setStatus("error");
                if (import.meta.env.DEV) {
                  console.warn(
                    `[NİLÜFER] Missing official bottle image: ${perfume.image}`,
                  );
                }
              }}
            />
          </span>
        </>
      ) : null}
    </div>
  );
}
