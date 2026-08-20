import { useGSAP, gsap } from "../../lib/gsap";
import { prefersReducedMotion } from "../../lib/productVisuals";

export default function CinematicProductHero({
  product,
  copyRef,
  titleRef,
  lineRef,
  textRef,
  priceRef,
  ctaRef,
  playReveal,
  price,
  cta,
}) {
  useGSAP(
    () => {
      if (!playReveal || prefersReducedMotion()) {
        return undefined;
      }

      const title = titleRef.current?.querySelector("span");
      const sequence = [
        lineRef.current,
        title,
        textRef.current,
        priceRef.current,
        ctaRef.current,
      ].filter(Boolean);

      gsap.set(sequence, { opacity: 0, y: 22 });
      if (title) {
        gsap.set(title, { yPercent: 108, opacity: 1 });
      }

      const timeline = gsap.timeline({
        defaults: { ease: "power3.out" },
        delay: 0.08,
      });

      if (title) {
        timeline.to(title, { yPercent: 0, duration: 1.05 }, 0);
      }
      if (lineRef.current) {
        timeline.to(lineRef.current, { opacity: 1, y: 0, duration: 0.7 }, 0.12);
      }
      if (textRef.current) {
        timeline.to(textRef.current, { opacity: 1, y: 0, duration: 0.8 }, 0.38);
      }
      if (priceRef.current) {
        timeline.to(priceRef.current, { opacity: 1, y: 0, duration: 0.7 }, 0.62);
      }
      if (ctaRef.current) {
        timeline.to(ctaRef.current, { opacity: 1, y: 0, duration: 0.75 }, 0.86);
      }
    },
    { dependencies: [playReveal, product?.id] },
  );

  return (
    <div className="product-cinema-copy" ref={copyRef}>
      <p className="eyebrow product-cinema-line" ref={lineRef}>
        {product.line || "NİLÜFER"}
      </p>
      <h1 className="product-cinema-title" ref={titleRef}>
        <span>{product.name}</span>
      </h1>
      <p className="lead product-cinema-text" ref={textRef}>
        {product.text}
      </p>
      <p className="product-cinema-price" ref={priceRef}>
        {price}
      </p>
      <div className="product-cinema-cta" ref={ctaRef}>
        {cta}
      </div>
    </div>
  );
}
