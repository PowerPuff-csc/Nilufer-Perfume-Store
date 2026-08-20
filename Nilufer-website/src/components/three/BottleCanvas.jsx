import NiluferBottleCanvas from "./NiluferBottleCanvas";

export default function BottleCanvas({
  visual,
  phase = "compose",
  reduced = false,
  className = "",
}) {
  return (
    <NiluferBottleCanvas
      className={className}
      fragrance="custom"
      liquidColor={visual.liquid}
      labelText={visual.name}
      accentColor={visual.accent}
      labelTone={visual.labelTone}
      richness={visual.richness}
      interactive={!reduced}
      idle={!reduced}
      reduced={reduced}
      phase={phase}
      darkStudio={phase === "reveal"}
      showNameplate
      cameraPosition={phase === "reveal" ? [0, 0.18, 4.2] : [0, 0.15, 5]}
    />
  );
}
