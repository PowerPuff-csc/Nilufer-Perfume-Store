import { Link } from "react-router-dom";
import BlurText from "../bits/BlurText";
import Magnet from "../bits/Magnet";
import ShinyText from "../bits/ShinyText";
import SeoHead from "../components/SeoHead";

export default function NotFound() {
  return (
    <main className="finder">
      <SeoHead title="Page not found" description="This NİLÜFER page has not bloomed yet." path="/404" />
      <p className="eyebrow">
        <ShinyText text="NİLÜFER" />
      </p>
      <h1>
        <BlurText text="This page has not bloomed yet." />
      </h1>
      <Magnet padding={50} magnetStrength={4}>
        <Link className="button" to="/">
          Return home
        </Link>
      </Magnet>
    </main>
  );
}
