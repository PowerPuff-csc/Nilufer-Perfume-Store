import "./ShinyText.css";

export default function ShinyText({
  text,
  className = "",
  disabled = false,
}) {
  return (
    <span
      className={`shiny-text ${disabled ? "shiny-text-static" : ""} ${className}`.trim()}
    >
      {text}
    </span>
  );
}
