import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { useProductTransition } from "../../context/ProductTransitionContext";
import { gsap, Flip } from "../../lib/gsap";
import { atmosphereFor, bottleCropFor } from "../../lib/productVisuals";

export default function ProductTransitionLayer() {
  const { handoff, destinationRef, finish, setHandoff } = useProductTransition();
  const bottleRef = useRef(null);
  const veilRef = useRef(null);
  const flying = Boolean(handoff && handoff.phase !== "done");

  useEffect(() => {
    if (!handoff?.id) {
      return undefined;
    }

    const bottle = bottleRef.current;
    const veil = veilRef.current;
    if (!bottle) {
      return undefined;
    }

    const from = handoff.from;
    gsap.set(bottle, {
      left: from.left,
      top: from.top,
      width: from.width,
      height: from.height,
      opacity: 1,
      rotate: 0,
    });

    if (veil) {
      gsap.fromTo(
        veil,
        { opacity: 0 },
        { opacity: 1, duration: 0.6, ease: "power2.out" },
      );
    }

    const ctx = gsap.context(() => {
      gsap.to(bottle, {
        scale: 1.05,
        duration: 0.4,
        ease: "power2.out",
      });
    });

    let attempts = 0;
    let frame = 0;

    const flyToDestination = () => {
      const dest = destinationRef.current;
      if (!dest) {
        attempts += 1;
        if (attempts < 90) {
          frame = window.requestAnimationFrame(flyToDestination);
        }
        return;
      }

      const to = dest.getBoundingClientRect();
      if (to.width < 8 || to.height < 8) {
        attempts += 1;
        if (attempts < 90) {
          frame = window.requestAnimationFrame(flyToDestination);
        }
        return;
      }

      Flip.fit(bottle, dest, {
        duration: 1.2,
        ease: "power3.inOut",
        absolute: true,
        scale: true,
        onComplete: () => {
          setHandoff((current) =>
            current ? { ...current, phase: "settle" } : current,
          );
          gsap.to(bottle, {
            opacity: 0,
            duration: 0.28,
            ease: "power1.out",
            onComplete: finish,
          });
        },
      });
    };

    const start = window.setTimeout(() => {
      frame = window.requestAnimationFrame(flyToDestination);
    }, 160);

    return () => {
      ctx.revert();
      window.clearTimeout(start);
      window.cancelAnimationFrame(frame);
    };
  }, [handoff?.id, destinationRef, finish, setHandoff]);

  if (!flying) {
    return null;
  }

  const crop = bottleCropFor({ slug: handoff.slug, image: handoff.image });
  const atmosphere = atmosphereFor({ slug: handoff.slug });

  return createPortal(
    <div className="product-transition-layer" aria-hidden="true">
      <div
        ref={veilRef}
        className="product-transition-veil"
        style={{
          background: `radial-gradient(circle at 58% 42%, ${atmosphere.glow}, ${atmosphere.to} 72%)`,
        }}
      />
      <div
        ref={bottleRef}
        className="product-transition-bottle"
        style={{
          ["--bottle-x"]: crop.x,
          ["--bottle-y"]: crop.y,
          ["--bottle-zoom"]: crop.zoom,
        }}
      >
        <img src={handoff.image} alt="" />
        <span className="bottle-figure-shine" />
      </div>
    </div>,
    document.body,
  );
}
