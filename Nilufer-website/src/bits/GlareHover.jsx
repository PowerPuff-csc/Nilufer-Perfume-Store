import "./GlareHover.css";

export default function GlareHover({
  width = "100%",
  height = "100%",
  background = "transparent",
  borderRadius = "0px",
  borderColor = "transparent",
  children,
  glareColor = "#fff8ee",
  glareOpacity = 0.32,
  glareAngle = -45,
  glareSize = 220,
  transitionDuration = 850,
  playOnce = false,
  className = "",
  style = {},
}) {
  const hex = glareColor.replace("#", "");
  let rgba = glareColor;

  if (/^[0-9A-Fa-f]{6}$/.test(hex)) {
    const r = parseInt(hex.slice(0, 2), 16);
    const g = parseInt(hex.slice(2, 4), 16);
    const b = parseInt(hex.slice(4, 6), 16);
    rgba = `rgba(${r}, ${g}, ${b}, ${glareOpacity})`;
  }

  const vars = {
    "--gh-width": width,
    "--gh-height": height,
    "--gh-bg": background,
    "--gh-br": borderRadius,
    "--gh-angle": `${glareAngle}deg`,
    "--gh-duration": `${transitionDuration}ms`,
    "--gh-size": `${glareSize}%`,
    "--gh-rgba": rgba,
    "--gh-border": borderColor,
  };

  return (
    <div
      className={`glare-hover ${playOnce ? "glare-hover--play-once" : ""} ${className}`.trim()}
      style={{ ...vars, ...style }}
    >
      {children}
    </div>
  );
}
