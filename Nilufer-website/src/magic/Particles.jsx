import { useEffect, useRef } from "react";
import "./Particles.css";

function hexToRgb(hex) {
  let value = hex.replace("#", "");
  if (value.length === 3) {
    value = value
      .split("")
      .map((char) => char + char)
      .join("");
  }
  const parsed = Number.parseInt(value, 16);
  return [(parsed >> 16) & 255, (parsed >> 8) & 255, parsed & 255];
}

export default function Particles({
  className = "",
  quantity = 90,
  staticity = 42,
  ease = 55,
  size = 0.9,
  color = "#f3debf",
  vx = 0,
  vy = -0.12,
}) {
  const containerRef = useRef(null);
  const canvasRef = useRef(null);
  const contextRef = useRef(null);
  const circlesRef = useRef([]);
  const mouseRef = useRef({ x: 0, y: 0 });
  const sizeRef = useRef({ w: 0, h: 0 });
  const rafRef = useRef(0);
  const rgb = hexToRgb(color);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) {
      return undefined;
    }

    const context = canvas.getContext("2d");
    contextRef.current = context;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    const circleParams = () => ({
      x: Math.random() * sizeRef.current.w,
      y: Math.random() * sizeRef.current.h,
      translateX: 0,
      translateY: 0,
      size: Math.random() * 2 + size,
      alpha: 0,
      targetAlpha: Math.random() * 0.55 + 0.18,
      dx: (Math.random() - 0.5) * 0.18,
      dy: (Math.random() - 0.5) * 0.18,
      magnetism: 0.15 + Math.random() * 3.6,
    });

    const resize = () => {
      sizeRef.current.w = container.offsetWidth;
      sizeRef.current.h = container.offsetHeight;
      canvas.width = sizeRef.current.w * dpr;
      canvas.height = sizeRef.current.h * dpr;
      canvas.style.width = `${sizeRef.current.w}px`;
      canvas.style.height = `${sizeRef.current.h}px`;
      context.setTransform(dpr, 0, 0, dpr, 0, 0);
      circlesRef.current = Array.from({ length: quantity }, circleParams);
    };

    const drawCircle = (circle) => {
      context.translate(circle.translateX, circle.translateY);
      context.beginPath();
      context.arc(circle.x, circle.y, circle.size, 0, Math.PI * 2);
      context.fillStyle = `rgba(${rgb.join(", ")}, ${circle.alpha})`;
      context.fill();
      context.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const remap = (value, start1, end1, start2, end2) => {
      const next =
        ((value - start1) * (end2 - start2)) / (end1 - start1) + start2;
      return next > 0 ? next : 0;
    };

    const animate = () => {
      context.clearRect(0, 0, sizeRef.current.w, sizeRef.current.h);
      circlesRef.current.forEach((circle, index) => {
        const edge = Math.min(
          circle.x + circle.translateX - circle.size,
          sizeRef.current.w - circle.x - circle.translateX - circle.size,
          circle.y + circle.translateY - circle.size,
          sizeRef.current.h - circle.y - circle.translateY - circle.size,
        );
        const fade = remap(edge, 0, 22, 0, 1);
        circle.alpha =
          fade > 1
            ? Math.min(circle.alpha + 0.02, circle.targetAlpha)
            : circle.targetAlpha * fade;
        circle.x += circle.dx + vx;
        circle.y += circle.dy + vy;
        circle.translateX +=
          (mouseRef.current.x / (staticity / circle.magnetism) -
            circle.translateX) /
          ease;
        circle.translateY +=
          (mouseRef.current.y / (staticity / circle.magnetism) -
            circle.translateY) /
          ease;
        drawCircle(circle);

        if (
          circle.x < -circle.size ||
          circle.x > sizeRef.current.w + circle.size ||
          circle.y < -circle.size ||
          circle.y > sizeRef.current.h + circle.size
        ) {
          circlesRef.current[index] = circleParams();
        }
      });
      rafRef.current = window.requestAnimationFrame(animate);
    };

    const onMouseMove = (event) => {
      const rect = canvas.getBoundingClientRect();
      mouseRef.current.x = event.clientX - rect.left - sizeRef.current.w / 2;
      mouseRef.current.y = event.clientY - rect.top - sizeRef.current.h / 2;
    };

    resize();
    if (!reduceMotion) {
      animate();
    } else {
      circlesRef.current.forEach(drawCircle);
    }

    window.addEventListener("resize", resize);
    window.addEventListener("mousemove", onMouseMove);

    return () => {
      window.cancelAnimationFrame(rafRef.current);
      window.removeEventListener("resize", resize);
      window.removeEventListener("mousemove", onMouseMove);
    };
  }, [quantity, staticity, ease, size, color, vx, vy]);

  return (
    <div
      ref={containerRef}
      className={`magic-particles ${className}`.trim()}
      aria-hidden="true"
    >
      <canvas ref={canvasRef} />
    </div>
  );
}
