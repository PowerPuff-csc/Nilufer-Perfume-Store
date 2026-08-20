import { useEffect, useRef } from "react";
import "./Noise.css";

export default function Noise({
  patternRefreshInterval = 3,
  patternAlpha = 12,
}) {
  const grainRef = useRef(null);

  useEffect(() => {
    const canvas = grainRef.current;
    if (!canvas) {
      return undefined;
    }

    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) {
      return undefined;
    }

    let frame = 0;
    let animationId;
    const canvasSize = 256;
    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    const drawGrain = () => {
      const imageData = ctx.createImageData(canvasSize, canvasSize);
      const data = imageData.data;

      for (let index = 0; index < data.length; index += 4) {
        const value = Math.random() * 255;
        data[index] = value;
        data[index + 1] = value;
        data[index + 2] = value;
        data[index + 3] = patternAlpha;
      }

      ctx.putImageData(imageData, 0, 0);
    };

    canvas.width = canvasSize;
    canvas.height = canvasSize;
    drawGrain();

    if (reduceMotion) {
      return undefined;
    }

    const loop = () => {
      if (frame % patternRefreshInterval === 0) {
        drawGrain();
      }
      frame += 1;
      animationId = window.requestAnimationFrame(loop);
    };

    loop();

    return () => window.cancelAnimationFrame(animationId);
  }, [patternRefreshInterval, patternAlpha]);

  return <canvas ref={grainRef} className="noise-overlay" aria-hidden="true" />;
}
