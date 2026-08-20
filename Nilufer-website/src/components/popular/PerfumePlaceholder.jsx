export default function PerfumePlaceholder({
  label = "NİLÜFER",
  className = "",
}) {
  return (
    <div className={`perfume-placeholder ${className}`.trim()} aria-hidden="true">
      <span className="perfume-placeholder-frame">
        <svg
          className="perfume-placeholder-mark"
          viewBox="0 0 64 72"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M14 8h9.2l17.6 36.8V8H56v56h-9.2L29.2 27.2V64H14V8z"
            fill="currentColor"
          />
        </svg>
      </span>
      <span className="perfume-placeholder-word">{label}</span>
      <em>Atelier</em>
    </div>
  );
}
