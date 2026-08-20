export default function FragranceNotesScene({ notes, sceneRef }) {
  const groups = [
    ["Top notes", notes.top, "top"],
    ["Heart notes", notes.heart, "heart"],
    ["Base notes", notes.base, "base"],
  ].filter(([, items]) => items.length > 0);

  if (!groups.length) {
    return null;
  }

  return (
    <div className="product-notes-scene" ref={sceneRef} aria-label="Fragrance notes">
      {groups.map(([label, items, key]) => (
        <article key={key} className={`product-note-block product-note-${key}`}>
          <p className="eyebrow">{label}</p>
          <h2>{items.join(" · ")}</h2>
        </article>
      ))}
    </div>
  );
}
