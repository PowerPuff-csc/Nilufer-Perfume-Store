export default function BottleFallback({
  image = "/images/bella-donna.png",
  name = "NİLÜFER",
  labelTone = "cream",
}) {
  return (
    <div className={`bottle-fallback label-${labelTone}`}>
      <img src={image} alt={name} />
      <p>{name}</p>
    </div>
  );
}
