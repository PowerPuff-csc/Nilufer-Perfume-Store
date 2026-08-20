import { memo } from "react";
import PopularPerfumeCard from "./PopularPerfumeCard";

function PopularPerfumeGrid({ perfumes }) {
  if (!perfumes.length) {
    return (
      <p className="shop-gallery-empty popular-empty">
        Nothing in this gallery matches yet.
      </p>
    );
  }

  return (
    <div className="products popular-grid">
      {perfumes.map((perfume, index) => (
        <PopularPerfumeCard
          key={perfume.id}
          perfume={perfume}
          index={index}
        />
      ))}
    </div>
  );
}

export default memo(PopularPerfumeGrid);
