import { bottleCropFor, onImageError, sceneImageFor } from "../../lib/productVisuals";

export default function BottleFigure({
  product,
  className = "",
  imgRef,
  transitionId,
  hidden = false,
}) {
  const crop = bottleCropFor(product);
  const image = product?.image || product?.sceneImage || sceneImageFor(product);

  return (
    <div
      className={`bottle-figure ${className}`.trim()}
      aria-hidden={hidden ? "true" : undefined}
    >
      <div className="bottle-figure-stage">
        <div
          className="bottle-figure-crop"
          ref={imgRef}
          data-product-transition-id={transitionId || product?.id}
          style={{
            opacity: hidden ? 0 : 1,
            ["--bottle-x"]: crop.x,
            ["--bottle-y"]: crop.y,
            ["--bottle-zoom"]: crop.zoom,
          }}
        >
          <img src={image} alt="" onError={onImageError} />
        </div>
        <span className="bottle-figure-shine" />
        <span className="bottle-figure-shadow" />
      </div>
    </div>
  );
}
