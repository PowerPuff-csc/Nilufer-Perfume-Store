export default function ChoiceBoard({
  items,
  value,
  onChange,
  multiple = false,
  max = 3,
}) {
  const selected = multiple ? value : [value];

  const toggle = (id) => {
    if (!multiple) {
      onChange(id);
      return;
    }
    if (selected.includes(id)) {
      onChange(selected.filter((item) => item !== id));
      return;
    }
    if (selected.length >= max) {
      return;
    }
    onChange([...selected, id]);
  };

  return (
    <div className={`choice-board ${multiple ? "is-multi" : ""}`}>
      {items.map((item) => {
        const active = selected.includes(item.id);
        return (
          <button
            key={item.id}
            type="button"
            className={active ? "is-active" : ""}
            onClick={() => toggle(item.id)}
            aria-pressed={active}
          >
            <strong>{item.label}</strong>
            {item.description && <span>{item.description}</span>}
          </button>
        );
      })}
    </div>
  );
}
