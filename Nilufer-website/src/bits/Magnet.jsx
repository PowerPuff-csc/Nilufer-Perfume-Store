import { useEffect, useRef, useState } from "react";

export default function Magnet({
  children,
  padding = 80,
  disabled = false,
  magnetStrength = 3.4,
  movement = "transform",
  activeTransition = "transform 0.3s ease-out",
  inactiveTransition = "transform 0.5s ease-in-out",
  wrapperClassName = "",
  innerClassName = "",
  ...props
}) {
  const [isActive, setIsActive] = useState(false);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const magnetRef = useRef(null);

  useEffect(() => {
    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    if (disabled || reduceMotion) {
      setPosition({ x: 0, y: 0 });
      return undefined;
    }

    const handleMouseMove = (event) => {
      if (!magnetRef.current) {
        return;
      }

      const { left, top, width, height } =
        magnetRef.current.getBoundingClientRect();
      const centerX = left + width / 2;
      const centerY = top + height / 2;
      const distX = Math.abs(centerX - event.clientX);
      const distY = Math.abs(centerY - event.clientY);

      if (distX < width / 2 + padding && distY < height / 2 + padding) {
        setIsActive(true);
        setPosition({
          x: (event.clientX - centerX) / magnetStrength,
          y: (event.clientY - centerY) / magnetStrength,
        });
      } else {
        setIsActive(false);
        setPosition({ x: 0, y: 0 });
      }
    };

    window.addEventListener("mousemove", handleMouseMove);
    return () => window.removeEventListener("mousemove", handleMouseMove);
  }, [padding, disabled, magnetStrength]);

  const usePosition = movement === "position";
  const offsetTransition = isActive ? activeTransition : inactiveTransition;

  return (
    <div
      ref={magnetRef}
      className={wrapperClassName}
      style={{
        position: "relative",
        display: "inline-block",
        ...(usePosition
          ? {
              marginLeft: position.x,
              marginTop: position.y,
              transition: offsetTransition,
            }
          : {}),
      }}
      {...props}
    >
      <div
        className={innerClassName}
        style={
          usePosition
            ? undefined
            : {
                transform: `translate3d(${position.x}px, ${position.y}px, 0)`,
                transition: offsetTransition,
                willChange: "transform",
              }
        }
      >
        {children}
      </div>
    </div>
  );
}
