export default function Marquee() {
  const text =
    "MADE FOR MEMORY ✦ A RITUAL OF SCENT ✦ FROM LEBANON, WITH FEELING ✦ NİLÜFER ✦ ";

  return (
    <div className="marquee" aria-hidden="true">
      <div className="marquee-track">
        <span>{text.repeat(2)}</span>
        <span>{text.repeat(2)}</span>
      </div>
    </div>
  );
}
