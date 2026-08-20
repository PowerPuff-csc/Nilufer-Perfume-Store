import { gsap, useGSAP, ScrollTrigger } from "../lib/gsap";

export default function useProductScrollAnimation({
  rootRef,
  pinRef,
  bottleRef,
  copyRef,
  notesRef,
  enabled,
}) {
  useGSAP(
    () => {
      if (!enabled) {
        return undefined;
      }

      const root = rootRef.current;
      const pin = pinRef.current;
      const bottle = bottleRef.current;
      const copy = copyRef.current;
      const notes = notesRef.current;

      if (!root || !pin || !bottle) {
        return undefined;
      }

      const blocks = notes
        ? Array.from(notes.querySelectorAll(".product-note-block"))
        : [];

      const mm = gsap.matchMedia();

      mm.add("(prefers-reduced-motion: reduce)", () => {
        gsap.set([copy, bottle, ...blocks], { clearProps: "all" });
      });

      const build = (distance, rotateY, rotateZ, scale, end) => {
        gsap.set(blocks, { opacity: 0, y: 28 });

        const timeline = gsap.timeline({
          scrollTrigger: {
            trigger: pin,
            start: "top 84px",
            end,
            scrub: 1.1,
            pin: true,
            anticipatePin: 1,
            invalidateOnRefresh: true,
          },
        });

        timeline
          .to(
            bottle,
            {
              scale,
              y: distance,
              rotateY,
              rotateZ,
              duration: 1,
              ease: "none",
              transformOrigin: "50% 55%",
            },
            0,
          )
          .to(
            copy,
            {
              opacity: 0,
              y: -36,
              duration: 0.35,
              ease: "none",
            },
            0.12,
          );

        blocks.forEach((block, index) => {
          timeline.to(
            block,
            {
              opacity: 1,
              y: 0,
              duration: 0.18,
              ease: "none",
            },
            0.42 + index * 0.16,
          );

          if (index < blocks.length - 1) {
            timeline.to(
              bottle,
              {
                rotateY: rotateY + (index + 1) * 2.2,
                rotateZ: rotateZ - (index + 1) * 1.1,
                y: distance + (index + 1) * 18,
                duration: 0.16,
                ease: "none",
              },
              0.5 + index * 0.16,
            );
          }
        });
      };

      mm.add("(min-width: 761px)", () => {
        build(42, 7, 4, 1.14, "+=175%");
      });

      mm.add("(max-width: 760px)", () => {
        build(16, 3, 2, 1.04, "+=120%");
      });

      const refresh = window.setTimeout(() => ScrollTrigger.refresh(), 80);

      return () => {
        window.clearTimeout(refresh);
        mm.revert();
      };
    },
    {
      scope: rootRef,
      dependencies: [enabled],
    },
  );
}
